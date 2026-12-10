# DevRunner

Menu de linha de comando para cadastrar e executar projetos locais (microsservicos Java/Spring e apps Angular) no Windows, via cmd. Um unico arquivo Java, executado sem compilacao e sem dependencias alem da JDK (17+).

## Estrutura

```
devrunner.bat              launcher (duplo clique)
src\DevRunner.java         codigo
config\config.properties   configuracao global (local, fora do git)
config\projetos.ini        projetos cadastrados (local, fora do git)
config\*.example           modelos versionados dos dois arquivos acima
docs\Projeto.md            especificacao
logs\<projeto>\            um log por comando executado (gerado)
```

## Primeira execucao

Copie os modelos sem a extensao `.example` e ajuste os caminhos:

```
copy config\config.properties.example config\config.properties
copy config\projetos.ini.example config\projetos.ini
```

Se o `config.properties` nao existir, o programa cria um modelo comentado; o `projetos.ini` e criado ao cadastrar o primeiro projeto.

## Como executar

- Duplo clique em `devrunner.bat`.
- cmd: `cd C:\dev\devrunner` e `java -Dfile.encoding=UTF-8 src\DevRunner.java`.
- Git Bash: `cd /c/dev/devrunner && winpty java -Dfile.encoding=UTF-8 src/DevRunner.java`.
  Alias sugerido no `~/.bashrc`:
  `alias devrunner='cd /c/dev/devrunner && winpty java -Dfile.encoding=UTF-8 src/DevRunner.java'`

Sempre execute a partir da raiz: os caminhos de `config\` e `logs\` sao relativos a ela.
O `-Dfile.encoding=UTF-8` e necessario para os acentos do codigo-fonte serem lidos corretamente.

## config\config.properties

Criado com um modelo comentado se nao existir.

```
# Pasta principal do Maven; o programa usa bin\mvn.cmd dentro dela
maven.cmd=C:\tools\apache-maven-3.9.9
maven.settings=C:\tools\maven\settings-empresa.xml
# Opcoes da JVM para o java -jar (pode ficar vazio)
java.opts=-Xmx256m
# JDK padrao para projetos Java; vazio = JAVA_HOME/PATH do sistema
java.home=C:\tools\jdks\temurin-21
# Cores no menu (true/false); ausente = true
cores=true```

Se aparecerem codigos como `←[36m` no console classico do Windows (conhost), use o Windows Terminal ou defina `cores=false`.

## config\projetos.ini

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
