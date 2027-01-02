// Rodada 4: loja com níveis especiais, marco, magias e trajes à venda, save v4, sair pela pausa e flags de deuses.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { MELHORIAS, precoNivel } from '../js/dados/loja.js'; import { COSMETICOS, TIPOS_COSMETICO } from '../js/dados/cosmeticos.js'; import { PATROCINADORES, ORDEM_PATROCINADORES } from '../js/dados/patrocinadores.js'; import { AREAS, ORDEM_AREAS } from '../js/dados/areas.js'; import { RUNAS } from '../js/dados/runas.js'; import { MAGIAS } from '../js/dados/magias.js';
import { savePadrao, normalizar } from '../js/save.js'; import * as P from '../js/progresso.js'; import { proximoObjetivo } from '../js/objetivos.js'; import { CONDICAO_DEUS, aberto } from '../js/desbloqueios.js';
import { Jogo } from '../js/jogo.js'; import { gerarEscolhas } from '../js/escolhas.js'; import { ferirJogador, tentarDash } from '../js/jogador.js'; import { criarInimigo } from '../js/inimigos.js';
const rico = (o = {}) => Object.assign(savePadrao(), { essencia: 1e6 }, o), P0 = { x: 0, y: 0 };
const sobe = (j, n) => { j.irParaAndar(n); j.telas.length = 0; };
const run = (m, semente = 3) => { const s = savePadrao(); s.melhorias = m; const j = new Jogo({ patronoId: 'cronos', save: s, semente }); j.telas.length = 0; return j; };
test('save da versão 3 passa para a 4 sem perder nem devolver nada', () => {
  const v3 = { ...savePadrao(), versao: 3, essencia: 4818, recordeAndar: 28, melhorias: { vida: 8, dash: 6, essencia: 8, reroll: 4 }, runasLiberadas: ['fratura', 'impeto'], cosmeticos: ['rastroBrasas'], equipado: { rastro: 'rastroBrasas', aura: '' }, favor: { loki: 64 } }; delete v3.magiasLiberadas;
  const s = normalizar(JSON.parse(JSON.stringify(v3))); assert.equal(s.essencia, 4818); for (const k of ['recordeAndar', 'melhorias', 'runasLiberadas', 'cosmeticos', 'favor']) assert.deepEqual(s[k], v3[k], k); assert.equal(s.equipado.rastro, 'rastroBrasas'); assert.equal(s.equipado.skin, ''); assert.deepEqual(s.magiasLiberadas, []); assert.equal(s.migracao.essencia, 0);
});
test('preços: todos os níveis visíveis, sempre subindo, e o custo restante bate com o que se paga', () => {
  for (const m of Object.values(MELHORIAS)) { const s = rico({}); s.estat.chefes = 9; const L = P.niveisMelhoria(s, m.id); assert.equal(L.length, m.max); for (let i = 1; i < L.length; i++) assert.ok(L[i].preco > L[i - 1].preco, m.id + i); assert.ok(L.every((l) => l.efeito)); assert.ok(L.at(-1).especial && L.at(-1).nome); const r = P.custoRestante(s, m.id), a = s.essencia; while (P.comprarMelhoria(s, m.id)); assert.equal(a - s.essencia, r); assert.equal(P.custoRestante(s, m.id), 0); assert.equal(s.melhorias[m.id], m.max); }
});
test('Mãos de Ouro: do 4º nível em diante só com 5 chefes; quem já tinha mais mantém', () => {
  const s = rico(); while (P.comprarMelhoria(s, 'essencia')); assert.equal(s.melhorias.essencia, 3); const t = P.travaMelhoria(s, 'essencia'); assert.equal(t.alvo, 5); s.estat.chefes = 5; assert.equal(P.travaMelhoria(s, 'essencia'), null); assert.ok(P.comprarMelhoria(s, 'essencia'));
  const v = normalizar({ versao: 3, melhorias: { essencia: 8 } }); assert.equal(v.melhorias.essencia, 8);
});
test('dá para comprar a loja inteira e a conta fecha; runa de deus continua fora', () => {
  const s = rico(); s.estat.chefes = 9; const r0 = P.resumoLoja(s), acao = { melhorar: P.comprarMelhoria, comprar: P.comprarRuna, comprarMagia: P.comprarMagia, comprarCosm: P.comprarCosmetico }, a = s.essencia; for (let L; (L = P.aVenda(s)).length;) assert.ok(acao[L[0].grupo](s, L[0].id), L[0].nome);
  assert.equal(a - s.essencia, r0.falta); assert.equal(P.resumoLoja(s).pct, 100); for (const r of Object.values(RUNAS)) if (r.tematica) { assert.ok(!r.preco); assert.ok(!P.comprarRuna(s, r.id)); } for (const m of Object.values(MAGIAS)) if (m.inicial) { assert.ok(!m.preco); assert.ok(!P.comprarMagia(s, m.id)); }
});
test('cosméticos: um traje por deus (600 a 1.500), rastro e aura de cada área, e todo tipo tem nome e vaga no save', () => {
  const C = Object.values(COSMETICOS), eq = savePadrao().equipado; for (const id of ORDEM_PATROCINADORES) { const k = C.filter((c) => c.tipo === 'skin' && c.deus === id); assert.equal(k.length, 1, id); assert.ok(k[0].preco >= 600 && k[0].preco <= 1500); } for (const a of ORDEM_AREAS) for (const t of ['rastro', 'aura']) assert.equal(C.filter((c) => c.tipo === t && c.area === a).length, 1, a + t);
  for (const [k, c] of Object.entries(COSMETICOS)) { assert.equal(k, c.id); assert.ok(TIPOS_COSMETICO[c.tipo]); assert.equal(eq[c.tipo], ''); } const s = rico(); P.comprarCosmetico(s, 'skinLoki'); P.comprarCosmetico(s, 'auraGrega'); assert.equal(s.equipado.skin, 'skinLoki'); assert.equal(s.equipado.aura, 'auraGrega'); P.equiparCosmetico(s, 'skinLoki'); assert.equal(s.equipado.skin, '');
});
test('Selo do Degrau: escudo a cada andar; Selo Partido fere em volta', () => {
  const j = run({ vida: 10 }); sobe(j, 3); assert.equal(j.jogador.escudo, 1); j.inimigos.limpar(); const e = criarInimigo(j, 'perseguidor', j.jogador.x + 50, j.jogador.y); e.nasce = 0; e.vida = e.vidaMax = 1e5; j.grade.montar(j.inimigos); j.jogador.invT = 0; const v = j.jogador.vida; assert.equal(ferirJogador(j, 30), false); assert.equal(j.jogador.vida, v); assert.ok(e.vida < 1e5); assert.ok(j.placar.linhas.get('dom:vida').dano > 0); sobe(j, 4); assert.equal(j.jogador.escudo, 1);
  const k = run({ vida: 8 }); sobe(k, 3); assert.equal(k.jogador.escudo, 0);
});
test('Passo Cortante: o dash fere quem está no caminho; Passo Profundo também deixa lento', () => {
  for (const n of [7, 8]) { const j = run({ dash: n }); sobe(j, 3); j.inimigos.limpar(); j.magias.length = 0; j.jogador.y -= 200; const e = criarInimigo(j, 'perseguidor', j.jogador.x + 60, j.jogador.y); e.nasce = 0; e.vida = e.vidaMax = 1e5; e.vel = 0; j.atualizar(1 / 60, P0); tentarDash(j, 1, 0); let lento = false; for (let i = 0; i < 40; i++) { j.telas.length = 0; j.atualizar(1 / 60, P0); lento ||= e.lento > 0; } assert.ok(e.vida < 1e5, 'nível ' + n); assert.equal(lento, n === 8); }
});
test('Quarta Via e Olho Clínico: quatro opções, sempre uma rara ou melhor', () => {
  for (let s = 1; s <= 40; s++) { const j = run({ reroll: 6 }, s); for (let n = 0; n < 6; n++) { j.nivel++; const o = gerarEscolhas(j); assert.equal(o.length, 4); assert.ok(o.some((x) => x.raridade !== 'comum')); const k = o.filter((x) => x.id).map((x) => x.tipo + x.id); assert.equal(new Set(k).size, k.length); } } assert.equal(gerarEscolhas(run({ reroll: 4 })).length, 3);
});
test('Chamado do Ouro: essência distante vem até o caçador', () => { const j = run({ essencia: 9 }); sobe(j, 3); j.soltar(j.jogador.x, j.jogador.y - 500, 'essencia', 5); for (let i = 0; i < 180; i++) { j.telas.length = 0; j.atualizar(1 / 60, P0); } assert.ok(j.essencia > 5); });
test('sair pela pausa encerra a run com resumo completo', () => { let r = null; const j = new Jogo({ patronoId: 'loki', save: savePadrao(), semente: 2, avisar: (e, d) => { if (e === 'fim') r = d; } }); j.essencia = 100; j.terminar('abandono'); assert.equal(r.motivo, 'abandono'); assert.equal(r.essenciaGanha, 50); assert.ok(Array.isArray(r.dano) && r.favor && 'missaoProg' in r); });
test('deuses: tudo aberto no modo de teste; a regra de lançamento está pronta e é alcançável', () => {
  const s = savePadrao(); for (const id of ORDEM_PATROCINADORES) { assert.ok(P.deusLiberado(s, id)); assert.equal(P.condicaoDeus(s, id), null); } const travados = Object.keys(CONDICAO_DEUS); assert.equal(travados.length, 9); for (const id of travados) { assert.ok(PATROCINADORES[id]); const c = CONDICAO_DEUS[id]; assert.ok(c.preco > 0 && c.alvo > 0 && c.medir(s) === 0); } assert.ok(!aberto('deuses', 'loki', { deuses: ['anansi'] }));
});
test('próximo objetivo nunca falta, nem com a loja zerada', () => { const s = rico({ recordeAndar: 28 }); s.estat.chefes = 9; s.estat.runs = 3; for (const e of [0, 100, 4818, 1e6]) { s.essencia = e; for (let r = 0; r < 4; r++) { s.estat.runs = r; const o = proximoObjetivo(s); assert.ok(o.texto && o.alvo > o.prog); } } });
test('missão da Iansã: todo acerto de raio conta, inclusive repetido no mesmo inimigo e saltos da cadeia', async () => {
  const { aceitarMissao, ganchoMissao } = await import('../js/patrocinadores.js'); const j = new Jogo({ patronoId: 'iansa', save: savePadrao(), semente: 1 }); aceitarMissao(j, 'facil'); const e = { contado: '' };
  for (const o of [{ magia: { id: 'tempestade' } }, { magia: { id: 'tempestade' } }, { magia: { id: 'corrente' } }, { raio: true, magia: { id: 'x' } }]) ganchoMissao(j, 'aoAcertar', e, o); assert.equal(j.missao.prog, 4); ganchoMissao(j, 'aoAcertar', e, { magia: { id: 'dardo' } }); assert.equal(j.missao.prog, 4);
});
test('três magias à venda: fora do sorteio até comprar, no sorteio depois', () => { const s = rico(), L = P.magiasDaLoja(); assert.equal(L.length, 3); for (const m of L) { assert.equal(P.magiaLiberada(s, m.id), false); assert.ok(P.comprarMagia(s, m.id)); assert.ok(P.magiaLiberada(s, m.id)); assert.equal(P.comprarMagia(s, m.id), false); } assert.ok(P.magiaLiberada(savePadrao(), 'dardo')); });
