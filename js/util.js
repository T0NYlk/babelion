// Utilidades puras: matemática, RNG com semente, pool sem alocação e grade espacial.
export const TAU = Math.PI * 2;
export const limitar = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist2 = (ax, ay, bx, by) => (ax - bx) * (ax - bx) + (ay - by) * (ay - by);

export function criarRng(semente = (Math.random() * 2 ** 32) >>> 0) {
  let s = semente >>> 0;
  const f = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.entre = (a, b) => a + (b - a) * f();
  f.int = (a, b) => Math.floor(a + (b - a + 1) * f());
  f.item = (arr) => arr[Math.floor(f() * arr.length)];
  return f;
}

// Pool denso: itens vivos ficam em itens[0..n). Remover = marcar vivo=false; compactar() roda 1x por quadro.
// Assim é seguro matar/criar entidades enquanto outra parte do código itera.
export class Pool {
  constructor(max, fabrica) {
    this.max = max; this.n = 0; this.itens = new Array(max);
    for (let i = 0; i < max; i++) { const o = fabrica(); o.vivo = false; this.itens[i] = o; }
  }
  criar() { // devolve objeto reciclado (campos sujos! preencha tudo) ou null se lotado
    if (this.n >= this.max) return null;
    const o = this.itens[this.n++]; o.vivo = true; return o;
  }
  compactar() {
    const a = this.itens; let i = 0;
    while (i < this.n) {
      if (a[i].vivo) { i++; continue; }
      this.n--; const t = a[i]; a[i] = a[this.n]; a[this.n] = t;
    }
  }
  limpar() { for (let i = 0; i < this.n; i++) this.itens[i].vivo = false; this.n = 0; }
}

// Grade espacial para consultas de vizinhança (listas encadeadas em arrays tipados).
export class Grade {
  constructor(w, h, max, cel = 64) {
    this.cel = cel; this.cols = Math.ceil(w / cel) + 2; this.lins = Math.ceil(h / cel) + 2;
    this.cab = new Int32Array(this.cols * this.lins); this.prox = new Int32Array(max); this.pool = null;
  }
  _c(v, n) { const c = Math.floor(v / this.cel) + 1; return c < 0 ? 0 : c >= n ? n - 1 : c; }
  montar(pool) {
    this.pool = pool; this.cab.fill(-1);
    for (let i = 0; i < pool.n; i++) {
      const e = pool.itens[i]; if (!e.vivo) continue;
      const k = this._c(e.y, this.lins) * this.cols + this._c(e.x, this.cols);
      this.prox[i] = this.cab[k]; this.cab[k] = i;
    }
  }
  // Preenche `saida` (array reutilizado pelo chamador) com entidades vivas que tocam o círculo.
  consultar(x, y, r, saida) {
    saida.length = 0; if (!this.pool) return saida;
    const m = r + 60, c0 = this._c(x - m, this.cols), c1 = this._c(x + m, this.cols);
    const l0 = this._c(y - m, this.lins), l1 = this._c(y + m, this.lins);
    for (let l = l0; l <= l1; l++) for (let c = c0; c <= c1; c++) {
      for (let i = this.cab[l * this.cols + c]; i >= 0; i = this.prox[i]) {
        const e = this.pool.itens[i]; if (!e.vivo) continue;
        const rr = r + e.r, dx = e.x - x, dy = e.y - y;
        if (dx * dx + dy * dy <= rr * rr) saida.push(e);
      }
    }
    return saida;
  }
}

export function formatarTempo(s) {
  s = Math.floor(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
