import test from 'node:test'; import assert from 'node:assert/strict';
import { Jogo } from '../js/jogo.js'; import { savePadrao } from '../js/save.js'; import { atualizarMagias } from '../js/magias.js';
import { MAGIAS } from '../js/dados/magias.js'; import { RUNAS } from '../js/dados/runas.js'; import { LIMITES } from '../js/config.js';

// Jogo real, com a parte de inimigos/andares fora do laço: só magias agem sobre alvos colocados à mão.
function preparar(id, slots = [], { n = 24, vida = 400, semente = 7 } = {}) {
  const j = new Jogo({ patronoId: 'amaterasu', save: savePadrao(), semente });
  j.telas.length = 0; j.magias.length = 0; for (const P of [j.inimigos, j.zonas, j.projeteis, j.efeitos]) P.limpar();
  j.pedirTela = () => {}; j.jogador.x = 450; j.jogador.y = 750; j.jogador.parado = 1;
  j.aprender(id); const m = j.magias[0]; slots.forEach((r, s) => { if (r) { j.ganharRuna(r); j.encaixar(0, s, 0); } });
  for (let i = 0; i < n; i++) { const a = i * 2.399, d = 60 + i * Math.min(9, 260 / n); alvo(j, 450 + Math.cos(a) * d, 750 + Math.sin(a) * d, vida); }
  return { j, m };
}
function alvo(j, x, y, vida = 400) {
  const e = j.inimigos.criar(); Object.assign(e, { id: j.novoId(), tipo: 'perseguidor', def: null, x, y, vx: 0, vy: 0, r: 15, vida, vidaMax: vida, massa: 1, elite: false, chefe: false, nasce: 0, teia: 0, preso: 0, lento: 0, queima: 0, queimaDps: 0, empX: 0, empY: 0, danoAcum: 0, xp: 1, essencia: 0, marcaMissao: 0 }); return e;
}
function rodar(j, s, cada) {
  const dt = 1 / 60; for (let t = 0; t < s; t += dt) {
    j.tempo += dt; j.grade.montar(j.inimigos); atualizarMagias(j, dt); cada?.(j);
    for (let i = 0; i < j.inimigos.n; i++) { const e = j.inimigos.itens[i]; e.teia = Math.max(0, e.teia - dt); e.preso = Math.max(0, e.preso - dt); e.x += e.empX * dt; e.y += e.empY * dt; e.empX *= 0.92; e.empY *= 0.92; }
    for (const k of ['inimigos', 'projeteis', 'zonas', 'efeitos', 'gemas', 'textos', 'particulas']) { if (k === 'efeitos') for (let i = 0; i < j.efeitos.n; i++) { const e = j.efeitos.itens[i]; if ((e.t += dt) > e.dur) e.vivo = false; } j[k].compactar(); }
  }
}
function assinatura(id, slots, op) { // o que aconteceu na luta, não a spec
  const { j } = preparar(id, slots, op); let proj = 0, zon = 0, st = 0, ult = 0, dano = 0;
  const ferir = j.ferir; j.ferir = function (e, d, o) { dano += d; return ferir.call(this, e, d, o); };
  rodar(j, 4, () => { // alvos circulam o caçador: mirar onde estavam nem sempre acerta
    for (let i = 0; i < j.inimigos.n; i++) { const e = j.inimigos.itens[i]; if (e.preso > 0) continue; const dx = e.x - 450, dy = e.y - 750, d = Math.hypot(dx, dy) || 1, v = (e.id % 2 ? 110 : -110) / 60; e.x -= dy / d * v; e.y += dx / d * v; }
    proj += j.projeteis.n; zon += j.zonas.n; for (let i = 0; i < j.inimigos.n; i++) { const e = j.inimigos.itens[i]; st += e.preso + e.queima + Math.abs(e.empX); } ult = Math.max(ult, j.projeteis.n); });
  return [Math.round(dano), proj, zon, Math.round(st * 10), ult, j.abates].join('|');
}
const IDS = Object.keys(RUNAS), FRACOS = { vida: 30, n: 70 };

