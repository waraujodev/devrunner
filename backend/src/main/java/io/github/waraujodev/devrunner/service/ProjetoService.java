package io.github.waraujodev.devrunner.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.Optional;
import java.util.function.BinaryOperator;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import io.github.waraujodev.devrunner.dto.request.DeteccaoProjetoRequestDTO;
import io.github.waraujodev.devrunner.dto.request.MavenRequestDTO;
import io.github.waraujodev.devrunner.dto.request.NpmRequestDTO;
import io.github.waraujodev.devrunner.dto.request.ProjetoAtualizacaoRequestDTO;
import io.github.waraujodev.devrunner.dto.request.ProjetoRequestDTO;
import io.github.waraujodev.devrunner.dto.request.ScriptRequestDTO;
import io.github.waraujodev.devrunner.dto.response.ArquivoBatResponseDTO;
import io.github.waraujodev.devrunner.dto.response.DeteccaoProjetoResponseDTO;
import io.github.waraujodev.devrunner.dto.response.ExecucaoResponseDTO;
import io.github.waraujodev.devrunner.dto.response.ProjetoResponseDTO;
import io.github.waraujodev.devrunner.exception.NaoEncontradoException;
import io.github.waraujodev.devrunner.exception.NegocioException;
import io.github.waraujodev.devrunner.model.ExecucaoEntity;
import io.github.waraujodev.devrunner.model.MavenObjetivo;
import io.github.waraujodev.devrunner.model.NpmPasso;
import io.github.waraujodev.devrunner.model.ProjetoEntity;
import io.github.waraujodev.devrunner.model.TipoProjeto;
import io.github.waraujodev.devrunner.repository.ColecaoRepository;
import io.github.waraujodev.devrunner.repository.ExecucaoRepository;
import io.github.waraujodev.devrunner.repository.ProjetoRepository;
import io.github.waraujodev.devrunner.service.converter.ConverterExecucaoEntityToExecucaoResponseDTO;
import io.github.waraujodev.devrunner.service.converter.ConverterProjetoEntityToProjetoResponseDTO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Slf4j
public class ProjetoService {

    private static final String MARCADOR_JAVA = "pom.xml";
    private static final String MARCADOR_ANGULAR = "package.json";
    private static final String MAXSOCKETS_PADRAO_ANGULAR = "3";
    private static final String SERVE_PORT_PADRAO_ANGULAR = "4201";

    private final ProjetoRepository projetoRepository;
    private final ColecaoRepository colecaoRepository;
    private final ExecucaoRepository execucaoRepository;
    private final ConverterProjetoEntityToProjetoResponseDTO converterProjeto;
    private final ConverterExecucaoEntityToExecucaoResponseDTO converterExecucao;
    private final PackageJsonService packageJsonService;

    /**
     * Devolve a entidade do projeto; 404 se não existir.
     * Uso interno do backend (ex.: motor de execução).
     */
    public ProjetoEntity obter(Long id) {
        log.info("INICIO obter id: {}", id);

        ProjetoEntity projeto = projetoRepository.findById(id)
                .orElseThrow(() -> new NaoEncontradoException("Projeto não encontrado."));

        log.info("FIM obter id: {}, id retornado: {}", id, projeto.getId());
        return projeto;
    }

    /** Lista os projetos ordenados por nome, sem diferenciar maiúsculas. */
    public List<ProjetoResponseDTO> listar() {
        log.info("INICIO listar");

        // Uma só consulta para a última execução de todos os projetos (evita N+1).
        // Em empate de início, fica a de maior id.
        Map<Long, ExecucaoEntity> ultimas = execucaoRepository.findUltimasPorProjeto().stream()
                .collect(Collectors.toMap(e -> e.getProjeto().getId(), e -> e,
                        BinaryOperator.maxBy(Comparator.comparing(ExecucaoEntity::getId))));

        List<ProjetoResponseDTO> projetos = projetoRepository.findAll().stream()
                .sorted(Comparator.comparing(ProjetoEntity::getNome, String.CASE_INSENSITIVE_ORDER))
                .map(p -> converterProjeto.converter(p, converterUltima(ultimas.get(p.getId()))))
                .toList();

        log.info("FIM listar quantidade retornada: {}", projetos.size());
        return projetos;
    }

