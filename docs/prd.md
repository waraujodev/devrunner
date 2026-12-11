# PRD — DevRunner Desktop (v2.0.0)

## Problema
- O DevRunner v1 é um menu numérico de terminal: navegação lenta, uma janela por projeto e prompts de texto para jar, pasta dist, maxsockets e porta.
- Exige Java instalado para rodar.

## Objetivos
- Operar vários projetos Java/Maven e Angular/npm numa única janela, com botões, status visível e saída colorida.
- Rodar sem Java instalado na máquina.
- Distribuir como exe portable e instalador.

## Perfis de usuário
- Desenvolvedor, usuário único da própria máquina Windows. Sem login, perfis ou permissões.

## Requisitos funcionais

### Layout
- RF-01 — Janela com Activity Bar vertical à esquerda contendo os botões Projetos e Configuração. Critério de aceite: clicar em Projetos mostra a coluna de projetos; clicar em Configuração abre a aba de Configuração; o botão ativo fica destacado.
- RF-02 — Área central com abas. Critério de aceite: clicar num projeto abre a aba dele ou foca a já aberta; cada aba tem título, ícone do tipo e botão de fechar; várias abas podem ficar abertas.
- RF-03 — Tema escuro com cores Dark+ do VS Code e ícones Codicons. Critério de aceite: todas as telas usam a mesma paleta e ícones.
- RF-04 — Tela de carregamento enquanto o backend inicia. Critério de aceite: a interface só fica utilizável após o backend responder; se ele não iniciar, mostra mensagem de erro com o motivo.

### Projetos
- RF-05 — Lista de projetos na coluna Projetos. Critério de aceite: cada item mostra nome, ícone do tipo (java/angular), indicador animado quando há processo rodando, cor da última execução (OK / erro / interrompido) e tooltip com pasta e última execução.
- RF-06 — Cadastro pelo botão `+`. Critério de aceite: abre o seletor de pasta do Windows; detecta o tipo por `pom.xml` / `package.json`; se houver os dois, pergunta o tipo; se não houver nenhum, recusa com mensagem; sugere o nome da pasta; ao salvar, o projeto aparece na lista e sua aba é aberta.
- RF-07 — Configurações do projeto pelo botão na aba. Critério de aceite: formulário com nome e pasta (todos), JDK e java.opts (Java), install.maxsockets, install.opts, build.opts, serve.port e serve.opts (Angular); salvar aplica as validações da RN-05 e atualiza lista e aba.
- RF-08 — Excluir projeto (no formulário do projeto e no menu de contexto da lista). Critério de aceite: pede confirmação; pergunta se apaga histórico e logs; remove da lista e fecha a aba; a pasta do projeto não é tocada.

### Ações
- RF-09 — Barra de ações Java: Run, Spring Boot run, Clean package, Clean package sem testes, Clean install, Clean install sem testes. Critério de aceite: cada botão executa o comando correspondente da RN-06 e exibe a saída no terminal da aba.
- RF-10 — Barra de ações Angular: Install (com campo maxsockets), Build, Serve (com campo porta), Build + Serve, Instalar serve global. Critério de aceite: cada botão executa o comando correspondente da RN-07; os campos vêm pré-preenchidos com os valores do projeto.
- RF-11 — Diálogo de escolha do jar (Run) e da pasta dist (Serve). Critério de aceite: aparece só quando há mais de uma opção; com uma opção, usa direto; sem opção, mostra erro e não executa.
- RF-12 — Exibir o comando completo que cada botão vai executar. Critério de aceite: tooltip do botão mostra o comando montado com os valores atuais.

### Terminal
- RF-13 — Terminal somente leitura na aba do projeto. Critério de aceite: mostra a saída em tempo real com cores ANSI; não aceita digitação; exibe no início o comando e a pasta e no fim o resultado (status, código de saída e duração).
- RF-14 — Botão Parar. Critério de aceite: habilitado só com processo rodando; encerra a árvore inteira de processos; a execução termina com status INTERROMPIDO.
- RF-15 — Botão Limpar tela. Critério de aceite: limpa o terminal sem afetar o log em arquivo nem o histórico.

### Histórico e logs
- RF-16 — Histórico de execuções na aba do projeto. Critério de aceite: lista ação, início, duração e status de cada execução, da mais recente para a mais antiga; selecionar uma execução anterior mostra o log dela no terminal.
- RF-17 — Limpar logs do projeto (no formulário do projeto). Critério de aceite: pede confirmação; apaga arquivos e registros das execuções do projeto, exceto a em andamento; informa quantos foram apagados.
- RF-18 — Limpar logs de todos os projetos (na Configuração). Critério de aceite: mesmo comportamento da RF-17 para todos os projetos.

### Configuração global
- RF-19 — Aba Configuração com pasta do Maven, settings.xml, JDK padrão e java.opts padrão. Critério de aceite: salvar valida os caminhos (RN-04) e persiste no banco; os valores passam a valer nas próximas execuções.
- RF-20 — Seção "Sobre" na Configuração. Critério de aceite: mostra a versão do app e a pasta de dados.

### Ciclo de vida
- RF-21 — Fechar aba com processo rodando. Critério de aceite: pede confirmação; confirmando, encerra o processo e fecha a aba; cancelando, nada muda.
- RF-22 — Fechar o app com processos rodando. Critério de aceite: pede confirmação listando os projetos em execução; confirmando, encerra todos os processos e o backend.

