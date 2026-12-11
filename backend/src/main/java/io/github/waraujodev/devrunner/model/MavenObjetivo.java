package io.github.waraujodev.devrunner.model;

import java.util.Arrays;
import java.util.List;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

/**
 * Objetivos do painel Maven, na ordem em que entram no comando (fases do lifecycle e, por último, plugins).
 * O projeto grava os name() marcados separados por vírgula.
 */
@Getter
@RequiredArgsConstructor
public enum MavenObjetivo {

    CLEAN("clean", false),
    VALIDATE("validate", false),
    COMPILE("compile", false),
    TEST("test", false),
    PACKAGE("package", false),
    VERIFY("verify", false),
    INSTALL("install", false),
    SITE("site", false),
    DEPLOY("deploy", false),
    SPRING_BOOT_RUN("spring-boot:run", true);

    private final String goal;
    private final boolean plugin;

    /** Objetivos gravados no projeto ("CLEAN,INSTALL"), na ordem do enum; nomes desconhecidos são ignorados. */
    public static List<MavenObjetivo> deTexto(String texto) {
        List<String> nomes = texto == null ? List.of() : Arrays.stream(texto.split(",")).map(String::trim).toList();
        return Arrays.stream(values())
                .filter(objetivo -> nomes.contains(objetivo.name()))
                .toList();
    }
}
