import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { StatusResponse } from '../models/status-response.model';
import { AmbienteService } from './ambiente.service';

/** Acesso HTTP ao backend local. O token é adicionado pelo tokenInterceptor. */
@Injectable({ providedIn: 'root' })
export class ApiService {

  private readonly http = inject(HttpClient);
  private readonly url = inject(AmbienteService).apiUrl;

  buscarStatus(): Observable<StatusResponse> {
    return this.http.get<StatusResponse>(`${this.url}/status`);
  }
}
