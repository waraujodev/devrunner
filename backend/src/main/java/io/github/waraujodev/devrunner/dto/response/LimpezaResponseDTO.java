package io.github.waraujodev.devrunner.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Resultado da limpeza do histórico: itens apagados e itens mantidos (em andamento ou bloqueados).
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LimpezaResponseDTO {

    private int apagados;

    private int mantidos;
}
