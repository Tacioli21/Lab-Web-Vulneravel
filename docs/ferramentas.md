# 🧰 Ferramentas para o lab

Comece só com o navegador. As outras ferramentas entram quando você sentir falta delas.

## 1. DevTools do navegador (F12): o essencial
| Aba | Para quê |
|---|---|
| **Elements** | Ver o HTML real da página, inclusive comentários escondidos |
| **Console** | Rodar JS: `document.cookie`, `atob("...")`, `btoa("...")` |
| **Network** | Ver cada requisição e resposta: cabeçalhos, cookies, corpo |
| **Application** (Chrome/Edge) ou **Armazenamento** (Firefox) | Ver e editar cookies e localStorage |

## 2. curl: requisições na mão
```bash
curl -i http://127.0.0.1:3000/robots.txt
curl -i -X POST -d "usuario=admin' --&senha=x" http://127.0.0.1:3000/login
curl -i -H "Cookie: sessao=COLE_AQUI" http://127.0.0.1:3000/admin
```
(`curl` já vem no Windows 10/11.)

## 3. Proxy de interceptação (próximo passo)
- **Burp Suite Community** (grátis) ou **OWASP ZAP** (open source).
- Ficam entre o navegador e o site: você pausa a requisição, edita e reenvia.
- Bom para treinar: o **Repeater** (reenviar requisições mudando um campo) e o **Intruder** (testar vários ids no desafio 05).

## 4. Referências
- OWASP Top 10: https://owasp.org/Top10/
- PortSwigger Web Security Academy (grátis, com labs): https://portswigger.net/web-security
- OWASP Cheat Sheets (como corrigir): https://cheatsheetseries.owasp.org/
