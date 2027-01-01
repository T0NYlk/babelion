import test from 'node:test';
import assert from 'node:assert/strict';
import { definirJanela } from '../js/camera.js'; import { Jogo } from '../js/jogo.js';
import { savePadrao } from '../js/save.js';
import { criarInimigo, fatorVelocidade, bloqueia, COMPORTAMENTOS } from '../js/inimigos.js';
import { INIMIGOS } from '../js/dados/inimigos.js';
import { auditar } from './auditor.mjs';

const DT = 1 / 60, PARADO = { x: 0, y: 0 };
function vazio(semente = 1) { // arena sem ondas nem magias
  const j = new Jogo({ patronoId: 'anansi', save: savePadrao(), semente });
  j.magias.length = 0; j.andar.fila.length = 0; j.andar.escadaAberta = true; j.jogador.x = 450; j.jogador.y = 700; j.jogador.invT = 0; definirJanela(j, 1000, 1800); return j; // a cena inteira aparece
}
const passo = (j) => { j.telas.length = 0; j.atualizar(DT, PARADO); };

test('criarInimigo limpa o estado reciclado e a elite é mais forte', () => {
  const j = vazio(), a = criarInimigo(j, 'perseguidor', 100, 300);
  Object.assign(a, { teia: 9, queima: 9, elite: true, chefe: true, danoAcum: 50, estado: 'investida' }); a.vivo = false; j.inimigos.compactar();
  const b = criarInimigo(j, 'perseguidor', 100, 300); assert.equal(a, b);
  assert.ok(!b.teia && !b.queima && !b.elite && !b.chefe && !b.danoAcum && b.estado === 'anda' && b.nasce > 0);
  const c = criarInimigo(j, 'perseguidor', 200, 300, { elite: true }); assert.ok(c.vida > b.vida * 4 && c.r > b.r && c.essencia > 0);
});
test('surgindo é inofensivo; depois fere com recarga', () => {
  const j = vazio(), e = criarInimigo(j, 'perseguidor', 450, 700);
  for (let i = 0; i < 20; i++) passo(j); assert.equal(j.jogador.vida, 100);
  for (let i = 0; i < 30; i++) passo(j); assert.equal(j.jogador.vida, 100 - e.dano);
});
test('status: preso para, chefe perde no máximo metade, queima causa dps × duração', () => {
  const j = vazio(), e = criarInimigo(j, 'minotauroJovem', 100, 300); e.nasce = 0; e.preso = 1; e.estT = 99;
  for (let i = 0; i < 30; i++) passo(j); assert.deepEqual([e.x, e.y], [100, 300]);
  const v = e.vida; e.queima = 2; e.queimaDps = 10; for (let i = 0; i < 180; i++) passo(j);
  assert.ok(Math.abs(v - e.vida - 20) < 0.01); assert.equal(e.queima, 0);
  assert.equal(fatorVelocidade({ chefe: true, preso: 1, teia: 1, lento: 1, lentoF: 0.1 }), 0.5);
});
test('invisível: ninguém persegue nem toca', () => {
  const j = vazio(); criarInimigo(j, 'veloz', 450, 700).nasce = 0; j.jogador.invisivel = 99;
  for (let i = 0; i < 300; i++) passo(j); assert.equal(j.jogador.vida, 100);
});
// O centro de quem investe nunca sai do telegraph, e quem está fora dele não é ferido.
function conferirInvestidas(j, e, segundos) {
  let linha = null, investidas = 0, antes = '';
  for (let i = 0; i < segundos * 60; i++) {
    j.jogador.vida = 100; if (e.estado !== 'anda') j.empurrar(e, 1, 1, 300); passo(j);
    if (e.estado === 'mira' && antes !== 'mira') { const g = j.telegraphs.itens.find((t) => t.vivo && t.dono === e.id); assert.ok(g); linha = { ...g, fim: j.tempo + g.dur }; }
    if (e.estado === 'investida') {
      if (antes !== 'investida') { assert.equal(antes, 'mira'); assert.ok(j.tempo >= linha.fim - 2 * DT); investidas++; }
      const dx = e.x - linha.x, dy = e.y - linha.y, c = Math.cos(linha.ang), s = Math.sin(linha.ang), ao = dx * c + dy * s;
      assert.ok(Math.abs(-dx * s + dy * c) < 0.01); assert.ok(ao >= -0.01 && ao + e.r <= linha.comp + 0.01); assert.ok(linha.larg >= 2 * e.r);
    }
    antes = e.estado;
  }
  return investidas;
}
test('minotauro jovem: telegraph precede e cobre a investida', () => {
  for (let s = 1; s <= 5; s++) { const j = vazio(s), e = criarInimigo(j, 'minotauroJovem', 300, 500); assert.ok(conferirInvestidas(j, e, 30) >= 3); }
});
test('telegraph some quando o dono morre', () => {
  const j = vazio(), e = criarInimigo(j, 'minotauroJovem', 450, 500);
  for (let i = 0; i < 600 && e.estado !== 'mira'; i++) passo(j);
  assert.equal(j.telegraphs.n, 1); j.matar(e); passo(j); assert.equal(j.telegraphs.n, 0);
});
test('projétil inimigo fere, some e obedece lentoF', () => {
  const j = vazio(); j.projetilInimigo(450, 600, 0, 120, 8); for (let i = 0; i < 60; i++) passo(j);
  assert.equal(j.jogador.vida, 92); assert.equal(j.projInimigos.n, 0);
  const q = j.projetilInimigo(100, 600, 60, 0, 8); q.lentoF = 0.5; passo(j); assert.ok(Math.abs(q.x - 100.5) < 1e-6);
});

