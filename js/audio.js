// Som 100% sintetizado em WebAudio: efeitos curtos com limite por nome e trilha ambiente gerada por agendador.
const A4 = 440, nota = (m) => A4 * 2 ** ((m - 69) / 12);
const MODO = [0, 1, 4, 5, 7, 8, 10]; // frígio dominante sobre ré: antigo e misterioso
const grau = (g, base = 50, modo = MODO) => base + 12 * Math.floor(g / 7) + modo[((g % 7) + 7) % 7];
// Cada área muda a escala, o tom, o passo e o timbre da harpa; a estrutura da trilha é a mesma.
const PADRAO_AREA = { modo: MODO, tom: 0, bpm: 1, harpa: 'triangle', dur: 1, bumbo: [0, 6, 10], aro: [4, 13], dens: 1 };
const AREAS = {
  akan: { modo: [0, 2, 4, 5, 7, 9, 10], tom: 0, bpm: 1.08, harpa: 'triangle', dur: 0.45, bumbo: [0, 3, 6, 10, 12], aro: [2, 5, 8, 11, 14], dens: 1.25 },
  xintoista: { modo: [0, 1, 5, 7, 8, 12, 13], tom: 2, bpm: 0.84, harpa: 'sine', dur: 1.6, bumbo: [0, 11], aro: [14], dens: 0.8 },
  mexica: { modo: [0, 3, 5, 7, 10, 12, 15], tom: -2, bpm: 1.04, harpa: 'square', dur: 0.5, vol: 0.34, bumbo: [0, 4, 6, 8, 12], aro: [3, 11], dens: 0.95 },
  nordica: { modo: [0, 2, 3, 5, 7, 8, 10], tom: -3, bpm: 0.88, harpa: 'triangle', dur: 1.5, bumbo: [0, 8], aro: [12], dens: 0.8 },
  brasileira: { modo: [0, 2, 4, 6, 7, 9, 10], tom: 3, bpm: 1.12, harpa: 'triangle', dur: 0.5, bumbo: [0, 6, 8, 14], aro: [0, 3, 6, 10, 13], dens: 1.15 },
  grega: { modo: [0, 1, 3, 5, 7, 8, 10], tom: 0, bpm: 0.96, harpa: 'triangle', dur: 0.9, bumbo: [0, 7, 10], aro: [4, 12], dens: 1 },
  egipcia: { modo: [0, 1, 4, 5, 7, 8, 11], tom: -1, bpm: 0.94, harpa: 'sawtooth', dur: 0.6, vol: 0.4, bumbo: [0, 2, 8, 10], aro: [4, 6, 12], dens: 1 },
  // zigurate: escala arábica grave e solene; bosque: dórico em roda; vulcão: pentatônica com tambores; inverno: menor harmônica lenta
  mesopotamica: { modo: [0, 1, 4, 5, 7, 8, 10], tom: -4, bpm: 0.9, harpa: 'sawtooth', dur: 1.2, vol: 0.36, bumbo: [0, 5, 8], aro: [3, 11, 14], dens: 0.95 },
  celta: { modo: [0, 2, 3, 5, 7, 9, 10], tom: 2, bpm: 1.06, harpa: 'triangle', dur: 1.25, bumbo: [0, 6, 12], aro: [3, 9, 15], dens: 1.2 },
  polinesia: { modo: [0, 2, 4, 7, 9, 12, 14], tom: -1, bpm: 1.1, harpa: 'sine', dur: 0.55, vol: 1.1, bumbo: [0, 3, 4, 8, 11, 12], aro: [2, 6, 10, 14], dens: 1 },
  eslava: { modo: [0, 2, 3, 5, 7, 8, 11], tom: -2, bpm: 0.86, harpa: 'square', dur: 1.3, vol: 0.3, bumbo: [0, 10], aro: [6, 14], dens: 0.85 },
  hindu: { modo: [0, 1, 4, 6, 7, 9, 11], tom: 1, bpm: 1, harpa: 'sawtooth', dur: 1.1, vol: 0.38, bumbo: [0, 3, 8, 10, 13], aro: [4, 7, 12, 15], dens: 1.15 },
};

