import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AmbienteService } from './ambiente.service';

/** Adiciona o header X-DevRunner-Token apenas nas chamadas ao backend local. */
export const tokenInterceptor: HttpInterceptorFn = (req, next) => {
  const ambiente = inject(AmbienteService);

  if (!ambiente.apiUrl || !ambiente.token || !req.url.startsWith(ambiente.apiUrl)) {
    return next(req);
  }

  return next(req.clone({ setHeaders: { 'X-DevRunner-Token': ambiente.token } }));
};
