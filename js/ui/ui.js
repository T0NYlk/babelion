// Interface em DOM: troca de telas, toques, avisos e HUD. Não contém regra de jogo.
import { compartilhar, textoResultado } from '../compartilhar.js';
import { PATROCINADORES, ORDEM_PATROCINADORES } from '../dados/patrocinadores.js';
import { gerarEscolhas, aplicarEscolha, gerarRecompensas, aplicarRecompensa, rerolar } from '../escolhas.js';
import { comprarRuna, comprarMagia, comprarMelhoria, comprarCosmetico, equiparCosmetico, nivelFavor, proximoFavor } from '../progresso.js';
import { aceitarMissao } from '../patrocinadores.js';
import { falaDe, falaDePacto, falaDeFim } from '../falas.js';
import { Retrato, pintarMinis, movimentoReduzido, DUR_CARIMBO, BATE_EM } from '../arte/retrato.js';
import { dicaNova, cumprirDica } from '../tutorial.js';
import { exportarSave, lerSave } from '../save.js';
import { ehAndarDeChefe } from '../jogo.js';
import * as T from './telas.js';
import { ajustes, ERROS_SAVE, caixaExportar, caixaImportar, resumoImportar } from './ajustes.js';
import { Casca } from './casca.js';
import { Pager, ligarGesto, resistir, decidirFim } from './pager.js';
import { IC, iconeEvento } from './icones.js';
import { Hud } from './hud.js';
import { Fala } from './dialogo.js';
import { ajuda } from './ajuda.js';
import { CHEFES } from '../dados/chefes.js';
import { aplicarEvento } from '../eventos.js';
import { reliquias, carregarReliquias, iconeReliquia } from './reliquias.js';

const GUARDA_MS = 320; // telas abertas em combate ignoram toques por este tempo
const DE_COMBATE = new Set(['nivel', 'montagem', 'missao', 'recompensa', 'chefe', 'evento', 'fim']);
const COBRE_AVISO = new Set([...DE_COMBATE, 'pausa', 'config']);
const MENU = new Set(['titulo', 'loja', 'codex', 'estatisticas', 'config']); // páginas da casca; só `config` abre também durante a run
const CONFIRMAR = { sairTitulo: 'Sair mesmo?', reiniciar: 'Recomeçar?' };
const OPACAS = new Set(['pacto', 'montagem', 'missao', 'recompensa', 'chefe', 'fim', ...MENU]);
const GESTOS = { mover: 'mover', dash: 'flick', montagem: 'runas', escada: 'torre', risco: 'essencia' };

