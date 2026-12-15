package io.github.waraujodev.devrunner.model;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

/**
 * Ações disponíveis por tipo de projeto. A execução grava o name() do enum.
 */
@Getter
@RequiredArgsConstructor
public enum Acao {

    BAT_RUN("Executar", TipoProjeto.BAT),
    JAVA_RUN("Run", TipoProjeto.JAVA),
    SPRING_BOOT_RUN("Spring Boot run", TipoProjeto.JAVA),
    /** Objetivos marcados no painel Maven do projeto (ver MavenObjetivo). */
    MAVEN("Maven", TipoProjeto.JAVA),
    /** Passos marcados no painel npm do projeto (ver NpmPasso); cada passo grava a sua própria execução. */
    NPM("npm", TipoProjeto.ANGULAR),
    /** Passos do painel npm: não são executados diretamente, só como parte da ação NPM. */
    NPM_INSTALL("Install", TipoProjeto.ANGULAR),
    NPM_BUILD("Build", TipoProjeto.ANGULAR),
    SERVE("Serve", TipoProjeto.ANGULAR),
    /** Script do package.json escolhido no painel Ações (npm run <script>). */
    NPM_SCRIPT("Script", TipoProjeto.ANGULAR),
    INSTALAR_SERVE("Instalar serve global", TipoProjeto.ANGULAR);

    private final String rotulo;
    private final TipoProjeto tipo;

    /** Ações que rodam o Maven (configurado na aba Configuração ou o do PATH). */
    public boolean isMaven() {
        return this == MAVEN || this == SPRING_BOOT_RUN;
    }
}
