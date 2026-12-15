import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { ExecucaoResponse } from '../models/execucao.model';
import { DeteccaoProjeto, MavenRequest, NpmRequest, Projeto, ProjetoAtualizarRequest, ProjetoRequest } from '../models/projeto.model';
import { AmbienteService } from './ambiente.service';
import { ExecucoesService } from './execucoes.service';
import { WebSocketService } from './websocket.service';

/** Acesso HTTP aos projetos e estado da lista exibida na side bar. */
@Injectable({ providedIn: 'root' })
export class ProjetosService {

  private readonly http = inject(HttpClient);
  private readonly webSocket = inject(WebSocketService);
  private readonly execucoesService = inject(ExecucoesService);
  private readonly url = `${inject(AmbienteService).apiUrl}/projetos`;

  private readonly _projetos = signal<Projeto[]>([]);

  /** Lista ordenada por nome. */
  readonly projetos = this._projetos.asReadonly();

  /** Mantém `ultimaExecucao` de cada projeto em dia com os eventos inicio/fim (serviço root: dura o app inteiro). */
  private readonly inscricaoEventos = this.webSocket.eventos.subscribe((evento) => {
    if (evento.tipo !== 'saida') {
      this.atualizarUltimaExecucao(evento.execucao);
    }
  });

  /** Após uma limpeza de logs, recarrega a lista para refletir a `ultimaExecucao` de cada projeto. */
  private readonly inscricaoLogsLimpos = this.execucoesService.logsLimpos.subscribe(() =>
    this.carregar().subscribe({ error: () => undefined }),
  );

  carregar(): Observable<Projeto[]> {
    return this.http.get<Projeto[]>(this.url).pipe(
      tap((projetos) => {
        this._projetos.set(projetos);
        for (const { ultimaExecucao } of projetos) {
          if (ultimaExecucao?.status === 'RODANDO') {
            this.webSocket.registrar(ultimaExecucao);
          }
        }
      }),
    );
  }

  detectar(pasta: string): Observable<DeteccaoProjeto> {
    return this.http.post<DeteccaoProjeto>(`${this.url}/detectar`, { pasta });
  }

  criar(request: ProjetoRequest): Observable<Projeto> {
    return this.http.post<Projeto>(this.url, request).pipe(tap((projeto) => this.atualizarNaLista(projeto)));
  }

  atualizar(id: number, request: ProjetoAtualizarRequest): Observable<Projeto> {
    return this.http.put<Projeto>(`${this.url}/${id}`, request).pipe(tap((projeto) => this.atualizarNaLista(projeto)));
  }

  /** Grava as marcações do painel Maven do projeto. */
  salvarMaven(id: number, request: MavenRequest): Observable<Projeto> {
    return this.http.put<Projeto>(`${this.url}/${id}/maven`, request).pipe(tap((projeto) => this.atualizarNaLista(projeto)));
  }

  /** Grava o painel npm do projeto: passos marcados e, se informados, maxsockets e porta. */
  salvarNpm(id: number, request: NpmRequest): Observable<Projeto> {
    return this.http.put<Projeto>(`${this.url}/${id}/npm`, request).pipe(tap((projeto) => this.atualizarNaLista(projeto)));
  }

  /** Grava o script do package.json escolhido no painel Ações e a porta do npm run (ausente = mantém). */
  salvarScript(id: number, script: string, porta?: string): Observable<Projeto> {
    return this.http.put<Projeto>(`${this.url}/${id}/script`, { script, porta }).pipe(tap((projeto) => this.atualizarNaLista(projeto)));
  }

  /** Remove o projeto (a pasta dele não é apagada) e o tira da lista. */
  excluir(id: number, apagarHistorico: boolean): Observable<void> {
    const params = new HttpParams().set('apagarHistorico', apagarHistorico);
    return this.http
      .delete<void>(`${this.url}/${id}`, { params })
      .pipe(tap(() => this._projetos.update((projetos) => projetos.filter((projeto) => projeto.id !== id))));
  }

  /** Substitui o projeto na lista (ou o insere), mantendo a ordem por nome. */
  atualizarNaLista(projeto: Projeto): void {
    this._projetos.update((projetos) =>
      [...projetos.filter((p) => p.id !== projeto.id), projeto].sort((a, b) =>
        a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' }),
      ),
    );
  }

  /** Atualiza o valor já gravado pela última execução BAT. */
  atualizarArgumentosBat(id: number, argumentosBat: string): void {
    this._projetos.update((projetos) =>
      projetos.map((projeto) => (projeto.id === id ? { ...projeto, argumentosBat } : projeto)),
    );
  }

  /** Troca a última execução do projeto, ignorando eventos de uma execução mais antiga que a atual. */
  private atualizarUltimaExecucao(execucao: ExecucaoResponse): void {
    this._projetos.update((projetos) =>
      projetos.map((projeto) =>
        projeto.id === execucao.projetoId && (!projeto.ultimaExecucao || projeto.ultimaExecucao.id <= execucao.id)
          ? { ...projeto, ultimaExecucao: execucao }
          : projeto,
      ),
    );
  }

  /** Projeto do estado atual da lista (reativo quando lido dentro de computed/template). */
  obter(id: number): Projeto | undefined {
    return this._projetos().find((projeto) => projeto.id === id);
  }
}
