import { ExecucaoResponse } from './execucao.model';

export type TipoProjeto = 'JAVA' | 'ANGULAR';

/** Nome do enum MavenObjetivo do backend, na ordem de execução. */
export type MavenObjetivo =
  | 'CLEAN'
  | 'VALIDATE'
  | 'COMPILE'
  | 'TEST'
  | 'PACKAGE'
  | 'VERIFY'
  | 'INSTALL'
  | 'SITE'
  | 'DEPLOY';

/** Nome do enum NpmPasso do backend, na ordem de execução. */
export type NpmPasso = 'INSTALL' | 'BUILD' | 'SERVE';

/** Corpo de PUT /api/projetos/{id}/npm. */
export interface NpmRequest {
  passos: NpmPasso[];
}

/** Corpo de PUT /api/projetos/{id}/maven. */
export interface MavenRequest {
  objetivos: MavenObjetivo[];
  pularTestes: boolean;
}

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
  /** Objetivos marcados no painel Maven, na ordem de execução. */
  mavenObjetivos: MavenObjetivo[];
  mavenPularTestes: boolean;
  /** Passos marcados no painel npm, na ordem de execução. */
  npmPassos: NpmPasso[];
  /** Script do package.json escolhido no painel Ações; "" quando nunca escolhido. */
  npmScript: string;
  /** Porta passada ao npm run (-- --port); "" = sem --port. */
  npmScriptPorta: string;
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
  npmScriptPorta: string;
}
