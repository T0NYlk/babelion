import test from 'node:test'; import assert from 'node:assert/strict';
import { textoResultado, LINK } from '../js/compartilhar.js'; import { Jogo } from '../js/jogo.js'; import { savePadrao } from '../js/save.js';
import { ORDEM_PATROCINADORES, PATROCINADORES } from '../js/dados/patrocinadores.js'; import { MAGIAS } from '../js/dados/magias.js'; import { RUNAS } from '../js/dados/runas.js';
import { existsSync } from 'node:fs';

test('resultado compartilhado traz andar, deus, tempo, abates e link', () => {
  const t = textoResultado({ andar: 12, patrono: 'iansa', missao: true, motivo: 'saida', tempo: 395, abates: 1, magias: [{ id: 'tempestade' }] });
  for (const x of ['andar 12', 'Iansã', 'missão cumprida', '6:35', '1 abate\n', 'Tempestade', LINK]) assert.ok(t.includes(x), `${x} em\n${t}`);
});
test('resumo real de cada deus vira texto sem undefined', () => {
  for (const id of ORDEM_PATROCINADORES) { const j = new Jogo({ patronoId: id, save: savePadrao(), semente: 3 }); const t = textoResultado({ ...j.resumo(), motivo: 'morte' }); assert.ok(t.includes(PATROCINADORES[id].nome)); assert.ok(!/undefined|NaN|null/.test(t), t); }
});
test('todo deus tem retrato, magia e runa existentes', () => { for (const id of ORDEM_PATROCINADORES) { const d = PATROCINADORES[id]; assert.ok(MAGIAS[d.magia], id); assert.ok(RUNAS[d.runa], id); assert.ok(existsSync(new URL('../' + d.retrato, import.meta.url)), d.retrato); } });
