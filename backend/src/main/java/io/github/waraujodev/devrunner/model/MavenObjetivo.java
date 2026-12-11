package io.github.waraujodev.devrunner.model;

import java.util.Arrays;
import java.util.List;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

/**
 * Fases do lifecycle do painel Maven, na ordem em que entram no comando.
 * O projeto grava os name() marcados separados por vírgula.
 */
@Getter
@RequiredArgsConstructor
public enum MavenObjetivo {

    CLEAN("clean"),
    VALIDATE("validate"),
    COMPILE("compile"),
    TEST("test"),
    PACKAGE("package"),
    VERIFY("verify"),
    INSTALL("install"),
    SITE("site"),
    DEPLOY("deploy");

    private final String goal;

    /** Objetivos gravados no projeto ("CLEAN,INSTALL"), na ordem do enum; nomes desconhecidos são ignorados. */
    public static List<MavenObjetivo> deTexto(String texto) {
        List<String> nomes = texto == null ? List.of() : Arrays.stream(texto.split(",")).map(String::trim).toList();
        return Arrays.stream(values())
                .filter(objetivo -> nomes.contains(objetivo.name()))
                .toList();
    }
}
