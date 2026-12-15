// Funções compartilhadas pelos scripts de publicação (publicar.js e republicar.js).
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');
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
  const r = spawnSync('npm run dist', { cwd: RAIZ, stdio: 'inherit', shell: true });
  return r.status === 0;
}

function nomesDaRelease(versao) {
  return [
    `DevRunner-${versao}-setup.exe`,
    `DevRunner-${versao}-portable.exe`,
    `DevRunner-${versao}-setup.exe.blockmap`,
    'latest.yml',
  ];
}

/** true se os 4 arquivos da versão já estão em release\ (ex.: o build deu certo e só o envio falhou). */
function executaveisProntos(versao) {
  return nomesDaRelease(versao).every((nome) => fs.existsSync(path.join(RAIZ, 'release', nome)));
}

/** Os 4 arquivos da release da versão, já gerados em release\. */
function arquivosDaRelease(versao) {
  const pasta = path.join(RAIZ, 'release');
  const arquivos = nomesDaRelease(versao).map((nome) => path.join(pasta, nome));
  const faltando = arquivos.filter((arquivo) => !fs.existsSync(arquivo));
  if (faltando.length) {
    throw new Error(`Arquivos não encontrados em release\\:\n- ${faltando.map((a) => path.basename(a)).join('\n- ')}`);
  }
  return arquivos;
}

// ---- GitHub ----

/**
 * Lê o token do arquivo e confere se ele tem acesso de escrita ao repositório; se não houver token ou ele
 * não servir, explica como criar, pede outro e grava. Só devolve um token válido.
 */
async function lerToken() {
  let token = fs.existsSync(ARQUIVO_TOKEN) ? fs.readFileSync(ARQUIVO_TOKEN, 'utf8').trim() : '';
  while (true) {
    if (!token) {
      token = await pedirToken();
    }
    const problema = await problemaDoToken(token);
    if (!problema) {
      return token;
    }
    console.log(`\nO token salvo não serve: ${problema}`);
    if (!(await confirmar('Quer colar outro token agora?'))) {
      parar('Sem um token válido não dá para enviar a release. Nada foi feito.');
    }
    token = '';
  }
}

/** Motivo de o token não servir para publicar, ou null se estiver tudo certo. */
async function problemaDoToken(token) {
  let resposta;
  try {
    resposta = await fetch(`https://api.github.com/repos/${repositorio()}`, { headers: cabecalhos(token) });
  } catch (erro) {
    parar(`Não foi possível falar com o GitHub (sem internet?): ${erro.message}`);
  }
  if (resposta.status === 401) {
    return 'ele é inválido ou expirou.';
  }
  if (resposta.status === 404 || resposta.status === 403) {
    return `ele não tem acesso ao repositório ${repositorio()} (no token, selecione esse repositório).`;
  }
  if (!resposta.ok) {
    return `o GitHub respondeu ${resposta.status}.`;
  }
  const dados = await resposta.json();
  if (!dados.permissions?.push) {
    return 'ele não tem permissão de escrita (em Permissions > Contents, escolha "Read and write").';
  }
  return null;
}

async function pedirToken() {
  console.log('\nPara enviar a release é preciso um token do GitHub:');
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

function cabecalhos(token) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
}

/** Explica em português os erros mais comuns da API. */
function erroDaApi(status, acao, texto) {
  const motivo = {
    401: 'o token é inválido ou expirou',
    403: 'o token não tem permissão (Contents: Read and write)',
    404: 'o token não tem acesso a este repositório, ou o item não existe',
    422: 'o GitHub recusou os dados (ex.: release com essa tag já existe)',
  }[status];
  return new Error(`Falha ao ${acao}: ${motivo ?? `GitHub respondeu ${status}`}.\nDetalhe: ${texto}`);
}

const TENTATIVAS = 3;

/**
 * fetch que tenta de novo em falha de rede (ex.: conexão que ficou parada durante o build e foi fechada
 * pelo GitHub). Antes de cada nova tentativa roda `antesDeRepetir`, que pode devolver um resultado já
 * existente (para não duplicar o que a tentativa anterior talvez tenha criado). Erros HTTP não repetem.
 */
async function comRepeticao(descricao, chamada, antesDeRepetir) {
  for (let tentativa = 1; ; tentativa++) {
    try {
      return await chamada();
    } catch (erro) {
      const rede = erro instanceof TypeError && /fetch failed/i.test(erro.message);
      if (!rede) {
        throw erro;
      }
      const causa = erro.cause?.code || erro.cause?.message || 'sem detalhe';
      if (tentativa >= TENTATIVAS) {
        throw new Error(`Falha de rede ao ${descricao} (${causa}), mesmo após ${TENTATIVAS} tentativas. `
          + 'Confira a internet (ou proxy/antivírus que bloqueie o Node) e rode o republicar.bat.');
      }
      console.log(`\n  falha de rede ao ${descricao} (${causa}); tentando de novo...`);
      await new Promise((resolve) => setTimeout(resolve, 2000 * tentativa));
      const existente = antesDeRepetir ? await antesDeRepetir() : undefined;
      if (existente !== undefined && existente !== null) {
        return existente;
      }
    }
  }
}

