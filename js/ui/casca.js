// Casca do menu: Início, Loja, Códex, Feitos e Ajustes num pager só, com a barra de baixo sincronizada.
import { Pager } from './pager.js';
import { pintarMinis } from '../arte/retrato.js';
import { montarInicio } from './inicio.js';
import { loja, ligarPrevias } from './loja.js';
import { feitos } from './feitos.js';
import { ajustes } from './ajustes.js';
import { temOuro } from './telas.js';
import { IC } from './icones.js';

export const ABAS = [['titulo', 'Início', IC.torre], ['loja', 'Loja', IC.loja], ['codex', 'Códex', IC.codex], ['estatisticas', 'Feitos', IC.feitos], ['config', 'Ajustes', IC.ajustes]];
const indice = (nome) => Math.max(0, ABAS.findIndex((a) => a[0] === nome));

export class Casca {
  constructor(caixa, app, { pagina = 'titulo', aoMudar = () => {}, aoLigarAjustes = () => {}, reduzido = () => false, som = () => {} }) {
    Object.assign(this, { app, aoLigarAjustes, reduzido, som }); this.partes = []; this.velhas = new Set(); this.vivo = true;
    caixa.innerHTML = `<section class="tela casca"><div class="pager cs-pager" data-pager><div class="pg-trilho">${ABAS.map(([id]) => `<section class="pg-pagina cs-${id}" data-preguica></section>`).join('')}</div></div><nav class="cs-barra" aria-label="Menu">${ABAS.map(([, nome, ic], i) => `<button data-pg="${i}">${ic}<span>${nome}</span></button>`).join('')}</nav></section>`;
    this.pager = new Pager(caixa.querySelector('.cs-pager'), { pagina: indice(pagina), indicador: caixa.querySelector('.cs-barra'), reduzido, aoMontar: (i, el) => this.montar(i, el), aoMudar: (i) => { som('pagina'); this.refrescar(i); aoMudar(ABAS[i][0]); } });
  }
  get pagina() { return this.pager.paginas[this.pager.indice]; }
  ir(nome) { this.pager.ir(indice(nome)); }
  montar(i, el) {
    const { app, reduzido, som } = this, nome = ABAS[i][0];
    if (nome === 'titulo') { this.partes[i] = montarInicio(el, app, { reduzido }); return; }
    if (nome === 'codex') {
      const p = this.partes[i] = { destruir() {}, atualizar() {} };
      import('./codex.js').then((m) => { if (this.vivo) Object.assign(p, m.montarCodex(el, app, { reduzido, som }) || {}); }).catch((e) => { console.warn(e); el.innerHTML = '<p class="nota cs-falta">O códex não abriu. Recarregue a página.</p>'; }); return;
    }
    let soltar = null;
    const pintar = () => {
      const sub = el.querySelector('[data-sub]')?.pager, k = sub?.indice || 0, rolas = [...el.querySelectorAll('.m-rola')].map((e) => e.scrollTop), s = app.save; sub?.destruir(); soltar?.(); soltar = null;
      el.innerHTML = nome === 'loja' ? loja(s) : nome === 'config' ? ajustes(s) : feitos(s);
      const novo = el.querySelector('[data-sub]'); if (novo) new Pager(novo, { pagina: k, reduzido });
      el.querySelectorAll('.m-rola').forEach((e, x) => { e.scrollTop = rolas[x] || 0; }); pintarMinis(el, temOuro(s));
      if (nome === 'loja') soltar = ligarPrevias(el, { deus: s.ultimaRun.deus || 'anansi', reduzido: reduzido() }); if (nome === 'config') this.aoLigarAjustes(el);
    };
    pintar(); this.partes[i] = { atualizar: pintar, destruir() { el.querySelector('[data-sub]')?.pager?.destruir(); soltar?.(); } };
  }
  // O save mudou: a página aberta se redesenha já; as outras, quando forem abertas.
  mudou() { this.partes.forEach((_, i) => this.velhas.add(i)); this.refrescar(this.pager.indice); }
  refrescar(i) { if (this.velhas.delete(i)) this.partes[i]?.atualizar(); }
  destruir() { this.vivo = false; for (const p of this.partes) p?.destruir(); this.pager.destruir(); }
}
