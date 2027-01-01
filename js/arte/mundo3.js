// Rodada 3: perigos novos (canal, maré, lava, praga, névoa, nevasca), figuras dos eventos, adereços por área e o clima da tempestade.
// Ligado por efeitos.js (carimbos e zonas), nivel3.js (marcador) e render.js (camadas). O que atrapalha o caçador tem borda carmim e clara.
import { ARENA } from '../config.js';
import { TAU, limitar } from '../util.js';
import { desenharObstaculo } from './chefes_obstaculos.js';
import { criarTela, poli, losango, circulo, estrela } from './formas.js';

const T = '#120C2E', FUNDO = '#2A0410', CARMIM = '#FF4B4F', AZUL = '#06123F', AMARELO = '#FFF27A';
const { x0: X0, x1: X1, y0: Y0, y1: Y1 } = ARENA;
const f = (g, pts, cor, w = 0.1) => { poli(g, pts); g.strokeStyle = T; g.lineWidth = w; g.stroke(); g.fillStyle = cor; g.fill(); };
const c = (g, x, y, r, cor, w = 0.1) => { circulo(g, x, y, r); g.strokeStyle = T; g.lineWidth = w; g.stroke(); g.fillStyle = cor; g.fill(); };
const el = (g, x, y, rx, ry, cor, w = 0.1) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); if (w) { g.strokeStyle = T; g.lineWidth = w; g.stroke(); } g.fillStyle = cor; g.fill(); };
const flor = (g, x, y, r, n, cor, miolo) => { for (let i = 0; i < n; i++) { const a = i * TAU / n; c(g, x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.62, cor, 0.08); } c(g, x, y, r * 0.55, miolo, 0.06); };

