// Páginas horizontais com snap: o único gesto lateral da interface. Aninhável.
// Na horizontal o dedo arrasta a página; na vertical o navegador rola o conteúdo (touch-action: pan-y); toque parado continua toque.
export const DUR_MIN = 200, DUR_MAX = 280;
const FOLGA = 9, VEL = 0.32, PARTE = 0.34, JANELA = 90; // px para decidir o eixo; px/ms de um peteleco; fração da página; ms medidos

// --- Decisões puras (testes/pager.test.mjs) ---------------------------------------
// '' = ainda não dá para saber; 'x' = trocar de página; 'y' = rolar. Empate fica com a rolagem, que é o gesto mais comum.
export function decidirEixo(dx, dy, folga = FOLGA) {
  const ax = Math.abs(dx), ay = Math.abs(dy); if (Math.max(ax, ay) < folga) return ''; return ax > ay * 1.15 ? 'x' : 'y';
}
// Dá para andar nessa direção? dx > 0 puxa para a direita, ou seja, volta uma página.
export const podeIr = (dx, indice, total) => (dx > 0 ? indice > 0 : dx < 0 ? indice < total - 1 : false);
// Quem fica com o gesto. `cadeia` = pagers de dentro para fora: [{indice, total}]. Na ponta passa adiante; se ninguém puder, o de fora só resiste.
export function quemAssume(cadeia, dx) { const k = cadeia.findIndex((p) => podeIr(dx, p.indice, p.total)); return k < 0 ? cadeia.length - 1 : k; }
// Deslocamento na tela: além da ponta o arrasto pesa.
export const resistir = (dx, indice, total) => (podeIr(dx, indice, total) ? dx : dx * 0.26);
// Página final ao soltar. v em px/ms. `varios` deixa um peteleco atravessar mais de uma (carrossel).
export function decidirFim({ dx, v, passo, indice, total, varios = false }) {
  const lim = (i) => Math.max(0, Math.min(total - 1, i)); if (!(passo > 0)) return lim(indice);
  if (varios) { const k = Math.round(-(dx + v * 170) / passo); return lim(indice + (k || (Math.abs(v) > VEL ? -Math.sign(v) : 0))); }
  if (Math.abs(v) > VEL) return v * dx > 0 ? lim(indice - Math.sign(dx)) : indice; // peteleco de volta = desistência
  return Math.abs(dx) > passo * PARTE ? lim(indice - Math.sign(dx)) : indice;
}
export const duracao = (resta, passo) => Math.round(DUR_MIN + (DUR_MAX - DUR_MIN) * Math.min(1, Math.abs(resta) / (passo || 1)));
// Velocidade dos últimos instantes. hist = [x, t, x, t, ...]
export function velocidade(hist, agora) {
  let i = hist.length - 2; while (i >= 2 && agora - hist[i - 1] <= JANELA) i -= 2; const n = hist.length - 2;
  if (n < 2 || agora - hist[n + 1] > JANELA) return 0; return (hist[n] - hist[i]) / Math.max(8, hist[n + 1] - hist[i + 1]);
}

// --- Gesto horizontal sobre um elemento qualquer ------------------------------------
// aoPuxar(dx) a cada movimento, aoSoltar(dx, v) no fim (cancelado = true se o sistema tomou o toque). `aceita(dx)` decide se este elemento fica com o gesto.
const PROIBIDO = 'input,textarea,select,[data-sem-deslize]';
export function ligarGesto(el, { aceita = () => true, aoPegar = () => {}, aoPuxar = () => {}, aoSoltar = () => {} }) {
  let p = null, engolirAte = 0; const ops = { passive: true };
  const baixo = (e) => { engolirAte = 0; if (!e.isPrimary || (e.pointerType === 'mouse' && e.button) || e.target.closest?.(PROIBIDO)) { p = null; return; } p = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: 0, eixo: '', hist: [e.clientX, e.timeStamp] }; };
  const move = (e) => {
    if (!p || e.pointerId !== p.id || p.eixo === 'y' || e.tomado) { if (p && e.tomado) p = null; return; }
    if (!p.eixo) {
      const dx = e.clientX - p.x, eixo = decidirEixo(dx, e.clientY - p.y); if (!eixo) return;
      if (eixo === 'x' && !aceita(dx)) { p = null; return; } // o de fora recebe este mesmo evento em seguida
      p.eixo = eixo; if (eixo === 'y') return;
      p.x0 = p.x + Math.sign(dx) * FOLGA; try { el.setPointerCapture(e.pointerId); } catch { /* ponteiro sintético */ } aoPegar(dx);
    }
    e.tomado = true; p.hist.push(e.clientX, e.timeStamp); if (p.hist.length > 24) p.hist.splice(0, 2); aoPuxar(e.clientX - p.x0);
  };
  const fim = (e) => {
    if (!p || e.pointerId !== p.id) return; const q = p; p = null; if (q.eixo !== 'x') return;
    const cancelado = e.type !== 'pointerup'; engolirAte = performance.now() + 120; aoSoltar(cancelado ? 0 : e.clientX - q.x0, cancelado ? 0 : velocidade(q.hist, e.timeStamp), cancelado);
  };
  const clique = (e) => { if (e.isTrusted && performance.now() < engolirAte) { e.stopPropagation(); e.preventDefault(); } engolirAte = 0; }; // soltar em cima de um botão não o aciona
  const L = [['pointerdown', baixo, ops], ['pointermove', move, ops], ['pointerup', fim, ops], ['pointercancel', fim, ops], ['click', clique, true]]; for (const [n, f, o] of L) el.addEventListener(n, f, o);
  return () => { p = null; for (const [n, f, o] of L) el.removeEventListener(n, f, o); };
}

