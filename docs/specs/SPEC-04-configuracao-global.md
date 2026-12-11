# SPEC-04 — Configuração global e Sobre

> **Atualizado depois desta SPEC:** as barras de ações fixas viraram os painéis Ações, Maven e npm (botões na barra de ferramentas da direita), maxsockets e portas passaram a ser gravados pelos próprios painéis, e os rótulos estilo `.ini` (`java.opts`, `serve.port` etc.) foram trocados por nomes legíveis. O comportamento atual está em `docs/prd.md` e `docs/layout.md`; o texto abaixo é o registro do que foi implementado na época.

Stack: Java + Angular
Depende de: SPEC-03
Cobre: RF-19, RF-20, RN-04

## Objetivo
Persistir e editar a configuração global e mostrar versão e pasta de dados.

## Backend
- Entidade `ConfiguracaoGlobal` (registro único, id fixo 1): `pastaMaven`, `settingsXml`, `jdkPadrao`, `javaOptsPadrao` (texto, podem ser vazios). Criada vazia se não existir.
- `ConfiguracaoGlobalRepository`, `ConfiguracaoGlobalService`, `ConfiguracaoGlobalController`, DTOs de request/response.
- Contrato:
  - `GET /api/configuracao` — response `{ pastaMaven, settingsXml, jdkPadrao, javaOptsPadrao }`.
  - `PUT /api/configuracao` — request igual; response igual; 400 `{ mensagem }` em validação.
- Validações (RN-04), só para campos preenchidos: `pastaMaven` deve conter `bin\mvn.cmd`; `settingsXml` deve ser arquivo existente; `jdkPadrao` deve conter `bin\java.exe`. Caminhos são normalizados (absolutos, sem aspas).

## Frontend
- `ConfiguracaoComponent` (conteúdo da aba Configuração), estilo de "Settings" do VS Code:
  - Seção "Maven": pasta do Maven, settings.xml. Seção "Java": JDK padrão, java.opts padrão. Botões de pasta usam `window.devrunner.selecionarPasta()` (para settings.xml, campo de texto).
  - Botão Salvar; mensagens de erro do backend exibidas junto ao formulário; confirmação visual de sucesso.
  - Seção "Sobre": versão (`GET /api/status`) e pasta de dados.
- `ConfiguracaoService` (HTTP).

## Critérios de aceite
- [ ] `mvn -q compile` e `ng build` passam.
- [ ] Salvar com pasta do Maven sem `bin\mvn.cmd` mostra erro e não grava.
- [ ] Valores salvos reaparecem ao reabrir o app.
- [ ] "Sobre" mostra versão e pasta de dados.
