// Perigos do cenário e dos chefes, marcador de evento e magias do nível 3. Ligado por efeitos.js e render.js. Regra: o que fere ou atrapalha o caçador tem borda carmim e clara (no modo daltônico, azul e amarela tracejada).
import { TAU, limitar } from '../util.js';
import { poli, losango, circulo, estrela } from './formas.js';

const OSSO = '#F0E2BC', OSSO_S = '#B99A68', FUNDO = '#2A0410', CARMIM = '#E3323A', CLARO = '#FFD9CF', AZUL = '#06123F', AMARELO = '#FFF27A';

// --- Carimbos (mesma convenção de efeitos.js: raio 1, cor c) -------------------------
const tom = (c, k) => { const n = parseInt(c.slice(-6), 16); return `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.min(255, Math.round(v * k))).join()})`; };
function borda(g, c, n, irr, dentro, reto = false) { // mancha irregular com a borda de perigo
  const d = c[0] === 'd', P = new Path2D(), m = reto ? n : n * 4; for (let i = 0; i < m; i++) { const a = i * TAU / m, r = reto ? 0.95 - irr * ((i * 3) % 4) / 3 : 0.95 - irr * (1 + Math.sin(a * n * 0.5 + Math.sin(a * 2) * 1.5)) / 2; P.lineTo(Math.cos(a) * r, Math.sin(a) * r); } P.closePath();
  g.globalAlpha = 0.88; g.fillStyle = dentro; g.fill(P); g.globalAlpha = 1; g.strokeStyle = d ? AZUL : FUNDO; g.lineWidth = 0.1; g.stroke(P); if (d) g.setLineDash([0.16, 0.09]); g.strokeStyle = d ? AMARELO : CARMIM; g.lineWidth = 0.055; g.stroke(P); g.setLineDash([]); g.save(); g.scale(0.94, 0.94); g.strokeStyle = CLARO; g.lineWidth = 0.014; g.globalAlpha = 0.8; g.stroke(P); g.restore(); g.globalAlpha = 1;
}
export const CARIMBOS3 = {
  espinho(g, c) { poli(g, [1.5, 0, 0.2, -0.62, -0.5, -0.95, -0.4, -0.35, -1.45, -0.5, -0.95, 0, -1.45, 0.5, -0.4, 0.35, -0.5, 0.95, 0.2, 0.62], '#3A0B33'); poli(g, [1.22, 0, 0.1, -0.42, -0.3, -0.62, -0.28, -0.2, -1.05, -0.26, -0.75, 0, -1.05, 0.26, -0.28, 0.2, -0.3, 0.62, 0.1, 0.42], c); poli(g, [1, 0, -0.1, -0.14, -0.5, 0, -0.1, 0.14], '#FFFFFF'); },
  estilhaco(g, c) { poli(g, [1.35, 0, 0.1, -0.8, -1.2, -0.25, -0.9, 0.55, 0.2, 0.8], '#10214F'); poli(g, [1.05, 0, 0.05, -0.55, -0.9, -0.15, -0.68, 0.36, 0.15, 0.55], c); poli(g, [0.85, 0, 0.05, -0.38, -0.6, -0.08], '#FFFFFF'); },
  fogoFatuo(g, c) { // persegue: chama com contorno carmim, ponta para trás
    for (const [k, cor] of [[1.3, '#2A0410'], [1.12, '#FF4B4F'], [0.86, c], [0.46, '#FFFFFF']]) { g.fillStyle = cor; g.beginPath(); g.moveTo(0.98 * k, 0); g.bezierCurveTo(0.98 * k, 0.95 * k, -0.35 * k, 0.98 * k, -1.12 * k, 0.28 * k); g.quadraticCurveTo(-0.62 * k, 0.1 * k, -1.14 * k, -0.34 * k); g.bezierCurveTo(-0.3 * k, -0.98 * k, 0.98 * k, -0.95 * k, 0.98 * k, 0); g.fill(); }
  },
  bomba(g, c) { circulo(g, 0, 0, 1.3); g.fillStyle = '#2A0410'; g.fill(); circulo(g, 0, 0, 1.12); g.fillStyle = '#FF4B4F'; g.fill(); circulo(g, 0, 0, 0.84); g.fillStyle = c; g.fill(); estrela(g, 0, 0, 0.7, 0.28, 4); g.fillStyle = '#FFFFFF'; g.fill(); },
  rocha(g, c) { g.globalAlpha = 0.5; poli(g, [-0.8, 0.3, 1.5, -1.45, 0.3, 0.85], c); g.globalAlpha = 1; poli(g, [-0.9, 0.1, -0.5, -0.6, 0.3, -0.75, 0.75, -0.1, 0.5, 0.65, -0.3, 0.85], '#2E1020'); poli(g, [-0.9, 0.1, -0.3, 0.85, 0.5, 0.65, 0, 0.1], c); poli(g, [-0.55, 0.3, -0.2, 0.6, 0.15, 0.5, -0.1, 0.25], '#FFF0B8'); },
  cruz(g, c) { poli(g, [-0.34, -1, 0.34, -1, 0.34, -0.34, 1, -0.34, 1, 0.34, 0.34, 0.34, 0.34, 1, -0.34, 1, -0.34, 0.34, -1, 0.34, -1, -0.34, -0.34, -0.34], '#0A3B24'); poli(g, [-0.2, -0.84, 0.2, -0.84, 0.2, -0.2, 0.84, -0.2, 0.84, 0.2, 0.2, 0.2, 0.2, 0.84, -0.2, 0.84, -0.2, 0.2, -0.84, 0.2, -0.84, -0.2, -0.2, -0.2], c); },
  // Perigos do chão: raio 1, cor 'd' + cor = modo daltônico.
  poca(g, c) { borda(g, c, 11, 0.07, tom(c, 0.34)); for (const [x, y, r, k] of [[-0.3, -0.25, 0.3, 0.55], [0.36, 0.22, 0.24, 0.55], [-0.12, 0.44, 0.17, 0.7], [0.32, -0.42, 0.13, 0.7]]) { g.beginPath(); g.ellipse(x, y, r, r * 0.45, 0, 0, TAU); g.strokeStyle = tom(c, k); g.lineWidth = 0.045; g.stroke(); } g.beginPath(); g.ellipse(-0.36, -0.52, 0.2, 0.06, -0.3, 0, TAU); g.fillStyle = tom(c, 1.15); g.fill(); },
  geloLiso(g, c) { borda(g, c, 7, 0.1, '#3E6FA8', true); g.globalAlpha = 0.9; poli(g, [-0.7, 0.1, 0.1, -0.72, 0.34, -0.6, -0.56, 0.32], '#8FC4F0'); poli(g, [-0.3, 0.52, 0.6, -0.36, 0.68, -0.22, -0.16, 0.62], '#8FC4F0'); poli(g, [0.2, 0.62, 0.62, 0.2, 0.68, 0.28, 0.3, 0.68], '#D6F0FF'); g.globalAlpha = 1; g.strokeStyle = '#EAF8FF'; g.lineWidth = 0.022; g.beginPath(); g.moveTo(-0.5, -0.5); g.lineTo(-0.2, -0.16); g.lineTo(-0.28, 0.12); g.moveTo(-0.2, -0.16); g.lineTo(0.16, -0.1); g.lineTo(0.3, 0.2); g.stroke(); },
  areiaMovedica(g, c) { borda(g, c, 13, 0.05, '#5A3F1E'); for (const [q, k] of [[0.78, '#7A5A2E'], [0.56, '#5E4220'], [0.35, '#3E2A14'], [0.16, '#1E1209']]) { g.beginPath(); for (let i = 0; i < 26; i++) { const a = i * TAU / 26, r = q * (1 + 0.07 * Math.sin(a * 5 + q * 9)); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fillStyle = k; g.fill(); } g.strokeStyle = '#E0BC78'; g.lineWidth = 0.035; g.lineCap = 'round'; for (let b = 0; b < 3; b++) { g.beginPath(); for (let i = 0; i <= 16; i++) { const k = i / 16, a = b * TAU / 3 + k * 2.7; g.lineTo(Math.cos(a) * (0.2 + k * 0.6), Math.sin(a) * (0.2 + k * 0.6)); } g.stroke(); } },
  brasaChao(g, c) { borda(g, c, 9, 0.12, '#5A1410'); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.12 + i * 0.075; poli(g, [Math.cos(a) * q - 0.15, Math.sin(a) * q + 0.05, Math.cos(a) * q, Math.sin(a) * q - 0.15, Math.cos(a) * q + 0.16, Math.sin(a) * q + 0.02, Math.cos(a) * q, Math.sin(a) * q + 0.14], i % 3 ? '#FF7A2E' : '#FFD27A'); } },
  // Marcadores de evento: base em y=1
  altar(g, c) {
    poli(g, [-1.25, 1, 1.25, 1, 1.1, 0.72, -1.1, 0.72], '#3A2F78'); poli(g, [-0.9, 0.72, 0.9, 0.72, 0.68, -0.1, -0.68, -0.1], '#54469E'); poli(g, [0, 0.72, 0.9, 0.72, 0.68, -0.1, 0, -0.1], '#33286E'); poli(g, [-0.95, -0.1, 0.95, -0.1, 0.8, -0.36, -0.8, -0.36], '#E8B84B');
    losango(g, 0, 0.3, 0.3, 0.36); g.fillStyle = c; g.fill(); losango(g, 0, 0.3, 0.13, 0.16); g.fillStyle = '#FFFFFF'; g.fill(); poli(g, [-0.34, -0.36, -0.42, -0.72, -0.1, -0.86, 0, -1.4, 0.24, -0.9, 0.42, -0.66, 0.34, -0.36], c); poli(g, [-0.16, -0.36, -0.18, -0.6, 0.02, -0.96, 0.2, -0.58, 0.16, -0.36], '#FFFFFF');
  },
  bau(g, c) {
    poli(g, [-1.15, 0.95, 1.15, 0.95, 1.15, 0, -1.15, 0], '#7A4526'); poli(g, [0.1, 0.95, 1.15, 0.95, 1.15, 0, 0.1, 0], '#4C2916'); poli(g, [-1.15, 0, 1.15, 0, 0.95, -0.72, -0.95, -0.72], '#96582F'); poli(g, [0.1, 0, 1.15, 0, 0.95, -0.72, 0.1, -0.72], '#643719');
    g.fillStyle = '#E8B84B'; g.fillRect(-1.2, -0.09, 2.4, 0.18); for (const x of [-0.85, 0.65]) { g.fillRect(x, -0.72, 0.2, 1.67); } g.fillRect(-1.2, 0.85, 2.4, 0.13); losango(g, 0, 0.08, 0.34, 0.42); g.fill(); losango(g, 0, 0.08, 0.17, 0.22); g.fillStyle = c; g.fill();
  },
  bauAberto(g) { poli(g, [-0.95, -0.2, 0.95, -0.2, 0.8, -1.05, -0.8, -1.05], '#4C2916'); g.strokeStyle = '#E8B84B'; g.lineWidth = 0.11; g.stroke(); poli(g, [-1, 0, 1, 0, 0.8, -0.24, -0.8, -0.24], '#1A0C10'); poli(g, [-1.15, 0.95, 1.15, 0.95, 1.15, 0, -1.15, 0], '#7A4526'); poli(g, [0.1, 0.95, 1.15, 0.95, 1.15, 0, 0.1, 0], '#4C2916'); g.fillStyle = '#E8B84B'; g.fillRect(-1.2, -0.05, 2.4, 0.15); g.fillRect(-1.2, 0.85, 2.4, 0.13); },
  desafio(g, c) { // estela com crânio chifrudo
    poli(g, [-1, 1, 1, 1, 0.84, 0.72, -0.84, 0.72], '#3A2F78'); poli(g, [-0.66, 0.72, 0.66, 0.72, 0.56, -0.7, 0, -1.1, -0.56, -0.7], '#54469E'); poli(g, [0, 0.72, 0.66, 0.72, 0.56, -0.7, 0, -1.1], '#33286E'); g.strokeStyle = '#E8B84B'; g.lineWidth = 0.08; g.beginPath(); g.moveTo(-0.66, 0.72); g.lineTo(-0.56, -0.7); g.lineTo(0, -1.1); g.lineTo(0.56, -0.7); g.lineTo(0.66, 0.72); g.stroke();
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 0.26, -0.3); g.quadraticCurveTo(s * 1.05, -0.3, s * 1.1, -1.05); g.quadraticCurveTo(s * 0.72, -0.62, s * 0.2, -0.58); g.closePath(); g.fillStyle = s < 0 ? OSSO : OSSO_S; g.fill(); }
    poli(g, [-0.38, -0.56, 0.38, -0.56, 0.3, 0.02, 0.15, 0.34, -0.15, 0.34, -0.3, 0.02], OSSO); poli(g, [0, -0.56, 0.38, -0.56, 0.3, 0.02, 0.15, 0.34, 0, 0.34], OSSO_S); poli(g, [-0.3, -0.28, -0.05, -0.14, -0.1, 0.04, -0.27, -0.06], c); poli(g, [0.3, -0.28, 0.05, -0.14, 0.1, 0.04, 0.27, -0.06], c);
  },
};
export const PX3 = { altar: 30, bau: 30, bauAberto: 30, desafio: 34, rocha: 46, cruz: 10, poca: 76, geloLiso: 130, areiaMovedica: 105, brasaChao: 36 };