// --- Carimbos: raio 1. Figuras de evento e adereços têm a base em y = 1 ----------------------
function mancha(g, d, n, irr, dentro) { // poça com a borda de perigo
  const P = new Path2D(); for (let i = 0; i < n * 4; i++) { const a = i * TAU / n / 4, r = 0.95 - irr * (1 + Math.sin(a * n * 0.5 + Math.sin(a * 2) * 1.5)) / 2; P.lineTo(Math.cos(a) * r, Math.sin(a) * r); } P.closePath();
  g.fillStyle = dentro; g.globalAlpha = 0.92; g.fill(P); g.globalAlpha = 1; g.strokeStyle = d ? AZUL : FUNDO; g.lineWidth = 0.11; g.stroke(P); if (d) g.setLineDash([0.18, 0.1]); g.strokeStyle = d ? AMARELO : CARMIM; g.lineWidth = 0.06; g.stroke(P); g.setLineDash([]);
}
export const CARIMBOS4 = {
  lava(g, cor) { mancha(g, cor[0] === 'd', 9, 0.13, '#B8281E'); for (const [q, k] of [[0.74, '#F2561F'], [0.5, '#FF9A2E'], [0.26, '#FFE27A']]) { g.beginPath(); for (let i = 0; i < 24; i++) { const a = i * TAU / 24, r = q * (1 + 0.14 * Math.sin(a * 4 + q * 11)); g.lineTo(Math.cos(a) * r + 0.05, Math.sin(a) * r - 0.03); } g.closePath(); g.fillStyle = k; g.fill(); } for (const [x, y, s] of [[-0.5, 0.3, 0.17], [0.52, -0.36, 0.15], [0.3, 0.54, 0.12], [-0.3, -0.58, 0.12]]) f(g, [x - s, y + s * 0.4, x - s * 0.3, y - s * 0.7, x + s, y - s * 0.2, x + s * 0.5, y + s * 0.7], '#4A2030', 0.03); },
  praga(g, cor) { mancha(g, cor[0] === 'd', 10, 0.1, '#33481A'); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.14 + i * 0.072, r = 0.09 + (i % 3) * 0.035; circulo(g, Math.cos(a) * q, Math.sin(a) * q, r); g.fillStyle = i % 2 ? '#A8D84F' : '#6F9A2E'; g.fill(); circulo(g, Math.cos(a) * q - r * 0.3, Math.sin(a) * q - r * 0.3, r * 0.3); g.fillStyle = '#F0FFC0'; g.fill(); } },
  mercador(g, cor) { // banca com toldo, potes e vendedor encapuzado
    f(g, [-1.15, 1, -1.15, -0.3, -0.95, -0.3, -0.95, 1], '#6E4028'); f(g, [0.95, 1, 0.95, -0.3, 1.15, -0.3, 1.15, 1], '#6E4028'); g.fillStyle = '#2A1C40'; g.fillRect(-0.95, -0.35, 1.9, 0.8);
    c(g, 0, 0.02, 0.24, '#1B1236'); f(g, [-0.36, 0.5, -0.28, -0.1, 0, -0.38, 0.28, -0.1, 0.36, 0.5], '#54469E'); el(g, 0, 0.02, 0.17, 0.2, '#120C2E', 0); circulo(g, -0.07, 0, 0.04); g.fillStyle = '#FFE27A'; g.fill(); circulo(g, 0.07, 0, 0.04); g.fill();
    for (const [x, k] of [[-0.7, '#3BB0A4'], [0.66, '#D8485A']]) { el(g, x, 0.26, 0.17, 0.2, k, 0.08); el(g, x, 0.06, 0.1, 0.05, '#F0DDAE', 0.06); }
    f(g, [-1.25, 0.42, 1.25, 0.42, 1.15, 0.68, -1.15, 0.68], '#B0713E'); f(g, [-1.1, 0.68, 1.1, 0.68, 1.1, 1, -1.1, 1], '#7A4A2E'); losango(g, 0, 0.83, 0.16, 0.13); g.fillStyle = cor; g.fill();
    for (let i = 0; i < 6; i++) { const x = -1.35 + i * 0.45, t0 = -1.02 + i * 0.34; f(g, [t0, -1.1, t0 + 0.34, -1.1, x + 0.45, -0.42, x, -0.42], i % 2 ? '#F5EFE0' : cor, 0.07); g.beginPath(); g.arc(x + 0.225, -0.42, 0.225, 0, Math.PI); g.stroke(); g.fill(); } f(g, [-1.05, -1.1, 1.05, -1.1, 0.95, -1.24, -0.95, -1.24], '#8A4F26', 0.08);
  },
  fonte(g, cor) { // taça dupla de pedra; a água viva é desenhada por cima
    f(g, [-0.5, 1, 0.5, 1, 0.34, 0.6, -0.34, 0.6], '#6E6799'); g.beginPath(); g.moveTo(-1.2, 0.18); g.quadraticCurveTo(-1, 0.76, 0, 0.78); g.quadraticCurveTo(1, 0.76, 1.2, 0.18); g.closePath(); g.strokeStyle = T; g.lineWidth = 0.1; g.stroke(); g.fillStyle = '#A9A3C8'; g.fill(); g.beginPath(); g.moveTo(0.1, 0.78); g.quadraticCurveTo(1, 0.76, 1.2, 0.18); g.lineTo(0.6, 0.18); g.closePath(); g.fillStyle = '#7A74A2'; g.fill();
    el(g, 0, 0.18, 1.2, 0.26, '#CFC8EE'); el(g, 0, 0.18, 1, 0.18, '#2A8FA8', 0.05); el(g, 0, 0.16, 0.7, 0.1, cor, 0); f(g, [-0.13, 0.16, 0.13, 0.16, 0.1, -0.4, -0.1, -0.4], '#A9A3C8', 0.08); el(g, 0, -0.42, 0.5, 0.13, '#CFC8EE', 0.08); el(g, 0, -0.43, 0.38, 0.08, cor, 0);
  },
  portal(g, cor) { // arco partido; o miolo gira à parte
    f(g, [-1, 1, 1, 1, 0.8, 0.74, -0.8, 0.74], '#3A2F78'); g.lineCap = 'butt'; for (const [w, k] of [[0.46, T], [0.3, '#54469E']]) { g.strokeStyle = k; g.lineWidth = w; g.beginPath(); g.ellipse(0, -0.2, 0.82, 1.02, 0, 0.9, 4.5); g.stroke(); g.beginPath(); g.ellipse(0, -0.2, 0.82, 1.02, 0, 4.75, 6.9); g.stroke(); } for (const a of [1.25, 2.5, 3.6, 5.3, 6.4]) { losango(g, Math.cos(a) * 0.82, -0.2 + Math.sin(a) * 1.02, 0.12, 0.15); g.fillStyle = cor; g.fill(); } f(g, [0.1, -1.5, 0.3, -1.62, 0.34, -1.38, 0.16, -1.34], '#54469E', 0.06);
  },
  portalMiolo(g, cor) { circulo(g, 0, 0, 1); g.fillStyle = '#1B0E3A'; g.fill(); g.lineCap = 'round'; for (let b = 0; b < 4; b++) { g.beginPath(); for (let i = 0; i <= 18; i++) { const k = i / 18, a = b * TAU / 4 + k * 3.8; g.lineTo(Math.cos(a) * k * 0.93, Math.sin(a) * k * 0.93); } g.strokeStyle = b % 2 ? '#FFFFFF' : cor; g.globalAlpha = b % 2 ? 0.55 : 0.95; g.lineWidth = b % 2 ? 0.06 : 0.17; g.stroke(); } g.globalAlpha = 1; circulo(g, 0, 0, 0.14); g.fillStyle = '#FFFFFF'; g.fill(); },
  // Adereços: um par ladeia o evento, no idioma da área.
  ad_akan(g) { for (const [x, a] of [[-0.35, -0.5], [0.35, 0.5], [0, 0]]) { g.save(); g.translate(x, 0.9); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-0.5, -0.8, 0, -1.7); g.quadraticCurveTo(0.5, -0.8, 0, 0); g.strokeStyle = T; g.lineWidth = 0.18; g.stroke(); g.fillStyle = a ? '#C98A26' : '#F2BE4A'; g.fill(); g.restore(); } },
  ad_xintoista(g) { f(g, [-0.5, 1, 0.5, 1, 0.3, 0.6, -0.3, 0.6], '#8E7A86'); f(g, [-0.18, 0.6, 0.18, 0.6, 0.18, 0, -0.18, 0], '#8E7A86'); f(g, [-0.5, 0, 0.5, 0, 0.45, -0.6, -0.45, -0.6], '#FFD98A'); f(g, [-0.85, -0.55, 0, -1.2, 0.85, -0.55], '#B8332E'); },
  ad_mexica(g) { for (const [x, y, k] of [[-0.45, 0.5, '#FF9A2A'], [0.45, 0.55, '#FF7A3D'], [0, -0.15, '#FFC74A']]) flor(g, x, y, 0.42, 8, k, '#B0562E'); },
  ad_nordica(g) { f(g, [-0.6, 1, -0.5, -0.9, 0.1, -1.3, 0.55, -0.8, 0.6, 1], '#5B74A6', 0.16); g.strokeStyle = '#8CF5E0'; g.lineWidth = 0.17; g.beginPath(); g.moveTo(0, 0.6); g.lineTo(0, -0.7); g.lineTo(0.3, -0.35); g.lineTo(0, 0); g.stroke(); },
  ad_brasileira(g) { for (const a of [-1, -0.5, 0, 0.5, 1]) { g.save(); g.translate(0, 0.95); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-0.34, -0.9, 0, -1.6 + Math.abs(a) * 0.3); g.quadraticCurveTo(0.34, -0.9, 0, 0); g.strokeStyle = T; g.lineWidth = 0.16; g.stroke(); g.fillStyle = a === 0 ? '#E0553A' : '#4FA868'; g.fill(); g.restore(); } },
  ad_grega(g) { f(g, [-0.6, 1, 0.6, 1, 0.6, 0.75, -0.6, 0.75], '#CFC7BE'); f(g, [-0.4, 0.75, 0.4, 0.75, 0.36, -0.7, -0.05, -0.95, -0.36, -0.6], '#CFC7BE'); g.strokeStyle = '#8580A0'; g.lineWidth = 0.12; g.beginPath(); for (const x of [-0.16, 0.1]) { g.moveTo(x, 0.7); g.lineTo(x, -0.55); } g.stroke(); },
  ad_egipcia(g) { for (const x of [-0.45, 0.45]) { g.strokeStyle = T; g.lineWidth = 0.3; g.beginPath(); g.moveTo(x * 0.6, 1); g.lineTo(x, -0.4); g.stroke(); g.strokeStyle = '#5E8A48'; g.lineWidth = 0.16; g.stroke(); f(g, [x - 0.1, -0.3, x - 0.42, -1, x, -1.2, x + 0.42, -1, x + 0.1, -0.3], '#7FB05A', 0.14); } },
  ad_hindu(g) { for (const a of [-1, 1, -0.5, 0.5, 0]) { g.save(); g.translate(0, 0.8); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-0.5, -0.7, 0, -1.25); g.quadraticCurveTo(0.5, -0.7, 0, 0); g.strokeStyle = T; g.lineWidth = 0.14; g.stroke(); g.fillStyle = a ? '#F28AB0' : '#FFD0E0'; g.fill(); g.restore(); } el(g, 0, 0.82, 0.8, 0.2, '#3F8A6A', 0.12); },
  ad_mesopotamica(g) { f(g, [-0.9, 1, -0.9, 0.4, -0.6, 0.4, -0.6, -0.2, -0.3, -0.2, -0.3, -0.8, 0.3, -0.8, 0.3, -0.2, 0.6, -0.2, 0.6, 0.4, 0.9, 0.4, 0.9, 1], '#2F62D0', 0.16); estrela(g, 0, 0.3, 0.45, 0.2, 8); g.fillStyle = '#F0C25A'; g.fill(); },
  ad_celta(g) { f(g, [-0.55, 1, -0.6, -0.9, -0.1, -1.35, 0.45, -1, 0.6, 1], '#8E9C92', 0.16); f(g, [-0.6, -0.8, -0.1, -1.35, 0.45, -1, 0.3, -0.75, 0, -0.9, -0.3, -0.6], '#6FA05A', 0.06); g.strokeStyle = '#CFFFA0'; g.lineWidth = 0.13; g.beginPath(); for (let i = 0; i <= 30; i++) { const k = i / 30, a = k * 11; g.lineTo(Math.cos(a) * 0.32 * k, 0.05 + Math.sin(a) * 0.32 * k); } g.stroke(); },
  ad_polinesia(g) { g.beginPath(); g.moveTo(0, 0.95); g.lineTo(-0.9, -0.3); g.quadraticCurveTo(0, -1.4, 0.9, -0.3); g.closePath(); g.strokeStyle = T; g.lineWidth = 0.18; g.stroke(); g.fillStyle = '#FFB0A0'; g.fill(); g.strokeStyle = '#D0705E'; g.lineWidth = 0.1; g.beginPath(); for (const x of [-0.5, -0.18, 0.18, 0.5]) { g.moveTo(0, 0.85); g.lineTo(x, -0.6); } g.stroke(); },
  ad_eslava(g) { g.beginPath(); g.moveTo(-1, 1); g.quadraticCurveTo(-0.8, 0.1, -0.1, 0.3); g.quadraticCurveTo(0.7, -0.1, 1, 1); g.closePath(); g.strokeStyle = T; g.lineWidth = 0.16; g.stroke(); g.fillStyle = '#F0F2FF'; g.fill(); g.strokeStyle = '#5A3A34'; g.lineWidth = 0.13; g.beginPath(); g.moveTo(0, 0.3); g.lineTo(0.1, -1); g.stroke(); for (const [x, y] of [[-0.25, -0.5], [0.35, -0.6], [0.05, -0.95], [0.3, -0.15]]) c(g, x, y, 0.24, '#E8404A', 0.12); },
};
export const PX4 = { lava: 60, praga: 60, mercador: 34, fonte: 34, portal: 34, portalMiolo: 30 }; for (const k in CARIMBOS4) if (k.startsWith('ad_')) PX4[k] = 13;
export const METADE4 = { lava: 1.02, praga: 1.02, portalMiolo: 1.02, mercador: 1.6, portal: 1.75, fonte: 1.35 };

