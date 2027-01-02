// Som 100% sintetizado em WebAudio: efeitos curtos com limite por nome, barramento e a porta da trilha (js/musica_*.js).
import { Tocador } from './musica_tocador.js';
const A4 = 440, nota = (m) => A4 * 2 ** ((m - 69) / 12);
const MODO = [0, 1, 4, 5, 7, 8, 10]; // escala dos efeitos, sobre ré
const grau = (g, base = 50, modo = MODO) => base + 12 * Math.floor(g / 7) + modo[((g % 7) + 7) % 7];

// Intervalo mínimo entre repetições (s), para a horda não virar ruído.
const LIMITE = { disparo: 0.07, acerto: 0.06, morteInimigo: 0.085, xp: 0.05, essencia: 0.06, explosao: 0.08, raio: 0.09, singularidade: 0.25, cura: 0.2, telegraph: 0.12, investida: 0.12, dano: 0.1, escudo: 0.15, toque: 0.03, letra: 0.045, progresso: 0.16 };
const ESTADOS = ['titulo', 'andar', 'chefe', 'fim'], VOL_MUSICA = 0.34;
// Avisos que o jogador precisa ouvir: a música se abaixa 6 dB por um instante.
const ABRE_ESPACO = new Set(['telegraph', 'dano', 'investida', 'explosao', 'raio', 'escudo', 'nivel', 'chefe', 'fase', 'chefeMorre', 'morte', 'pacto', 'missao', 'mensageiro']);
// Última defesa contra estouro: reta até 0,6 e depois dobra, sem nunca passar de 0,88 (-1,1 dBFS).
const DOBRA = new Float32Array(2049).map((_, i) => { const x = (i / 1024 - 1) * 2, a = Math.abs(x); return Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.28 * Math.tanh((a - 0.6) / 0.28)); });

export class Som {
  constructor() { this.ctx = null; this.mudo = false; this.volume = 1; this.estado = 'titulo'; this.ult = {}; this.timer = 0; this.sobeXp = 0; this.area = ''; this.pacto = ''; this.tensao = null; }

  iniciar() { // só pode ser chamado dentro de um toque
    if (this.ctx) { if (this.ctx.state !== 'running' && !document.hidden) this.retomar(); return; }
    const C = globalThis.AudioContext || globalThis.webkitAudioContext; if (!C) return;
    try {
      const c = this.ctx = new C({ latencyHint: 'interactive' });
      // efeitos → compressor ↘
      //                        limitador → dobra → volume geral → saída. A música entra depois do compressor: a horda não a faz bombear.
      // música ────────────────↗
      const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 6; comp.attack.value = 0.004; comp.release.value = 0.18;
      const lim = c.createDynamicsCompressor(), dob = c.createWaveShaper(), ent = c.createGain(); lim.threshold.value = -5; lim.knee.value = 3; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.12; ent.gain.value = 0.36; /* metade (a curva vai de -2 a 2) menos o ganho automático do limitador */ dob.curve = DOBRA; comp.connect(lim); lim.connect(ent); ent.connect(dob);
      this.mestre = c.createGain(); this.mestre.gain.value = this.mudo ? 0 : 0.85 * this.volume; dob.connect(this.mestre); this.mestre.connect(c.destination);
      this.fx = c.createGain(); this.fx.gain.value = 0.62; this.fx.connect(comp); this.mus = c.createGain(); this.mus.gain.value = VOL_MUSICA; this.vao = c.createGain(); this.mus.connect(this.vao); this.vao.connect(lim);
      // eco barato dos efeitos
      const d = c.createDelay(1), r = c.createGain(), f = c.createBiquadFilter(), ve = c.createGain(); d.delayTime.value = 0.31; r.gain.value = 0.36; f.type = 'lowpass'; f.frequency.value = 1500; ve.gain.value = 0.46; this.eco = c.createGain(); this.eco.gain.value = 0.5; this.eco.connect(d); d.connect(f); f.connect(r); r.connect(d); f.connect(ve); ve.connect(comp);
      const n = c.createBuffer(1, c.sampleRate, c.sampleRate), b = n.getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1; this.ruido = n;
      this.trilha = new Tocador(c, this.mus); this.trilha.definirArea(this.area); if (this.tensao) this.trilha.definirTensao(this.tensao, 0); this.musica(this.estado); this._ligarRelogio(); c.resume?.().catch(() => {});
      // no toque, o navegador só libera o som quando o dedo sai da tela: tenta de novo nessa hora
      for (const ev of ['pointerup', 'touchend', 'click']) globalThis.addEventListener?.(ev, () => { if (this.ctx && this.ctx.state !== 'running' && !document.hidden) this.retomar(); }, { capture: true, passive: true });
    } catch { this.ctx = null; }
  }
  suspender() { clearInterval(this.timer); this.timer = 0; this.ctx?.suspend().catch(() => {}); }
  retomar() { if (!this.ctx) return; this.ctx.resume().catch(() => {}); this._ligarRelogio(); }
  definirMudo(v) { this.mudo = !!v; if (this.ctx) this.mestre.gain.setTargetAtTime(v ? 0 : 0.85 * this.volume, this.ctx.currentTime, 0.03); }
  definirVolume(v) { this.volume = Math.max(0, Math.min(1, Number(v) || 0)); this.definirMudo(this.mudo); }

