import { app, BrowserWindow, net, shell } from 'electron';
import { autoUpdater } from 'electron-updater';

/** Repositório das releases (o mesmo do "publish" no package.json). */
const REPOSITORIO = 'waraujodev/devrunner';
const PAGINA_RELEASES = `https://github.com/${REPOSITORIO}/releases/latest`;
const API_ULTIMA_RELEASE = `https://api.github.com/repos/${REPOSITORIO}/releases/latest`;

/** Atualização disponível: `pronta` = já baixada (versão instalada); senão é só um aviso com link (portable). */
export interface Atualizacao {
  versao: string;
  pronta: boolean;
}

/** O portable do electron-builder define essa variável; ele não consegue se atualizar sozinho. */
const PORTABLE = !!process.env['PORTABLE_EXECUTABLE_DIR'];

let atual: Atualizacao | null = null;
let janela: BrowserWindow | null = null;
let configurado = false;

/** Última atualização encontrada (o renderer consulta ao abrir, pois o aviso pode chegar antes da interface). */
export function atualizacaoAtual(): Atualizacao | null {
  return atual;
}

/** Verifica se há versão nova: na instalada baixa em segundo plano; na portable só compara com a última release. */
export async function verificarAtualizacoes(w: BrowserWindow): Promise<void> {
  janela = w;
  try {
    if (PORTABLE) {
      await verificarPortable();
    } else {
      configurarInstalada();
      await autoUpdater.checkForUpdates();
    }
  } catch (erro) {
    // Sem internet ou GitHub fora do ar: o app segue normalmente.
    console.warn('Não foi possível verificar atualizações:', (erro as Error).message);
  }
}

/** Fecha o app e instala a versão já baixada (só na instalada). */
export function instalarAtualizacao(): void {
  if (atual?.pronta) {
    autoUpdater.quitAndInstall();
  }
}

/** Abre no navegador a página da última release (download da portable). */
export function abrirDownload(): Promise<void> {
  return shell.openExternal(PAGINA_RELEASES);
}

export function podeInstalar(): boolean {
  return !!atual?.pronta;
}

function configurarInstalada(): void {
  if (configurado) {
    return;
  }
  configurado = true;
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on('update-downloaded', (info) => avisar({ versao: info.version, pronta: true }));
  autoUpdater.on('error', (erro) => console.warn('Falha na atualização:', erro?.message));
}

async function verificarPortable(): Promise<void> {
  const resposta = await net.fetch(API_ULTIMA_RELEASE, { headers: { Accept: 'application/vnd.github+json' } });
  if (!resposta.ok) {
    return;
  }
  const release = (await resposta.json()) as { tag_name?: string; draft?: boolean; prerelease?: boolean };
  const versao = (release.tag_name ?? '').replace(/^v/, '');
  if (!release.draft && !release.prerelease && maior(versao, app.getVersion())) {
    avisar({ versao, pronta: false });
  }
}

function avisar(atualizacao: Atualizacao): void {
  atual = atualizacao;
  janela?.webContents.send('devrunner:atualizacao', atualizacao);
}

/** Compara versões X.Y.Z (sufixos como -beta são ignorados). */
function maior(a: string, b: string): boolean {
  const partes = (v: string) => v.split('-')[0].split('.').map((n) => Number.parseInt(n, 10) || 0);
  const [x, y] = [partes(a), partes(b)];
  for (let i = 0; i < 3; i++) {
    if ((x[i] ?? 0) !== (y[i] ?? 0)) {
      return (x[i] ?? 0) > (y[i] ?? 0);
    }
  }
  return false;
}
