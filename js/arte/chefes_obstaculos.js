// Obstáculos que os chefes erguem: um por área, na ordem de ORDEM_AREAS. Carimbo único por variante; por quadro só drawImage e o aviso no chão.
import { TAU, limitar } from '../util.js';
import { OSSO, OSSO_S, OURO, OURO_S, Pincel, TINTA } from './criaturas_base.js';
import { criarTela } from './formas.js';

const CX = [-48, -84, 48, 24], MARGEM = 6; // caixa de desenho; a base (área que bloqueia, raio 30) fica em torno da origem
const ARTES = [
  // akan: toco de sumaúma com raízes
  (p) => { p.f('M-40 14Q-22 6 -20 -20L-22 -52L-8 -46L2 -60L12 -48L24 -54L20 -18Q24 6 42 12L24 20L10 12L0 22L-12 12L-26 20Z', '#8A5A34', '#55331E', 9); p.l('M-8 -36Q-12 -12 -16 6M6 -42Q4 -14 8 6M15 -34L15 -8', '#55331E', 3.5); p.o(-22, -34, 9, 6, '#7FA83C', '#4A6E2A', -0.6); p.o(19, -20, 8, 6, '#7FA83C', '#4A6E2A', 0.6); p.l('M-14 -20l6 4l6 -4', OURO, 3); },
  // xintoísta: lanterna de pedra
  (p) => { p.q([-26, 8, 26, 8, 30, 20, -30, 20], '#8E8AA0', '#575270', 4); p.q([-10, 8, -8, -22, 8, -22, 10, 8], '#B0ACC0', '#6A6584', 4); p.q([-22, -22, 22, -22, 18, -30, -18, -30], '#8E8AA0', '#575270', 3); p.q([-15, -30, 15, -30, 15, -50, -15, -50], '#B0ACC0', '#6A6584', 4); p.q([-8, -33, 8, -33, 8, -47, -8, -47], '#FFC24D'); p.f('M-34 -46Q-20 -54 -10 -68L10 -68Q20 -54 34 -46L26 -42L-26 -42Z', '#8E8AA0', '#575270', 5); p.o(0, -72, 6, 7, '#B0ACC0', '#6A6584'); },
  // mexica: bloco lavrado
  (p) => { p.q([-34, 18, -34, -30, -26, -30, -26, -46, -14, -46, -14, -58, 14, -58, 14, -46, 26, -46, 26, -30, 34, -30, 34, 18], '#2F8F86', '#17545C', 9); p.l('M-22 8l0 -22l16 0l0 12l-8 0M22 8l0 -22l-16 0l0 12l8 0', '#9AF5E4', 4.5); p.o(0, -36, 9, 9, '#D8372F', '#8A1B2C'); p.q([-34, 10, 34, 10, 38, 20, -38, 20], '#E8D9A0', '#A8804E', 3); },
  // nórdica: bloco de gelo
  (p) => { p.q([-36, 18, -40, -8, -28, -40, -16, -34, -6, -74, 8, -44, 20, -58, 32, -18, 38, 18], '#9FE0FF', '#4E8FD0', 11); p.l('M-26 -22L-28 4M-6 -52L-10 -12M8 -32L10 2M22 -38L24 -8', '#FFFFFF', 4); p.l('M-16 -34L-14 6M8 -44L2 4', '#4E8FD0', 3); },
  // brasileira: tronco em brasa
  (p) => { p.f('M-32 18L-24 -10L-28 -44L-12 -36L-6 -66L6 -42L20 -52L20 -8L34 18Z', '#5A3A34', '#2E1A24', 9); p.l('M-16 -24L-8 -8L-16 8M4 -36L8 -14L2 6M14 -30L16 -4', '#FF8A2B', 4.5); p.l('M-8 -8L2 -12', '#FFD04A', 3); p.o(-2, 14, 30, 7, '#7E2A1A', null); p.l('M-22 14l8 0M-4 16l10 0M14 13l8 0', '#FFB347', 4); },
  // grega: tambor de coluna
  (p) => { p.q([-34, 6, 34, 6, 36, 20, -36, 20], '#E9DFCB', '#A99C88', 4); p.q([-26, 6, -24, -52, -12, -46, -4, -58, 6, -44, 16, -54, 24, -44, 26, 6], '#F5EFE0', '#B5A68E', 10); p.l('M-14 -36L-15 2M-4 -44L-4 2M7 -36L7 2M17 -40L17 2', '#A99C88', 4); p.l('M-32 12l0 4l8 0l0 -4l8 0l0 4l8 0l0 -4l8 0l0 4l8 0l0 -4l8 0l0 4', '#A58A52', 2.5); },
  // egípcia: obelisco partido
  (p) => { p.q([-34, 8, 34, 8, 38, 20, -38, 20], '#C79A52', '#7E5A2A', 4); p.q([-22, 8, -18, -56, -6, -62, 4, -76, 12, -58, 18, -50, 22, 8], '#E6C27A', '#9A6E34', 10); p.l('M-8 -44l14 0M-10 -14q10 -12 20 0q-10 10 -20 0', '#2E3A8F', 4); p.o(0, -14, 3, 3, '#2E3A8F'); p.l('M-10 -32l6 6l6 -6l6 6M-10 0l20 0', '#1FA396', 4); },
  // hindu: pilar de lótus
  (p) => { p.o(0, 12, 34, 10, '#4E2A66', '#2E1644'); p.q([-16, 10, -12, -26, 12, -26, 16, 10], '#C98A4A', '#7E4A2E', 6); p.l('M-13 -6L13 -6M-14 4L14 4', OURO, 4); for (const [x, q] of [[-20, -0.9], [20, 0.9], [-11, -0.45], [11, 0.45], [0, 0]]) p.em(x * 0.5, -24, q, 1, () => p.f('M-11 4Q-14 -22 0 -40Q14 -22 11 4Z', '#F07FB0', '#A83A78', 5)); p.o(0, -24, 20, 6, OURO, OURO_S); },
  // mesopotâmica: muralha de tijolo esmaltado
  (p) => { p.q([-38, 18, -38, -50, -26, -50, -26, -62, -13, -62, -13, -50, 0, -50, 0, -62, 13, -62, 13, -50, 26, -50, 26, -62, 38, -62, 38, 18], '#2F66C8', '#173A86', 9); p.l('M-36 -36L36 -36M-36 -20L36 -20M-36 -4L36 -4M-18 -50L-18 -36M8 -50L8 -36M-6 -36L-6 -20M20 -36L20 -20M-20 -20L-20 -4M6 -20L6 -4', '#173A86', 3); p.q([-38, 2, 38, 2, 38, 12, -38, 12], OURO, OURO_S, 3); for (const x of [-24, 0, 24]) { p.o(x, -28, 6, 6, OURO, OURO_S); p.o(x, -28, 2.4, 2.4, '#F5EFE0'); } },
  // celta: pedra erguida com espiral
  (p) => { p.f('M-30 18Q-34 -30 -20 -62Q-6 -80 12 -70Q30 -50 30 18Z', '#8C98A4', '#505C70', 11); const g = p.g; g.strokeStyle = '#B8F58A'; g.lineWidth = 4; g.beginPath(); for (let i = 0; i < 34; i++) { const a = i * 0.42, r = 2 + i * 0.46; g.lineTo(Math.cos(a) * r, -34 + Math.sin(a) * r); } g.stroke(); p.l('M-16 -4l8 0M0 -4l8 0M14 -4l6 0', '#505C70', 3.5); p.f('M-36 20Q-30 6 -18 12Q-4 2 10 12Q26 4 38 20Z', '#5E8F4A', '#37603A', 4); },
  // polinésia: colunas de basalto
  (p) => { for (const [x, h, w] of [[-26, 34, 12], [26, 44, 12], [-9, 66, 13], [11, 54, 12]]) { p.q([x - w, 18, x - w, -h, x - w * 0.4, -h - 7, x + w * 0.5, -h - 6, x + w, -h + 1, x + w, 18], '#5A4C74', '#2C2448', 5); p.l(`M${x - w * 0.4} ${-h - 4}L${x - w * 0.3} ${-h + 8}`, '#9A88C0', 3); } p.l('M-16 -30L-8 -16L-14 -2L-4 10M14 -26L20 -10L14 6', '#FF7A3A', 4.5); p.o(0, 17, 32, 6, '#C9382A', null); p.l('M-20 17l10 0M0 18l12 0', '#FFD24A', 3.5); },
  // eslava: cerca com lanterna de caveira
  (p) => { for (const x of [-30, -14, 14, 30]) p.q([x - 7, 18, x - 7, -34, x, -46, x + 7, -34, x + 7, 18], '#9A6238', '#5A3424', 4); p.q([-40, -20, 40, -24, 40, -14, -40, -10], '#C98A52', '#7E5230', 3); p.q([-40, 2, 40, -2, 40, 8, -40, 12], '#C98A52', '#7E5230', 3); p.q([-5, 18, -5, -44, 5, -44, 5, 18], '#7A4A2E', '#43261C', 3); p.f('M-15 -58Q-16 -78 0 -78Q16 -78 15 -58L9 -52L8 -42L-8 -42L-9 -52Z', OSSO, OSSO_S, 5); p.o(-6, -60, 4.4, 5, '#7BFFB0'); p.o(6, -60, 4.4, 5, '#7BFFB0'); p.q([-2, -53, 2, -53, 0, -49], TINTA); p.f('M-40 20Q-26 8 -14 15Q0 6 14 14Q28 8 40 20Z', '#F0F6FF', '#A9BEE0', 4); },
];
const RIM = ['#F0B93A', '#FFC9D6', '#5FF0DC', '#CFF2FF', '#FFB067', '#F5EFE0', '#FFE0A0', '#FF9AC8', '#9CC0FF', '#B8F58A', '#FF9A6A', '#CFE0FF'];
const cache = []; let escala = 0;
function carimbo(i, esc) {
  if (esc !== escala) { cache.length = 0; escala = esc; } let s = cache[i]; if (s) return s;
  const k = Math.min(3, esc * 1.1), W = CX[2] - CX[0] + MARGEM * 2, H = CX[3] - CX[1] + MARGEM * 2, nova = () => criarTela(W * k, H * k), a = nova(), g = a.getContext('2d'); g.scale(k, k); g.translate(MARGEM - CX[0], MARGEM - CX[1]); ARTES[i](new Pincel(g, 2));
  const b = nova(), h = b.getContext('2d'); h.drawImage(a, 0, 0); h.globalCompositeOperation = 'source-in'; h.fillStyle = RIM[i]; h.fillRect(0, 0, b.width, b.height); s = nova(); const q = s.getContext('2d'); for (let n = 0; n < 12; n++) q.drawImage(b, Math.cos(n * TAU / 12) * 1.7 * k, Math.sin(n * TAU / 12) * 1.7 * k); q.drawImage(a, 0, 0); return (cache[i] = s);
}
export function desenharObstaculo(fx, g, z, t) {
  const v = limitar(z.b | 0, 0, 11), x = z.x, y = z.y, r = z.r;
  if (z.a < 1) { // aviso: círculo carmim que se enche, com lascas apontando para cima
    const d = fx?.daltonico, c = d ? '#FFE23D' : '#FF4B4F'; g.globalAlpha = 0.2 + 0.25 * z.a; g.fillStyle = c; g.beginPath(); g.arc(x, y, r * (0.3 + 0.7 * z.a), 0, TAU); g.fill(); g.globalAlpha = 1; g.strokeStyle = d ? '#06123F' : '#2A0410'; g.lineWidth = 6; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); g.strokeStyle = c; g.lineWidth = 3; g.stroke();
    g.fillStyle = RIM[v]; g.beginPath(); for (let i = 0; i < 5; i++) { const q = (t * 1.6 + i * 0.2) % 1, X = x + Math.cos(i * 2.4) * r * 0.6, Y = y + Math.sin(i * 2.4) * r * 0.5 - q * 26, s = 5 * (1 - q); g.moveTo(X, Y - s * 1.4); g.lineTo(X + s, Y); g.lineTo(X, Y + s); g.lineTo(X - s, Y); } g.fill(); return;
  }
  const s = carimbo(v, fx?.esc || 1.5), k = r / 30, W = (CX[2] - CX[0] + MARGEM * 2) * k, H = (CX[3] - CX[1] + MARGEM * 2) * k, fim = limitar((z.dur - z.t) / 0.5, 0, 1), sobe = fim, treme = fim < 1 ? Math.sin(t * 60) * 2 : 0;
  g.globalAlpha = 0.5; g.fillStyle = '#04020F'; g.beginPath(); g.ellipse(x, y + 10 * k, r * 1.35, r * 0.5, 0, 0, TAU); g.fill(); g.globalAlpha = 1;
  const h = Math.max(0.02, sobe); g.drawImage(s, 0, 0, s.width, Math.max(1, s.height * h), x + (CX[0] - MARGEM) * k + treme, y + (CX[3] + MARGEM) * k - H * h, W, H * h);
}
