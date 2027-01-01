// As 30 magias dos deuses (rodada 2): efeito prometido, origem do dano, Reverso seguro e runs curtas sem NaN.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Jogo } from '../js/jogo.js'; import { savePadrao } from '../js/save.js'; import { atualizarMagias } from '../js/magias.js'; import { criarInimigo } from '../js/inimigos.js';
import { MAGIAS } from '../js/dados/magias.js'; import { MAGIAS_DEUSES } from '../js/dados/magias_deuses.js'; import { PATROCINADORES } from '../js/dados/patrocinadores.js';
import { lugarSeguro, tentarReverso } from '../js/magias_deuses.js'; import { simular, botMover } from './simulador.mjs';
const IDS = ['fio', 'historias', 'espelhoSagrado', 'amanhecer', 'serpenteVento', 'penas', 'mascaras', 'chamasVerdes', 'espadaCobre', 'vendavalSagrado', 'reverso', 'areiaTempo', 'garras', 'olhoBastet', 'gatos', 'danca', 'terceiroOlho', 'cinzasLotus', 'maca', 'discordiaMaior', 'convite', 'areiaSono', 'pesadeloVivo', 'sonhoLucido', 'torreta', 'martelo', 'automatos', 'canto', 'correnteza', 'beijoRio'];

// Arena vazia com a magia e alvos postos à mão; `rodar` só move magias e empurrões.
function cena(id, slots = [], { n = 0, vida = 500 } = {}) {
  const j = new Jogo({ patronoId: 'amaterasu', save: savePadrao(), semente: 7 }); j.telas.length = 0; j.magias.length = 0; j.pedirTela = () => {}; j.transicao = 0; for (const P of [j.inimigos, j.zonas, j.projeteis, j.efeitos, j.projInimigos]) P.limpar();
  j.jogador.x = 450; j.jogador.y = 750; j.jogador.parado = 1; j.aprender(id); slots.forEach((r, s) => { j.ganharRuna(r); j.encaixar(0, s, 0); });
  const reg = { golpes: [], status: {} }, ferir = j.ferir, aplicar = j.aplicar;
  j.ferir = function (e, d, o) { const r = ferir.call(this, e, d, o); reg.golpes.push({ e, d, magia: o?.magia, fase: o?.fase, clone: !!o?.clone }); return r; };
  j.aplicar = function (e, t, ...a) { const r = aplicar.call(this, e, t, ...a); reg.status[t] = (reg.status[t] ?? 0) + 1; return r; };
  for (let i = 0; i < n; i++) { const a = i * 2.399, d = 70 + i * 11; alvo(j, 450 + Math.cos(a) * d, 750 + Math.sin(a) * d, vida); }
  return { j, m: j.magias[0], reg };
}
function alvo(j, x, y, vida = 500, tipo = 'perseguidor') { const e = criarInimigo(j, tipo, x, y); e.nasce = 0; e.vida = e.vidaMax = vida; return e; }
function rodar(j, s, cada) {
  const dt = 1 / 60; for (let t = 0; t < s; t += dt) {
    j.tempo += dt; j.grade.montar(j.inimigos); atualizarMagias(j, dt); cada?.(j);
    for (let i = 0; i < j.inimigos.n; i++) { const e = j.inimigos.itens[i]; e.x += e.empX * dt; e.y += e.empY * dt; e.empX *= 0.92; e.empY *= 0.92; }
    for (let i = 0; i < j.efeitos.n; i++) { const e = j.efeitos.itens[i]; if ((e.t += dt) > e.dur) e.vivo = false; }
    for (const k of ['inimigos', 'projeteis', 'zonas', 'efeitos', 'projInimigos', 'gemas', 'textos', 'particulas']) j[k].compactar();
  }
}
// Andar de verdade, só com a magia pedida, caçador imortal e sem subir de nível.
function luta(id, seg = 45) {
  const j = new Jogo({ patronoId: MAGIAS[id].inicial, save: savePadrao(), semente: 5, mods: { danoRecebido: 0, xp: 0 } }); j.magias.length = 0; j.aprender(id); const mem = { x: 0, y: 0 }, r = { abates: 0, entre: 0 }, matar = j.matar;
  j.matar = function (e, o) { const v = e.vivo; const q = matar.call(this, e, o); if (v) { if (o?.magia?.id === id || o?.magia === id) r.abates++; if (o?.entreInimigos) r.entre++; } return q; };
  while (!j.fim && j.tempo < seg) { while (j.telas.length) j.concluirTela(); j.atualizar(1 / 60, botMover(j, mem)); } return { j, ...r };
}
const idDe = (o) => o?.id ?? o;

