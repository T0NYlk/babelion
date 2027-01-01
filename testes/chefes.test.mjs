import test from 'node:test';
import assert from 'node:assert/strict';
import { criarChefe, ROTEIROS, ATAQUES, LIMIAR_FURIA, LIMIAR_FASE2 } from '../js/chefes.js';
import { criarObstaculo } from '../js/chefes/base.js';
import { CHEFES, INIMIGOS } from '../js/dados/inimigos.js';
import { AREAS, ORDEM_AREAS } from '../js/dados/areas.js';
import { ARENA } from '../js/config.js';
import { definirJanela } from '../js/camera.js';
import { vazio, auditar, DT } from './auditor.mjs';

const ids = Object.keys(CHEFES), FASES = ['ataques', 'meio', 'furia'];
const limparBando = (j, e, idade = 8) => { for (let k = 0; k < j.inimigos.n; k++) { const o = j.inimigos.itens[k]; if (o !== e && o.t > idade) o.vivo = false; } };
const parado = { x: 0, y: 0 };
// Um corredor comum: dá voltas pela arena, com trechos parado.
const correr = (i) => (i % 1200 < 500 ? parado : { x: Math.cos(i / 90), y: Math.sin(i / 90) });

test('um roteiro por chefe: 4+ golpes próprios, novidade em cada fase e sequência exclusiva', () => {
  assert.equal(ids.length, 12); assert.deepEqual(new Set(ORDEM_AREAS.map((a) => AREAS[a].chefe)), new Set(ids)); assert.deepEqual(new Set(Object.keys(ROTEIROS)), new Set(ids));
  for (const id of ids) {
    const R = ROTEIROS[id], todos = new Set(FASES.flatMap((f) => R[f])), golpes = [...todos].filter((a) => a !== 'invocacao'); for (const a of todos) assert.ok(ATAQUES[a], a);
    assert.ok(golpes.length >= 4, id); assert.ok(R.ataques.filter((a, i, l) => l.indexOf(a) === i).length >= 4, id); assert.ok(INIMIGOS[R.bando]);
    assert.ok(R.meio.some((a) => !R.ataques.includes(a)), `${id} muda abaixo de 50%`); assert.ok(R.furia.some((a) => !R.ataques.includes(a) && !R.meio.includes(a)), `${id} muda na fúria`);
  }
  assert.equal(new Set(ids.map((id) => [...new Set(ROTEIROS[id].ataques)].sort().join())).size, 12);
});
for (const id of ids) for (const andar of [5, 20]) test(`${id}, andar ${andar}: três fases, todo o repertório, nenhum golpe sem aviso`, () => {
  const j = vazio(andar + 2), e = criarChefe(j, id, andar), r = auditar(j), R = ROTEIROS[id]; let furias = 0, porAviso = 0; const avisar = j.avisar; j.avisar = (ev, d) => { if (ev === 'furia') furias++; avisar(ev, d); };
  FASES.forEach((f, n) => {
    if (n) { e.vida = e.vidaMax * ((n === 1 ? LIMIAR_FASE2 : LIMIAR_FURIA) + 0.01); r.passo(); r.passo(); assert.equal(e.fase, n); e.vida = e.vidaMax * (n === 1 ? LIMIAR_FASE2 : LIMIAR_FURIA) - 1; r.passo(); r.passo(); assert.equal(e.fase, n + 1); assert.equal(e.partes, n); assert.equal(e.fase2, n === 2); }
    const usados = new Set(); let quebrou = !n;
    for (let i = 0; i < 80 * 60; i++) { limparBando(j, e); r.passo(correr(i)); if (e.estado === 'quebra') quebrou = true; else if (e.estado !== 'anda' && e.estado !== 'pausa') usados.add(e.ataque); assert.ok(e.estado === 'anda' || e.estDur >= e.estT - DT, `${e.estado} sem duração`); }
    assert.ok(quebrou, 'a troca de fase tem a sua pausa'); for (const a of R[f]) assert.ok(usados.has(a), `${f}: ${a}`);
  });
  porAviso = r.porAviso; assert.equal(furias, 1); assert.ok(porAviso >= 3, `${porAviso} golpes avisados`);
  j.matar(e); assert.ok(!j.zonas.itens.slice(0, j.zonas.n).some((z) => z.vivo && ['onda', 'brasaInimiga', 'poca'].includes(z.tipo))); assert.ok(!j.telegraphs.n && !j.projInimigos.n && j.chefe === null);
});
test('mais força a cada aparição e status não travam o chefe', () => {
  for (const id of ids) {
    const a = criarChefe(vazio(), id, 5), b = criarChefe(vazio(), id, 15); assert.ok(b.vida > a.vida && b.dano > a.dano && b.forca === 3);
    const j = vazio(3), e = criarChefe(j, id, 5), r = auditar(j); let agiu = 0; for (let i = 0; i < 1800; i++) { if (i % 30 === 0) for (const s of ['gelo', 'sono', 'cego', 'encanto', 'discordia', 'preso', 'teia']) j.aplicar(e, s, 1); r.passo(); if (e.estado !== 'anda' && e.estado !== 'pausa') agiu++; }
    assert.ok(agiu > 200, id); assert.ok(!e.sono && !e.encanto && !e.gelo);
  }
});
test('entrada: 2 s intocável, inofensivo e com movimento próprio; depois a luta começa', () => {
  for (const id of ids) {
    const j = vazio(4), e = criarChefe(j, id, 5), c = j.cena; assert.deepEqual([c.tipo, c.id, c.nome, c.titulo, c.t, c.dur], ['entrada', id, CHEFES[id].nome, CHEFES[id].titulo, 0, 2]);
    let mexeu = 0, n = 0; j.jogador.x = e.x1; j.jogador.y = e.y1;
    for (; j.cena?.tipo === 'entrada' && n < 300; n++) { const k = e.x + e.alt + e.oculto * 50, v = e.vida; j.telas.length = 0; if (n < 117) { assert.equal(e.estado, 'entrada'); j.ferir(e, 50); assert.equal(e.vida, v); } j.atualizar(DT, parado); mexeu += Math.abs(e.x + e.alt + e.oculto * 50 - k); if (n < 117) assert.equal(j.jogador.vida, 100); }
    assert.ok(n >= 118 && n <= 124, `${id}: ${n} quadros`); assert.ok(mexeu > 40, `${id} entra parado`); assert.ok(e.alt < 20 && e.oculto < 0.1 && Math.abs(e.x - e.x1) < 12);
  }
});
test('entrada cortada: nasce = 0 e morte na hora não deixam cena presa', () => {
  for (const id of ids) for (const q of [0, 1, 60]) {
    const j = vazio(4), e = criarChefe(j, id, 5); for (let i = 0; i < q; i++) { j.telas.length = 0; j.atualizar(DT, parado); }
    if (q === 60) { e.nasce = 0; j.atualizar(DT, parado); assert.notEqual(e.estado, 'entrada'); assert.equal(j.cena, null); assert.ok(Math.abs(e.x - e.x1) < 12); }
    e.nasce = 0; j.matar(e); assert.equal(j.cena.tipo, 'vitoria'); assert.equal(j.chefe, null); for (let i = 0; i < 200; i++) { j.telas.length = 0; j.atualizar(DT, parado); } assert.equal(j.cena, null);
  }
});
test('a escolta espera a apresentação', () => { const j = vazio(4); j.irParaAndar(5); let n = 0; for (let i = 0; i < 115; i++) { j.telas.length = 0; j.atualizar(DT, parado); n = Math.max(n, j.inimigos.n); } assert.equal(n, 1); for (let i = 0; i < 90; i++) { j.telas.length = 0; j.atualizar(DT, parado); } assert.ok(j.inimigos.n > 1); });
test('movimento: nenhum chefe fica plantado', () => {
  for (const id of ids) for (const fase of [1, 2, 3]) {
    const j = vazio(9), e = criarChefe(j, id, 5); if (fase > 1) e.vida = e.vidaMax * (fase === 2 ? 0.45 : 0.25); let andou = 0, quieto = 0, pior = 0, soma = 0, x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0; const N = 60 * 60;
    for (let i = 0; i < N + 130; i++) {
      limparBando(j, e, 0.1); j.telas.length = 0; j.jogador.vida = 100; const x = e.x, y = e.y; j.atualizar(DT, correr(i)); if (i < 130) continue;
      const d = Math.hypot(e.x - x, e.y - y); andou += d; if (d / DT < 12 && e.alt < 5) { quieto += DT; soma += DT; pior = Math.max(pior, quieto); } else quieto = 0; x0 = Math.min(x0, e.x); x1 = Math.max(x1, e.x); y0 = Math.min(y0, e.y); y1 = Math.max(y1, e.y);
    }
    const rot = `${id} fase ${fase}: andou ${andou | 0}, pior ${pior.toFixed(1)} s, parado ${(soma / 60 * 100) | 0}%, área ${(x1 - x0) | 0}x${(y1 - y0) | 0}`; if (process.env.VER) console.log(rot);
    assert.ok(andou > 1800, rot); assert.ok(pior < 2.9, rot); assert.ok(soma < 60 * 0.55, rot); assert.ok(x1 - x0 > 220 && y1 - y0 > 220, rot);
  }
});
test('obstáculo: avisa, barra o passo, o dash atravessa, para tiro e cai com o chefe', () => {
  const novo = () => { const j = vazio(5), e = criarChefe(j, 'minotauro', 5); e.nasce = 1e6; j.cena = null; return [j, e]; }, andar = (j, n, x) => { for (let i = 0; i < n; i++) { j.telas.length = 0; j.atualizar(DT, { x, y: 0 }); } };
  let [j, e] = novo(); j.jogador.x = 300; j.jogador.y = 900; const z = criarObstaculo(j, e, 450, 900, 30); assert.ok(z); andar(j, 50, 0); assert.ok(z.a > 0.5 && z.a < 1); andar(j, 90, 1); assert.ok(j.jogador.x < 450 - 30, `parou em ${j.jogador.x}`); assert.equal(z.a, 1);
  const q = j.projetilInimigo(520, 900, -200, 0, 5); for (let i = 0; i < 40; i++) andar(j, 1, 0); assert.ok(!q.vivo && j.jogador.vida === 100);
  j.jogador.dashX = 1; j.jogador.dashY = 0; j.jogador.dashT = 0.17; andar(j, 12, 1); assert.ok(j.jogador.x > 480, `dash até ${j.jogador.x}`);
  assert.equal(criarObstaculo(j, e, j.jogador.x, j.jogador.y, 30), null, 'nunca brota em cima do caçador'); assert.equal(criarObstaculo(j, e, ARENA.x0 + 30, 900, 30), null, 'nem fecha a parede');
  e.nasce = 0; j.matar(e); andar(j, 60, 0); assert.ok(!j.zonas.itens.slice(0, j.zonas.n).some((o) => o.vivo && o.tipo === 'obstaculo'));
});
test('o chefe arrebenta o obstáculo ao investir; o Minotauro fica tonto', () => {
  const j = vazio(5), e = criarChefe(j, 'minotauro', 5); e.nasce = 0; j.jogador.x = 450; j.jogador.y = 900; j.atualizar(DT, parado); e.x = 450; e.y = 480; e.ataque = 'investida'; const z = criarObstaculo(j, e, 450, 700, 30, { pronto: true }); assert.ok(z); e.alvoX = 450; e.alvoY = 900; ATAQUES.investida.iniciar(j, e);
  for (let i = 0; i < 150 && z.vivo && z.tipo === 'obstaculo'; i++) { j.telas.length = 0; j.atualizar(DT, parado); } assert.ok(e.estado === 'pausa' && e.estT > 1.7, e.estado);
});
test('interação com a arena: cada chefe invoca, ergue, quebra ou desperta o perigo', () => { const MUDA = ['invocacao', 'erguer', 'perigo', 'nevoa']; for (const id of ids) assert.ok(ROTEIROS[id].ataques.some((a) => MUDA.includes(a)), id); const ergue = ids.filter((id) => ROTEIROS[id].erguer || ROTEIROS[id].resto === 'obstaculo'); assert.ok(ergue.length >= 6); });
test('dor: golpe forte marca e recua, mas não interrompe o golpe', () => {
  const j = vazio(5), e = criarChefe(j, 'oniRei', 5); e.nasce = 0; for (let i = 0; i < 200 && e.estado !== 'carga'; i++) { j.telas.length = 0; j.atualizar(DT, parado); } assert.equal(e.estado, 'carga');
  const t = e.estT; j.ferir(e, e.vidaMax * 0.05); j.atualizar(DT, parado); assert.ok(e.dor > 0.9 && Math.abs(Math.hypot(e.dorX, e.dorY) - 1) < 1e-6); assert.equal(e.estado, 'carga'); assert.ok(e.estT < t); for (let i = 0; i < 30; i++) j.atualizar(DT, parado); assert.equal(e.dor, 0);
});
test('fora da tela o chefe só se aproxima', () => {
  for (const id of ids) {
    const j = vazio(6), e = criarChefe(j, id, 5); definirJanela(j, 300, 420); const p = j.jogador; p.x = 220; p.y = 1000; for (let i = 0; i < 60; i++) j.atualizar(DT, parado); e.nasce = 0; j.atualizar(DT, parado); e.x = 700; e.y = 420; const d0 = Math.hypot(e.x - p.x, e.y - p.y); j.telegraphs.limpar(); j.projInimigos.limpar(); j.atualizar(DT, parado); let n = 0;
    for (; n < 500 && e.fora; n++) { assert.equal(e.estado, 'anda', id); assert.ok(!j.telegraphs.n && !j.projInimigos.n, id); j.atualizar(DT, parado); } assert.ok(n > 30 && Math.hypot(e.x - p.x, e.y - p.y) < d0 - 40, id);
  }
});
