// Cena da tela inicial: a torre em vitral sob uma mandala que gira devagar. As janelas acendem em sequência, um brilho sobe até a ponta
// e o caçador espera na porta com as vestes e a marca do último deus. Camadas em cache; por quadro só carimbos.
import { TAU, criarRng, limitar } from '../util.js';
import { criarTela, poli, losango, circulo, mandala, estrela } from './formas.js';
import { VITRAL } from './arena.js';
import { desenharCacador, VESTES } from './cacador.js';

// Temas da torre (js/dados/cosmeticos.js, tipo 'tema'). Mudam o céu, a luz e as janelas; a pedra segue azul e os frisos, de ouro.
// ceu = gradiente do alto ao horizonte; hz = clarão do horizonte ('' = cor do deus); disco = força da mandala; luz = janela acesa [a, b, miolo]; acende = quanto a janela brilha mesmo apagada.
const TEMAS = {
  '': { ceu: ['#0B0820', '#1B1450', '#4326A0'], hz: '', estrelas: 1, astro: '#F5EFE0', montes: ['#2A1E73', '#1C1456'], fundo: '#21175F', traco: '#E8B84B', disco: 0.62, pedra: ['#2F2480', '#1E1658'], friso: ['#C79A40', '#8A6420'], vidro: ['#3A2A96', '#1B5A63', '#452BB0', '#1E4A74'], luz: ['#FFD978', '#F6AE42', '#FFF6DC'], acende: 0, chao: '#120C33', caminho: '#3A2A5E', feixe: '#FFE08E', halo: '#FFD06A', fagulha: '#FFD06A' },
  temaAurora: { ceu: ['#030B1C', '#0A2344', '#1D6377'], hz: '#3FD9A8', estrelas: 1.5, astro: '#DFFBF2', montes: ['#1B4668', '#102D4C'], fundo: '#0E2A50', traco: '#9FE8D0', disco: 0.3, pedra: ['#3550A0', '#1E3070'], friso: ['#DDB65C', '#8FA6C8'], vidro: ['#1F4A8C', '#1A6A74', '#2B5AA8', '#175867'], luz: ['#B8FFE2', '#6FE8BC', '#FFFFFF'], acende: 0, chao: '#0A1C33', caminho: '#274A68', feixe: '#C9FFE9', halo: '#8FF5CE', fagulha: '#CFFFF0', gelo: true },
  temaCrepusculo: { ceu: ['#2B1253', '#9A3463', '#FF9E5C'], hz: '#FFC46B', estrelas: 0.35, astro: '#FFE9C9', montes: ['#7A2C62', '#4A1B52'], fundo: '#8A2F5C', traco: '#FFD08A', disco: 0.24, pedra: ['#3A2F96', '#231A62'], friso: ['#F0B04C', '#9A5B22'], vidro: ['#C9703A', '#B8503F', '#D98A42', '#A8483F'], luz: ['#FFE08A', '#FFB347', '#FFFBE6'], acende: 0.34, chao: '#2A1240', caminho: '#6B3050', feixe: '#FFD48A', halo: '#FFC06A', fagulha: '#FFC98A' },
  temaEclipse: { ceu: ['#08040F', '#2B0B26', '#7A1E2C'], hz: '#FF5A3C', estrelas: 1.3, astro: '#FFD9C4', montes: ['#3B1230', '#220A22'], fundo: '#2A0C26', traco: '#E88A4B', disco: 0.2, pedra: ['#2A2272', '#17124A'], friso: ['#D69A3C', '#7A4420'], vidro: ['#3A1C5E', '#5A1B3A', '#2C2470', '#4A1838'], luz: ['#FF9A5C', '#F2543C', '#FFE9B8'], acende: 0, chao: '#170818', caminho: '#4A1A34', feixe: '#FF9C6B', halo: '#FF8A4D', fagulha: '#FF9A5E' },
};
const ANDARES = 8, CICLO = 13, N_FAG = 30, ALTURA = 1.56; // ALTURA = altura da torre ÷ largura da base
const PORTA = 0.082;
function arco(g, x, y, a, h) { g.beginPath(); g.moveTo(x - a, y); g.lineTo(x - a, y - h * 0.58); g.quadraticCurveTo(x - a, y - h * 0.84, x, y - h); g.quadraticCurveTo(x + a, y - h * 0.84, x + a, y - h * 0.58); g.lineTo(x + a, y); g.closePath(); }
// Desenha a torre (origem no centro da base) e devolve as janelas [x, y, meia largura, altura, ordem] para acender uma a uma.
function torre(g, L, acesa, T) {
  const h = L * 0.19, janelas = []; let y = 0, w = L, ordem = 0;
  for (let n = 0; n < ANDARES; n++) {
    const w2 = w * 0.84, hh = h * (1 - n * 0.055);
    if (!acesa) {
      poli(g, [-w / 2, y, w / 2, y, w / 2 * 0.95, y - hh, -w / 2 * 0.95, y - hh], T.pedra[0]); poli(g, [w * 0.06, y, w / 2, y, w / 2 * 0.95, y - hh, w * 0.06, y - hh], T.pedra[1]);
      if (n < ANDARES - 1) poli(g, n % 2 ? [-w * 0.46, y, -w * 0.4, y, w2 * 0.5, y - hh, w2 * 0.44, y - hh] : [w * 0.46, y, w * 0.4, y, -w2 * 0.5, y - hh, -w2 * 0.44, y - hh], 'rgba(232,184,75,.16)');
      g.fillStyle = T.friso[0]; g.fillRect(-w / 2, y - hh, w, L * 0.01); g.fillStyle = T.friso[1]; g.fillRect(-w / 2, y - L * 0.012, w, L * 0.005);
      if (T.gelo) { g.beginPath(); g.moveTo(-w / 2, y - hh); for (let x = -w / 2, k = 0; x < w / 2; x += L * 0.022, k++) { g.lineTo(x + L * 0.011, y - hh + L * (0.016 + 0.014 * ((k * 7 + n * 3) % 5) / 4)); g.lineTo(Math.min(w / 2, x + L * 0.022), y - hh + L * 0.004); } g.lineTo(w / 2, y - hh - L * 0.006); g.lineTo(-w / 2, y - hh - L * 0.006); g.closePath(); g.fillStyle = '#E4F6FF'; g.fill(); } // neve no beiral
    }
    const q = Math.max(3, 9 - n), vao = w * 0.88 / q, a = vao * 0.28, base = y - hh * 0.2, alt = hh * 0.66;
    for (let k = 0; k < q; k++) {
      const i = n % 2 ? q - 1 - k : k, x = (i - (q - 1) / 2) * vao; if (n < 2 && Math.abs(x) < L * (n ? 0.1 : PORTA) + a) continue; // porta e marca do deus
      arco(g, x, base, a, alt); g.fillStyle = acesa ? T.luz[i % 2 ? 0 : 1] : T.vidro[(i + n) % 4]; g.fill(); if (acesa) { g.globalAlpha = 0.55; arco(g, x, base, a * 0.5, alt * 0.72); g.fillStyle = T.luz[2]; g.fill(); g.globalAlpha = 1; }
      arco(g, x, base, a, alt); g.strokeStyle = '#0E0A28'; g.lineWidth = L * 0.006; g.stroke(); g.beginPath(); g.moveTo(x, base); g.lineTo(x, base - alt); g.stroke(); janelas.push([x, base, a, alt, ordem++]);
    }
    y -= hh; w = w2;
  }
  if (!acesa) {
    poli(g, [-w * 0.42, y, w * 0.42, y, 0, y - w * 0.9], '#E8B84B'); poli(g, [0, y, w * 0.42, y, 0, y - w * 0.9], '#A87A24'); losango(g, 0, y - w * 1.05, w * 0.1, w * 0.16); g.fillStyle = '#FFF6DC'; g.fill();
    for (const s of [-1, 1]) { const x = s * L * (PORTA + 0.035); poli(g, [x - L * 0.018, 0, x + L * 0.018, 0, x + L * 0.014, -h * 1.02, x - L * 0.014, -h * 1.02], '#B98F3A'); losango(g, x, -h * 1.1, L * 0.022); g.fillStyle = '#FFE3A0'; g.fill(); }
    arco(g, 0, 0, L * PORTA, h * 1.2); const c = g.createLinearGradient(0, -h * 1.2, 0, 0); c.addColorStop(0, '#FFCF6B'); c.addColorStop(0.55, '#FFF0C0'); c.addColorStop(1, '#FFE08E'); g.fillStyle = c; g.fill(); g.strokeStyle = '#E8B84B'; g.lineWidth = L * 0.014; g.stroke();
  }
  return janelas;
}
function halo(cor, r = 64) { const c = criarTela(r * 2, r * 2), g = c.getContext('2d'), q = g.createRadialGradient(r, r, 0, r, r, r); q.addColorStop(0, '#FFFFFF'); q.addColorStop(0.22, cor); q.addColorStop(1, cor + '00'); g.fillStyle = q; g.fillRect(0, 0, r * 2, r * 2); return c; }

