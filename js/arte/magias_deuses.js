// Desenho das magias da rodada 2 (deuses). Formato de js/arte/nivel3.js; js/arte/efeitos.js junta tudo.
// Serigrafia chapada: poucas cores por figura, contorno índigo. Aliados ganham uma roda clara no chão, na cor da magia.
import { TAU, limitar } from '../util.js';
import { caminho, poli, losango, circulo, estrela } from './formas.js';
import { fantasma } from './cacador.js';

const INDIGO = '#141033', CREME = '#FFF3D6', BRONZE = '#C9813A', BRONZE_S = '#8A4F22', BRONZE_C = '#F2BE74';
// Figura = caminhos SVG em uma grade de -15..15 (10 = raio pedido em fx.por). Primeiro o contorno de tudo, depois as cores.
const figura = (partes, contorno = 2.4) => (g, c) => {
  g.save(); g.scale(0.1, 0.1); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = INDIGO; g.lineWidth = contorno;
  for (const [d] of partes) g.stroke(caminho(d)); for (const [d, cor] of partes) { g.fillStyle = cor || c; g.fill(caminho(d)); } g.restore();
};
const bola = (x, y, r, cor) => [`M${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}Z`, cor];
const raios = (n, r0, r1, w, cor) => { let d = ''; for (let i = 0; i < n; i++) { const a = i * TAU / n, c = Math.cos(a), s = Math.sin(a); d += `M${(c * r0 - s * w).toFixed(2)} ${(s * r0 + c * w).toFixed(2)}L${(c * r1).toFixed(2)} ${(s * r1).toFixed(2)}L${(c * r0 + s * w).toFixed(2)} ${(s * r0 - c * w).toFixed(2)}Z`; } return [d, cor]; };

// Borda solta (areia, pó, cinza): raio que ondula em duas frequências, sem quinas.
const mancha = (g, n, amp) => { g.beginPath(); for (let i = 0; i < 96; i++) { const a = i * TAU / 96; const q = 1 - amp + amp * (0.62 * Math.sin(a * n) + 0.38 * Math.sin(a * (n * 2 - 3) + 1)); g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); };

