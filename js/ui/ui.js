// Interface em DOM: troca de telas, toques, avisos e HUD. Não contém regra de jogo.
import { compartilhar, textoResultado } from '../compartilhar.js';
import { PATROCINADORES, ORDEM_PATROCINADORES } from '../dados/patrocinadores.js';
import { gerarEscolhas, aplicarEscolha, gerarRecompensas, aplicarRecompensa } from '../escolhas.js';
import { comprarRuna, comprarMelhoria, nivelFavor, proximoFavor } from '../progresso.js';
import { aceitarMissao } from '../patrocinadores.js';
import { falaDe, falaDePacto, falaDeFim } from '../falas.js';
import { Retrato, pintarMinis, movimentoReduzido } from '../arte/retrato.js';
import { exportarSave, importarSave } from '../save.js';
import { desenharBicho } from '../arte/inimigos.js';
import { ehAndarDeChefe } from '../jogo.js';
import * as T from './telas.js';
import * as M from './meta.js';
import { IC, emblema } from './icones.js';
import { Hud } from './hud.js';
import { Fala } from './dialogo.js';
import { CHEFES } from '../dados/inimigos.js';
import { aplicarAltar } from '../eventos.js';
import { reliquias, carregarReliquias, iconeReliquia } from './reliquias.js';

const GUARDA_MS = 320; // telas abertas em combate ignoram toques por este tempo
const DE_COMBATE = new Set(['nivel', 'montagem', 'missao', 'recompensa', 'chefe', 'altar', 'fim']);
const COBRE_AVISO = new Set([...DE_COMBATE, 'pausa', 'config']);
const META = new Set(['loja', 'codex', 'estatisticas', 'config']);
const CONFIRMAR = { sairTitulo: 'Sair mesmo?', reiniciar: 'Recomeçar?' };
const OPACAS = new Set(['pacto', 'montagem', 'missao', 'recompensa', 'chefe', 'fim', 'loja', 'codex', 'estatisticas', 'config']);
const GESTOS = { mover: 'mover', dash: 'flick', montagem: 'runas', escada: 'torre' };

export class UI {
  constructor(app) {
    this.app = app; this.raiz = document.getElementById('telas'); this.avisos = document.getElementById('avisos'); this.hudEl = new Hud(document.getElementById('hud'));
    this.nome = ''; this.ops = null; this.sel = ORDEM_PATROCINADORES[0]; this.livreEm = 0; this.toqueRuim = false; this.travada = false; this.temChefe = false; this.confirma = '';
    this.pend = null; this.visto = null; this.montagem = null; this.retrato = null; this.fala = null; this.ditas = {}; this.andarVisto = null; this.areaT = 0;
    this.de = 'titulo'; this.aba = { codex: 'deuses', estatisticas: 'feitos' }; this.verbete = ''; this.novoSave = null; this.feitos = []; this.feitoT = 0; this.dicaTxt = '';
    this.caixaFeito = document.getElementById('feitos'); this.dicaEl = document.getElementById('dica');
    import('./montagem.js').then((m) => { this.montagem = m; }, () => {});
    const cedo = (e) => {
      if (e.type === 'pointerdown') this.toqueRuim = performance.now() < this.livreEm;
      if (this.toqueRuim || performance.now() < this.livreEm) { e.stopPropagation(); e.preventDefault(); }
    };
    this.raiz.addEventListener('pointerdown', cedo, { capture: true }); this.raiz.addEventListener('pointerdown', () => this.fala?.completar()); // tocar em qualquer lugar completa a fala this.raiz.addEventListener('click', cedo, { capture: true });
    const clique = (e) => { const b = e.target.closest('[data-acao]'); if (b && !b.disabled) this.acao(b.dataset.acao, b); };
    this.raiz.addEventListener('click', clique); document.getElementById('hud').addEventListener('click', clique);
    this.raiz.addEventListener('input', (e) => { if (e.target.dataset.config) this.deslizar(e.target); }); this.raiz.addEventListener('change', (e) => { if (e.target.dataset.config) { app.salvar(); if (e.target.dataset.config === 'volume') this.som('encaixe'); } });
    this.hudEl.mudo(app.save.config.mudo);
  }
  som(n) { this.app.som.tocar(n); }
  get cobre() { return OPACAS.has(this.nome); } // tela opaca: não é preciso desenhar a arena atrás
  ouro = (id) => nivelFavor(this.app.save, id) >= 5;
  dizer(id, contexto) { const t = falaDe(this.app.save, id, contexto); this.app.salvar(); return t; }
  falaPacto(id) { if (!this.ditas[id]) { this.ditas[id] = falaDePacto(this.app.save, id); this.app.salvar(); } return this.ditas[id]; } // estável enquanto se comparam deuses
  ligarFala() { const e = this.raiz.querySelector('[data-fala]'); this.fala = e ? new Fala(e, { reduzido: movimentoReduzido(this.app.save.config), aoLetra: () => this.som('letra') }) : null; }
  ligarRetrato(id, busto) { const c = this.raiz.querySelector('[data-retrato]'); if (!c) return;
    const f = this.raiz.querySelector('.t-cena:not(.t-fim) .fala'); if (f) { let y = 0; for (let e = f; e && e !== c.parentElement; e = e.offsetParent) y += e.offsetTop; c.parentElement.style.setProperty('--palco', y + 34 + 'px'); } // a figura termina atrás da caixa de diálogo
    this.retrato = new Retrato(c, { reduzido: movimentoReduzido(this.app.save.config), busto, ouro: this.ouro }); this.retrato.definir(id, { direto: true }); }

