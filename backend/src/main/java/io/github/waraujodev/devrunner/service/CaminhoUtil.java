package io.github.waraujodev.devrunner.service;

import java.nio.file.Files;
import java.nio.file.InvalidPathException;
import java.nio.file.Path;

import io.github.waraujodev.devrunner.exception.NegocioException;

/**
 * Normalização e validação de caminhos informados pelo usuário (RN-04).
 * Todos os métodos aceitam vazio/nulo e devolvem "" nesse caso, sem validar.
 */
public final class CaminhoUtil {

    private CaminhoUtil() {
    }

    /**
     * Remove espaços e aspas e devolve o caminho absoluto normalizado; "" se vazio.
     * Lança NegocioException se o caminho for inválido.
     */
    public static String normalizar(String caminho) {
        if (caminho == null) {
            return "";
        }
        String limpo = caminho.trim().replace("\"", "").trim();
        if (limpo.isEmpty()) {
            return "";
        }
        try {
            return Path.of(limpo).toAbsolutePath().normalize().toString();
        } catch (InvalidPathException ex) {
            throw new NegocioException("Caminho inválido: " + limpo);
        }
    }

    /** Valida a pasta principal do Maven (deve conter bin\mvn.cmd); devolve o caminho normalizado. */
    public static String validarMaven(String pasta) {
        String normalizado = normalizar(pasta);
        if (!normalizado.isEmpty() && !Files.isRegularFile(Path.of(normalizado, "bin", "mvn.cmd"))) {
            throw new NegocioException("mvn.cmd não encontrado em " + normalizado
                    + "\\bin. Informe a pasta principal do Maven (a que contém bin).");
        }
        return normalizado;
    }

    /** Valida que o settings.xml é um arquivo existente; devolve o caminho normalizado. */
    public static String validarSettingsXml(String arquivo) {
        String normalizado = normalizar(arquivo);
        if (!normalizado.isEmpty() && !Files.isRegularFile(Path.of(normalizado))) {
            throw new NegocioException("Arquivo settings.xml não encontrado: " + normalizado);
        }
        return normalizado;
    }

    /** Valida a pasta do JDK (deve conter bin\java.exe); devolve o caminho normalizado. */
    public static String validarJdk(String pasta) {
        String normalizado = normalizar(pasta);
        if (!normalizado.isEmpty() && !Files.isRegularFile(Path.of(normalizado, "bin", "java.exe"))) {
            throw new NegocioException("java.exe não encontrado em " + normalizado
                    + "\\bin. Informe a pasta principal do JDK (a que contém bin).");
        }
        return normalizado;
    }
}
