package io.github.waraujodev.devrunner.dto.request;

import io.github.waraujodev.devrunner.model.TipoProjeto;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Projeto a ser cadastrado.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProjetoRequestDTO {

    @Size(max = 200, message = "O nome do projeto deve ter no máximo 200 caracteres")
    private String nome;

    @NotNull(message = "O tipo do projeto é obrigatório")
    private TipoProjeto tipo;

    @Size(max = 1000, message = "A pasta do projeto deve ter no máximo 1000 caracteres")
    private String pasta;

    @Size(max = 255, message = "O nome do arquivo BAT deve ter no máximo 255 caracteres")
    private String arquivoBat;

    @NotNull(message = "A collection do projeto é obrigatória")
    private Long colecaoId;
}
