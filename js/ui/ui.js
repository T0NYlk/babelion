// Interface em DOM: troca de telas, toques, avisos e HUD. Não contém regra de jogo.
import { PATROCINADORES, ORDEM_PATROCINADORES } from '../dados/patrocinadores.js';
import { RUNAS } from '../dados/runas.js';
import { gerarEscolhas, aplicarEscolha, gerarRecompensas, aplicarRecompensa } from '../escolhas.js';
import { comprarRuna, runaLiberada, PRECO_RUNA_TEMATICA } from '../progresso.js';
import { ehAndarDeChefe } from '../jogo.js';
import * as T from './telas.js';
import { IC } from './icones.js';
import { Hud } from './hud.js';

const GUARDA_MS = 320; // telas abertas em combate ignoram toques por este tempo
const DE_COMBATE = new Set(['nivel', 'montagem', 'missao', 'recompensa', 'chefe', 'fim']);
const COBRE_AVISO = new Set([...DE_COMBATE, 'pausa']);

export class UI {
  constructor(app) {
    this.app = app; this.raiz = document.getElementById('telas'); this.avisos = document.getElementById('avisos'); this.hudEl = new Hud(document.getElementById('hud'));
    this.nome = ''; this.ops = null; this.sel = ORDEM_PATROCINADORES[0]; this.livreEm = 0; this.toqueRuim = false; this.travada = false; this.temChefe = false; this.confirma = '';
    this.pend = null; this.visto = null; this.montagem = null; this.icones = { runa: () => IC.runas, magia: () => IC.missao };
    import('./montagem.js').then((m) => { this.montagem = m; this.icones = { runa: m.iconeRuna, magia: m.iconeMagia }; if (this.nome === 'pacto') this.selecionar(this.sel, true); }, () => {});
    const cedo = (e) => {
      if (e.type === 'pointerdown') this.toqueRuim = performance.now() < this.livreEm;
      if (this.toqueRuim || performance.now() < this.livreEm) { e.stopPropagation(); e.preventDefault(); }
    };
    this.raiz.addEventListener('pointerdown', cedo, { capture: true }); this.raiz.addEventListener('click', cedo, { capture: true });
    const clique = (e) => { const b = e.target.closest('[data-acao]'); if (b && !b.disabled) this.acao(b.dataset.acao, b); };
    this.raiz.addEventListener('click', clique); document.getElementById('hud').addEventListener('click', clique);
    this.hudEl.mudo(app.save.config.mudo); this.precarregar();
  }
  precarregar() { this.imagens = ORDEM_PATROCINADORES.map((id) => { const i = new Image(); i.src = PATROCINADORES[id].retrato; i.decode?.().catch(() => {}); return i; }); }
  som(n) { this.app.som.tocar(n); }

  mostrar(nome, dados = {}) {
    const { app } = this, j = app.jogo; this.nome = nome; this.travada = false; this.confirma = ''; this.ops = null;
    this.livreEm = DE_COMBATE.has(nome) ? performance.now() + GUARDA_MS : 0; let h = '';
    if (nome === 'titulo') h = T.titulo(app.save);
    else if (nome === 'pacto') { if (!T.deusLiberado(app.save, PATROCINADORES[this.sel])) this.sel = ORDEM_PATROCINADORES[0]; h = T.pacto(app.save, this.sel, this.icones); }
    else if (nome === 'nivel') { this.ops = gerarEscolhas(j); h = T.nivel(j, this.ops, this.icones); }
    else if (nome === 'missao') h = T.missao(j);
    else if (nome === 'recompensa') { this.ops = gerarRecompensas(j); h = T.recompensa(j, this.ops, this.icones); }
    else if (nome === 'chefe') h = T.chefe(j);
    else if (nome === 'pausa') h = T.pausa(j);
    else if (nome === 'fim') h = T.fim(dados);
    else { this.app.jogo?.concluirTela(); return; } // tela desconhecida nunca trava a run
    if (nome === 'titulo' || nome === 'pacto' || nome === 'fim') this.hudEl.mostrar(false);
    if (COBRE_AVISO.has(nome) && this.avisos.firstChild) { if (!this.pend && performance.now() - this.visto.em < 1200) this.pend = [this.visto.t, this.visto.s]; this.avisos.replaceChildren(); }
    this.raiz.innerHTML = h; if (nome === 'pacto') this.retrato(this.sel, true);
  }
  esconder() { this.nome = ''; this.raiz.replaceChildren(); const p = this.pend; this.pend = null; if (p) this.avisar(p[0], p[1]); }