test('toda magia causa dano em toda forma', () => { for (const id of Object.keys(MAGIAS)) assert.notEqual(assinatura(id, []).split('|')[0], '0', id); });
test('cada runa muda a luta em cada magia', () => {
  for (const id of Object.keys(MAGIAS)) { const base = assinatura(id, [], FRACOS); for (const r of IDS) assert.notEqual(assinatura(id, [r], FRACOS), base, `${id} + ${r}`); }
});
test('trocar a ordem em torno de um evento muda a luta', () => {
  for (const id of Object.keys(MAGIAS)) for (const r of ['dividir', 'perfurar', 'ampliar', 'queimadura']) for (const ev of ['ricochete', 'explodir'])
    assert.notEqual(assinatura(id, [ev, r], FRACOS), assinatura(id, [r, ev], FRACOS), `${id} ${ev} ${r}`);
});
test('Ricochete+Dividir: 1 dardo vira 2 saltos para alvos diferentes; Dividir+Ricochete: 2 dardos, 1 salto cada', () => {
  const medir = (slots) => {
    const { j, m } = preparar('dardo', slots, { n: 0 }); const a = alvo(j, 450, 600); alvo(j, 350, 500); alvo(j, 550, 500); const dardos = new Set(), saltos = new Map();
    rodar(j, 0.6, () => { m.cd = 9; for (let i = 0; i < j.projeteis.n; i++) { const p = j.projeteis.itens[i]; if (p.forma === 'dardo') dardos.add(p.id); else saltos.set(p.id, p.acertados[0]); } });
    return { dardos: dardos.size, saltos: saltos.size, doPrimeiro: [...saltos.values()].filter((i) => i === a.id).length, feridos: [0, 1, 2].filter((i) => j.inimigos.itens[i].vida < 400).length };
  };
  assert.deepEqual(medir(['ricochete', 'dividir']), { dardos: 1, saltos: 2, doPrimeiro: 2, feridos: 3 });
  const b = medir(['dividir', 'ricochete']); assert.equal(b.dardos, 2); assert.equal(b.saltos, 2); assert.equal(b.doPrimeiro, 1);
});
test('magia de alvo espera pronta sem gastar o disparo', () => {
  for (const id of ['dardo', 'laminas', 'nova', 'corrente', 'teia']) { const { j, m } = preparar(id, [], { n: 0 }); rodar(j, 3); assert.equal(m.cd, 0, id); assert.equal(j.projeteis.n + j.zonas.n, 0); alvo(j, 450, 690); rodar(j, 0.05); assert.ok(m.cd > 0, id); }
});
test('Círculo Solar cresce parado, tolera um toque e zera ao mover; só ele marca aura', () => {
  const { j, m } = preparar('circulo', ['rastro'], { n: 0 }); const p = j.jogador; alvo(j, 500, 750, 1e6); const auras = new Set(); const f = j.ferir; j.ferir = function (e, d, o) { auras.add(!!o.aura); return f.call(this, e, d, o); };
  rodar(j, 4.1); assert.equal(m.estado.carga, 1); assert.ok(j.zonas.itens.some((z) => z.vivo && z.tipo === 'sol' && z.a === 1));
  p.parado = 0; p.movendo = 0.1; rodar(j, 0.05); assert.equal(m.estado.carga, 1); p.movendo = 0.3; rodar(j, 0.05); assert.equal(m.estado.carga, 0); assert.deepEqual([...auras].sort(), [false, true]);
});
test('Teia marca, prende ao entrar e fere por tique', () => { const { j } = preparar('teia', [], { n: 0 }); const e = alvo(j, 450, 650); rodar(j, 0.1); assert.ok(e.teia > 0 && e.preso > 0 && e.vida < 400); });
test('Lâminas atravessam e empurram', () => { const { j } = preparar('laminas', [], { n: 0 }); const a = alvo(j, 450, 650), b = alvo(j, 450, 560); rodar(j, 1); assert.ok(a.vida < 400 && b.vida < 400); assert.ok(a.y < 645); });
test('tornado (sem magia) empurra e fere; zona de tipo desconhecido é ignorada', () => {
  const { j } = preparar('dardo', [], { n: 0 }); j.magias.length = 0; const e = alvo(j, 120, 300), z = j.zona('fogoInimigo', 120, 300, 50, 1, '#f00', { dano: 50 }); rodar(j, 0.5); assert.equal(e.vida, 400); assert.equal(z.t, 0);
  j.zona('tornado', 100, 300, 42, 1, '#fff', { dano: 10, empurra: 190, tique: 0.3 }); rodar(j, 1); assert.ok(e.vida < 400 && e.x > 125);
});
test('explosões não encadeiam para sempre', () => {
  const { j } = preparar('dardo', ['explodir'], { n: 0 }); j.jogador.y = 900; for (let i = 0; i < 20; i++) alvo(j, 450, 800 - i * 25, 5); rodar(j, 0.45);
  assert.ok(j.abates > 1 && j.abates < 15, String(j.abates));
});
test('encaixar, remover, trocar conservam as runas', () => {
  const { j } = preparar('dardo', [], { n: 0 }); j.aprender('nova'); for (const r of IDS) j.ganharRuna(r); const todas = () => [...j.runas, ...j.magias.flatMap((m) => m.slots)].filter(Boolean).sort().join(); const antes = todas();
  for (let i = 0; i < 600; i++) { const op = j.rng.int(0, 2), m = j.rng.int(0, 1), s = j.rng.int(0, 2); if (op === 0) j.encaixar(m, s, j.rng.int(0, 12)); else if (op === 1) j.remover(m, s); else j.trocarSlots(m, s, j.rng.int(0, 2)); if (i % 50 === 0) rodar(j, 0.03); assert.equal(todas(), antes); }
});
test('sem estouro: 4 magias carregadas contra a horda cheia', () => {
  const { j } = preparar('dardo', ['dividir', 'dividir', 'dividir'], { n: 130, vida: 60 }); for (const id of ['laminas', 'orbita', 'nova']) j.aprender(id); j.mods.cadencia = 3;
  const kits = [['dividir', 'dividir', 'dividir'], ['dividir', 'ricochete', 'dividir'], ['ricochete', 'dividir', 'ricochete'], ['rastro', 'explodir', 'dividir']]; let pico = 0;
  j.magias.forEach((m, i) => kits[i].forEach((r, s) => { m.slots[s] = r; })); j.runas = ['perfurar']; for (let i = 0; i < 4; i++) j.trocarSlots(i, 0, 0);
  const t0 = process.hrtime.bigint(); rodar(j, 20, () => { pico = Math.max(pico, j.projeteis.n); while (j.inimigos.n < 130) alvo(j, j.rng.entre(60, 840), j.rng.entre(200, 1300), 60); });
  const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 1200; assert.ok(pico < LIMITES.projeteis, `pico ${pico}`); assert.ok(ms < 4, `${ms.toFixed(2)} ms/quadro`); console.log(`pico de projéteis ${pico}, ${ms.toFixed(2)} ms/quadro`);
});
