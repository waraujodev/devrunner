import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ColecaoAcoesService } from '../../features/projetos/colecao-acoes.service';
import { ProjetoListaComponent } from '../../features/projetos/projeto-lista.component';

@Component({
  selector: 'app-side-bar',
  imports: [ProjetoListaComponent],
  template: `
    <section class="side-bar" aria-label="Projetos">
      <header class="cabecalho">
        <span class="titulo">Projetos</span>
        <div class="acoes">
          <button
            type="button"
            class="acao"
            title="Nova collection"
            aria-label="Nova collection"
            (click)="novaColecao()">
            <i class="codicon codicon-new-folder"></i>
          </button>
        </div>
      </header>
      <div class="corpo">
        <app-projeto-lista />
      </div>
    </section>
  `,
  styles: `
    /* A largura vem do app (arrastando a borda; ver LayoutService). */
    :host {
      display: block;
      min-width: 0;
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
      flex-shrink: 0;
      align-items: center;
      justify-content: space-between;
      height: 38px;
      padding: 0 6px 0 14px;
    }

    .titulo {
      font-weight: 600;
      color: var(--cor-texto);
    }

    .acoes {
      display: flex;
      gap: 2px;
      visibility: hidden;
    }

    /* Como no VS Code, as ações do cabeçalho aparecem ao passar o mouse ou focar o painel. */
    .side-bar:hover .acoes,
    .side-bar:focus-within .acoes {
      visibility: visible;
    }

    .acao {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 26px;
      height: 26px;
      padding: 0;
      border: none;
      border-radius: var(--raio);
      background: transparent;
      color: var(--cor-texto-inativo);
      cursor: pointer;

      &:hover {
        background: var(--cor-hover-lista);
        color: var(--cor-texto);
      }

      &:focus-visible {
        visibility: visible;
      }

      .codicon {
        font-size: 16px;
      }
    }

    .corpo {
      flex: 1;
      overflow: auto;
      padding-bottom: 6px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SideBarComponent {

  private readonly colecaoAcoes = inject(ColecaoAcoesService);

  protected novaColecao(): void {
    void this.colecaoAcoes.criar();
  }
}
