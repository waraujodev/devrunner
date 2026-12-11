# SPEC-01 — Backend base

Stack: Java + Angular
Depende de: nenhuma
Cobre: RNF-03, RNF-04, RNF-08

## Objetivo
Criar o projeto Spring Boot em `backend/`, com SQLite na pasta de dados, escutando só em 127.0.0.1 e exigindo token em REST e WebSocket.

## Backend
- `backend/pom.xml`: Spring Boot 3.x (Java 17), `spring-boot-starter-web`, `spring-boot-starter-data-jpa`, `spring-boot-starter-websocket`, `spring-boot-starter-validation`, `org.xerial:sqlite-jdbc`, `org.hibernate.orm:hibernate-community-dialects`. `finalName` = `devrunner-backend` (gera `backend/target/devrunner-backend.jar`).
- Pacote base `io.github.waraujodev.devrunner`.
- `application.properties`:
  - `server.address=127.0.0.1`; porta vem de `--server.port` (o Electron passa uma porta livre).
  - Datasource `jdbc:sqlite:${devrunner.pasta-dados}/devrunner.db`, dialeto `org.hibernate.community.dialect.SQLiteDialect`, `ddl-auto=update`.
  - `devrunner.pasta-dados` padrão `${APPDATA}/DevRunner`; pasta criada na inicialização se não existir (logs em `<pasta-dados>/logs`).
  - `devrunner.token` lido da variável de ambiente `DEVRUNNER_TOKEN` (obrigatória; sem ela a aplicação não sobe).
- Filtro de token: toda requisição `/api/**` exige o header `X-DevRunner-Token` igual ao token; senão 401. Requisições `OPTIONS` (preflight) passam.
- CORS liberado para qualquer origem em `/api/**` (o renderer roda em `http://localhost:4200` no dev e `file://` empacotado; a proteção é o token).
- WebSocket puro (sem STOMP) em `/ws`; o handshake exige `?token=` válido, senão recusa. Nesta SPEC só registra o endpoint e um handler que guarda as sessões abertas (a publicação de mensagens vem na SPEC-06).
- Contrato: `GET /api/status` — response `{ "versao": "2.0.0", "pastaDados": "C:\\Users\\...\\AppData\\Roaming\\DevRunner" }` (versão do `pom.xml`).
- Tratamento de erros global (`@RestControllerAdvice`): erros de validação/negócio → 400 `{ "mensagem": "..." }`; não encontrado → 404.

## Regras
- Nenhum endpoint responde sem token.
- Escuta exclusivamente em 127.0.0.1.

## Critérios de aceite
- [ ] `mvn -q compile` em `backend/` passa.
- [ ] Com `DEVRUNNER_TOKEN=abc`, `GET /api/status` sem header → 401; com `X-DevRunner-Token: abc` → 200 com versão e pasta.
- [ ] O banco `devrunner.db` é criado na pasta de dados.
- [ ] Conexão em `/ws` sem token é recusada.
