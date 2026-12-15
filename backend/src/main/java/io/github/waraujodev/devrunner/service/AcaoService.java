package io.github.waraujodev.devrunner.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.InvalidPathException;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.TimeUnit;
import java.util.function.Consumer;
import java.util.stream.Stream;

import io.github.waraujodev.devrunner.dto.request.ExecutarAcaoRequestDTO;
import io.github.waraujodev.devrunner.dto.response.AcaoResponseDTO;
import io.github.waraujodev.devrunner.dto.response.ExecucaoResponseDTO;
import io.github.waraujodev.devrunner.exception.NegocioException;
import io.github.waraujodev.devrunner.model.Acao;
import io.github.waraujodev.devrunner.model.ConfiguracaoGlobalEntity;
import io.github.waraujodev.devrunner.model.ExecucaoEntity;
import io.github.waraujodev.devrunner.model.MavenObjetivo;
import io.github.waraujodev.devrunner.model.NpmPasso;
import io.github.waraujodev.devrunner.model.ProjetoEntity;
import io.github.waraujodev.devrunner.repository.ProjetoRepository;
import io.github.waraujodev.devrunner.service.converter.ConverterExecucaoEntityToExecucaoResponseDTO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * Ações Java e Angular dos projetos: prévia dos comandos, opções (jars, dists), validação e disparo.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class AcaoService {

    private static final String PLACEHOLDER_JAR = "<jar>";
    private static final String PLACEHOLDER_DIST = "<dist>";
    private static final String PASTA_TARGET = "target";
    private static final String PASTA_DIST = "dist";
    private static final String INDEX_HTML = "index.html";
    private static final int PROFUNDIDADE_DIST = 6;
    private static final long TIMEOUT_WHERE_SEGUNDOS = 10;

    private final ProjetoService projetoService;
    private final ConfiguracaoGlobalService configuracaoGlobalService;
    private final ComandoService comandoService;
    private final ExecucaoService execucaoService;
    private final ConverterExecucaoEntityToExecucaoResponseDTO converterExecucao;
    private final PackageJsonService packageJsonService;
    private final ProjetoRepository projetoRepository;

    /** Ações do tipo do projeto com a prévia do comando montada com os valores atuais. */
    public List<AcaoResponseDTO> listarAcoes(Long projetoId) {
        log.info("INICIO listarAcoes projetoId: {}", projetoId);

        ProjetoEntity projeto = projetoService.obter(projetoId);
        ConfiguracaoGlobalEntity config = configuracaoGlobalService.obter();
        List<AcaoResponseDTO> acoes = Arrays.stream(Acao.values())
                .filter(a -> a.getTipo() == projeto.getTipo())
                .map(a -> AcaoResponseDTO.builder()
                        .acao(a.name())
                        .rotulo(a.getRotulo())
                        .comando(comandoService.montar(a, projeto, config, PLACEHOLDER_JAR, PLACEHOLDER_DIST,
                                projeto.getInstallMaxsockets(),
                                a == Acao.NPM_SCRIPT ? projeto.getNpmScriptPorta() : projeto.getServePort()))
                        .build())
                .toList();

        log.info("FIM listarAcoes projetoId: {}, quantidade retornada: {}", projetoId, acoes.size());
        return acoes;
    }

    /** Scripts do package.json do projeto Angular, na ordem do arquivo. */
    public List<String> listarScripts(Long projetoId) {
        log.info("INICIO listarScripts projetoId: {}", projetoId);

        List<String> scripts = packageJsonService.listarScripts(projetoService.obter(projetoId));

        log.info("FIM listarScripts projetoId: {}, quantidade retornada: {}", projetoId, scripts.size());
        return scripts;
    }

    /** Nomes dos .jar em target\, ordenados; vazio se a pasta não existir. */
    public List<String> listarJars(Long projetoId) {
        log.info("INICIO listarJars projetoId: {}", projetoId);

        ProjetoEntity projeto = projetoService.obter(projetoId);
        Path target = Path.of(projeto.getPasta(), PASTA_TARGET);
        List<String> jars = List.of();
        if (Files.isDirectory(target)) {
            try (Stream<Path> arquivos = Files.list(target)) {
                jars = arquivos
                        .filter(Files::isRegularFile)
                        .map(p -> p.getFileName().toString())
                        .filter(nome -> nome.toLowerCase(Locale.ROOT).endsWith(".jar"))
                        .sorted(String.CASE_INSENSITIVE_ORDER)
                        .toList();
            } catch (IOException ex) {
                throw new NegocioException("Não foi possível listar a pasta target: " + ex.getMessage());
            }
        }

        log.info("FIM listarJars projetoId: {}, quantidade retornada: {}", projetoId, jars.size());
        return jars;
    }

    /** Pastas sob dist\ com index.html, relativas à pasta do projeto, ordenadas; vazio se não houver. */
    public List<String> listarDists(Long projetoId) {
        log.info("INICIO listarDists projetoId: {}", projetoId);

        ProjetoEntity projeto = projetoService.obter(projetoId);
        List<String> dists = buscarDists(projeto);

        log.info("FIM listarDists projetoId: {}, quantidade retornada: {}", projetoId, dists.size());
        return dists;
    }

    /** Valida e dispara a ação. Para NPM devolve a execução do primeiro passo. */
    public ExecucaoResponseDTO executar(Long projetoId, ExecutarAcaoRequestDTO request) {
        log.info("INICIO executar projetoId: {}, acao: {}", projetoId, request.getAcao());

        ProjetoEntity projeto = projetoService.obter(projetoId);
        ConfiguracaoGlobalEntity config = configuracaoGlobalService.obter();
        Acao acao = converterAcao(request.getAcao());
        if (acao.getTipo() != projeto.getTipo()) {
            throw new NegocioException("A ação " + acao.getRotulo() + " não se aplica a projetos "
                    + projeto.getTipo() + ".");
        }

        ExecucaoEntity execucao = switch (acao.getTipo()) {
            case JAVA -> executarJava(acao, projeto, config, request);
            case ANGULAR -> executarAngular(acao, projeto, config, request);
            case BAT -> executarBat(projeto, request);
        };
        ExecucaoResponseDTO resposta = converterExecucao.converter(execucao);

        log.info("FIM executar projetoId: {}, acao: {}, id retornado: {}", projetoId, acao, resposta.getId());
        return resposta;
    }

    private ExecucaoEntity executarBat(ProjetoEntity projeto, ExecutarAcaoRequestDTO request) {
        ArquivoBatUtil.validarArquivo(projeto.getPasta(), projeto.getArquivoBat());
        projeto.setArgumentosBat(ArquivoBatUtil.validarArgumentos(request.getArgumentosBat()));
        String comando = ArquivoBatUtil.comando(projeto.getArquivoBat());
        return execucaoService.iniciar(projeto, Acao.BAT_RUN.name(), comando, null, null);
    }

    private ExecucaoEntity executarJava(Acao acao, ProjetoEntity projeto, ConfiguracaoGlobalEntity config,
                                        ExecutarAcaoRequestDTO request) {
        if (acao == Acao.MAVEN && MavenObjetivo.deTexto(projeto.getMavenObjetivos()).isEmpty()) {
            throw new NegocioException("Marque ao menos uma opção no painel Maven.");
        }
        if (acao.isMaven()) {
            validarConfiguracaoMaven(projeto, config);
        }
        String jdk = CaminhoUtil.validarJdk(comandoService.jdkEfetivo(projeto, config));
        String jar = acao == Acao.JAVA_RUN ? validarJar(projeto, request.getJar()) : "";
        String comando = comandoService.montar(acao, projeto, config, jar, "", "", "");
        return execucaoService.iniciar(projeto, acao.name(), comando, comandoService.montarEnvJava(jdk), null);
    }

    private ExecucaoEntity executarAngular(Acao acao, ProjetoEntity projeto, ConfiguracaoGlobalEntity config,
                                           ExecutarAcaoRequestDTO request) {
        if (acao == Acao.INSTALAR_SERVE) {
            String comando = comandoService.instalarServe(validarVersao(request.getVersao()));
            return execucaoService.iniciar(projeto, acao.name(), comando, null, null);
        }
        if (acao == Acao.NPM_SCRIPT) {
            String porta = validarInteiro(efetivo(request.getPorta(), projeto.getNpmScriptPorta()),
                    65535, "A porta deve ser um número inteiro entre 1 e 65535.");
            projeto.setNpmScript(packageJsonService.validarScript(projeto, request.getScript()));
            projetoRepository.save(projeto);
            String comando = comandoService.montar(acao, projeto, config, "", "", "", porta);
            return execucaoService.iniciar(projeto, acao.name(), comando, null, null);
        }
        if (acao != Acao.NPM) {
            throw new NegocioException("A ação " + acao.getRotulo() + " é executada pelo painel npm.");
        }

        List<NpmPasso> passos = NpmPasso.deTexto(projeto.getNpmPassos());
        if (passos.isEmpty()) {
            throw new NegocioException("Marque ao menos uma opção no painel npm.");
        }
        String maxsockets = "";
        String porta = "";
        String dist = "";
        if (passos.contains(NpmPasso.INSTALL)) {
            maxsockets = validarInteiro(efetivo(request.getMaxsockets(), projeto.getInstallMaxsockets()),
                    1000, "O maxsockets deve ser um número inteiro entre 1 e 1000.");
        }
        if (passos.contains(NpmPasso.SERVE)) {
            porta = validarInteiro(efetivo(request.getPorta(), projeto.getServePort()),
                    65535, "A porta deve ser um número inteiro entre 1 e 65535.");
            validarServeInstalado();
            if (passos.contains(NpmPasso.BUILD)) {
                // A dist só existe depois do build: resolvida quando o serve for iniciar.
                dist = limpo(request.getDist());
                if (!dist.isEmpty()) {
                    validarFormatoDist(dist);
                }
            } else {
                dist = validarDist(projeto, request.getDist());
            }
        }
        return iniciarPasso(projeto, config, passos, 0, maxsockets, porta, dist);
    }

    /**
     * Inicia o passo do painel npm e, se ele terminar com código 0, o passo seguinte (RN-08).
     * Parar ou erro em um passo encerra a sequência.
     */
    private ExecucaoEntity iniciarPasso(ProjetoEntity projeto, ConfiguracaoGlobalEntity config, List<NpmPasso> passos,
                                        int indice, String maxsockets, String porta, String distPedida) {
        NpmPasso passo = passos.get(indice);
        String dist = "";
        if (passo == NpmPasso.SERVE) {
            dist = passos.contains(NpmPasso.BUILD) ? resolverDistAposBuild(projeto, distPedida) : distPedida;
            if (dist == null) {
                throw new NegocioException("Nenhuma pasta única com index.html em dist após o build.");
            }
        }
        String comando = comandoService.montar(passo.getAcao(), projeto, config, "", dist,
                passo == NpmPasso.INSTALL ? maxsockets : "", passo == NpmPasso.SERVE ? porta : "");

        Consumer<ExecucaoEntity> aoTerminar = indice + 1 >= passos.size() ? null : fim -> {
            if (!Integer.valueOf(0).equals(fim.getCodigoSaida())) {
                log.info("npm: passo {} (execução {}) terminou com código {}; sequência encerrada.",
                        passo, fim.getId(), fim.getCodigoSaida());
                return;
            }
            try {
                iniciarPasso(projeto, config, passos, indice + 1, maxsockets, porta, distPedida);
            } catch (NegocioException ex) {
                log.warn("npm: não foi possível iniciar o passo {} do projeto {}: {}",
                        passos.get(indice + 1), projeto.getId(), ex.getMessage());
            }
        };
        return execucaoService.iniciar(projeto, passo.getAcao().name(), comando, null, aoTerminar);
    }

    /** Dist informada e existente; senão a única pasta com index.html; senão null. */
    private String resolverDistAposBuild(ProjetoEntity projeto, String distPedida) {
        if (!distPedida.isEmpty()) {
            try {
                return validarDist(projeto, distPedida);
            } catch (NegocioException ex) {
                log.warn("Build + Serve: dist informada inválida após o build: {}", ex.getMessage());
            }
        }
        List<String> dists = buscarDists(projeto);
        return dists.size() == 1 ? dists.get(0) : null;
    }

    private List<String> buscarDists(ProjetoEntity projeto) {
        Path pasta = Path.of(projeto.getPasta());
        Path dist = pasta.resolve(PASTA_DIST);
        if (!Files.isDirectory(dist)) {
            return List.of();
        }
        try (Stream<Path> caminhos = Files.walk(dist, PROFUNDIDADE_DIST)) {
            return caminhos
                    .filter(Files::isDirectory)
                    .filter(p -> Files.isRegularFile(p.resolve(INDEX_HTML)))
                    .map(p -> pasta.relativize(p).toString())
                    .sorted(String.CASE_INSENSITIVE_ORDER)
                    .toList();
        } catch (IOException ex) {
            throw new NegocioException("Não foi possível listar a pasta dist: " + ex.getMessage());
        }
    }

    private Acao converterAcao(String acao) {
        try {
            return Acao.valueOf(limpo(acao));
        } catch (IllegalArgumentException ex) {
            throw new NegocioException("Ação inválida: " + acao);
        }
    }

    /**
     * Pasta do Maven e settings.xml (do projeto ou geral) são opcionais: vazios, usa o mvn do PATH e o settings padrão do Maven.
     * Preenchidos, precisam ser válidos.
     */
    private void validarConfiguracaoMaven(ProjetoEntity projeto, ConfiguracaoGlobalEntity config) {
        String orientacao = " Confira as Configurações gerais ou as do projeto.";
        String pastaMaven = comandoService.pastaMavenEfetiva(projeto, config);
        if (pastaMaven.isEmpty() && !existeNoPath("mvn")) {
            throw new NegocioException("Maven não encontrado no PATH. Configure a pasta do Maven nas "
                    + "Configurações gerais ou nas do projeto, ou adicione o Maven ao PATH.");
        }
        try {
            CaminhoUtil.validarMaven(pastaMaven);
            CaminhoUtil.validarSettingsXml(comandoService.settingsXmlEfetivo(projeto, config));
        } catch (NegocioException ex) {
            throw new NegocioException(ex.getMessage() + orientacao);
        }
    }

    private String validarJar(ProjetoEntity projeto, String jarInformado) {
        String jar = limpo(jarInformado);
        if (jar.isEmpty()) {
            throw new NegocioException("Selecione o jar a executar.");
        }
        if (jar.contains("\\") || jar.contains("/") || jar.contains("..") || jar.contains(":")) {
            throw new NegocioException("Informe apenas o nome do jar, sem pastas.");
        }
        if (!Files.isRegularFile(Path.of(projeto.getPasta(), PASTA_TARGET, jar))) {
            throw new NegocioException("Jar não encontrado em target: " + jar);
        }
        return jar;
    }

    /** Valida a dist e devolve o caminho relativo normalizado (ex.: dist\app\browser). */
    private String validarDist(ProjetoEntity projeto, String distInformada) {
        String dist = limpo(distInformada);
        if (dist.isEmpty()) {
            throw new NegocioException("Selecione a pasta dist a servir.");
        }
        validarFormatoDist(dist);
        Path pasta = Path.of(projeto.getPasta()).toAbsolutePath().normalize();
        Path base = pasta.resolve(PASTA_DIST);
        Path alvo = pasta.resolve(dist).normalize();
        if (!alvo.startsWith(base) || !Files.isDirectory(alvo)) {
            throw new NegocioException("Pasta não encontrada sob dist: " + dist);
        }
        if (!Files.isRegularFile(alvo.resolve(INDEX_HTML))) {
            throw new NegocioException("A pasta " + dist + " não contém index.html.");
        }
        return pasta.relativize(alvo).toString();
    }

    private void validarFormatoDist(String dist) {
        try {
            if (dist.contains("..") || dist.contains(":") || dist.startsWith("\\") || dist.startsWith("/")
                    || Path.of(dist).isAbsolute()) {
                throw new NegocioException("A pasta dist deve ser relativa à pasta do projeto, sem \"..\".");
            }
        } catch (InvalidPathException ex) {
            throw new NegocioException("Pasta dist inválida: " + dist);
        }
    }

    /** null = valor do projeto; "" = sem o parâmetro. */
    private String efetivo(String informado, String doProjeto) {
        return informado == null ? limpo(doProjeto) : limpo(informado);
    }

    /** Vazio ou inteiro de 1 até o máximo (RNF-06). */
    private String validarInteiro(String valor, int maximo, String mensagem) {
        if (valor.isEmpty()) {
            return valor;
        }
        if (!valor.matches("\\d{1,6}")) {
            throw new NegocioException(mensagem);
        }
        int numero = Integer.parseInt(valor);
        if (numero < 1 || numero > maximo) {
            throw new NegocioException(mensagem);
        }
        return String.valueOf(numero);
    }

    /** Vazia (latest) ou versão/tag do npm, sem caracteres especiais do cmd. */
    private String validarVersao(String versao) {
        String limpo = limpo(versao);
        if (!limpo.isEmpty() && !limpo.matches("[0-9A-Za-z.~-]+")) {
            throw new NegocioException("Versão do serve inválida: " + limpo);
        }
        return limpo;
    }

    private void validarServeInstalado() {
        if (!existeNoPath("serve")) {
            throw new NegocioException("O serve não está instalado. Use a ação Instalar serve global.");
        }
    }

    /** Verifica com "where" se o programa é encontrado no PATH do ambiente. */
    private boolean existeNoPath(String programa) {
        boolean instalado;
        try {
            Process processo = new ProcessBuilder("cmd", "/c", "where", programa)
                    .redirectErrorStream(true)
                    .redirectOutput(ProcessBuilder.Redirect.DISCARD)
                    .start();
            processo.getOutputStream().close();
            if (processo.waitFor(TIMEOUT_WHERE_SEGUNDOS, TimeUnit.SECONDS)) {
                instalado = processo.exitValue() == 0;
            } else {
                processo.destroyForcibly();
                instalado = false;
            }
        } catch (IOException ex) {
            instalado = false;
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            instalado = false;
        }
        return instalado;
    }

    private String limpo(String valor) {
        return valor == null ? "" : valor.trim();
    }
}
