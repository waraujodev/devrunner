import { Injectable, WritableSignal, signal } from '@angular/core';
import { Subject } from 'rxjs';
import { ExecucaoResponse } from '../../models/execucao.model';

/** Estado do histórico de um projeto, compartilhado entre a aba (terminal) e o painel de histórico. */
export interface EstadoHistorico {
  /** Execuções do projeto, da mais recente para a mais antiga. */
  historico: WritableSignal<ExecucaoResponse[]>;
  /** Execução cujo log está no terminal; `null` é o modo ao vivo. */
  selecionadaId: WritableSignal<number | null>;
  /** Cliques no painel; a aba do projeto trata (mostra o log no terminal). */
  selecao: Subject<ExecucaoResponse>;
}

@Injectable({ providedIn: 'root' })
export class HistoricoService {

  private readonly estados = new Map<number, EstadoHistorico>();

  /** Estado do projeto, criado na primeira consulta. */
  estado(projetoId: number): EstadoHistorico {
    let estado = this.estados.get(projetoId);
    if (!estado) {
      estado = { historico: signal([]), selecionadaId: signal(null), selecao: new Subject() };
      this.estados.set(projetoId, estado);
    }
    return estado;
  }

  remover(projetoId: number): void {
    this.estados.get(projetoId)?.selecao.complete();
    this.estados.delete(projetoId);
  }
}
