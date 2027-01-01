import test from 'node:test'; import assert from 'node:assert/strict';
import { savePadrao, exportarSave, importarSave, normalizar } from '../js/save.js';
import { precoMelhoria, comprarMelhoria, aplicarMelhorias, aplicarFimDeRun, registrarVisto, verificarDeuses, deusLiberado } from '../js/progresso.js';
import { MELHORIAS } from '../js/dados/loja.js'; import { PATROCINADORES } from '../js/dados/patrocinadores.js';
import { verificarConquistas } from '../js/conquistas.js'; import { Tutorial } from '../js/tutorial.js'; import { Jogo } from '../js/jogo.js';

test('exportar e importar preserva tudo, inclusive acentos e espaços colados', () => {
  const s = savePadrao(); s.essencia = 777; s.favor.anansi = 2; s.melhorias.vida = 3; s.vistos.push('ção'); const t = exportarSave(s);
  assert.deepEqual(importarSave(t), s); assert.deepEqual(importarSave(t.slice(0, 40) + '\n ' + t.slice(40)), s);
});
test('importar texto inválido devolve null', () => { const t = exportarSave(savePadrao()); for (const x of ['', 'oi', t.slice(0, -3), t.replace('A', 'B'), null, 'BABELION1.%%.0']) assert.equal(importarSave(x), null); });
test('loja: preço cresce, cobra certo, respeita máximo e saldo', () => {
  for (const id of Object.keys(MELHORIAS)) {
    const s = savePadrao(); assert.equal(comprarMelhoria(s, id), false); s.essencia = 1e6; let ant = 0, gasto = 0;
    for (let i = 0; i < MELHORIAS[id].max; i++) { const p = precoMelhoria(s, id); assert.ok(p > ant); ant = p; gasto += p; assert.ok(comprarMelhoria(s, id)); }
    assert.equal(precoMelhoria(s, id), null); assert.equal(comprarMelhoria(s, id), false); assert.equal(s.essencia, 1e6 - gasto);
  }
});
test('melhorias entram na run', () => { const s = savePadrao(); s.melhorias = { vida: 2, dash: 1 }; const j = new Jogo({ patronoId: 'anansi', save: s, semente: 1 }); assert.equal(j.jogador.vidaMax, 116); assert.equal(j.jogador.vida, 116); assert.ok(j.mods.recargaDash < 2.5); });
test('melhoria adulterada no save não passa do máximo', () => { const m = { vidaMax: 100, vel: 1, recargaDash: 2.5, xp: 1, essencia: 1, sorte: 0 }; aplicarMelhorias(normalizar({ melhorias: { vida: 999, dash: 999 } }), m); assert.equal(m.vidaMax, 164); assert.ok(m.recargaDash > 1); });
test('estatísticas acumulam', () => { const s = savePadrao(); aplicarFimDeRun(s, { motivo: 'morte', andar: 3, abates: 10, tempo: 60, chefes: 0, essenciaGanha: 0, missao: true, patrono: 'anansi' }); aplicarFimDeRun(s, { motivo: 'saida', andar: 5, abates: 5, tempo: 30, chefes: 1, essenciaGanha: 9 }); assert.deepEqual(s.estat, { runs: 2, mortes: 1, saidas: 1, abates: 15, tempo: 90, chefes: 1, missoes: { anansi: 1 } }); });
test('conquistas são ganhas uma única vez', () => {
  const s = savePadrao(); assert.equal(verificarConquistas(s, 'chefeMorreu', 'guardiao').length, 1); assert.equal(verificarConquistas(s, 'chefeMorreu', 'guardiao').length, 0);
  assert.equal(verificarConquistas(s, 'andar', 9).length, 0); assert.equal(verificarConquistas(s, 'andar', 10).length, 1); assert.equal(verificarConquistas(s, 'montagem', { slots: ['a', null, 'b'] }).length, 0); assert.equal(verificarConquistas(s, 'montagem', { slots: ['a', 'c', 'b'] }).length, 1);
  assert.equal(verificarConquistas(s, 'missao', 'anansi')[0].deus, 'anansi'); assert.equal(registrarVisto(s, 'x'), true); assert.equal(registrarVisto(s, 'x'), false);
});
test('desbloqueio de deuses', (t) => {
  if (!PATROCINADORES.loki) return t.skip('nível 2 ainda não incluído'); const s = savePadrao(); assert.ok(deusLiberado(s, 'anansi')); assert.ok(!deusLiberado(s, 'loki'));
  assert.deepEqual(verificarDeuses(s, { andar: 9 }), []); assert.deepEqual(verificarDeuses(s, { andar: 10 }), ['cronos']); assert.deepEqual(verificarDeuses(s, { chefe: true }), ['iansa']);
  s.favor.anansi = 3; assert.deepEqual(verificarDeuses(s), []); s.favor.amaterasu = 1; assert.deepEqual(verificarDeuses(s), ['loki']); assert.deepEqual(verificarDeuses(s, { andar: 20, chefe: true }), []);
});
test('tutorial avança e termina', () => {
  const s = savePadrao(), j = new Jogo({ patronoId: 'anansi', save: s, semente: 1 }), t = new Tutorial(s); t.atualizar(j); assert.equal(t.passo, 'mover'); j.jogador.distancia = 500; t.atualizar(j); assert.equal(t.passo, '');
  j.tempo = 9; t.atualizar(j); assert.equal(t.passo, 'dash'); j.jogador.cargas = 1; t.atualizar(j); j.ganharRuna('dividir'); t.atualizar(j); assert.equal(t.passo, 'montagem'); j.encaixar(0, 0, 0); t.atualizar(j); j.andar.escadaAberta = true; t.atualizar(j); assert.equal(t.passo, 'escada'); j.subindo = true; t.atualizar(j); assert.ok(t.completo); assert.equal(t.texto, '');
});
