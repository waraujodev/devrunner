package io.github.waraujodev.devrunner.websocket;

import java.io.IOException;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

/**
 * Guarda as sessões abertas em /ws e publica mensagens para todas.
 * O conteúdo das mensagens (eventos de execução) vem na SPEC-06.
 */
@Slf4j
@Component
public class ExecucaoWebSocketHandler extends TextWebSocketHandler {

    private final Set<WebSocketSession> sessoes = ConcurrentHashMap.newKeySet();

    @Override
    public void afterConnectionEstablished(WebSocketSession session) {
        sessoes.add(session);
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        sessoes.remove(session);
    }

    @Override
    public void handleTransportError(WebSocketSession session, Throwable exception) {
        sessoes.remove(session);
    }

    public void publicar(String json) {
        TextMessage mensagem = new TextMessage(json);
        for (WebSocketSession sessao : sessoes) {
            if (!sessao.isOpen()) {
                sessoes.remove(sessao);
                continue;
            }
            // WebSocketSession não aceita envios concorrentes; sincroniza por sessão
            synchronized (sessao) {
                try {
                    sessao.sendMessage(mensagem);
                } catch (IOException | IllegalStateException e) {
                    log.warn("Falha ao enviar mensagem para a sessão {}: {}", sessao.getId(), e.getMessage());
                }
            }
        }
    }
}
