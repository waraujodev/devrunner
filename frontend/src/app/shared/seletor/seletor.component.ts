import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';

let sequencia = 0;

/**
 * Lista suspensa própria (no lugar do <select> nativo): botão com o valor e um chevron;
 * a lista abre flutuando abaixo. Teclado: ↑/↓, Home/End, Enter/Espaço, Esc.
 */
@Component({
  selector: 'app-seletor',
  template: `
    <button
      #botao
      type="button"
      class="botao-seletor"
      role="combobox"
      aria-haspopup="listbox"
      [attr.aria-expanded]="aberto()"
      [attr.aria-controls]="idLista"
      [attr.aria-label]="rotulo()"
      [attr.aria-activedescendant]="aberto() ? idOpcao(destacado()) : null"
      [disabled]="desabilitado()"
      (click)="alternar()"
      (keydown)="teclar($event)">
      <span class="valor">{{ valor() || placeholder() }}</span>
      <i class="codicon codicon-chevron-down" aria-hidden="true"></i>
    </button>

    @if (aberto()) {
      <ul class="lista" role="listbox" [id]="idLista" [attr.aria-label]="rotulo()">
        @for (opcao of opcoes(); track opcao; let i = $index) {
          <li
            role="option"
            class="opcao"
            [id]="idOpcao(i)"
            [class.destacada]="i === destacado()"
            [attr.aria-selected]="opcao === valor()"
            (mousedown)="$event.preventDefault()"
            (mouseenter)="destacado.set(i)"
            (click)="escolher(opcao)">
            <i class="codicon codicon-check marca" [class.visivel]="opcao === valor()" aria-hidden="true"></i>
            <span class="texto">{{ opcao }}</span>
          </li>
        }
      </ul>
    }
  `,
  styles: `
    :host {
      position: relative;
      display: block;
      min-width: 0;
    }

    .botao-seletor {
      display: flex;
      align-items: center;
      gap: 4px;
      width: 100%;
      height: 24px;
      padding: 0 4px 0 8px;
      border: 1px solid var(--cor-borda-campo);
      border-radius: var(--raio);
      background: var(--cor-input);
      color: var(--cor-texto);
      font-size: 12px;
      text-align: left;
      cursor: pointer;

      &:hover:not(:disabled) {
        border-color: #55585e;
      }

      &[aria-expanded='true'],
      &:focus-visible {
        border-color: var(--cor-destaque);
        outline: none;
      }

      &:disabled {
        opacity: 0.45;
        cursor: default;
      }

      .codicon {
        flex-shrink: 0;
        font-size: 14px;
        color: var(--cor-texto-inativo);
      }
    }

    .valor {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
    }

    .lista {
      position: absolute;
      top: calc(100% + 4px);
      left: 0;
      z-index: 50;
      min-width: 100%;
      max-height: 260px;
      margin: 0;
      padding: 4px;
      overflow-y: auto;
      border-radius: var(--raio-flutuante);
      background: var(--cor-flutuante);
      box-shadow: var(--sombra-flutuante);
      list-style: none;
      animation: abrir 0.1s ease-out;
    }

    .opcao {
      display: flex;
      align-items: center;
      gap: 6px;
      height: 24px;
      padding: 0 10px 0 6px;
      border-radius: var(--raio);
      font-size: 12px;
      white-space: nowrap;
      cursor: pointer;

      &.destacada {
        background: var(--cor-selecao);
        color: #ffffff;
      }
    }

    .marca {
      flex-shrink: 0;
      font-size: 14px;
      visibility: hidden;

      &.visivel {
        visibility: visible;
      }
    }

    @keyframes abrir {
      from {
        opacity: 0;
        transform: translateY(-2px);
      }
    }
  `,
  host: {
    '(document:mousedown)': 'fecharSeFora($event)',
    '(window:blur)': 'fechar()',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SeletorComponent {

  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly botao = viewChild.required<ElementRef<HTMLButtonElement>>('botao');

  readonly opcoes = input.required<string[]>();
  readonly valor = input<string>('');
  readonly rotulo = input<string>('');
  readonly placeholder = input<string>('');
  readonly desabilitado = input(false);

  readonly alterar = output<string>();

  protected readonly aberto = signal(false);
  protected readonly destacado = signal(0);

  protected readonly idLista = `seletor-${++sequencia}`;

  private readonly indiceAtual = computed(() => Math.max(0, this.opcoes().indexOf(this.valor())));

  protected idOpcao(indice: number): string {
    return `${this.idLista}-${indice}`;
  }

  protected alternar(): void {
    if (this.aberto()) {
      this.fechar();
    } else {
      this.abrir();
    }
  }

  protected escolher(opcao: string): void {
    this.fechar();
    this.botao().nativeElement.focus();
    if (opcao !== this.valor()) {
      this.alterar.emit(opcao);
    }
  }

  protected teclar(evento: KeyboardEvent): void {
    const total = this.opcoes().length;
    if (total === 0) {
      return;
    }
    switch (evento.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        evento.preventDefault();
        if (!this.aberto()) {
          this.abrir();
          return;
        }
        const passo = evento.key === 'ArrowDown' ? 1 : -1;
        this.destacado.update((atual) => (atual + passo + total) % total);
        this.rolarParaDestacado();
        break;
      }
      case 'Home':
      case 'End':
        if (this.aberto()) {
          evento.preventDefault();
          this.destacado.set(evento.key === 'Home' ? 0 : total - 1);
          this.rolarParaDestacado();
        }
        break;
      case 'Enter':
      case ' ':
        if (this.aberto()) {
          evento.preventDefault();
          this.escolher(this.opcoes()[this.destacado()]);
        }
        break;
      case 'Escape':
      case 'Tab':
        this.fechar();
        break;
    }
  }

  protected fecharSeFora(evento: MouseEvent): void {
    if (this.aberto() && !this.elemento.nativeElement.contains(evento.target as Node)) {
      this.fechar();
    }
  }

  protected fechar(): void {
    this.aberto.set(false);
  }

  private abrir(): void {
    this.destacado.set(this.indiceAtual());
    this.aberto.set(true);
    queueMicrotask(() => this.rolarParaDestacado());
  }

  private rolarParaDestacado(): void {
    this.elemento.nativeElement
      .querySelector(`#${this.idOpcao(this.destacado())}`)
      ?.scrollIntoView({ block: 'nearest' });
  }
}