    /** Devolve o projeto para a API; 404 se não existir. */
    public ProjetoResponseDTO buscar(Long id) {
        log.info("INICIO buscar id: {}", id);

        ProjetoResponseDTO response = converterComUltimaExecucao(obter(id));

        log.info("FIM buscar id: {}, id retornado: {}", id, response.getId());
        return response;
    }

    /** Analisa a pasta e sugere nome e tipos possíveis para o cadastro. */
    public DeteccaoProjetoResponseDTO detectar(DeteccaoProjetoRequestDTO request) {
        log.info("INICIO detectar pasta: {}", request.getPasta());

        String pasta = validarPastaExistente(request.getPasta());
        List<TipoProjeto> tipos = new ArrayList<>();
        if (Files.isRegularFile(Path.of(pasta, MARCADOR_JAVA))) {
            tipos.add(TipoProjeto.JAVA);
        }
        if (Files.isRegularFile(Path.of(pasta, MARCADOR_ANGULAR))) {
            tipos.add(TipoProjeto.ANGULAR);
        }
        List<ArquivoBatResponseDTO> arquivosBat = List.of();
        if (tipos.isEmpty()) {
            arquivosBat = detectarArquivosBat(pasta);
            if (arquivosBat.isEmpty()) {
                throw new NegocioException("A pasta não tem pom.xml, package.json nem arquivos BAT disponíveis.");
            }
            tipos.add(TipoProjeto.BAT);
        } else {
            validarPastaNaoCadastrada(pasta, null);
        }

        Path nomePasta = Path.of(pasta).getFileName();
        DeteccaoProjetoResponseDTO response = DeteccaoProjetoResponseDTO.builder()
                .pasta(pasta)
                .nomeSugerido(nomePasta == null ? pasta : nomePasta.toString())
                .tipos(tipos)
                .arquivosBat(arquivosBat)
                .build();

        log.info("FIM detectar pasta: {}, tipos retornados: {}", request.getPasta(), tipos);
        return response;
    }

    /** Valida (RN-05) e cadastra um projeto com os padrões do tipo. */
    @Transactional
    public ProjetoResponseDTO criar(ProjetoRequestDTO request) {
        log.info("INICIO criar nome: {}, tipo: {}, pasta: {}",
                request.getNome(), request.getTipo(), request.getPasta());

        String nome = validarNome(request.getNome(), null);
        boolean bat = request.getTipo() == TipoProjeto.BAT;
        String pasta = bat ? validarPastaExistente(request.getPasta()) : validarPasta(request.getPasta(), request.getTipo(), null);
        if (bat) {
            validarCadastroBat(pasta, request.getArquivoBat());
        }
        boolean angular = request.getTipo() == TipoProjeto.ANGULAR;

        ProjetoEntity projeto = new ProjetoEntity();
        projeto.setNome(nome);
        projeto.setTipo(request.getTipo());
        projeto.setPasta(pasta);
        projeto.setArquivoBat(bat ? request.getArquivoBat() : "");
        projeto.setInstallMaxsockets(angular ? MAXSOCKETS_PADRAO_ANGULAR : "");
        projeto.setServePort(angular ? SERVE_PORT_PADRAO_ANGULAR : "");
        projeto.setColecao(colecaoRepository.findById(request.getColecaoId())
                .orElseThrow(() -> new NaoEncontradoException("Collection não encontrada.")));
        projeto.setOrdem(projetoRepository.findByColecaoId(request.getColecaoId()).stream()
                .mapToInt(ProjetoEntity::getOrdem).max().orElse(-1) + 1);
        projeto.setDataCadastro(LocalDateTime.now());
        ProjetoResponseDTO response = converterProjeto.converter(projetoRepository.save(projeto), null);

        log.info("FIM criar nome: {}, tipo: {}, pasta: {}, id retornado: {}",
                request.getNome(), request.getTipo(), request.getPasta(), response.getId());
        return response;
    }

