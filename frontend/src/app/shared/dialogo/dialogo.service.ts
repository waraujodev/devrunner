import { Injectable, signal } from '@angular/core';

export interface BotaoDialogo {
  rotulo: string;
  /** `null` representa cancelar. */
  valor: string | null;
  primario: boolean;
  desabilitado?: boolean;
}

export interface EstadoDialogo {
  titulo: string;
  mensagem: string;
  botoes: BotaoDialogo[];
  entrada: boolean;
}

export interface OpcaoDialogo<T> {
  rotulo: string;
  valor: T;
  desabilitada?: boolean;
}

/** Valida o texto digitado; devolve a mensagem de erro, ou `null` para aceitar e fechar o diálogo. */
export type ValidadorEntrada = (valor: string) => Promise<string | null>;

const VALOR_OK = 'ok';

/**
 * Diálogo modal único da aplicação, renderizado por `<app-dialogo>` no AppComponent.
 * Cada método devolve uma Promise resolvida quando o usuário responde; Esc equivale a cancelar.
 */
@Injectable({ providedIn: 'root' })
export class DialogoService {

  private readonly _atual = signal<EstadoDialogo | null>(null);
  private readonly _erro = signal<string | null>(null);
  private readonly _ocupado = signal(false);

  readonly atual = this._atual.asReadonly();
  readonly erro = this._erro.asReadonly();
  readonly ocupado = this._ocupado.asReadonly();

  /** Texto do campo do diálogo de entrada. */
  readonly valorEntrada = signal('');

  private resolver: ((valor: string | null) => void) | null = null;
  private validar: ValidadorEntrada | undefined;

  async aviso(titulo: string, mensagem: string): Promise<void> {
    await this.abrir({ titulo, mensagem, entrada: false, botoes: [this.botaoOk('OK')] });
  }

  async confirmar(titulo: string, mensagem: string, textoOk = 'OK', textoCancelar = 'Cancelar'): Promise<boolean> {
    const resposta = await this.abrir({
      titulo,
      mensagem,
      entrada: false,
      botoes: [this.botaoOk(textoOk), this.botaoCancelar(textoCancelar)],
    });
    return resposta === VALOR_OK;
  }

  /** Um botão por opção (a primeira é a primária) e mais Cancelar. */
  async escolher<T>(titulo: string, mensagem: string, opcoes: OpcaoDialogo<T>[]): Promise<T | null> {
    const primeiroDisponivel = opcoes.findIndex((opcao) => !opcao.desabilitada);
    const botoes: BotaoDialogo[] = opcoes.map((opcao, indice) => ({
      rotulo: opcao.rotulo,
      valor: String(indice),
      primario: indice === primeiroDisponivel,
      desabilitado: opcao.desabilitada,
    }));
    const resposta = await this.abrir({
      titulo,
      mensagem,
      entrada: false,
      botoes: [...botoes, { ...this.botaoCancelar('Cancelar'), primario: primeiroDisponivel < 0 }],
    });
    return resposta === null ? null : opcoes[Number(resposta)].valor;
  }

  /** Campo de texto; com `validarAsync`, o diálogo só fecha quando a validação não devolver erro. */
  entrada(titulo: string, mensagem: string, valorInicial = '', validarAsync?: ValidadorEntrada): Promise<string | null> {
    const resposta = this.abrir({
      titulo,
      mensagem,
      entrada: true,
      botoes: [this.botaoOk('OK'), this.botaoCancelar('Cancelar')],
    });
    this.validar = validarAsync;
    this.valorEntrada.set(valorInicial);
    return resposta;
  }

  /** Resposta do usuário: o valor do botão, ou `null` para cancelar. Ignorada enquanto valida. */
  responder(valor: string | null): void {
    if (this._ocupado() || !this._atual()) {
      return;
    }
    if (valor !== null && this._atual()?.botoes.some((botao) => botao.valor === valor && botao.desabilitado)) {
      return;
    }
    if (valor !== null && this._atual()?.entrada) {
      void this.confirmarEntrada();
      return;
    }
    this.fechar(valor);
  }

  private async confirmarEntrada(): Promise<void> {
    const valor = this.valorEntrada();
    if (this.validar) {
      this._ocupado.set(true);
      this._erro.set(null);
      let erro: string | null;
      try {
        erro = await this.validar(valor);
      } catch {
        erro = 'Não foi possível validar o valor informado.';
      } finally {
        this._ocupado.set(false);
      }
      if (erro) {
        this._erro.set(erro);
        return;
      }
    }
    this.fechar(valor);
  }

  private abrir(estado: EstadoDialogo): Promise<string | null> {
    // Só existe um diálogo por vez: um anterior ainda aberto é cancelado.
    this.fechar(null);
    this._atual.set(estado);
    return new Promise((resolve) => (this.resolver = resolve));
  }

  private fechar(valor: string | null): void {
    const resolver = this.resolver;
    this.resolver = null;
    this.validar = undefined;
    this._atual.set(null);
    this._erro.set(null);
    this._ocupado.set(false);
    this.valorEntrada.set('');
    resolver?.(valor);
  }

  private botaoOk(rotulo: string): BotaoDialogo {
    return { rotulo, valor: VALOR_OK, primario: true };
  }

  private botaoCancelar(rotulo: string): BotaoDialogo {
    return { rotulo, valor: null, primario: false };
  }
}
