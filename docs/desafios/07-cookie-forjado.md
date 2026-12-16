# 07 · Cookie de sessão forjado

**OWASP:** A07:2021 – Identification and Authentication Failures / A08 – Integrity Failures · **Dificuldade:** ⭐⭐ · **Flag:** no `/admin`

## Objetivo
Virar admin **sem** usar SQL Injection, só mexendo no seu próprio cookie.

## Onde olhar
Entre como `aluno`, abra o DevTools (F12) → **Application** (Chrome/Edge) ou **Armazenamento** (Firefox) → Cookies → `sessao`.

<details><summary>💡 Dica</summary>

Só letras e números, começando com `eyJ`? Isso é **base64** de um texto que começa com `{"`. Tente decodificar no console: `atob("...")`.
</details>

<details><summary>✅ Solução</summary>

O cookie é `{"id":4,"usuario":"aluno","papel":"cliente"}` em base64. No console do navegador:
```js
document.cookie = "sessao=" + btoa('{"id":4,"usuario":"aluno","papel":"admin"}') + "; path=/";
```
Recarregue a página: aparece o link **Admin**. O servidor confiou no `papel` que veio do cookie.
</details>

## Como corrigir (`[FIX-7]`)
- **Assinar** o cookie (HMAC com um segredo do servidor). Se alguém mudar uma letra, a assinatura não bate.
- Ou guardar só um id de sessão aleatório e manter os dados no servidor.
- Nunca decidir permissões com base no que o cliente mandou: busque o papel no **banco**.
- Flags do cookie: `HttpOnly`, `SameSite=Strict` e `Secure` (em HTTPS).
