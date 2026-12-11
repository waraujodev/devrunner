# SPEC-03 — Frontend base e layout

Stack: Java + Angular
Depende de: SPEC-02
Cobre: RF-01, RF-02, RF-03

## Objetivo
Projeto Angular em `frontend/` com o layout inspirado no VS Code (tema Dark+), sem rotas, e o serviço de acesso ao backend.

## Frontend
- `frontend/`: Angular (versão estável atual), standalone components, SCSS, sem router. Build de produção com `baseHref` `./` (carregado via `file://`).
- Dependência `@vscode/codicons` (ícones).
- Tema: variáveis CSS com a paleta Dark+ (fundo editor `#1e1e1e`, side bar `#252526`, activity bar `#333333`, abas `#2d2d2d`/ativa `#1e1e1e`, borda `#3c3c3c`, texto `#cccccc`, destaque `#007acc`, erro `#f14c4c`, sucesso `#89d185`, aviso `#cca700`); fonte do sistema (Segoe UI) e monoespaçada para terminal.
- Tipos do preload: `src/app/core/devrunner-api.d.ts` declarando `window.devrunner`.
- `ApiService` (core): base `http://127.0.0.1:<porta>/api`, header `X-DevRunner-Token` em todas as chamadas (interceptor); em `ng serve` sem Electron, lê porta/token de `localStorage` para facilitar o dev.
- Componentes:
  - `ActivityBarComponent`: botões Projetos (`codicon-files`) e Configuração (`codicon-settings-gear`, na base da barra); botão ativo destacado.
  - `SideBarComponent`: painel ao lado da Activity Bar, título "PROJETOS" (conteúdo na SPEC-05); oculto/visível ao clicar de novo em Projetos.
  - `TabsComponent` + `TabsService`: lista de abas abertas (`{ id, titulo, icone, tipo: 'projeto' | 'configuracao' }`), aba ativa, abrir (foca se já aberta), fechar; área de conteúdo mostra o componente da aba ativa.
  - Placeholder de aba: "Configuração" (conteúdo na SPEC-04).
  - Estado vazio da área de abas (sem abas): texto discreto "Selecione um projeto".
- Barra de status inferior (azul `#007acc`) com a versão do app (`window.devrunner.versao`).

## Critérios de aceite
- [ ] `ng build` passa.
- [ ] Activity Bar com Projetos e Configuração; Configuração abre aba "Configuração"; botão ativo destacado.
- [ ] Abas abrem, focam se já abertas e fecham pelo `x`.
- [ ] Cores e ícones seguem o Dark+ / Codicons.
