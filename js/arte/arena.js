// Cenário: a arena inteira é desenhada uma única vez por área; por quadro só copiamos a fatia visível. O que muda de área para área está em arena_temas.js e arena_temas3.js.
import { ARENA, ESCADA, CAMERA_TOPO } from '../config.js';
import { criarRng, TAU } from '../util.js';
import { criarTela, poli, losango, circulo } from './formas.js';
import { TEMAS as TEMAS_A } from './arena_temas.js';
import { TEMAS3 } from './arena_temas3.js';
import { Pincel, TINTA } from './criaturas_base.js';

const TEMAS = { ...TEMAS_A, ...TEMAS3 };
export const TOPO = CAMERA_TOPO, BASE = 210; // margens além da arena: o topo dá espaço para o HUD; a base some no escuro
export const VITRAL = ['#3E28A0', '#17706F', '#5B2EE5', '#1E5C7A']; // mandala da tela de título

// Voltas completas da torre (intensidade 1+) deixam as mesmas cores mais saturadas; o piso não clareia, para o jogo seguir legível.
function intensificar(hex, f) {
  const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255], m = (c[0] + c[1] + c[2]) / 3;
  return '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, m + (v - m) * f))).toString(16).padStart(2, '0')).join('');
}
export function paletaDaArea(area, intensidade = 0) {
  const id = typeof area === 'string' ? area : area?.id, nome = TEMAS[id] ? id : 'grega', p = { ...TEMAS[nome].pal, nome }; // área ausente ou nova: cai no mármore neutro
  if (intensidade) { const f = 1 + 0.25 * Math.min(3, intensidade); p.piso = p.piso.map((c) => intensificar(c, f)); for (const k of ['linha', 'junta', 'chao2']) p[k] = intensificar(p[k], f); }
  return p;
}

export const LAMPADAS = [[322, 156], [578, 156], [25, 470], [875, 470], [25, 1010], [875, 1010]]; // y = boca da chama
const PORTA = { base: 96, w: 124, h: 172 }, X = ESCADA.x;

