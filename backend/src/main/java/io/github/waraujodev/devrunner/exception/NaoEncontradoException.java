package io.github.waraujodev.devrunner.exception;

/**
 * Recurso não encontrado; vira 404.
 */
public class NaoEncontradoException extends RuntimeException {

    public NaoEncontradoException(String mensagem) {
        super(mensagem);
    }
}
