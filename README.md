# DevRunner

Aplicativo desktop para Windows que cadastra e executa projetos locais Java/Maven e Angular/npm numa interface inspirada no VS Code: lista de projetos à esquerda, uma aba por projeto com botões de ação e um terminal com a saída colorida.

Não exige Java instalado: o app já leva um Java próprio para o backend. Para executar os seus projetos, a máquina continua precisando das ferramentas deles (JDK, Maven, Node/npm).

## Download

Na página de [Releases](https://github.com/waraujodev/devrunner/releases), baixe uma das opções:

- `DevRunner-<versao>-setup.exe`: instalador (por usuário, com atalhos no menu Iniciar e na área de trabalho).
- `DevRunner-<versao>-portable.exe`: executável único, sem instalação.

Os executáveis não são assinados. Na primeira execução o Windows SmartScreen pode mostrar "O Windows protegeu o computador": clique em **Mais informações** e depois em **Executar assim mesmo**.

A versão de terminal (v1) continua disponível na release `v1.0.0`.

## Uso

- **Projetos** (primeiro ícone da barra à esquerda): lista dos projetos cadastrados. O botão `+` abre o seletor de pasta; o tipo é detectado por `pom.xml` (Java) ou `package.json` (Angular). Clique num projeto para abrir a aba dele; botão direito para abrir ou excluir.
  - Bolinha verde/vermelha/amarela: última execução OK, com erro ou interrompida. Ícone girando: comando em execução.
- **Aba do projeto**:
  - Barra de ações. Java: Run, Spring Boot run, Clean package/install com e sem testes. Angular: Install (campo maxsockets), Build, Serve (campo porta), Build + Serve, Instalar serve global. O tooltip de cada botão mostra o comando completo.
  - Os campos maxsockets e porta vêm com o valor do projeto; o que for digitado vale só para aquela execução. Vazio = sem o parâmetro.
  - Terminal somente leitura, com **Parar** (encerra o processo e os filhos) e **Limpar tela**.
  - **Histórico** à direita: clique numa execução anterior para ver o log dela; clique de novo (ou na execução em andamento) para voltar ao vivo.
  - Engrenagem: configurações do projeto (nome, pasta, JDK, java.opts, install.maxsockets, install.opts, build.opts, serve.port, serve.opts), limpar logs do projeto e excluir o projeto.
  - Só um comando por vez em cada projeto; projetos diferentes rodam em paralelo.
- **Configuração** (ícone de engrenagem na base da barra): pasta do Maven, settings.xml, JDK padrão, java.opts padrão, limpar logs de todos os projetos e a versão do app.
  - Campos vazios usam o ambiente: sem pasta do Maven, o `mvn` do PATH; sem settings.xml, o settings padrão do Maven; sem JDK (no projeto e no padrão), o `JAVA_HOME`/PATH do Windows.
- Fechar uma aba ou o app com comando em execução pede confirmação e encerra os processos.

## Dados

Banco SQLite e logs ficam em `%APPDATA%\DevRunner` (também na versão portable):

```
%APPDATA%\DevRunner\
  devrunner.db           configuração, projetos e histórico de execuções
  logs\<id-projeto>\     um arquivo .log por execução
  logs\devrunner-backend.log
```

Os dados da v1 (`projetos.ini` / `config.properties`) não são importados: cadastre os projetos de novo.

## Desenvolvimento

Requisitos: JDK 17+, Maven 3.9+, Node.js 22+ (LTS).

```
npm install
npm install --prefix frontend
npm run dev
```

O `npm run dev` compila o Electron e o backend, sobe o `ng serve` numa porta livre escolhida pelo sistema (não ocupa a 4200) e abre o app (em desenvolvimento o backend usa o `java` do PATH). F12 abre as ferramentas de desenvolvedor.

Atalho no Windows: `scripts\dev.bat` (duplo clique) instala as dependências que faltarem e roda o `npm run dev`.

Outros scripts:

- `npm run build:backend`, `npm run build:frontend`, `npm run build:electron`: builds separados.
- `npm run dist`: gera os executáveis em `release\` (backend, JRE mínimo via jlink, frontend, Electron e electron-builder).

Estrutura:

```
backend\     Spring Boot (REST + WebSocket, SQLite)
frontend\    Angular (interface)
electron\    processo main, preload e tela de carregamento
scripts\     jre.js (JRE mínimo), dev.js/dev.bat (modo dev), gerar-exe.bat, publicar.bat e republicar.bat (executáveis e releases)
docs\        ideia, PRD, SPECs e guia de publicação
```

Arquitetura: o Electron escolhe uma porta livre e gera um token a cada inicialização, sobe o backend em `127.0.0.1` e carrega a interface. Toda chamada REST e a conexão WebSocket exigem o token.

## Publicar uma versão

Duplo clique em `scripts\publicar.bat`, na `main` atualizada. Ele pergunta a versão, gera o instalador e o portable na sua máquina e, se o build der certo, faz o commit e a tag e cria a release no GitHub com os executáveis (usa um token guardado em `.github-token`, fora do git). Para testar antes, use `scripts\gerar-exe.bat`; se o build falhar, use `scripts\republicar.bat`. A versão instalada do app se atualiza sozinha, e a portable avisa quando há versão nova. Detalhes em [docs/Publicar-versao.md](docs/Publicar-versao.md).

## Licença

[MIT](LICENSE).