export const CARIMBOS = {
  // --- Projéteis (apontam para a direita)
  raioSol: figura([['M14 0L2 -4L-13 -1.6L-13 1.6L2 4Z'], ['M11 0L2 -1.8L-9 0L2 1.8Z', '#FFFFFF'], ['M-2 -3.4L1 -8L3 -3.6ZM-2 3.4L1 8L3 3.6Z', '#FF8F5A']]),
  estrelaSonho: figura([['M12 0L3.4 2.6L1 11L-2.6 3.8L-12 4.6L-5 0L-12 -4.6L-2.6 -3.8L1 -11L3.4 -2.6Z'], ['M5 0L0 2L-3 0L0 -2Z', '#FFFFFF'], bola(-12.5, 0, 1.4, '#8F6BFF')]),
  rebite: figura([['M13 0L6 -4.6L6 -2.8L-5 -2.8L-5 -5L-9 -5L-9 5L-5 5L-5 2.8L6 2.8L6 4.6Z', BRONZE], ['M10.6 0L6 -2.6L6 -1L-4 -1L-4 0Z', CREME], ['M-9.5 -2.4L-14.5 0L-9.5 2.4Z', '#FF7A3C']]),
  pena: figura([['M0 14Q-6.5 4 -4 -6Q-2.6 -12 0 -14.4Q2.6 -12 4 -6Q6.5 4 0 14Z'], ['M0 12Q3.8 4 2.6 -6Q1.8 -11 0 -13.4Z', CREME], ['M-0.6 -12L0.6 -12L0.6 14.6L-0.6 14.6Z', INDIGO], ['M-5 -3L-1 0L-1 2L-5.2 0ZM5 2L1 5L1 7L4.8 5Z', INDIGO]], 2),
  chama: figura([['M0 -14Q2 -8 6 -4Q10 1 7.5 7Q5 12.5 0 12.5Q-5.5 12.5 -7.5 7Q-9 2 -5.5 -2Q-5 1 -3 1.5Q-4 -7 0 -14Z'], ['M1 -3Q5 2 4 6.5Q2.5 10.5 -0.5 10.5Q-4 10 -4 6.5Q-3.4 4 -1.6 3Q0 1 1 -3Z', '#E9FFD0']]),
  // --- Servos e objetos
  livro: figura([ // aberto, com a aranha que conta a história
    ['M0 8Q-7 4 -14 6.5L-14 -7.5Q-7 -10.5 0 -6Q7 -10.5 14 -7.5L14 6.5Q7 4 0 8Z', '#6A35E0'], ['M0 5.5Q-6 2 -12.4 4L-12.4 -7Q-6 -9 0 -4.6Z', CREME], ['M0 5.5Q6 2 12.4 4L12.4 -7Q6 -9 0 -4.6Z', '#E6D3A8'],
    ['M-10.6 -5L-7 -5.4L-7 -4.4L-10.6 -4ZM-10.6 -2.4L-3.4 -2.4L-3.4 -1.4L-10.6 -1.4ZM-10.6 0.2L-4.6 0.4L-4.6 1.4L-10.6 1.2Z', '#8A6BC8'], bola(6.4, -2.2, 2, INDIGO), bola(6.4, 0.6, 1.2, INDIGO),
    ['M4.8 -2.6L2.4 -5L3 -5.4L5.4 -3.4ZM4.8 -1.4L2 0.6L2.6 1.2L5.2 -0.8ZM8 -2.6L10.4 -5L9.8 -5.4L7.4 -3.4ZM8 -1.4L10.8 0.6L10.2 1.2L7.6 -0.8Z', INDIGO]]),
  livroFechado: figura([['M-9 -11L8 -11Q10 -11 10 -9L10 11L-7 11Q-9.5 11 -9.5 8.5Z', '#6A35E0'], ['M-7 7.6L9 7.6L9 9.8L-7 9.8Z', CREME], ['M0.5 -8L5 -1.8L0.5 4.4L-4 -1.8Z', '#E9C46A'], bola(0.5, -1.8, 1.8, INDIGO)]),
  espelho: figura([raios(8, 9.5, 14, 2, '#E8862E'), bola(0, 0, 10.6, '#B5702A'), bola(0, 0, 8.4, '#FFE08A'), ['M-6 -3Q-4 -7.4 1 -7.6Q-3 -4 -4.6 1.6ZM2 6.4Q5.6 5 6.4 1.4Q4.6 4 1.4 4.6Z', '#FFFFFF']]),
  mascara: figura([ // máscara dourada de riso torto, com chifres
    ['M-8 -7Q-14 -8 -12.6 -14.4Q-9 -11 -4.5 -10ZM8 -7Q14 -8 12.6 -14.4Q9 -11 4.5 -10Z', '#1F9E5A'], ['M-9.6 -8Q0 -12.4 9.6 -8Q11 2 5.6 8.6Q2.6 12.4 0 12.6Q-2.6 12.4 -5.6 8.6Q-11 2 -9.6 -8Z', '#F0C64A'], ['M0 -10.2Q5 -10.2 9.6 -8Q11 2 5.6 8.6Q2.6 12.4 0 12.6Z', '#B8862A'],
    ['M-7.6 -3.6Q-4.4 -7 -1.6 -3.4Q-4.6 -1.4 -7.6 -3.6ZM7.6 -5Q4.4 -7.4 1.6 -3.4Q4.8 -2 7.6 -5Z', INDIGO], ['M-6.4 3Q0 7 7 1.4Q5 9.4 0 9.4Q-4.6 9 -6.4 3Z', INDIGO], ['M-4.4 4.8Q0 6.8 5.2 3.8L4.6 5.4Q0 8 -3.6 6.4Z', CREME]]),
  mascaraRisada: (g, c) => CARIMBOS.mascara(g, c),
  olho: figura([ // olho egípcio: sobrancelha, amêndoa, risco e caracol
    ['M-13 -6Q-4 -13.6 13.4 -8L13 -5.8Q-3 -10.4 -12 -3.4Z', '#E8B84B'], ['M-13 0Q-5 -8 4 -6Q10 -4.4 14 0Q8 5.6 1 5.6Q-7 5.6 -13 0Z', CREME], bola(0.6, -0.4, 4.6), bola(0.6, -0.4, 2.2, INDIGO), ['M-3 5L0.4 5.6L-0.6 13.4L-3.6 12.4Z', '#E8B84B'], ['M4 5Q11 7 11.4 11Q11 14 8 13.4Q6.4 12.6 7.2 11Q8.6 11.8 9 10.6Q8 8 2 7Z', '#E8B84B'], bola(-0.8, -2, 1, '#FFFFFF')]),
  gato: figura([ // em pleno salto, para a direita
    ['M-7 0.6Q-14 -1 -13.4 -8.6Q-12.6 -13 -8.4 -12.6Q-7.4 -11.4 -8.8 -10.6Q-11 -10.4 -10.6 -7.4Q-10.2 -3.6 -5 -3Z'], ['M-5.6 0L-13.6 5.4L-12.8 7.6L-4 5ZM-3 2L-9 9L-7.2 10.4L1 4Z', '#1E8F86'], ['M3.4 1.6L10.6 8L12 6.6L7.6 0ZM5 -0.6L14 3.6L14.4 1.6L7.6 -3Z'],
    ['M-8.4 1.6Q-7.4 -5.4 0 -4.4Q6 -5 8.6 -2.4Q8.6 3.4 1.6 3.8Q-5.6 6.4 -8.4 1.6Z'], ['M6.2 -7.4L6.4 -13.4L9.4 -9.4L11.6 -9.4L14.4 -13L14.4 -7Q14.4 -2.4 10.2 -2.2Q6 -2.6 6.2 -7.4Z'], ['M5.2 -3.4L8 -1L6.4 1.4L3.8 -1.4Z', '#FFCB52'], ['M8 -7.2L10 -6.2L8.4 -5.4ZM13 -7.2L11.2 -6.2L12.8 -5.4Z', INDIGO], ['M-5 -1Q0 -3 5 -1.4Q0 -0.4 -5 1Z', '#D6FFF4']]),
  cano: figura([['M-7 -5.4L2 -5.4L2 -3.6L12 -3.6L12 -5.4L14.4 -5.4L14.4 5.4L12 5.4L12 3.6L2 3.6L2 5.4L-7 5.4Q-10.4 0 -7 -5.4Z', BRONZE], ['M-7 -5.4L2 -5.4L2 -3.6L12 -3.6L12 -1.4L-8.4 -1.4Q-8 -4 -7 -5.4Z', BRONZE_C], ['M2 -5.4L4 -5.4L4 5.4L2 5.4Z', INDIGO], bola(-3, 0, 2.3, '#FF7A3C')]),
  pedestal: figura([ // tripé com engrenagem
    ['M-3 0L-12.6 10.6L-9 12L1 3ZM3 0L12.6 10.6L9 12L-1 3Z', BRONZE_S], ['M-2 1L2 1L2.4 13.6L-2.4 13.6Z', BRONZE], raios(8, 6, 9.6, 2, BRONZE), bola(0, 0, 7, BRONZE), bola(0, 0, 4, BRONZE_S), bola(0, 0, 1.8, BRONZE_C)]),
  martelo: figura([ // cabo para baixo; a cabeça fica no centro
    ['M-1.8 2L1.8 2L2.2 14.6L-2.2 14.6Z', '#6B3A22'], ['M-2.4 11L2.4 11L2.6 14.8L-2.6 14.8Z', '#E8B84B'], ['M-12.6 -9L12.6 -9L12.6 3.4L-12.6 3.4Z', '#8C93A8'], ['M-12.6 -2.6L12.6 -2.6L12.6 3.4L-12.6 3.4Z', '#565C78'], ['M-14.4 -10.4L-10 -10.4L-10 4.8L-14.4 4.8ZM10 -10.4L14.4 -10.4L14.4 4.8L10 4.8Z', BRONZE], ['M0 -8.4L4.4 -2.8L0 2.8L-4.4 -2.8Z', '#E8B84B'], ['M0.8 -6L-2.2 -2.4L0 -2.4L-0.8 0.6L2.4 -3.4L0.2 -3.4Z', INDIGO]]),
  automato: figura([ // servo de bronze de frente, ombros largos, um só visor
    ['M-6.4 6L-1.2 6L-1.4 14L-7.4 14ZM1.2 6L6.4 6L7.4 14L1.4 14Z', BRONZE_S], ['M-8.6 -5.6L8.6 -5.6L6.4 7.4L-6.4 7.4Z', BRONZE], ['M1 -5.6L8.6 -5.6L6.4 7.4L1 7.4Z', BRONZE_S], bola(-9.6, -3.4, 3.8, BRONZE_C), bola(9.6, -3.4, 3.8, BRONZE), ['M-5 -6L-5 -11Q0 -15.4 5 -11L5 -6Z', BRONZE], ['M-1 -13.2L1 -13.2L2 -14.8L-2 -14.8Z', '#E0482E'], ['M-3.8 -10.2L3.8 -10.2L3.8 -8L-3.8 -8Z', '#8FFFF0'], bola(0, 0.6, 2.7, '#FF7A3C'), bola(0, 0.6, 1.2, CREME), ['M-5 3.6L5 3.6L4.8 4.8L-4.8 4.8Z', INDIGO]]),
  punho: figura([['M-7 -5L3 -7.4L8.4 -4L8.4 4L3 7.4L-7 5Z', BRONZE], ['M-7 -5L3 -7.4L8.4 -4L8.4 -1L-7 -1Z', BRONZE_C], ['M-10 -3.6L-7 -3.6L-7 3.6L-10 3.6Z', BRONZE_S], ['M4 -3L8.4 -3L8.4 -2L4 -2ZM4 0.6L8.4 0.6L8.4 1.6L4 1.6Z', INDIGO]]),
  macaOuro: figura([bola(0, 2, 10.4), ['M-9 -3Q-4 -9.6 0 -6Q4 -9.6 9 -3Q12 4 7.6 9.4Q3 14.4 0 12.4Q-3 14.4 -7.6 9.4Q-12 4 -9 -3Z'], ['M3 -7.4Q7 -7.6 9 -3Q12 4 7.6 9.4Q3 14.4 0 12.4Q8 7 3 -7.4Z', '#C98A1E'], ['M-0.8 -5L-0.4 -12.6L1.8 -12L1 -5Z', '#6B3A22'], ['M1.4 -9Q5 -14.4 11 -12Q8 -7 1.4 -9Z', '#3FA65A'], ['M-7 -1.6Q-5.4 -4.8 -3 -4.6Q-5.6 -1.6 -5.8 2.4Z', '#FFFBE0'], ['M-3.4 4L0 1L3 5L0.4 8L-1.6 6.4Z', '#FFF0B0']]),
  cabecaSerpente: figura([ // cabeça emplumada, para a direita
    ['M-6 -4L-14.4 -12L-8.6 -10.6L-9.4 -14.6L-3 -8.6L-1 -13L2 -5.4ZM-6 4L-14.4 12L-8.6 10.6L-9.4 14.6L-3 8.6L-1 13L2 5.4Z', '#E0524A'], ['M-8 -3L-13.6 -5.6L-10.4 0L-13.6 5.6L-8 3Z', '#FFD76B'], ['M-8 -5.4Q0 -9 8 -5.6L14 -1.6L14 1.6L8 5.6Q0 9 -8 5.4Q-10 0 -8 -5.4Z'], ['M-8 0L14 0L14 1.6L8 5.6Q0 9 -8 5.4Q-9 3 -8 0Z', '#1FA79B'], bola(3.6, -3.4, 1.9, CREME), bola(3.6, 3.4, 1.9, CREME), bola(4, -3.4, 0.9, INDIGO), bola(4, 3.4, 0.9, INDIGO)]),
  gomoSerpente: figura([['M-3 -7L-9 -12L-5 -4ZM-3 7L-9 12L-5 4Z', '#E0524A'], bola(0, 0, 8.6), ['M-8.4 1L8.4 1A8.6 8.6 0 0 1 -8.4 1Z', '#1FA79B'], ['M-3 -4L2 0L-3 4L0 0Z', CREME]], 2),
  lotus: figura([['M-13.4 3Q-14 -3 -9 -5Q-4 -2 0 6Q4 -2 9 -5Q14 -3 13.4 3Q9 10 0 10Q-9 10 -13.4 3Z', '#E0609A'], ['M0 9Q-8.6 2 -6.4 -8Q-1 -5 0 1Q1 -5 6.4 -8Q8.6 2 0 9Z', '#F7A8CB'], ['M0 8Q-4.6 -2 0 -11Q4.6 -2 0 8Z', '#FFE3EF'], bola(0, 5, 2, '#FFC93C')]),
  beijo: figura([['M-12.6 -1Q-7 -8.4 -3.4 -7Q-1 -6.4 0 -4.6Q1 -6.4 3.4 -7Q7 -8.4 12.6 -1Q6 8 0 8Q-6 8 -12.6 -1Z'], ['M-10 -0.8Q-4 -2 0 -0.2Q4 -2 10 -0.8Q4 1.4 0 1.2Q-4 1.4 -10 -0.8Z', INDIGO], ['M-6 4Q0 6 5 3.4Q0 4.4 -6 4Z', CREME]]),
  coroaTorta: figura([['M-10 6L-12.6 -6L-5.4 -0.6L-1 -9.6L4 -1.4L11.4 -8.4L10.4 5Z', '#FFC93C'], ['M-10 6L10.4 5L10.6 8.6L-9.8 9.6Z', '#C1392D'], bola(-12.4, -7, 1.7, '#E0708A'), bola(-1, -10.6, 1.7, '#E0708A'), bola(11.6, -9.4, 1.7, '#E0708A')]),
  luaSono: figura([['M5 -12.4Q-9 -11 -9.6 1Q-9 12 4 12.6Q11 12 13 6Q5 8.6 1 2Q-2.6 -6 5 -12.4Z'], ['M-5.4 1.6Q-3 4.4 -0.2 2.4L0.2 3.4Q-3.4 6 -6.2 2.6Z', INDIGO], ['M6 -5L12.6 -5L8.6 0.4L12.4 0.4L12.4 2L5.4 2L9.6 -3.4L6 -3.4Z', CREME]]),
  garra: figura([['M-12 -9Q0 -11.4 13 -4.4Q0 -7 -12 -6.4Z'], ['M-14 -2Q0 -5 14.6 1.6Q0 -0.4 -14 1.6Z'], ['M-12 6Q0 4 12.6 9.4Q0 7.6 -12 9Z'], ['M-6 -8.6Q2 -8.8 9 -5.6Q0 -7.4 -6 -7.4ZM-7 -1.2Q3 -2.4 10 0.8Q0 -0.8 -7 0.4ZM-6 6.8Q2 6 8 8.4Q0 7.4 -6 8Z', '#FFFFFF']], 2),
  // --- Chãos (raio 1)
  teiaHistoria(g, c) { circulo(g, 0, 0, 1); g.fillStyle = c; g.globalAlpha = 0.1; g.fill(); g.strokeStyle = c; g.globalAlpha = 0.7; g.lineWidth = 0.014; g.setLineDash([0.05, 0.04]); circulo(g, 0, 0, 0.985); g.stroke(); g.setLineDash([]); g.globalAlpha = 0.6; g.lineWidth = 0.012; g.beginPath(); for (let i = 0; i < 9; i++) { const a = i * TAU / 9; for (let q = 0; q <= 12; q++) { const k = q / 12, b = a + k * 0.9; g[q ? 'lineTo' : 'moveTo'](Math.cos(b) * k * 0.96, Math.sin(b) * k * 0.96); } } g.stroke(); g.globalAlpha = 0.85; g.lineWidth = 0.02; circulo(g, 0, 0, 0.42); g.stroke(); g.globalAlpha = 1; },
  areia(g, c) { // poça de areia com redemoinho e marcas de relógio
    mancha(g, 7, 0.035); g.fillStyle = c; g.globalAlpha = 0.26; g.fill(); g.strokeStyle = c; g.globalAlpha = 0.9; g.lineWidth = 0.022; g.stroke(); g.globalAlpha = 0.65; g.lineWidth = 0.026; g.lineCap = 'round';
    for (let b = 0; b < 4; b++) { g.beginPath(); for (let i = 0; i <= 16; i++) { const k = i / 16, a = b * TAU / 4 + k * 2.6; g.lineTo(Math.cos(a) * (0.2 + k * 0.66), Math.sin(a) * (0.2 + k * 0.66)); } g.stroke(); } for (let i = 0; i < 12; i++) { const a = i * TAU / 12; losango(g, Math.cos(a) * 0.9, Math.sin(a) * 0.9, i % 3 ? 0.022 : 0.045); g.fillStyle = CREME; g.globalAlpha = 0.8; g.fill(); } g.globalAlpha = 1;
  },
  ampulhetaIcone: figura([['M-7 -12L7 -12L7 -9.6Q7 -4 1.2 0Q7 4 7 9.6L7 12L-7 12L-7 9.6Q-7 4 -1.2 0Q-7 -4 -7 -9.6Z', '#3E6BD6'], ['M-4.8 -6.6L4.8 -6.6Q4 -3 0 -0.6Q-4 -3 -4.8 -6.6ZM-5 9.6Q-4 5.4 0 4Q4 5.4 5 9.6Z', '#FFE0A0'], ['M-8.6 -13.4L8.6 -13.4L8.6 -11L-8.6 -11ZM-8.6 11L8.6 11L8.6 13.4L-8.6 13.4Z', '#E8B84B']]),
  intriga(g, c) { // roda de setas que se perseguem em sentidos opostos
    circulo(g, 0, 0, 1); g.fillStyle = c; g.globalAlpha = 0.13; g.fill(); g.globalAlpha = 0.9; g.strokeStyle = c; g.lineWidth = 0.022; circulo(g, 0, 0, 0.985); g.stroke();
    for (const [r, n, s, cor] of [[0.86, 6, 1, '#FFC93C'], [0.66, 5, -1, c]]) for (let i = 0; i < n; i++) { const a = i * TAU / n, b = a + s * TAU / n * 0.62; g.beginPath(); g.arc(0, 0, r, a, b, s < 0); g.strokeStyle = cor; g.globalAlpha = 0.85; g.lineWidth = 0.04; g.stroke(); const x = Math.cos(b) * r, y = Math.sin(b) * r, ux = -Math.sin(b) * s, uy = Math.cos(b) * s; poli(g, [x + ux * 0.13, y + uy * 0.13, x - uy * 0.075, y + ux * 0.075, x + uy * 0.075, y - ux * 0.075], cor); } g.globalAlpha = 1;
  },
  cinza(g, c) { g.fillStyle = '#8C7F98'; for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.25 + (i % 3) * 0.24; g.globalAlpha = 0.2; circulo(g, Math.cos(a) * q, Math.sin(a) * q, 0.34 - (i % 2) * 0.08); g.fill(); } g.globalAlpha = 0.75; g.strokeStyle = c; g.lineWidth = 0.02; mancha(g, 9, 0.045); g.stroke(); for (let i = 0; i < 14; i++) { const a = i * 2.4, q = 0.2 + 0.7 * ((i * 0.618) % 1); losango(g, Math.cos(a) * q, Math.sin(a) * q, 0.03 + (i % 3) * 0.012); g.fillStyle = i % 3 ? '#FFB067' : c; g.globalAlpha = 0.95; g.fill(); } g.globalAlpha = 1; },
  poSono(g, c) { mancha(g, 11, 0.04); g.fillStyle = c; g.globalAlpha = 0.17; g.fill(); g.strokeStyle = c; g.globalAlpha = 0.85; g.lineWidth = 0.022; g.stroke(); for (let i = 0; i < 26; i++) { const a = i * 2.4, q = Math.sqrt((i + 0.5) / 26) * 0.9; g.globalAlpha = 0.85; if (i % 5) { circulo(g, Math.cos(a) * q, Math.sin(a) * q, 0.016); g.fillStyle = CREME; } else { estrela(g, Math.cos(a) * q, Math.sin(a) * q, 0.07, 0.026, 4); g.fillStyle = '#FFE9A8'; } g.fill(); } g.globalAlpha = 1; },
  rodaAliada(g, c) { circulo(g, 0, 0, 1); g.fillStyle = c; g.globalAlpha = 0.2; g.fill(); g.globalAlpha = 0.95; g.strokeStyle = c; g.lineWidth = 0.07; circulo(g, 0, 0, 0.95); g.stroke(); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; poli(g, [Math.cos(a) * 1.22, Math.sin(a) * 1.22, Math.cos(a - 0.13) * 1, Math.sin(a - 0.13) * 1, Math.cos(a + 0.13) * 1, Math.sin(a + 0.13) * 1], c); } g.globalAlpha = 1; },
  mostrador(g, c) { g.strokeStyle = c; g.fillStyle = c; g.globalAlpha = 0.1; circulo(g, 0, 0, 1); g.fill(); g.globalAlpha = 0.95; g.lineWidth = 0.035; circulo(g, 0, 0, 0.97); g.stroke(); g.lineWidth = 0.018; circulo(g, 0, 0, 0.82); g.stroke(); for (let i = 0; i < 12; i++) { const a = i * TAU / 12, q = i % 3 ? 0.72 : 0.6; g.lineWidth = i % 3 ? 0.03 : 0.06; g.beginPath(); g.moveTo(Math.cos(a) * q, Math.sin(a) * q); g.lineTo(Math.cos(a) * 0.8, Math.sin(a) * 0.8); g.stroke(); } poli(g, [0, -0.06, 0.52, 0, 0, 0.06], CREME); g.globalAlpha = 1; },
};
const CHAO = { teiaHistoria: 170, areia: 120, intriga: 150, cinza: 100, poSono: 105, mostrador: 90 };
export const PX = { livro: 26, livroFechado: 30, espelho: 24, mascara: 24, mascaraRisada: 60, olho: 26, gato: 24, cano: 20, pedestal: 20, martelo: 64, automato: 26, punho: 14, macaOuro: 20, cabecaSerpente: 34, gomoSerpente: 24, lotus: 20, beijo: 20, coroaTorta: 18, luaSono: 26, garra: 60, chama: 24, pena: 20, rodaAliada: 30, ampulhetaIcone: 18, ...CHAO };

