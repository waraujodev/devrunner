# SPEC-09 — Histórico na aba e status na lista

Stack: Java + Angular
Depende de: SPEC-08
Cobre: RF-05 (status), RF-16

## Objetivo
Mostrar o histórico de execuções na aba e o status de cada projeto na lista.

## Backend
- `GET /api/projetos` passa a incluir `ultimaExecucao` (`ExecucaoResponse` ou `null`) em cada projeto.

## Frontend
- Lista de projetos:
  - Indicador animado (`codicon-loading` girando) quando a última execução está RODANDO.
  - Cor do nome/marcador pela última execução: OK verde, ERRO vermelho, INTERROMPIDO amarelo; sem execução, padrão.
  - Tooltip: pasta e "Ação — status — há X min".
  - Atualizada pelos eventos `inicio`/`fim` do WebSocket, sem recarregar a lista inteira.
- Aba do projeto: painel "Histórico" recolhível (lateral direita ou abaixo da barra de ações) listando ação, início (dd/MM HH:mm:ss), duração e status (ícone colorido), da mais recente para a mais antiga; atualizado em `inicio`/`fim`.
  - Selecionar uma execução anterior carrega `GET /execucoes/{id}/log` no terminal (indicando "Log de <ação> em <data>"); a execução em andamento volta ao vivo ao selecioná-la ou ao iniciar outra.

## Critérios de aceite
- [ ] `mvn -q compile` e `ng build` passam.
- [ ] Lista mostra indicador durante execução e cor da última execução depois.
- [ ] Histórico lista as execuções e abre o log de uma anterior no terminal.
