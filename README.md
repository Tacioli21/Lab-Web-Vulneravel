<div align="center">

# 🥖 Lab Web Vulnerável: Padaria Pão Quente

**Um site de padaria fictício, cheio de falhas de propósito, para treinar segurança web na prática.**

![Node](https://img.shields.io/badge/node-%E2%89%A522.13-339933?style=for-the-badge&logo=node.js&logoColor=white)
![Dependências](https://img.shields.io/badge/depend%C3%AAncias-zero-0A66C2?style=for-the-badge)
![OWASP](https://img.shields.io/badge/OWASP-Top_10-B3261E?style=for-the-badge)

</div>

> ⚠️ **Aviso:** este projeto é **inseguro de propósito**. Rode só na sua máquina. O servidor escuta apenas em `127.0.0.1`, então ninguém na sua rede o acessa. Use as técnicas daqui **somente** em ambientes seus ou com autorização por escrito.

## 🚀 Como rodar

### Jeito mais fácil (Windows)
Dê **dois cliques** em `ABRIR-LAB.bat`. Ele liga o site e abre o navegador sozinho em http://127.0.0.1:3000.
Para a versão corrigida, use `ABRIR-LAB-SEGURO.bat` (porta 3001).
**Deixe a janela preta aberta** enquanto estuda: fechar a janela desliga o site.

### Pelo terminal

Só é preciso o [Node.js](https://nodejs.org) 22.13 ou mais novo. Não há `npm install`: o projeto não tem dependências e usa o SQLite que já vem no Node.

```bash
npm start          # modo VULNERÁVEL  → http://127.0.0.1:3000
npm run seguro     # modo SEGURO: as mesmas telas, com as falhas corrigidas
npm test           # confere que cada ataque funciona no vulnerável e falha no seguro
```

O banco fica na memória: **reiniciar o servidor apaga tudo** e começa do zero.
Conta de estudante: `aluno` / `aluno123`.

### Não consigo acessar?
| Sintoma | Causa e solução |
|---|---|
| "Não é possível acessar esse site" / `ERR_CONNECTION_REFUSED` | O servidor não está ligado. Abra o `ABRIR-LAB.bat` e mantenha a janela aberta. |
| A janela abre e fecha na hora | Falta o Node.js 22.13 ou mais novo. Instale em https://nodejs.org e tente de novo. |
| `EADDRINUSE` na janela | O lab já está aberto em outra janela. Use essa ou feche-a antes. |
| Abri pelo celular ou outro PC | Não funciona, de propósito: o lab só aceita conexões do próprio computador. |
| Abri o link do GitHub | O GitHub só guarda o código. O site roda no seu PC: baixe o projeto (Code → Download ZIP) e use o `.bat`. |

## 🎯 Desafios

Cada desafio esconde uma `FLAG{...}`. Envie as que achar na página **Placar** (`/placar`).
As anotações de cada um ficam em [`docs/desafios/`](docs/desafios), com dicas e solução escondidas: só abra se travar!

| # | Falha | OWASP 2021 | Dificuldade | Anotações |
|---|---|---|---|---|
| 01 | SQL Injection no login | A03 Injection | ⭐ | [abrir](docs/desafios/01-sqli-login.md) |
| 02 | SQL Injection com UNION | A03 Injection | ⭐⭐ | [abrir](docs/desafios/02-sqli-union.md) |
| 03 | XSS refletido | A03 Injection | ⭐ | [abrir](docs/desafios/03-xss-refletido.md) |
| 04 | XSS armazenado | A03 Injection | ⭐⭐ | [abrir](docs/desafios/04-xss-armazenado.md) |
| 05 | IDOR | A01 Broken Access Control | ⭐ | [abrir](docs/desafios/05-idor.md) |
| 06 | Path Traversal | A01 Broken Access Control | ⭐⭐ | [abrir](docs/desafios/06-path-traversal.md) |
| 07 | Cookie de sessão forjado | A07 Auth Failures | ⭐⭐ | [abrir](docs/desafios/07-cookie-forjado.md) |
| 08 | Informação exposta (robots.txt) | A05 Misconfiguration | ⭐ | [abrir](docs/desafios/08-informacao-exposta.md) |
| 09 | CSRF | A01 Broken Access Control | ⭐⭐⭐ | [abrir](docs/desafios/09-csrf.md) |

Sugestão de ordem: 08 → 05 → 01 → 03 → 04 → 07 → 06 → 02 → 09.

## 🧠 Como estudar com este lab

1. **Ataque** no modo vulnerável e ache a flag.
2. **Leia o código**: no [`server.mjs`](server.mjs), cada falha está marcada com `[VULN-N]` e a correção com `[FIX-N]`.
3. **Confirme a correção**: rode `npm run seguro` e tente o mesmo ataque.
4. **Anote** o que aprendeu em [`docs/MINHAS-NOTAS.md`](docs/MINHAS-NOTAS.md).

Ferramentas úteis: [`docs/ferramentas.md`](docs/ferramentas.md).

## 🗂️ Estrutura

```
server.mjs            o site inteiro (rotas, falhas e correções)
publico/              CSS e JS do navegador
arquivos/             downloads "públicos" do site
config/segredo.txt    o que não deveria ser baixável (desafio 06)
ferramentas/          "site atacante" do desafio de CSRF
testes/               testes automáticos dos exploits (npm test)
docs/                 anotações de estudo
```

## ⚖️ Ética

Conteúdo para **fins educacionais**. Atacar sistemas sem autorização é crime no Brasil (Lei 12.737/2012) e na maioria dos países. Para treinar além deste lab, use plataformas feitas para isso: PortSwigger Web Security Academy, TryHackMe, Hack The Box, OWASP Juice Shop.

---
Parte dos meus estudos de [Cibersegurança](https://github.com/Tacioli21/Ciberseguranca).
