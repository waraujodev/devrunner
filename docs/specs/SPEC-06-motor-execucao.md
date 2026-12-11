# SPEC-06 — Motor de execução

Stack: Java + Angular
Depende de: SPEC-05
Cobre: RF-13 (backend), RF-14 (backend), RN-01, RN-02, RNF-07

## Objetivo
Executar um comando de um projeto via `cmd`, gravando log e registro no banco, transmitindo a saída pelo WebSocket e permitindo parar.

## Backend
- Entidade `Execucao`: `id`, `projeto` (ManyToOne), `acao`, `comando`, `pasta`, `inicio`, `fim`, `codigoSaida`, `status` (enum `RODANDO` | `OK` | `ERRO` | `INTERROMPIDO`), `caminhoLog`.
- `ExecucaoService` (uso interno pelas ações da SPEC-07): `iniciar(projeto, acao, comando, envExtra, aoTerminar)`:
  - Recusa (400 "Já existe um comando em execução neste projeto.") se o projeto tiver execução RODANDO (RN-01); controle em memória por projeto.
  - `ProcessBuilder("cmd", "/s", "/c", "\"" + comando + "\"")`, pasta do projeto, `redirectErrorStream(true)`, env extra (JAVA_HOME/PATH).
  - Log em `<pasta-dados>/logs/<projetoId>/<yyyy-MM-dd_HH-mm-ss-SSS>_<acao>.log` com cabeçalho (projeto, ação, comando, pasta, início) e rodapé (fim, duração, código).
  - Thread de leitura copia bytes para o log e para um buffer; a cada ~50 ms (ou 32 KB) publica um lote no WebSocket.
  - Ao terminar: grava `fim`, `codigoSaida` e status (OK se 0, ERRO se ≠ 0, INTERROMPIDO se parado pelo usuário); publica evento de fim; chama `aoTerminar(execucao)` (usado pelo Build + Serve).
  - Na inicialização do backend, execuções que ficaram RODANDO viram INTERROMPIDO.
- `parar(execucaoId)`: encerra a árvore (`ProcessHandle.descendants()` + `destroyForcibly()` no processo e filhos); marca INTERROMPIDO.
- Mensagens WebSocket (JSON, para todas as sessões):
  - `{ "tipo": "inicio", "execucao": {...} }`
  - `{ "tipo": "saida", "execucaoId": 1, "projetoId": 2, "dados": "<texto UTF-8>" }`
  - `{ "tipo": "fim", "execucao": {...} }`
- Contrato:
  - `POST /api/execucoes/{id}/parar` — 204; 400 se não estiver rodando.
  - `GET /api/projetos/{id}/execucoes` — lista da mais recente para a mais antiga.
  - `GET /api/execucoes/{id}/log` — texto do arquivo (`text/plain; charset=UTF-8`); 404 se o arquivo não existir.
- DTO `ExecucaoResponse`: `id, projetoId, acao, comando, pasta, inicio, fim, codigoSaida, status, duracaoSegundos`.

## Regras
- RN-01, RN-02 e RNF-07 conforme o PRD.

## Critérios de aceite
- [ ] `mvn -q compile` passa.
- [ ] Segunda execução no mesmo projeto é recusada enquanto a primeira roda.
- [ ] Parar encerra processo e filhos e grava INTERROMPIDO.
- [ ] Log em arquivo contém a saída completa com cabeçalho e rodapé.
