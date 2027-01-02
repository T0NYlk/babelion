// O caçador: figura encapuzada sem rosto. Cada deus muda manto, acessório e cor dos olhos.
import { TAU } from '../util.js';
import { criarTela, poli, losango, circulo, estrela, sol } from './formas.js';
import { TRAJES, pintarTraje } from './trajes.js';

const OURO = '#E8B84B', OURO_SOMBRA = '#A87A24';
export const VESTES = {
  anansi: { manto: '#6D40E6', sombra: '#4826AB', bainha: null, forro: '#25145E', olhos: '#FFE48A', contorno: '#D5C6FF', aro: '#A583FF', bota: '#2A1A5E', acessorio: 'aranha' },
  amaterasu: { manto: '#F7F1E4', sombra: '#CDBFC0', bainha: '#C1272D', forro: '#7E141D', olhos: '#FFC24A', contorno: '#FFF3D0', aro: '#FFD368', bota: '#4A0F18', acessorio: 'sol' },
  quetzalcoatl: { manto: '#14908B', sombra: '#0B6169', bainha: null, forro: '#06363F', olhos: '#9FFFF2', contorno: '#A8FFF2', aro: '#3CE0D0', bota: '#0A4650', acessorio: 'penas' },
  cronos: { manto: '#25469C', sombra: '#172E6E', bainha: '#A8713A', forro: '#0C1A45', olhos: '#BFE0FF', contorno: '#A9C6FF', aro: '#6F9BFF', bota: '#122254', acessorio: 'astrolabio' },
  iansa: { manto: '#B8292E', sombra: '#7D1824', bainha: '#D9813A', forro: '#430C17', olhos: '#FFF08A', contorno: '#FFC1A0', aro: '#FF7B52', bota: '#4D1420', acessorio: 'fitas' },
  loki: { manto: '#1E8549', sombra: '#115832', bainha: null, forro: '#07301C', olhos: '#C8FF8A', contorno: '#B4FFC6', aro: '#52E08A', bota: '#0B3D24', acessorio: 'chifres' },
  bastet: { manto: '#E3A52C', sombra: '#A86A1A', bainha: '#12A594', forro: '#3A1E4A', olhos: '#7CFFD0', contorno: '#FFF0B8', aro: '#FFD04A', bota: '#4A2A5E', acessorio: 'orelhas' },
  shiva: { manto: '#3A7BF0', sombra: '#2250B4', bainha: '#F2913A', forro: '#101C52', olhos: '#FFC27A', contorno: '#FFD0A0', aro: '#FF9A4D', bota: '#1B2F7A', acessorio: 'lua' },
  eris: { manto: '#372A48', sombra: '#1E152C', bainha: null, forro: '#0E0816', olhos: '#FFD95A', contorno: '#F2CF6B', aro: '#F2C23F', bota: '#2A1E38', acessorio: 'corvo' },
  morfeu: { manto: '#6A50D8', sombra: '#43309C', bainha: '#D9D2F2', forro: '#1E1452', olhos: '#F1EBFF', contorno: '#E6DEFF', aro: '#B9A5FF', bota: '#2C1F6E', acessorio: 'papoulas' },
  hefesto: { manto: '#8A4A26', sombra: '#562B1A', bainha: '#E8702A', forro: '#2A120C', olhos: '#FFB03A', contorno: '#FFD0A0', aro: '#FF9A3D', bota: '#3A2018', acessorio: 'bronze' },
  iara: { manto: '#2BB8C9', sombra: '#14788F', bainha: null, forro: '#0A3F55', olhos: '#D6FFF0', contorno: '#D6FFF6', aro: '#4FE8DC', bota: '#0E5468', acessorio: 'ondas' },
};
const PENA = ['#2EC4B6', '#F5EFE0', '#D9532F'];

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

let chapado = false; // figura que vai ganhar halo ou virar silhueta: sem partículas soltas
function favor5(g, t) { for (const l of [-1, 1]) { poli(g, [l * 5, -33, l * 15, -29, l * 16, -22, l * 8, -25], '#FFD04A'); g.strokeStyle = '#7A4F14'; g.lineWidth = 0.9; g.stroke(); } estrelas5(g, t); } // ombreiras e estrelas douradas
function estrelas5(g, t) { for (let i = 0; i < 3; i++) { const a = t * 0.9 + i * TAU / 3; estrela(g, Math.cos(a) * 25, -32 + Math.sin(a) * 9 - 10, 3.6, 1.1, 4); g.fillStyle = '#FFF0B8'; g.fill(); } }

