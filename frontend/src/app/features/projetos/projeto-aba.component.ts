import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  LOCALE_ID,
  OnInit,
  computed,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { ExecucoesService } from '../../core/execucoes.service';
import { mensagemDeErro } from '../../core/mensagem-erro';
import { ProjetosService } from '../../core/projetos.service';
import { WebSocketService } from '../../core/websocket.service';
import { EventoExecucao, ExecucaoResponse } from '../../models/execucao.model';
import { Projeto } from '../../models/projeto.model';
import { TabsService } from '../../layout/tabs/tabs.service';
import { DialogoService } from '../../shared/dialogo/dialogo.service';
import { TerminalComponent } from '../../shared/terminal/terminal.component';
import { ROTULO_ACAO, formatarDuracao } from './execucao-visual';
import { EstadoProjeto, ProjetoEstadoService } from './projeto-estado.service';
import { ProjetoConfiguracaoComponent } from './projeto-configuracao.component';
import { abaDoProjeto } from './projeto-visual';

const ANSI_CIANO = '\x1b[36m';
const ANSI_CINZA = '\x1b[90m';
const ANSI_VERDE = '\x1b[32m';
const ANSI_AMARELO = '\x1b[33m';
const ANSI_VERMELHO = '\x1b[31m';
const ANSI_RESET = '\x1b[0m';

/** Limite do texto ao vivo guardado para restaurar o terminal (~2 MB); o início é descartado. */
const LIMITE_BUFFER_AO_VIVO = 2 * 1024 * 1024;

/** Aba de um projeto: terminal com a saída das execuções e tela de configurações. */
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
  private readonly estadoService = inject(ProjetoEstadoService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly datePipe = new DatePipe(inject(LOCALE_ID));

  readonly projetoId = input.required<number>();

  private readonly terminal = viewChild.required(TerminalComponent);

  protected readonly projeto = computed(() => this.projetosService.obter(this.projetoId()));

  /** Estado compartilhado com os painéis de ações e histórico; definido no ngOnInit. */
  private estado!: EstadoProjeto;

  /** Execuções do projeto, da mais recente para a mais antiga. */
  private get historico(): EstadoProjeto['historico'] {
    return this.estado.historico;
  }

  /** Execução anterior cujo log está no terminal; `null` é o modo ao vivo. */
  private get selecionadaId(): EstadoProjeto['selecionadaId'] {
    return this.estado.selecionadaId;
  }

  /** Tela de configurações aberta no lugar do terminal (o terminal só fica escondido). */
  protected get configuracoesAbertas(): EstadoProjeto['configuracoesAbertas'] {
    return this.estado.configuracoesAbertas;
  }

  /** Texto escrito no modo ao vivo, para reescrevê-lo ao sair de um log antigo. */
  private bufferAoVivo = '';

  ngOnInit(): void {
    const projetoId = this.projetoId();

    this.estado = this.estadoService.estado(projetoId);
    this.destroyRef.onDestroy(() => this.estadoService.remover(projetoId));
    this.estado.selecao
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((execucao) => this.selecionar(execucao));
    this.estado.limpeza
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.limpar());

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

  private limpar(): void {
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

  protected fecharConfiguracoes(): void {
    this.configuracoesAbertas.set(false);
  }

  /** Os campos maxsockets/porta do painel de ações já voltam ao valor do projeto pelo linkedSignal. */
  protected aoSalvar(projeto: Projeto): void {
    this.tabs.atualizar(abaDoProjeto(projeto));
    this.carregarAcoes();
  }

  /** Prévia dos comandos de cada ação, para os tooltips. */
  private carregarAcoes(): void {
    this.execucoesService.acoes(this.projetoId()).subscribe({
      next: (acoes) => this.estado.acoes.set(acoes),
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
}
