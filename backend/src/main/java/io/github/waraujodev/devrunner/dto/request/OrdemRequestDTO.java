package io.github.waraujodev.devrunner.dto.request;

import java.util.List;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Ids na nova ordem (collections, ou projetos de uma collection).
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OrdemRequestDTO {

    @NotNull(message = "A lista de ids é obrigatória")
    @Size(max = 1000, message = "Informe no máximo 1000 ids")
    private List<Long> ids;
}
