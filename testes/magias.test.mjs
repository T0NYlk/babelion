import test from 'node:test'; import assert from 'node:assert/strict';
import { criarClone } from '../js/magias.js'; import { definirJanela } from '../js/camera.js'; import { Jogo } from '../js/jogo.js'; import { savePadrao } from '../js/save.js'; import { atualizarMagias } from '../js/magias.js';
import { MAGIAS } from '../js/dados/magias.js'; import { RUNAS } from '../js/dados/runas.js'; import { LIMITES } from '../js/config.js'; import { medir } from './bancada.mjs';

// Jogo real, com a parte de inimigos/andares fora do laço: só magias agem sobre alvos colocados à mão.
function preparar(id, slots = [], { n = 24, vida = 400, semente = 7 } = {}) {
  const j = new Jogo({ patronoId: 'amaterasu', save: savePadrao(), semente });
  j.telas.length = 0; j.magias.length = 0; for (const P of [j.inimigos, j.zonas, j.projeteis, j.efeitos]) P.limpar();
  definirJanela(j, 1000, 1800); j.pedirTela = () => {}; j.jogador.x = 450; j.jogador.y = 750; j.jogador.parado = 1;
  j.aprender(id); const m = j.magias[0]; slots.forEach((r, s) => { if (r) { j.ganharRuna(r); j.encaixar(0, s, 0); } });
  for (let i = 0; i < n; i++) { const a = i * 2.399, d = 60 + i * Math.min(9, 260 / n); alvo(j, 450 + Math.cos(a) * d, 750 + Math.sin(a) * d, i % 3 ? vida : Math.ceil(vida * 0.3)); }
  return { j, m };
}
function alvo(j, x, y, vida = 400) {
  const e = j.inimigos.criar(); Object.assign(e, { id: j.novoId(), tipo: 'perseguidor', def: null, x, y, vx: 0, vy: 0, r: 15, vida, vidaMax: vida, massa: 1, elite: false, chefe: false, nasce: 0, teia: 0, preso: 0, lento: 0, queima: 0, queimaDps: 0, empX: 0, empY: 0, danoAcum: 0, xp: 1, essencia: 0, marcaMissao: 0 }); return e;
}
function rodar(j, s, cada) {
  const dt = 1 / 60; for (let t = 0; t < s; t += dt) {
    j.tempo += dt; j.grade.montar(j.inimigos); atualizarMagias(j, dt); cada?.(j);
    for (let i = 0; i < j.inimigos.n; i++) { const e = j.inimigos.itens[i]; e.teia = Math.max(0, e.teia - dt); e.preso = Math.max(0, e.preso - dt); e.lento = Math.max(0, e.lento - dt); e.x += e.empX * dt; e.y += e.empY * dt; e.empX *= 0.92; e.empY *= 0.92; }
    for (const k of ['inimigos', 'projeteis', 'zonas', 'efeitos', 'gemas', 'textos', 'particulas']) { if (k === 'efeitos') for (let i = 0; i < j.efeitos.n; i++) { const e = j.efeitos.itens[i]; if ((e.t += dt) > e.dur) e.vivo = false; } j[k].compactar(); }
  }
}
const IDS = Object.keys(RUNAS);
// Impressão digital da luta: mesmas runas e mesma semente, então só a ordem explica a diferença.
const digital = (id, slots) => { const { j, m, ...M } = medir(id, slots, { seg: Math.min(4, 1 + MAGIAS[id].base.intervalo) }); return JSON.stringify(M); };
test('toda magia causa dano em toda forma', () => { for (const id of Object.keys(MAGIAS)) assert.ok(medir(id).dano > 0, id); });
test('trocar a ordem em torno de um evento muda a luta', () => { // (magia × runa: testes/matriz.test.mjs)
  for (const id of Object.keys(MAGIAS)) for (const r of ['dividir', 'ampliar', 'queimadura', 'gravidade']) for (const ev of IDS.filter((i) => RUNAS[i].evento))
    assert.notEqual(digital(id, [ev, r]), digital(id, [r, ev]), `${id} ${ev} ${r}`);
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

// --- Nível 2 da expansão ---
test('Ampulheta segura 40 inimigos e os projéteis deles; some o efeito fora dela', () => {
  const { j } = preparar('ampulheta', [], { n: 0 }); for (let i = 0; i < 45; i++) alvo(j, 450 + Math.cos(i) * 10 * (i % 13), 620 + Math.sin(i) * 10 * (i % 13), 900);
  const dentro = j.projetilInimigo(450, 620, 0, 0, 5), fora = j.projetilInimigo(100, 1250, 0, 0, 5); rodar(j, 0.2);
  let n = 0; for (let i = 0; i < 45; i++) { const e = j.inimigos.itens[i]; if (e.lento > 0 && e.lentoF <= 0.35) n++; } assert.ok(n >= 40, String(n)); assert.ok(dentro.lentoF < 0.4); assert.equal(fora.lentoF, 1);
});
test('clones: teto, explosão ao toque e ao expirar, origem marcada, com e sem magia', () => {
  const { j } = preparar('espelhos', [], { n: 0 }); const origens = [], f = j.ferir; j.ferir = function (e, d, o) { origens.push(o); return f.call(this, e, d, o); };
  let n = 0; while (criarClone(j, 200, 400, { dano: 30, dur: 0.5 })) n++; assert.equal(n, 8);
  const e = alvo(j, 260, 400); rodar(j, 0.4); assert.equal(e.vida, 400); rodar(j, 0.3); assert.ok(e.vida < 400); assert.ok(origens.every((o) => o.clone));
  rodar(j, 0.1); assert.ok(criarClone(j, 200, 400, { dano: 30, dur: 9 })); e.x = 205; e.y = 400; const v = e.vida; rodar(j, 0.5); assert.ok(e.vida < v);
  alvo(j, 450, 660); rodar(j, 3.5); assert.ok(origens.some((o) => o.clone && o.magia?.id === 'espelhos'));
});
test('Tempestade: movimento rende até 80% a mais', () => {
  const medir = (mov) => { const { j } = preparar('tempestade', [], { n: 0 }); const e = alvo(j, 450, 650); j.jogador.movendo = mov; rodar(j, 0.05); return 400 - e.vida; };
  assert.ok(Math.abs(medir(5) / medir(0) - 1.8) < 1e-9);
});
test('Atraso deixa lento; Ilusão respeita o teto de clones', () => {
  const { j } = preparar('dardo', ['atraso'], { n: 0 }); const e = alvo(j, 450, 650); rodar(j, 0.5); assert.ok(e.lento > 0 && e.lentoF < 0.6);
  const k = preparar('nova', ['ilusao', 'ilusao', 'ilusao'], { n: 100, vida: 1e6 }).j; let pico = 0; rodar(k, 6, () => { let c = 0; for (let i = 0; i < k.zonas.n; i++) if (k.zonas.itens[i].vivo && k.zonas.itens[i].tipo === 'clone') c++; pico = Math.max(pico, c); }); assert.ok(pico > 0 && pico <= 8, String(pico));
});
// >>> NÍVEL 3
test('Eco: a ordem decide o que se repete, e a repetição vem 0,5 s depois', () => {
  const medir = (slots) => { const { j, m } = preparar('dardo', slots, { n: 0 }); alvo(j, 450, 500); alvo(j, 400, 500); const t = new Map(); let agora = 0; rodar(j, 1.2, () => { m.cd = 9; agora += 1 / 60; for (let i = 0; i < j.projeteis.n; i++) { const p = j.projeteis.itens[i]; if (!t.has(p.id)) t.set(p.id, agora); } }); const v = [...t.values()]; return [v.filter((x) => x < 0.1).length, v.filter((x) => x > 0.45 && x < 0.6).length, v.length]; };
  assert.deepEqual(medir(['eco', 'dividir']), [1, 2, 3]); assert.deepEqual(medir(['dividir', 'eco']), [2, 2, 4]); assert.deepEqual(medir(['eco', 'eco']), [1, 1, 3]);
});
test('Fragmentar: 3 fragmentos por acerto; Dividir depois dá 4, antes dá 2 dardos', () => {
  const medir = (slots) => { const { j, m } = preparar('dardo', slots, { n: 0 }); alvo(j, 450, 500); const d = new Set(), f = new Set(); rodar(j, 0.9, () => { m.cd = 9; for (let i = 0; i < j.projeteis.n; i++) { const p = j.projeteis.itens[i]; (p.forma === 'dardo' ? d : f).add(p.id); } }); return [d.size, f.size]; };
  assert.deepEqual(medir(['fragmentar']), [1, 3]); assert.deepEqual(medir(['fragmentar', 'dividir']), [1, 4]); assert.equal(medir(['dividir', 'fragmentar'])[0], 2);
});
test('Crescer: o projétil chega maior e mais forte de longe', () => {
  const medir = (d) => { const { j } = preparar('dardo', ['crescer'], { n: 0 }); const e = alvo(j, 450, 750 - d); while (e.vida === 400) rodar(j, 0.02); return 400 - e.vida; }; assert.ok(medir(300) > medir(60) * 1.3);
});
test('cura por mortes respeita o teto por segundo', () => {
  const { j } = preparar('nova', ['drenar', 'drenar', 'drenar'], { n: 100, vida: 1 }); j.jogador.vida = 10; rodar(j, 1); assert.ok(j.jogador.vida > 11 && j.jogador.vida <= 10 + 3 + 3.1, String(j.jogador.vida));
});
test('Espinhos saem em cruz; Meteoro avisa antes de cair; Dreno liga e desliga; Chuva só fere ao pousar', () => {
  const a = preparar('espinhos', [], { n: 0 }); alvo(a.j, 450, 600); rodar(a.j, 0.02); const ang = []; for (let i = 0; i < a.j.projeteis.n; i++) ang.push(Math.round(a.j.projeteis.itens[i].ang * 180 / Math.PI)); assert.deepEqual(ang.sort((x, y) => x - y), [0, 90, 180, 270]);
  const b = preparar('meteoro', [], { n: 0 }); const e = alvo(b.j, 450, 600); rodar(b.j, 0.5); assert.equal(e.vida, 400); assert.equal(b.j.zonas.itens[0].tipo, 'marca'); rodar(b.j, 0.5); assert.ok(e.vida < 400);
  const c = preparar('dreno', [], { n: 0 }); const g = alvo(c.j, 450, 600), z = () => { let n = 0; for (let i = 0; i < c.j.zonas.n; i++) if (c.j.zonas.itens[i].tipo === 'feixe') n++; return n; }; rodar(c.j, 0.3); assert.equal(z(), 1); g.y = 200; rodar(c.j, 0.1); assert.equal(z(), 0);
  const d = preparar('chuva', [], { n: 0 }); const h = alvo(d.j, 450, 600); rodar(d.j, 0.5); assert.equal(h.vida, 400); rodar(d.j, 2.5); assert.ok(h.vida < 400);
});
// <<< NÍVEL 3
test('todo par ordenado de runas, em 4 magias por vez: sem NaN e sem lotar os pools', () => {
  const M = Object.keys(MAGIAS); let g = 0, pico = 0, picoZ = 0;
  for (const a of IDS) for (const b of IDS) {
    const { j } = preparar(M[g % M.length], [a, b, IDS[g % IDS.length]], { n: 90, vida: 40, semente: g });
    for (let k = 1; k < 4; k++) { const m = j.aprender(M[(g + k * 3) % M.length]); m.slots[0] = IDS[(g * 7 + k) % IDS.length]; m.slots[1] = a; m.slots[2] = b; j.trocarSlots(k, 0, 0); } g++;
    rodar(j, 1.2, () => { pico = Math.max(pico, j.projeteis.n); picoZ = Math.max(picoZ, j.zonas.n); });
    let soma = j.jogador.vida; for (const P of [j.inimigos, j.projeteis, j.zonas]) for (let i = 0; i < P.n; i++) { const o = P.itens[i]; soma += o.x + o.y + o.r + (o.vida ?? 0) + (o.dano ?? 0); } assert.ok(Number.isFinite(soma), `${a}+${b}`);
  }
  assert.ok(pico < LIMITES.projeteis && picoZ < LIMITES.zonas, `${pico} ${picoZ}`); console.log(`pares: pico de ${pico} projéteis e ${picoZ} zonas`);
});
test('cadeias extremas não estouram o pool com a horda cheia', () => {
  const ev = IDS.filter((i) => RUNAS[i].evento); let pico = 0;
  for (const a of ev) for (const b of ev) { const { j } = preparar('dardo', [], { n: 130, vida: 500 }); for (const id of ['laminas', 'nova', IDS.length > 14 ? 'espinhos' : 'corrente']) j.aprender(id); j.mods.cadencia = 3; j.magias.forEach((m, i) => { m.slots = [a, b, ev[i % ev.length]]; }); for (let i = 0; i < 4; i++) j.trocarSlots(i, 0, 0); rodar(j, 2.5, () => { pico = Math.max(pico, j.projeteis.n); }); }
  assert.ok(pico < LIMITES.projeteis, String(pico)); console.log(`cadeias: pico de ${pico} projéteis`);
});

// Rodada 4: nenhuma magia pode ficar zerada, nem com o caçador fugindo em círculos da horda (foi assim que a Chuva de Fragmentos errou tudo).
import { MAGIAS as TODAS } from '../js/dados/magias.js'; import { Jogo as Run } from '../js/jogo.js'; import { savePadrao as novoSave } from '../js/save.js'; import { criarInimigo as nascer } from '../js/inimigos.js';
function fuga(id, seg = 25) {
  const j = new Run({ patronoId: TODAS[id].inicial ?? 'cronos', save: novoSave(), semente: 7 }); j.pedirTela = () => {}; j.irParaAndar(2); j.telas.length = 0; j.magias.length = 0; j.aprender(id); j.andar.fila.length = 0; j.inimigos.limpar(); const p = j.jogador;
  for (let t = 0; t < seg * 60; t++) {
    while (j.inimigos.n < 14) { const a = j.rng() * 6.28, e = nascer(j, 'perseguidor', p.x + Math.cos(a) * 260, p.y + Math.sin(a) * 260); if (!e) break; e.vida = e.vidaMax = 30; }
    p.vida = p.vidaMax; p.invT = 1; const a = t / 60 * 0.9, tx = 450 + Math.cos(a) * 260 - p.x, ty = 750 + Math.sin(a) * 300 - p.y, d = Math.hypot(tx, ty) || 1; j.atualizar(1 / 60, { x: tx / d, y: ty / d });
  }
  return j.placar.linhas.get('magia:' + id);
}
for (const id of Object.keys(TODAS)) test(`dano > 0 com o caçador em fuga: ${id}`, () => { const l = fuga(id); assert.ok(l?.dano > 0, `${id} não causou dano`); if (id === 'chuva') assert.ok(l.dano > 400, `chuva fraca: ${l.dano}`); });
