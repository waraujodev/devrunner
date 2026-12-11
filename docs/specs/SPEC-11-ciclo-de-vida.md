# SPEC-11 — Ciclo de vida: fechar aba e app com processo rodando

Stack: Java + Angular
Depende de: SPEC-10
Cobre: RF-21, RF-22

## Objetivo
Confirmar e encerrar processos ao fechar a aba de um projeto ou o app.

## Backend
- `GET /api/execucoes/rodando` — execuções com status RODANDO (com nome do projeto).
- `POST /api/execucoes/parar-todas` — para todas (204).

## Desktop (Electron)
- No `close` da janela: consulta `GET /api/execucoes/rodando` (com token); se houver, `dialog.showMessageBox` listando os projetos ("Encerrar e sair" / "Cancelar"); confirmando, chama `parar-todas`, encerra o backend e fecha; cancelando, mantém aberto. Sem execuções, fecha direto.

## Frontend
- Fechar aba de projeto com execução RODANDO: diálogo "O comando <ação> está em execução. Encerrar e fechar a aba?"; confirmando, `POST /execucoes/{id}/parar` e fecha; cancelando, nada muda.

## Critérios de aceite
- [ ] `mvn -q compile`, `ng build` e `npx tsc -p electron --noEmit` passam.
- [ ] Fechar aba com processo rodando pede confirmação e encerra o processo.
- [ ] Fechar o app com processos rodando lista os projetos, encerra todos e não deixa processos órfãos (java/node).
