import { Injectable, signal } from '@angular/core';

export type LadoPainel = 'esquerda' | 'direita';

const CHAVE = 'devrunner.layout';
const PADRAO: Record<LadoPainel, number> = { esquerda: 260, direita: 280 };
const MINIMO = 170;
const MAXIMO = 600;

/** Larguras dos painéis esquerdo e direito, ajustadas pelo arrasto da borda e guardadas no localStorage. */
@Injectable({ providedIn: 'root' })
export class LayoutService {

  private readonly larguras = signal<Record<LadoPainel, number>>(this.ler());

  larguraEsquerda(): number {
    return this.larguras().esquerda;
  }

  larguraDireita(): number {
    return this.larguras().direita;
  }

  /** Soma o deslocamento à largura do lado, dentro dos limites. */
  redimensionar(lado: LadoPainel, delta: number): void {
    this.alterar(lado, this.larguras()[lado] + delta);
  }

  /** Volta o lado à largura padrão (duplo clique na borda). */
  restaurar(lado: LadoPainel): void {
    this.alterar(lado, PADRAO[lado]);
  }

  private alterar(lado: LadoPainel, largura: number): void {
    const limitada = Math.round(Math.min(MAXIMO, Math.max(MINIMO, largura)));
    if (limitada === this.larguras()[lado]) {
      return;
    }
    this.larguras.update((atual) => ({ ...atual, [lado]: limitada }));
    localStorage.setItem(CHAVE, JSON.stringify(this.larguras()));
  }

  private ler(): Record<LadoPainel, number> {
    try {
      const salvo = JSON.parse(localStorage.getItem(CHAVE) ?? '{}') as Partial<Record<LadoPainel, unknown>>;
      return { esquerda: this.valido(salvo.esquerda, 'esquerda'), direita: this.valido(salvo.direita, 'direita') };
    } catch {
      return { ...PADRAO };
    }
  }

  private valido(valor: unknown, lado: LadoPainel): number {
    return typeof valor === 'number' && valor >= MINIMO && valor <= MAXIMO ? valor : PADRAO[lado];
  }
}
