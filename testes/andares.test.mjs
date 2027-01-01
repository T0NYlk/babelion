import test from 'node:test';
import assert from 'node:assert/strict';
import { Jogo } from '../js/jogo.js';
import { savePadrao } from '../js/save.js';
import { planoAndar, sortearAreas, romano, MAX_COMUNS, DIST_SURGIR, iniciarAndar } from '../js/andares.js';
import { AREAS, ORDEM_AREAS, UNIVERSAIS } from '../js/dados/areas.js';
import { INIMIGOS, CHEFES } from '../js/dados/inimigos.js';
import { PERIGOS } from '../js/perigos.js';
import { criarRng } from '../js/util.js';
import { criarInimigo } from '../js/inimigos.js';

const DT = 1 / 60, PARADO = { x: 0, y: 0 };
const novo = (semente = 1) => { const j = new Jogo({ patronoId: 'anansi', save: savePadrao(), semente }); j.magias.length = 0; return j; };
const total = (p) => p.ondas.reduce((s, o) => s + o.itens.reduce((t, i) => t + i.qtd, 0), 0);
const passo = (j) => { j.jogador.vida = 100; j.telas.length = 0; j.atualizar(DT, PARADO); };
const vivos = (j) => j.inimigos.itens.slice(0, j.inimigos.n).filter((e) => e.vivo);