test('30 magias com ids, dono e dados completos', () => {
  assert.deepEqual(Object.keys(MAGIAS_DEUSES).sort(), [...IDS].sort());
  for (const id of IDS) { const d = MAGIAS[id]; assert.ok(d && d.nome && d.desc && d.sing && d.plur && d.verbo && d.g && d.arq, id); assert.ok(PATROCINADORES[d.inicial]?.magias.includes(id), id + ' dono'); }
});
test('toda magia fere, e todo dano leva a própria origem', () => {
  for (const id of IDS) { const { j, reg } = cena(id, [], { n: 16 }); rodar(j, 9); assert.ok(reg.golpes.length > 0, id + ' não feriu'); for (const g of reg.golpes) { assert.equal(idDe(g.magia), id, id + ' origem'); assert.ok(Number.isInteger(g.fase) && Number.isFinite(g.d), id + ' fase/dano'); } }
});
test('status prometidos', () => {
  const P = { historias: 'preso', amanhecer: 'cego', chamasVerdes: 'queima', areiaTempo: 'lento', olhoBastet: 'marca', terceiroOlho: 'queima', maca: 'discordia', discordiaMaior: 'discordia', areiaSono: 'sono', pesadeloVivo: 'sono', canto: 'encanto', beijoRio: 'encanto' };
  for (const [id, st] of Object.entries(P)) { const { j, reg } = cena(id, [], { n: 16 }); rodar(j, 6); assert.ok(reg.status[st] > 0, `${id} ${st}`); } const { j, reg } = cena('amanhecer', [], { n: 8 }); rodar(j, 4); assert.ok(reg.status.queima > 0);
});
test('Fio do Destino: ferir um ligado fere os outros, no máximo 5', () => {
  const { j } = cena('fio', [], { n: 12, vida: 1e5 }); rodar(j, 0.3); const z = j.zonas.itens.slice(0, j.zonas.n).find((q) => q.vivo && q.tipo === 'fio'); assert.ok(z.ids.length >= 2 && z.ids.length <= 5, 'elos ' + z.ids.length);
  const soma = () => z.refs.slice(1).reduce((a, e) => a + e.vida, 0), a = soma(); j.ferir(z.refs[0], 1000, { magia: null, fase: 0 }); j.magias[0].cd = 99; rodar(j, 0.7); assert.ok(a - soma() > 300, 'repassou ' + (a - soma()));
});
test('Espelho Sagrado devolve tiros', () => { const { j, reg } = cena('espelhoSagrado'); const e = alvo(j, 450, 560, 1e5); rodar(j, 0.3); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; j.projetilInimigo(450 + Math.cos(a) * 75, 750 + Math.sin(a) * 75, -Math.cos(a), -Math.sin(a), 5); } const antes = j.projInimigos.n; rodar(j, 2.5); assert.ok(j.projInimigos.n < antes); assert.ok(e.vida < 1e5 && reg.golpes.every((g) => idDe(g.magia) === 'espelhoSagrado')); });
test('Serpente, Vendaval e Correnteza deslocam inimigos', () => { for (const id of ['serpenteVento', 'vendavalSagrado', 'correnteza']) { const { j } = cena(id, [], { n: 10, vida: 1e5 }); const L = j.inimigos.itens.slice(0, j.inimigos.n).map((e) => [e, e.x, e.y]); rodar(j, 4); assert.ok(Math.max(...L.map(([e, x, y]) => Math.hypot(e.x - x, e.y - y))) > 20, id); } });
test('Máscaras: troca de lugar e explode como clone da magia', () => { const { j, reg } = cena('mascaras', [], { n: 10, vida: 1e5 }); let salto = 0, x = 450, y = 750; rodar(j, 4, () => { salto = Math.max(salto, Math.hypot(j.jogador.x - x, j.jogador.y - y)); x = j.jogador.x; y = j.jogador.y; }); assert.ok(salto > 40, 'trocou ' + salto); assert.ok(reg.golpes.length && reg.golpes.every((g) => g.clone && idDe(g.magia) === 'mascaras')); });
test('Areia do Tempo fere cada vez mais', () => { const { j, reg } = cena('areiaTempo'); alvo(j, 450, 650, 1e6); rodar(j, MAGIAS.areiaTempo.base.dur - 0.1); const d = reg.golpes.map((g) => g.d); assert.ok(d.at(-1) > d[0] * 1.8, d.join()); });
test('Cinzas de Lótus floresce e cura', () => { const { j } = cena('cinzasLotus', [], { n: 8, vida: 1e5 }); j.jogador.vida = 20; rodar(j, 12, () => { const l = j.zonas.itens.slice(0, j.zonas.n).find((z) => z.vivo && z.tipo === 'lotus'); if (l) { j.jogador.x = l.x; j.jogador.y = l.y; } }); assert.ok(j.jogador.vida > 20); });
test('Autômatos: dois servos; Convite e Pesadelo criam aliado', () => { const { j } = cena('automatos', [], { n: 6, vida: 1e5 }); rodar(j, 1); assert.equal(j.zonas.itens.slice(0, j.zonas.n).filter((z) => z.vivo && z.tipo === 'automato').length, 2); for (const id of ['convite', 'pesadeloVivo']) { const c = cena(id, [], { n: 8 }); let viu = false; rodar(c.j, 4, () => { for (let i = 0; i < c.j.inimigos.n; i++) viu ||= c.j.inimigos.itens[i].encanto > 0; }); assert.ok(viu, id); } });
test('iniciais matam sozinhas; Maçã e Canto geram mortes entre inimigos', () => { for (const id of ['garras', 'danca', 'maca', 'areiaSono', 'torreta', 'canto']) { const r = luta(id, 80); assert.ok(r.j.abates > 20, `${id} ${r.j.abates}`); assert.ok(r.abates > 10, `${id} com origem: ${r.abates}`); if (id === 'maca' || id === 'canto') assert.ok(r.entre > 5, `${id} entre inimigos ${r.entre}`); } });

