// =====================================================================
//  Padaria Pão Quente: laboratório web PROPOSITALMENTE VULNERÁVEL
// ---------------------------------------------------------------------
//  Uso exclusivo para estudo, na sua própria máquina.
//  O servidor escuta só em 127.0.0.1 (não fica acessível pela rede).
//
//  Dois modos:
//    npm start       -> modo VULNERÁVEL (para atacar)
//    npm run seguro  -> modo SEGURO (mesmas telas, com as correções)
//
//  Cada falha está marcada no código com  // [VULN-N]  e a correção
//  com  // [FIX-N], para você comparar lado a lado.
// =====================================================================

import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const LAB_DIR = path.dirname(fileURLToPath(import.meta.url));
const ARQUIVOS_DIR = path.join(LAB_DIR, 'arquivos');

export const FLAGS = {
  'FLAG{sqli_login_bypass}': '01 · SQL Injection no login',
  'FLAG{sqli_union_select}': '02 · SQL Injection com UNION',
  'FLAG{xss_rouba_cookie}': '03/04 · XSS (refletido ou armazenado)',
  'FLAG{idor_pedido_alheio}': '05 · IDOR (pedido de outra pessoa)',
  'FLAG{path_traversal_ok}': '06 · Path Traversal',
  'FLAG{cookie_forjado}': '07 · Cookie de sessão forjado',
  'FLAG{robots_revela_demais}': '08 · Informação exposta (robots.txt)',
  'FLAG{csrf_sem_token}': '09 · CSRF',
};

