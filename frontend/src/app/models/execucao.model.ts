/** Nome do enum de ação do backend. */
export type Acao =
  | 'BAT_RUN'
  | 'JAVA_RUN'
  | 'SPRING_BOOT_RUN'
  | 'MAVEN'
  | 'NPM'
  | 'NPM_INSTALL'
  | 'NPM_BUILD'
  | 'SERVE'
  | 'NPM_SCRIPT'
  | 'INSTALAR_SERVE'
  | AcaoLegada;

/** Ações fixas que não existem mais; só aparecem em execuções antigas do histórico. */
export type AcaoLegada =
  | 'CLEAN_PACKAGE'
  | 'CLEAN_PACKAGE_SKIP_TESTS'
  | 'CLEAN_INSTALL'
  | 'CLEAN_INSTALL_SKIP_TESTS'
  | 'BUILD_SERVE';

export type StatusExecucao = 'RODANDO' | 'OK' | 'ERRO' | 'INTERROMPIDO';

/** Resposta de execução. Datas ISO sem fuso; `fim` e `codigoSaida` são null enquanto roda. */
export interface ExecucaoResponse {
  id: number;
  projetoId: number;
  acao: Acao;
  comando: string;
  pasta: string;
  inicio: string;
  fim: string | null;
  codigoSaida: number | null;
  status: StatusExecucao;
  duracaoSegundos: number;
  /** Tamanho do arquivo de log em bytes. */
  tamanhoLog: number;
}

/** Resposta de GET /api/execucoes/resumo: execuções no histórico e soma dos logs. */
export interface ResumoLogs {
  quantidade: number;
  bytes: number;
}

/** Item de GET /api/projetos/{id}/acoes; `comando` é a prévia exibida no tooltip. */
export interface AcaoProjeto {
  acao: Acao;
  rotulo: string;
  comando: string;
}

/**
 * Corpo de POST /api/projetos/{id}/executar.
 * `maxsockets`/`porta` ausentes usam o valor do projeto; "" executa sem o parâmetro.
 */
export interface ExecutarRequest {
  acao: Acao;
  jar?: string;
  argumentosBat?: string;
  dist?: string;
  maxsockets?: string;
  porta?: string;
  /** Script do package.json (NPM_SCRIPT). */
  script?: string;
  /** Versão do serve global (INSTALAR_SERVE); vazia = latest. */
  versao?: string;
}

/** Mensagens recebidas pelo WebSocket /ws. */
export type EventoExecucao =
  | { tipo: 'inicio'; execucao: ExecucaoResponse }
  | { tipo: 'saida'; execucaoId: number; projetoId: number; dados: string }
  | { tipo: 'fim'; execucao: ExecucaoResponse };

/** Resposta de DELETE /api/projetos/{id}/execucoes e DELETE /api/execucoes. */
export interface LimpezaLogsResponse {
  apagados: number;
  /** Execuções em andamento, que não são apagadas. */
  mantidos: number;
}
