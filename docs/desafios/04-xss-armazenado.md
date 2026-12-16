# 04 · XSS armazenado

**OWASP:** A03:2021 – Injection (Cross-Site Scripting) · **Dificuldade:** ⭐⭐ · **Flag:** a mesma do 03

## Objetivo
Deixar um script **salvo** no site, que roda para **todo mundo** que abrir a página.

## Onde olhar
Comentários dos produtos (é preciso estar logado: `aluno` / `aluno123`).

<details><summary>💡 Dica</summary>

Muitos filtros procuram só por `<script>`. Existem outros jeitos de rodar JS, como atributos de evento (`onerror`, `onload`, `onmouseover`).
</details>

<details><summary>✅ Solução</summary>

Comente:
```html
<img src=x onerror="alert(document.cookie)">
```
A imagem não carrega, o `onerror` dispara, e o script roda para qualquer visitante, inclusive o admin.
</details>

## Por que é pior que o refletido
No refletido, a vítima precisa clicar num link preparado. No armazenado, basta **visitar** uma página normal do site.

## Como corrigir (`[FIX-4]`)
Escapar na **saída** (na hora de exibir), além de CSP. Se o site precisar aceitar HTML formatado, use uma biblioteca de *sanitização* (ex.: DOMPurify) em vez de inventar um filtro.
