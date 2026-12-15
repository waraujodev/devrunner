import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ExecucoesService } from '../../core/execucoes.service';
import { mensagemDeErro } from '../../core/mensagem-erro';
import { ProjetosService } from '../../core/projetos.service';
import { WebSocketService } from '../../core/websocket.service';
import { TabsService } from '../../layout/tabs/tabs.service';
import { Acao, ExecutarRequest } from '../../models/execucao.model';
import { Projeto, TipoProjeto } from '../../models/projeto.model';
import { DialogoService } from '../../shared/dialogo/dialogo.service';
import { SeletorComponent } from '../../shared/seletor/seletor.component';
import { ROTULO_ACAO } from './execucao-visual';
import { ProjetoEstadoService } from './projeto-estado.service';

interface BotaoAcao {
  acao: Acao;
  icone: string;
}

/** Ações avulsas; os objetivos Maven e os passos npm ficam nos painéis Maven e npm. */
const BOTOES_POR_TIPO: Record<TipoProjeto, BotaoAcao[]> = {
  BAT: [{ acao: 'BAT_RUN', icone: 'codicon-play' }],
  JAVA: [
    { acao: 'SPRING_BOOT_RUN', icone: 'codicon-run-all' },
  ],
  // Em Angular a ação é o "npm run <script>", com o seletor de scripts.
  ANGULAR: [],
};

/** Painel lateral direito com as ações avulsas do projeto da aba ativa, além de Parar, Limpar e Configurações. */
@Component({
  selector: 'app-acoes-painel',
  imports: [SeletorComponent],
  templateUrl: './acoes-painel.component.html',
  styleUrl: './acoes-painel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AcoesPainelComponent {

  private readonly tabs = inject(TabsService);
  private readonly projetosService = inject(ProjetosService);
  private readonly execucoesService = inject(ExecucoesService);
  private readonly webSocket = inject(WebSocketService);
  private readonly dialogo = inject(DialogoService);
  private readonly estadoService = inject(ProjetoEstadoService);

  protected readonly rotulos = ROTULO_ACAO;

  private readonly projetoId = computed(() => this.tabs.ativa()?.projetoId ?? null);

  protected readonly projeto = computed(() => {
    const id = this.projetoId();
    return id ? this.projetosService.obter(id) : undefined;
  });

  protected readonly estado = computed(() => {
    const id = this.projetoId();
    return id ? this.estadoService.estado(id) : null;
  });

  protected readonly botoes = computed(() => {
    const projeto = this.projeto();
    return projeto ? BOTOES_POR_TIPO[projeto.tipo] : [];
  });

  /** Comando de prévia de cada ação, para o tooltip. */
  protected readonly comandos = computed(
    () => new Map((this.estado()?.acoes() ?? []).map((acao) => [acao.acao, acao.comando] as const)),
  );

  protected readonly execucaoRodando = computed(() => {
    const id = this.projetoId();
    return id ? this.webSocket.execucaoRodando(id) : null;
  });

  protected readonly acoesDesabilitadas = computed(
    () => !!this.execucaoRodando() || !!this.estado()?.iniciando(),
  );

  /** Scripts do package.json (Angular); vazio enquanto carregam. */
  protected readonly scripts = computed(() => this.estado()?.scripts() ?? []);

  /** Script do seletor: o salvo no projeto, senão "start", senão o primeiro. */
  protected readonly scriptSelecionado = computed(() => {
    const scripts = this.scripts();
    const salvo = this.projeto()?.npmScript ?? '';
    if (scripts.includes(salvo)) {
      return salvo;
    }
    return scripts.includes('start') ? 'start' : (scripts[0] ?? '');
  });

  constructor() {
    // Carrega os scripts do package.json na primeira vez que um projeto Angular aparece no painel.
    effect(() => {
      const projeto = this.projeto();
      const estado = this.estado();
      if (projeto?.tipo === 'ANGULAR' && estado && estado.scripts() === null) {
        estado.scripts.set([]);
        this.execucoesService.scripts(projeto.id).subscribe({
          next: (scripts) => estado.scripts.set(scripts),
          error: (erro: unknown) => {
            estado.scripts.set(null);
            void this.dialogo.aviso('Erro', mensagemDeErro(erro));
          },
        });
      }
    });
  }

  /** Comando que o play vai rodar, para o tooltip. */
  protected readonly comandoScript = computed(() => {
    const porta = this.estado()?.portaScript().trim();
    return `npm run ${this.scriptSelecionado()}${porta ? ` -- --port ${porta}` : ''}`;
  });

  /** Ao sair do campo, grava a porta do npm run no projeto; em erro, volta ao valor gravado. */
  protected gravarPortaScript(projeto: Projeto): void {
    const estado = this.estado();
    const porta = estado?.portaScript().trim() ?? '';
    if (!estado || porta === projeto.npmScriptPorta || !this.scriptSelecionado()) {
      return;
    }
    this.projetosService.salvarScript(projeto.id, this.scriptSelecionado(), porta).subscribe({
      error: (erro: unknown) => {
        estado.portaScript.set(projeto.npmScriptPorta);
        void this.dialogo.aviso('Erro', mensagemDeErro(erro));
      },
    });
  }

  /** Grava o script escolhido no projeto (a tela muda na hora; em erro, volta). */
  protected escolherScript(projeto: Projeto, script: string): void {
    this.projetosService.atualizarNaLista({ ...projeto, npmScript: script });
    this.projetosService.salvarScript(projeto.id, script).subscribe({
      error: (erro: unknown) => {
        this.projetosService.atualizarNaLista(projeto);
        void this.dialogo.aviso('Erro', mensagemDeErro(erro));
      },
    });
  }

  protected async executar(acao: Acao): Promise<void> {
    const projetoId = this.projetoId();
    const estado = this.estado();
    if (!projetoId || !estado || this.acoesDesabilitadas()) {
      return;
    }
    estado.iniciando.set(true);
    try {
      const request = this.montarRequest(acao);
      const execucao = await firstValueFrom(this.execucoesService.executar(projetoId, request));
      this.webSocket.registrar(execucao);
      if (request.acao === 'BAT_RUN') {
        this.projetosService.atualizarArgumentosBat(projetoId, request.argumentosBat ?? '');
      }
    } catch (erro) {
      await this.dialogo.aviso('Erro', mensagemDeErro(erro));
    } finally {
      estado.iniciando.set(false);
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
    this.estado()?.limpeza.next();
  }

  protected abrirConfiguracoes(): void {
    this.estado()?.configuracoesAbertas.set(true);
  }

  /** Inclui os parâmetros digitados no painel quando a ação os utiliza. */
  private montarRequest(acao: Acao): ExecutarRequest {
    if (acao === 'BAT_RUN') {
      return { acao, argumentosBat: this.estado()?.argumentosBat().trim() ?? '' };
    }
    if (acao === 'NPM_SCRIPT') {
      return { acao, script: this.scriptSelecionado(), porta: this.estado()?.portaScript().trim() ?? '' };
    }
    return { acao };
  }
}
