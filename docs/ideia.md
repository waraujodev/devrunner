# DevRunner Desktop (v2.0.0)

## Resumo
Aplicativo desktop para Windows que cadastra e executa projetos locais Java/Spring (Maven) e Angular (npm/serve). Substitui o menu de terminal da v1 por uma interface inspirada no VS Code: Activity Bar à esquerda, lista de projetos, uma aba por projeto com botões de ação e um terminal somente leitura. Electron + Angular na interface, Spring Boot por baixo, configurações em SQLite, distribuído como exe portable e instalador.

## Problema e objetivo
- A v1 é um menu numérico de terminal: navegação lenta, uma janela por projeto, prompts de texto para jar, pasta dist, maxsockets e porta.
- Objetivo: operar vários projetos numa única janela, com botões, status visível e saída colorida, sem exigir Java instalado para rodar o app.

## Usuários e perfis
- Desenvolvedor usando a própria máquina Windows. Usuário único, sem login, sem perfis nem permissões.

## Escopo do MVP
- **Layout (tema escuro, cores Dark+ do VS Code, ícones Codicons):**
  - Activity Bar vertical à esquerda com dois botões: Projetos e Configuração.
  - Projetos: coluna vertical (como o Explorer) com a lista de projetos e botão `+`.
  - Área central com abas; clicar num projeto abre (ou foca) a aba dele.
  - Aba do projeto: barra horizontal de ações no topo e terminal abaixo.
- **Lista de projetos:** ícone do tipo (java/angular), indicador animado quando há processo rodando, cor da última execução (OK / erro / interrompido) e tooltip com detalhes. Menu de contexto com Excluir.
- **Cadastro:** botão `+` abre o seletor de pasta do Windows; o tipo é detectado por `pom.xml` / `package.json` (pergunta se houver os dois; recusa se não houver nenhum); sugere o nome da pasta; salva e abre a aba.
- **Ações Java (botões):** Run (java -jar target\<jar>), Spring Boot run, Clean package, Clean package sem testes, Clean install, Clean install sem testes.
- **Ações Angular (botões):** Install (campo maxsockets pré-preenchido), Build, Serve (campo porta pré-preenchido), Build + Serve, Instalar serve global.
- **Diálogos:** escolha do jar e da pasta dist só quando houver mais de uma opção.
- **Terminal:** somente leitura, com cores ANSI, botão Parar e botão Limpar tela; mostra o comando, a pasta e o resultado (código e duração).
- **Configurações do projeto:** botão na aba abre um formulário com nome, pasta, JDK, java.opts (Java) e install.maxsockets, install.opts, build.opts, serve.port, serve.opts (Angular). Inclui Excluir projeto e Limpar logs do projeto.
- **Configuração global:** pasta do Maven, settings.xml, JDK padrão, java.opts padrão; Limpar logs de todos os projetos; "Sobre" com a versão.
- **Histórico:** a aba lista as execuções do projeto (ação, início, duração, resultado) e permite abrir o log de uma execução anterior.
- **Distribuição:** exe portable e instalador NSIS gerados pelo GitHub Actions ao publicar uma tag `vX.Y.Z`.

## Fora de escopo
- Migração dos dados da v1 (projetos.ini / config.properties): recadastro manual.
- Terminal interativo (digitação, PTY).
- Mais de um comando simultâneo no mesmo projeto.
- Tema claro.
- Atualização automática.
- Assinatura de código.
- Novos tipos de projeto além de Java/Maven e Angular/npm.
- Manter o modo terminal: o `DevRunner.java` é removido; a v1.0.0 segue disponível nas Releases.
- Testes automatizados (somente quando solicitados).

