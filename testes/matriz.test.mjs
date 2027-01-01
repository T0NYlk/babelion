// Matriz magia × runa: nenhuma combinação pode ser no-op. Cada runa é cobrada pelo efeito DELA (estado, entidade, cura, geometria),
// contra a faixa da mesma magia sem runa em várias sementes: mudança só de sorteio não passa.
import test from 'node:test'; import assert from 'node:assert/strict';
import { MAGIAS } from '../js/dados/magias.js'; import { RUNAS } from '../js/dados/runas.js'; import { medir } from './bancada.mjs';
// Cenas: a comum com três sorteios, a horda apertada e a de alvos logo além do alcance e a de alvos no limite dele. Cada uma se compara só com a própria base.
const CENAS = [[{ semente: 7 }, { semente: 11 }, { semente: 23 }], [{ semente: 7, n: 64 }, { semente: 11, n: 64 }], [{ semente: 7, alem: 1.08 }, { semente: 11, alem: 1.08 }], [{ semente: 7, alem: 0.8 }, { semente: 11, alem: 0.8 }]], IDS = Object.keys(RUNAS);
// Ressonância conta acertos seguidos no mesmo inimigo: magia lenta precisa de alvos que não caiam e de tempo para o 4º acerto.
const PROPRIA = { ressonancia: (def) => [8, 8, 16, 26].map((n, i) => ({ semente: 7 + i, n, duro: 1e6, seg: Math.max(6, def.base.intervalo * (i < 2 ? 12 : 20)) })) };
const faixa = (B, f) => B.reduce((m, b) => Math.max(m, f(b)), -Infinity);
const acima = (R, B, f, k = 1.05, abs = 1e-6) => f(R) > faixa(B, f) * k + abs;
const st = (id, campo = 'status') => (M) => M[campo][id] ?? 0, zn = (id) => (M) => M.zonas[id] ?? 0, ef = (id) => (M) => M.efeitos[id] ?? 0, fm = (id) => (M) => M.formas[id] ?? 0;
const evento = (R, B) => acima(R, B, (M) => M.danoEvento);
// Runa → o que precisa mudar. Devolve true se o efeito apareceu.
export const EFEITO = {
  dividir: (R, B) => acima(R, B, (M) => M.entidades, 1.15) || acima(R, B, (M) => M.acertos, 1.15) || acima(R, B, (M) => Object.values(M.efeitos).reduce((a, b) => a + b, 0) - (M.efeitos.runa ?? 0), 1.3),
  ricochete: (R, B) => evento(R, B) && acima(R, B, fm('salto')), fragmentar: (R, B) => evento(R, B) && acima(R, B, fm('fragmento')),
  eco: evento, explodir: evento,
  perfurar: (R, B) => acima(R, B, (M) => M.porAcerto, 1.12) || acima(R, B, (M) => M.acertos, 1.12),
  perseguir: (R, B) => acima(R, B, (M) => M.curva, 1.15) || acima(R, B, (M) => M.curvaP, 1.15) || acima(R, B, (M) => M.rapidez, 1.1) || acima(R, B, (M) => M.passeio, 1.15) || acima(R, B, (M) => M.longe, 1.06) || acima(R, B, (M) => M.porAcerto, 1.15) || acima(R, B, (M) => M.acertos, 1.15),
  ampliar: (R, B) => acima(R, B, (M) => M.porAcerto, 1.08) || acima(R, B, (M) => M.raio, 1.15),
  acelerar: (R, B) => acima(R, B, (M) => M.disparos, 1.1) || acima(R, B, (M) => M.acertos, 1.15),
  rastro: (R, B) => acima(R, B, zn('rastro')), crescer: (R, B) => acima(R, B, (M) => M.porAcerto, 1.05) || acima(R, B, (M) => M.raio, 1.05),
  prisao: (R, B) => acima(R, B, st('preso@0.9')), queimadura: (R, B) => acima(R, B, (M) => M.dps, 1.2), vendaval: (R, B) => acima(R, B, (M) => M.rajada, 1.2),
  ilusao: (R, B) => acima(R, B, zn('clone')), tormenta: (R, B) => acima(R, B, ef('raioCeu'), 1.1), atraso: (R, B) => acima(R, B, (M) => M.lentidao, 1.1), drenar: (R, B) => acima(R, B, (M) => M.curas, 1.1),
  orbitar: (R, B) => acima(R, B, zn('satelite')), retornar: (R, B) => acima(R, B, (M) => M.voltas) || (R.forma === 'bumerangue' && acima(R, B, (M) => M.acertos, 1.15)), congelar: (R, B) => acima(R, B, st('gelo@1')),
  vampirismo: (R, B) => acima(R, B, (M) => M.curas, 1.1) || acima(R, B, (M) => M.sangue), sobrecarga: (R, B) => acima(R, B, ef('sobrecarga')) && (acima(R, B, (M) => M.porAcerto, 1.05) || acima(R, B, (M) => M.raio, 1.05)),
  espelho: (R, B) => acima(R, B, (M) => M.entidades, 1.1) || acima(R, B, ef('raio')) || acima(R, B, ef('nova'), 1.3) || acima(R, B, ef('macaCaiu'), 1.5), gravidade: (R, B) => acima(R, B, zn('pocoRunico')) && acima(R, B, (M) => M.empurrao, 1.1),
  execucao: (R, B) => acima(R, B, ef('execucao')), reflexo: (R, B) => acima(R, B, ef('garraReflexo')) && acima(R, B, (M) => M.rebatidos), cinzas: (R, B) => acima(R, B, zn('cinza')) && acima(R, B, (M) => M.curas),
  caos: (R, B) => acima(R, B, st('discordia@2.6')), pesadelo: (R, B) => acima(R, B, st('sono@1.8')), forja: (R, B) => acima(R, B, (M) => M.forja), mare: (R, B) => acima(R, B, zn('mareRunica')),
  ressonancia: (R, B) => acima(R, B, (M) => M.pulsos) && acima(R, B, (M) => M.danoPulso), fratura: (R, B) => acima(R, B, st('marca@3')), colheita: (R, B) => acima(R, B, (M) => M.colhido), impeto: (R, B) => acima(R, B, (M) => M.cheio, 1.4),
};
test('toda runa tem um efeito definido na matriz', () => assert.deepEqual(IDS.filter((r) => !EFEITO[r]), []));
let total = 0, ok = 0;
for (const id of Object.keys(MAGIAS)) test(`matriz: ${id}`, () => {
  const bases = CENAS.map(() => null), base = (c) => (bases[c] ??= CENAS[c].map((o) => medir(id, [], o))), falhas = []; assert.ok(base(0).every((b) => b.dano > 0), 'não causa dano');
  const passa = (r) => { for (let c = 0; c < CENAS.length; c++) for (const o of CENAS[c]) { const R = medir(id, [r], o); if ((R.efeitos.runa ?? 0) > 0 && EFEITO[r](R, base(c))) return true; }
    for (const o of PROPRIA[r]?.(MAGIAS[id]) ?? []) { const R = medir(id, [r], o); if ((R.efeitos.runa ?? 0) > 0 && EFEITO[r](R, [medir(id, [], o)])) return true; } return false; };
  for (const r of IDS) { total++; if (passa(r)) ok++; else falhas.push(r); }
  assert.deepEqual(falhas, [], `${id}: sem efeito mensurável`);
});
test('resumo da matriz', () => { console.log(`matriz: ${total} combinações (${Object.keys(MAGIAS).length} magias × ${IDS.length} runas), ${ok} ok, ${total - ok} no-op`); assert.equal(ok, total); });
// Contraprova: a mesma magia sem runa, com outro sorteio, não pode "passar" pelos efeitos — senão o teste estaria medindo sorte.
test('contraprova: sorteio sozinho quase nunca passa por efeito de runa', () => {
  let falsos = 0, n = 0; const quais = {};
  for (const id of Object.keys(MAGIAS)) { const B = CENAS[0].map((o) => medir(id, [], o)), R = medir(id, [], { semente: 99 }); for (const r of IDS) { n++; if (EFEITO[r](R, B)) { falsos++; quais[r] = (quais[r] ?? 0) + 1; } } }
  console.log(`contraprova: ${falsos} falsos em ${n}`, JSON.stringify(quais)); assert.ok(falsos / n < 0.02, `${falsos}/${n}`);
});
