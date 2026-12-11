import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  LOCALE_ID,
  OnInit,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter, firstValueFrom } from 'rxjs';
import { ExecucoesService } from '../../core/execucoes.service';
import { mensagemDeErro } from '../../core/mensagem-erro';
import { ProjetosService } from '../../core/projetos.service';
import { WebSocketService } from '../../core/websocket.service';
import { Acao, AcaoProjeto, EventoExecucao, ExecucaoResponse, ExecutarRequest } from '../../models/execucao.model';
import { Projeto, TipoProjeto } from '../../models/projeto.model';
import { TabsService } from '../../layout/tabs/tabs.service';
import { DialogoService } from '../../shared/dialogo/dialogo.service';
import { TerminalComponent } from '../../shared/terminal/terminal.component';
import { ROTULO_ACAO, formatarDuracao } from './execucao-visual';
import { EstadoHistorico, HistoricoService } from './historico.service';
import { ProjetoConfiguracaoComponent } from './projeto-configuracao.component';
import { abaDoProjeto } from './projeto-visual';

type CampoAcao = 'maxsockets' | 'porta';

interface BotaoAcao {
  acao: Acao;
  icone: string;
  separadorAntes?: boolean;
  campo?: CampoAcao;
}

const BOTOES_POR_TIPO: Record<TipoProjeto, BotaoAcao[]> = {
  JAVA: [
    { acao: 'JAVA_RUN', icone: 'codicon-play' },
    { acao: 'SPRING_BOOT_RUN', icone: 'codicon-run-all' },
    { acao: 'CLEAN_PACKAGE', icone: 'codicon-package', separadorAntes: true },
    { acao: 'CLEAN_PACKAGE_SKIP_TESTS', icone: 'codicon-package' },
    { acao: 'CLEAN_INSTALL', icone: 'codicon-tools' },
    { acao: 'CLEAN_INSTALL_SKIP_TESTS', icone: 'codicon-tools' },
  ],
  ANGULAR: [
    { acao: 'NPM_INSTALL', icone: 'codicon-cloud-download', campo: 'maxsockets' },
    { acao: 'NPM_BUILD', icone: 'codicon-tools' },
    { acao: 'SERVE', icone: 'codicon-globe', campo: 'porta' },
    { acao: 'BUILD_SERVE', icone: 'codicon-run-all' },
    { acao: 'INSTALAR_SERVE', icone: 'codicon-extensions', separadorAntes: true },
  ],
};

const ANSI_CIANO = '\x1b[36m';
const ANSI_CINZA = '\x1b[90m';
const ANSI_VERDE = '\x1b[32m';
const ANSI_AMARELO = '\x1b[33m';
const ANSI_VERMELHO = '\x1b[31m';
const ANSI_RESET = '\x1b[0m';

/** Limite do texto ao vivo guardado para restaurar o terminal (~2 MB); o início é descartado. */
const LIMITE_BUFFER_AO_VIVO = 2 * 1024 * 1024;

