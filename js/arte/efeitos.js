// Magias, zonas, avisos de perigo, gemas e partículas. Formas repetidas vêm de carimbos em cache por cor.
import { TAU, limitar } from '../util.js';
import { CARIMBOS3, PX3, ZONAS3, EFEITOS3, HOSTIS } from './nivel3.js'; // >>> NÍVEL 3 <<<
import { CARIMBOS4, PX4, METADE4, ZONAS4, HOSTIS4 } from './mundo3.js';
import * as NOVAS from './magias_novas.js'; import * as LOJA from './magias_loja.js';
import * as DEUSES from './magias_deuses.js';
import { desenharCabecaDullahan } from './criaturas_chefes.js';
import { fantasma } from './cacador.js';
import { criarTela, poli, losango, circulo, estrela, teia, sol } from './formas.js';

export const PERIGO = '#FF4B4F', PERIGO_FUNDO = '#C1272D';

const DESENHOS = { // cada carimbo ocupa um quadrado de -1.5..1.5 raios; ponta para a direita
  dardo(g, c) { g.globalAlpha = 0.35; poli(g, [-1.5, 0, 0.3, -0.62, 0.3, 0.62], c); g.globalAlpha = 1; poli(g, [-0.95, 0, 0.25, -0.58, 1.4, 0, 0.25, 0.58], '#1A0F45'); poli(g, [-0.75, 0, 0.25, -0.44, 1.18, 0, 0.25, 0.44], c); poli(g, [-0.3, 0, 0.3, -0.18, 0.95, 0, 0.3, 0.18], '#FFFFFF'); },
  lamina(g, c) { for (const [k, cor, e] of [[1, '#06363F', 0.14], [1, c, 0], [0.62, '#FFFFFF', -0.06]]) { g.fillStyle = cor; g.beginPath(); g.moveTo(-0.5 - e, -1.25 * k - e); g.quadraticCurveTo(1.55 * (0.55 + 0.45 * k) + e, 0, -0.5 - e, 1.25 * k + e); g.quadraticCurveTo(0.55 * (1.55 - 0.55 * k) + 0.1, 0, -0.5 - e, -1.25 * k - e); g.fill(); } g.globalAlpha = 0.4; g.strokeStyle = c; g.lineWidth = 0.1; g.beginPath(); g.moveTo(-1.4, -0.6); g.lineTo(-0.3, -0.45); g.moveTo(-1.4, 0.55); g.lineTo(-0.3, 0.4); g.stroke(); },
  orbita(g, c) { losango(g, 0, 0, 1.3); g.fillStyle = '#10214F'; g.fill(); losango(g, 0, 0, 1.08); g.fillStyle = c; g.fill(); poli(g, [0, -1.08, 1.08, 0, 0, 1.08], 'rgba(20,40,110,.35)'); losango(g, 0, 0, 0.42); g.fillStyle = '#FFFFFF'; g.fill(); },
  salto(g, c) { estrela(g, 0, 0, 1.3, 0.5, 4); g.fillStyle = '#1A0F45'; g.fill(); estrela(g, 0, 0, 1.08, 0.4, 4); g.fillStyle = c; g.fill(); circulo(g, 0, 0, 0.36); g.fillStyle = '#FFFFFF'; g.fill(); },
  fragmento(g, c) { poli(g, [1.3, 0, -0.9, -0.85, -0.5, 0, -0.9, 0.85], '#1A0F45'); poli(g, [1.05, 0, -0.68, -0.6, -0.34, 0, -0.68, 0.6], c); poli(g, [0.85, 0, -0.4, -0.12, -0.25, 0.12], '#FFFFFF'); },
  inimigo(g) { estrela(g, 0, 0, 1.45, 0.98, 8); g.fillStyle = '#3A0610'; g.fill(); estrela(g, 0, 0, 1.24, 0.86, 8); g.fillStyle = '#E3323A'; g.fill(); circulo(g, 0, 0, 0.62); g.fillStyle = '#FFB3A0'; g.fill(); circulo(g, 0, 0, 0.4); g.fillStyle = '#FFFFFF'; g.fill(); },
  inimigoAlt(g) { estrela(g, 0, 0, 1.45, 0.98, 8); g.fillStyle = '#06123F'; g.fill(); estrela(g, 0, 0, 1.2, 0.8, 8); g.fillStyle = '#FFE23D'; g.fill(); circulo(g, 0, 0, 0.55); g.fillStyle = '#06123F'; g.fill(); circulo(g, 0, 0, 0.3); g.fillStyle = '#FFFFFF'; g.fill(); },
  xp(g, c) { losango(g, 0, 0, 1, 1.35); g.fillStyle = '#07222E'; g.fill(); losango(g, 0, 0, 0.78, 1.1); g.fillStyle = c; g.fill(); poli(g, [0, -1.1, 0.78, 0, 0, 1.1], 'rgba(5,50,70,.4)'); poli(g, [0, -0.8, -0.5, 0, 0, -0.1], '#E9FFFB'); },
  essencia(g, c) { circulo(g, 0, 0, 1.3); g.fillStyle = '#4A2E08'; g.fill(); circulo(g, 0, 0, 1.1); g.fillStyle = c; g.fill(); estrela(g, 0, 0, 0.95, 0.36, 4); g.fillStyle = '#FFF6DC'; g.fill(); },
  teia(g, c) { circulo(g, 0, 0, 1); g.fillStyle = c; g.globalAlpha = 0.17; g.fill(); g.globalAlpha = 0.95; g.strokeStyle = c; g.lineWidth = 0.028; teia(g, 0, 0, 1, 11, 5); g.stroke(); g.globalAlpha = 1; for (let i = 0; i < 11; i++) { losango(g, Math.cos(i * TAU / 11), Math.sin(i * TAU / 11), 0.05); g.fillStyle = '#FFF0C4'; g.fill(); } },
  sol(g, c) { circulo(g, 0, 0, 1); g.fillStyle = c; g.globalAlpha = 0.13; g.fill(); g.globalAlpha = 0.85; g.strokeStyle = c; g.lineWidth = 0.022; circulo(g, 0, 0, 0.99); g.stroke(); circulo(g, 0, 0, 0.84); g.stroke(); for (let i = 0; i < 24; i++) { const a = i * TAU / 24, q = i % 2 ? 0.87 : 0.84; poli(g, [Math.cos(a - 0.07) * q, Math.sin(a - 0.07) * q, Math.cos(a + 0.07) * q, Math.sin(a + 0.07) * q, Math.cos(a) * 0.97, Math.sin(a) * 0.97], c); } estrela(g, 0, 0, 0.8, 0.56, 12); g.globalAlpha = 0.5; g.stroke(); g.globalAlpha = 1; },
  solForte(g, c) { estrela(g, 0, 0, 0.99, 0.62, 16); g.fillStyle = c; g.globalAlpha = 0.3; g.fill(); g.globalAlpha = 0.9; g.strokeStyle = '#FFF3CF'; g.lineWidth = 0.025; g.stroke(); g.globalAlpha = 1; },
  rastro(g, c) { g.globalAlpha = 0.34; estrela(g, 0, 0, 1, 0.8, 9); g.fillStyle = c; g.fill(); g.globalAlpha = 0.55; estrela(g, 0, 0, 0.6, 0.4, 7); g.fill(); g.globalAlpha = 1; },
  tornado(g, c) { g.globalAlpha = 0.16; circulo(g, 0, 0, 1); g.fillStyle = c; g.fill(); g.globalAlpha = 0.95; g.strokeStyle = c; g.lineCap = 'round'; for (let b = 0; b < 3; b++) { g.beginPath(); for (let i = 0; i <= 18; i++) { const k = i / 18, a = b * TAU / 3 + k * 3.6; g.lineTo(Math.cos(a) * k * 0.95, Math.sin(a) * k * 0.95); } g.lineWidth = b ? 0.09 : 0.14; g.stroke(); } circulo(g, 0, 0, 0.13); g.fillStyle = '#FFFFFF'; g.fill(); g.globalAlpha = 1; },
  faisca(g, c) { losango(g, 0, 0, 1); g.fillStyle = c; g.fill(); },
  clarao(g, c) { estrela(g, 0, 0, 1.4, 0.4, 4); g.fillStyle = c; g.fill(); estrela(g, 0, 0, 0.85, 0.3, 4); g.fillStyle = '#FFFFFF'; g.fill(); },
  estouro(g, c) { estrela(g, 0, 0, 1, 0.72, 11); g.fillStyle = c; g.globalAlpha = 0.5; g.fill(); estrela(g, 0, 0, 0.66, 0.42, 9, 0.3); g.fillStyle = '#FFF3CF'; g.globalAlpha = 0.6; g.fill(); g.globalAlpha = 1; },
  escudo(g, c) { circulo(g, 0, 0, 0.98); g.strokeStyle = c; g.lineWidth = 0.07; g.stroke(); circulo(g, 0, 0, 0.84); g.lineWidth = 0.025; g.stroke(); g.globalAlpha = 0.13; g.fillStyle = c; g.fill(); g.globalAlpha = 1; for (let i = 0; i < 8; i++) { const a = i * TAU / 8; losango(g, Math.cos(a) * 0.91, Math.sin(a) * 0.91, 0.12); g.fillStyle = '#FFF6DC'; g.fill(); } },
  nivel(g, c) { sol(g, 0, 0, 1, 16, c, '#F5EFE0', c); g.globalCompositeOperation = 'destination-out'; circulo(g, 0, 0, 0.62); g.fill(); g.globalCompositeOperation = 'source-over'; },
};
// --- Nível 2: campo de tempo e ponteiro ---
DESENHOS.ampulheta = (g, c) => {
  circulo(g, 0, 0, 1); g.fillStyle = c; g.globalAlpha = 0.1; g.fill(); g.strokeStyle = c; g.globalAlpha = 0.85; g.lineWidth = 0.018; circulo(g, 0, 0, 0.985); g.stroke(); g.globalAlpha = 0.45; g.lineWidth = 0.01; circulo(g, 0, 0, 0.86); g.stroke();
  for (let i = 0; i < 12; i++) { const a = i * TAU / 12, x = Math.cos(a), y = Math.sin(a), q = i % 3 ? 0.9 : 0.78; g.globalAlpha = i % 3 ? 0.5 : 0.8; g.lineWidth = i % 3 ? 0.014 : 0.026; g.beginPath(); g.moveTo(x * q, y * q); g.lineTo(x * 0.97, y * 0.97); g.stroke(); }
  g.globalAlpha = 0.5; g.lineWidth = 0.014; g.beginPath(); g.moveTo(-0.16, -0.24); g.lineTo(0.16, -0.24); g.lineTo(-0.16, 0.24); g.lineTo(0.16, 0.24); g.closePath(); g.stroke(); poli(g, [-0.1, 0.24, 0.1, 0.24, 0, 0.1], '#FFE0A0'); g.globalAlpha = 1;
};
DESENHOS.ponteiro = (g, c) => { poli(g, [0, -0.045, 0.62, -0.02, 0.8, 0, 0.62, 0.02, 0, 0.045], c); losango(g, 0.6, 0, 0.07); g.fill(); };
for (const h of HOSTIS4) HOSTIS.add(h);
Object.assign(DESENHOS, CARIMBOS3, CARIMBOS4, NOVAS.CARIMBOS, LOJA.CARIMBOS, DEUSES.CARIMBOS); // >>> NÍVEL 3 <<<
const EM_PE = new Set(['torreta', 'automato', 'gato', 'mascaras', 'sonho', 'martelo', 'familiar', 'totem']);
const ZONAS_R2 = { ...NOVAS.ZONAS, ...LOJA.ZONAS, ...DEUSES.ZONAS }, EFEITOS_R2 = { ...NOVAS.EFEITOS, ...LOJA.EFEITOS, ...DEUSES.EFEITOS };
const PX = { teia: 130, sol: 170, solForte: 150, rastro: 40, tornado: 64, estouro: 90, escudo: 64, nivel: 110, faisca: 8, ampulheta: 190, ponteiro: 110, ...PX3, ...PX4, ...NOVAS.PX, ...LOJA.PX, ...DEUSES.PX, xp: 16, essencia: 18, lamina: 36 };
const METADE = { teia: 1.06, sol: 1.03, solForte: 1.03, rastro: 1.03, tornado: 1.05, estouro: 1.03, escudo: 1.06, ampulheta: 1.02, ponteiro: 1, poca: 1.02, geloLiso: 1.02, areiaMovedica: 1.02, brasaChao: 1.02, nivel: 1.03, faisca: 1, ...METADE4 };

