// Sinergias: cada uma tem de mudar a luta além das duas runas somadas (a mesma luta com a tabela de sinergias vazia é a base).
import test from 'node:test'; import assert from 'node:assert/strict';
import { SINERGIAS } from '../js/dados/sinergias.js'; import { RUNAS } from '../js/dados/runas.js'; import { sinergiasDe, sinergiasPossiveis } from '../js/sinergias.js'; import { medir, montar, alvo } from './bancada.mjs'; import { atualizarMagias } from '../js/magias.js';
import { PATROCINADORES } from '../js/dados/patrocinadores.js'; import { criarInimigo, atualizarInimigos } from '../js/inimigos.js';
const semTabela = (f) => { const t = SINERGIAS.splice(0); try { return f(); } finally { SINERGIAS.push(...t); } };
const par = (id, s, o) => [medir(id, s, o), semTabela(() => medir(id, s, o))];
const ganho = { // id → [magia, medida que tem de crescer, quanto]
  fragmentacao: ['dardo', (M) => M.formas.fragmento ?? 0], cacada: ['dardo', (M) => M.danoEvento, 1.25], trilhaFogo: ['teia', (M) => M.dps], estilhacoGelo: ['nova', (M) => M.status['gelo@1'] ?? 0, 1.3], colapso: ['teia', (M) => M.efeitos.explosao ?? 0],
  banquete: ['nova', (M) => M.curas, 1.3], ecoPleno: ['dardo', (M) => M.danoEvento, 1.25], constelacao: ['dardo', (M) => M.acertos], carrasco: ['dreno', (M) => M.efeitos.execucao ?? 0, 1.2], idaEVolta: ['espinhos', (M) => M.dano, 1.1], olhoFuracao: ['dardo', (M) => M.rajada, 1.2],
  delirio: ['nova', (M) => M.status['sono@1.8'] + M.status['discordia@2.6'], 1.3], inverno: ['circulo', (M) => M.status['gelo@1'] ?? 0, 1.3], fogueira: ['teia', (M) => M.dps, 1.5], ritmo: ['dardo', (M) => M.forja, 1.3], pira: ['nova', (M) => M.dps], ressaca: ['nova', (M) => M.dano, 1.05], ceifa: ['dardo', (M) => M.colhido, 1.2], vidro: ['nova', (M) => M.status['marca*1.4'] ?? 0],
};
test('pelo menos 10 sinergias, de pares únicos e com texto', () => {
  assert.ok(SINERGIAS.length >= 10); assert.equal(new Set(SINERGIAS.map((s) => [...s.runas].sort().join())).size, SINERGIAS.length); assert.equal(new Set(SINERGIAS.map((s) => s.nome)).size, SINERGIAS.length);
  for (const s of SINERGIAS) { assert.ok(s.runas.every((r) => RUNAS[r])); assert.ok(s.desc.length > 10 && s.desc.length <= 70, s.nome); assert.ok(ganho[s.id], `sem teste: ${s.id}`); }
});
test('sinergia vale em qualquer ordem e com um slot entre as duas', () => {
  for (const s of SINERGIAS) { const [a, b] = s.runas; for (const k of [[a, b, null], [b, a, null], [a, null, b]]) assert.ok(sinergiasDe(k).some((x) => x.id === s.id)); assert.ok(!sinergiasDe([a, null, null]).some((x) => x.id === s.id)); assert.ok(sinergiasPossiveis([a, null, null], b).some((x) => x.id === s.id)); }
});
for (const s of SINERGIAS) test(`sinergia ${s.nome} tem efeito próprio`, () => {
  const [magia, f, k = 1.02] = ganho[s.id]; let com = 0, sem = 0; for (const semente of [7, 11, 23]) { const [a, b] = par(magia, s.runas, { semente, seg: 7 }); com += f(a); sem += f(b); }
  assert.ok(com > sem * k, `${com} x ${sem}`);
});
// --- Runas em situações montadas à mão ---
const rodar = (j, s, cada) => { for (let t = 0; t < s; t += 1 / 60) { j.tempo += 1 / 60; j.grade.montar(j.inimigos); atualizarMagias(j, 1 / 60); cada?.(j); for (const k of ['inimigos', 'projeteis', 'projInimigos', 'zonas']) j[k].compactar(); } };
test('Perfurar atravessa o escudo frontal; sem ela, de frente passa só 30%', () => {
  const tirar = (slots, ang) => { const { j } = montar('tempestade', slots); const e = alvo(j, 450, 600, 1e5); e.escudoAng = ang; rodar(j, 0.05); return 1e5 - e.vida; };
  const dano = (slots, ang) => { const { j } = montar('dreno', slots); const e = alvo(j, 450, 600, 1e5); e.escudoAng = ang; rodar(j, 0.05); return 1e5 - e.vida; };
  assert.ok(Math.abs(dano([], Math.PI / 2) / dano([], null) - 0.3) < 0.01); assert.equal(dano([], -Math.PI / 2), dano([], null)); assert.equal(dano(['perfurar'], Math.PI / 2), dano(['perfurar'], null)); assert.ok(tirar(['perfurar'], null) > tirar([], null) * 1.3);
});
test('Espelho atira na direção oposta; Retornar traz o projétil de volta ao caçador', () => {
  const a = montar('dardo', ['espelho']).j; alvo(a, 450, 560); rodar(a, 0.05); const v = []; for (let i = 0; i < a.projeteis.n; i++) v.push(Math.sign(a.projeteis.itens[i].vy)); assert.deepEqual(v.sort(), [-1, 1]);
  const { j, m } = montar('dardo', ['retornar']); alvo(j, 450, 560, 1e6); let longe = 0, fim = 1e9; rodar(j, 1.2, () => { m.cd = 9; if (j.projeteis.n) { const p = j.projeteis.itens[0]; fim = Math.hypot(p.x - 450, p.y - 750); longe = Math.max(longe, fim); } }); assert.ok(longe > 150 && fim < 60 && j.projeteis.n === 0, `${longe} ${fim}`);
});
test('Vampirismo cura pelo dano; de vida cheia o excesso fortalece o próximo disparo', () => {
  const golpes = (vida) => { const { j } = montar('dardo', ['vampirismo']); j.jogador.vida = vida; alvo(j, 450, 660, 1e6); const d = [], f = j.ferir; j.ferir = function (e, x, o) { d.push(x); return f.call(this, e, x, o); }; rodar(j, 1.6); return { d, vida: j.jogador.vida }; };
  const a = golpes(50), b = golpes(100); assert.ok(a.vida > 52); assert.equal(a.d[2], a.d[0]); assert.ok(b.d[2] > b.d[0] * 1.02, b.d.join());
});
test('Sobrecarga do dardo: o 1º e o 6º saem enormes', () => {
  const { j } = montar('dardo', ['sobrecarga']); alvo(j, 450, 450, 1e6); const r = new Map(); rodar(j, 3.4, () => { for (let i = 0; i < j.projeteis.n; i++) { const p = j.projeteis.itens[i]; if (!r.has(p.id)) r.set(p.id, p.r); } });
  const v = [...r.values()].slice(0, 6), g = Math.max(...v); assert.deepEqual(v.map((x) => x === g), [true, false, false, false, false, true]);
});
test('Execução mata quem está no fim, mas nunca o chefe; Reflexo devolve projétil inimigo', () => {
  const { j } = montar('dardo', ['execucao']); const a = alvo(j, 450, 660, 1000), b = alvo(j, 450, 640, 1000); a.vida = 130; b.vida = 130; b.chefe = true; rodar(j, 0.4); assert.ok(!a.vivo); assert.ok(b.vivo);
  const k = montar('dardo', ['reflexo']).j; const e = alvo(k, 450, 600, 1e6); k.projetilInimigo(450, 585, 0, 20, 5); rodar(k, 0.6); assert.equal(k.projInimigos.n, 0); assert.ok(e.vida < 1e6);
});
test('a ordem vale para as runas novas: antes do evento, em tudo; depois, só nele', () => {
  const gelo = (s) => { let n = 0; for (const semente of [7, 11, 23]) n += medir('nova', s, { semente }).status['gelo@1'] ?? 0; return n; }; assert.ok(gelo(['congelar', 'ricochete']) > gelo(['ricochete', 'congelar']) * 1.5);
});
test('horda de 120 com 4 magias cheias de runas novas: tetos respeitados e quadro leve', () => {
  const kits = [['dardo', 'orbitar', 'gravidade', 'mare'], ['minas', 'espelho', 'explodir', 'cinzas'], ['serpenteArcana', 'retornar', 'ricochete', 'reflexo'], ['familiar', 'ilusao', 'sobrecarga', 'eco']]; const { j } = montar('dardo', []);
  for (let i = 0; i < 4; i++) { const m = j.magias[i] ?? j.aprender(kits[i][0]); m.slots = kits[i].slice(1); } for (let i = 0; i < 4; i++) { const m = j.magias[i]; j.trocarSlots(i, 0, 0); assert.ok(m.spec.fases.length); } j.mods.cadencia = 2; j.jogador.invT = 99;
  let pz = 0, pp = 0, g = 0; const t0 = process.hrtime.bigint(); rodar(j, 15, () => { pz = Math.max(pz, j.zonas.n); pp = Math.max(pp, j.projeteis.n); while (j.inimigos.n < 120) { g++; alvo(j, 450 + Math.cos(g * 2.4) * (60 + g % 300), 750 + Math.sin(g * 2.4) * (60 + g % 300), 90); } j.textos.limpar(); j.particulas.limpar(); j.efeitos.limpar(); });
  const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 900; console.log(`horda: ${pz} zonas, ${pp} projéteis, ${ms.toFixed(2)} ms/quadro`); assert.ok(pz < 90 && pp < 400 && ms < 4);
});
test('Singularidade nunca puxa a horda para cima do caçador', () => {
  const { j } = montar('singularidade', []); for (let i = 0; i < 8; i++) alvo(j, 450 + 40 * Math.cos(i), 750 + 40 * Math.sin(i), 1e6); let n = 0;
  rodar(j, 2, () => { for (let i = 0; i < j.zonas.n; i++) { const z = j.zonas.itens[i]; n++; assert.ok(Math.hypot(z.x - 450, z.y - 750) >= z.r); } }); assert.ok(n > 0);
});
test('escudo: projétil de frente morre nele sem dano; pelas costas ou com Perfurar fere', () => {
  const tiro = (slots, ang) => { const { j } = montar('dardo', slots), e = alvo(j, 450, 600, 1e5); e.escudoAng = ang; let some = false, teve = false; rodar(j, 0.45, () => { teve ||= j.projeteis.n > 0; some ||= teve && j.projeteis.n === 0; }); return { dano: 1e5 - e.vida, some }; };
  const frente = tiro([], Math.PI / 2); assert.equal(frente.dano, 0); assert.ok(frente.some); assert.ok(tiro([], -Math.PI / 2).dano > 0); assert.ok(tiro(['perfurar'], Math.PI / 2).dano > 0); assert.equal(tiro(['ricochete', 'dividir'], Math.PI / 2).dano, 0);
});
// Vários sorteios: uma semente só muda de resultado quando qualquer coisa antes dela passa a gastar mais números (foi o que as 12 áreas fizeram).
test('toda magia inicial vence um Hoplita de verdade em até 12 s, sem runas (ou o encanta), em 24 sorteios', () => {
  for (const { magia } of Object.values(PATROCINADORES)) for (const dist of [150, 260]) for (let semente = 1; semente <= 24; semente++) {
    const { j } = montar(magia, [], semente), e = criarInimigo(j, 'hoplita', 450, 750 - dist); e.nasce = 0; let t = 0, encantado = false;
    for (; t < 12 && e.vivo && !encantado; t += 1 / 60) { j.jogador.invT = 9; j.grade.montar(j.inimigos); atualizarInimigos(j, 1 / 60); rodar(j, 1 / 120); encantado = e.encanto > 0; }
    assert.ok(!e.vivo || encantado, `${magia} a ${dist}px, semente ${semente}`);
  }
});
test('Espelhos: com o inimigo colado no caçador, o clone nasce perto o bastante para feri-lo', () => {
  for (let s = 1; s <= 12; s++) { const { j } = montar('espelhos', [], s), e = alvo(j, 450, 725, 1e5); rodar(j, 3.2); assert.ok(e.vida < 1e5, `semente ${s}`); }
});
// --- Runas da rodada 3 ---
const golpes = (slots, prep = () => {}, seg = 4, id = 'dardo') => { const { j } = montar(id, slots), e = alvo(j, 450, 650, 1e6); prep(j, e); const d = [], f = j.ferir; j.ferir = function (a, x, o) { d.push({ a, x, pulso: !!o?.pulso }); return f.call(this, a, x, o); }; rodar(j, seg); return { d, e, j }; };
test('Ressonância: o pulso sai no 4º acerto no mesmo inimigo, fere o vizinho e não se realimenta', () => {
  let viz; const { d, e } = golpes(['ressonancia'], (j) => { viz = alvo(j, 450, 600, 1e6); }); const meus = d.filter((g) => g.a === e), i = meus.findIndex((g) => g.pulso);
  assert.equal(i, 4, 'quatro golpes e então o pulso'); assert.ok(d.some((g) => g.a === viz && g.pulso)); const n = meus.filter((g) => !g.pulso).length; assert.equal(meus.filter((g) => g.pulso).length, Math.floor(n / 4));
});
test('Fratura: o segundo golpe tira 20% a mais; repetida rende menos; Vidro Partido dobra no gelo', () => {
  const perda = (slots) => { const { j, m } = montar('dardo', slots), e = alvo(j, 450, 650, 1e6); const v = []; let u = e.vida; rodar(j, 1.6, () => { if (e.vida < u) { v.push(u - e.vida); u = e.vida; } }); return v; };
  const [a, b] = perda(['fratura']); assert.ok(Math.abs(b / a - 1.2) < 1e-6, `${b / a}`); const [c, d] = perda(['fratura', 'fratura']); assert.ok(Math.abs(d / c - 1.32) < 1e-6, `${d / c}`);
  const { j } = montar('dardo', ['fratura', 'congelar']), e = alvo(j, 450, 650, 1e6); j.rng = Object.assign(() => 0, { entre: (x) => x, int: (x) => x, item: (l) => l[0] }); rodar(j, 1); assert.ok(Math.abs(e.marcaMult - 1.4) < 1e-6);
});
test('Ímpeto: só o golpe em vida cheia é mais forte', () => { const { d } = golpes(['impeto']), base = golpes([]).d[0].x; assert.ok(d[0].x > base * 1.5); assert.equal(d[1].x, base); });
test('Colheita: XP extra em parte das mortes, nunca de cria sem XP', () => {
  const colher = (xp, id = ['colheita']) => { const { j } = montar('dardo', id); let n = 0; j.soltar = (x, y, t, v) => { if (v > 0) n++; }; rodar(j, 40, () => { if (!j.inimigos.n) alvo(j, 450, 650, 1).xp = xp; }); return [n - (xp > 0 ? j.abates : 0), j.abates]; };
  const [extra, mortes] = colher(2); assert.ok(extra > mortes * 0.2 && extra < mortes * 0.6, `${extra}/${mortes}`); assert.equal(colher(0)[0], 0); assert.equal(colher(2, [])[0], 0);
});
