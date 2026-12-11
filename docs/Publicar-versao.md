# Publicar uma nova versão

A publicação é automática: ao enviar uma tag `vX.Y.Z` para o GitHub, o workflow `.github/workflows/release.yml` gera os executáveis e cria a release. Nada é publicado a partir da sua máquina.

## Como funciona

1. Push de uma tag que começa com `v` (ex.: `v2.1.0`).
2. O GitHub Actions (windows-latest, Temurin 17, Node 24):
   - aplica a versão da tag ao `package.json` e ao `backend/pom.xml`, só dentro do build (o repositório não é alterado);
   - instala as dependências (`npm ci` na raiz e em `frontend/`);
   - roda `npm run dist`: build do backend, JRE mínimo (`scripts/jre.ps1`), build do frontend, build do Electron e electron-builder;
   - cria a release com `DevRunner-<versão>-setup.exe` e `DevRunner-<versão>-portable.exe` e notas geradas a partir dos commits.

## Convenção de versão (SemVer)

| Mudança | Exemplo | Nova versão |
|---|---|---|
| Correção de bug, sem mudança de uso | Serve não respeitava a porta | `2.0.0` -> `2.0.1` |
| Funcionalidade nova, compatível | nova ação na barra | `2.0.1` -> `2.1.0` |
| Quebra de compatibilidade | mudou o local ou o formato dos dados | `2.1.0` -> `3.0.0` |

## Passo a passo

1. Esteja na `main` atualizada e sem alterações pendentes:
   ```
   git checkout main
   git pull
   git status
   ```
2. Opcional: gere e teste os executáveis localmente com `npm run dist` (saem em `release\`).
3. Veja a última versão publicada:
   ```
   git tag --sort=-v:refname
   ```
4. Crie e envie a tag:
   ```
   git tag v2.1.0
   git push origin v2.1.0
   ```
5. Acompanhe em **Actions** no GitHub (alguns minutos). Ao terminar, a versão aparece em **Releases** (https://github.com/waraujodev/devrunner/releases).
6. Opcional: edite a release para complementar as notas.
7. Opcional: atualize a versão em `package.json` e `backend/pom.xml` para a publicada, para que builds locais mostrem a versão correta.

## Solução de problemas

**O workflow falhou.** Abra o job em **Actions**, corrija, apague a tag e publique de novo:
```
git tag -d v2.1.0
git push origin :refs/tags/v2.1.0
git tag v2.1.0
git push origin v2.1.0
```
Se a release chegou a ser criada, apague-a antes em **Releases** (o `gh release create` falha se ela já existir).

**Publiquei uma versão com defeito.** Não reaproveite o número: corrija e publique a próxima (ex.: `v2.1.1`). Se necessário, marque a release com defeito como *pre-release* ou apague-a.

**Tag criada no commit errado.** Apague a tag local e remota e recrie no commit certo (`git tag v2.1.0 <hash>`).

**Erro de permissão ao criar a release.** Em Settings > Actions > General > Workflow permissions, marque "Read and write permissions".

**Aviso do SmartScreen.** Esperado: os executáveis não são assinados. O README orienta o usuário ("Mais informações" -> "Executar assim mesmo").

## Visibilidade

Só repositório público permite que qualquer pessoa baixe a release.
