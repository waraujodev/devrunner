import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, Subject, tap } from 'rxjs';
import { AcaoProjeto, ExecucaoResponse, ExecutarRequest, LimpezaLogsResponse, ResumoLogs } from '../models/execucao.model';
import { AmbienteService } from './ambiente.service';

/** Acesso HTTP às ações e execuções dos projetos. */
@Injectable({ providedIn: 'root' })
export class ExecucoesService {

  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(AmbienteService).apiUrl;

  private readonly _logsLimpos = new Subject<number | null>();

  /** Emite após uma limpeza de logs: o id do projeto, ou `null` quando foram todos os projetos. */
  readonly logsLimpos: Observable<number | null> = this._logsLimpos.asObservable();

  acoes(projetoId: number): Observable<AcaoProjeto[]> {
    return this.http.get<AcaoProjeto[]>(`${this.apiUrl}/projetos/${projetoId}/acoes`);
  }

  /** Scripts do package.json, na ordem do arquivo. */
  scripts(projetoId: number): Observable<string[]> {
    return this.http.get<string[]>(`${this.apiUrl}/projetos/${projetoId}/scripts`);
  }

  jars(projetoId: number): Observable<string[]> {
    return this.http.get<string[]>(`${this.apiUrl}/projetos/${projetoId}/jars`);
  }

  dists(projetoId: number): Observable<string[]> {
    return this.http.get<string[]>(`${this.apiUrl}/projetos/${projetoId}/dists`);
  }

  executar(projetoId: number, request: ExecutarRequest): Observable<ExecucaoResponse> {
    return this.http.post<ExecucaoResponse>(`${this.apiUrl}/projetos/${projetoId}/executar`, request);
  }

  parar(execucaoId: number): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/execucoes/${execucaoId}/parar`, null);
  }

  /** Do mais recente para o mais antigo. */
  listar(projetoId: number): Observable<ExecucaoResponse[]> {
    return this.http.get<ExecucaoResponse[]>(`${this.apiUrl}/projetos/${projetoId}/execucoes`);
  }

  /** Log completo (cabeçalho, saída com códigos ANSI e rodapé). */
  log(execucaoId: number): Observable<string> {
    return this.http.get(`${this.apiUrl}/execucoes/${execucaoId}/log`, { responseType: 'text' });
  }

  /** Execuções de todos os projetos e soma do tamanho dos logs. */
  resumo(): Observable<ResumoLogs> {
    return this.http.get<ResumoLogs>(`${this.apiUrl}/execucoes/resumo`);
  }

  /** Apaga uma execução do histórico (registro e log); avisa como uma limpeza do projeto. */
  excluir(execucao: ExecucaoResponse): Observable<void> {
    return this.http
      .delete<void>(`${this.apiUrl}/execucoes/${execucao.id}`)
      .pipe(tap(() => this._logsLimpos.next(execucao.projetoId)));
  }

  /** Apaga o histórico e os logs do projeto, mantendo a execução em andamento. */
  limparDoProjeto(projetoId: number): Observable<LimpezaLogsResponse> {
    return this.http
      .delete<LimpezaLogsResponse>(`${this.apiUrl}/projetos/${projetoId}/execucoes`)
      .pipe(tap(() => this._logsLimpos.next(projetoId)));
  }

  /** Apaga o histórico e os logs de todos os projetos, mantendo as execuções em andamento. */
  limparTodos(): Observable<LimpezaLogsResponse> {
    return this.http
      .delete<LimpezaLogsResponse>(`${this.apiUrl}/execucoes`)
      .pipe(tap(() => this._logsLimpos.next(null)));
  }
}
