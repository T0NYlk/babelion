// Desenho das magias à venda (js/magias_loja.js). Mesmo formato de js/arte/magias_novas.js; js/arte/efeitos.js junta tudo.
import { TAU, limitar } from '../util.js';
import { poli, losango, circulo } from './formas.js';
const IND = '#141033', CREME = '#F5EFE0';
export const CARIMBOS = {
  vagalume(g, c) { // inseto de luz: asas vazadas e barriga acesa
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(0.1, s * 0.62, 0.72, 0.3, s * 0.55, 0, TAU); g.fillStyle = CREME; g.globalAlpha = 0.6; g.fill(); g.globalAlpha = 1; }
    poli(g, [1.05, 0, 0.45, -0.36, -0.75, -0.42, -1.25, 0, -0.75, 0.42, 0.45, 0.36]); g.lineJoin = 'round'; g.strokeStyle = IND; g.lineWidth = 0.3; g.stroke(); g.fillStyle = IND; g.fill();
    poli(g, [0.1, -0.34, -0.72, -0.36, -1.15, 0, -0.72, 0.36, 0.1, 0.34], c); losango(g, -0.5, 0, 0.3, 0.17); g.fillStyle = CREME; g.fill();
  },
  fonte(g, c) { // boca do gêiser: anéis de azulejo no chão
    g.globalAlpha = 0.3; circulo(g, 0, 0, 1); g.fillStyle = IND; g.fill(); g.globalAlpha = 0.8; g.strokeStyle = c;
    for (const r of [0.96, 0.62, 0.3]) { g.lineWidth = 0.045; circulo(g, 0, 0, r); g.stroke(); } for (let i = 0; i < 12; i++) { const a = i * TAU / 12; losango(g, Math.cos(a) * 0.79, Math.sin(a) * 0.79, 0.07); g.fillStyle = i % 2 ? c : CREME; g.fill(); } g.globalAlpha = 1;
  },
};
export const PX = { vagalume: 18, fonte: 110 };
export const ZONAS = {
  geiser(fx, g, z, t, fim) {
    const ferve = Math.min(1, z.t / 0.35); fx.por(g, 'fonte', z.cor, z.x, z.y, z.r * (0.7 + 0.3 * ferve), t * 0.4, (0.45 + 0.35 * z.a) * fim);
    for (let i = 0; i < 4; i++) { const k = (t * 1.6 + i / 4) % 1, a = i * 2.4 + z.id; g.globalAlpha = 0.7 * (1 - k) * fim; g.strokeStyle = CREME; g.lineWidth = 1.6; circulo(g, z.x + Math.cos(a) * z.r * 0.35, z.y + Math.sin(a) * z.r * 0.3, 2 + 5 * k); g.stroke(); }
  },
  farol(fx, g, z, t, fim) { // facho vazado: duas bordas firmes e três faixas que somem para trás
    const R = z.a, r0 = 30, a = z.ang; g.fillStyle = z.cor;
    for (let i = 0; i < 3; i++) { const a1 = a - i * 0.13, a0 = a1 - 0.13; g.globalAlpha = (0.3 - 0.09 * i) * fim; g.beginPath(); g.arc(z.x, z.y, R, a0, a1); g.arc(z.x, z.y, r0, a1, a0, true); g.fill(); }
    const c = Math.cos(a), s = Math.sin(a); g.globalAlpha = 0.9 * fim; g.lineCap = 'round'; for (const [cor, w] of [[IND, 7], [z.cor, 4], [CREME, 1.5]]) { g.strokeStyle = cor; g.lineWidth = w; g.beginPath(); g.moveTo(z.x + c * r0, z.y + s * r0); g.lineTo(z.x + c * R, z.y + s * R); g.stroke(); }
    losango(g, z.x + c * R, z.y + s * R, 7); g.fillStyle = CREME; g.fill();
  },
};
export const EFEITOS = {
  geiser(fx, g, e, k, s, sai) { // colunas de água em leque, com base larga e ponta fina
    const h = e.r * 1.1 * Math.sin(Math.min(1, k * 1.25) * Math.PI); for (let i = -2; i <= 2; i++) { const x = e.x + i * e.r * 0.3, H = Math.max(2, h * (1 - Math.abs(i) * 0.24)), w = e.r * 0.11; g.globalAlpha = limitar(s * 1.5, 0, 0.85); poli(g, [x - w, e.y, x + i * 5, e.y - H, x + w, e.y, x, e.y + w * 0.7]); g.strokeStyle = IND; g.lineWidth = 2; g.stroke(); g.fillStyle = i % 2 ? CREME : e.cor; g.fill(); }
    g.globalAlpha = s; g.strokeStyle = e.cor; g.lineWidth = 3; circulo(g, e.x, e.y, e.r * (0.4 + 0.6 * sai)); g.stroke();
  },
};
