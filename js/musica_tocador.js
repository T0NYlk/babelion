// Tocador: fabrica os instrumentos no Worker, agenda a partitura com antecipação e costura as trocas de cena no tempo forte.
import { AREAS, compasso, andamento, virada, preludio, PRELUDIO, MOTIVOS, instrumentosDe } from './musica_partitura.js';
import { INSTRUMENTOS, fabricar, sala } from './musica_instrumentos.js';

const ANTECIPA = 0.32, VOZES = 40, AREA0 = 'grega';
// Mesa de som: [volume, posição no estéreo, quanto vai para a sala de pedra].
const MESA = { solo: [0.6, 0.1, 0.3], motivo: [0.62, -0.05, 0.6], canto: [0.5, -0.12, 0.45], contra: [0.34, 0.3, 0.45], acomp: [0.66, -0.34, 0.24], coro: [0.2, 0, 0.7], arco: [0.52, 0.24, 0.24], baixo: [0.36, 0, 0.06], drone: [0.32, 0, 0.25], grave: [0.5, 0, 0.16], medio: [0.62, 0.26, 0.2], agudo: [0.36, -0.4, 0.14], metal: [0.48, 0.42, 0.24], sino: [0.42, 0.08, 0.8] };
// Acerto fino medido em LUFS (as áreas saem iguais; menu e chefe 1 dB acima), para nenhuma cena saltar de volume.
const GANHO = { titulo: 2.1, andar: 1, chefe: 1.06, fim: 1.9 }, GANHO_AREA = { akan: 1.15, xintoista: 1.22, mexica: 0.91, nordica: 1.06, brasileira: 0.98, grega: 1.23, egipcia: 0.95, hindu: 0.70, mesopotamica: 1.16, celta: 0.86, polinesia: 1.01, eslava: 0.92 };
// O que precisa estar pronto para a cena entrar; o resto chega tocando.
const ESSENCIAL = { titulo: 3, fim: 2, andar: 99, chefe: 99 };

// Notas prontas em AudioBuffer. Guarda o que as últimas cenas usam e solta o resto.
export class Banco {
  constructor(ctx, sincrono = false) { this.ctx = ctx; this.sons = new Map(); this.fila = []; this.pediu = new Set(); this.uso = new Map(); this.vez = 0; this.sinc = sincrono; this.op = null; this.emCurso = 0; this.aoSala = null; }
  _operario() {
    if (this.op !== null || this.sinc) return; this.op = false;
    try { const w = new Worker(new URL('./musica_oficina.js', import.meta.url), { type: 'module' }); w.onmessage = ({ data }) => { this.emCurso = 0; this._guardar(data); this._andar(); }; w.onerror = (e) => { e.preventDefault?.(); w.terminate(); this.op = false; if (this.emCurso) { this.fila.unshift(this.emCurso); this.emCurso = 0; } this._andar(); }; this.op = w; } catch { /* sem Worker: fabrica aqui, uma nota por vez */ }
  }
  pedir(ids) { this.vez++; for (const id of ids) { this.uso.set(id, this.vez); for (const m of id === 'sala' ? [0] : INSTRUMENTOS[id].notas) { const k = id + m; if (!this.pediu.has(k)) { this.pediu.add(k); this.fila.push([id, m]); } } } this._operario(); this._andar(); }
  // Pedido novo passa na frente do que foi adiantado.
  urgente(ids) { this.pedir(ids); const s = new Set(ids); this.fila.sort((a, b) => s.has(b[0]) - s.has(a[0]) || (s.has(a[0]) ? ids.indexOf(a[0]) - ids.indexOf(b[0]) : 0)); }
  _andar() {
    if (this.emCurso || !this.fila.length) return; if (this.sinc) { while (this.fila.length) this._fazer(this.fila.shift()); return; }
    const p = this.emCurso = this.fila.shift(); if (this.op) this.op.postMessage({ id: p[0], m: p[1], sr: this.ctx.sampleRate }); else setTimeout(() => { this.emCurso = 0; this._fazer(p); this._andar(); }, 30);
  }
  _fazer([id, m]) { this._guardar(id === 'sala' ? { id, m, sala: sala(this.ctx.sampleRate) } : { id, m, ...fabricar(id, m) }); }
  _guardar(r) {
    if (r.sala) { const b = this.ctx.createBuffer(2, r.sala[0].length, this.ctx.sampleRate); r.sala.forEach((y, c) => b.copyToChannel(y, c)); this.aoSala?.(b); return; }
    const b = this.ctx.createBuffer(1, r.dados.length, r.sr); b.copyToChannel(r.dados, 0); let l = this.sons.get(r.id); if (!l) this.sons.set(r.id, l = []); l.push({ m: r.m, b, laco: r.laco });
  }
  pronto(ids) { return ids.every((id) => (this.sons.get(id)?.length || 0) >= INSTRUMENTOS[id].notas.length); }
  achar(id, m) { const l = this.sons.get(id); if (!l) return null; if (INSTRUMENTOS[id].notas.length === 1) return l[0]; let r = null, d = 99; for (const s of l) { const q = Math.abs(s.m - m); if (q < d) { d = q; r = s; } } return d > 7 ? null : r; }
  soltar(guardar = 34) { if (this.sons.size <= guardar) return; const velhos = [...this.sons.keys()].sort((a, b) => this.uso.get(a) - this.uso.get(b)); for (const id of velhos.slice(0, this.sons.size - guardar)) if (this.uso.get(id) < this.vez - 2 && !this.fila.some((f) => f[0] === id)) { this.sons.delete(id); for (const m of INSTRUMENTOS[id].notas) this.pediu.delete(id + m); } }
}