test('planoAndar é determinístico e a dificuldade nunca recua', () => {
  for (let n = 1; n <= 60; n++) {
    const a = planoAndar(n), b = planoAndar(n + 1); assert.deepEqual(a, planoAndar(n));
    assert.ok(b.vidaMult > a.vidaMult && b.danoMult > a.danoMult && b.velMult >= a.velMult && b.chanceElite >= a.chanceElite);
    assert.ok(a.velMult <= 1.5);
    for (const o of a.ondas) for (const i of o.itens) assert.ok(Number.isInteger(i.qtd) && i.qtd > 0);
  }
});
const tiposDe = (p) => new Set(p.ondas.flatMap((o) => o.itens.map((i) => i.tipo)));
test('chefe a cada 5 andares, só tipos da área e estreia gradual', () => {
  for (const id of ORDEM_AREAS) for (let n = 1; n <= 45; n++) {
    const A = AREAS[id], p = planoAndar(n, A), t = tiposDe(p); assert.equal(p.chefe, n % 5 ? null : A.chefe);
    for (const x of t) assert.ok(UNIVERSAIS.includes(x) || A.inimigos.includes(x), `${id} ${n} ${x}`);
    const novos = A.inimigos.filter((x) => t.has(x)).length; if (n === 1) assert.equal(novos, 1); if (n === 2) assert.equal(novos, 2); if (n >= 4 && n % 5) assert.equal(novos, 3, `${id} ${n}`);
  }
});
test('dados: 12 áreas, 38 tipos, um chefe e um perigo por área, nada sobrando', () => {
  const ex = ORDEM_AREAS.flatMap((id) => AREAS[id].inimigos); assert.equal(ORDEM_AREAS.length, 12); assert.equal(new Set(ex).size, 36);
  assert.deepEqual(new Set([...UNIVERSAIS, ...ex]), new Set(Object.keys(INIMIGOS))); assert.deepEqual(new Set(ORDEM_AREAS.map((id) => AREAS[id].chefe)), new Set(Object.keys(CHEFES)));
  assert.deepEqual(new Set(ORDEM_AREAS.map((id) => AREAS[id].perigo)), new Set(Object.keys(PERIGOS)));
  for (const d of [...Object.values(INIMIGOS), ...Object.values(CHEFES)]) assert.ok(d.nome && d.desc && d.desc.length <= 90 && d.r > 0 && d.vida > 0, d.id);
});
test('sorteio de áreas: voltas completas sem repetir e sem emendar a mesma área (500 sementes)', () => {
  const primeiras = new Set();
  for (let s = 1; s <= 500; s++) {
    const o = sortearAreas(criarRng(s), 33); assert.ok(o.length >= 33); primeiras.add(o[0]);
    for (let i = 0; i + 12 <= o.length; i += 12) assert.equal(new Set(o.slice(i, i + 12)).size, 12); for (let i = 1; i < o.length; i++) assert.notEqual(o[i], o[i - 1]);
  }
  assert.equal(primeiras.size, 12); assert.deepEqual([1, 4, 8, 9, 14, 40].map(romano), ['I', 'IV', 'VIII', 'IX', 'XIV', 'XL']);
});
test('a run percorre a ordem sorteada: área, número, estreia e chefe', () => {
  for (let s = 1; s <= 12; s++) {
    const j = novo(s);
    for (let n = 1; n <= 45; n++) {
      j.irParaAndar(n); const a = j.andar, id = j.ordemAreas[Math.floor((n - 1) / 5)];
      assert.equal(a.area.id, id); assert.equal(a.bioma, id); assert.equal(a.area.numero, Math.ceil(n / 5)); assert.equal(a.area.romano, romano(Math.ceil(n / 5))); assert.equal(a.areaNova, n % 5 === 1);
      assert.equal(j.chefe?.tipo ?? null, n % 5 ? null : AREAS[id].chefe);
    }
  }
});
test('há inimigos suficientes para as missões', () => {
  for (let n = 3; n <= 40; n++) {
    for (const id of ORDEM_AREAS) { const p = planoAndar(n, AREAS[id]); if (p.chefe) continue;
    assert.ok(Math.max(...p.ondas.map((o) => o.itens.reduce((t, i) => t + i.qtd, 0))) >= 45, `andar ${n}`);
    if (n >= 4) assert.ok(total(p) >= 130, `andar ${n}`); }
  }
});
test('andar alto respeita o teto do pool e surge longe do caçador', () => {
  const j = novo(3); iniciarAndar(j, 19); const vistos = new Set(); let max = 0;
  for (let t = 0; t < 60 * 60; t++) {
    passo(j);
    for (const e of vivos(j)) if (!vistos.has(e.id)) { vistos.add(e.id); if (!e.filho) assert.ok(Math.hypot(e.x - j.jogador.x, e.y - j.jogador.y) >= DIST_SURGIR - 1); }
    max = Math.max(max, vivos(j).length); assert.ok(vivos(j).length <= MAX_COMUNS);
  }
  assert.equal(max, MAX_COMUNS);
});
test('andar 1 termina matando tudo e abre a escada', () => {
  const j = novo(); let mortos = 0; const esperado = total(planoAndar(1, AREAS[j.ordemAreas[0]]));
  assert.equal(j.andar.restantes, esperado);
  for (let t = 0; t < 60 * 120 && !j.andar.escadaAberta; t++) {
    passo(j);
    if (t % 20 === 0) { const e = vivos(j).find((o) => o.nasce <= 0); if (e) { j.matar(e); mortos++; } }
  }
  assert.ok(j.andar.escadaAberta); assert.ok(mortos >= esperado); assert.equal(j.andar.restantes, 0);
});
test('andar 5: derrotar o chefe abre a escada e nada mais surge', () => {
  const j = novo(); j.irParaAndar(5); assert.ok(j.chefe?.chefe);
  for (let t = 0; t < 200; t++) passo(j);
  assert.ok(!j.andar.escadaAberta); j.matar(j.chefe); assert.ok(j.andar.escadaAberta);
  for (let t = 0; t < 120; t++) passo(j); assert.equal(vivos(j).length, 0);
});
test('perigos: todos avisam antes, são leves, deixam correr e somem com a escada', () => {
  for (const id of ORDEM_AREAS) {
    const j = novo(4); j.ordemAreas = [id, ...ORDEM_AREAS.filter((x) => x !== id)]; j.irParaAndar(4); j.andar.fila.length = 0; j.andar.onda = 0; j.andar.plano.ondas.forEach((o) => { o.itens = [{ tipo: 'perseguidor', qtd: 1 }]; });
    let vistos = 0, agiu = 0, danos = 0; const idade = new Map(); j.avisar = (ev, d) => { if (ev !== 'dano') return; danos++; assert.ok(d <= 15); const p = j.jogador; assert.ok(j.telegraphs.itens.slice(0, j.telegraphs.n).some((g) => g.t > 1) || j.zonas.itens.slice(0, j.zonas.n).some((z) => z.tipo === 'mandala' && z.t >= 1.2 && Math.hypot(z.x - p.x, z.y - p.y) <= z.r), id); };
    for (let t = 0; t < 60 * 100; t++) {
      for (let i = 0; i < j.inimigos.n; i++) j.inimigos.itens[i].vivo = false; j.andar.escadaAberta = false; j.andar.onda = 0; j.andar.fila.length = 0; const ta = j.telegraphs.n + j.zonas.n; passo(j); if (j.telegraphs.n + j.zonas.n > ta) vistos++;
      const x = Math.hypot(j.perigoEmpX, j.perigoEmpY); assert.ok(x <= 110 && j.perigoVel >= 0.5 && x < 190 * j.perigoVel, `${id} prende`); if (x || j.perigoVel < 1 || j.perigoAtrito || danos) agiu++;
    }
    assert.ok(vistos >= 4, `${id} ${vistos}`); if (['vento', 'luz'].includes(AREAS[id].perigo)) assert.ok(agiu, id);
    j.andar.escadaAberta = true; j.andar.perigoT = 0; for (let t = 0; t < 120; t++) { passo(j); } assert.equal(j.zonas.n, 0); assert.ok(j.perigoVel === 1 && !j.perigoAtrito && !j.perigoEmpX);
  }
});
test('encantados não seguram o andar e caem quando a sala acaba', () => {
  const j = novo(2); j.andar.fila.length = 0; j.andar.onda = j.andar.totalOndas; const e = criarInimigo(j, 'perseguidor', 200, 400), f = criarInimigo(j, 'draugr', 300, 400); e.nasce = f.nasce = 0;
  j.aplicar(e, 'encanto', 9); j.aplicar(f, 'encanto', 9); passo(j); passo(j); assert.ok(j.andar.escadaAberta); assert.equal(vivos(j).length, 0);
});
