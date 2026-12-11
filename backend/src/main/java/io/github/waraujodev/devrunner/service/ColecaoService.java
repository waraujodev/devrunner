package io.github.waraujodev.devrunner.service;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import io.github.waraujodev.devrunner.dto.response.ColecaoResponseDTO;
import io.github.waraujodev.devrunner.dto.response.ProjetoResponseDTO;
import io.github.waraujodev.devrunner.exception.NaoEncontradoException;
import io.github.waraujodev.devrunner.exception.NegocioException;
import io.github.waraujodev.devrunner.model.ColecaoEntity;
import io.github.waraujodev.devrunner.model.ProjetoEntity;
import io.github.waraujodev.devrunner.repository.ColecaoRepository;
import io.github.waraujodev.devrunner.repository.ProjetoRepository;
import io.github.waraujodev.devrunner.service.converter.ConverterColecaoEntityToColecaoResponseDTO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Collections (grupos) de projetos do painel esquerdo: cadastro, ordem e projetos de cada uma.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class ColecaoService {

    private static final String NOME_INICIAL = "Geral";

    private final ColecaoRepository colecaoRepository;
    private final ProjetoRepository projetoRepository;
    private final ProjetoService projetoService;
    private final ConverterColecaoEntityToColecaoResponseDTO converterColecao;

    /**
     * Garante ao menos uma collection e coloca nela os projetos sem collection (cadastrados antes das collections),
     * em ordem alfabética.
     */
    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void migrarProjetosSemColecao() {
        log.info("INICIO migrarProjetosSemColecao");

        List<ColecaoEntity> colecoes = colecaoRepository.findAllByOrderByOrdemAscIdAsc();
        ColecaoEntity destino = colecoes.isEmpty() ? colecaoRepository.save(nova(NOME_INICIAL, 0)) : colecoes.get(0);
        List<ProjetoEntity> semColecao = projetoRepository.findByColecaoIsNull().stream()
                .sorted(Comparator.comparing(ProjetoEntity::getNome, String.CASE_INSENSITIVE_ORDER))
                .toList();
        int proxima = proximaOrdemDeProjeto(destino.getId());
        for (ProjetoEntity projeto : semColecao) {
            projeto.setColecao(destino);
            projeto.setOrdem(proxima++);
        }
        projetoRepository.saveAll(semColecao);

        log.info("FIM migrarProjetosSemColecao quantidade migrada: {}", semColecao.size());
    }

    public List<ColecaoResponseDTO> listar() {
        log.info("INICIO listar");

        List<ColecaoResponseDTO> colecoes = colecaoRepository.findAllByOrderByOrdemAscIdAsc().stream()
                .map(converterColecao::converter)
                .toList();

        log.info("FIM listar quantidade retornada: {}", colecoes.size());
        return colecoes;
    }

    /** Cria a collection no fim da lista. */
    @Transactional
    public ColecaoResponseDTO criar(String nome) {
        log.info("INICIO criar nome: {}", nome);

        String nomeValido = validarNome(nome, null);
        int ordem = colecaoRepository.findAll().stream().mapToInt(ColecaoEntity::getOrdem).max().orElse(-1) + 1;
        ColecaoResponseDTO response = converterColecao.converter(colecaoRepository.save(nova(nomeValido, ordem)));

        log.info("FIM criar nome: {}, id retornado: {}", nome, response.getId());
        return response;
    }

    @Transactional
    public ColecaoResponseDTO renomear(Long id, String nome) {
        log.info("INICIO renomear id: {}, nome: {}", id, nome);

        ColecaoEntity colecao = obter(id);
        colecao.setNome(validarNome(nome, id));
        ColecaoResponseDTO response = converterColecao.converter(colecaoRepository.save(colecao));

        log.info("FIM renomear id: {}, nome: {}", id, nome);
        return response;
    }

    @Transactional
    public ColecaoResponseDTO alterarRecolhida(Long id, boolean recolhida) {
        log.info("INICIO alterarRecolhida id: {}, recolhida: {}", id, recolhida);

        ColecaoEntity colecao = obter(id);
        colecao.setRecolhida(recolhida);
        ColecaoResponseDTO response = converterColecao.converter(colecaoRepository.save(colecao));

        log.info("FIM alterarRecolhida id: {}, recolhida: {}", id, recolhida);
        return response;
    }

    /** Exclui só collection vazia e nunca a única (todo projeto precisa de uma collection). */
    @Transactional
    public void excluir(Long id) {
        log.info("INICIO excluir id: {}", id);

        ColecaoEntity colecao = obter(id);
        if (projetoRepository.countByColecaoId(id) > 0) {
            throw new NegocioException("Mova ou exclua os projetos da collection \"" + colecao.getNome()
                    + "\" antes de excluí-la.");
        }
        if (colecaoRepository.count() <= 1) {
            throw new NegocioException("É preciso ter ao menos uma collection.");
        }
        colecaoRepository.delete(colecao);

        log.info("FIM excluir id: {}", id);
    }

    /** Reordena as collections: a posição na lista vira a ordem. Precisa conter todas, sem repetir. */
    @Transactional
    public List<ColecaoResponseDTO> reordenar(List<Long> ids) {
        log.info("INICIO reordenar ids: {}", ids);

        Map<Long, ColecaoEntity> porId = colecaoRepository.findAll().stream()
                .collect(Collectors.toMap(ColecaoEntity::getId, Function.identity()));
        if (ids.size() != porId.size() || !porId.keySet().containsAll(ids)) {
            throw new NegocioException("A nova ordem deve conter todas as collections, sem repetir.");
        }
        for (int i = 0; i < ids.size(); i++) {
            porId.get(ids.get(i)).setOrdem(i);
        }
        colecaoRepository.saveAll(porId.values());
        List<ColecaoResponseDTO> response = listar();

        log.info("FIM reordenar quantidade: {}", response.size());
        return response;
    }

    /**
     * Define os projetos da collection na ordem da lista: projetos de outras collections passam para esta
     * (mover arrastando) e a posição na lista vira a ordem (reordenar). Devolve os projetos atualizados.
     */
    @Transactional
    public List<ProjetoResponseDTO> definirProjetos(Long id, List<Long> projetoIds) {
        log.info("INICIO definirProjetos id: {}, projetoIds: {}", id, projetoIds);

        ColecaoEntity colecao = obter(id);
        if (projetoIds.stream().distinct().count() != projetoIds.size()) {
            throw new NegocioException("A lista de projetos tem repetidos.");
        }
        List<ProjetoEntity> projetos = projetoIds.stream().map(projetoService::obter).toList();
        for (int i = 0; i < projetos.size(); i++) {
            projetos.get(i).setColecao(colecao);
            projetos.get(i).setOrdem(i);
        }
        projetoRepository.saveAll(projetos);
        List<ProjetoResponseDTO> response = projetoIds.stream().map(projetoService::buscar).toList();

        log.info("FIM definirProjetos id: {}, quantidade: {}", id, response.size());
        return response;
    }

    private ColecaoEntity obter(Long id) {
        return colecaoRepository.findById(id)
                .orElseThrow(() -> new NaoEncontradoException("Collection não encontrada."));
    }

    private ColecaoEntity nova(String nome, int ordem) {
        ColecaoEntity colecao = new ColecaoEntity();
        colecao.setNome(nome);
        colecao.setOrdem(ordem);
        return colecao;
    }

    private int proximaOrdemDeProjeto(Long colecaoId) {
        return projetoRepository.findByColecaoId(colecaoId).stream()
                .mapToInt(ProjetoEntity::getOrdem).max().orElse(-1) + 1;
    }

    /** Nome obrigatório, sem quebras de linha e único sem diferenciar maiúsculas. */
    private String validarNome(String nome, Long idIgnorado) {
        String limpo = nome == null ? "" : nome.trim();
        if (limpo.isEmpty()) {
            throw new NegocioException("O nome da collection é obrigatório.");
        }
        if (limpo.indexOf('\n') >= 0 || limpo.indexOf('\r') >= 0) {
            throw new NegocioException("O nome da collection não pode ter quebras de linha.");
        }
        boolean duplicado = colecaoRepository.findAll().stream()
                .anyMatch(c -> !c.getId().equals(idIgnorado) && c.getNome().equalsIgnoreCase(limpo));
        if (duplicado) {
            throw new NegocioException("Já existe uma collection com o nome \"" + limpo + "\".");
        }
        return limpo;
    }
}
