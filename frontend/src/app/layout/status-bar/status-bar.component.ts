import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { AmbienteService } from '../../core/ambiente.service';
import { ProjetosService } from '../../core/projetos.service';
import { WebSocketService } from '../../core/websocket.service';
import { ROTULO_ACAO } from '../../features/projetos/execucao-visual';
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

    .direita {
      flex-shrink: 0;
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

  protected readonly versao = inject(AmbienteService).versao;
  protected readonly icones = ICONE_TIPO_PROJETO;
  protected readonly rotulos = ROTULO_ACAO;

  private readonly projetoId = computed(() => this.tabs.ativa()?.projetoId ?? null);

  /** Projeto da aba ativa (reativo à lista, então acompanha edições). */
  protected readonly projeto = computed(() => {
    const id = this.projetoId();
    return id ? this.projetosService.obter(id) : undefined;
  });

  /** Execução em andamento do projeto da aba ativa; muda ao trocar de aba. */
  protected readonly execucao = computed(() => {
    const id = this.projetoId();
    return id ? this.webSocket.execucaoRodando(id) : null;
  });
}
