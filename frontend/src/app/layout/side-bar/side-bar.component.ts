import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-side-bar',
  template: `
    <section class="side-bar" aria-label="Projetos">
      <header class="cabecalho">
        <span class="titulo">Projetos</span>
        <div class="acoes">
          <!-- Botões de ação (ex.: "+") entram na SPEC-05. -->
        </div>
      </header>
      <div class="corpo"></div>
    </section>
  `,
  styles: `
    :host {
      display: block;
      width: 260px;
      height: 100%;
    }

    .side-bar {
      display: flex;
      flex-direction: column;
      height: 100%;
      background: var(--cor-side-bar);
    }

    .cabecalho {
      display: flex;
      align-items: center;
      justify-content: space-between;
      height: 35px;
      padding: 0 8px 0 20px;
    }

    .titulo {
      font-size: 11px;
      text-transform: uppercase;
      color: var(--cor-texto-cabecalho);
    }

    .acoes {
      display: flex;
      gap: 2px;
    }

    .corpo {
      flex: 1;
      overflow: auto;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SideBarComponent {}