// --- Zonas de perigo ------------------------------------------------------------------------
export const HOSTIS4 = ['canal', 'mare', 'lava', 'obstaculo'];
const divisa = (g, d, x, y, k) => { g.beginPath(); for (const q of [0, -14]) { g.moveTo(x + q - 10, y - 13); g.lineTo(x + q, y); g.lineTo(x + q - 10, y + 13); } g.globalAlpha = k; g.strokeStyle = d ? AZUL : FUNDO; g.lineWidth = 7.5; g.stroke(); g.strokeStyle = d ? AMARELO : '#FF8A7A'; g.lineWidth = 3.6; g.stroke(); };
function bordaMare(g, lado, n, t, amp) { // margem ondulada, do alto para a base (ou da esquerda para a direita)
  const a0 = lado === 2 ? X0 - 50 : Y0 - 4, a1 = lado === 2 ? X1 + 50 : Y1 + 10;
  for (let i = 0; i <= 30; i++) { const s = a0 + (a1 - a0) * i / 30, o = (Math.sin(s * 0.03 + t * 1.8) * 0.6 + Math.sin(s * 0.071 - t * 1.2) * 0.4) * amp, q = Math.max(0, n + o); if (lado === 0) g.lineTo(X0 + q, s); else if (lado === 1) g.lineTo(X1 - q, s); else g.lineTo(s, Y1 - q); }
}
function corpoMare(g, lado, n, t, amp) { g.beginPath(); if (lado === 0) { g.moveTo(-4, Y0); bordaMare(g, 0, n, t, amp); g.lineTo(-4, Y1 + 10); } else if (lado === 1) { g.moveTo(904, Y0); bordaMare(g, 1, n, t, amp); g.lineTo(904, Y1 + 10); } else { g.moveTo(X0 - 50, Y1 + 90); bordaMare(g, 2, n, t, amp); g.lineTo(X1 + 50, Y1 + 90); } g.closePath(); }
export const ZONAS4 = {
  canal(fx, g, z, t, fim) {
    const d = fx.daltonico, b = z.b, r = z.r, cheio = z.a >= 1, L = b * 2 * limitar(z.a, 0, 1); g.save(); g.translate(z.x, z.y); g.rotate(z.ang);
    g.globalAlpha = 0.85 * fim; g.fillStyle = '#0A1830'; g.fillRect(-b, -r, b * 2, r * 2); g.globalAlpha = (cheio ? 0.92 : 0.6) * fim; g.fillStyle = '#17508A'; g.fillRect(-b, -r, L, r * 2); g.fillStyle = '#2478B8'; g.fillRect(-b, -r * 0.62, L, r * 1.24);
    g.strokeStyle = '#A8E0FF'; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); const n = fx.reduzido ? 5 : 11, v = cheio ? 150 : 50; for (let i = 0; i < n; i++) { const x = -b + ((i * 97 + t * v * (0.8 + (i % 3) * 0.2)) % (b * 2)), y = (i * 0.618 % 1 - 0.5) * r * 1.5, l = 16 + (i % 3) * 9; if (x + l > -b + L) continue; g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 5, x + l, y); } g.globalAlpha = 0.75 * fim; g.stroke();
    const m = Math.max(2, Math.round(b / 62)); for (let i = 0; i < m; i++) { const q = ((i + 0.5) / m + (cheio ? t * 0.35 : 0)) % 1, x = -b + q * b * 2; if (x < -b + 24 || x > b - 8) continue; divisa(g, d, x, 0, (cheio ? 0.95 : 0.6) * fim * Math.min(1, (1 - q) * 7)); }
    g.globalAlpha = fim; for (const y of [-r, r]) { g.fillStyle = T; g.fillRect(-b - 4, y - 7, b * 2 + 8, 14); g.fillStyle = '#C99A3C'; g.fillRect(-b - 2, y - 5, b * 2 + 4, 10); g.fillStyle = '#7A5320'; for (let x = -b + 18; x < b; x += 24) g.fillRect(x, y - 5, 2.5, 10); }
    g.strokeStyle = d ? AMARELO : CARMIM; g.lineWidth = 3; if (!cheio || d) { g.setLineDash([14, 8]); g.lineDashOffset = -t * 30; } g.strokeRect(-b, -r + 6, b * 2, r * 2 - 12); g.setLineDash([]); g.restore(); g.globalAlpha = 1;
  },
  mare(fx, g, z, t, fim) {
    const d = fx.daltonico, n = z.r * (z.fase || 0), lado = z.b; g.save(); g.beginPath(); g.rect(0, Y0, ARENA.w, Y1 - Y0 + 60); g.clip();
    if (z.a < 1) { corpoMare(g, lado, z.r, t, 0); g.globalAlpha = 0.22; g.fillStyle = d ? '#0B2A8F' : '#C1272D'; g.fill(); corpoMare(g, lado, z.r * z.a, t, 3); g.globalAlpha = 0.3; g.fillStyle = d ? '#FFE23D' : CARMIM; g.fill(); }
    if (n > 2) { corpoMare(g, lado, n, t, 7); g.globalAlpha = 0.7 * fim; g.fillStyle = '#12607C'; g.fill(); corpoMare(g, lado, Math.max(0, n - 26), t + 1.4, 9); g.globalAlpha = 0.55 * fim; g.fillStyle = '#1F8FA8'; g.fill(); g.lineJoin = 'round'; g.globalAlpha = 0.95 * fim; for (const [w, k] of [[11, d ? AZUL : FUNDO], [7, d ? AMARELO : '#FF6B5E'], [3.4, '#F2FFFD']]) { g.beginPath(); bordaMare(g, lado, n, t, 7); g.strokeStyle = k; g.lineWidth = w; g.stroke(); } g.globalAlpha = 0.5 * fim; g.strokeStyle = '#D6FFFA'; g.lineWidth = 2.6; for (const q of [30, 64, 104]) { if (n < q + 12) continue; g.beginPath(); bordaMare(g, lado, n - q, t + q, 9); g.setLineDash([46, 34]); g.lineDashOffset = q * 3; g.stroke(); } g.setLineDash([]); }
    g.beginPath(); bordaMare(g, lado, z.r, 0, 0); g.globalAlpha = (z.a < 1 ? 1 : 0.55) * fim; g.setLineDash([16, 10]); g.lineDashOffset = -t * 26; g.strokeStyle = d ? AZUL : FUNDO; g.lineWidth = 6; g.stroke(); g.strokeStyle = d ? AMARELO : CARMIM; g.lineWidth = 3; g.stroke(); g.setLineDash([]); g.restore(); g.globalAlpha = 1; // até onde ela vai chegar
  },
  lava(fx, g, z, t, fim) {
    const cor = fx.daltonico ? 'dlava' : 'lava'; if (z.a < 1) { fx.por(g, 'lava', cor, z.x, z.y, Math.max(4, z.r * z.a * 0.9), 0.4, 0.3 + 0.35 * z.a); return; } // o círculo do telegraph avisa; a rocha racha no meio
    const q = z.r * (1 + Math.sin(t * 5 + z.id) * 0.02); g.globalAlpha = 0.25 * fim; g.fillStyle = '#FF8A2E'; circulo(g, z.x, z.y, q * 1.22); g.fill(); fx.por(g, 'lava', cor, z.x, z.y, q, 0, fim); if (fx.reduzido) return;
    for (let i = 0; i < 4; i++) { const k = (t * 0.9 + i / 4 + z.id * 0.13) % 1; fx.por(g, 'faisca', i % 2 ? '#FFD45A' : '#FF7A35', z.x + Math.sin(i * 2.3 + z.id) * z.r * 0.55, z.y - k * 40, 5 * (1 - k) + 1, 0, 0.95 * fim); }
  },
  obstaculo(fx, g, z, t) { desenharObstaculo(fx, g, z, t); g.globalAlpha = 1; },
  nevoa() {}, // só carrega o tempo
};

