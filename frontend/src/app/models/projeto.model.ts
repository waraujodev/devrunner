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
  installMaxsockets: number | null;
  installOpts: string;
  buildOpts: string;
  servePort: number | null;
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
