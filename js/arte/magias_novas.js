// Desenho das magias gerais e das runas da rodada 2. Formato de js/arte/nivel3.js; js/arte/efeitos.js junta tudo.
// Serigrafia: cor chapada, sombra em bloco e contorno índigo. Nada cobre o caçador: zonas ficam no chão e efeitos são vazados e curtos.
import { TAU, limitar } from '../util.js';
import { poli, losango, circulo, estrela } from './formas.js';

const IND = '#141033', CREME = '#F5EFE0', OURO = '#E8B84B';
const chapa = (g, cor, lw = 0.12) => { g.lineJoin = 'round'; g.strokeStyle = IND; g.lineWidth = lw * 2; g.stroke(); g.fillStyle = cor; g.fill(); };
const traco = (g, cor, lw) => { g.strokeStyle = IND; g.lineWidth = lw * 2.1; g.stroke(); g.strokeStyle = cor; g.lineWidth = lw; g.stroke(); };

// --- Carimbos: raio 1, ponta para a direita -----------------------------------------
export const CARIMBOS = {
  serpente(g, c) { // cabeça triangular de olho claro
    poli(g, [1.25, 0, 0.35, -0.72, -0.75, -0.55, -1.1, 0, -0.75, 0.55, 0.35, 0.72]); chapa(g, c, 0.16); poli(g, [1.25, 0, 0.35, 0.72, -0.75, 0.55, -1.1, 0], 'rgba(20,16,51,.32)');
    for (const s of [-1, 1]) { losango(g, 0.28, s * 0.3, 0.24, 0.16); g.fillStyle = CREME; g.fill(); losango(g, 0.34, s * 0.3, 0.08, 0.14); g.fillStyle = IND; g.fill(); }
  },
  serpenteAnel(g, c) { losango(g, 0, 0, 1.05); chapa(g, c, 0.16); losango(g, 0, 0, 0.45); g.fillStyle = CREME; g.globalAlpha = 0.75; g.fill(); g.globalAlpha = 1; },
  bumerangue(g, c) { // duas asas em V
    poli(g, [1.2, 0, -0.55, -1.2, -0.95, -0.85, 0.05, 0, -0.95, 0.85, -0.55, 1.2]); chapa(g, c, 0.16); poli(g, [1.2, 0, -0.55, 1.2, -0.95, 0.85, 0.05, 0], 'rgba(20,16,51,.34)'); poli(g, [0.95, 0, 0.3, -0.35, 0.45, 0, 0.3, 0.35], CREME);
  },
  retorno(g, c) { g.beginPath(); g.moveTo(1.25, 0); g.quadraticCurveTo(0, -1.15, -1.1, -0.75); g.quadraticCurveTo(-0.1, 0, -1.1, 0.75); g.quadraticCurveTo(0, 1.15, 1.25, 0); g.closePath(); chapa(g, c, 0.15); poli(g, [1, 0, -0.1, -0.3, 0.2, 0, -0.1, 0.3], CREME); },
  satelite(g, c) { estrela(g, 0, 0, 1.25, 0.62, 4); chapa(g, c, 0.16); circulo(g, 0, 0, 0.32); g.fillStyle = CREME; g.fill(); },
  buraco(g, c) { // disco escuro com braços em espiral
    circulo(g, 0, 0, 1); g.fillStyle = IND; g.globalAlpha = 0.5; g.fill(); g.globalAlpha = 1; g.fillStyle = c;
    for (let b = 0; b < 5; b++) { const a = b * TAU / 5; g.beginPath(); g.moveTo(Math.cos(a) * 0.98, Math.sin(a) * 0.98); g.quadraticCurveTo(Math.cos(a + 0.55) * 0.8, Math.sin(a + 0.55) * 0.8, Math.cos(a + 1.25) * 0.3, Math.sin(a + 1.25) * 0.3); g.quadraticCurveTo(Math.cos(a + 0.7) * 0.6, Math.sin(a + 0.7) * 0.6, Math.cos(a + 0.24) * 0.98, Math.sin(a + 0.24) * 0.98); g.closePath(); g.globalAlpha = b % 2 ? 0.55 : 0.9; g.fill(); }
    g.globalAlpha = 1; circulo(g, 0, 0, 0.27); g.fillStyle = '#05030F'; g.fill(); g.strokeStyle = CREME; g.lineWidth = 0.035; g.stroke();
  },
  totem(g, c) { // base em y=1: duas caras empilhadas com asas
    poli(g, [-0.78, 1, 0.78, 1, 0.62, 0.72, -0.62, 0.72]); chapa(g, '#54469E', 0.09); poli(g, [-0.5, 0.72, 0.5, 0.72, 0.54, -0.9, 0, -1.3, -0.54, -0.9]); chapa(g, c, 0.09); poli(g, [0.08, 0.72, 0.5, 0.72, 0.54, -0.9, 0.08, -1.2], 'rgba(20,16,51,.3)');
    for (const s of [-1, 1]) { poli(g, [s * 0.5, -0.5, s * 1.2, -0.95, s * 1.02, -0.3, s * 0.5, -0.12]); chapa(g, '#C1272D', 0.08); poli(g, [s * 0.1, -0.62, s * 0.4, -0.78, s * 0.36, -0.5], IND); poli(g, [s * 0.1, 0.22, s * 0.4, 0.06, s * 0.36, 0.34], IND); }
    poli(g, [-0.24, -0.3, 0.24, -0.3, 0, -0.08], CREME); poli(g, [-0.24, 0.48, 0.24, 0.48, 0, 0.62], CREME); g.fillStyle = IND; g.fillRect(-0.5, -0.03, 1, 0.07); losango(g, 0, -0.98, 0.13, 0.17); g.fillStyle = CREME; g.fill();
  },
  mina(g, c) { estrela(g, 0, 0, 1.05, 0.72, 6); chapa(g, '#3A2F78', 0.12); circulo(g, 0, 0, 0.6); g.fillStyle = c; g.fill(); g.strokeStyle = IND; g.lineWidth = 0.13; g.beginPath(); g.moveTo(0, -0.42); g.lineTo(0, 0.42); g.moveTo(-0.3, -0.16); g.lineTo(0, -0.42); g.lineTo(0.3, -0.16); g.moveTo(-0.26, 0.3); g.lineTo(0.26, 0.02); g.stroke(); },
  familiar(g, c) { // coruja de perfil, asas abertas
    for (const s of [-1, 1]) { poli(g, [0.1, s * 0.2, -0.2, s * 1.35, -0.55, s * 1.1, -0.7, s * 1.25, -0.9, s * 0.85, -1.05, s * 0.9, -0.7, s * 0.15]); chapa(g, s < 0 ? c : '#8E6BD0', 0.1); }
    poli(g, [1, 0, 0.5, -0.42, -0.5, -0.36, -1.15, -0.2, -1.15, 0.2, -0.5, 0.36, 0.5, 0.42]); chapa(g, c, 0.1); poli(g, [1.05, 0, 0.72, -0.16, 0.72, 0.16], OURO); for (const s of [-1, 1]) { circulo(g, 0.48, s * 0.2, 0.15); g.fillStyle = CREME; g.fill(); circulo(g, 0.53, s * 0.2, 0.07); g.fillStyle = IND; g.fill(); }
  },
  brasa(g, c) { g.globalAlpha = 0.42; estrela(g, 0, 0, 1, 0.78, 8); g.fillStyle = IND; g.fill(); g.globalAlpha = 0.9; g.fillStyle = c; for (let i = 0; i < 6; i++) { const a = i * 2.4, q = 0.18 + 0.12 * i; losango(g, Math.cos(a) * q, Math.sin(a) * q, 0.13 + 0.03 * (i % 3), 0.2); g.fill(); } g.globalAlpha = 1; },
  onda(g, c) { // três cristas em arco, de frente para a direita
    for (let i = 0; i < 3; i++) { const q = 1 - i * 0.3; g.beginPath(); g.arc(-0.35, 0, 1.25 * q, -1.05, 1.05); g.lineTo(-0.35 + Math.cos(1.05) * 1.02 * q, Math.sin(1.05) * 1.02 * q); g.arc(-0.5, 0, 1.12 * q, 0.95, -0.95, true); g.closePath(); g.globalAlpha = 0.9 - i * 0.2; if (i) { g.fillStyle = CREME; g.fill(); } else chapa(g, c, 0.05); } g.globalAlpha = 1;
  },
  selo(g, c) { losango(g, 0, 0, 1.2); g.strokeStyle = IND; g.lineWidth = 0.5; g.stroke(); g.strokeStyle = c; g.lineWidth = 0.28; g.stroke(); losango(g, 0, 0, 0.4); g.fillStyle = c; g.fill(); },
  cristal(g, c) { for (let i = 0; i < 3; i++) { g.save(); g.rotate(i * Math.PI / 3); losango(g, 0, 0, 0.24, 1.25); chapa(g, i ? c : CREME, 0.07); g.restore(); } },
  lua(g, c) { g.beginPath(); g.arc(0, 0, 1, 0.9, 5.4); g.arc(0.42, -0.1, 0.8, 5, 1.1, true); g.closePath(); chapa(g, c, 0.12); },
  maca(g, c) { circulo(g, -0.3, 0.15, 0.72); g.arc(0.3, 0.15, 0.72, 0, TAU); chapa(g, c, 0.1); poli(g, [0, -0.5, 0.1, -1.15, 0.65, -1.05, 0.25, -0.6], '#7BE38B'); },
  nota(g, c) { circulo(g, -0.35, 0.6, 0.42); chapa(g, c, 0.1); poli(g, [0, 0.6, 0, -1, 0.75, -0.6, 0.7, -0.25, 0.2, -0.5, 0.2, 0.6]); chapa(g, c, 0.06); },
};
export const PX = { buraco: 130, totem: 40, mina: 26, familiar: 26, serpente: 22, serpenteAnel: 14, bumerangue: 26, retorno: 16, satelite: 18, brasa: 40, onda: 60, selo: 18, cristal: 22, lua: 16, maca: 16, nota: 14 };

