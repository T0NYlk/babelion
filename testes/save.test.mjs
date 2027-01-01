import test from 'node:test'; import assert from 'node:assert/strict';
import { carregar, salvar, savePadrao, normalizar, CHAVE } from '../js/save.js';
import { ganharFavor, runaLiberada, comprarRuna, aplicarFimDeRun, PRECO_RUNA_TEMATICA } from '../js/progresso.js';

const loja = (ini = {}) => { const m = new Map(Object.entries(ini)); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };

test('salvar e carregar preserva a meta-progressão', () => {
  const l = loja(), s = savePadrao(); s.essencia = 321; s.recordeAndar = 7; ganharFavor(s, 'anansi', 12); salvar(s, l);
  const c = carregar(l); assert.equal(c.essencia, 321); assert.equal(c.recordeAndar, 7); assert.equal(c.favor.anansi, 12); assert.ok(runaLiberada(c, 'prisao'));
});
test('save corrompido ou estranho começa do zero sem travar', () => {
  for (const t of ['{', 'null', '[]', '42', '"x"', '']) assert.deepEqual(carregar(loja({ [CHAVE]: t })), savePadrao());
  assert.deepEqual(carregar({ getItem() { throw new Error('bloqueado'); } }), savePadrao());
});
test('save antigo ou com tipos errados mantém só o que é válido', () => {
  const s = normalizar({ essencia: 50, recordeAndar: 'muitos', favor: { loki: 2, x: -1 }, runasLiberadas: ['prisao', 3], config: null, lixo: 1 });
  assert.equal(s.essencia, 50); assert.equal(s.recordeAndar, 0); assert.equal(s.favor.loki, 30); assert.equal(s.favor.x, undefined); assert.deepEqual(s.runasLiberadas, ['prisao']); assert.equal(s.lixo, undefined);
});
test('favor 1 (10 pontos) libera a runa temática', () => {
  const s = savePadrao(); assert.equal(runaLiberada(s, 'vendaval'), false); assert.ok(runaLiberada(s, 'dividir'));
  ganharFavor(s, 'quetzalcoatl', 9); assert.equal(runaLiberada(s, 'vendaval'), false); assert.equal(ganharFavor(s, 'quetzalcoatl', 1)[0].nivel, 1); assert.ok(runaLiberada(s, 'vendaval'));
});
test('save da versão 1 migra sem perder nada e só uma vez', () => {
  const v1 = { versao: 1, essencia: 640, recordeAndar: 12, favor: { anansi: 2, loki: 1 }, runasLiberadas: ['prisao', 'ilusao', 'atraso'], deuses: ['loki', 'cronos'], melhorias: { vida: 3 }, vistos: ['tecela', 'perseguidor'], conquistas: ['andar10'], tutorial: ['mover'], estat: { runs: 9, mortes: 7, saidas: 2, abates: 900, tempo: 4000, chefes: 3, missoes: { anansi: 2, loki: 1 } }, config: { mudo: true, volume: 0.4, vibracao: false, efeitosReduzidos: true, joystick: 1.2, tremor: 0.5, daltonico: true } };
  const s = normalizar(structuredClone(v1)); assert.equal(s.versao, 2); assert.deepEqual(s.favor, { anansi: 30, loki: 15 });
  for (const k of ['essencia', 'recordeAndar', 'runasLiberadas', 'melhorias', 'vistos', 'conquistas', 'tutorial', 'estat', 'config']) assert.deepEqual(s[k], v1[k], k);
  for (const r of v1.runasLiberadas) assert.ok(runaLiberada(s, r)); assert.deepEqual(normalizar(JSON.parse(JSON.stringify(s))), s);
});
test('runa temática também pode ser comprada com essência', () => {
  const s = savePadrao(); assert.equal(comprarRuna(s, 'prisao'), false); s.essencia = PRECO_RUNA_TEMATICA + 5; assert.ok(comprarRuna(s, 'prisao')); assert.equal(s.essencia, 5); assert.equal(comprarRuna(s, 'prisao'), false);
});
test('fim de run credita essência e recorde', () => {
  const s = savePadrao(); assert.ok(aplicarFimDeRun(s, { essenciaGanha: 40, andar: 5 }).recorde); assert.equal(s.essencia, 40); assert.equal(aplicarFimDeRun(s, { essenciaGanha: 0, andar: 3 }).recorde, false); assert.equal(s.recordeAndar, 5);
});
