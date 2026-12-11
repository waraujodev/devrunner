import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CadastroProjetoService } from '../../features/projetos/cadastro-projeto.service';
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
            title="Adicionar projeto"
            aria-label="Adicionar projeto"
            (click)="adicionarProjeto()">
            <i class="codicon codicon-add"></i>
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
      width: 22px;
      height: 22px;
      padding: 0;
      border: none;
      border-radius: 4px;
      background: transparent;
      cursor: pointer;

      &:hover {
        background: rgba(90, 93, 94, 0.31);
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
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SideBarComponent {

  private readonly cadastro = inject(CadastroProjetoService);

  protected adicionarProjeto(): void {
    void this.cadastro.iniciar();
  }
}
