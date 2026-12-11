/** Corpo de GET/PUT /api/configuracao. Campos vazios chegam como "". */
export interface ConfiguracaoGlobal {
  pastaMaven: string;
  settingsXml: string;
  jdkPadrao: string;
  javaOptsPadrao: string;
}
