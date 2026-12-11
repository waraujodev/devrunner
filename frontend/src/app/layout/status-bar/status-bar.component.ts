import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { AmbienteService } from '../../core/ambiente.service';
import { AtualizacaoService } from '../../core/atualizacao.service';
import { ProjetosService } from '../../core/projetos.service';
import { WebSocketService } from '../../core/websocket.service';
import { ROTULO_ACAO, excedeLimite, formatarTamanho, resumoLogs, textoResumoLogs } from '../../features/projetos/execucao-visual';
import { ProjetoEstadoService } from '../../features/projetos/projeto-estado.service';
import { ConfiguracaoService } from '../../core/configuracao.service';
import { ICONE_TIPO_PROJETO } from '../../features/projetos/projeto-visual';
import { TabsService } from '../tabs/tabs.service';

@Component({
  selector: 'app-status-bar',
  template: `
    <footer class="status-bar">
      @if (projeto(); as projeto) {
        <i class="codicon {{ icones[projeto.tipo] }}" aria-hidden="true"></i>
        <span class="nome">{{ projeto.nome }}</span>
        <span class="pasta" [title]="projeto.pasta">{{ projeto.pasta }}</span>
      }
      @if (execucao(); as execucao) {
        <span class="execucao" [title]="execucao.comando">
          <i class="codicon codicon-debug-start" aria-hidden="true"></i>
          <span class="acao">{{ rotulos[execucao.acao] }}</span>
          <span class="comando">{{ execucao.comando }}</span>
        </span>
      }
      @if (resumo(); as resumo) {
        <span
          class="logs"
          [class.excedido]="resumo.excedido"
          [title]="'Logs do projeto: ' + resumo.texto + (resumo.excedido ? ' (considere limpar o histórico)' : '')">
          <i class="codicon" [class.codicon-file]="!resumo.excedido" [class.codicon-warning]="resumo.excedido" aria-hidden="true"></i>
          {{ resumo.curto }}
        </span>
      }
      @if (atualizacao.disponivel(); as nova) {
        <button
          type="button"
          class="atualizacao"
          [title]="nova.pronta ? 'A nova versão já foi baixada. Reiniciar instala agora.' : 'Abre a página de download da nova versão.'"
          (click)="atualizacao.aplicar()">
          <i class="codicon codicon-cloud-download" aria-hidden="true"></i>
          Versão {{ nova.versao }} disponível — {{ nova.pronta ? 'Reiniciar e atualizar' : 'Baixar' }}
        </button>
      }
      <span class="direita">DevRunner {{ versao }}</span>
    </footer>
  `,
  styles: `
    :host {
      display: block;
    }

    /* Texto sobre o fundo da janela, abaixo das ilhas. */
    .status-bar {
      display: flex;
      align-items: center;
      gap: 8px;
      height: 24px;
      padding: 0 12px 2px;
      background: var(--cor-janela);
      color: var(--cor-texto-inativo);
      font-size: 12px;
    }

    .codicon {
      font-size: 14px;
    }

    .nome {
      flex-shrink: 0;
      color: var(--cor-texto);
      white-space: nowrap;
    }

    .pasta {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
      user-select: text;
    }

    /* Comando em execução do projeto ativo: até metade da barra, com reticências. */
    .execucao {
      display: flex;
      align-items: center;
      gap: 4px;
      min-width: 0;
      max-width: 50%;
      margin-left: auto;
      color: var(--cor-sucesso);
    }

    .acao {
      flex-shrink: 0;
      white-space: nowrap;
    }

    .comando {
      min-width: 0;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
      font-family: var(--fonte-mono);
      font-size: 11.5px;
      opacity: 0.9;
      user-select: text;
    }

    .logs {
      display: flex;
      flex-shrink: 0;
      align-items: center;
      gap: 4px;
      white-space: nowrap;

      &.excedido {
        color: var(--cor-aviso);
      }
    }

    .execucao + .logs {
      margin-left: 12px;
    }

    .logs:not(.execucao + .logs) {
      margin-left: auto;
    }

    .direita {
      flex-shrink: 0;
      margin-left: auto;
    }

    .logs + .direita,
    .atualizacao + .direita {
      margin-left: 12px;
    }

    /* Aviso de versão nova: clicável, na cor de destaque. */
    .atualizacao {
      display: flex;
      flex-shrink: 0;
      align-items: center;
      gap: 4px;
      height: 20px;
      margin-left: 12px;
      padding: 0 8px;
      border: none;
      border-radius: var(--raio);
      background: rgba(53, 116, 240, 0.16);
      color: #8fb3ff;
      font-size: 12px;
      white-space: nowrap;
      cursor: pointer;

      &:hover {
        background: rgba(53, 116, 240, 0.28);
      }
    }

    .atualizacao:first-child,
    .pasta + .atualizacao {
      margin-left: auto;
    }

    .execucao + .direita {
      margin-left: 12px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusBarComponent {

  private readonly tabs = inject(TabsService);
  private readonly projetosService = inject(ProjetosService);
  private readonly webSocket = inject(WebSocketService);
  private readonly estadoService = inject(ProjetoEstadoService);
  private readonly configuracaoService = inject(ConfiguracaoService);

  protected readonly versao = inject(AmbienteService).versao;
  protected readonly atualizacao = inject(AtualizacaoService);
  protected readonly icones = ICONE_TIPO_PROJETO;
  protected readonly rotulos = ROTULO_ACAO;

  private readonly projetoId = computed(() => this.tabs.ativa()?.projetoId ?? null);

  /** Projeto da aba ativa (reativo à lista, então acompanha edições). */
  protected readonly projeto = computed(() => {
    const id = this.projetoId();
    return id ? this.projetosService.obter(id) : undefined;
  });

  /** Quantidade e tamanho dos logs do projeto ativo, se a opção estiver ligada nas Configurações gerais. */
  protected readonly resumo = computed(() => {
    const id = this.projetoId();
    if (!id || this.configuracaoService.configuracao()?.logsNaBarraStatus === false) {
      return null;
    }
    const resumo = resumoLogs(this.estadoService.estado(id).historico());
    return {
      excedido: excedeLimite(resumo),
      texto: textoResumoLogs(resumo),
      curto: `${resumo.quantidade.toLocaleString('pt-BR')} · ${formatarTamanho(resumo.bytes)}`,
    };
  });

  /** Execução em andamento do projeto da aba ativa; muda ao trocar de aba. */
  protected readonly execucao = computed(() => {
    const id = this.projetoId();
    return id ? this.webSocket.execucaoRodando(id) : null;
  });
}
