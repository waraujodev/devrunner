// Publica uma nova versão: atualiza a versão nos arquivos, faz o commit, cria a tag vX.Y.Z e envia ao GitHub.
// O GitHub Actions (.github/workflows/release.yml) gera os executáveis e cria a release a partir da tag.
const fs = require('fs');
const path = require('path');
const { RAIZ, git, perguntar, confirmar, versaoAtual, urlRepositorio, abrirNoNavegador, parar } = require('./comum');

/** Próxima versão conforme o tipo de mudança (SemVer). */
function proxima(versao, tipo) {
  const [maior, menor, correcao] = versao.split('-')[0].split('.').map((n) => Number.parseInt(n, 10) || 0);
  if (tipo === '1') return `${maior}.${menor}.${correcao + 1}`;
  if (tipo === '2') return `${maior}.${menor + 1}.0`;
  return `${maior + 1}.0.0`;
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
  const ultimaTag = git(['tag', '--sort=-v:refname']).split('\n')[0] || '(nenhuma)';
  console.log(`\nVersão atual: ${atual}    Última publicada: ${ultimaTag}\n`);
  console.log(`  [1] Correção de bug             -> ${proxima(atual, '1')}`);
  console.log(`  [2] Funcionalidade nova         -> ${proxima(atual, '2')}`);
  console.log(`  [3] Mudança grande/incompatível -> ${proxima(atual, '3')}\n`);
  const tipo = await perguntar('Tipo da mudança (1, 2 ou 3): ');
  if (!['1', '2', '3'].includes(tipo)) {
    parar('Opção inválida. Nada foi feito.');
  }
  const versao = proxima(atual, tipo);
  const tag = `v${versao}`;
  if (git(['tag', '--list', tag])) {
    parar(`A tag ${tag} já existe. Para refazer essa versão, use o republicar.bat.`);
  }
  if (!(await confirmar(`\nPublicar a versão ${versao}?`))) {
    parar('Cancelado. Nada foi feito.');
  }

  gravarVersao(versao);
  git(['add', 'package.json', 'backend/pom.xml']);
  git(['commit', '-m', `Versão ${versao}`]);
  git(['tag', tag]);
  console.log('\nEnviando para o GitHub...');
  git(['push', 'origin', 'main']);
  git(['push', 'origin', tag]);

  const repositorio = urlRepositorio();
  console.log(`\nPronto! A versão ${versao} foi enviada.`);
  console.log(`O GitHub está gerando os executáveis (alguns minutos): ${repositorio}/actions`);
  console.log(`Ao terminar, ela aparece em ${repositorio}/releases`);
  abrirNoNavegador(`${repositorio}/actions`);
}

main().catch((erro) => parar(`Erro: ${erro.message}`));
