import { HttpErrorResponse } from '@angular/common/http';

/** Extrai a mensagem `{ mensagem }` do erro do backend, ou devolve uma mensagem genérica. */
export function mensagemDeErro(erro: unknown): string {
  const mensagem: unknown = erro instanceof HttpErrorResponse ? erro.error?.mensagem : null;
  return typeof mensagem === 'string' && mensagem
    ? mensagem
    : 'Não foi possível comunicar com o backend.';
}
