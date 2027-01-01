// NÍVEL 3: criaturas, chefes, zonas hostis, magias novas e marcador de evento. Ligado por inimigos.js, efeitos.js e render.js.
import { TAU, limitar } from '../util.js';
import { poli, losango, circulo, estrela } from './formas.js';

const OSSO = '#F0E2BC', OSSO_S = '#B99A68', O = '#E8B84B', OS = '#A87A24', Q = 4;
const seno = (f) => Math.sin(f / Q * TAU), cosseno = (f) => Math.cos(f / Q * TAU);
const bola = (x, y, r, c) => [`M${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}Z`, c];
const pata = (x, y, kx, ky, tx, ty, c, w = 6) => { const s = Math.sign(kx - x); return [`M${x} ${y - w}L${kx} ${ky - w}L${tx} ${ty}L${kx - s * w} ${ky + w}L${x} ${y + w}Z`, c]; };

export const BICHOS3 = {
  // Arqueiro magro: o arco de osso é maior que o corpo.
  atirador: {
    larg: 120, alt: 124, cy: 74, u: 0.56, contorno: '#DDF5A0', olho: '#FFD23F', chao: 32, raioSombra: 26, ritmo: 8,
    partes(f) {
      const s = seno(f) * 7, b = cosseno(f) * 1.5, C = '#5F7F3C', S = '#38521F';
      return [
        pata(-4, 8, -14 - s * 0.5, 20, -12 - s, 34, S, 4), pata(4, 8, 12 + s * 0.5, 20, 12 + s, 34, C, 4),
        [`M-10 ${-38 + b}Q-34 ${-44 + b} -40 ${-66 + b}Q-24 ${-54 + b} -2 ${-52 + b}Z`, OSSO_S],
        [`M-12 ${14 + b}L-17 ${-18 + b}L-2 ${-34 + b}L13 ${-18 + b}L9 ${14 + b}Z`, C], [`M-2 ${-34 + b}L13 ${-18 + b}L9 ${14 + b}L-1 ${14 + b}Z`, S],
        [`M-14 ${-34 + b}L-9 ${-53 + b}L8 ${-52 + b}L20 ${-38 + b}L4 ${-27 + b}Z`, C], [`M4 ${-27 + b}L20 ${-38 + b}L-12 ${-37 + b}Z`, S],
        [`M22 ${-66 + b}Q62 ${-20 + b} 22 ${28 + b}Q42 ${-18 + b} 22 ${-66 + b}Z`, OSSO], [`M21 ${-64 + b}L23 ${-64 + b}L10 ${-18 + b}L23 ${26 + b}L21 ${26 + b}L7 ${-18 + b}Z`, OSSO_S],
        [`M-4 ${-20 + b}L40 ${-20 + b}L40 ${-25 + b}L56 ${-18 + b}L40 ${-11 + b}L40 ${-16 + b}L-4 ${-16 + b}Z`, '#FF9A6B'],
      ];
    },
    olhos: (f) => [[7, -41 + cosseno(f) * 1.5, 5, 3, 0.25]],
  },
  // Casca redonda rachada por brasa, pavio aceso, pernas curtas.
  explosivo: {
    larg: 96, alt: 108, cy: 66, u: 0.62, contorno: '#FFB86B', olho: '#FFF08A', chao: 32, raioSombra: 28, ritmo: 12,
    partes(f) {
      const s = seno(f) * 6, b = Math.abs(cosseno(f)) * 3, C = '#4B3560', S = '#291B3C', L = '#FF8A2B';
      return [
        pata(-10, 16, -16 - s, 26, -18 - s, 34, S, 5), pata(10, 16, 15 - s, 26, 18 - s, 34, S, 5),
        [`M-18 ${-26 + b}Q-34 ${-34 + b} -32 ${-50 + b}Q-22 ${-38 + b} -8 ${-36 + b}Z`, OSSO], [`M18 ${-26 + b}Q34 ${-34 + b} 32 ${-50 + b}Q22 ${-38 + b} 8 ${-36 + b}Z`, OSSO_S],
        [`M-5 ${-32 + b}L-3 ${-44 + b}L3 ${-44 + b}L5 ${-32 + b}Z`, OS], [`M-7 ${-43 + b}Q${-8 + s * 0.6} ${-54 + b} ${1 + s * 0.6} ${-61 + b}Q9 ${-50 + b} 7 ${-43 + b}Z`, L],
        bola(0, -6 + b, 29, C), [`M6 ${-34.4 + b}A29 29 0 0 1 0 ${23 + b}Q20 ${-6 + b} 6 ${-34.4 + b}Z`, S],
        [`M-27 ${-2 + b}L-15 ${3 + b}L-9 ${-3 + b}L0 ${5 + b}L9 ${-2 + b}L16 ${4 + b}L28 ${-1 + b}L17 ${10 + b}L9 ${4 + b}L1 ${12 + b}L-8 ${4 + b}L-15 ${10 + b}Z`, L],
        [`M-3 ${9 + b}L4 ${9 + b}L2 ${22 + b}L-4 ${20 + b}ZM-14 ${-32 + b}L-8 ${-34 + b}L-9 ${-24 + b}Z`, L],
      ];
    },
    olhos: (f) => { const b = Math.abs(cosseno(f)) * 3; return [[-10, -14 + b, 5, 3.4, 0.4], [10, -14 + b, 5, 3.4, -0.4]]; },
  },
  // Espectro claro de galhadas, com um orbe verde: o único bicho pálido da horda.
  curandeiro: {
    larg: 100, alt: 124, cy: 76, u: 0.56, contorno: '#6BFFAE', olho: '#1FAF6A', chao: 38, raioSombra: 24, ritmo: 6,
    partes(f) {
      const s = seno(f) * 3, b = cosseno(f) * 2.5, C = '#D6EADB', S = '#86B5A0';
      return [
        [`M-6 ${-40 + b}L-12 ${-54 + b}L-26 ${-58 + b}L-15 ${-60 + b}L-19 ${-72 + b}L-8 ${-58 + b}L-1 ${-42 + b}Z`, OSSO_S], [`M6 ${-40 + b}L12 ${-54 + b}L26 ${-58 + b}L15 ${-60 + b}L19 ${-72 + b}L8 ${-58 + b}L1 ${-42 + b}Z`, OSSO_S],
        [`M-13 ${-22 + b}Q-24 ${6 + b} ${-22 + s} 30L${-13 + s} 20L${-6 + s} 35L${2 + s} 22L${9 + s} 34L${16 + s} 22Q20 ${0 + b} 13 ${-22 + b}Z`, C],
        [`M2 ${-22 + b}L13 ${-22 + b}Q20 ${0 + b} ${16 + s} 22L${9 + s} 34L${2 + s} 22Z`, S],
        [`M-12 ${-34 + b}Q-10 ${-46 + b} 0 ${-46 + b}Q12 ${-46 + b} 12 ${-34 + b}L1 ${-17 + b}Z`, C], [`M2 ${-46 + b}Q12 ${-46 + b} 12 ${-34 + b}L1 ${-17 + b}Z`, S],
        bola(23, -4 + b, 12, '#1C8F5A'), [`M20 ${-12 + b}L26 ${-12 + b}L26 ${-7 + b}L31 ${-7 + b}L31 ${-1 + b}L26 ${-1 + b}L26 ${4 + b}L20 ${4 + b}L20 ${-1 + b}L15 ${-1 + b}L15 ${-7 + b}L20 ${-7 + b}Z`, '#D9FFE6'],
      ];
    },
    olhos: (f) => { const b = cosseno(f) * 2.5; return [[-4, -33 + b, 3.4, 4.4, 0.2], [6, -33 + b, 3.4, 4.4, -0.2]]; },
  },
  // Chefe: tear vivo. Ventre de vitral carmim, máscara de osso e pernas que terminam em agulhas.
  tecela: {
    larg: 262, alt: 214, cy: 124, u: 1, contorno: '#FFC9C4', olho: '#FF4B4F', chao: 60, raioSombra: 82, ritmo: 5,
    partes(f) {
      const s = seno(f) * 5, q = cosseno(f) * 5, b = Math.abs(cosseno(f)) * 2.5, C = '#7A2340', S = '#48122B', K = '#1E0716', P = [];
      for (const l of [-1, 1]) { const c = l < 0 ? OSSO : OSSO_S;
        P.push(pata(l * 20, -26 + b, l * 70, -92 + q * l, l * 118, -44 + q * l, c), pata(l * 24, -14 + b, l * 86, -52 - s * l, l * 124, 10 - s * l, c), pata(l * 24, -2 + b, l * 78, -14 + s * l, l * 104, 56 + s * l, c), pata(l * 18, 8 + b, l * 50, 14 - q * l, l * 62, 74 - q * l, c)); }
      P.push([`M-46 ${-56 + b}Q-44 ${-108 + b} 0 ${-112 + b}Q44 ${-108 + b} 46 ${-56 + b}Q42 ${-12 + b} 0 ${-6 + b}Q-42 ${-12 + b} -46 ${-56 + b}Z`, C], [`M0 ${-112 + b}Q44 ${-108 + b} 46 ${-56 + b}Q42 ${-12 + b} 0 ${-6 + b}Z`, S]);
      P.push([`M0 ${-102 + b}L24 ${-74 + b}L0 ${-46 + b}L-24 ${-74 + b}Z`, OSSO], [`M0 ${-95 + b}L0 ${-74 + b}L-17 ${-74 + b}ZM0 ${-53 + b}L0 ${-74 + b}L17 ${-74 + b}Z`, '#C1272D'], [`M0 ${-95 + b}L17 ${-74 + b}L0 ${-74 + b}ZM0 ${-53 + b}L-17 ${-74 + b}L0 ${-74 + b}Z`, '#E8795A']);
      P.push([`M-38 ${-80 + b}L-30 ${-62 + b}L-38 ${-46 + b}ZM38 ${-80 + b}L30 ${-62 + b}L38 ${-46 + b}Z`, '#E8795A']);
      P.push([`M-28 ${-22 + b}L28 ${-22 + b}L36 ${26 + b}L14 ${36 + b}L0 ${52 + b}L-14 ${36 + b}L-36 ${26 + b}Z`, C], [`M4 ${-22 + b}L28 ${-22 + b}L36 ${26 + b}L14 ${36 + b}L0 ${52 + b}Z`, S]);
      for (let i = -2; i <= 2; i++) P.push([`M${i * 9 - 4} ${-34 + Math.abs(i) * 3 + b}L${i * 17} ${-66 + Math.abs(i) * 9 + b}L${i * 9 + 4} ${-34 + Math.abs(i) * 3 + b}Z`, i > 0 ? OSSO_S : OSSO]); // coroa de agulhas
      P.push([`M-24 ${-36 + b}L0 ${-42 + b}L24 ${-36 + b}L21 ${-4 + b}L0 ${26 + b}L-21 ${-4 + b}Z`, OSSO], [`M0 ${-42 + b}L24 ${-36 + b}L21 ${-4 + b}L0 ${26 + b}Z`, '#D5BF92'], [`M-7 ${10 + b}L-3 ${4 + b}L0 ${10 + b}L3 ${4 + b}L7 ${10 + b}L0 ${22 + b}ZM-22 ${-24 + b}L-4 ${-16 + b}L-5 ${-9 + b}L-19 ${-14 + b}ZM22 ${-24 + b}L4 ${-16 + b}L5 ${-9 + b}L19 ${-14 + b}Z`, K]);
      return P;
    },
    olhos: (f) => { const b = Math.abs(cosseno(f)) * 2.5; return [[-11, -16 + b, 4, 2.4, 0.4], [11, -16 + b, 4, 2.4, -0.4], [-6, -27 + b, 2.2, 2, 0], [6, -27 + b, 2.2, 2, 0], [-14, -28 + b, 1.8, 1.6, 0], [14, -28 + b, 1.8, 1.6, 0]]; },
  },
  // Chefe: sino de bronze rachado, suspenso de uma viga quebrada; o badalo é um olho.
  sino: {
    larg: 190, alt: 212, cy: 116, u: 1.08, contorno: '#FFE9B0', olho: '#8FFFF0', chao: 78, raioSombra: 58, ritmo: 4,
    partes(f) {
      const s = seno(f) * 9, b = cosseno(f) * 3, C = '#A87034', S = '#673F1E', K = '#140B1E', X = (x, y) => `${(x + s * (y + 70) / 110).toFixed(1)} ${(y + b).toFixed(1)}`;
      const M = (...p) => { let d = ''; for (let i = 0; i < p.length; i += 2) d += (i ? 'L' : 'M') + X(p[i], p[i + 1]); return d + 'Z'; };
      return [
        [`M-62 ${-76 + b}Q-88 ${-84 + b} -84 ${-110 + b}Q-70 ${-94 + b} -48 ${-92 + b}Z`, OSSO], [`M62 ${-74 + b}Q88 ${-82 + b} 84 ${-108 + b}Q70 ${-92 + b} 48 ${-90 + b}Z`, OSSO_S],
        [`M-66 ${-74 + b}L-62 ${-92 + b}L-4 ${-94 + b}L4 ${-86 + b}L10 ${-95 + b}L64 ${-90 + b}L66 ${-72 + b}L12 ${-74 + b}L6 ${-80 + b}L-2 ${-73 + b}Z`, '#4C3F9C'],
        [`M-50 ${-94 + b}L-38 ${-94 + b}L-38 ${-72 + b}L-50 ${-72 + b}ZM38 ${-93 + b}L50 ${-92 + b}L50 ${-71 + b}L38 ${-72 + b}Z`, O],
        [M(-14, -62, -10, -80, 10, -80, 14, -62, 6, -62, 4, -72, -4, -72, -6, -62), O],
        [M(-4, 44, 4, 44, 5, 62, -5, 62), OS], (() => { const x = s * 1.25, y = 70 + b; return bola(x, y, 15, O); })(), (() => { const x = s * 1.25, y = 70 + b; return bola(x, y, 10, K); })(),
        [`M${X(-20, -66)}Q${X(-44, -60)} ${X(-45, -20)}Q${X(-48, 18)} ${X(-70, 40)}L${X(70, 40)}Q${X(48, 18)} ${X(45, -20)}Q${X(44, -60)} ${X(20, -66)}Z`, C],
        [`M${X(6, -66)}L${X(20, -66)}Q${X(44, -60)} ${X(45, -20)}Q${X(48, 18)} ${X(70, 40)}L${X(22, 40)}Q${X(20, -10)} ${X(6, -66)}Z`, S],
        [M(-72, 38, 72, 38, 74, 52, -74, 52), O], [M(20, 38, 72, 38, 74, 52, 20, 52), OS], [M(-44, -38, 44, -38, 45, -31, -45, -31), O],
        ...[-1, 0, 1].map((i) => [M(i * 30, 14, i * 30 + 9, 23, i * 30, 32, i * 30 - 9, 23), i ? '#17706F' : '#5B2EE5']),
        [M(-30, -18, -7, -8, -9, 4, -26, -2), K], [M(30, -18, 7, -8, 9, 4, 26, -2), K],
        [M(38, 53, 33, 34, 44, 22, 30, 4, 37, -14, 24, -34, 31, -50, 36, -34, 32, -32, 45, -13, 39, 4, 54, 24, 43, 36, 50, 53), K], [M(42, 52, 37, 35, 48, 23, 34, 4, 41, -13, 29, -33, 43, -14, 37, 4, 51, 23, 41, 35, 45, 52), '#8FFFF0'],
      ];
    },
    olhos: (f) => { const s = seno(f) * 9, b = cosseno(f) * 3; return [[-17 + s * 0.57, -6 + b, 4.6, 2.8, 0.4], [17 + s * 0.57, -6 + b, 4.6, 2.8, -0.4], [s * 1.25, 70 + b, 4.5, 4.5, 0]]; },
  },
};

