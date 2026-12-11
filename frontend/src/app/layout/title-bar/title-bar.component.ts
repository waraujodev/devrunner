import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ProjetosService } from '../../core/projetos.service';
import { TabsService } from '../tabs/tabs.service';

/**
 * Barra de título integrada ao tema (a nativa fica oculta; o Windows desenha só os botões
 * minimizar/maximizar/fechar à direita, via titleBarOverlay). Arrasta a janela e maximiza no duplo clique.
 */
@Component({
  selector: 'app-title-bar',
  template: `
    <header class="title-bar">
      <svg class="icone" viewBox="0 0 64 64" aria-hidden="true">
        <rect x="4" y="4" width="56" height="56" rx="13" fill="#2B2D30" />
        <polygon points="19,20 19,44 39,32" fill="#3574F0" stroke="#3574F0" stroke-width="4" stroke-linejoin="round" />
        <rect x="38" y="42" width="12" height="4" rx="2" fill="#5FB865" />
      </svg>
      <span class="app">DevRunner</span>
      @if (projeto(); as projeto) {
        <span class="projeto">— {{ projeto }}</span>
      }
    </header>
  `,
  styles: `
    :host {
      display: block;
      flex-shrink: 0;
    }

    /* Área arrastável até onde começam os botões do Windows (env do Window Controls Overlay). */
    .title-bar {
      display: flex;
      align-items: center;
      gap: 8px;
      width: env(titlebar-area-width, 100%);
      height: env(titlebar-area-height, 34px);
      padding: 0 12px;
      background: var(--cor-janela);
      color: var(--cor-texto-inativo);
      font-size: 12px;
      white-space: nowrap;
      user-select: none;
      -webkit-app-region: drag;
    }

    .icone {
      flex-shrink: 0;
      width: 16px;
      height: 16px;
    }

    .app {
      color: var(--cor-texto);
      font-weight: 600;
    }

    .projeto {
      overflow: hidden;
      text-overflow: ellipsis;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TitleBarComponent {

  private readonly tabs = inject(TabsService);
  private readonly projetosService = inject(ProjetosService);
  private readonly titulo = inject(Title);

  /** Nome do projeto da aba ativa, ou null. */
  protected readonly projeto = computed(() => {
    const id = this.tabs.ativa()?.projetoId;
    return id ? (this.projetosService.obter(id)?.nome ?? null) : null;
  });

  /** O título do documento vira o da janela na barra de tarefas. */
  private readonly sincronizarTitulo = effect(() => {
    const projeto = this.projeto();
    this.titulo.setTitle(projeto ? `DevRunner — ${projeto}` : 'DevRunner');
  });
}
