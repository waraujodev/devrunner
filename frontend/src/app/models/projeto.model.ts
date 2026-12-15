import { ExecucaoResponse } from './execucao.model';

export type TipoProjeto = 'JAVA' | 'ANGULAR' | 'BAT';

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
  /** null/ausente = mantém o gravado; "" = sem --maxsockets. */
  maxsockets?: string;
  /** null/ausente = mantém a gravada; "" = sem -l. */
  porta?: string;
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
  colecaoId: number;
  /** Posição dentro da collection. */
  ordem: number;
  pasta: string;
  arquivoBat: string;
  argumentosBat: string;
  jdk: string;
  javaOpts: string;
  /** Pasta do Maven só deste projeto; "" = a das Configurações gerais. */
  pastaMaven: string;
  /** settings.xml do Maven só deste projeto; "" = o das Configurações gerais. */
  settingsXml: string;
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
  colecaoId: number;
  arquivoBat?: string;
}

/** Resposta de POST /api/projetos/detectar. */
export interface DeteccaoProjeto {
  pasta: string;
  nomeSugerido: string;
  tipos: TipoProjeto[];
  arquivosBat: ArquivoBatDetectado[];
}

export interface ArquivoBatDetectado {
  nome: string;
  cadastrado: boolean;
}

/**
 * Corpo de PUT /api/projetos/{id} (tela Configurações do projeto). Texto vazio significa "não informado".
 * maxsockets, porta do serve e porta do npm run são gravados pelos painéis npm e Ações.
 */
export interface ProjetoAtualizarRequest {
  nome: string;
  pasta: string;
  jdk: string;
  javaOpts: string;
  pastaMaven: string;
  settingsXml: string;
  installOpts: string;
  buildOpts: string;
  serveOpts: string;
}