// --- Carimbos (mesma convenção de efeitos.js: raio 1, cor c) -------------------------
export const CARIMBOS3 = {
  espinho(g, c) { poli(g, [1.5, 0, 0.2, -0.62, -0.5, -0.95, -0.4, -0.35, -1.45, -0.5, -0.95, 0, -1.45, 0.5, -0.4, 0.35, -0.5, 0.95, 0.2, 0.62], '#3A0B33'); poli(g, [1.22, 0, 0.1, -0.42, -0.3, -0.62, -0.28, -0.2, -1.05, -0.26, -0.75, 0, -1.05, 0.26, -0.28, 0.2, -0.3, 0.62, 0.1, 0.42], c); poli(g, [1, 0, -0.1, -0.14, -0.5, 0, -0.1, 0.14], '#FFFFFF'); },
  estilhaco(g, c) { poli(g, [1.35, 0, 0.1, -0.8, -1.2, -0.25, -0.9, 0.55, 0.2, 0.8], '#10214F'); poli(g, [1.05, 0, 0.05, -0.55, -0.9, -0.15, -0.68, 0.36, 0.15, 0.55], c); poli(g, [0.85, 0, 0.05, -0.38, -0.6, -0.08], '#FFFFFF'); },
  teiaInimiga(g) { // rasgada e farpada: nada da malha regular violeta do jogador
    const n = 9, R = (i) => 0.84 + 0.16 * ((i * 7) % 5) / 4; g.beginPath(); for (let i = 0; i < n; i++) { const a = i * TAU / n, m = a + TAU / n / 2; g.lineTo(Math.cos(a) * R(i), Math.sin(a) * R(i)); g.lineTo(Math.cos(m) * 0.68, Math.sin(m) * 0.68); } g.closePath();
    g.globalAlpha = 0.5; g.fillStyle = '#4A0A18'; g.fill(); g.globalAlpha = 1; g.lineJoin = 'miter'; g.strokeStyle = '#2A0410'; g.lineWidth = 0.1; g.stroke(); g.strokeStyle = '#E3323A'; g.lineWidth = 0.05; g.stroke();
    g.strokeStyle = '#E6DCC8'; g.lineWidth = 0.045; g.beginPath(); for (let i = 0; i < n; i++) { const a = i * TAU / n; g.moveTo(0, 0); g.lineTo(Math.cos(a) * R(i), Math.sin(a) * R(i)); } for (const v of [0.3, 0.56]) for (let i = 0; i <= n; i++) { const a = i * TAU / n, q = v * (0.9 + 0.2 * (i % 2)); g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } g.stroke();
    for (let i = 0; i < n; i++) { const a = i * TAU / n, x = Math.cos(a) * 0.58, y = Math.sin(a) * 0.58, ux = Math.cos(a + 1.1), uy = Math.sin(a + 1.1); poli(g, [x - uy * 0.045, y + ux * 0.045, x + uy * 0.045, y - ux * 0.045, x + ux * 0.17, y + uy * 0.17], '#FF6B5E'); }
    circulo(g, 0, 0, 0.1); g.fillStyle = '#E3323A'; g.fill();
  },
  rocha(g, c) { g.globalAlpha = 0.5; poli(g, [-0.8, 0.3, 1.5, -1.45, 0.3, 0.85], c); g.globalAlpha = 1; poli(g, [-0.9, 0.1, -0.5, -0.6, 0.3, -0.75, 0.75, -0.1, 0.5, 0.65, -0.3, 0.85], '#2E1020'); poli(g, [-0.9, 0.1, -0.3, 0.85, 0.5, 0.65, 0, 0.1], c); poli(g, [-0.55, 0.3, -0.2, 0.6, 0.15, 0.5, -0.1, 0.25], '#FFF0B8'); },
  cruz(g, c) { poli(g, [-0.34, -1, 0.34, -1, 0.34, -0.34, 1, -0.34, 1, 0.34, 0.34, 0.34, 0.34, 1, -0.34, 1, -0.34, 0.34, -1, 0.34, -1, -0.34, -0.34, -0.34], '#0A3B24'); poli(g, [-0.2, -0.84, 0.2, -0.84, 0.2, -0.2, 0.84, -0.2, 0.84, 0.2, 0.2, 0.2, 0.2, 0.84, -0.2, 0.84, -0.2, 0.2, -0.84, 0.2, -0.84, -0.2, -0.2, -0.2], c); },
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
export const PX3 = { teiaInimiga: 70, altar: 30, bau: 30, bauAberto: 30, desafio: 34, rocha: 46, cruz: 10 };

// --- Zonas ------------------------------------------------------------------------------
export const ZONAS3 = {
  teiaInimiga(fx, g, z, t, fim) { const k = z.fase ? limitar(z.dur - z.t, 0, 1) : 1, abre = Math.min(1, z.t / 0.12); fx.por(g, 'teiaInimiga', '', z.x, z.y, z.r * (0.5 + 0.5 * abre) * (z.fase ? 0.72 + 0.28 * k : 1), z.ang, 0.95 * fim); },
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
  pilar(fx, g, e, k, s, sai) {
    const r = e.r * (1.02 - 0.5 * k * k); g.fillStyle = e.cor; for (const [q, a] of [[1, 0.2], [0.66, 0.24], [0.3, 0.4]]) { g.globalAlpha = a * s; g.beginPath(); g.moveTo(e.x - r * q * 0.72, e.y - 560); g.lineTo(e.x + r * q * 0.72, e.y - 560); g.lineTo(e.x + r * q, e.y); g.ellipse(e.x, e.y, r * q, r * q * 0.45, 0, 0, Math.PI); g.closePath(); g.fill(); }
    g.globalAlpha = 0.9 * s; g.strokeStyle = '#FF7A6B'; g.lineWidth = 3.5; circulo(g, e.x, e.y, e.r * (0.9 + 0.15 * sai)); g.stroke(); g.globalAlpha = 1;
  },
  cura(fx, g, e, k, s, sai) { circulo(g, e.x, e.y, Math.max(1, e.r * sai)); g.fillStyle = e.cor; g.globalAlpha = 0.12 * s; g.fill(); g.strokeStyle = e.cor; g.globalAlpha = 0.85 * s; g.lineWidth = 3; g.setLineDash([12, 8]); g.stroke(); g.setLineDash([]); for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + e.semente, q = e.r * (0.35 + 0.4 * (i % 3) / 2); fx.por(g, 'cruz', e.cor, e.x + Math.cos(a) * q, e.y + Math.sin(a) * q - sai * 34, 9, 0, Math.min(1, s * 1.6)); } },
  meteoro(fx, g, e, k, s, sai) {
    fx.por(g, 'estouro', e.cor, e.x, e.y, Math.max(2, e.r * (0.4 + 0.6 * sai)), e.semente, 0.7 * s); g.strokeStyle = '#FFE0A8'; g.globalAlpha = 0.9 * s; g.lineWidth = 5 * s + 0.5; circulo(g, e.x, e.y, Math.max(1, e.r * sai)); g.stroke();
    for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + e.semente, q = e.r * (0.3 + sai * 0.9); fx.por(g, 'estilhaco', e.cor, e.x + Math.cos(a) * q, e.y + Math.sin(a) * q - Math.sin(k * Math.PI) * 30, 8 * s + 1, a + k * 6, s); }
  },
};

