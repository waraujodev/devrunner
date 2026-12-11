package io.github.waraujodev.devrunner.config;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * Valida o token de acesso, compartilhado pelo filtro REST e pelo handshake do WebSocket.
 */
@Component
@RequiredArgsConstructor
public class TokenValidador {

    private final DevRunnerProperties devRunnerProperties;

    /** Comparação em tempo constante para não vazar informação por tempo de resposta. */
    public boolean valido(String tokenRecebido) {
        if (tokenRecebido == null) {
            return false;
        }
        byte[] esperado = devRunnerProperties.getToken().getBytes(StandardCharsets.UTF_8);
        byte[] recebido = tokenRecebido.getBytes(StandardCharsets.UTF_8);
        return MessageDigest.isEqual(esperado, recebido);
    }
}
