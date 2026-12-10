# DevRunner

Menu de linha de comando para cadastrar e executar projetos locais (microsservicos Java/Spring e apps Angular) no Windows, via cmd. Sem dependencias alem da JDK 17+.

## Instalacao

1. Requisito: JDK 17+ no PATH (`java -version`).
2. Baixe o `devrunner-<versao>.zip` da ultima versao em [Releases](https://github.com/waraujodev/devrunner/releases).
3. Descompacte numa pasta, por exemplo `C:\tools\devrunner`.
4. Execute `devrunner.bat` (duplo clique) ou adicione a pasta ao PATH e digite `devrunner` em qualquer terminal.
   - Git Bash: `alias devrunner='winpty /c/tools/devrunner/devrunner.bat'` no `~/.bashrc`.

## Atualizacao

Baixe o ZIP da nova versao e substitua os arquivos da pasta. A configuracao, os projetos e os logs ficam em outra pasta e nao sao afetados.

## Pasta de dados

Configuracao, projetos e logs ficam em `%USERPROFILE%\.devrunner` (ou na pasta da variavel de ambiente `DEVRUNNER_HOME`, se definida). O menu principal mostra a pasta em uso e a versao.

```
%USERPROFILE%\.devrunner\
  config\config.properties   configuracao global
  config\projetos.ini        projetos cadastrados
  logs\<projeto>\            um log por comando executado
```

Na primeira execucao o `config.properties` e criado com um modelo comentado; o `projetos.ini` e criado ao cadastrar o primeiro projeto. Os modelos em `config\*.example` deste repositorio servem de referencia.

Para usar outra pasta (testes, pasta sincronizada etc.), defina `DEVRUNNER_HOME`. Exemplo no cmd: `set DEVRUNNER_HOME=C:\temp\devrunner-teste` antes de executar.

### Migracao de versoes antigas

Ate a 1.0.0 os dados ficavam na pasta do codigo-fonte. Para levar seus projetos e logs:

```
xcopy /E /I <pasta-do-repositorio>\config %USERPROFILE%\.devrunner\config
xcopy /E /I <pasta-do-repositorio>\logs   %USERPROFILE%\.devrunner\logs
```

Depois apague `config\config.properties`, `config\projetos.ini` e `logs\` do repositorio: eles nao sao mais ignorados pelo `.gitignore` e poderiam ser versionados por engano.

## config.properties

```
# Pasta principal do Maven; o programa usa bin\mvn.cmd dentro dela
maven.cmd=C:\tools\apache-maven-3.9.9
maven.settings=C:\tools\maven\settings-empresa.xml
# Opcoes da JVM para o java -jar (pode ficar vazio)
java.opts=-Xmx256m
# JDK padrao para projetos Java; vazio = JAVA_HOME/PATH do sistema
java.home=C:\tools\jdks\temurin-21
# Cores no menu (true/false); ausente = true
cores=true
```

Se aparecerem codigos como `←[36m` no console classico do Windows (conhost), use o Windows Terminal ou defina `cores=false`.

## projetos.ini

Mantido pelo menu (cadastrar, editar, excluir), mas pode ser editado a mao. `jdk` e `java.opts` sao opcionais e sobrescrevem os valores do config. Projetos Angular tem as chaves abaixo, gravadas com comentarios de exemplo (chave ausente = `3` / `4201` / vazio; chave vazia = sem o parametro):

- `install.maxsockets`: maxsockets sugerido no npm install.
- `install.opts`: parametros extras do npm install (ex.: `--legacy-peer-deps`).
- `build.opts`: parametros extras do build (ex.: `-- --configuration=production`).
- `serve.port`: porta sugerida no serve (`-l`).
- `serve.opts`: parametros extras do serve (ex.: `--no-clipboard`).

```
[auth-feature-x]
tipo=java
caminho=C:\dev\worktrees\auth-service-feature-x
jdk=C:\tools\jdks\temurin-21
java.opts=-Xmx512m

[portal-web]
tipo=angular
caminho=C:\dev\portal-web
install.maxsockets=3
install.opts=
build.opts=
serve.port=4201
serve.opts=
```

## Uso

- `X` sai de qualquer tela; `0` volta.
- Cada opcao mostra o comando que sera executado.
- Os comandos rodam na mesma janela. `Ctrl+C` encerra o comando e volta ao menu.
- A saida de cada execucao e gravada em `logs\<projeto>\<data-hora>_<acao>.log`. O submenu de cada projeto tem uma opcao para limpar esses logs; o menu principal tem uma opcao que limpa os logs de todos os projetos (todas as pastas de `logs\`).
- "Editar projeto", no submenu, altera nome e pasta (e JDK e java.opts em projetos Java). Enter mantem o valor; `-` volta ao padrao do config. Ao renomear, a pasta de logs e movida junto.
- O submenu Angular tem a opcao "Instalar serve global" (`npm install -g serve`), necessaria para o Serve.
- Install pergunta o maxsockets e Serve / Build + Serve perguntam a porta, sugerindo o valor do projetos.ini: Enter usa a sugestao, um numero vale so para aquela execucao, `-` roda sem o parametro. Para mudar de vez, edite o projetos.ini.
- Os `*.opts` nao sao perguntados: vem do projetos.ini e aparecem no comando exibido no menu.
- Ao excluir um projeto, o menu pergunta se apaga tambem os logs dele.
- A lista de projetos e o topo de cada submenu mostram a ultima execucao (acao, OK/ERRO/INTERROMPIDO e ha quanto tempo), lida do log mais recente.
- O titulo da janela mostra o projeto e a acao em andamento, o que ajuda com varias janelas abertas.

## Desenvolvimento

```
pom.xml                                  build Maven (gera target\devrunner.jar)
src\main\java\devrunner\DevRunner.java   codigo
src\dist\devrunner.bat                   launcher distribuido no ZIP
devrunner.bat                            launcher de desenvolvimento (roda direto do codigo-fonte)
config\*.example                         modelos de configuracao
.github\workflows\release.yml            gera a release ao publicar uma tag
docs\Projeto.md                          especificacao
docs\Publicar-versao.md                  passo a passo para publicar uma versao
LICENSE                                  licenca MIT
```

- Requisitos: JDK 17+ e Maven 3.9+ (com acesso ao Maven Central).
- Rodar sem compilar: `devrunner.bat` (mostra a versao `dev`). Para nao misturar com os dados reais, defina `DEVRUNNER_HOME` apontando para outra pasta.
- Gerar o jar: `mvn package` (sai em `target\devrunner.jar`). Testar: `java -Dfile.encoding=UTF-8 -jar target\devrunner.jar`.

## Publicar uma versao

Resumo: `git tag v1.2.0` e `git push origin v1.2.0`. O GitHub Actions gera o ZIP e cria a release. Passo a passo, convencao de versao e solucao de problemas em [docs/Publicar-versao.md](docs/Publicar-versao.md).

## Licenca

[MIT](LICENSE).
