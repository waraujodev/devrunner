import { ChangeDetectionStrategy, Component, ElementRef, afterRenderEffect, inject } from '@angular/core';
import { DialogoService } from './dialogo.service';

/** Modal no estilo VS Code. Uma instância única fica no AppComponent; o conteúdo vem do DialogoService. */
@Component({
  selector: 'app-dialogo',
  templateUrl: './dialogo.component.html',
  styleUrl: './dialogo.component.scss',
  host: { '(document:keydown.escape)': 'dialogo.responder(null)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DialogoComponent {

  protected readonly dialogo = inject(DialogoService);
  private readonly elemento: HTMLElement = inject(ElementRef).nativeElement;

  /** Elemento focado antes de abrir o diálogo, para devolver o foco ao fechar. */
  private focoAnterior: HTMLElement | null = null;

  /** Ao abrir: foca o campo (com o texto selecionado) ou o botão primário. Ao fechar: devolve o foco. */
  protected readonly gerenciarFoco = afterRenderEffect(() => {
    const estado = this.dialogo.atual();

    if (!estado) {
      this.focoAnterior?.focus();
      this.focoAnterior = null;
      return;
    }

    if (!this.focoAnterior && document.activeElement instanceof HTMLElement) {
      this.focoAnterior = document.activeElement;
    }

    const campo = this.elemento.querySelector<HTMLInputElement>('.input');
    if (campo) {
      campo.focus();
      campo.select();
    } else {
      this.elemento.querySelector<HTMLButtonElement>('.botao.primario')?.focus();
    }
  });
}
