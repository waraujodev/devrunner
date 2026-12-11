import { Injectable, NgZone, inject, signal } from '@angular/core';
import { Atualizacao } from './devrunner-api';

/**
 * Versão nova do DevRunner, informada pelo processo main do Electron.
 * Instalada: já vem baixada (reiniciar instala). Portable: só aviso, com link para baixar.
 */
@Injectable({ providedIn: 'root' })
export class AtualizacaoService {

  private readonly zone = inject(NgZone);
  private readonly devrunner = window.devrunner;

  private readonly _disponivel = signal<Atualizacao | null>(null);

  readonly disponivel = this._disponivel.asReadonly();

  /** Disponível só dentro do Electron. */
  readonly suportado = !!this.devrunner;

  constructor() {
    if (!this.devrunner) {
      return;
    }
    // O aviso pode ter chegado antes da interface abrir: pega o atual e passa a ouvir os próximos.
    void this.devrunner.atualizacaoAtual().then((atualizacao) => this.definir(atualizacao));
    this.devrunner.onAtualizacao((atualizacao) => this.zone.run(() => this.definir(atualizacao)));
  }

  /** Procura agora; devolve a atualização encontrada ou null. */
  async verificar(): Promise<Atualizacao | null> {
    const atualizacao = (await this.devrunner?.verificarAtualizacoes()) ?? null;
    this.definir(atualizacao);
    return atualizacao;
  }

  /** Instalada: reinicia e instala. Portable: abre a página de download. */
  aplicar(): void {
    const atualizacao = this._disponivel();
    if (!atualizacao || !this.devrunner) {
      return;
    }
    void (atualizacao.pronta ? this.devrunner.instalarAtualizacao() : this.devrunner.abrirDownload());
  }

  private definir(atualizacao: Atualizacao | null): void {
    if (atualizacao) {
      this._disponivel.set(atualizacao);
    }
  }
}
