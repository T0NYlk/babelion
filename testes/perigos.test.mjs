import test from 'node:test';
import assert from 'node:assert/strict';
import { Jogo } from '../js/jogo.js';
import { savePadrao } from '../js/save.js';
import { intensificarPerigo } from '../js/perigos.js';
import { ORDEM_AREAS } from '../js/dados/areas.js';
import { ARENA } from '../js/config.js';
import { definirJanela } from '../js/camera.js';

const DT = 1 / 60;
function cena(area, semente = 1, n = 4) { // só o perigo da área: sem ondas, chefe nem magias
  const j = new Jogo({ patronoId: 'anansi', save: savePadrao(), semente }); j.ordemAreas = [area, ...ORDEM_AREAS.filter((x) => x !== area)]; j.irParaAndar(n); j.magias.length = 0; j.evento = null; definirJanela(j, 1000, 1800); return j;
}
function passo(j, x = 0, y = 0) { for (let i = 0; i < j.inimigos.n; i++) if (!j.inimigos.itens[i].chefe) j.inimigos.itens[i].vivo = false; j.andar.onda = 0; j.andar.fila.length = 0; j.telas.length = 0; j.jogador.vida = 100; j.atualizar(DT, { x, y }); }
const zonas = (j, tipo) => j.zonas.itens.slice(0, j.zonas.n).filter((z) => z.vivo && z.tipo === tipo);
function ate(j, f, s = 60) { for (let i = 0; i < s * 60; i++) { passo(j); const v = f(); if (v) return v; } assert.fail('não aconteceu'); }