// --- Marcador de evento ---------------------------------------------------------------------
const ROTULO = { altar: 'Altar', bau: 'Baú com guarda', desafio: 'Desafio' }, COR_EV = { altar: '#B79CFF', bau: '#5FF0DC', desafio: '#FFB347' };
const figura = (ev) => (ev.tipo === 'bau' && ev.estado === 'feito' ? 'bauAberto' : ev.tipo);
export function desenharEvento(fx, g, ev, t) {
  const c = COR_EV[ev.tipo], feito = ev.estado === 'feito', ativo = ev.estado === 'ativo', { x, y, r } = ev;
  circulo(g, x, y, r); g.fillStyle = '#0B0820'; g.globalAlpha = 0.5; g.fill(); g.strokeStyle = feito ? '#6E6799' : c; g.globalAlpha = feito ? 0.5 : ativo ? 0.55 + Math.sin(t * 8) * 0.3 : 0.8; g.lineWidth = 2.5; g.setLineDash(feito ? [] : [10, 6]); g.lineDashOffset = -t * 12; g.stroke(); g.setLineDash([]);
  if (!feito) { const k = (t * 0.6) % 1; circulo(g, x, y, r + k * 20); g.globalAlpha = (1 - k) * 0.5; g.lineWidth = 2; g.stroke(); }
  fx.por(g, figura(ev), feito ? '#4A4178' : c, x, y - 8 - (feito ? 0 : Math.sin(t * 2.4) * 1.5), 24, 0, feito ? 0.6 : 1);
  if (ev.estado === 'espera' && ev.progresso > 0.01) { g.globalAlpha = 1; g.beginPath(); g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * ev.progresso); g.strokeStyle = '#0B0820'; g.lineWidth = 10; g.stroke(); g.strokeStyle = '#FFE3A0'; g.lineWidth = 6; g.stroke(); }
  g.globalAlpha = 1;
}
// Rótulo só de perto, por cima das criaturas.
export function rotularEvento(g, ev, p) {
  const feito = ev.estado === 'feito', ativo = ev.estado === 'ativo', { x, y } = ev;
  const d = Math.hypot(p.x - x, p.y - y);
  if (!feito && d < 190) {
    g.globalAlpha = Math.min(1, (190 - d) / 50); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = '#0B0820'; g.lineWidth = 5; const lx = limitar(x, 128, 772);
    for (const [txt, fy, f, cor] of [[ROTULO[ev.tipo], y - 74, '700 19px Palatino,"Noto Serif",Georgia,serif', '#FFE3A0'], [ativo ? (ev.tipo === 'bau' ? 'Derrube o guarda' : 'Sobreviva à onda') : 'Fique no círculo', y - 54, '600 14px system-ui,sans-serif', '#F5EFE0']]) { g.font = f; g.strokeText(txt, lx, fy); g.fillStyle = cor; g.fillText(txt, lx, fy); }
  }
  g.globalAlpha = 1;
}
// Indicação na borda, pequena, só enquanto o evento espera e está fora da vista.
export function indicarEvento(fx, g, ev, x0, y0, x1, y1, t) {
  if (ev.estado !== 'espera' || (ev.x > x0 && ev.x < x1 && ev.y > y0 && ev.y < y1)) return;
  const x = limitar(ev.x, x0 + 24, x1 - 24), y = limitar(ev.y, y0 + 20, y1 - 24), a = Math.atan2(ev.y - y, ev.x - x); g.globalAlpha = 0.72 + Math.sin(t * 3) * 0.12;
  poli(g, [x + Math.cos(a) * 27, y + Math.sin(a) * 27, x + Math.cos(a + 0.5) * 17, y + Math.sin(a + 0.5) * 17, x + Math.cos(a - 0.5) * 17, y + Math.sin(a - 0.5) * 17], COR_EV[ev.tipo]); circulo(g, x, y, 17); g.fillStyle = '#141033'; g.fill(); g.strokeStyle = COR_EV[ev.tipo]; g.lineWidth = 2; g.stroke(); fx.por(g, ev.tipo, COR_EV[ev.tipo], x, y, 8.5, 0, 0.95); g.globalAlpha = 1;
}

