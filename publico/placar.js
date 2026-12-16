// Placar: guarda no localStorage quais desafios você já resolveu.
const CHAVE = 'placar-pao-quente';
const feitos = new Set(JSON.parse(localStorage.getItem(CHAVE) || '[]'));

function desenhar() {
  document.querySelectorAll('#desafios li').forEach((li) => {
    li.classList.toggle('feito', feitos.has(li.dataset.desafio));
  });
}

document.getElementById('form-flag').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const flag = document.getElementById('flag').value;
  const r = await fetch('/placar/verificar', { method: 'POST', body: new URLSearchParams({ flag }) });
  const { desafio } = await r.json();
  const saida = document.getElementById('resultado');
  if (desafio) {
    feitos.add(desafio);
    localStorage.setItem(CHAVE, JSON.stringify([...feitos]));
    saida.textContent = 'Correto! ' + desafio;
  } else {
    saida.textContent = 'Flag inválida. Continue tentando.';
  }
  desenhar();
});

document.getElementById('zerar').addEventListener('click', () => {
  feitos.clear(); localStorage.removeItem(CHAVE); desenhar();
});

desenhar();
