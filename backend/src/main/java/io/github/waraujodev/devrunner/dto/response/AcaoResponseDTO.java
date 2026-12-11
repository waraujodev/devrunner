package io.github.waraujodev.devrunner.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Ação disponível para o projeto, com a prévia do comando.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AcaoResponseDTO {

    /** name() do enum Acao. */
    private String acao;

    private String rotulo;

    private String comando;
}
