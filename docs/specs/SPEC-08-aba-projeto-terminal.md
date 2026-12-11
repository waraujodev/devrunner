# SPEC-08 — Aba do projeto: ações e terminal

> **Atualizado depois desta SPEC:** as barras de ações fixas viraram os painéis Ações, Maven e npm (botões na barra de ferramentas da direita), maxsockets e portas passaram a ser gravados pelos próprios painéis, e os rótulos estilo `.ini` (`java.opts`, `serve.port` etc.) foram trocados por nomes legíveis. O comportamento atual está em `docs/prd.md` e `docs/layout.md`; o texto abaixo é o registro do que foi implementado na época.

Stack: Java + Angular
Depende de: SPEC-07
Cobre: RF-09, RF-10, RF-11, RF-12, RF-13, RF-14, RF-15, RN-01 (interface)

## Objetivo
Transformar a aba do projeto em barra de ações + terminal somente leitura alimentado pelo WebSocket.

## Frontend
- `WebSocketService`: conecta em `ws://127.0.0.1:<porta>/ws?token=<token>`, reconecta se cair, expõe streams de `inicio`, `saida` e `fim` por projeto.
- `ProjetoAbaComponent`:
  - Barra horizontal de ações no topo (estilo toolbar do VS Code): botões com ícone + rótulo; tooltip com o comando de `GET /acoes` (RF-12).
    - Java: Run (`codicon-play`), Spring Boot run (`codicon-run-all`), separador, Clean package, Clean package sem testes, Clean install, Clean install sem testes (`codicon-package`/`codicon-tools`).
    - Angular: Install + campo maxsockets (largura pequena, pré-preenchido com o valor do projeto), Build, Serve + campo porta, Build + Serve, Instalar serve global.
  - À direita da barra: Parar (`codicon-debug-stop`, habilitado só com execução rodando), Limpar tela (`codicon-clear-all`), Configurações do projeto (`codicon-gear`, ação na SPEC-10).
  - Botões de ação desabilitados enquanto o projeto tem execução RODANDO (RN-01); estado reidratado ao abrir a aba (última execução via `GET /execucoes`).
  - Run: se `GET /jars` tiver mais de um, diálogo de escolha; um, usa direto; nenhum, erro. Serve e Build + Serve: idem com `GET /dists` (para Build + Serve a escolha da dist acontece depois do build: o backend usa a única existente ou, se várias, a interface pede a escolha antes de disparar — usar a lista atual de dists; se vazia antes do build, deixar o backend escolher a única após o build e retornar erro se houver várias).
  - Erros 400 do backend exibidos como aviso na aba.
- `TerminalComponent` (xterm.js + addon fit): somente leitura (`disableStdin`), tema escuro, `scrollback` 10000; escreve cabeçalho (comando, pasta) no `inicio`, dados na `saida` e resumo colorido no `fim` (status, código, duração); ajusta ao redimensionar.
- Um terminal por aba de projeto; o conteúdo é preservado ao trocar de aba (componente mantido vivo ou buffer por projeto).

## Critérios de aceite
- [ ] `ng build` passa.
- [ ] Botões corretos por tipo de projeto, com tooltip do comando.
- [ ] Saída aparece em tempo real com cores; terminal não aceita digitação.
- [ ] Parar interrompe e mostra o resumo INTERROMPIDO; Limpar só limpa a tela.
- [ ] Botões ficam desabilitados durante a execução e voltam ao terminar.
- [ ] Diálogo de jar/dist só aparece com mais de uma opção.
