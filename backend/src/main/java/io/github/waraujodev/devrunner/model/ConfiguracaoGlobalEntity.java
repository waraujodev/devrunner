package io.github.waraujodev.devrunner.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

/**
 * Configuração global do DevRunner. Registro único, sempre com id 1.
 */
@Getter
@Setter
@Entity
@Table(name = "configuracao_global")
public class ConfiguracaoGlobalEntity {

    /** Id fixo do registro único. */
    public static final Long ID_UNICO = 1L;

    @Id
    private Long id = ID_UNICO;

    @Column(nullable = false)
    private String pastaMaven = "";

    @Column(nullable = false)
    private String settingsXml = "";

    @Column(nullable = false)
    private String jdkPadrao = "";

    @Column(nullable = false)
    private String javaOptsPadrao = "";

    /** Mostrar quantidade e tamanho dos logs do projeto ativo na barra de status. */
    @Column(nullable = false, columnDefinition = "boolean default 1")
    private boolean logsNaBarraStatus = true;
}
