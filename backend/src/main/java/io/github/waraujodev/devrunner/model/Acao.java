package io.github.waraujodev.devrunner.model;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

/**
 * Ações disponíveis por tipo de projeto. A execução grava o name() do enum.
 */
@Getter
@RequiredArgsConstructor
public enum Acao {

    JAVA_RUN("Run", TipoProjeto.JAVA),
    SPRING_BOOT_RUN("Spring Boot run", TipoProjeto.JAVA),
    CLEAN_PACKAGE("Clean package", TipoProjeto.JAVA),
    CLEAN_PACKAGE_SKIP_TESTS("Clean package sem testes", TipoProjeto.JAVA),
    CLEAN_INSTALL("Clean install", TipoProjeto.JAVA),
    CLEAN_INSTALL_SKIP_TESTS("Clean install sem testes", TipoProjeto.JAVA),
    NPM_INSTALL("Install", TipoProjeto.ANGULAR),
    NPM_BUILD("Build", TipoProjeto.ANGULAR),
    SERVE("Serve", TipoProjeto.ANGULAR),
    BUILD_SERVE("Build + Serve", TipoProjeto.ANGULAR),
    INSTALAR_SERVE("Instalar serve global", TipoProjeto.ANGULAR);

    private final String rotulo;
    private final TipoProjeto tipo;

    /** Ações que rodam o Maven e exigem pastaMaven e settingsXml configurados. */
    public boolean isMaven() {
        return tipo == TipoProjeto.JAVA && this != JAVA_RUN;
    }
}