// Cortinas de luz da aurora: colunas finas que sobem de uma linha ondulada.
function aurora(w, h) {
  const c = criarTela(w, h), g = c.getContext('2d'), passo = Math.max(2, w / 190); g.globalCompositeOperation = 'lighter';
  for (const [base, amp, alt, cor, f, fase, a] of [[0.62, 0.07, 0.5, '124,240,192', 1.5, 0.4, 0.34], [0.46, 0.06, 0.38, '70,214,200', 2.1, 2.2, 0.28], [0.36, 0.05, 0.3, '150,120,255', 1.7, 4, 0.24]])
    for (let x = 0; x < w; x += passo) { const u = x / w * TAU, y = h * (base + Math.sin(u * f * 0.5 + fase) * amp + Math.sin(u * f * 1.7 + fase * 2) * amp * 0.35), k = 0.55 + 0.45 * Math.sin(u * 9 + Math.sin(u * 4 + fase) * 2), q = h * alt * (0.7 + 0.3 * k), v = g.createLinearGradient(0, y - q, 0, y + h * 0.03); v.addColorStop(0, `rgba(${cor},0)`); v.addColorStop(0.8, `rgba(${cor},${(a * (0.35 + 0.65 * k)).toFixed(3)})`); v.addColorStop(0.95, `rgba(${cor},${(a * 1.5 * (0.4 + 0.6 * k)).toFixed(3)})`); v.addColorStop(1, `rgba(${cor},0)`); g.fillStyle = v; g.fillRect(x, y - q, passo + 0.6, q + h * 0.03); }
  return c;
}
// Sol do crepúsculo, cortado em faixas como numa serigrafia.
function solPoente(R) {
  const c = criarTela(R * 2, R * 2), g = c.getContext('2d'), v = g.createLinearGradient(0, 0, 0, R * 2); v.addColorStop(0, '#FFF0B0'); v.addColorStop(0.45, '#FFB85C'); v.addColorStop(1, '#FF5E6B'); circulo(g, R, R, R); g.fillStyle = v; g.fill();
  g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 7; i++) g.fillRect(0, R * (0.86 + i * 0.16), R * 2, R * (0.016 + i * 0.012)); return c;
}
// Sol negro: coroa de labaredas, anel de ouro e o disco escuro por cima.
function solNegro(R) {
  const T = R * 2, c = criarTela(T * 2, T * 2), g = c.getContext('2d'); g.translate(T, T); const v = g.createRadialGradient(0, 0, R * 0.9, 0, 0, T); v.addColorStop(0, '#FF7A45CC'); v.addColorStop(0.35, '#E0344466'); v.addColorStop(1, '#E0344400'); g.fillStyle = v; g.fillRect(-T, -T, T * 2, T * 2);
  for (const [n, a, b, cor] of [[24, 1.55, 0.07, '#C9304488'], [24, 1.32, 0.09, '#FF7A45CC'], [48, 1.16, 0.045, '#FFD98A']]) for (let i = 0; i < n; i++) { const q = i * TAU / n + (n === 24 && a < 1.5 ? TAU / 48 : 0), l = R * (i % 2 ? a : 1 + (a - 1) * 0.66); g.beginPath(); g.moveTo(Math.cos(q - b) * R * 0.97, Math.sin(q - b) * R * 0.97); g.quadraticCurveTo(Math.cos(q + b * 0.6) * R * 1.1, Math.sin(q + b * 0.6) * R * 1.1, Math.cos(q + b) * l, Math.sin(q + b) * l); g.quadraticCurveTo(Math.cos(q + b * 1.3) * R * 1.08, Math.sin(q + b * 1.3) * R * 1.08, Math.cos(q + b) * R * 0.97, Math.sin(q + b) * R * 0.97); g.fillStyle = cor; g.fill(); }
  circulo(g, 0, 0, R); g.fillStyle = '#FFE3A0'; g.fill(); circulo(g, 0, 0, R * 0.965); g.fillStyle = '#0A0410'; g.fill(); circulo(g, 0, 0, R * 0.9); g.strokeStyle = '#3A1230'; g.lineWidth = R * 0.02; g.stroke(); return c;
}

