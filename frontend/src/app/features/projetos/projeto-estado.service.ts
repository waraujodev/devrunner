import { Injectable, WritableSignal, inject, linkedSignal, signal } from '@angular/core';
import { Subject } from 'rxjs';
import { ProjetosService } from '../../core/projetos.service';
import { AcaoProjeto, ExecucaoResponse } from '../../models/execucao.model';

/**
 * Estado de um projeto aberto, compartilhado entre a aba (terminal e tela de configurações)
 * e os painéis da direita (ações e histórico).
 */
export interface EstadoProjeto {
  /** Execuções do projeto, da mais recente para a mais antiga. */
  historico: WritableSignal<ExecucaoResponse[]>;
  /** Execução cujo log está no terminal; `null` é o modo ao vivo. */
  selecionadaId: WritableSignal<number | null>;
  /** Cliques no painel de histórico; a aba mostra o log no terminal. */
  selecao: Subject<ExecucaoResponse>;
  /** Prévia do comando de cada ação, para os tooltips. */
  acoes: WritableSignal<AcaoProjeto[]>;
  /** Valores digitados; voltam ao do projeto quando ele muda ou é recarregado. */
  maxsockets: WritableSignal<string>;
  porta: WritableSignal<string>;
  /** Entre o clique e a resposta do executar (consultas de jar/dist e diálogo de escolha). */
  iniciando: WritableSignal<boolean>;
  /** Tela de configurações aberta no lugar do terminal (o terminal só fica escondido). */
  configuracoesAbertas: WritableSignal<boolean>;
  /** Pedido de limpar o terminal, feito pelo painel de ações. */
  limpeza: Subject<void>;
}

@Injectable({ providedIn: 'root' })
export class ProjetoEstadoService {

  private readonly projetosService = inject(ProjetosService);
  private readonly estados = new Map<number, EstadoProjeto>();

  /** Estado do projeto, criado na primeira consulta. */
  estado(projetoId: number): EstadoProjeto {
    let estado = this.estados.get(projetoId);
    if (!estado) {
      estado = {
        historico: signal([]),
        selecionadaId: signal(null),
        selecao: new Subject(),
        acoes: signal([]),
        maxsockets: linkedSignal(() => this.projetosService.obter(projetoId)?.installMaxsockets ?? ''),
        porta: linkedSignal(() => this.projetosService.obter(projetoId)?.servePort ?? ''),
        iniciando: signal(false),
        configuracoesAbertas: signal(false),
        limpeza: new Subject(),
      };
      this.estados.set(projetoId, estado);
    }
    return estado;
  }

  remover(projetoId: number): void {
    const estado = this.estados.get(projetoId);
    estado?.selecao.complete();
    estado?.limpeza.complete();
    this.estados.delete(projetoId);
  }
}
