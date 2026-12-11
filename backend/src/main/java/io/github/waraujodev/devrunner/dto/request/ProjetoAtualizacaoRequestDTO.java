package io.github.waraujodev.devrunner.dto.request;

import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Campos da tela Configurações do projeto. O tipo não muda após o cadastro.
 * maxsockets, porta do serve e porta do npm run são gravados pelos painéis npm e Ações.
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

    @Size(max = 2000, message = "As opções da JVM devem ter no máximo 2000 caracteres")
    private String javaOpts;

    /** Pasta do Maven só deste projeto (Java); vazio = a das Configurações gerais. */
    @Size(max = 1000, message = "A pasta do Maven deve ter no máximo 1000 caracteres")
    private String pastaMaven;

    /** settings.xml do Maven só deste projeto (Java); vazio = o das Configurações gerais. */
    @Size(max = 1000, message = "O caminho do settings.xml deve ter no máximo 1000 caracteres")
    private String settingsXml;

    @Size(max = 2000, message = "As opções do install devem ter no máximo 2000 caracteres")
    private String installOpts;

    @Size(max = 2000, message = "As opções do build devem ter no máximo 2000 caracteres")
    private String buildOpts;

    @Size(max = 2000, message = "As opções do serve devem ter no máximo 2000 caracteres")
    private String serveOpts;
}
