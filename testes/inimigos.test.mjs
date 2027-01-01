import test from 'node:test';
import assert from 'node:assert/strict';
import { Jogo } from '../js/jogo.js';
import { savePadrao } from '../js/save.js';
import { criarInimigo, fatorVelocidade } from '../js/inimigos.js';
import { criarChefe } from '../js/chefes.js';

const DT = 1 / 60, PARADO = { x: 0, y: 0 };
function vazio(semente = 1) { // arena sem ondas nem magias
  const j = new Jogo({ patronoId: 'anansi', save: savePadrao(), semente });
  j.magias.length = 0; j.andar.fila.length = 0; j.andar.escadaAberta = true; j.jogador.x = 450; j.jogador.y = 700; j.jogador.invT = 0; return j;
}
const passo = (j) => { j.telas.length = 0; j.atualizar(DT, PARADO); };

test('criarInimigo limpa o estado reciclado e a elite é mais forte', () => {
  const j = vazio(), a = criarInimigo(j, 'perseguidor', 100, 300);
  Object.assign(a, { teia: 9, queima: 9, elite: true, chefe: true, danoAcum: 50, estado: 'investida' }); a.vivo = false; j.inimigos.compactar();
  const b = criarInimigo(j, 'perseguidor', 100, 300); assert.equal(a, b);
  assert.ok(!b.teia && !b.queima && !b.elite && !b.chefe && !b.danoAcum && b.estado === 'anda' && b.nasce > 0);
  const c = criarInimigo(j, 'perseguidor', 200, 300, { elite: true }); assert.ok(c.vida > b.vida * 4 && c.r > b.r && c.essencia > 0);
});
test('surgindo é inofensivo; depois fere com recarga', () => {
  const j = vazio(), e = criarInimigo(j, 'perseguidor', 450, 700);
  for (let i = 0; i < 20; i++) passo(j); assert.equal(j.jogador.vida, 100);
  for (let i = 0; i < 30; i++) passo(j); assert.equal(j.jogador.vida, 100 - e.dano);
});
test('status: preso para, chefe perde no máximo metade, queima causa dps × duração', () => {
  const j = vazio(), e = criarInimigo(j, 'brutamontes', 100, 300); e.nasce = 0; e.preso = 1; e.estT = 99;
  for (let i = 0; i < 30; i++) passo(j); assert.deepEqual([e.x, e.y], [100, 300]);
  const v = e.vida; e.queima = 2; e.queimaDps = 10; for (let i = 0; i < 180; i++) passo(j);
  assert.ok(Math.abs(v - e.vida - 20) < 0.01); assert.equal(e.queima, 0);
  assert.equal(fatorVelocidade({ chefe: true, preso: 1, teia: 1, lento: 1, lentoF: 0.1 }), 0.5);
});
test('invisível: ninguém persegue nem toca', () => {
  const j = vazio(); criarInimigo(j, 'veloz', 450, 700).nasce = 0; j.jogador.invisivel = 99;
  for (let i = 0; i < 300; i++) passo(j); assert.equal(j.jogador.vida, 100);
});
// O centro de quem investe nunca sai do telegraph, e quem está fora dele não é ferido.
function conferirInvestidas(j, e, segundos) {
  let linha = null, investidas = 0, antes = '';
  for (let i = 0; i < segundos * 60; i++) {
    j.jogador.vida = 100; if (e.estado !== 'anda') j.empurrar(e, 1, 1, 300); passo(j);
    if (e.estado === 'mira' && antes !== 'mira') { const g = j.telegraphs.itens.find((t) => t.vivo && t.dono === e.id); assert.ok(g); linha = { ...g, fim: j.tempo + g.dur }; }
    if (e.estado === 'investida') {
      if (antes !== 'investida') { assert.equal(antes, 'mira'); assert.ok(j.tempo >= linha.fim - 2 * DT); investidas++; }
      const dx = e.x - linha.x, dy = e.y - linha.y, c = Math.cos(linha.ang), s = Math.sin(linha.ang), ao = dx * c + dy * s;
      assert.ok(Math.abs(-dx * s + dy * c) < 0.01); assert.ok(ao >= -0.01 && ao + e.r <= linha.comp + 0.01); assert.ok(linha.larg >= 2 * e.r);
    }
    antes = e.estado;
  }
  return investidas;
}
test('brutamontes: telegraph precede e cobre a investida', () => {
  for (let s = 1; s <= 5; s++) { const j = vazio(s), e = criarInimigo(j, 'brutamontes', 300, 500); assert.ok(conferirInvestidas(j, e, 30) >= 3); }
});
test('telegraph some quando o dono morre', () => {
  const j = vazio(), e = criarInimigo(j, 'brutamontes', 450, 500);
  for (let i = 0; i < 600 && e.estado !== 'mira'; i++) passo(j);
  assert.equal(j.telegraphs.n, 1); j.matar(e); passo(j); assert.equal(j.telegraphs.n, 0);
});
test('Guardião: investidas fiéis, projéteis com vãos e mais força a cada aparição', () => {
  const j = vazio(), e = criarChefe(j, 'guardiao', 5); assert.equal(j.chefe, e);
  let proj = 0; j.som = (n) => { if (n === 'explosao') proj++; };
  assert.ok(conferirInvestidas(j, e, 45) >= 4); assert.ok(proj);
  const f = vazio(), d = criarChefe(f, 'guardiao', 10); assert.ok(d.vida > e.vidaMax && d.dano > e.dano && d.forca === 2);
  assert.ok(conferirInvestidas(f, d, 30) >= 4);
});
test('projétil inimigo fere, some e obedece lentoF', () => {
  const j = vazio(); j.projetilInimigo(450, 600, 0, 120, 8); for (let i = 0; i < 60; i++) passo(j);
  assert.equal(j.jogador.vida, 92); assert.equal(j.projInimigos.n, 0);
  const q = j.projetilInimigo(100, 600, 60, 0, 8); q.lentoF = 0.5; passo(j); assert.ok(Math.abs(q.x - 100.5) < 1e-6);
});