  mostrar(nome, dados = {}) {
    const { app } = this, j = app.jogo; this.nome = nome; this.travada = false; this.confirma = ''; this.ops = null;
    this.livreEm = DE_COMBATE.has(nome) ? performance.now() + GUARDA_MS : 0; let h = '';
    this.retrato?.destruir(); this.retrato = null; const pid = j?.patrono.id;
    if (nome === 'titulo') h = T.titulo(app.save);
    else if (nome === 'pacto') { this.ditas = {}; h = T.pacto(app.save, this.sel, this.falaPacto(this.sel)); }
    else if (nome === 'nivel') { this.ops = gerarEscolhas(j); h = T.nivel(j, this.ops); }
    else if (nome === 'missao') h = T.missao(j, this.dizer(pid, 'missao'));
    else if (nome === 'recompensa') { this.ops = dados.dificil ? [] : gerarRecompensas(j); h = T.recompensa(j, this.ops, dados, this.dizer(pid, 'recompensa')); }
    else if (nome === 'chefe') h = T.chefe(j, dados, this.dizer(pid, 'chefe'));
    else if (nome === 'altar') { this.ops = dados.ops; h = T.altar(dados.ops); }
    else if (nome === 'pausa') h = T.pausa(j);
    else if (nome === 'fim') { dados = { mult: j?.multEssencia, ...dados }; const t = falaDeFim(app.save, dados.patrono, dados); app.salvar(); h = T.fim(dados, t); this.resultado = dados; this.sel = dados.patrono; }
    else if (META.has(nome)) h = this.htmlMeta(nome);
    else { this.app.jogo?.concluirTela(); return; } // tela desconhecida nunca trava a run
    if (nome === 'titulo' || nome === 'pacto' || nome === 'fim') this.hudEl.mostrar(false);
    if (COBRE_AVISO.has(nome) && this.avisos.firstChild) { if (!this.pend && performance.now() - this.visto.em < 1200) this.pend = [this.visto.t, this.visto.s]; this.avisos.replaceChildren(); }
    if (nome === 'titulo') this.de = 'titulo'; if (nome !== '') this.dicar('');
    if (nome !== 'fim' && nome !== 'titulo' && this.caixaFeito.firstChild) { this.feitos.unshift(this.feitoAtual); this.caixaFeito.replaceChildren(); clearTimeout(this.feitoT); this.feitoT = setTimeout(() => this.proximoFeito(), 400); } // volta à fila: não cobre a tela
    this.caixaFeito.classList.toggle('alto', nome === 'fim' || nome === 'titulo');
    this.raiz.innerHTML = h; if (META.has(nome)) this.ligarMeta(nome); pintarMinis(this.raiz, this.ouro);
    this.ligarRetrato(nome === 'pacto' ? this.sel : nome === 'fim' ? dados.patrono : pid, nome !== 'pacto'); this.ligarFala(); if (nome === 'pacto') this.centrar(false);
    if (nome === 'recompensa') setTimeout(() => this.retrato?.celebrar(), 260);
  }
  esconder() { this.nome = ''; this.retrato?.destruir(); this.retrato = this.fala = null; this.raiz.replaceChildren(); const p = this.pend; this.pend = null; if (p) this.avisar(p[0], p[1]); }

