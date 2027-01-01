// Cosméticos da loja (dados em js/dados/cosmeticos.js): rastro do dash e aura no chão. Só aparência: nada aqui lê nem muda a run.
// A aura fica sob os pés, apagada o bastante para um aviso de golpe vencer por cima.
import { TAU, limitar } from '../util.js';
import { losango, circulo } from './formas.js';
import { desenharCacador } from './cacador.js';

const N = 30, V = new Float32Array(N * 4); let ult = 0, espera = 0; // rastro: x, y, vida, semente
const GLIFOS = ['M-5 -6L5 -6L0 7Z', 'M-5 6L-5 -6L5 0Z M5 6L5 -6', 'M0 -7L0 7M-5 -3L5 3M5 -3L-5 3', 'M-5 -6Q7 -6 5 1Q3 7 -5 5M-1 -1L1 1'].map((d) => new Path2D(d));
const grao = { // k = vida de 1 a 0, s = semente 0..1
  rastroBrasas(g, k, s, t) { const q = 1 - k, r = 2 + k * 5; g.translate(Math.sin(t * 5 + s * 30) * 5 * q, -q * (26 + s * 26)); g.globalAlpha = Math.min(1, k * 1.6); losango(g, 0, 0, r * 0.75, r * 1.25); g.fillStyle = s > 0.5 ? '#FF7A35' : '#FF9A4D'; g.fill(); losango(g, 0, 0, r * 0.34, r * 0.6); g.fillStyle = '#FFF0B8'; g.fill(); },
  rastroPetalas(g, k, s, t) { const q = 1 - k; g.translate(Math.sin(t * 2 + s * 20) * 14 * q, q * 16 - 6); g.rotate(s * TAU + t * (s > 0.5 ? 3 : -3)); g.scale(1, 0.45 + 0.55 * Math.abs(Math.cos(t * 4 + s * 9))); g.globalAlpha = Math.min(1, k * 1.8); g.beginPath(); g.moveTo(0, 7); g.quadraticCurveTo(-8, 0, -3, -7); g.lineTo(0, -4); g.lineTo(3, -7); g.quadraticCurveTo(8, 0, 0, 7); g.fillStyle = s > 0.6 ? '#FFD3E2' : '#FF9CC2'; g.fill(); g.strokeStyle = '#7A2A55'; g.lineWidth = 1.2; g.stroke(); },
  rastroRunas(g, k, s) { const q = 1 - k; g.translate(0, -10 - q * 12); const e = 0.9 + q * 0.5; g.scale(e, e); g.globalAlpha = Math.min(1, k * 1.5); const P = GLIFOS[Math.floor(s * 3.99)]; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#1B1150'; g.lineWidth = 4.6; g.stroke(P); g.strokeStyle = k > 0.75 ? '#FFFFFF' : '#9B8CFF'; g.lineWidth = 2.1; g.stroke(P); },
};
const DUR = { rastroBrasas: 0.75, rastroPetalas: 1, rastroRunas: 0.9 };
export function desenharRastro(g, id, p, dt, t, reduzido) {
  const f = grao[id]; if (!f) return;
  if (p.dashT > 0 && (espera -= dt) <= 0) { espera = id === 'rastroRunas' ? 0.04 : 0.018; ult = (ult + 1) % N; const i = ult * 4, s = (ult * 0.618 + t) % 1; V[i] = p.x + (id === 'rastroRunas' ? 0 : (s - 0.5) * 26); V[i + 1] = p.y + (id === 'rastroRunas' ? 0 : ((s * 7) % 1 - 0.5) * 26); V[i + 2] = reduzido && ult % 2 ? 0 : 1; V[i + 3] = s; }
  for (let i = 0; i < N * 4; i += 4) { const k = V[i + 2]; if (k <= 0) continue; V[i + 2] = k - dt / DUR[id]; g.save(); g.translate(V[i], V[i + 1]); f(g, k, V[i + 3], t); g.restore(); } g.globalAlpha = 1;
}
export const limparRastro = () => V.fill(0);

const ESTRELAS = [[-34, -8], [-16, -27], [8, -20], [33, -14], [25, 15], [2, 30], [-22, 20]], LINHAS = [0, 1, 2, 3, 4, 5, 6, 0, -1, 2, 5];
const auras = { // círculo de raio ~40 já achatado pela perspectiva
  auraConstelacao(g, t) { g.rotate(t * 0.35); g.strokeStyle = '#8FE3FF'; g.lineWidth = 1.5; g.globalAlpha = 0.5; g.beginPath(); let novo = true; for (const i of LINHAS) { if (i < 0) { novo = true; continue; } const [x, y] = ESTRELAS[i]; if (novo) g.moveTo(x, y); else g.lineTo(x, y); novo = false; } g.stroke(); for (let i = 0; i < ESTRELAS.length; i++) { const [x, y] = ESTRELAS[i], r = 4 + Math.sin(t * 3 + i * 2) * 1.3; g.globalAlpha = 0.85; losango(g, x, y, r, r * 1.3); g.fillStyle = i % 3 ? '#8FE3FF' : '#FFFFFF'; g.fill(); } },
  auraLotus(g, t) { const a = 0.82 + Math.sin(t * 1.3) * 0.16; for (let c = 0; c < 2; c++) { const R = (c ? 29 : 42) * a; for (let i = 0; i < 8; i++) { const q = (i + c * 0.5) * TAU / 8 + t * 0.12, x = Math.cos(q), y = Math.sin(q), l = R * 0.3; g.beginPath(); g.moveTo(x * 9, y * 9); g.quadraticCurveTo(x * R * 0.6 - y * l, y * R * 0.6 + x * l, x * R, y * R); g.quadraticCurveTo(x * R * 0.6 + y * l, y * R * 0.6 - x * l, x * 9, y * 9); g.globalAlpha = c ? 0.42 : 0.3; g.fillStyle = c ? '#FFE3A0' : '#FFC74A'; g.fill(); g.globalAlpha = 0.6; g.strokeStyle = '#FFC74A'; g.lineWidth = 1.3; g.stroke(); } } },
  auraEclipse(g, t) { g.globalAlpha = 0.5; circulo(g, 0, 0, 37); g.fillStyle = '#07030F'; g.fill(); g.globalAlpha = 0.8; g.strokeStyle = '#FF6B5E'; g.lineWidth = 2.4; g.stroke(); g.beginPath(); for (let i = 0; i < 18; i++) { const q = i * TAU / 18 + t * 0.4, l = 4 + (i % 3) * 2.5 + Math.sin(t * 7 + i * 2) * 2, d = 0.1; g.moveTo(Math.cos(q - d) * 38, Math.sin(q - d) * 38); g.lineTo(Math.cos(q + 0.12) * (39 + l), Math.sin(q + 0.12) * (39 + l)); g.lineTo(Math.cos(q + d) * 38, Math.sin(q + d) * 38); } g.fillStyle = '#FF9A4D'; g.globalAlpha = 0.7; g.fill(); },
};
export function desenharAura(g, id, x, y, t, k = 1) { const f = auras[id]; if (!f) return; g.save(); g.translate(x, y); g.scale(k, k * 0.55); f(g, t); g.restore(); g.globalAlpha = 1; }

// Prévia da loja. Aceita (g, id, tam, t) ou (canvas, id, t, deus), como js/ui/loja.js chama.
export function previaCosmetico(g, id, tam, t, deus = 'anansi') {
  if (g.getContext) { deus = typeof t === 'string' ? t : deus; t = tam; tam = g.width; g = g.getContext('2d'); }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, tam, tam); g.scale(tam / 100, tam / 100);
  if (auras[id]) { desenharAura(g, id, 50, 78, t, 1.02); desenharCacador(g, deus, 50, 84, 0.82, { t, olhar: 1 }); }
  else { // corre da esquerda para a direita e solta o rastro
    const f = grao[id], c = (t % 1.8) / 1.8, x = -14 + limitar(c * 2.4, 0, 1) * 92; for (let i = 0; i < 13; i++) { if (id === 'rastroRunas' && i % 2) continue; const gx = 2 + i * 6.3, nasce = (gx + 14) / 92 / 2.4, k = 1 - (c - nasce) * 1.8 / (DUR[id] * 1.35); if (k <= 0 || k > 1) continue; const s = (i * 0.618) % 1; g.save(); g.translate(gx, 60 + (id === 'rastroRunas' ? 0 : (s - 0.5) * 24)); g.scale(1.15, 1.15); f(g, k, s, t); g.restore(); }
    desenharCacador(g, deus, x, 84, 0.82, { t, olhar: 1, andar: 1, vx: 0.8, estica: c > 0.05 && c < 0.42 ? 1 : 0 });
  }
  g.restore(); g.globalAlpha = 1;
}