export class Tocador {
  constructor(ctx, saida, { sincrono = false } = {}) {
    this.ctx = ctx; this.saida = saida; this.banco = new Banco(ctx, sincrono); this.cenas = []; this.cena = null; this.pede = null; this.area = ''; this.andar = 1; this.fase = 1; this.pacto = ''; this.novoPacto = false; this.fim = new Float64Array(64); this.nv = 0; this.tocadas = 0; this.posicao = {}; this.calada = false; this.picoVozes = 0;
    const c = ctx; this.sala = c.createConvolver(); this.env = c.createGain(); this.volta = c.createGain(); this.volta.gain.value = 1.5; this.env.connect(this.sala); this.sala.connect(this.volta); this.volta.connect(saida);
    this.banco.aoSala = (b) => { this.sala.buffer = b; }; this.banco.pedir(['sala']);
  }
  _kit(p = {}) { return instrumentosDe({ estado: this.estado, area: this.area || AREA0, pacto: this.pacto, ...p }); }

  // --- pedidos do jogo ---------------------------------------------------------------
  tocar(estado, agora) {
    if (estado === (this.pede?.estado ?? this.cena?.estado) && !this.novoPacto) return; this.estado = estado; if (estado !== 'chefe') this.fase = 1;
    const kit = this._kit(); this.banco.urgente(kit); this.pede = { estado, kit: kit.slice(0, ESSENCIAL[estado]), t: agora, pacto: this.novoPacto ? this.pacto : '' }; this.novoPacto = false;
    if (estado === 'titulo') this.banco.pedir(instrumentosDe({ estado: 'andar', area: this.area || AREA0 })); // adianta o combate enquanto o menu toca
  }
  definirPacto(id) { if (!MOTIVOS[id]) return; this.pacto = id; this.novoPacto = true; this.banco.urgente([MOTIVOS[id].ins, ...MOTIVOS[id].mais.map((x) => x[1])]); }
  definirArea(id) { if (!AREAS[id] || id === this.area) return; this.area = id; if (this.estado === 'andar' || this.estado === 'chefe') { const kit = this._kit(); this.banco.urgente(kit); if (this.pede) this.pede.kit = kit; } }
  definirTensao({ andar, fase, furia } = {}, agora = 0) {
    if (andar) this.andar = andar; const f = furia ? 3 : Math.min(3, fase || 1); if (f === this.fase) return; const sobe = f > this.fase; this.fase = f; const c = this.cena;
    if (!sobe || c?.estado !== 'chefe' || this.pede) return;
    // virada no próximo tempo forte: o que faltava do compasso cai, o rufar entra e a fase nova começa numa seção própria
    const t = this._forte(c, agora); this._cortar(c, t); c.bpm = andamento({ estado: 'chefe', fase: f }); const s = 60 / c.bpm; for (const e of virada(f)) c.fila.push({ ...e, T: t + e.t * s, D: e.d * s }); c.prox = t + 4 * s; c.ini = t; c.c = (Math.floor(c.c / 32) + 1) * 32 + (f === 3 ? 16 : 0); this.viradas = (this.viradas || 0) + 1; this.ultimaVirada = t;
  }

