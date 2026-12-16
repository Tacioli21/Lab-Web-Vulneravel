# 01 · SQL Injection no login

**OWASP:** A03:2021 – Injection · **Dificuldade:** ⭐ · **Flag:** aparece no `/admin`

## Objetivo
Entrar como **admin** sem saber a senha. Ela é aleatória e muda sempre que o servidor reinicia.

## Onde olhar
Formulário em `/login`. Tente digitar uma aspa simples (`'`) no usuário e veja o que acontece.

<details><summary>💡 Dica 1</summary>

A mensagem de erro mostra um pedaço do SQL. Imagine como a consulta está montada no servidor:
`SELECT * FROM usuarios WHERE usuario = '???' AND senha = '???'`
</details>

<details><summary>💡 Dica 2</summary>

Em SQL, `--` começa um comentário, e tudo o que vem depois é ignorado.
</details>

<details><summary>✅ Solução</summary>

Usuário: `admin' --` · Senha: qualquer coisa.

A consulta vira:
```sql
SELECT * FROM usuarios WHERE usuario = 'admin' --' AND senha = 'x'
```
A checagem da senha virou comentário. Outra opção é `' OR 1=1 --`, que retorna todas as linhas, e o primeiro usuário da tabela é o admin.
</details>

## Por que acontece
O servidor **concatena** o texto digitado direto no SQL ([`server.mjs`](../../server.mjs), procure `[VULN-1]`). Para o banco, dado e comando viram a mesma coisa.

## Como corrigir (`[FIX-1]`)
- **Consultas parametrizadas** (`WHERE usuario = ?`): o valor nunca é interpretado como SQL.
- Guardar só o **hash** da senha (scrypt/bcrypt/argon2) e comparar o hash.
- Não mostrar mensagens de erro do banco para o usuário.
