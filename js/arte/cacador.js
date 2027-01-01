// O caçador: figura encapuzada sem rosto. Cada deus muda manto, acessório e cor dos olhos.
import { TAU } from '../util.js';
import { criarTela, poli, losango, circulo, estrela, sol } from './formas.js';

const OURO = '#E8B84B', OURO_SOMBRA = '#A87A24';
export const VESTES = {
  anansi: { manto: '#6D40E6', sombra: '#4826AB', bainha: null, forro: '#25145E', olhos: '#FFE48A', contorno: '#D5C6FF', aro: '#A583FF', bota: '#2A1A5E', acessorio: 'aranha' },
  amaterasu: { manto: '#F7F1E4', sombra: '#CDBFC0', bainha: '#C1272D', forro: '#7E141D', olhos: '#FFC24A', contorno: '#FFF3D0', aro: '#FFD368', bota: '#4A0F18', acessorio: 'sol' },
  quetzalcoatl: { manto: '#14908B', sombra: '#0B6169', bainha: null, forro: '#06363F', olhos: '#9FFFF2', contorno: '#A8FFF2', aro: '#3CE0D0', bota: '#0A4650', acessorio: 'penas' },
  cronos: { manto: '#25469C', sombra: '#172E6E', bainha: '#A8713A', forro: '#0C1A45', olhos: '#BFE0FF', contorno: '#A9C6FF', aro: '#6F9BFF', bota: '#122254', acessorio: 'astrolabio' },
  iansa: { manto: '#B8292E', sombra: '#7D1824', bainha: '#D9813A', forro: '#430C17', olhos: '#FFF08A', contorno: '#FFC1A0', aro: '#FF7B52', bota: '#4D1420', acessorio: 'fitas' },
  loki: { manto: '#1E8549', sombra: '#115832', bainha: null, forro: '#07301C', olhos: '#C8FF8A', contorno: '#B4FFC6', aro: '#52E08A', bota: '#0B3D24', acessorio: 'chifres' },
};
const PENA = ['#2EC4B6', '#7FF0E0', '#1E7FA8'];

const NB = 7, bx = new Float32Array(NB), by = new Float32Array(NB); // bainha do manto, reutilizada a cada desenho
function bainha(t, and, vx) {
  const lev = and * 2.4;
  for (let i = 0; i < NB; i++) { const k = i / (NB - 1) * 2 - 1; bx[i] = k * 17.5 + Math.sin(t * 9 + i) * (0.6 + lev * 0.5) - vx * 4.5; by[i] = (i % 2 ? -11.5 : -4.5) - Math.abs(k) * 1.5 + Math.sin(t * 11 + i * 1.7) * lev * 0.6; }
}
function corpo(g) { // silhueta do manto
  g.beginPath(); g.moveTo(-6, -33); g.quadraticCurveTo(-14, -28, bx[0], by[0]); for (let i = 1; i < NB; i++) g.lineTo(bx[i], by[i]); g.quadraticCurveTo(14, -28, 6, -33); g.closePath();
}
function capuz(g) { g.beginPath(); g.moveTo(-11.5, -32); g.quadraticCurveTo(-15, -45, -6, -51.5); g.lineTo(-9, -56); g.quadraticCurveTo(4, -57, 10, -49); g.quadraticCurveTo(15, -42, 12, -32); g.quadraticCurveTo(0, -26, -11.5, -32); g.closePath(); }
function pena(g, x, y, ang, c, cor) { g.save(); g.translate(x, y); g.rotate(ang); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-4, -c * 0.5, 0, -c); g.quadraticCurveTo(4, -c * 0.5, 0, 0); g.fillStyle = cor; g.fill(); g.beginPath(); g.moveTo(0, -1); g.lineTo(0, -c * 0.85); g.strokeStyle = OURO; g.lineWidth = 0.8; g.stroke(); g.restore(); }

