// Partitura sem áudio: determinismo, forma longa, identidade de áreas e motivos, camadas que crescem, instrumentos sem emenda.
import test from 'node:test'; import assert from 'node:assert/strict';
import * as P from '../js/musica_partitura.js';
import { INSTRUMENTOS, fabricar } from '../js/musica_instrumentos.js';
import { AREAS } from '../js/dados/areas.js';
import { PATROCINADORES } from '../js/dados/patrocinadores.js';
const nomes = Object.keys(P.AREAS), base = { estado: 'andar', area: 'grega', andar: 8, fase: 1, pacto: 'loki' }, bar = (o) => P.compasso({ ...base, ...o });
const linha = (o, cas) => bar(o).filter((e) => cas.includes(e.ca)).map((e) => `${Math.round(e.t * 8)}:${e.m}`).join(' ');

test('a partitura é determinística', () => { for (const estado of ['titulo', 'andar', 'chefe', 'fim']) for (const c of [0, 7, 31, 77]) assert.deepEqual(bar({ estado, c }), bar({ estado, c })); });
test('temas escritos: 32 compassos de 4 tempos, sem par de compassos repetido dentro do tema', () => {
  for (const T of [P.TORRE, P.SUBIDA, P.GUARDIAO]) { assert.equal(T.length, 32); for (const c of T) assert.equal(c.total, 4); const s = T.map((c) => c.map((n) => `${n.t}:${n.m}`).join(' ')); const pares = s.slice(1).map((x, i) => s[i] + '|' + x); assert.equal(new Set(pares).size, pares.length); }
  for (const c of P.CONTRA) assert.equal(c.total, 4); assert.equal(P.HARMONIA.length, 32); assert.equal(P.HARMONIA_CHEFE.length, 32);
});
test('nenhum trecho de 1 a 32 compassos volta igual em 96', () => {
  for (const estado of ['titulo', 'andar', 'chefe']) { const s = Array.from({ length: 96 }, (_, c) => linha({ estado, c, fase: 2 }, ['solo', 'canto', 'contra', 'acomp', 'coro', 'baixo', 'medio'])); for (let k = 1; k <= 32; k++) { let iguais = 0; for (let c = 0; c + k < 96; c++) iguais += s[c] === s[c + k]; assert.ok(iguais / (96 - k) < 0.15, `${estado}: ${iguais} de ${96 - k} compassos iguais a ${k} de distância`); } }
});
test('as 12 áreas do jogo têm som próprio sobre a mesma harmonia', () => {
  assert.deepEqual([...nomes].sort(), Object.keys(AREAS).sort()); assert.equal(new Set(nomes.map((a) => P.AREAS[a].solo)).size, 12); assert.equal(new Set(nomes.map((a) => P.AREAS[a].cel.join())).size, 12); assert.equal(new Set(nomes.map((a) => P.AREAS[a].g.join() + P.AREAS[a].m.join())).size, 12);
  const bx = nomes.map((area) => [0, 3, 6, 14, 22].map((c) => bar({ area, c }).filter((e) => ['baixo', 'contra', 'drone'].includes(e.ca)).map((e) => e.m).sort().join()).join('|')); assert.equal(new Set(bx).size, 1);
  for (const a of nomes) { const A = P.AREAS[a]; for (const x of [A.g, A.m, A.a, A.metal].filter(Boolean)) for (const t of x.slice(1)) assert.ok(t.length === 16 || t.length === 12, `${a} ${x[0]} ${t}`); for (const t of A.cel) assert.ok(t.length === 16 || t.length === 12, a + t); }
});
test('12 motivos de pacto diferentes, de 2 a 4 s, tocados no prelúdio e citados depois', () => {
  const ids = Object.keys(P.MOTIVOS); assert.deepEqual([...ids].sort(), Object.keys(PATROCINADORES).sort()); assert.equal(new Set(ids.map((i) => P.MOTIVOS[i].txt)).size, 12);
  const contorno = ids.map((i) => P.MOTIVOS[i].notas.map((n, k, a) => (k ? n.m - a[k - 1].m : 0) + ':' + n.d).join()); assert.equal(new Set(contorno).size, 12);
  for (const i of ids) { for (const area of nomes) { const s = P.MOTIVOS[i].tempos * 60 / P.andamento({ estado: 'andar', area }); assert.ok(s >= 2 && s <= 4, `${i} em ${area}: ${s.toFixed(2)} s`); } assert.ok(P.preludio(0, i).some((e) => e.ca === 'motivo')); assert.ok(bar({ c: 15, pacto: i }).some((e) => e.ca === 'motivo')); }
  assert.ok(!bar({ c: 14 }).some((e) => e.ca === 'motivo'));
});
test('camadas e andamento crescem com o andar e com a fase', () => {
  const soma = (o) => { const s = new Set(); let n = 0; for (let c = 0; c < 32; c++) for (const e of bar({ ...o, c })) { n++; s.add(e.ca + e.ins); } return [s.size, n]; };
  let a = [0, 0]; for (const andar of [1, 3, 6, 11, 21]) { const b = soma({ andar }); assert.ok(b[0] >= a[0] && b[1] > a[1], `andar ${andar}: ${b} depois de ${a}`); a = b; }
  a = [0, 0]; for (const fase of [1, 2, 3]) { const b = soma({ estado: 'chefe', fase }); assert.ok(b[0] >= a[0] && b[1] > a[1], `fase ${fase}: ${b}`); a = b; assert.equal(bar({ estado: 'chefe', c: 0, fase }).filter((e) => e.ins === 'sinoGrave').length, fase, 'o sino conta a fase'); }
  assert.ok(P.andamento({ ...base, andar: 30 }) > P.andamento({ ...base, andar: 1 })); assert.ok(P.virada(2).some((e) => e.ins === 'sinoGrave') && P.virada(2).filter((e) => e.ca === 'grave' || e.ca === 'medio').length >= 12);
});
test('todo evento tem instrumento fabricável e declarado no kit da cena', () => {
  for (const estado of ['titulo', 'fim', 'andar', 'chefe']) for (const area of nomes) { const kit = P.instrumentosDe({ estado, area, pacto: 'hefesto' }); for (const fase of [1, 3]) for (let c = 0; c < 96; c++) for (const e of bar({ estado, area, c, fase, andar: 25, pacto: 'hefesto' })) { assert.ok(kit.includes(e.ins), `${estado} ${area} ${e.ins}`); const N = INSTRUMENTOS[e.ins].notas; assert.ok(N.length === 1 || Math.min(...N.map((m) => Math.abs(m - e.m))) <= 6, `${area} ${e.ins} nota ${e.m}`); assert.ok(e.d > 0 && e.v > 0 && e.v < 1.4 && e.t >= 0 && e.t < 7); } }
});
test('instrumentos: finitos, sem estouro, e o laço do som sustentado fecha sem emenda', () => {
  for (const [id, o] of Object.entries(INSTRUMENTOS)) { const r = fabricar(id, o.notas[o.notas.length >> 1]), y = r.dados; let pico = 0, d = 0; for (let i = 0; i < y.length; i++) { assert.ok(Number.isFinite(y[i]), id); pico = Math.max(pico, Math.abs(y[i])); if (i) d = Math.max(d, Math.abs(y[i] - y[i - 1])); } assert.ok(pico <= 0.96 && pico > 0.1, id + pico); if (r.laco) assert.ok(Math.abs(y[y.length - 1] - y[Math.round(r.laco[0] * r.sr)]) <= d, id + ' emenda'); else assert.ok(Math.abs(y[y.length - 1]) < 0.01, id + ' termina em silêncio'); }
});