### Distribuição
- RF-23 — Geração de exe portable e instalador NSIS. Critério de aceite: publicar uma tag `vX.Y.Z` faz o GitHub Actions gerar os dois exe e anexá-los a uma release; o app instalado abre numa máquina sem Java.

## Requisitos não funcionais
- RNF-01 — Windows 10/11 x64.
- RNF-02 — JRE mínimo (jlink) embutido no app; não exige Java instalado.
- RNF-03 — Backend escuta só em `127.0.0.1`, em porta aleatória livre.
- RNF-04 — Token aleatório gerado pelo Electron a cada inicialização e exigido em todas as chamadas REST e WebSocket; chamadas sem token válido recebem 401 / conexão recusada.
- RNF-05 — Renderer com `contextIsolation: true` e `nodeIntegration: false`; o preload expõe apenas porta, token, seletor de pasta e confirmação de fechamento.
- RNF-06 — Valores que entram na linha de comando são validados (números, caminhos existentes); `*.opts` são texto livre do próprio usuário.
- RNF-07 — Saída do terminal enviada em lotes pelo WebSocket; terminal com limite de linhas em memória; o arquivo de log guarda a saída completa.
- RNF-08 — Banco SQLite e logs em `%APPDATA%\DevRunner`, tanto no portable quanto no instalado.
- RNF-09 — Exe sem assinatura de código; o README documenta o aviso do SmartScreen.

## Regras de negócio
- RN-01 — Um comando por vez por projeto: com processo rodando, os botões de ação do projeto ficam desabilitados; projetos diferentes rodam em paralelo. O backend recusa uma segunda execução no mesmo projeto.
- RN-02 — Cada execução gera um arquivo `.log` próprio e um registro no banco com status RODANDO, OK (código 0), ERRO (código ≠ 0) ou INTERROMPIDO (parada pelo usuário).
- RN-03 — Nada é apagado automaticamente; limpeza de logs só manual e nunca apaga a execução em andamento.
- RN-04 — Configuração global: pasta do Maven deve conter `bin\mvn.cmd`; settings.xml deve existir; JDK padrão (se informado) deve conter `bin\java.exe`. Campos podem ficar vazios: pasta do Maven vazia = `mvn` do PATH do ambiente (ações Maven recusadas se não houver `mvn` no PATH); settings.xml vazio = settings padrão do Maven; JDK vazio = JAVA_HOME/PATH do ambiente.
- RN-05 — Projeto: nome obrigatório e único (sem diferenciar maiúsculas); pasta existente, não cadastrada em outro projeto e com o marcador do tipo (`pom.xml` ou `package.json`); JDK do projeto (se informado) deve conter `bin\java.exe`.
- RN-06 — Java: JDK do projeto, ou JDK padrão, ou o do sistema (nessa ordem) define `JAVA_HOME` e o início do `PATH` do processo; java.opts do projeto sobrescreve o padrão. Comandos: Run = `java <opts> -jar target\<jar>`; Maven = `<pastaMaven>\bin\mvn.cmd [-s <settings>] <goals>` (sem pasta do Maven: `mvn` do PATH; sem settings: sem `-s`) com os goals `spring-boot:run`, `clean package [-DskipTests]`, `clean install [-DskipTests]`. Run exige um `.jar` em `target\`.
- RN-07 — Angular: Install = `npm install [--maxsockets N] <install.opts>`; Build = `npm run build <build.opts>`; Serve = `serve -s <dist> [-l porta] <serve.opts>`; Instalar serve = `npm install -g serve`. maxsockets e porta vêm pré-preenchidos (padrões 3 e 4201 no cadastro); o valor digitado vale só para aquela execução; vazio = sem o parâmetro; maxsockets inteiro positivo; porta 1–65535. Serve exige `serve` instalado e uma pasta com `index.html` em `dist\`.
- RN-08 — Build + Serve: o Serve só roda se o Build terminar com código 0.
- RN-09 — Excluir projeto remove o cadastro; histórico e logs só são apagados se o usuário confirmar; a pasta do projeto nunca é apagada.

## Modelo de dados (entidades e relacionamentos)
- **ConfiguracaoGlobal** (registro único): pastaMaven, settingsXml, jdkPadrao, javaOptsPadrao.
- **Projeto**: id, nome, tipo (JAVA | ANGULAR), pasta, jdk, javaOpts, installMaxsockets, installOpts, buildOpts, servePort, serveOpts, dataCadastro.
- **Execucao**: id, projeto, acao, comando, pasta, inicio, fim, codigoSaida, status (RODANDO | OK | ERRO | INTERROMPIDO), caminhoLog.
- Projeto 1:N Execucao.

## Fora de escopo
- Migração dos dados da v1.
- Terminal interativo (digitação, PTY).
- Mais de um comando simultâneo no mesmo projeto.
- Tema claro.
- Atualização automática.
- Assinatura de código.
- Tipos de projeto além de Java/Maven e Angular/npm.
- Modo terminal (removido; v1.0.0 segue nas Releases).
- Testes automatizados (somente quando solicitados).

## Stack
- Backend: Java 17+, Spring Boot, Maven, MVC simples (controller → service → repository), Spring Data JPA + SQLite (xerial + dialeto Hibernate community), WebSocket.
- Frontend: Angular, xterm.js, Codicons.
- Desktop: Electron (main + preload, TypeScript), electron-builder (`portable` e `nsis`), JRE via jlink em `extraResources`.
- Repositório: `backend/`, `frontend/`, `electron/`, `package.json` na raiz.