// (x,y) = pés. estado: { t, andar (0..1), olhar, costas, vx (-1..1), pulo, estica }
export function desenharCacador(g, patronoId, x, y, escala = 1, estado = {}) {
  const v = VESTES[patronoId] || VESTES.anansi, t = estado.t || 0, and = estado.andar || 0, ol = estado.olhar || 1, costas = !!estado.costas, est = estado.estica || 0;
  const passo = Math.sin(t * 13) * and, quica = Math.abs(Math.sin(t * 13)) * 2.2 * and + Math.sin(t * 2.4) * 0.5 * (1 - and);
  g.save(); g.translate(x, y); g.scale(escala * ol * (1 + est * 0.22), escala * (1 - est * 0.16)); g.lineJoin = 'round'; g.lineCap = 'round';
  // botas
  for (const s of [-1, 1]) { const px = s * 5 + passo * s * 2.5, py = Math.max(0, passo * s) * -3.5; poli(g, [px - 3.5, py - 13, px + 3, py - 13, px + 3.5, py - 2, px + 6, py, px - 3.5, py], v.bota); g.fillStyle = OURO_SOMBRA; g.fillRect(px - 3.5, py - 8, 6.8, 1.6); }
  g.translate(0, -quica); bainha(t, and, estado.vx || 0);
  // atrás da cabeça
  if (v.acessorio === 'sol') { sol(g, 0, -42, 19.5, 14, '#F2A531', '#C1272D', '#FFE3A0'); circulo(g, 0, -42, 11); g.strokeStyle = '#C1272D'; g.lineWidth = 1.4; g.stroke(); }
  if (v.acessorio === 'astrolabio') { g.strokeStyle = OURO; g.lineWidth = 1.8; circulo(g, 0, -43, 16.5); g.stroke(); g.lineWidth = 1; circulo(g, 0, -43, 13); g.stroke(); g.beginPath(); g.ellipse(0, -43, 16.5, 6, t * 0.6, 0, TAU); g.stroke(); for (let i = 0; i < 8; i++) { losango(g, Math.cos(i * TAU / 8 + t * 0.3) * 16.5, -43 + Math.sin(i * TAU / 8 + t * 0.3) * 16.5, 2); g.fillStyle = OURO; g.fill(); } }
  if (v.acessorio === 'penas') { pena(g, -6, -49, -1.15, 19, PENA[2]); pena(g, -5, -50, -0.75, 22, PENA[0]); pena(g, -3, -51, -0.32, 23, '#6A45C8'); pena(g, 0, -52, 0.08, 19, PENA[1]); }
  if (v.acessorio === 'fitas') for (let i = 0; i < 4; i++) { // fitas ao vento, para trás
    const y0 = -44 + i * 7.5, c = 25 - Math.abs(i - 1) * 3, o = Math.sin(t * 6 + i * 1.3) * 4, q = Math.sin(t * 6 + i * 1.3 + 1.6) * 5, sobe = 7 - i * 4; g.beginPath(); g.moveTo(-5, y0); g.quadraticCurveTo(-5 - c * 0.55, y0 - 7 + o - sobe, -6 - c, y0 - sobe + q); g.lineTo(-3 - c, y0 + 4.5 - sobe + q); g.quadraticCurveTo(-4 - c * 0.5, y0 - 1 + o - sobe * 0.6, -5, y0 + 5.5); g.closePath(); g.strokeStyle = '#5A0E18'; g.lineWidth = 2; g.stroke(); g.fillStyle = i % 2 ? '#FF9A4D' : '#F03A3A'; g.fill();
  }
  // contorno claro único em volta da silhueta toda
  g.strokeStyle = v.contorno; g.lineWidth = 3.4; corpo(g); g.stroke(); capuz(g); g.stroke();
  // manto
  corpo(g); g.fillStyle = v.manto; g.fill(); g.save(); g.clip();
  poli(g, [3, -36, 30, -36, 30, 2, 8 - (estado.vx || 0) * 4, 2], v.sombra);
  if (!costas) poli(g, [-1, -31, 3, -31, 7 - (estado.vx || 0) * 4, 2, -5 - (estado.vx || 0) * 4, 2], v.forro);
  if (v.bainha) { g.beginPath(); g.moveTo(-30, 4); for (let i = 0; i < NB; i++) g.lineTo(bx[i], by[i] - 7.5 - (i % 2) * 2.5); g.lineTo(30, 4); g.closePath(); g.fillStyle = v.bainha; g.fill(); }
  g.restore();
  if (v.acessorio === 'penas') for (let l = 0; l < 2; l++) for (let i = 0; i < 6; i++) { const k = i / 5 * 2 - 1; if (!costas && l && Math.abs(k) < 0.3) continue; pena(g, k * (11 + l * 4) - (estado.vx || 0) * l * 2, -27 + l * 9 + Math.abs(k) * 1.5, Math.PI - k * 0.55, 10.5, PENA[(i + l) % 3]); }
  g.strokeStyle = OURO; g.lineWidth = 1.5; g.beginPath(); for (let i = 0; i < NB; i++) g.lineTo(bx[i], by[i]); g.stroke();
  if (!costas) { g.lineWidth = 1.1; const q = (estado.vx || 0) * 4; g.beginPath(); g.moveTo(-1, -30); g.lineTo(-5 - q, -9); g.moveTo(3, -30); g.lineTo(7 - q, -9); g.stroke(); }
  if (costas) { // emblema nas costas
    if (v.acessorio === 'aranha') { g.lineWidth = 0.9; g.beginPath(); for (let i = 0; i < 7; i++) { const a = i * Math.PI / 6; g.moveTo(0, -24); g.lineTo(Math.cos(a) * 10, -24 + Math.sin(a) * 15); } g.stroke(); circulo(g, 0, -23, 5); g.stroke(); circulo(g, 0, -22, 9); g.stroke(); }
    else if (v.acessorio === 'sol') { estrela(g, 0, -19, 9, 3.2, 4); g.fillStyle = '#C1272D'; g.fill(); g.lineWidth = 1; g.stroke(); }
    else if (v.acessorio !== 'penas') { losango(g, 0, -20, 6, 9); g.lineWidth = 1.2; g.stroke(); losango(g, 0, -20, 2.4, 4); g.fillStyle = OURO; g.fill(); }
  }
  // capuz
  capuz(g); g.fillStyle = v.manto; g.fill(); g.save(); g.clip(); poli(g, [4, -60, 20, -60, 20, -24, 9, -24, 11, -44], v.sombra); g.restore();
  if (!costas) {
    g.beginPath(); g.moveTo(-6, -33); g.quadraticCurveTo(-9, -44, 1, -48); g.quadraticCurveTo(12, -46, 11.5, -36); g.quadraticCurveTo(8, -28.5, 2, -28); g.quadraticCurveTo(-3, -29, -6, -33); g.closePath(); g.fillStyle = '#07041A'; g.fill(); g.strokeStyle = OURO; g.lineWidth = 1.5; g.stroke();
    const pisca = (t % 4.3) < 0.12 ? 0.25 : 1; g.fillStyle = v.olhos;
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(3.4 + s * 3.9, -38, 1.75, 2.6 * pisca, s * 0.35, 0, TAU); g.fill(); }
  } else { g.strokeStyle = OURO; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-11, -32); g.quadraticCurveTo(0, -26, 11.5, -32); g.stroke(); }
  // por cima do manto
  if (v.acessorio === 'aranha') {
    for (let c = 0; c < 2; c++) { g.strokeStyle = c ? '#FFD97A' : '#5B3A0C'; g.lineWidth = c ? 1.8 : 3.4; g.beginPath(); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const o = Math.sin(t * 10 + i * 2 + s) * (0.6 + and * 1.5); g.moveTo(s * 4, -28 + i); g.lineTo(s * (15 + i * 1.5), -35 + i * 7.5 + o); g.lineTo(s * (22.5 - i * 1.5), -25 + i * 9 + o); } g.stroke(); }
    if (!costas) { circulo(g, 1, -25.5, 3); g.fillStyle = OURO; g.fill(); losango(g, 1, -24.5, 1.5, 2.2); g.fillStyle = '#C9A6FF'; g.fill(); }
  } else if (v.acessorio === 'fitas') { poli(g, [-3, -49, 4, -60, 11, -48], OURO); losango(g, 4, -52, 1.8, 2.6); g.fillStyle = '#C1272D'; g.fill(); if (!costas) poli(g, [4, -25, -1, -17, 2.5, -17, 0.5, -10, 7, -19, 3.5, -19], '#FFE66B'); }
  else if (v.acessorio === 'chifres') { for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 8 + 1, -49); g.quadraticCurveTo(s * 16 + 1, -52, s * 12 + 1, -62); g.quadraticCurveTo(s * 9 + 1, -56, s * 3.5 + 1, -53); g.closePath(); g.fillStyle = OURO; g.fill(); g.strokeStyle = '#5B3A0C'; g.lineWidth = 0.8; g.stroke(); } }
  if (!costas && v.acessorio !== 'aranha') { circulo(g, 1.5, -26, 2.1); g.fillStyle = OURO; g.fill(); if (v.acessorio === 'sol') poli(g, [0, -24, 3, -24, 3.6, -16, -0.6, -16], '#C1272D'); }
  g.restore();
}