  acao(a, b) {
    const { app } = this, j = app.jogo;
    if (a === 'mudo') { const m = app.save.config.mudo = !app.save.config.mudo; app.som.definirMudo(m); app.salvar(); this.hudEl.mudo(m); const t = this.raiz.querySelector('.t-mudo'); if (t) t.innerHTML = m ? IC.mudo : IC.som; this.som('toque'); return; }
    if (a === 'pausar') { this.pausar(); return; }
    if (a === 'montar') { this.abrirMontagemPausada(); return; }
    if (this.travada) return;
    if (a === 'selecionar') { this.selecionar(b.dataset.id); return; }
    if (a === 'compartilhar') { this.compartilhar(b); return; }
    if (a === 'comprar') { this.comprar(b); return; }
    if (a === 'verFavor') { const i = b.dataset.i = (+b.dataset.i + 1) % 5; this.som('toque'); b.querySelectorAll('.p-losangos i').forEach((e, k) => e.classList.toggle('at', k === i)); b.querySelector('.p-prox').innerHTML = T.textoFavor(app.save, this.sel, i); return; } // cada toque mostra o desbloqueio seguinte
    if (this.acaoMeta(a, b)) return;
    if (CONFIRMAR[a] && this.confirma !== a) {
      for (const o of this.raiz.querySelectorAll('[data-rotulo]')) { o.textContent = o.dataset.rotulo; delete o.dataset.rotulo; }
      this.confirma = a; b.dataset.rotulo = b.textContent; b.textContent = CONFIRMAR[a]; this.raiz.querySelector('[data-aviso]').textContent = 'Conta como queda: metade da essência em risco se perde. Toque de novo para confirmar.'; this.livreEm = performance.now() + GUARDA_MS; this.som('toque'); return; }
    this.travada = true; // cada tela aceita uma única confirmação
    if (a === 'jogar') { this.som('confirma'); this.mostrar('pacto'); }
    else if (a === 'titulo') { this.som('toque'); app.voltarAoTitulo(); }
    else if (a === 'sairTitulo') { this.som('toque'); app.definirPausa(false); app.voltarAoTitulo(); }
    else if (a === 'reiniciar') { this.som('confirma'); app.novaRun(j.patrono.id); }
    else if (a === 'firmar') { // o deus avança, as partículas explodem, as bordas escurecem e a run começa
      const id = this.sel; this.som('pacto'); this.fala?.completar(); this.raiz.firstElementChild.classList.add('firmando');
      this.retrato.avancar().then(() => { if (this.nome === 'pacto') app.novaRun(id); });
    }
    else if (a === 'aceitar') { this.som('confirma'); b.classList.add('eleita'); aceitarMissao(j, b.dataset.id); j.concluirTela(); }
    else if (a === 'receber') { this.som('confirma'); if (j.runas.length) this.abrirMontagem(() => j.concluirTela()); else j.concluirTela(); }
    else if (a === 'continuar') this.alternarPausa();
    else if (a === 'escolher') {
      const o = this.ops[+b.dataset.i]; this.som('confirma'); b.classList.add('eleita');
      if (this.nome === 'altar') { aplicarAltar(j, o); j.concluirTela(); return; }
      if (this.nome === 'recompensa') aplicarRecompensa(j, o); else aplicarEscolha(j, o);
      if (o.tipo === 'runa' || o.tipo === 'magia' || j.runas.length) this.abrirMontagem(() => j.concluirTela()); else j.concluirTela();
    }
    else if (a === 'sair') { this.som('confirma'); j.sairDaTorre(); }
    else if (a === 'subir') { this.som('confirma'); j.continuarSubindo(); j.concluirTela(); }
    else this.travada = false;
  }

