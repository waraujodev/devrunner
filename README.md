# DevRunner

Aplicativo para Windows x64 que organiza e executa projetos Java/Maven, projetos Angular/npm e arquivos BAT. Cada projeto tem uma aba com ações, terminal e histórico de execuções.

## Download

Na página de [versões publicadas](https://github.com/waraujodev/devrunner/releases), escolha uma edição:

| Arquivo | Como usar |
| --- | --- |
| `DevRunner-<versao>-setup.exe` | Instala para o usuário atual e cria atalhos no menu Iniciar e na área de trabalho. O app baixa atualizações em segundo plano e instala ao sair ou ao escolher **Reiniciar e atualizar**. |
| `DevRunner-<versao>-portable.exe` | Executa sem instalação. Quando houver uma atualização, clique em **Baixar** na barra de status e substitua o executável pelo novo. |

Os executáveis são distribuídos sem assinatura digital, por isso o Windows SmartScreen pode exibir um aviso. O Java incluído no aplicativo é usado pelo backend. Para executar seus projetos, instale as ferramentas exigidas por eles, como JDK e Maven ou Node.js e npm.

## Uso

### Cadastrar e organizar projetos

1. Abra **Projetos** na barra lateral. Se precisar de um grupo, clique em **Nova collection**.
2. Clique no **+** da collection e selecione a pasta. O DevRunner procura `pom.xml` para Java/Maven e `package.json` para Angular/npm. Se encontrar os dois, pede que você escolha o tipo. Em pastas sem esses arquivos, oferece os arquivos `.bat` disponíveis para cadastro.
3. Clique no nome do projeto para abrir sua aba. Para mover um projeto, arraste-o para outra collection. Clique com o botão direito para abrir as opções do projeto ou da collection.

### Executar comandos

- **Java/Maven** — marque as fases desejadas no painel **Maven**, como `clean` e `package`, e clique em **Executar fases Maven**. **Pular testes** acrescenta `-DskipTests`. Depois de gerar um JAR executável em `target`, use **Executar JAR**. Para iniciar um projeto com o plugin do Spring Boot, use **Spring Boot run** em **Ações**.
- **Angular/npm** — no painel **npm**, marque as etapas **Install**, **Build** e **Serve** que deseja rodar e clique em **Executar**. **Serve** publica os arquivos gerados pelo build com o pacote `serve`, disponível pelo botão **Instalar serve global**. Em **Ações**, escolha um script do `package.json` e clique em **npm run**. Preencha a porta desse painel se o script aceitar `--port`. Os campos de porta e `maxsockets` são salvos no projeto. Deixe o campo vazio para omitir o parâmetro.
- **BAT** — escolha o arquivo no cadastro e execute-o pelo painel **Ações**. Se precisar preencher **Argumentos**, separe-os com espaços e use aspas duplas em valores com espaços, como `"C:\Meus Projetos\entrada.txt"`.

### Acompanhar execuções

O terminal mostra a saída ao vivo. Use **Parar** para encerrar o comando e seus processos filhos. Cada projeto executa um comando por vez, e projetos diferentes podem rodar em paralelo. Ao fechar uma aba ou o app com atividade em andamento, o DevRunner pede confirmação antes de encerrar os processos.

Em **Histórico**, selecione uma execução anterior para consultar o log. Clique novamente na execução selecionada ou escolha a execução em andamento para voltar à saída ao vivo. Na lista de projetos, verde indica sucesso, vermelho indica erro e amarelo indica interrupção. Um ícone animado indica execução em andamento.

**Limpar tela**, quando disponível, limpa a visualização do terminal. Para apagar registros de execução, use a limpeza de logs nas configurações do projeto ou em **Configurações gerais › Manutenção**.

### Configurar projetos e ferramentas

Abra **Configurações do projeto** pela engrenagem da aba ou, para BAT, pelo menu de contexto do projeto. Os valores de JDK, pasta do Maven e `settings.xml` definidos no projeto têm prioridade sobre **Configurações gerais**. Na ausência desses valores, o Maven usa o `mvn` do `PATH` e seu `settings.xml` padrão. O comando Maven usa o Java do ambiente, conforme `JAVA_HOME` e `PATH`, e **Executar JAR** usa o `java` do `PATH`. As opções da JVM configuradas no DevRunner se aplicam a **Executar JAR**.

Em **Configurações gerais › Sobre**, clique em **Verificar atualizações** para consultar novas versões.

### Fazer ou restaurar um backup

Em **Configurações gerais › Backup**, clique em **Fazer backup** para exportar as configurações gerais, as collections e os cadastros de projetos em JSON. O arquivo guarda as configurações e os caminhos cadastrados. Os arquivos dos projetos, o histórico e os logs ficam fora do backup.

Antes de usar **Restaurar backup**, pare as execuções. A restauração substitui as configurações, as collections e os projetos atuais e apaga o histórico e os logs de execução existentes.

## Dados locais

O instalador e o portable usam a pasta `%APPDATA%\DevRunner`:

| Caminho relativo | Conteúdo |
| --- | --- |
| `devrunner.db` | Banco SQLite com configurações, collections, projetos e histórico. |
| `logs\<id-projeto>\` | Arquivos de log das execuções do projeto. |
| `logs\devrunner-backend.log` | Log do backend. |

Quem usava a versão de terminal [v1.0.0](https://github.com/waraujodev/devrunner/releases/tag/v1.0.0) precisa cadastrar os projetos novamente. A importação de `projetos.ini` e `config.properties` não está disponível.

## Desenvolvimento

Use Windows, JDK 17+, Maven 3.9+ e uma versão do Node.js compatível com o Angular do projeto: 22.22.3+ na linha 22, 24.15.0+ na linha 24 ou 26.0.0+. O workflow de release usa Node.js 24.

Na raiz do repositório:

```powershell
npm ci
npm ci --prefix frontend
npm run dev
```

O modo de desenvolvimento compila o Electron e o backend, inicia o Angular em uma porta livre e abre o aplicativo. O backend usa o `java` do `PATH`. **F12** abre as ferramentas de desenvolvedor. O atalho `scripts\dev.bat` instala as dependências que faltarem e inicia o ambiente.

- `npm run build:backend`, `npm run build:frontend` e `npm run build:electron` compilam os componentes separadamente.
- `npm run dist` empacota o instalador e o portable em `release\`, com um runtime Java gerado pelo `jlink`.

| Pasta | Responsabilidade |
| --- | --- |
| `backend/` | Spring Boot, API REST, WebSocket e persistência SQLite. |
| `frontend/` | Interface Angular. |
| `electron/` | Processo principal, preload e tela de carregamento. |
| `scripts/` | Desenvolvimento, empacotamento e publicação. |
| `docs/` | Documentação de produto, especificações e guia de publicação. |

Ao iniciar, o Electron escolhe uma porta livre para o backend em `127.0.0.1` e gera um token de sessão para as chamadas REST e a conexão WebSocket.

## Publicar uma versão

Use `scripts\gerar-exe.bat` para gerar os executáveis localmente. Para publicar uma nova versão, use `scripts\publicar.bat` a partir da `main` atualizada. O [guia de publicação](docs/Publicar-versao.md) detalha os pré-requisitos e os procedimentos de publicação e recuperação.

## Licença

[MIT](LICENSE).
