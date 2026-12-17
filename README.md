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

1. Na barra vertical à esquerda, clique no ícone de arquivos (**Projetos**). Para criar um grupo, clique em **Nova collection**, no topo do painel que se abre.
2. Clique no **+** da collection e selecione a pasta. O DevRunner procura `pom.xml` para Java/Maven e `package.json` para Angular/npm. Se encontrar os dois, pede que você escolha o tipo. Em pastas sem esses arquivos, oferece os arquivos `.bat` disponíveis para cadastro.
3. Clique no nome do projeto para abrir sua aba. Para mover um projeto, arraste-o para outra collection. Clique com o botão direito para abrir as opções do projeto ou da collection.

### Executar comandos

Com a aba do projeto aberta, procure a barra de ferramentas vertical à direita da janela. Passe o mouse sobre um ícone para ver seu nome.

- **Ações** é o primeiro botão dessa barra e tem um ícone de triângulo. Para Java, use **Spring Boot run**. Para Angular, selecione um script do `package.json` e clique em **npm run**. Para BAT, preencha **Argumentos** se necessário e clique em **Executar**. Use aspas duplas em argumentos com espaços.
- **Maven**, representado por uma lista de tarefas, aparece em projetos Java e permite selecionar fases como `clean` e `package` e rodá-las com **Executar fases Maven**. Marque **Pular testes** quando necessário. Se já houver um JAR executável em `target`, use **Executar JAR**.
- **npm**, representado por uma caixa, aparece em projetos Angular e permite selecionar **Install**, **Build** e **Serve** e rodar as etapas com **Executar**. **Serve** publica os arquivos gerados pelo build e usa o pacote disponível pelo botão **Instalar serve global**.

### Acompanhar execuções

O terminal exibe a saída ao vivo. Use **Parar** para encerrar o comando e seus processos filhos e **Limpar tela**, quando disponível, para limpar a visualização. Cada projeto executa um comando por vez, e projetos diferentes podem rodar em paralelo. Ao fechar uma aba ou o app com uma execução ativa, o DevRunner pede confirmação antes de encerrar os processos.

Na barra da direita, clique no ícone de relógio com seta (**Histórico**). No painel, clique em uma execução anterior para ver seu log. Clique nela novamente ou selecione a execução em andamento para voltar à saída ao vivo.

### Barra de status

Na parte inferior da janela, a barra de status mostra o nome e a pasta do projeto ativo, o comando em execução, quando houver, e a versão do DevRunner. Ela também pode exibir o resumo dos logs do projeto e avisos de atualização.

### Configurações gerais

Abra **Configurações gerais** pela engrenagem na base da barra vertical à esquerda. Ali você define os padrões de JDK, Maven, `settings.xml` e opções da JVM. O valor definido no projeto tem prioridade sobre o padrão geral. Quando ambos ficam vazios, o DevRunner usa o ambiente e os padrões das ferramentas. Por exemplo, o Maven é procurado primeiro na pasta indicada no projeto, depois na pasta indicada nas Configurações gerais e, por fim, no `PATH` do Windows.

Para ajustar um projeto, abra **Configurações do projeto** pela engrenagem na barra vertical à direita. Em projetos BAT, clique com o botão direito no projeto na lista à esquerda e escolha **Configurações do projeto**. As Configurações gerais também permitem ajustar a barra de status, limpar logs em **Manutenção** e verificar atualizações em **Sobre**.

#### Fazer ou restaurar um backup

Em **Configurações gerais › Backup**, use **Fazer backup** para exportar as configurações gerais, as collections e os cadastros de projetos em JSON. Os arquivos dos projetos, o histórico e os logs ficam fora do backup.

Pare as execuções antes de usar **Restaurar backup**. A restauração substitui as configurações, as collections e os cadastros atuais e apaga o histórico e os logs de execução existentes.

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
