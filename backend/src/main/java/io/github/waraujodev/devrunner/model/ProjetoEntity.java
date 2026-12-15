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
 * Projeto cadastrado (Java ou Angular). Campos de texto nunca são nulos: "" quando vazios.
 */
@Getter
@Setter
@Entity
@Table(name = "projeto")
public class ProjetoEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String nome = "";

    /** Discriminador legado preservado para respeitar o CHECK das bases SQLite existentes. */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TipoProjeto tipo;

    @Column(nullable = false)
    private String pasta = "";

    @Column(nullable = false, columnDefinition = "varchar(255) default ''")
    private String arquivoBat = "";

    @Column(nullable = false, columnDefinition = "varchar(4000) default ''")
    private String argumentosBat = "";

    @Column(nullable = false)
    private String jdk = "";

    @Column(nullable = false)
    private String javaOpts = "";

    /** Pasta do Maven só deste projeto; "" = a das Configurações gerais. */
    @Column(nullable = false, columnDefinition = "varchar(255) default ''")
    private String pastaMaven = "";

    /** settings.xml do Maven só deste projeto; "" = o das Configurações gerais. */
    @Column(nullable = false, columnDefinition = "varchar(255) default ''")
    private String settingsXml = "";

    @Column(nullable = false)
    private String installMaxsockets = "";

    @Column(nullable = false)
    private String installOpts = "";

    @Column(nullable = false)
    private String buildOpts = "";

    @Column(nullable = false)
    private String servePort = "";

    @Column(nullable = false)
    private String serveOpts = "";

    /** Objetivos marcados no painel Maven (name() de MavenObjetivo separados por vírgula). */
    @Column(nullable = false, columnDefinition = "varchar(255) default ''")
    private String mavenObjetivos = "";

    @Column(nullable = false, columnDefinition = "boolean default 0")
    private boolean mavenPularTestes;

    /** Passos marcados no painel npm (name() de NpmPasso separados por vírgula). */
    @Column(nullable = false, columnDefinition = "varchar(255) default ''")
    private String npmPassos = "";

    /** Script do package.json escolhido no painel Ações (npm run). */
    @Column(nullable = false, columnDefinition = "varchar(255) default ''")
    private String npmScript = "";

    /** Porta passada ao npm run (-- --port), ex.: ng serve; "" = sem --port. */
    @Column(nullable = false, columnDefinition = "varchar(255) default ''")
    private String npmScriptPorta = "";

    /** Collection do projeto; nula só antes da migração feita na inicialização (ColecaoService). */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "colecao_id")
    private ColecaoEntity colecao;

    /** Posição dentro da collection (menor primeiro). */
    @Column(nullable = false, columnDefinition = "integer default 0")
    private int ordem;

    @Column(nullable = false)
    private LocalDateTime dataCadastro;
    public TipoProjeto getTipo() {
        return arquivoBat.isEmpty() ? tipo : TipoProjeto.BAT;
    }

    public void setTipo(TipoProjeto tipo) {
        this.tipo = tipo == TipoProjeto.BAT ? TipoProjeto.JAVA : tipo;
    }
}
