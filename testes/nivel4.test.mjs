import test from 'node:test'; import assert from 'node:assert/strict';
import { textoResultado, LINK } from '../js/compartilhar.js'; import { Jogo } from '../js/jogo.js'; import { savePadrao, exportarSave, importarSave } from '../js/save.js';
import { ORDEM_PATROCINADORES, PATROCINADORES } from '../js/dados/patrocinadores.js'; import { MAGIAS } from '../js/dados/magias.js'; import { RUNAS } from '../js/dados/runas.js';
import { planoAndar } from '../js/andares.js'; import { verificarDeuses, deusLiberado } from '../js/progresso.js';

test('resultado compartilhado traz andar, deus, tempo, abates e link', () => {
  const t = textoResultado({ andar: 12, patrono: 'iansa', missao: true, motivo: 'saida', tempo: 395, abates: 1, magias: [{ id: 'tempestade' }] });
  for (const x of ['andar 12', 'Iansã', 'missão cumprida', '6:35', '1 abate\n', 'Tempestade', LINK]) assert.ok(t.includes(x), `${x} em\n${t}`);
});
test('resumo real de cada deus vira texto sem undefined', () => {
  for (const id of ORDEM_PATROCINADORES) { const j = new Jogo({ patronoId: id, save: savePadrao(), semente: 3 }); const t = textoResultado({ ...j.resumo(), motivo: 'morte' }); assert.ok(t.includes(PATROCINADORES[id].nome)); assert.ok(!/undefined|NaN|null/.test(t), t); }
});
test('todo deus tem retrato, falas, magia e runa existentes', () => {
  assert.equal(ORDEM_PATROCINADORES.length, 6);
  for (const id of ORDEM_PATROCINADORES) { const d = PATROCINADORES[id]; assert.ok(MAGIAS[d.magia], id); assert.ok(RUNAS[d.runa], id); for (const f of ['pacto', 'missao', 'recompensa', 'chefe', 'morte']) assert.ok(d.falas[f], `${id}.${f}`); }
});
test('desbloqueio sobrevive a exportar e importar', () => {
  const s = savePadrao(); verificarDeuses(s, { andar: 10, chefe: true }); const v = importarSave(exportarSave(s)); assert.ok(deusLiberado(v, 'cronos') && deusLiberado(v, 'iansa')); assert.ok(!deusLiberado(v, 'loki'));
});
test('rotação de chefes até o andar 60', () => { const c = ['guardiao', 'tecela', 'sino']; for (let n = 1; n <= 60; n++) assert.equal(planoAndar(n).chefe || null, n % 5 ? null : c[(n / 5 - 1) % 3], `andar ${n}`); });
test('missão da Amaterasu: passo curto mantém a conta, sair do lugar zera', () => {
  const j = new Jogo({ patronoId: 'amaterasu', save: savePadrao(), semente: 5 }); j.irParaAndar(2); while (j.telas.length) j.concluirTela();
  const p = j.jogador, q = { x: 0, y: 0 }; j.atualizar(1 / 60, q); j.missao.x = p.x; j.missao.y = p.y; j.missao.prog = 30;
  p.x += 50; j.atualizar(1 / 60, q); assert.ok(j.missao.prog >= 30); p.x += 60; j.atualizar(1 / 60, q); assert.ok(j.missao.prog < 30);
});
