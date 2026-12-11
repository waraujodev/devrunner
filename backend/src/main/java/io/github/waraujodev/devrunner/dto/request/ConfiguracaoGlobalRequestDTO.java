package io.github.waraujodev.devrunner.dto.request;

import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Configuração global a ser gravada. Campos vazios ou nulos são aceitos.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ConfiguracaoGlobalRequestDTO {

    @Size(max = 1000, message = "A pasta do Maven deve ter no máximo 1000 caracteres")
    private String pastaMaven;

    @Size(max = 1000, message = "O caminho do settings.xml deve ter no máximo 1000 caracteres")
    private String settingsXml;

    @Size(max = 1000, message = "O caminho do JDK padrão deve ter no máximo 1000 caracteres")
    private String jdkPadrao;

    @Size(max = 2000, message = "O java.opts padrão deve ter no máximo 2000 caracteres")
    private String javaOptsPadrao;

    /** null = mantém o valor gravado. */
    private Boolean logsNaBarraStatus;
}
