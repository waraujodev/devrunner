import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { DeteccaoProjeto, Projeto, ProjetoRequest } from '../models/projeto.model';
import { AmbienteService } from './ambiente.service';

/** Acesso HTTP aos projetos e estado da lista exibida na side bar. */
@Injectable({ providedIn: 'root' })
export class ProjetosService {

  private readonly http = inject(HttpClient);
  private readonly url = `${inject(AmbienteService).apiUrl}/projetos`;

  private readonly _projetos = signal<Projeto[]>([]);

  /** Lista ordenada por nome. */
  readonly projetos = this._projetos.asReadonly();

  carregar(): Observable<Projeto[]> {
    return this.http.get<Projeto[]>(this.url).pipe(tap((projetos) => this._projetos.set(projetos)));
  }

  detectar(pasta: string): Observable<DeteccaoProjeto> {
    return this.http.post<DeteccaoProjeto>(`${this.url}/detectar`, { pasta });
  }

  criar(request: ProjetoRequest): Observable<Projeto> {
    return this.http.post<Projeto>(this.url, request).pipe(tap((projeto) => this.atualizarNaLista(projeto)));
  }

  /** Substitui o projeto na lista (ou o insere), mantendo a ordem por nome. */
  atualizarNaLista(projeto: Projeto): void {
    this._projetos.update((projetos) =>
      [...projetos.filter((p) => p.id !== projeto.id), projeto].sort((a, b) =>
        a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' }),
      ),
    );
  }

  /** Projeto do estado atual da lista (reativo quando lido dentro de computed/template). */
  obter(id: number): Projeto | undefined {
    return this._projetos().find((projeto) => projeto.id === id);
  }
}
