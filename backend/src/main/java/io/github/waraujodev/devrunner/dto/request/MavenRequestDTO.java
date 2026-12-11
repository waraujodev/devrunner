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
 * Marcações do painel Maven de um projeto Java: name() dos MavenObjetivo e o "pular testes".
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MavenRequestDTO {

    @NotNull(message = "Os objetivos do Maven são obrigatórios")
    @Size(max = 20, message = "Informe no máximo 20 objetivos do Maven")
    private List<String> objetivos;

    private boolean pularTestes;
}
