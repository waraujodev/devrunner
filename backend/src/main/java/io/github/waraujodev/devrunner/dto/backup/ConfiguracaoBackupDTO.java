package io.github.waraujodev.devrunner.dto.backup;

import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Configurações gerais no arquivo de backup.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ConfiguracaoBackupDTO {

    @Size(max = 1000)
    private String pastaMaven;

    @Size(max = 1000)
    private String settingsXml;

    @Size(max = 1000)
    private String jdkPadrao;

    @Size(max = 2000)
    private String javaOptsPadrao;

    private boolean logsNaBarraStatus;
}