// --- Partículas ambientes por bioma: função pura do tempo, sem estado, sob as criaturas -------
export function desenharAmbiente(fx, g, bioma, x0, y0, vw, vh, t, forca = 0) {
  const n = 20 + Math.min(2, forca) * 6;
  for (let i = 0; i < n; i++) {
    const h = (i * 0.61803) % 1, q = (i * 0.38197 + 0.3) % 1, v = 0.5 + q; let px = h * 997, py = q * 1409, cor, nome = 'faisca', r = 2.2, al = 0.35, ang = 0;
    if (bioma === 'forja') { px += Math.sin(t * 1.4 + i) * 24; py -= t * 46 * v; cor = i % 3 ? '#FF8A3D' : '#FFD27A'; r = 1.8 + h * 1.4; al = 0.5 + Math.sin(t * 9 + i) * 0.2; }
    else if (bioma === 'jardim') { px += Math.sin(t * 0.8 + i) * 40 + t * 12; py += t * 24 * v; nome = 'fragmento'; cor = i % 3 ? '#4FCFA6' : '#F2A5C8'; r = 3.6; ang = t * v + i; al = 0.4; }
    else if (bioma === 'observatorio') { px += t * 4; nome = 'clarao'; cor = i % 4 ? '#FFE3A0' : '#9FC0FF'; r = 2.4 + 1.6 * h; al = 0.14 + 0.4 * Math.max(0, Math.sin(t * 1.3 * v + i * 2)); ang = 0.001; }
    else { px += Math.sin(t * 0.5 + i) * 30; py -= t * 9 * v; cor = '#E8C878'; r = 1.7; al = 0.22 + 0.14 * Math.sin(t * 1.5 + i); }
    const mw = vw + 40, mh = vh + 40, x = x0 - 20 + (((px - x0) % mw) + mw) % mw, y = y0 - 20 + (((py - y0) % mh) + mh) % mh; fx.por(g, nome, cor, x, y, r, ang, al);
  }
  g.globalAlpha = 1;
}