    /** Valida (RN-05) e grava os campos editáveis do projeto. O tipo não muda. */
    @Transactional
    public ProjetoResponseDTO atualizar(Long id, ProjetoAtualizacaoRequestDTO request) {
        log.info("INICIO atualizar id: {}, nome: {}, pasta: {}", id, request.getNome(), request.getPasta());

        ProjetoEntity projeto = obter(id);
        String nome = validarNome(request.getNome(), id);
        if (projeto.getTipo() == TipoProjeto.BAT) {
            projeto.setNome(nome);
            ProjetoResponseDTO response = converterComUltimaExecucao(projetoRepository.save(projeto));
            log.info("FIM atualizar id: {}, nome: {}, pasta: {}, id retornado: {}",
                    id, nome, projeto.getPasta(), response.getId());
            return response;
        }
        String pasta = validarPasta(request.getPasta(), projeto.getTipo(), id);
        String jdk = CaminhoUtil.validarJdk(request.getJdk());
        String pastaMaven = CaminhoUtil.validarMaven(request.getPastaMaven());
        String settingsXml = CaminhoUtil.validarSettingsXml(request.getSettingsXml());

        projeto.setNome(nome);
        projeto.setPasta(pasta);
        projeto.setJdk(jdk);
        projeto.setJavaOpts(validarOpts(request.getJavaOpts(), "opções da JVM"));
        projeto.setPastaMaven(pastaMaven);
        projeto.setSettingsXml(settingsXml);
        projeto.setInstallOpts(validarOpts(request.getInstallOpts(), "opções do npm install"));
        projeto.setBuildOpts(validarOpts(request.getBuildOpts(), "opções do npm run build"));
        projeto.setServeOpts(validarOpts(request.getServeOpts(), "opções do serve"));
        ProjetoResponseDTO response = converterComUltimaExecucao(projetoRepository.save(projeto));

        log.info("FIM atualizar id: {}, nome: {}, pasta: {}, id retornado: {}",
                id, request.getNome(), request.getPasta(), response.getId());
        return response;
    }

    /** Grava as marcações do painel Maven (só projetos Java), na ordem de execução e sem repetidos. */
    @Transactional
    public ProjetoResponseDTO salvarMaven(Long id, MavenRequestDTO request) {
        log.info("INICIO salvarMaven id: {}, objetivos: {}, pularTestes: {}",
                id, request.getObjetivos(), request.isPularTestes());

        ProjetoEntity projeto = obter(id);
        if (projeto.getTipo() != TipoProjeto.JAVA) {
            throw new NegocioException("O painel Maven só se aplica a projetos Java.");
        }
        List<MavenObjetivo> objetivos = request.getObjetivos().stream()
                .map(this::converterObjetivo)
                .distinct()
                .sorted()
                .toList();

        projeto.setMavenObjetivos(objetivos.stream().map(MavenObjetivo::name).collect(Collectors.joining(",")));
        projeto.setMavenPularTestes(request.isPularTestes());
        ProjetoResponseDTO response = converterComUltimaExecucao(projetoRepository.save(projeto));

        log.info("FIM salvarMaven id: {}, objetivos gravados: {}", id, projeto.getMavenObjetivos());
        return response;
    }