  async compartilhar(b) {
    this.som('toque'); const r = await compartilhar(this.resultado); if (!b.isConnected || r === 'cancelado') return;
    if (r !== 'falhou') { b.textContent = r === 'copiado' ? 'Resultado copiado' : 'Compartilhado'; return; }
    const t = document.createElement('textarea'); t.className = 'f-texto'; t.readOnly = true; t.rows = 5; t.setAttribute('aria-label', 'Resultado da run, para copiar'); t.value = textoResultado(this.resultado); b.replaceWith(t); t.focus(); t.select();
  }

  // --- Pacto -------------------------------------------------------------------
  selecionar(id) {
    if (id === this.sel || this.nome !== 'pacto') return; this.sel = id; this.som('toque'); const { save } = this.app, d = PATROCINADORES[id], q = (s) => this.raiz.querySelector(s);
    for (const b of this.raiz.querySelectorAll('.p-deus')) b.setAttribute('aria-pressed', b.dataset.id === id); this.raiz.firstElementChild.style.cssText = T.cores(d);
    const troca = (e, h) => { e.innerHTML = h; e.classList.remove('troca'); void e.offsetWidth; e.classList.add('troca'); };
    troca(q('.p-detalhe'), T.detalhePacto(save, id, this.falaPacto(id))); troca(q('.p-painel'), T.painelPacto(save, id)); this.retrato.definir(id); this.ligarFala(); this.centrar(true);
  }
  centrar(suave) { const f = this.raiz.querySelector('.p-deuses'), b = f?.querySelector('[aria-pressed=true]'); if (b) f.scrollTo({ left: b.offsetLeft - (f.clientWidth - b.offsetWidth) / 2, behavior: suave && !movimentoReduzido(this.app.save.config) ? 'smooth' : 'instant' }); }
  // --- Telas fora da run: loja, códex, feitos, configurações ----------------------
  htmlMeta(nome) {
    const s = this.app.save;
    if (nome === 'codex' && !reliquias()) carregarReliquias(() => { if (this.nome === 'codex') this.refazer(); });
    if (nome === 'loja') return M.loja(s);
    if (nome === 'codex') return M.codex(s, this.aba.codex, this.verbete, reliquias());
    if (nome === 'estatisticas') return M.estatisticas(s, this.aba.estatisticas);
    return M.config(s, !!this.app.jogo && !this.app.jogo.fim);
  }
  ligarMeta(nome) {
    const { render } = this.app;
    for (const c of this.raiz.querySelectorAll('[data-bicho]')) desenharBicho(c, render.bichos, c.dataset.bicho, !!c.dataset.oculto);
    if (nome === 'config') this.previaAviso();
  }
  refazer() { const r = this.raiz.querySelector('.m-rola')?.scrollTop || 0, nome = this.nome; this.mostrar(nome); const e = this.raiz.querySelector('.m-rola'); if (e) e.scrollTop = r; }
  voltar() { this.som('toque'); const d = this.app.jogo && !this.app.jogo.fim ? 'pausa' : 'titulo'; if (d === 'titulo') this.app.voltarAoTitulo(); else this.mostrar(d); }
  previaAviso() { // o próprio desenho do jogo serve de exemplo
    const c = this.raiz.querySelector('.g-aviso'), g = c.getContext('2d'), P = (q) => ({ n: 1, itens: [{ vivo: true, t: 0.6, dur: 1, ...q }] }), fx = this.app.render.fx;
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
      case 'aba': this.som('toque'); this.aba[this.nome] = id; this.verbete = ''; this.mostrar(this.nome); return true;
      case 'verbete': { // troca só o detalhe: redesenhar as criaturas todas a cada toque seria caro
        this.som('toque'); this.verbete = id; const t = document.createElement('template'); t.innerHTML = this.htmlMeta('codex'); this.raiz.querySelector('.c-detalhe').replaceWith(t.content.querySelector('.c-detalhe'));
        for (const e of this.raiz.querySelectorAll('.c-item')) e.setAttribute('aria-pressed', e === b); return true;
      }
      case 'favor': { const p = proximoFavor(s, id); this.som('toque'); this.avisar(PATROCINADORES[id].nome, p ? `${p.pontos}/${p.meta} de favor. ${p.texto}` : 'Favor máximo.'); return true; }
      case 'melhorar': case 'comprar':
        if (a === 'melhorar' ? comprarMelhoria(s, id) : comprarRuna(s, PATROCINADORES[id].runa)) { app.salvar(); this.som('essencia'); this.som('encaixe'); this.refazer(); this.livreEm = performance.now() + 250; } // evita compra dupla acidental
        else { this.som('toque'); b.classList.remove('nega'); void b.offsetWidth; b.classList.add('nega'); }
        return true;
      case 'chave': s.config[id] = !s.config[id]; b.setAttribute('aria-checked', s.config[id]); app.aplicarConfig(); app.salvar(); this.hudEl.mudo(s.config.mudo); if (id === 'vibracao' && s.config[id]) navigator.vibrate?.(45); if (id === 'daltonico') this.previaAviso(); this.som('toque'); return true;
      case 'exportar': this.som('toque'); caixa().innerHTML = M.caixaExportar(); caixa().querySelector('textarea').value = exportarSave(s); caixa().scrollIntoView({ block: 'end' }); return true;
      case 'copiar': {
        const t = caixa().querySelector('textarea'), manual = () => { t.focus(); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* sem suporte */ } dizer(ok ? 'Copiado.' : 'Não deu para copiar sozinho. Segure o texto selecionado e copie.', !ok); };
        if (navigator.clipboard?.writeText) navigator.clipboard.writeText(t.value).then(() => dizer('Copiado.'), manual); else manual(); this.som('toque'); return true;
      }
      case 'importar': this.som('toque'); this.novoSave = null; caixa().innerHTML = M.caixaImportar(); caixa().querySelector('textarea').addEventListener('input', () => { this.novoSave = null; this.raiz.querySelector('[data-acao=confirmarImportar]').textContent = 'Conferir'; dizer(''); }); caixa().scrollIntoView({ block: 'end' }); return true;
      case 'confirmarImportar':
        if (!this.novoSave) {
          this.novoSave = importarSave(caixa().querySelector('textarea').value); this.som('toque');
          if (!this.novoSave) { dizer('Este texto não é um progresso válido. Copie tudo de novo, do começo ao fim.', true); return true; }
          dizer(M.resumoImportar(this.novoSave)); b.textContent = 'Substituir progresso'; this.livreEm = performance.now() + GUARDA_MS; return true;
        }
        app.trocarSave(this.novoSave); this.novoSave = null; this.hudEl.mudo(app.save.config.mudo); this.som('missao'); app.voltarAoTitulo(); this.avisar('Progresso importado'); return true;
      default: return false;
    }
  }
  // --- Conquistas (fila) e dica do tutorial ----------------------------------------
  proximoFeito() {
    this.feitoT = 0; this.caixaFeito.replaceChildren(); if (!this.feitos.length) return;
    const ocupado = this.avisos.firstChild || (this.nome && this.nome !== 'fim' && this.nome !== 'titulo'); // nunca por cima de uma escolha
    if (ocupado) { this.feitoT = setTimeout(() => this.proximoFeito(), 400); return; }
    const c = this.feitoAtual = this.feitos.shift(), e = document.createElement('div'); e.className = 'feito moldura'; if (c.cor) e.style.setProperty('--cf', c.cor); e.innerHTML = `${c.icone || IC.feitos}<p><small>${c.rotulo || 'Conquista'}</small><strong></strong><span></span></p>`; e.querySelector('strong').textContent = c.nome; e.querySelector('span').textContent = c.desc;
    this.caixaFeito.classList.toggle('alto', !!this.nome); this.caixaFeito.append(e); this.som('feito'); this.feitoT = setTimeout(() => this.proximoFeito(), 3000);
  }
  dicar(t, passo) {
    if (t === this.dicaTxt) return; this.dicaTxt = t; this.dicaEl.hidden = !t; if (!t) return;
    this.dicaEl.innerHTML = `${IC[GESTOS[passo]] || IC.mover}<span></span>`; this.dicaEl.lastChild.textContent = t;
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
    const { app } = this; if (META.has(this.nome)) { this.voltar(); return; } if (!app.pausado) { this.pausar(); return; }
    if (this.nome === 'pausa' || this.nome === 'montagem') { this.som('toque'); this.esconder(); app.definirPausa(false); }
  }

  hud(j) {
    if (j.fim) { this.hudEl.mostrar(false); return; }
    this.hudEl.mostrar(true); this.hudEl.atualizar(j);
    this.dicar(j.rodando && !this.app.pausado ? j.tutorial?.texto || '' : '', j.tutorial?.passo);
    const a = j.andar, c = !!j.chefe, area = a.area?.id || ''; if (area !== this.areaSom) { this.areaSom = area; this.app.som.definirArea?.(area); }
    if (c !== this.temChefe) { this.temChefe = c; this.app.som.musica(c ? 'chefe' : 'andar'); }
    if (j.rodando && a !== this.andarVisto) { this.andarVisto = a; if (a.area && (a.areaNova || a.n === 1)) this.transicaoDeArea(a); } // espera telas modais saírem da frente
  }
  transicaoDeArea({ area }) {
    const e = document.createElement('div'); e.className = 'area-nova'; e.setAttribute('role', 'status'); e.style.setProperty('--ca', area.cores.brilho); e.style.setProperty('--cl', area.cores.linha);
    e.innerHTML = `<small>Área ${area.romano}<i aria-hidden="true"> — </i></small><strong>${area.nome}</strong><span>${area.cultura}</span>`; this.avisos.replaceChildren(e); this.visto = { t: area.nome, s: '', em: performance.now() - 9999 }; this.som('area'); setTimeout(() => e.remove(), 2600);
  }
  avisar(t, s = '') { // com uma tela modal aberta o aviso espera a volta à ação
    if (COBRE_AVISO.has(this.nome) && this.app.jogo && !this.app.jogo.fim) { this.pend = [t, s]; return; }
    if (this.caixaFeito.firstChild) { this.feitos.unshift(this.feitoAtual); this.caixaFeito.replaceChildren(); clearTimeout(this.feitoT); this.feitoT = setTimeout(() => this.proximoFeito(), 1000); }
    this.visto = { t, s, em: performance.now() };
    const e = document.createElement('div'); e.className = 'aviso'; e.innerHTML = '<strong></strong><span></span>'; e.firstChild.textContent = t; if (s) e.lastChild.textContent = s; else e.lastChild.remove();
    this.avisos.replaceChildren(e); setTimeout(() => e.remove(), s ? 2900 : 1900);
  }
  aoEvento(ev, d) {
    if (ev === 'andar') {
      const a = this.app.jogo?.andar, j = a?.n === d ? this.app.jogo : null, chefe = CHEFES[a?.area?.chefe]?.nome ?? CHEFES[a?.plano?.chefe]?.nome; if (d === 1 || a?.areaNova) return;
      this.avisar('Andar ' + d, ehAndarDeChefe(d) ? `${j && chefe ? chefe : 'Um guardião'} tranca a escada` : { altar: 'Há um altar neste andar', bau: 'Há um baú neste andar', desafio: 'Há um desafio neste andar' }[j?.evento?.tipo] || '');
    }
    else if (ev === 'evento') {
      if (d.estado === 'feito') { if (d.premio) this.avisar(d.tipo === 'bau' ? 'Baú aberto' : 'Desafio vencido', d.premio); }
      else if (d.tipo === 'bau') this.avisar('O baú tem guarda', 'Derrube-o para abrir'); else if (d.tipo === 'desafio') this.avisar('Desafio aceito', 'Sobreviva à onda extra');
    }
    else if (ev === 'reliquia') carregarReliquias(() => { const r = reliquias()[d]; if (r && this.nome !== 'chefe') { this.feitos.push({ rotulo: 'Relíquia', nome: r.nome, desc: r.desc, icone: iconeReliquia(d), cor: r.cor }); if (!this.feitoT) this.proximoFeito(); } });
    else if (ev === 'escada') this.avisar('A escada se abriu', 'Suba quando quiser');
    else if (ev === 'progresso') { if (this.hudEl.pulsar()) this.som('progresso'); }
    else if (ev === 'garantida') { this.hudEl.pulsar('garantida'); if (!this.nome) this.som('essencia'); }
    else if (ev === 'conquista') { this.feitos.push(d); if (!this.feitoT) this.proximoFeito(); }
    else if (ev === 'fim') { this.temChefe = false; this.pend = null; this.esconder(); this.avisos.replaceChildren(); this.hudEl.mostrar(false); }
  }
}
