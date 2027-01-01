import test from 'node:test'; import assert from 'node:assert/strict';
import { compilar, descrever, TRANSFORMACOES, CONTADORES } from '../js/runas.js';
import { MAGIAS } from '../js/dados/magias.js'; import { RUNAS } from '../js/dados/runas.js';

const D = MAGIAS.dardo, IDS = Object.keys(RUNAS);
test('toda runa dos dados tem transformação', () => { for (const id of IDS) assert.equal(typeof TRANSFORMACOES[id], 'function', id); });
test('Dividir e Ricochete: a ordem decide quem se divide', () => {
  const a = compilar(D, ['dividir', 'ricochete', null]).fases, b = compilar(D, ['ricochete', 'dividir', null]).fases;
  assert.deepEqual(a.map((f) => f.qtd), [2, 1]); assert.deepEqual(b.map((f) => f.qtd), [1, 2]);
});
test('Perfurar depois do Ricochete só vale para o ricochete; antes, é herdado', () => {
  assert.deepEqual(compilar(D, ['ricochete', 'perfurar']).fases.map((f) => f.perfura), [0, 2]);
  assert.deepEqual(compilar(D, ['perfurar', 'ricochete']).fases.map((f) => f.perfura), [2, 2]);
  assert.deepEqual(compilar(MAGIAS.laminas, ['ricochete']).fases.map((f) => f.perfura), [4, 0]);
});
test('Explodir vale para as fases anteriores e nunca para si mesma', () => {
  const f = compilar(D, ['ricochete', 'explodir', null]).fases;
  assert.equal(f[0].aoMatar.fase, 2); assert.equal(f[1].aoMatar.fase, 2); assert.equal(f[2].aoMatar, null);
  const g = compilar(D, ['explodir', 'ricochete']).fases; assert.equal(g[2].aoMatar, null); assert.equal(g[1].aoAcertar.fase, 2);
});
test('Ampliar/Acelerar depois de evento mexem só em metade da cadência', () => {
  assert.ok(compilar(D, ['ampliar', 'ricochete']).intervaloMult > compilar(D, ['ricochete', 'ampliar']).intervaloMult);
  assert.ok(compilar(D, ['acelerar', 'ricochete']).intervaloMult < compilar(D, ['ricochete', 'acelerar']).intervaloMult);
});
test('runas repetidas acumulam', () => { for (const id of IDS) assert.notDeepEqual(compilar(D, [id, id, id]), compilar(D, [id, id]), id); });
test('todas as combinações: gatilhos só apontam para frente e a descrição é uma frase limpa', () => {
  const ops = [null, ...IDS];
  const visto = new Set(); // trincas em uma magia de cada arquétipo; pares em todas
  for (const def of Object.values(MAGIAS)) { const tudo = !visto.has(def.arq); visto.add(def.arq); for (const a of ops) for (const b of ops) for (const c of tudo ? ops : [ops[(def.nome.length * 3) % ops.length], null]) {
    const s = compilar(def, [a, b, c]); assert.ok(s.fases.length <= 4);
    for (const f of s.fases) { for (const g of [f.aoAcertar, f.aoMatar, f.aoDisparar]) if (g) assert.ok(g.fase > f.i && g.fase < s.fases.length); assert.ok(f.qtd <= f.qtdMax && Number.isFinite(f.danoMult)); }
    const t = descrever(def, [a, b, c]); assert.match(t, /^[A-Z][^]*\.$/); assert.doesNotMatch(t, /undefined|NaN|null| {2}| ,|que ;|que \./, t);
  } }
});
test('descrições de referência', () => {
  assert.equal(descrever(D, [null, null, null]), 'Dispara 1 dardo.');
  assert.equal(descrever(D, ['dividir', 'ricochete', null]), 'Dispara 2 dardos que ricocheteiam para outro inimigo.');
  assert.equal(descrever(D, ['ricochete', 'dividir', null]), 'Dispara 1 dardo que ricocheteia para outro inimigo; no ricochete, divide-se em 2.');
});
test('runa de evento fora de ordem muda spec e descrição em toda magia', () => {
  for (const def of Object.values(MAGIAS)) for (const ev of IDS.filter((i) => RUNAS[i].evento)) for (const o of IDS) {
    if (o === ev) continue;
    assert.notDeepEqual(compilar(def, [ev, o]), compilar(def, [o, ev]), `${def.id} ${ev} ${o}`); assert.notEqual(descrever(def, [ev, o]), descrever(def, [o, ev]), `${def.id} ${ev} ${o}`);
  }
});
test('magias têm arquétipo válido; runas temáticas apontam para o deus certo', async () => {
  const { PATROCINADORES } = await import('../js/dados/patrocinadores.js');
  for (const m of Object.values(MAGIAS)) assert.ok(['projetil', 'zona', 'orbita', 'feixe', 'invocacao', 'explosao'].includes(m.arq), m.id);
  for (const d of Object.values(PATROCINADORES)) { assert.equal(RUNAS[d.runa].tematica, d.id); for (const id of d.magias) assert.equal(MAGIAS[id].inicial, d.id, id); }
});
test('repetidas empilham com retorno decrescente', () => {
  const v = (id, n, f) => f(compilar(D, Array(n).fill(id)).fases[0]);
  for (const c of CONTADORES) { const id = { persegue: 'perseguir' }[c] ?? c, g = [0, 1, 2, 3].map((n) => v(id, n, (f) => f[c])); assert.ok(g[1] - g[0] > g[2] - g[1] && g[2] - g[1] > g[3] - g[2] && g[3] > g[2], `${id} ${g}`); }
  for (const [id, f] of [['ampliar', (x) => x.areaMult], ['acelerar', (x) => x.velMult], ['dividir', (x) => x.qtd * x.danoMult]]) { const g = [0, 1, 2, 3].map((n) => v(id, n, f)); assert.ok(g[3] > g[2] && g[2] > g[1], id); assert.ok(g[1] / g[0] > g[2] / g[1] && g[2] / g[1] > g[3] / g[2], `${id} ${g}`); }
});
test('toda runa aparece na descrição de toda magia', () => {
  for (const def of Object.values(MAGIAS)) { const t0 = descrever(def, []); for (const id of IDS) assert.notEqual(descrever(def, [id]), t0, `${def.id} ${id}`); }
});
