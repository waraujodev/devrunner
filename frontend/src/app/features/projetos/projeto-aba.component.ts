import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { ProjetosService } from '../../core/projetos.service';
import { ICONE_TIPO_PROJETO, ROTULO_TIPO_PROJETO } from './projeto-visual';

/** Conteúdo da aba de um projeto. Por ora só o cabeçalho; ações e terminal entram na SPEC-08. */
@Component({
  selector: 'app-projeto-aba',
  template: `
    @if (projeto(); as projeto) {
      <header class="cabecalho">
        <i class="codicon {{ icones[projeto.tipo] }} icone" aria-hidden="true"></i>
        <div class="dados">
          <h1 class="nome">{{ projeto.nome }}</h1>
          <p class="detalhe">{{ rotulos[projeto.tipo] }} · {{ projeto.pasta }}</p>
        </div>
      </header>
    } @else {
      <p class="detalhe ausente">Projeto não encontrado.</p>
    }
  `,
  styles: `
    :host {
      display: block;
      padding: 16px 24px;
    }

    .cabecalho {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .icone {
      font-size: 28px;
    }

    .dados {
      min-width: 0;
    }

    .nome {
      margin: 0;
      font-size: 20px;
      font-weight: 400;
      color: #e7e7e7;
    }

    .detalhe {
      margin: 2px 0 0;
      font-size: 12px;
      color: var(--cor-texto-inativo);
      word-break: break-all;
      user-select: text;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjetoAbaComponent {

  private readonly projetosService = inject(ProjetosService);

  readonly projetoId = input.required<number>();

  protected readonly projeto = computed(() => this.projetosService.obter(this.projetoId()));
  protected readonly icones = ICONE_TIPO_PROJETO;
  protected readonly rotulos = ROTULO_TIPO_PROJETO;
}