    /** Grava o painel npm (só projetos Angular): passos na ordem de execução e sem repetidos, maxsockets e porta. */
    @Transactional
    public ProjetoResponseDTO salvarNpm(Long id, NpmRequestDTO request) {
        log.info("INICIO salvarNpm id: {}, passos: {}", id, request.getPassos());

        ProjetoEntity projeto = obter(id);
        if (projeto.getTipo() != TipoProjeto.ANGULAR) {
            throw new NegocioException("O painel npm só se aplica a projetos Angular.");
        }
        List<NpmPasso> passos = request.getPassos().stream()
                .map(this::converterPasso)
                .distinct()
                .sorted()
                .toList();

        projeto.setNpmPassos(passos.stream().map(NpmPasso::name).collect(Collectors.joining(",")));
        if (request.getMaxsockets() != null) {
            projeto.setInstallMaxsockets(validarInteiro(request.getMaxsockets(), 1, 1000,
                    "O maxsockets deve ser um número inteiro entre 1 e 1000."));
        }
        if (request.getPorta() != null) {
            projeto.setServePort(validarInteiro(request.getPorta(), 1, 65535,
                    "A porta do serve deve ser um número inteiro entre 1 e 65535."));
        }
        ProjetoResponseDTO response = converterComUltimaExecucao(projetoRepository.save(projeto));

        log.info("FIM salvarNpm id: {}, passos gravados: {}", id, projeto.getNpmPassos());
        return response;
    }

    /** Grava o script do package.json escolhido no painel Ações e a porta do npm run (só projetos Angular). */
    @Transactional
    public ProjetoResponseDTO salvarScript(Long id, ScriptRequestDTO request) {
        log.info("INICIO salvarScript id: {}, script: {}", id, request.getScript());

        ProjetoEntity projeto = obter(id);
        if (projeto.getTipo() != TipoProjeto.ANGULAR) {
            throw new NegocioException("Scripts do package.json só se aplicam a projetos Angular.");
        }
        projeto.setNpmScript(packageJsonService.validarScript(projeto, request.getScript()));
        if (request.getPorta() != null) {
            projeto.setNpmScriptPorta(validarInteiro(request.getPorta(), 1, 65535,
                    "A porta do npm run deve ser um número inteiro entre 1 e 65535."));
        }
        ProjetoResponseDTO response = converterComUltimaExecucao(projetoRepository.save(projeto));

        log.info("FIM salvarScript id: {}, script gravado: {}", id, projeto.getNpmScript());
        return response;
    }

    private NpmPasso converterPasso(String nome) {
        try {
            return NpmPasso.valueOf(nome == null ? "" : nome.trim());
        } catch (IllegalArgumentException ex) {
            throw new NegocioException("Passo do npm inválido: " + nome);
        }
    }

    private MavenObjetivo converterObjetivo(String nome) {
        try {
            return MavenObjetivo.valueOf(nome == null ? "" : nome.trim());
        } catch (IllegalArgumentException ex) {
            throw new NegocioException("Objetivo do Maven inválido: " + nome);
        }
    }

    private ProjetoResponseDTO converterComUltimaExecucao(ProjetoEntity projeto) {
        ExecucaoEntity ultima = execucaoRepository
                .findFirstByProjetoIdOrderByInicioDescIdDesc(projeto.getId())
                .orElse(null);
        return converterProjeto.converter(projeto, converterUltima(ultima));
    }

    private ExecucaoResponseDTO converterUltima(ExecucaoEntity execucao) {
        return execucao == null ? null : converterExecucao.converter(execucao);
    }

    /** Nome obrigatório, sem quebras de linha e único sem diferenciar maiúsculas. */
    private String validarNome(String nome, Long idIgnorado) {
        String limpo = nome == null ? "" : nome.trim();
        if (limpo.isEmpty()) {
            throw new NegocioException("O nome do projeto é obrigatório.");
        }
        if (temQuebraDeLinha(limpo)) {
            throw new NegocioException("O nome do projeto não pode ter quebras de linha.");
        }
        boolean duplicado = projetoRepository.findAll().stream()
                .anyMatch(p -> !p.getId().equals(idIgnorado) && p.getNome().equalsIgnoreCase(limpo));
        if (duplicado) {
            throw new NegocioException("Já existe um projeto com o nome \"" + limpo + "\".");
        }
        return limpo;
    }

    /** Pasta existente, não cadastrada em outro projeto e com o marcador do tipo. */
    private String validarPasta(String pasta, TipoProjeto tipo, Long idIgnorado) {
        String normalizada = validarPastaExistente(pasta);
        validarPastaNaoCadastrada(normalizada, idIgnorado);
        String marcador = tipo == TipoProjeto.JAVA ? MARCADOR_JAVA : MARCADOR_ANGULAR;
        if (!Files.isRegularFile(Path.of(normalizada, marcador))) {
            throw new NegocioException("A pasta não tem " + marcador + ", exigido para projeto " + tipo + ".");
        }
        return normalizada;
    }

