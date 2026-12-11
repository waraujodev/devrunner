import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  viewChild,
} from '@angular/core';
import { FitAddon } from '@xterm/addon-fit';
import { Terminal } from '@xterm/xterm';

/** Terminal somente leitura (xterm.js) com o tema Dark+ do VS Code. */
@Component({
  selector: 'app-terminal',
  template: `<div #area class="area"></div>`,
  styles: `
    :host {
      display: block;
      min-height: 0;
      padding: 4px 0 4px 8px;
      background: var(--cor-editor);
    }

    .area {
      width: 100%;
      height: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TerminalComponent {

  private readonly area = viewChild.required<ElementRef<HTMLDivElement>>('area');

  private readonly fitAddon = new FitAddon();
  private readonly terminal = new Terminal({
    disableStdin: true,
    convertEol: true,
    scrollback: 10000,
    cursorBlink: false,
    cursorInactiveStyle: 'none',
    fontFamily: "'Cascadia Mono', Consolas, 'Courier New', monospace",
    fontSize: 13,
    theme: {
      background: '#1e1f22',
      foreground: '#dfe1e5',
      cursor: '#1e1f22',
      cursorAccent: '#1e1f22',
      selectionBackground: '#214283',
      black: '#000000',
      red: '#cd3131',
      green: '#0dbc79',
      yellow: '#e5e510',
      blue: '#2472c8',
      magenta: '#bc3fbc',
      cyan: '#11a8cd',
      white: '#e5e5e5',
      brightBlack: '#666666',
      brightRed: '#f14c4c',
      brightGreen: '#23d18b',
      brightYellow: '#f5f543',
      brightBlue: '#3b8eea',
      brightMagenta: '#d670d6',
      brightCyan: '#29b8db',
      brightWhite: '#e5e5e5',
    },
  });

  private readonly destroyRef = inject(DestroyRef);

  private observador: ResizeObserver | null = null;

  private readonly abrir = afterNextRender(() => {
    const elemento = this.area().nativeElement;
    this.terminal.loadAddon(this.fitAddon);
    this.terminal.open(elemento);
    this.ajustar(elemento);

    // Também dispara quando a aba sai de [hidden] e o elemento ganha tamanho.
    this.observador = new ResizeObserver(() => this.ajustar(elemento));
    this.observador.observe(elemento);
  });

  private readonly liberar = this.destroyRef.onDestroy(() => {
    this.observador?.disconnect();
    this.terminal.dispose();
  });

  escrever(texto: string): void {
    this.terminal.write(texto);
  }

  /** Apaga tudo, inclusive a linha corrente, para que um texto reescrito comece em tela limpa. */
  limpar(): void {
    this.terminal.reset();
  }

  /** O fit só é chamado com o elemento visível; escondido ele mediria 0 e quebraria o layout. */
  private ajustar(elemento: HTMLElement): void {
    if (elemento.offsetWidth > 0 && elemento.offsetHeight > 0) {
      this.fitAddon.fit();
    }
  }
}
