import test from 'node:test'; import assert from 'node:assert/strict';
import { Jogo } from '../js/jogo.js'; import { savePadrao } from '../js/save.js'; import { RELIQUIAS } from '../js/dados/reliquias.js'; import { ganharReliquia, sortearReliquia } from '../js/reliquias.js';
import { tentarDash, ferirJogador } from '../js/jogador.js'; import { criarInimigo } from '../js/inimigos.js'; import { CHEFES } from '../js/dados/inimigos.js'; import { planoAndar } from '../js/andares.js';
const novo = (id, s = 1) => { const j = new Jogo({ patronoId: id ?? 'anansi', save: savePadrao(), semente: s }); return j; };
const inimigo = (j, dx = 40) => { const e = criarInimigo(j, 'perseguidor', j.jogador.x + dx, j.jogador.y); e.nasce = 0; j.grade.montar(j.inimigos); return e; };

test('toda relíquia pode ser ganha e a run continua', () => {
  for (const id of Object.keys(RELIQUIAS)) { const j = novo(); assert.ok(ganharReliquia(j, id)); assert.equal(ganharReliquia(j, id), false); tentarDash(j, 1, 0); inimigo(j); for (let i = 0; i < 1500; i++) { while (j.telas.length) j.concluirTela(); j.atualizar(1 / 60, { x: Math.cos(i / 40), y: Math.sin(i / 40) }); } assert.ok(Number.isFinite(j.jogador.vida)); assert.deepEqual(j.resumo().reliquias, [id]); }
});
test('fio solto deixa teia que prende sem magia associada', () => { const j = novo('quetzalcoatl'); ganharReliquia(j, 'fioSolto'); const e = inimigo(j, 30); tentarDash(j, -1, 0); j.atualizar(1 / 60, { x: 0, y: 0 }); assert.ok(e.teia > 0); });
test('máscara rachada salva uma única vez', () => { const j = novo(); ganharReliquia(j, 'mascaraRachada'); j.jogador.invT = 0; ferirJogador(j, 999); assert.equal(j.fim, null); assert.equal(j.jogador.vida, 30); j.jogador.invT = 0; ferirJogador(j, 999); assert.equal(j.fim, 'morte'); });
test('pena viva dá 3 cargas; chave torta tira uma onda', () => { const j = novo(); ganharReliquia(j, 'penaViva'); assert.equal(j.jogador.cargasMax, 3); const n = planoAndar(4).ondas.length; ganharReliquia(j, 'chaveTorta'); j.irParaAndar(4); assert.equal(j.andar.totalOndas, n - 1); });
test('chefes giram: 5 guardião, 10 tecelã, 15 sino, 20 guardião', () => { assert.deepEqual([5, 10, 15, 20].map((n) => planoAndar(n).chefe), ['guardiao', 'tecela', 'sino', 'guardiao']); for (const c of ['tecela', 'sino']) assert.ok(CHEFES[c].nome); });
test('chefe derrotado dá relíquia e a essência entra antes da decisão', () => { const j = novo(); j.irParaAndar(5); while (j.telas.length) j.concluirTela(); j.chefe.nasce = 0; j.ferir(j.chefe, 1e9); assert.equal(j.reliquias.length, 1); const t = j.telas.find((x) => x.nome === 'chefe'); assert.equal(t.dados.reliquia, j.reliquias[0]); assert.ok(j.essencia >= 40, String(j.essencia)); });
test('sorteio não repete e termina em null', () => { const j = novo(); for (let id; (id = sortearReliquia(j)); ) ganharReliquia(j, id); assert.equal(j.reliquias.length, Object.keys(RELIQUIAS).length); });