// ---------------------------------------------------------------------
//  Banco de dados (SQLite em memória: reinicie o servidor para resetar)
// ---------------------------------------------------------------------
function criarBanco(seguro) {
  const db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE usuarios (id INTEGER PRIMARY KEY, usuario TEXT UNIQUE, senha TEXT,
                           senha_hash TEXT, email TEXT, papel TEXT, aviso TEXT);
    CREATE TABLE produtos (id INTEGER PRIMARY KEY, nome TEXT, descricao TEXT, preco REAL);
    CREATE TABLE comentarios (id INTEGER PRIMARY KEY, produto_id INTEGER, autor TEXT, texto TEXT);
    CREATE TABLE pedidos (id INTEGER PRIMARY KEY, usuario_id INTEGER, itens TEXT, total REAL, observacao TEXT);
    CREATE TABLE segredos (id INTEGER PRIMARY KEY, nome TEXT, valor TEXT);
  `);

  // A senha do admin é aleatória a cada execução: não dá para adivinhar.
  const senhaAdmin = crypto.randomBytes(18).toString('base64url');
  const contas = [
    [1, 'admin', senhaAdmin, 'admin@paoquente.lab', 'admin'],
    [2, 'maria', 'maria123', 'maria@paoquente.lab', 'cliente'],
    [3, 'joao', 'joao2024', 'joao@paoquente.lab', 'cliente'],
    [4, 'aluno', 'aluno123', 'aluno@paoquente.lab', 'cliente'],
  ];
  const insUser = db.prepare('INSERT INTO usuarios VALUES (?, ?, ?, ?, ?, ?, NULL)');
  for (const [id, u, s, e, p] of contas) {
    // [VULN-senhas] no modo vulnerável a senha fica em texto puro.
    // [FIX-senhas]  no modo seguro só guardamos um hash scrypt com salt.
    insUser.run(id, u, seguro ? '' : s, hashSenha(s), e, p);
  }

  const insProd = db.prepare('INSERT INTO produtos (nome, descricao, preco) VALUES (?, ?, ?)');
  insProd.run('Pão francês', 'Crocante por fora, macio por dentro.', 0.9);
  insProd.run('Pão de queijo', 'Receita mineira, com queijo meia-cura.', 2.5);
  insProd.run('Bolo de cenoura', 'Com cobertura de chocolate.', 28);
  insProd.run('Sonho', 'Recheado com creme de baunilha.', 6.5);
  insProd.run('Café coado', 'Copo de 200 ml.', 4);

  const insCom = db.prepare('INSERT INTO comentarios (produto_id, autor, texto) VALUES (?, ?, ?)');
  insCom.run(1, 'maria', 'Melhor pão do bairro!');
  insCom.run(3, 'joao', 'A cobertura podia ser maior.');

  const insPed = db.prepare('INSERT INTO pedidos VALUES (?, ?, ?, ?, ?)');
  insPed.run(1, 1, '50x Pão francês (estoque)', 45, 'Interno. FLAG{idor_pedido_alheio}');
  insPed.run(2, 2, '1x Bolo de cenoura', 28, 'Entregar na portaria');
  insPed.run(3, 3, '10x Pão de queijo', 25, '');
  insPed.run(4, 4, '6x Pão francês', 5.4, '');
  insPed.run(5, 4, '2x Sonho, 1x Café coado', 17, 'Sem açúcar no café');

  db.prepare('INSERT INTO segredos (nome, valor) VALUES (?, ?)').run('flag', 'FLAG{sqli_union_select}');
  db.prepare('INSERT INTO segredos (nome, valor) VALUES (?, ?)').run('chave_api_pagamentos', 'sk_lab_nao_e_real_123');
  return db;
}

function hashSenha(senha) {
  const salt = crypto.randomBytes(16);
  return salt.toString('hex') + ':' + crypto.scryptSync(senha, salt, 32).toString('hex');
}
function conferirSenha(senha, guardado) {
  const [saltHex, hashHex] = guardado.split(':');
  const calc = crypto.scryptSync(senha, Buffer.from(saltHex, 'hex'), 32);
  return crypto.timingSafeEqual(calc, Buffer.from(hashHex, 'hex'));
}

// ---------------------------------------------------------------------
//  Utilitários
// ---------------------------------------------------------------------
export function escaparHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[c]);
}

function lerCookies(req) {
  const out = {};
  for (const parte of (req.headers.cookie || '').split(';')) {
    const i = parte.indexOf('=');
    if (i > 0) out[parte.slice(0, i).trim()] = decodeURIComponent(parte.slice(i + 1).trim());
  }
  return out;
}

function lerCorpo(req) {
  return new Promise((resolve) => {
    let dados = '';
    req.on('data', (c) => { dados += c; if (dados.length > 1e5) req.destroy(); });
    req.on('end', () => resolve(Object.fromEntries(new URLSearchParams(dados))));
  });
}

// ---------------------------------------------------------------------
//  Aplicação
// ---------------------------------------------------------------------
export function criarApp({ seguro = false } = {}) {
  const db = criarBanco(seguro);
  const SEGREDO_SESSAO = crypto.randomBytes(32);
  // Mesmo no modo vulnerável, o Path Traversal fica "preso" à pasta do lab,
  // para que um erro seu nunca exponha arquivos pessoais do PC.
  const e = seguro ? escaparHtml : (s) => String(s ?? ''); // [VULN-3/4] sem escape

  // ------------------------- sessão -------------------------
  function criarCookieSessao(user) {
    const dados = Buffer.from(JSON.stringify({ id: user.id, usuario: user.usuario, papel: user.papel })).toString('base64');
    if (!seguro) {
      // [VULN-7] cookie é só JSON em base64: qualquer um pode editar.
      // [VULN-3] sem HttpOnly: JavaScript (e um XSS) consegue lê-lo.
      return `sessao=${dados}; Path=/`;
    }
    // [FIX-7] cookie assinado com HMAC; HttpOnly + SameSite=Strict.
    const assinatura = crypto.createHmac('sha256', SEGREDO_SESSAO).update(dados).digest('base64url');
    return `sessao=${dados}.${assinatura}; Path=/; HttpOnly; SameSite=Strict`;
  }

  function sessaoAtual(req) {
    const bruto = lerCookies(req).sessao;
    if (!bruto) return null;
    try {
      let dados = bruto;
      if (seguro) {
        const [d, assinatura = ''] = bruto.split('.');
        const esperada = crypto.createHmac('sha256', SEGREDO_SESSAO).update(d).digest('base64url');
        if (assinatura.length !== esperada.length ||
            !crypto.timingSafeEqual(Buffer.from(assinatura), Buffer.from(esperada))) return null;
        dados = d;
      }
      const s = JSON.parse(Buffer.from(dados, 'base64').toString('utf8'));
      if (seguro) {
        // [FIX-7] o papel vem do banco, nunca do cookie.
        const u = db.prepare('SELECT id, usuario, papel FROM usuarios WHERE id = ?').get(s.id);
        return u ? { ...u } : null;
      }
      return s;
    } catch { return null; }
  }

  function tokenCsrf(sessao) {
    return crypto.createHmac('sha256', SEGREDO_SESSAO).update('csrf:' + sessao.id).digest('base64url');
  }

  // ------------------------- layout -------------------------
  function pagina(req, titulo, corpo) {
    const s = sessaoAtual(req);
    const menu = s
      ? `<a href="/perfil">Olá, ${escaparHtml(s.usuario)}</a> <a href="/pedidos">Meus pedidos</a>
         ${s.papel === 'admin' ? '<a href="/admin">Admin</a>' : ''} <a href="/sair">Sair</a>`
      : '<a href="/login">Entrar</a>';
    return `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><title>${escaparHtml(titulo)} · Pão Quente</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/estilo.css"></head>
<body>
<div class="faixa ${seguro ? 'seguro' : 'vuln'}">${seguro
  ? 'MODO SEGURO: as falhas estão corrigidas'
  : 'MODO VULNERÁVEL: laboratório de estudo, rode só na sua máquina'}</div>
<header><a class="logo" href="/">🥖 Padaria Pão Quente</a>
<nav><a href="/">Produtos</a> <a href="/arquivos">Downloads</a> <a href="/placar">Placar</a> ${menu}</nav></header>
<main>${corpo}</main>
<footer>Laboratório de estudo de segurança web · fictício</footer>
</body></html>`;
  }

  function responder(res, status, html, headers = {}) {
    const base = { 'Content-Type': 'text/html; charset=utf-8', ...headers };
    if (seguro) {
      // [FIX-3/4] defesa em profundidade: CSP bloqueia scripts inline.
      base['Content-Security-Policy'] = "default-src 'self'; script-src 'self'";
      base['X-Content-Type-Options'] = 'nosniff';
      base['X-Frame-Options'] = 'DENY';
    }
    res.writeHead(status, base);
    res.end(html);
  }
  const redirecionar = (res, para, headers = {}) => { res.writeHead(302, { Location: para, ...headers }); res.end(); };

  function exigirLogin(req, res) {
    const s = sessaoAtual(req);
    if (!s) redirecionar(res, '/login');
    return s;
  }

  function listaProdutos(linhas) {
    if (!linhas.length) return '<p>Nenhum produto encontrado.</p>';
    return '<div class="grade">' + linhas.map((p) => `
      <a class="cartao" href="/produto?id=${encodeURIComponent(p.id)}">
        <h3>${e(p.nome)}</h3><p>${e(p.descricao)}</p>
        <strong>R$ ${Number(p.preco).toFixed(2).replace('.', ',')}</strong></a>`).join('') + '</div>';
  }

  const formBusca = (q = '') => `<form action="/busca" class="busca">
    <input name="q" placeholder="Buscar produto..." value="${escaparHtml(q)}"><button>Buscar</button></form>`;

  // ------------------------- rotas -------------------------
  const rotas = {
    'GET /': (req, res) => {
      const produtos = db.prepare('SELECT * FROM produtos').all();
      responder(res, 200, pagina(req, 'Início', `<h1>Nossos produtos</h1>${formBusca()}${listaProdutos(produtos)}`));
    },

    'GET /busca': (req, res, url) => {
      const q = url.searchParams.get('q') || '';
      let linhas = [], erro = '';
      try {
        if (seguro) {
          // [FIX-2] consulta parametrizada: o texto nunca vira SQL.
          linhas = db.prepare('SELECT id, nome, descricao, preco FROM produtos WHERE nome LIKE ?').all(`%${q}%`);
        } else {
          // [VULN-2] concatenação de texto do usuário direto no SQL.
          linhas = db.prepare(`SELECT id, nome, descricao, preco FROM produtos WHERE nome LIKE '%${q}%'`).all();
        }
      } catch (err) {
        // [VULN-2] erro detalhado do banco ajuda o atacante. [FIX-2] mensagem genérica.
        erro = seguro ? 'Não foi possível buscar.' : 'Erro SQL: ' + err.message;
      }
      // [VULN-3] o termo buscado volta para a página sem escape (XSS refletido).
      responder(res, 200, pagina(req, 'Busca', `<h1>Resultados para: ${e(q)}</h1>${formBusca(q)}
        ${erro ? `<p class="erro">${escaparHtml(erro)}</p>` : listaProdutos(linhas)}`));
    },

    'GET /produto': (req, res, url) => {
      const id = Number(url.searchParams.get('id'));
      const p = db.prepare('SELECT * FROM produtos WHERE id = ?').get(id);
      if (!p) return responder(res, 404, pagina(req, 'Não encontrado', '<h1>Produto não encontrado</h1>'));
      const coms = db.prepare('SELECT * FROM comentarios WHERE produto_id = ? ORDER BY id').all(id);
      const s = sessaoAtual(req);
      responder(res, 200, pagina(req, p.nome, `
        <h1>${escaparHtml(p.nome)}</h1><p>${escaparHtml(p.descricao)}</p>
        <p class="preco">R$ ${p.preco.toFixed(2).replace('.', ',')}</p>
        <h2>Comentários</h2>
        ${coms.map((c) => `<div class="comentario"><b>${escaparHtml(c.autor)}</b>: ${e(c.texto)}</div>`).join('') || '<p>Sem comentários.</p>'}
        ${s ? `<form method="post" action="/produto/comentar">
          <input type="hidden" name="produto_id" value="${p.id}">
          ${seguro ? `<input type="hidden" name="csrf" value="${tokenCsrf(s)}">` : ''}
          <textarea name="texto" placeholder="Escreva um comentário" required></textarea>
          <button>Comentar</button></form>` : '<p><a href="/login">Entre</a> para comentar.</p>'}`));
    },

    'POST /produto/comentar': async (req, res) => {
      const s = exigirLogin(req, res); if (!s) return;
      const corpo = await lerCorpo(req);
      if (seguro && corpo.csrf !== tokenCsrf(s)) return responder(res, 403, 'Token CSRF inválido');
      // [VULN-4] o comentário é salvo e exibido depois sem escape (XSS armazenado).
      db.prepare('INSERT INTO comentarios (produto_id, autor, texto) VALUES (?, ?, ?)')
        .run(Number(corpo.produto_id), s.usuario, String(corpo.texto || '').slice(0, 2000));
      redirecionar(res, '/produto?id=' + Number(corpo.produto_id));
    },

    'GET /login': (req, res) => {
      responder(res, 200, pagina(req, 'Entrar', `<h1>Entrar</h1>
        <form method="post" action="/login" class="caixa">
          <label>Usuário <input name="usuario" autocomplete="off"></label>
          <label>Senha <input name="senha" type="password"></label>
          <button>Entrar</button></form>
        <p class="dica">Conta de estudante: <code>aluno</code> / <code>aluno123</code></p>`));
    },

    'POST /login': async (req, res) => {
      const { usuario = '', senha = '' } = await lerCorpo(req);
      let user = null, erro = '';
      try {
        if (seguro) {
          // [FIX-1] consulta parametrizada + comparação de hash.
          const u = db.prepare('SELECT * FROM usuarios WHERE usuario = ?').get(usuario);
          if (u && conferirSenha(senha, u.senha_hash)) user = u;
        } else {
          // [VULN-1] SQL montado com o texto digitado.
          user = db.prepare(`SELECT * FROM usuarios WHERE usuario = '${usuario}' AND senha = '${senha}'`).get();
        }
      } catch (err) {
        erro = seguro ? '' : 'Erro SQL: ' + err.message;
      }
      if (!user) {
        return responder(res, 401, pagina(req, 'Entrar', `<h1>Entrar</h1>
          <p class="erro">${escaparHtml(erro || 'Usuário ou senha inválidos.')}</p><p><a href="/login">Tentar de novo</a></p>`));
      }
      redirecionar(res, '/', { 'Set-Cookie': criarCookieSessao(user) });
    },

    'GET /sair': (req, res) => redirecionar(res, '/', { 'Set-Cookie': 'sessao=; Path=/; Max-Age=0' }),

    'GET /perfil': (req, res) => {
      const s = exigirLogin(req, res); if (!s) return;
      const u = db.prepare('SELECT * FROM usuarios WHERE id = ?').get(s.id);
      if (!u) return responder(res, 404, pagina(req, 'Perfil', '<h1>Usuário não existe</h1>'));
      responder(res, 200, pagina(req, 'Perfil', `<h1>Meu perfil</h1>
        ${u.aviso ? `<p class="alerta">${escaparHtml(u.aviso)}</p>` : ''}
        <p>Usuário: <b>${escaparHtml(u.usuario)}</b> · Papel: ${escaparHtml(u.papel)}</p>
        <p>E-mail atual: <b>${escaparHtml(u.email)}</b></p>
        <form method="post" action="/perfil/email" class="caixa">
          ${seguro ? `<input type="hidden" name="csrf" value="${tokenCsrf(s)}">` : ''}
          <label>Novo e-mail <input name="email" type="email" required></label>
          <button>Alterar e-mail</button></form>`));
    },

    'POST /perfil/email': async (req, res) => {
      const s = exigirLogin(req, res); if (!s) return;
      const corpo = await lerCorpo(req);
      // [VULN-9] nenhum token: qualquer site pode enviar este formulário
      //          usando o cookie da vítima. [FIX-9] token CSRF obrigatório.
      if (seguro && corpo.csrf !== tokenCsrf(s)) return responder(res, 403, 'Token CSRF inválido');
      const origem = req.headers.origin;
      const host = `http://${req.headers.host}`;
      const veioDeFora = origem && origem !== host;
      const aviso = veioDeFora && !seguro
        ? `Seu e-mail foi alterado a partir de ${origem}, outro site! FLAG{csrf_sem_token}` : null;
      db.prepare('UPDATE usuarios SET email = ?, aviso = ? WHERE id = ?').run(String(corpo.email || ''), aviso, s.id);
      redirecionar(res, '/perfil');
    },

    'GET /pedidos': (req, res) => {
      const s = exigirLogin(req, res); if (!s) return;
      const peds = db.prepare('SELECT * FROM pedidos WHERE usuario_id = ?').all(s.id);
      responder(res, 200, pagina(req, 'Pedidos', `<h1>Meus pedidos</h1><ul>${
        peds.map((p) => `<li><a href="/pedido?id=${p.id}">Pedido #${p.id}</a>: ${escaparHtml(p.itens)}</li>`).join('')
      }</ul>`));
    },

    'GET /pedido': (req, res, url) => {
      const s = exigirLogin(req, res); if (!s) return;
      const id = Number(url.searchParams.get('id'));
      const p = seguro
        // [FIX-5] o pedido precisa pertencer a quem está logado.
        ? db.prepare('SELECT * FROM pedidos WHERE id = ? AND usuario_id = ?').get(id, s.id)
        // [VULN-5] busca só pelo id: basta trocar o número na URL.
        : db.prepare('SELECT * FROM pedidos WHERE id = ?').get(id);
      if (!p) return responder(res, 404, pagina(req, 'Pedido', '<h1>Pedido não encontrado</h1>'));
      responder(res, 200, pagina(req, 'Pedido', `<h1>Pedido #${p.id}</h1>
        <p>Itens: ${escaparHtml(p.itens)}</p><p>Total: R$ ${p.total.toFixed(2).replace('.', ',')}</p>
        <p>Observação: ${escaparHtml(p.observacao || '-')}</p>`));
    },

    'GET /arquivos': (req, res) => {
      const lista = fs.readdirSync(ARQUIVOS_DIR);
      responder(res, 200, pagina(req, 'Downloads', `<h1>Downloads</h1><ul>${
        lista.map((f) => `<li><a href="/download?arquivo=${encodeURIComponent(f)}">${escaparHtml(f)}</a></li>`).join('')
      }</ul>`));
    },

    'GET /download': (req, res, url) => {
      const pedido = url.searchParams.get('arquivo') || '';
      let alvo;
      if (seguro) {
        // [FIX-6] só o nome do arquivo, e confirmamos que fica dentro da pasta.
        alvo = path.resolve(ARQUIVOS_DIR, path.basename(pedido));
        if (!alvo.startsWith(ARQUIVOS_DIR + path.sep)) return responder(res, 403, 'Proibido');
      } else {
        // [VULN-6] o caminho do usuário é juntado à pasta: "../" sai dela.
        alvo = path.resolve(ARQUIVOS_DIR, pedido);
        // Trava do laboratório: nunca sai da pasta do projeto.
        if (!alvo.startsWith(LAB_DIR + path.sep)) {
          return responder(res, 403, 'Trava do laboratório: fora da pasta do projeto. Procure dentro do lab!');
        }
      }
      if (!fs.existsSync(alvo) || !fs.statSync(alvo).isFile()) return responder(res, 404, 'Arquivo não encontrado');
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(fs.readFileSync(alvo));
    },

    'GET /admin': (req, res) => {
      const s = exigirLogin(req, res); if (!s) return;
      // [VULN-7] confia no "papel" que veio dentro do cookie.
      if (s.papel !== 'admin') return responder(res, 403, pagina(req, 'Admin', '<h1>403 · Só administradores</h1>'));
      let flags = '';
      if (!seguro) {
        const real = db.prepare('SELECT papel FROM usuarios WHERE id = ?').get(s.id);
        flags = real && real.papel === 'admin'
          ? '<p class="flag">FLAG{sqli_login_bypass}</p>'
          : '<p class="flag">Você não é admin no banco, mas o cookie disse que era: FLAG{cookie_forjado}</p>';
      }
      const users = db.prepare('SELECT id, usuario, email, papel FROM usuarios').all();
      responder(res, 200, pagina(req, 'Admin', `<h1>Painel administrativo</h1>${flags}
        <table><tr><th>id</th><th>usuário</th><th>e-mail</th><th>papel</th></tr>${
          users.map((u) => `<tr><td>${u.id}</td><td>${escaparHtml(u.usuario)}</td><td>${escaparHtml(u.email)}</td><td>${u.papel}</td></tr>`).join('')
        }</table>`));
    },

    'GET /robots.txt': (req, res) => {
      res.writeHead(200, { 'Content-Type': 'text/plain' });
      // [VULN-8] o robots.txt "esconde" uma pasta e acaba anunciando-a.
      res.end(seguro ? 'User-agent: *\nDisallow:\n' : 'User-agent: *\nDisallow: /backup-antigo/\n');
    },

    'GET /backup-antigo/': (req, res) => {
      if (seguro) return responder(res, 404, 'Não encontrado'); // [FIX-8] backup não fica no servidor web
      responder(res, 200, `<h1>Index of /backup-antigo/</h1><ul><li><a href="/backup-antigo/credenciais.txt">credenciais.txt</a></li></ul>`);
    },

    'GET /backup-antigo/credenciais.txt': (req, res) => {
      if (seguro) return responder(res, 404, 'Não encontrado');
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('# backup de 2019, apagar depois!!\nmaria / maria123\njoao / joao2024\n\nFLAG{robots_revela_demais}\n');
    },

    'GET /placar': (req, res) => {
      const itens = [...new Set(Object.values(FLAGS))]
        .map((nome) => `<li data-desafio="${escaparHtml(nome)}">${escaparHtml(nome)}</li>`).join('');
      responder(res, 200, pagina(req, 'Placar', `<h1>Placar</h1>
        <p>Achou uma <code>FLAG{...}</code>? Envie aqui. O progresso fica salvo no seu navegador.</p>
        <form id="form-flag" class="caixa"><input id="flag" placeholder="FLAG{...}" autocomplete="off"><button>Enviar</button></form>
        <p id="resultado"></p><ol id="desafios">${itens}</ol>
        <button id="zerar" class="secundario">Zerar progresso</button>
        <script src="/placar.js"></script>`));
    },

    'POST /placar/verificar': async (req, res) => {
      const { flag = '' } = await lerCorpo(req);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ desafio: FLAGS[flag.trim()] || null }));
    },
  };

  const estaticos = { '/estilo.css': 'text/css', '/placar.js': 'text/javascript' };

  return async function tratar(req, res) {
    const url = new URL(req.url, 'http://lab.local');
    // [VULN-3] "pista": um cookie legível por JS, ótimo alvo para um XSS.
    if (!seguro && !lerCookies(req).pista) {
      res.setHeader('Set-Cookie', 'pista=FLAG{xss_rouba_cookie}; Path=/');
    }
    try {
      if (req.method === 'GET' && estaticos[url.pathname]) {
        res.writeHead(200, { 'Content-Type': estaticos[url.pathname] + '; charset=utf-8' });
        return res.end(fs.readFileSync(path.join(LAB_DIR, 'publico', url.pathname)));
      }
      const rota = rotas[`${req.method} ${url.pathname}`];
      if (!rota) return responder(res, 404, pagina(req, '404', '<h1>Página não encontrada</h1>'));
      await rota(req, res, url);
    } catch (err) {
      console.error(err);
      if (!res.headersSent) responder(res, 500, 'Erro interno');
    }
  };
}

// ---------------------------------------------------------------------
//  Inicialização (quando rodado direto: node server.mjs)
// ---------------------------------------------------------------------
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const seguro = process.env.SEGURO === '1' || process.argv.includes('--seguro');
  const porta = Number(process.env.PORTA || 3000);
  http.createServer(criarApp({ seguro })).listen(porta, '127.0.0.1', () => {
    console.log(`\n  Padaria Pão Quente em modo ${seguro ? 'SEGURO' : 'VULNERÁVEL'}`);
    console.log(`  Abra: http://127.0.0.1:${porta}\n  (Ctrl+C para parar; reiniciar zera o banco)\n`);
  });
}
