import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { firstValueFrom } from 'rxjs';
import { ExecucoesService } from '../../core/execucoes.service';
import { mensagemDeErro } from '../../core/mensagem-erro';
import { ProjetosService } from '../../core/projetos.service';
import { WebSocketService } from '../../core/websocket.service';
import { Acao, AcaoProjeto, EventoExecucao, ExecucaoResponse, ExecutarRequest } from '../../models/execucao.model';
import { TipoProjeto } from '../../models/projeto.model';
import { DialogoService } from '../../shared/dialogo/dialogo.service';
import { TerminalComponent } from '../../shared/terminal/terminal.component';
import { ICONE_TIPO_PROJETO } from './projeto-visual';

type CampoAcao = 'maxsockets' | 'porta';

interface BotaoAcao {
  acao: Acao;
  rotulo: string;
  icone: string;
  separadorAntes?: boolean;
  campo?: CampoAcao;
}

const BOTOES_POR_TIPO: Record<TipoProjeto, BotaoAcao[]> = {
  JAVA: [
    { acao: 'JAVA_RUN', rotulo: 'Run', icone: 'codicon-play' },
    { acao: 'SPRING_BOOT_RUN', rotulo: 'Spring Boot run', icone: 'codicon-run-all' },
    { acao: 'CLEAN_PACKAGE', rotulo: 'Clean package', icone: 'codicon-package', separadorAntes: true },
    { acao: 'CLEAN_PACKAGE_SKIP_TESTS', rotulo: 'Clean package sem testes', icone: 'codicon-package' },
    { acao: 'CLEAN_INSTALL', rotulo: 'Clean install', icone: 'codicon-tools' },
    { acao: 'CLEAN_INSTALL_SKIP_TESTS', rotulo: 'Clean install sem testes', icone: 'codicon-tools' },
  ],
  ANGULAR: [
    { acao: 'NPM_INSTALL', rotulo: 'Install', icone: 'codicon-cloud-download', campo: 'maxsockets' },
    { acao: 'NPM_BUILD', rotulo: 'Build', icone: 'codicon-tools' },
    { acao: 'SERVE', rotulo: 'Serve', icone: 'codicon-globe', campo: 'porta' },
    { acao: 'BUILD_SERVE', rotulo: 'Build + Serve', icone: 'codicon-run-all' },
    { acao: 'INSTALAR_SERVE', rotulo: 'Instalar serve global', icone: 'codicon-extensions', separadorAntes: true },
  ],
};

const ANSI_CIANO = '\x1b[36m';
const ANSI_CINZA = '\x1b[90m';
const ANSI_VERDE = '\x1b[32m';
const ANSI_AMARELO = '\x1b[33m';
const ANSI_VERMELHO = '\x1b[31m';
const ANSI_RESET = '\x1b[0m';

/** Aba de um projeto: barra de ações e terminal com a saída das execuções. */
@Component({
  selector: 'app-projeto-aba',
  imports: [TerminalComponent],
  templateUrl: './projeto-aba.component.html',
  styleUrl: './projeto-aba.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjetoAbaComponent implements OnInit {

  private readonly projetosService = inject(ProjetosService);
  private readonly execucoesService = inject(ExecucoesService);
  private readonly webSocket = inject(WebSocketService);
  private readonly dialogo = inject(DialogoService);
  private readonly destroyRef = inject(DestroyRef);

  readonly projetoId = input.required<number>();

  private readonly terminal = viewChild.required(TerminalComponent);

  protected readonly icones = ICONE_TIPO_PROJETO;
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

  ngOnInit(): void {
    const projetoId = this.projetoId();

    this.webSocket
      .eventosDoProjeto(projetoId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((evento) => this.exibirEvento(evento));

    this.execucoesService.acoes(projetoId).subscribe({
      next: (acoes) => this.acoes.set(acoes),
      error: (erro: unknown) => void this.dialogo.aviso('Erro', mensagemDeErro(erro)),
    });

    // Reidratação: a execução mais recente ainda rodando mantém os botões bloqueados.
    this.execucoesService.listar(projetoId).subscribe({
      next: (execucoes) => {
        if (execucoes[0]?.status === 'RODANDO') {
          this.webSocket.registrar(execucoes[0]);
        }
      },
      error: (erro: unknown) => void this.dialogo.aviso('Erro', mensagemDeErro(erro)),
    });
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
  }

  protected abrirConfiguracoes(): void {
    // SPEC-10: abrir as configurações do projeto.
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
    const terminal = this.terminal();
    if (evento.tipo === 'inicio') {
      terminal.escrever(
        `${ANSI_CIANO}> ${evento.execucao.comando}${ANSI_RESET}\n${ANSI_CINZA}${evento.execucao.pasta}${ANSI_RESET}\n`,
      );
    } else if (evento.tipo === 'saida') {
      terminal.escrever(evento.dados);
    } else {
      terminal.escrever(`\n${this.resumo(evento.execucao)}\n\n`);
    }
  }

  private resumo(execucao: ExecucaoResponse): string {
    const rotulo = this.acoes().find((acao) => acao.acao === execucao.acao)?.rotulo ?? execucao.acao;
    const duracao = this.formatarDuracao(execucao.duracaoSegundos);

    switch (execucao.status) {
      case 'OK':
        return `${ANSI_VERDE}✔ ${rotulo} concluído com sucesso (código 0) em ${duracao}${ANSI_RESET}`;
      case 'INTERROMPIDO':
        return `${ANSI_AMARELO}■ ${rotulo} interrompido após ${duracao}${ANSI_RESET}`;
      default:
        return `${ANSI_VERMELHO}✖ ${rotulo} terminou com erro (código ${execucao.codigoSaida ?? '?'}) em ${duracao}${ANSI_RESET}`;
    }
  }

  private formatarDuracao(totalSegundos: number): string {
    const segundos = Math.max(0, Math.round(totalSegundos));
    const partes = [Math.floor(segundos / 3600), Math.floor((segundos % 3600) / 60), segundos % 60];
    return partes.map((parte) => String(parte).padStart(2, '0')).join(':');
  }

  private textoDe(valor: number | null | undefined): string {
    return valor === null || valor === undefined ? '' : String(valor);
  }
}