export class UI {
  constructor(app) {
    this.app = app; this.raiz = document.getElementById('telas'); this.avisos = document.getElementById('avisos'); this.hudEl = new Hud(document.getElementById('hud'));
    this.nome = ''; this.ops = null; this.sel = ORDEM_PATROCINADORES[0]; this.livreEm = 0; this.toqueRuim = false; this.travada = false; this.temChefe = false; this.confirma = '';
    this.pend = null; this.visto = null; this.montagem = null; this.retrato = null; this.fala = null; this.ditas = {}; this.andarVisto = null; this.areaT = 0;
    this.casca = this.pager = this.solta = null; this.novoSave = null; this.feitos = []; this.feitoT = 0; this.dicaTxt = '';
    this.caixaFeito = document.getElementById('feitos'); this.dicaEl = document.getElementById('dica');
    import('./montagem.js').then((m) => { this.montagem = m; }, () => {});
    const cedo = (e) => {
      if (e.type === 'pointerdown') this.fala?.completar(); // tocar em qualquer lugar completa a fala, até durante a guarda
      if (e.type === 'pointerdown') this.toqueRuim = performance.now() < this.livreEm;
      if (this.toqueRuim || performance.now() < this.livreEm) { e.stopPropagation(); e.preventDefault(); }
    };
    this.raiz.addEventListener('pointerdown', cedo, { capture: true }); this.raiz.addEventListener('click', cedo, { capture: true });
    addEventListener('keydown', (e) => { if (this.ajudaEl) { if (e.key === 'Escape') this.fecharAjuda(); else if (e.target === document.body) this.ajudaEl.querySelector('[data-pager]').pager?.tecla(e); return; } if (e.target !== document.body || !this.nome) return; const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (this.nome === 'pacto' && d) this.vizinho(d); else (this.casca?.pager || this.pager)?.tecla(e); });
    const clique = (e) => { const b = e.target.closest('[data-acao]'); if (b && !b.disabled) this.acao(b.dataset.acao, b); };
    this.raiz.addEventListener('click', clique); document.getElementById('hud').addEventListener('click', clique);
    this.raiz.addEventListener('input', (e) => { if (e.target.dataset.config) this.deslizar(e.target); }); this.raiz.addEventListener('change', (e) => { if (e.target.dataset.config) { app.salvar(); if (e.target.dataset.config === 'volume') this.som('encaixe'); } });
    this.hudEl.mudo(app.save.config.mudo); this.hudEl.aoFase = () => this.som('fase');
  }
  som(n) { this.app.som.tocar(n); }
  reduzido = () => movimentoReduzido(this.app.save.config);
  // A arena só aparece com uma run à vista: no menu, no pacto e no resumo o fundo é a tapeçaria (css/estilo.css).
  arena() { const j = this.app.jogo; document.body.classList.toggle('em-run', !!j && !this.casca && this.nome !== 'pacto' && !(j.fim && this.nome)); }
  get cobre() { return OPACAS.has(this.nome); } // tela opaca: não é preciso desenhar a arena atrás
  ouro = (id) => nivelFavor(this.app.save, id) >= 5;
  dizer(id, contexto) { const t = falaDe(this.app.save, id, contexto); this.app.salvar(); return t; }
  falaPacto(id) { if (!this.ditas[id]) { this.ditas[id] = falaDePacto(this.app.save, id); this.app.salvar(); } return this.ditas[id]; } // estável enquanto se comparam deuses
  ligarFala() { const e = this.raiz.querySelector('[data-fala]'); this.fala = e ? new Fala(e, { reduzido: movimentoReduzido(this.app.save.config), aoLetra: () => this.som('letra') }) : null; }
  ligarRetrato(id, busto) { const c = this.raiz.querySelector('[data-retrato]'); if (!c) return;
    const f = this.raiz.querySelector('.t-cena:not(.t-fim) .fala'); if (f) { let y = 0; for (let e = f; e && e !== c.parentElement; e = e.offsetParent) y += e.offsetTop; c.parentElement.style.setProperty('--palco', y + 34 + 'px'); } // a figura termina atrás da caixa de diálogo
    this.retrato = new Retrato(c, { reduzido: movimentoReduzido(this.app.save.config), busto, ouro: this.ouro }); this.retrato.definir(id, { direto: true }); }

