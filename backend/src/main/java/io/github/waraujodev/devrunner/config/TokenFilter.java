package io.github.waraujodev.devrunner.config;

import java.io.IOException;

import com.fasterxml.jackson.databind.ObjectMapper;
import io.github.waraujodev.devrunner.dto.response.ErroResponseDTO;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Exige o header X-DevRunner-Token em toda requisição /api/**. Preflight (OPTIONS) passa.
 * Registrado em CorsTokenConfig, depois do filtro de CORS.
 */
@RequiredArgsConstructor
public class TokenFilter extends OncePerRequestFilter {

    public static final String HEADER_TOKEN = "X-DevRunner-Token";

    private final TokenValidador tokenValidador;
    private final ObjectMapper objectMapper;

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return HttpMethod.OPTIONS.matches(request.getMethod());
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        if (tokenValidador.valido(request.getHeader(HEADER_TOKEN))) {
            filterChain.doFilter(request, response);
            return;
        }
        response.setStatus(HttpStatus.UNAUTHORIZED.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");
        objectMapper.writeValue(response.getWriter(), new ErroResponseDTO("Token inválido."));
    }
}
