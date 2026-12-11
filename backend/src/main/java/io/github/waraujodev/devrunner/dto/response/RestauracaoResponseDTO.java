package io.github.waraujodev.devrunner.dto.response;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Resultado da restauração de um backup.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RestauracaoResponseDTO {

    private int colecoes;

    private int projetos;

    /** Projetos restaurados cuja pasta não existe nesta máquina. */
    private List<String> pastasInexistentes;
}