  // --- blocos de síntese ---------------------------------------------------------
  tom(f, dur, { tipo = 'triangle', vol = 0.3, para = 0, t = 0, ataque = 0.004, saida = this.fx, eco = 0 } = {}) {
    const c = this.ctx, i = c.currentTime + t, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, i); if (para) o.frequency.exponentialRampToValueAtTime(Math.max(20, para), i + dur);
    g.gain.setValueAtTime(0.0001, i); g.gain.linearRampToValueAtTime(vol, i + ataque); g.gain.exponentialRampToValueAtTime(0.0001, i + dur); o.connect(g); g.connect(saida); if (eco) { const e = c.createGain(); e.gain.value = eco; g.connect(e); e.connect(this.eco); }
    o.start(i); o.stop(i + dur + 0.02);
  }
  sopro(dur, { f = 1200, para = 0, q = 1, tipo = 'bandpass', vol = 0.3, t = 0, ataque = 0.003, saida = this.fx } = {}) {
    const c = this.ctx, i = c.currentTime + t, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.ruido; b.type = tipo; b.Q.value = q; b.frequency.setValueAtTime(f, i); if (para) b.frequency.exponentialRampToValueAtTime(para, i + dur);
    g.gain.setValueAtTime(0.0001, i); g.gain.linearRampToValueAtTime(vol, i + ataque); g.gain.exponentialRampToValueAtTime(0.0001, i + dur); s.connect(b); b.connect(g); g.connect(saida); s.start(i, Math.random() * 0.5); s.stop(i + dur + 0.02);
  }

  tocar(nome) {
    const c = this.ctx, fn = SONS[nome]; if (!c || !fn || this.mudo || c.state !== 'running') return;
    const t = c.currentTime; if (t - (this.ult[nome] ?? -9) < (LIMITE[nome] ?? 0.04)) return; this.ult[nome] = t;
    if (ABRE_ESPACO.has(nome)) { const g = this.vao.gain; g.cancelScheduledValues(t); g.setTargetAtTime(0.5, t, 0.02); g.setTargetAtTime(1, t + 0.22, 0.18); }
    try { fn(this, 0.94 + Math.random() * 0.12); } catch { /* som nunca derruba o jogo */ }
  }

  // --- trilha: o estado fica guardado mesmo antes do primeiro toque -------------------
  musica(estado) { if (!ESTADOS.includes(estado)) return; this.estado = estado; this.trilha?.tocar(estado, this.ctx.currentTime); }
  definirArea(id) { this.area = id; this.trilha?.definirArea(id); }
  definirPacto(deusId) { this.pacto = deusId; this.trilha?.definirPacto(deusId); }
  definirTensao(t) { this.tensao = t; this.trilha?.definirTensao(t, this.ctx.currentTime); }
  _ligarRelogio() { if (!this.timer) this.timer = setInterval(() => this._agendar(), 60); }
  _agendar() { const c = this.ctx; if (!c || c.state !== 'running') return; this.trilha.calada = this.mudo || !this.volume; try { this.trilha.agendar(c.currentTime); } catch { /* música nunca derruba o jogo */ } }
}

