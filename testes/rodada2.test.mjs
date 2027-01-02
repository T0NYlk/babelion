// Regras fechadas da rodada 2: essência, missão, favor, placar de dano e falas.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Jogo } from '../js/jogo.js'; import { savePadrao } from '../js/save.js';
import { PATROCINADORES, ORDEM_PATROCINADORES } from '../js/dados/patrocinadores.js'; import { FALAS } from '../js/dados/falas.js'; import { MAGIAS } from '../js/dados/magias.js'; import { RUNAS } from '../js/dados/runas.js';
import { aceitarMissao, opcoesMissao, textoMissao, DIST_ANDAR, ganchoMissao } from '../js/patrocinadores.js';
import { aplicarFimDeRun, favorDaRun, ganharFavor, nivelFavor, proximoFavor, magiaLiberada, runaLiberada, NIVEIS_FAVOR, desbloqueiosFavor } from '../js/progresso.js';
import { tabelaDano } from '../js/placar.js'; import { falaDe, falaDePacto } from '../js/falas.js'; import { gerarEscolhas, gerarRecompensas, aplicarRecompensa } from '../js/escolhas.js';
import { simular } from './simulador.mjs';

const novo = (patronoId = 'anansi', save = savePadrao()) => new Jogo({ patronoId, save, semente: 5 });
const METAS = { anansi: [125, 250], amaterasu: [85, 170], quetzalcoatl: [5, 10], loki: [45, 90], iansa: [250, 500], cronos: [150, 300], bastet: [45, 90], shiva: [85, 170], eris: [30, 60], morfeu: [100, 200], hefesto: [90, 180], iara: [22, 44] }; // recalibradas na rodada 4