// --- Zonas ------------------------------------------------------------------------------
const aviso = (fx, g, x, y, r, k, t) => { // mesma língua dos telegraphs: enche até valer
  const d = fx.daltonico; circulo(g, x, y, r); g.globalAlpha = 0.26; g.fillStyle = d ? '#0B2A8F' : '#C1272D'; g.fill(); circulo(g, x, y, r * k); g.globalAlpha = 0.34; g.fillStyle = d ? '#FFE23D' : '#FF4B4F'; g.fill(); circulo(g, x, y, r); g.globalAlpha = 1; g.strokeStyle = d ? AZUL : FUNDO; g.lineWidth = 6; g.stroke(); g.setLineDash([14, 8]); g.lineDashOffset = -t * 30; g.strokeStyle = d ? AMARELO : '#FF4B4F'; g.lineWidth = 3; g.stroke(); g.setLineDash([]);
};
const chao = (nome) => (fx, g, z, t, fim) => { // mancha no piso: primeiro o aviso, depois a marca
  if (z.a < 1) { aviso(fx, g, z.x, z.y, z.r, z.a, t); fx.por(g, nome, fx.daltonico ? 'd' + z.cor : z.cor, z.x, z.y, z.r, 0, 0.35 * z.a); return; }
  fx.por(g, nome, fx.daltonico ? 'd' + z.cor : z.cor, z.x, z.y, z.r, nome === 'areiaMovedica' ? -t * 0.5 : 0, 0.95 * fim);
};
export const HOSTIS = new Set(['poca', 'geloLiso', 'areiaMovedica', 'ventania', 'mandala', 'brasaInimiga']); // sempre por cima das zonas do jogador
export const ZONAS3 = {
  poca: chao('poca'), geloLiso: chao('geloLiso'), areiaMovedica: chao('areiaMovedica'),
  brasaInimiga(fx, g, z, t, fim) {
    if (z.b === 1) { // praga do Sacerdote de Nergal: já nasce acesa
      fx.por(g, 'praga', fx.daltonico ? 'dpraga' : 'praga', z.x, z.y, z.r, z.id, 0.95 * fim); if (!fx.reduzido) for (let i = 0; i < 3; i++) { const k = (t * 0.7 + i / 3 + z.id * 0.17) % 1; fx.por(g, 'faisca', '#C8F57A', z.x + Math.sin(i * 2.3 + z.id + t) * z.r * 0.5, z.y - k * 26, 3.4 * (1 - k) + 1, 0, 0.9 * fim); } return;
    }
    chao('brasaChao')(fx, g, z, t, fim); if (z.a < 1 || fx.reduzido) return; for (let i = 0; i < 3; i++) { const k = (t * 1.1 + i / 3 + z.id * 0.17) % 1; fx.por(g, 'faisca', i ? '#FF8A3D' : '#FFD27A', z.x + Math.sin(i * 2.3 + z.id) * z.r * 0.5, z.y - k * 30, 4 * (1 - k) + 1, 0, 0.9 * fim); } },
  mandala(fx, g, z, t, fim) { // anel: só a faixa entre r-b e r fere; o meio é abrigo
    const d = fx.daltonico, on = z.fase || z.a >= 1, m = z.r - z.b / 2, cor = d ? '#FFE23D' : '#FF4B4F'; g.lineCap = 'butt';
    circulo(g, z.x, z.y, m); g.globalAlpha = (on ? 0.8 : 0.34) * fim; g.strokeStyle = d ? '#0B2A8F' : on ? '#FF6B4A' : '#C1272D'; g.lineWidth = z.b; g.stroke();
    if (!on) { g.beginPath(); g.arc(z.x, z.y, m, -Math.PI / 2, -Math.PI / 2 + TAU * z.a); g.globalAlpha = 0.5; g.strokeStyle = cor; g.stroke(); }
    for (const q of [z.r, z.r - z.b]) { circulo(g, z.x, z.y, q); g.globalAlpha = fim; g.strokeStyle = d ? AZUL : FUNDO; g.lineWidth = 6; g.stroke(); g.strokeStyle = cor; g.lineWidth = 3; g.stroke(); }
    const n = 16; g.fillStyle = on ? '#FFF3CF' : '#FFC74A'; g.globalAlpha = (on ? 1 : 0.55 + 0.35 * z.a) * fim; g.beginPath(); for (let i = 0; i < n; i++) { const a = i * TAU / n + t * 0.4, c = Math.cos(a), s = Math.sin(a), r0 = z.r - z.b + 5, r1 = z.r - 5, w = z.b * 0.26; g.moveTo(z.x + c * r0, z.y + s * r0); g.quadraticCurveTo(z.x + c * m - s * w, z.y + s * m + c * w, z.x + c * r1, z.y + s * r1); g.quadraticCurveTo(z.x + c * m + s * w, z.y + s * m - c * w, z.x + c * r0, z.y + s * r0); } g.fill(); g.globalAlpha = 1;
  },
  ventania(fx, g, z, t) { // riscos que correm com o vento e divisas carmins apontando o empurrão
    const k = z.a < 1 ? z.a * 0.6 : limitar((z.dur - z.t) * 2, 0, 1), c = Math.cos(z.ang), s = Math.sin(z.ang), d = fx.daltonico, n = fx.reduzido ? 12 : 30, D = 1500, vel = z.a < 1 ? 220 : 620;
    g.save(); g.beginPath(); g.rect(50, 190, 800, 1120); g.clip(); g.lineCap = 'round'; g.lineWidth = 2.6; g.strokeStyle = '#FFF0E0'; g.globalAlpha = 0.5 * k; g.beginPath();
    for (let i = 0; i < n; i++) { const u = (i * 311.7 + t * vel * (0.8 + (i % 5) * 0.1)) % D - D / 2, v = (i * 0.618 % 1 - 0.5) * 1400, L = 60 + (i % 4) * 26, x = z.x + c * u - s * v, y = z.y + s * u + c * v, o = Math.sin(t * 3 + i) * 8; g.moveTo(x - c * L, y - s * L); g.quadraticCurveTo(x - c * L * 0.5 - s * o, y - s * L * 0.5 + c * o, x, y); } g.stroke();
    for (let i = 0; i < 20; i++) { const u = ((i % 4) * 330 + t * vel * 0.4) % 1320 - 660, v = (Math.floor(i / 4) - 2) * 250, x = z.x + c * u - s * v, y = z.y + s * u + c * v; g.globalAlpha = k * 0.85; g.beginPath(); for (const q of [0, -15]) { g.moveTo(x + c * (q - 11) - s * 15, y + s * (q - 11) + c * 15); g.lineTo(x + c * q, y + s * q); g.lineTo(x + c * (q - 11) + s * 15, y + s * (q - 11) - c * 15); } g.strokeStyle = d ? AZUL : FUNDO; g.lineWidth = 8; g.stroke(); g.strokeStyle = d ? AMARELO : '#FF6B5E'; g.lineWidth = 4; g.stroke(); }
    g.restore(); g.globalAlpha = 1;
  },
  marca(fx, g, z, t) { // mira do próprio jogador: traço fino claro, sem preenchimento nem carmim
    const k = limitar(z.t / z.dur, 0, 1); g.strokeStyle = '#FFE9B0'; g.globalAlpha = 0.75; g.lineWidth = 2; g.setLineDash([9, 8]); g.lineDashOffset = -t * 40; circulo(g, z.x, z.y, z.r); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#0B0820'; g.globalAlpha = 0.16 + 0.2 * k; circulo(g, z.x, z.y, z.r * (0.25 + 0.5 * k)); g.fill(); g.globalAlpha = 0.9; g.lineWidth = 2.5; g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * TAU / 4, c = Math.cos(a), s = Math.sin(a), q = z.r * (1 - 0.35 * k); g.moveTo(z.x + c * q, z.y + s * q); g.lineTo(z.x + c * (q - 12), z.y + s * (q - 12)); } g.stroke(); g.globalAlpha = 1;
  },
};
// Onda do Sino: anel de perigo com um vão. Desenhada junto dos telegraphs. z.a = espessura, vão = z.ang ± z.b
export function desenharOndas(g, Z, t, daltonico) {
  for (let i = 0; i < Z.n; i++) {
    const z = Z.itens[i]; if (!z.vivo || z.tipo !== 'onda') continue;
    const a0 = z.ang + z.b, a1 = z.ang - z.b + TAU, al = (z.fase ? 0.4 : 1) * limitar((z.dur - z.t) / 0.4, 0, 1), cor = daltonico ? '#FFE23D' : '#E3323A', fundo = daltonico ? '#06123F' : '#2A0410';
    g.lineCap = 'butt'; g.globalAlpha = al * 0.95; g.beginPath(); g.arc(z.x, z.y, z.r, a0, a1); g.strokeStyle = fundo; g.lineWidth = z.a + 5; g.stroke(); g.globalAlpha = al; g.strokeStyle = cor; g.lineWidth = z.a - 2; if (daltonico) g.setLineDash([20, 10]); g.stroke(); g.setLineDash([]); g.strokeStyle = '#FFD9CF'; g.lineWidth = 3; g.stroke();
    g.beginPath(); g.arc(z.x, z.y, z.r, z.ang - z.b, z.ang + z.b); g.strokeStyle = '#8FFFF0'; g.globalAlpha = al * 0.6; g.lineWidth = 3; g.setLineDash([5, 9]); g.lineDashOffset = -t * 30; g.stroke(); g.setLineDash([]); g.globalAlpha = al;
    for (const a of [a0, a1]) { losango(g, z.x + Math.cos(a) * z.r, z.y + Math.sin(a) * z.r, z.a * 0.85); g.fillStyle = fundo; g.fill(); losango(g, z.x + Math.cos(a) * z.r, z.y + Math.sin(a) * z.r, z.a * 0.58); g.fillStyle = '#FFE3A0'; g.fill(); }
  }
  g.globalAlpha = 1;
}
// Coisas no ar, por cima das criaturas: pedra do Meteoro e feixe do Dreno.
export function desenharAltos3(fx, g, Z, t) {
  for (let i = 0; i < Z.n; i++) {
    const z = Z.itens[i]; if (!z.vivo) continue;
    if (z.tipo === 'marca') { const k = 1 - (z.dur - z.t) / 0.3; if (k > 0) fx.por(g, 'rocha', z.cor, z.x + (1 - k) * 190, z.y - (1 - k) * 340, Math.min(44, z.r * 0.5), 0, 0.95); }
    else if (z.tipo === 'feixe') {
      const dx = z.a - z.x, dy = z.b - z.y, d = Math.hypot(dx, dy); if (d < 2) continue; const nx = -dy / d, ny = dx / d, n = Math.max(4, Math.round(d / 16)), L = Math.max(5, z.r || 7);
      for (let v = 0; v < 3; v++) { g.beginPath(); for (let q = 0; q <= n; q++) { const k = q / n, o = Math.sin(k * 9 - t * 14 + (v === 1 ? Math.PI : 0)) * L * 0.8 * Math.sin(k * Math.PI) * (v === 2 ? 0 : 1); g.lineTo(z.x + dx * k + nx * o, z.y + dy * k + ny * o); } g.strokeStyle = v === 2 ? '#FFE0E6' : z.cor; g.globalAlpha = v === 2 ? 0.9 : 0.75; g.lineWidth = v === 2 ? 1.8 : L * 0.55; g.stroke(); }
      for (let q = 0; q < 3; q++) { const k = 1 - (t * 1.3 + q / 3) % 1; fx.por(g, 'faisca', '#FFD3DA', z.x + dx * k, z.y + dy * k, 4, 0, 0.95); } fx.por(g, 'clarao', z.cor, z.a, z.b, 9, t * 5, 0.9); // a vida corre até o caçador
    }
  }
  g.globalAlpha = 1;
}
// --- Efeitos: (fx, g, e, k 0..1, s vida restante, sai) ------------------------------------
export const EFEITOS3 = {
  pilar(fx, g, e, k, s, sai) { // coluna que desce no círculo marcado: chapada, com borda carmim no chão
    const d = fx.daltonico, r = e.r * (1 - 0.45 * k * k), al = Math.min(1, s * 1.6), B = (q, cor, a) => { g.globalAlpha = a * al; g.fillStyle = cor; g.beginPath(); g.moveTo(e.x - r * q, e.y - 1200); g.lineTo(e.x + r * q, e.y - 1200); g.lineTo(e.x + r * q, e.y); g.ellipse(e.x, e.y, r * q, r * q * 0.42, 0, 0, Math.PI); g.closePath(); g.fill(); };
    B(0.98, d ? AZUL : FUNDO, 0.3); B(0.86, e.cor, 0.3); B(0.56, e.cor, 0.5); B(0.22, '#FFFFFF', 0.75);
    circulo(g, e.x, e.y, e.r * (0.92 + 0.1 * sai)); g.globalAlpha = al; g.strokeStyle = d ? AZUL : FUNDO; g.lineWidth = 7; g.stroke(); g.strokeStyle = d ? AMARELO : '#FF6B5E'; g.lineWidth = 3.5; g.stroke(); g.globalAlpha = 1;
  },
  golpeLinha(fx, g, e, k, s) { // corte em linha: a faixa inteira acende e afina
    const dx = e.x2 - e.x, dy = e.y2 - e.y, L = Math.hypot(dx, dy) || 1, h = e.r * (1 - 0.55 * k), d = fx.daltonico; g.save(); g.translate(e.x, e.y); g.rotate(Math.atan2(dy, dx)); g.globalAlpha = Math.min(1, s * 1.5);
    poli(g, [0, -h, L - h, -h, L, 0, L - h, h, 0, h], d ? AZUL : FUNDO); poli(g, [0, -h * 0.84, L - h, -h * 0.84, L - 6, 0, L - h, h * 0.84, 0, h * 0.84], d ? '#FFE23D' : '#FF4B4F'); poli(g, [0, -h * 0.5, L - h * 1.4, -h * 0.5, L - 12, 0, L - h * 1.4, h * 0.5, 0, h * 0.5], e.cor); poli(g, [0, -h * 0.2, L - h * 2, 0, 0, h * 0.2], '#FFFFFF'); g.restore(); g.globalAlpha = 1;
  },
  cura(fx, g, e, k, s, sai) { circulo(g, e.x, e.y, Math.max(1, e.r * sai)); g.fillStyle = e.cor; g.globalAlpha = 0.12 * s; g.fill(); g.strokeStyle = e.cor; g.globalAlpha = 0.85 * s; g.lineWidth = 3; g.setLineDash([12, 8]); g.stroke(); g.setLineDash([]); for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + e.semente, q = e.r * (0.35 + 0.4 * (i % 3) / 2); fx.por(g, 'cruz', e.cor, e.x + Math.cos(a) * q, e.y + Math.sin(a) * q - sai * 34, 9, 0, Math.min(1, s * 1.6)); } },
  meteoro(fx, g, e, k, s, sai) {
    fx.por(g, 'estouro', e.cor, e.x, e.y, Math.max(2, e.r * (0.4 + 0.6 * sai)), e.semente, 0.7 * s); g.strokeStyle = '#FFE0A8'; g.globalAlpha = 0.9 * s; g.lineWidth = 5 * s + 0.5; circulo(g, e.x, e.y, Math.max(1, e.r * sai)); g.stroke();
    for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + e.semente, q = e.r * (0.3 + sai * 0.9); fx.por(g, 'estilhaco', e.cor, e.x + Math.cos(a) * q, e.y + Math.sin(a) * q - Math.sin(k * Math.PI) * 30, 8 * s + 1, a + k * 6, s); }
  },
};

