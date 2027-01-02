// Caixa de diálogo: nome do deus em destaque e a fala. Na run ela surge letra a letra (Fala); no resumo aparece inteira. Nunca prende a tela.
export const MAX_MS = 2000, POR_LETRA = 21;
export const caixaFala = (nome, texto, sub = '', { inteira = false } = {}) => `<div class="fala"><strong class="fala-nome">${nome}${sub ? `<small>${sub}</small>` : ''}</strong>${inteira ? `<blockquote class="fala-texto">${texto}</blockquote>` : textoFala(texto)}</div>`;
// O texto inteiro já ocupa o lugar (a parte não dita fica invisível), então nada salta; leitores de tela recebem a fala completa.
const textoFala = (t) => `<blockquote class="fala-texto" data-fala><span class="sr">${t}</span><span aria-hidden="true" class="dita"></span><span aria-hidden="true" class="resta">${t}</span></blockquote>`;

export class Fala {
  constructor(el, { reduzido = false, aoLetra = () => {} } = {}) {
    this.dita = el.querySelector('.dita'); this.resta = el.querySelector('.resta'); this.txt = this.resta.textContent; this.el = el; this.i = 0; this.feita = false; this.aoLetra = aoLetra;
    this.passo = Math.min(POR_LETRA, MAX_MS / Math.max(1, this.txt.length)); this.t0 = 0; if (reduzido) { this.completar(); return; }
    const quadro = (t) => {
      if (this.feita) return; if (!this.el.isConnected) { this.feita = true; return; } this.t0 ||= t; const n = Math.min(this.txt.length, Math.floor((t - this.t0) / this.passo));
      if (n > this.i) { for (let k = this.i; k < n; k++) if (k % 3 === 0 && /\S/.test(this.txt[k])) { this.aoLetra(); break; } this.i = n; this.dita.textContent = this.txt.slice(0, n); this.resta.textContent = this.txt.slice(n); }
      if (n >= this.txt.length) this.completar(); else requestAnimationFrame(quadro);
    };
    requestAnimationFrame(quadro);
  }
  completar() { if (this.feita) return; this.feita = true; this.dita.textContent = this.txt; this.resta.textContent = ''; this.el.classList.add('pronta'); }
}
