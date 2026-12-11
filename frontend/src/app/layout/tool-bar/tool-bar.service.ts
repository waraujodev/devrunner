import { Injectable, signal } from '@angular/core';

/** Painéis abertos pela barra vertical da direita. Novos painéis entram neste tipo. */
export type PainelFerramenta = 'acoes' | 'maven' | 'npm' | 'historico';

/** Qual painel da barra da direita está aberto (um por vez, como no IntelliJ). */
@Injectable({ providedIn: 'root' })
export class ToolBarService {

  private readonly _painelAberto = signal<PainelFerramenta | null>('acoes');

  readonly painelAberto = this._painelAberto.asReadonly();

  /** Abre o painel; se ele já estiver aberto, fecha. */
  alternar(painel: PainelFerramenta): void {
    this._painelAberto.update((aberto) => (aberto === painel ? null : painel));
  }
}
