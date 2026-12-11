package io.github.waraujodev.devrunner.model;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

/**
 * Registro de uma execução de comando de um projeto.
 */
@Getter
@Setter
@Entity
@Table(name = "execucao")
public class ExecucaoEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "projeto_id", nullable = false)
    private ProjetoEntity projeto;

    @Column(nullable = false)
    private String acao;

    @Column(nullable = false, length = 4000)
    private String comando;

    @Column(nullable = false)
    private String pasta;

    @Column(nullable = false)
    private LocalDateTime inicio;

    private LocalDateTime fim;

    private Integer codigoSaida;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StatusExecucao status;

    @Column(nullable = false)
    private String caminhoLog;
}
