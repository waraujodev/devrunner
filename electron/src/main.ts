import { app, BrowserWindow, dialog, ipcMain, Menu, nativeTheme, shell } from 'electron';
import { ChildProcess, spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { abrirDownload, atualizacaoAtual, instalarAtualizacao, podeInstalar, verificarAtualizacoes } from './atualizacao';

/** Em desenvolvimento (não empacotado) a interface vem do `ng serve` e o Java do PATH. */
const DEV = !app.isPackaged;
/** Endereço do ng serve; o scripts/dev.js escolhe uma porta livre e informa aqui. */
const URL_DEV = process.env.DEVRUNNER_URL_DEV ?? 'http://localhost:4200';
const TEMPO_LIMITE_MS = 60_000;
const INTERVALO_MS = 300;
const MAX_LINHAS_SAIDA = 40;

const token = randomBytes(32).toString('hex');
let porta = 0;
let backend: ChildProcess | null = null;
let janela: BrowserWindow | null = null;
let saindo = false;
const saidaBackend: string[] = [];

/** Execução em andamento, como devolvida por GET /api/execucoes/rodando. */
interface ExecucaoRodando {
  projetoNome: string;
  rotulo: string;
}

if (!app.requestSingleInstanceLock()) {
  // Uma única instância: duas usariam o mesmo banco SQLite.
  app.quit();
} else {
  app.on('second-instance', () => {
    if (janela) {
      if (janela.isMinimized()) janela.restore();
      janela.focus();
    }
  });
  app.whenReady().then(iniciar);
}

async function iniciar(): Promise<void> {
  Menu.setApplicationMenu(null);
  // O app é sempre escuro, mesmo com o Windows no tema claro (menus e diálogos nativos incluídos).
  nativeTheme.themeSource = 'dark';
  registrarIpc();
  porta = await portaLivre();
  janela = criarJanela();
  await janela.loadFile(caminhoLoading());

  const { java, jar } = caminhosJava();
  if (!fs.existsSync(jar)) {
    mostrarErro(`Backend não encontrado: ${jar}`);
    return;
  }
  iniciarBackend(java, jar);
  try {
    await aguardarBackend();
    await sairDaAbertura(janela);
    if (DEV) {
      await janela.loadURL(URL_DEV);
    } else {
      await janela.loadFile(caminhoFrontend());
      // Só no app empacotado: procura versão nova alguns segundos depois de abrir.
      const w = janela;
      setTimeout(() => void verificarAtualizacoes(w), 5000);
    }
  } catch (e) {
    mostrarErro((e as Error).message);
  }
}

/** Esmaece a tela de abertura antes de carregar a interface (a animação de saída do loading.html). */
async function sairDaAbertura(w: BrowserWindow): Promise<void> {
  try {
    await w.webContents.executeJavaScript("document.documentElement.classList.add('saindo')");
    await new Promise((resolve) => setTimeout(resolve, 180));
  } catch {
    // Sem a animação, a interface carrega do mesmo jeito.
  }
}

function criarJanela(): BrowserWindow {
  const w = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 800,
    minHeight: 500,
    title: 'DevRunner',
    backgroundColor: '#191a1c',
    // Barra de título integrada: o app desenha a faixa (title-bar.component) e o Windows só os botões, no tema.
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#191a1c', symbolColor: '#dfe1e5', height: 34 },
    // No app empacotado o Windows usa o ícone do exe (build/icon.ico, via electron-builder).
    ...(DEV ? { icon: path.join(__dirname, '..', '..', 'build', 'icon.ico') } : {}),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  // Nenhuma janela extra nem navegação para fora da interface.
  w.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  w.webContents.on('will-navigate', (evento, url) => {
    if (!url.startsWith(URL_DEV) && !url.startsWith('file://')) evento.preventDefault();
  });
  if (DEV) {
    w.webContents.on('before-input-event', (_evento, input) => {
      if (input.type === 'keyDown' && input.key === 'F12') w.webContents.toggleDevTools();
    });
  }
  w.on('close', (evento) => {
    if (saindo || !backend) return;
    evento.preventDefault();
    confirmarSaida(w).catch(() => sair(w));
  });
  w.on('closed', () => (janela = null));
  return w;
}

/** Com comandos em execução, pede confirmação, encerra todos e só então fecha a janela. */
/** Pede para encerrar os comandos em execução (se houver) e então executa `aoSair` (padrão: fechar o app). */
async function confirmarSaida(w: BrowserWindow, aoSair: () => void = () => sair(w)): Promise<void> {
  const rodando = await requisitar<ExecucaoRodando[]>('GET', '/api/execucoes/rodando');
  if (rodando.length > 0) {
    const lista = rodando.map((e) => `• ${e.projetoNome} — ${e.rotulo}`).join('\n');
    const r = await dialog.showMessageBox(w, {
      type: 'warning',
      title: 'DevRunner',
      message: 'Há comandos em execução.',
      detail: `${lista}\n\nEncerrar todos e sair?`,
      buttons: ['Encerrar e sair', 'Cancelar'],
      defaultId: 1,
      cancelId: 1,
      noLink: true,
    });
    if (r.response !== 0) return;
    await requisitar('POST', '/api/execucoes/parar-todas');
  }
  aoSair();
}

function sair(w: BrowserWindow): void {
  saindo = true;
  w.close();
}

/** Chamada ao backend com o token; devolve o JSON da resposta (ou undefined se vazia). */
function requisitar<T = unknown>(metodo: 'GET' | 'POST', caminho: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { host: '127.0.0.1', port: porta, path: caminho, method: metodo, headers: { 'X-DevRunner-Token': token }, timeout: 5000 },
      (res) => {
        let corpo = '';
        res.setEncoding('utf8');
        res.on('data', (parte) => (corpo += parte));
        res.on('end', () => {
          if (!res.statusCode || res.statusCode >= 300) return reject(new Error(`HTTP ${res.statusCode}`));
          try {
            resolve((corpo ? JSON.parse(corpo) : undefined) as T);
          } catch (e) {
            reject(e);
          }
        });
      },
    );
    req.on('timeout', () => req.destroy(new Error('Tempo esgotado')));
    req.on('error', reject);
    req.end();
  });
}

