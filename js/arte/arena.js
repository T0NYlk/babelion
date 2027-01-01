// Cenário: a arena inteira é desenhada uma única vez por paleta; por quadro só copiamos a fatia visível.
import { ARENA, ESCADA } from '../config.js';
import { criarRng } from '../util.js';
import { criarTela, poli, losango, circulo, mandala, faixa } from './formas.js';

export const TOPO = 220, BASE = 210; // margens além da arena: o topo dá espaço para o HUD; a base some no escuro
export const FOLGA_BASE = 215;      // quanto a câmera pode descer além da arena, para o polegar não cobrir o caçador

// Cada bioma é só uma paleta. j.andar.bioma escolhe; padrão = salao.
export const PALETAS_ARENA = {
  salao: { vazio: '#0B0820', piso: ['#1B1740', '#1E1A47', '#18143A', '#221D4E'], junta: '#100C2A', luz: '91,70,229', parede: '#191341', paredeClara: '#2A2163', paredeEscura: '#0E0A28', ouro: '#B98F3A', ouroVivo: '#E8B84B', vitral: ['#3E28A0', '#17706F', '#5B2EE5', '#1E5C7A'], chama: '#2EC4B6', chamaClara: '#C9FFF4' },
  jardim: { vazio: '#061A20', piso: ['#123A46', '#14414C', '#10343F', '#184954'], junta: '#08222A', luz: '46,196,182', parede: '#0E3038', paredeClara: '#1B5560', paredeEscura: '#071C22', ouro: '#B98F3A', ouroVivo: '#E8B84B', vitral: ['#1C8F86', '#2A5FA8', '#2EC4B6', '#5B2EE5'], chama: '#7BE38B', chamaClara: '#EAFFD8' },
  forja: { vazio: '#16060E', piso: ['#3A1830', '#401B33', '#34152B', '#481F38'], junta: '#1D0A19', luz: '193,39,45', parede: '#2E1023', paredeClara: '#551D36', paredeEscura: '#1A0814', ouro: '#C08A35', ouroVivo: '#F0B048', vitral: ['#7A1F34', '#A4512A', '#5A2468', '#C1272D'], chama: '#FF7A3D', chamaClara: '#FFE3A0' },
  observatorio: { vazio: '#0A0B1E', piso: ['#2A2548', '#2F294E', '#262142', '#353056'], junta: '#15122C', luz: '232,184,75', parede: '#241D3C', paredeClara: '#453861', paredeEscura: '#120E24', ouro: '#D0A143', ouroVivo: '#FFD476', vitral: ['#8A6A24', '#2C4B94', '#C79A3B', '#4B2FA8'], chama: '#FFC74A', chamaClara: '#FFF6DC' },
};

const CX = 450, CY = 752; // centro da mandala
// y = boca do braseiro
export const BRASEIROS = [[318, 150], [582, 150], [27, 470], [873, 470], [27, 1010], [873, 1010]];

function lajes(g, pal, rng) {
  g.fillStyle = pal.junta; g.fillRect(0, ARENA.y0 - 20, ARENA.w, ARENA.y1 - ARENA.y0 + 40);
  let y = ARENA.y0 - 14; let linha = 0;
  while (y < ARENA.y1 + 10) {
    const h = 56 + rng() * 26; let x = 20 - (linha % 2) * 45 - rng() * 30;
    while (x < ARENA.w - 20) {
      const w = 74 + rng() * 74, q = () => (rng() - 0.5) * 7, t = pal.piso[Math.floor(rng() * pal.piso.length)];
      const p = [x + 2 + q(), y + 2 + q(), x + w - 2 + q(), y + 2 + q(), x + w - 2 + q(), y + h - 2 + q(), x + 2 + q(), y + h - 2 + q()];
      poli(g, p, t);
      g.beginPath(); g.moveTo(p[6], p[7]); g.lineTo(p[0], p[1]); g.lineTo(p[2], p[3]); g.strokeStyle = 'rgba(255,255,255,.045)'; g.lineWidth = 2; g.stroke();
      if (rng() < 0.16) { const a = x + w * rng(), b = y + 4; g.beginPath(); g.moveTo(a, b); g.lineTo(a + q() * 2, b + h * 0.35); g.lineTo(a + q() * 3, b + h * 0.6); g.strokeStyle = pal.junta; g.lineWidth = 1.6; g.stroke(); }
      if (rng() < 0.1) { poli(g, [x + w - 2, y + h - 2, x + w - 20 * rng() - 8, y + h - 2, x + w - 2, y + h - 18 * rng() - 8], pal.junta); }
      x += w;
    }
    y += h; linha++;
  }
}

