package io.github.waraujodev.devrunner.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Execução em andamento, usada pelo Electron para confirmar o fechamento do app.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ExecucaoRodandoResponseDTO {

    private Long execucaoId;

    private Long projetoId;

    private String projetoNome;

    /** name() do enum Acao gravado na execução. */
    private String acao;

    /** Rótulo do enum Acao; o próprio nome se não corresponder a um enum. */
    private String rotulo;
}