function registrarIpc(): void {
  ipcMain.on('devrunner:config', (evento) => {
    evento.returnValue = { porta, token, versao: app.getVersion() };
  });
  ipcMain.handle('devrunner:atualizacao-atual', () => atualizacaoAtual());
  ipcMain.handle('devrunner:verificar-atualizacoes', async () => {
    if (janela && !DEV) await verificarAtualizacoes(janela);
    return atualizacaoAtual();
  });
  ipcMain.handle('devrunner:abrir-link-sobre', (_evento, destino: unknown) => {
    const repositorio = 'https://github.com/waraujodev/devrunner';
    switch (destino) {
      case 'repositorio': return shell.openExternal(repositorio);
      case 'guia': return shell.openExternal(repositorio + '#uso');
      case 'versoes': return shell.openExternal(repositorio + '/releases');
      default: throw new Error('Destino desconhecido');
    }
  });
  ipcMain.handle('devrunner:abrir-download', () => abrirDownload());
  ipcMain.handle('devrunner:instalar-atualizacao', async () => {
    if (!janela || !podeInstalar()) return;
    const w = janela;
    // Mesmo fluxo de fechar o app: confirma comandos rodando, encerra o backend e instala.
    await confirmarSaida(w, () => {
      saindo = true;
      encerrarBackend();
      instalarAtualizacao();
    });
  });
  ipcMain.handle('devrunner:selecionar-pasta', async () => {
    if (!janela) return null;
    const r = await dialog.showOpenDialog(janela, { properties: ['openDirectory'] });
    return r.canceled || r.filePaths.length === 0 ? null : r.filePaths[0];
  });
  // Backup: o main lê/grava o arquivo; o renderer só envia e recebe o texto.
  ipcMain.handle('devrunner:salvar-backup', async (_evento, nome: string, conteudo: string) => {
    if (!janela) return false;
    const r = await dialog.showSaveDialog(janela, {
      title: 'Salvar backup',
      defaultPath: path.basename(String(nome)),
      filters: [{ name: 'Backup do DevRunner', extensions: ['json'] }],
    });
    if (r.canceled || !r.filePath) return false;
    await fs.promises.writeFile(r.filePath, String(conteudo), 'utf8');
    return true;
  });
  ipcMain.handle('devrunner:abrir-backup', async () => {
    if (!janela) return null;
    const r = await dialog.showOpenDialog(janela, {
      title: 'Restaurar backup',
      properties: ['openFile'],
      filters: [{ name: 'Backup do DevRunner', extensions: ['json'] }],
    });
    if (r.canceled || r.filePaths.length === 0) return null;
    return fs.promises.readFile(r.filePaths[0], 'utf8');
  });
  ipcMain.handle('devrunner:selecionar-arquivo-xml', async () => {
    if (!janela) return null;
    const r = await dialog.showOpenDialog(janela, {
      properties: ['openFile'],
      filters: [{ name: 'XML', extensions: ['xml'] }],
    });
    return r.canceled || r.filePaths.length === 0 ? null : r.filePaths[0];
  });
}