function vao(g, tipo, x, base, w, h) { // contorno da passagem de cada área
  const m = w / 2; g.beginPath(); g.moveTo(x - m, base);
  if (tipo === 'reto') { g.lineTo(x - m, base - h); g.lineTo(x + m, base - h); }
  else if (tipo === 'trapezio') { g.lineTo(x - m * 0.84, base - h); g.lineTo(x + m * 0.84, base - h); }
  else if (tipo === 'redondo') { g.lineTo(x - m, base - h + m); g.arc(x, base - h + m, m, Math.PI, 0); }
  else if (tipo === 'lobos') { const y = base - h * 0.62; g.lineTo(x - m, y); for (let i = 0; i < 5; i++) { const a0 = Math.PI + i * Math.PI / 5, a1 = a0 + Math.PI / 5, am = (a0 + a1) / 2, ry = h * 0.38, e = 1.16; g.quadraticCurveTo(x + Math.cos(am) * m * e, y + Math.sin(am) * ry * e, x + Math.cos(a1) * m, y + Math.sin(a1) * ry); } }
  else { g.lineTo(x - m, base - h * 0.5); g.quadraticCurveTo(x - m, base - h * 0.84, x, base - h); g.quadraticCurveTo(x + m, base - h * 0.84, x + m, base - h * 0.5); }
  g.lineTo(x + m, base); g.closePath();
}
function passagem(g, pal, aberta) { // fechada: noite e grade; aberta: luz dourada de raios chapados
  const { base, w, h } = PORTA; g.save(); vao(g, pal.vao, X, base, w, h); g.fillStyle = aberta ? '#FFC24D' : TINTA; g.fill(); g.clip();
  if (aberta) { for (let i = 0; i < 18; i++) { const a = i * TAU / 18; poli(g, [X, base - 62, X + Math.cos(a) * 210, base - 62 + Math.sin(a) * 210, X + Math.cos(a + 0.17) * 210, base - 62 + Math.sin(a + 0.17) * 210], i % 2 ? '#FFE08A' : '#FFD064'); } circulo(g, X, base - 62, 40); g.fillStyle = '#FFF3CF'; g.fill(); circulo(g, X, base - 62, 24); g.fillStyle = '#FFFFFF'; g.fill(); }
  else {
    g.globalAlpha = 0.5; g.fillStyle = pal.parede; g.fillRect(X - w, base - h - 4, w * 2, h * 0.55); g.globalAlpha = 1;
    for (const [cor, q] of [[TINTA, 9], [pal.frente, 5]]) { g.strokeStyle = cor; g.lineWidth = q; g.beginPath(); for (let i = -2; i <= 2; i++) { g.moveTo(X + i * 24, base - h); g.lineTo(X + i * 24, base); } for (let i = 0; i < 4; i++) { g.moveTo(X - w / 2, base - 24 - i * 40); g.lineTo(X + w / 2, base - 24 - i * 40); } g.stroke(); }
    losango(g, X, base - 72, 30); g.fillStyle = TINTA; g.fill(); losango(g, X, base - 72, 24); g.fillStyle = pal.degrau; g.fill(); poli(g, [X, base - 96, X + 24, base - 72, X, base - 48], pal.frente); circulo(g, X, base - 76, 5); g.fillStyle = TINTA; g.fill(); poli(g, [X - 3, base - 75, X + 3, base - 75, X + 5, base - 61, X - 5, base - 61], TINTA); // lacre
  }
  g.restore(); vao(g, pal.vao, X, base, w, h); g.strokeStyle = TINTA; g.lineWidth = 9; g.stroke(); g.strokeStyle = aberta ? '#FFE9B0' : pal.linha; g.lineWidth = 3.5; g.stroke();
}
function degraus(g, pal, aberta) {
  const n = 6, y0 = 96, y1 = ARENA.y0 + 6, h = (y1 - y0) / n, tons = ['#A57F43', '#B88B49', '#C89850', '#D6A85A', '#E3B564', '#F0C574'];
  for (let i = 0; i < n; i++) { const y = y1 - (i + 1) * h, w = ESCADA.w - i * 5; g.fillStyle = TINTA; g.fillRect(X - w / 2 - 2, y - 2, w + 4, h + 2); g.fillStyle = aberta ? tons[i] : pal.degrau; g.globalAlpha = aberta ? 1 : 0.6 + i * 0.07; g.fillRect(X - w / 2, y, w, h * 0.52); g.globalAlpha = 1; g.fillStyle = aberta ? '#6B4A2E' : pal.frente; g.fillRect(X - w / 2, y + h * 0.52, w, h * 0.42); }
}
function corrimao(p, pal) { for (const s of [-1, 1]) { const x = X + s * (ESCADA.w / 2 + 11); p.q([x - 10, 92, x + 10, 92, x + 11, ARENA.y0 + 14, x - 11, ARENA.y0 + 14], pal.degrau, pal.frente, 6); p.q([x - 13, 96, x + 13, 96, x + 10, 84, x - 10, 84], pal.clara, pal.frente, 3); p.q([x - 15, ARENA.y0 + 16, x + 15, ARENA.y0 + 16, x + 13, ARENA.y0 - 8, x - 13, ARENA.y0 - 8], pal.clara, pal.frente, 4); } }

