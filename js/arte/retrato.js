// Retrato vivo do deus, em camadas: tapeçaria (duas camadas em parallax) → medalhão e brilho → figura → partículas → vinheta.
// O que é contínuo e previsível (deriva, respiração, balanço, pulso) fica em CSS (css/retrato.css); aqui ficam composição,
// parallax do toque, partículas e transições. O laço só roda com o palco na página e a aba visível.
import { PATROCINADORES } from '../dados/patrocinadores.js';

const FUNDO = '#141033';
export const BATE_EM = 250, DUR_CARIMBO = 880; // ms: o selo encosta no papel; a run começa (css/telas.css, .carimbo)

// Composição: h = altura da figura em alturas do palco; lado = borda da tela onde o corte do desenho encosta; y = topo (fração do palco);
// x = centro da figura (fração da largura); mw e lw = largura máxima e mínima (fração da tela); rosto = [x, y, lado] em fração da imagem (lado sobre a largura).
const POSE = {
  anansi: { h: 1.2, lado: 'esq', y: 0.06, lw: 0.9, rosto: [0.34, 0.09, 0.44] },
  amaterasu: { h: 1.16, lado: 'dir', y: -0.02, rosto: [0.63, 0.31, 0.46] },
  quetzalcoatl: { h: 1.02, x: 0.5, y: 0.03, mw: 1.03, rosto: [0.63, 0.25, 0.36] },
  loki: { h: 1.14, x: 0.5, y: 0.02, rosto: [0.53, 0.26, 0.46] },
  iansa: { h: 1.08, x: 0.5, y: 0.02, mw: 1, rosto: [0.5, 0.23, 0.38] },
  cronos: { h: 1.36, x: 0.5, y: 0.04, rosto: [0.66, 0.1, 0.5] },
  bastet: { h: 1.02, x: 0.5, y: -0.06, mw: 1, rosto: [0.28, 0.47, 0.46] },
  shiva: { h: 1.04, x: 0.5, y: 0.02, mw: 1.02, rosto: [0.52, 0.29, 0.38] },
  eris: { h: 1.18, lado: 'dir', y: 0.02, rosto: [0.5, 0.34, 0.54] },
  morfeu: { h: 1, lado: 'dir', y: 0.07, mw: 1, rosto: [0.3, 0.21, 0.36] },
  hefesto: { h: 1.16, x: 0.5, y: -0.02, rosto: [0.5, 0.4, 0.66] },
  iara: { h: 1.08, x: 0.5, y: 0.02, rosto: [0.53, 0.46, 0.46] },
};

