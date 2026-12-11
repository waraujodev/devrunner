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
- RF-03 — Tema escuro em "ilhas" no estilo do IntelliJ New UI (painéis com cantos arredondados separados por um gap sobre o fundo da janela), controles próprios (checkbox, lista suspensa, campos, botões, barras de rolagem) e ícones Codicons. Critério de aceite: todas as telas usam a mesma paleta, os mesmos controles e ícones.
- RF-04 — Tela de carregamento enquanto o backend inicia. Critério de aceite: a interface só fica utilizável após o backend responder; se ele não iniciar, mostra mensagem de erro com o motivo.

### Projetos
- RF-05 — Projetos agrupados em collections no painel esquerdo (como as collections do Bruno). Critério de aceite: todo projeto pertence a uma collection; o botão do cabeçalho cria collection; cada collection tem Adicionar projeto, Renomear e Excluir (só vazia e nunca a única); recolher/expandir fica salvo; arrastar e soltar move projeto entre collections, reordena projetos dentro da collection e reordena as collections. Cada item de projeto mostra nome, ícone do tipo (java/angular), indicador animado quando há processo rodando, cor da última execução (OK / erro / interrompido) e tooltip com pasta e última execução.
- RF-06 — Cadastro pelo "Adicionar projeto" da collection (o projeto entra no fim dela). Critério de aceite: abre o seletor de pasta do Windows; detecta o tipo por `pom.xml` / `package.json`; se houver os dois, pergunta o tipo; se não houver nenhum, recusa com mensagem; sugere o nome da pasta; ao salvar, o projeto aparece na lista e sua aba é aberta.
- RF-07 — Configurações do projeto (painel Ações > Configurações do projeto). Critério de aceite: formulário com nome e pasta (todos); JDK, opções da JVM, pasta do Maven e settings.xml (Java; vazios = os das Configurações gerais); opções do npm install, do npm run build e do serve (Angular); salvar aplica as validações da RN-05 e atualiza lista e aba. Valores ajustados durante o uso (passos/objetivos marcados, maxsockets, portas, script) não ficam neste formulário: são gravados pelos próprios painéis (RF-09, RF-10).
- RF-08 — Excluir projeto (no formulário do projeto e no menu de contexto da lista). Critério de aceite: pede confirmação; pergunta se apaga histórico e logs; remove da lista e fecha a aba; a pasta do projeto não é tocada.

### Ações
- RF-09 — Java: painel Ações com Run e Spring Boot run; painel Maven com as fases do lifecycle marcáveis e "Pular testes", executadas num único comando. Critério de aceite: cada execução usa o comando da RN-06 e exibe a saída no terminal da aba; as marcações do painel Maven ficam gravadas no projeto.
- RF-10 — Angular: painel Ações com "npm run" (script do package.json e porta); painel npm com install (maxsockets), build e serve (porta) marcáveis e executados em sequência, e Instalar serve global (versão). Critério de aceite: cada execução usa o comando da RN-07; script, marcações, maxsockets e portas ficam gravados no projeto ao serem alterados no painel; a versão do serve não é gravada.
- RF-11 — Diálogo de escolha do jar (Run) e da pasta dist (Serve). Critério de aceite: aparece só quando há mais de uma opção; com uma opção, usa direto; sem opção, mostra erro e não executa.
- RF-12 — Exibir o comando completo que cada botão de execução vai rodar. Critério de aceite: tooltip do botão mostra o comando montado com os valores atuais.

### Terminal
- RF-13 — Terminal somente leitura na aba do projeto. Critério de aceite: mostra a saída em tempo real com cores ANSI; não aceita digitação; exibe no início o comando e a pasta e no fim o resultado (status, código de saída e duração).
- RF-14 — Botão Parar. Critério de aceite: habilitado só com processo rodando; encerra a árvore inteira de processos; a execução termina com status INTERROMPIDO.
- RF-15 — Botão Limpar tela. Critério de aceite: limpa o terminal sem afetar o log em arquivo nem o histórico.

