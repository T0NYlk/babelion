// HUD do topo. Só toca no DOM quando um valor exibido muda.
import { textoMissao } from '../patrocinadores.js';
import { IC } from './icones.js';
import { filaReliquias, carregarReliquias } from './reliquias.js'; // >>> NÍVEL 3 <<<

export class Hud {
  constructor(raiz) {
    this.raiz = raiz; this.v = {}; this.visivel = false;
    raiz.innerHTML = `<div class="h-topo"><div class="h-medalha">${IC.cacador}<b data-e="nivel"></b></div>
      <div class="h-barras"><div class="h-vida" role="img" aria-label="Vida"><i></i><span data-e="vida"></span></div><div class="h-xp" role="img" aria-label="Experiência"><i></i></div></div>
      <div class="h-botoes"><button class="redondo" data-acao="montar" aria-label="Montagem de runas">${IC.runas}<em data-e="livres" hidden></em></button><button class="redondo" data-acao="mudo" aria-label="Som"></button><button class="redondo" data-acao="pausar" aria-label="Pausar">${IC.pausa}</button></div></div>
      <div class="h-linha"><strong data-e="andar"></strong><span data-e="onda"></span><span class="h-ess">${IC.essencia}<b data-e="essencia"></b></span></div>
      <div class="h-missao" hidden>${IC.missao}<span data-e="missao"></span></div>
      <div class="h-reliquias" hidden></div>
      <div class="h-chefe" hidden><span data-e="chefe"></span><div><i></i></div></div>`;
    this.el = {}; for (const e of raiz.querySelectorAll('[data-e]')) this.el[e.dataset.e] = e;
    this.bVida = raiz.querySelector('.h-vida i'); this.bXp = raiz.querySelector('.h-xp i'); this.bChefe = raiz.querySelector('.h-chefe i');
    this.cReliquias = raiz.querySelector('.h-reliquias'); this.cMissao = raiz.querySelector('.h-missao'); this.cChefe = raiz.querySelector('.h-chefe'); this.cVida = raiz.querySelector('.h-vida'); this.bMudo = raiz.querySelector('[data-acao=mudo]');
  }
  mostrar(v) { if (v !== this.visivel) { this.visivel = v; this.raiz.hidden = !v; } }
  mudo(v) { if (this.v.mudo !== v) { this.v.mudo = v; this.bMudo.innerHTML = v ? IC.mudo : IC.som; } }
  txt(k, t) { if (this.v[k] !== t) { this.v[k] = t; this.el[k].textContent = t; } }
  barra(k, el, f) { f = Math.round(Math.max(0, Math.min(1, f)) * 400) / 400; if (this.v[k] !== f) { this.v[k] = f; el.style.transform = `scaleX(${f})`; } }
  muda(k, val) { if (this.v[k] === val) return false; this.v[k] = val; return true; }
  atualizar(j) {
    const p = j.jogador, a = j.andar;
    if (this.muda('deus', j.patrono.id)) { this.raiz.style.setProperty('--cd', j.patrono.dados.cor); this.raiz.style.setProperty('--cdc', j.patrono.dados.corClara); }
    this.barra('pv', this.bVida, p.vida / p.vidaMax); this.barra('px', this.bXp, j.xp / j.xpProx);
    const vida = Math.ceil(p.vida); if (this.muda('nv', vida)) { this.el.vida.textContent = vida; this.cVida.classList.toggle('baixa', p.vida / p.vidaMax < 0.3); }
    if (this.muda('nn', j.nivel)) this.el.nivel.textContent = j.nivel;
    if (this.muda('na', a.n)) this.el.andar.textContent = 'Andar ' + a.n;
    const resta = a.restantes ?? j.inimigos.n, sel = a.escadaAberta ? -1 : j.chefe ? -2 : (a.onda || 1) * 10000 + resta;
    if (this.muda('onda', sel + ':' + (a.totalOndas || 0))) this.el.onda.textContent = sel === -1 ? 'Suba a escada' : sel === -2 ? 'Derrube o chefe' : `Onda ${a.onda || 1}/${a.totalOndas || 1}, restam ${resta}`;
    const es = Math.floor(j.essencia); if (this.muda('es', es)) this.el.essencia.textContent = es;
    const livres = j.runas.length; if (this.muda('rl', livres)) { this.el.livres.textContent = livres; this.el.livres.hidden = !livres; }
    const tm = j.missao ? textoMissao(j) : ''; if (this.muda('tm', tm)) { this.cMissao.hidden = !tm; this.el.missao.textContent = tm; this.cMissao.classList.toggle('feita', !!j.missao?.cumprida); }
    const rl = j.reliquias ? j.reliquias.join() : ''; if (this.muda('rel', rl)) { const pinta = () => { this.cReliquias.innerHTML = filaReliquias(rl.split(',')); }; this.cReliquias.hidden = !rl; if (rl) { pinta(); carregarReliquias(() => { if (this.v.rel === rl) pinta(); }); } } // >>> NÍVEL 3 <<<
    const c = j.chefe; if (this.muda('ch', c ? c.tipo : '')) { this.cChefe.hidden = !c; if (c) this.el.chefe.textContent = c.def?.nome || 'Guardião do Andar'; }
    if (c) this.barra('cv', this.bChefe, c.vida / c.vidaMax);
  }
}
