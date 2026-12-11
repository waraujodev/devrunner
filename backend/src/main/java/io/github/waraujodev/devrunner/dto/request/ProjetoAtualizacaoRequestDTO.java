package io.github.waraujodev.devrunner.dto.request;

import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Campos editáveis de um projeto. O tipo não muda após o cadastro.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProjetoAtualizacaoRequestDTO {

    @Size(max = 200, message = "O nome do projeto deve ter no máximo 200 caracteres")
    private String nome;

    @Size(max = 1000, message = "A pasta do projeto deve ter no máximo 1000 caracteres")
    private String pasta;

    @Size(max = 1000, message = "O caminho do JDK deve ter no máximo 1000 caracteres")
    private String jdk;

    @Size(max = 2000, message = "O java.opts deve ter no máximo 2000 caracteres")
    private String javaOpts;

    @Size(max = 10, message = "O maxsockets deve ter no máximo 10 caracteres")
    private String installMaxsockets;

    @Size(max = 2000, message = "As opções do install devem ter no máximo 2000 caracteres")
    private String installOpts;

    @Size(max = 2000, message = "As opções do build devem ter no máximo 2000 caracteres")
    private String buildOpts;

    @Size(max = 10, message = "A porta do serve deve ter no máximo 10 caracteres")
    private String servePort;

    @Size(max = 2000, message = "As opções do serve devem ter no máximo 2000 caracteres")
    private String serveOpts;

    @Size(max = 10, message = "A porta do npm run deve ter no máximo 10 caracteres")
    private String npmScriptPorta;
}
