import test from 'node:test';
import assert from 'node:assert/strict';
import { Jogo } from '../js/jogo.js';
import { savePadrao } from '../js/save.js';
import { criarInimigo } from '../js/inimigos.js';
import { iniciarEvento, aplicarAltar, gerarAltar, PACTOS, RECUSAR } from '../js/eventos.js';

const DT = 1 / 60, PARADO = { x: 0, y: 0 };
function montar(tipo, semente = 1, n = 4) { // andar sem ondas comuns, caçador sobre o marcador
  const j = new Jogo({ patronoId: 'anansi', save: savePadrao(), semente }); j.irParaAndar(n); j.telas.length = 0; j.magias.length = 0;
  j.andar.fila.length = 0; j.andar.onda = j.andar.totalOndas; iniciarEvento(j, tipo); j.jogador.x = j.evento.x; j.jogador.y = j.evento.y; return j;
}
const passo = (j) => { j.jogador.vida = Math.max(50, j.jogador.vida); j.atualizar(DT, PARADO); };
const avancar = (j, s) => { for (let i = 0; i < s * 60; i++) passo(j); };
const matarEvento = (j) => { for (let i = 0; i < 1200 && j.evento.estado === 'ativo'; i++) { passo(j); j.telas.length = 0; for (let k = 0; k < j.inimigos.n; k++) { const e = j.inimigos.itens[k]; if (e.vivo && e.evento && e.nasce <= 0) j.matar(e); } } };

test('sorteio: só do andar 3 em diante, nunca com chefe, perto de 45% e longe da chegada', () => {
  const j = new Jogo({ patronoId: 'anansi', save: savePadrao(), semente: 5 }); let com = 0, tot = 0;
  for (let n = 1; n <= 400; n++) { j.irParaAndar(n); const ev = j.evento; if (n < 3 || n % 5 === 0) { assert.equal(ev, null); continue; } tot++; if (ev) { com++; assert.ok(Math.hypot(ev.x - 450, ev.y - j.jogador.y) > 400 && Math.abs(ev.x - 450) > 200); } }
  assert.ok(com / tot > 0.35 && com / tot < 0.55, `${com}/${tot}`);
});
test('ativação exige permanência e recua ao sair', () => {
  const j = montar('altar'); avancar(j, 0.5); assert.ok(j.evento.progresso > 0.5 && j.evento.estado === 'espera');
  j.jogador.x = 450; avancar(j, 0.5); assert.equal(j.evento.progresso, 0); assert.equal(j.telas.length, 0);
});
test('altar pede a tela uma vez, com dois pactos e Recusar', () => {
  const j = montar('altar'); avancar(j, 1); assert.equal(j.telas.length, 1); const { nome, dados } = j.telas[0]; assert.equal(nome, 'altar');
  assert.equal(dados.ops.length, 3); assert.notEqual(dados.ops[0].id, dados.ops[1].id); assert.equal(dados.ops[2], RECUSAR);
  const antes = JSON.stringify(j.mods); aplicarAltar(j, RECUSAR); assert.equal(JSON.stringify(j.mods), antes);
  j.concluirTela(); avancar(j, 2); assert.equal(j.telas.length, 0);
  for (const id of Object.keys(PACTOS)) { aplicarAltar(j, { tipo: 'bencao', id }); assert.ok(j.jogador.vida <= j.jogador.vidaMax && Object.values(j.mods).every(Number.isFinite), id); }
  assert.ok(Math.abs(j.mods.dano - 1.3 * 0.9) < 1e-9); assert.equal(j.jogador.vidaMax, 80); assert.equal(gerarAltar(j).length, 3);
});
test('baú: o guardião elite cai e a recompensa vem', () => {
  for (let s = 1; s <= 6; s++) { const j = montar('bau', s); avancar(j, 1); assert.equal(j.evento.estado, 'ativo'); const r = j.runas.length, e = j.essencia; matarEvento(j); assert.equal(j.evento.estado, 'feito'); assert.ok(j.runas.length > r || j.essencia > e); assert.ok(j.evento.premio); }
});
test('desafio atrasa a escada e paga em dobro', () => {
  const j = montar('desafio'); criarInimigo(j, 'perseguidor', 450, 300).nasce = 99; avancar(j, 0.85); assert.equal(j.evento.estado, 'ativo'); avancar(j, 2); assert.ok(!j.andar.escadaAberta);
  const r = j.runas.length, e = j.essencia; matarEvento(j); assert.equal(j.evento.estado, 'feito'); assert.equal(j.runas.length, r + 1); assert.ok(j.essencia >= e + 60);
  j.telas.length = 0; for (let k = 0; k < j.inimigos.n; k++) j.matar(j.inimigos.itens[k]); passo(j); assert.ok(j.andar.escadaAberta);
});
test('com a escada aberta o evento continua valendo', () => {
  const j = montar('desafio'); j.jogador.x = 450; avancar(j, 0.5); assert.ok(j.andar.escadaAberta); assert.equal(j.evento.estado, 'espera');
  j.jogador.x = j.evento.x; avancar(j, 1.5); assert.equal(j.evento.estado, 'ativo'); assert.ok(j.inimigos.n > 0); matarEvento(j); assert.equal(j.evento.estado, 'feito');
});
