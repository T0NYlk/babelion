// Controles de uma mão: joystick flutuante + flick para dash. Teclado/mouse como reserva no desktop.
// ====================== CALIBRAGEM (mexa aqui) ======================
export const CAL = {
  RAIO_JOYSTICK: 56,        // px CSS: distância do centro até a borda (multiplicado pelo tamanho nas configurações)
  ZONA_MORTA: 0.14,         // fração do raio sem movimento
  VELOCIDADE_CHEIA: 0.85,   // fração do raio em que a velocidade chega a 100%
  FLICK_DISTANCIA: 1.08,    // dash só dispara além desta fração do raio
  FLICK_VELOCIDADE: 0.85,   // px/ms mínimos do gesto para contar como flick
  FLICK_JANELA_MS: 75,      // janela usada para medir a velocidade
  FLICK_REARME_MS: 170,     // tempo mínimo entre dois flicks
  FLICK_REARME_VEL: 0.35,   // px/ms: o dedo precisa desacelerar abaixo disto para rearmar
  ARRASTO_BASE: 1.55,       // além desta fração do raio a base acompanha o dedo
  INICIO_TELA: 0.5,         // toque só vira joystick abaixo desta fração da altura
};
// ====================================================================

// Lógica pura do joystick (testável sem DOM). Tempo em ms, coordenadas em px CSS.
export class Joystick {
  constructor(escala = 1) { this.escala = escala; this.ativo = false; this.x = 0; this.y = 0; this.hist = []; this.soltar(); }
  get raio() { return CAL.RAIO_JOYSTICK * this.escala; }
  iniciar(px, py, t) {
    this.ativo = true; this.bx = this.px = px; this.by = this.py = py;
    this.hist.length = 0; this.hist.push(px, py, t); this.armado = true; this.ultFlick = -1e9; this.x = this.y = 0;
  }
  // Devolve {x,y} normalizado se o gesto disparou dash; senão null.
  mover(px, py, t) {
    if (!this.ativo) return null;
    this.px = px; this.py = py;
    const h = this.hist; h.push(px, py, t);
    while (h.length > 6 && t - h[2] > CAL.FLICK_JANELA_MS) h.splice(0, 3);
    let dx = px - this.bx, dy = py - this.by; const R = this.raio; let d = Math.hypot(dx, dy);
    const dt = Math.max(8, t - h[2]), vx = (px - h[0]) / dt, vy = (py - h[1]) / dt, v = Math.hypot(vx, vy);
    let flick = null;
    if (!this.armado && t - this.ultFlick > CAL.FLICK_REARME_MS && v < CAL.FLICK_REARME_VEL) this.armado = true;
    const paraFora = d > 0 ? (vx * dx + vy * dy) / d : 0;
    if (this.armado && d > R * CAL.FLICK_DISTANCIA && v > CAL.FLICK_VELOCIDADE && paraFora > v * 0.35) {
      flick = { x: vx / v, y: vy / v }; this.armado = false; this.ultFlick = t;
    }
    if (d > R * CAL.ARRASTO_BASE) {
      const k = (d - R * CAL.ARRASTO_BASE) / d; this.bx += dx * k; this.by += dy * k; dx = px - this.bx; dy = py - this.by; d = Math.hypot(dx, dy);
    }
    const f = d / R;
    if (f < CAL.ZONA_MORTA) { this.x = this.y = 0; }
    else { const m = Math.min(1, (f - CAL.ZONA_MORTA) / (CAL.VELOCIDADE_CHEIA - CAL.ZONA_MORTA)); this.x = dx / d * m; this.y = dy / d * m; }
    return flick;
  }
  soltar() { this.ativo = false; this.x = this.y = 0; this.px = this.py = this.bx = this.by = 0; }
}

// Liga o joystick ao DOM. `aoDash(x,y)` recebe a direção normalizada.
export class Controles {
  constructor(elemento, { aoDash, aoPausar } = {}) {
    this.joy = new Joystick(); this.teclas = new Set(); this.aoDash = aoDash; this.ponteiro = null; this.ativo = false;
    this.dir = { x: 0, y: 0 };
    elemento.addEventListener('pointerdown', (e) => {
      if (!this.ativo || this.ponteiro !== null) return;
      if (e.clientY < innerHeight * CAL.INICIO_TELA) return;
      this.ponteiro = e.pointerId; try { elemento.setPointerCapture(e.pointerId); } catch { /* ponteiro sintético */ }
      this.joy.iniciar(e.clientX, e.clientY, e.timeStamp); e.preventDefault();
    });
    elemento.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.ponteiro) return;
      const lote = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      if (!lote.length) lote.push(e);
      for (const p of lote) { const f = this.joy.mover(p.clientX, p.clientY, p.timeStamp); if (f) this.aoDash?.(f.x, f.y); }
      e.preventDefault();
    });
    const fim = (e) => { if (e.pointerId === this.ponteiro) this.soltar(); };
    elemento.addEventListener('pointerup', fim); elemento.addEventListener('pointercancel', fim);
    addEventListener('keydown', (e) => {
      if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      if (e.code === 'Escape') { aoPausar?.(); return; }
      if (!this.ativo) return;
      if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) { const d = this.ler(); if (d.x || d.y) this.aoDash?.(d.x, d.y); else this.aoDash?.(0, 0); } return; }
      if (/^Arrow/.test(e.code)) e.preventDefault();
      this.teclas.add(e.code);
    });
    addEventListener('keyup', (e) => this.teclas.delete(e.code));
    addEventListener('blur', () => { this.teclas.clear(); this.soltar(); });
  }
  ligar(v) { this.ativo = v; if (!v) this.soltar(); }
  soltar() { this.ponteiro = null; this.joy.soltar(); }
  ler() { // vetor de movimento com módulo 0..1
    const t = this.teclas, d = this.dir;
    let x = (t.has('KeyD') || t.has('ArrowRight') ? 1 : 0) - (t.has('KeyA') || t.has('ArrowLeft') ? 1 : 0);
    let y = (t.has('KeyS') || t.has('ArrowDown') ? 1 : 0) - (t.has('KeyW') || t.has('ArrowUp') ? 1 : 0);
    if (x || y) { const m = Math.hypot(x, y); d.x = x / m; d.y = y / m; } else { d.x = this.joy.x; d.y = this.joy.y; }
    return d;
  }
}
