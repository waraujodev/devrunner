// Refaz a publicação de uma versão cujo build falhou: apaga a release e a tag e envia a tag de novo
// no commit atual da main (depois de corrigir e enviar a correção).
const { spawnSync } = require('child_process');
const { git, perguntar, confirmar, versaoAtual, urlRepositorio, abrirNoNavegador, existe, parar } = require('./comum');

async function main() {
  console.log('== Republicar uma versão do DevRunner ==\n');

  if (git(['rev-parse', '--abbrev-ref', 'HEAD']) !== 'main') {
    parar('Troque para a branch main antes de republicar.');
  }
  if (git(['status', '--porcelain'])) {
    parar('Há alterações não commitadas. Faça o commit da correção antes de republicar.');
  }
  git(['fetch', '--tags', 'origin']);
  if (git(['rev-parse', 'HEAD']) !== git(['rev-parse', 'origin/main'])) {
    parar('A main local está diferente da do GitHub. Envie (push) a correção antes de republicar.');
  }

  const padrao = versaoAtual();
  const versao = ((await perguntar(`Versão a republicar [${padrao}]: `)) || padrao).replace(/^v/, '');
  if (!/^\d+\.\d+\.\d+$/.test(versao)) {
    parar('Versão inválida (use o formato X.Y.Z). Nada foi feito.');
  }
  const tag = `v${versao}`;
  if (!(await confirmar(`Apagar a release e a tag ${tag} e publicar de novo no commit atual?`))) {
    parar('Cancelado. Nada foi feito.');
  }

  const repositorio = urlRepositorio();
  if (existe('gh')) {
    const r = spawnSync('gh', ['release', 'delete', tag, '--yes'], { encoding: 'utf8' });
    console.log(r.status === 0 ? `Release ${tag} apagada.` : `Release ${tag} não encontrada (seguindo).`);
  } else {
    console.log(`\nO GitHub CLI (gh) não está instalado. Apague a release ${tag} na página que vai abrir, se ela existir.`);
    abrirNoNavegador(`${repositorio}/releases`);
    await perguntar('Depois de apagar (ou se ela não existir), tecle Enter para continuar...');
  }

  if (git(['tag', '--list', tag])) {
    git(['tag', '-d', tag]);
  }
  spawnSync('git', ['push', 'origin', `:refs/tags/${tag}`], { stdio: 'ignore' });
  git(['tag', tag]);
  git(['push', 'origin', tag]);

  console.log(`\nPronto! A tag ${tag} foi enviada de novo. Acompanhe o build em ${repositorio}/actions`);
  abrirNoNavegador(`${repositorio}/actions`);
}

main().catch((erro) => parar(`Erro: ${erro.message}`));
