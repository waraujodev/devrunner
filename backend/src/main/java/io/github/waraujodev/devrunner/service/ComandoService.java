package io.github.waraujodev.devrunner.service;

import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.stream.Collectors;

import io.github.waraujodev.devrunner.model.Acao;
import io.github.waraujodev.devrunner.model.ConfiguracaoGlobalEntity;
import io.github.waraujodev.devrunner.model.MavenObjetivo;
import io.github.waraujodev.devrunner.model.NpmPasso;
import io.github.waraujodev.devrunner.model.ProjetoEntity;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * Monta os comandos das ações (RN-06, RN-07). Não valida: a validação fica no AcaoService.
 */
@Service
@Slf4j
public class ComandoService {

    private static final String ESPECIAIS_CMD = ".*[\\s&()\\[\\]{}^=;!'+,~].*";

    /**
     * Monta o comando da ação. jar e dist já resolvidos (ou placeholders na prévia);
     * maxsockets e porta já efetivos ("" = sem o parâmetro).
     * NPM devolve os passos marcados unidos por " && " (uso de prévia; cada passo é executado separadamente).
     */
    public String montar(Acao acao, ProjetoEntity projeto, ConfiguracaoGlobalEntity config,
                         String jar, String dist, String maxsockets, String porta) {
        log.info("INICIO montar acao: {}, projetoId: {}, jar: {}, dist: {}, maxsockets: {}, porta: {}",
                acao, projeto.getId(), jar, dist, maxsockets, porta);

        String comando = switch (acao) {
            case BAT_RUN -> ArquivoBatUtil.comando(projeto.getArquivoBat());
            case JAVA_RUN -> juntar("java", javaOptsEfetivo(projeto, config), "-jar",
                    aspas("target\\" + limpo(jar)));
            case SPRING_BOOT_RUN -> maven(projeto, config, "spring-boot:run");
            case MAVEN -> maven(projeto, config, juntar(goalsMaven(projeto), projeto.isMavenPularTestes() ? "-DskipTests" : ""));
            case NPM_INSTALL -> juntar("npm install",
                    limpo(maxsockets).isEmpty() ? "" : "--maxsockets " + limpo(maxsockets),
                    limpo(projeto.getInstallOpts()));
            case NPM_BUILD -> juntar("npm run build", limpo(projeto.getBuildOpts()));
            case SERVE -> serve(projeto, dist, porta);
            case NPM -> NpmPasso.deTexto(projeto.getNpmPassos()).stream()
                    .map(passo -> montar(passo.getAcao(), projeto, config, jar, dist, maxsockets, porta))
                    .collect(Collectors.joining(" && "));
            case NPM_SCRIPT -> juntar("npm run",
                    limpo(projeto.getNpmScript()).isEmpty() ? "<script>" : limpo(projeto.getNpmScript()),
                    limpo(porta).isEmpty() ? "" : "-- --port " + limpo(porta));
            case INSTALAR_SERVE -> instalarServe("");
        };

        log.info("FIM montar acao: {}, projetoId: {}, comando retornado: {}", acao, projeto.getId(), comando);
        return comando;
    }

    /** Instala o serve global na versão pedida (já validada); vazia = latest. */
    public String instalarServe(String versao) {
        return "npm install -g serve@" + (limpo(versao).isEmpty() ? "latest" : limpo(versao));
    }

    /** JDK efetivo: do projeto, senão o padrão global, senão "" (JDK do sistema). */
    public String jdkEfetivo(ProjetoEntity projeto, ConfiguracaoGlobalEntity config) {
        log.info("INICIO jdkEfetivo projetoId: {}", projeto.getId());

        String jdk = limpo(projeto.getJdk()).isEmpty() ? limpo(config.getJdkPadrao()) : limpo(projeto.getJdk());

        log.info("FIM jdkEfetivo projetoId: {}, jdk retornado: {}", projeto.getId(), jdk);
        return jdk;
    }

    /** Variáveis extras das ações Java: JAVA_HOME e PATH com o bin do JDK na frente; vazio se sem JDK. */
    public Map<String, String> montarEnvJava(String jdk) {
        log.info("INICIO montarEnvJava jdk: {}", jdk);

        Map<String, String> env = new LinkedHashMap<>();
        if (!limpo(jdk).isEmpty()) {
            String pathAtual = System.getenv("PATH");
            env.put("JAVA_HOME", jdk);
            env.put("PATH", jdk + "\\bin" + (pathAtual == null || pathAtual.isEmpty() ? "" : ";" + pathAtual));
        }

        log.info("FIM montarEnvJava jdk: {}, quantidade retornada: {}", jdk, env.size());
        return env;
    }

    private String javaOptsEfetivo(ProjetoEntity projeto, ConfiguracaoGlobalEntity config) {
        String opts = limpo(projeto.getJavaOpts());
        return opts.isEmpty() ? limpo(config.getJavaOptsPadrao()) : opts;
    }

    /** settings.xml efetivo: o do projeto, senão o das Configurações gerais, senão "" (padrão do Maven). */
    public String settingsXmlEfetivo(ProjetoEntity projeto, ConfiguracaoGlobalEntity config) {
        String doProjeto = limpo(projeto.getSettingsXml());
        return doProjeto.isEmpty() ? limpo(config.getSettingsXml()) : doProjeto;
    }

    /** Pasta do Maven efetiva: a do projeto, senão a das Configurações gerais, senão "" (mvn do PATH). */
    public String pastaMavenEfetiva(ProjetoEntity projeto, ConfiguracaoGlobalEntity config) {
        String doProjeto = limpo(projeto.getPastaMaven());
        return doProjeto.isEmpty() ? limpo(config.getPastaMaven()) : doProjeto;
    }

    /** Maven efetivo ou, se vazio, o mvn do PATH; -s só quando há settings.xml efetivo. */
    private String maven(ProjetoEntity projeto, ConfiguracaoGlobalEntity config, String goals) {
        String pasta = pastaMavenEfetiva(projeto, config);
        String settings = settingsXmlEfetivo(projeto, config);
        String executavel = pasta.isEmpty() ? "mvn" : aspas(pasta + "\\bin\\mvn.cmd");
        return juntar(executavel, settings.isEmpty() ? "" : "-s " + aspas(settings), goals);
    }

    /** Goals marcados no painel Maven do projeto, na ordem de execução (ex.: "clean install"). */
    private String goalsMaven(ProjetoEntity projeto) {
        return MavenObjetivo.deTexto(projeto.getMavenObjetivos()).stream()
                .map(MavenObjetivo::getGoal)
                .collect(Collectors.joining(" "));
    }

    private String serve(ProjetoEntity projeto, String dist, String porta) {
        return juntar("serve -s", aspas(limpo(dist)),
                limpo(porta).isEmpty() ? "" : "-l " + limpo(porta),
                limpo(projeto.getServeOpts()));
    }

    /** Envolve em aspas quando houver espaço ou caractere especial do cmd. */
    private String aspas(String valor) {
        return valor.matches(ESPECIAIS_CMD) ? "\"" + valor + "\"" : valor;
    }

    /** Junta as partes não vazias com um espaço. */
    private String juntar(String... partes) {
        return Arrays.stream(partes)
                .map(this::limpo)
                .filter(p -> !p.isEmpty())
                .collect(Collectors.joining(" "));
    }

    private String limpo(String valor) {
        return valor == null ? "" : valor.trim();
    }
}
