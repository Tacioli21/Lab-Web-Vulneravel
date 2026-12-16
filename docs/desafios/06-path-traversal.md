# 06 · Path Traversal

**OWASP:** A01:2021 – Broken Access Control · **Dificuldade:** ⭐⭐ · **Flag:** num arquivo de configuração

## Objetivo
Baixar um arquivo que **não está** na lista de downloads.

## Onde olhar
A página `/arquivos` e os links `/download?arquivo=...`.

<details><summary>💡 Dica</summary>

`..` significa "a pasta de cima". Os downloads ficam em `arquivos/`. O que mais existe na pasta do projeto? (Tem uma pasta chamada `config`.)
</details>

<details><summary>✅ Solução</summary>

`/download?arquivo=../config/segredo.txt`

Também funciona `../server.mjs`, que baixa o código-fonte do site.
</details>

> 🔒 **Trava do laboratório:** no modo vulnerável o servidor **nunca** sai da pasta do projeto. Isso é para o lab não expor arquivos pessoais do seu PC. Num servidor real sem essa trava, daria para ler `C:\Windows\win.ini` ou `/etc/passwd`.

## Como corrigir (`[FIX-6]`)
- Usar só o **nome** do arquivo (`path.basename`) e resolver o caminho final.
- Confirmar que o caminho final continua **dentro** da pasta permitida.
- Melhor ainda: uma lista fixa de arquivos permitidos, ou ids no banco em vez de nomes.