function estandarte(g, x, y, pal) { // tapeçaria pendurada
  g.fillStyle = pal.ouro; g.fillRect(x - 33, y - 5, 66, 5);
  poli(g, [x - 27, y, x + 27, y, x + 27, y + 92, x, y + 112, x - 27, y + 92], pal.ouro);
  poli(g, [x - 23, y, x + 23, y, x + 23, y + 89, x, y + 106, x - 23, y + 89], pal.vitral[0]);
  poli(g, [x, y, x + 23, y, x + 23, y + 89, x, y + 106], pal.paredeClara);
  g.strokeStyle = pal.ouroVivo; g.lineWidth = 2;
  for (let i = 0; i < 3; i++) { losango(g, x, y + 24 + i * 26, 14 - (i % 2) * 5); g.stroke(); losango(g, x, y + 24 + i * 26, 5); g.fillStyle = pal.ouroVivo; g.fill(); }
}
function braseiro(g, x, y, pal) {
  poli(g, [x - 16, y, x + 16, y, x + 10, y + 13, x + 7, y + 30, x - 7, y + 30, x - 10, y + 13], pal.ouro);
  poli(g, [x, y, x + 16, y, x + 10, y + 13, x + 7, y + 30, x, y + 30], pal.paredeEscura); g.fillStyle = pal.ouroVivo; g.fillRect(x - 19, y - 4, 38, 5);
}
function arco(g, x, base, w, h) { // arco ogival
  g.beginPath(); g.moveTo(x - w / 2, base); g.lineTo(x - w / 2, base - h * 0.45); g.quadraticCurveTo(x - w / 2, base - h * 0.8, x, base - h); g.quadraticCurveTo(x + w / 2, base - h * 0.8, x + w / 2, base - h * 0.45); g.lineTo(x + w / 2, base); g.closePath();
}
const PORTA = { base: 96, w: 128, h: 176 };
function vitralPorta(g, pal, aberta) {
  const x = ESCADA.x, { base, w, h } = PORTA, cores = aberta ? ['#FFE9B0', '#FFD06A', '#F5EFE0', '#FFC247', '#9DF5EA'] : ['#1C1650', '#123B46', '#2A1C6B', '#171040', '#3A2A18'];
  g.save(); arco(g, x, base, w, h); g.fillStyle = aberta ? '#FFC24D' : '#120C30'; g.fill(); g.clip();
  const c = [x, base - h * 0.47]; // cacos convergindo no losango central
  const borda = [[-64, 0], [-30, 0], [0, 0], [30, 0], [64, 0], [64, -45], [64, -88], [48, -126], [26, -158], [0, -180], [-26, -158], [-48, -126], [-64, -88], [-64, -45]];
  for (let i = 0; i < borda.length; i++) { const a = borda[i], b = borda[(i + 1) % borda.length]; poli(g, [c[0], c[1], x + a[0], base + a[1], x + b[0], base + b[1]], cores[i % cores.length]); g.strokeStyle = aberta ? '#A86F1E' : pal.ouro; g.lineWidth = 2.2; g.stroke(); }
  for (const [rx, ry, k] of [[40, 54, 1], [22, 30, 2]]) { losango(g, c[0], c[1], rx, ry); g.fillStyle = cores[k]; g.fill(); g.stroke(); }
  losango(g, c[0], c[1], 9, 12); g.fillStyle = aberta ? '#FFFFFF' : pal.ouro; g.fill();
  if (!aberta) { // grade baixada
    g.fillStyle = 'rgba(8,5,24,.5)'; g.fillRect(x - w, base - h - 5, w * 2, h + 5);
    g.strokeStyle = '#6E6799'; g.lineWidth = 5; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(x + i * 24, base - h); g.lineTo(x + i * 24, base); g.stroke(); }
    g.lineWidth = 4; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x - w / 2, base - 22 - i * 40); g.lineTo(x + w / 2, base - 22 - i * 40); g.stroke(); }
    losango(g, x, base - 62, 17); g.fillStyle = '#4A4178'; g.fill(); g.strokeStyle = pal.ouro; g.lineWidth = 2.5; g.stroke(); circulo(g, x, base - 65, 4); g.fillStyle = '#0B0820'; g.fill(); poli(g, [x - 2, base - 64, x + 2, base - 64, x + 4, base - 54, x - 4, base - 54], '#0B0820');
  }
  g.restore(); arco(g, x, base, w, h); g.strokeStyle = aberta ? '#FFE3A0' : pal.ouro; g.lineWidth = 6; g.stroke();
}
function degraus(g, pal, aberta) {
  const n = 6, y0 = 96, y1 = ARENA.y0 + 6, h = (y1 - y0) / n, tons = aberta ? ['#8A6A3A', '#A57F43', '#BF944C', '#D0A455', '#DFB260', '#EBC06C'] : null;
  for (let i = 0; i < n; i++) {
    const y = y1 - (i + 1) * h, w = ESCADA.w - i * 5;
    g.fillStyle = aberta ? tons[i] : pal.paredeClara; g.fillRect(ESCADA.x - w / 2, y, w, h * 0.55); g.fillStyle = aberta ? '#5C4330' : pal.paredeEscura; g.fillRect(ESCADA.x - w / 2, y + h * 0.55, w, h * 0.45);
    g.fillStyle = aberta ? '#FFE9B0' : pal.ouro; g.globalAlpha = aberta ? 0.8 : 0.35; g.fillRect(ESCADA.x - w / 2, y, w, 1.6); g.globalAlpha = 1;
  }
}

