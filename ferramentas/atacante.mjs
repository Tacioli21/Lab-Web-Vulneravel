// "Site malicioso" para o desafio de CSRF.
// Roda em http://127.0.0.1:4000 e serve ferramentas/csrf.html.
// Uso: com o lab rodando e você logado nele, rode `npm run atacante`
// e abra http://127.0.0.1:4000 no mesmo navegador.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const pasta = path.dirname(fileURLToPath(import.meta.url));
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(fs.readFileSync(path.join(pasta, 'csrf.html')));
}).listen(4000, '127.0.0.1', () => console.log('Site "atacante" em http://127.0.0.1:4000'));
