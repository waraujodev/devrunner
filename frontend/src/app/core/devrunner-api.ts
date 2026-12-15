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
  /** Atualização já encontrada pelo processo main, ou null. */
  atualizacaoAtual(): Promise<Atualizacao | null>;
  /** Procura versão nova agora (só no app empacotado). */
  verificarAtualizacoes(): Promise<Atualizacao | null>;
  /** Fecha o app e instala a versão já baixada (versão instalada). */
  instalarAtualizacao(): Promise<void>;
  /** Abre a página de download da última release (versão portable). */
  abrirDownload(): Promise<void>;
  abrirLinkSobre(destino: 'repositorio' | 'guia' | 'versoes'): Promise<void>;
  onAtualizacao(callback: (atualizacao: Atualizacao) => void): void;
}

/** Versão nova disponível: `pronta` = já baixada e pronta para instalar; senão é só aviso com link (portable). */
export interface Atualizacao {
  versao: string;
  pronta: boolean;
}

declare global {
  interface Window {
    /** Ausente quando o app roda no navegador (ng serve puro). */
    devrunner?: DevRunnerApi;
  }
}