// --- Zonas: fx.por(g, carimbo, cor, x, y, raio, ângulo, opacidade) -------------------------
const abrir = (z, d = 0.18) => limitar(z.t / d, 0.01, 1);
const sombra = (g, x, y, r, a = 0.4) => { g.globalAlpha = a; g.fillStyle = '#05020F'; g.beginPath(); g.ellipse(x, y, r, r * 0.45, 0, 0, TAU); g.fill(); };
const traco = (g, cor, larg, alfa) => { g.strokeStyle = cor; g.lineWidth = larg; g.globalAlpha = alfa; g.stroke(); };
const anel = (g, x, y, r, cor, larg, alfa) => { circulo(g, x, y, Math.max(1, r)); traco(g, cor, larg, alfa); };
function roda(fx, g, z, x, y, r, t, al) { g.save(); g.translate(x, y); g.scale(1, 0.55); fx.por(g, 'rodaAliada', z.cor, 0, 0, r, t * 0.9, al); g.restore(); }
// Carimbo que pode olhar para a esquerda sem ficar de cabeça para baixo.
function virado(fx, g, nome, cor, x, y, r, esquerda, inclina, al) { g.save(); g.translate(x, y); if (esquerda) g.scale(-1, 1); fx.por(g, nome, cor, 0, 0, r, inclina || 0.001, al); g.restore(); }

