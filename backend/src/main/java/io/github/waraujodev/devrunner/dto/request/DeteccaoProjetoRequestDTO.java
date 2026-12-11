package io.github.waraujodev.devrunner.dto.request;

import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Pasta a ser analisada para sugerir o cadastro de um projeto.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DeteccaoProjetoRequestDTO {

    @Size(max = 1000, message = "A pasta do projeto deve ter no máximo 1000 caracteres")
    private String pasta;
}