  // Tudo o que a tela anterior deixou ligado.
  limpar() { this.fecharAjuda(true); this.retrato?.destruir(); this.casca?.destruir(); this.pager?.destruir(); this.solta?.(); this.retrato = this.casca = this.pager = this.solta = this.fala = null; }
  // Início, loja, códex, feitos e ajustes são páginas da mesma casca: trocar entre elas é deslizar.
  abrirMenu(nome) {
    this.travada = false; this.confirma = ''; this.ops = null; this.livreEm = 0; this.hudEl.mostrar(false); this.dicar(''); this.avisos.replaceChildren(); this.caixaFeito.classList.add('alto');
    if (this.casca) { this.casca.ir(nome); return; } this.limpar(); this.nome = nome;
    this.casca = new Casca(this.raiz, this.app, { pagina: nome, reduzido: this.reduzido, som: (n) => this.som(n), aoMudar: (x) => { this.nome = x; }, aoLigarAjustes: (el) => this.previaAviso(el) }); this.arena();
  }
  mostrar(nome, dados = {}) {
    if (MENU.has(nome) && !(this.app.jogo && !this.app.jogo.fim)) { this.abrirMenu(nome); return; }
    const { app } = this, j = app.jogo; this.nome = nome; this.travada = false; this.confirma = ''; this.ops = null;
    this.livreEm = DE_COMBATE.has(nome) ? performance.now() + GUARDA_MS : 0; let h = '';
    this.limpar(); this.arena(); const pid = j?.patrono.id;
    if (nome === 'pacto') { this.ditas = {}; h = T.pacto(app.save, this.sel, this.falaPacto(this.sel), dicaNova(app.save, 'favor')); }
    else if (nome === 'nivel') { this.ops = gerarEscolhas(j); h = T.nivel(j, this.ops); }
    else if (nome === 'missao') h = T.missao(j, this.dizer(pid, 'missao'), dicaNova(app.save, 'missao'));
    else if (nome === 'recompensa') { this.ops = dados.dificil ? [] : gerarRecompensas(j); h = T.recompensa(j, this.ops, dados, this.dizer(pid, 'recompensa')); }
    else if (nome === 'chefe') h = T.chefe(j, dados, this.dizer(pid, 'chefe'));
    else if (nome === 'evento') { this.ops = dados.ops; dados.runas0 ??= j.runas.length; h = T.evento(j, dados); }
    else if (nome === 'pausa') h = T.pausa(j);
    else if (nome === 'fim') { dados = { mult: j?.multEssencia, favorPontos: app.save.favor[dados.patrono] || 0, favorProximo: proximoFavor(app.save, dados.patrono), ...dados }; const t = dados.motivo === 'abandono' ? T.falaAbandono(app.save, dados.patrono) : falaDeFim(app.save, dados.patrono, dados); app.salvar(); h = T.fim(dados, t, { titulo: T.tituloDe(app.save), dicaFavor: dicaNova(app.save, 'favor') }); this.resultado = dados; this.sel = dados.patrono; }
    else if (nome === 'config') h = `<section class="tela t-meta">${ajustes(app.save, { naRun: true, voltar: true })}</section>`;
    else { this.app.jogo?.concluirTela(); return; } // tela desconhecida nunca trava a run
    if (nome === 'pacto' || nome === 'fim') this.hudEl.mostrar(false);
    if (COBRE_AVISO.has(nome) && this.avisos.firstChild) { if (!this.pend && performance.now() - this.visto.em < 1200) this.pend = [this.visto.t, this.visto.s, this.visto.o]; this.avisos.replaceChildren(); }
    this.dicar('');
    if (nome !== 'fim' && this.caixaFeito.firstChild) { this.feitos.unshift(this.feitoAtual); this.caixaFeito.replaceChildren(); clearTimeout(this.feitoT); this.feitoT = setTimeout(() => this.proximoFeito(), 400); } // volta à fila: não cobre a tela
    this.caixaFeito.classList.toggle('alto', nome === 'fim');
    this.raiz.innerHTML = h; if (nome === 'config') this.previaAviso(this.raiz); pintarMinis(this.raiz, this.ouro);
    this.ligarRetrato(nome === 'pacto' ? this.sel : nome === 'fim' ? dados.patrono : pid, nome !== 'pacto'); this.ligarFala(); if (nome === 'pacto') this.ligarPacto();
    if (nome === 'fim') this.pager = new Pager(this.raiz.querySelector('[data-pager]'), { reduzido: this.reduzido, aoMudar: (i) => { this.som('pagina'); if (i === 2) this.cumprir('favor'); } });
    if (nome === 'recompensa') setTimeout(() => this.retrato?.celebrar(), 260);
  }
  esconder() { this.nome = ''; this.limpar(); this.arena(); this.raiz.replaceChildren(); const p = this.pend; this.pend = null; if (p) this.avisar(...p); }

