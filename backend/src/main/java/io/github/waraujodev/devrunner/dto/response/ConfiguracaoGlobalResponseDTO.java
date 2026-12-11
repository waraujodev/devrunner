package io.github.waraujodev.devrunner.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Configuração global devolvida pela API.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ConfiguracaoGlobalResponseDTO {

    private String pastaMaven;

    private String settingsXml;

    private String jdkPadrao;

    private String javaOptsPadrao;

    private boolean logsNaBarraStatus;
}
