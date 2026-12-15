package io.github.waraujodev.devrunner.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Locale;

import io.github.waraujodev.devrunner.exception.NegocioException;

final class ArquivoBatUtil {

    private static final String CARACTERES_NOME_INVALIDOS = "\\/:*?\"<>|";
    private static final String METACARACTERES_CMD = "&|<>()^%!";

    private ArquivoBatUtil() {
    }

    static boolean nomeValido(String nome) {
        return nome != null && nome.length() <= 255 && nome.toLowerCase(Locale.ROOT).endsWith(".bat")
                && nome.chars().noneMatch(c -> Character.isISOControl(c) || CARACTERES_NOME_INVALIDOS.indexOf(c) >= 0);
    }

    static void validarNome(String nome) {
        if (!nomeValido(nome)) {
            throw new NegocioException("Informe um nome de arquivo BAT válido dentro da pasta do projeto.");
        }
    }

    static Path validarArquivo(String pasta, String nome) {
        validarNome(nome);
        Path arquivo = Path.of(pasta, nome);
        if (!Files.isRegularFile(arquivo)) {
            throw new NegocioException("Arquivo BAT não encontrado: " + nome + ".");
        }
        try {
            Path real = arquivo.toRealPath();
            if (!real.getParent().equals(Path.of(pasta).toRealPath())
                    || !real.getFileName().toString().toLowerCase(Locale.ROOT).endsWith(".bat")) {
                throw new NegocioException("O arquivo BAT precisa estar na pasta do projeto.");
            }
            return real;
        } catch (IOException ex) {
            throw new NegocioException("Não foi possível acessar o arquivo BAT: " + nome + ".");
        }
    }

    static String identidade(String pasta, String nome) {
        validarNome(nome);
        Path arquivo = Path.of(pasta, nome);
        try {
            return arquivo.toRealPath().toString().toLowerCase(Locale.ROOT);
        } catch (IOException ex) {
            return arquivo.toAbsolutePath().normalize().toString().toLowerCase(Locale.ROOT);
        }
    }

    static String validarArgumentos(String argumentos) {
        String texto = argumentos == null ? "" : argumentos.strip();
        if (argumentos != null && (argumentos.length() > 4000
                || argumentos.chars().anyMatch(c -> Character.isISOControl(c) || METACARACTERES_CMD.indexOf(c) >= 0)
                || texto.chars().filter(c -> c == '"').count() % 2 != 0)) {
            throw new NegocioException("Informe argumentos em uma linha, separados por espaços. Use aspas duplas "
                    + "para valores com espaços. Os caracteres & | < > ( ) ^ % ! não são permitidos.");
        }
        return texto;
    }

    static String comando(String nome) {
        return "\".\\" + nome + "\"";
    }
}
