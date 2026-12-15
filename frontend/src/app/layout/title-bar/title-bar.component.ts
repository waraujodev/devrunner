import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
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
      <button #botaoSobre type="button" class="sobre" (click)="janelaSobre.showModal()">Sobre</button>
    </header>
    <dialog #janelaSobre aria-labelledby="titulo-sobre" (close)="botaoSobre.focus()">
      <h2 id="titulo-sobre">Sobre o DevRunner</h2>
      @if (versao) {
        <p>Versão {{ versao }}</p>
      }
      <p>Aplicativo para Windows que organiza e executa projetos Java, Angular e scripts BAT,
        com terminal e histórico de execuções.</p>
      <div class="links">
        <button type="button" (click)="abrirLink('repositorio')">Repositório no GitHub</button>
        <button type="button" (click)="abrirLink('guia')">Guia de uso</button>
        <button type="button" (click)="abrirLink('versoes')">Versões publicadas</button>
      </div>
      @if (erroLink()) {
        <p role="alert">Não foi possível abrir o navegador.</p>
      }
      <form method="dialog">
        <button type="submit" autofocus>Fechar</button>
      </form>
    </dialog>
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

    .sobre {
      margin-left: auto;
      flex-shrink: 0;
      -webkit-app-region: no-drag;
    }

    button {
      padding: 3px 8px;
      border: 1px solid transparent;
      border-radius: var(--raio);
      background: transparent;
      color: var(--cor-texto);
      font: inherit;
      cursor: pointer;

      &:hover {
        background: var(--cor-hover-lista);
      }
    }

    dialog {
      width: min(420px, calc(100% - 32px));
      padding: 20px;
      border: 1px solid var(--cor-borda);
      border-radius: var(--raio-flutuante);
      background: var(--cor-flutuante);
      color: var(--cor-texto);
      box-shadow: var(--sombra-flutuante);
      -webkit-app-region: no-drag;

      &::backdrop {
        background: rgb(0 0 0 / 50%);
      }

      h2 {
        margin-top: 0;
      }

      form {
        margin-top: 16px;
        text-align: right;
      }

      button {
        border-color: var(--cor-borda);
      }
    }

    .links {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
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

  protected readonly versao = window.devrunner?.versao;
  protected readonly erroLink = signal(false);

  protected async abrirLink(destino: 'repositorio' | 'guia' | 'versoes'): Promise<void> {
    this.erroLink.set(false);
    try {
      if (window.devrunner) {
        await window.devrunner.abrirLinkSobre(destino);
      } else {
        const sufixos = { repositorio: '', guia: '#uso', versoes: '/releases' };
        window.open('https://github.com/waraujodev/devrunner' + sufixos[destino], '_blank', 'noopener');
      }
    } catch {
      this.erroLink.set(true);
    }
  }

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
