# Layout da tela

Nomes usados para cada área da janela, com o componente correspondente no frontend.

```
+-- Barra de título (DevRunner — projeto) ---------------------------[_][□][X]+
+----+-----------+-----------------------------------+-----------+----+
|    |           | Faixa de abas                     |           |    |
|    |           +-----------------------------------+           |    |
| AE | Painel    |                                   | Painel    | FD |
|    | esquerdo  |                                   | direito   |    |
|    |           | Terminal                          |           |    |
|    |           |                                   |           |    |
|    |           |                                   |           |    |
+----+-----------+-----------------------------------+-----------+----+
| Barra de status                                                     |
+---------------------------------------------------------------------+
AE = Barra de atividades     FD = Barra de ferramentas
```

| Nome | Posição | Conteúdo | Componente |
|---|---|---|---|
| Barra de título | topo da janela | ícone, "DevRunner — projeto ativo" e os botões do Windows (arrasta a janela) | `app-title-bar` |
| Barra de atividades | borda esquerda | ícones Projetos e Configuração | `app-activity-bar` |
| Painel esquerdo | ao lado da barra de atividades | collections com os projetos (arrastar para mover/reordenar) | `app-side-bar` |
| Faixa de abas | topo do centro | abas abertas | `.faixa` em `app-tabs` |
| Terminal | centro | saída das execuções (ou a tela de configurações do projeto) | `app-terminal` em `app-projeto-aba` |
| Painel direito | ao lado da barra de ferramentas | Ações, Maven, npm ou Histórico (um por vez) | `app-acoes-painel`, `app-maven-painel`, `app-npm-painel`, `app-historico-painel` |
| Barra de ferramentas | borda direita | ícones Ações, Maven (só aparece em projeto Java), npm (só aparece em projeto Angular) e Histórico | `app-tool-bar` |
| Barra de status | rodapé, sobre o fundo da janela | projeto ativo, pasta, comando em execução, logs do projeto (opcional) e versão | `app-status-bar` |

## Painel direito

A barra de ferramentas abre um painel por vez, em altura total (como no IntelliJ), sempre do projeto da aba ativa. Em todos os painéis o cabeçalho tem só o título; os botões ficam como linhas da lista, abaixo dele (estilo comum em `shared/estilos/_painel.scss`).

- **Ações**: ações avulsas (Java: Run e Spring Boot run; Angular: "npm run" com o seletor dos scripts do package.json, escolha gravada no projeto) e Parar; depois do separador, Limpar tela e Configurações do projeto. Em todos os painéis o primeiro grupo é "o que executa + Parar".
- **Maven** (projetos Java): Executar e Parar, depois "Pular testes" e as fases do lifecycle com checkbox; o Executar roda os marcados num único comando, na ordem da lista (ex.: `mvn clean install -DskipTests`). As marcações ficam gravadas no projeto.
- **npm** (projetos Angular): Executar e Parar, depois install (com maxsockets), build e serve (com porta) com checkbox, e no fim "Instalar serve global" com campo de versão (vazio = latest); o Executar roda os marcados em sequência, um processo por passo, e cada passo só inicia se o anterior terminar com sucesso. As marcações ficam gravadas no projeto.
- **Histórico**: "Limpar histórico" (apaga histórico e logs do projeto, com confirmação; a execução em andamento é mantida), depois as execuções do projeto; clicar num item mostra o log dele no terminal.

Os valores que se ajustam durante o uso ficam nos próprios painéis e são gravados no projeto na hora (checkboxes e script) ou ao sair do campo (maxsockets e portas); a tela Configurações do projeto guarda só o que muda pouco (nome, pasta, JDK, opções, settings.xml). O estado de cada projeto aberto (histórico, campos, configurações abertas etc.) fica em `ProjetoEstadoService`, compartilhado entre a aba e os painéis.

Para adicionar um novo painel:

1. Novo valor em `PainelFerramenta` (`frontend/src/app/layout/tool-bar/tool-bar.service.ts`).
2. Item em `BOTOES` de `tool-bar.component.ts`.
3. `@case` com o componente do painel em `app.component.ts`.