export function construirArena(pal, escala) {
  const H = TOPO + ARENA.h + BASE, c = criarTela(ARENA.w * escala, H * escala), g = c.getContext('2d'), rng = criarRng(77);
  g.scale(escala, escala); g.translate(0, TOPO);
  g.fillStyle = pal.vazio; g.fillRect(0, -TOPO, ARENA.w, H);
  lajes(g, pal, rng);
  // luz suave no centro e penumbra nas bordas
  let gr = g.createRadialGradient(CX, CY, 40, CX, CY, 620); gr.addColorStop(0, `rgba(${pal.luz},.26)`); gr.addColorStop(0.55, `rgba(${pal.luz},.07)`); gr.addColorStop(1, 'rgba(6,4,20,.5)');
  g.fillStyle = gr; g.fillRect(0, ARENA.y0 - 20, ARENA.w, ARENA.y1 - ARENA.y0 + 40);
  g.save(); g.translate(CX, CY); g.globalAlpha = 0.5; mandala(g, 376, pal.ouro, pal.vitral, 0.55); g.restore();
  for (const [mx, my] of [[175, 290], [725, 290], [175, 1215], [725, 1215]]) { g.globalAlpha = 0.34; g.strokeStyle = pal.ouro; g.lineWidth = 2.5; for (const r of [62, 50, 24]) { losango(g, mx, my, r); g.stroke(); } losango(g, mx, my, 9); g.fillStyle = pal.ouro; g.fill(); g.globalAlpha = 1; }

  // parede do fundo
  g.fillStyle = pal.parede; g.fillRect(0, -TOPO, ARENA.w, TOPO + ARENA.y0);
  for (let l = 0; l < 10; l++) for (let i = -1; i < 11; i++) { const x = i * 92 + (l % 2) * 46, y = -TOPO + l * 42; g.fillStyle = rng() < 0.3 ? pal.paredeClara : pal.parede; g.globalAlpha = 0.45; g.fillRect(x + 2, y + 2, 88, 38); g.globalAlpha = 1; g.strokeStyle = pal.paredeEscura; g.lineWidth = 3; g.strokeRect(x, y, 92, 42); }
  gr = g.createLinearGradient(0, -TOPO, 0, 40); gr.addColorStop(0, pal.vazio); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, -TOPO, ARENA.w, TOPO + 40);
  for (const x of [78, 262, 638, 822]) { // pilares
    g.fillStyle = pal.paredeClara; g.fillRect(x - 24, -TOPO, 48, TOPO + ARENA.y0 - 22); g.fillStyle = pal.paredeEscura; g.fillRect(x + 4, -TOPO, 20, TOPO + ARENA.y0 - 22);
    poli(g, [x - 34, ARENA.y0 - 22, x + 34, ARENA.y0 - 22, x + 26, ARENA.y0 - 54, x - 26, ARENA.y0 - 54], pal.ouro); poli(g, [x, ARENA.y0 - 26, x + 28, ARENA.y0 - 26, x + 22, ARENA.y0 - 50, x, ARENA.y0 - 50], pal.paredeEscura);
    g.strokeStyle = pal.ouro; g.lineWidth = 2; for (let i = 0; i < 3; i++) { losango(g, x - 2, 20 + i * 44, 11, 17); g.stroke(); }
  }
  estandarte(g, 170, 4, pal); estandarte(g, 730, 4, pal);
  // pórtico
  arco(g, ESCADA.x, 100, 184, 226); g.fillStyle = pal.paredeEscura; g.fill(); g.strokeStyle = pal.ouro; g.lineWidth = 5; g.stroke();
  for (let i = 0; i < 11; i++) { const a = Math.PI + i * Math.PI / 10, x = ESCADA.x + Math.cos(a) * 79, y = 6 + Math.sin(a) * 104; losango(g, x, y, 7, 9); g.fillStyle = pal.vitral[i % pal.vitral.length]; g.fill(); g.strokeStyle = pal.ouro; g.lineWidth = 1.6; g.stroke(); }
  vitralPorta(g, pal, false);
  // rodapé de tapeçaria, patamar e degraus
  g.save(); g.translate(0, ARENA.y0 - 24); faixa(g, ARENA.w, 26, pal); g.restore();
  for (const s of [-1, 1]) { const x = ESCADA.x + s * (ESCADA.w / 2 + 13); poli(g, [x - 13, 84, x + 13, 84, x + 13, ARENA.y0 + 12, x - 13, ARENA.y0 + 12], pal.paredeEscura); g.strokeStyle = pal.ouroVivo; g.lineWidth = 2.5; g.stroke(); for (let i = 0; i < 4; i++) { poli(g, [x - 9, 92 + i * 27, x + 9, 92 + i * 27, x + 9, 113 + i * 27], pal.vitral[i % 4]); poli(g, [x - 9, 92 + i * 27, x - 9, 113 + i * 27, x + 9, 113 + i * 27], pal.vitral[(i + 2) % 4]); } }
  g.fillStyle = pal.paredeEscura; g.fillRect(ESCADA.x - 85, 92, 170, 110); degraus(g, pal, false);

  // paredes laterais e base com tapeçaria
  for (const s of [0, 1]) {
    g.save(); g.fillStyle = pal.paredeEscura; g.fillRect(s ? ARENA.x1 : 0, ARENA.y0, 50, ARENA.y1 - ARENA.y0 + 50);
    g.translate(s ? ARENA.x1 + 41 : 9, ARENA.y0); g.rotate(Math.PI / 2); if (!s) g.translate(0, -32); faixa(g, ARENA.y1 - ARENA.y0 + 30, 32, pal); g.restore();
  }
  g.fillStyle = pal.paredeEscura; g.fillRect(0, ARENA.y1, ARENA.w, 50 + BASE);
  for (let i = 0; i < 10; i++) { const x = 45 + i * 90, b = ARENA.y1 + 205; g.fillStyle = pal.parede; g.fillRect(x - 43, ARENA.y1 + 44, 86, 240); arco(g, x, b, 48, 128); g.fillStyle = pal.vitral[i % pal.vitral.length]; g.fill(); poli(g, [x, b, x, b - 128, x + 24, b - 60, x + 24, b], 'rgba(8,5,26,.45)'); arco(g, x, b, 48, 128); g.strokeStyle = pal.ouro; g.lineWidth = 3; g.stroke(); losango(g, x, b - 62, 9, 14); g.fillStyle = pal.ouro; g.fill(); } // face externa da torre
  g.save(); g.translate(0, ARENA.y1 + 6); faixa(g, ARENA.w, 34, pal); g.restore();
  for (const [x, y] of [[25, ARENA.y1 + 23], [875, ARENA.y1 + 23]]) { losango(g, x, y, 27); g.fillStyle = pal.paredeEscura; g.fill(); g.strokeStyle = pal.ouroVivo; g.lineWidth = 3; g.stroke(); losango(g, x, y, 12); g.fillStyle = pal.chama; g.fill(); g.stroke(); }
  gr = g.createLinearGradient(0, ARENA.y1 + 30, 0, ARENA.y1 + 215); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, pal.vazio); g.fillStyle = gr; g.fillRect(0, ARENA.y1 + 40, ARENA.w, BASE + 20);
  // sombra projetada das paredes no piso
  const S = (x0, y0, x1, y1, x, y, w, h) => { const q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, 'rgba(5,3,18,.6)'); q.addColorStop(1, 'rgba(5,3,18,0)'); g.fillStyle = q; g.fillRect(x, y, w, h); };
  S(0, ARENA.y0 + 2, 0, ARENA.y0 + 46, 50, ARENA.y0 + 2, 315, 44); S(0, ARENA.y0 + 2, 0, ARENA.y0 + 46, 535, ARENA.y0 + 2, 315, 44); S(50, 0, 84, 0, 50, ARENA.y0, 34, 1120); S(850, 0, 816, 0, 816, ARENA.y0, 34, 1120);
  for (const [x, y] of BRASEIROS) braseiro(g, x, y, pal);
  return c;
}