/** Chamada à API REST do GitHub (com repetição em falha de rede); lança erro com a mensagem da API. */
async function apiGithub(token, metodo, caminho, corpo, antesDeRepetir) {
  return comRepeticao(`${metodo} ${caminho}`, async () => {
    const resposta = await fetch(`https://api.github.com/repos/${repositorio()}${caminho}`, {
      method: metodo,
      headers: { ...cabecalhos(token), ...(corpo ? { 'Content-Type': 'application/json' } : {}) },
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
    if (resposta.status === 404 && metodo === 'GET') {
      return null;
    }
    if (!resposta.ok) {
      throw erroDaApi(resposta.status, `${metodo} ${caminho}`, await resposta.text());
    }
    return resposta.status === 204 ? null : resposta.json();
  }, antesDeRepetir);
}

function gerarNotas(tag, anterior) {
  const intervalo = anterior ? anterior + '..HEAD' : 'HEAD';
  const itens = git(['log', '--no-merges', '--format=%s', intervalo])
    .split('\n').filter((titulo) => titulo && !/^Vers\u00e3o \d+\.\d+\.\d+$/.test(titulo))
    .map((titulo) => '- ' + titulo);
  const comparacao = anterior
    ? '\n\n[Ver todas as altera\u00e7\u00f5es](https://github.com/' + repositorio() + '/compare/' + anterior + '...' + tag + ')'
    : '';
  return '## Novidades\n\n' + (itens.join('\n') || 'Sem altera\u00e7\u00f5es listadas.') + comparacao;
}

async function revisarNotas(notas) {
  if (!(await confirmar('Editar as notas no Bloco de Notas?'))) {
    return notas;
  }
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'devrunner-notas-'));
  const arquivo = path.join(pasta, 'notas.md');
  try {
    fs.writeFileSync(arquivo, notas + '\n', 'utf8');
    const editor = spawnSync('notepad.exe', [arquivo], { stdio: 'ignore' });
    if (editor.error || editor.status !== 0) {
      throw new Error('Falha ao abrir o Bloco de Notas.');
    }
    await perguntar('Salve o arquivo no Bloco de Notas e pressione Enter para continuar. ');
    return fs.readFileSync(arquivo, 'utf8').trim() || notas;
  } finally {
    fs.unlinkSync(arquivo);
    fs.rmdirSync(pasta);
  }
}

function buscarRelease(token, tag) {
  return apiGithub(token, 'GET', '/releases/tags/' + tag);
}

/** Apaga a release da tag, se existir (a tag não é apagada aqui). */
async function apagarRelease(token, tag, release) {
  if (release) {
    await apiGithub(token, 'DELETE', `/releases/${release.id}`);
    console.log(`Release ${tag} apagada.`);
  }
}

/** Cria a release da tag (já enviada) com notas geradas e envia os arquivos. Devolve a URL da release. */
async function publicarRelease(token, tag, arquivos, notas) {
  console.log(`\nCriando a release ${tag}...`);
  // Se a tentativa anterior chegou a criar a release, reaproveita em vez de criar outra.
  const buscarExistente = () => apiGithub(token, 'GET', `/releases/tags/${tag}`);
  const release = await apiGithub(token, 'POST', '/releases', {
    tag_name: tag,
    name: tag,
    body: notas,
  }, buscarExistente);

  for (const arquivo of arquivos) {
    const nome = path.basename(arquivo);
    const tamanho = (fs.statSync(arquivo).size / 1024 / 1024).toFixed(1);
    process.stdout.write(`Enviando ${nome} (${tamanho} MB)... `);
    const url = `https://uploads.github.com/repos/${repositorio()}/releases/${release.id}/assets?name=${encodeURIComponent(nome)}`;
    // Antes de repetir, remove um envio parcial com o mesmo nome (senão o GitHub recusa o nome repetido).
    const limparParcial = async () => {
      const anexos = (await apiGithub(token, 'GET', `/releases/${release.id}/assets`)) ?? [];
      const parcial = anexos.find((anexo) => anexo.name === nome);
      if (parcial) {
        await apiGithub(token, 'DELETE', `/releases/assets/${parcial.id}`);
      }
      return null;
    };
    await comRepeticao(`enviar ${nome}`, async () => {
      const resposta = await fetch(url, {
        method: 'POST',
        headers: { ...cabecalhos(token), 'Content-Type': 'application/octet-stream' },
        body: await fs.openAsBlob(arquivo),
      });
      if (!resposta.ok) {
        throw erroDaApi(resposta.status, `enviar ${nome}`, await resposta.text());
      }
    }, limparParcial);
    console.log('ok');
  }
  return release.html_url;
}

module.exports = {
  RAIZ, git, perguntar, confirmar, versaoAtual, urlRepositorio, abrirNoNavegador, parar,
  gerarExecutaveis, executaveisProntos, arquivosDaRelease, lerToken, apagarRelease, publicarRelease, buscarRelease, gerarNotas, revisarNotas,
};