  acao(a, b) {
    const { app } = this, j = app.jogo;
    if (a === 'mudo') { const m = app.save.config.mudo = !app.save.config.mudo; app.som.definirMudo(m); app.salvar(); this.hudEl.mudo(m); const t = this.raiz.querySelector('.t-mudo'); if (t) t.innerHTML = m ? IC.mudo : IC.som; this.som('toque'); return; }
    if (a === 'pausar') { this.pausar(); return; }
    if (a === 'montar') { this.abrirMontagemPausada(); return; }
    if (this.travada) return;
    if (a === 'selecionar') { this.selecionar(b.dataset.id); return; }
    if (a === 'comprar') { this.comprar(b); return; }
    if (a === 'sairTitulo' && this.confirma !== a) { this.confirma = a; b.textContent = 'Abandonar a run?'; this.raiz.querySelector('[data-aviso]').textContent = 'A essência desta run será perdida.'; this.livreEm = performance.now() + GUARDA_MS; this.som('toque'); return; }
    this.travada = true; // cada tela aceita uma única confirmação
    if (a === 'jogar') { this.som('confirma'); this.mostrar('pacto'); }
    else if (a === 'titulo') { this.som('toque'); app.voltarAoTitulo(); }
    else if (a === 'sairTitulo') { this.som('toque'); app.definirPausa(false); app.voltarAoTitulo(); }
    else if (a === 'firmar') { if (!T.deusLiberado(app.save, PATROCINADORES[this.sel])) { this.travada = false; return; } this.som('confirma'); app.novaRun(this.sel); }
    else if (a === 'continuar') this.alternarPausa();
    else if (a === 'escolher') {
      const o = this.ops[+b.dataset.i]; this.som('confirma'); b.classList.add('eleita');
      if (this.nome === 'recompensa') aplicarRecompensa(j, o); else aplicarEscolha(j, o);
      if (o.tipo === 'runa' || o.tipo === 'magia' || j.runas.length) this.abrirMontagem(() => j.concluirTela()); else j.concluirTela();
    }
    else if (a === 'concluir') { this.som('confirma'); j.concluirTela(); }
    else if (a === 'sair') { this.som('confirma'); j.sairDaTorre(); }
    else if (a === 'subir') { this.som('confirma'); j.continuarSubindo(); j.concluirTela(); }
    else this.travada = false;
  }

