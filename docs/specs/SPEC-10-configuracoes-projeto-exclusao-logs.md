# SPEC-10 — Configurações do projeto, exclusão e limpeza de logs

> **Atualizado depois desta SPEC:** as barras de ações fixas viraram os painéis Ações, Maven e npm (botões na barra de ferramentas da direita), maxsockets e portas passaram a ser gravados pelos próprios painéis, e os rótulos estilo `.ini` (`java.opts`, `serve.port` etc.) foram trocados por nomes legíveis. O comportamento atual está em `docs/prd.md` e `docs/layout.md`; o texto abaixo é o registro do que foi implementado na época.

Stack: Java + Angular
Depende de: SPEC-09
Cobre: RF-07, RF-08, RF-17, RF-18, RN-03, RN-09

## Objetivo
Editar e excluir projetos e limpar logs por projeto ou de todos.

## Backend
- `PUT /api/projetos/{id}` (criado na SPEC-05) aplica RN-05 a todos os campos; `installMaxsockets` (vazio ou 1–1000) e `servePort` (vazio ou 1–65535) validados.
- `DELETE /api/projetos/{id}?apagarHistorico=true|false` — 400 se houver execução RODANDO; com `apagarHistorico=true`, apaga execuções e arquivos de log do projeto; sem, mantém os arquivos e apaga só os registros (necessário pela FK) — os arquivos ficam em `logs/<id>/`.
- `DELETE /api/projetos/{id}/execucoes` — apaga registros e arquivos das execuções do projeto, exceto a RODANDO; response `{ apagados, mantidos }` (mantidos = arquivos em uso).
- `DELETE /api/execucoes` — o mesmo para todos os projetos.

## Frontend
- Botão Configurações (`codicon-gear`) na aba abre o formulário do projeto (painel dentro da aba, substituindo terminal/histórico até fechar):
  - Comuns: nome, pasta (com seletor).
  - Java: JDK (seletor; vazio = padrão global), java.opts (placeholder mostra o padrão global).
  - Angular: install.maxsockets, install.opts, build.opts, serve.port, serve.opts, com textos de ajuda e exemplos (`--legacy-peer-deps`, `-- --configuration=production`, `--no-clipboard`).
  - Salvar (erros do backend junto ao formulário; atualiza lista, título da aba e campos maxsockets/porta da barra).
  - "Limpar logs do projeto" (confirmação + resultado).
  - "Excluir projeto" (zona de perigo): confirmação; diálogo pergunta se apaga histórico e logs; ao concluir fecha a aba e atualiza a lista.
- Menu de contexto (botão direito) na lista: Abrir, Excluir projeto (mesmo fluxo).
- Configuração global: botão "Limpar logs de todos os projetos" (confirmação + resultado).

## Critérios de aceite
- [ ] `mvn -q compile` e `ng build` passam.
- [ ] Editar com nome duplicado ou porta inválida mostra erro e não grava.
- [ ] Excluir com processo rodando é recusado; sem, remove da lista e fecha a aba; a pasta do projeto permanece.
- [ ] Limpar logs mantém a execução em andamento e informa quantos foram apagados.
