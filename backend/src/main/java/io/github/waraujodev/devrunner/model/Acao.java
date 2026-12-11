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
    /** Objetivos marcados no painel Maven do projeto (ver MavenObjetivo). */
    MAVEN("Maven", TipoProjeto.JAVA),
    NPM_INSTALL("Install", TipoProjeto.ANGULAR),
    NPM_BUILD("Build", TipoProjeto.ANGULAR),
    SERVE("Serve", TipoProjeto.ANGULAR),
    BUILD_SERVE("Build + Serve", TipoProjeto.ANGULAR),
    INSTALAR_SERVE("Instalar serve global", TipoProjeto.ANGULAR);

    private final String rotulo;
    private final TipoProjeto tipo;

    /** Ações que rodam o Maven (configurado na aba Configuração ou o do PATH). */
    public boolean isMaven() {
        return this == MAVEN;
    }
}
