package io.github.waraujodev.devrunner.service;

import java.io.BufferedOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.ByteBuffer;
import java.nio.CharBuffer;
import java.nio.charset.CharsetDecoder;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.ThreadFactory;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Consumer;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.github.waraujodev.devrunner.config.DevRunnerProperties;
import io.github.waraujodev.devrunner.dto.response.ExecucaoResponseDTO;
import io.github.waraujodev.devrunner.dto.response.ExecucaoRodandoResponseDTO;
import io.github.waraujodev.devrunner.exception.NaoEncontradoException;
import io.github.waraujodev.devrunner.exception.NegocioException;
import io.github.waraujodev.devrunner.model.Acao;
import io.github.waraujodev.devrunner.model.ExecucaoEntity;
import io.github.waraujodev.devrunner.model.ProjetoEntity;
import io.github.waraujodev.devrunner.model.StatusExecucao;
import io.github.waraujodev.devrunner.repository.ExecucaoRepository;
import io.github.waraujodev.devrunner.repository.ProjetoRepository;
import io.github.waraujodev.devrunner.service.converter.ConverterExecucaoEntityToExecucaoResponseDTO;
import io.github.waraujodev.devrunner.websocket.ExecucaoWebSocketHandler;
import jakarta.annotation.PreDestroy;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Motor de execução: roda comandos via cmd, grava log e registro, transmite a saída pelo WebSocket
 * e permite parar. No máximo uma execução por projeto (RN-01).
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class ExecucaoService {

    private static final String VARIAVEL_ARQUIVO_BAT = "DEVRUNNER_ARQUIVO_BAT";
    private static final int TAMANHO_LEITURA = 8192;
    private static final int LIMITE_BUFFER = 32 * 1024;
    private static final long INTERVALO_PUBLICACAO_MS = 50;
    private static final long ESPERA_PARAR_TODAS_MS = 5000;
    private static final String SEPARADOR = "-".repeat(80);
    private static final String QUEBRA = "\r\n";
    private static final DateTimeFormatter FORMATO_ARQUIVO = DateTimeFormatter.ofPattern("yyyy-MM-dd_HH-mm-ss-SSS");
    private static final DateTimeFormatter FORMATO_LOG = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm:ss");

    private final ExecucaoRepository execucaoRepository;
    private final ProjetoRepository projetoRepository;
    private final TransactionTemplate transacao;
    private final ProjetoService projetoService;
    private final ExecucaoWebSocketHandler webSocketHandler;
    private final ObjectMapper objectMapper;
    private final DevRunnerProperties properties;
    private final ConverterExecucaoEntityToExecucaoResponseDTO converterExecucao;

    /** Processos em andamento, por projeto. */
    private final Map<Long, ProcessoEmExecucao> emAndamento = new ConcurrentHashMap<>();
    private final ExecutorService leitores = Executors.newCachedThreadPool(fabricaDaemon("execucao-leitor-"));
    private final ScheduledExecutorService publicador =
            Executors.newSingleThreadScheduledExecutor(fabricaDaemon("execucao-publicador-"));

    /**
     * Inicia o comando na pasta do projeto. Uso interno (ações da SPEC-07).
     * Recusa se já houver execução em andamento no projeto.
     */
    public ExecucaoEntity iniciar(ProjetoEntity projeto, String acao, String comando,
                                  Map<String, String> envExtra, Consumer<ExecucaoEntity> aoTerminar) {
        log.info("INICIO iniciar projetoId: {}, acao: {}, comando: {}", projeto.getId(), acao, comando);

        Long projetoId = projeto.getId();
        ProcessoEmExecucao processo = new ProcessoEmExecucao(projetoId);
        if (emAndamento.putIfAbsent(projetoId, processo) != null) {
            throw new NegocioException("Já existe um comando em execução neste projeto.");
        }

        ExecucaoEntity execucao;
        try {
            execucao = criarProcesso(projeto, acao, comando, envExtra, processo);
        } catch (RuntimeException ex) {
            emAndamento.remove(projetoId, processo);
            processo.liberarRecursos();
            throw ex;
        }

        publicar(mensagemExecucao("inicio", execucao));
        processo.agendamento = publicador.scheduleAtFixedRate(() -> publicarSaida(processo),
                INTERVALO_PUBLICACAO_MS, INTERVALO_PUBLICACAO_MS, TimeUnit.MILLISECONDS);
        leitores.submit(() -> acompanhar(processo, aoTerminar));

        log.info("FIM iniciar projetoId: {}, acao: {}, comando: {}, id retornado: {}",
                projetoId, acao, comando, execucao.getId());
        return execucao;
    }

    /** Interrompe a execução e toda a árvore de processos. */
    public void parar(Long execucaoId) {
        log.info("INICIO parar execucaoId: {}", execucaoId);

        if (!execucaoRepository.existsById(execucaoId)) {
            throw new NaoEncontradoException("Execução não encontrada.");
        }
        ProcessoEmExecucao processo = emAndamento.values().stream()
                .filter(p -> execucaoId.equals(p.execucao != null ? p.execucao.getId() : null))
                .findFirst()
                .orElseThrow(() -> new NegocioException("A execução não está em andamento."));
        processo.interrompido = true;
        encerrarArvore(processo.processo);

        log.info("FIM parar execucaoId: {}", execucaoId);
    }

    /** Execuções do projeto, da mais recente para a mais antiga; 404 se o projeto não existir. */
    @Transactional(readOnly = true)
    public List<ExecucaoResponseDTO> listarPorProjeto(Long projetoId) {
        log.info("INICIO listarPorProjeto projetoId: {}", projetoId);

        projetoService.obter(projetoId);
        List<ExecucaoResponseDTO> execucoes = execucaoRepository.findByProjetoIdOrderByInicioDesc(projetoId).stream()
                .map(converterExecucao::converter)
                .toList();

        log.info("FIM listarPorProjeto projetoId: {}, quantidade retornada: {}", projetoId, execucoes.size());
        return execucoes;
    }

    /** Execução em andamento no projeto, se houver. */
    @Transactional(readOnly = true)
    public Optional<ExecucaoResponseDTO> emExecucao(Long projetoId) {
        log.info("INICIO emExecucao projetoId: {}", projetoId);

        ProcessoEmExecucao processo = emAndamento.get(projetoId);
        Optional<ExecucaoResponseDTO> execucao = Optional.ofNullable(processo)
                .map(p -> p.execucao)
                .flatMap(e -> execucaoRepository.findById(e.getId()))
                .map(converterExecucao::converter);

        log.info("FIM emExecucao projetoId: {}, id retornado: {}",
                projetoId, execucao.map(ExecucaoResponseDTO::getId).orElse(null));
        return execucao;
    }

    /** Projetos com comando em andamento (inclui o que ainda está subindo). */
    public Set<Long> projetosEmAndamento() {
        log.info("INICIO projetosEmAndamento");

        Set<Long> projetos = Set.copyOf(emAndamento.keySet());

        log.info("FIM projetosEmAndamento quantidade retornada: {}", projetos.size());
        return projetos;
    }

    /** Execuções em andamento (já registradas), pelo mapa em memória. */
    public List<ExecucaoRodandoResponseDTO> listarRodando() {
        log.info("INICIO listarRodando");

        List<ExecucaoRodandoResponseDTO> rodando = emAndamento.values().stream()
                .map(p -> p.execucao)
                .filter(Objects::nonNull)
                .map(e -> ExecucaoRodandoResponseDTO.builder()
                        .execucaoId(e.getId())
                        .projetoId(e.getProjeto().getId())
                        .projetoNome(e.getProjeto().getNome())
                        .acao(e.getAcao())
                        .rotulo(rotuloDaAcao(e.getAcao()))
                        .build())
                .toList();

        log.info("FIM listarRodando quantidade retornada: {}", rodando.size());
        return rodando;
    }

    /** Para todas as execuções em andamento e aguarda até ~5 s que terminem; erros individuais viram warn. */
    public void pararTodas() {
        log.info("INICIO pararTodas");

        List<ProcessoEmExecucao> processos = List.copyOf(emAndamento.values());
        for (ProcessoEmExecucao processo : processos) {
            try {
                processo.interrompido = true;
                encerrarArvore(processo.processo);
            } catch (RuntimeException ex) {
                log.warn("Falha ao parar a execução do projeto {}: {}", processo.projetoId, ex.getMessage());
            }
        }

        long limite = System.nanoTime() + TimeUnit.MILLISECONDS.toNanos(ESPERA_PARAR_TODAS_MS);
        while (processos.stream().anyMatch(p -> emAndamento.get(p.projetoId) == p)
                && System.nanoTime() < limite) {
            try {
                Thread.sleep(100);
            } catch (InterruptedException ex) {
                Thread.currentThread().interrupt();
                break;
            }
        }

        log.info("FIM pararTodas quantidade parada: {}", processos.size());
    }

    /** Conteúdo do arquivo de log; 404 se a execução ou o arquivo não existir. */
    public String lerLog(Long execucaoId) {
        log.info("INICIO lerLog execucaoId: {}", execucaoId);

        ExecucaoEntity execucao = execucaoRepository.findById(execucaoId)
                .orElseThrow(() -> new NaoEncontradoException("Execução não encontrada."));
        Path arquivo = Path.of(execucao.getCaminhoLog());
        if (!Files.isRegularFile(arquivo)) {
            throw new NaoEncontradoException("Arquivo de log não encontrado.");
        }
        String conteudo;
        try {
            // new String substitui bytes inválidos em vez de falhar
            conteudo = new String(Files.readAllBytes(arquivo), StandardCharsets.UTF_8);
        } catch (IOException ex) {
            throw new NegocioException("Não foi possível ler o arquivo de log: " + ex.getMessage());
        }

        log.info("FIM lerLog execucaoId: {}, tamanho retornado: {}", execucaoId, conteudo.length());
        return conteudo;
    }

    /** Execuções que ficaram RODANDO (backend fechado no meio) viram INTERROMPIDO. */
    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void corrigirExecucoesPendentes() {
        log.info("INICIO corrigirExecucoesPendentes");

        List<ExecucaoEntity> pendentes = execucaoRepository.findByStatus(StatusExecucao.RODANDO);
        LocalDateTime agora = LocalDateTime.now();
        for (ExecucaoEntity execucao : pendentes) {
            execucao.setStatus(StatusExecucao.INTERROMPIDO);
            if (execucao.getFim() == null) {
                execucao.setFim(agora);
            }
        }
        execucaoRepository.saveAll(pendentes);

        log.info("FIM corrigirExecucoesPendentes quantidade corrigida: {}", pendentes.size());
    }

    /** Ao desligar o backend, encerra todas as árvores de processos para não deixar órfãos. */
    @PreDestroy
    public void encerrarTudo() {
        log.info("INICIO encerrarTudo");

        for (ProcessoEmExecucao processo : emAndamento.values()) {
            processo.interrompido = true;
            encerrarArvore(processo.processo);
        }
        publicador.shutdownNow();
        leitores.shutdownNow();

        log.info("FIM encerrarTudo");
    }

    /** Abre o log, sobe o processo e grava o registro RODANDO. */
    private ExecucaoEntity criarProcesso(ProjetoEntity projeto, String acao, String comando,
                                         Map<String, String> envExtra, ProcessoEmExecucao processo) {
        Path pasta = Path.of(projeto.getPasta());
        if (!Files.isDirectory(pasta)) {
            throw new NegocioException("Pasta do projeto não encontrada: " + projeto.getPasta());
        }
        boolean bat = Acao.BAT_RUN.name().equals(acao);
        LocalDateTime inicio = LocalDateTime.now();
        String nomeAcao = acao.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9_-]", "_");
        Path arquivoLog = Path.of(properties.getPastaDados(), "logs", String.valueOf(projeto.getId()),
                FORMATO_ARQUIVO.format(inicio) + "_" + nomeAcao + ".log");

        try {
            Files.createDirectories(arquivoLog.getParent());
            processo.arquivoLog = new BufferedOutputStream(Files.newOutputStream(arquivoLog));
            escreverTexto(processo.arquivoLog, "Projeto: " + projeto.getNome() + QUEBRA
                    + "Ação: " + acao + QUEBRA
                    + "Comando: " + comando + QUEBRA
                    + "Pasta: " + projeto.getPasta() + QUEBRA
                    + "Início: " + FORMATO_LOG.format(inicio) + QUEBRA
                    + SEPARADOR + QUEBRA);

            ProcessBuilder builder = bat
                    ? new ProcessBuilder("cmd", "/d", "/v:off", "/s", "/c", comandoExecucaoBat(projeto.getArgumentosBat()))
                    : new ProcessBuilder("cmd", "/s", "/c", "\"" + comando + "\"");
            builder
                    .directory(pasta.toFile())
                    .redirectErrorStream(true)
                    .redirectInput(ProcessBuilder.Redirect.PIPE);
            aplicarEnv(builder.environment(), envExtra);
            if (bat) {
                String caminhoBat = pasta.resolve(projeto.getArquivoBat()).toString();
                aplicarEnv(builder.environment(), Map.of(VARIAVEL_ARQUIVO_BAT, caminhoBat));
            }
            processo.processo = builder.start();
            // Sem digitação: fecha o stdin para comandos que esperam entrada terminarem
            processo.processo.getOutputStream().close();
        } catch (IOException ex) {
            throw new NegocioException("Não foi possível iniciar o comando: " + ex.getMessage());
        }

        ExecucaoEntity execucao = new ExecucaoEntity();
        execucao.setProjeto(projeto);
        execucao.setAcao(acao);
        execucao.setComando(comando);
        execucao.setPasta(projeto.getPasta());
        execucao.setInicio(inicio);
        execucao.setStatus(StatusExecucao.RODANDO);
        execucao.setCaminhoLog(arquivoLog.toString());
        processo.execucao = bat ? transacao.execute(status -> {
            projetoRepository.atualizarArgumentosBat(projeto.getId(), projeto.getArgumentosBat());
            return execucaoRepository.save(execucao);
        }) : execucaoRepository.save(execucao);
        return processo.execucao;
    }

    private String comandoExecucaoBat(String argumentos) {
        // O cmd expande o nome uma vez, dentro de aspas, com expansão atrasada desativada.
        String arquivo = "\"%" + VARIAVEL_ARQUIVO_BAT + "%\"";
        return "\"" + arquivo + (argumentos.isEmpty() ? "" : " " + argumentos) + "\"";
    }

    /** Variáveis do Windows não diferenciam maiúsculas: remove "Path" antes de gravar "PATH". */
    private void aplicarEnv(Map<String, String> env, Map<String, String> envExtra) {
        if (envExtra == null) {
            return;
        }
        envExtra.forEach((chave, valor) -> {
            env.keySet().removeIf(existente -> existente.equalsIgnoreCase(chave));
            env.put(chave, valor);
        });
    }

    /** Thread de leitura: grava a saída no log, alimenta o buffer e finaliza a execução. */
    private void acompanhar(ProcessoEmExecucao processo, Consumer<ExecucaoEntity> aoTerminar) {
        ExecucaoEntity execucao = processo.execucao;
        try {
            lerSaida(processo);
            int codigo = processo.processo.waitFor();
            finalizar(processo, codigo);
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            processo.interrompido = true;
            encerrarArvore(processo.processo);
            finalizar(processo, null);
        } catch (RuntimeException ex) {
            log.error("Falha ao acompanhar a execução {}", execucao.getId(), ex);
            finalizar(processo, null);
        } finally {
            emAndamento.remove(processo.projetoId, processo);
        }

        if (aoTerminar != null) {
            try {
                aoTerminar.accept(processo.execucao);
            } catch (RuntimeException ex) {
                log.error("Falha no callback de término da execução {}", execucao.getId(), ex);
            }
        }
    }

    private void lerSaida(ProcessoEmExecucao processo) {
        CharsetDecoder decoder = StandardCharsets.UTF_8.newDecoder()
                .onMalformedInput(CodingErrorAction.REPLACE)
                .onUnmappableCharacter(CodingErrorAction.REPLACE);
        // Espaço extra para os bytes de um caractere multibyte que ficou incompleto no lote anterior
        ByteBuffer entrada = ByteBuffer.allocate(TAMANHO_LEITURA + 8);
        byte[] lido = new byte[TAMANHO_LEITURA];

        try (InputStream saida = processo.processo.getInputStream()) {
            int n;
            while ((n = saida.read(lido)) != -1) {
                gravarLog(processo, lido, n);
                entrada.put(lido, 0, n);
                decodificar(processo, decoder, entrada, false);
            }
        } catch (IOException ex) {
            // Stream fechado ao encerrar o processo: trata como fim da saída
            log.debug("Leitura da execução {} encerrada: {}", processo.execucao.getId(), ex.getMessage());
        }
        decodificar(processo, decoder, entrada, true);
    }

    private void decodificar(ProcessoEmExecucao processo, CharsetDecoder decoder, ByteBuffer entrada,
                             boolean fimDaEntrada) {
        entrada.flip();
        CharBuffer texto = CharBuffer.allocate(entrada.remaining() + 8);
        decoder.decode(entrada, texto, fimDaEntrada);
        if (fimDaEntrada) {
            decoder.flush(texto);
        }
        entrada.compact();
        texto.flip();
        if (!texto.hasRemaining()) {
            return;
        }
        boolean cheio;
        synchronized (processo.pendente) {
            processo.pendente.append(texto);
            cheio = processo.pendente.length() > LIMITE_BUFFER;
        }
        if (cheio) {
            publicarSaida(processo);
        }
    }

    private void gravarLog(ProcessoEmExecucao processo, byte[] dados, int tamanho) {
        try {
            processo.arquivoLog.write(dados, 0, tamanho);
            processo.arquivoLog.flush();
        } catch (IOException ex) {
            log.warn("Falha ao gravar o log da execução {}: {}", processo.execucao.getId(), ex.getMessage());
        }
    }

    /** Grava fim, código e status; escreve o rodapé; publica o último lote e a mensagem de fim. */
    private void finalizar(ProcessoEmExecucao processo, Integer codigo) {
        if (processo.agendamento != null) {
            processo.agendamento.cancel(false);
        }
        ExecucaoEntity execucao = processo.execucao;
        LocalDateTime fim = LocalDateTime.now();
        StatusExecucao status;
        if (processo.interrompido) {
            status = StatusExecucao.INTERROMPIDO;
        } else {
            status = codigo != null && codigo == 0 ? StatusExecucao.OK : StatusExecucao.ERRO;
        }

        try {
            escreverTexto(processo.arquivoLog, QUEBRA + SEPARADOR + QUEBRA
                    + "Fim: " + FORMATO_LOG.format(fim) + QUEBRA
                    + "Duração: " + formatarDuracao(Duration.between(execucao.getInicio(), fim)) + QUEBRA
                    + "Código: " + (codigo == null ? "-" : codigo) + QUEBRA
                    + "Status: " + status + QUEBRA);
        } catch (IOException ex) {
            log.warn("Falha ao gravar o rodapé do log da execução {}: {}", execucao.getId(), ex.getMessage());
        }
        processo.liberarRecursos();

        execucao.setFim(fim);
        execucao.setCodigoSaida(codigo);
        execucao.setStatus(status);
        try {
            processo.execucao = execucaoRepository.save(execucao);
        } catch (RuntimeException ex) {
            log.error("Falha ao gravar o término da execução {}", execucao.getId(), ex);
        }

        publicarSaida(processo);
        // Libera o projeto antes do "fim" para que uma nova ação disparada pelo cliente não seja recusada
        emAndamento.remove(processo.projetoId, processo);
        publicar(mensagemExecucao("fim", processo.execucao));
    }

    /** Publica o que estiver acumulado no buffer; o lock garante a ordem dos lotes. */
    private void publicarSaida(ProcessoEmExecucao processo) {
        synchronized (processo.lockPublicacao) {
            String dados;
            synchronized (processo.pendente) {
                if (processo.pendente.length() == 0) {
                    return;
                }
                dados = processo.pendente.toString();
                processo.pendente.setLength(0);
            }
            Map<String, Object> mensagem = new LinkedHashMap<>();
            mensagem.put("tipo", "saida");
            mensagem.put("execucaoId", processo.execucao.getId());
            mensagem.put("projetoId", processo.projetoId);
            mensagem.put("dados", dados);
            publicar(mensagem);
        }
    }

    private Map<String, Object> mensagemExecucao(String tipo, ExecucaoEntity execucao) {
        Map<String, Object> mensagem = new LinkedHashMap<>();
        mensagem.put("tipo", tipo);
        mensagem.put("execucao", converterExecucao.converter(execucao));
        return mensagem;
    }

    private void publicar(Map<String, Object> mensagem) {
        try {
            webSocketHandler.publicar(objectMapper.writeValueAsString(mensagem));
        } catch (JsonProcessingException ex) {
            log.error("Falha ao serializar a mensagem do WebSocket", ex);
        }
    }

    /** taskkill /T percorre a árvore enquanto o pai vive; depois destroyForcibly como reforço. */
    private void encerrarArvore(Process processo) {
        if (processo == null || !processo.isAlive()) {
            return;
        }
        List<ProcessHandle> descendentes = new ArrayList<>(processo.descendants().toList());
        try {
            Process taskkill = new ProcessBuilder("taskkill", "/PID", String.valueOf(processo.pid()), "/T", "/F")
                    .redirectErrorStream(true)
                    .redirectOutput(ProcessBuilder.Redirect.DISCARD)
                    .start();
            taskkill.waitFor(5, TimeUnit.SECONDS);
        } catch (IOException ex) {
            log.warn("Falha ao executar taskkill no PID {}: {}", processo.pid(), ex.getMessage());
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
        }
        descendentes.forEach(ProcessHandle::destroyForcibly);
        processo.descendants().forEach(ProcessHandle::destroyForcibly);
        processo.destroyForcibly();
    }

    private static void escreverTexto(OutputStream saida, String texto) throws IOException {
        saida.write(texto.getBytes(StandardCharsets.UTF_8));
        saida.flush();
    }

    private static String rotuloDaAcao(String acao) {
        return Arrays.stream(Acao.values())
                .filter(a -> a.name().equals(acao))
                .map(Acao::getRotulo)
                .findFirst()
                .orElse(acao);
    }

    private static String formatarDuracao(Duration duracao) {
        long segundos = Math.max(0, duracao.getSeconds());
        return String.format("%02d:%02d:%02d", segundos / 3600, (segundos % 3600) / 60, segundos % 60);
    }

    private static ThreadFactory fabricaDaemon(String prefixo) {
        AtomicInteger contador = new AtomicInteger();
        return tarefa -> {
            Thread thread = new Thread(tarefa, prefixo + contador.incrementAndGet());
            thread.setDaemon(true);
            return thread;
        };
    }

    /** Estado em memória de uma execução em andamento. */
    private static class ProcessoEmExecucao {

        private final StringBuilder pendente = new StringBuilder();
        private final Object lockPublicacao = new Object();
        private final Long projetoId;

        private ProcessoEmExecucao(Long projetoId) {
            this.projetoId = projetoId;
        }
        private volatile ExecucaoEntity execucao;
        private volatile Process processo;
        private volatile OutputStream arquivoLog;
        private volatile ScheduledFuture<?> agendamento;
        private volatile boolean interrompido;

        /** Fecha o log; se o processo subiu mas a execução não foi registrada, encerra-o. */
        private void liberarRecursos() {
            if (arquivoLog != null) {
                try {
                    arquivoLog.close();
                } catch (IOException ignorada) {
                    // nada a fazer: o arquivo já recebeu o que foi possível gravar
                }
            }
            if (execucao == null && processo != null) {
                processo.destroyForcibly();
            }
        }
    }
}
