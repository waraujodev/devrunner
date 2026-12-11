// Gera em build/jre um JRE mínimo (jlink) com os módulos que o backend Spring Boot usa.
// Requer JDK 17+ (usa o JAVA_HOME, se definido; senão o jlink do PATH).
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const raiz = path.resolve(__dirname, '..');
const saida = path.join(raiz, 'build', 'jre');
const jlink = process.env.JAVA_HOME
  ? path.join(process.env.JAVA_HOME, 'bin', process.platform === 'win32' ? 'jlink.exe' : 'jlink')
  : 'jlink';

const modulos = [
  'java.base', 'java.compiler', 'java.desktop', 'java.instrument', 'java.logging',
  'java.management', 'java.naming', 'java.net.http', 'java.prefs', 'java.rmi',
  'java.scripting', 'java.security.jgss', 'java.sql', 'java.transaction.xa', 'java.xml',
  'jdk.crypto.ec', 'jdk.management', 'jdk.unsupported', 'jdk.zipfs'
].join(',');

fs.rmSync(saida, { recursive: true, force: true });

const resultado = spawnSync(jlink, [
  '--add-modules', modulos,
  '--strip-debug', '--no-header-files', '--no-man-pages', '--compress=2',
  '--output', saida
], { stdio: 'inherit' });

if (resultado.error || resultado.status !== 0) {
  console.error(`jlink falhou (${resultado.error ? resultado.error.message : 'codigo ' + resultado.status}).`);
  process.exit(1);
}

console.log(`JRE gerado em ${saida}`);
