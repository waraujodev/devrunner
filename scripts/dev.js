// Sobe o modo dev (ng serve + Electron) numa porta livre escolhida pelo sistema, para não ocupar a 4200.
// Chamado pelo "npm run dev", depois da compilação do Electron e do backend.
const net = require('net');
const path = require('path');
const { spawn } = require('child_process');

/** Porta livre: o sistema escolhe uma porta não usada ao escutar na porta 0. */
function portaLivre() {
  return new Promise((resolve, reject) => {
    const servidor = net.createServer();
    servidor.unref();
    servidor.on('error', reject);
    servidor.listen(0, '127.0.0.1', () => {
      const { port } = servidor.address();
      servidor.close(() => resolve(port));
    });
  });
}

portaLivre().then((porta) => {
  const url = `http://127.0.0.1:${porta}`;
  console.log(`ng serve em ${url}`);

  const comando = [
    'npx concurrently -k -n angular,electron',
    `"npm --prefix frontend start -- --host 127.0.0.1 --port ${porta}"`,
    `"wait-on http-get://127.0.0.1:${porta} && electron ."`,
  ].join(' ');

  const processo = spawn(comando, {
    cwd: path.resolve(__dirname, '..'),
    stdio: 'inherit',
    shell: true,
    env: { ...process.env, DEVRUNNER_URL_DEV: url },
  });
  processo.on('exit', (codigo) => process.exit(codigo ?? 1));
}).catch((erro) => {
  console.error(`Não foi possível achar uma porta livre: ${erro.message}`);
  process.exit(1);
});
