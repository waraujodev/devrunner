package io.github.waraujodev.devrunner.dto.backup;

import java.time.LocalDateTime;
import java.util.List;

import io.github.waraujodev.devrunner.model.TipoProjeto;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Projeto no arquivo de backup, com as configurações e as marcações dos painéis.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProjetoBackupDTO {

    @Size(max = 200, message = "O nome do projeto deve ter no máximo 200 caracteres")
    private String nome;

    private TipoProjeto tipo;

    @Size(max = 1000)
    private String pasta;
    private String arquivoBat;
    private String argumentosBat;

    @Size(max = 1000)
    private String jdk;

    @Size(max = 2000)
    private String javaOpts;

    @Size(max = 1000)
    private String pastaMaven;

    @Size(max = 1000)
    private String settingsXml;

    @Size(max = 10)
    private String installMaxsockets;

    @Size(max = 2000)
    private String installOpts;

    @Size(max = 2000)
    private String buildOpts;

    @Size(max = 10)
    private String servePort;

    @Size(max = 2000)
    private String serveOpts;

    @Size(max = 20)
    private List<String> mavenObjetivos;

    private boolean mavenPularTestes;

    @Size(max = 10)
    private List<String> npmPassos;

    @Size(max = 100)
    private String npmScript;

    @Size(max = 10)
    private String npmScriptPorta;

    private int ordem;

    private LocalDateTime dataCadastro;
}
