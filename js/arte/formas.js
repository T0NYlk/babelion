// Ferramentas de desenho vetorial: telas fora da tela, polígonos e ornamentos de tapeçaria.
import { TAU } from '../util.js';

export function criarTela(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }

const cachePath = new Map();
export function caminho(d) { let p = cachePath.get(d); if (!p) { p = new Path2D(d); cachePath.set(d, p); } return p; }

export function poli(g, pts, cor) { // pts = [x,y,x,y...]
  g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath();
  if (cor) { g.fillStyle = cor; g.fill(); }
}
export function losango(g, x, y, rx, ry = rx) { g.beginPath(); g.moveTo(x, y - ry); g.lineTo(x + rx, y); g.lineTo(x, y + ry); g.lineTo(x - rx, y); g.closePath(); }
export function circulo(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, TAU); }
export function estrela(g, x, y, r1, r2, n, ang = 0) {
  g.beginPath(); for (let i = 0; i < n * 2; i++) { const r = i & 1 ? r2 : r1, a = ang + i * Math.PI / n; g.lineTo(x + Math.sin(a) * r, y - Math.cos(a) * r); } g.closePath();
}
// Sol de raios alternados, usado no disco de Amaterasu, no título e nos efeitos.
export function sol(g, x, y, r, n, corA, corB, corMiolo) {
  estrela(g, x, y, r, r * 0.62, n, Math.PI / n); g.fillStyle = corB; g.fill();
  estrela(g, x, y, r * 0.94, r * 0.55, n); g.fillStyle = corA; g.fill();
  circulo(g, x, y, r * 0.56); g.fillStyle = corMiolo; g.fill();
}
export function teia(g, x, y, r, n = 10, voltas = 4) {
  g.beginPath();
  for (let i = 0; i < n; i++) { const a = i * TAU / n; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  for (let v = 1; v <= voltas; v++) {
    const rv = r * (v / voltas) * 0.94;
    for (let i = 0; i < n; i++) {
      const a = i * TAU / n, b = (i + 1) * TAU / n, m = (a + b) / 2, rm = rv * 0.82;
      g.moveTo(x + Math.cos(a) * rv, y + Math.sin(a) * rv); g.quadraticCurveTo(x + Math.cos(m) * rm, y + Math.sin(m) * rm, x + Math.cos(b) * rv, y + Math.sin(b) * rv);
    }
  }
}
// Mandala dourada; desenhada uma vez em cache.
export function mandala(g, r, ouro, vitral, alfaVitral = 0.4) {
  const anel = (q, w) => { circulo(g, 0, 0, r * q); g.lineWidth = r * w; g.stroke(); };
  g.save(); g.strokeStyle = g.fillStyle = ouro; g.lineJoin = 'miter';
  const n = 32, a1 = 0.875, a2 = 0.98;
  for (let i = 0; i < n; i++) { // faixa externa de vitral: triângulos alternados
    const a = i * TAU / n, b = (i + 1) * TAU / n, m = (a + b) / 2, P = (q, t) => [Math.sin(t) * r * q, -Math.cos(t) * r * q];
    const k = g.globalAlpha; g.globalAlpha = k * alfaVitral; poli(g, [...P(a1, a), ...P(a1, b), ...P(a2, m)], vitral[i % vitral.length]); g.globalAlpha = k;
    g.beginPath(); g.moveTo(...P(a1, a)); g.lineTo(...P(a2, m)); g.lineTo(...P(a1, b)); g.lineWidth = r * 0.006; g.stroke();
  }
  anel(1, 0.011); anel(a1, 0.008); anel(0.84, 0.004); anel(0.6, 0.011); anel(0.53, 0.005);
  for (let i = 0; i < 64; i++) { const a = i * TAU / 64, q = i % 4 ? 0.575 : 0.59; g.beginPath(); g.moveTo(Math.sin(a) * r * 0.54, -Math.cos(a) * r * 0.54); g.lineTo(Math.sin(a) * r * q, -Math.cos(a) * r * q); g.lineWidth = r * 0.006; g.stroke(); }
  for (let i = 0; i < 2; i++) { estrela(g, 0, 0, r * 0.53, r * 0.53 * Math.SQRT1_2, 4, i * Math.PI / 4); g.lineWidth = r * 0.01; g.stroke(); estrela(g, 0, 0, r * 0.47, r * 0.47 * Math.SQRT1_2, 4, i * Math.PI / 4); g.lineWidth = r * 0.004; g.stroke(); }
  anel(0.3, 0.009); anel(0.27, 0.004); estrela(g, 0, 0, r * 0.27, r * 0.13, 8); g.lineWidth = r * 0.007; g.stroke(); anel(0.1, 0.007);
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8, q = i % 2 ? 0.72 : 0.73, s = i % 2 ? 0.045 : 0.075; losango(g, Math.sin(a) * r * q, -Math.cos(a) * r * q, r * s); g.lineWidth = r * 0.008; g.stroke(); losango(g, Math.sin(a) * r * q, -Math.cos(a) * r * q, r * s * 0.45); g.fill(); }
  g.restore();
}
// Faixa de tapeçaria na horizontal de (0,0) a (comp,larg).
export function faixa(g, comp, larg, pal) {
  const n = Math.max(1, Math.round(comp / (larg * 1.15))), p = comp / n, m = larg / 2;
  g.fillStyle = pal.parede; g.fillRect(0, 0, comp, larg);
  for (let i = 0; i < n; i++) {
    const x = i * p, c = pal.vitral[i % pal.vitral.length];
    poli(g, [x, larg * 0.12, x + p / 2, m, x, larg * 0.88], c); poli(g, [x + p, larg * 0.12, x + p / 2, m, x + p, larg * 0.88], pal.vitral[(i + 1) % pal.vitral.length]);
    losango(g, x + p / 2, m, p * 0.3, larg * 0.3); g.fillStyle = pal.paredeEscura; g.fill(); g.strokeStyle = pal.ouro; g.lineWidth = larg * 0.05; g.stroke();
    losango(g, x + p / 2, m, p * 0.11, larg * 0.11); g.fillStyle = pal.ouro; g.fill();
  }
  g.fillStyle = pal.ouro; g.fillRect(0, 0, comp, larg * 0.07); g.fillRect(0, larg * 0.93, comp, larg * 0.07);
}
