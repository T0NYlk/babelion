import test from 'node:test';
import assert from 'node:assert/strict';
import { Jogo } from '../js/jogo.js';
import { savePadrao } from '../js/save.js';
import { planoAndar, MAX_COMUNS, DIST_SURGIR, iniciarAndar } from '../js/andares.js';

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
test('chefe a cada 5 andares e apresentação gradual dos tipos', () => {
  for (let n = 1; n <= 30; n++) assert.equal(!!planoAndar(n).chefe, n % 5 === 0);
  const tipos = (n) => new Set(planoAndar(n).ondas.flatMap((o) => o.itens.map((i) => i.tipo)));
  assert.ok(!tipos(1).has('brutamontes') && !tipos(2).has('brutamontes') && tipos(2).has('veloz') && tipos(3).has('brutamontes'));
});
test('há inimigos suficientes para as missões', () => {
  for (let n = 3; n <= 40; n++) {
    const p = planoAndar(n); if (p.chefe) continue;
    assert.ok(Math.max(...p.ondas.map((o) => o.itens.reduce((t, i) => t + i.qtd, 0))) >= 45, `andar ${n}`);
    if (n >= 4) assert.ok(total(p) >= 130, `andar ${n}`);
  }
});
test('andar alto respeita o teto do pool e surge longe do caçador', () => {
  const j = novo(3); iniciarAndar(j, 19); const vistos = new Set(); let max = 0;
  for (let t = 0; t < 60 * 60; t++) {
    passo(j);
    for (const e of vivos(j)) if (!vistos.has(e.id)) { vistos.add(e.id); assert.ok(Math.hypot(e.x - j.jogador.x, e.y - j.jogador.y) >= DIST_SURGIR - 1); }
    max = Math.max(max, vivos(j).length); assert.ok(vivos(j).length <= MAX_COMUNS);
  }
  assert.equal(max, MAX_COMUNS);
});
test('andar 1 termina matando tudo e abre a escada', () => {
  const j = novo(); let mortos = 0; const esperado = total(planoAndar(1));
  assert.equal(j.andar.restantes, esperado);
  for (let t = 0; t < 60 * 120 && !j.andar.escadaAberta; t++) {
    passo(j);
    if (t % 20 === 0) { const e = vivos(j).find((o) => o.nasce <= 0); if (e) { j.matar(e); mortos++; } }
  }
  assert.ok(j.andar.escadaAberta); assert.equal(mortos, esperado); assert.equal(j.andar.restantes, 0);
});
test('andar 5: derrotar o chefe abre a escada e nada mais surge', () => {
  const j = novo(); j.irParaAndar(5); assert.ok(j.chefe?.chefe);
  for (let t = 0; t < 200; t++) passo(j);
  assert.ok(!j.andar.escadaAberta); j.matar(j.chefe); assert.ok(j.andar.escadaAberta);
  for (let t = 0; t < 120; t++) passo(j); assert.equal(vivos(j).length, 0);
});
test('rodízio de chefes, biomas e estreia dos especialistas', () => {
  assert.deepEqual([5, 10, 15, 20, 25].map((n) => planoAndar(n).chefe), ['guardiao', 'tecela', 'sino', 'guardiao', 'tecela']);
  assert.deepEqual([1, 4, 5, 9, 10, 14, 15, 19, 20, 40].map((n) => planoAndar(n).bioma + planoAndar(n).intensidade), ['salao0', 'salao0', 'jardim0', 'jardim0', 'forja0', 'forja0', 'observatorio0', 'observatorio0', 'salao1', 'salao2']);
  const tem = (n, t) => planoAndar(n).ondas.some((o) => o.itens.some((i) => i.tipo === t));
  assert.ok(!tem(4, 'atirador') && tem(6, 'atirador') && !tem(6, 'explosivo') && tem(7, 'explosivo') && !tem(7, 'curandeiro') && tem(8, 'curandeiro'));
  const j = novo(); j.irParaAndar(10); assert.equal(j.andar.bioma, 'forja'); assert.equal(j.chefe.tipo, 'tecela');
});