// --- Zonas: (fx, g, z, t, fim) ----------------------------------------------------------
export const ZONAS = {
  singularidade(fx, g, z, t, fim) {
    const k = limitar(z.t / z.dur, 0, 1), r = z.r * Math.min(1, z.t / 0.2); fx.por(g, 'buraco', z.cor, z.x, z.y, r * (1 - 0.12 * k), -t * (2.5 + 3 * k), 0.72);
    g.strokeStyle = z.cor; g.lineWidth = 2; for (let i = 0; i < 2; i++) { const q = 1 - (t * 0.9 + i / 2) % 1; g.globalAlpha = 0.6 * (1 - q); circulo(g, z.x, z.y, r * q); g.stroke(); } // anéis que caem para o centro
  },
  totem(fx, g, z, t, fim) {
    g.globalAlpha = 0.4 * fim; g.strokeStyle = z.cor; g.lineWidth = 2; g.setLineDash([7, 9]); circulo(g, z.x, z.y, z.r); g.stroke(); g.setLineDash([]); g.globalAlpha = 0.4 * fim; g.fillStyle = '#05020F'; g.beginPath(); g.ellipse(z.x, z.y + 19, 22, 8, 0, 0, TAU); g.fill();
    const nasce = Math.min(1, z.t / 0.18), q = 1 + 0.1 * z.a; g.save(); g.translate(z.x, z.y + 20 - (1 - nasce) * 46); g.scale(1 / q, q); fx.por(g, 'totem', z.cor, 0, -24, 24, 0, nasce * Math.min(1, fim * 2)); g.restore();
  },
  mina(fx, g, z, t, fim) {
    const pisca = z.a >= 1 ? 0.5 + 0.5 * Math.sin(t * 7 + z.id) : 0; g.globalAlpha = 0.28 + 0.4 * pisca; g.strokeStyle = z.cor; g.lineWidth = 2; circulo(g, z.x, z.y, z.r + 5); g.stroke(); fx.por(g, 'mina', z.cor, z.x, z.y, 14 * (0.5 + 0.5 * z.a), z.ang, 0.75 + 0.25 * pisca);
  },
  familiar(fx, g, z, t) {
    const bate = z.a === 1 ? 0.75 : 0.82 + 0.25 * Math.sin(t * 13 + z.id); g.globalAlpha = 0.35; g.fillStyle = '#05020F'; g.beginPath(); g.ellipse(z.x, z.y + 24, 13, 5, 0, 0, TAU); g.fill();
    g.save(); g.translate(z.x, z.y); g.rotate(z.ang); g.scale(1, bate); fx.por(g, 'familiar', z.cor, 0, 0, z.r * 1.15); g.restore();
  },
  satelite(fx, g, z, t, fim) { fx.por(g, 'satelite', z.cor, z.x, z.y, z.r * 1.05, t * 6 + z.c, 0.95 * fim); },
  pocoRunico(fx, g, z, t, fim) { const k = z.t / z.dur; g.strokeStyle = z.cor; for (let i = 0; i < 3; i++) { const q = 1 - (k * 1.5 + i / 3) % 1; g.globalAlpha = 0.75 * (1 - q) * fim + 0.1; g.lineWidth = 3; g.setLineDash([14, 10]); g.lineDashOffset = t * 60; circulo(g, z.x, z.y, z.r * q); g.stroke(); } g.setLineDash([]); losango(g, z.x, z.y, 7); g.globalAlpha = 0.9; g.fillStyle = IND; g.fill(); g.strokeStyle = z.cor; g.lineWidth = 2; g.stroke(); },
  mareRunica(fx, g, z, t, fim) { fx.por(g, 'onda', z.cor, z.x, z.y, z.r * (0.85 + 0.15 * Math.sin(t * 12)), z.ang, 0.85 * fim); },
  cinza(fx, g, z, t, fim) { fx.por(g, 'brasa', z.cor, z.x, z.y, z.r, z.ang, (0.75 + 0.2 * Math.sin(t * 6 + z.id)) * fim); for (let i = 0; i < 3; i++) { const k = (t * 0.7 + i / 3) % 1; fx.por(g, 'faisca', '#FFE0A8', z.x + Math.sin(i * 2.1 + z.id) * z.r * 0.5, z.y - k * 26, 2.4, 0, (1 - k) * fim); } },
};

