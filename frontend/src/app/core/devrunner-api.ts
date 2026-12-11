/** API exposta pelo preload do Electron em `window.devrunner`. */
export interface DevRunnerApi {
  porta: number;
  token: string;
  versao: string;
  selecionarPasta(): Promise<string | null>;
  selecionarArquivoXml(): Promise<string | null>;
}

declare global {
  interface Window {
    /** Ausente quando o app roda no navegador (ng serve puro). */
    devrunner?: DevRunnerApi;
  }
}
