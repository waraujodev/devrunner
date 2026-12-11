package io.github.waraujodev.devrunner.config;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/**
 * Propriedades do DevRunner. Se o token estiver vazio, a inicialização falha com a mensagem abaixo.
 */
@Getter
@Setter
@Validated
@ConfigurationProperties(prefix = "devrunner")
public class DevRunnerProperties {

    @NotBlank(message = "A pasta de dados (devrunner.pasta-dados) é obrigatória")
    private String pastaDados;

    @NotBlank(message = "A variável de ambiente DEVRUNNER_TOKEN é obrigatória para iniciar o backend")
    private String token;
}