// (x,y) = pés. estado: { t, andar (0..1), olhar, costas, vx (-1..1), pulo, estica, ouro, skin }. skin = id de traje (js/arte/trajes.js) ou ''.
export function desenharCacador(g, patronoId, x, y, escala = 1, estado = {}) {
  const v = VESTES[patronoId] || VESTES.anansi, t = estado.t || 0, and = estado.andar || 0, ol = estado.olhar || 1, costas = !!estado.costas, est = estado.estica || 0;
  const passo = Math.sin(t * 13) * and, quica = Math.abs(Math.sin(t * 13)) * 2.2 * and + Math.sin(t * 2.4) * 0.5 * (1 - and);
  g.save(); g.translate(x, y); g.scale(escala * ol * (1 + est * 0.22), escala * (1 - est * 0.16)); g.lineJoin = 'round'; g.lineCap = 'round';
  const traje = estado.skin && TRAJES[estado.skin]; if (traje) { pintarTraje(g, traje, estado, quica, !chapado); if (estado.ouro) estrelas5(g, t); g.restore(); return; } // com traje, o favor 5 fica no contorno de ouro e nas estrelas: ombreiras cobririam a roupa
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
  if (v.acessorio === 'lua') { for (let i = 0; i < 11; i++) { const a = -2.9 + i * 0.27 + Math.sin(t * 3 + i) * 0.03, q = 20 + (i % 2) * 2, h = 8 + Math.sin(t * 9 + i * 2) * 2; poli(g, [Math.cos(a - 0.13) * q, -38 + Math.sin(a - 0.13) * q, Math.cos(a + 0.03) * (q + h), -38 + Math.sin(a + 0.03) * (q + h), Math.cos(a + 0.13) * q, -38 + Math.sin(a + 0.13) * q], i % 2 ? '#FF7A3C' : '#FFC04A'); } g.beginPath(); g.arc(0, -38, 20, -3.05, -0.1); g.strokeStyle = '#FF9A4D'; g.lineWidth = 2.4; g.stroke(); } // aro de fogo
  if (v.acessorio === 'orelhas') { const o = Math.sin(t * 3) * 3; for (const [w, c] of [[6.5, v.contorno], [4.4, '#2A1838']]) { g.beginPath(); g.moveTo(-10, -10); g.quadraticCurveTo(-26, -6, -26, -20); g.quadraticCurveTo(-26, -30, -19 + o, -33); g.strokeStyle = c; g.lineWidth = w; g.stroke(); } g.beginPath(); g.moveTo(-25.4, -25); g.lineTo(-24, -28.5); g.moveTo(-26, -18); g.lineTo(-26, -15); g.strokeStyle = '#2FD8C4'; g.lineWidth = 4.4; g.stroke(); } // cauda de gata
  if (v.acessorio === 'papoulas') { g.beginPath(); g.arc(-2, -44, 19, 1.9, 5.3); g.quadraticCurveTo(-13, -49, -8, -26); g.closePath(); g.fillStyle = '#E8E2F7'; g.fill(); g.strokeStyle = '#8F7BD8'; g.lineWidth = 1; g.stroke(); } // lua crescente
  if (v.acessorio === 'corvo') for (let i = 0; i < 5; i++) pena(g, -7 + i * 1.5, -46, -1.5 + i * 0.27 + Math.sin(t * 4 + i) * 0.04, 20 + (i % 2) * 3, i % 2 ? '#15101F' : '#4A3B66');
  if (v.acessorio === 'bronze') { g.save(); g.translate(-9, -30); g.rotate(-0.62); g.fillStyle = '#5E3A22'; g.fillRect(-1.8, -26, 3.6, 40); poli(g, [-10, -36, 10, -36, 10, -24, -10, -24], '#9A8FA8'); poli(g, [2, -36, 10, -36, 10, -24, 2, -24], '#655C78'); g.strokeStyle = v.contorno; g.lineWidth = 1.4; g.strokeRect(-10, -36, 20, 12); g.restore(); } // martelo às costas
  if (v.acessorio === 'ondas') { for (const [w, c] of [[9.5, v.contorno], [7, '#0F4A3E']]) { const o = Math.sin(t * 4) * 3; g.beginPath(); g.moveTo(-5, -44); g.quadraticCurveTo(-24, -42, -18, -27); g.quadraticCurveTo(-14, -17, -24 + o, -8); g.strokeStyle = c; g.lineWidth = w; g.stroke(); } } // cabelo de rio
  // contorno claro único em volta da silhueta toda
  g.strokeStyle = estado.ouro ? '#FFD04A' : v.contorno; g.lineWidth = estado.ouro ? 4.4 : 3.4; corpo(g); g.stroke(); capuz(g); g.stroke();
  // manto
  corpo(g); g.fillStyle = v.manto; g.fill(); g.save(); g.clip();
  poli(g, [3, -36, 30, -36, 30, 2, 8 - (estado.vx || 0) * 4, 2], v.sombra);
  if (!costas) poli(g, [-1, -31, 3, -31, 7 - (estado.vx || 0) * 4, 2, -5 - (estado.vx || 0) * 4, 2], v.forro);
  if (v.bainha) { g.beginPath(); g.moveTo(-30, 4); for (let i = 0; i < NB; i++) g.lineTo(bx[i], by[i] - 7.5 - (i % 2) * 2.5); g.lineTo(30, 4); g.closePath(); g.fillStyle = v.bainha; g.fill(); }
  if (v.acessorio === 'lua') { g.strokeStyle = '#3A1810'; g.lineWidth = 1.7; g.beginPath(); for (let i = 0; i < 7; i++) { g.moveTo(-17 + i * 5.6, -12); g.lineTo(-15 + i * 5.6, -6.5); } g.stroke(); }
  if (v.acessorio === 'corvo') { g.strokeStyle = OURO; g.lineWidth = 1.4; g.beginPath(); for (let i = 0; i < 5; i++) { const x = -18 + i * 8; g.moveTo(x, -9); g.lineTo(x, -14.5); g.lineTo(x + 5, -14.5); g.lineTo(x + 5, -11); g.lineTo(x + 2.4, -11); } g.stroke(); } // grega
  if (v.acessorio === 'ondas') for (let k = 0; k < 2; k++) { const o = (t * 7 + k * 5) % 10; g.beginPath(); g.moveTo(-32, 6); for (let x = -32 + o; x < 32; x += 10) { g.lineTo(x, -14 + k * 5.5); g.quadraticCurveTo(x + 1, -23 + k * 5.5, x + 8, -19 + k * 5.5); g.quadraticCurveTo(x + 4, -18 + k * 5.5, x + 5.5, -14 + k * 5.5); } g.lineTo(32, 6); g.closePath(); g.fillStyle = k ? '#0F7F93' : '#E9FFFA'; g.fill(); }
  g.restore();
  if (v.acessorio === 'penas') for (let l = 0; l < 2; l++) for (let i = 0; i < 6; i++) { const k = i / 5 * 2 - 1; if (!costas && l && Math.abs(k) < 0.3) continue; pena(g, k * (11 + l * 4) - (estado.vx || 0) * l * 2, -27 + l * 9 + Math.abs(k) * 1.5, Math.PI - k * 0.55, 10.5, PENA[(i + l) % 3]); }
  g.strokeStyle = OURO; g.lineWidth = 1.5; g.beginPath(); for (let i = 0; i < NB; i++) g.lineTo(bx[i], by[i]); g.stroke();
  if (!costas) { g.lineWidth = 1.1; const q = (estado.vx || 0) * 4; g.beginPath(); g.moveTo(-1, -30); g.lineTo(-5 - q, -9); g.moveTo(3, -30); g.lineTo(7 - q, -9); g.stroke(); }
  if (costas) { // emblema nas costas
    if (v.acessorio === 'aranha') { g.lineWidth = 0.9; g.beginPath(); for (let i = 0; i < 7; i++) { const a = i * Math.PI / 6; g.moveTo(0, -24); g.lineTo(Math.cos(a) * 10, -24 + Math.sin(a) * 15); } g.stroke(); circulo(g, 0, -23, 5); g.stroke(); circulo(g, 0, -22, 9); g.stroke(); }
    else if (v.acessorio === 'sol') { estrela(g, 0, -19, 9, 3.2, 4); g.fillStyle = '#C1272D'; g.fill(); g.lineWidth = 1; g.stroke(); }
    else if (v.acessorio === 'lua' || v.acessorio === 'papoulas') { circulo(g, 0, -21, 7); g.fillStyle = '#FFF6DC'; g.fill(); circulo(g, 2.6, -23, 5.8); g.fillStyle = v.manto; g.fill(); }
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
  else if (v.acessorio === 'orelhas') { for (const l of [-1, 1]) { poli(g, [l * 3 + 1, -50, l * 12 + 1, -64, l * 13.5 + 1, -43], '#2A1838'); g.strokeStyle = v.contorno; g.lineWidth = 1.5; g.stroke(); poli(g, [l * 6.5 + 1, -50.5, l * 11 + 1, -59, l * 11.6 + 1, -47], '#2FD8C4'); } g.beginPath(); g.moveTo(-11, -32); g.quadraticCurveTo(0, -22, 12, -32); g.strokeStyle = '#12A594'; g.lineWidth = 4; g.stroke(); g.setLineDash([2, 2.4]); g.strokeStyle = '#FFF0B8'; g.lineWidth = 2; g.stroke(); g.setLineDash([]); }
  else if (v.acessorio === 'lua') { g.beginPath(); g.arc(-3, -57, 6.5, 0.1, 3.3); g.quadraticCurveTo(-4, -53.5, 3.4, -57); g.closePath(); g.fillStyle = '#FFF6DC'; g.fill(); if (!costas) { g.beginPath(); g.ellipse(3.4, -45.2, 1.5, 2.9, 0, 0, TAU); g.fillStyle = '#FF7A3C'; g.fill(); g.strokeStyle = '#FFF0C0'; g.lineWidth = 0.9; g.stroke(); } }
  else if (v.acessorio === 'corvo') { const y = -30 + Math.sin(t * 3) * 2; for (let i = 0; i < 3; i++) for (const l of [-1, 1]) pena(g, l * (7 + i * 2), -30 + i * 1.5, Math.PI - l * (0.5 + i * 0.28), 12, i % 2 ? '#15101F' : '#4A3B66'); g.beginPath(); g.moveTo(20, y - 4); g.bezierCurveTo(12, y - 8, 12, y + 5, 18, y + 5); g.lineTo(22, y + 5); g.bezierCurveTo(28, y + 5, 28, y - 8, 20, y - 4); g.fillStyle = '#FFC93C'; g.fill(); g.strokeStyle = '#5B3A0C'; g.lineWidth = 1; g.stroke(); poli(g, [20, y - 4, 22, y - 9, 26, y - 9], '#5FC46A'); circulo(g, 17.5, y - 1.5, 1.2); g.fillStyle = '#FFF6DC'; g.fill(); } // pomo de ouro
  else if (v.acessorio === 'papoulas') { for (const [x, y, q] of [[-7, -48, 4.4], [-1, -53, 3.8], [-10.5, -41.5, 3.4]]) { for (let i = 0; i < 4; i++) { circulo(g, x + Math.cos(i * TAU / 4 + 0.6) * q * 0.55, y + Math.sin(i * TAU / 4 + 0.6) * q * 0.55, q * 0.62); g.fillStyle = i % 2 ? '#D8434F' : '#F0646A'; g.fill(); } circulo(g, x, y, q * 0.36); g.fillStyle = '#1E1030'; g.fill(); } const b = Math.abs(Math.sin(t * 7)), mx = 20 + Math.sin(t * 1.3) * 3, my = -50 + Math.cos(t * 1.7) * 3; for (const l of [-1, 1]) poli(g, [mx, my, mx + l * (2 + 5 * b), my - 5, mx + l * (2 + 4 * b), my + 3], '#E8E2F7'); } // papoulas e mariposa
  else if (v.acessorio === 'bronze') { const b = Math.sin(t * 13) * and * 2; for (const [w, c] of [[11, v.contorno], [8.4, '#5E3418']]) { g.beginPath(); g.moveTo(11, -28); g.lineTo(18, -20 + b); g.lineTo(15, -10 + b); g.strokeStyle = c; g.lineWidth = w; g.stroke(); } g.beginPath(); g.moveTo(11, -28); g.lineTo(18, -20 + b); g.lineTo(15, -10 + b); g.strokeStyle = '#E0974A'; g.lineWidth = 5.8; g.stroke(); circulo(g, 11, -28, 6); g.fillStyle = '#E0974A'; g.fill(); g.strokeStyle = '#5E3418'; g.lineWidth = 1.4; g.stroke(); circulo(g, 11, -28, 2.2); g.fillStyle = '#FFE0A0'; g.fill(); circulo(g, 18, -20 + b, 3.2); g.fillStyle = '#FFE0A0'; g.fill(); circulo(g, 14.6, -7.5 + b, 5.2); g.fillStyle = '#E0974A'; g.fill(); g.stroke(); poli(g, [-11, -49, 11, -50, 12, -46, -12, -45], '#5E3418'); circulo(g, 4, -47.5, 3); g.fillStyle = '#FFB03A'; g.fill(); } // braço de bronze e óculos de forja
  else if (v.acessorio === 'ondas') { for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - 0.5; g.beginPath(); g.ellipse(-7 + Math.cos(a) * 3.4, -47 + Math.sin(a) * 3.4, 3.4, 2, a, 0, TAU); g.fillStyle = '#FFE9B0'; g.fill(); } circulo(g, -7, -47, 1.8); g.fillStyle = '#F2A93B'; g.fill(); for (let i = 0; i < 3; i++) { const k = (t * 0.5 + i / 3) % 1; circulo(g, 15 + Math.sin(t * 2 + i * 2) * 4, -18 - k * 34, 2.3 - k); g.strokeStyle = '#D6FFF6'; g.lineWidth = 1; g.stroke(); } } // flor e bolhas
  if (estado.ouro) favor5(g, t);
  if (!costas && v.acessorio !== 'aranha' && v.acessorio !== 'orelhas') { circulo(g, 1.5, -26, 2.1); g.fillStyle = OURO; g.fill(); if (v.acessorio === 'sol') poli(g, [0, -24, 3, -24, 3.6, -16, -0.6, -16], '#C1272D'); }
  g.restore();
}

