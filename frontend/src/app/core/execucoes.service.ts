import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AcaoProjeto, ExecucaoResponse, ExecutarRequest } from '../models/execucao.model';
import { AmbienteService } from './ambiente.service';

/** Acesso HTTP às ações e execuções dos projetos. */
@Injectable({ providedIn: 'root' })
export class ExecucoesService {

  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(AmbienteService).apiUrl;

  acoes(projetoId: number): Observable<AcaoProjeto[]> {
    return this.http.get<AcaoProjeto[]>(`${this.apiUrl}/projetos/${projetoId}/acoes`);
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
}