// --- Padrões ---------------------------------------------------------------------------------
// fundo = [largura, altura, traço]; faixa = célula 60×60 [cheio, traço]; petala = forma repetida no medalhão (centro em 0,0, para cima).
const triangulos = () => { // asanoha: rede de triângulos com o centro ligado aos vértices
  let d = ''; const h = 86.6;
  for (let l = 0; l < 2; l++) for (let c = -1; c < 2; c++) {
    const x = c * 100 + (l ? 50 : 0), y = l * h; d += `M${x} ${y}h100M${x} ${y}l50 ${h}M${x + 100} ${y}l-50 ${h}`;
    d += `M${x + 50} ${y + h / 3}L${x} ${y}M${x + 50} ${y + h / 3}L${x + 100} ${y}M${x + 50} ${y + h / 3}V${y + h}M${x + 100} ${y + h * 2 / 3}L${x + 50} ${y + h}M${x + 100} ${y + h * 2 / 3}L${x + 150} ${y + h}M${x + 100} ${y + h * 2 / 3}V${y}`;
  }
  return d;
};
const ondas = (n) => Array.from({ length: n }, (_, i) => { const y = (i + 0.5) * 100 / n; return `M0 ${y}C17 ${y - 16} 33 ${y - 16} 50 ${y}S83 ${y + 16} 100 ${y}`; }).join('');
const PADRAO = {
  anansi: { fundo: [100, 100, 'M50 0V100M0 50H100M0 0L100 100M100 0L0 100M50 30Q57 42 64 36Q58 43 70 50Q58 57 64 64Q57 58 50 70Q43 58 36 64Q42 57 30 50Q42 43 36 36Q43 42 50 30ZM50 8Q60 30 80 20Q70 40 92 50Q70 60 80 80Q60 70 50 92Q40 70 20 80Q30 60 8 50Q30 40 20 20Q40 30 50 8Z'],
    faixa: ['M0 0H30L15 15ZM30 0H60L45 15ZM0 60H30L15 45ZM30 60H60L45 45ZM22 30L30 22L38 30L30 38Z', 'M0 18L15 30L0 42M60 18L45 30L60 42M15 30L30 15L45 30L30 45Z'], petala: 'M0 -98L12 -80L0 -62L-12 -80Z', n: 16 },
  amaterasu: { fundo: [100, 173.2, triangulos()], faixa: ['M30 16A14 14 0 1 1 29.900 16Z', 'M30 2V10M30 50V58M2 30H10M50 30H58M10 10L16 16M50 10L44 16M10 50L16 44M50 50L44 44'], petala: 'M-5 -66L0 -99L5 -66Z', n: 24 },
  quetzalcoatl: { fundo: [100, 100, 'M0 100V80H20V60H40V40H60V20H80V0M100 100H62V64H88V84H74V76M0 0H38V36H12V16H26V24'],
    faixa: ['M0 60V45H10V35H20V25H40V35H50V45H60V60ZM22 0H38V10H22Z', 'M0 15H15V5M60 15H45V5M24 52H36V42'], petala: 'M0 -99C10 -90 10 -72 0 -60C-10 -72 -10 -90 0 -99Z', n: 18 },
  loki: { fundo: [100, 100, 'M0 50C0 18 50 18 50 50S100 82 100 50M0 50C0 82 50 82 50 50S100 18 100 50M50 0C18 0 18 50 50 50S82 100 50 100M50 0C82 0 82 50 50 50S18 100 50 100M50 36L64 50L50 64L36 50Z'],
    faixa: ['M30 22L38 30L30 38L22 30Z', 'M10 0C10 20 50 10 50 30S10 40 10 60M50 0C50 20 10 10 10 30S50 40 50 60M18 0C18 14 42 16 42 30S18 46 18 60M42 0C42 14 18 16 18 30S42 46 42 60'], petala: 'M0 -99C14 -88 -8 -80 6 -62C-14 -70 -10 -86 0 -99Z', n: 14 },
  iansa: { fundo: [100, 100, 'M0 22L16 4L34 22L50 4L66 22L84 4L100 22M0 40L16 22L34 40L50 22L66 40L84 22L100 40M25 54L41 74L25 94L9 74ZM75 54L91 74L75 94L59 74ZM25 64L33 74L25 84L17 74ZM75 64L83 74L75 84L67 74Z'],
    faixa: ['M38 2L14 32H28L20 58L48 24H33Z', 'M0 0L8 10L0 20L8 30L0 40L8 50L0 60M60 0L52 10L60 20L52 30L60 40L52 50L60 60'], petala: 'M4 -99L-8 -78H0L-4 -60L9 -84H1Z', n: 15 },
  cronos: { fundo: [100, 100, 'M50 8A42 42 0 1 0 50.100 8ZM50 16A34 34 0 1 0 50.100 16ZM50 16V24M50 76V84M16 50H24M76 50H84M26 26L32 32M74 26L68 32M26 74L32 68M74 74L68 68M50 50L62 38M50 50V32M0 -8L3 -3L8 0L3 3L0 8L-3 3L-8 0L-3 -3ZM100 92L103 97L108 100L103 103L100 108L97 103L92 100L97 97ZM0 92L3 97L8 100L3 103L0 108L-3 103L-8 100L-3 97ZM100 -8L103 -3L108 0L103 3L100 8L97 3L92 0L97 -3Z'],
    faixa: ['M12 4H48L30 30ZM12 56H48L30 30Z', 'M8 4H52M8 56H52M6 30L14 30M46 30L54 30'], petala: 'M-3 -99H3V-82H-3Z', n: 24 },
  bastet: { fundo: [100, 100, 'M0 50A50 50 0 0 1 100 50M14 50A36 36 0 0 1 86 50M30 50A20 20 0 0 1 70 50M50 50V0M50 50L20 12M50 50L80 12M50 50L4 34M50 50L96 34M-50 100A50 50 0 0 1 50 100M-36 100A36 36 0 0 1 36 100M-20 100A20 20 0 0 1 20 100M50 100A50 50 0 0 1 150 100M64 100A36 36 0 0 1 136 100M80 100A20 20 0 0 1 120 100M0 100V50M0 100L30 62M100 100V50M100 100L70 62M0 100L46 84M100 100L54 84'],
    faixa: ['M30 52C16 40 10 24 12 8C20 14 26 20 30 32C34 20 40 14 48 8C50 24 44 40 30 52Z', 'M30 4V24M4 56H56M22 8L30 0L38 8'], petala: 'M0 -99C9 -90 9 -76 0 -62C-9 -76 -9 -90 0 -99ZM-1 -62H1V-52H-1Z', n: 20 },
  shiva: { fundo: [100, 100, Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4, p = (r, b) => `${(50 + Math.cos(a + b) * r).toFixed(1)} ${(50 + Math.sin(a + b) * r).toFixed(1)}`; return `M${p(12, 0)}Q${p(32, -0.5)} ${p(46, 0)}Q${p(32, 0.5)} ${p(12, 0)}`; }).join('') + 'M50 42A8 8 0 1 0 50.100 42ZM0 14Q14 14 14 0M100 14Q86 14 86 0M0 86Q14 86 14 100M100 86Q86 86 86 100'],
    faixa: ['M30 2C42 16 44 30 30 46C16 30 18 16 30 2Z', 'M30 46C40 40 52 38 58 28C56 44 46 56 30 56C14 56 4 44 2 28C8 38 20 40 30 46'], petala: 'M0 -99C12 -84 10 -72 0 -60C-4 -72 -12 -80 0 -99Z', n: 18 },
  eris: { fundo: [100, 100, 'M0 88H88V12H12V64H64V36H36M88 88H100M0 96H100M0 4H100'], faixa: ['M30 14C36 8 50 10 48 26C46 40 38 46 30 42C22 46 14 40 12 26C10 10 24 8 30 14Z', 'M30 14C30 6 34 2 40 2M0 54H60'], petala: 'M-8 -96H8V-80H0V-88H-4V-74H8V-70H-8Z', n: 18 },
  morfeu: { fundo: [100, 100, 'M56 20A26 26 0 1 0 74 58A22 22 0 0 1 56 20ZM0 92C10 78 24 80 28 90C34 76 52 76 56 90C62 80 78 80 80 92C86 84 96 84 100 92M84 18L86 24L92 26L86 28L84 34L82 28L76 26L82 24ZM14 14L15.500 18.500L20 20L15.500 21.500L14 26L12.500 21.500L8 20L12.500 18.500Z'],
    faixa: ['M34 10A20 20 0 1 0 50 38A17 17 0 0 1 34 10Z', 'M0 56C8 46 16 46 20 54C26 44 36 44 40 54C46 46 54 46 60 56'], petala: 'M0 -99A10 10 0 1 0 9 -82A8.500 8.500 0 0 1 0 -99Z', n: 14 },
  hefesto: { fundo: [100, 173.2, 'M0 28.900L50 0L100 28.900V86.600L50 115.500L0 86.600ZM50 115.500V173.200M0 86.600V86.600M50 16L86 37V79L50 99.500L14 79V37ZM0 102.600L36 123V165L0 186M100 102.600L64 123V165L100 186M50 50A8 8 0 1 0 50.100 50Z'],
    faixa: ['M4 18H44L56 10C54 24 44 28 38 28V38H46V48H14V38H22V28C12 28 6 24 4 18Z', 'M0 56H60M10 8L16 2M26 8L28 0'], petala: 'M-7 -98H7V-84H3V-62H-3V-84H-7Z', n: 16 },
  iara: { fundo: [100, 100, ondas(6) + 'M36 24C36 14 50 12 52 22C54 30 44 33 42 27M86 74C86 64 100 62 102 72C104 80 94 83 92 77M-14 74C-14 64 0 62 2 72C4 80 -6 83 -8 77'],
    faixa: ['M30 6C38 16 40 22 30 30C20 22 22 16 30 6Z', 'M0 42C8 34 16 34 24 42C30 48 30 34 38 36C48 38 46 50 38 48M0 54C15 46 30 62 45 54S60 54 60 54'], petala: 'M0 -99C9 -86 9 -76 0 -70C-9 -76 -9 -86 0 -99ZM0 -66A3 3 0 1 1 -0.100 -66Z', n: 18 },
};
const svgUrl = (w, h, vb, miolo) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb}">${miolo}</svg>`)}")`;
const cacheCena = {};
function cena(id) {
  if (cacheCena[id]) return cacheCena[id];
  const d = PATROCINADORES[id], p = PADRAO[id], [w, h, traco] = p.fundo, L = 104, [cheio, linha] = p.faixa;
  const petalas = Array.from({ length: p.n }, (_, i) => `<path d="${p.petala}" transform="rotate(${i * 360 / p.n})"/>`).join('');
  let pontos = ''; // retícula de serigrafia: o ponto encolhe do centro para a borda
  for (let x = -60; x <= 60; x += 6) for (let y = -60; y <= 60; y += 6) { const X = x + (Math.round(y / 6) % 2 ? 3 : 0), q = Math.hypot(X, y); if (q < 60) { const r = 2.7 * (1 - q / 60) ** 0.7; if (r > 0.3) pontos += `<circle cx="${X}" cy="${y}" r="${r.toFixed(2)}"/>`; } }
  return (cacheCena[id] = {
    fundo: [L, L * h / w, svgUrl(L, L * h / w, `0 0 ${w} ${h}`, `<path d="${traco}" fill="none" stroke="${d.corClara}" stroke-width="1.700" stroke-linejoin="round" opacity=".2"/>`)],
    faixa: svgUrl(54, 54, '0 0 60 60', `<rect width="60" height="60" fill="${d.cor}" opacity=".34"/><path d="${cheio}" fill="${d.corClara}" opacity=".36"/><path d="${linha}" fill="none" stroke="${d.corClara}" stroke-width="2" opacity=".42"/>`),
    medalhao: svgUrl(420, 420, '-106 -106 212 212', `<circle r="58" fill="${d.cor}" opacity=".5"/><g fill="${d.corClara}" opacity=".42">${pontos}</g><g fill="none" stroke="${d.corClara}" opacity=".5"><circle r="58" stroke-width="1.400"/><circle r="103" stroke-width="1.800"/></g><g fill="${d.corClara}" opacity=".3">${petalas}</g>`),
  });
}

// --- Partículas --------------------------------------------------------------------------------
// Formas em ~24 unidades, centro em 0: camadas [caminho, cor | null = cor do item, 'traço'?].
const F = typeof Path2D === 'undefined' ? () => null : (d) => new Path2D(d);
const ESC = '#0B0820';
const FORMA = {
  aranha: [[F('M-9 -6L-4 -1M-10 1L-4 1M-9 8L-4 3M9 -6L4 -1M10 1L4 1M9 8L4 3M-9 -6L-11 -1M9 -6L11 -1'), null, 1.5], [F('M0 -4C5 -4 5 7 0 8C-5 7 -5 -4 0 -4ZM0 -8A2.600 2.600 0 1 1 -0.100 -8Z'), null]],
  fiapo: [[F('M-14 3C-6 -5 2 7 14 -3'), null, 1]],
  petala: [[F('M0 -7C5 -6 7 2 2 7L0 5L-2 7C-7 2 -5 -6 0 -7Z'), null]],
  lasca: [[F('M0 -16L1.600 0L0 16L-1.600 0Z'), null]],
  pena: [[F('M0 -13C6 -7 6 4 0 11C-6 4 -6 -7 0 -13Z'), null], [F('M0 -9V16M0 -2L3 -5M0 3L-3 0'), ESC, 1]],
  chama: [[F('M0 -12C2 -5 7 -3 6 4A6 6 0 0 1 -6 4C-6 0 -3 -1 -3 -5C-1 -4 0 -4 0 -12Z'), null], [F('M0 -1C1 2 3 3 2.500 6A2.600 2.600 0 0 1 -2.500 6C-2.500 4 -0.500 3 0 -1Z'), '#E9FFD0']],
  mascara: [[F('M-9 -7C-3 -9.500 3 -9.500 9 -7C10 2 6 9 0 12C-6 9 -10 2 -9 -7Z'), null], [F('M-6 -2C-4 -4 -2 -3 -1 -1C-3 0 -5 0 -6 -2ZM6 -2C4 -4 2 -3 1 -1C3 0 5 0 6 -2ZM-4 5C-1 7 2 7 4 4C3 9 -2 9 -4 5Z'), ESC]],
  folha: [[F('M0 -11C7 -6 7 5 0 11C-7 5 -7 -6 0 -11Z'), null], [F('M0 -8V14M0 0L4 -3M0 4L-4 1'), ESC, 1]],
  raio: [[F('M3 -12L-6 1H0L-3 12L6 -2H0Z'), null]],
  grao: [[F('M0 -2L2 0L0 2L-2 0Z'), null]],
  estrela: [[F('M0 -7L1.500 -1.500L7 0L1.500 1.500L0 7L-1.500 1.500L-7 0L-1.500 -1.500Z'), null]],
  escaravelho: [[F('M-5 -4L-10 -7M-5 1L-11 1M-5 5L-9 10M5 -4L10 -7M5 1L11 1M5 5L9 10'), null, 1.500], [F('M0 -5C7 -5 7 9 0 11C-7 9 -7 -5 0 -5ZM-4 -6A4 3.500 0 0 1 4 -6Z'), null], [F('M0 -4V10M-5 -1H5'), ESC, 1]],
  cinza: [[F('M-4 -2L1 -5L5 0L1 4L-4 3Z'), null]],
  maca: [[F('M0 -4C4 -8 10 -4 8 3C7 9 3 11 0 8.500C-3 11 -7 9 -8 3C-10 -4 -4 -8 0 -4Z'), null], [F('M0 -5C0 -9 3 -12 7 -12C7 -8 4 -5 0 -5Z'), '#6E8B2F'], [F('M-5 0C-5 -2 -4 -3 -3 -3.500'), '#FFF6DC', 1.300]],
  penaCorvo: [[F('M0 -13C6 -7 6 4 0 11C-6 4 -6 -7 0 -13Z'), null], [F('M0 -10V16'), '#F2CF6B', 0.9]],
  mariposa: [[F('M0 0C-4 -9 -13 -8 -11 -2C-10 2 -4 3 0 1C4 3 10 2 11 -2C13 -8 4 -9 0 0ZM0 1C-5 3 -7 9 -3 9C-1 9 0 5 0 2C0 5 1 9 3 9C7 9 5 3 0 1Z'), null], [F('M0 -3V6'), ESC, 1.600]],
  bolha: [[F('M0 -7A7 7 0 1 1 -0.100 -7Z'), null, 1.400], [F('M-4 -2A4.500 4.500 0 0 1 -1 -4.700'), '#FFFFFF', 1.400]],
  vagalume: [[F('M0 -9A9 9 0 1 1 -0.100 -9Z'), '#F8E27A33'], [F('M0 -3A3 3 0 1 1 -0.100 -3Z'), null]],
};
// itens: [forma, peso, tamanho mín., máx., cores]; vx/vy em px/s; osc = balanço lateral em px; gira em rad/s.
const TIPOS = {
  fios: { n: 20, vy: [5, 16], vx: [-7, 7], osc: 14, gira: 0.5, itens: [['aranha', 0.16, 0.7, 1, ['#E8B84B', '#F2CF8A']], ['fiapo', 0.6, 0.8, 1.7, ['#E9DEFF', '#C3A6FF']], ['estrela', 0.24, 0.4, 0.7, ['#E8B84B']]] },
  petalas: { n: 24, vy: [18, 44], vx: [-22, -6], osc: 16, gira: 1.4, itens: [['petala', 0.72, 0.7, 1.35, ['#FFD9DF', '#F5EFE0', '#D9434E', '#FFB3BF']], ['lasca', 0.28, 0.8, 1.4, ['#FFE3A0']]] },
  penas: { n: 18, vy: [12, 32], vx: [-10, 26], osc: 24, gira: 0.9, itens: [['pena', 0.8, 0.6, 1.15, ['#2EC4B6', '#F5EFE0', '#D65A31', '#9DF5EA']], ['grao', 0.2, 1, 1.6, ['#9DF5EA']]] },
  chamas: { n: 20, vy: [-64, -28], vx: [-8, 8], osc: 9, gira: 0.25, itens: [['chama', 0.72, 0.6, 1.4, ['#35C46B', '#8FF0B4', '#1F9E5A']], ['mascara', 0.1, 0.8, 1.05, ['#E8B84B']], ['grao', 0.18, 1, 1.8, ['#C9FFD9']]] },
  folhas: { n: 24, vy: [-14, 30], vx: [44, 104], osc: 20, gira: 2.6, itens: [['folha', 0.58, 0.6, 1.1, ['#C1392D', '#D9774A', '#FFB98A']], ['raio', 0.16, 0.6, 1, ['#FFF0C9']], ['lasca', 0.26, 0.4, 0.8, ['#FFD76B']]] },
  areia: { n: 32, vy: [26, 70], vx: [-4, 4], osc: 4, gira: 0.6, itens: [['grao', 0.72, 0.8, 1.9, ['#E8B84B', '#FFE3A0']], ['estrela', 0.28, 0.5, 1.15, ['#A9C4FF', '#F5EFE0']]] },
  escaravelhos: { n: 16, vy: [-22, -6], vx: [-14, 14], osc: 22, gira: 0.4, itens: [['escaravelho', 0.42, 0.65, 1.05, ['#FFD97A', '#2EC4B6']], ['estrela', 0.28, 0.4, 0.8, ['#FFD97A']], ['grao', 0.3, 0.9, 1.6, ['#FFF0C0']]] },
  cinzas: { n: 30, vy: [-46, -14], vx: [-10, 10], osc: 12, gira: 1.5, itens: [['cinza', 0.64, 0.4, 1.05, ['#C9C4D9', '#8F8AA8', '#F5EFE0']], ['lasca', 0.36, 0.35, 0.75, ['#FF9A4D', '#FFB067']]] },
  macas: { n: 17, vy: [16, 46], vx: [-12, 12], osc: 16, gira: 1.1, itens: [['maca', 0.26, 0.75, 1.15, ['#E8B84B']], ['penaCorvo', 0.52, 0.65, 1.2, ['#1A1430', '#2A2148']], ['estrela', 0.22, 0.4, 0.7, ['#F2CF6B']]] },
  mariposas: { n: 24, vy: [-13, 8], vx: [-12, 12], osc: 26, gira: 0.25, itens: [['mariposa', 0.28, 0.65, 1.1, ['#D5CCFF', '#F5EFE0']], ['estrela', 0.32, 0.4, 1, ['#FFFFFF', '#D5CCFF']], ['grao', 0.4, 0.6, 1.3, ['#B9ACFF']]] },
  faiscas: { n: 32, vy: [-112, -46], vx: [-26, 26], osc: 7, gira: 1.6, itens: [['lasca', 0.5, 0.3, 0.75, ['#FFB46B', '#FF7A2E', '#FFF0C0']], ['grao', 0.5, 0.8, 1.9, ['#FF9A4D', '#FFD76B']]] },
  bolhas: { n: 24, vy: [-44, -16], vx: [-5, 5], osc: 11, gira: 0.1, itens: [['bolha', 0.62, 0.5, 1.4, ['#8FF0DC', '#CFFFF4']], ['vagalume', 0.3, 0.7, 1.1, ['#F8E27A']], ['petala', 0.08, 0.6, 0.9, ['#F2C94C']]] },
};
const entre = (a, b) => a + Math.random() * (b - a), um = (l) => l[(Math.random() * l.length) | 0];

// --- Imagens ---------------------------------------------------------------------------------------
const imgs = {}, minis = {}, ouros = {};
export function carregarImagem(id) {
  return (imgs[id] ||= new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete imgs[id]; erro(new Error('retrato ' + id)); }; i.src = PATROCINADORES[id].retrato; }));
}
// Favor 5: a figura vira folha de ouro, preservando o desenho.
function dourar(img) {
  const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * 0.8); c.height = Math.round(img.naturalHeight * 0.8); const g = c.getContext('2d'), { width: w, height: h } = c;
  g.drawImage(img, 0, 0, w, h); g.globalCompositeOperation = 'color'; let r = g.createLinearGradient(0, 0, w, h); r.addColorStop(0, '#FFD86B'); r.addColorStop(0.5, '#E8A93B'); r.addColorStop(1, '#FFCF5C'); g.fillStyle = r; g.globalAlpha = 0.86; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'soft-light'; r = g.createLinearGradient(0, 0, w * 0.9, h); for (let i = 0; i <= 8; i++) r.addColorStop(i / 8, i % 2 ? '#FFF6D0' : '#8A5A12'); g.fillStyle = r; g.globalAlpha = 0.6; g.fillRect(0, 0, w, h);
  g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.drawImage(img, 0, 0, w, h); return c;
}
const fonteOuro = (id) => (ouros[id] ||= carregarImagem(id).then((i) => new Promise((ok) => dourar(i).toBlob((b) => ok(b ? URL.createObjectURL(b) : PATROCINADORES[id].retrato), 'image/webp', 0.9))));
// Miniatura do rosto. `c` = canvas; o recorte fica em cache.
export async function pintarMini(c, id, ouro = false) {
  const k = id + (ouro ? '*' : ''), L = 168;
  const fonte = await (minis[k] ||= carregarImagem(id).then((i) => {
    const q = document.createElement('canvas'); q.width = q.height = L; const g = q.getContext('2d'), [x, y, l] = POSE[id].rosto, s = l * i.naturalWidth, d = PATROCINADORES[id];
    g.fillStyle = FUNDO; g.fillRect(0, 0, L, L); const r = g.createRadialGradient(L / 2, L * 0.4, 0, L / 2, L * 0.4, L * 0.7); r.addColorStop(0, d.cor); r.addColorStop(1, FUNDO); g.globalAlpha = 0.9; g.fillStyle = r; g.fillRect(0, 0, L, L); g.globalAlpha = 1;
    g.imageSmoothingQuality = 'high'; g.drawImage(ouro ? dourar(i) : i, ...((e) => [(x * i.naturalWidth - s / 2) * e, (y * i.naturalHeight - s / 2) * e, s * e, s * e])(ouro ? 0.8 : 1), 0, 0, L, L); return q;
  }));
  c.width = c.height = L; c.getContext('2d').drawImage(fonte, 0, 0);
}
export const pintarMinis = (raiz, ouro = () => false) => { for (const c of raiz.querySelectorAll('canvas[data-mini]')) pintarMini(c, c.dataset.mini, ouro(c.dataset.mini)).catch(() => {}); };

export const movimentoReduzido = (config) => !!config?.efeitosReduzidos || !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const el = (cls, pai) => { const e = document.createElement('div'); e.className = cls; pai?.append(e); return e; };

// caixa: elemento posicionado que recebe as camadas (a tapeçaria cobre tudo; a figura ocupa a faixa `--palco` do alto).
// busto: enquadra o rosto maior, para telas em que o deus divide espaço com escolhas.
export class Retrato {
  constructor(caixa, { reduzido = false, busto = false, ouro = () => false } = {}) {
    Object.assign(this, { caixa, reduzido, busto, ouro, id: '', vivo: true, t: 0, ult: 0, px: 0, py: 0, ax: 0, ay: 0, soltas: [], quadroId: 0 });
    caixa.classList.add('retrato'); caixa.classList.toggle('parado', reduzido); caixa.setAttribute('aria-hidden', 'true'); caixa.replaceChildren();
    this.cenas = el('rt-cenas', caixa); this.palco = el('rt-palco', caixa); this.figuras = el('rt-figuras', this.palco); this.luz = el('rt-luz', this.palco);
    this.tela = document.createElement('canvas'); this.tela.className = 'rt-part'; this.palco.append(this.tela); this.g = this.tela.getContext('2d'); el('rt-vinheta', caixa); el('rt-bordas', caixa);
    this.mover = (e) => { const r = this.caixa.getBoundingClientRect(); this.ax = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2)); this.ay = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.4) * 2)); };
    this.aoMedir = () => { this.medir(); this.posicionar(); };
    if (!reduzido) { addEventListener('pointermove', this.mover, { passive: true }); addEventListener('pointerdown', this.mover, { passive: true }); }
    addEventListener('resize', this.aoMedir); this.quadro = this.quadro.bind(this); this.medir(); if (!reduzido) this.quadroId = requestAnimationFrame(this.quadro);
  }
  medir() { const r = this.palco.getBoundingClientRect(); this.w = r.width; this.h = r.height; const d = this.dpr = Math.min(2, devicePixelRatio || 1); this.tela.width = Math.round(r.width * d); this.tela.height = Math.round(r.height * 1.12 * d); this.H = r.height * 1.12; }

  // Troca o deus: a cor cruza em 400 ms; a figura desliza 24 px e surge em 280 ms com um pulso de luz.
  definir(id, { direto = false } = {}) {
    if (id === this.id) return; this.id = id; const d = PATROCINADORES[id], c = cena(id), s = el('rt-cena' + (direto ? ' ja' : ''), null);
    s.style.setProperty('--cd', d.cor); s.style.setProperty('--cdc', d.corClara); s.style.setProperty('--tw', c.fundo[0] + 'px'); s.style.setProperty('--th', c.fundo[1] + 'px');
    s.innerHTML = '<div class="rt-plano" data-prof="0.5"><i class="rt-longe"></i></div><div class="rt-plano" data-prof="1"><i class="rt-faixa esq"></i><i class="rt-faixa dir"></i></div><div class="rt-plano rt-centro" data-prof="0.75"><i class="rt-brilho"></i><i class="rt-medalhao"></i></div>';
    s.querySelector('.rt-longe').style.backgroundImage = c.fundo[2]; for (const f of s.querySelectorAll('.rt-faixa')) f.style.backgroundImage = c.faixa; s.querySelector('.rt-medalhao').style.backgroundImage = c.medalhao;
    const velhas = [...this.cenas.children]; this.cenas.append(s); setTimeout(() => velhas.forEach((v) => v.remove()), direto ? 0 : 420); this.planos = [...s.querySelectorAll('.rt-plano')];
    this.caixa.style.setProperty('--cd', d.cor); this.caixa.style.setProperty('--cdc', d.corClara);

    for (const f of this.figuras.children) { f.classList.add('sai'); setTimeout(() => f.remove(), 200); }
    const fig = this.fig = el('rt-entra', null), bal = el('rt-balanco', fig), img = this.img = new Image(); img.alt = ''; img.className = 'rt-figura'; img.decoding = 'async'; bal.append(img);
    const ouro = this.ouro(id); fig.classList.toggle('ouro', ouro);
    const entrar = (src) => { if (this.fig !== fig || !this.vivo) return; img.src = src; const ir = () => { if (this.fig !== fig || !this.vivo) return; this.figuras.append(fig); this.posicionar(); this.pulso(); }; (img.decode ? img.decode() : Promise.resolve()).then(ir, ir); };
    if (ouro) fonteOuro(id).then(entrar, () => entrar(d.retrato)); else entrar(d.retrato);
    this.tipo = TIPOS[d.particula] || TIPOS.areia; this.soltas.length = 0; if (!this.reduzido) for (let i = 0; i < this.tipo.n; i++) this.soltas.push(this.nova({}, true)); else this.pintarParado();
  }
  posicionar() {
    const p = POSE[this.id], i = this.img; if (!p || !i?.naturalWidth) return; const { w, h } = this, ar = i.naturalWidth / i.naturalHeight, [rx, ry, rl] = p.rosto;
    let H = p.h * h, y = p.y * h, W; if (this.busto) { H = Math.min(Math.max(H, Math.min(h * 0.52, w * 0.4) / rl / ar), h * 0.46 / ry); }
    if (p.lw && !this.busto) H = Math.max(H, p.lw * Math.min(w, 430) / ar); // em tela baixa o rosto não some atrás do botão de voltar
    W = H * ar; const mw = (this.busto ? 1.5 : p.mw ?? 1.02) * w; if (W > mw) { W = mw; H = W / ar; }
    if (this.busto) y = h * 0.02; // a cabeça nunca sai pelo alto
    const folga = 14; let x; if (p.lado === 'esq') x = -folga; else if (p.lado === 'dir') x = w - W + folga; else { x = p.x * w - W / 2; if (this.busto) x = (x + (w * 0.5 - rx * W)) / 2; }
    const s = this.fig.style; s.width = W + 'px'; s.height = H + 'px'; s.left = x + 'px'; s.top = y + 'px'; s.setProperty('--ox', p.lado === 'esq' ? '0%' : p.lado === 'dir' ? '100%' : '50%'); s.setProperty('--de', p.lado === 'esq' ? '-24px' : '24px');
    s.setProperty('--corta', Math.max(0, Math.min(1, (h * 1.1 - y) / H)) * 100 + '%');
    this.foco = { x: x + rx * W, y: Math.max(h * 0.3, y + H * 0.42) }; this.caixa.style.setProperty('--fx', (p.lado ? (x + W / 2) : w / 2) + 'px');
  }
  pulso() { if (this.reduzido) return; const l = this.luz; l.classList.remove('vai'); void l.offsetWidth; l.classList.add('vai'); }

  nova(q, espalha = false) {
    const T = this.tipo; let u = Math.random(), it = T.itens[0]; for (const i of T.itens) { u -= i[1]; if (u <= 0) { it = i; break; } }
    q.forma = it[0]; q.k = entre(it[2], it[3]); q.cor = um(it[4]); q.vx = entre(...T.vx); q.vy = entre(...T.vy); q.ang = q.forma === 'aranha' || q.forma === 'chama' || q.forma === 'mascara' ? entre(-0.2, 0.2) : entre(0, 6.28); q.vr = entre(-T.gira, T.gira); q.f = entre(0, 6.28); q.t = 0; q.dur = entre(5, 10); q.solta = false;
    q.x = Math.random() * this.w; q.y = Math.random() * this.H; if (q.forma === 'lasca') q.ang = Math.atan2(q.vy, q.vx) + 1.57;
    if (espalha) q.t = Math.random() * q.dur * 0.6; else if (Math.abs(T.vx[0] + T.vx[1]) > 60) q.x = -20; else if (T.vy[0] + T.vy[1] > 8) q.y = -16; else if (T.vy[0] + T.vy[1] < -40) q.y = this.H + 10;
    if (q.forma === 'aranha') { q.y = entre(0.12, 0.62) * this.h; q.vy = 0; q.vx = 0; q.vr = 0; } return q;
  }
  explodir(n = 46, forca = 1) {
    if (this.reduzido) return; const o = this.foco || { x: this.w / 2, y: this.h / 2 };
    for (let i = 0; i < n; i++) { const q = this.nova({}), a = Math.random() * 6.283, v = entre(130, 470) * forca; if (q.forma === 'aranha') q.forma = 'estrela'; q.x = o.x + Math.cos(a) * 30; q.y = o.y + Math.sin(a) * 30; q.vx = Math.cos(a) * v; q.vy = Math.sin(a) * v; q.vr = entre(-6, 6); q.k *= 1.25; q.dur = entre(0.7, 1.4); q.solta = true; this.soltas.push(q); }
  }
  celebrar() { this.pulso(); this.explodir(54); }
  // O carimbo do pacto bateu: um pulso de luz e as partículas do deus saltam do papel.
  baque() { this.pulso(); this.explodir(46, 0.9); }

  desenhar(q, alfa) {
    const g = this.g; g.save(); g.translate(q.x + Math.sin(q.f + this.t * 0.9) * this.tipo.osc * (q.solta ? 0 : 1), q.y); g.globalAlpha = alfa;
    if (q.forma === 'aranha') { const s = Math.sin(this.t * 0.7 + q.f) * 22; g.strokeStyle = '#E9DEFF'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(0, -q.y - 20); g.lineTo(0, s); g.stroke(); g.translate(0, s); }
    g.rotate(q.ang); g.scale(q.k * (q.forma === 'mariposa' ? 0.35 + 0.65 * Math.abs(Math.sin(this.t * 7 + q.f)) : q.forma === 'petala' || q.forma === 'pena' || q.forma === 'folha' ? 0.55 + 0.45 * Math.cos(this.t * 1.6 + q.f) : 1), q.k);
    for (const [p, cor, tr] of FORMA[q.forma]) { if (tr) { g.strokeStyle = cor || q.cor; g.lineWidth = tr; g.lineCap = 'round'; g.stroke(p); } else { g.fillStyle = cor || q.cor; g.fill(p); } } g.restore();
  }
  quadro(agora) {
    if (!this.vivo) return; if (!this.caixa.isConnected) { this.destruir(); return; }
    this.quadroId = requestAnimationFrame(this.quadro); const dt = Math.min(0.05, (agora - (this.ult || agora)) / 1000); this.ult = agora; this.t += dt;
    const k = 1 - Math.exp(-dt * 6); this.px += (this.ax - this.px) * k; this.py += (this.ay - this.py) * k;
    if (Math.abs(this.ax - this.px) + Math.abs(this.ay - this.py) > 0.002) { // até 6 px na figura; as camadas de trás vão ao contrário
      this.figuras.style.transform = `translate3d(${(this.px * 6).toFixed(2)}px,${(this.py * 6).toFixed(2)}px,0)`;
      for (const p of this.planos || []) { const f = -10 * p.dataset.prof; p.style.transform = `translate3d(${(this.px * f).toFixed(2)}px,${(this.py * f).toFixed(2)}px,0)`; }
    }
    const g = this.g, L = this.soltas; g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.clearRect(0, 0, this.w, this.H);
    for (let i = L.length - 1; i >= 0; i--) {
      const q = L[i]; q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.ang += q.vr * dt; if (q.solta) { const a = 1 - 2.2 * dt; q.vx *= a; q.vy *= a; }
      if (q.t >= q.dur || q.x < -60 || q.x > this.w + 60 || q.y < -50 || q.y > this.H + 40) { if (q.solta || L.length > this.tipo.n) { L.splice(i, 1); continue; } this.nova(q); }
      const v = q.t / q.dur; this.desenhar(q, q.solta ? 1 - v * v : Math.min(1, q.t * 1.6, (q.dur - q.t) * 1.2) * 0.92);
    }
  }
  pintarParado() { // movimento reduzido: algumas partículas imóveis, só como ornamento
    const g = this.g; g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.clearRect(0, 0, this.w, this.H); for (let i = 0; i < 9; i++) this.desenhar(this.nova({}, true), 0.7);
  }
  destruir() { this.vivo = false; cancelAnimationFrame(this.quadroId); removeEventListener('pointermove', this.mover); removeEventListener('pointerdown', this.mover); removeEventListener('resize', this.aoMedir); this.soltas.length = 0; }
}