// --- Nível 3 ---
const avancar = (j, s) => { for (let i = 0; i < s * 60; i++) passo(j); };
test('clone atrai quem está perto dele, não quem está mais perto do caçador', () => {
  const j = vazio(), a = criarInimigo(j, 'perseguidor', 450, 400), b = criarInimigo(j, 'perseguidor', 450, 640); a.nasce = b.nasce = 0;
  j.zona('clone', 600, 400, 16, 9, '#fff'); passo(j); assert.ok(a.isca && a.alvoX === 600 && !b.isca && b.alvoY === 700);
});
test('atirador: linha fina cobre o projétil do disparo ao fim', () => {
  const j = vazio(), e = criarInimigo(j, 'atirador', 450, 450); let g = null, vistos = 0;
  for (let i = 0; i < 900; i++) {
    j.jogador.vida = 100; passo(j); const t = j.telegraphs.itens[0]; if (j.telegraphs.n) g = { ...t };
    if (j.projInimigos.n) { assert.ok(g, 'telegraph antes do tiro'); const q = j.projInimigos.itens[0], dx = q.x - g.x, dy = q.y - g.y, c = Math.cos(g.ang), s = Math.sin(g.ang); vistos++; assert.ok(Math.abs(-dx * s + dy * c) + q.r <= g.larg / 2 && dx * c + dy * s + q.r <= g.comp + 1); }
  }
  assert.ok(vistos > 50); assert.ok(Math.hypot(e.x - 450, e.y - 700) > 150);
});
test('explosivo: fere quem fica, poupa quem sai, e não explode se cair antes', () => {
  const montar = () => { const j = vazio(), e = criarInimigo(j, 'explosivo', 450, 600); e.nasce = 0; for (let i = 0; i < 300 && e.estado !== 'carga'; i++) passo(j); assert.equal(e.estado, 'carga'); return [j, e]; };
  let [j, e] = montar(); const dano = e.dano, g = j.telegraphs.itens[0]; avancar(j, 1); assert.ok(!e.vivo); assert.equal(j.jogador.vida, 100 - dano);
  [j, e] = montar(); j.jogador.x = j.telegraphs.itens[0].x + g.r + 1; j.jogador.y = j.telegraphs.itens[0].y; avancar(j, 1); assert.equal(j.jogador.vida, 100);
  [j, e] = montar(); j.matar(e); avancar(j, 1); assert.equal(j.jogador.vida, 100);
});
test('curandeiro cura aliados feridos, foge e não cura a si', () => {
  const j = vazio(), c = criarInimigo(j, 'curandeiro', 450, 500), a = criarInimigo(j, 'brutamontes', 450, 440); a.nasce = c.nasce = 0; c.estT = 0; a.estT = 99; a.vida = 20; c.vida = 5;
  avancar(j, 0.7); assert.ok(a.vida > 20 && c.vida === 5); a.vivo = false; avancar(j, 3); assert.ok(Math.hypot(c.x - 450, c.y - 700) > 230);
});
test('teia inimiga prende uma vez; o dash atravessa', () => {
  let j = vazio(); j.zona('teiaInimiga', 450, 700, 60, 5, '#fff'); passo(j); assert.ok(j.jogador.preso > 0.9); avancar(j, 1.2); assert.equal(j.jogador.preso, 0); assert.equal(j.zonas.n, 0);
  j = vazio(); j.jogador.dashT = 0.1; j.zona('teiaInimiga', 450, 700, 60, 5, '#fff'); passo(j); assert.equal(j.jogador.preso, 0);
});
test('onda sonora: atinge uma vez e empurra; o vão poupa', () => {
  const rodar = (ang) => { const j = vazio(), z = j.zona('onda', 450, 400, 50, 4, '#fff', { dano: 10, empurra: 420, tique: 170 }); z.a = 24; z.ang = ang; z.b = 0.5; avancar(j, 3.9); return j.jogador; };
  const a = rodar(-Math.PI / 2), b = rodar(Math.PI / 2); assert.equal(a.vida, 90); assert.ok(a.y > 730); assert.equal(b.vida, 100); assert.equal(b.y, 700);
});
test('Tecelã e Sino usam o repertório, resistem a 90 s e limpam tudo ao cair', () => {
  for (const [id, zona] of [['tecela', 'teiaInimiga'], ['sino', 'onda']]) {
    const j = vazio(7), e = criarChefe(j, id, 10), ataques = new Set(); let viu = false;
    for (let i = 0; i < 90 * 60; i++) { j.jogador.vida = 100; if (i === 2700) e.vida = e.vidaMax * 0.4; passo(j); ataques.add(e.ataque); for (let k = 0; k < j.zonas.n; k++) viu ||= j.zonas.itens[k].tipo === zona; }
    assert.ok(viu && ataques.size >= 4, id); j.zona(zona, 450, 700, 50, 9, '#fff'); j.matar(e); assert.ok(!j.zonas.itens.slice(0, j.zonas.n).some((z) => z.vivo));
  }
  const v = (id) => criarChefe(vazio(), id, 15).vida; assert.ok(v('tecela') === v('guardiao') && v('sino') === v('guardiao'));
});
