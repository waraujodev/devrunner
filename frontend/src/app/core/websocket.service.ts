import { Injectable, inject, signal } from '@angular/core';
import { Observable, Subject, filter } from 'rxjs';
import { EventoExecucao, ExecucaoResponse } from '../models/execucao.model';
import { AmbienteService } from './ambiente.service';

const ATRASO_RECONEXAO_MS = 2000;

/**
 * Conexão única com o WebSocket do backend (/ws, sem STOMP).
 * Publica os eventos de execução e mantém o mapa projetoId → execução RODANDO.
 */
@Injectable({ providedIn: 'root' })
export class WebSocketService {

  private readonly ambiente = inject(AmbienteService);

  private readonly _eventos = new Subject<EventoExecucao>();
  private readonly _rodando = signal<Readonly<Record<number, ExecucaoResponse | null>>>({});

  /** Ids já finalizados, para que uma resposta HTTP atrasada não marque de novo como RODANDO. */
  private readonly finalizadas = new Set<number>();

  /** Todos os eventos inicio/saida/fim recebidos. */
  readonly eventos: Observable<EventoExecucao> = this._eventos.asObservable();

  /** Mapa projetoId → execução RODANDO (ou null). */
  readonly rodando = this._rodando.asReadonly();

  /** Conexão atual; aberta na criação do serviço e reaberta se cair. */
  private socket: WebSocket | null = this.conectar();

  /** Eventos de um projeto. */
  eventosDoProjeto(projetoId: number): Observable<EventoExecucao> {
    return this.eventos.pipe(filter((evento) => this.projetoDoEvento(evento) === projetoId));
  }

  /** Execução RODANDO do projeto (reativo dentro de computed/template). */
  execucaoRodando(projetoId: number): ExecucaoResponse | null {
    return this._rodando()[projetoId] ?? null;
  }

  /** Registra uma execução obtida por HTTP (reidratação ou resposta do executar). */
  registrar(execucao: ExecucaoResponse): void {
    if (execucao.status === 'RODANDO' && this.finalizadas.has(execucao.id)) {
      return;
    }
    this.atualizarMapa(execucao);
  }

  private conectar(): WebSocket | null {
    const { porta, token } = this.ambiente;
    if (!porta || !token) {
      return null;
    }

    const socket = new WebSocket(`ws://127.0.0.1:${porta}/ws?token=${encodeURIComponent(token)}`);
    socket.onmessage = (mensagem) => this.receber(mensagem.data);
    socket.onclose = () => setTimeout(() => (this.socket = this.conectar()), ATRASO_RECONEXAO_MS);
    return socket;
  }

  private receber(dados: unknown): void {
    if (typeof dados !== 'string') {
      return;
    }
    let evento: EventoExecucao;
    try {
      evento = JSON.parse(dados) as EventoExecucao;
    } catch {
      return;
    }

    if (evento.tipo === 'inicio') {
      this.atualizarMapa(evento.execucao);
    } else if (evento.tipo === 'fim') {
      this.finalizadas.add(evento.execucao.id);
      this.atualizarMapa(evento.execucao);
    } else if (evento.tipo !== 'saida') {
      return;
    }
    this._eventos.next(evento);
  }

  private atualizarMapa(execucao: ExecucaoResponse): void {
    const atual = this._rodando()[execucao.projetoId] ?? null;
    if (execucao.status === 'RODANDO') {
      this._rodando.update((mapa) => ({ ...mapa, [execucao.projetoId]: execucao }));
    } else if (!atual || atual.id === execucao.id) {
      this._rodando.update((mapa) => ({ ...mapa, [execucao.projetoId]: null }));
    }
  }

  private projetoDoEvento(evento: EventoExecucao): number {
    return evento.tipo === 'saida' ? evento.projetoId : evento.execucao.projetoId;
  }
}