export const ZONAS = {
  fio(fx, g, z, t, fim) { // fio dourado com laços, passando por todos os ligados
    const P = z.pts, n = z.n; if (!n) return; const pulso = z.a; z.a = Math.max(0, z.a - 0.06); g.lineCap = 'round';
    if (n > 1) { g.beginPath(); for (let i = 0; i < (n > 2 ? n : 1); i++) { const a = i * 2, b = ((i + 1) % n) * 2, mx = (P[a] + P[b]) / 2, my = (P[a + 1] + P[b + 1]) / 2 + 10 + Math.sin(t * 5 + i * 2) * 6; g.moveTo(P[a], P[a + 1]); g.quadraticCurveTo(mx, my, P[b], P[b + 1]); } traco(g, INDIGO, 7, 0.8 * fim); traco(g, '#6A35E0', 4.5, 0.9 * fim); traco(g, pulso > 0.4 ? '#FFFFFF' : z.cor, 2 + pulso * 1.5, fim); }
    for (let i = 0; i < n; i++) { const x = P[i * 2], y = P[i * 2 + 1]; anel(g, x, y, 19 + pulso * 5, INDIGO, 5, 0.6 * fim); anel(g, x, y, 19 + pulso * 5, z.cor, 2.4, fim); losango(g, x, y - 21 - pulso * 5, 4.5, 6); g.fillStyle = z.cor; g.fill(); }
  },
  historias(fx, g, z, t, fim) {
    fx.por(g, 'teiaHistoria', z.cor, z.x, z.y, z.r * abrir(z), -t * 0.9, 0.9 * fim); sombra(g, z.x, z.y + 15, 24, 0.5 * fim); fx.por(g, 'livro', '', z.x, z.y - 4 + Math.sin(t * 4) * 2, 20 * abrir(z), 0.001, fim);
    for (let i = 0; i < 4; i++) { const k = (t * 0.6 + i / 4) % 1, a = i * 1.7 + z.id; fx.por(g, i % 2 ? 'faisca' : 'clarao', '#E9C46A', z.x + Math.sin(a + k * 3) * 16, z.y - 10 - k * 34, i % 2 ? 3 : 5, 0.001, Math.sin(k * Math.PI) * fim); } // letras que sobem
  },
  espelhoSagrado(fx, g, z, t, fim) { const r = z.r * (1 + z.a * 0.22); g.globalAlpha = 0.3 + z.a * 0.4; g.fillStyle = z.cor; circulo(g, z.x, z.y, r * 1.35); g.fill(); fx.por(g, 'espelho', '', z.x, z.y, r * 0.94, t * 0.6, fim); },
  amanhecer(fx, g, z, t) { // semicírculo que sobe atrás do caçador, com leque de raios finos até o alcance real
    const k = abrir(z, z.dur); g.strokeStyle = z.cor; g.globalAlpha = 0.75; g.lineWidth = 2; g.setLineDash([6, 10]); circulo(g, z.x, z.y, z.r); g.stroke(); g.setLineDash([]); g.beginPath(); for (let i = 0; i < 11; i++) { const a = Math.PI + i * Math.PI / 10, c = Math.cos(a), s = Math.sin(a); g.moveTo(z.x + c * 46, z.y + 10 + s * 46); g.lineTo(z.x + c * (46 + 60 * k), z.y + 10 + s * (46 + 60 * k)); } traco(g, '#FFD76B', 4, 0.8);
    g.beginPath(); g.arc(z.x, z.y + 10, 14 + 26 * k, Math.PI, 0); g.closePath(); g.fillStyle = z.cor; g.globalAlpha = 0.85; g.fill(); traco(g, '#FFE9B0', 3, 1);
  },
  serpenteVento(fx, g, z, t) { const P = z.pts, r = z.r; for (let i = 12; i >= 1; i--) { const x = P[i * 2], y = P[i * 2 + 1], a = Math.atan2(P[i * 2 - 1] - y, P[i * 2 - 2] - x); fx.por(g, 'gomoSerpente', z.cor, x, y, r * (0.72 - i * 0.038), a || 0.001, 0.95 - i * 0.03); } fx.por(g, 'cabecaSerpente', z.cor, z.x, z.y, r * 0.98, z.ang || 0.001, 1); },
  penas(fx, g, z, t, fim) { const r = z.r * abrir(z); g.fillStyle = z.cor; g.globalAlpha = 0.12 * fim; circulo(g, z.x, z.y, r); g.fill(); g.setLineDash([14, 10]); g.lineDashOffset = -t * 30; traco(g, z.cor, 2.5, 0.8 * fim); g.setLineDash([]); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + t * 0.7; fx.por(g, 'pena', i % 2 ? '#3FE0B8' : z.cor, z.x + Math.cos(a) * r, z.y + Math.sin(a) * r, 9, a + Math.PI, 0.9 * fim); } },
  mascaras(fx, g, z, t) { const k = limitar(z.t / z.dur, 0, 1), s = 15 + 3 * k; g.globalAlpha = 0.75; g.setLineDash([5, 6]); g.lineDashOffset = t * 26; g.beginPath(); g.ellipse(z.x, z.y + 16, 24, 12, 0, 0, TAU); traco(g, '#54F08A', 2.2, 0.85); g.setLineDash([]); sombra(g, z.x, z.y + 16, 14); for (const d of [-1, 1]) fx.por(g, 'chama', '#54F08A', z.x + d * 15, z.y + 2 + Math.sin(t * 9 + d) * 2, 7, d * 0.25, 0.9); fx.por(g, 'mascara', '', z.x + Math.sin(t * 40) * 2 * k, z.y - 6 + Math.sin(t * 5) * 3, s * abrir(z), Math.sin(t * 6) * 0.16, 1); },
  chamaVerde(fx, g, z, t, fim) { sombra(g, z.x, z.y + 8, 10, 0.35); const y = z.y - z.b; for (let i = 2; i > 0; i--) fx.por(g, 'chama', '#1F9E5A', z.x - Math.cos(z.ang) * i * 11, y - Math.sin(z.ang) * i * 11, 12 - i * 3, 0.001, 0.6 * fim); fx.por(g, 'chama', z.cor, z.x, y, 14 + Math.sin(t * 22) * 1.5, Math.sin(t * 13) * 0.16, fim); },
  corteCobre(fx, g, z, t) { // lua crescente de cobre com miolo claro; raízes de faísca nas pontas
    const k = limitar(z.t / z.dur, 0, 1), al = Math.min(1, (1 - k) * 2.6), q = z.c * (0.75 + 0.25 * k), L = z.r * 0.9; g.beginPath(); g.arc(z.x, z.y, z.a + 4, z.ang - q, z.ang + q); g.arc(z.x - Math.cos(z.ang) * L, z.y - Math.sin(z.ang) * L, z.a + 1, z.ang + q * 0.96, z.ang - q * 0.96, true); g.closePath(); g.lineJoin = 'round'; traco(g, INDIGO, 6, 0.85 * al); g.fillStyle = z.cor; g.globalAlpha = al; g.fill(); traco(g, '#C1392D', 2, al);
    g.beginPath(); g.arc(z.x, z.y, z.a - 1, z.ang - q * 0.8, z.ang + q * 0.8); traco(g, CREME, 4, al); for (const s of [-1, 0, 1]) { const a = z.ang + s * q * 0.85; fx.por(g, 'clarao', '#FFE58A', z.x + Math.cos(a) * z.a, z.y + Math.sin(a) * z.a, 8, t * 9 + s, al); }
  },
  vendavalSagrado(fx, g, z, t, fim) { // funil visto de lado, fitas vermelhas e folhas de cobre
    const r = z.r, al = 0.85 * fim; g.globalAlpha = 0.16 * fim; g.fillStyle = z.cor; circulo(g, z.x, z.y, r); g.fill(); g.setLineDash([18, 12]); g.lineDashOffset = -t * 90; traco(g, z.cor, 2.5, 0.7 * fim); g.setLineDash([]); g.lineCap = 'round';
    for (let i = 0; i < 6; i++) { const w = 8 + i * r * 0.085, y = z.y + 12 - i * 11, x = z.x + Math.sin(t * 5 + i * 0.7) * (2 + i), a = t * 10 + i; g.beginPath(); g.ellipse(x, y, w, w * 0.32, 0, a, a + 4.6); traco(g, INDIGO, 7, 0.5 * al); traco(g, i % 2 ? '#FFB98A' : z.cor, 4, al); }
    for (let i = 0; i < 5; i++) { const a = t * 4 + i * TAU / 5, q = r * (0.55 + 0.35 * (i % 2)); fx.por(g, 'fragmento', i % 2 ? '#FF9C5A' : '#7FB04A', z.x + Math.cos(a) * q, z.y + Math.sin(a) * q * 0.8, 5, a * 2, al); }
  },
  memoria(fx, g, z, t) { // volta do tempo: o arco no chão completa quando está pronta
    const k = limitar(z.a || 0, 0, 1); g.save(); g.translate(z.x, z.y + 13); g.scale(1, 0.55); g.beginPath(); g.arc(0, 0, 44, -Math.PI / 2, -Math.PI / 2 + TAU * k); traco(g, k >= 1 ? '#CFE0FF' : '#5E78C8', k >= 1 ? 3 : 2, k >= 1 ? 0.75 + Math.sin(t * 4) * 0.2 : 0.6); g.restore();
  },
  reverso(fx, g, z, t) { // silhueta azul refazendo o caminho dentro de um mostrador
    const P = z.pts; g.beginPath(); for (let i = 0; i < z.n; i++) g.lineTo(P[i * 2], P[i * 2 + 1]); g.setLineDash([4, 8]); traco(g, '#E3C27A', 2.5, 0.7); g.setLineDash([]); const k = 1 - limitar((z.t / z.dur - 0.75) * 4, 0, 1); fx.por(g, 'mostrador', z.cor, z.x, z.y, z.r, -t * 5, 0.75 * k); g.globalAlpha = 0.72 * k; g.drawImage(fantasma(z.deus, '#9DB8FF', fx.esc), z.x - 35, z.y - 65, 70, 84);
  },
  areiaTempo(fx, g, z, t, fim) { const r = z.r * abrir(z); fx.por(g, 'areia', z.cor, z.x, z.y, r, t * 0.5, 0.9 * fim); const k = limitar(z.t / z.dur, 0, 1); g.fillStyle = '#7A4A1E'; g.globalAlpha = 0.3 * k * fim; circulo(g, z.x, z.y, r * k); g.fill(); fx.por(g, 'ampulhetaIcone', '', z.x, z.y, 15, k * Math.PI, fim); },
  olhoBastet(fx, g, z, t, fim) { const s = 1 + z.a * 0.2; anel(g, z.x, z.y, z.r + 4, INDIGO, 6, 0.6 * fim); g.setLineDash([12, 8]); g.lineDashOffset = t * 24; anel(g, z.x, z.y, z.r + 4, '#FFCB52', 3, fim); g.setLineDash([]); fx.por(g, 'olho', z.cor, z.x, z.y - z.r - 26 + Math.sin(t * 3) * 2, 19 * s * abrir(z), 0.001, fim); },
  gato(fx, g, z, t, fim) { sombra(g, z.x, z.y + 9, 15 - z.b * 0.12, 0.4 * fim); const esq = Math.cos(z.ang) < 0; g.globalAlpha = 0.9; virado(fx, g, 'gato', z.cor, z.x, z.y - 6 - z.b, 18, esq, (z.b > 0 ? -0.15 : 0) + Math.sin(t * 12 + z.id) * 0.05, 0.95 * fim); },
  danca(fx, g, z, t) { // anel de labaredas; o pulso forte tem duas coroas
    if (z.t < 0) return; const k = limitar(z.t / z.dur * 1.12, 0, 1), r = Math.max(2, z.r * k), s = 1 - k * k, n = z.a ? 18 : 14; g.fillStyle = z.cor; g.globalAlpha = 0.12 * s; circulo(g, z.x, z.y, r); g.fill(); traco(g, '#2F6BE0', 7, 0.8 * s); traco(g, z.cor, 4, Math.min(1, s * 1.4)); if (z.a) anel(g, z.x, z.y, r * 0.78, '#FFD27A', 3, s);
    for (let i = 0; i < n; i++) { const a = i * TAU / n + z.b * 0.4 + k * 0.5; fx.por(g, 'chama', i % 2 ? z.cor : '#FFC93C', z.x + Math.cos(a) * r, z.y + Math.sin(a) * r, (z.a ? 13 : 10) * (0.5 + 0.5 * k), a + Math.PI / 2, Math.min(1, s * 1.6)); }
  },
  terceiroOlho(fx, g, z, t) {
    const c = Math.cos(z.ang), s = Math.sin(z.ang), carga = limitar(z.t / 0.28, 0, 1), al = z.c ? limitar((z.dur - z.t) / 0.14, 0, 1) : 1; g.lineCap = 'butt'; const linha = (w, cor, a) => { g.beginPath(); g.moveTo(z.x + c * 22, z.y - 6 + s * 22); g.lineTo(z.x + c * z.a, z.y - 6 + s * z.a); traco(g, cor, w, a * al); };
    if (!z.c) { g.setLineDash([8, 10]); linha(2, '#FFD27A', 0.8 * carga); g.setLineDash([]); } else { const w = z.r * 2 * (1 + Math.sin(t * 50) * 0.08); linha(w + 8, '#C1392D', 0.45); linha(w, z.cor, 0.95); linha(w * 0.45, '#FFF6D8', 1); for (let i = 0; i < 6; i++) { const d = ((t * 3 + i / 6) % 1) * z.a; fx.por(g, 'chama', '#FF7A3C', z.x + c * d - s * z.r * (i % 2 ? 1 : -1), z.y - 6 + s * d + c * z.r * (i % 2 ? 1 : -1), 9, z.ang + Math.PI / 2, 0.9 * al); } }
    fx.por(g, 'olho', '#FF7A3C', z.x, z.y - 62, 13 * (0.6 + 0.4 * carga), 0.001, al);
  },
  cinzas(fx, g, z, t, fim) { const r = z.r * abrir(z); fx.por(g, 'cinza', z.cor, z.x, z.y, r, t * 0.35, 0.9); fx.por(g, 'lotus', '', z.x, z.y, 6 + 10 * limitar(z.t / z.dur, 0, 1), 0.001, 0.5 + 0.5 * (1 - fim)); },
  lotus(fx, g, z, t, fim) { sombra(g, z.x, z.y + 10, 16, 0.4 * fim); anel(g, z.x, z.y, 24 + Math.sin(t * 4) * 3, '#9DF5B0', 2.5, 0.75 * fim); fx.por(g, 'lotus', '', z.x, z.y + Math.sin(t * 3) * 2, 17 * abrir(z), 0.001, fim); },
  maca(fx, g, z, t) { // voa em arco de onde o caçador a jogou até o alvo
    const k = limitar(z.t / z.dur, 0, 1), x = z.b + (z.x - z.b) * k, y = z.c + (z.y - z.c) * k; g.setLineDash([10, 9]); g.lineDashOffset = -t * 40; anel(g, z.x, z.y, z.r, z.cor, 2.2, 0.75); g.setLineDash([]); sombra(g, x, y, 9); fx.por(g, 'macaOuro', z.cor, x, y - 12 - Math.sin(k * Math.PI) * 90, 12, t * 9, 1);
  },
  discordiaMaior(fx, g, z, t, fim) { fx.por(g, 'intriga', z.cor, z.x, z.y, z.r * abrir(z), t * 0.8, 0.9 * fim); fx.por(g, 'macaOuro', '#FFC93C', z.x, z.y - Math.abs(Math.sin(t * 4)) * 8, 11, Math.sin(t * 4) * 0.3, fim); },
  convite(fx, g, z, t, fim) { roda(fx, g, z, z.x, z.y + 14, 30, t, fim); fx.por(g, 'coroaTorta', '', z.x + Math.sin(t * 5) * 3, z.y - 52, 15, 0.2 + Math.sin(t * 5) * 0.12, fim); },
  areiaSono(fx, g, z, t, fim) { const k = limitar(z.t / 0.18, 0, 1); fx.por(g, 'poSono', z.cor, z.x, z.y, z.r * (0.4 + 0.6 * k), t * 0.3, 0.95 * k); fx.por(g, 'luaSono', '#FFE9A8', z.x, z.y - 6 + Math.sin(t * 3) * 3, 18 * k, Math.sin(t * 2) * 0.12, 0.95); },
  pesadeloVivo(fx, g, z, t, fim) { // antes de despertar, só a lua; depois, sombra com chamas roxas
    if (!z.c) { fx.por(g, 'luaSono', '#FFE9A8', z.x + 14, z.y - 34 + Math.sin(t * 3) * 2, 11, 0.001, 0.95); return; } roda(fx, g, z, z.x, z.y + 12, 28, -t, fim); for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + t * 0.8; fx.por(g, 'chama', i % 2 ? '#3A1F8F' : z.cor, z.x + Math.cos(a) * 22, z.y + Math.sin(a) * 15 - 3, 12 + Math.sin(t * 8 + i) * 2, Math.cos(a) * 0.4, 0.9 * fim); }
  },
  sonho(fx, g, z, t, fim) { sombra(g, z.x, z.y + 13, 17, 0.35 * fim); g.globalAlpha = 0.82 * fim * abrir(z); g.drawImage(fantasma(z.deus, z.cor, fx.esc), z.x - 35, z.y - 65 + Math.sin(t * 3) * 3 - 3, 70, 84); for (let i = 0; i < 4; i++) { const a = t * 2 + i * TAU / 4; fx.por(g, 'clarao', '#FFE9A8', z.x + Math.cos(a) * 27, z.y - 20 + Math.sin(a) * 9, 4.5 + z.a * 3, 0.001, 0.9 * fim); } },
  torreta(fx, g, z, t, fim) { const k = abrir(z, 0.25), x = z.x - Math.cos(z.ang) * z.a * 6, y = z.y - 9 - Math.sin(z.ang) * z.a * 6; roda(fx, g, z, z.x, z.y + 13, 22, t * 0.5, 0.6 * fim); fx.por(g, 'pedestal', '', z.x, z.y + 2, 15 * k, 0.001, fim); g.save(); g.translate(x, y); g.rotate(z.ang); if (Math.cos(z.ang) < 0) g.scale(1, -1); fx.por(g, 'cano', '', 4, 0, 17 * k, 0.001, fim); g.restore(); if (z.a > 0.55) fx.por(g, 'clarao', '#FFD08A', z.x + Math.cos(z.ang) * 32, z.y - 9 + Math.sin(z.ang) * 32, 11, t * 9, z.a); },
  martelo(fx, g, z, t) { // mira em bronze no chão, martelo caindo do alto
    const k = limitar(z.t / z.dur, 0, 1); g.globalAlpha = 0.16 + 0.2 * k; g.fillStyle = '#0B0820'; circulo(g, z.x, z.y, z.r * (0.4 + 0.6 * k)); g.fill(); g.setLineDash([16, 8]); anel(g, z.x, z.y, z.r, BRONZE_C, 3, 0.85); g.setLineDash([]); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + TAU / 8, q = z.r * (1.1 - 0.35 * k); losango(g, z.x + Math.cos(a) * q, z.y + Math.sin(a) * q, 6); g.fillStyle = z.cor; g.globalAlpha = 0.9; g.fill(); }
    const q = (1 - k) * (1 - k); fx.por(g, 'martelo', '', z.x + q * 60, z.y - 14 - q * 330, Math.min(48, z.r * 0.48), Math.PI + 0.5 * (1 - k), limitar(k * 2.2, 0, 1));
  },
  automato(fx, g, z, t, fim) { const passo = z.c ? Math.sin(t * 14 + z.k * 2) : 0; roda(fx, g, z, z.x, z.y + 15, 19, t * 0.5, 0.55 * fim); fx.por(g, 'automato', '', z.x, z.y - 5 - Math.abs(passo) * 2.5, 18 * abrir(z), passo * 0.09 || 0.001, fim); const d = 13 + z.a * 17; for (const s of [-1, 1]) { const q = s === 1 ? d : 13; fx.por(g, 'punho', '', z.x + Math.cos(z.ang) * (z.a > 0 ? q : 0) + s * (z.a > 0 ? 6 : 18), z.y + 2 + Math.sin(z.ang) * (z.a > 0 ? q : 0) + passo * s * 2, 8, z.a > 0 ? z.ang || 0.001 : Math.PI / 2, fim); } },
  canto(fx, g, z, t) { // ondas de som onduladas, com bolhas
    if (z.t < 0) return; const k = limitar(z.t / z.dur * 1.12, 0, 1), s = Math.min(1, (1 - k) * 2.2); g.lineJoin = 'round'; for (let q = 0; q < 3; q++) { const r = z.r * k - q * 15; if (r < 4) continue; g.beginPath(); for (let i = 0; i <= 48; i++) { const a = i * TAU / 48, w = r + Math.sin(a * 12 + t * 12 + q) * 4; g.lineTo(z.x + Math.cos(a) * w, z.y + Math.sin(a) * w); } if (!q) traco(g, '#0B5A60', 7, 0.6 * s); traco(g, q === 1 ? '#FF8FB0' : z.cor, 4 - q, s * (1 - q * 0.22)); }
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + z.id, r = z.r * k; anel(g, z.x + Math.cos(a) * r, z.y + Math.sin(a) * r - 6, 4 + (i % 3) * 1.6, CREME, 1.8, s); }
  },
  correnteza(fx, g, z, t, fim) { // faixa de água que corre; z.a = frente, z.b = deslocamento das ondas
    const larg = z.r, x0 = -900, x1 = Math.min(900, z.a), al = fim; if (x1 <= x0) return; g.save(); g.translate(z.x, z.y); g.rotate(z.ang); g.globalAlpha = 0.34 * al; g.fillStyle = '#1463A8'; g.fillRect(x0, -larg, x1 - x0, larg * 2); g.globalAlpha = 0.3 * al; g.fillStyle = z.cor; g.fillRect(x0, -larg * 0.55, x1 - x0, larg * 1.1); g.lineCap = 'round';
    for (const s of [-1, 1]) { g.beginPath(); for (let x = x0; x <= x1; x += 18) g.lineTo(x, s * larg + Math.sin(x * 0.07 - z.b * 0.06) * 4); traco(g, '#DFF6FF', 4, 0.85 * al); }
    g.beginPath(); for (let f = -2; f <= 2; f++) for (let x = x0 + (z.b + f * 47) % 110; x < x1 - 46; x += 110) { const y = f * larg * 0.36; g.moveTo(x, y); g.quadraticCurveTo(x + 12, y - 8, x + 24, y); g.quadraticCurveTo(x + 36, y + 8, x + 48, y); } traco(g, '#BFEAFF', 3, 0.7 * al); if (x1 < 890) for (let i = -3; i <= 3; i++) { circulo(g, x1, i * larg * 0.3, 10); g.fillStyle = '#EAFBFF'; g.globalAlpha = 0.85; g.fill(); } g.restore();
  },
  beijoRio(fx, g, z, t, fim) { if (!z.c) { sombra(g, z.x, z.y + 10, 10); for (let i = 1; i < 4; i++) anel(g, z.x - Math.cos(z.ang) * i * 13, z.y - Math.sin(z.ang) * i * 13, 6 - i, '#8FF0DC', 2, 0.8); fx.por(g, 'beijo', z.cor, z.x, z.y, 13, Math.sin(t * 10) * 0.15, 1); return; } roda(fx, g, z, z.x, z.y + 14, 32, t, fim); for (let i = 0; i < 6; i++) { const k = (t * 0.7 + i / 6) % 1; anel(g, z.x + Math.sin(i * 2.4 + t) * 24, z.y + 12 - k * 50, 3 + (i % 3) * 2, '#8FF0DC', 2, Math.sin(k * Math.PI) * fim); } fx.por(g, 'beijo', z.cor, z.x, z.y - 46 + Math.sin(t * 4) * 2, 11, 0.001, fim); },
};

