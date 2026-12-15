package io.github.waraujodev.devrunner.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Ação a executar no projeto. maxsockets/porta: null = usar o valor do projeto; "" = sem o parâmetro.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ExecutarAcaoRequestDTO {

    @NotBlank(message = "A ação é obrigatória")
    @Size(max = 50, message = "A ação deve ter no máximo 50 caracteres")
    private String acao;
    @Size(max = 4000, message = "Os argumentos devem ter no máximo 4000 caracteres")
    private String argumentosBat;

    @Size(max = 255, message = "O nome do jar deve ter no máximo 255 caracteres")
    private String jar;

    @Size(max = 1000, message = "A pasta dist deve ter no máximo 1000 caracteres")
    private String dist;

    @Size(max = 10, message = "O maxsockets deve ter no máximo 10 caracteres")
    private String maxsockets;

    @Size(max = 10, message = "A porta deve ter no máximo 10 caracteres")
    private String porta;

    @Size(max = 100, message = "O script deve ter no máximo 100 caracteres")
    private String script;

    /** Versão do serve global; vazia = latest. */
    @Size(max = 50, message = "A versão do serve deve ter no máximo 50 caracteres")
    private String versao;
}