// Intervalo mínimo entre repetições (s), para a horda não virar ruído.
const LIMITE = { disparo: 0.07, acerto: 0.06, morteInimigo: 0.085, xp: 0.05, essencia: 0.06, explosao: 0.08, raio: 0.09, singularidade: 0.25, cura: 0.2, telegraph: 0.12, investida: 0.12, dano: 0.1, escudo: 0.15, toque: 0.03, letra: 0.045, progresso: 0.16 };
const ESTADOS = { // bpm, drone, densidade da harpa, bateria, oitava
  titulo: { bpm: 66, drone: 0.5, harpa: 0.42, bat: 0, tenso: 0 },
  andar: { bpm: 92, drone: 0.42, harpa: 0.34, bat: 0.55, tenso: 0 },
  chefe: { bpm: 124, drone: 0.6, harpa: 0.26, bat: 1, tenso: 1 },
  fim: { bpm: 54, drone: 0.5, harpa: 0.3, bat: 0, tenso: 0 },
};

export class Som {
  constructor() { this.ctx = null; this.mudo = false; this.volume = 1; this.estado = 'titulo'; this.ult = {}; this.passo = 0; this.prox = 0; this.timer = 0; this.sobeXp = 0; this.ar = PADRAO_AREA; }

  iniciar() { // só pode ser chamado dentro de um toque
    if (this.ctx) { if (this.ctx.state !== 'running' && !document.hidden) this.ctx.resume().catch(() => {}); return; }
    const C = globalThis.AudioContext || globalThis.webkitAudioContext; if (!C) return;
    try {
      const c = this.ctx = new C({ latencyHint: 'interactive' });
      const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 6; comp.attack.value = 0.004; comp.release.value = 0.18;
      this.mestre = c.createGain(); this.mestre.gain.value = this.mudo ? 0 : 0.85 * this.volume; comp.connect(this.mestre); this.mestre.connect(c.destination);
      this.fx = c.createGain(); this.fx.gain.value = 0.62; this.fx.connect(comp); this.mus = c.createGain(); this.mus.gain.value = 0.46; this.mus.connect(comp);
      // eco barato que dá a sala de pedra
      const d = c.createDelay(1), r = c.createGain(), f = c.createBiquadFilter(); d.delayTime.value = 0.31; r.gain.value = 0.36; f.type = 'lowpass'; f.frequency.value = 1500; this.eco = c.createGain(); this.eco.gain.value = 0.5; this.eco.connect(d); d.connect(f); f.connect(r); r.connect(d); f.connect(this.mus);
      const n = c.createBuffer(1, c.sampleRate, c.sampleRate), b = n.getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1; this.ruido = n;
      this._drone(); this.musica(this.estado); this._ligarRelogio(); c.resume?.().catch(() => {});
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
    try { fn(this, 0.94 + Math.random() * 0.12); } catch { /* som nunca derruba o jogo */ }
  }

  // --- trilha ------------------------------------------------------------------------
  musica(estado) {
    if (!ESTADOS[estado]) return; this.estado = estado; if (!this.ctx) return; const t = this.ctx.currentTime, e = ESTADOS[estado];
    this.gDrone.gain.setTargetAtTime(e.drone * 0.2, t, 0.8); this.fDrone.frequency.setTargetAtTime(e.tenso ? 620 : 300, t, 1); this.gTenso.gain.setTargetAtTime(e.tenso * 0.07, t, 0.6);
  }
  definirArea(id) { this.ar = { ...PADRAO_AREA, ...AREAS[id] }; }
  _drone() {
    const c = this.ctx, g = this.gDrone = c.createGain(), f = this.fDrone = c.createBiquadFilter(); g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 300; f.Q.value = 2; f.connect(g); g.connect(this.mus);
    for (const [n, d, v] of [[38, -5, 0.5], [38, 6, 0.5], [45, 3, 0.26]]) { const o = c.createOscillator(), k = c.createGain(); o.type = 'sawtooth'; o.frequency.value = nota(n); o.detune.value = d; k.gain.value = v; o.connect(k); k.connect(f); o.start(); }
    const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 0.07; lg.gain.value = 110; l.connect(lg); lg.connect(f.frequency); l.start();
    this.gTenso = c.createGain(); this.gTenso.gain.value = 0; this.gTenso.connect(this.mus); const o = c.createOscillator(), tr = c.createGain(), tl = c.createOscillator(), tg = c.createGain(); o.type = 'triangle'; o.frequency.value = nota(63); tr.gain.value = 0.5; tl.frequency.value = 6.2; tg.gain.value = 0.5; tl.connect(tg); tg.connect(tr.gain); o.connect(tr); tr.connect(this.gTenso); o.start(); tl.start();
  }
  _ligarRelogio() { if (this.timer) return; this.prox = this.ctx.currentTime + 0.1; this.timer = setInterval(() => this._agendar(), 60); }
  _agendar() {
    const c = this.ctx; if (!c || c.state !== 'running') return; if (this.prox < c.currentTime - 0.3) this.prox = c.currentTime + 0.05;
    while (this.prox < c.currentTime + 0.22) { if (!this.mudo) this._passo(this.passo, Math.max(0, this.prox - c.currentTime)); this.prox += 60 / (ESTADOS[this.estado].bpm * this._area().bpm) / 4; this.passo = (this.passo + 1) % 256; }
  }
  _area() { return this.estado === 'andar' || this.estado === 'chefe' ? this.ar : PADRAO_AREA; }
  _passo(p, t) { // semicolcheias; frases de 64 passos com contorno fixo e pequenas variações
    const e = ESTADOS[this.estado], A = this._area(), N = (g, b) => nota(grau(g, b, A.modo) + A.tom), m = this.mus, q = p % 16, frase = Math.floor(p / 16) % 8, raiz = [0, 0, 1, 0, 0, 3, 1, 0][frase];
    const acaso = ((p * 7919 + frase * 104729) % 101) / 101;
    if (acaso < e.harpa * A.dens && (q % 2 === 0 || e.tenso)) { const g = raiz + [0, 4, 7, 2, 5, 8, 4, 9][(p * 5 + frase * 3) % 8]; this.tom(N(g, 62), e.tenso ? 0.35 : 1.1 * A.dur, { tipo: A.harpa, vol: (q === 0 ? 0.17 : 0.11) * (A.vol ?? 1), t, saida: m, eco: 0.7 }); }
    if (q === 0 && frase % 2 === 0) this.tom(N(raiz, 38), 1.8, { tipo: 'sine', vol: 0.34, t, saida: m, ataque: 0.03 });
    if (e.tenso && q % 2 === 0) this.tom(N(raiz + [0, 0, 1, 0, 4, 0, 1, 3][q / 2], 38), 0.17, { tipo: 'sawtooth', vol: 0.085, t, saida: m });
    if (e.bat) {
      const bumbo = e.tenso ? [0, 3, 6, 8, 11, 14] : A.bumbo, aro = e.tenso ? [4, 12, 15] : A.aro;
      if (bumbo.includes(q)) this.tom(q ? 92 : 112, 0.3, { tipo: 'sine', para: 42, vol: (q ? 0.34 : 0.5) * e.bat, t, saida: m });
      if (aro.includes(q)) { this.tom(310, 0.07, { tipo: 'triangle', para: 210, vol: 0.14 * e.bat, t, saida: m }); this.sopro(0.06, { f: 2400, q: 1.5, vol: 0.09 * e.bat, t, saida: m }); }
      if (q % 4 === 2) this.sopro(0.04, { f: 7000, tipo: 'highpass', vol: 0.045 * e.bat, t, saida: m });
    }
  }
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