### Histórico e logs
- RF-16 — Histórico de execuções (painel Histórico). Critério de aceite: lista ação, início, duração, tamanho do log e status de cada execução, mostra o total do projeto ("128 execuções · 45 MB", em amarelo acima de 500 execuções ou 200 MB, com um ponto de aviso no botão Histórico) e lista da mais recente para a mais antiga; selecionar uma execução anterior mostra o log dela no terminal.
- RF-17 — Limpar histórico do projeto (botão "Limpar histórico" no painel Histórico). Critério de aceite: pede confirmação; apaga arquivos e registros das execuções do projeto, exceto a em andamento; informa quantos foram apagados.
- RF-18 — Limpar logs de todos os projetos (nas Configurações gerais, que mostram o total de execuções e o tamanho dos logs). Critério de aceite: mesmo comportamento da RF-17 para todos os projetos.

### Configuração global
- RF-19 — Aba Configurações gerais com pasta do Maven, settings.xml (com seletor de arquivo), JDK padrão e opções da JVM padrão, e a opção de mostrar na barra de status a quantidade e o tamanho dos logs do projeto aberto. Critério de aceite: salvar valida os caminhos (RN-04) e persiste no banco; os valores passam a valer nas próximas execuções dos projetos que não têm valor próprio.
- RF-24 — Backup e restauração (seção Backup das Configurações gerais). Critério de aceite: "Fazer backup" grava num .json escolhido pelo usuário as Configurações gerais, as collections e os projetos (configurações e marcações), sem histórico nem logs; "Restaurar backup" lê o arquivo, valida tudo antes de alterar, pede confirmação, é recusado com comando em execução, substitui Configurações gerais, collections e projetos, apaga o histórico e os logs atuais e lista os projetos cuja pasta não existe na máquina.
- RF-20 — Seção "Sobre" nas Configurações gerais. Critério de aceite: mostra a versão do app e a pasta de dados.

### Ciclo de vida
- RF-21 — Fechar aba com processo rodando. Critério de aceite: pede confirmação; confirmando, encerra o processo e fecha a aba; cancelando, nada muda.
- RF-22 — Fechar o app com processos rodando. Critério de aceite: pede confirmação listando os projetos em execução; confirmando, encerra todos os processos e o backend.

### Distribuição
- RF-23 — Geração de exe portable e instalador NSIS. Critério de aceite: `scripts\publicar.bat` (sem digitar comandos) gera os dois exe localmente e, se o build der certo, grava a versão, cria e envia a tag `vX.Y.Z` e cria a release com os exe, `latest.yml` e `.blockmap` (token do GitHub em `.github-token`, fora do git; o workflow do GitHub fica como reserva manual); o app instalado abre numa máquina sem Java. `gerar-exe.bat` gera localmente e `republicar.bat` refaz uma versão que falhou.
- RF-25 — Atualização do app. Critério de aceite: ao abrir, o app empacotado consulta a última release no GitHub; o instalado baixa a nova versão em segundo plano e oferece "Reiniciar e atualizar" (pedindo para encerrar comandos em execução); o portable avisa e abre a página de download; "Verificar atualizações" em Configurações gerais › Sobre consulta na hora.

## Requisitos não funcionais
- RNF-01 — Windows 10/11 x64.
- RNF-02 — JRE mínimo (jlink) embutido no app; não exige Java instalado.
- RNF-03 — Backend escuta só em `127.0.0.1`, em porta aleatória livre.
- RNF-04 — Token aleatório gerado pelo Electron a cada inicialização e exigido em todas as chamadas REST e WebSocket; chamadas sem token válido recebem 401 / conexão recusada.
- RNF-05 — Renderer com `contextIsolation: true` e `nodeIntegration: false`; o preload expõe apenas porta, token, seletor de pasta, seletor de arquivo .xml, salvar/abrir o arquivo de backup e confirmação de fechamento.
- RNF-06 — Valores que entram na linha de comando são validados (números, caminhos existentes); `*.opts` são texto livre do próprio usuário.
- RNF-07 — Saída do terminal enviada em lotes pelo WebSocket; terminal com limite de linhas em memória; o arquivo de log guarda a saída completa.
- RNF-08 — Banco SQLite e logs em `%APPDATA%\DevRunner`, tanto no portable quanto no instalado.
- RNF-09 — Exe sem assinatura de código; o README documenta o aviso do SmartScreen.

