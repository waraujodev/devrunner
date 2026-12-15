package io.github.waraujodev.devrunner.dto.response;

import java.time.LocalDateTime;
import java.util.List;

import io.github.waraujodev.devrunner.model.TipoProjeto;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Projeto devolvido pela API.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProjetoResponseDTO {

    private Long id;

    private String nome;

    private TipoProjeto tipo;

    private Long colecaoId;

    /** Posição dentro da collection. */
    private int ordem;

    private String pasta;
    private String arquivoBat;
    private String argumentosBat;

    private String jdk;

    private String javaOpts;

    private String pastaMaven;

    private String settingsXml;

    private String installMaxsockets;

    private String installOpts;

    private String buildOpts;

    private String servePort;

    private String serveOpts;

    /** name() dos MavenObjetivo marcados, na ordem de execução. */
    private List<String> mavenObjetivos;

    private boolean mavenPularTestes;

    /** name() dos NpmPasso marcados, na ordem de execução. */
    private List<String> npmPassos;

    private String npmScript;

    private String npmScriptPorta;

    private LocalDateTime dataCadastro;

    /** Execução mais recente do projeto, ou null se nunca executou. */
    private ExecucaoResponseDTO ultimaExecucao;
}
