/** API exposta pelo preload do Electron em `window.devrunner`. */
export interface DevRunnerApi {
  porta: number;
  token: string;
  versao: string;
  selecionarPasta(): Promise<string | null>;
  selecionarArquivoXml(): Promise<string | null>;
  /** Abre o "Salvar como" e grava o texto; false se cancelado. */
  salvarBackup(nome: string, conteudo: string): Promise<boolean>;
  /** Abre o seletor de arquivo .json e devolve o texto; null se cancelado. */
  abrirBackup(): Promise<string | null>;
}

declare global {
  interface Window {
    /** Ausente quando o app roda no navegador (ng serve puro). */
    devrunner?: DevRunnerApi;
  }
}
