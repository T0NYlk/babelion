import test from 'node:test';
import assert from 'node:assert/strict';
import { criarChefe, ROTEIROS, ATAQUES, LIMIAR_FURIA } from '../js/chefes.js';
import { CHEFES, INIMIGOS } from '../js/dados/inimigos.js';
import { AREAS, ORDEM_AREAS } from '../js/dados/areas.js';
import { vazio, auditar } from './auditor.mjs';

const ids = Object.keys(CHEFES);
test('um roteiro por chefe, 3+ padrões, sequência própria e nenhum chefe antigo', () => {
  assert.deepEqual(new Set(ORDEM_AREAS.map((a) => AREAS[a].chefe)), new Set(ids)); assert.deepEqual(new Set(Object.keys(ROTEIROS)), new Set(ids));
  for (const id of ids) { const R = ROTEIROS[id]; for (const a of [...R.ataques, ...R.furia]) assert.ok(ATAQUES[a], a); assert.ok(new Set(R.ataques.filter((a) => a !== 'invocacao')).size >= 2 && new Set(R.ataques).size >= 3, id); assert.ok(INIMIGOS[R.bando]); }
  assert.equal(new Set(ids.map((id) => [...new Set(ROTEIROS[id].ataques)].sort().join())).size, ids.length);
  for (const velho of ['guardiao', 'tecela', 'sino']) assert.ok(!CHEFES[velho]);
});
for (const id of ids) test(`${id}: usa o repertório, avisa todo golpe e enfurece a 30%`, () => {
  for (const andar of [5, 20]) {
    const j = vazio(andar + 2), e = criarChefe(j, id, andar), r = auditar(j), usados = new Set(); let furias = 0; const avisar = j.avisar; j.avisar = (ev, d) => { if (ev === 'furia') furias++; avisar(ev, d); };
    for (let i = 0; i < 100 * 60; i++) {
      for (let k = 0; k < j.inimigos.n; k++) { const o = j.inimigos.itens[k]; if (o !== e && o.t > 8) o.vivo = false; }
      if (i === 3300) { assert.ok(!e.fase2); e.vida = e.vidaMax * (LIMIAR_FURIA + 0.01); } if (i === 3330) { assert.ok(!e.fase2); e.vida = e.vidaMax * LIMIAR_FURIA - 1; } if (i === 3332) assert.ok(e.fase2);
      const a = i / 90; r.passo(i % 1200 < 600 ? undefined : { x: Math.cos(a), y: Math.sin(a) }); if (e.ataque) usados.add((e.fase2 ? 'f:' : '') + e.ataque);
    }
    const R = ROTEIROS[id]; for (const a of R.ataques) assert.ok(usados.has(a), `${a} no andar ${andar}`); for (const a of R.furia) assert.ok(usados.has('f:' + a), `fúria ${a}`);
    assert.equal(furias, 1); assert.ok(r.porAviso >= 3, `${r.porAviso} golpes avisados`);
    j.matar(e); assert.ok(!j.zonas.itens.slice(0, j.zonas.n).some((z) => z.vivo && ['onda', 'brasaInimiga', 'poca'].includes(z.tipo))); assert.ok(!j.telegraphs.n && !j.projInimigos.n && j.chefe === null);
  }
});
test('mais força a cada aparição e status não travam o chefe', () => {
  for (const id of ids) {
    const a = criarChefe(vazio(), id, 5), b = criarChefe(vazio(), id, 15); assert.ok(b.vida > a.vida && b.dano > a.dano && b.forca === 3);
    const j = vazio(3), e = criarChefe(j, id, 5), r = auditar(j); let agiu = 0; for (let i = 0; i < 1800; i++) { if (i % 30 === 0) for (const s of ['gelo', 'sono', 'cego', 'encanto', 'discordia', 'preso', 'teia']) j.aplicar(e, s, 1); r.passo(); if (e.estado !== 'anda' && e.estado !== 'pausa') agiu++; }
    assert.ok(agiu > 200, id); assert.ok(!e.sono && !e.encanto && !e.gelo);
  }
});
test('o chefe surge sem ferir e o círculo poupa quem saiu', () => {
  const j = vazio(), e = criarChefe(j, 'minotauro', 5); j.jogador.x = e.x; j.jogador.y = e.y; for (let i = 0; i < 60; i++) { j.telas.length = 0; j.atualizar(1 / 60, { x: 0, y: 0 }); } assert.equal(j.jogador.vida, 100);
});