// --- Clima: tudo no chão, antes dos avisos e das criaturas, para nunca esconder perigo -------------
let telaNevoa = null, telaBafo = null;
const CLARO = 150, CHEIO = 290; // dentro de CLARO a criatura aparece inteira; depois de CHEIO, só o contorno
export const veuEm = (nevoa, d) => nevoa * limitar((d - CLARO) / (CHEIO - CLARO), 0, 1);
export function desenharNevoa(g, forca, px, py, x0, y0, w, h, t, reduzido) {
  if (!telaNevoa) { telaNevoa = criarTela(256, 256); let q = telaNevoa.getContext('2d'), gr = q.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(9,18,17,0)'); gr.addColorStop(0.38, 'rgba(9,18,17,0)'); gr.addColorStop(0.9, 'rgba(9,18,17,.84)'); gr.addColorStop(1, 'rgba(9,18,17,.86)'); q.fillStyle = gr; q.fillRect(0, 0, 256, 256); telaBafo = criarTela(128, 48); q = telaBafo.getContext('2d'); q.scale(1, 0.375); gr = q.createRadialGradient(64, 64, 2, 64, 64, 64); gr.addColorStop(0, 'rgba(196,222,206,.5)'); gr.addColorStop(1, 'rgba(196,222,206,0)'); q.fillStyle = gr; q.fillRect(0, 0, 128, 128); }
  // clareira em volta do caçador; o resto da tela é cor chapada, bem mais barata
  const R = 335, ax = Math.round(px - R), ay = Math.round(py - R), bx = ax + R * 2, by = ay + R * 2, fx = x0 + w, fy = y0 + h; g.globalAlpha = forca; g.fillStyle = 'rgba(9,18,17,.86)';
  if (ay > y0) g.fillRect(x0, y0, w, ay - y0); if (by < fy) g.fillRect(x0, by, w, fy - by); if (ax > x0) g.fillRect(x0, ay, ax - x0, R * 2); if (bx < fx) g.fillRect(bx, ay, fx - bx, R * 2); g.drawImage(telaNevoa, ax, ay, R * 2, R * 2); const n = reduzido ? 2 : 4;
  for (let i = 0; i < n; i++) { const L = w + 500, x = x0 - 250 + (((i * 233.7 + t * (14 + (i % 4) * 7) - x0 * 0.5) % L) + L) % L, H = h + 160, y = y0 - 80 + (((i * 151.3 - y0) % H) + H) % H + Math.sin(t * 0.5 + i) * 12, l = 380 + (i % 3) * 110; if (x + l / 2 < x0 || x - l / 2 > x0 + w || y + 44 < y0 || y - 44 > y0 + h) continue; g.globalAlpha = forca * 0.42 * (0.35 + 0.65 * limitar((Math.hypot(x - px, (y - py) * 1.3) - 90) / 220, 0, 1)); g.drawImage(telaBafo, x - l / 2, y - 44, l, 88); } g.globalAlpha = 1;
}
export function desenharNevasca(fx, g, N, x0, y0, w, h, t) { // aviso: divisas carmins no rumo do vento; rajada: riscos de neve
  const sopra = N.forca > 0.02, k = sopra ? N.forca : N.a; if (k <= 0.02) return; const c = Math.cos(N.ang), s = Math.sin(N.ang), d = fx.daltonico, D = Math.max(w, h) * 1.25, mx = x0 + w / 2, my = y0 + h / 2, vel = sopra ? 760 : 160, n = fx.reduzido ? 14 : sopra ? 46 : 16;
  g.lineCap = 'round'; if (sopra) { g.globalAlpha = 0.1 * k; g.fillStyle = '#DCE6FF'; g.fillRect(x0, y0, w, h); } g.strokeStyle = '#F3F6FF'; g.globalAlpha = (sopra ? 0.55 : 0.35) * k; g.lineWidth = 2.8; g.beginPath(); for (let i = 0; i < n; i++) { const u = (i * 311.7 + t * vel * (0.8 + (i % 5) * 0.1)) % D - D / 2, v = ((i * 0.618) % 1 - 0.5) * D, l = (sopra ? 46 : 14) + (i % 4) * 14, x = mx + c * u - s * v, y = my + s * u + c * v, o = Math.sin(t * 4 + i) * 5; g.moveTo(x - c * l, y - s * l); g.quadraticCurveTo(x - c * l * 0.5 - s * o, y - s * l * 0.5 + c * o, x, y); } g.stroke();
  for (let i = 0; i < 20; i++) { const fila = Math.floor(i / 5), u = ((i % 5 + (fila % 2) * 0.5) * D / 5 + t * (sopra ? 260 : 60)) % D - D / 2, v = (fila - 1.5) * D * 0.19; g.save(); g.translate(mx + c * u - s * v, my + s * u + c * v); g.rotate(N.ang); divisa(g, d, 0, 0, k * 0.85); g.restore(); } g.globalAlpha = 1;
}
const TINTAS = { eclipse: ['#2A0A3E', 0.42], ventania: ['#0E3A5E', 0.34], bruma: ['#8A5A12', 0.3] };
export function desenharTempestade(fx, g, modo, k, x0, y0, w, h, t) { // tinta leve do piso, com um gesto próprio de cada modo
  const q = TINTAS[modo]; if (!q || k < 0.02) return; g.globalAlpha = q[1] * k; g.fillStyle = q[0]; g.fillRect(x0, y0, w, h); const n = fx.reduzido ? 8 : 22;
  if (modo === 'eclipse') { const x = x0 + w / 2, y = y0 + h * 0.42, r = w * 0.3; g.globalAlpha = 0.34 * k; g.strokeStyle = '#FF9A5E'; g.lineWidth = 5; circulo(g, x, y, r + Math.sin(t * 1.4) * 4); g.stroke(); g.lineWidth = 2.4; g.beginPath(); for (let i = 0; i < 24; i++) { const a = i * TAU / 24 + t * 0.06, l = 16 + (i % 3) * 13 + Math.sin(t * 2 + i) * 5; g.moveTo(x + Math.cos(a) * (r + 12), y + Math.sin(a) * (r + 12)); g.lineTo(x + Math.cos(a) * (r + 12 + l), y + Math.sin(a) * (r + 12 + l)); } g.stroke(); g.globalAlpha = 0.28 * k; g.fillStyle = '#08041A'; circulo(g, x, y, r - 4); g.fill(); }
  else if (modo === 'ventania') { g.strokeStyle = '#BFEBFF'; g.lineWidth = 2.2; g.lineCap = 'round'; g.globalAlpha = 0.42 * k; g.beginPath(); for (let i = 0; i < n; i++) { const L = w + 300, x = x0 - 150 + (i * 173 + t * (380 + (i % 4) * 90)) % L, y = y0 + (i * 0.618 % 1) * h, l = 50 + (i % 3) * 30; g.moveTo(x - l, y + 9); g.quadraticCurveTo(x - l * 0.4, y - 3, x, y); if (i % 5 === 0) g.arc(x, y - 8, 8, Math.PI / 2, -Math.PI, true); } g.stroke(); }
  else { g.fillStyle = '#FFE08A'; for (let i = 0; i < n; i++) { const H = h + 60, y = y0 + h + 30 - (i * 97 + t * (18 + (i % 4) * 8)) % H, x = x0 + (i * 0.618 % 1) * w + Math.sin(t + i) * 18; g.globalAlpha = k * (0.3 + 0.3 * Math.sin(t * 3 + i * 2)); losango(g, x, y, 3 + (i % 3), 4.5 + (i % 3)); g.fill(); } }
  g.globalAlpha = 1;
}
