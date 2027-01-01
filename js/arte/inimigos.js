// Criaturas de sombra. Cada tipo × quadro é desenhado uma vez em sprite (direita, esquerda e clarão); por quadro só há drawImage.
import { TAU, limitar } from '../util.js';
import { INIMIGOS, CHEFES } from '../dados/inimigos.js';
import { BICHOS3 } from './nivel3.js'; // >>> NÍVEL 3 <<<
import { criarTela, poli, circulo, estrela, teia, caminho } from './formas.js';

const OSSO = '#F0E2BC', OSSO_S = '#B99A68';
const QUADROS = 4;
// forma: [caminho SVG, cor]. Todas ganham contorno único por trás. Centro (0,0) = centro de colisão.
const perna = (x, y, d, c, h = 26, l = 7) => [`M${x - l} ${y}L${x + l} ${y}L${x + l * 0.6 + d * 0.5} ${y + h * 0.5}L${x + l * 1.3 + d} ${y + h}L${x - l * 0.7 + d} ${y + h}L${x - l * 0.5 + d * 0.5} ${y + h * 0.5}Z`, c];

const BICHOS = {
  // Fera de quatro patas, corcunda, chifres em arco para a frente.
  perseguidor: {
    larg: 112, alt: 104, cy: 58, u: 0.56, contorno: '#B6A2FF', olho: '#5FFFE6', chao: 30, raioSombra: 32,
    partes(f) {
      const s = Math.sin(f / QUADROS * TAU) * 7, b = Math.cos(f / QUADROS * TAU) * 1.5, C = '#5440A0', S = '#31236E';
      return [
        perna(-18, 4, -s, S), perna(12, 4, s, S),
        [`M-26 ${-6 + b}Q-44 -10 -48 ${-32 + s * 0.5}Q-36 -22 -22 ${-16 + b}Z`, S],
        [`M-32 ${4 + b}Q-32 -18 -12 ${-24 + b}L-8 ${-34 + b}L0 ${-27 + b}L6 ${-37 + b}L13 ${-27 + b}Q28 -26 26 -8Q16 12 -6 8Q-22 14 -32 ${4 + b}Z`, C],
        [`M-32 ${4 + b}Q-10 0 26 -8Q16 12 -6 8Q-22 14 -32 ${4 + b}Z`, S],
        perna(-22, 2, s, C), perna(16, 2, -s, C),
        [`M17 ${-22 + b}Q8 ${-40 + b} 24 ${-52 + b}Q21 ${-38 + b} 29 ${-26 + b}Z`, OSSO_S],
        [`M12 ${-22 + b}L30 ${-27 + b}L48 ${-10 + b}L44 ${-3 + b}L36 ${-1 + b}L33 ${4 + b}L27 ${1 + b}L14 ${-3 + b}Z`, C],
        [`M14 ${-3 + b}L30 ${-8 + b}L48 ${-10 + b}L44 ${-3 + b}L36 ${-1 + b}L33 ${4 + b}L27 ${1 + b}Z`, S],
        [`M24 ${-24 + b}Q22 ${-44 + b} 44 ${-50 + b}Q35 ${-40 + b} 35 ${-22 + b}Z`, OSSO],
      ];
    },
    olhos: (f) => [[34, -14.5 + Math.cos(f / QUADROS * TAU) * 1.5, 4.6, 2.6, 0.35]],
  },
  // Lâmina viva: corpo fino, bípede, chifres longos para trás.
  veloz: {
    larg: 108, alt: 84, cy: 48, u: 0.5, contorno: '#8FF3FF', olho: '#FFE14D', chao: 27, raioSombra: 24,
    partes(f) {
      const a = f / QUADROS * TAU, s = Math.sin(a) * 13, b = Math.cos(a) * 2, C = '#2E7FB0', S = '#1B4C7C';
      return [
        perna(-4, 2, -s, S, 24, 5),
        [`M-10 ${-8 + b}Q-34 ${-6 + b} -50 ${-18 - s * 0.3}Q-32 ${4 + b} -8 ${4 + b}Z`, S],
        [`M8 ${-14 + b}Q-10 ${-26 + b} -32 ${-27 + b}Q-10 ${-16 + b} 6 ${-5 + b}Z`, OSSO_S],
        [`M-16 ${-4 + b}Q-8 ${-17 + b} 10 ${-15 + b}L50 ${-3 + b}L26 ${3 + b}Q6 ${10 + b} -10 ${6 + b}Z`, C],
        [`M-16 ${-4 + b}Q8 ${0 + b} 50 ${-3 + b}L26 ${3 + b}Q6 ${10 + b} -10 ${6 + b}Z`, S],
        perna(0, 3, s, C, 24, 5),
        [`M18 ${-12 + b}Q4 ${-32 + b} -20 ${-38 + b}Q4 ${-22 + b} 12 ${-7 + b}Z`, OSSO],
      ];
    },
    olhos: (f) => [[25, -7 + Math.cos(f / QUADROS * TAU) * 2, 5, 2.2, 0.2]],
  },
  // Montanha de ombros, chifres de touro largos, punhos no chão.
  brutamontes: {
    larg: 132, alt: 128, cy: 74, u: 0.78, contorno: '#FFA9C8', olho: '#FFB347', chao: 36, raioSombra: 44,
    partes(f) {
      const s = Math.sin(f / QUADROS * TAU) * 4, b = Math.abs(Math.cos(f / QUADROS * TAU)) * 2.5, C = '#71305F', S = '#451A40', K = '#240A26';
      return [
        [`M-20 14L-4 14L-5 ${36 - Math.max(0, s)}L-24 ${36 - Math.max(0, s)}Z`, S], [`M4 14L20 14L24 ${36 + Math.min(0, s)}L5 ${36 + Math.min(0, s)}Z`, S],
        [`M-44 ${-18 + b}Q-60 ${4 + b} -52 ${24 + s}L-56 ${34 + s}L-32 ${35 + s}L-34 ${16 + s}L-26 ${-4 + b}Z`, C], [`M44 ${-18 + b}Q60 ${4 + b} 52 ${24 - s}L56 ${34 - s}L32 ${35 - s}L34 ${16 - s}L26 ${-4 + b}Z`, S],
        [`M-46 ${-16 + b}Q-40 ${-44 + b} -14 ${-44 + b}L0 ${-50 + b}L14 ${-44 + b}Q40 ${-44 + b} 46 ${-16 + b}L30 ${22 + b}L0 ${29 + b}L-30 ${22 + b}Z`, C],
        [`M0 ${-50 + b}L14 ${-44 + b}Q40 ${-44 + b} 46 ${-16 + b}L30 ${22 + b}L0 ${29 + b}L8 ${-10 + b}Z`, S],
        [`M-15 ${-27 + b}Q-40 ${-24 + b} -48 ${-50 + b}Q-34 ${-38 + b} -11 ${-43 + b}Z`, OSSO], [`M15 ${-27 + b}Q40 ${-24 + b} 48 ${-50 + b}Q34 ${-38 + b} 11 ${-43 + b}Z`, OSSO_S],
        [`M-17 ${-42 + b}L0 ${-47 + b}L17 ${-42 + b}L13 ${-17 + b}L5 ${-8 + b}L-5 ${-8 + b}L-13 ${-17 + b}Z`, K],
        [`M-8 ${-13 + b}L-5 ${-21 + b}L-2 ${-13 + b}ZM8 ${-13 + b}L5 ${-21 + b}L2 ${-13 + b}Z`, OSSO],
      ];
    },
    olhos(f) { const b = Math.abs(Math.cos(f / QUADROS * TAU)) * 2.5; return [[-7, -30 + b, 4.8, 2.8, 0.45], [7, -30 + b, 4.8, 2.8, -0.45]]; },
  },
  // Chefe: colosso de pedra com máscara de ouro, coroa em zigurate e vitral no peito.
  guardiao: {
    larg: 196, alt: 218, cy: 128, u: 1.08, contorno: '#FFE3A0', olho: '#FF5A4D', chao: 62, raioSombra: 72,
    partes(f) {
      const s = Math.sin(f / QUADROS * TAU) * 5, b = Math.abs(Math.cos(f / QUADROS * TAU)) * 2.5, C = '#4C3F9C', S = '#2E2468', K = '#1A1244', O = '#E8B84B', OS = '#A87A24';
      return [
        [`M-36 26L-8 26L-9 ${62 - Math.max(0, s)}L-42 ${62 - Math.max(0, s)}Z`, C], [`M8 26L36 26L42 ${62 + Math.min(0, s)}L9 ${62 + Math.min(0, s)}Z`, S],
        [`M-40 48L-10 48L-10 54L-41 54ZM10 48L40 48L41 54L10 54Z`, O],
        [`M-62 ${-34 + b}Q-88 ${-4 + b} -80 ${30 + s}L-88 ${46 + s}L-76 ${44 + s}L-72 ${56 + s}L-64 ${45 + s}L-54 ${52 + s}L-54 ${28 + s}L-42 ${-6 + b}Z`, C],
        [`M62 ${-34 + b}Q88 ${-4 + b} 80 ${30 - s}L88 ${46 - s}L76 ${44 - s}L72 ${56 - s}L64 ${45 - s}L54 ${52 - s}L54 ${28 - s}L42 ${-6 + b}Z`, S],
        [`M-60 ${-40 + b}L-24 ${-56 + b}L24 ${-56 + b}L60 ${-40 + b}L44 ${30 + b}L0 ${44 + b}L-44 ${30 + b}Z`, C],
        [`M0 ${-56 + b}L24 ${-56 + b}L60 ${-40 + b}L44 ${30 + b}L0 ${44 + b}Z`, S],
        [`M-74 ${-26 + b}L-64 ${-58 + b}L-28 ${-62 + b}L-34 ${-32 + b}Z`, O], [`M74 ${-26 + b}L64 ${-58 + b}L28 ${-62 + b}L34 ${-32 + b}Z`, OS],
        [`M-62 ${-34 + b}L-57 ${-51 + b}L-40 ${-53 + b}L-44 ${-37 + b}Z`, '#5B2EE5'], [`M62 ${-34 + b}L57 ${-51 + b}L40 ${-53 + b}L44 ${-37 + b}Z`, '#17706F'],
        [`M-46 24L46 24L43 34L-43 34Z`, O],
        [`M0 ${-34 + b}L22 ${-8 + b}L0 ${20 + b}L-22 ${-8 + b}Z`, O], [`M0 ${-26 + b}L0 ${-8 + b}L-15 ${-8 + b}Z`, '#2EC4B6'], [`M0 ${-26 + b}L15 ${-8 + b}L0 ${-8 + b}Z`, '#5B2EE5'], [`M-15 ${-8 + b}L0 ${-8 + b}L0 ${12 + b}Z`, '#C1272D'], [`M15 ${-8 + b}L0 ${-8 + b}L0 ${12 + b}Z`, '#F5EFE0'],
        [`M-20 ${-78 + b}Q-56 ${-72 + b} -62 ${-112 + b}Q-42 ${-94 + b} -18 ${-96 + b}Z`, OSSO], [`M20 ${-78 + b}Q56 ${-72 + b} 62 ${-112 + b}Q42 ${-94 + b} 18 ${-96 + b}Z`, OSSO_S],
        [`M-24 ${-96 + b}L-18 ${-96 + b}L-18 ${-105 + b}L-11 ${-105 + b}L-11 ${-113 + b}L-5 ${-113 + b}L0 ${-122 + b}L5 ${-113 + b}L11 ${-113 + b}L11 ${-105 + b}L18 ${-105 + b}L18 ${-96 + b}L24 ${-96 + b}L22 ${-68 + b}L0 ${-46 + b}L-22 ${-68 + b}Z`, O],
        [`M0 ${-122 + b}L5 ${-113 + b}L11 ${-113 + b}L11 ${-105 + b}L18 ${-105 + b}L18 ${-96 + b}L24 ${-96 + b}L22 ${-68 + b}L0 ${-46 + b}Z`, OS],
        [`M-18 ${-88 + b}L-3 ${-82 + b}L-5 ${-73 + b}L-16 ${-76 + b}ZM18 ${-88 + b}L3 ${-82 + b}L5 ${-73 + b}L16 ${-76 + b}ZM-8 ${-64 + b}L8 ${-64 + b}L0 ${-54 + b}Z`, K],
      ];
    },
    olhos(f) { const b = Math.abs(Math.cos(f / QUADROS * TAU)) * 2.5; return [[-10, -80 + b, 4.5, 2.6, 0.35], [10, -80 + b, 4.5, 2.6, -0.35]]; },
  },
};

