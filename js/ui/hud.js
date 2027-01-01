// HUD do topo. Só toca no DOM quando um valor exibido muda.
import { textoMissao } from '../patrocinadores.js';
import { pintarMini } from '../arte/retrato.js';
import { nivelFavor } from '../progresso.js';
import { IC } from './icones.js';
import { filaReliquias, carregarReliquias } from './reliquias.js';

export class Hud {
  constructor(raiz) {
    this.raiz = raiz; this.v = {}; this.visivel = false; this.pulsoEm = 0;
    raiz.innerHTML = `<div class="h-topo"><div class="h-medalha">${IC.cacador}<b data-e="nivel"></b></div>
      <div class="h-barras"><div class="h-vida" role="img" aria-label="Vida"><i></i><span data-e="vida"></span></div><div class="h-xp" role="img" aria-label="Experiência"><i></i></div></div>
      <div class="h-botoes"><button class="redondo" data-acao="montar" aria-label="Montagem de runas">${IC.runas}<em data-e="livres" hidden></em></button><button class="redondo" data-acao="mudo" aria-label="Som"></button><button class="redondo" data-acao="pausar" aria-label="Pausar">${IC.pausa}</button></div></div>
      <div class="h-linha"><strong data-e="andar"></strong><span class="h-area" data-e="area"></span><span class="h-onda"><i>Onda </i><span data-e="onda"></span></span></div>
      <div class="h-conta"><div class="h-missao" hidden><span class="mini"><canvas></canvas></span><p><b data-e="missao"></b><small data-e="missaoAlvo"></small></p><div class="h-prog"><i></i></div></div>
      <div class="h-ess"><span class="h-gar" title="Garantida">${IC.garantida}<b data-e="garantida"></b></span><span class="h-ris" title="Em risco">${IC.essencia}<b data-e="essencia"></b></span><small>se cair, fica <b data-e="fica"></b></small></div></div>
      <div class="h-reliquias" hidden></div>
      <div class="h-chefe" hidden><span data-e="chefe"></span><div><i></i></div></div>`;
    const q = (s) => raiz.querySelector(s); this.el = {}; for (const e of raiz.querySelectorAll('[data-e]')) this.el[e.dataset.e] = e;
    this.bVida = q('.h-vida i'); this.bXp = q('.h-xp i'); this.bChefe = q('.h-chefe i'); this.bMissao = q('.h-prog i');
    this.cReliquias = q('.h-reliquias'); this.cMissao = q('.h-missao'); this.cChefe = q('.h-chefe'); this.cVida = q('.h-vida'); this.cGar = q('.h-gar'); this.cOnda = q('.h-onda i'); this.bMudo = q('[data-acao=mudo]');
  }
  mostrar(v) { if (v !== this.visivel) { this.visivel = v; this.raiz.hidden = !v; } }
  mudo(v) { if (this.v.mudo !== v) { this.v.mudo = v; this.bMudo.innerHTML = v ? IC.mudo : IC.som; } }
  barra(k, el, f) { f = Math.round(Math.max(0, Math.min(1, f)) * 400) / 400; if (this.v[k] !== f) { this.v[k] = f; el.style.transform = `scaleX(${f})`; } }
  muda(k, val) { if (this.v[k] === val) return false; this.v[k] = val; return true; }
  // Devolve true quando o pulso de fato aconteceu (a horda pode progredir várias vezes por segundo).
  pulsar(qual = 'missao') {
    const t = performance.now(); if (qual === 'missao') { if (t - this.pulsoEm < 180) return false; this.pulsoEm = t; }
    const e = qual === 'missao' ? this.cMissao : this.cGar; e.animate?.([{ transform: 'scale(1)', filter: 'brightness(1)' }, { transform: 'scale(1.07)', filter: 'brightness(1.7)' }, { transform: 'scale(1)', filter: 'brightness(1)' }], { duration: qual === 'missao' ? 260 : 700, easing: 'ease-out' }); return true;
  }
  atualizar(j) {
    const p = j.jogador, a = j.andar, m = j.missao;
    if (this.muda('deus', j.patrono.id)) { const d = j.patrono.dados; this.raiz.style.setProperty('--cd', d.cor); this.raiz.style.setProperty('--cdc', d.corClara); pintarMini(this.cMissao.querySelector('canvas'), d.id, nivelFavor(j.save, d.id) >= 5).catch(() => {}); }
    this.barra('pv', this.bVida, p.vida / p.vidaMax); this.barra('px', this.bXp, j.xp / j.xpProx);
    const vida = Math.ceil(p.vida); if (this.muda('nv', vida)) { this.el.vida.textContent = vida; this.cVida.classList.toggle('baixa', p.vida / p.vidaMax < 0.3); }
    if (this.muda('nn', j.nivel)) this.el.nivel.textContent = j.nivel;
    if (this.muda('na', a.n)) this.el.andar.textContent = 'Andar ' + a.n;
    if (this.muda('ar', a.area?.nome ?? '')) this.el.area.textContent = a.area?.nome ?? '';
    const resta = a.restantes ?? j.inimigos.n, sel = a.escadaAberta ? -1 : j.chefe ? -2 : (a.onda || 1) * 10000 + resta;
    if (this.muda('onda', sel + ':' + (a.totalOndas || 0))) this.el.onda.textContent = sel === -1 ? 'Suba a escada' : sel === -2 ? 'Chefe' : `${a.onda || 1}/${a.totalOndas || 1} · ${resta}`, this.cOnda.hidden = sel < 0;
    const es = Math.ceil(j.essencia), g = Math.round(j.garantida || 0); if (this.muda('es', es + '/' + g)) { this.el.essencia.textContent = es; this.el.garantida.textContent = g; this.el.fica.textContent = g + j.essenciaSeTerminar('morte'); }
    const livres = j.runas.length; if (this.muda('rl', livres)) { this.el.livres.textContent = livres; this.el.livres.hidden = !livres; }
    const tm = m ? textoMissao(j) : ''; if (this.muda('tm', tm)) { this.cMissao.hidden = !tm; this.el.missao.textContent = tm; this.cMissao.classList.toggle('feita', !!m?.cumprida); }
    if (m) { if (this.muda('mt', m.texto)) { this.el.missaoAlvo.textContent = m.dificil ? 'Difícil' : 'Fácil'; this.cMissao.setAttribute('aria-label', 'Missão: ' + m.texto); } this.barra('mp', this.bMissao, m.prog / m.alvo); }
    const rl = j.reliquias ? j.reliquias.join() : ''; if (this.muda('rel', rl)) { const pinta = () => { this.cReliquias.innerHTML = filaReliquias(rl.split(',')); }; this.cReliquias.hidden = !rl; if (rl) { pinta(); carregarReliquias(() => { if (this.v.rel === rl) pinta(); }); } }
    const c = j.chefe; if (this.muda('ch', c ? c.tipo : '')) { this.cChefe.hidden = !c; if (c) this.el.chefe.textContent = c.def?.nome || 'Chefe'; }
    if (c) { this.barra('cv', this.bChefe, c.vida / c.vidaMax); if (this.muda('cf', !!c.fase2)) this.cChefe.classList.toggle('furia', !!c.fase2); }
  }
}
