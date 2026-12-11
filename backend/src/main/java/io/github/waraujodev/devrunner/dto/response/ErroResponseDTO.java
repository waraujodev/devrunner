package io.github.waraujodev.devrunner.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Corpo padrão de erro da API: { "mensagem": "..." }.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ErroResponseDTO {

    private String mensagem;
}
