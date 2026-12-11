import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AmbienteService } from './ambiente.service';

/** Resultado de POST /api/backup/restaurar. */
export interface Restauracao {
  colecoes: number;
  projetos: number;
  /** "Nome (pasta)" dos projetos cuja pasta não existe nesta máquina. */
  pastasInexistentes: string[];
}

/** Backup (Configurações gerais, collections e projetos) e restauração. O conteúdo é tratado como JSON opaco. */
@Injectable({ providedIn: 'root' })
export class BackupService {

  private readonly http = inject(HttpClient);
  private readonly url = `${inject(AmbienteService).apiUrl}/backup`;

  exportar(): Observable<unknown> {
    return this.http.get<unknown>(this.url);
  }

  restaurar(backup: unknown): Observable<Restauracao> {
    return this.http.post<Restauracao>(`${this.url}/restaurar`, backup);
  }
}
