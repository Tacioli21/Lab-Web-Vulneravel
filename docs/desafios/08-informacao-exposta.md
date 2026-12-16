# 08 · Informação exposta (robots.txt e backups)

**OWASP:** A05:2021 – Security Misconfiguration · **Dificuldade:** ⭐ · **Flag:** num backup esquecido

## Objetivo
Achar arquivos que o site "esqueceu" no ar.

## Onde olhar
Arquivos que todo site costuma ter, como `/robots.txt`.

<details><summary>✅ Solução</summary>

`/robots.txt` diz para os buscadores não indexarem `/backup-antigo/`. Ou seja, ele **anuncia** a pasta. Lá dentro, `credenciais.txt` tem senhas e a flag.

Na vida real, ferramentas como `gobuster` e `ffuf` testam milhares de nomes comuns (`/backup`, `/.git`, `/admin`, `.env`).
</details>

## Como corrigir (`[FIX-8]`)
- `robots.txt` **não é** controle de acesso: não liste nele o que é secreto.
- Backups, `.env`, `.git` e arquivos de teste nunca devem ficar na pasta servida pelo site.
- Desligar a listagem de diretórios no servidor web.
