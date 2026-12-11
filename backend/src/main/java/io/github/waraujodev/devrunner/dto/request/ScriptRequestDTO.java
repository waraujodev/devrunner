package io.github.waraujodev.devrunner.dto.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Script do package.json escolhido no painel Ações de um projeto Angular.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ScriptRequestDTO {

    @NotNull(message = "O script é obrigatório")
    @Size(max = 100, message = "O script deve ter no máximo 100 caracteres")
    private String script;

    /** Porta do npm run (-- --port); null = mantém a gravada, "" = sem --port. */
    @Size(max = 10, message = "A porta do npm run deve ter no máximo 10 caracteres")
    private String porta;
}