export function construirArena(pal, escala) {
  const H = TOPO + ARENA.h + BASE, c = criarTela(ARENA.w * escala, H * escala), g = c.getContext('2d', { alpha: false }), rng = criarRng(77), T = TEMAS[pal.nome], p = new Pincel(g, 2.6), { x0, x1, y0, y1, w } = ARENA;
  g.scale(escala, escala); g.translate(0, TOPO); g.fillStyle = pal.vazio; g.fillRect(0, -TOPO, w, H);
  // piso: desenho chapado, motivo central e penumbra nas bordas
  g.save(); g.beginPath(); g.rect(x0 - 8, y0 - 10, x1 - x0 + 16, y1 - y0 + 20); g.clip(); g.lineCap = 'butt'; T.piso(g, pal, rng); g.globalAlpha = 1; T.motivo(g, pal); g.globalAlpha = 0.26; g.fillStyle = pal.piso[0]; circulo(g, 450, 752, 330); g.fill(); g.globalAlpha = 1; // véu: o motivo fica atrás do combate
  let gr = g.createRadialGradient(450, 752, 60, 450, 752, 660); gr.addColorStop(0, `rgba(${pal.luz},.12)`); gr.addColorStop(0.5, `rgba(${pal.luz},.04)`); gr.addColorStop(1, 'rgba(6,4,20,.42)'); g.fillStyle = gr; g.fillRect(0, y0 - 20, w, y1 - y0 + 40); g.restore();
  // parede do fundo, portal e escada
  g.save(); g.beginPath(); g.rect(0, -TOPO, w, TOPO + y0); g.clip(); g.fillStyle = pal.parede; g.fillRect(0, -TOPO, w, TOPO + y0); g.lineCap = g.lineJoin = 'round'; T.fundo(g, pal, p, rng); g.restore();
  gr = g.createLinearGradient(0, -TOPO, 0, -70); gr.addColorStop(0, pal.vazio); gr.addColorStop(1, pal.vazio + '00'); g.fillStyle = gr; g.fillRect(0, -TOPO, w, 150); // o topo escurece para o HUD
  g.fillStyle = TINTA; g.fillRect(0, y0 - 5, w, 7); passagem(g, pal, false); T.moldura(g, pal, p); g.fillStyle = TINTA; g.fillRect(X - 88, 90, 176, 112); degraus(g, pal, false); corrimao(p, pal);
  // laterais (desenhadas à esquerda e espelhadas) e base
  for (const s of [1, -1]) { g.save(); if (s < 0) { g.translate(w, 0); g.scale(-1, 1); } g.beginPath(); g.rect(0, y0 + 2, 84, y1 - y0 + 60); g.clip(); T.lateral(g, pal, p, criarRng(31)); g.restore(); }
  g.globalAlpha = 0.9; g.fillStyle = pal.escura; g.fillRect(0, y1 + 8, w, BASE + 60); g.globalAlpha = 1; T.base(g, pal, p, rng);
  gr = g.createLinearGradient(0, y1 + 50, 0, y1 + 230); gr.addColorStop(0, pal.vazio + '00'); gr.addColorStop(1, pal.vazio); g.fillStyle = gr; g.fillRect(0, y1 + 50, w, BASE + 30);
  // sombra projetada das paredes no piso
  const S = (a, b, d, e, x, y, l, h) => { const q = g.createLinearGradient(a, b, d, e); q.addColorStop(0, 'rgba(5,3,18,.55)'); q.addColorStop(1, 'rgba(5,3,18,0)'); g.fillStyle = q; g.fillRect(x, y, l, h); };
  S(0, y0 + 2, 0, y0 + 42, x0, y0 + 2, 300, 40); S(0, y0 + 2, 0, y0 + 42, 550, y0 + 2, 300, 40);
  for (const [x, y] of LAMPADAS) T.lampada(g, pal, p, x, y);
  return c;
}

// Portal aberto e luz derramada no piso; coberto pela moldura da área, que é redesenhada por cima.
export const ABERTO = { x: 250, y: -190, w: 400, h: 610 };
export function construirAberto(pal, escala) {
  const c = criarTela(ABERTO.w * escala, ABERTO.h * escala), g = c.getContext('2d'), p = new Pincel(g, 2.6); g.scale(escala, escala); g.translate(-ABERTO.x, -ABERTO.y);
  let gr = g.createRadialGradient(450, 30, 10, 450, 30, 200); gr.addColorStop(0, 'rgba(255,206,110,.7)'); gr.addColorStop(1, 'rgba(255,206,110,0)'); g.fillStyle = gr; g.fillRect(ABERTO.x, ABERTO.y, ABERTO.w, 400);
  gr = g.createLinearGradient(0, 190, 0, 410); gr.addColorStop(0, 'rgba(255,214,130,.5)'); gr.addColorStop(1, 'rgba(255,214,130,0)'); poli(g, [365, 196, 535, 196, 610, 410, 290, 410]); g.fillStyle = gr; g.fill();
  passagem(g, pal, true); TEMAS[pal.nome].moldura(g, pal, p); degraus(g, pal, true); corrimao(p, pal); return c;
}
export function construirHalo(cor, r = 64) { // brilho radial barato de carimbar
  const c = criarTela(r * 2, r * 2), g = c.getContext('2d'), gr = g.createRadialGradient(r, r, 0, r, r, r); gr.addColorStop(0, cor); gr.addColorStop(0.35, cor + '66'); gr.addColorStop(1, cor + '00'); g.fillStyle = gr; circulo(g, r, r, r); g.fill(); return c;
}
export function desenharChama(g, x, y, t, pal, e = 1) {
  for (let k = 0; k < 2; k++) {
    const s = (k ? 0.52 : 1) * e, a = Math.sin(t * 7 + x + k) * 4 * s, h = (31 + Math.sin(t * 11 + x * 2) * 4) * s;
    g.beginPath(); g.moveTo(x - 11 * s, y); g.quadraticCurveTo(x - 14 * s, y - h * 0.4, x - 3 * s + a * 0.5, y - h * 0.62); g.lineTo(x + a, y - h); g.quadraticCurveTo(x + 14 * s, y - h * 0.5, x + 11 * s, y); g.closePath(); if (!k) { g.strokeStyle = TINTA; g.lineWidth = 4; g.stroke(); } g.fillStyle = k ? pal.chamaClara : pal.chama; g.fill();
  }
}
export function desenharSetas(g, t) { // divisas subindo a escada aberta
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.9 + i / 3) % 1, y = 262 - k * 86; g.globalAlpha = Math.sin(k * Math.PI); poli(g, [426, y + 14, 450, y - 6, 474, y + 14, 474, y + 25, 450, y + 5, 426, y + 25], '#FFF2CC'); g.strokeStyle = '#7A4F14'; g.lineWidth = 2; g.stroke();
  }
  g.globalAlpha = 1;
}

