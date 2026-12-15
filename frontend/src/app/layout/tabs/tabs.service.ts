import { Injectable, computed, signal } from '@angular/core';
import { Aba } from './aba.model';

/** Abas abertas na área de edição e qual delas está ativa. */
@Injectable({ providedIn: 'root' })
export class TabsService {

  private readonly _abas = signal<Aba[]>([]);
  private readonly _ativaId = signal<string | null>(null);

  readonly abas = this._abas.asReadonly();
  readonly ativaId = this._ativaId.asReadonly();
  readonly ativa = computed(() => this._abas().find((aba) => aba.id === this._ativaId()) ?? null);

  /** Abre a aba, ou apenas a foca se já estiver aberta. */
  abrir(aba: Aba): void {
    if (!this._abas().some((a) => a.id === aba.id)) {
      this._abas.update((abas) => [...abas, aba]);
    }
    this._ativaId.set(aba.id);
  }

  mover(id: string, destinoId: string, depois: boolean): void {
    const abas = this._abas();
    const origem = abas.find((aba) => aba.id === id);
    if (!origem || id === destinoId) {
      return;
    }
    const ordem = abas.filter((aba) => aba.id !== id);
    const destino = ordem.findIndex((aba) => aba.id === destinoId);
    if (destino >= 0) {
      ordem.splice(destino + Number(depois), 0, origem);
      this._abas.set(ordem);
    }
  }

  ativar(id: string): void {
    if (this._abas().some((a) => a.id === id)) {
      this._ativaId.set(id);
    }
  }

  /** Fecha a aba; se era a ativa, ativa a vizinha (a da direita, ou a da esquerda se era a última). */
  fechar(id: string): void {
    const abas = this._abas();
    const indice = abas.findIndex((a) => a.id === id);
    if (indice < 0) {
      return;
    }

    const restantes = abas.filter((a) => a.id !== id);
    this._abas.set(restantes);

    if (this._ativaId() === id) {
      const vizinha = restantes[Math.min(indice, restantes.length - 1)];
      this._ativaId.set(vizinha?.id ?? null);
    }
  }

  /** Substitui os dados da aba aberta com o mesmo id (ex.: título e dica após salvar o projeto). */
  atualizar(aba: Aba): void {
    this._abas.update((abas) => abas.map((a) => (a.id === aba.id ? aba : a)));
  }
}
