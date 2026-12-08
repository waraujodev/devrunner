Quero uma ferramenta de linha de comando em Java para gerenciar e executar meus projetos locais (microserviços Java/Spring e apps Angular) no Windows.

## Contexto
- Windows, sem acesso ao PowerShell. Os comandos devem rodar via cmd.
- Uso IntelliJ e git worktree, então o mesmo serviço pode estar em várias pastas.
- Para projetos Java uso um Maven específico (mvn.cmd) com um settings.xml específico; nunca usar o mvn do PATH.
- Prefiro subir aplicações via terminal (java -jar / serve) para economizar memória.
- Prefiro soluções simples, sem overengineering.

## Requisitos técnicos
- Um único arquivo src\DevRunner.java, executado direto com `java src\DevRunner.java` a partir da raiz (source-file mode, sem compilação prévia e sem Maven/Gradle).
- Sem dependências externas, só a JDK.
- Verifique a versão do Java com `java -version` e use apenas recursos compatíveis com ela.
- Crie também um devrunner.bat na raiz que só execute `java src\DevRunner.java` a partir da própria pasta (`cd /d %~dp0`), para eu abrir com duplo clique.
- Configuração global em config\config.properties:
  - maven.cmd = pasta principal do Maven (o programa usa bin\mvn.cmd dentro dela)
  - maven.settings = caminho completo do settings.xml
  - java.opts = opções da JVM para o java -jar (ex.: -Xmx256m), pode ficar vazio
  - java.home = pasta do JDK padrão para projetos Java; vazio usa o JAVA_HOME/PATH do sistema
  Se o arquivo não existir, crie um modelo comentado e avise.
  - cores = true/false para as cores do menu (ausente = true)
- Cadastro de projetos em config\projetos.ini, uma seção por projeto (jdk e java.opts são opcionais e sobrescrevem java.home e java.opts do config):
  [auth-feature-x]
  tipo=java
  caminho=C:\dev\worktrees\auth-service-feature-x
  jdk=C:\tools\jdks\temurin-21
  java.opts=-Xmx512m

## Execução dos comandos
- Todos os comandos rodam NA MESMA JANELA do menu, bloqueando o menu até terminar.
- Use ProcessBuilder com `cmd /c <comando>`, diretório = pasta do projeto, inheritIO() e waitFor().
- Ao terminar, mostrar o código de saída e voltar ao submenu do projeto.
- Ctrl+C: o Ctrl+C usado para parar a aplicação (java -jar, spring-boot:run, serve) NÃO pode encerrar o menu. Enquanto o processo filho roda, o menu deve ignorar o Ctrl+C (por exemplo, com sun.misc.Signal/SignalHandler.SIG_IGN para "INT") e, quando o filho terminar, voltar ao menu normalmente. Teste esse comportamento e, se não funcionar no Windows, me explique a limitação e proponha a alternativa mais simples antes de seguir.

## Menu principal
1 - Listar projetos
2 - Cadastrar projeto
3 - Excluir projeto
X - Sair

### Cadastrar
- Pedir o caminho da pasta.
- Validar que a pasta existe e que o caminho ainda não foi cadastrado.
- Detectar o tipo: pom.xml = java; package.json = angular; nenhum dos dois = recusar com mensagem.
- Sugerir como nome o nome da pasta e permitir trocar (Enter aceita a sugestão).
- Não permitir nomes duplicados.

### Listar
- Mostrar a lista numerada: número, nome, tipo e caminho.
- Eu escolho pelo número e abre o submenu do tipo do projeto. 0 volta.

### Excluir
- Mostrar a lista numerada, eu escolho o número e confirmo (S/N).
- Remover apenas a seção do projetos.ini; nunca apagar a pasta.
- Se o projeto tiver logs, perguntar se apaga também os logs dele.

## Regra de exibição dos submenus
Cada opção mostra o texto e, entre parênteses, o comando completo real que será executado, já com os caminhos resolvidos. Quando o comando depender de uma escolha ainda não feita (jar ou pasta do dist), mostrar o comando com um marcador, por exemplo: java -Xmx256m -jar target\<jar>.

## Submenu de projeto Java
1 - Run (java [java.opts] -jar target\<jar>)
2 - Run Maven Spring (mvn -s <settings> spring-boot:run)
3 - Clean package pulando testes (mvn -s <settings> clean package -DskipTests)
4 - Clean package (mvn -s <settings> clean package)
5 - Clean install pulando testes (mvn -s <settings> clean install -DskipTests)
6 - Clean install (mvn -s <settings> clean install)
7 - Editar projeto (nome, pasta, JDK, java.opts)
8 - Limpar logs do projeto
0 - Voltar

- "mvn" significa sempre o maven.cmd do config.properties.
- Escolha do jar no Run: listar os .jar de target\. Se houver só um, usar direto. Se houver mais de um, mostrar a lista numerada e perguntar qual usar. Se não houver nenhum, avisar para rodar um clean package antes.

## Submenu de projeto Angular
1 - Install (npm install --maxsockets 3)
2 - Build (npm run build)
3 - Serve (serve -s dist\<pasta>)
4 - Build + Serve (npm run build && serve -s dist\<pasta>)
5 - Editar projeto (nome, pasta)
6 - Limpar logs do projeto
7 - Instalar serve global (npm install -g serve)
0 - Voltar

- Editar projeto: Enter mantém o valor atual; "-" volta ao padrão do config (JDK e java.opts). Valida tudo antes de gravar; ao renomear, move a pasta de logs.

- Escolha da pasta no Serve: listar as pastas candidatas dentro de dist\ que contêm index.html, incluindo subníveis como dist\app\browser (Angular 17+). Se houver só uma, usar direto. Se houver mais de uma, mostrar a lista numerada e perguntar. Se não houver nenhuma, avisar para rodar o build antes.
- No Build + Serve, a escolha da pasta acontece depois que o build terminar com sucesso; se o build falhar, não rodar o serve.
- Se o serve não estiver instalado, avisar e sugerir a opção 7 do submenu Angular.

## Tratamento de erros
- Entrada inválida no menu: avisar e mostrar o menu de novo, sem encerrar o programa.
- Mensagens claras quando um arquivo ou caminho do config.properties não existir.

## Regras gerais
- Se surgir qualquer dúvida durante a implementação, pergunte antes de decidir.
- Ao final, explique em poucas linhas como usar e mostre um exemplo de config.properties preenchido.