// --- Efeitos: (fx, g, e, k 0..1, s vida restante, sai) ------------------------------------
const ondaDe = (cor1, cor2, icone = null, tam = 0) => (fx, g, e, k, s, sai) => { const r = e.r * (0.35 + 0.65 * sai); g.fillStyle = e.cor; g.globalAlpha = 0.2 * s; circulo(g, e.x, e.y, r); g.fill(); traco(g, INDIGO, 9 * s + 1, 0.55 * s); traco(g, cor1 || e.cor, 5 * s + 1, s); anel(g, e.x, e.y, r * 0.72, cor2, 2.5, 0.8 * s); if (icone) fx.por(g, icone, e.cor, e.x, e.y, tam * (0.7 + 0.5 * sai), 0.001, Math.min(1, s * 1.8)); };
function petalas(fx, g, e, s, sai, nome, cor, n, tam, gira = 0) { for (let i = 0; i < n; i++) { const a = i * TAU / n + e.semente + gira, q = e.r * (0.25 + 0.7 * sai); fx.por(g, nome, cor, e.x + Math.cos(a) * q, e.y + Math.sin(a) * q, tam * (0.5 + 0.5 * s), a + Math.PI / 2, Math.min(1, s * 1.7)); } }
export const EFEITOS = {
  garras(fx, g, e, k, s) { g.save(); g.translate(e.x, e.y); g.rotate(e.x2 + e.y2 * (0.75 - 0.3 * k)); if (e.y2 < 0) g.scale(1, -1); g.beginPath(); g.rect(-e.r * 1.6, -e.r * 1.6, e.r * 3.2 * Math.min(1, k * 2.8), e.r * 3.2); g.clip(); fx.por(g, 'garra', e.cor, 0, 0, e.r * 0.82, 0.001, Math.min(1, s * 2)); g.restore(); },
  unhaSombra(fx, g, e, k, s) { fx.por(g, 'garra', '#B79CFF', e.x, e.y, e.r * 0.72, e.semente + k, Math.min(0.9, s * 1.6)); },
  macaCaiu(fx, g, e, k, s, sai) { ondaDe(null, '#E0708A')(fx, g, e, k, s, sai); petalas(fx, g, e, s, sai, 'macaOuro', e.cor, 5, 8); },
  encantou(fx, g, e, k, s, sai) { anel(g, e.x, e.y, e.r * (0.6 + 0.5 * sai), e.cor, 3, s); for (let i = 0; i < 5; i++) fx.por(g, 'beijo', '#FF8FB0', e.x + Math.sin(i * 2.5 + k * 3) * e.r * 0.8, e.y - sai * 34 - i * 3, 5 + (i % 2) * 2, 0.001, Math.min(1, s * 1.8)); },
  pesadelo(fx, g, e, k, s, sai) { ondaDe('#8F6BFF', '#FFE9A8')(fx, g, e, k, s, sai); petalas(fx, g, e, s, sai, 'chama', '#8F6BFF', 9, 13); },
  livroFecha(fx, g, e, k, s, sai) { ondaDe('#E9C46A', e.cor)(fx, g, e, k, s, sai); fx.por(g, 'livroFechado', '', e.x, e.y - 6, 20 * (1.25 - 0.25 * sai), 0.12 * (1 - k), Math.min(1, s * 2)); },
  reflexo(fx, g, e, k, s) { g.beginPath(); g.arc(e.x, e.y, e.r * (1 + k * 0.5), e.x2 - 1, e.x2 + 1); traco(g, '#FFFFFF', 6 * s + 1, s); fx.por(g, 'clarao', e.cor, e.x + Math.cos(e.x2) * e.r, e.y + Math.sin(e.x2) * e.r, 14 * s + 3, e.semente, s); },
  amanhecer(fx, g, e, k, s, sai) { // raios de sol até o alcance; o miolo fica vazio para não cobrir o caçador
    const r = e.r * sai, n = 16; for (let i = 0; i < n; i++) { const a = i * TAU / n, w = i % 2 ? 0.05 : 0.085, q = Math.max(44, r * 0.5); poli(g, [e.x + Math.cos(a - w * 1.8) * q, e.y + Math.sin(a - w * 1.8) * q, e.x + Math.cos(a) * r, e.y + Math.sin(a) * r, e.x + Math.cos(a + w * 1.8) * q, e.y + Math.sin(a + w * 1.8) * q]); g.globalAlpha = 0.7 * s; g.fillStyle = i % 2 ? '#FFD76B' : e.cor; g.fill(); } anel(g, e.x, e.y, r, '#FFF3CF', 5 * s + 1, s);
  },
  penaCai(fx, g, e, k, s) { const q = Math.max(0, 1 - k * 5), y = e.y - q * 90; if (!q) anel(g, e.x, e.y, e.r * (0.6 + k), e.cor, 2, s * 0.7); fx.por(g, 'pena', e.cor, e.x, y - 9, 13, Math.PI + 0.2 * Math.sin(e.semente), Math.min(1, s * 2.2)); },
  troca(fx, g, e, k, s, sai) { g.beginPath(); g.moveTo(e.x, e.y); const mx = (e.x + e.x2) / 2, my = (e.y + e.y2) / 2 - 40; g.quadraticCurveTo(mx, my, e.x2, e.y2); g.setLineDash([9, 8]); g.lineDashOffset = -k * 60; traco(g, e.cor, 3.5, s); g.setLineDash([]); for (const [x, y] of [[e.x, e.y], [e.x2, e.y2]]) anel(g, x, y, e.r * (0.4 + sai * 0.8), e.cor, 3, s); },
  mascaraRi(fx, g, e, k, s, sai) { ondaDe('#54F08A', e.cor)(fx, g, e, k, s, sai); petalas(fx, g, e, s, sai, 'chama', '#54F08A', 8, 13); fx.por(g, 'mascaraRisada', '', e.x, e.y - sai * 12, 20 + 14 * sai, 0.001, 0.85 * Math.min(1, s * 1.5)); },
  fogoVerde(fx, g, e, k, s, sai) { anel(g, e.x, e.y, e.r * sai, e.cor, 3, s); petalas(fx, g, e, s, sai, 'chama', e.cor, 4, 9); },
  relogio(fx, g, e, k, s, sai) { fx.por(g, 'mostrador', e.cor, e.x, e.y, Math.max(4, e.r * (1.15 - 0.3 * sai)), -k * 9, s); },
  golpeOlho(fx, g, e, k, s) { const y = e.y - e.r - 24; g.beginPath(); g.moveTo(e.x - 5, y); g.lineTo(e.x + 5, y); g.lineTo(e.x + 12 * s, e.y); g.lineTo(e.x - 12 * s, e.y); g.closePath(); g.fillStyle = '#FFE9A8'; g.globalAlpha = 0.75 * s; g.fill(); fx.por(g, 'clarao', '#FFCB52', e.x, e.y, e.r * 0.6 * s + 4, e.semente, s); },
  floresce(fx, g, e, k, s, sai) { anel(g, e.x, e.y, e.r * sai, e.cor, 3, s * 0.9); petalas(fx, g, e, s, sai, 'lotus', '', 7, 10, k); },
  pisao(fx, g, e, k, s, sai) { anel(g, e.x, e.y, e.r * (0.4 + 0.6 * sai), e.cor, 4 * s + 1, s); fx.por(g, 'clarao', CREME, e.x, e.y, 11 * s + 2, e.semente, s); },
  convite(fx, g, e, k, s, sai) { ondaDe('#FFC93C', '#E0708A', 'coroaTorta', 18)(fx, g, e, k, s, sai); petalas(fx, g, e, s, sai, 'faisca', '#FFC93C', 10, 5); },
  martelada(fx, g, e, k, s, sai) { ondaDe('#FFD08A', e.cor)(fx, g, e, k, s, sai); g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + e.semente; let x = e.x + Math.cos(a) * 18, y = e.y + Math.sin(a) * 18; g.moveTo(x, y); for (let q = 1; q < 4; q++) { const b = a + Math.sin(e.semente * 7 + i * 5 + q * 3) * 0.3, d = 18 + e.r * 0.27 * q * Math.min(1, sai * 1.5); g.lineTo(e.x + Math.cos(b) * d, e.y + Math.sin(b) * d); } } traco(g, INDIGO, 6, 0.8 * s); traco(g, '#FF7A3C', 2.5, s); fx.por(g, 'martelo', '', e.x, e.y - 14, Math.min(48, e.r * 0.48), Math.PI, Math.min(1, s * 1.7)); },
  respingo(fx, g, e, k, s, sai) { anel(g, e.x, e.y, e.r * (0.4 + 0.6 * sai), '#8FF0DC', 4 * s + 1, s); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + e.semente, q = e.r * sai; circulo(g, e.x + Math.cos(a) * q, e.y + Math.sin(a) * q - Math.sin(k * Math.PI) * 16, 4.5 * s + 1); g.fillStyle = i % 2 ? '#DFF6FF' : '#3EA8F0'; g.globalAlpha = s; g.fill(); } },
};