  acao(a, b) {
    const { app } = this, j = app.jogo;
    if (a === 'mudo') { const m = app.save.config.mudo = !app.save.config.mudo; app.som.definirMudo(m); app.salvar(); this.hudEl.mudo(m); const t = this.raiz.querySelector('.t-mudo'); if (t) t.innerHTML = m ? IC.mudo : IC.som; this.som('toque'); return; }
    if (a === 'pausar') { this.pausar(); return; }
    if (a === 'montar') { this.abrirMontagemPausada(); return; }
    if (this.travada) return;
    if (a === 'ajuda') { this.som('toque'); this.abrirAjuda(); return; }
    if (a === 'fecharAjuda') { this.som('toque'); this.fecharAjuda(); return; }
    if (a === 'dicaFavor') { this.som('toque'); this.cumprir('favor'); b.remove(); return; }
    if (a === 'selecionar') { this.selecionar(b.dataset.id); return; }
    if (a === 'trocar') { this.trocarOpcoes(); return; }
    if (a === 'irPacto') { this.sel = b.dataset.id; this.som('confirma'); this.mostrar('pacto'); return; }
    if (a === 'compartilhar') { this.compartilhar(b); return; }
    if (a === 'verFavor') { this.cumprir('favor'); this.raiz.querySelector('.p-dica')?.remove(); const i = b.dataset.i = (+b.dataset.i + 1) % 5; this.som('toque'); b.querySelectorAll('.p-losangos i').forEach((e, k) => e.classList.toggle('at', k === i)); b.querySelector('.p-prox').innerHTML = T.textoFavor(app.save, this.sel, i); return; } // cada toque mostra o desbloqueio seguinte
    if (this.acaoMeta(a, b)) return;
    if (CONFIRMAR[a] && this.confirma !== a) {
      for (const o of this.raiz.querySelectorAll('[data-rotulo]')) { o.textContent = o.dataset.rotulo; delete o.dataset.rotulo; }
      this.confirma = a; b.dataset.rotulo = b.textContent; b.textContent = CONFIRMAR[a]; this.raiz.querySelector('[data-aviso]').textContent = 'Metade da essência em risco fica na torre. Toque de novo para confirmar.'; this.livreEm = performance.now() + GUARDA_MS; this.som('toque'); return; }
    this.travada = true; // cada tela aceita uma única confirmação
    if (a === 'jogar') { this.som('confirma'); const u = app.save.ultimaRun.deus; if (PATROCINADORES[u]) this.sel = u; this.mostrar('pacto'); }
    else if (a === 'titulo') { this.som('toque'); app.voltarAoTitulo(); }
    else if (a === 'sairTitulo') { this.som('toque'); app.definirPausa(false); app.desistir(); } // mostra o resumo completo
    else if (a === 'reiniciar') { this.som('confirma'); app.novaRun(j.patrono.id); }
    else if (a === 'firmar') { // o selo do deus desce, bate com tinta e a run começa
      const id = this.sel, q = this.reduzido(), t = this.raiz.firstElementChild; this.fala?.completar(); this.cumprir('favor'); t.classList.add('firmando'); t.classList.toggle('seco', q); t.insertAdjacentHTML('beforeend', T.carimbo(id));
      setTimeout(() => { if (this.nome !== 'pacto') return; this.som('pacto'); t.classList.add('bateu'); if (!q) this.retrato?.baque(); if (app.save.config.vibracao) navigator.vibrate?.(35); }, q ? 0 : BATE_EM);
      setTimeout(() => { if (this.nome === 'pacto') app.novaRun(id); }, q ? 420 : DUR_CARIMBO);
    }
    else if (a === 'aceitar') { this.som('confirma'); b.classList.add('eleita'); this.cumprir('missao'); aceitarMissao(j, b.dataset.id); j.concluirTela(); }
    else if (a === 'receber') { this.som('confirma'); this.seguir(j, !!j.telas[0]?.dados?.runa); }
    else if (a === 'continuar') this.alternarPausa();
    else if (a === 'escolher') {
      const o = this.ops[+b.dataset.i]; this.som('confirma'); b.classList.add('eleita');
      if (this.nome === 'evento') {
        const d = j.telas[0].dados, fica = aplicarEvento(j, o, d.ops) === 'fica'; if (o.vendido) this.som('compra');
        if (fica) this.mostrar('evento', d); else this.seguir(j, j.runas.length > d.runas0); return;
      }
      const antes = j.runas.length; if (this.nome === 'recompensa') aplicarRecompensa(j, o); else aplicarEscolha(j, o);
      this.seguir(j, j.runas.length > antes);
    }
    else if (a === 'sair') { this.som('confirma'); j.sairDaTorre(); }
    else if (a === 'subir') { this.som('confirma'); j.continuarSubindo(); j.concluirTela(); }
    else this.travada = false;
  }

  // Depois de uma escolha: a montagem só abre sozinha se veio runa nova agora.
  seguir(j, ganhou) { if (ganhou) this.abrirMontagem(() => j.concluirTela()); else j.concluirTela(); }
  cumprir(id) { if (cumprirDica(this.app.save, id)) this.app.salvar(); }

  async compartilhar(b) {
    this.som('toque'); const r = await compartilhar(this.resultado); if (!b.isConnected || r === 'cancelado') return;
    if (r !== 'falhou') { b.textContent = r === 'copiado' ? 'Resultado copiado' : 'Compartilhado'; return; }
    const t = document.createElement('textarea'); t.className = 'f-texto'; t.readOnly = true; t.rows = 5; t.setAttribute('aria-label', 'Resultado da run, para copiar'); t.value = textoResultado(this.resultado); b.replaceWith(t); t.focus(); t.select();
  }

