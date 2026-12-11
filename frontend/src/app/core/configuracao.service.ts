import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { ConfiguracaoGlobal } from '../models/configuracao-global.model';
import { AmbienteService } from './ambiente.service';

/** Acesso HTTP às Configurações gerais (Maven, settings.xml, JDK, opções da JVM, barra de status). */
@Injectable({ providedIn: 'root' })
export class ConfiguracaoService {

  private readonly http = inject(HttpClient);
  private readonly url = `${inject(AmbienteService).apiUrl}/configuracao`;

  private readonly _configuracao = signal<ConfiguracaoGlobal | null>(null);

  /** Última configuração lida ou salva (ex.: para a barra de status); null antes da primeira leitura. */
  readonly configuracao = this._configuracao.asReadonly();

  buscar(): Observable<ConfiguracaoGlobal> {
    return this.http.get<ConfiguracaoGlobal>(this.url).pipe(tap((configuracao) => this._configuracao.set(configuracao)));
  }

  salvar(configuracao: ConfiguracaoGlobal): Observable<ConfiguracaoGlobal> {
    return this.http
      .put<ConfiguracaoGlobal>(this.url, configuracao)
      .pipe(tap((salva) => this._configuracao.set(salva)));
  }
}
