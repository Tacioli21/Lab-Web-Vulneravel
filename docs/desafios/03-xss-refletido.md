# 03 · XSS refletido

**OWASP:** A03:2021 – Injection (Cross-Site Scripting) · **Dificuldade:** ⭐ · **Flag:** num cookie

## Objetivo
Fazer a página executar **JavaScript seu** e mostrar os cookies do navegador.

## Onde olhar
A página de busca repete o que você digitou: "Resultados para: ...".

<details><summary>💡 Dica</summary>

E se o que você digitou for uma tag HTML? Teste `<b>oi</b>` primeiro.
</details>

<details><summary>✅ Solução</summary>

Busque por:
```html
<script>alert(document.cookie)</script>
```
ou abra direto a URL `http://127.0.0.1:3000/busca?q=<script>alert(document.cookie)</script>`.

O alerta mostra `pista=FLAG{xss_rouba_cookie}` e também o cookie `sessao`. Num ataque real, em vez de `alert` o script enviaria o cookie para o servidor do atacante, e quem clicasse no link teria a **sessão roubada**.
</details>

## Por que acontece
O termo da busca é inserido no HTML **sem escape** (`[VULN-3]`). E os cookies não têm `HttpOnly`, então o JavaScript consegue lê-los.

## Como corrigir (`[FIX-3]`)
- **Escapar** a saída: `<` vira `&lt;`, `>` vira `&gt;`, e assim por diante (função `escaparHtml`).
- Cookie de sessão com `HttpOnly`.
- Cabeçalho **Content-Security-Policy** bloqueando scripts inline (defesa em profundidade).