const silhuetas = new Map(); // rastro do dash: silhueta chapada na cor do deus
export function silhueta(id, escala) {
  const k = id + escala; let c = silhuetas.get(k); if (c) return c;
  c = criarTela(70 * escala, 84 * escala); const g = c.getContext('2d'); g.scale(escala, escala); desenharCacador(g, id, 35, 78, 1, { andar: 0.6, t: 0.1 });
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = (VESTES[id] || VESTES.anansi).aro; g.fillRect(0, 0, c.width, c.height); silhuetas.set(k, c); return c;
}
// Cópia ilusória (Espelhos, Ilusão): figura chapada em duas cores, com faixas vazadas.
export function fantasma(id, cor, escala) {
  const k = 'f' + id + cor + escala; let c = silhuetas.get(k); if (c) return c;
  c = criarTela(70 * escala, 84 * escala); const g = c.getContext('2d'); g.scale(escala, escala); desenharCacador(g, id, 35, 78, 1, { t: 0.2 });
  g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.72; g.fillStyle = cor; g.fillRect(0, 0, 70, 84); g.globalAlpha = 1; g.globalCompositeOperation = 'destination-out'; for (let y = 2; y < 84; y += 6) g.fillRect(0, y, 70, 1.8); silhuetas.set(k, c); return c;
}
export const limparSilhuetas = () => silhuetas.clear();