test('12 deuses selecionáveis: run começa com a magia inicial certa', () => { assert.equal(ORDEM_PATROCINADORES.length, 12); for (const id of ORDEM_PATROCINADORES) { const j = novo(id); assert.equal(j.magias[0].id, PATROCINADORES[id].magias[0]); for (let i = 0; i < 300 && !j.fim; i++) { if (j.telas.length) j.concluirTela(); j.atualizar(1 / 60, { x: 0, y: 0 }); } } });
test('cada deus tem 3 magias e 1 runa próprias, todas existentes', () => { const vistas = new Set(); for (const d of Object.values(PATROCINADORES)) { assert.equal(d.magias.length, 3); for (const m of d.magias) { assert.ok(MAGIAS[m], m); assert.equal(MAGIAS[m].inicial, d.id, m); assert.ok(!vistas.has(m)); vistas.add(m); } assert.equal(RUNAS[d.runa]?.tematica, d.id, d.runa); } assert.equal(vistas.size, 36); });
test('metas de missão são exatamente as pedidas', () => { for (const [id, [f, d]] of Object.entries(METAS)) { const o = opcoesMissao(novo(id)); assert.deepEqual(o.map((x) => x.alvo), [f, d]); for (const x of o) assert.ok(x.texto.includes(String(x.alvo))); } });
test('escolha de missão aparece no andar 2, uma vez só', () => { const j = novo(); assert.equal(j.telas.length, 0); j.irParaAndar(2); assert.equal(j.telas[0].nome, 'missao'); aceitarMissao(j, 'dificil'); j.concluirTela(); assert.equal(j.missao.alvo, 250); assert.ok(j.missao.dificil); j.irParaAndar(3); assert.equal(j.telas.length, 0); });
test('missão fácil: escolha entre runa rara, cura de 50% e 30 garantidos', () => {
  const s = savePadrao(), j = novo('anansi', s); aceitarMissao(j, 'facil'); j.missao.prog = j.missao.alvo; ganchoMissao(j, 'atualizar', 0); assert.ok(j.missao.cumprida); assert.equal(j.telas.at(-1).nome, 'recompensa'); assert.equal(j.garantida, 0);
  const ops = gerarRecompensas(j); assert.deepEqual(ops.map((o) => o.tipo), ['runa', 'cura50', 'essenciaFixa']); assert.equal(RUNAS[ops[0].id].raridade, 'rara'); aplicarRecompensa(j, ops[2]); assert.equal(s.essencia, 30); j.jogador.vida = 10; aplicarRecompensa(j, ops[1]); assert.equal(j.jogador.vida, 60);
});
test('missão difícil: runa rara, 60 garantidos e favor dobrado', () => {
  const s = savePadrao(), j = novo('anansi', s); aceitarMissao(j, 'dificil'); j.missao.prog = j.missao.alvo; ganchoMissao(j, 'atualizar', 0); assert.equal(s.essencia, 60); assert.equal(j.runas.length, 1); assert.equal(RUNAS[j.runas[0]].raridade, 'rara'); assert.equal(favorDaRun(j).total, 30);
});
test('progresso parcial vira favor proporcional; chefe soma 2', () => {
  const j = novo(); assert.equal(favorDaRun(j).total, 0); aceitarMissao(j, 'facil'); j.missao.prog = j.missao.alvo * 0.65; assert.equal(favorDaRun(j).total, 6); j.chefesMortos = 2; assert.equal(favorDaRun(j).total, 10); j.terminar('morte'); const s = savePadrao(), r = aplicarFimDeRun(s, j.resumo()); assert.equal(s.favor.anansi, 10); assert.equal(r.favorNovos[0].nivel, 1);
});
test('favor libera nos níveis 10, 30, 60, 100 e 150', () => {
  assert.deepEqual(NIVEIS_FAVOR, [10, 30, 60, 100, 150]);
  for (const d of Object.values(PATROCINADORES)) {
    const s = savePadrao(), em = (p) => { s.favor[d.id] = p; }; assert.equal(desbloqueiosFavor(d.id).length, 5);
    em(9); assert.ok(!runaLiberada(s, d.runa)); em(10); assert.ok(runaLiberada(s, d.runa)); em(29); assert.ok(!magiaLiberada(s, d.magias[1])); em(30); assert.ok(magiaLiberada(s, d.magias[1])); em(60); assert.equal(nivelFavor(s, d.id), 3); assert.equal(novo(d.id, s).patrono.nivel, 3);
    em(99); assert.ok(!magiaLiberada(s, d.magias[2])); em(100); assert.ok(magiaLiberada(s, d.magias[2])); em(149); assert.equal(proximoFavor(s, d.id).nivel, 5); em(150); assert.equal(proximoFavor(s, d.id), null);
  }
  assert.equal(ganharFavor(savePadrao(), 'loki', 65).length, 3);
});
test('missão do Quetzalcóatl conta distância corrida, não empurrão', () => { const j = novo('quetzalcoatl'); aceitarMissao(j, 'facil'); j.jogador.distancia += DIST_ANDAR * 2.5; ganchoMissao(j, 'atualizar', 0); assert.equal(textoMissao(j), '2,5/5'); });
test('progresso conta cada inimigo uma vez', () => { const j = novo(); aceitarMissao(j, 'facil'); for (let i = 0; i < 90; i++) j.atualizar(1 / 60, { x: 0, y: 0 }); const e = j.inimigos.itens[0]; e.nasce = 0; const a = j.missao.prog; e.contado = ''; e.teia = 0; for (let i = 0; i < 4; i++) { j.aplicar(e, 'teia', 1); e.teia = 0; } assert.equal(j.missao.prog, a + 1); });

test('morte mantém 50% arredondado para cima; garantida fica inteira', () => {
  for (const [v, fica] of [[101, 51], [100, 50], [1, 1], [0, 0], [33.2, 17]]) { const s = savePadrao(), j = novo('anansi', s); j.garantir(60); j.essencia = v; assert.equal(j.essenciaSeTerminar(), fica); j.terminar('morte'); const r = j.resumo(); assert.equal(r.essenciaGanha, fica); assert.equal(r.essenciaRun, r.essenciaGanha + r.essenciaPerdida); aplicarFimDeRun(s, r); assert.equal(s.essencia, 60 + fica); }
});
test('sair depois do chefe leva 100%', () => { const s = savePadrao(), j = novo('anansi', s); j.essencia = 101; j.sairDaTorre(); aplicarFimDeRun(s, j.resumo()); assert.equal(s.essencia, 101); assert.equal(j.resumo().essenciaPerdida, 0); });
test('essência do chefe é garantida na hora', () => { const s = savePadrao(), j = novo('anansi', s); j.irParaAndar(5); j.telas.length = 0; j.chefe.nasce = 0; j.matar(j.chefe); assert.ok(s.essencia > 0); assert.equal(s.essencia, j.garantida); });

