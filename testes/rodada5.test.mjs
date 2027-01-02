// Rodada 5: importação vinda de outro aparelho, nascimento sem sobreposição, textos dos deuses e escala dos chefes.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { savePadrao, exportarSave, lerSave, VERSAO_SAVE } from '../js/save.js';
import { PATROCINADORES, ORDEM_PATROCINADORES } from '../js/dados/patrocinadores.js';
import { Jogo } from '../js/jogo.js'; import { criarInimigo } from '../js/inimigos.js'; import { MELHORIAS } from '../js/dados/loja.js';
const antigos = JSON.parse(readFileSync(new URL('./codigos_antigos.json', import.meta.url)));
const cheio = () => { const s = savePadrao(); Object.assign(s, { essencia: 4818, recordeAndar: 28 }); for (const id of ORDEM_PATROCINADORES) { s.favor[id] = 64; s.ultimaFala[id] = 3; } for (let i = 0; i < 260; i++) { s.vistos.push('verbete_' + i); s.contagem['criatura_' + i] = i * 7; } return s; };
const igual = (s, m) => { assert.equal(s?.essencia, 4818, m); assert.equal(s.recordeAndar, 28, m); };

test('códigos exportados por versões publicadas antes entram e migram', () => {
  assert.ok(antigos.length >= 4);
  for (const { versao, codigo } of antigos) for (const t of [codigo, codigo.replace(/.{64}/g, '$&\n'), codigo.slice(0, codigo.lastIndexOf('.'))]) { const r = lerSave(t); igual(r.save, 'versão ' + versao); assert.equal(r.save.versao, VERSAO_SAVE); assert.ok(r.save.favor.loki > 0); assert.deepEqual(Object.keys(r.save).sort(), Object.keys(savePadrao()).sort()); }
});
test('código longo sobrevive ao que os aplicativos fazem com o texto', () => {
  const t = exportarSave(cheio()); assert.ok(t.length > 6000); const corpo = t.slice(t.indexOf('.') + 1, t.lastIndexOf('.'));
  const casos = { quebras: t.replace(/.{76}/g, '$&\r\n'), espacos: t.replace(/.{40}/g, '$&  '), citacao: t.replace(/.{70}/g, '$&\n').split('\n').map((l) => '> ' + l).join('\n'), conversa: `Meu save:\n"${t}"\nabraço`, url: encodeURIComponent(t), invisivel: t.replace(/.{90}/g, '$&\u200B\u00AD'), duasVezes: t + '\n' + t, maisVirouEspaco: t.replace(/\+/g, ' '), semSoma: t.slice(0, t.lastIndexOf('.')), pontoSemSoma: t.slice(0, t.lastIndexOf('.') + 1), somaPelaMetade: t.slice(0, -3), semPrefixo: corpo, prefixoMinusculo: t.replace('BABELION1', 'babelion1'), json: JSON.stringify(cheio()), jsonBonito: JSON.stringify(cheio(), null, 2) };
  for (const k in casos) igual(lerSave(casos[k]).save, k);
  assert.equal(lerSave(t).conferido, true); assert.equal(lerSave(casos.semSoma).conferido, false);
});
test('cortado ou adulterado não entra, e o motivo aparece', () => {
  const t = exportarSave(cheio()), meio = Math.floor(t.length / 2), troca = t.slice(0, meio) + (t[meio] === 'A' ? 'B' : 'A') + t.slice(meio + 1);
  assert.equal(lerSave(troca).erro, 'alterado'); for (const n of [0.2, 0.5, 0.9]) { const r = lerSave(t.slice(0, Math.floor(t.length * n))); assert.equal(r.save, null); assert.equal(r.erro, 'incompleto'); }
  assert.equal(lerSave(' \n ').erro, 'vazio'); assert.equal(lerSave('oi, tudo bem?').erro, 'desconhecido'); assert.equal(lerSave('{"a":1}').save, null);
});
test('save pela metade ganha os valores padrão', () => { const r = lerSave('{"versao":1,"essencia":4818,"recordeAndar":28}'); igual(r.save); assert.deepEqual(r.save.config, savePadrao().config); });

test('ninguém nasce em cima de ninguém', () => {
  const j = new Jogo({ patronoId: 'loki', save: savePadrao(), semente: 5 }); j.telas.length = 0; j.inimigos.n = 0; const E = [];
  for (let i = 0; i < 40; i++) { const e = criarInimigo(j, i % 5 ? 'perseguidor' : 'kitsune', 300, 300, { elite: i % 9 === 0 }); if (e) E.push(e); }
  assert.ok(E.length >= 30); for (let a = 0; a < E.length; a++) for (let b = a + 1; b < E.length; b++) assert.ok(Math.hypot(E[a].x - E[b].x, E[a].y - E[b].y) >= E[a].r + E[b].r, `${a} e ${b} nasceram sobrepostos`);
});
test('cada deus tem uma linha fixa e curta', () => { for (const id of ORDEM_PATROCINADORES) { const l = PATROCINADORES[id].linha; assert.ok(l && l.length <= 48 && !/[.!?]$/.test(l), id + ': ' + l); } });