// Portão aberto + luz derramada no piso. Área: 360×470 unidades a partir de (270,-90).
export const ABERTO = { x: 250, y: -100, w: 400, h: 520 };
export function construirAberto(pal, escala) {
  const c = criarTela(ABERTO.w * escala, ABERTO.h * escala), g = c.getContext('2d'); g.scale(escala, escala); g.translate(-ABERTO.x, -ABERTO.y);
  let gr = g.createRadialGradient(450, 30, 10, 450, 30, 190); gr.addColorStop(0, 'rgba(255,206,110,.75)'); gr.addColorStop(1, 'rgba(255,206,110,0)'); g.fillStyle = gr; g.fillRect(ABERTO.x, ABERTO.y, ABERTO.w, 320);
  gr = g.createLinearGradient(0, 190, 0, 410); gr.addColorStop(0, 'rgba(255,214,130,.5)'); gr.addColorStop(1, 'rgba(255,214,130,0)'); poli(g, [365, 196, 535, 196, 610, 410, 290, 410]); g.fillStyle = gr; g.fill();
  vitralPorta(g, pal, true); degraus(g, pal, true); return c;
}
export function construirHalo(cor, r = 64) { // brilho radial barato de carimbar
  const c = criarTela(r * 2, r * 2), g = c.getContext('2d'), gr = g.createRadialGradient(r, r, 0, r, r, r); gr.addColorStop(0, cor); gr.addColorStop(0.35, cor + '66'); gr.addColorStop(1, cor + '00'); g.fillStyle = gr; circulo(g, r, r, r); g.fill(); return c;
}
export function desenharChama(g, x, y, t, pal, e = 1) {
  for (let k = 0; k < 2; k++) {
    const s = (k ? 0.55 : 1) * e, a = Math.sin(t * 7 + x + k) * 4 * s, h = (34 + Math.sin(t * 11 + x * 2) * 5) * s;
    g.fillStyle = k ? pal.chamaClara : pal.chama; g.beginPath(); g.moveTo(x - 12 * s, y); g.quadraticCurveTo(x - 15 * s, y - h * 0.4, x - 3 * s + a * 0.5, y - h * 0.62); g.lineTo(x + a, y - h); g.quadraticCurveTo(x + 15 * s, y - h * 0.5, x + 12 * s, y); g.closePath(); g.fill();
  }
}
export function desenharSetas(g, t) { // divisas subindo a escada aberta
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.9 + i / 3) % 1, y = 262 - k * 86; g.globalAlpha = Math.sin(k * Math.PI); g.beginPath(); g.moveTo(426, y + 14); g.lineTo(450, y - 6); g.lineTo(474, y + 14); g.lineTo(474, y + 25); g.lineTo(450, y + 5); g.lineTo(426, y + 25); g.closePath();
    g.fillStyle = '#FFF2CC'; g.fill(); g.strokeStyle = '#7A4F14'; g.lineWidth = 2; g.stroke();
  }
  g.globalAlpha = 1;
}
