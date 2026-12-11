import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ConfiguracaoGlobal } from '../models/configuracao-global.model';
import { AmbienteService } from './ambiente.service';

/** Acesso HTTP à configuração global (Maven, settings.xml, JDK, java.opts). */
@Injectable({ providedIn: 'root' })
export class ConfiguracaoService {

  private readonly http = inject(HttpClient);
  private readonly url = `${inject(AmbienteService).apiUrl}/configuracao`;

  buscar(): Observable<ConfiguracaoGlobal> {
    return this.http.get<ConfiguracaoGlobal>(this.url);
  }

  salvar(configuracao: ConfiguracaoGlobal): Observable<ConfiguracaoGlobal> {
    return this.http.put<ConfiguracaoGlobal>(this.url, configuracao);
  }
}
