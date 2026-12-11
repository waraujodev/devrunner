# Publicar uma nova versão

A publicação é feita com scripts de duplo clique, sem digitar comandos. O script envia uma tag `vX.Y.Z` ao GitHub, e o workflow `.github/workflows/release.yml` gera os executáveis e cria a release com:

- `DevRunner-X.Y.Z-setup.exe`: instalador. Essa versão se atualiza sozinha.
- `DevRunner-X.Y.Z-portable.exe`: um único exe, sem instalar. Essa versão avisa que há versão nova e leva à página de download.
- `latest.yml` e `*.blockmap`: arquivos que a atualização automática da versão instalada usa.

O repositório precisa ser público, para que qualquer pessoa baixe os executáveis e o app consiga consultar as novas versões.

## Scripts (pasta `scripts\`)

| Script | Para quê |
|---|---|
| `gerar-exe.bat` | Gera o instalador e o portable na sua máquina (pasta `release\`), para testar antes de publicar. |
| `publicar.bat` | Publica uma nova versão. |
| `republicar.bat` | Refaz uma versão cujo build falhou no GitHub. |

## Passo a passo para publicar

1. Tenha o trabalho mesclado na `main`, commitado e enviado ao GitHub. O script confere isso e para com uma explicação se faltar algo.
2. Opcional: rode `scripts\gerar-exe.bat` e teste os executáveis da pasta `release\`.
3. Rode `scripts\publicar.bat`. Ele:
   1. mostra a versão atual e a última publicada;
   2. pergunta qual versão publicar:

      | Opção | Quando | Exemplo |
      |---|---|---|
      | 0 — Versão atual | a versão do `package.json` ainda não foi publicada (só aparece nesse caso) | publica `2.0.0` como está |
      | 1 — Correção | conserto de bug, sem mudança de uso | `2.0.0` → `2.0.1` |
      | 2 — Funcionalidade | algo novo e compatível | `2.0.1` → `2.1.0` |
      | 3 — Grande | quebra de compatibilidade (ex.: formato dos dados) | `2.1.0` → `3.0.0` |
      | 4 — Digitar | qualquer outra versão `X.Y.Z` | `2.5.0` |

      A versão precisa ser maior que a última publicada. O script não precisa ser alterado de uma versão para outra.

   3. pede confirmação e grava a versão no `package.json` e no `backend/pom.xml` (na opção 0 não há o que gravar);
   4. faz o commit `Versão X.Y.Z` (exceto na opção 0), cria a tag `vX.Y.Z` e envia ao GitHub;
   5. abre a página do **Actions** no navegador.
4. Aguarde o build, que leva alguns minutos. Ao terminar, a versão aparece em **Releases**, com notas geradas a partir dos commits. Se quiser, edite a release para complementar as notas.

## Se o build falhar

1. Abra o job com erro no **Actions** e veja o motivo.
2. Corrija na `main`, faça o commit e envie ao GitHub.
3. Rode `scripts\republicar.bat` e confirme a versão. Ele:
   - apaga a release com defeito: sozinho, se o GitHub CLI (`gh`) estiver instalado, ou abrindo a página para você apagar;
   - apaga a tag;
   - envia a tag de novo no commit atual.

Se a versão publicada tiver defeito e já houver gente usando, não reaproveite o número: publique a próxima versão de correção.

## Como os usuários recebem as atualizações

- **Instalado (setup.exe):**
  - alguns segundos depois de abrir, o app verifica o GitHub e, se houver versão nova, baixa em segundo plano;
  - quando o download termina, a barra de status mostra "Versão X disponível — Reiniciar e atualizar";
  - ao clicar, o app pede para encerrar os comandos em execução, fecha, instala e abre na versão nova;
  - se a pessoa não clicar, a atualização é instalada na próxima vez que o app for fechado.
- **Portable:** a barra de status mostra "Versão X disponível — Baixar", que abre a página da release. Basta baixar o novo `portable.exe` e usar no lugar do antigo. Os dados ficam em `%APPDATA%\DevRunner` e não se perdem.
- **Verificação manual:** em **Configurações gerais › Sobre**, o botão "Verificar atualizações" consulta na hora.

## Problemas comuns

- **Erro de permissão ao criar a release:** em Settings › Actions › General › Workflow permissions, marque "Read and write permissions".
- **Aviso do SmartScreen:** é esperado, porque os executáveis não são assinados. Clique em "Mais informações" e depois em "Executar assim mesmo".
- **O app não vê a versão nova:** confira se a release não está marcada como *draft* ou *pre-release* e se o repositório é público.
