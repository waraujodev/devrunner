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
 * Marcações do painel npm de um projeto Angular: name() dos NpmPasso.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NpmRequestDTO {

    @NotNull(message = "Os passos do npm são obrigatórios")
    @Size(max = 10, message = "Informe no máximo 10 passos do npm")
    private List<String> passos;
}