  // --- Pacto -------------------------------------------------------------------
  selecionar(id, lado = 0) {
    if (id === this.sel || this.nome !== 'pacto') return; lado ||= Math.sign(ORDEM_PATROCINADORES.indexOf(id) - ORDEM_PATROCINADORES.indexOf(this.sel)); this.sel = id; this.som('toque'); const { save } = this.app, d = PATROCINADORES[id], q = (s) => this.raiz.querySelector(s);
    for (const b of this.raiz.querySelectorAll('.p-deus')) b.setAttribute('aria-pressed', b.dataset.id === id); this.raiz.firstElementChild.style.cssText = `${T.cores(d)};--lado:${lado * 46}px`;
    const troca = (e, h) => { e.innerHTML = h; e.classList.remove('troca'); void e.offsetWidth; e.classList.add('troca'); };
    troca(q('.p-detalhe'), T.detalhePacto(save, id, this.falaPacto(id))); troca(q('.p-painel'), T.painelPacto(save, id)); this.retrato.definir(id); this.ligarFala(); this.centrar(true);
  }
  centrar(suave) { const f = this.raiz.querySelector('.p-deuses'), b = f?.querySelector('[aria-pressed=true]'); if (b) f.scrollTo({ left: b.offsetLeft - (f.clientWidth - b.offsetWidth) / 2, behavior: suave && !this.reduzido() ? 'smooth' : 'instant' }); }
  vizinho(d) { const L = ORDEM_PATROCINADORES, i = L.indexOf(this.sel) + d; if (!L[i] || this.travada) return; this.selecionar(L[i], d); }
  // Deslizar em qualquer ponto do pacto (menos na fileira, que rola sozinha) troca o deus.
  ligarPacto() {
    this.centrar(false); const r = this.raiz.firstElementChild, L = ORDEM_PATROCINADORES, i = () => L.indexOf(this.sel), leva = (x) => r.style.setProperty('--puxa', x.toFixed(1) + 'px');
    this.solta = ligarGesto(r, {
      aoPegar: () => r.classList.add('puxando'), aoPuxar: (dx) => { if (!this.reduzido()) leva(resistir(dx, i(), L.length)); },
      aoSoltar: (dx, v) => { r.classList.remove('puxando'); leva(0); if (this.travada) return; const k = decidirFim({ dx, v, passo: r.clientWidth, indice: i(), total: L.length }); if (k !== i()) this.vizinho(k - i()); },
    });
  }
  // --- Nível: trocar as opções ------------------------------------------------------
  trocarOpcoes() {
    const { jogo: j } = this.app, ops = rerolar(j); if (!ops || this.nome !== 'nivel' || this.travada) return; this.ops = ops; this.som('troca'); this.livreEm = performance.now() + GUARDA_MS;
    const t = document.createElement('template'); t.innerHTML = T.nivel(j, ops); for (const s of ['.escolhas', '.n-pe']) this.raiz.querySelector(s).replaceWith(t.content.querySelector(s));
  }
  // --- Ajustes e loja ------------------------------------------------------------------
  refazer() { if (this.casca) this.casca.mudou(); else if (this.nome === 'config') { const e = this.raiz.querySelector('.m-rola'), y = e.scrollTop; this.mostrar('config'); this.raiz.querySelector('.m-rola').scrollTop = y; } }
  voltar() { this.som('toque'); if (this.casca) this.casca.ir('titulo'); else this.mostrar('pausa'); }
  previaAviso(raiz = this.raiz) { // o próprio desenho do jogo serve de exemplo
    const c = raiz.querySelector('.g-aviso'), g = c.getContext('2d'), P = (q) => ({ n: 1, itens: [{ vivo: true, t: 0.6, dur: 1, ...q }] }), fx = this.app.render.fx;
    g.clearRect(0, 0, c.width, c.height); g.save(); g.scale(1.3, 1.3); fx.telegraphs(g, P({ tipo: 'linha', x: 16, y: 58, ang: 0, comp: 228, larg: 58 }), 0); fx.telegraphs(g, P({ tipo: 'circulo', x: 326, y: 58, r: 46 }), 0); g.restore();
  }
  deslizar(el) {
    const k = el.dataset.config, v = +el.value, c = this.app.save.config; c[k] = v; this.app.aplicarConfig();
    el.style.setProperty('--p', (v - el.min) / (el.max - el.min) * 100 + '%'); this.raiz.querySelector(`[data-val=${k}]`).textContent = Math.round(v * 100) + '%';
    if (k === 'joystick') this.raiz.querySelector('.g-joy').style.setProperty('--r', this.app.controles.joy.raio + 'px');
  }
  // Devolve true se tratou a ação.
  acaoMeta(a, b) {
    const { app } = this, s = app.save, id = b.dataset.id, caixa = () => this.raiz.querySelector('[data-save]'), dizer = (t, ruim) => { const e = this.raiz.querySelector('.g-aviso-save'); e.textContent = t; e.classList.toggle('ruim', !!ruim); if (t) e.scrollIntoView({ block: 'nearest' }); };
    switch (a) {
      case 'abrir': this.som('toque'); this.mostrar(id); return true;
      case 'voltar': this.voltar(); return true;
      case 'melhorar': case 'comprar': case 'comprarMagia': case 'comprarCosm':
        if ({ melhorar: comprarMelhoria, comprar: comprarRuna, comprarMagia, comprarCosm: comprarCosmetico }[a](s, id)) { app.salvar(); this.som('compra'); this.refazer(); this.livreEm = performance.now() + 250; } // evita compra dupla acidental
        else { this.som('toque'); b.classList.remove('nega'); void b.offsetWidth; b.classList.add('nega'); }
        return true;
      case 'equipar': if (equiparCosmetico(s, id)) { app.salvar(); this.som('encaixe'); this.refazer(); } return true;
      case 'chave': s.config[id] = !s.config[id]; b.setAttribute('aria-checked', s.config[id]); app.aplicarConfig(); app.salvar(); this.hudEl.mudo(s.config.mudo); if (id === 'vibracao' && s.config[id]) navigator.vibrate?.(45); if (id === 'daltonico') this.previaAviso(); this.som('toque'); return true;
      case 'exportar': this.som('toque'); caixa().innerHTML = caixaExportar(); caixa().querySelector('textarea').value = exportarSave(s); caixa().scrollIntoView({ block: 'end' }); return true;
      case 'copiar': {
        const t = caixa().querySelector('textarea'), manual = () => { t.focus(); t.select(); t.setSelectionRange(0, t.value.length); let ok = false; try { ok = document.execCommand('copy'); } catch { /* sem suporte */ } dizer(ok ? 'Copiado.' : 'Não deu para copiar sozinho. Segure o texto selecionado e copie.', !ok); };
        if (navigator.clipboard?.writeText) navigator.clipboard.writeText(t.value).then(() => dizer('Copiado.'), manual); else manual(); this.som('toque'); return true;
      }
      case 'importar': this.som('toque'); this.novoSave = null; caixa().innerHTML = caixaImportar(); caixa().querySelector('textarea').addEventListener('input', () => { this.novoSave = null; this.raiz.querySelector('[data-acao=confirmarImportar]').textContent = 'Conferir'; dizer(''); }); caixa().scrollIntoView({ block: 'end' }); return true;
      case 'confirmarImportar':
        if (!this.novoSave) {
          const lido = lerSave(caixa().querySelector('textarea').value); this.novoSave = lido.save; this.som('toque');
          if (!this.novoSave) { dizer(ERROS_SAVE[lido.erro], true); return true; }
          dizer(resumoImportar(this.novoSave, lido.conferido)); b.textContent = 'Substituir progresso'; this.livreEm = performance.now() + GUARDA_MS; return true;
        }
        app.trocarSave(this.novoSave); this.novoSave = null; this.hudEl.mudo(app.save.config.mudo); this.som('missao'); app.voltarAoTitulo(); this.avisar('Progresso importado'); return true;
      default: return false;
    }
  }
  // --- Conquistas (fila) e dica do tutorial ----------------------------------------
  proximoFeito() {
    this.feitoT = 0; this.caixaFeito.replaceChildren(); if (!this.feitos.length) return;
    const ocupado = this.avisos.firstChild || this.app.jogo?.cena || (this.app.jogo && !this.app.jogo.fim && this.app.jogo.chefe?.vivo) || (this.nome && this.nome !== 'fim' && !this.casca); // nunca por cima de uma escolha nem de um chefe vivo
    if (ocupado) { this.feitoT = setTimeout(() => this.proximoFeito(), 400); return; }
    const c = this.feitoAtual = this.feitos.shift(), e = document.createElement('div'); e.className = 'feito moldura'; if (c.cor) e.style.setProperty('--cf', c.cor); e.innerHTML = `${c.icone || IC.feitos}<p><small>${c.rotulo || 'Conquista'}</small><strong></strong><span></span></p>`; e.querySelector('strong').textContent = c.nome; e.querySelector('span').textContent = c.desc;
    this.caixaFeito.classList.toggle('alto', !!this.nome); this.caixaFeito.append(e); this.som('feito'); this.feitoT = setTimeout(() => this.proximoFeito(), 3000);
  }
  dicar(t, passo) {
    if (t === this.dicaTxt) return; this.dicaTxt = t; this.dicaEl.hidden = !t; if (!t) return; this.dicaEl.dataset.passo = passo;
    this.dicaEl.innerHTML = `${IC[GESTOS[passo]] || IC.mover}<span></span>`; this.dicaEl.lastChild.textContent = t;
  }
  // --- Montagem --------------------------------------------------------------------
  abrirMontagem(aoFechar) {
    if (!this.montagem) { aoFechar(); return; }
    this.limpar(); this.nome = 'montagem'; this.avisos.replaceChildren(); this.livreEm = performance.now() + GUARDA_MS; let fechou = false;
    const caixa = document.createElement('div'); caixa.className = 'tela caixa-montagem'; this.raiz.replaceChildren(caixa);
    this.montagem.montarTelaMontagem(caixa, this.app.jogo, { aoSom: (n) => this.som(n), ensinar: dicaNova(this.app.save, 'encaixe'), aoEnsinar: () => this.cumprir('encaixe'), aoFechar: () => { if (fechou) return; fechou = true; this.esconder(); aoFechar(); } });
  }
  abrirMontagemPausada() {
    const { app } = this; if (!app.jogo?.rodando || !this.montagem) return;
    if (app.pausado) { if (this.nome === 'pausa' && !this.travada && !this.ajudaEl) { this.som('toque'); this.abrirMontagem(() => this.mostrar('pausa')); } return; } // da pausa, volta para a pausa
    this.som('toque'); app.definirPausa(true); this.abrirMontagem(() => app.definirPausa(false));
  }
  // --- Como jogar e glossário: por cima da pausa ou dos Ajustes, sem desmontar o que está embaixo ---
  abrirAjuda() {
    if (this.ajudaEl) return; const t = document.createElement('template'); t.innerHTML = ajuda(); const e = this.ajudaEl = t.content.firstElementChild; this.voltaFoco = document.activeElement;
    for (const x of this.raiz.children) x.inert = true; this.raiz.append(e); new Pager(e.querySelector('[data-pager]'), { reduzido: this.reduzido, aoMudar: () => this.som('pagina') }); e.querySelector('[data-acao=fecharAjuda]').focus({ preventScroll: true });
  }
  fecharAjuda(seco = false) { const e = this.ajudaEl; if (!e) return; this.ajudaEl = null; e.querySelector('[data-pager]').pager?.destruir(); e.remove(); for (const x of this.raiz.children) x.inert = false; if (!seco) this.voltaFoco?.focus?.({ preventScroll: true }); }
  // --- Pausa -------------------------------------------------------------------------
  pausar() { const { app } = this; if (!app.jogo?.rodando || app.pausado) return; app.definirPausa(true); this.mostrar('pausa'); this.som('toque'); }
  alternarPausa() {
    const { app } = this; if (this.ajudaEl) { this.fecharAjuda(); return; } if (this.casca) { if (this.nome !== 'titulo') this.voltar(); return; } if (this.nome === 'config') { this.voltar(); return; } if (!app.pausado) { this.pausar(); return; }
    if (this.nome === 'pausa' || this.nome === 'montagem') { this.som('toque'); this.esconder(); app.definirPausa(false); }
  }