Object.assign(BICHOS, BICHOS3); // >>> NÍVEL 3 <<<

export class ArteInimigos {
  constructor() { this.suave = false; this.esc = 0; this.sprites = new Map(); this.elites = new Map(); this.ordem = new Int16Array(256); this.chave = new Float32Array(256); }
  preparar(escala) { // refaz o cache quando a tela muda de tamanho
    if (escala === this.esc) return; this.esc = escala; this.sprites.clear(); this.elites.clear(); this._status();
    for (const t in BICHOS) if (!CHEFES[t]) this.obter(t); // chefes são grandes: só quando aparecem
  }
  obter(tipo, elite = false) {
    const M = elite ? this.elites : this.sprites; let s = M.get(tipo); if (s) return s;
    const b = BICHOS[tipo] || BICHOS.perseguidor, def = INIMIGOS[tipo] || CHEFES[tipo], k = Math.min(3.2, this.esc * b.u * (CHEFES[tipo] ? 1.1 : elite ? 1.7 : 1.35));
    s = { b, r: def ? def.r : 15, w: b.larg * b.u, h: b.alt * b.u, cy: b.cy * b.u, dir: [], esq: [], claro: [], claroE: [] };
    for (let f = 0; f < QUADROS; f++) {
      const c = criarTela(b.larg * k, b.alt * k), g = c.getContext('2d'); g.scale(k, k); g.translate(b.larg / 2, b.cy); g.lineJoin = 'round';
      const P = b.partes(f);
      g.strokeStyle = elite ? '#FFCB52' : b.contorno; g.lineWidth = (elite ? 3.2 : 2.4) / b.u; for (const [d] of P) g.stroke(caminho(d));
      for (const [d, cor] of P) { g.fillStyle = cor; g.fill(caminho(d)); }
      const clarao = criarTela(c.width, c.height), q = clarao.getContext('2d'); q.drawImage(c, 0, 0); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = 0.68; q.fillStyle = '#FFF4F0'; q.fillRect(0, 0, c.width, c.height);
      for (const [x, y, rx, ry, a] of b.olhos(f)) { // olho com halo chapado em dois tons
        g.globalAlpha = 0.35; g.fillStyle = b.olho; g.beginPath(); g.ellipse(x, y, rx * 1.9, ry * 2.1, a, 0, TAU); g.fill(); g.globalAlpha = 1; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); g.fill(); g.fillStyle = '#FFFFFF'; g.beginPath(); g.ellipse(x, y, rx * 0.45, ry * 0.5, a, 0, TAU); g.fill();
      }
      s.dir[f] = c; s.claro[f] = clarao; s.esq[f] = espelhar(c); s.claroE[f] = espelhar(clarao);
    }
    M.set(tipo, s); return s;
  }
  _status() {
    const k = this.esc, R = 32, nova = (f) => { const c = criarTela(R * 2 * k, R * 2 * k), g = c.getContext('2d'); g.scale(k, k); g.translate(R, R); f(g); return c; };
    this.sombra = nova((g) => { g.scale(1, 0.42); circulo(g, 0, 0, 30); g.fillStyle = 'rgba(4,2,16,.5)'; g.fill(); });
    this.aura = nova((g) => { estrela(g, 0, 0, 31, 23, 12); g.fillStyle = 'rgba(232,184,75,.28)'; g.fill(); g.strokeStyle = '#FFD36E'; g.lineWidth = 2; g.stroke(); circulo(g, 0, 0, 20); g.lineWidth = 1.2; g.stroke(); });
    const halo = (c) => nova((g) => { estrela(g, 0, 0, 31, 22, 14); g.globalAlpha = 0.4; g.fillStyle = c; g.fill(); g.globalAlpha = 1; g.strokeStyle = c; g.lineWidth = 2; g.stroke(); }); this.halos = { cura: halo('#5FE39A'), invoca: halo('#B08CFF'), ataca: halo('#FF4B4F') };
    this.teia = nova((g) => { g.strokeStyle = '#F1E8FF'; g.lineWidth = 1.7; teia(g, 0, 0, 27, 8, 3); g.stroke(); });
    this.preso = nova((g) => { g.strokeStyle = '#2A1260'; g.lineWidth = 6; circulo(g, 0, 0, 24); g.stroke(); g.strokeStyle = '#D9BEFF'; g.lineWidth = 2.6; g.setLineDash([9, 5]); circulo(g, 0, 0, 24); g.stroke(); });
    this.gelo = nova((g) => { g.scale(1, 0.45); g.strokeStyle = '#9CC8FF'; g.lineWidth = 2.6; circulo(g, 0, 0, 27); g.stroke(); g.fillStyle = 'rgba(120,170,255,.16)'; g.fill(); g.lineWidth = 4; g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * TAU / 4; g.moveTo(Math.cos(a) * 27, Math.sin(a) * 27); g.lineTo(Math.cos(a) * 18, Math.sin(a) * 18); } g.stroke(); });
    this.fogo = nova((g) => { poli(g, [-9, 14, -12, 2, -5, -4, -3, -17, 5, -8, 11, -2, 9, 14], '#FF8A2B'); poli(g, [-4, 14, -6, 5, 0, -5, 6, 4, 4, 14], '#FFE48A'); });
    this.fenda = nova((g) => { g.scale(1, 0.5); estrela(g, 0, 0, 29, 17, 8); g.fillStyle = '#05020F'; g.fill(); g.strokeStyle = '#B79CFF'; g.lineWidth = 2.5; g.stroke(); });
  }
  // Desenha de cima para baixo na tela (y crescente) para a sobreposição ficar natural.
  desenhar(g, P, t, x0, y0, x1, y1) {
    const O = this.ordem, K = this.chave; let n = 0;
    for (let i = 0; i < P.n; i++) {
      const e = P.itens[i]; if (!e.vivo || e.x < x0 - 90 || e.x > x1 + 90 || e.y < y0 - 90 || e.y > y1 + 130) continue;
      const y = e.y + e.r; let k = n++ - 1; while (k >= 0 && K[k] > y) { K[k + 1] = K[k]; O[k + 1] = O[k]; k--; } K[k + 1] = y; O[k + 1] = i;
    }
    for (let i = 0; i < n; i++) this.um(g, P.itens[O[i]], t);
  }
  um(g, e, t) {
    const s = this.obter(e.tipo, e.elite && !e.chefe), incha = e.tipo === 'explosivo' && e.estado === 'carga' ? 1 + 0.35 * limitar(1 - e.estT / 0.8, 0, 1) : 1, z = e.r / s.r * incha, w = s.w * z, h = s.h * z, chao = s.b.chao * s.b.u * z, rs = s.b.raioSombra * s.b.u * z;
    let nasce = 1;
    if (e.nasce > 0) { nasce = limitar(1 - e.nasce / 0.5, 0, 1); const f = Math.min(1, nasce * 2.2) * rs * 1.25; g.drawImage(this.fenda, e.x - f, e.y + chao - f, f * 2, f * 2); }
    else g.drawImage(this.sombra, e.x - rs, e.y + chao - rs, rs * 2, rs * 2);
    if (e.elite) { const a = rs * (1.5 + Math.sin(t * 5 + e.id) * 0.06); g.drawImage(this.aura, e.x - a, e.y + chao - a * 0.5, a * 2, a); }
    if (e.lento > 0) g.drawImage(this.gelo, e.x - rs * 1.15, e.y + chao - rs * 1.15, rs * 2.3, rs * 2.3);
    // Preparação visível no chão: carmim = vai atacar, violeta = invoca, verde = cura.
    if (nasce === 1 && (e.estado === 'invoca' || e.estado === 'cura' || (e.chefe && (e.estado === 'carga' || e.estado === 'mira')))) { const a = rs * (1.35 + Math.sin(t * 14) * 0.08), h = e.estado === 'cura' ? this.halos.cura : e.estado === 'invoca' ? this.halos.invoca : this.halos.ataca; g.drawImage(h, e.x - a, e.y + chao - a * 0.5, a * 2, a); }
    const parado = e.preso > 0, f = parado ? 0 : Math.floor(t * (s.b.ritmo || (e.tipo === 'veloz' ? 14 : e.tipo === 'guardiao' ? 4 : 8)) + e.id * 0.7) % QUADROS;
    const esq = e.olhar < 0, clarao = e.flash > 0, img = clarao ? (esq ? s.claroE[f] : s.claro[f]) : (esq ? s.esq[f] : s.dir[f]);
    const armando = e.estado === 'mira' || e.estado === 'carga' ? Math.sin(t * 60) * 1.3 : 0; // treme ao preparar ataque
    if (nasce < 1) { const hh = h * nasce; g.globalAlpha = 0.35 + nasce * 0.65; g.drawImage(img, 0, 0, img.width, Math.max(1, img.height * nasce), e.x - w / 2, e.y + chao - hh + 2, w, hh); g.globalAlpha = 1; return; }
    if (clarao && (this.suave || e.chefe)) { g.drawImage(esq ? s.esq[f] : s.dir[f], e.x - w / 2 + armando, e.y - s.cy * z, w, h); g.globalAlpha = e.chefe ? 0.22 : 0.35; } // clarão atenuado: chefes apanham sem parar e não podem virar um borrão branco
    g.drawImage(img, e.x - w / 2 + armando, e.y - s.cy * z, w, h); g.globalAlpha = 1;
    if (e.teia > 0) { const a = Math.max(20, Math.min(w, h) * 0.55); g.globalAlpha = 0.8; g.drawImage(this.teia, e.x - a, e.y - a * 0.9, a * 2, a * 2); g.globalAlpha = 1; }
    if (parado) { const a = Math.max(w, h) * 0.55; g.drawImage(this.preso, e.x - a, e.y - a, a * 2, a * 2); }
    if (e.queima > 0) { const a = 13 * Math.min(1.8, z * (s.r / 15)) * (1 + Math.sin(t * 22 + e.id) * 0.14); g.drawImage(this.fogo, e.x - a * 0.4, e.y - s.cy * z * 0.5 - a, a * 2, a * 2); g.drawImage(this.fogo, e.x - a * 1.7, e.y - a * 0.5, a * 1.5, a * 1.5); }
    if (!e.chefe && e.vida < e.vidaMax && (e.elite || e.tipo === 'brutamontes')) {
      const l = Math.max(34, w * 0.62), x = e.x - l / 2, y = e.y - s.cy * z - 7; g.fillStyle = '#0B0820'; g.fillRect(x - 2, y - 2, l + 4, 8); g.fillStyle = e.elite ? '#E8B84B' : '#FF7BA8'; g.fillRect(x, y, l * limitar(e.vida / e.vidaMax, 0, 1), 4);
    }
  }
}
// Criatura parada num canvas da interface (códex). silhueta = ainda não vista.
export function desenharBicho(c, arte, tipo, silhueta) {
  const s = arte.obter(tipo).dir[0], g = c.getContext('2d'), k = Math.min(c.width / s.width, c.height / s.height), w = s.width * k, h = s.height * k;
  g.clearRect(0, 0, c.width, c.height); g.drawImage(s, (c.width - w) / 2, (c.height - h) / 2, w, h);
  if (silhueta) { g.globalCompositeOperation = 'source-in'; g.fillStyle = '#3A3070'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; }
}
function espelhar(c) { const o = criarTela(c.width, c.height), g = o.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); return o; }
export const TIPOS_DESENHADOS = Object.keys(BICHOS);
