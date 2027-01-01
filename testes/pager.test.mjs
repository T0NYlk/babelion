// Decisões do gesto lateral, sem DOM. O gesto de verdade, com toque, está em testes/telas.cjs.
import test from 'node:test'; import assert from 'node:assert/strict';
import { decidirEixo, podeIr, quemAssume, resistir, decidirFim, duracao, velocidade, DUR_MIN, DUR_MAX } from '../js/ui/pager.js';
test('eixo: parado é toque, lateral troca, vertical e empate rolam', () => {
  assert.equal(decidirEixo(0, 0), ''); assert.equal(decidirEixo(6, -5), ''); assert.equal(decidirEixo(14, 3), 'x'); assert.equal(decidirEixo(-14, 8), 'x');
  assert.equal(decidirEixo(3, 14), 'y'); assert.equal(decidirEixo(12, 12), 'y'); assert.equal(decidirEixo(-10, -30), 'y');
});
test('pontas: não há página antes da primeira nem depois da última', () => {
  assert.equal(podeIr(20, 0, 5), false); assert.equal(podeIr(-20, 0, 5), true); assert.equal(podeIr(-20, 4, 5), false); assert.equal(podeIr(20, 4, 5), true); assert.equal(podeIr(-9, 0, 1), false); assert.equal(resistir(-100, 0, 5), -100); assert.ok(resistir(100, 0, 5) < 40);
});
test('aninhado: o de dentro consome até a ponta, depois o de fora assume', () => {
  const c = (d, f) => [{ indice: d, total: 3 }, { indice: f, total: 5 }];
  assert.equal(quemAssume(c(1, 2), -30), 0); assert.equal(quemAssume(c(2, 2), -30), 1); assert.equal(quemAssume(c(2, 2), 30), 0); assert.equal(quemAssume(c(0, 2), 30), 1); assert.equal(quemAssume(c(2, 4), -30), 1);
});
test('soltar: distância ou peteleco trocam uma página; arrasto curto e desistência voltam', () => {
  const f = (o) => decidirFim({ dx: 0, v: 0, passo: 390, indice: 2, total: 5, ...o });
  assert.equal(f({ dx: -60 }), 2); assert.equal(f({ dx: -200 }), 3); assert.equal(f({ dx: 200 }), 1); assert.equal(f({ dx: -40, v: -0.6 }), 3); assert.equal(f({ dx: -200, v: 0.6 }), 2); assert.equal(f({ dx: -900, v: -3 }), 3);
  assert.equal(f({ dx: -300, indice: 4 }), 4); assert.equal(f({ dx: 300, indice: 0 }), 0); assert.equal(f({ dx: -300, passo: 0 }), 2);
});
test('carrossel: um peteleco atravessa vários e nunca sai da lista', () => {
  const f = (o) => decidirFim({ dx: 0, v: 0, passo: 80, indice: 5, total: 12, varios: true, ...o });
  assert.equal(f({ dx: -30 }), 5); assert.equal(f({ dx: -50 }), 6); assert.equal(f({ dx: -170 }), 7); assert.ok(f({ dx: -120, v: -1.2 }) >= 8); assert.equal(f({ dx: -12, v: -0.4 }), 6); assert.equal(f({ dx: 2000, v: 4 }), 0); assert.equal(f({ dx: -2000 }), 11);
});
test('tempo da troca fica entre 200 e 280 ms', () => { assert.equal(DUR_MIN, 200); assert.equal(DUR_MAX, 280); for (const r of [0, 10, 200, 390, 2000]) { const d = duracao(r, 390); assert.ok(d >= 200 && d <= 280, String(d)); } });
test('velocidade: só os últimos instantes contam; dedo parado antes de soltar é zero', () => {
  assert.ok(Math.abs(velocidade([0, 0, 10, 16, 20, 32, 30, 48], 50) - 30 / 48) < 0.01); assert.equal(velocidade([0, 0, 100, 50], 300), 0); assert.equal(velocidade([5, 0], 5), 0); assert.ok(velocidade([0, 0, 0, 500, 40, 540], 541) > 0.9);
});
