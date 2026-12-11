package io.github.waraujodev.devrunner.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

/**
 * Collection (grupo) de projetos do painel esquerdo. Todo projeto pertence a uma collection.
 */
@Getter
@Setter
@Entity
@Table(name = "colecao")
public class ColecaoEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String nome = "";

    /** Posição no painel (menor primeiro). */
    @Column(nullable = false)
    private int ordem;

    /** Lista de projetos recolhida no painel. */
    @Column(nullable = false)
    private boolean recolhida;
}