  // --- relógio -----------------------------------------------------------------------
  // Próximo tempo forte (1 ou 3) que ainda não foi entregue ao WebAudio.
  _forte(c, agora) { const meio = 120 / c.bpm; let t = c.prox; const min = agora + ANTECIPA + 0.02; while (t < min) t += meio; while (t - meio >= min && t - meio >= c.ini) t -= meio; return t; }
  _cortar(c, t) { c.fila = c.fila.filter((e) => e.T < t - 0.02); }
  _abrir(p, t) {
    const c = this.ctx, g = c.createGain(), e = c.createGain(), v = GANHO[p.estado], n = { estado: p.estado, area: this.area || AREA0, g, e, fila: [], ini: t, prox: t, c: 0, antes: 0, pacto: p.pacto, canais: {}, fim: 0, bpm: 90 };
    if (p.estado === 'andar') { n.c = p.pacto ? 0 : this.posicao.andar || 0; n.antes = p.pacto ? PRELUDIO : 0; }
    g.gain.setValueAtTime(0, 0); e.gain.setValueAtTime(0, 0); g.gain.setValueAtTime(0, t); e.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.03); e.gain.linearRampToValueAtTime(v, t + 0.03); g.connect(this.saida); e.connect(this.env);
    for (const [k, [vol, pan, sala]] of Object.entries(MESA)) { const a = c.createGain(), s = c.createGain(); a.gain.value = vol; s.gain.value = sala; a.connect(s); s.connect(e); if (c.createStereoPanner && pan) { const q = c.createStereoPanner(); q.pan.value = pan; a.connect(q); q.connect(g); } else a.connect(g); n.canais[k] = a; }
    this._timbrar(n, t); this.cenas.push(n); this.cena = n;
  }
  _timbrar(n, t) { const a = GANHO_AREA[n.area] ?? 1, v = n.estado === 'andar' ? a : n.estado === 'chefe' ? Math.sqrt(a) : 1; if (n.va === v) return; for (const g of [n.g, n.e]) g.gain.setTargetAtTime(GANHO[n.estado] * v, Math.max(t, n.ini + 0.05), 0.1); n.va = v; }
  _fechar(n, t) { this._cortar(n, t); n.fim = t; for (const g of [n.g, n.e]) g.gain.setTargetAtTime(0, t, 0.38); if (n.estado === 'andar') this.posicao.andar = (Math.ceil(n.c / 8) % 12) * 8; }

  // Chamado a cada poucos ms: entrega só o que toca até agora + ANTECIPA.
  agendar(agora, horizonte = ANTECIPA) {
    const ate = agora + horizonte, p = this.pede;
    if (p && (this.banco.pronto(p.kit) || agora - p.t > 3.5)) { const v = this.cena, t = v ? this._forte(v, agora) : agora + 0.12; if (v) this._fechar(v, t); this.pede = null; this._abrir(p, t); this.banco.soltar(); }
    for (let i = this.cenas.length - 1; i >= 0; i--) {
      const n = this.cenas[i]; if (n.fim && agora > n.fim + 2.5) { n.g.disconnect(); n.e.disconnect(); this.cenas.splice(i, 1); continue; }
      while (!n.fim && n.prox < ate + 0.1) this._compor(n, agora);
      let k = 0; n.fila.sort((a, b) => a.T - b.T); while (k < n.fila.length && n.fila[k].T < ate) { const e = n.fila[k++]; if (e.T >= agora - 0.03 && !this.calada) this._nota(n, e, Math.max(e.T, agora)); } if (k) n.fila.splice(0, k); // nota vencida (aba travou) é descartada, nunca empilhada
    }
  }
  _compor(n, agora) {
    const ids = { estado: n.estado, area: n.area }; if (n.area !== this.area && this.area && (n.estado === 'andar' || n.estado === 'chefe') && this.banco.pronto(instrumentosDe({ estado: n.estado, area: this.area }))) { n.area = ids.area = this.area; this._timbrar(n, n.prox); }
    n.bpm = andamento({ ...ids, andar: this.andar, fase: this.fase }); const s = 60 / n.bpm; n.ini = n.prox;
    if (n.prox + 4 * s > agora - 0.03) { const E = n.antes ? preludio(PRELUDIO - n.antes, n.pacto) : compasso({ ...ids, c: n.c, andar: this.andar, fase: this.fase, pacto: this.pacto }); for (const e of E) { e.T = n.prox + e.t * s; e.D = e.d * s; n.fila.push(e); } }
    if (n.antes) n.antes--; else n.c++; n.prox += 4 * s;
  }
  _nota(n, e, t) {
    const o = INSTRUMENTOS[e.ins], s = this.banco.achar(e.ins, e.m), canal = n.canais[e.ca]; if (!s || !canal) return; const c = this.ctx, dur = o.laco ? e.D : Math.min(e.D + o.anel, s.b.duration), F = this.fim;
    let vivas = 0, livre = -1; for (let i = 0; i < F.length; i++) if (F[i] > t) vivas++; else livre = i; if (vivas >= VOZES - (e.p > 1 ? 8 : e.p ? 3 : 0) || livre < 0) return; const so = Math.min(o.so, o.laco ? 9 : Math.max(0.02, dur * 0.5)), fim = t + (o.laco ? dur + so : dur); F[livre] = fim; this.picoVozes = Math.max(this.picoVozes, vivas + 1); this.tocadas++;
    const b = c.createBufferSource(), g = c.createGain(), r = 2 ** ((o.notas.length === 1 ? e.m : e.m - s.m) / 12), v = e.v; b.buffer = s.b; if (s.laco) { b.loop = true; b.loopStart = s.laco[0]; b.loopEnd = s.laco[1]; }
    if (e.de) { b.playbackRate.setValueAtTime(r * 2 ** (e.de / 12), t); b.playbackRate.setValueAtTime(r * 2 ** (e.de / 12), t + 0.03); b.playbackRate.exponentialRampToValueAtTime(r, t + 0.03 + (o.legato || 0.1)); } else b.playbackRate.value = r;
    const at = Math.min(o.at, dur * 0.6); if (at) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + at); } else g.gain.setValueAtTime(v, t);
    const cai = o.laco ? t + Math.max(at, dur) : t + dur - so; g.gain.setValueAtTime(v, Math.max(t + at, cai)); g.gain.linearRampToValueAtTime(0, Math.max(t + at, cai) + so); b.connect(g); g.connect(canal); b.start(t); b.stop(Math.max(t + at, cai) + so + 0.01);
  }
}
