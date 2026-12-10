# Publicar uma nova versao

A publicacao e automatica: ao enviar uma tag `vX.Y.Z` para o GitHub, o workflow `.github/workflows/release.yml` compila o projeto, monta o ZIP e cria a release. Nada e publicado a partir da sua maquina.

## Como funciona

1. Push de uma tag que comeca com `v` (ex.: `v1.2.0`).
2. O GitHub Actions (ubuntu, Temurin 17):
   - ajusta a versao do `pom.xml` para a da tag (`mvn versions:set`), apenas dentro do build; o `pom.xml` do repositorio nao e alterado;
   - roda `mvn package`, gerando `devrunner.jar` com a versao no manifest (exibida no menu principal);
   - monta `devrunner-1.2.0.zip` com `devrunner.jar`, `devrunner.bat`, `README.md` e `LICENSE`;
   - cria a release `v1.2.0` com o ZIP anexado e notas geradas a partir dos commits desde a tag anterior.

## Convencao de versao (SemVer)

| Mudanca | Exemplo | Nova versao |
|---|---|---|
| Correcao de bug, sem mudanca de uso | serve nao respeitava a porta | `1.0.0` -> `1.0.1` |
| Funcionalidade nova, compativel | nova opcao no menu | `1.0.1` -> `1.1.0` |
| Quebra de compatibilidade | mudou formato do projetos.ini ou local dos dados | `1.1.0` -> `2.0.0` |

## Passo a passo

1. Confirme que esta na `main` atualizada e sem alteracoes pendentes:
   ```
   git checkout main
   git pull
   git status
   ```
2. Gere e teste o jar localmente:
   ```
   mvn package
   java -Dfile.encoding=UTF-8 -jar target\devrunner.jar
   ```
   No menu principal a versao aparece como a do `pom.xml`; na release ela sera a da tag.
3. Veja a ultima versao publicada para escolher a proxima:
   ```
   git tag --sort=-v:refname
   ```
4. Crie e envie a tag:
   ```
   git tag v1.2.0
   git push origin v1.2.0
   ```
5. Acompanhe em **Actions** no GitHub (leva cerca de 1 minuto). Ao terminar, a versao aparece em **Releases** (https://github.com/waraujodev/devrunner/releases).
6. Opcional: edite a release no GitHub para complementar as notas (ex.: avisos de migracao).
7. Opcional: atualize o `<version>` do `pom.xml` para a versao publicada, para que builds locais mostrem a versao correta.

## Solucao de problemas

**O workflow falhou.** Abra o job em **Actions**, corrija o problema, depois apague a tag e publique de novo:
```
git tag -d v1.2.0
git push origin :refs/tags/v1.2.0
git tag v1.2.0
git push origin v1.2.0
```
Se a release chegou a ser criada, apague-a antes em **Releases** (o `gh release create` falha se ela ja existir).

**Publiquei uma versao com defeito.** Nao reaproveite o numero: corrija e publique a proxima (ex.: `v1.2.1`). Se necessario, marque a release com defeito como *pre-release* ou apague-a no GitHub.

**Tag criada no commit errado.** Mesmo procedimento de "o workflow falhou": apagar a tag local e remota e recriar no commit certo (`git tag v1.2.0 <hash>`).

**Erro de permissao ao criar a release.** Em Settings > Actions > General > Workflow permissions, deixe "Read and write permissions" (o workflow ja declara `contents: write`, mas a configuracao do repositorio pode restringir).

## Visibilidade

A release so pode ser baixada por qualquer pessoa se o repositorio for publico. Em repositorio privado, apenas quem tem acesso ao repositorio consegue baixar o ZIP.
