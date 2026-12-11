package io.github.waraujodev.devrunner.config;

import io.github.waraujodev.devrunner.websocket.ExecucaoWebSocketHandler;
import io.github.waraujodev.devrunner.websocket.TokenHandshakeInterceptor;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

/**
 * WebSocket puro (sem STOMP) em /ws, protegido por token no handshake.
 */
@Configuration
@EnableWebSocket
@RequiredArgsConstructor
public class WebSocketConfig implements WebSocketConfigurer {

    private final ExecucaoWebSocketHandler execucaoWebSocketHandler;
    private final TokenHandshakeInterceptor tokenHandshakeInterceptor;

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(execucaoWebSocketHandler, "/ws")
                .addInterceptors(tokenHandshakeInterceptor)
                .setAllowedOriginPatterns("*");
    }
}
