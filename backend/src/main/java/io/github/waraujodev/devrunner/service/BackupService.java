package io.github.waraujodev.devrunner.service;

import java.nio.file.Files;
import java.nio.file.InvalidPathException;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import io.github.waraujodev.devrunner.dto.backup.BackupDTO;
import io.github.waraujodev.devrunner.dto.backup.ColecaoBackupDTO;
import io.github.waraujodev.devrunner.dto.backup.ConfiguracaoBackupDTO;
import io.github.waraujodev.devrunner.dto.backup.ProjetoBackupDTO;
import io.github.waraujodev.devrunner.dto.response.RestauracaoResponseDTO;
import io.github.waraujodev.devrunner.exception.NegocioException;
import io.github.waraujodev.devrunner.model.ColecaoEntity;
import io.github.waraujodev.devrunner.model.ConfiguracaoGlobalEntity;
import io.github.waraujodev.devrunner.model.MavenObjetivo;
import io.github.waraujodev.devrunner.model.NpmPasso;
import io.github.waraujodev.devrunner.model.ProjetoEntity;
import io.github.waraujodev.devrunner.model.TipoProjeto;
import io.github.waraujodev.devrunner.repository.ColecaoRepository;
import io.github.waraujodev.devrunner.repository.ConfiguracaoGlobalRepository;
import io.github.waraujodev.devrunner.repository.ProjetoRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Backup (exportar) e restauração (substitui tudo) das Configurações gerais, collections e projetos.
 * O histórico de execuções e os logs não fazem parte do backup.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class BackupService {

    private static final int VERSAO = 1;

    private final ConfiguracaoGlobalService configuracaoGlobalService;
    private final ConfiguracaoGlobalRepository configuracaoGlobalRepository;
    private final ColecaoRepository colecaoRepository;
    private final ProjetoRepository projetoRepository;
    private final ExecucaoService execucaoService;
    private final LimpezaExecucaoService limpezaExecucaoService;

    @Transactional(readOnly = true)
    public BackupDTO exportar() {
        log.info("INICIO exportar");

        ConfiguracaoGlobalEntity config = configuracaoGlobalService.obter();
        Map<Long, List<ProjetoEntity>> porColecao = projetoRepository.findAll().stream()
                .filter(projeto -> projeto.getColecao() != null)
                .collect(Collectors.groupingBy(projeto -> projeto.getColecao().getId()));
        List<ColecaoBackupDTO> colecoes = colecaoRepository.findAllByOrderByOrdemAscIdAsc().stream()
                .map(colecao -> ColecaoBackupDTO.builder()
                        .nome(colecao.getNome())
                        .ordem(colecao.getOrdem())
                        .recolhida(colecao.isRecolhida())
                        .projetos(porColecao.getOrDefault(colecao.getId(), List.of()).stream()
                                .sorted(Comparator.comparingInt(ProjetoEntity::getOrdem)
                                        .thenComparing(ProjetoEntity::getNome, String.CASE_INSENSITIVE_ORDER))
                                .map(this::paraBackup)
                                .toList())
                        .build())
                .toList();
        BackupDTO backup = BackupDTO.builder()
                .versao(VERSAO)
                .geradoEm(LocalDateTime.now())
                .configuracao(ConfiguracaoBackupDTO.builder()
                        .pastaMaven(config.getPastaMaven())
                        .settingsXml(config.getSettingsXml())
                        .jdkPadrao(config.getJdkPadrao())
                        .javaOptsPadrao(config.getJavaOptsPadrao())
                        .logsNaBarraStatus(config.isLogsNaBarraStatus())
                        .build())
                .colecoes(colecoes)
                .build();

        log.info("FIM exportar collections: {}", colecoes.size());
        return backup;
    }

    /**
     * Valida o arquivo inteiro antes de mexer em qualquer coisa; depois apaga histórico, logs, projetos e
     * collections e grava o conteúdo do backup. Recusa se houver comando em execução.
     */
    @Transactional
    public RestauracaoResponseDTO restaurar(BackupDTO backup) {
        log.info("INICIO restaurar versao: {}", backup.getVersao());

        validar(backup);
        if (!execucaoService.projetosEmAndamento().isEmpty()) {
            throw new NegocioException("Pare os comandos em execução antes de restaurar um backup.");
        }

        limpezaExecucaoService.limparTudo();
        projetoRepository.deleteAll();
        projetoRepository.flush();
        colecaoRepository.deleteAll();
        colecaoRepository.flush();

        List<String> pastasInexistentes = new ArrayList<>();
        int projetos = 0;
        List<ColecaoBackupDTO> colecoes = backup.getColecoes();
        for (int i = 0; i < colecoes.size(); i++) {
            ColecaoBackupDTO origem = colecoes.get(i);
            ColecaoEntity colecao = new ColecaoEntity();
            colecao.setNome(origem.getNome().trim());
            colecao.setOrdem(i);
            colecao.setRecolhida(origem.isRecolhida());
            colecao = colecaoRepository.save(colecao);

            List<ProjetoBackupDTO> lista = origem.getProjetos();
            for (int j = 0; j < lista.size(); j++) {
                ProjetoEntity projeto = paraEntidade(lista.get(j), colecao, j);
                projetoRepository.save(projeto);
                projetos++;
                if (!pastaExiste(projeto.getPasta())) {
                    pastasInexistentes.add(projeto.getNome() + " (" + projeto.getPasta() + ")");
                }
            }
        }

        ConfiguracaoBackupDTO origemConfig = backup.getConfiguracao();
        ConfiguracaoGlobalEntity config = configuracaoGlobalService.obter();
        config.setPastaMaven(limpo(origemConfig.getPastaMaven()));
        config.setSettingsXml(limpo(origemConfig.getSettingsXml()));
        config.setJdkPadrao(limpo(origemConfig.getJdkPadrao()));
        config.setJavaOptsPadrao(limpo(origemConfig.getJavaOptsPadrao()));
        config.setLogsNaBarraStatus(origemConfig.isLogsNaBarraStatus());
        configuracaoGlobalRepository.save(config);

        RestauracaoResponseDTO response = RestauracaoResponseDTO.builder()
                .colecoes(colecoes.size())
                .projetos(projetos)
                .pastasInexistentes(pastasInexistentes)
                .build();

        log.info("FIM restaurar collections: {}, projetos: {}, pastas inexistentes: {}",
                response.getColecoes(), response.getProjetos(), pastasInexistentes.size());
        return response;
    }

    private void validar(BackupDTO backup) {
        if (backup.getVersao() != VERSAO) {
            throw new NegocioException("Versão de backup não suportada: " + backup.getVersao() + ".");
        }
        if (backup.getColecoes().isEmpty()) {
            throw new NegocioException("O backup precisa ter ao menos uma collection.");
        }
        Set<String> nomesColecao = new HashSet<>();
        Set<String> nomesProjeto = new HashSet<>();
        Set<String> pastas = new HashSet<>();
        Set<String> arquivosBat = new HashSet<>();
        for (ColecaoBackupDTO colecao : backup.getColecoes()) {
            String nome = obrigatorio(colecao.getNome(), "Collection sem nome no backup.");
            if (!nomesColecao.add(nome.toLowerCase(Locale.ROOT))) {
                throw new NegocioException("Collection repetida no backup: " + nome + ".");
            }
            for (ProjetoBackupDTO projeto : colecao.getProjetos()) {
                String nomeProjeto = obrigatorio(projeto.getNome(), "Projeto sem nome no backup.");
                if (!nomesProjeto.add(nomeProjeto.toLowerCase(Locale.ROOT))) {
                    throw new NegocioException("Projeto repetido no backup: " + nomeProjeto + ".");
                }
                if (projeto.getTipo() == null) {
                    throw new NegocioException("Projeto sem tipo no backup: " + nomeProjeto + ".");
                }
                String pasta = obrigatorio(CaminhoUtil.normalizar(projeto.getPasta()),
                        "Projeto sem pasta no backup: " + nomeProjeto + ".");
                if (projeto.getTipo() == TipoProjeto.BAT) {
                    String arquivo = projeto.getArquivoBat();
                    if (!arquivosBat.add(ArquivoBatUtil.identidade(pasta, arquivo))) {
                        throw new NegocioException("Arquivo BAT repetido no backup: " + arquivo + ".");
                    }
                    ArquivoBatUtil.validarArgumentos(projeto.getArgumentosBat());
                } else if (!pastas.add(pasta.toLowerCase(Locale.ROOT))) {
                    throw new NegocioException("Pasta repetida no backup: " + pasta + ".");
                }
                validarInteiro(projeto.getInstallMaxsockets(), 1000, nomeProjeto, "maxsockets");
                validarInteiro(projeto.getServePort(), 65535, nomeProjeto, "porta do serve");
                validarInteiro(projeto.getNpmScriptPorta(), 65535, nomeProjeto, "porta do npm run");
                validarNomes(projeto.getMavenObjetivos(), MavenObjetivo.class, nomeProjeto, "objetivo do Maven");
                validarNomes(projeto.getNpmPassos(), NpmPasso.class, nomeProjeto, "passo do npm");
                if (!limpo(projeto.getNpmScript()).isEmpty() && !limpo(projeto.getNpmScript()).matches("[A-Za-z0-9:._@/-]+")) {
                    throw new NegocioException("Script inválido no projeto " + nomeProjeto + ".");
                }
            }
        }
    }

    private ProjetoBackupDTO paraBackup(ProjetoEntity projeto) {
        return ProjetoBackupDTO.builder()
                .nome(projeto.getNome())
                .tipo(projeto.getTipo())
                .pasta(projeto.getPasta())
                .arquivoBat(projeto.getArquivoBat())
                .argumentosBat(projeto.getArgumentosBat())
                .jdk(projeto.getJdk())
                .javaOpts(projeto.getJavaOpts())
                .pastaMaven(projeto.getPastaMaven())
                .settingsXml(projeto.getSettingsXml())
                .installMaxsockets(projeto.getInstallMaxsockets())
                .installOpts(projeto.getInstallOpts())
                .buildOpts(projeto.getBuildOpts())
                .servePort(projeto.getServePort())
                .serveOpts(projeto.getServeOpts())
                .mavenObjetivos(MavenObjetivo.deTexto(projeto.getMavenObjetivos()).stream().map(Enum::name).toList())
                .mavenPularTestes(projeto.isMavenPularTestes())
                .npmPassos(NpmPasso.deTexto(projeto.getNpmPassos()).stream().map(Enum::name).toList())
                .npmScript(projeto.getNpmScript())
                .npmScriptPorta(projeto.getNpmScriptPorta())
                .ordem(projeto.getOrdem())
                .dataCadastro(projeto.getDataCadastro())
                .build();
    }

    private ProjetoEntity paraEntidade(ProjetoBackupDTO origem, ColecaoEntity colecao, int ordem) {
        ProjetoEntity projeto = new ProjetoEntity();
        projeto.setNome(origem.getNome().trim());
        projeto.setTipo(origem.getTipo());
        projeto.setPasta(CaminhoUtil.normalizar(origem.getPasta()));
        if (origem.getTipo() == TipoProjeto.BAT) {
            projeto.setArquivoBat(origem.getArquivoBat());
            projeto.setArgumentosBat(ArquivoBatUtil.validarArgumentos(origem.getArgumentosBat()));
        }
        projeto.setJdk(limpo(origem.getJdk()));
        projeto.setJavaOpts(limpo(origem.getJavaOpts()));
        projeto.setPastaMaven(limpo(origem.getPastaMaven()));
        projeto.setSettingsXml(limpo(origem.getSettingsXml()));
        projeto.setInstallMaxsockets(limpo(origem.getInstallMaxsockets()));
        projeto.setInstallOpts(limpo(origem.getInstallOpts()));
        projeto.setBuildOpts(limpo(origem.getBuildOpts()));
        projeto.setServePort(limpo(origem.getServePort()));
        projeto.setServeOpts(limpo(origem.getServeOpts()));
        projeto.setMavenObjetivos(String.join(",", nomes(origem.getMavenObjetivos())));
        projeto.setMavenPularTestes(origem.isMavenPularTestes());
        projeto.setNpmPassos(String.join(",", nomes(origem.getNpmPassos())));
        projeto.setNpmScript(limpo(origem.getNpmScript()));
        projeto.setNpmScriptPorta(limpo(origem.getNpmScriptPorta()));
        projeto.setColecao(colecao);
        projeto.setOrdem(ordem);
        projeto.setDataCadastro(origem.getDataCadastro() != null ? origem.getDataCadastro() : LocalDateTime.now());
        return projeto;
    }

    private boolean pastaExiste(String pasta) {
        try {
            return Files.isDirectory(Path.of(pasta));
        } catch (InvalidPathException ex) {
            return false;
        }
    }

    private <E extends Enum<E>> void validarNomes(List<String> nomes, Class<E> tipo, String projeto, String descricao) {
        for (String nome : nomes(nomes)) {
            try {
                Enum.valueOf(tipo, nome);
            } catch (IllegalArgumentException ex) {
                throw new NegocioException("Valor inválido de " + descricao + " no projeto " + projeto + ": " + nome + ".");
            }
        }
    }

    private void validarInteiro(String valor, int maximo, String projeto, String descricao) {
        String limpo = limpo(valor);
        if (limpo.isEmpty()) {
            return;
        }
        if (!limpo.matches("\\d{1,6}") || Integer.parseInt(limpo) < 1 || Integer.parseInt(limpo) > maximo) {
            throw new NegocioException("Valor inválido de " + descricao + " no projeto " + projeto + ": " + limpo + ".");
        }
    }

    private List<String> nomes(List<String> valores) {
        return valores == null ? List.of() : valores.stream().map(this::limpo).filter(v -> !v.isEmpty()).distinct().toList();
    }

    private String obrigatorio(String valor, String mensagem) {
        String limpo = limpo(valor);
        if (limpo.isEmpty()) {
            throw new NegocioException(mensagem);
        }
        return limpo;
    }

    private String limpo(String valor) {
        return valor == null ? "" : valor.trim();
    }
}
