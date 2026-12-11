// Funções compartilhadas pelos scripts de publicação (publicar.js e republicar.js).
const { execSync, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const RAIZ = path.resolve(__dirname, '..');

/** Roda um comando git e devolve a saída (lança erro com a mensagem do git se falhar). */
function git(args) {
  const r = spawnSync('git', args, { cwd: RAIZ, encoding: 'utf8' });
  if (r.status !== 0) {
    throw new Error(`git ${args.join(' ')} falhou:\n${(r.stderr || r.stdout || '').trim()}`);
  }
  return (r.stdout || '').trim();
}

/** Pergunta no console e devolve a resposta (sem espaços nas pontas). */
function perguntar(texto) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => rl.question(texto, (resposta) => { rl.close(); resolve(resposta.trim()); }));
}

async function confirmar(texto) {
  const resposta = (await perguntar(`${texto} (s/n) `)).toLowerCase();
  return resposta === 's' || resposta === 'sim';
}

function versaoAtual() {
  return JSON.parse(fs.readFileSync(path.join(RAIZ, 'package.json'), 'utf8')).version;
}

/** https://github.com/dono/repo a partir do remote origin (https ou ssh). */
function urlRepositorio() {
  const remoto = git(['remote', 'get-url', 'origin']);
  const m = remoto.match(/github\.com[:/](.+?)(\.git)?$/);
  if (!m) {
    throw new Error(`O remote origin não é do GitHub: ${remoto}`);
  }
  return `https://github.com/${m[1]}`;
}

function abrirNoNavegador(url) {
  spawnSync('cmd', ['/c', 'start', '', url], { stdio: 'ignore' });
}

/** true se o comando existe no PATH. */
function existe(comando) {
  try {
    execSync(`where ${comando}`, { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

/** Para com uma mensagem clara (sem pilha de erro). */
function parar(mensagem) {
  console.error(`\n${mensagem}`);
  process.exit(1);
}

module.exports = { RAIZ, git, perguntar, confirmar, versaoAtual, urlRepositorio, abrirNoNavegador, existe, parar };
