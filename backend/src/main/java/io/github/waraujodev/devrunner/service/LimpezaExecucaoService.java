package io.github.waraujodev.devrunner.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import io.github.waraujodev.devrunner.config.DevRunnerProperties;
import io.github.waraujodev.devrunner.dto.response.LimpezaResponseDTO;
import io.github.waraujodev.devrunner.dto.response.ResumoLogsResponseDTO;
import io.github.waraujodev.devrunner.exception.NaoEncontradoException;
import io.github.waraujodev.devrunner.exception.NegocioException;
import io.github.waraujodev.devrunner.model.ExecucaoEntity;
import io.github.waraujodev.devrunner.model.ProjetoEntity;
import io.github.waraujodev.devrunner.model.StatusExecucao;
import io.github.waraujodev.devrunner.repository.ExecucaoRepository;
import io.github.waraujodev.devrunner.repository.ProjetoRepository;
import io.github.waraujodev.devrunner.service.converter.ConverterExecucaoEntityToExecucaoResponseDTO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Exclusão de projeto e limpeza do histórico de execuções (registros e arquivos .log).
 * Só mexe nas subpastas numéricas de {@code <pastaDados>/logs}; o log do próprio backend fica intacto.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class LimpezaExecucaoService {

    private static final String PASTA_LOGS = "logs";
    private static final String EXTENSAO_LOG = ".log";
    private static final String PADRAO_PASTA_PROJETO = "\\d{1,18}";

    private final ExecucaoRepository execucaoRepository;
    private final ProjetoRepository projetoRepository;
    private final ProjetoService projetoService;
    private final ExecucaoService execucaoService;
    private final DevRunnerProperties properties;
    private final ConverterExecucaoEntityToExecucaoResponseDTO converterExecucao;

    /** Exclui o projeto e seus registros de execução; com apagarHistorico, apaga também os arquivos .log. */
    @Transactional
    public void excluirProjeto(Long projetoId, boolean apagarHistorico) {
        log.info("INICIO excluirProjeto projetoId: {}, apagarHistorico: {}", projetoId, apagarHistorico);

        ProjetoEntity projeto = projetoService.obter(projetoId);
        if (execucaoService.projetosEmAndamento().contains(projetoId)) {
            throw new NegocioException("Pare o comando em execução antes de excluir o projeto.");
        }
        execucaoRepository.deleteAll(execucaoRepository.findByProjetoIdOrderByInicioDesc(projetoId));
        projetoRepository.delete(projeto);
        projetoRepository.flush();

        if (apagarHistorico) {
            Path pasta = pastaDoProjeto(projetoId);
            listarLogs(pasta).forEach(this::apagarArquivo);
            apagarPastaSeVazia(pasta);
        }

        log.info("FIM excluirProjeto projetoId: {}, apagarHistorico: {}", projetoId, apagarHistorico);
    }

    /** Apaga o histórico do projeto, exceto a execução em andamento e os arquivos bloqueados. */
    @Transactional
    public LimpezaResponseDTO limparProjeto(Long projetoId) {
        log.info("INICIO limparProjeto projetoId: {}", projetoId);

        projetoService.obter(projetoId);
        Contagem contagem = new Contagem();
        limpar(projetoId, execucaoRepository.findByProjetoIdOrderByInicioDesc(projetoId),
                execucaoService.projetosEmAndamento().contains(projetoId), contagem);
        LimpezaResponseDTO response = contagem.paraResponse();

        log.info("FIM limparProjeto projetoId: {}, apagados: {}, mantidos: {}",
                projetoId, response.getApagados(), response.getMantidos());
        return response;
    }

    /** Quantidade de execuções de todos os projetos e soma do tamanho dos logs. */
    @Transactional(readOnly = true)
    public ResumoLogsResponseDTO resumoGeral() {
        log.info("INICIO resumoGeral");

        List<ExecucaoEntity> execucoes = execucaoRepository.findAll();
        long bytes = execucoes.stream()
                .mapToLong(execucao -> converterExecucao.tamanhoDoArquivo(execucao.getCaminhoLog()))
                .sum();
        ResumoLogsResponseDTO response = ResumoLogsResponseDTO.builder()
                .quantidade(execucoes.size())
                .bytes(bytes)
                .build();

        log.info("FIM resumoGeral quantidade: {}, bytes: {}", response.getQuantidade(), response.getBytes());
        return response;
    }

    /** Apaga uma execução do histórico (registro e arquivo .log); recusa a que está em andamento. */
    @Transactional
    public void excluirExecucao(Long execucaoId) {
        log.info("INICIO excluirExecucao execucaoId: {}", execucaoId);

        ExecucaoEntity execucao = execucaoRepository.findById(execucaoId)
                .orElseThrow(() -> new NaoEncontradoException("Execução não encontrada."));
        if (execucao.getStatus() == StatusExecucao.RODANDO) {
            throw new NegocioException("Pare o comando antes de excluir esta execução.");
        }
        Path arquivo = Path.of(execucao.getCaminhoLog()).toAbsolutePath().normalize();
        if (!apagarLogDaExecucao(pastaDoProjeto(execucao.getProjeto().getId()), arquivo)) {
            throw new NegocioException("Não foi possível apagar o arquivo de log; ele pode estar em uso.");
        }
        execucaoRepository.delete(execucao);

        log.info("FIM excluirExecucao execucaoId: {}", execucaoId);
    }

    /** Apaga o histórico de todos os projetos, inclusive pastas de logs de projetos já excluídos. */
    @Transactional
    public LimpezaResponseDTO limparTudo() {
        log.info("INICIO limparTudo");

        Set<Long> emAndamento = execucaoService.projetosEmAndamento();
        Map<Long, List<ExecucaoEntity>> porProjeto = execucaoRepository.findAll().stream()
                .collect(Collectors.groupingBy(e -> e.getProjeto().getId()));
        Set<Long> projetos = new TreeSet<>(porProjeto.keySet());
        projetos.addAll(pastasDeProjeto());

        Contagem contagem = new Contagem();
        for (Long projetoId : projetos) {
            limpar(projetoId, porProjeto.getOrDefault(projetoId, List.of()),
                    emAndamento.contains(projetoId), contagem);
        }
        LimpezaResponseDTO response = contagem.paraResponse();

        log.info("FIM limparTudo apagados: {}, mantidos: {}", response.getApagados(), response.getMantidos());
        return response;
    }

    /**
     * Apaga cada execução (arquivo e registro); se o arquivo não puder ser apagado, mantém o registro.
     * Depois apaga os .log órfãos da pasta do projeto e a pasta, se ficar vazia.
     */
    private void limpar(Long projetoId, List<ExecucaoEntity> execucoes, boolean emAndamento, Contagem contagem) {
        Path pasta = pastaDoProjeto(projetoId);
        Set<Path> mantidos = new HashSet<>();

        for (ExecucaoEntity execucao : execucoes) {
            Path arquivo = Path.of(execucao.getCaminhoLog()).toAbsolutePath().normalize();
            boolean rodando = emAndamento && execucao.getStatus() == StatusExecucao.RODANDO;
            if (!rodando && apagarLogDaExecucao(pasta, arquivo)) {
                execucaoRepository.delete(execucao);
                contagem.apagados++;
            } else {
                mantidos.add(arquivo);
                contagem.mantidos++;
            }
        }

        for (Path arquivo : listarLogs(pasta)) {
            if (mantidos.contains(arquivo)) {
                continue;
            }
            // Com comando em andamento, o log pode ainda não ter registro gravado: não arrisca apagá-lo
            if (!emAndamento && apagarArquivo(arquivo)) {
                contagem.apagados++;
            } else {
                contagem.mantidos++;
            }
        }
        apagarPastaSeVazia(pasta);
    }

    /** Só apaga arquivos .log dentro da pasta do projeto; caminho fora dela libera apenas o registro. */
    private boolean apagarLogDaExecucao(Path pasta, Path arquivo) {
        if (!arquivo.startsWith(pasta) || !ehLog(arquivo)) {
            return true;
        }
        return apagarArquivo(arquivo);
    }

    private boolean apagarArquivo(Path arquivo) {
        try {
            Files.deleteIfExists(arquivo);
            return true;
        } catch (IOException ex) {
            log.warn("Não foi possível apagar o arquivo de log {}: {}", arquivo, ex.getMessage());
            return false;
        }
    }

    private void apagarPastaSeVazia(Path pasta) {
        if (!Files.isDirectory(pasta)) {
            return;
        }
        try (Stream<Path> conteudo = Files.list(pasta)) {
            if (conteudo.findAny().isEmpty()) {
                Files.deleteIfExists(pasta);
            }
        } catch (IOException ex) {
            log.warn("Não foi possível apagar a pasta de logs {}: {}", pasta, ex.getMessage());
        }
    }

    private List<Path> listarLogs(Path pasta) {
        if (!Files.isDirectory(pasta)) {
            return List.of();
        }
        try (Stream<Path> conteudo = Files.list(pasta)) {
            return conteudo
                    .filter(Files::isRegularFile)
                    .filter(this::ehLog)
                    .map(p -> p.toAbsolutePath().normalize())
                    .toList();
        } catch (IOException ex) {
            log.warn("Não foi possível listar a pasta de logs {}: {}", pasta, ex.getMessage());
            return List.of();
        }
    }

    /** Ids das subpastas numéricas de logs (projetos existentes ou já excluídos). */
    private Set<Long> pastasDeProjeto() {
        Path raiz = pastaLogs();
        if (!Files.isDirectory(raiz)) {
            return Set.of();
        }
        try (Stream<Path> conteudo = Files.list(raiz)) {
            return conteudo
                    .filter(Files::isDirectory)
                    .map(p -> p.getFileName().toString())
                    .filter(nome -> nome.matches(PADRAO_PASTA_PROJETO))
                    .map(Long::valueOf)
                    .collect(Collectors.toSet());
        } catch (IOException ex) {
            log.warn("Não foi possível listar a pasta de logs {}: {}", raiz, ex.getMessage());
            return Set.of();
        }
    }

    private boolean ehLog(Path arquivo) {
        return arquivo.getFileName().toString().toLowerCase(Locale.ROOT).endsWith(EXTENSAO_LOG);
    }

    private Path pastaLogs() {
        return Path.of(properties.getPastaDados(), PASTA_LOGS).toAbsolutePath().normalize();
    }

    private Path pastaDoProjeto(Long projetoId) {
        return pastaLogs().resolve(String.valueOf(projetoId));
    }

    /** Acumulador de apagados e mantidos. */
    private static class Contagem {

        private int apagados;
        private int mantidos;

        private LimpezaResponseDTO paraResponse() {
            return LimpezaResponseDTO.builder().apagados(apagados).mantidos(mantidos).build();
        }
    }
}
