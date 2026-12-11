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
 * Painel npm de um projeto Angular: name() dos NpmPasso marcados e os campos maxsockets e porta.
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

    /** maxsockets do install; null = mantém o gravado, "" = sem --maxsockets. */
    @Size(max = 10, message = "O maxsockets deve ter no máximo 10 caracteres")
    private String maxsockets;

    /** Porta do serve; null = mantém a gravada, "" = sem -l. */
    @Size(max = 10, message = "A porta do serve deve ter no máximo 10 caracteres")
    private String porta;
}