// --- O componente ---------------------------------------------------------------------
const semMovimento = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
let seq = 0;
export class Pager {
  // raiz: <div class="pager" data-pager>[abas ou pontos]<div class="pg-trilho"><section class="pg-pagina">…
  // indicador: elemento fora da raiz com botões [data-pg]; se faltar, procura [data-pg-abas] dentro dela.
  constructor(raiz, { pagina = 0, aoMudar = () => {}, aoMontar = null, aoAssentar = () => {}, reduzido = false, indicador = null, varios = false } = {}) {
    Object.assign(this, { raiz, aoMudar, aoMontar, aoAssentar, varios, n: ++seq, vivo: true, T: 0, pos: 0 });
    this._red = reduzido; this.trilho = raiz.querySelector('.pg-trilho'); const meu = (s) => [...raiz.querySelectorAll(s)].find((e) => e.closest('[data-pager]') === raiz) || null;
    this.abas = indicador || meu('[data-pg-abas]'); this.pontos = meu('[data-pg-pontos]'); this.montadas = new Set();
    raiz.dataset.pager = ''; raiz.pager = this; this.atualizar(pagina);
    this.soltar = ligarGesto(raiz, {
      aceita: (dx) => quemAssume(this._cadeia(), dx) === 0,
      aoPegar: () => { this._parar(); this.raiz.classList.add('pg-arrasta'); this._chegarPerto(true); },
      aoPuxar: (dx) => { if (!this.reduzido) this._por(this._alvo(this.indice) + resistir(dx, this.indice, this.total)); },
      aoSoltar: (dx, v) => { this.raiz.classList.remove('pg-arrasta'); this._mudar(decidirFim({ dx, v, passo: this.passo, indice: this.indice, total: this.total, varios: this.varios }), false); },
    });
    this._clique = (e) => { const b = e.target.closest('[data-pg]'); if (b && this.abas.contains(b)) this.ir(+b.dataset.pg); }; this.abas?.addEventListener('click', this._clique);
    this._tecla = (e) => { if (this.tecla(e)) { e.stopPropagation(); e.preventDefault(); } }; raiz.addEventListener('keydown', this._tecla); if (indicador) indicador.addEventListener('keydown', this._tecla);
    this._ro = globalThis.ResizeObserver ? new ResizeObserver(() => { if (this.vivo && !this.raiz.classList.contains('pg-arrasta')) { this._parar(); this._por(this._alvo(this.indice)); } }) : null; this._ro?.observe(raiz);
  }
  get reduzido() { return typeof this._red === 'function' ? !!this._red() : !!this._red || semMovimento(); }
  get total() { return this.paginas.length; }
  get passo() { const [a, b] = this.paginas; return a ? (b ? b.offsetLeft - a.offsetLeft : a.offsetWidth) : 0; }
  _alvo(i) { const p = this.paginas[i]; return p ? (this.raiz.clientWidth - p.offsetWidth) / 2 - p.offsetLeft : 0; }
  _cadeia() { const c = []; for (let e = this.raiz; e; e = e.parentElement?.closest('[data-pager]')) if (e.pager?.vivo) c.push(e.pager); return c; } // deste para fora