    private List<ArquivoBatResponseDTO> detectarArquivosBat(String pasta) {
        Set<String> cadastrados = arquivosBatCadastrados();
        try (Stream<Path> arquivos = Files.list(Path.of(pasta))) {
            return arquivos.filter(Files::isRegularFile)
                    .map(arquivo -> arquivo.getFileName().toString())
                    .filter(ArquivoBatUtil::nomeValido)
                    .sorted(String.CASE_INSENSITIVE_ORDER)
                    .map(nome -> ArquivoBatResponseDTO.builder()
                            .nome(nome)
                            .cadastrado(cadastrados.contains(ArquivoBatUtil.identidade(pasta, nome)))
                            .build())
                    .toList();
        } catch (IOException ex) {
            throw new NegocioException("Não foi possível listar os arquivos BAT da pasta.");
        }
    }

    private void validarCadastroBat(String pasta, String nome) {
        if (Files.isRegularFile(Path.of(pasta, MARCADOR_JAVA)) || Files.isRegularFile(Path.of(pasta, MARCADOR_ANGULAR))) {
            throw new NegocioException("A pasta já corresponde a um projeto Java ou Angular.");
        }
        String identidade = ArquivoBatUtil.validarArquivo(pasta, nome).toString().toLowerCase(Locale.ROOT);
        if (arquivosBatCadastrados().contains(identidade)) {
            throw new NegocioException("Este arquivo BAT já está cadastrado.");
        }
    }

    private Set<String> arquivosBatCadastrados() {
        return projetoRepository.findAll().stream()
                .filter(projeto -> projeto.getTipo() == TipoProjeto.BAT)
                .map(projeto -> ArquivoBatUtil.identidade(projeto.getPasta(), projeto.getArquivoBat()))
                .collect(Collectors.toSet());
    }

    private String validarPastaExistente(String pasta) {
        String normalizada = CaminhoUtil.normalizar(pasta);
        if (normalizada.isEmpty()) {
            throw new NegocioException("A pasta do projeto é obrigatória.");
        }
        if (!Files.isDirectory(Path.of(normalizada))) {
            throw new NegocioException("Pasta não encontrada: " + normalizada);
        }
        return normalizada;
    }

    private void validarPastaNaoCadastrada(String pasta, Long idIgnorado) {
        Optional<ProjetoEntity> existente = projetoRepository.findAll().stream()
                .filter(p -> p.getTipo() != TipoProjeto.BAT && !p.getId().equals(idIgnorado)
                        && p.getPasta().equalsIgnoreCase(pasta))
                .findFirst();
        if (existente.isPresent()) {
            throw new NegocioException("A pasta já está cadastrada no projeto \""
                    + existente.get().getNome() + "\".");
        }
    }

    /** Vazio ou inteiro dentro do intervalo; devolve o valor sem espaços. */
    private String validarInteiro(String valor, int minimo, int maximo, String mensagem) {
        String limpo = valor == null ? "" : valor.trim();
        if (limpo.isEmpty()) {
            return "";
        }
        try {
            int numero = Integer.parseInt(limpo);
            if (numero < minimo || numero > maximo) {
                throw new NegocioException(mensagem);
            }
            return String.valueOf(numero);
        } catch (NumberFormatException ex) {
            throw new NegocioException(mensagem);
        }
    }

    private String validarOpts(String opts, String descricao) {
        String limpo = opts == null ? "" : opts.trim();
        if (temQuebraDeLinha(limpo)) {
            throw new NegocioException("O campo " + descricao + " não pode ter quebras de linha.");
        }
        return limpo;
    }

    private boolean temQuebraDeLinha(String texto) {
        return texto.indexOf('\n') >= 0 || texto.indexOf('\r') >= 0;
    }
}