// --- Marcador de evento ---------------------------------------------------------------------
const COR_EV = { altar: '#B79CFF', mercador: '#E8B84B', fonte: '#7BE38B', desafio: '#FF6B5E', tempestade: '#8FE3FF', chuva: '#FFC74A', portal: '#FF8AD8' };
const FIGURA = { altar: 'altar', desafio: 'desafio', mercador: 'mercador', fonte: 'fonte', portal: 'portal' }; // tempestade, chuva e mensageiro não têm lugar no chão
const SEGUNDOS = Array.from({ length: 61 }, (_, i) => i + ' s'), ADORNO = {}; // textos prontos: nada de montar string por quadro
// area = id da área: cor do tapete e o par de adereços que ladeia a figura.
export function desenharEvento(fx, g, ev, t, area, corArea) {
  const fig = FIGURA[ev.tipo]; if (!fig || ev.estado === 'aviso') return;
  const c = COR_EV[ev.tipo], feito = ev.estado === 'feito', ativo = ev.estado === 'ativo', { x, y, r } = ev;
  circulo(g, x, y, r); g.fillStyle = '#0B0820'; g.globalAlpha = 0.5; g.fill(); if (corArea) { g.globalAlpha = feito ? 0.12 : 0.3; g.fillStyle = corArea; estrela(g, x, y + 4, r * 0.86, r * 0.62, 12); g.fill(); }
  circulo(g, x, y, r); g.strokeStyle = feito ? '#6E6799' : c; g.globalAlpha = feito ? 0.5 : ativo ? 0.55 + Math.sin(t * 8) * 0.3 : 0.8; g.lineWidth = 2.5; if (!feito) g.setLineDash([10, 6]); g.lineDashOffset = -t * 12; g.stroke(); g.setLineDash([]);
  if (!feito) { const k = (t * 0.6) % 1; circulo(g, x, y, r + k * 20); g.globalAlpha = (1 - k) * 0.5; g.lineWidth = 2; g.stroke(); }
  const al = feito ? 0.55 : 1, ad = ADORNO[area] ||= 'ad_' + area;
  if (ev.tipo === 'portal' && area === 'celta') { for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + i * TAU / 9; fx.por(g, ad, '', x + Math.cos(a) * 50, y + Math.sin(a) * 36 - 6, 12, 0, al); } } // círculo de pedras
  else if (fx.tem(ad)) for (const l of [-1, 1]) fx.por(g, ad, '', x + l * 37, y + 10, 12, 0, al);
  const by = y - 8 - (feito || ev.tipo === 'mercador' || ev.tipo === 'fonte' ? 0 : Math.sin(t * 2.4) * 1.5);
  if (ev.tipo === 'portal' && !feito) { g.save(); g.translate(x, by - 5); g.scale(0.78, 1); fx.por(g, 'portalMiolo', c, 0, 0, 23 + Math.sin(t * 9) * (ativo ? 2.2 : 0.9), -t * (ativo ? 4 : 1.8)); g.restore(); }
  fx.por(g, fig, feito ? '#4A4178' : c, x, by, 24, 0, al);
  if (ev.tipo === 'fonte' && !feito) { g.strokeStyle = '#D6FFF0'; g.lineWidth = 2.4; g.lineCap = 'round'; g.globalAlpha = 0.9; g.beginPath(); for (let i = 0; i < 4; i++) { const l = i % 2 ? 1 : -1, d = 7 + (i >> 1) * 7, o = Math.sin(t * 9 + i) * 1.2; g.moveTo(x, by - 11); g.quadraticCurveTo(x + l * d * 0.7, by - 30 - o, x + l * d, by + 3); } g.stroke(); for (let i = 0; i < 3; i++) { const k = (t * 0.8 + i / 3) % 1; fx.por(g, 'faisca', '#BFFFD8', x + Math.sin(i * 2.6) * 20, by - 8 - k * 26, 3 * (1 - k) + 0.8, 0, 1 - k); } }
  if (ev.tipo === 'altar' && !feito) { g.globalAlpha = 1; for (const l of [-1, 1]) { const h = 7 + Math.sin(t * 11 + l) * 1.6; poli(g, [x + l * 21 - 2.6, by - 7, x + l * 21, by - 7 - h, x + l * 21 + 2.6, by - 7], '#FFE27A'); g.fillStyle = '#F5EFE0'; g.fillRect(x + l * 21 - 2, by - 7, 4, 9); } }
  if (ev.estado === 'espera' && ev.progresso > 0.01) { g.globalAlpha = 1; g.beginPath(); g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * ev.progresso); g.strokeStyle = '#0B0820'; g.lineWidth = 10; g.stroke(); g.strokeStyle = '#FFE3A0'; g.lineWidth = 6; g.stroke(); }
  if (ativo && ev.resta > 0) { g.globalAlpha = 0.95; g.font = '700 17px Palatino,"Noto Serif",Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeStyle = '#0B0820'; g.lineWidth = 4; g.lineJoin = 'round'; const n = SEGUNDOS[Math.min(60, Math.ceil(ev.resta))]; g.strokeText(n, x, y + r + 13); g.fillStyle = '#FFE3A0'; g.fillText(n, x, y + r + 13); }
  g.globalAlpha = 1;
}
// Rótulo só de perto, por cima das criaturas.
export function rotularEvento(g, ev, p) {
  if (!FIGURA[ev.tipo] || ev.estado === 'aviso') return; const feito = ev.estado === 'feito', ativo = ev.estado === 'ativo', { x, y } = ev;
  const d = Math.hypot(p.x - x, p.y - y);
  if (!feito && d < 190) {
    g.globalAlpha = Math.min(1, (190 - d) / 50); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = '#0B0820'; g.lineWidth = 5; const lx = limitar(x, 128, 772);
    for (const [txt, fy, f, cor] of [[ev.nome, y - 74, '700 19px Palatino,"Noto Serif",Georgia,serif', '#FFE3A0'], [ativo ? ev.frase : 'Fique no círculo', y - 54, '600 14px system-ui,sans-serif', '#F5EFE0']]) { g.font = f; g.strokeText(txt, lx, fy); g.fillStyle = cor; g.fillText(txt, lx, fy); }
  }
  g.globalAlpha = 1;
}
// Indicação na borda, pequena, só enquanto o evento espera e está fora da vista.
export function indicarEvento(fx, g, ev, x0, y0, x1, y1, t) {
  if (ev.estado !== 'espera' || (ev.x > x0 && ev.x < x1 && ev.y > y0 && ev.y < y1)) return;
  const x = limitar(ev.x, x0 + 24, x1 - 24), y = limitar(ev.y, y0 + 20, y1 - 24), a = Math.atan2(ev.y - y, ev.x - x); g.globalAlpha = 0.72 + Math.sin(t * 3) * 0.12;
  poli(g, [x + Math.cos(a) * 27, y + Math.sin(a) * 27, x + Math.cos(a + 0.5) * 17, y + Math.sin(a + 0.5) * 17, x + Math.cos(a - 0.5) * 17, y + Math.sin(a - 0.5) * 17], COR_EV[ev.tipo]); circulo(g, x, y, 17); g.fillStyle = '#141033'; g.fill(); g.strokeStyle = COR_EV[ev.tipo]; g.lineWidth = 2; g.stroke(); fx.por(g, ev.tipo, COR_EV[ev.tipo], x, y, 8.5, 0, 0.95); g.globalAlpha = 1;
}
