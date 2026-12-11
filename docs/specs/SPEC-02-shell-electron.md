# SPEC-02 — Shell Electron

Stack: Java + Angular
Depende de: SPEC-01
Cobre: RF-04, RNF-05

## Objetivo
Processo main do Electron que sobe o backend com porta e token, mostra carregamento/erro e carrega a interface Angular com um preload mínimo.

## Desktop (Electron, TypeScript)
- `package.json` na raiz: dependências `electron` e `typescript` (dev), `concurrently` e `wait-on` (dev); `"main": "electron/dist/main.js"`; `"version": "2.0.0"`.
  - Scripts: `build:backend` (`mvn -q -f backend/pom.xml package -DskipTests`), `build:frontend` (`npm --prefix frontend run build`), `build:electron` (`tsc -p electron`), `dev` (compila electron e backend, sobe `ng serve` e abre o Electron quando `http://localhost:4200` responder, com `DEVRUNNER_DEV=1`).
- `electron/tsconfig.json` (saída `electron/dist`), `electron/src/main.ts`, `electron/src/preload.ts`, `electron/loading.html`.
- `main.ts`:
  - Gera token aleatório (32 bytes, hex) e encontra porta livre em 127.0.0.1.
  - Java: em dev, `java` do PATH e `backend/target/devrunner-backend.jar`; empacotado, `process.resourcesPath/jre/bin/java.exe` e `process.resourcesPath/backend/devrunner-backend.jar`.
  - Inicia o backend com `--server.port=<porta>` e env `DEVRUNNER_TOKEN`; guarda stdout/stderr para diagnóstico.
  - Mostra `loading.html` e consulta `GET /api/status` (com token) a cada 300 ms, até 60 s.
  - Sucesso: carrega `http://localhost:4200` (dev) ou `frontend/dist/.../index.html` empacotado.
  - Falha (processo terminou ou timeout): mostra no `loading.html` a mensagem de erro e as últimas linhas da saída do backend.
  - Ao sair do app, encerra o processo do backend (árvore inteira: `taskkill /PID <pid> /T /F`).
  - `BrowserWindow`: `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, menu padrão removido, título "DevRunner", tamanho inicial 1280x800.
- `preload.ts` (via `contextBridge`, como `window.devrunner`):
  - `porta: number`, `token: string`, `versao: string` (recebidos do main por argumento/`ipcRenderer.sendSync`).
  - `selecionarPasta(): Promise<string | null>` (dialog `openDirectory`).
- `.gitignore`: `node_modules/`, `electron/dist/`, `frontend/dist/`, `frontend/.angular/`.

## Regras
- O renderer não acessa Node; só o que o preload expõe.
- Token e porta nunca são fixos.

## Critérios de aceite
- [ ] `npx tsc -p electron --noEmit` passa.
- [ ] `npm run dev` abre a janela de carregamento e, com o backend no ar, carrega a interface.
- [ ] Se o jar não existir ou o backend falhar, a janela mostra o erro.
- [ ] Fechar o app encerra o processo Java.
