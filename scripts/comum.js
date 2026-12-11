// Funções compartilhadas pelos scripts de publicação (publicar.js e republicar.js).
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const RAIZ = path.resolve(__dirname, '..');
/** Token do GitHub (uma linha). Está no .gitignore: nunca vai para o repositório. */
const ARQUIVO_TOKEN = path.join(RAIZ, '.github-token');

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

/** "dono/repo" a partir do remote origin (https ou ssh). */
function repositorio() {
  const remoto = git(['remote', 'get-url', 'origin']);
  const m = remoto.match(/github\.com[:/](.+?)(\.git)?$/);
  if (!m) {
    throw new Error(`O remote origin não é do GitHub: ${remoto}`);
  }
  return m[1];
}

function urlRepositorio() {
  return `https://github.com/${repositorio()}`;
}

function abrirNoNavegador(url) {
  spawnSync('cmd', ['/c', 'start', '', url], { stdio: 'ignore' });
}

/** Para com uma mensagem clara (sem pilha de erro). */
function parar(mensagem) {
  console.error(`\n${mensagem}`);
  process.exit(1);
}

/** Gera os executáveis (npm run dist) mostrando a saída; true se deu certo. */
function gerarExecutaveis() {
  console.log('\nGerando os executáveis (alguns minutos)...\n');
  const r = spawnSync('npm', ['run', 'dist'], { cwd: RAIZ, stdio: 'inherit', shell: true });
  return r.status === 0;
}

/** Os 4 arquivos da release da versão, já gerados em release\. */
function arquivosDaRelease(versao) {
  const pasta = path.join(RAIZ, 'release');
  const nomes = [
    `DevRunner-${versao}-setup.exe`,
    `DevRunner-${versao}-portable.exe`,
    `DevRunner-${versao}-setup.exe.blockmap`,
    'latest.yml',
  ];
  const arquivos = nomes.map((nome) => path.join(pasta, nome));
  const faltando = arquivos.filter((arquivo) => !fs.existsSync(arquivo));
  if (faltando.length) {
    throw new Error(`Arquivos não encontrados em release\\:\n- ${faltando.map((a) => path.basename(a)).join('\n- ')}`);
  }
  return arquivos;
}

// ---- GitHub ----

/** Lê o token do arquivo; na primeira vez explica como criar, pede e grava. */
async function lerToken() {
  if (fs.existsSync(ARQUIVO_TOKEN)) {
    const token = fs.readFileSync(ARQUIVO_TOKEN, 'utf8').trim();
    if (token) {
      return token;
    }
  }
  console.log('\nPara enviar a release é preciso um token do GitHub (só na primeira vez):');
  console.log('  1. GitHub > Settings > Developer settings > Personal access tokens > Fine-grained tokens > Generate new token');
  console.log(`  2. Repository access: Only select repositories > ${repositorio()}`);
  console.log('  3. Permissions > Repository permissions > Contents: Read and write');
  console.log('  4. Gere e copie o token.\n');
  abrirNoNavegador('https://github.com/settings/personal-access-tokens/new');
  const token = await perguntar('Cole o token aqui: ');
  if (!token) {
    parar('Sem token não dá para enviar a release. Nada foi feito.');
  }
  fs.writeFileSync(ARQUIVO_TOKEN, `${token}\n`);
  console.log('Token salvo em .github-token (fora do git).');
  return token;
}

/** Chamada à API REST do GitHub; lança erro com a mensagem da API. */
async function apiGithub(token, metodo, caminho, corpo) {
  const resposta = await fetch(`https://api.github.com/repos/${repositorio()}${caminho}`, {
    method: metodo,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(corpo ? { 'Content-Type': 'application/json' } : {}),
    },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  if (resposta.status === 404 && metodo === 'GET') {
    return null;
  }
  if (!resposta.ok) {
    const texto = await resposta.text();
    throw new Error(`GitHub respondeu ${resposta.status} em ${metodo} ${caminho}: ${texto}`);
  }
  return resposta.status === 204 ? null : resposta.json();
}

/** Apaga a release da tag, se existir (a tag não é apagada aqui). */
async function apagarRelease(token, tag) {
  const release = await apiGithub(token, 'GET', `/releases/tags/${tag}`);
  if (release) {
    await apiGithub(token, 'DELETE', `/releases/${release.id}`);
    console.log(`Release ${tag} apagada.`);
  }
}

/** Cria a release da tag (já enviada) com notas geradas e envia os arquivos. Devolve a URL da release. */
async function publicarRelease(token, tag, arquivos) {
  console.log(`\nCriando a release ${tag}...`);
  const release = await apiGithub(token, 'POST', '/releases', {
    tag_name: tag,
    name: tag,
    generate_release_notes: true,
  });
  for (const arquivo of arquivos) {
    const nome = path.basename(arquivo);
    const tamanho = (fs.statSync(arquivo).size / 1024 / 1024).toFixed(1);
    process.stdout.write(`Enviando ${nome} (${tamanho} MB)... `);
    const corpo = await fs.openAsBlob(arquivo);
    const url = `https://uploads.github.com/repos/${repositorio()}/releases/${release.id}/assets?name=${encodeURIComponent(nome)}`;
    const resposta = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/octet-stream',
      },
      body: corpo,
    });
    if (!resposta.ok) {
      throw new Error(`Falha ao enviar ${nome}: ${resposta.status} ${await resposta.text()}`);
    }
    console.log('ok');
  }
  return release.html_url;
}

module.exports = {
  RAIZ, git, perguntar, confirmar, versaoAtual, urlRepositorio, abrirNoNavegador, parar,
  gerarExecutaveis, arquivosDaRelease, lerToken, apagarRelease, publicarRelease,
};
