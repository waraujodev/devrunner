import { contextBridge, ipcRenderer } from 'electron';

/** Porta e token do backend, recebidos do processo main. */
const config: { porta: number; token: string; versao: string } = ipcRenderer.sendSync('devrunner:config');

contextBridge.exposeInMainWorld('devrunner', {
  porta: config.porta,
  token: config.token,
  versao: config.versao,
  selecionarPasta: (): Promise<string | null> => ipcRenderer.invoke('devrunner:selecionar-pasta'),
  selecionarArquivoXml: (): Promise<string | null> => ipcRenderer.invoke('devrunner:selecionar-arquivo-xml'),
  salvarBackup: (nome: string, conteudo: string): Promise<boolean> =>
    ipcRenderer.invoke('devrunner:salvar-backup', nome, conteudo),
  abrirBackup: (): Promise<string | null> => ipcRenderer.invoke('devrunner:abrir-backup'),
});