// --- Nível 3 ---
const avancar = (j, s) => { for (let i = 0; i < s * 60; i++) passo(j); };
test('clone atrai quem está perto dele, não quem está mais perto do caçador', () => {
  const j = vazio(), a = criarInimigo(j, 'perseguidor', 450, 400), b = criarInimigo(j, 'perseguidor', 450, 640); a.nasce = b.nasce = 0;
  j.zona('clone', 600, 400, 16, 9, '#fff'); passo(j); assert.ok(a.isca && a.alvoX === 600 && !b.isca && b.alvoY === 700);
});
// Cada criatura: vive 60 s com o caçador parado e depois correndo, ataca, e nenhum dano vem sem causa visível.
const APOIO = new Set(['adze', 'curupira']);
for (const tipo of Object.keys(INIMIGOS)) for (const elite of [false, true]) test(`${tipo}${elite ? ' elite' : ''}: vive, ataca e avisa`, () => {
  assert.ok(COMPORTAMENTOS[tipo]); let danos = 0, avisados = 0;
  for (let s = 1; s <= 2; s++) {
    const j = vazio(s), e = criarInimigo(j, tipo, 300, 400, { elite }), r = auditar(j); criarInimigo(j, tipo, 600, 400); criarInimigo(j, tipo, 340, 380); const estados = new Set();
    for (let i = 0; i < 3600; i++) { if (i === 1200 && e.vivo) e.vida = e.vidaMax * 0.5; const a = i / 110; r.passo(i < 2000 ? undefined : { x: Math.cos(a), y: Math.sin(a) }); if (i < 1800 && tipo !== 'rusalka') { /* preso no lugar, o canto não puxaria */ j.jogador.x = 450; j.jogador.y = 700; } estados.add(e.estado); }
    danos += r.danos; avisados += r.porAviso; if (INIMIGOS[tipo].papel !== 'massa' && !['draugr', 'boitataMenor'].includes(tipo)) assert.ok(estados.size > 1, 'só anda');
  }
  if (!APOIO.has(tipo)) assert.ok(danos > 3, `${danos}`); if (['pesado', 'medio'].includes(INIMIGOS[tipo].papel) && !['tengu', 'draugr', 'boitataMenor'].includes(tipo)) assert.ok(avisados > 0, 'sem golpe avisado');
});
const rodar = (j, e, quando, max = 20) => { for (let i = 0; i < max * 60; i++) { j.jogador.vida = 100; passo(j); if (quando(e)) return true; } return false; };
const pronto = (j, tipo, x, y, op) => { const e = criarInimigo(j, tipo, x, y, op); e.nasce = 0; e.estT = 0; return e; };
test('tiro em linha: o aviso cobre o projétil do disparo ao fim', () => {
  for (const tipo of ['tengu', 'naga', 'garudaMenor']) {
    const j = vazio(3); pronto(j, tipo, 450, 450); let G = [], vistos = 0;
    for (let i = 0; i < 1500; i++) {
      j.jogador.vida = 100; passo(j); for (let k = 0; k < j.telegraphs.n; k++) { const g = j.telegraphs.itens[k]; if (g.t < DT * 1.5) { if (G.length > 9) G.shift(); G.push({ ...g }); } }
      for (let k = 0; k < j.projInimigos.n; k++) { const q = j.projInimigos.itens[k]; vistos++; assert.ok(G.some((g) => { const dx = q.x - g.x, dy = q.y - g.y, c = Math.cos(g.ang), s = Math.sin(g.ang); return Math.abs(-dx * s + dy * c) + q.r <= g.larg / 2 && dx * c + dy * s + q.r <= g.comp + 5; }), tipo); }
    }
    assert.ok(vistos > 50, tipo);
  }
});
test('círculo: fere quem fica, poupa quem sai e some se o dono cai', () => {
  for (const tipo of ['troll', 'escaravelhoGuerra', 'rakshasa', 'guerreiroAguia']) {
    const montar = () => { const j = vazio(), e = pronto(j, tipo, 450, 620); e.estT = tipo === 'rakshasa' ? -1 : 0; assert.ok(rodar(j, e, () => j.telegraphs.n > 0), tipo); j.jogador.invT = 0; j.jogador.vida = 100; return [j, e, j.telegraphs.itens[0]]; };
    const golpe = (j) => { j.jogador.vida = 100; for (let i = 0; i < 75 && j.telegraphs.n; i++) { j.jogador.invT = 1; passo(j); } j.jogador.invT = 0; passo(j); passo(j); };
    let [j, e, g] = montar(); j.jogador.x = g.x; j.jogador.y = g.y + g.r - 4; golpe(j); assert.ok(j.jogador.vida < 100, tipo + ' poupou');
    [j, e, g] = montar(); j.jogador.x = g.x; j.jogador.y = g.y + g.r + 4; golpe(j); assert.equal(j.jogador.vida, 100, tipo);
    [j, e, g] = montar(); j.matar(e); passo(j); assert.equal(j.telegraphs.n, 0); avancar(j, 1); assert.equal(j.jogador.vida, 100);
  }
});
test('tiro em arco do Tzitzimitl só fere na queda, mesmo sem o atirador', () => {
  const j = vazio(), e = pronto(j, 'tzitzimitl', 450, 420); assert.ok(rodar(j, e, () => j.projInimigos.n > 0)); const g = j.telegraphs.itens[0]; j.matar(e); passo(j); assert.ok(g.vivo); let alto = 0;
  for (let i = 0; i < 80 && j.projInimigos.n; i++) { alto = Math.max(alto, j.projInimigos.itens[0].alt); assert.ok(j.jogador.vida === 100); passo(j); } assert.ok(alto > 100); assert.ok(j.jogador.vida < 100);
});
test('hoplita: o escudo cobre só a frente e baixa depois da estocada', () => {
  const j = vazio(), e = pronto(j, 'hoplita', 450, 400); e.estT = 9; avancar(j, 0.5); assert.ok(bloqueia(e, 0, -1)); assert.ok(!bloqueia(e, 0, 1) && !bloqueia(e, 1, 0)); assert.ok(!bloqueia({ escudoAng: null }, 0, -1)); e.estT = 0; assert.ok(rodar(j, e, () => e.escudoAng === null));
});
test('draugr ressurge uma vez; boitatá menor se divide uma vez; encantado não volta', () => {
  for (const [tipo, n] of [['draugr', 1], ['boitataMenor', 2]]) {
    const j = vazio(), e = pronto(j, tipo, 300, 400); j.matar(e); passo(j); assert.equal(j.inimigos.n, n); const f = j.inimigos.itens[0]; assert.ok(f.nasce > 0 && f.vida < e.def.vida); for (let i = 0; i < n; i++) j.matar(j.inimigos.itens[i]); passo(j); assert.equal(j.inimigos.n, 0);
    const g = pronto(j, tipo, 300, 400); j.aplicar(g, 'encanto', 5); j.matar(g); passo(j); assert.equal(j.inimigos.n, 0);
  }
});
test('apoio: Adze cura feridos e não a si; Curupira apressa; os dois fogem', () => {
  let j = vazio(), c = pronto(j, 'adze', 450, 500), a = pronto(j, 'minotauroJovem', 450, 440); a.estT = 99; a.vida = 20; c.vida = 5; avancar(j, 0.7); assert.ok(a.vida > 20 && c.vida === 5); a.vivo = false; avancar(j, 3); assert.ok(Math.hypot(c.x - 450, c.y - 700) > 230);
  j = vazio(); c = pronto(j, 'curupira', 450, 450); a = pronto(j, 'perseguidor', 450, 400); avancar(j, 0.7); assert.ok(a.animo > 0 && fatorVelocidade(a) > 1.3 && !c.animo);
});
test('sasabonsam puxa sem prender, múmia freia, troll regenera, nagual vira jaguar', () => {
  let j = vazio(), e = pronto(j, 'sasabonsam', 450, 480); assert.ok(rodar(j, e, () => j.jogador.vida < 100 || e.estado === 'pausa')); avancar(j, 0.5); const d = Math.hypot(e.x - j.jogador.x, e.y - j.jogador.y); assert.ok(d < 200 && d > e.r + 14, `${d}`); assert.equal(j.jogador.preso, 0);
  j = vazio(); e = pronto(j, 'mumia', 450, 520); assert.ok(rodar(j, e, () => e.estado === 'pausa')); passo(j); assert.ok(j.perigoVel < 1); avancar(j, 2); assert.equal(j.perigoVel, 1);
  j = vazio(); e = pronto(j, 'troll', 100, 250); e.vida = 50; avancar(j, 4); assert.ok(e.vida > 55);
  j = vazio(); e = pronto(j, 'nagual', 300, 300); e.vida = 5; avancar(j, 1); assert.ok(e.fase2 && e.r > e.def.r);
});
test('mmoatia chama só um companheiro por linhagem; lobo sozinho só ronda', () => {
  const j = vazio(5); pronto(j, 'mmoatia', 300, 300); avancar(j, 40); assert.equal(j.inimigos.n, 2);
  const k = vazio(5), e = pronto(k, 'loboGelo', 300, 400); assert.ok(!rodar(k, e, () => e.estado !== 'anda', 15)); pronto(k, 'loboGelo', e.x + 40, e.y); assert.ok(rodar(k, e, () => e.estado === 'mira', 15));
});
// --- Status da rodada 2 ---
const O = { magia: null, passiva: true };
test('gelo e sono param e calam; golpe direto acorda depois de 0,6 s, queimadura não', () => {
  for (const st of ['gelo', 'sono']) { const j = vazio(), e = pronto(j, 'perseguidor', 450, 690); j.aplicar(e, st, 2); avancar(j, 1.9); assert.equal(j.jogador.vida, 100, st); avancar(j, 1); assert.ok(j.jogador.vida < 100, st); }
  const j = vazio(), e = pronto(j, 'troll', 100, 300); j.aplicar(e, 'sono', 5); avancar(j, 0.3); j.ferir(e, 1, O); avancar(j, 0.5); assert.ok(e.sono > 0); j.aplicar(e, 'queima', 1, { dps: 5, origem: O }); avancar(j, 1.1); assert.ok(e.sono > 0); j.ferir(e, 1, O); passo(j); assert.equal(e.sono, 0);
});
test('status interrompe o golpe e apaga o aviso', () => {
  for (const st of ['gelo', 'sono', 'cego', 'encanto', 'discordia']) for (const tipo of ['minotauroJovem', 'guerreiroAguia', 'escaravelhoGuerra']) { const j = vazio(), e = pronto(j, tipo, 450, 560); assert.ok(rodar(j, e, () => j.telegraphs.n > 0)); j.aplicar(e, st, 1); passo(j); passo(j); assert.equal(j.telegraphs.n, 0); assert.equal(e.estado, 'anda'); avancar(j, 0.9); assert.ok(e.alt < 1 && e.oculto < 0.1); }
});
test('cego não persegue', () => { let soma = 0; for (let s = 1; s <= 12; s++) { const j = vazio(s), e = pronto(j, 'perseguidor', 450, 300); j.aplicar(e, 'cego', 4); avancar(j, 3); soma += e.y - 300; } assert.ok(soma / 12 < 90, `${soma / 12}`); });
test('encanto: poupa o caçador e fere inimigos com a origem de quem encantou', () => {
  const j = vazio(), e = pronto(j, 'perseguidor', 450, 700), o = pronto(j, 'troll', 450, 560), golpes = []; o.estT = 99; const ferir = j.ferir.bind(j); j.ferir = (a, d, or) => { golpes.push([a, d, or, j.tempo]); return ferir(a, d, or); };
  const org = { magia: null, passiva: true, marca: 7 }; j.aplicar(e, 'encanto', 5, { origem: org }); avancar(j, 4); assert.equal(j.jogador.vida, 100); assert.ok(golpes.length >= 4);
  for (const [a, d, or] of golpes) { assert.equal(a, o); assert.ok(or.entreInimigos && or.passiva && or.marca === 7); assert.equal(or, golpes[0][2]); assert.ok(Math.abs(d - e.dano * 2.2 * j.escalaNivel()) < 1e-9); } assert.ok(golpes[1][3] - golpes[0][3] >= 0.48); assert.ok(!org.entreInimigos);
});
test('discórdia: brigam, levam o troco e ainda ferem o caçador', () => {
  const j = vazio(), e = pronto(j, 'perseguidor', 200, 300), o = pronto(j, 'perseguidor', 260, 300), or = { magia: null, passiva: true }; let eris = 0; const m = j.matar.bind(j); j.matar = (a, x) => { if (x?.entreInimigos) eris++; m(a, x); };
  j.aplicar(e, 'discordia', 6, { origem: or }); avancar(j, 3); assert.ok(eris >= 1);
  const k = vazio(), f = pronto(k, 'perseguidor', 450, 690); k.aplicar(f, 'discordia', 2); avancar(k, 1); assert.ok(k.jogador.vida < 100);
});
test('onda de choque: atinge uma vez e empurra; o vão poupa', () => {
  const rodar = (ang) => { const j = vazio(), z = j.zona('onda', 450, 400, 50, 4, '#fff', { dano: 10, empurra: 420, tique: 170 }); z.a = 24; z.ang = ang; z.b = 0.5; avancar(j, 3.9); return j.jogador; };
  const a = rodar(-Math.PI / 2), b = rodar(Math.PI / 2); assert.equal(a.vida, 90); assert.ok(a.y > 730); assert.equal(b.vida, 100); assert.equal(b.y, 700);
});
// --- Rodada 3 ---
const disparar = (j, x, y, vx, vy, extra = {}) => Object.assign(j.projeteis.criar(), { x, y, vx, vy, r: 6, forma: 'dardo', volta: 0, t: 0, dur: 9, fase: 0, magia: null, acertados: [], ...extra });
test('lamassu: asas abertas barram tiro que iria em quem está atrás; fecham para pisar', () => {
  const j = vazio(), e = pronto(j, 'lamassuJovem', 450, 400); e.estT = 9; avancar(j, 0.6); assert.ok(e.asas > 0.9 && bloqueia(e, 0, -1));
  const caso = (x, y, vy, extra) => { const q = disparar(j, e.x + x, e.y + y, 0, vy, extra); COMPORTAMENTOS.lamassuJovem(j, e, DT); const v = q.vivo; q.vivo = false; j.projeteis.compactar(); return v; };
  assert.equal(caso(e.r * 1.8, 20, -300), false); assert.equal(caso(e.r * 2.6, 20, -300), true); assert.equal(caso(0, 20, 300), true); assert.equal(caso(0, -20, -300), true);
  assert.equal(caso(0, 20, -300, { magia: { spec: { fases: [{ fura: 1 }] } } }), true); assert.equal(caso(0, 20, -300, { forma: 'orbita' }), true);
  e.x = 450; e.y = 580; e.estT = 0; assert.ok(rodar(j, e, () => e.estado === 'carga')); assert.equal(e.escudoAng, null); assert.equal(j.telegraphs.n, 3); const y = j.jogador.y; assert.ok(rodar(j, e, () => e.estado === 'pausa')); avancar(j, 0.3); assert.ok(j.jogador.y > y + 30);
});
test('dullahan: a cabeça cai no círculo, volta pela linha marcada e some se ele cai ou congela', () => {
  for (const fim of ['', 'morre', 'gelo']) {
    const j = vazio(), e = pronto(j, 'dullahanMenor', 450, 450); let linha = null, voltou = 0; assert.ok(rodar(j, e, () => e.cab === 1)); const g = { ...j.telegraphs.itens[0] }; assert.equal(g.tipo, 'circulo');
    if (fim) { if (fim === 'morre') j.matar(e); else j.aplicar(e, 'gelo', 1); passo(j); passo(j); assert.equal(j.telegraphs.n, 0); if (fim === 'gelo') assert.equal(e.cab, 0); j.jogador.vida = 100; avancar(j, 0.9); assert.equal(j.jogador.vida, 100); continue; }
    for (let i = 0; i < 240 && e.cab; i++) { j.jogador.x = 150; passo(j); const t = j.telegraphs.itens[0]; if (j.telegraphs.n && t.tipo === 'linha') linha = { ...t }; if (e.cab === 3) { voltou++; const dx = e.cabX - linha.x, dy = e.cabY - linha.y; assert.ok(Math.abs(dx * Math.sin(linha.ang) - dy * Math.cos(linha.ang)) < 0.5); } }
    assert.ok(linha && linha.dur >= 0.5 && voltou > 15); assert.equal(e.cab, 0); assert.ok(Math.hypot(linha.x - g.x, linha.y - g.y) < 1);
  }
});
test('púca alterna lebre que foge e cavalo que investe; o tamanho volta ao certo', () => {
  const j = vazio(3), e = pronto(j, 'puca', 450, 500); e.estT = 1.5; avancar(j, 1.3); assert.ok(!e.fase2 && Math.hypot(e.x - 450, e.y - 700) > 215); let trocas = 0, antes = false, inv = 0;
  for (let i = 0; i < 2400; i++) { j.jogador.vida = 100; passo(j); if (e.fase2 !== antes) { antes = e.fase2; trocas++; } if (e.estado === 'investida') { inv++; assert.ok(e.fase2); } assert.ok(Math.abs(e.r - 15 * (e.fase2 ? 1.25 : 1)) < 0.01); } assert.ok(trocas >= 6 && inv > 30);
});
test('tubarão: submerso não fere e morde no círculo; praga fica no chão e apaga', () => {
  let j = vazio(), e = pronto(j, 'tubaraoEspirito', 450, 500); e.estT = 9; avancar(j, 1); assert.ok(e.oculto > 0.9); e.x = 450; e.y = 700; passo(j); assert.equal(j.jogador.vida, 100);
  e.estT = 0; assert.ok(rodar(j, e, () => e.estado === 'carga')); const g = { ...j.telegraphs.itens[0] }; assert.ok(rodar(j, e, () => e.estado === 'pausa')); assert.ok(Math.hypot(e.x - g.x, e.y - g.y) < 1 && e.oculto < 0.5);
  j = vazio(); e = pronto(j, 'sacerdoteNergal', 450, 430); assert.ok(rodar(j, e, () => j.zonas.n > 0)); const z = j.zonas.itens[0]; assert.ok(z.tipo === 'brasaInimiga' && z.b === 1 && z.a === 1); j.matar(e); j.jogador.invT = 0; j.jogador.vida = 100; passo(j); assert.ok(j.jogador.vida < 100); assert.equal(j.ultimoDano, 'Praga de Nergal'); avancar(j, 5); assert.equal(j.zonas.n, 0);
});
test('rusalka: o canto puxa de leve, nunca prende, e um golpe o quebra', () => {
  const montar = () => { const j = vazio(), e = pronto(j, 'rusalka', 450, 540); assert.ok(rodar(j, e, () => e.estado === 'canta')); return [j, e]; };
  let [j, e] = montar(); const d = () => Math.hypot(e.x - j.jogador.x, e.y - j.jogador.y), a = d(); avancar(j, 1.5); assert.ok(d() < a - 25 && d() > a - 75); for (let i = 0; i < 60; i++) j.atualizar(DT, { x: 0, y: 1 }); assert.ok(d() > a);
  [j, e] = montar(); avancar(j, 0.5); j.ferir(e, 1, O); passo(j); passo(j); assert.equal(e.estado, 'pausa'); passo(j); passo(j); assert.ok(!j.perigoEmpY);
});
test('banshee empurra e freia; leshy faz as raízes brotarem em fila', () => {
  let j = vazio(), e = pronto(j, 'banshee', 450, 520); assert.ok(rodar(j, e, () => e.estado === 'pausa')); passo(j); assert.ok(j.perigoVel < 1); avancar(j, 0.4); assert.ok(j.jogador.y > 725);
  j = vazio(); e = pronto(j, 'leshyJovem', 450, 480); assert.ok(rodar(j, e, () => e.estado === 'carga')); const G = j.telegraphs.itens.slice(0, j.telegraphs.n).map((g) => ({ d: Math.hypot(g.x - e.x, g.y - e.y), dur: g.dur })); assert.equal(G.length, 4); for (let i = 1; i < 4; i++) assert.ok(G[i].d > G[i - 1].d && G[i].dur > G[i - 1].dur);
});
test('status cala as 12 novas: aviso some, volta a andar e nada fere', () => {
  for (const tipo of ['lamassuJovem', 'mushussu', 'sacerdoteNergal', 'banshee', 'dullahanMenor', 'puca', 'moo', 'menehune', 'tubaraoEspirito', 'domovoi', 'leshyJovem', 'rusalka']) for (const st of ['gelo', 'sono', 'cego', 'encanto', 'discordia']) {
    const j = vazio(), e = pronto(j, tipo, 450, 590); assert.ok(rodar(j, e, () => !['anda', 'vira'].includes(e.estado)), tipo); j.aplicar(e, st, 1); passo(j); passo(j);
    assert.equal(e.estado, 'anda', `${tipo} ${st}`); assert.ok(j.telegraphs.itens.slice(0, j.telegraphs.n).every((g) => g.dono !== e.id)); avancar(j, 0.8); assert.ok(e.oculto < 0.1 && !e.cab && e.asas < 0.1, `${tipo} ${st}`);
  }
});