export class CenaTitulo {
  constructor() {
    this.w = this.h = 0; this.t = 0; this.px = this.py = 0; this.fag = new Float32Array(N_FAG * 4); const r = criarRng(5); for (let i = 0; i < N_FAG; i++) this.fag.set([r(), r(), 0.5 + r(), r() * 6], i * 4);
    this.tema = ''; this.deus = ''; this.cor = '#5B2EE5'; this.clara = '#FFE3A0'; this.marca = null; this.topo = 0; this.parada = false; this.est = { t: 0, costas: true, andar: 0, olhar: 1, ouro: false };
  }
  // deus = id ou ''; marca = imagem do emblema; topo = px CSS ocupados pelo cabeçalho; parada = sem movimento.
  // tema = o valor cru do save: `cena.definir({ ..., tema: s.equipado?.tema || '' })`, junto com as outras opções em js/ui/inicio.js (atualizar). '' ou id desconhecido = torre de sempre. Trocar de tema refaz as camadas no próximo desenho.
  definir(o) { if (('tema' in o && (o.tema || '') !== this.tema) || ('topo' in o && o.topo !== this.topo) || ('cor' in o && o.cor !== this.cor)) this.w = 0; Object.assign(this, o); this.tema ||= ''; }
  montar(w, h, d) {
    this.w = w; this.h = h; this.d = d; const T = this.T = TEMAS[this.tema] || TEMAS['']; const M = this.M = 12 * d, hz = this.hz = h - Math.min(h * 0.17, 54 * d), cx = w / 2; // M = sobra para a paralaxe
    const L = this.L = Math.max(40 * d, Math.min(w * 0.6, (hz - this.topo * d - 8 * d) / ALTURA)); let g, gr;
    const ceu = this.ceu = criarTela(w + M * 2, h); g = ceu.getContext('2d'); gr = g.createLinearGradient(0, 0, 0, hz); gr.addColorStop(0, T.ceu[0]); gr.addColorStop(0.5, T.ceu[1]); gr.addColorStop(1, T.ceu[2]); g.fillStyle = gr; g.fillRect(0, 0, ceu.width, h);
    gr = g.createRadialGradient(cx + M, hz, 0, cx + M, hz, L * 1.5); gr.addColorStop(0, (T.hz || this.cor) + 'B0'); gr.addColorStop(1, (T.hz || this.cor) + '00'); g.fillStyle = gr; g.fillRect(0, 0, ceu.width, h); // sem tema, o clarão do horizonte é do deus
    const r = criarRng(11); for (let i = 0; i < 64; i++) { g.globalAlpha = Math.min(1, (0.25 + r() * 0.6) * T.estrelas); estrela(g, r() * ceu.width, r() * hz * 0.8, d * (0.9 + r() * 2), d * 0.5, 4); g.fillStyle = T.astro; g.fill(); } g.globalAlpha = 1;
    this.astro = null; const nuvem = (x, y, l, a, cor) => { g.beginPath(); g.moveTo(x - l, y); g.quadraticCurveTo(x - l * 0.5, y - a, x, y - a * 0.5); g.quadraticCurveTo(x + l * 0.5, y - a * 1.3, x + l, y); g.quadraticCurveTo(x, y + a * 0.5, x - l, y); g.fillStyle = cor; g.fill(); };
    if (this.tema === 'temaAurora') this.astro = aurora(w + M * 2, hz);
    else if (this.tema === 'temaEclipse') this.astro = solNegro(L * 0.4);
    else if (this.tema === 'temaCrepusculo') { const q = L * 0.66, c = solPoente(q); g.drawImage(c, cx + M - q, hz - L * 0.52 - q); for (let i = 0; i < 9; i++) nuvem(r() * ceu.width, hz * (0.42 + i * 0.055), w * (0.12 + r() * 0.2), d * (5 + r() * 7), i % 3 ? '#FF7E6666' : '#FFD08A77'); }
    const R = this.raio = Math.min(w * 0.55, L * 0.92); this.disco = criarTela(R * 2.06, R * 2.06); g = this.disco.getContext('2d'); g.translate(R * 1.03, R * 1.03); circulo(g, 0, 0, R); g.fillStyle = T.fundo; g.fill(); mandala(g, R, T.traco, this.tema ? T.vidro : VITRAL, 0.85);
    const mo = this.montes = criarTela(w + M * 2, h); g = mo.getContext('2d'); for (const [s, cor, a] of [[1, T.montes[0], 0.1], [-1, T.montes[1], 0.055]]) { g.beginPath(); g.moveTo(0, h); for (let i = 0; i <= 12; i++) g.lineTo(i * mo.width / 12, hz - Math.abs(Math.sin(i * 1.3 + s)) * hz * a + 4 * d); g.lineTo(mo.width, h); g.closePath(); g.fillStyle = cor; g.fill(); }
    const TW = L * 1.12, TH = L * (ALTURA + 0.06); this.tw = TW; this.th = TH; this.base = criarTela(TW, TH); this.acesa = criarTela(TW, TH); for (const c of [this.base, this.acesa]) { g = c.getContext('2d'); g.translate(TW / 2, TH - 2); this.janelas = torre(g, L, c === this.acesa, T); }
    const f = this.chao = criarTela(w + M * 2, h); g = f.getContext('2d'); g.fillStyle = T.chao; g.fillRect(0, hz, f.width, h - hz); g.fillStyle = '#C79A4066'; g.fillRect(0, hz, f.width, d);
    const C = [cx + M - L * PORTA, hz, cx + M + L * PORTA, hz, cx + M + L * 0.36, h, cx + M - L * 0.36, h]; poli(g, C, T.caminho); gr = g.createLinearGradient(0, hz, 0, h); gr.addColorStop(0, T.feixe + 'CC'); gr.addColorStop(1, T.feixe + '00'); poli(g, C); g.fillStyle = gr; g.fill();
    gr = g.createLinearGradient(0, h - (h - hz) * 0.62, 0, h); gr.addColorStop(0, '#0B082000'); gr.addColorStop(1, '#0B0820'); g.fillStyle = gr; g.fillRect(0, hz, f.width, h - hz);
    this.halo = halo(T.halo); this.haloDeus = halo(this.cor);
  }
  desenhar(g, w, h, dt, d = 1) {
    if (w !== this.w || h !== this.h) this.montar(w, h, d); this.t += this.parada ? 0 : dt; const t = this.parada ? 9 : this.t, { L, hz, M, T } = this, cx = w / 2, px = this.parada ? 0 : limitar(this.px + Math.sin(t * 0.35) * 0.18, -1, 1), py = this.parada ? 0 : this.py;
    g.globalAlpha = 1; g.drawImage(this.ceu, -M - px * 3 * d, 0);
    if (this.astro && this.tema === 'temaAurora') { const a = this.astro, s = Math.sin(t * 0.21) * M * 0.8; g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.72 + Math.sin(t * 0.5) * 0.18; g.drawImage(a, -M + s, 0); g.globalAlpha = 0.34 + Math.sin(t * 0.37 + 2) * 0.16; g.drawImage(a, -M - s, hz * 0.05); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; } // duas cópias em sentidos opostos: a cortina ondula
    const dx = -px * 6 * d, dy = -py * 4 * d; g.save(); g.translate(cx + dx, hz - L * 0.72 + dy); g.rotate(t * 0.035); g.globalAlpha = T.disco; g.drawImage(this.disco, -this.disco.width / 2, -this.disco.height / 2); g.restore(); g.globalAlpha = 1;
    if (this.astro && this.tema === 'temaEclipse') { const a = this.astro, k = 1 + Math.sin(t * 0.9) * 0.012; g.save(); g.translate(cx - px * 4 * d, hz - L * 1.1 - py * 3 * d); g.rotate(-t * 0.02); g.scale(k, k); g.drawImage(a, -a.width / 2, -a.height / 2); g.restore(); }
    g.drawImage(this.montes, -M - px * 8 * d, 0);
    const tx = cx - px * 2 * d, x0 = tx - this.tw / 2, y0 = hz - this.th + 2; g.drawImage(this.base, x0, y0);
    // janelas: acendem de baixo para cima, ficam, apagam juntas e recomeçam
    const c = this.parada ? 6 : t % CICLO, apaga = limitar((CICLO - c) / 1.1, 0, 1), ox = this.tw / 2, oy = this.th - 2;
    for (const [x, y, a, alt, k] of this.janelas) { const q = Math.max(T.acende, limitar((c - 0.35 - k * 0.085) / 0.3, 0, 1) * apaga); if (q <= 0) continue; g.globalAlpha = q * (k % 7 === 3 ? 0.35 : 0.9 + Math.sin(t * 3 + k * 1.7) * 0.1); const sx = ox + x - a * 1.3, sy = oy + y - alt * 1.1, sw = a * 2.6, sh = alt * 1.2; g.drawImage(this.acesa, sx, sy, sw, sh, x0 + sx, y0 + sy, sw, sh); }
    // brilho que sobe a fachada e acende a ponta
    g.globalCompositeOperation = 'lighter'; const pico = hz - L * 1.49, s = this.parada ? 1 : (t / 4.2) % 1, hr = L * (0.3 - s * 0.16);
    if (!this.parada) { g.globalAlpha = Math.sin(s * Math.PI) * 0.34; g.drawImage(this.halo, tx - hr, hz - s * L * 1.45 - hr * 0.7, hr * 2, hr * 1.4); }
    const pr = L * (0.11 + 0.05 * Math.max(0, Math.cos(s * TAU))) ; g.globalAlpha = 0.75; g.drawImage(this.halo, tx - pr, pico - pr, pr * 2, pr * 2);
    g.globalAlpha = 0.4 + Math.sin(t * 2.2) * 0.07; g.drawImage(this.halo, tx - L * 0.2, hz - L * 0.3, L * 0.4, L * 0.4); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    // marca do deus sobre a porta
    const my = hz - L * 0.3, mr = L * 0.075; circulo(g, tx, my, mr * 1.18); g.fillStyle = '#0E0A28'; g.fill(); g.strokeStyle = '#E8B84B'; g.lineWidth = 1.4 * d; g.stroke();
    if (this.marca) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.6 + Math.sin(t * 2) * 0.15; g.drawImage(this.haloDeus, tx - mr * 2.2, my - mr * 2.2, mr * 4.4, mr * 4.4); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.drawImage(this.marca, tx - mr * 0.86, my - mr * 0.86, mr * 1.72, mr * 1.72); }
    else { losango(g, tx, my, mr * 0.45, mr * 0.7); g.fillStyle = '#2EC4B6'; g.fill(); }
    const fx = -M + px * 4 * d; g.drawImage(this.chao, fx, 0);
    if (!this.parada) { for (let i = 0; i < N_FAG; i++) { const k = i * 4, v = this.fag[k + 2], y = 1 - ((this.fag[k + 1] + t * 0.03 * v) % 1), x = (this.fag[k] + Math.sin(t * 0.5 + this.fag[k + 3]) * 0.03) * w - px * v * 10 * d; g.globalAlpha = Math.sin(y * Math.PI) * 0.85; losango(g, x, this.topo * d + y * (h - this.topo * d), 1.5 * d * v, 2.3 * d * v); g.fillStyle = i % 3 ? T.fagulha : this.clara; g.fill(); } g.globalAlpha = 1; }
    const hx = cx + px * 4 * d, hy = hz + (h - hz) * 0.42, e = limitar(L * 0.0052, 0.62 * d, 1.1 * d), E = this.est, v = VESTES[this.deus] || VESTES.anansi; g.fillStyle = 'rgba(4,2,16,.5)'; g.beginPath(); g.ellipse(hx, hy, 20 * e, 6.5 * e, 0, 0, TAU); g.fill();
    if (this.deus) { g.beginPath(); g.ellipse(hx, hy, (25 + Math.sin(t * 2)) * e, 8.5 * e, 0, 0, TAU); g.strokeStyle = v.aro; g.globalAlpha = 0.85; g.lineWidth = 1.8 * d; g.stroke(); g.globalAlpha = 1; }
    E.t = t; E.andar = this.parada ? 0 : 0.1; desenharCacador(g, this.deus || 'anansi', hx, hy, e, E);
  }
}