// Partículas do ar de cada área: poucas, chapadas, calculadas do relógio (sem estado). Desligadas com efeitos reduzidos.
const AR = { // [n, cores, vx, vy, balanço, forma]
  akan: [14, ['#F0B93A', '#C98A26', '#FFE9A8'], -8, 24, 20, 'folha'], xintoista: [20, ['#FFC9D6', '#F29DB6', '#FFE3EB'], -26, 30, 26, 'petala'], mexica: [10, ['#5FF0DC', '#D8443F', '#F0B93A'], 12, 18, 30, 'pena'], nordica: [26, ['#FFFFFF', '#CFE4FF'], -14, 36, 14, 'neve'],
  brasileira: [14, ['#4FA868', '#B0733F', '#7BE38B'], 18, 26, 26, 'folha'], grega: [12, ['#F5EFE0', '#F0C25A'], 6, -10, 16, 'po'], egipcia: [18, ['#FFD98A', '#D9AE6A'], 44, 6, 10, 'areia'], hindu: [16, ['#FF9A2A', '#FFC74A', '#FF8FB0'], 5, -20, 18, 'fagulha'],
  mesopotamica: [14, ['#F0C25A', '#8FB8FF', '#FFE9B0'], 16, -5, 22, 'po'], celta: [14, ['#B8F58A', '#DFFFC0'], 4, -9, 34, 'po'], polinesia: [16, ['#FF7A45', '#FFC25A'], 9, -30, 20, 'fagulha'], eslava: [26, ['#FFFFFF', '#E3DAFF'], 16, 40, 18, 'neve'],
};
export function desenharAr(g, nome, cx, cy, vw, vh, t, forca = 1) {
  const A = AR[nome]; if (!A) return; const [n, cores, vx, vy, bal, f] = A, q = Math.round(n * forca);
  for (let i = 0; i < q; i++) {
    const s = 0.6 + (i * 0.37) % 0.7, L = vw + 80, H = vh + 80, x = cx - 40 + (((i * 173.3 + vx * s * t + Math.sin(t * 0.9 + i) * bal - cx * 0.6) % L) + L) % L, y = cy - 40 + (((i * 97.7 + vy * s * t - cy * 0.6) % H) + H) % H, a = t * (0.6 + s) + i; // a profundidade falsa vem da câmera a 60%
    g.fillStyle = cores[i % cores.length]; g.globalAlpha = 0.5; g.beginPath();
    if (f === 'neve' || f === 'po') g.arc(x, y, 1.6 * s + 0.6, 0, TAU);
    else if (f === 'fagulha') g.ellipse(x, y, 1.8 * s, 3 * s, 0, 0, TAU);
    else if (f === 'areia') g.ellipse(x, y, 8 * s, 0.9, 0.12, 0, TAU);
    else if (f === 'pena') g.ellipse(x, y, 7 * s, 1.9 * s, Math.sin(a) * 0.8 + 0.6, 0, TAU);
    else g.ellipse(x, y, (f === 'petala' ? 4.4 : 5.6) * s, Math.abs(Math.cos(a)) * 2.4 * s + 0.6, a * 0.7, 0, TAU);
    g.fill();
  }
  g.globalAlpha = 1;
}
// Ao fundo: aurora que ondula (nórdica) e relâmpago distante (brasileira). Só quando a parede do fundo está na tela.
export function desenharCeu(g, nome, t) {
  if (nome === 'nordica') for (let k = 0; k < 2; k++) { // some perto do portal, para não lavar a passagem
    const meio = (x) => -66 + k * 34 + Math.sin(x * 0.01 + t * 0.5 + k * 2) * 26, alt = (x) => 24 * Math.max(0, Math.min(1, (Math.abs(x - 450) - 120) / 160));
    g.beginPath(); for (let x = 0; x <= 900; x += 50) g.lineTo(x, meio(x) + alt(x)); for (let x = 900; x >= 0; x -= 50) g.lineTo(x, meio(x + 40) - alt(x)); g.closePath(); g.globalAlpha = 0.15 + Math.sin(t * 0.8 + k) * 0.06; g.fillStyle = k ? '#7BE38B' : '#A8F0D8'; g.fill();
  }
  else if (nome === 'brasileira') { const c = t % 7.3, n = Math.floor(t / 7.3); if (c > 0.5) return; const x = 90 + (n * 271) % 720, a = (c < 0.1 || (c > 0.18 && c < 0.3) ? 1 : 0.35) * (1 - c * 1.6); g.globalAlpha = a * 0.16; g.fillStyle = '#DCEBFF'; g.fillRect(0, -TOPO, 900, 250); g.globalAlpha = a; g.strokeStyle = '#FFF6CF'; g.lineWidth = 3; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(x, -130); for (let i = 1; i < 7; i++) g.lineTo(x + Math.sin(n * 3.3 + i * 5.1) * 17, -130 + i * 26); g.stroke(); }
  else if (nome === 'eslava') for (let k = 0; k < 3; k++) { g.beginPath(); for (let x = 0; x <= 900; x += 45) g.lineTo(x, -118 + k * 13 + Math.sin(x * 0.012 + t * 0.35 + k * 1.7) * 14); for (let x = 900; x >= 0; x -= 45) g.lineTo(x, -84 + k * 15 + Math.sin(x * 0.015 + t * 0.5 + k) * 17); g.closePath(); g.globalAlpha = 0.13 + Math.sin(t * 0.7 + k * 2) * 0.05; g.fillStyle = ['#7BF0B0', '#E07AD8', '#8FB8FF'][k]; g.fill(); }
  else if (nome === 'mesopotamica') for (let i = 0; i < 14; i++) { const x = (i * 181 + 40) % 900, y = -138 + (i * 37) % 44; if (Math.abs(x - 450) < 130) continue; const r = 2.6 + Math.sin(t * 1.7 + i * 2.1) * 1.8; if (r < 1) continue; g.globalAlpha = 0.75; g.fillStyle = '#FFE9B0'; g.beginPath(); g.moveTo(x, y - r * 1.7); g.lineTo(x + r * 0.5, y); g.lineTo(x, y + r * 1.7); g.lineTo(x - r * 0.5, y); g.fill(); }
  else if (nome === 'celta') { g.fillStyle = '#D6F0DC'; for (let i = 0; i < 5; i++) { const x = ((i * 260 + t * (9 + i * 3)) % 1300) - 200; g.globalAlpha = 0.12; g.beginPath(); g.ellipse(x, -44 + (i % 3) * 20, 170, 13 + (i % 2) * 6, 0, 0, TAU); g.fill(); } }
  else if (nome === 'polinesia') for (let i = 0; i < 8; i++) { const k = (t * 0.16 + i / 8) % 1, x = (i % 2 ? 712 : 188) + Math.sin(i * 3 + k * 4) * (10 + k * 26); g.globalAlpha = (1 - k) * 0.24; g.fillStyle = k < 0.25 ? '#FF9A4D' : '#B49AB8'; g.beginPath(); g.arc(x, -92 - k * 60, 9 + k * 20, 0, TAU); g.fill(); }
  g.globalAlpha = 1;
}
