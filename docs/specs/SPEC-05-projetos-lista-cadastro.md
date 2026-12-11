# SPEC-05 — Projetos: lista e cadastro

> **Atualizado depois desta SPEC:** as barras de ações fixas viraram os painéis Ações, Maven e npm (botões na barra de ferramentas da direita), maxsockets e portas passaram a ser gravados pelos próprios painéis, e os rótulos estilo `.ini` (`java.opts`, `serve.port` etc.) foram trocados por nomes legíveis. O comportamento atual está em `docs/prd.md` e `docs/layout.md`; o texto abaixo é o registro do que foi implementado na época.

Stack: Java + Angular
Depende de: SPEC-04
Cobre: RF-02, RF-05 (nome e ícone), RF-06, RN-05

## Objetivo
Cadastrar projetos a partir de uma pasta, listá-los na side bar e abrir a aba de cada um.

## Backend
- Entidade `Projeto`: `id`, `nome`, `tipo` (enum `JAVA` | `ANGULAR`), `pasta`, `jdk`, `javaOpts`, `installMaxsockets`, `installOpts`, `buildOpts`, `servePort`, `serveOpts`, `dataCadastro`. Campos opcionais como texto vazio.
- `ProjetoRepository`, `ProjetoService`, `ProjetoController`, DTOs.
- Contrato:
  - `GET /api/projetos` — lista ordenada por nome (sem diferenciar maiúsculas).
  - `GET /api/projetos/{id}`.
  - `POST /api/projetos/detectar` — request `{ pasta }`; response `{ pasta (normalizada), nomeSugerido, tipos: ["JAVA","ANGULAR"] }` (tipos possíveis pela presença de `pom.xml` / `package.json`); 400 se a pasta não existir, já estiver cadastrada ou não tiver nenhum marcador.
  - `POST /api/projetos` — request `{ nome, tipo, pasta }`; cria com padrões Angular `installMaxsockets=3`, `servePort=4201`; response o projeto.
  - `PUT /api/projetos/{id}` — request com todos os campos editáveis (usado na SPEC-10).
- Validações (RN-05): nome obrigatório e único (case-insensitive); pasta existente, não cadastrada em outro projeto, com o marcador do tipo; `jdk` (se informado) com `bin\java.exe`.

## Frontend
- `ProjetosService` (HTTP + estado da lista com signal/BehaviorSubject).
- `ProjetoListaComponent` dentro da side bar: itens com ícone do tipo (Java: `codicon-coffee`; Angular: `codicon-symbol-class` ou SVG simples), nome; clique abre a aba do projeto (`TabsService`); botão `+` (`codicon-add`) no título "PROJETOS".
- Fluxo de cadastro: `selecionarPasta()` → `detectar` → se dois tipos, diálogo de escolha → diálogo com nome sugerido editável → `POST` → atualiza lista e abre a aba. Erros exibidos em diálogo/aviso.
- `ProjetoAbaComponent` (placeholder): cabeçalho com nome, tipo e pasta (ações e terminal na SPEC-08).
- Componente de diálogo modal reutilizável (estilo VS Code: caixa central, botões primário/secundário).

## Critérios de aceite
- [ ] `mvn -q compile` e `ng build` passam.
- [ ] Pasta sem `pom.xml`/`package.json` é recusada com mensagem.
- [ ] Pasta com os dois marcadores pergunta o tipo.
- [ ] Nome duplicado ou pasta já cadastrada é recusado.
- [ ] Projeto cadastrado aparece na lista e sua aba abre; clicar de novo foca a mesma aba.
