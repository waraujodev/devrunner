import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AmbienteService } from '../../core/ambiente.service';

@Component({
  selector: 'app-status-bar',
  template: `
    <footer class="status-bar">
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
      height: 22px;
      padding: 0 10px;
      background: var(--cor-destaque);
      color: #ffffff;
      font-size: 12px;
    }

    .direita {
      margin-left: auto;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusBarComponent {

  protected readonly versao = inject(AmbienteService).versao;
}