test('placar fecha: soma das linhas = total, magia com 0 aparece', () => {
  for (const id of ['anansi', 'loki', 'quetzalcoatl', 'eris', 'hefesto', 'iara']) {
    const r = simular({ patronoId: id, semente: 9, andarMax: 4 }), t = r.dano, soma = t.reduce((a, l) => a + l.dano, 0); assert.ok(r.danoTotal > 0); assert.ok(Math.abs(soma - r.danoTotal) < 1e-6 * r.danoTotal, id); assert.ok(Math.abs(t.reduce((a, l) => a + l.pct, 0) - 100) < 1e-6);
    assert.equal(t.reduce((a, l) => a + l.abates, 0), r.abates, id); for (const m of r.magias) assert.ok(t.some((l) => l.tipo === 'magia' && l.id === m.id)); for (let i = 1; i < t.length; i++) assert.ok(t[i - 1].dano >= t[i].dano); assert.ok(t.filter((l) => l.mvp).length <= 1);
  }
  const j = novo(); j.aprender('nova'); assert.equal(tabelaDano(j).find((l) => l.id === 'nova').dano, 0);
});
test('level up: 3 cartões distintos com raridade e mudança; variedade ao longo da run', () => {
  const j = novo(), vistos = new Set(); for (let n = 2; n < 30; n++) { j.nivel = n; const o = gerarEscolhas(j); assert.equal(o.length, 3); assert.equal(new Set(o.map((x) => x.tipo + x.id)).size, 3); for (const x of o) { assert.ok(['comum', 'rara', 'epica'].includes(x.raridade)); assert.ok(x.muda); vistos.add(x.tipo + x.id); } } assert.ok(vistos.size >= 15, String(vistos.size));
});

test('falas: mínimo por contexto, até 90 caracteres, sem clichê proibido e sem repetição entre deuses', () => {
  const MIN = { primeira: 1, pacto: 4, voltouRapido: 1, voltouLonge: 1, missao: 2, recompensa: 2, falhou: 1, chefe: 2, morteRapida: 1, morteLonga: 1, saida: 1, rival: 1 }, todas = new Set(), nomes = Object.values(PATROCINADORES).map((d) => d.nome);
  for (const id of ORDEM_PATROCINADORES) { for (const [c, n] of Object.entries(MIN)) assert.ok(FALAS[id][c].length >= n, id + c); for (const t of Object.values(FALAS[id]).flat()) { assert.ok(t.length <= 90, t); assert.ok(!/bravo|guerreir|coragem|destino/i.test(t), t); assert.ok(!todas.has(t)); todas.add(t); } assert.ok(nomes.some((n) => n !== PATROCINADORES[id].nome && FALAS[id].rival[0].includes(n)), id); }
});
test('fala de pacto: primeira vez, reação à morte uma vez, sem repetir a última', () => {
  const s = savePadrao(); assert.equal(falaDePacto(s, 'loki'), FALAS.loki.primeira[0]); s.encontros.loki = 1; s.ultimaRun = { deus: 'loki', andar: 2, motivo: 'morte', comentada: false }; assert.equal(falaDePacto(s, 'loki'), FALAS.loki.voltouRapido[0]); assert.notEqual(falaDePacto(s, 'loki'), FALAS.loki.voltouRapido[0]);
  let ant = ''; for (let i = 0; i < 60; i++) { const f = falaDe(s, 'loki', 'pacto'); assert.notEqual(f, ant); ant = f; }
});