## Regras de negócio
- RN-01 — Um comando por vez por projeto: com processo rodando, os botões de ação do projeto ficam desabilitados; projetos diferentes rodam em paralelo. O backend recusa uma segunda execução no mesmo projeto.
- RN-02 — Cada execução gera um arquivo `.log` próprio e um registro no banco com status RODANDO, OK (código 0), ERRO (código ≠ 0) ou INTERROMPIDO (parada pelo usuário).
- RN-03 — Nada é apagado automaticamente; limpeza de logs só manual e nunca apaga a execução em andamento.
- RN-04 — Configuração global: pasta do Maven deve conter `bin\mvn.cmd`; settings.xml deve existir; JDK padrão (se informado) deve conter `bin\java.exe`. Campos podem ficar vazios: pasta do Maven vazia = `mvn` do PATH do ambiente (ações Maven recusadas se não houver `mvn` no PATH); settings.xml vazio = settings padrão do Maven; JDK vazio = JAVA_HOME/PATH do ambiente.
- RN-05 — Projeto: nome obrigatório e único (sem diferenciar maiúsculas); pasta existente, não cadastrada em outro projeto e com o marcador do tipo (`pom.xml` ou `package.json`); JDK do projeto (se informado) deve conter `bin\java.exe`; pasta do Maven do projeto (se informada) deve conter `bin\mvn.cmd`; settings.xml do projeto (se informado) deve existir.
- RN-06 — Java: JDK do projeto, ou JDK padrão, ou o do sistema (nessa ordem) define `JAVA_HOME` e o início do `PATH` do processo; opções da JVM do projeto sobrescrevem as padrão; pasta do Maven e settings.xml do projeto sobrescrevem os gerais. Comandos: Run = `java <opts> -jar target\<jar>`; Maven = `<pastaMaven>\bin\mvn.cmd [-s <settings>] <goals>` (sem pasta do Maven: `mvn` do PATH; sem settings: sem `-s`), com goals = `spring-boot:run` (Spring Boot run) ou as fases marcadas no painel Maven, na ordem do lifecycle, mais `-DskipTests` se "Pular testes" estiver marcado. Run exige um `.jar` em `target\`.
- RN-07 — Angular: install = `npm install [--maxsockets N] <opções do install>`; build = `npm run build <opções do build>`; serve = `serve -s <dist> [-l porta] <opções do serve>`; npm run = `npm run <script> [-- --port N]` (script existente no package.json, nome sem caracteres especiais); Instalar serve = `npm install -g serve@<versão|latest>`. maxsockets e porta do serve têm padrões 3 e 4201 no cadastro; vazio = sem o parâmetro; maxsockets 1–1000; portas 1–65535. Serve exige `serve` instalado e uma pasta com `index.html` em `dist\`.
- RN-08 — Painel npm: os passos marcados rodam um processo por vez, na ordem install → build → serve; cada passo só inicia se o anterior terminar com código 0. Com build marcado, a pasta dist do serve é resolvida depois do build.
- RN-09 — Excluir projeto remove o cadastro; histórico e logs só são apagados se o usuário confirmar; a pasta do projeto nunca é apagada.

## Modelo de dados (entidades e relacionamentos)
- **ConfiguracaoGlobal** (registro único): pastaMaven, settingsXml, jdkPadrao, javaOptsPadrao.
- **Colecao**: id, nome (único), ordem, recolhida. Na primeira inicialização com collections é criada a "Geral" com os projetos existentes.
- **Projeto**: id, nome, tipo (JAVA | ANGULAR), colecao, ordem, pasta, jdk, javaOpts, pastaMaven, settingsXml, mavenObjetivos, mavenPularTestes, installMaxsockets, installOpts, buildOpts, servePort, serveOpts, npmPassos, npmScript, npmScriptPorta, dataCadastro.
- **Execucao**: id, projeto, acao, comando, pasta, inicio, fim, codigoSaida, status (RODANDO | OK | ERRO | INTERROMPIDO), caminhoLog.
- Colecao 1:N Projeto; Projeto 1:N Execucao.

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