test('canais: enchem antes, empurram na corrente, não se cruzam e deixam atravessar', () => {
  const j = cena('mesopotamica'), z = ate(j, () => zonas(j, 'canal')[0]), p = j.jogador; p.x = z.x; p.y = z.y; passo(j); assert.ok(z.a < 1 && !j.perigoEmpX && !j.perigoEmpY);
  ate(j, () => z.a >= 1, 3); for (let i = 0; i < 40; i++) { p.x = z.x; p.y = z.y; passo(j); } assert.ok(Math.abs(j.perigoEmpX - Math.cos(z.ang) * 82) < 1 && Math.abs(j.perigoEmpY - Math.sin(z.ang) * 82) < 1);
  p.x = z.x - Math.sin(z.ang) * (z.r + 3); p.y = z.y + Math.cos(z.ang) * (z.r + 3); passo(j); assert.ok(!j.perigoEmpX && !j.perigoEmpY); let max = 0;
  for (let s = 1; s < 6; s++) { const k = cena('mesopotamica', s, 4); for (let i = 0; i < 3600; i++) { k.andar.perigoT = Math.min(k.andar.perigoT, 2); passo(k); const C = zonas(k, 'canal'); max = Math.max(max, C.length); for (const a of C) for (const b of C) { if (a === b) continue; const da = Math.abs(Math.cos(a.ang)) > 0.5, db = Math.abs(Math.cos(b.ang)) > 0.5; assert.ok(Math.abs(a.x - b.x) >= (da ? a.b : a.r) + (db ? b.b : b.r) || Math.abs(a.y - b.y) >= (da ? a.r : a.b) + (db ? b.r : b.b), 'cruzam'); } } } assert.ok(max >= 2);
});
test('névoa: desce devagar, some e nunca fere nem freia', () => {
  const j = cena('celta'); let antes = 0, max = 0, limpo = 0; for (let i = 0; i < 3600; i++) { passo(j); const n = j.andar.nevoa; assert.ok(n >= 0 && n <= 1 && Math.abs(n - antes) < 0.02); antes = n; max = Math.max(max, n); if (!n) limpo++; assert.ok(j.perigoVel === 1 && j.jogador.vida === 100); } assert.ok(max > 0.85 && limpo > 600);
  const k = cena('grega'); for (let i = 0; i < 1200; i++) passo(k); assert.equal(k.andar.nevoa, 0);
});
test('maré sobe com aviso, freia e devolve para dentro; lava avisa e fere leve, uma vez', () => {
  const lados = new Set();
  for (let s = 1; s < 9; s++) {
    const j = cena('polinesia', s), p = j.jogador, L = ate(j, () => zonas(j, 'lava')[0]), g = j.telegraphs.itens[0]; assert.ok(g.tipo === 'circulo' && g.r >= L.r && g.dur >= 1.2);
    let danos = 0; j.avisar = (ev, d) => { if (ev === 'dano') { danos++; assert.ok(d < 13 && L.a >= 1); } }; const id = L.id; while (L.vivo && L.id === id) { p.x = L.x; p.y = L.y; passo(j); } assert.equal(danos, 1);
    j.avisar = () => {}; const m = ate(j, () => { p.x = 450; p.y = 700; return zonas(j, 'mare')[0]; }, 90); lados.add(m.b); const por = () => { p.x = m.b === 0 ? ARENA.x0 + 40 : m.b === 1 ? ARENA.x1 - 40 : 450; p.y = m.b === 2 ? ARENA.y1 - 40 : 700; };
    por(); passo(j); assert.ok(m.a < 1 && j.perigoVel === 1); while (m.fase < 1) { por(); passo(j); } assert.ok(j.perigoVel === 0.7); assert.ok(m.b === 0 ? j.perigoEmpX > 0 : m.b === 1 ? j.perigoEmpX < 0 : j.perigoEmpY < 0);
  }
  assert.ok(lados.size >= 2);
});
test('nevasca: gelo liso e rajada avisada por 1,6 s no mesmo rumo em que sopra', () => {
  const j = cena('eslava'), n = j.andar.nevasca; ate(j, () => n.a > 0); const ang = n.ang; let aviso = 0; while (n.a < 1) { assert.equal(n.forca, 0); passo(j); aviso += DT; } assert.ok(aviso > 1.4); for (let i = 0; i < 60; i++) passo(j);
  assert.ok(n.forca === 1 && n.ang === ang); assert.ok(Math.abs(Math.hypot(j.perigoEmpX, j.perigoEmpY) - 62) < 1); ate(j, () => n.a === 0); assert.ok(!j.perigoEmpX); ate(j, () => zonas(j, 'geloLiso')[0]); assert.equal(cena('grega').andar.nevasca, null);
});
test('os quatro funcionam no andar do chefe e somem com a escada', () => {
  for (const [area, tipo] of [['mesopotamica', 'canal'], ['celta', 'nevoa'], ['polinesia', 'lava'], ['eslava', 'geloLiso']]) {
    const j = cena(area, 2, 5); assert.ok(j.andar.plano.chefe); j.chefe.vivo = false; j.chefe = { vivo: true, def: { nome: 'x' } }; j.cena = null; ate(j, () => zonas(j, tipo)[0], 90); j.chefe = null; j.andar.escadaAberta = true; for (let i = 0; i < 120; i++) passo(j);
    assert.equal(j.zonas.n, 0, area); assert.ok(!j.andar.nevoa && j.perigoVel === 1 && !j.perigoEmpX && !j.perigoEmpY && !j.andar.nevasca?.forca);
  }
});
test('intensificarPerigo: mais perigos por um tempo, com aviso, e nada com a escada aberta', () => {
  let normal = 0, forte = 0;
  for (const area of ORDEM_AREAS) {
    const contar = (f) => { const j = cena(area, 7); let n = 0; const z = j.zona.bind(j), t = j.telegraph.bind(j); j.zona = (...a) => { n++; return z(...a); }; j.telegraph = (...a) => { n++; return t(...a); }; for (let i = 0; i < 1500; i++) { if (f && i % 480 === 0) assert.ok(intensificarPerigo(j, 3, 8)); passo(j); } return n; };
    const a = contar(false), b = contar(true); normal += a; forte += b; assert.ok(b > 0, `${area} ${a} ${b}`);
  }
  assert.ok(forte > normal * 1.5, `${normal} ${forte}`);
  const j = cena('celta'); j.andar.escadaAberta = true; assert.equal(intensificarPerigo(j), false);
});