  hud(j) {
    if (j.fim) { this.hudEl.mostrar(false); return; }
    this.hudEl.mostrar(true); this.hudEl.atualizar(j);
    this.dicar(j.rodando && !this.app.pausado && j.cena?.tipo !== 'entrada' ? j.tutorial?.texto || '' : '', j.tutorial?.passo);
    const a = j.andar, c = !!j.chefe, area = a.area?.id || ''; if (area !== this.areaSom) { this.areaSom = area; this.app.som.definirArea?.(area); }
    const fase = c ? j.chefe.fase || 1 : 0, k = a.n * 4 + fase; if (k !== this.tensao) { this.tensao = k; this.app.som.definirTensao?.({ andar: a.n, fase, furia: fase === 3 }); } // a trilha aperta com o andar e com a fase do chefe
    if (c !== this.temChefe) { this.temChefe = c; this.app.som.musica(c ? 'chefe' : 'andar'); }
    if (j.rodando && !this.app.pausado && a !== this.andarVisto) { this.andarVisto = a; if (a.area && (a.areaNova || a.n === 1)) this.transicaoDeArea(a); } // espera telas modais saírem da frente
  }
  transicaoDeArea({ area }) {
    const e = document.createElement('div'); e.className = 'area-nova'; e.setAttribute('role', 'status'); e.style.setProperty('--ca', area.cores.brilho); e.style.setProperty('--cl', area.cores.linha);
    e.innerHTML = `<small>Área ${area.romano}<i aria-hidden="true"> — </i></small><strong>${area.nome}</strong><span>${area.cultura}</span>`; this.avisos.replaceChildren(e); this.visto = { t: area.nome, s: '', em: performance.now() - 9999 }; this.som('area'); const a = this.app.jogo?.andar; setTimeout(() => { e.remove(); const j = this.app.jogo; if (j && j.andar === a && !j.fim) this.anunciar(j.evento); }, 2600); // o evento espera o nome da área
  }
  avisar(t, s = '', { ic = '', cor = '' } = {}) { // com uma tela modal aberta o aviso espera a volta à ação
    if (COBRE_AVISO.has(this.nome) && this.app.jogo && !this.app.jogo.fim) { this.pend = [t, s, { ic, cor }]; return; }
    if (this.caixaFeito.firstChild) { this.feitos.unshift(this.feitoAtual); this.caixaFeito.replaceChildren(); clearTimeout(this.feitoT); this.feitoT = setTimeout(() => this.proximoFeito(), 1000); }
    this.visto = { t, s, o: { ic, cor }, em: performance.now() };
    const e = document.createElement('div'); e.className = ic ? 'aviso de-evento' : 'aviso'; e.innerHTML = `${ic}<strong></strong><span></span>`; if (cor) e.style.setProperty('--ca', cor); e.querySelector('strong').textContent = t; if (s) e.lastChild.textContent = s; else e.lastChild.remove();
    this.avisos.replaceChildren(e); setTimeout(() => e.remove(), ic ? 3400 : s ? 2900 : 1900);
  }
  // Evento do andar. O Mensageiro só se anuncia quando aparece.
  anunciar(ev) { if (!ev || ev.estado === 'feito' || (ev.tipo === 'mensageiro' && ev.estado === 'aviso')) return false; this.som(ev.tipo === 'mensageiro' ? '' : 'evento'); this.avisar(ev.nome, ev.frase, { ic: iconeEvento(ev.tipo), cor: ev.cor }); return true; }
  aoEvento(ev, d) {
    if (ev === 'andar') {
      const j = this.app.jogo, a = j?.andar, chefe = CHEFES[a?.area?.chefe]?.nome; if (d === 1 || a?.areaNova) return;
      if (ehAndarDeChefe(d)) setTimeout(() => { if (this.app.jogo === j && j.andar === a && j.chefe && !j.fim) this.avisar('Andar ' + d, `${chefe || 'Um guardião'} tranca a escada`); }, 2300); // depois da cena de entrada, que já dá nome e título
      else { this.avisar('Andar ' + d); const ev2 = j?.evento; if (ev2) setTimeout(() => { if (this.app.jogo === j && j.andar === a && j.evento === ev2 && !j.fim) this.anunciar(ev2); }, 950); }
    }
    else if (ev === 'evento') {
      const o = { ic: iconeEvento(d.tipo), cor: d.cor };
      if (d.estado === 'feito') { if (d.fugiu) this.avisar('O Mensageiro escapou', '', o); else if (d.premio) this.avisar(d.nome, d.premio, o); }
      else if (d.estado === 'ativo') this.avisar(d.nome, d.frase, o);
    }
    else if (ev === 'reliquia') carregarReliquias(() => { const r = reliquias()[d]; if (r && this.nome !== 'chefe') { this.feitos.push({ rotulo: 'Relíquia', nome: r.nome, desc: r.desc, icone: iconeReliquia(d), cor: r.cor }); if (!this.feitoT) this.proximoFeito(); } });
    else if (ev === 'escada') this.avisar('A escada se abriu', 'Suba quando quiser');
    else if (ev === 'progresso') { if (this.hudEl.pulsar()) this.som('progresso'); }
    else if (ev === 'garantida') { this.hudEl.pulsar('garantida'); if (!this.nome) this.som('essencia'); }
    else if (ev === 'conquista') { this.feitos.push(d); if (!this.feitoT) this.proximoFeito(); }
    else if (ev === 'fim') { this.temChefe = false; this.pend = null; this.esconder(); this.avisos.replaceChildren(); this.hudEl.mostrar(false); }
  }
}
