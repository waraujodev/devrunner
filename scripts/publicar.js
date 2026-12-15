// Publica uma nova versão: gera os executáveis nesta máquina e, se o build der certo, faz o commit da versão,
// cria e envia a tag vX.Y.Z e cria a release no GitHub com o instalador, o portable, latest.yml e .blockmap.
const fs = require('fs');
const path = require('path');
const {
  RAIZ, git, perguntar, confirmar, versaoAtual, abrirNoNavegador, parar,
  gerarExecutaveis, arquivosDaRelease, lerToken, publicarRelease, gerarNotas, revisarNotas,
} = require('./comum');

/** Próxima versão conforme o tipo de mudança (SemVer). */
function proxima(versao, tipo) {
  const [maior, menor, correcao] = versao.split('-')[0].split('.').map((n) => Number.parseInt(n, 10) || 0);
  if (tipo === '1') return `${maior}.${menor}.${correcao + 1}`;
  if (tipo === '2') return `${maior}.${menor + 1}.0`;
  return `${maior + 1}.0.0`;
}

/** Compara versões X.Y.Z: negativo se a < b, 0 se iguais, positivo se a > b. */
function comparar(a, b) {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    if (pa[i] !== pb[i]) return pa[i] - pb[i];
  }
  return 0;
}

function gravarVersao(versao) {
  const pacote = path.join(RAIZ, 'package.json');
  const texto = fs.readFileSync(pacote, 'utf8').replace(/("version":\s*")[^"]+(")/, `$1${versao}$2`);
  fs.writeFileSync(pacote, texto);

  // Só o <version> do projeto (logo após o artifactId do backend), não o do parent do Spring Boot.
  const pom = path.join(RAIZ, 'backend', 'pom.xml');
  const xml = fs.readFileSync(pom, 'utf8');
  const novo = xml.replace(/(<artifactId>devrunner-backend<\/artifactId>\s*<version>)[^<]+(<\/version>)/, `$1${versao}$2`);
  if (novo === xml) {
    throw new Error('Não encontrei a versão do projeto no backend/pom.xml.');
  }
  fs.writeFileSync(pom, novo);
}

async function main() {
  console.log('== Publicar nova versão do DevRunner ==\n');

  if (git(['rev-parse', '--abbrev-ref', 'HEAD']) !== 'main') {
    parar('Troque para a branch main (com o trabalho já mesclado) antes de publicar.');
  }
  if (git(['status', '--porcelain'])) {
    parar('Há alterações não commitadas. Faça o commit (ou descarte) antes de publicar.');
  }
  console.log('Conferindo o GitHub...');
  git(['fetch', '--tags', 'origin']);
  if (git(['rev-parse', 'HEAD']) !== git(['rev-parse', 'origin/main'])) {
    parar('A main local está diferente da do GitHub. Atualize (pull) ou envie (push) antes de publicar.');
  }

  const atual = versaoAtual();
  const ultimaTag = git(['tag', '--sort=-v:refname']).split('\n').find((t) => /^v\d+\.\d+\.\d+$/.test(t)) || '';
  const ultima = ultimaTag.replace(/^v/, '');
  const atualPublicada = !!git(['tag', '--list', `v${atual}`]);
  console.log(`\nVersão atual: ${atual}    Última publicada: ${ultimaTag || '(nenhuma)'}\n`);
  if (!atualPublicada) {
    console.log(`  [0] Publicar a versão atual     -> ${atual}`);
  }
  console.log(`  [1] Correção de bug             -> ${proxima(atual, '1')}`);
  console.log(`  [2] Funcionalidade nova         -> ${proxima(atual, '2')}`);
  console.log(`  [3] Mudança grande/incompatível -> ${proxima(atual, '3')}`);
  console.log('  [4] Digitar a versão\n');
  const opcoes = atualPublicada ? ['1', '2', '3', '4'] : ['0', '1', '2', '3', '4'];
  const tipo = await perguntar(`Opção (${opcoes.join(', ')}): `);
  if (!opcoes.includes(tipo)) {
    parar('Opção inválida. Nada foi feito.');
  }

  let versao;
  if (tipo === '0') {
    versao = atual;
  } else if (tipo === '4') {
    versao = (await perguntar('Nova versão (X.Y.Z): ')).replace(/^v/, '');
    if (!/^\d+\.\d+\.\d+$/.test(versao)) {
      parar('Versão inválida (use o formato X.Y.Z, ex.: 2.1.0). Nada foi feito.');
    }
  } else {
    versao = proxima(atual, tipo);
  }
  const tag = `v${versao}`;
  if (git(['tag', '--list', tag])) {
    parar(`A versão ${versao} já foi publicada. Para refazê-la, use o republicar.bat.`);
  }
  if (ultima && comparar(versao, ultima) <= 0) {
    parar(`A nova versão precisa ser maior que a última publicada (${ultima}). Nada foi feito.`);
  }
  const token = await lerToken();
  const rascunho = gerarNotas(tag, ultimaTag);
  console.log('\n' + rascunho);
  const notas = await revisarNotas(rascunho);

  if (!(await confirmar(`\nGerar e publicar a versão ${versao}?`))) {
    parar('Cancelado. Nada foi feito.');
  }

  // Gera primeiro: se o build falhar, nada vai para o GitHub e a versão gravada é desfeita.
  if (versao !== atual) {
    gravarVersao(versao);
  }
  if (!gerarExecutaveis()) {
    if (versao !== atual) {
      git(['checkout', '--', 'package.json', 'backend/pom.xml']);
    }
    parar('O build falhou (veja a saída acima). Nada foi enviado ao GitHub.');
  }
  const arquivos = arquivosDaRelease(versao);

  // A versão atual já está nos arquivos: só cria a tag. Nas demais, faz o commit da versão.
  if (versao !== atual) {
    git(['add', 'package.json', 'backend/pom.xml']);
    git(['commit', '-m', `Versão ${versao}`]);
  }
  git(['tag', tag]);
  console.log('\nEnviando o código e a tag para o GitHub...');
  git(['push', 'origin', 'main']);
  git(['push', 'origin', tag]);

  const url = await publicarRelease(token, tag, arquivos, notas);
  console.log(`\nPronto! A versão ${versao} foi publicada: ${url}`);
  abrirNoNavegador(url);
}

main().catch((erro) => parar(`Erro: ${erro.message}`));
