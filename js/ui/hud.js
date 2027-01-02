// HUD do topo. Só toca no DOM quando um valor exibido muda.
import { textoMissao } from '../patrocinadores.js';
import { pintarMini } from '../arte/retrato.js';
import { nivelFavor } from '../progresso.js';
import { IC, IC_CANTIL, iconeEvento } from './icones.js';
import { filaReliquias, carregarReliquias } from './reliquias.js';

const SELO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1l10 4v7c0 6-4 9.500-10 12C6 21.500 2 18 2 12V5z" fill="#0B0820"/><path d="M12 3.500l7.500 3v5.500c0 4.500-3 7.300-7.500 9.300-4.500-2-7.500-4.800-7.500-9.300V6.500z" fill="#FFE3A0"/></svg>';
export class Hud {
  constructor(raiz) {
    this.raiz = raiz; this.v = {}; this.visivel = false; this.pulsoEm = 0;
    raiz.innerHTML = `<div class="h-topo"><div class="h-medalha">${IC.cacador}<b data-e="nivel"></b></div>
      <div class="h-barras"><div class="h-vida" role="img" aria-label="Vida"><i></i><span data-e="vida"></span><em class="h-selo" title="Escudo pronto" hidden>${SELO}</em></div><div class="h-xp" role="img" aria-label="Experiência"><i></i></div></div>
      <div class="h-botoes"><button class="redondo" data-acao="montar" aria-label="Montagem de runas">${IC.runas}<em data-e="livres" hidden></em></button><button class="redondo" data-acao="mudo" aria-label="Som"></button><button class="redondo" data-acao="pausar" aria-label="Pausar">${IC.pausa}</button></div></div>
      <div class="h-linha"><strong data-e="andar"></strong><span class="h-area" data-e="area"></span><span class="h-onda"><i>Onda </i><span data-e="onda"></span></span></div>
      <div class="h-conta"><div class="h-missao" hidden><span class="mini"><canvas></canvas></span><p><b data-e="missao"></b><small data-e="missaoAlvo"></small></p><div class="h-prog"><i></i></div></div>
      <div class="h-ess"><span class="h-gar" title="Garantida">${IC.garantida}<b data-e="garantida"></b></span><span class="h-ris" title="Em risco">${IC.essencia}<b data-e="essencia"></b></span><small>se cair, fica <b data-e="fica"></b></small></div></div>
      <div class="h-extra"><div class="h-reliquias" hidden></div><div class="h-cantil" role="img" hidden>${IC_CANTIL}<span data-e="cantil"></span></div><div class="h-evento" hidden><span class="h-ev-ic"></span><span data-e="evento"></span><b data-e="resta"></b></div></div>
      <div class="h-chefe" hidden><span data-e="chefe"></span><div><i class="h-sangra"></i><i class="h-cv"></i><u style="left:50%"></u><u style="left:30%"></u></div></div>`;
    const q = (s) => raiz.querySelector(s); this.el = {}; for (const e of raiz.querySelectorAll('[data-e]')) this.el[e.dataset.e] = e;
    this.bVida = q('.h-vida i'); this.bXp = q('.h-xp i'); this.bChefe = q('.h-cv'); this.bSangra = q('.h-sangra'); this.cCantil = q('.h-cantil'); this.cEvento = q('.h-evento'); this.marcas = raiz.querySelectorAll('.h-chefe u'); this.bMissao = q('.h-prog i');
    this.cReliquias = q('.h-reliquias'); this.cMissao = q('.h-missao'); this.cChefe = q('.h-chefe'); this.cVida = q('.h-vida'); this.cSelo = q('.h-selo'); this.cGar = q('.h-gar'); this.cOnda = q('.h-onda i'); this.bMudo = q('[data-acao=mudo]');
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
    if (this.muda('esc', p.escudo > 0)) this.cSelo.hidden = !(p.escudo > 0);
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
    const cg = j.curaGuardada > 0 ? Math.round(j.curaGuardada) : 0; if (this.muda('cg', cg)) { this.cCantil.hidden = !cg; this.el.cantil.textContent = `+${cg}`; this.cCantil.setAttribute('aria-label', `Cantil: cura de ${cg} guardada`); }
    this.evento(j.evento);
    // Durante a entrada o nome está na cena (js/arte/cena.js): a barra só aparece quando a luta começa.
    const c = j.cena?.tipo === 'entrada' && j.cena.t < j.cena.dur ? null : j.chefe; if (this.muda('ch', c ? c.tipo : '')) { this.cChefe.hidden = !c; this.v.cf = 1; this.cChefe.classList.remove('furia', 'vira'); this.marcas.forEach((m) => m.classList.remove('foi')); if (c) this.el.chefe.textContent = c.def?.nome || 'Chefe'; }
    if (c) {
      const k = c.vida / c.vidaMax, f = c.fase || (c.fase2 ? 3 : k < 0.5 ? 2 : 1); this.barra('cv', this.bChefe, k); this.barra('cs', this.bSangra, k);
      if (this.v.cf !== f) { this.v.cf = f; this.cChefe.classList.toggle('furia', f >= 3); this.marcas[0].classList.toggle('foi', f >= 2); this.marcas[1].classList.toggle('foi', f >= 3); this.cChefe.classList.remove('vira'); if (f > 1) { void this.cChefe.offsetWidth; this.cChefe.classList.add('vira'); this.aoFase?.(f); } }
    }
  }
  // Contagem do que tem hora para começar ou acabar. O Mensageiro fica em segredo até aparecer.
  evento(ev) {
    const on = !!ev && (ev.estado === 'ativo' || (ev.estado === 'aviso' && ev.tipo !== 'mensageiro')); if (this.muda('ev', on ? ev.tipo + ev.estado : '')) { this.cEvento.hidden = !on; if (on) { this.cEvento.style.setProperty('--ce', ev.cor); this.cEvento.firstElementChild.innerHTML = iconeEvento(ev.tipo); this.el.evento.textContent = ev.estado === 'aviso' ? `${ev.nome} em` : ev.resta > 0 ? ev.nome : 'Derrube a elite'; } }
    if (!on) return; const r = Math.ceil(ev.resta); if (this.muda('er', r)) { this.el.resta.textContent = r > 0 ? `${r} s` : ''; this.cEvento.classList.toggle('urge', ev.estado === 'ativo' && r > 0 && r <= 5); }
  }
}