## Regras de negócio
- **Um comando por projeto:** enquanto há processo rodando, os botões de ação do projeto ficam desabilitados; Parar libera. Projetos diferentes rodam em paralelo.
- **Parar** encerra a árvore inteira de processos (cmd, mvn/java, node).
- **Fechar aba com processo rodando:** pede confirmação e encerra o processo. **Fechar o app** com processos rodando: pede confirmação e encerra todos.
- **Validações no cadastro e na edição:** nome obrigatório, único (sem diferenciar maiúsculas); pasta existente, não cadastrada em outro projeto e com o marcador do tipo (`pom.xml` ou `package.json`).
- **Java:** o JDK do projeto (vazio = JDK padrão global; vazio = sistema) define `JAVA_HOME` e o início do `PATH` do processo; java.opts do projeto sobrescreve o padrão. Ações Maven exigem pasta do Maven (com `bin\mvn.cmd`) e settings.xml válidos; Run exige um `.jar` em `target\`.
- **Angular:** maxsockets e porta vêm pré-preenchidos com os valores do projeto (padrão 3 e 4201); o valor digitado vale só para aquela execução; vazio = sem o parâmetro; validação numérica (porta 1–65535). `*.opts` vêm só do projeto. Serve exige `serve` instalado globalmente e uma pasta com `index.html` em `dist\`.
- **Build + Serve:** o Serve só roda se o Build terminar com código 0.
- **Logs:** cada execução gera um arquivo `.log` próprio e um registro no banco. Nada é apagado automaticamente; a limpeza é manual (por projeto ou geral) e não apaga logs de execuções em andamento.
- **Excluir projeto:** remove o cadastro; pergunta se apaga também o histórico e os logs. A pasta do projeto nunca é apagada.

## Dados principais
- **ConfiguracaoGlobal** (registro único): pastaMaven, settingsXml, jdkPadrao, javaOptsPadrao.
- **Projeto:** id, nome, tipo (JAVA | ANGULAR), pasta, jdk, javaOpts, installMaxsockets, installOpts, buildOpts, servePort, serveOpts, dataCadastro.
- **Execucao:** id, projeto (N:1), acao, comando, pasta, inicio, fim, codigoSaida, status (RODANDO | OK | ERRO | INTERROMPIDO), caminhoLog.
- Relacionamento: Projeto 1:N Execucao (excluídas junto com o projeto quando o usuário confirmar).

## Integrações
- Ferramentas locais via `cmd`: Maven (`mvn.cmd` da pasta configurada), `java`, `npm`, `serve`.
- GitHub Actions + electron-builder para gerar e publicar os exe nas Releases.

## Requisitos não funcionais
- **Plataforma:** Windows 10/11 x64.
- **Sem Java na máquina:** JRE mínimo (jlink) embutido no app.
- **Segurança:** backend escuta só em `127.0.0.1`, porta aleatória, token aleatório gerado pelo Electron a cada inicialização e exigido em todo REST e WebSocket. Renderer com `contextIsolation`, sem `nodeIntegration`; preload expõe apenas o necessário (porta, token, seletor de pasta). Validação dos valores que entram em linha de comando (números, caminhos).
- **Desempenho:** saída do terminal fluida em builds verbosos (envio em lotes pelo WebSocket; terminal com limite de linhas em memória; o arquivo de log guarda tudo).
- **Inicialização:** tela de carregamento enquanto o Spring Boot sobe; erro claro se o backend não iniciar.
- **Dados:** banco SQLite e logs em `%APPDATA%\DevRunner` (portable e instalado).

## Stack
- **Backend:** Java 17+, Spring Boot, Maven, MVC simples (controller → service → repository), Spring Data JPA com SQLite (driver xerial + dialeto Hibernate community), WebSocket para a saída dos comandos.
- **Frontend:** Angular (renderer do Electron), xterm.js para o terminal somente leitura, Codicons.
- **Desktop:** Electron (main + preload), electron-builder (targets `portable` e `nsis`), JRE via jlink em `extraResources`.
- **Repositório:** `backend/` (Maven), `frontend/` (Angular), `electron/` (main, preload, configuração do electron-builder); `package.json` na raiz orquestra build e dist.

## Decisões tomadas
- Electron + Angular + Spring Boot com JRE embutido; comunicação REST + WebSocket em 127.0.0.1 com token.
- Terminal somente leitura com botão Parar.
- SQLite para configurações, projetos e registro das execuções; saída das execuções em arquivos `.log`.
- Um comando por vez por projeto; fechar aba ou app com processo rodando pede confirmação e encerra.
- Sem migração da v1; modo terminal removido; versão 2.0.0.
- Tema escuro único; ícones Codicons.
- Sem auto-update e sem assinatura de código (o README documentará o aviso do SmartScreen).
- Testes somente quando solicitados.
- Trabalho na branch `feature/desktop-electron`.

## Pendências
- Nenhuma.
