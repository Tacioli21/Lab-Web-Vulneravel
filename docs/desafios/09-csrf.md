# 09 · CSRF (Cross-Site Request Forgery)

**OWASP:** A01:2021 – Broken Access Control · **Dificuldade:** ⭐⭐⭐ · **Flag:** aparece no seu perfil

## Objetivo
Fazer um **outro site** mudar o e-mail da vítima na padaria, sem ela perceber.

## Como montar o ataque
1. Com o lab rodando (`npm start`), entre como `aluno`.
2. Em outro terminal, suba o "site malicioso": `npm run atacante`.
3. No **mesmo navegador**, abra `http://127.0.0.1:4000` e clique em "Resgatar bolo".
4. Volte ao seu perfil na padaria.

<details><summary>✅ O que aconteceu</summary>

O [`ferramentas/csrf.html`](../../ferramentas/csrf.html) tem um formulário escondido que faz `POST` para `http://127.0.0.1:3000/perfil/email`. O navegador manda junto o **cookie da vítima**, e o servidor não tem como saber que o pedido não veio do próprio site. O e-mail vira `hacker@malvado.lab`. Com isso, o atacante poderia pedir "esqueci a senha" e tomar a conta.

Desafio extra: modifique o `csrf.html` para enviar o formulário sozinho, sem clique (`document.forms[0].submit()`).
</details>

> ℹ️ Por que um servidor na porta 4000 e não um arquivo aberto direto? Navegadores modernos aplicam `SameSite=Lax` por padrão, o que bloqueia esse ataque vindo de **outro site** (*site* = domínio). As portas 3000 e 4000 em `127.0.0.1` contam como o *mesmo site*, mas são *origens* diferentes. Isso simula um subdomínio comprometido, um caso real em que o `SameSite` não protege.

## Como corrigir (`[FIX-9]`)
- **Token CSRF**: um valor secreto em cada formulário, que um site externo não consegue ler.
- Cookie com `SameSite=Strict`.
- Para ações críticas (trocar e-mail ou senha), pedir a senha atual de novo.