// --- Reverso
function historico() { const c = cena('reverso'), { j } = c; alvo(j, 450, 560, 1e6); rodar(j, 0.1); for (let i = 0; i < 20; i++) { rodar(j, 0.1); j.jogador.x = 450 + i * 8; } return c; }
test('Reverso volta 2 s, cura o período e entra em recarga', () => { const { j, m } = historico(), p = j.jogador, x = p.x, v = p.vida; p.vida -= 30; rodar(j, 0.15); assert.ok(p.x < x - 80, `${x} → ${p.x}`); assert.ok(p.vida >= v - 0.5); assert.ok(m.estado.volta > 10); p.vida -= 30; const agora = p.vida; rodar(j, 1); assert.ok(p.vida < agora + 1, 'não repete na recarga'); });
test('Reverso sem dano recente não dispara', () => { const { j, m } = historico(); rodar(j, 1); assert.ok(!(m.estado.volta > 0)); });
test('Reverso nunca cai em perigo', () => {
  for (const por of [(j) => alvo(j, 450, 750, 1e6), (j) => j.telegraph('circulo', 450, 750, 1, { r: 60 }), (j) => j.projetilInimigo(450, 750, 0, 0, 10), (j) => j.zona('poca', 450, 750, 60, 5, '#3FC7C0', { dano: 5 })]) { const { j } = historico(), p = j.jogador; por(j); j.grade.montar(j.inimigos); assert.equal(lugarSeguro(j, 450, 750), false, String(por)); p.vida -= 30; rodar(j, 0.15); assert.ok(j.magias[0].estado.volta > 0); assert.ok(Math.hypot(p.x - 450, p.y - 750) > 20 && lugarSeguro(j, p.x, p.y), String(por) + ` ${p.x}`); }
});
test('Reverso todo cercado: cura sem mover', () => { const { j, m } = historico(), p = j.jogador; for (let x = 420; x < 700; x += 20) j.telegraph('circulo', x, 750, 3, { r: 90 }); const ox = p.x; p.vida -= 30; const v = p.vida; rodar(j, 0.15); assert.equal(p.x, ox); assert.ok(p.vida > v && m.estado.volta > 0); });
test('Reverso não atravessa a troca de andar', () => {
  const { j, m } = historico(), p = j.jogador; j.subindo = true; p.vida -= 30; assert.equal(tentarReverso(j, null, m), false); j.subindo = false; j.irParaAndar(2); assert.ok(j.transicao > 0); j.transicao = 0; j.telas.length = 0; const x = p.x, y = p.y; assert.equal(j.zonas.itens.slice(0, j.zonas.n).filter((z) => z.vivo && z.magia === m).length, 0);
  for (const P of [j.inimigos, j.projInimigos]) P.limpar(); alvo(j, p.x, p.y - 180, 1e6); rodar(j, 0.05); rodar(j, 0.15); p.vida -= 30; rodar(j, 0.3); assert.ok(Math.hypot(p.x - x, p.y - y) < 5, `${x},${y} → ${p.x},${p.y}`);
});

