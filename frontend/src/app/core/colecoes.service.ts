import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { Colecao } from '../models/colecao.model';
import { Projeto } from '../models/projeto.model';
import { AmbienteService } from './ambiente.service';
import { ProjetosService } from './projetos.service';

/** Acesso HTTP às collections e estado da lista exibida no painel esquerdo. */
@Injectable({ providedIn: 'root' })
export class ColecoesService {

  private readonly http = inject(HttpClient);
  private readonly projetosService = inject(ProjetosService);
  private readonly url = `${inject(AmbienteService).apiUrl}/colecoes`;

  private readonly _colecoes = signal<Colecao[]>([]);

  /** Collections na ordem do painel. */
  readonly colecoes = this._colecoes.asReadonly();

  carregar(): Observable<Colecao[]> {
    return this.http.get<Colecao[]>(this.url).pipe(tap((colecoes) => this._colecoes.set(colecoes)));
  }

  criar(nome: string): Observable<Colecao> {
    return this.http
      .post<Colecao>(this.url, { nome })
      .pipe(tap((colecao) => this._colecoes.update((atuais) => [...atuais, colecao])));
  }

  renomear(id: number, nome: string): Observable<Colecao> {
    return this.http.put<Colecao>(`${this.url}/${id}`, { nome }).pipe(tap((colecao) => this.substituir(colecao)));
  }

  /** Recolhe/expande na hora e grava; em erro, volta. */
  alternarRecolhida(colecao: Colecao): void {
    const recolhida = !colecao.recolhida;
    this.substituir({ ...colecao, recolhida });
    this.http.put<Colecao>(`${this.url}/${colecao.id}/recolhida`, { recolhida }).subscribe({
      error: () => this.substituir(colecao),
    });
  }

  excluir(id: number): Observable<void> {
    return this.http
      .delete<void>(`${this.url}/${id}`)
      .pipe(tap(() => this._colecoes.update((atuais) => atuais.filter((colecao) => colecao.id !== id))));
  }

  /** Nova ordem das collections (todas, na ordem desejada); a tela muda na hora. */
  reordenar(ids: number[]): Observable<Colecao[]> {
    const porId = new Map(this._colecoes().map((colecao) => [colecao.id, colecao]));
    this._colecoes.set(ids.map((id, ordem) => ({ ...porId.get(id)!, ordem })));
    return this.http.put<Colecao[]>(`${this.url}/ordem`, { ids }).pipe(tap((colecoes) => this._colecoes.set(colecoes)));
  }

  /** Projetos da collection na ordem desejada (move de outras collections e reordena); a tela muda na hora. */
  definirProjetos(colecaoId: number, projetoIds: number[]): Observable<Projeto[]> {
    projetoIds.forEach((id, ordem) => {
      const projeto = this.projetosService.obter(id);
      if (projeto) {
        this.projetosService.atualizarNaLista({ ...projeto, colecaoId, ordem });
      }
    });
    return this.http
      .put<Projeto[]>(`${this.url}/${colecaoId}/projetos`, { ids: projetoIds })
      .pipe(tap((projetos) => projetos.forEach((projeto) => this.projetosService.atualizarNaLista(projeto))));
  }

  private substituir(colecao: Colecao): void {
    this._colecoes.update((atuais) => atuais.map((atual) => (atual.id === colecao.id ? colecao : atual)));
  }
}
