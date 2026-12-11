# Publicar uma nova versão

A publicação é feita com scripts de duplo clique, sem digitar comandos. Os executáveis são gerados **na sua máquina**, e o script cria a release no GitHub e envia estes arquivos:

- `DevRunner-X.Y.Z-setup.exe`: instalador. Essa versão se atualiza sozinha.
- `DevRunner-X.Y.Z-portable.exe`: um único exe, sem instalar. Essa versão avisa que há versão nova e leva à página de download.
- `latest.yml` e `DevRunner-X.Y.Z-setup.exe.blockmap`: arquivos que a atualização automática da versão instalada usa.

O repositório precisa ser **público** para que outras pessoas baixem os executáveis e para que o app consiga consultar as novas versões. Hoje a API pública do GitHub responde "Not Found" para o repositório, o que indica que ele está privado.

## Scripts (pasta `scripts\`)

| Script | Para quê |
|---|---|
| `gerar-exe.bat` | Só gera o instalador e o portable em `release\`, para testar. Não envia nada. |
| `publicar.bat` | Gera e publica uma nova versão. |
| `republicar.bat` | Gera e publica de novo a versão atual (ex.: a anterior saiu com defeito ou incompleta). |

## Token do GitHub (só na primeira vez)

Na primeira publicação, o script explica como criar o token, abre a página do GitHub, pede o token e o grava no arquivo `.github-token`, na raiz do projeto. Esse arquivo está no `.gitignore` e nunca vai para o repositório. Para trocar o token, edite ou apague o arquivo.

Para criar o token:
1. Vá em GitHub › Settings › Developer settings › Personal access tokens › Fine-grained tokens › Generate new token.
2. Em Repository access, marque só este repositório.
3. Em Permissions › Repository permissions › Contents, escolha "Read and write".

## Passo a passo para publicar

1. Tenha o trabalho mesclado na `main`, commitado e enviado ao GitHub. O script confere isso e para com uma explicação se faltar algo.
2. Rode `scripts\publicar.bat`. Ele:
   1. mostra a versão atual e a última publicada e pergunta qual versão publicar:

      | Opção | Quando | Exemplo |
      |---|---|---|
      | 0 — Versão atual | a versão do `package.json` ainda não foi publicada (só aparece nesse caso) | publica `2.0.0` como está |
      | 1 — Correção | conserto de bug, sem mudança de uso | `2.0.0` → `2.0.1` |
      | 2 — Funcionalidade | algo novo e compatível | `2.0.1` → `2.1.0` |
      | 3 — Grande | quebra de compatibilidade (ex.: formato dos dados) | `2.1.0` → `3.0.0` |
      | 4 — Digitar | qualquer outra versão `X.Y.Z` | `2.5.0` |

      A versão precisa ser maior que a última publicada. O script não precisa ser alterado de uma versão para outra.

   2. pede confirmação e grava a versão no `package.json` e no `backend/pom.xml` (na opção 0 não há o que gravar);
   3. gera os executáveis, o que leva alguns minutos. **Se o build falhar, a versão gravada é desfeita e nada vai para o GitHub**;
   4. faz o commit `Versão X.Y.Z` (exceto na opção 0), cria a tag `vX.Y.Z` e envia os dois ao GitHub;
   5. cria a release, com notas geradas a partir dos commits, e envia os 4 arquivos, mostrando o progresso;
   6. abre a página da release. Se quiser, edite as notas por lá.

## Se algo der errado

- **O build falhou:** nada foi enviado. Corrija, faça o commit, envie e rode o `publicar.bat` de novo.
- **A release saiu com defeito ou o envio parou no meio:**
  1. corrija na `main`, faça o commit e envie;
  2. rode `scripts\republicar.bat`. Ele gera a versão do `package.json` de novo, apaga a release e a tag antigas no GitHub e publica outra vez no commit atual.
- **A versão já está em uso pelas pessoas:** prefira publicar a próxima versão de correção em vez de republicar.

## Reserva: gerar no GitHub

O workflow `.github/workflows/release.yml` não roda mais sozinho. Se quiser gerar pelo GitHub em vez da sua máquina, vá em Actions › Release › Run workflow e informe a versão. A versão precisa estar na `main` e sem tag ou release existente. Esse build é bem mais lento, por causa da compressão dos executáveis.

## Como os usuários recebem as atualizações

- **Instalado (setup.exe):**
  - alguns segundos depois de abrir, o app verifica o GitHub e, se houver versão nova, baixa em segundo plano;
  - quando o download termina, a barra de status mostra "Versão X disponível — Reiniciar e atualizar";
  - ao clicar, o app pede para encerrar os comandos em execução, fecha, instala e abre na versão nova;
  - se a pessoa não clicar, a atualização é instalada na próxima vez que o app for fechado.
- **Portable:** a barra de status mostra "Versão X disponível — Baixar", que abre a página da release. Basta baixar o novo `portable.exe` e usar no lugar do antigo. Os dados ficam em `%APPDATA%\DevRunner` e não se perdem.
- **Verificação manual:** em **Configurações gerais › Sobre**, o botão "Verificar atualizações" consulta na hora.

## Problemas comuns

- **"O token salvo não serve" ou erro 401, 403 ou 404 ao criar a release:** o token expirou, não tem este repositório selecionado (em repositório privado, o GitHub responde 404 nesse caso) ou não tem a permissão *Contents: Read and write*. O script confere o token antes de gerar e oferece colar outro na hora. Também dá para apagar o `.github-token` e rodar de novo.
- **O build deu certo, mas o envio falhou:** rode o `republicar.bat`. Ele percebe que os executáveis da versão já estão em `release\`, oferece usá-los sem gerar de novo e cria a release.
- **Aviso do SmartScreen:** é esperado, porque os executáveis não são assinados. Clique em "Mais informações" e depois em "Executar assim mesmo".
- **O app não vê a versão nova:** confira se o repositório é público e se a release não está marcada como *draft* ou *pre-release*.
