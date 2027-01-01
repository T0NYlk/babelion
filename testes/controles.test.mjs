import test from 'node:test'; import assert from 'node:assert/strict';
import { Joystick, CAL } from '../js/controles.js';

const arrastar = (j, x0, y0, x1, y1, ms, t0 = 0, passos = 10) => { let f = null; for (let i = 1; i <= passos; i++) f = j.mover(x0 + (x1 - x0) * i / passos, y0 + (y1 - y0) * i / passos, t0 + ms * i / passos) || f; return f; };
test('arrasto lento move e não dispara dash', () => { const j = new Joystick(); j.iniciar(100, 100, 0); assert.equal(arrastar(j, 100, 100, 200, 100, 600), null); assert.ok(j.x > 0.99 && Math.abs(j.y) < 1e-9); });
test('velocidade é proporcional ao arrasto', () => { const j = new Joystick(); j.iniciar(0, 0, 0); arrastar(j, 0, 0, CAL.RAIO_JOYSTICK * 0.5, 0, 400); assert.ok(j.x > 0.3 && j.x < 0.7, String(j.x)); });
test('flick rápido além da borda dispara dash na direção do gesto', () => { const j = new Joystick(); j.iniciar(100, 100, 0); const f = arrastar(j, 100, 100, 100, 10, 60); assert.ok(f); assert.ok(f.y < -0.99); });
test('um gesto contínuo gera um único dash; desacelerar rearma', () => {
  const j = new Joystick(); let n = 0; j.iniciar(0, 0, 0); let t = 0, x = 0;
  for (let i = 0; i < 20; i++) { t += 8; x += 12; if (j.mover(x, 0, t)) n++; } assert.equal(n, 1);
  for (let i = 0; i < 30; i++) { t += 16; if (j.mover(x, 0, t)) n++; } assert.equal(n, 1);
  for (let i = 0; i < 12; i++) { t += 8; x -= 14; if (j.mover(x, 0, t)) n++; } assert.equal(n, 2);
});
test('tremor parado na zona morta não move', () => { const j = new Joystick(); j.iniciar(50, 50, 0); j.mover(53, 51, 30); assert.equal(j.x, 0); });
