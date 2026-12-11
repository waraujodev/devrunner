import { ChangeDetectionStrategy, Component, output, signal } from '@angular/core';

/**
 * Borda arrastável entre dois painéis (como o "sash" do VS Code).
 * Emite o deslocamento horizontal de cada movimento; duplo clique pede a largura padrão.
 */
@Component({
  selector: 'app-divisor',
  template: '',
  styles: `
    /* Ocupa o gap entre as ilhas; a linha azul do meio aparece ao passar o mouse ou arrastar. */
    :host {
      position: relative;
      flex-shrink: 0;
      width: var(--gap-ilhas);
      cursor: col-resize;
      touch-action: none;
    }

    :host::after {
      content: '';
      position: absolute;
      top: 8px;
      bottom: 8px;
      left: 50%;
      width: 2px;
      margin-left: -1px;
      border-radius: 1px;
      background: var(--cor-destaque);
      opacity: 0;
      transition: opacity 0.1s 0.15s;
    }

    :host(:hover)::after,
    :host(.arrastando)::after {
      opacity: 1;
    }
  `,
  host: {
    role: 'separator',
    'aria-orientation': 'vertical',
    title: 'Arraste para redimensionar; duplo clique volta ao padrão',
    '[class.arrastando]': 'arrastando()',
    '(pointerdown)': 'iniciar($event)',
    '(pointermove)': 'mover($event)',
    '(pointerup)': 'terminar($event)',
    '(pointercancel)': 'terminar($event)',
    '(dblclick)': 'restaurar.emit()',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DivisorComponent {

  readonly arrastar = output<number>();
  readonly restaurar = output<void>();

  protected readonly arrastando = signal(false);

  private ultimoX = 0;

  protected iniciar(evento: PointerEvent): void {
    if (evento.button !== 0) {
      return;
    }
    (evento.currentTarget as HTMLElement).setPointerCapture(evento.pointerId);
    this.ultimoX = evento.clientX;
    this.arrastando.set(true);
    // Evita selecionar texto e mantém o cursor enquanto arrasta por cima de outros elementos.
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'col-resize';
    evento.preventDefault();
  }

  protected mover(evento: PointerEvent): void {
    if (!this.arrastando()) {
      return;
    }
    const delta = evento.clientX - this.ultimoX;
    if (delta !== 0) {
      this.ultimoX = evento.clientX;
      this.arrastar.emit(delta);
    }
  }

  protected terminar(evento: PointerEvent): void {
    if (!this.arrastando()) {
      return;
    }
    (evento.currentTarget as HTMLElement).releasePointerCapture(evento.pointerId);
    this.arrastando.set(false);
    document.body.style.userSelect = '';
    document.body.style.cursor = '';
  }
}