/** Aba de um projeto: barra de ações, terminal com a saída das execuções e histórico. */
@Component({
  selector: 'app-projeto-aba',
  imports: [TerminalComponent, ProjetoConfiguracaoComponent],
  templateUrl: './projeto-aba.component.html',
  styleUrl: './projeto-aba.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjetoAbaComponent implements OnInit {

  private readonly projetosService = inject(ProjetosService);
  private readonly execucoesService = inject(ExecucoesService);
  private readonly webSocket = inject(WebSocketService);
  private readonly dialogo = inject(DialogoService);
  private readonly tabs = inject(TabsService);
  private readonly historicoService = inject(HistoricoService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly datePipe = new DatePipe(inject(LOCALE_ID));

  readonly projetoId = input.required<number>();

  private readonly terminal = viewChild.required(TerminalComponent);

  protected readonly rotulos = ROTULO_ACAO;
  protected readonly projeto = computed(() => this.projetosService.obter(this.projetoId()));
  protected readonly botoes = computed(() => {
    const projeto = this.projeto();
    return projeto ? BOTOES_POR_TIPO[projeto.tipo] : [];
  });

  private readonly acoes = signal<AcaoProjeto[]>([]);

  /** Comando de prévia de cada ação, para o tooltip. */
  protected readonly comandos = computed(
    () => new Map(this.acoes().map((acao) => [acao.acao, acao.comando] as const)),
  );

  /** Valores digitados; voltam ao do projeto quando ele muda ou é recarregado. */
  protected readonly maxsockets = linkedSignal(() => this.textoDe(this.projeto()?.installMaxsockets));
  protected readonly porta = linkedSignal(() => this.textoDe(this.projeto()?.servePort));

  protected readonly execucaoRodando = computed(() => this.webSocket.execucaoRodando(this.projetoId()));

  /** Entre o clique e a resposta do executar (consultas de jar/dist e diálogo de escolha). */
  private readonly iniciando = signal(false);

  protected readonly acoesDesabilitadas = computed(() => !!this.execucaoRodando() || this.iniciando());

  /** Painel de configurações aberto no lugar do terminal (o terminal só fica escondido). */
  protected readonly configuracoesAbertas = signal(false);

  /** Histórico e execução selecionada, compartilhados com o painel de histórico; definido no ngOnInit. */
  private estado!: EstadoHistorico;

  /** Execuções do projeto, da mais recente para a mais antiga. */
  private get historico(): EstadoHistorico['historico'] {
    return this.estado.historico;
  }

  /** Execução anterior cujo log está no terminal; `null` é o modo ao vivo. */
  private get selecionadaId(): EstadoHistorico['selecionadaId'] {
    return this.estado.selecionadaId;
  }

  /** Texto escrito no modo ao vivo, para reescrevê-lo ao sair de um log antigo. */
  private bufferAoVivo = '';

  ngOnInit(): void {
    const projetoId = this.projetoId();

    this.estado = this.historicoService.estado(projetoId);
    this.destroyRef.onDestroy(() => this.historicoService.remover(projetoId));
    this.estado.selecao
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((execucao) => this.selecionar(execucao));

    this.webSocket
      .eventosDoProjeto(projetoId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((evento) => this.exibirEvento(evento));

    this.execucoesService.logsLimpos
      .pipe(
        filter((id) => id === null || id === projetoId),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.carregarHistorico());

    this.carregarAcoes();
    this.carregarHistorico();
  }

  protected valorDoCampo(campo: CampoAcao): string {
    return campo === 'maxsockets' ? this.maxsockets() : this.porta();
  }

  protected alterarCampo(campo: CampoAcao, evento: Event): void {
    const valor = (evento.target as HTMLInputElement).value;
    (campo === 'maxsockets' ? this.maxsockets : this.porta).set(valor);
  }

  protected async executar(acao: Acao): Promise<void> {
    if (this.acoesDesabilitadas()) {
      return;
    }
    this.iniciando.set(true);
    try {
      const request = await this.montarRequest(acao);
      if (request) {
        const execucao = await firstValueFrom(this.execucoesService.executar(this.projetoId(), request));
        this.webSocket.registrar(execucao);
      }
    } catch (erro) {
      await this.dialogo.aviso('Erro', mensagemDeErro(erro));
    } finally {
      this.iniciando.set(false);
    }
  }

  protected async parar(): Promise<void> {
    const execucao = this.execucaoRodando();
    if (!execucao) {
      return;
    }
    try {
      await firstValueFrom(this.execucoesService.parar(execucao.id));
    } catch (erro) {
      await this.dialogo.aviso('Erro', mensagemDeErro(erro));
    }
  }

  protected limpar(): void {
    this.terminal().limpar();
    if (this.selecionadaId() === null) {
      this.bufferAoVivo = '';
    }
  }

  /**
   * Execução RODANDO: volta ao modo ao vivo. Execução já selecionada: idem (desfaz a seleção).
   * Outra execução: mostra o log dela no terminal; a saída ao vivo segue acumulando no buffer.
   */
  private selecionar(execucao: ExecucaoResponse): void {
    if (execucao.status === 'RODANDO' || this.selecionadaId() === execucao.id) {
      this.voltarAoVivo();
      return;
    }
    this.selecionadaId.set(execucao.id);
    this.execucoesService.log(execucao.id).subscribe({
      next: (log) => {
        // Ignora a resposta se, enquanto ela chegava, o usuário trocou de item ou voltou ao vivo.
        if (this.selecionadaId() !== execucao.id) {
          return;
        }
        const terminal = this.terminal();
        terminal.limpar();
        terminal.escrever(`${ANSI_CINZA}Log de ${ROTULO_ACAO[execucao.acao]} em ${this.formatarData(execucao.inicio)}${ANSI_RESET}\n`);
        terminal.escrever(log);
      },
      error: (erro: unknown) => {
        if (this.selecionadaId() === execucao.id) {
          this.voltarAoVivo();
        }
        void this.dialogo.aviso('Erro', mensagemDeErro(erro));
      },
    });
  }

  protected abrirConfiguracoes(): void {
    this.configuracoesAbertas.set(true);
  }

  protected fecharConfiguracoes(): void {
    this.configuracoesAbertas.set(false);
  }

  /** Os campos maxsockets/porta da barra já voltam ao valor do projeto pelo linkedSignal. */
  protected aoSalvar(projeto: Projeto): void {
    this.tabs.atualizar(abaDoProjeto(projeto));
    this.carregarAcoes();
  }

  /** Prévia dos comandos de cada ação, para os tooltips. */
  private carregarAcoes(): void {
    this.execucoesService.acoes(this.projetoId()).subscribe({
      next: (acoes) => this.acoes.set(acoes),
      error: (erro: unknown) => void this.dialogo.aviso('Erro', mensagemDeErro(erro)),
    });
  }

  /** Recarrega o histórico; se o log exibido foi apagado, volta ao modo ao vivo. */
  private carregarHistorico(): void {
    // Reidratação: a execução mais recente ainda rodando mantém os botões bloqueados.
    this.execucoesService.listar(this.projetoId()).subscribe({
      next: (execucoes) => {
        this.historico.set(execucoes);
        if (execucoes[0]?.status === 'RODANDO') {
          this.webSocket.registrar(execucoes[0]);
        }
        const selecionada = this.selecionadaId();
        if (selecionada !== null && !execucoes.some((execucao) => execucao.id === selecionada)) {
          this.voltarAoVivo();
        }
      },
      error: (erro: unknown) => void this.dialogo.aviso('Erro', mensagemDeErro(erro)),
    });
  }

  /** Monta o corpo do executar; `null` quando o usuário cancela ou falta o artefato necessário. */
  private async montarRequest(acao: Acao): Promise<ExecutarRequest | null> {
    const projetoId = this.projetoId();

    switch (acao) {
      case 'JAVA_RUN': {
        const jars = await firstValueFrom(this.execucoesService.jars(projetoId));
        if (jars.length === 0) {
          await this.dialogo.aviso('Run', 'Nenhum .jar em target\\. Rode um Clean package antes.');
          return null;
        }
        const jar = jars.length === 1 ? jars[0] : await this.escolher('Escolha o jar', 'Qual .jar executar?', jars);
        return jar ? { acao, jar } : null;
      }
      case 'SERVE': {
        const dists = await firstValueFrom(this.execucoesService.dists(projetoId));
        if (dists.length === 0) {
          await this.dialogo.aviso('Serve', 'Nenhuma pasta com index.html em dist\\. Rode o Build antes.');
          return null;
        }
        const dist =
          dists.length === 1 ? dists[0] : await this.escolher('Escolha a pasta', 'Qual pasta servir?', dists);
        return dist ? { acao, dist, porta: this.porta() } : null;
      }
      case 'BUILD_SERVE': {
        // Com 0 ou 1 pasta o backend resolve depois do build.
        const dists = await firstValueFrom(this.execucoesService.dists(projetoId));
        if (dists.length <= 1) {
          return { acao, porta: this.porta() };
        }
        const dist = await this.escolher('Escolha a pasta', 'Qual pasta servir após o build?', dists);
        return dist ? { acao, dist, porta: this.porta() } : null;
      }
      case 'NPM_INSTALL':
        return { acao, maxsockets: this.maxsockets() };
      default:
        return { acao };
    }
  }

  private escolher(titulo: string, mensagem: string, opcoes: string[]): Promise<string | null> {
    return this.dialogo.escolher(
      titulo,
      mensagem,
      opcoes.map((opcao) => ({ rotulo: opcao, valor: opcao })),
    );
  }

  private exibirEvento(evento: EventoExecucao): void {
    let texto: string;
    if (evento.tipo === 'inicio') {
      texto = `${ANSI_CIANO}> ${evento.execucao.comando}${ANSI_RESET}\n${ANSI_CINZA}${evento.execucao.pasta}${ANSI_RESET}\n`;
      this.atualizarHistorico(evento.execucao);
    } else if (evento.tipo === 'saida') {
      texto = evento.dados;
    } else {
      texto = `\n${this.resumo(evento.execucao)}\n\n`;
      this.atualizarHistorico(evento.execucao);
    }

    this.bufferAoVivo += texto;
    if (this.bufferAoVivo.length > LIMITE_BUFFER_AO_VIVO) {
      this.bufferAoVivo = this.bufferAoVivo.slice(-LIMITE_BUFFER_AO_VIVO);
    }

    if (this.selecionadaId() === null) {
      this.terminal().escrever(texto);
    } else if (evento.tipo === 'inicio') {
      // Uma nova execução tira o terminal do log antigo (o buffer já contém o cabeçalho dela).
      this.voltarAoVivo();
    }
  }

  /** Sai do log antigo: limpa o terminal e reescreve o que foi acumulado ao vivo. */
  private voltarAoVivo(): void {
    if (this.selecionadaId() === null) {
      return;
    }
    this.selecionadaId.set(null);
    const terminal = this.terminal();
    terminal.limpar();
    terminal.escrever(this.bufferAoVivo);
  }

  /** Insere a execução no topo do histórico ou substitui o item existente. */
  private atualizarHistorico(execucao: ExecucaoResponse): void {
    this.historico.update((execucoes) =>
      execucoes.some((item) => item.id === execucao.id)
        ? execucoes.map((item) => (item.id === execucao.id ? execucao : item))
        : [execucao, ...execucoes],
    );
  }

  private resumo(execucao: ExecucaoResponse): string {
    const rotulo = ROTULO_ACAO[execucao.acao];
    const duracao = formatarDuracao(execucao.duracaoSegundos);

    switch (execucao.status) {
      case 'OK':
        return `${ANSI_VERDE}✔ ${rotulo} concluído com sucesso (código 0) em ${duracao}${ANSI_RESET}`;
      case 'INTERROMPIDO':
        return `${ANSI_AMARELO}■ ${rotulo} interrompido após ${duracao}${ANSI_RESET}`;
      default:
        return `${ANSI_VERMELHO}✖ ${rotulo} terminou com erro (código ${execucao.codigoSaida ?? '?'}) em ${duracao}${ANSI_RESET}`;
    }
  }

  private formatarData(dataIso: string): string {
    return this.datePipe.transform(dataIso, 'dd/MM/yyyy HH:mm:ss') ?? dataIso;
  }

  private textoDe(valor: string | null | undefined): string {
    return valor ?? '';
  }
}