export class ArteEfeitos {
  constructor() { this.reduzido = false; this.daltonico = false; this.cache = new Map(); this.esc = 1; this.traje = ''; }
  tem(nome) { return !!DESENHOS[nome]; }
  preparar(escala) { if (escala !== this.esc) { this.esc = escala; this.cache.clear(); } }
  carimbo(nome, cor) { // Map aninhado: evita criar string de chave a cada quadro
    let m = this.cache.get(nome); if (!m) this.cache.set(nome, m = new Map());
    let c = m.get(cor); if (c) return c;
    const R = (PX[nome] || 24) * this.esc, q = METADE[nome] || 1.5; c = criarTela(R * 2 * q, R * 2 * q); const g = c.getContext('2d');
    g.scale(c.width / 2 / q, c.height / 2 / q); g.translate(q, q); g.lineJoin = 'round'; DESENHOS[nome](g, cor); c.q = q; m.set(cor, c); return c;
  }
  por(g, nome, cor, x, y, r, ang = 0, alfa = 1) {
    const c = this.carimbo(nome, cor), R = r * c.q; g.globalAlpha = alfa;
    if (ang) { g.save(); g.translate(x, y); g.rotate(ang); g.drawImage(c, -R, -R, R * 2, R * 2); g.restore(); } else g.drawImage(c, x - R, y - R, R * 2, R * 2);
  }
  zonas(g, P, t, camada = 0) { // 0: magias no chão; 1: perigos, por cima delas; 2: aliados em pé, na altura das criaturas
    for (let i = 0; i < P.n; i++) {
      const z = P.itens[i]; if (!z.vivo || (HOSTIS.has(z.tipo) ? 1 : EM_PE.has(z.tipo) ? 2 : 0) !== camada) continue;
      const abre = Math.min(1, z.t / 0.16), fim = z.dur > 0 && z.dur < 900 ? limitar((z.dur - z.t) / 0.45, 0, 1) : 1, r = z.r * (0.55 + 0.45 * abre);
      if (z.tipo === 'teia') this.por(g, 'teia', z.cor, z.x, z.y, r, z.ang, 0.85 * fim);
      else if (z.tipo === 'sol') { this.por(g, 'sol', z.cor, z.x, z.y, r, t * 0.35, 0.95 * fim); if (z.a > 0.02) this.por(g, 'solForte', z.cor, z.x, z.y, r * (0.72 + 0.28 * z.a), -t * 0.5, z.a * 0.75 * fim); }
      else if (z.tipo === 'ampulheta') { this.por(g, 'ampulheta', z.cor, z.x, z.y, r, 0, 0.8 * fim); this.por(g, 'ponteiro', z.cor, z.x, z.y, r, t * 0.5 + z.ang, 0.4 * fim); this.por(g, 'ponteiro', z.cor, z.x, z.y, r * 0.66, t * 0.07 + z.ang, 0.4 * fim); for (let q = 0; q < 6; q++) { const k = (t * 0.22 + q / 6) % 1, a = q * 2.4 + z.ang; this.por(g, 'faisca', '#FFE0A0', z.x + Math.cos(a) * r * 0.6, z.y + Math.sin(a) * r * 0.5 + (k - 0.5) * 60, 2.6, 0, Math.sin(k * Math.PI) * 0.55 * fim); } }
      else if (z.tipo === 'clone' || z.tipo === 'onda' || z.tipo === 'feixe') continue; // desenhados em outra camada
      else if (ZONAS_R2[z.tipo]) ZONAS_R2[z.tipo](this, g, z, t, fim);
      else if (ZONAS4[z.tipo]) ZONAS4[z.tipo](this, g, z, t, fim);
      else if (ZONAS3[z.tipo]) ZONAS3[z.tipo](this, g, z, t, fim); // >>> NÍVEL 3 <<<
      else if (z.tipo === 'tornado') this.por(g, 'tornado', z.cor, z.x, z.y, r, t * 9 + z.ang, 0.75 * fim);
      else this.por(g, 'rastro', z.cor, z.x, z.y, r, z.ang, 0.8 * fim);
    }
    g.globalAlpha = 1;
  }
  // Ilusão do caçador: chapada na cor da magia, cortada em faixas, sem rosto nem círculo dourado. Acelera o tremor antes de sumir.
  clones(g, P, t, patrono) {
    for (let i = 0; i < P.n; i++) {
      const z = P.itens[i]; if (!z.vivo || z.tipo !== 'clone') continue; const resta = z.dur - z.t, abre = Math.min(1, z.t / 0.2), c = fantasma(patrono, z.cor, this.esc, this.traje), treme = Math.sin(t * 31 + z.id) * 1.4, al = (0.62 + Math.sin(t * (resta < 0.7 ? 34 : 9) + z.id) * 0.16) * abre;
      g.globalAlpha = 0.7 * abre; g.strokeStyle = z.cor; g.lineWidth = 1.8; g.setLineDash([5, 6]); g.lineDashOffset = t * 24; g.beginPath(); g.ellipse(z.x, z.y + 13, 24, 12, 0, 0, TAU); g.stroke(); g.setLineDash([]);
      g.globalAlpha = al * 0.35; g.drawImage(c, z.x - 35 - 6 + treme, z.y - 65, 70, 84); g.globalAlpha = al; g.drawImage(c, z.x - 35 + treme, z.y - 65 + (1 - abre) * 12, 70, 84);
    }
    g.globalAlpha = 1;
  }
  // Modo daltônico: azul-escuro com listras amarelas, contorno tracejado e "!" — forma e brilho, não só matiz.
  telegraphsAlt(g, P, t) {
    if (!this.listras) { const c = criarTela(28, 28), q = c.getContext('2d'); q.strokeStyle = '#FFE23D'; q.lineWidth = 7; q.beginPath(); for (const o of [-28, 0, 28]) { q.moveTo(o - 4, 32); q.lineTo(o + 32, -4); } q.stroke(); this.listras = g.createPattern(c, 'repeat'); }
    g.lineJoin = 'miter';
    for (let i = 0; i < P.n; i++) {
      const q = P.itens[i]; if (!q.vivo) continue; const k = limitar(q.t / q.dur, 0, 1), L = q.comp, h = q.larg / 2, linha = q.tipo === 'linha';
      const forma = (f) => { g.beginPath(); if (linha) g.rect(0, -h, L * f, h * 2); else g.arc(0, 0, q.r * f, 0, TAU); };
      g.save(); g.translate(q.x, q.y); if (linha) g.rotate(q.ang);
      forma(1); g.fillStyle = '#0B2A8F'; g.globalAlpha = 0.55; g.fill(); g.fillStyle = this.listras; g.globalAlpha = 0.28; g.fill(); forma(k); g.globalAlpha = 0.62; g.fill();
      g.globalAlpha = 1; forma(1); g.strokeStyle = '#06123F'; g.lineWidth = 8; g.stroke(); g.setLineDash([16, 9]); g.lineDashOffset = -t * 30; g.strokeStyle = '#FFF27A'; g.lineWidth = 4; g.stroke(); g.setLineDash([]);
      if (linha) { g.translate(Math.min(L / 2, 130), 0); g.rotate(-q.ang); }
      const m = Math.min(24, (linha ? h : q.r) * 0.85); poli(g, [0, -m * 1.15, m * 1.1, m * 0.8, -m * 1.1, m * 0.8], '#FFF27A'); g.strokeStyle = '#06123F'; g.lineWidth = 3; g.stroke();
      poli(g, [-m * 0.15, -m * 0.5, m * 0.15, -m * 0.5, m * 0.09, m * 0.22, -m * 0.09, m * 0.22], '#06123F'); g.fillRect(-m * 0.12, m * 0.35, m * 0.24, m * 0.24); g.restore();
    }
    g.globalAlpha = 1;
  }
  telegraphs(g, P, t) {
    if (this.daltonico) { this.telegraphsAlt(g, P, t); return; } // perigo: sempre carmim, borda clara, preenche até o golpe
    for (let i = 0; i < P.n; i++) {
      const q = P.itens[i]; if (!q.vivo) continue; const k = limitar(q.t / q.dur, 0, 1), pulsa = 0.75 + Math.sin(t * 18) * 0.25;
      if (q.tipo === 'linha') {
        const L = q.comp, h = q.larg / 2; g.save(); g.translate(q.x, q.y); g.rotate(q.ang);
        g.fillStyle = PERIGO_FUNDO; g.globalAlpha = 0.34; g.fillRect(0, -h, L, h * 2); g.fillStyle = PERIGO; g.globalAlpha = 0.42; g.fillRect(0, -h, L * k, h * 2);
        g.globalAlpha = 0.85; g.fillStyle = '#FFD9CF'; for (let x = 24; x < L - 8; x += 44) { poli(g, [x, -h * 0.42, x + 11, 0, x, h * 0.42, x + 6, h * 0.42, x + 17, 0, x + 6, -h * 0.42]); g.fill(); }
        g.globalAlpha = 1; g.strokeStyle = '#2A0410'; g.lineWidth = 6; g.strokeRect(0, -h, L, h * 2); g.strokeStyle = PERIGO; g.lineWidth = 3; g.strokeRect(0, -h, L, h * 2); g.restore();
      } else {
        g.fillStyle = PERIGO_FUNDO; g.globalAlpha = 0.34; circulo(g, q.x, q.y, q.r); g.fill(); g.fillStyle = PERIGO; g.globalAlpha = 0.42; circulo(g, q.x, q.y, q.r * k); g.fill();
        g.globalAlpha = 1; circulo(g, q.x, q.y, q.r); g.strokeStyle = '#2A0410'; g.lineWidth = 6; g.stroke(); g.strokeStyle = PERIGO; g.lineWidth = 3; g.stroke();
        g.globalAlpha = pulsa; g.fillStyle = '#FFD9CF'; for (let a = 0; a < 4; a++) { const c = a * TAU / 4 + TAU / 8, x = q.x + Math.cos(c) * q.r * 0.8, y = q.y + Math.sin(c) * q.r * 0.8, ux = Math.cos(c), uy = Math.sin(c); poli(g, [x - ux * 12, y - uy * 12, x + uy * 7, y - ux * 7, x - uy * 7, y + ux * 7]); g.fill(); }
      }
    }
    g.globalAlpha = 1;
  }
  gemas(g, P, t) {
    for (let i = 0; i < P.n; i++) {
      const q = P.itens[i]; if (!q.vivo) continue; let y = q.y + Math.sin(t * 4 + q.x) * 2;
      if (q.expira > 0) { // chuva de essência: cai com um risco de luz, brilha no chão e pisca nos 2 s finais
        const cai = limitar(1 - q.t / 0.4, 0, 1), resta = q.expira - q.t; if (cai > 0) { const h = cai * cai * 240; g.globalAlpha = 0.5 * cai; g.fillStyle = '#FFE9A8'; g.fillRect(q.x - 2, y - h - 70, 4, 70); y -= h; } else if (!this.reduzido) this.por(g, 'clarao', '#FFC74A', q.x, y, 15 + Math.sin(t * 5 + q.x) * 2.5, t * 0.7, 0.5);
        const al = resta < 2 && Math.sin(t * 20) < 0 ? 0.25 : 1; this.por(g, 'essencia', '#FFC74A', q.x, y, q.valor >= 5 ? 11 : 9, 0, al); continue;
      }
      if (q.tipo === 'xp') this.por(g, 'xp', '#3BE0CC', q.x, y, q.valor >= 20 ? 12 : q.valor >= 4 ? 9 : 6.5); else this.por(g, 'essencia', '#F2B93F', q.x, y, q.valor >= 5 ? 10 : 7.5);
    }
  }
  projeteis(g, P, t) {
    for (let i = 0; i < P.n; i++) {
      const p = P.itens[i]; if (!p.vivo) continue; const f = DESENHOS[p.forma] ? p.forma : 'dardo';
      const a = f === 'orbita' ? t * 4 + p.ang : Math.abs(p.vx) + Math.abs(p.vy) > 1 ? Math.atan2(p.vy, p.vx) : p.ang;
      if (f === 'estilhaco') { // >>> NÍVEL 3 <<< voa em arco: sombra no chão, corpo em p.b
        g.globalAlpha = 0.45; g.fillStyle = '#05020F'; g.beginPath(); g.ellipse(p.x, p.y, p.r * 0.95, p.r * 0.5, 0, 0, TAU); g.fill(); this.por(g, f, p.cor, p.x, p.y - p.b, p.r * (1.15 + p.b * 0.004), t * 9 + i); continue;
      }
      this.por(g, f, p.cor, p.x, p.y, p.r * (f === 'dardo' ? 1.5 : 1.15), a || 0.001);
    }
    g.globalAlpha = 1;
  }
  // Segunda passada dos avisos, sobre criaturas e efeitos: só o traço, para o perigo nunca sumir no meio da luta.
  contornos(g, P, t) {
    const d = this.daltonico; if (d) { g.setLineDash([16, 9]); g.lineDashOffset = -t * 30; } g.lineWidth = 2.5; g.strokeStyle = d ? '#FFF27A' : '#FF8A80';
    for (let i = 0; i < P.n; i++) { const q = P.itens[i]; if (!q.vivo) continue; g.globalAlpha = 0.45 + 0.5 * limitar(q.t / q.dur, 0, 1); if (q.tipo === 'linha') { const c = Math.cos(q.ang), s = Math.sin(q.ang), h = q.larg / 2, L = q.comp; g.beginPath(); g.moveTo(q.x - s * h, q.y + c * h); g.lineTo(q.x + c * L - s * h, q.y + s * L + c * h); g.lineTo(q.x + c * L + s * h, q.y + s * L - c * h); g.lineTo(q.x + s * h, q.y - c * h); g.closePath(); } else circulo(g, q.x, q.y, q.r); g.stroke(); }
    g.setLineDash([]); g.globalAlpha = 1;
  }
  projInimigos(g, P, t) { // bomba: voa em arco (q.alt), com sombra onde cai; guiado (q.guia): fogo-fátuo
    const nome = this.daltonico ? 'inimigoAlt' : 'inimigo';
    for (let i = 0; i < P.n; i++) {
      const p = P.itens[i]; if (!p.vivo) continue; const alt = p.bomba > 0 ? p.alt || 0 : 0, r = p.r * (1.12 + Math.sin(t * 16 + i) * 0.1) * (1 + alt * 0.003);
      if (p.bomba > 0) { g.globalAlpha = 0.5; g.fillStyle = '#05020F'; g.beginPath(); g.ellipse(p.x, p.y, p.r * 1.2, p.r * 0.6, 0, 0, TAU); g.fill(); this.por(g, this.daltonico ? nome : 'bomba', p.cor, p.x, p.y - alt, r * 1.15, t * 6); }
      else if (p.r === 16 && p.cor === '#D8FFB0') { this.por(g, nome, '#E3323A', p.x, p.y, r * 1.5, t * 5); desenharCabecaDullahan(g, p.x, p.y, p.t, p.r * 1.35); } // sobre o brilho vermelho de tiro: continua lendo como perigo
      else if (p.guia > 0) this.por(g, 'fogoFatuo', this.daltonico ? '#FFE23D' : p.cor, p.x, p.y, r * 1.35, Math.atan2(p.vy, p.vx) + Math.sin(t * 9 + i) * 0.18);
      else this.por(g, nome, '#E3323A', p.x, p.y, r, t * 5);
    }
    g.globalAlpha = 1;
  }
  efeitos(g, P) {
    for (let i = 0; i < P.n; i++) {
      const e = P.itens[i]; if (!e.vivo) continue; const k = limitar(e.t / e.dur, 0, 1), s = (1 - k) * (this.reduzido ? 0.5 : 1), sai = 1 - (1 - k) * (1 - k) * (1 - k);
      switch (e.tipo) {
        case 'nova': { const r = Math.max(1, e.r * k), s = (1 - k * k) * (this.reduzido ? 0.5 : 1); // linear: coincide com o alcance real do golpe
          g.fillStyle = e.cor; g.globalAlpha = 0.14 * s; circulo(g, e.x, e.y, r); g.fill(); g.strokeStyle = e.cor; g.globalAlpha = 0.9 * s; g.lineWidth = 3 + 6 * s; g.stroke(); g.strokeStyle = '#FFFFFF'; g.globalAlpha = 0.7 * s; g.lineWidth = 1.5; g.stroke(); for (let a = 0; a < 12; a++) { const c = a * TAU / 12 + e.semente, ux = Math.cos(c), uy = Math.sin(c); g.globalAlpha = s * 0.9; poli(g, [e.x + ux * r * 1.06, e.y + uy * r * 1.06, e.x + ux * r * 0.94 - uy * 6, e.y + uy * r * 0.94 + ux * 6, e.x + ux * r * 0.94 + uy * 6, e.y + uy * r * 0.94 - ux * 6], e.cor); } break; }
        case 'raio': {
          const dx = e.x2 - e.x, dy = e.y2 - e.y, d = Math.hypot(dx, dy) || 1, n = Math.max(3, Math.min(12, Math.round(d / 22))), nx = -dy / d, ny = dx / d;
          g.beginPath(); g.moveTo(e.x, e.y); for (let a = 1; a < n; a++) { const o = Math.sin(e.semente * 9.7 + a * 12.9 + Math.floor(e.t * 30) * 4.1) * 11; g.lineTo(e.x + dx * a / n + nx * o, e.y + dy * a / n + ny * o); } g.lineTo(e.x2, e.y2);
          g.lineJoin = 'miter'; g.globalAlpha = s * 0.35; g.strokeStyle = e.cor; g.lineWidth = 11; g.stroke(); g.globalAlpha = Math.min(1, s * 1.5); g.lineWidth = 4.5; g.stroke(); g.strokeStyle = '#FFFFFF'; g.lineWidth = 1.8; g.stroke(); this.por(g, 'clarao', e.cor, e.x2, e.y2, 10 * s + 3, e.semente, s); break;
        }
        case 'raioCeu': { // raio vertical de Iansã: entra pelo alto e marca o chão
          g.beginPath(); g.moveTo(e.x + Math.sin(e.semente) * 60, e.y - 520); for (let a = 1; a < 9; a++) g.lineTo(e.x + Math.sin(e.semente * 3.1 + a * 7.7) * 26 * (1 - a / 9) + Math.sin(e.semente) * 60 * (1 - a / 9), e.y - 520 + a * 520 / 9); g.lineTo(e.x, e.y);
          g.lineJoin = 'miter'; g.strokeStyle = e.cor; g.globalAlpha = s * 0.3; g.lineWidth = 15; g.stroke(); g.globalAlpha = s; g.lineWidth = 5.5; g.stroke(); g.strokeStyle = '#FFFFFF'; g.lineWidth = 2.2; g.stroke();
          g.strokeStyle = e.cor; g.lineWidth = 3 * s + 0.5; g.globalAlpha = s * 0.9; circulo(g, e.x, e.y, Math.max(1, e.r * (0.4 + 0.6 * sai))); g.stroke(); g.globalAlpha = s * 0.18; g.fillStyle = e.cor; g.fill(); this.por(g, 'clarao', e.cor, e.x, e.y, 17 * s + 2, e.semente, s); break;
        }
        case 'pilar': case 'golpeLinha': case 'cura': case 'meteoro': EFEITOS3[e.tipo](this, g, e, k, s, sai); break; // >>> NÍVEL 3 <<<
        case 'explosao': this.por(g, 'estouro', e.cor, e.x, e.y, Math.max(2, e.r * (0.35 + 0.65 * sai)), e.semente, 0.75 * s); circulo(g, e.x, e.y, Math.max(1, e.r * sai)); g.strokeStyle = e.cor; g.lineWidth = 4 * s + 0.5; g.globalAlpha = 0.85 * s; g.stroke(); break;
        case 'morte': { g.globalAlpha = s * 0.8; circulo(g, e.x, e.y, e.r * (0.6 + sai * 0.9)); g.strokeStyle = e.cor; g.lineWidth = 3.5 * s + 0.2; g.stroke(); for (let a = 0; a < 5; a++) { const c = a * TAU / 5 + e.semente, r = e.r * (0.3 + sai * 1.3); this.por(g, 'faisca', e.cor, e.x + Math.cos(c) * r, e.y + Math.sin(c) * r - sai * 8, e.r * 0.3 * s + 0.5, 0, s); } break; }
        case 'escudo': this.por(g, 'escudo', e.cor, e.x, e.y, e.r * (0.7 + sai * 0.6), e.t * 3, s); break;
        case 'nivel': this.por(g, 'nivel', e.cor, e.x, e.y, Math.max(2, e.r * sai), e.t * 2, 0.6 * s); break;
        default: if (EFEITOS_R2[e.tipo]) { EFEITOS_R2[e.tipo](this, g, e, k, s, sai); break; }
          this.por(g, 'clarao', e.cor, e.x, e.y, Math.max(6, (e.r || 12) * 0.8) * (0.5 + s * 0.6), e.semente, Math.min(1, s * 1.4));
      }
    }
    g.globalAlpha = 1;
  }
  particulas(g, P) { const passo = this.reduzido ? 4 : 1; for (let i = 0; i < P.n; i += passo) { const p = P.itens[i]; if (!p.vivo) continue; const s = 1 - p.t / p.dur; if (s > 0) this.por(g, 'faisca', p.cor, p.x, p.y, p.tam * (0.5 + s * 0.8), 0, Math.min(1, s * 2)); } g.globalAlpha = 1; }
  // Números de dano: nenhum sobre o caçador (px,py) e, em horda, só uma parte deles (sorteio fixo pelo x, para não piscar). O que não é dano (+cura, avisos) sempre aparece.
  textos(g, P, px = -999, py = -999) {
    const fatia = Math.ceil(P.n / (this.reduzido ? 8 : 14));
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = 'rgba(11,8,32,.85)'; let ult = -1;
    for (let i = 0; i < P.n; i++) {
      const t = P.itens[i]; if (!t.vivo) continue; const c = t.txt.charCodeAt(0), dano = c > 47 && c < 58, d = dano ? Math.hypot(t.x - px, t.y - py) : 999; if (d < 48 || (dano && fatia > 1 && Math.floor(t.x * 7) % fatia)) continue; const k = t.t / t.dur, tam = Math.round(15 * (t.tam || 1) * (k < 0.15 ? 1.35 - k * 2.3 : 1));
      if (tam !== ult) { g.font = `700 ${tam}px Palatino,"Noto Serif",Georgia,serif`; ult = tam; }
      g.globalAlpha = (k > 0.6 ? (1 - k) / 0.4 : 1) * (d < 80 ? 0.55 : 1); g.strokeText(t.txt, t.x, t.y); g.fillStyle = t.cor; g.fillText(t.txt, t.x, t.y);
    }
    g.globalAlpha = 1;
  }
}
