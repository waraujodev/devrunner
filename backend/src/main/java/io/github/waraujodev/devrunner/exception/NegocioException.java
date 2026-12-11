package io.github.waraujodev.devrunner.exception;

/**
 * Violação de regra de negócio; vira 400.
 */
public class NegocioException extends RuntimeException {

    public NegocioException(String mensagem) {
        super(mensagem);
    }
}
