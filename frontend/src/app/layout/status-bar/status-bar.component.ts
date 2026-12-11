import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { AmbienteService } from '../../core/ambiente.service';
import { ProjetosService } from '../../core/projetos.service';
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
      <span class="direita">DevRunner {{ versao }}</span>
    </footer>
  `,
  styles: `
    :host {
      display: block;
    }

    .status-bar {
      display: flex;
      align-items: center;
      gap: 8px;
      height: 22px;
      padding: 0 10px;
      background: var(--cor-destaque);
      color: #ffffff;
      font-size: 12px;
    }

    .codicon {
      font-size: 14px;
    }

    .nome {
      flex-shrink: 0;
      white-space: nowrap;
    }

    .pasta {
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
      opacity: 0.85;
      user-select: text;
    }

    .direita {
      flex-shrink: 0;
      margin-left: auto;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusBarComponent {

  private readonly tabs = inject(TabsService);
  private readonly projetosService = inject(ProjetosService);

  protected readonly versao = inject(AmbienteService).versao;
  protected readonly icones = ICONE_TIPO_PROJETO;

  /** Projeto da aba ativa (reativo à lista, então acompanha edições). */
  protected readonly projeto = computed(() => {
    const id = this.tabs.ativa()?.projetoId;
    return id ? this.projetosService.obter(id) : undefined;
  });
}
