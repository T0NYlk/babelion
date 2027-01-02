// Exportar -> importar: tudo o que sai do jogo tem de voltar, mesmo maltratado pela colagem; cortado ou adulterado, não.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { savePadrao, exportarSave, importarSave, lerSave, normalizar } from '../js/save.js';
import { simular } from './simulador.mjs';
function avancado() {
  const s = savePadrao(); Object.assign(s, { essencia: 4818, recordeAndar: 28, runasLiberadas: ['fratura', 'colheita'], favor: { loki: 64.5, iansa: 12 }, melhorias: { vida: 8, dash: 6 } });
  for (let i = 0; i < 60; i++) { s.vistos.push(`visto${i}~?>ção`); s.contagem[`c${i}>>?`] = i * 7.5; } return s;
}
const igual = (t, s, m) => assert.deepEqual(importarSave(t), s, m);
test('save vazio e save avançado voltam idênticos', () => { for (const s of [savePadrao(), avancado()]) { igual(exportarSave(s), s); igual(exportarSave(importarSave(exportarSave(s))), s, 'segunda volta'); } });
test('save que saiu de uma run de verdade volta idêntico', () => { const s = savePadrao(); simular({ patronoId: 'loki', semente: 3, andarMax: 6, save: s }); const n = normalizar(JSON.parse(JSON.stringify(s))); igual(exportarSave(n), n); });
test('estragos comuns de copiar e colar são desfeitos', () => {
  const s = avancado(), t = exportarSave(s), m = Math.floor(t.length / 2); assert.ok(/\+/.test(t) && /\//.test(t), 'o exemplo precisa ter + e /');
  const C = { quebras: t.replace(/(.{60})/g, '$1\r\n'), invisivel: t.slice(0, m) + '\u200B' + t.slice(m) + '\u200E', bom: '\uFEFF' + t, aspas: `"${t}"`, crases: '`' + t + '`', ponto: t + '.', antes: 'Meu save: ' + t, depois: t + '\nobrigado', duasVezes: t + t, cortadoEInteiro: t.slice(0, m) + t, espacos: t.replaceAll('+', ' '), url: t.replaceAll('+', '-').replaceAll('/', '_'), semIgual: t.replace(/=+\./, '.'), minusculo: t.replace('BABELION1', 'babelion1') };
  for (const k in C) igual(C[k], s, k);
});
test('código cortado ou adulterado é recusado, com o motivo', () => {
  const t = exportarSave(avancado()), a = 'BABELION1.'.length, z = t.lastIndexOf('.');
  for (let i = a; i < z; i += 37) { const r = lerSave(t.slice(0, i) + (t[i] === 'A' ? 'B' : 'A') + t.slice(i + 1)); assert.equal(r.save, null, 'posição ' + i); assert.equal(r.erro, 'alterado'); }
  for (const n of [20, 400]) assert.equal(importarSave(t.slice(0, -n)), null, 'corte de ' + n);
  for (const n of [1, 3]) { const r = lerSave(t.slice(0, -n)); assert.equal(r.save.essencia, avancado().essencia); assert.equal(r.conferido, false, 'soma cortada: entra, mas avisa'); } assert.equal(lerSave(t.slice(0, 300)).erro, 'incompleto'); assert.equal(lerSave('  \n').erro, 'vazio'); assert.equal(lerSave('oi').erro, 'desconhecido');
});
test('JSON puro do save entra; outro JSON, não', () => { const s = avancado(); igual(JSON.stringify(s), s); igual('save:\n' + JSON.stringify(s, null, 2), s); for (const x of ['{}', '[1]', '{"a":1}', '{"essencia":5', 'null']) assert.equal(importarSave(x), null, x); });
test('save muito grande exporta e volta', () => { const s = savePadrao(); for (let i = 0; i < 20000; i++) s.contagem['x' + i] = i; igual(exportarSave(s), s); });