// --- Efeitos: (fx, g, e, k 0..1, s vida restante, sai) -----------------------------------------
const anel = (g, e, r, cor, lw, a) => { circulo(g, e.x, e.y, Math.max(1, r)); g.globalAlpha = a; traco(g, cor, lw); };
export const EFEITOS = {
  runa(fx, g, e, k, s, sai) { fx.por(g, 'selo', e.cor, e.x, e.y, e.r * (0.45 + 0.75 * sai), 0, Math.min(1, s * 1.6)); }, // losango vazado na cor da runa
  serpenteCorpo(fx, g, e, k, s) { fx.por(g, 'serpenteAnel', e.cor, e.x, e.y, e.r * (0.35 + 0.65 * s), 0, Math.min(1, s * 2)); },
  implosao(fx, g, e, k, s, sai) { anel(g, e, e.r * (1 - sai), e.cor, 5, s); anel(g, e, e.r * 0.5 * sai, CREME, 3 * s + 0.4, s); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + e.semente, q = e.r * (1 - sai); fx.por(g, 'faisca', e.cor, e.x + Math.cos(a) * q, e.y + Math.sin(a) * q, 5 * s + 1, 0, s); } },
  sobrecarga(fx, g, e, k, s, sai) { g.strokeStyle = IND; for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + e.semente, c = Math.cos(a), n = Math.sin(a), r0 = e.r * (0.75 + sai * 0.5), r1 = r0 + 16 * s + 3; g.globalAlpha = s; g.beginPath(); g.moveTo(e.x + c * r0, e.y + n * r0); g.lineTo(e.x + Math.cos(a + 0.14) * (r0 + r1) / 2, e.y + Math.sin(a + 0.14) * (r0 + r1) / 2); g.lineTo(e.x + c * r1, e.y + n * r1); traco(g, e.cor, 3); } },
  forja(fx, g, e, k, s, sai) { anel(g, e, e.r * (0.7 + 0.5 * sai), e.cor, 2.5, s * 0.8); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + e.semente, q = e.r * (0.8 + sai); fx.por(g, 'faisca', i % 2 ? '#FFE0A8' : e.cor, e.x + Math.cos(a) * q, e.y + Math.sin(a) * q + k * k * 14, 4 * s + 0.5, 0, s); } },
  execucao(fx, g, e, k, s, sai) { g.globalAlpha = Math.min(1, s * 1.7); for (const d of [-1, 1]) { const L = e.r * Math.min(1, k * 5), x = e.x + d * L, y = e.y - L; g.beginPath(); g.moveTo(e.x - d * L, e.y + L); g.quadraticCurveTo(e.x + d * 5, e.y + 5, x, y); g.quadraticCurveTo(e.x - d * 5, e.y - 5, e.x - d * L, e.y + L); g.closePath(); g.strokeStyle = IND; g.lineWidth = 4; g.stroke(); g.fillStyle = d > 0 ? e.cor : CREME; g.fill(); } },
  gelo(fx, g, e, k, s, sai) { fx.por(g, 'cristal', e.cor, e.x, e.y, e.r * (0.5 + 0.5 * sai), e.semente, Math.min(1, s * 1.5)); },
  sono(fx, g, e, k, s, sai) { fx.por(g, 'lua', e.cor, e.x, e.y - 20 * sai, 8, 0, Math.min(1, s * 2)); },
  caos(fx, g, e, k, s, sai) { anel(g, e, e.r * (0.7 + 0.4 * sai), e.cor, 2.5, s); fx.por(g, 'maca', e.cor, e.x, e.y - e.r - 8 * sai, 8, Math.sin(k * 12) * 0.3, Math.min(1, s * 2)); },
  encanto(fx, g, e, k, s, sai) { for (let i = 0; i < 2; i++) fx.por(g, 'nota', e.cor, e.x + (i ? 11 : -9) + Math.sin(k * 7 + i) * 4, e.y - 24 * sai - i * 7, 7, 0, Math.min(1, s * 2)); },
  garraReflexo(fx, g, e, k, s) { g.globalAlpha = Math.min(1, s * 1.8); for (let i = -1; i <= 1; i++) { const q = Math.min(1, k * 4), x = e.x + i * 10; g.beginPath(); g.moveTo(x - 12, e.y - e.r * 0.8); g.quadraticCurveTo(x + 9, e.y, x + 10 - 22 * (1 - q), e.y - e.r * 0.8 + e.r * 1.6 * q); traco(g, e.cor, 3.4); } },
  garraFamiliar(fx, g, e, k, s, sai) { for (let i = 0; i < 3; i++) { const a = e.semente + i * 0.5; g.globalAlpha = s; g.beginPath(); g.arc(e.x, e.y, e.r * (0.5 + 0.5 * sai), a, a + 0.34 + i * 0.1); traco(g, i === 1 ? CREME : e.cor, 3); } },
};
