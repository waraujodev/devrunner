// Refaz uma versão: gera os executáveis de novo nesta máquina, apaga a release e a tag antigas no GitHub
// e publica outra vez, com a tag no commit atual da main (use depois de corrigir e enviar a correção).
const { spawnSync } = require('child_process');
const {
  git, perguntar, confirmar, versaoAtual, abrirNoNavegador, parar,
  gerarExecutaveis, executaveisProntos, arquivosDaRelease, lerToken, apagarRelease, publicarRelease, buscarRelease, gerarNotas, revisarNotas,
} = require('./comum');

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

  // A versão gerada é a do package.json (ela entra no nome dos arquivos e no app).
  const versao = versaoAtual();
  const tag = `v${versao}`;
  console.log(`Versão do package.json: ${versao}`);
  const token = await lerToken();
  if (!(await confirmar(`Republicar a ${tag} (apaga a release e a tag atuais no GitHub)?`))) {
    parar('Cancelado. Nada foi feito.');
  }

  const release = await buscarRelease(token, tag);
  const anterior = git(['tag', '--sort=-v:refname', '--merged', 'HEAD'])
    .split('\n').find((item) => item !== tag && /^v\d+\.\d+\.\d+$/.test(item));
  const notas = release ? (release.body ?? '') : await revisarNotas(gerarNotas(tag, anterior));

  // Se só o envio falhou da última vez, os executáveis já estão prontos: não precisa gerar de novo.
  const reaproveitar = executaveisProntos(versao)
    && (await confirmar(`Os executáveis da ${versao} já estão em release\\. Usar esses (sem gerar de novo)?`));
  if (!reaproveitar && !gerarExecutaveis()) {
    parar('O build falhou (veja a saída acima). Nada foi alterado no GitHub.');
  }
  const arquivos = arquivosDaRelease(versao);

  await apagarRelease(token, tag, release);
  if (git(['tag', '--list', tag])) {
    git(['tag', '-d', tag]);
  }
  spawnSync('git', ['push', 'origin', `:refs/tags/${tag}`], { stdio: 'ignore' });
  git(['tag', tag]);
  git(['push', 'origin', tag]);

  const url = await publicarRelease(token, tag, arquivos, notas);
  console.log(`\nPronto! A versão ${versao} foi republicada: ${url}`);
  abrirNoNavegador(url);
}

main().catch((erro) => parar(`Erro: ${erro.message}`));
