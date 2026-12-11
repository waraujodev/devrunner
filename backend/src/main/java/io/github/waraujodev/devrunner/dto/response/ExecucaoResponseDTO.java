package io.github.waraujodev.devrunner.dto.response;

import java.time.LocalDateTime;

import io.github.waraujodev.devrunner.model.StatusExecucao;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Execução devolvida pela API e pelas mensagens do WebSocket.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ExecucaoResponseDTO {

    private Long id;

    private Long projetoId;

    private String acao;

    private String comando;

    private String pasta;

    private LocalDateTime inicio;

    private LocalDateTime fim;

    private Integer codigoSaida;

    private StatusExecucao status;

    /** Fim (ou agora, se ainda rodando) menos início. */
    private Long duracaoSegundos;

    /** Tamanho do arquivo de log em bytes (0 se não existir). */
    private long tamanhoLog;
}
