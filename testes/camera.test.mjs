// Câmera e regra do visível: nada do caçador alcança quem está fora da tela, e quem está fora dela não ataca.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Jogo } from '../js/jogo.js'; import { savePadrao } from '../js/save.js'; import { ARENA } from '../js/config.js'; import { MAGIAS } from '../js/dados/magias.js'; import { RUNAS } from '../js/dados/runas.js'; import { INIMIGOS } from '../js/dados/inimigos.js';
import { ORDEM_PATROCINADORES } from '../js/dados/patrocinadores.js'; import { criarInimigo } from '../js/inimigos.js'; import { definirJanela } from '../js/camera.js'; import { simular } from './simulador.mjs';
const PASSO = 1 / 60;
// Andar sem ondas: a cena é só o que o teste puser.
const calmo = (j) => { j.telas.length = 0; j.pedirTela = () => {}; j.subir = () => {}; const a = j.andar; a.fila.length = 0; a.onda = a.totalOndas; a.escadaAberta = true; a.evento = null; j.evento = null; };
// Conferência independente do motor: algum pedaço do corpo aparece no retângulo da tela? (3 px de folga: a câmera anda dentro do próprio passo)
const aparece = (j, e) => { const v = j.vista, r = e.r + 3; return e.x > v.x - r && e.x < v.x + v.w + r && e.y > v.y - r && e.y < v.y + v.h + r; };
function vigiar(j, falhas) {
  const c = { fora: 0, golpes: 0 }, { ferir, aplicar } = j;
  j.ferir = function (e, d, o) { const antes = e.vida, r = ferir.call(this, e, d, o); if (e.vida < antes && o) { c.golpes++; if (!aparece(j, e)) falhas.push(`dano ${o.magia?.id ?? o.reliquia ?? 'passiva'} em ${e.tipo}`); } return r; };
  j.aplicar = function (e, t, d, o) { const r = aplicar.call(this, e, t, d, o); if (r && o?.origem && !aparece(j, e)) falhas.push(`status ${t} de ${o.origem.magia?.id ?? 'passiva'}`); return r; };
  return c;
}
// Uma magia, janela estreita (boa parte da horda fica de fora), caçador correndo de um lado a outro com dash.
function correria(id, slots, seg, semente) {
  const j = new Jogo({ patronoId: 'hefesto', save: savePadrao(), semente }), falhas = []; j.telas.length = 0; j.magias.length = 0; j.aprender(id); const m = j.magias[0]; for (let s = 0; s < 3; s++) m.slots[s] = slots[s] ?? null; j.trocarSlots(0, 0, 0);
  definirJanela(j, 380, 560); calmo(j); const c = vigiar(j, falhas), tipos = Object.keys(INIMIGOS), p = j.jogador;
  for (let t = 0, n = 0; t < seg; t += PASSO, n++) {
    while (j.inimigos.n < 40) { const e = criarInimigo(j, tipos[n++ % tipos.length], j.rng.entre(ARENA.x0 + 40, ARENA.x1 - 40), j.rng.entre(ARENA.y0 + 40, ARENA.y1 - 40), { elite: n % 9 === 0 }); if (!e) break; e.nasce = 0; e.vida = e.vidaMax = 160; }
    p.vida = p.vidaMax; p.invT = 1;
    const a = t * 0.55; j.atualizar(PASSO, { x: Math.cos(a * 2.1), y: Math.sin(a) }); if (n % 200 === 0) p.dashT = 0.17;
    for (let i = 0; i < j.inimigos.n; i++) if (!aparece(j, j.inimigos.itens[i])) c.fora++;
    const v = j.vista; for (let i = 0; i < j.projeteis.n; i++) { const q = j.projeteis.itens[i], f = q.r + 12; if (q.vivo && q.forma !== 'orbita' && (q.x < v.x - f || q.x > v.x + v.w + f || q.y < v.y - f || q.y > v.y + v.h + f)) falhas.push(`projétil ${q.forma} fora da tela`); }
    if (falhas.length > 4) break;
  }
  return { falhas, ...c };
}
const IDS = Object.keys(MAGIAS), R = Object.keys(RUNAS);
for (const id of IDS) test(`só o visível: ${id}`, () => {
  const a = correria(id, [], 14, 5); assert.deepEqual(a.falhas, []); assert.ok(a.fora > 1000, 'a cena precisa ter inimigos fora da tela'); assert.ok(a.golpes > 0, 'a magia precisa acertar quem aparece');
  const k = IDS.indexOf(id) * 3, b = correria(id, [R[k % R.length], R[(k + 1) % R.length], R[(k + 2) % R.length]], 10, 9); assert.deepEqual(b.falhas, [], 'com runas');
});
test('simulação longa: doze deuses, runs inteiras, nenhum golpe do caçador fora da tela', () => {
  const falhas = []; let golpes = 0;
  ORDEM_PATROCINADORES.forEach((patronoId, i) => { let c = null; simular({ patronoId, semente: 40 + i, andarMax: 6, aoAndar: (j) => { if (j && !c) { definirJanela(j, 480, 700); c = vigiar(j, falhas); } } }); golpes += c?.golpes ?? 0; });
  assert.deepEqual(falhas.slice(0, 5), []); assert.ok(golpes > 5000, String(golpes));
});
test('fora da tela ninguém atira nem prepara golpe: só se aproxima', () => {
  for (const tipo of Object.keys(INIMIGOS)) {
    const j = new Jogo({ patronoId: 'hefesto', save: savePadrao(), semente: 3 }); j.telas.length = 0; j.magias.length = 0;  definirJanela(j, 300, 420); calmo(j); const p = j.jogador; p.x = 220; p.y = 1000;
    for (let t = 0; t < 1; t += PASSO) j.atualizar(PASSO, { x: 0, y: 0 }); j.inimigos.limpar();
    const e = criarInimigo(j, tipo, 760, 400), d0 = Math.hypot(e.x - p.x, e.y - p.y); e.nasce = 0; j.projInimigos.limpar(); j.telegraphs.limpar(); let n = 0;
    for (; n < 600 && !aparece(j, e); n++) { p.invT = 1; j.atualizar(PASSO, { x: 0, y: 0 }); if (aparece(j, e)) break; assert.equal(e.estado, 'anda', tipo); assert.equal(j.projInimigos.n, 0, tipo); let avisos = 0; for (let i = 0; i < j.telegraphs.n; i++) if (j.telegraphs.itens[i].dono === e.id) avisos++; assert.equal(avisos, 0, tipo); }
    assert.ok(n > 30 && Math.hypot(e.x - p.x, e.y - p.y) < d0 - 20, `${tipo} se aproxima`);
  }
});
test('sem inimigo visível a magia espera', () => {
  const j = new Jogo({ patronoId: 'quetzalcoatl', save: savePadrao(), semente: 3 }); j.telas.length = 0; definirJanela(j, 300, 420); calmo(j); j.jogador.x = 200; j.jogador.y = 1000; for (let i = 0; i < 90; i++) j.atualizar(PASSO, { x: 0, y: 0 }); j.inimigos.limpar(); j.projeteis.limpar();
  const e = criarInimigo(j, 'perseguidor', 520, 1000); e.nasce = 0; e.vel = 0; for (let i = 0; i < 120; i++) { j.atualizar(PASSO, { x: 0, y: 0 }); assert.equal(j.projeteis.n, 0); } assert.equal(e.vida, e.vidaMax);
});
test('coleira: torreta deixada para trás acompanha a tela', () => {
  const j = new Jogo({ patronoId: 'hefesto', save: savePadrao(), semente: 3 }); j.telas.length = 0;  definirJanela(j, 300, 420); calmo(j); const p = j.jogador, m = j.magias[0]; p.x = 180; p.y = 1000;
  for (let i = 0; i < 90; i++) j.atualizar(PASSO, { x: 0, y: 0 }); const e = criarInimigo(j, 'perseguidor', 240, 960); e.nasce = 0; e.vel = 0; e.vida = e.vidaMax = 1e6; let vistas = 0;
  for (let i = 0; i < 400; i++) { p.invT = 1; j.atualizar(PASSO, { x: i > 60 ? 1 : 0, y: 0 }); const v = j.vista; for (let k = 0; k < j.zonas.n; k++) { const z = j.zonas.itens[k]; if (!z.vivo || z.magia !== m) continue; vistas++; assert.ok(z.x > v.x - 12 && z.x < v.x + v.w + 12, 'zona na tela'); } } assert.ok(vistas > 100);
});
test('câmera: antecipa o movimento, sem saltos nem vaivém', () => {
  const j = new Jogo({ patronoId: 'hefesto', save: savePadrao(), semente: 3 }); j.telas.length = 0;  calmo(j); definirJanela(j, 400, 600); const p = j.jogador, v = j.vista; p.x = 260; p.y = 750; for (let i = 0; i < 120; i++) j.atualizar(PASSO, { x: 0, y: 0 });
  const centro = () => v.x + v.w / 2 - p.x; assert.ok(Math.abs(centro()) < 2, 'parado, o caçador fica no meio'); let x = v.x;
  for (let i = 0; i < 90; i++) { j.atualizar(PASSO, { x: 1, y: 0 }); const passo = v.x - x; x = v.x; assert.ok(passo >= -0.01 && passo < 8, `passo ${passo}`); } assert.ok(centro() > 15, `olha adiante: ${centro()}`);
  for (let i = 0; i < 180; i++) j.atualizar(PASSO, { x: 0, y: 0 }); x = v.x; for (let i = 0; i < 30; i++) { j.atualizar(PASSO, { x: 0, y: 0 }); assert.ok(Math.abs(v.x - x) < 0.05, 'parada não treme'); x = v.x; }
});
