import test from 'node:test';
import assert from 'node:assert/strict';
import { savePadrao } from '../js/save.js';
import { CATEGORIAS, FILTROS, verbetes, progresso, filtrar, publico, sinergiasDoVerbete } from '../js/ui/codex.js';
import { ORIGENS, SINERGIAS_DO_ARQ, ARQUETIPOS } from '../js/dados/codex.js';
import { AREAS, ORDEM_AREAS } from '../js/dados/areas.js';
import { INIMIGOS, CHEFES } from '../js/dados/inimigos.js';
import { MAGIAS } from '../js/dados/magias.js';
import { RUNAS } from '../js/dados/runas.js';
import { PATROCINADORES } from '../js/dados/patrocinadores.js';
import { SINERGIAS } from '../js/dados/sinergias.js';

const novo = (extra = {}) => Object.assign(savePadrao(), extra), todos = (s) => CATEGORIAS.flatMap((c) => verbetes(s, c.id)), pega = (s, cat, id) => verbetes(s, cat).find((i) => i.id === id);
const TUDO = novo({ vistos: todos(novo()).map((i) => i.id) });

test('toda criatura, chefe, área e deus tem origem; todo verbete tem comportamento e dica', () => {
  for (const i of todos(TUDO)) {
    if (['deuses', 'areas', 'criaturas', 'chefes'].includes(i.cat)) { assert.ok(ORIGENS[i.id], `sem origem: ${i.id}`); assert.match(ORIGENS[i.id], /^[^.]+(\.C\.)?[^.]*\.$/, `origem de ${i.id} deve ser uma frase`); assert.ok(ORIGENS[i.id].length <= 125, `origem longa: ${i.id}`); }
    assert.ok(i.comp?.length > 8, `sem comportamento: ${i.id}`); assert.ok(i.dica.length > 8 && (i.selo || i.cat === 'reliquias') && i.nome && i.cor, i.id);
  }
  for (const id of Object.keys(ORIGENS)) assert.ok(todos(TUDO).some((i) => i.id === id), `origem sem verbete: ${id}`);
});
test('nenhuma entrada do jogo fica fora do livro, e nenhuma se repete', () => {
  const n = (c) => verbetes(TUDO, c).map((i) => i.id), unico = (L) => assert.equal(new Set(L).size, L.length);
  for (const c of CATEGORIAS) unico(n(c.id));
  for (const id of Object.keys(INIMIGOS)) assert.ok(n('criaturas').includes(id), id); assert.ok(n('criaturas').includes('mensageiro'));
  assert.deepEqual(n('chefes').sort(), Object.keys(CHEFES).sort()); assert.equal(n('areas').length, 12); assert.equal(n('runas').length, Object.keys(RUNAS).length); assert.equal(n('magias').length, Object.keys(MAGIAS).length);
});
test('progresso em % por categoria arredonda para baixo', () => {
  const s = novo({ vistos: ['saci', 'harpia'] }), L = verbetes(s, 'criaturas'); assert.deepEqual(progresso(L), { tem: 2, total: L.length, pct: Math.floor(200 / L.length) });
  for (const c of CATEGORIAS) { assert.equal(progresso(verbetes(novo(), c.id)).pct, 0); assert.equal(progresso(verbetes(TUDO, c.id)).pct, 100); }
  assert.equal(progresso([...Array(199).fill({ achado: true }), { achado: false }]).pct, 99); assert.equal(progresso([]).pct, 0);
});
test('selo separa encontrado de derrotado, com contagem e concordância', () => {
  const s = novo({ vistos: ['saci', 'harpia', 'grega'], contagem: { harpia: 1234, minotauro: 2 } });
  assert.equal(pega(s, 'criaturas', 'saci').selo, 'Encontrado'); assert.equal(pega(s, 'criaturas', 'harpia').selo, 'Derrotada ×1.234'); assert.equal(pega(s, 'chefes', 'minotauro').selo, 'Derrotado ×2'); assert.equal(pega(s, 'areas', 'grega').selo, 'Vencida ×2'); assert.equal(pega(s, 'criaturas', 'oni').selo, ''); assert.equal(pega(TUDO, 'magias', 'teia').selo, 'Anansi'); assert.equal(pega(TUDO, 'magias', 'dardo').selo, 'Geral'); assert.ok(verbetes(TUDO, 'runas').every((r) => ['Comum', 'Rara', 'De evento'].includes(r.selo)));
});
test('não encontrado não revela o nome, nem pela dica nem pela busca', () => {
  for (const i of todos(novo())) { assert.ok(!i.achado, i.id); assert.ok(!publico(i).toLowerCase().includes(i.nome.toLowerCase()), `${i.id} entregou o nome: ${publico(i)}`); assert.ok(!filtrar([i], i.nome).length, i.id); }
  const r = sinergiasDoVerbete(novo({ vistos: ['dividir'] }), pega(novo({ vistos: ['dividir'] }), 'runas', 'dividir')); assert.ok(r.length && r.every((x) => x.com[0] === '?'));
});
test('busca sem acento, filtro e listas vazias', () => {
  const s = novo({ vistos: ['mumia', 'boitata'] }), C = verbetes(s, 'criaturas');
  assert.deepEqual(filtrar(C, 'MÚMIA').map((i) => i.id), ['mumia']); assert.deepEqual(filtrar(C, 'mumia').map((i) => i.id), ['mumia']); assert.equal(filtrar(C, 'zzz').length, 0);
  assert.equal(filtrar(C, '', 'achados').length, 1); assert.equal(filtrar(C, '', 'faltam').length, C.length - 1); assert.equal(filtrar(C).length, C.length); assert.equal(filtrar(C, 'tradição celta').length, 3);
  assert.deepEqual(filtrar(verbetes(TUDO, 'criaturas'), "mo'o").map((i) => i.id).includes('moo'), true);
});
test('dicas: loja, favor, pacto, mensageiro; área de save antigo conta pela criatura vista', () => {
  const s = novo(); for (const r of Object.values(RUNAS)) { const d = pega(s, 'runas', r.id).dica; if (r.preco) assert.equal(d, 'À venda na Loja.'); else if (r.tematica) assert.match(d, /Favor 1 de/); else assert.doesNotMatch(d, /Loja|Favor/); }
  const c = Object.values(RUNAS).find((r) => r.preco).id; assert.doesNotMatch(pega(novo({ runasLiberadas: [c] }), 'runas', c).dica, /Loja/);
  assert.match(pega(s, 'magias', 'teia').dica, /Anansi/); assert.match(pega(s, 'criaturas', 'mensageiro').dica, /rara/); assert.ok(pega(novo({ vistos: ['saci'] }), 'areas', 'brasileira').achado);
});
test('o filtro que abre o livro é o de encontrados, e a linha do deus vem dos dados', () => {
  assert.equal(FILTROS[0][0], 'achados'); for (const d of verbetes(TUDO, 'deuses')) assert.equal(d.linha, PATROCINADORES[d.id].linha);
  for (const i of todos(novo())) assert.ok(i.dica.length <= 75, `dica longa: ${i.dica}`);
});
test('sinergias indicadas existem e todo arquétipo tem nome', () => {
  const ids = SINERGIAS.map((s) => s.id); for (const m of Object.values(MAGIAS)) { assert.ok(ARQUETIPOS[m.arq], m.arq); assert.equal(sinergiasDoVerbete(TUDO, pega(TUDO, 'magias', m.id)).length, 3); } for (const L of Object.values(SINERGIAS_DO_ARQ)) for (const id of L) assert.ok(ids.includes(id), id);
  for (const id of ORDEM_AREAS) assert.ok(AREAS[id].eventos[AREAS[id].eventoTipico]);
});
