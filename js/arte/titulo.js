// Cena da tela inicial: a torre em vitral sob uma mandala que gira devagar. As janelas acendem em sequência, um brilho sobe até a ponta
// e o caçador espera na porta com as vestes e a marca do último deus. Camadas em cache; por quadro só carimbos.
import { TAU, criarRng, limitar } from '../util.js';
import { criarTela, poli, losango, circulo, mandala, estrela } from './formas.js';
import { VITRAL } from './arena.js';
import { desenharCacador, VESTES } from './cacador.js';

const ANDARES = 8, CICLO = 13, N_FAG = 30, ALTURA = 1.56; // ALTURA = altura da torre ÷ largura da base
const PORTA = 0.082;
function arco(g, x, y, a, h) { g.beginPath(); g.moveTo(x - a, y); g.lineTo(x - a, y - h * 0.58); g.quadraticCurveTo(x - a, y - h * 0.84, x, y - h); g.quadraticCurveTo(x + a, y - h * 0.84, x + a, y - h * 0.58); g.lineTo(x + a, y); g.closePath(); }
// Desenha a torre (origem no centro da base) e devolve as janelas [x, y, meia largura, altura, ordem] para acender uma a uma.
function torre(g, L, acesa) {
  const h = L * 0.19, janelas = []; let y = 0, w = L, ordem = 0;
  for (let n = 0; n < ANDARES; n++) {
    const w2 = w * 0.84, hh = h * (1 - n * 0.055);
    if (!acesa) {
      poli(g, [-w / 2, y, w / 2, y, w / 2 * 0.95, y - hh, -w / 2 * 0.95, y - hh], '#2F2480'); poli(g, [w * 0.06, y, w / 2, y, w / 2 * 0.95, y - hh, w * 0.06, y - hh], '#1E1658');
      if (n < ANDARES - 1) poli(g, n % 2 ? [-w * 0.46, y, -w * 0.4, y, w2 * 0.5, y - hh, w2 * 0.44, y - hh] : [w * 0.46, y, w * 0.4, y, -w2 * 0.5, y - hh, -w2 * 0.44, y - hh], 'rgba(232,184,75,.16)');
      g.fillStyle = '#C79A40'; g.fillRect(-w / 2, y - hh, w, L * 0.01); g.fillStyle = '#8A6420'; g.fillRect(-w / 2, y - L * 0.012, w, L * 0.005);
    }
    const q = Math.max(3, 9 - n), vao = w * 0.88 / q, a = vao * 0.28, base = y - hh * 0.2, alt = hh * 0.66;
    for (let k = 0; k < q; k++) {
      const i = n % 2 ? q - 1 - k : k, x = (i - (q - 1) / 2) * vao; if (n < 2 && Math.abs(x) < L * (n ? 0.1 : PORTA) + a) continue; // porta e marca do deus
      arco(g, x, base, a, alt); g.fillStyle = acesa ? (i % 2 ? '#FFD978' : '#F6AE42') : ['#3A2A96', '#1B5A63', '#452BB0', '#1E4A74'][(i + n) % 4]; g.fill(); if (acesa) { g.globalAlpha = 0.55; arco(g, x, base, a * 0.5, alt * 0.72); g.fillStyle = '#FFF6DC'; g.fill(); g.globalAlpha = 1; }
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

export class CenaTitulo {
  constructor() {
    this.w = this.h = 0; this.t = 0; this.px = this.py = 0; this.fag = new Float32Array(N_FAG * 4); const r = criarRng(5); for (let i = 0; i < N_FAG; i++) this.fag.set([r(), r(), 0.5 + r(), r() * 6], i * 4);
    this.deus = ''; this.cor = '#5B2EE5'; this.clara = '#FFE3A0'; this.marca = null; this.topo = 0; this.parada = false; this.est = { t: 0, costas: true, andar: 0, olhar: 1, ouro: false };
  }
  // deus = id ou ''; marca = imagem do emblema; topo = px CSS ocupados pelo cabeçalho; parada = sem movimento.
  definir(o) { if (('topo' in o && o.topo !== this.topo) || ('cor' in o && o.cor !== this.cor)) this.w = 0; Object.assign(this, o); }
  montar(w, h, d) {
    this.w = w; this.h = h; this.d = d; const M = this.M = 12 * d, hz = this.hz = h - Math.min(h * 0.17, 54 * d), cx = w / 2; // M = sobra para a paralaxe
    const L = this.L = Math.max(40 * d, Math.min(w * 0.6, (hz - this.topo * d - 8 * d) / ALTURA)); let g, gr;
    const ceu = this.ceu = criarTela(w + M * 2, h); g = ceu.getContext('2d'); gr = g.createLinearGradient(0, 0, 0, hz); gr.addColorStop(0, '#0B0820'); gr.addColorStop(0.5, '#1B1450'); gr.addColorStop(1, '#4326A0'); g.fillStyle = gr; g.fillRect(0, 0, ceu.width, h);
    gr = g.createRadialGradient(cx + M, hz, 0, cx + M, hz, L * 1.5); gr.addColorStop(0, this.cor + 'B0'); gr.addColorStop(1, this.cor + '00'); g.fillStyle = gr; g.fillRect(0, 0, ceu.width, h); // o clarão do horizonte é do deus
    const r = criarRng(11); for (let i = 0; i < 64; i++) { g.globalAlpha = 0.25 + r() * 0.6; estrela(g, r() * ceu.width, r() * hz * 0.8, d * (0.9 + r() * 2), d * 0.5, 4); g.fillStyle = '#F5EFE0'; g.fill(); } g.globalAlpha = 1;
    const R = this.raio = Math.min(w * 0.55, L * 0.92); this.disco = criarTela(R * 2.06, R * 2.06); g = this.disco.getContext('2d'); g.translate(R * 1.03, R * 1.03); circulo(g, 0, 0, R); g.fillStyle = '#21175F'; g.fill(); mandala(g, R, '#E8B84B', VITRAL, 0.85);
    const mo = this.montes = criarTela(w + M * 2, h); g = mo.getContext('2d'); for (const [s, cor, a] of [[1, '#2A1E73', 0.1], [-1, '#1C1456', 0.055]]) { g.beginPath(); g.moveTo(0, h); for (let i = 0; i <= 12; i++) g.lineTo(i * mo.width / 12, hz - Math.abs(Math.sin(i * 1.3 + s)) * hz * a + 4 * d); g.lineTo(mo.width, h); g.closePath(); g.fillStyle = cor; g.fill(); }
    const TW = L * 1.12, TH = L * (ALTURA + 0.06); this.tw = TW; this.th = TH; this.base = criarTela(TW, TH); this.acesa = criarTela(TW, TH); for (const c of [this.base, this.acesa]) { g = c.getContext('2d'); g.translate(TW / 2, TH - 2); this.janelas = torre(g, L, c === this.acesa); }
    const f = this.chao = criarTela(w + M * 2, h); g = f.getContext('2d'); g.fillStyle = '#120C33'; g.fillRect(0, hz, f.width, h - hz); g.fillStyle = '#C79A4066'; g.fillRect(0, hz, f.width, d);
    const C = [cx + M - L * PORTA, hz, cx + M + L * PORTA, hz, cx + M + L * 0.36, h, cx + M - L * 0.36, h]; poli(g, C, '#3A2A5E'); gr = g.createLinearGradient(0, hz, 0, h); gr.addColorStop(0, '#FFE08ECC'); gr.addColorStop(1, '#FFD06E00'); poli(g, C); g.fillStyle = gr; g.fill();
    gr = g.createLinearGradient(0, h - (h - hz) * 0.62, 0, h); gr.addColorStop(0, '#0B082000'); gr.addColorStop(1, '#0B0820'); g.fillStyle = gr; g.fillRect(0, hz, f.width, h - hz);
    this.halo = halo('#FFD06A'); this.haloDeus = halo(this.cor);
  }
  desenhar(g, w, h, dt, d = 1) {
    if (w !== this.w || h !== this.h) this.montar(w, h, d); this.t += this.parada ? 0 : dt; const t = this.parada ? 9 : this.t, { L, hz, M } = this, cx = w / 2, px = this.parada ? 0 : limitar(this.px + Math.sin(t * 0.35) * 0.18, -1, 1), py = this.parada ? 0 : this.py;
    g.globalAlpha = 1; g.drawImage(this.ceu, -M - px * 3 * d, 0);
    const dx = -px * 6 * d, dy = -py * 4 * d; g.save(); g.translate(cx + dx, hz - L * 0.72 + dy); g.rotate(t * 0.035); g.globalAlpha = 0.62; g.drawImage(this.disco, -this.disco.width / 2, -this.disco.height / 2); g.restore(); g.globalAlpha = 1;
    g.drawImage(this.montes, -M - px * 8 * d, 0);
    const tx = cx - px * 2 * d, x0 = tx - this.tw / 2, y0 = hz - this.th + 2; g.drawImage(this.base, x0, y0);
    // janelas: acendem de baixo para cima, ficam, apagam juntas e recomeçam
    const c = this.parada ? 6 : t % CICLO, apaga = limitar((CICLO - c) / 1.1, 0, 1), ox = this.tw / 2, oy = this.th - 2;
    for (const [x, y, a, alt, k] of this.janelas) { const q = limitar((c - 0.35 - k * 0.085) / 0.3, 0, 1); if (q <= 0) continue; g.globalAlpha = q * apaga * (k % 7 === 3 ? 0.35 : 0.9 + Math.sin(t * 3 + k * 1.7) * 0.1); const sx = ox + x - a * 1.3, sy = oy + y - alt * 1.1, sw = a * 2.6, sh = alt * 1.2; g.drawImage(this.acesa, sx, sy, sw, sh, x0 + sx, y0 + sy, sw, sh); }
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
    if (!this.parada) { for (let i = 0; i < N_FAG; i++) { const k = i * 4, v = this.fag[k + 2], y = 1 - ((this.fag[k + 1] + t * 0.03 * v) % 1), x = (this.fag[k] + Math.sin(t * 0.5 + this.fag[k + 3]) * 0.03) * w - px * v * 10 * d; g.globalAlpha = Math.sin(y * Math.PI) * 0.85; losango(g, x, this.topo * d + y * (h - this.topo * d), 1.5 * d * v, 2.3 * d * v); g.fillStyle = i % 3 ? '#FFD06A' : this.clara; g.fill(); } g.globalAlpha = 1; }
    const hx = cx + px * 4 * d, hy = hz + (h - hz) * 0.42, e = limitar(L * 0.0052, 0.62 * d, 1.1 * d), E = this.est, v = VESTES[this.deus] || VESTES.anansi; g.fillStyle = 'rgba(4,2,16,.5)'; g.beginPath(); g.ellipse(hx, hy, 20 * e, 6.5 * e, 0, 0, TAU); g.fill();
    if (this.deus) { g.beginPath(); g.ellipse(hx, hy, (25 + Math.sin(t * 2)) * e, 8.5 * e, 0, 0, TAU); g.strokeStyle = v.aro; g.globalAlpha = 0.85; g.lineWidth = 1.8 * d; g.stroke(); g.globalAlpha = 1; }
    E.t = t; E.andar = this.parada ? 0 : 0.1; desenharCacador(g, this.deus || 'anansi', hx, hy, e, E);
  }
}