const arp = (s, graus, passo, op = {}) => graus.forEach((g, i) => s.tom(nota(grau(g, 62)), op.dur ?? 0.5, { vol: 0.2, eco: 0.5, ...op, t: (op.t ?? 0) + i * passo }));
const SONS = {
  disparo: (s, v) => { s.tom(760 * v, 0.09, { para: 330, vol: 0.085 }); },
  acerto: (s, v) => { s.sopro(0.05, { f: 1900 * v, q: 2, vol: 0.13 }); },
  morteInimigo: (s, v) => { s.tom(250 * v, 0.16, { tipo: 'square', para: 62, vol: 0.085 }); s.sopro(0.13, { f: 1100 * v, para: 260, vol: 0.15 }); },
  nivel: (s) => arp(s, [0, 2, 4, 7, 9], 0.07, { vol: 0.2, dur: 0.7 }),
  dash: (s, v) => { s.sopro(0.2, { f: 700 * v, para: 3600, q: 0.9, vol: 0.34, ataque: 0.02 }); s.tom(190 * v, 0.14, { para: 420, vol: 0.09, tipo: 'sine' }); },
  dano: (s, v) => { s.tom(165 * v, 0.26, { tipo: 'sawtooth', para: 52, vol: 0.3 }); s.sopro(0.16, { f: 700, para: 180, vol: 0.36 }); },
  escudo: (s, v) => { s.tom(880 * v, 0.55, { tipo: 'sine', vol: 0.18 }); s.tom(1320 * v, 0.42, { tipo: 'sine', vol: 0.11, t: 0.03 }); },
  xp: (s) => { const t = s.ctx.currentTime; s.sobeXp = t - (s.ultXp ?? 0) < 0.35 ? Math.min(13, s.sobeXp + 1) : 0; s.ultXp = t; s.tom(nota(grau(s.sobeXp, 74)), 0.1, { tipo: 'sine', vol: 0.085 }); },
  essencia: (s, v) => { s.tom(1175 * v, 0.1, { vol: 0.1 }); s.tom(1760 * v, 0.24, { vol: 0.1, t: 0.05 }); },
  escadaAbre: (s) => { s.sopro(1.1, { f: 130, para: 420, vol: 0.34, q: 0.7, ataque: 0.25 }); arp(s, [0, 4, 7, 11], 0.14, { dur: 1.5, vol: 0.19 }); },
  escada: (s) => { arp(s, [0, 2, 4, 5, 7], 0.055, { dur: 0.3, vol: 0.14 }); s.sopro(0.5, { f: 300, para: 1800, vol: 0.18, ataque: 0.1 }); },
  chefe: (s) => { s.tom(55, 1.9, { tipo: 'sawtooth', para: 41, vol: 0.36, ataque: 0.06 }); s.tom(58.3, 1.8, { tipo: 'sawtooth', para: 43, vol: 0.24, ataque: 0.1 }); for (let i = 0; i < 3; i++) s.tom(104, 0.5, { tipo: 'sine', para: 38, vol: 0.5, t: i * 0.32 }); },
  chefeMorre: (s) => { s.sopro(1.3, { f: 900, para: 70, tipo: 'lowpass', vol: 0.55 }); s.tom(88, 1.1, { tipo: 'sine', para: 28, vol: 0.5 }); arp(s, [0, 4, 7, 9, 11, 14], 0.1, { dur: 1.3, vol: 0.18 }); },
  investida: (s, v) => { s.tom(92 * v, 0.34, { tipo: 'sawtooth', para: 205, vol: 0.19 }); s.sopro(0.32, { f: 240, para: 950, vol: 0.24 }); },
  telegraph: (s, v) => { s.tom(466 * v, 0.1, { tipo: 'square', vol: 0.055 }); s.tom(440 * v, 0.14, { tipo: 'square', vol: 0.055, t: 0.11 }); },
  explosao: (s, v) => { s.sopro(0.36, { f: 950 * v, para: 90, tipo: 'lowpass', vol: 0.42 }); s.tom(118 * v, 0.3, { tipo: 'sine', para: 36, vol: 0.3 }); },
  raio: (s, v) => { s.sopro(0.12, { f: 3600 * v, para: 700, q: 0.6, vol: 0.42 }); s.tom(1500 * v, 0.07, { tipo: 'sawtooth', para: 180, vol: 0.15 }); s.sopro(0.42, { f: 420, para: 70, tipo: 'lowpass', vol: 0.45, t: 0.05, ataque: 0.03 }); },
  // implosão: o ar é sugado para dentro e fecha num baque grave
  singularidade: (s, v) => { s.sopro(0.34, { f: 1500 * v, para: 90, q: 1.2, vol: 0.32, ataque: 0.2 }); s.tom(150 * v, 0.36, { tipo: 'sine', para: 34, vol: 0.3, ataque: 0.1 }); s.tom(58 * v, 0.3, { tipo: 'sine', para: 30, vol: 0.42, t: 0.28 }); },
  cura: (s, v) => { [0, 2, 4].forEach((g, i) => s.tom(nota(grau(g, 74)) * v, 0.3, { tipo: 'sine', vol: 0.11, t: i * 0.06, eco: 0.3 })); },
  // missão cumprida: batida, subida e acorde aberto
  missao: (s) => { s.tom(98, 0.5, { tipo: 'sine', para: 49, vol: 0.42 }); s.sopro(0.5, { f: 900, para: 5200, vol: 0.16, ataque: 0.2 }); arp(s, [0, 2, 4, 7, 9, 11], 0.08, { dur: 1.1, vol: 0.2, t: 0.12 }); arp(s, [7, 11, 14], 0, { dur: 1.9, vol: 0.1, t: 0.62 }); },
  feito: (s) => { arp(s, [4, 7, 11], 0.09, { dur: 0.9, vol: 0.17 }); },
  progresso: (s, v) => { s.tom(nota(grau(7, 74)) * (0.99 + (v - 0.94) * 0.1), 0.12, { tipo: 'sine', vol: 0.07 }); s.tom(nota(grau(9, 74)), 0.16, { tipo: 'sine', vol: 0.05, t: 0.05 }); },
  pacto: (s) => { s.tom(73.4, 1.5, { tipo: 'sawtooth', para: 36.7, vol: 0.3, ataque: 0.02 }); s.tom(110, 0.9, { tipo: 'sine', para: 42, vol: 0.5 }); s.sopro(0.85, { f: 260, para: 4200, vol: 0.3, ataque: 0.55 }); arp(s, [0, 4, 7, 11, 14], 0.07, { dur: 1.5, vol: 0.18, t: 0.3 }); },
  letra: (s, v) => { s.tom(330 * v, 0.03, { tipo: 'triangle', vol: 0.028 }); },
  area: (s) => { s.tom(146.8, 2.2, { tipo: 'sine', vol: 0.24, eco: 0.8 }); s.tom(220, 1.8, { tipo: 'sine', vol: 0.13, t: 0.1, eco: 0.8 }); arp(s, [0, 4, 7], 0.2, { dur: 1.6, vol: 0.11, t: 0.25 }); },
  morte: (s) => { [7, 5, 4, 1, 0].forEach((g, i) => s.tom(nota(grau(g, 50)), 0.95, { tipo: 'triangle', vol: 0.26, t: i * 0.19, eco: 0.6 })); s.tom(73, 2, { tipo: 'sawtooth', para: 36, vol: 0.17 }); },
  vitoria: (s) => { arp(s, [0, 2, 4, 7, 9, 11, 14], 0.1, { dur: 1.4, vol: 0.2 }); },
  pagina: (s, v) => { s.sopro(0.11, { f: 1700 * v, para: 3400, q: 0.8, vol: 0.13, ataque: 0.03 }); }, // folha virando
  compra: (s) => { [0, 4, 7].forEach((g, i) => s.tom(nota(grau(g, 74)), 0.16, { tipo: 'triangle', vol: 0.11, t: i * 0.05 })); s.sopro(0.08, { f: 5200, q: 2, vol: 0.12, t: 0.1 }); },
  troca: (s) => { s.sopro(0.22, { f: 900, para: 3000, vol: 0.18, ataque: 0.06 }); s.tom(520, 0.14, { para: 780, vol: 0.11, t: 0.05 }); },
  evento: (s) => { s.tom(392, 0.9, { tipo: 'sine', vol: 0.17, eco: 0.6 }); s.tom(588, 0.8, { tipo: 'sine', vol: 0.11, t: 0.16, eco: 0.6 }); },
  // chamado de sinos pequenos, duas vezes: nada mais no jogo soa tão agudo
  mensageiro: (s) => { for (const t of [0, 0.34]) [2093, 2637, 3136].forEach((f, i) => { s.tom(f, 0.34, { tipo: 'sine', vol: 0.12, t: t + i * 0.055, eco: 0.7 }); s.tom(f * 2.01, 0.12, { tipo: 'sine', vol: 0.03, t: t + i * 0.055 }); }); },
  fase: (s) => { s.tom(70, 0.8, { tipo: 'sawtooth', para: 120, vol: 0.26, ataque: 0.05 }); s.sopro(0.6, { f: 300, para: 2200, vol: 0.26, ataque: 0.25 }); s.tom(104, 0.4, { tipo: 'sine', para: 38, vol: 0.45, t: 0.5 }); },
  toque: (s, v) => { s.tom(620 * v, 0.06, { tipo: 'sine', vol: 0.12 }); },
  encaixe: (s, v) => { s.sopro(0.05, { f: 2600, q: 3, vol: 0.2 }); s.tom(440 * v, 0.13, { vol: 0.15, para: 660 }); s.tom(1320 * v, 0.3, { tipo: 'sine', vol: 0.08, t: 0.06 }); },
  confirma: (s) => { s.tom(nota(grau(0, 62)), 0.18, { vol: 0.15 }); s.tom(nota(grau(4, 62)), 0.4, { vol: 0.15, t: 0.07, eco: 0.4 }); },
};
export const NOMES_SONS = Object.keys(SONS);
