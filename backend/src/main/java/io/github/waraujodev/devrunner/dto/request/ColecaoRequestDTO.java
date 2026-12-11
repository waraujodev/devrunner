package io.github.waraujodev.devrunner.dto.request;

import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Nome de uma collection (criar ou renomear).
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ColecaoRequestDTO {

    @Size(max = 200, message = "O nome da collection deve ter no máximo 200 caracteres")
    private String nome;
}
