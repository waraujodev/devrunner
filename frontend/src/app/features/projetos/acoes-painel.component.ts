import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ExecucoesService } from '../../core/execucoes.service';
import { mensagemDeErro } from '../../core/mensagem-erro';
import { ProjetosService } from '../../core/projetos.service';
import { WebSocketService } from '../../core/websocket.service';
import { TabsService } from '../../layout/tabs/tabs.service';
import { Acao, ExecutarRequest } from '../../models/execucao.model';
import { TipoProjeto } from '../../models/projeto.model';
import { DialogoService } from '../../shared/dialogo/dialogo.service';
import { ROTULO_ACAO } from './execucao-visual';
import { ProjetoEstadoService } from './projeto-estado.service';

interface BotaoAcao {
  acao: Acao;
  icone: string;
}

/** Os comandos Maven e npm ficam nos painéis Maven e npm. */
const BOTOES_POR_TIPO: Record<TipoProjeto, BotaoAcao[]> = {
  JAVA: [{ acao: 'JAVA_RUN', icone: 'codicon-play' }],
  ANGULAR: [{ acao: 'INSTALAR_SERVE', icone: 'codicon-extensions' }],
};

/** Painel lateral direito com as ações avulsas do projeto da aba ativa, além de Parar, Limpar e Configurações. */
@Component({
  selector: 'app-acoes-painel',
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

  protected async executar(acao: Acao): Promise<void> {
    const projetoId = this.projetoId();
    const estado = this.estado();
    if (!projetoId || !estado || this.acoesDesabilitadas()) {
      return;
    }
    estado.iniciando.set(true);
    try {
      const request = await this.montarRequest(projetoId, acao);
      if (request) {
        const execucao = await firstValueFrom(this.execucoesService.executar(projetoId, request));
        this.webSocket.registrar(execucao);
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

  /** Monta o corpo do executar; `null` quando o usuário cancela ou falta o artefato necessário. */
  private async montarRequest(projetoId: number, acao: Acao): Promise<ExecutarRequest | null> {
    if (acao !== 'JAVA_RUN') {
      return { acao };
    }
    const jars = await firstValueFrom(this.execucoesService.jars(projetoId));
    if (jars.length === 0) {
      await this.dialogo.aviso('Run', 'Nenhum .jar em target\\. Rode um package no painel Maven antes.');
      return null;
    }
    const jar =
      jars.length === 1
        ? jars[0]
        : await this.dialogo.escolher(
            'Escolha o jar',
            'Qual .jar executar?',
            jars.map((opcao) => ({ rotulo: opcao, valor: opcao })),
          );
    return jar ? { acao, jar } : null;
  }
}
