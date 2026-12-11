package io.github.waraujodev.devrunner.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Quantidade de execuções no histórico e soma do tamanho dos logs, em bytes.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ResumoLogsResponseDTO {

    private long quantidade;

    private long bytes;
}