test('runas pesadas não geram NaN nem estouram as zonas', () => { for (const id of IDS) for (const S of [['espelho', 'dividir', 'eco'], ['perseguir', 'rastro', 'crescer'], ['retornar', 'espelho', 'perfurar']]) { const { j } = cena(id, S, { n: 18, vida: 300 }); rodar(j, 5, () => { assert.ok(Number.isFinite(j.jogador.x + j.jogador.y + j.jogador.vida), id); for (let i = 0; i < j.zonas.n; i++) { const z = j.zonas.itens[i]; assert.ok(Number.isFinite(z.x + z.y + z.r + z.t), `${id} ${S} ${z.tipo}`); } for (let i = 0; i < j.inimigos.n; i++) { const e = j.inimigos.itens[i]; assert.ok(Number.isFinite(e.x + e.y + e.vida), `${id} ${S} ${e.tipo}`); } }); assert.ok(j.zonas.n < 90, `${id} ${j.zonas.n}`); } });
test('cópias da runa Espelho não dividem listas com a original', () => { for (const id of ['fio', 'automatos', 'serpenteVento', 'correnteza', 'gatos']) { const { j } = cena(id, ['espelho'], { n: 14, vida: 1e5 }); rodar(j, 0.4); const Z = j.zonas.itens.slice(0, j.zonas.n).filter((z) => z.vivo && z.ids && z.magia); assert.ok(Z.length > 1, id); assert.equal(new Set(Z.map((z) => z.ids)).size, Z.length, id); assert.equal(new Set(Z.map((z) => z.pts)).size, Z.length, id); } });
for (const d of ['bastet', 'shiva', 'eris', 'morfeu', 'hefesto', 'iara', 'cronos', 'loki']) test(`run curta: ${d}`, () => { const r = simular({ patronoId: d, semente: 31, andarMax: 4 }); assert.ok(r.andar >= 2); assert.ok(Number.isFinite(r.tempo + r.dano.reduce((a, l) => a + l.dano, 0))); });
