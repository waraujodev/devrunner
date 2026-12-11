package io.github.waraujodev.devrunner.config;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.env.EnvironmentPostProcessor;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.util.StringUtils;

/**
 * Cria a pasta de dados e a subpasta de logs antes de o datasource e o logging inicializarem.
 * Registrado em META-INF/spring.factories.
 */
public class PastaDadosEnvironmentPostProcessor implements EnvironmentPostProcessor {

    @Override
    public void postProcessEnvironment(ConfigurableEnvironment environment, SpringApplication application) {
        String pastaDados = environment.getProperty("devrunner.pasta-dados");
        if (!StringUtils.hasText(pastaDados)) {
            return;
        }
        try {
            Files.createDirectories(Path.of(pastaDados, "logs"));
        } catch (IOException e) {
            throw new UncheckedIOException("Não foi possível criar a pasta de dados: " + pastaDados, e);
        }
    }
}
