/** Corpo de GET/PUT /api/configuracao. Campos vazios chegam como "". */
export interface ConfiguracaoGlobal {
  pastaMaven: string;
  settingsXml: string;
  jdkPadrao: string;
  javaOptsPadrao: string;
  /** Mostrar quantidade e tamanho dos logs do projeto ativo na barra de status. */
  logsNaBarraStatus: boolean;
}