  // Relê as páginas do DOM (depois de filtrar ou trocar o conteúdo).
  atualizar(i = this.indice) {
    this.paginas = [...this.trilho.children].filter((e) => e.classList.contains('pg-pagina')); this.indice = Math.max(0, Math.min(this.total - 1, i || 0));
    if (this.pontos) { this.pontos.setAttribute('aria-hidden', 'true'); this.pontos.innerHTML = '<i></i>'.repeat(this.total); }
    const A = this._botoes(); this.abas?.setAttribute('role', 'tablist');
    this.paginas.forEach((p, k) => { p.id ||= `pg-${this.n}-${k}`; if (A[k]) { A[k].id ||= `pg-${this.n}-a${k}`; A[k].setAttribute('role', 'tab'); A[k].setAttribute('aria-controls', p.id); p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', A[k].id); } else if (!this.varios) { p.setAttribute('role', 'group'); p.setAttribute('aria-roledescription', 'página'); if (!p.hasAttribute('aria-label')) p.setAttribute('aria-label', `${k + 1} de ${this.total}`); } });
    this._parar(); this._marcar(); this._por(this._alvo(this.indice)); this._chegarPerto(); this._longe(this.indice, this.indice);
  }
  _botoes() { return this.abas ? [...this.abas.querySelectorAll('[data-pg]')] : []; }
  ir(i, { direto = false } = {}) { this._mudar(Math.max(0, Math.min(this.total - 1, i)), direto); }
  // Setas: devolve true se tratou. Na ponta deixa a tecla subir para o pager de fora.
  tecla(e) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || /INPUT|TEXTAREA|SELECT/.test(e.target?.tagName)) return false; const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d || !podeIr(-d, this.indice, this.total)) return false; const naAba = this.abas?.contains(document.activeElement); this.ir(this.indice + d); if (naAba) this._botoes()[this.indice]?.focus({ preventScroll: true }); return true;
  }
  destruir() { this.vivo = false; this._parar(); this.soltar(); this._ro?.disconnect(); this.abas?.removeEventListener('click', this._clique); this.abas?.removeEventListener('keydown', this._tecla); this.raiz.removeEventListener('keydown', this._tecla); delete this.raiz.pager; }

  _mudar(i, direto) {
    const antes = this.indice, mudou = i !== antes, alvo = this._alvo(i), resta = alvo - this.pos; this.indice = i; this._longe(Math.min(antes, i), Math.max(antes, i)); this._montar(i);
    if (mudou) this._marcar();
    if (direto || this.reduzido || Math.abs(resta) < 1) { this._parar(); this._por(alvo); this._fim(); }
    else {
      const d = duracao(resta, this.passo); this._parar(); this.pos = alvo; for (const e of this._moveis()) e.style.transition = `transform ${d}ms cubic-bezier(.2,.75,.25,1)`; void this.trilho.offsetWidth; this._pintar(); // sai de onde o dedo largou
      this.T = setTimeout(() => this._fim(), d + 20);
    }
    if (mudou) this.aoMudar(i);
  }
  _moveis() { return this.fio ? [this.trilho, this.fio] : [this.trilho]; }
  _parar() { // congela a transição onde ela estiver: agarrar no meio do caminho não pula
    clearTimeout(this.T); this.T = 0; if (!this.trilho.style.transition) return; const m = getComputedStyle(this.trilho).transform; for (const e of this._moveis()) e.style.transition = ''; if (m && m !== 'none') this._por(new DOMMatrixReadOnly(m).m41);
  }
  _fim() { this.T = 0; if (!this.vivo) return; for (const e of this._moveis()) e.style.transition = ''; this._longe(this.indice, this.indice); this._chegarPerto(); this.aoAssentar(this.indice); }
  _por(x) { this.pos = x; this._pintar(); }
  _pintar() {
    this.trilho.style.transform = `translate3d(${this.pos.toFixed(2)}px,0,0)`;
    if (this.fio) { const p = this.passo; this.fio.style.transform = `translateX(${(p ? Math.max(0, Math.min(this.total - 1, (this._alvo(0) - this.pos) / p)) : this.indice) * 100}%)`; } // sublinhado das abas acompanha o dedo
  }
  _marcar() {
    const i = this.indice, B = this._botoes(); this.fio = this.abas?.querySelector('.pg-fio') || null; if (this.fio) this.fio.style.width = 100 / this.total + '%';
    B.forEach((b) => { const s = +b.dataset.pg === i; b.setAttribute('aria-selected', s); b.tabIndex = s ? 0 : -1; if (s && this.abas.scrollWidth > this.abas.clientWidth + 2) this.abas.scrollTo({ left: b.offsetLeft - (this.abas.clientWidth - b.offsetWidth) / 2, behavior: this.reduzido ? 'instant' : 'smooth' }); });
    if (this.pontos) [...this.pontos.children].forEach((e, k) => e.classList.toggle('at', k === i));
    this.paginas.forEach((p, k) => { p.classList.toggle('at', k === i); if (!this.varios) p.inert = k !== i; });
  }
  _longe(a, b) { if (!this.varios) this.paginas.forEach((p, k) => p.classList.toggle('pg-longe', k < a - 1 || k > b + 1)); } // páginas distantes não são pintadas
  _montar(i) { const p = this.paginas[i]; if (!p || this.montadas.has(p) || !('preguica' in p.dataset)) return; this.montadas.add(p); delete p.dataset.preguica; this.aoMontar?.(i, p); }
  _chegarPerto(ja = false) { // a página atual na hora; as vizinhas quando sobrar tempo, ou assim que o dedo puxar
    this._montar(this.indice); const viz = () => { if (this.vivo) { this._montar(this.indice + 1); this._montar(this.indice - 1); } }; if (ja) viz(); else if (globalThis.requestIdleCallback) requestIdleCallback(viz, { timeout: 400 }); else setTimeout(viz, 150);
  }
}
