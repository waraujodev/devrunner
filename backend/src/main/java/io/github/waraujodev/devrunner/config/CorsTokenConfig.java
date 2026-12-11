package io.github.waraujodev.devrunner.config;

import java.util.List;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.Ordered;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.web.filter.CorsFilter;

/**
 * Filtros de /api/**: primeiro o CORS (para que até o 401 chegue legível ao renderer), depois o token.
 * CORS aberto a qualquer origem: o renderer roda no ng serve em porta livre (dev) ou file:// (empacotado);
 * a proteção é o token.
 */
@Configuration
public class CorsTokenConfig {

    private static final String API = "/api/*";

    @Bean
    public FilterRegistrationBean<CorsFilter> corsFilter() {
        CorsConfiguration cors = new CorsConfiguration();
        cors.setAllowedOriginPatterns(List.of("*"));
        cors.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        cors.setAllowedHeaders(List.of(TokenFilter.HEADER_TOKEN, "Content-Type"));

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", cors);

        FilterRegistrationBean<CorsFilter> registro = new FilterRegistrationBean<>(new CorsFilter(source));
        registro.addUrlPatterns(API);
        registro.setOrder(Ordered.HIGHEST_PRECEDENCE);
        return registro;
    }

    @Bean
    public FilterRegistrationBean<TokenFilter> tokenFilter(TokenValidador tokenValidador, ObjectMapper objectMapper) {
        FilterRegistrationBean<TokenFilter> registro =
                new FilterRegistrationBean<>(new TokenFilter(tokenValidador, objectMapper));
        registro.addUrlPatterns(API);
        registro.setOrder(Ordered.HIGHEST_PRECEDENCE + 10);
        return registro;
    }
}
