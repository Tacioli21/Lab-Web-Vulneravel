# 05 · IDOR (Insecure Direct Object Reference)

**OWASP:** A01:2021 – Broken Access Control · **Dificuldade:** ⭐ · **Flag:** no pedido de outra pessoa

## Objetivo
Ver um pedido que **não é seu**.

## Onde olhar
Entre como `aluno` e abra **Meus pedidos**. Repare na URL.

<details><summary>✅ Solução</summary>

O aluno tem os pedidos 4 e 5. Troque a URL para `/pedido?id=1`: é o pedido do admin, com a flag na observação.

Ferramentas como o Burp Intruder automatizam isso, testando os ids de 1 a 10 000.
</details>

## Por que acontece
O servidor busca o pedido **só pelo id** (`[VULN-5]`). Ele confere se você está logado (**autenticação**), mas não se o pedido é seu (**autorização**).

## Como corrigir (`[FIX-5]`)
Sempre filtrar pelo dono: `WHERE id = ? AND usuario_id = ?`. Usar ids aleatórios (UUID) dificulta adivinhar, mas **não** substitui a checagem.
