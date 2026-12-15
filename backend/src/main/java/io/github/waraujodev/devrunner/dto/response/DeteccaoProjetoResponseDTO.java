package io.github.waraujodev.devrunner.dto.response;

import java.util.List;


import io.github.waraujodev.devrunner.model.TipoProjeto;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Resultado da detecção de uma pasta de projeto.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DeteccaoProjetoResponseDTO {

    private String pasta;

    private String nomeSugerido;

    private List<TipoProjeto> tipos;
    private List<ArquivoBatResponseDTO> arquivosBat;
}
