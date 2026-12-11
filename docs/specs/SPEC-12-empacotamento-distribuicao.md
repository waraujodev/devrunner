# SPEC-12 — Empacotamento, distribuição e remoção do modo terminal

Stack: Java + Angular
Depende de: SPEC-11
Cobre: RF-23, RNF-01, RNF-02, RNF-09

## Objetivo
Gerar exe portable e instalador com JRE embutido, publicar via tag e remover a versão de terminal.

## Desktop / build
- Script `scripts/jre.ps1` (ou passo no `package.json`): `jlink` com os módulos necessários ao backend (obtidos com `jdeps --print-module-deps --ignore-missing-deps` sobre o jar extraído, ou lista fixa revisada: `java.base,java.logging,java.naming,java.sql,java.management,java.instrument,java.desktop,java.xml,jdk.unsupported,java.net.http,jdk.crypto.ec`), `--strip-debug --no-header-files --no-man-pages --compress=2`, saída `build/jre`.
- electron-builder (config no `package.json` da raiz):
  - `appId` `io.github.waraujodev.devrunner`, `productName` `DevRunner`.
  - `files`: `electron/dist/**`, `electron/loading.html`, `frontend/dist/**`.
  - `extraResources`: `build/jre` → `jre`, `backend/target/devrunner-backend.jar` → `backend/devrunner-backend.jar`.
  - Windows targets: `portable` e `nsis` (instalação por usuário, permite escolher pasta, atalho no menu iniciar); artefatos `DevRunner-<versao>-portable.exe` e `DevRunner-<versao>-setup.exe`.
  - Ícone do app (`build/icon.ico`, simples).
- Script `dist`: build backend → jre → build frontend → build electron → `electron-builder --win`.
- `main.ts`: carregar o `index.html` empacotado do `frontend/dist`.

## Workflow
- `.github/workflows/release.yml` substituído: `windows-latest`, JDK 17 (Temurin) + Node LTS, `npm ci` (raiz e frontend), versão da tag aplicada ao `package.json` e ao `backend/pom.xml`, `npm run dist`, `gh release create <tag>` com os dois exe e notas geradas.

## Remoção do modo terminal
- Remover `src/main/java/devrunner/DevRunner.java`, `src/dist/devrunner.bat`, `devrunner.bat`, `pom.xml` da raiz e `config/*.example`.
- `docs/Projeto.md` substituído por referência a `docs/ideia.md`/`docs/prd.md` (ou removido).

## Documentação
- `README.md` reescrito para a v2: download (portable x instalador), aviso do SmartScreen ("Mais informações" → "Executar assim mesmo"), pasta de dados `%APPDATA%\DevRunner`, uso (layout, ações, terminal, configurações), desenvolvimento (`npm install`, `npm --prefix frontend install`, `npm run dev`, `npm run dist`; requisitos JDK 17+, Node LTS, Maven), estrutura do repositório.
- `docs/Publicar-versao.md` atualizado para o novo workflow e artefatos.

## Critérios de aceite
- [ ] `mvn -q compile`, `ng build` e `npx tsc -p electron --noEmit` passam.
- [ ] Configuração do electron-builder e workflow revisadas (geração real dos exe ocorre no GitHub Actions ao publicar `v2.0.0`).
- [ ] Nenhum arquivo do modo terminal permanece.
- [ ] README e guia de publicação descrevem a v2.