function caminhoLoading(): string {
  return path.join(__dirname, '..', 'loading.html');
}

function caminhoFrontend(): string {
  return path.join(app.getAppPath(), 'frontend', 'dist', 'frontend', 'browser', 'index.html');
}

/** Em dev usa o java do PATH e o jar do build local; empacotado usa o JRE e o jar dos recursos. */
function caminhosJava(): { java: string; jar: string } {
  if (DEV) {
    return { java: 'java', jar: path.join(app.getAppPath(), 'backend', 'target', 'devrunner-backend.jar') };
  }
  return {
    java: path.join(process.resourcesPath, 'jre', 'bin', 'java.exe'),
    jar: path.join(process.resourcesPath, 'backend', 'devrunner-backend.jar'),
  };
}

function portaLivre(): Promise<number> {
  return new Promise((resolve, reject) => {
    const servidor = net.createServer();
    servidor.unref();
    servidor.on('error', reject);
    servidor.listen(0, '127.0.0.1', () => {
      const endereco = servidor.address();
      const p = typeof endereco === 'object' && endereco ? endereco.port : 0;
      servidor.close(() => resolve(p));
    });
  });
}

function iniciarBackend(java: string, jar: string): void {
  backend = spawn(java, ['-Dfile.encoding=UTF-8', '-jar', jar, `--server.port=${porta}`], {
    env: { ...process.env, DEVRUNNER_TOKEN: token },
    windowsHide: true,
  });
  const guardar = (dados: Buffer) => {
    saidaBackend.push(...dados.toString('utf8').split(/\r?\n/).filter((l) => l.trim() !== ''));
    if (saidaBackend.length > MAX_LINHAS_SAIDA) saidaBackend.splice(0, saidaBackend.length - MAX_LINHAS_SAIDA);
  };
  backend.stdout?.on('data', guardar);
  backend.stderr?.on('data', guardar);
  backend.on('error', (e) => saidaBackend.push(`Falha ao iniciar o Java: ${e.message}`));
  backend.on('exit', () => (backend = null));
}

async function aguardarBackend(): Promise<void> {
  const limite = Date.now() + TEMPO_LIMITE_MS;
  while (Date.now() < limite) {
    if (!backend) throw new Error('O backend terminou durante a inicialização.');
    if (await statusOk()) return;
    await new Promise((r) => setTimeout(r, INTERVALO_MS));
  }
  throw new Error(`O backend não respondeu em ${TEMPO_LIMITE_MS / 1000} segundos.`);
}

function statusOk(): Promise<boolean> {
  return new Promise((resolve) => {
    const req = http.get(
      { host: '127.0.0.1', port: porta, path: '/api/status', headers: { 'X-DevRunner-Token': token }, timeout: 1000 },
      (res) => {
        res.resume();
        resolve(res.statusCode === 200);
      },
    );
    req.on('timeout', () => req.destroy());
    req.on('error', () => resolve(false));
  });
}

function mostrarErro(mensagem: string): void {
  if (!janela) return;
  janela.loadFile(caminhoLoading(), {
    query: { erro: mensagem, detalhes: saidaBackend.join('\n') },
  });
}

/** Encerra o backend e todos os processos filhos dele. */
function encerrarBackend(): void {
  if (backend?.pid) {
    spawnSync('taskkill', ['/PID', String(backend.pid), '/T', '/F'], { windowsHide: true });
    backend = null;
  }
}

app.on('window-all-closed', () => app.quit());
app.on('will-quit', encerrarBackend);
