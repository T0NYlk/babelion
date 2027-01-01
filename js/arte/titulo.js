// Fundo animado do título: a torre em vitral sob uma mandala que gira devagar.
import { TAU, criarRng } from '../util.js';
import { criarTela, poli, losango, circulo, mandala, estrela } from './formas.js';
import { PALETAS_ARENA } from './arena.js';
import { desenharCacador } from './cacador.js';

const ANDARES = 8;
function torre(g, L) { // L = largura da base; origem no centro da base
  const V = ['#3E28A0', '#17706F', '#5B2EE5', '#1E5C7A'], h = L * 0.19; let y = 0, w = L;
  for (let n = 0; n < ANDARES; n++) {
    const w2 = w * 0.84, hh = h * (1 - n * 0.055);
    poli(g, [-w / 2, y, w / 2, y, w / 2 * 0.95, y - hh, -w / 2 * 0.95, y - hh], '#2A2070'); poli(g, [w * 0.06, y, w / 2, y, w / 2 * 0.95, y - hh, w * 0.06, y - hh], '#1B144E');
    g.fillStyle = '#B98F3A'; g.fillRect(-w / 2, y - hh, w, L * 0.008); g.fillRect(-w / 2, y - L * 0.012, w, L * 0.005);
    const q = Math.max(3, 9 - n); // janelas em arco
    for (let i = 0; i < q; i++) { const x = (i - (q - 1) / 2) * w * 0.88 / q, a = w * 0.88 / q * 0.28, acesa = (i * 7 + n * 5) % 4 !== 0; if (!n && i === (q - 1) / 2) continue; g.beginPath(); g.moveTo(x - a, y - hh * 0.2); g.lineTo(x - a, y - hh * 0.55); g.quadraticCurveTo(x - a, y - hh * 0.75, x, y - hh * 0.86); g.quadraticCurveTo(x + a, y - hh * 0.75, x + a, y - hh * 0.55); g.lineTo(x + a, y - hh * 0.2); g.closePath(); g.fillStyle = acesa ? (i % 2 ? '#FFD06A' : '#F2A93B') : V[(i + n) % 4]; g.fill(); g.strokeStyle = '#0E0A28'; g.lineWidth = L * 0.005; g.stroke(); g.beginPath(); g.moveTo(x, y - hh * 0.2); g.lineTo(x, y - hh * 0.86); g.stroke(); }
    if (n < ANDARES - 1) poli(g, n % 2 ? [-w * 0.46, y, -w * 0.4, y, w2 * 0.5, y - hh, w2 * 0.44, y - hh] : [w * 0.46, y, w * 0.4, y, -w2 * 0.5, y - hh, -w2 * 0.44, y - hh], 'rgba(232,184,75,.2)'); // rampa
    y -= hh; w = w2;
  }
  poli(g, [-w * 0.42, y, w * 0.42, y, 0, y - w * 0.9], '#E8B84B'); poli(g, [0, y, w * 0.42, y, 0, y - w * 0.9], '#A87A24'); losango(g, 0, y - w * 1.05, w * 0.1, w * 0.16); g.fillStyle = '#FFF6DC'; g.fill();
  const a = L * 0.055, hh = h * 0.95; g.beginPath(); g.moveTo(-a, 0); g.lineTo(-a, -hh * 0.55); g.quadraticCurveTo(-a, -hh * 0.8, 0, -hh * 0.95); g.quadraticCurveTo(a, -hh * 0.8, a, -hh * 0.55); g.lineTo(a, 0); g.closePath(); g.fillStyle = '#FFF0C0'; g.fill(); g.strokeStyle = '#E8B84B'; g.lineWidth = L * 0.012; g.stroke();
}
export class CenaTitulo {
  constructor() { this.w = 0; this.t = 0; this.fag = new Float32Array(26 * 4); const r = criarRng(5); for (let i = 0; i < 26; i++) this.fag.set([r(), r(), 0.5 + r(), r() * 6], i * 4); }
  montar(w, h, d) {
    this.w = w; this.h = h; const c = this.fundo = criarTela(w, h), g = c.getContext('2d'); this.hz = Math.min(h * 0.62, h - 272 * d); // horizonte logo acima do painel do título
    let gr = g.createLinearGradient(0, 0, 0, this.hz); gr.addColorStop(0, '#0B0820'); gr.addColorStop(0.55, '#1B1450'); gr.addColorStop(1, '#4326A0'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = criarRng(11); for (let i = 0; i < 70; i++) { g.globalAlpha = 0.25 + r() * 0.6; estrela(g, r() * w, r() * this.hz, w * (0.002 + r() * 0.005), w * 0.0012, 4); g.fillStyle = '#F5EFE0'; g.fill(); } g.globalAlpha = 1;
    const alto = Math.min(62 * d, Math.max(18 * d, h * 0.065)) + Math.min(w, 420 * d) * 0.2 + 52 * d, L = Math.max(90 * d, Math.min(w * 0.7, (this.hz - alto) / 1.42)); this.L = L; this.passo = Math.min(h * 0.06, 36 * d);
    const R = this.raio = Math.min(w * 0.56, this.L * 0.95); this.disco = criarTela(R * 2.06, R * 2.06); const q = this.disco.getContext('2d'); q.translate(R * 1.03, R * 1.03); circulo(q, 0, 0, R); q.fillStyle = '#21175F'; q.fill(); mandala(q, R, '#E8B84B', PALETAS_ARENA.salao.vitral, 0.85);
    const fr = this.frente = criarTela(w, h), f = fr.getContext('2d');
    for (const [s, cor, a] of [[1, '#2A1E73', 0.1], [-1, '#1C1456', 0.055]]) { f.beginPath(); f.moveTo(0, this.hz + h * 0.05); for (let i = 0; i <= 12; i++) f.lineTo(i * w / 12, this.hz - Math.abs(Math.sin(i * 1.3 + s)) * h * a + h * 0.02); f.lineTo(w, h); f.lineTo(0, h); f.closePath(); f.fillStyle = cor; f.fill(); }
    f.save(); f.translate(w / 2, this.hz + h * 0.02); torre(f, L); f.restore();
    f.fillStyle = '#100B2E'; f.fillRect(0, this.hz + h * 0.02, w, h); poli(f, [w / 2 - L * 0.055, this.hz + h * 0.02, w / 2 + L * 0.055, this.hz + h * 0.02, w / 2 + L * 0.3, h * 0.8, w / 2 - L * 0.3, h * 0.8], '#3A2A5E');
    gr = f.createLinearGradient(0, this.hz, 0, h * 0.8); gr.addColorStop(0, 'rgba(255,208,110,.75)'); gr.addColorStop(1, 'rgba(255,208,110,0)'); poli(f, [w / 2 - L * 0.055, this.hz + h * 0.02, w / 2 + L * 0.055, this.hz + h * 0.02, w / 2 + L * 0.3, h * 0.8, w / 2 - L * 0.3, h * 0.8]); f.fillStyle = gr; f.fill();
    gr = f.createLinearGradient(0, h * 0.7, 0, h * 0.84); gr.addColorStop(0, 'rgba(11,8,32,0)'); gr.addColorStop(1, '#0B0820'); f.fillStyle = gr; f.fillRect(0, h * 0.7, w, h * 0.3);
  }
  desenhar(g, w, h, dt, d = 1) {
    if (w !== this.w || h !== this.h) this.montar(w, h, d); this.t += dt; const t = this.t, R = this.raio;
    g.drawImage(this.fundo, 0, 0); g.save(); g.translate(w / 2, this.hz - this.L * 0.55); g.rotate(t * 0.035); g.globalAlpha = 0.8; g.drawImage(this.disco, -this.disco.width / 2, -this.disco.height / 2); g.restore(); g.globalAlpha = 1; g.drawImage(this.frente, 0, 0);
    for (let i = 0; i < 26; i++) { const k = i * 4, y = 1 - ((this.fag[k + 1] + t * 0.02 * this.fag[k + 2]) % 1), x = (this.fag[k] + Math.sin(t * 0.5 + this.fag[k + 3]) * 0.03) * w; g.globalAlpha = Math.sin(y * Math.PI) * 0.8; losango(g, x, y * h * 0.8, w * 0.004 * this.fag[k + 2], w * 0.006 * this.fag[k + 2]); g.fillStyle = i % 3 ? '#FFD06A' : '#2EC4B6'; g.fill(); } g.globalAlpha = 1;
    g.fillStyle = 'rgba(4,2,16,.45)'; g.beginPath(); g.ellipse(w / 2, this.hz + this.passo, w * 0.045, w * 0.014, 0, 0, TAU); g.fill();
    desenharCacador(g, 'anansi', w / 2, this.hz + this.passo, this.passo / 62, { t, costas: true, andar: 0.12, olhar: 1 });
  }
}
