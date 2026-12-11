import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Placeholder da aba Configuração. O conteúdo vem na SPEC-04. */
@Component({
  selector: 'app-configuracao',
  template: `<h1 class="titulo">Configuração</h1>`,
  styles: `
    :host {
      display: block;
      padding: 20px;
    }

    .titulo {
      margin: 0;
      font-size: 20px;
      font-weight: 400;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfiguracaoComponent {}