// Para a interface (tela de pacto, códex): (x,y) = pés; ~62 unidades de altura × escala. ouro = detalhe do favor 5.
export function desenharCacadorEm(g, x, y, escala, deusId, t = 0, ouro = false, skin = '') { desenharCacador(g, deusId, x, y, escala, { t, olhar: 1, ouro, skin }); }

// O caçador na arena: mesma figura com contorno claro fino e um escuro por fora, para nunca se perder na horda. Quatro telas pequenas reaproveitadas, uma figura por quadro.
const LT = 100, AT = 112, PX0 = 50, PY0 = 96; let telas = null, escTelas = 0, feita = '', feitaT = -1;
export function desenharCacadorVivo(g, id, x, y, estado, escala) {
  if (!telas || escTelas !== escala) { escTelas = escala; feitaT = -1; telas = [0, 1, 2, 3].map(() => criarTela(LT * escala, AT * escala)); }
  const [A, B, C, D] = telas, pose = id + estado.olhar + (estado.costas ? 1 : 0) + estado.estica + (estado.ouro ? 1 : 0) + (estado.skin || ''), idade = estado.t - feitaT, por = () => g.drawImage(D, x - PX0, y - PY0, D.width / escala, D.height / escala);
  if (pose === feita && idade >= 0 && idade < 0.031) { por(); return; } feita = pose; feitaT = estado.t; const a = A.getContext('2d'); // a figura é refeita ~30 vezes por segundo
  a.setTransform(1, 0, 0, 1, 0, 0); a.clearRect(0, 0, A.width, A.height); a.setTransform(escala, 0, 0, escala, 0, 0); chapado = true; desenharCacador(a, id, PX0, PY0, 0.96, estado); chapado = false;
  for (const [t, cor] of [[B, '#FFFFFF'], [C, '#0B0820']]) { const q = t.getContext('2d'); q.globalCompositeOperation = 'copy'; q.drawImage(A, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = cor; q.fillRect(0, 0, t.width, t.height); }
  const d = D.getContext('2d'), e = escala; d.clearRect(0, 0, D.width, D.height); // montado à parte para a transparência (invencível, invisível) valer para o conjunto
  for (const [t, r] of [[C, 3.1], [B, 1.4]]) for (let i = 0; i < 8; i++) d.drawImage(t, Math.cos(i * TAU / 8) * r * e, Math.sin(i * TAU / 8) * r * e); d.drawImage(A, 0, 0); por();
}

const silhuetas = new Map(); // rastro do dash: silhueta chapada na cor do deus
export function silhueta(id, escala, skin = '') {
  const k = id + escala + skin; let c = silhuetas.get(k); if (c) return c;
  c = criarTela(70 * escala, 84 * escala); const g = c.getContext('2d'); g.scale(escala, escala); chapado = true; desenharCacador(g, id, 35, 78, 1, { andar: 0.6, t: 0.1, skin }); chapado = false;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = (VESTES[id] || VESTES.anansi).aro; g.fillRect(0, 0, c.width, c.height); silhuetas.set(k, c); return c;
}
// Cópia ilusória (Espelhos, Ilusão): figura chapada em duas cores, com faixas vazadas.
export function fantasma(id, cor, escala, skin = '') {
  const k = 'f' + id + cor + escala + skin; let c = silhuetas.get(k); if (c) return c;
  c = criarTela(70 * escala, 84 * escala); const g = c.getContext('2d'); g.scale(escala, escala); chapado = true; desenharCacador(g, id, 35, 78, 1, { t: 0.2, skin }); chapado = false;
  g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.72; g.fillStyle = cor; g.fillRect(0, 0, 70, 84); g.globalAlpha = 1; g.globalCompositeOperation = 'destination-out'; for (let y = 2; y < 84; y += 6) g.fillRect(0, y, 70, 1.8); silhuetas.set(k, c); return c;
}
export const limparSilhuetas = () => silhuetas.clear();
