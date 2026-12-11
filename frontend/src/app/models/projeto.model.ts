import { ExecucaoResponse } from './execucao.model';

export type TipoProjeto = 'JAVA' | 'ANGULAR';

/** Resposta de GET /api/projetos e GET /api/projetos/{id}. Campos opcionais chegam como "". */
export interface Projeto {
  id: number;
  nome: string;
  tipo: TipoProjeto;
  pasta: string;
  jdk: string;
  javaOpts: string;
  installMaxsockets: string;
  installOpts: string;
  buildOpts: string;
  servePort: string;
  serveOpts: string;
  dataCadastro: string;
  ultimaExecucao: ExecucaoResponse | null;
}

/** Corpo de POST /api/projetos. */
export interface ProjetoRequest {
  nome: string;
  tipo: TipoProjeto;
  pasta: string;
}

/** Resposta de POST /api/projetos/detectar. */
export interface DeteccaoProjeto {
  pasta: string;
  nomeSugerido: string;
  tipos: TipoProjeto[];
}

/** Corpo de PUT /api/projetos/{id}. Texto vazio significa "não informado". */
export interface ProjetoAtualizarRequest {
  nome: string;
  pasta: string;
  jdk: string;
  javaOpts: string;
  installMaxsockets: string;
  installOpts: string;
  buildOpts: string;
  servePort: string;
  serveOpts: string;
}
