package io.github.waraujodev.devrunner.model;

import java.util.Arrays;
import java.util.List;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

/**
 * Passos do painel npm, na ordem de execução. Cada passo vira uma execução da ação correspondente;
 * o seguinte só inicia se o anterior terminar com código 0. O projeto grava os name() marcados separados por vírgula.
 */
@Getter
@RequiredArgsConstructor
public enum NpmPasso {

    INSTALL(Acao.NPM_INSTALL),
    BUILD(Acao.NPM_BUILD),
    SERVE(Acao.SERVE);

    private final Acao acao;

    /** Passos gravados no projeto ("INSTALL,BUILD"), na ordem do enum; nomes desconhecidos são ignorados. */
    public static List<NpmPasso> deTexto(String texto) {
        List<String> nomes = texto == null ? List.of() : Arrays.stream(texto.split(",")).map(String::trim).toList();
        return Arrays.stream(values())
                .filter(passo -> nomes.contains(passo.name()))
                .toList();
    }
}
