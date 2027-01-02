import test from 'node:test'; import assert from 'node:assert/strict';
import { savePadrao, normalizar } from '../js/save.js'; import { Jogo } from '../js/jogo.js';
import { Tutorial, PASSOS, DICAS, dicaNova, cumprirDica } from '../js/tutorial.js';
import { faltasDe } from '../js/ui/montagem.js'; import { ajuda, GLOSSARIO, COMO_JOGAR } from '../js/ui/ajuda.js';

const jogo = (save) => new Jogo({ patronoId: 'loki', save, semente: 3 });
test('cada dica aparece uma vez, fica no save e sobrevive à normalização', () => {
  const s = savePadrao(); for (const id of Object.keys(DICAS)) { assert.ok(dicaNova(s, id).length > 0); assert.ok(cumprirDica(s, id)); assert.equal(cumprirDica(s, id), false); assert.equal(dicaNova(s, id), ''); }
  assert.deepEqual(normalizar(JSON.parse(JSON.stringify(s))).tutorial, Object.keys(DICAS)); assert.equal(dicaNova(s, 'nada'), ''); assert.equal(cumprirDica(s, 'nada'), false);
});
test('quem já tem mais de 3 runs pula o básico e ainda vê as dicas novas', () => {
  const s = savePadrao(); s.estat.runs = 4; s.tutorial = ['dash']; const t = new Tutorial(s); assert.ok(t.completo); for (const id in DICAS) assert.ok(dicaNova(s, id));
  const n = savePadrao(); n.estat.runs = 3; assert.equal(new Tutorial(n).completo, false);
});
test('dicas novas não contam como passo básico', () => { const s = savePadrao(); for (const id in DICAS) cumprirDica(s, id); assert.ok(s.tutorial.length >= PASSOS.length); const t = new Tutorial(s); assert.equal(t.completo, false); t.atualizar(jogo(s)); assert.equal(t.passo, 'mover'); });
test('essência em risco: aparece ao ganhar a primeira, dura 7 s de ação e não volta', () => {
  const s = savePadrao(); s.estat.runs = 9; const j = jogo(s), t = new Tutorial(s); j.telas.length = 0; t.atualizar(j); assert.equal(t.passo, ''); j.essencia = 5; j.tempo = 20; t.atualizar(j); assert.equal(t.passo, 'risco'); assert.match(t.texto, /garantida/i);
  j.tempo = 26; t.atualizar(j); assert.equal(t.passo, 'risco'); j.tempo = 27.1; t.atualizar(j); assert.equal(t.texto, ''); assert.ok(s.tutorial.includes('risco')); t.atualizar(j); assert.equal(t.texto, '');
});
test('a dica de risco espera os passos básicos', () => { const s = savePadrao(), j = jogo(s), t = new Tutorial(s); j.telas.length = 0; j.essencia = 5; t.atualizar(j); assert.equal(t.passo, 'mover'); });

test('sinergias que faltam: a runa que está na mão vem primeiro; runa fechada não é sugerida', () => {
  const tudo = () => true, nomes = (l) => l.map((x) => `${x.falta}>${x.sin.id}`);
  assert.deepEqual(faltasDe([null, null, null], { livres: [], liberada: tudo }), []);
  const a = faltasDe(['explodir', null, null], { livres: ['dividir'], liberada: tudo }); assert.equal(nomes(a)[0], 'dividir>fragmentacao'); assert.ok(a[0].tem); assert.ok(a.length <= 2);
  assert.equal(faltasDe(['dividir', 'explodir', null], { livres: [], liberada: tudo }).some((x) => x.sin.id === 'fragmentacao'), false);
  assert.deepEqual(faltasDe(['caos', null, null], { livres: [], liberada: (id) => id !== 'pesadelo' }), []);
  assert.equal(faltasDe(['explodir', 'perfurar', 'perfurar'], { livres: [], liberada: tudo }).length, 1);
});
test('ajuda cobre os termos pedidos', () => { const t = GLOSSARIO.map((g) => g[1]).join('|'); for (const x of ['Runa de evento', 'Sinergia', 'Favor', 'garantida', 'em risco', 'Missão', 'Dash', 'Mensageiro']) assert.ok(t.includes(x), x); assert.ok(COMO_JOGAR.length >= 4 && /data-acao="fecharAjuda"/.test(ajuda())); });