  // --- Pacto -------------------------------------------------------------------
  selecionar(id, mudo = false) {
    if (id === this.sel && !mudo) return; this.sel = id; if (!mudo) this.som('toque');
    for (const b of this.raiz.querySelectorAll('.p-deus')) b.setAttribute('aria-pressed', b.dataset.id === id);
    const d = this.raiz.querySelector('.p-detalhe'); d.innerHTML = T.detalhePacto(this.app.save, id, this.icones); d.classList.remove('troca'); void d.offsetWidth; d.classList.add('troca');
    this.raiz.querySelector('[data-acao=firmar]').disabled = !T.deusLiberado(this.app.save, PATROCINADORES[id]); this.retrato(id);
  }
  retrato(id, direto = false) {
    const c = this.raiz.querySelector('.p-retratos'), d = PATROCINADORES[id], i = new Image(); i.alt = d.nome; i.style.objectPosition = d.foco; i.src = d.retrato; if (!T.deusLiberado(this.app.save, d)) i.className = 'selado';
    if (direto) { c.replaceChildren(i); i.classList.add('ativa'); return; }
    c.append(i); const entrar = () => { if (i.isConnected) requestAnimationFrame(() => i.classList.add('ativa')); }; (i.decode ? i.decode() : Promise.resolve()).then(entrar, entrar);
    setTimeout(() => { while (c.children.length > 1 && c.lastElementChild === i) c.firstElementChild.remove(); }, 600);
  }
  // --- Título: liberar runa temática pagando essência ----------------------------
  comprar(b) {
    const d = PATROCINADORES[b.dataset.id], s = this.app.save, r = RUNAS[d.runa];
    if (runaLiberada(s, d.runa)) { this.som('toque'); this.avisar(`Runa ${r.nome}`, r.desc); return; }
    if (s.essencia < PRECO_RUNA_TEMATICA) { this.som('toque'); this.avisar(`Runa ${r.nome} selada`, `Cumpra a missão de ${d.nome} ou junte ${PRECO_RUNA_TEMATICA} de essência.`); return; }
    if (this.confirma !== d.id) { this.confirma = d.id; this.som('toque'); this.avisar(`Liberar ${r.nome}?`, `Toque de novo para pagar ${PRECO_RUNA_TEMATICA} de essência.`); this.livreEm = performance.now() + GUARDA_MS; return; }
    if (comprarRuna(s, d.runa)) { this.app.salvar(); this.som('missao'); this.mostrar('titulo'); this.avisar(`Runa ${r.nome} liberada`, 'Ela já pode aparecer nas runs.'); }
  }
  // --- Montagem --------------------------------------------------------------------
  abrirMontagem(aoFechar) {
    if (!this.montagem) { aoFechar(); return; }
    this.nome = 'montagem'; this.avisos.replaceChildren(); this.livreEm = performance.now() + GUARDA_MS; let fechou = false;
    const caixa = document.createElement('div'); caixa.className = 'tela caixa-montagem'; this.raiz.replaceChildren(caixa);
    this.montagem.montarTelaMontagem(caixa, this.app.jogo, { aoSom: (n) => this.som(n), aoFechar: () => { if (fechou) return; fechou = true; this.esconder(); aoFechar(); } });
  }
  abrirMontagemPausada() {
    const { app } = this; if (!app.jogo?.rodando || app.pausado || !this.montagem) return;
    this.som('toque'); app.definirPausa(true); this.abrirMontagem(() => app.definirPausa(false));
  }
  // --- Pausa -------------------------------------------------------------------------
  pausar() { const { app } = this; if (!app.jogo?.rodando || app.pausado) return; app.definirPausa(true); this.mostrar('pausa'); this.som('toque'); }
  alternarPausa() {
    const { app } = this; if (!app.pausado) { this.pausar(); return; }
    if (this.nome === 'pausa' || this.nome === 'montagem') { this.som('toque'); this.esconder(); app.definirPausa(false); }
  }

  hud(j) {
    if (j.fim) { this.hudEl.mostrar(false); return; }
    this.hudEl.mostrar(true); this.hudEl.atualizar(j);
    const c = !!j.chefe; if (c !== this.temChefe) { this.temChefe = c; this.app.som.musica(c ? 'chefe' : 'andar'); }
  }
  avisar(t, s = '') { // com uma tela modal aberta o aviso espera a volta à ação
    if (COBRE_AVISO.has(this.nome)) { this.pend = [t, s]; return; }
    this.visto = { t, s, em: performance.now() };
    const e = document.createElement('div'); e.className = 'aviso'; e.innerHTML = '<strong></strong><span></span>'; e.firstChild.textContent = t; if (s) e.lastChild.textContent = s; else e.lastChild.remove();
    this.avisos.replaceChildren(e); setTimeout(() => e.remove(), s ? 2900 : 1900);
  }
  aoEvento(ev, d) {
    if (ev === 'andar') { this.avisar('Andar ' + d, ehAndarDeChefe(d) ? 'Um guardião tranca a escada' : ''); }
    else if (ev === 'escada') this.avisar('A escada se abriu', 'Suba quando quiser');
    else if (ev === 'fim') { this.temChefe = false; this.pend = null; this.esconder(); this.avisos.replaceChildren(); this.hudEl.mostrar(false); }
  }
}
