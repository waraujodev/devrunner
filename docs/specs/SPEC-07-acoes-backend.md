# SPEC-07 — Ações Java e Angular no backend

> **Atualizado depois desta SPEC:** as barras de ações fixas viraram os painéis Ações, Maven e npm (botões na barra de ferramentas da direita), maxsockets e portas passaram a ser gravados pelos próprios painéis, e os rótulos estilo `.ini` (`java.opts`, `serve.port` etc.) foram trocados por nomes legíveis. O comportamento atual está em `docs/prd.md` e `docs/layout.md`; o texto abaixo é o registro do que foi implementado na época.

Stack: Java + Angular
Depende de: SPEC-06
Cobre: RF-09, RF-10, RF-11, RF-12 (backend), RN-06, RN-07, RN-08, RNF-06

## Objetivo
Montar e disparar os comandos de cada ação, listar opções (jars, pastas dist) e expor a prévia do comando.

## Backend
- Enum `Acao`: `JAVA_RUN`, `SPRING_BOOT_RUN`, `CLEAN_PACKAGE`, `CLEAN_PACKAGE_SKIP_TESTS`, `CLEAN_INSTALL`, `CLEAN_INSTALL_SKIP_TESTS`, `NPM_INSTALL`, `NPM_BUILD`, `SERVE`, `BUILD_SERVE`, `INSTALAR_SERVE` — cada uma com rótulo e tipo de projeto.
- `ComandoService` monta o comando (RN-06, RN-07), com aspas em caminhos que têm espaço ou caracteres especiais do cmd:
  - Java run: `java <javaOpts efetivo> -jar "target\<jar>"`; Maven: `"<pastaMaven>\bin\mvn.cmd" -s "<settings>" <goals>`.
  - JDK efetivo (projeto → padrão → sistema): env `JAVA_HOME` e `PATH` iniciando por `<jdk>\bin`.
  - Angular: `npm install [--maxsockets N] <installOpts>`, `npm run build <buildOpts>`, `serve -s "<dist>" [-l porta] <serveOpts>`, `npm install -g serve`.
- Validações antes de executar (400 com mensagem): Maven/settings válidos (RN-04) para ações Maven; JDK válido; jar existente; `maxsockets` inteiro 1–1000 e `porta` 1–65535 quando informados; `serve` instalado (`where serve`); pasta dist com `index.html`.
- Build + Serve (RN-08): executa Build; no `aoTerminar`, se código 0, inicia Serve com os mesmos parâmetros (nova execução); senão, não inicia.
- Contrato:
  - `GET /api/projetos/{id}/acoes` — `[{ acao, rotulo, comando }]` com o comando de prévia (jar/dist como `<jar>`/`<dist>` e maxsockets/porta do projeto) para o tooltip (RF-12).
  - `GET /api/projetos/{id}/jars` — nomes dos `.jar` em `target\` (ordenados).
  - `GET /api/projetos/{id}/dists` — pastas relativas sob `dist\` que contêm `index.html` (ordenadas).
  - `POST /api/projetos/{id}/executar` — request `{ acao, jar?, dist?, maxsockets?, porta? }` (`maxsockets`/`porta`: string; vazio = sem o parâmetro; ausente = valor do projeto); response `ExecucaoResponse`.

## Critérios de aceite
- [ ] `mvn -q compile` passa.
- [ ] Ação Maven sem configuração válida retorna 400 com mensagem clara.
- [ ] Porta `0` ou `abc` retorna 400.
- [ ] Build + Serve só inicia o Serve quando o Build termina com 0.
- [ ] `GET /acoes` retorna os comandos de prévia corretos para Java e Angular.
