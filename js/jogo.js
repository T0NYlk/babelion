// Estado e laço de uma run. Não toca em DOM, canvas ou áudio: roda igual no navegador e em simulação (Node).
import { ARENA, LIMITES, MAX_MAGIAS, SLOTS_RUNA, BONUS_ESSENCIA_POR_CHEFE, JOGADOR, ESCADA, ANDARES_POR_CHEFE, ESSENCIA_POR_ANDAR } from './config.js';
import { criarRng, Pool, Grade, dist2 } from './util.js';
import { criarJogador, atualizarJogador, curar } from './jogador.js';
import { criarPatrono, ganchoMissao } from './patrocinadores.js';
import { aplicarMelhorias, favorDaRun, nivelFavor } from './progresso.js';
import { criarPlacar, linhaDaOrigem, tabelaDano } from './placar.js';
import { atualizarInimigos, atualizarProjInimigos, atualizarTelegraphs, inimigoMorreu } from './inimigos.js';
import { ganchoReliquias, multReliquias, atualizarReliquias, ganharReliquia, sortearReliquia } from './reliquias.js';
import { iniciarAndar, atualizarAndar } from './andares.js';
import { criarMagia, recompilar, atualizarMagias, magiaMatou } from './magias.js';
import './magias_loja.js'; import './magias_novas.js'; // registram formas e zonas em js/magias.js
import './magias_deuses.js';
import { golpeNoMensageiro } from './mensageiro.js';
import { sortearRuna } from './escolhas.js';
import { criarVista, centrarCamera, atualizarCamera, naTela, naMira } from './camera.js';

export const MANTIDO_NA_MORTE = 0.5; // fração da essência em risco que volta para casa quando o caçador cai
export const CELEBRACAO = 1.7; // segundos entre a queda do chefe e a tela de decisão
const RESISTE = new Set(['sono', 'encanto', 'discordia', 'gelo', 'preso']); // em chefes viram só lentidão curta

const obj = (campos) => () => ({ ...campos });
let seq = 1;

export class Jogo {
  // ganchos: som(nome), avisar(evento, dado) — o anfitrião (main.js ou simulador) decide o que fazer.
  constructor({ patronoId, save, semente, som = () => {}, avisar = () => {}, mods = {} }) {
    this.rng = criarRng(semente); this.save = save; this.som = som; this.avisar = avisar;
    this.mods = { dano: 1, vel: 1, xp: 1, essencia: 1, area: 1, cadencia: 1, recargaDash: JOGADOR.dashRecarga, sorte: 0, danoRecebido: 1, vidaMax: JOGADOR.vidaMax, rerolls: 0, ima: JOGADOR.ima, tremor: save.config.tremor, ...mods }; aplicarMelhorias(save, this.mods);
    this.vista = criarVista(); this.jogador = criarJogador(); this.jogador.vida = this.jogador.vidaMax = this.mods.vidaMax;
    this.patrono = criarPatrono(patronoId, nivelFavor(save, patronoId)); this.missao = null;
    this.inimigos = new Pool(LIMITES.inimigos, obj({ id: 0, tipo: '', def: null, x: 0, y: 0, vx: 0, vy: 0, r: 10, vida: 1, vidaMax: 1, dano: 0, vel: 0, massa: 1, elite: false, chefe: false, raro: false, fugaX: 0, fugaY: 0, t: 0, flash: 0, fora: false, ang: 0, olhar: 1, estado: '', estT: 0, estN: 0, alvoX: 0, alvoY: 0, contatoT: 0, teia: 0, preso: 0, lento: 0, lentoF: 1, queima: 0, queimaDps: 0, queimaT: 0, queimaO: null, gelo: 0, sono: 0, cego: 0, marca: 0, marcaMult: 1, encanto: 0, encantoO: null, discordia: 0, discordiaO: null, contado: '', empX: 0, empY: 0, danoAcum: 0, danoT: 0, alt: 0, oculto: 0, escudoAng: null, fase2: false, nasce: 0, xp: 1, essencia: 0 }));
    this.projeteis = new Pool(LIMITES.projeteis, () => ({ id: 0, x: 0, y: 0, vx: 0, vy: 0, r: 6, t: 0, dur: 1, forma: 'dardo', cor: '#fff', ang: 0, magia: null, fase: 0, dano: 0, perfura: 0, acertados: [], rastroT: 0, a: 0, b: 0, c: 0 }));
    this.projInimigos = new Pool(LIMITES.projInimigos, obj({ x: 0, y: 0, vx: 0, vy: 0, r: 7, t: 0, dur: 5, dano: 8, cor: '#FF6B5E', lentoF: 1, guia: 0, bomba: 0, alt: 0, fonte: '' }));
    this.zonas = new Pool(LIMITES.zonas, obj({ id: 0, tipo: '', x: 0, y: 0, r: 0, t: 0, dur: 1, cor: '#fff', dano: 0, tique: 0.5, tiqueT: 0, empurra: 0, magia: null, fase: 0, origem: null, ang: 0, a: 0, b: 0, c: 0, alvo: 0 }));
    this.efeitos = new Pool(LIMITES.efeitos, obj({ tipo: '', x: 0, y: 0, x2: 0, y2: 0, r: 0, t: 0, dur: 0.3, cor: '#fff', semente: 0 }));
    this.telegraphs = new Pool(LIMITES.telegraphs, obj({ tipo: 'linha', x: 0, y: 0, ang: 0, comp: 0, larg: 0, r: 0, t: 0, dur: 1, dono: 0 }));
    this.gemas = new Pool(LIMITES.gemas, obj({ x: 0, y: 0, vx: 0, vy: 0, tipo: 'xp', valor: 1, t: 0, ima: false, v: 0, expira: 0 }));
    this.textos = new Pool(LIMITES.textos, obj({ x: 0, y: 0, txt: '', cor: '#fff', t: 0, dur: 0.7, tam: 1 }));
    this.particulas = new Pool(LIMITES.particulas, obj({ x: 0, y: 0, vx: 0, vy: 0, t: 0, dur: 0.5, cor: '#fff', tam: 3, grav: 0 }));
    this.grade = new Grade(ARENA.w, ARENA.h, LIMITES.inimigos); this._b = [];
    this.reliquias = []; this.brasas = []; this.magias = []; this.runas = []; // runas = ids livres no inventário da run
    this.nivel = 1; this.xp = 0; this.xpProx = xpParaNivel(1);
    this.placar = criarPlacar(); this.linhaPassiva = this.linhaAmbiente = null; this.ofertas = new Map();
    // essencia = em risco (metade se perde na morte); garantida = já gravada no save (missões e chefes).
    this.tempo = 0; this.abates = 0; this.essencia = 0; this.garantida = 0; this.multEssencia = 1; this.chefesMortos = 0;
    this.tremor = 0; this.escalaTempo = 1; this.hitstop = 0; this.fim = null; this.telas = []; this.transicao = 0; this.subindo = false; this.chefe = null; this.ultimoDano = '';
    this.andar = { n: 0, escadaAberta: false }; this.ordemAreas = [];
    this.perigoVel = 1; this.perigoAtrito = 0; this.perigoEmpX = this.perigoEmpY = 0; // js/perigos.js define a cada quadro
    this.rerolls = this.mods.rerolls; this.conhecidos = new Set(); this.mensageiroVeio = false; this.curaGuardada = 0; // cura da Fonte: age sozinha quando a vida cai abaixo de 30%
    this.cena = null; this.celebra = 0; // cena: entrada do chefe (js/chefes.js); celebra: segundos até a tela de decisão
    this.patrono.iniciarRun?.(this); this.aprender(this.patrono.dados.magia);
    this.irParaAndar(1);
  }

  // --- Fluxo -------------------------------------------------------------
  get rodando() { return !this.fim && this.telas.length === 0; }
  // Telas modais em fila: o jogo fica congelado enquanto houver alguma. O anfitrião mostra telas[0] e chama concluirTela().
  pedirTela(nome, dados = {}) { this.telas.push({ nome, dados }); this.avisar('tela'); }
  concluirTela() { this.telas.shift(); this.avisar('tela'); }

  irParaAndar(n) {
    const p = this.jogador; p.x = ARENA.w / 2; p.y = ARENA.y1 - 90; p.vx = p.vy = p.empX = p.empY = 0; p.invT = Math.max(p.invT, 1); p.preso = 0;
    for (const k of ['inimigos', 'projeteis', 'projInimigos', 'zonas', 'efeitos', 'telegraphs', 'gemas', 'textos', 'particulas']) this[k].limpar();
    centrarCamera(this); this.grade.montar(this.inimigos); this.chefe = null; this.subindo = false; this.transicao = 0.45; // 0.45→0: clareia ao chegar
    iniciarAndar(this, n); // preenche this.andar
    if (this.mods.escudoAndar) p.escudo = 1;
    ganchoReliquias(this, 'inicioAndar'); this.patrono.inicioAndar?.(this);
    if (n >= 2 && !this.missao && !this.missaoOferecida) { this.missaoOferecida = true; this.pedirTela('missao'); } else ganchoMissao(this, 'inicioAndar'); // a tela chama aceitarMissao(j, dificuldade)
    if (this.andar.areaNova) this.avisar('visto', this.andar.area.id);
    this.avisar('andar', n);
  }

  atualizar(dt, entrada) {
    if (!this.rodando) return;
    if (this.hitstop > 0) { this.hitstop -= dt; return; }
    this.transicao = Math.max(0, this.transicao - dt); this.tremor = Math.max(0, this.tremor - dt * 2.6);
    if (this.subindo) { if (this.transicao <= 0) this.irParaAndar(this.andar.n + 1); return; } // escurecendo para subir
    const dtJogador = dt * Math.max(this.escalaTempo, 0.75); // no tempo lento, o caçador é quem menos sente
    dt *= this.escalaTempo; this.tempo += dt;
    atualizarJogador(this, dtJogador, entrada); atualizarCamera(this, dtJogador);
    this.grade.montar(this.inimigos);
    this.patrono.atualizar?.(this, dt);
    atualizarInimigos(this, dt); if (this.fim) return;
    atualizarMagias(this, dt);
    atualizarProjInimigos(this, dt); atualizarTelegraphs(this, dt);
    atualizarReliquias(this, dt); this._gemas(dt); this._visuais(dt);
    atualizarAndar(this, dt); // ondas; define andar.escadaAberta
    ganchoMissao(this, 'atualizar', dt);
    if (this.celebra > 0) { this.jogador.invT = Math.max(this.jogador.invT, 0.3); if ((this.celebra -= dt) <= 0) { this.celebra = 0; this.cena = null; this.pedirTela('chefe', { reliquia: this.reliquiaDoChefe }); } } // decisão: sair ou continuar
    else if (this.cena?.tipo === 'vitoria') this.cena = null;
    if (this.cena) this.cena.t += dt;
    if (this.curaGuardada > 0 && this.jogador.vida < this.jogador.vidaMax * 0.3 && !this.fim) { const v = this.curaGuardada; this.curaGuardada = 0; curar(this, v); this.texto(this.jogador.x, this.jogador.y - 48, 'Cura da Fonte', '#7BE38B', 1.1); this.som('missao'); }
    for (const k of ['inimigos', 'projeteis', 'projInimigos', 'zonas', 'efeitos', 'telegraphs', 'gemas', 'textos', 'particulas']) this[k].compactar();
    const p = this.jogador;
    if (this.rodando && this.andar.escadaAberta && p.y < ESCADA.zonaY - 40 && Math.abs(p.x - ESCADA.x) < ESCADA.w / 2) this.subir();
  }
  subir() {
    if (this.subindo || this.celebra > 0) return; this.subindo = true; this.transicao = 0.45; this.som('escada'); this.garantir(ESSENCIA_POR_ANDAR(this.andar.n), true);
    this.patrono.fimAndar?.(this); ganchoMissao(this, 'fimAndar');
  }
  // Chamado por andares.js quando a última onda cai (ou o chefe morre).
  abrirEscada() {
    if (this.andar.escadaAberta) return; this.andar.escadaAberta = true; this.som('escadaAbre'); this.avisar('escada');
    for (let i = 0; i < this.gemas.n; i++) this.gemas.itens[i].ima = true;
    this.ganharEssencia(3 + this.andar.n); curar(this, this.jogador.vidaMax * 0.08);
  }
  chefeMorreu(e) {
    this.chefesMortos++; this.chefe = null; this.hitstop = 0.12; this.tremor = 1;
    for (let i = 0; i < this.inimigos.n; i++) { const o = this.inimigos.itens[i]; if (o.vivo && o !== e) { o.vivo = false; this.explodirParticulas(o.x, o.y, '#E8B84B', 5); } }
    for (let i = 0; i < this.gemas.n; i++) { const g = this.gemas.itens[i]; if (g.vivo && g.tipo === 'essencia') { g.vivo = false; this.ganharEssencia(g.valor); } } // entra já na conta da decisão
    this.garantir(Math.round(e.essencia * this.multEssencia * this.mods.essencia)); // a do chefe é garantida
    this.projInimigos.limpar(); this.telegraphs.limpar(); this.som('chefeMorre'); this.avisar('chefeMorreu', e.tipo);
    const r = sortearReliquia(this); if (r) ganharReliquia(this, r);
    this.abrirEscada(); this.celebra = CELEBRACAO; this.reliquiaDoChefe = r; this.cena = { tipo: 'vitoria', id: e.tipo, t: 0, dur: CELEBRACAO, x: e.x, y: e.y, cor: this.andar.area?.cores.brilho ?? '#E8B84B' };
  }
  continuarSubindo() { this.multEssencia += BONUS_ESSENCIA_POR_CHEFE; }
  sairDaTorre() { this.terminar('saida'); }
  terminar(motivo) { if (this.fim) return; this.fim = motivo; this.telas.length = 0; this.som(motivo === 'morte' ? 'morte' : 'vitoria'); this.avisar('fim', this.resumo()); }
  resumo() {
    return {
      motivo: this.fim, patrono: this.patrono.id, andar: this.andar.n, tempo: this.tempo, abates: this.abates, nivel: this.nivel, chefes: this.chefesMortos,
      missao: !!this.missao?.cumprida, missaoProg: this.missao ? { prog: Math.floor(this.missao.prog * 10) / 10, alvo: this.missao.alvo, texto: this.missao.texto, dificil: this.missao.dificil } : null,
      // coletada = mantida + perdida; garantida já está no save; essenciaGanha é o que ainda falta creditar.
      essenciaRun: Math.ceil(this.essencia), essenciaGanha: this.essenciaSeTerminar(this.fim), essenciaPerdida: Math.ceil(this.essencia) - this.essenciaSeTerminar(this.fim), essenciaGarantida: this.garantida,
      favor: favorDaRun(this), dano: tabelaDano(this), danoTotal: this.placar.total, area: this.andar.area?.nome ?? '', reliquias: [...this.reliquias], magias: this.magias.map((m) => ({ id: m.id, nivel: m.nivel, slots: [...m.slots] })),
    };
  }
  missaoCumprida() {
    const dificil = this.missao.dificil; let runa = null;
    if (dificil) { this.garantir(60); runa = sortearRuna(this, { rara: true }); if (runa) this.ganharRuna(runa); }
    this.som('missao'); this.avisar('missao', this.patrono.id); this.pedirTela('recompensa', { dificil, runa }); // fácil: a tela oferece gerarRecompensas(j)
  }
  // Essência que não se perde: vai direto para o save.
  garantir(v, calado = false) { v = Math.round(v); if (v <= 0) return; this.garantida += v; this.save.essencia += v; this.avisar('salvar'); if (!calado) this.avisar('garantida', v); }
  essenciaSeTerminar(motivo = 'morte') { return motivo === 'saida' ? Math.ceil(this.essencia) : Math.ceil(Math.ceil(this.essencia) * MANTIDO_NA_MORTE); }

  // --- Magias e runas ------------------------------------------------------
  aprender(id) { if (this.magias.length >= MAX_MAGIAS || this.magias.some((m) => m.id === id)) return null; const m = criarMagia(id); m.slots.length = SLOTS_RUNA; this.magias.push(m); linhaDaOrigem(this, { magia: m }); recompilar(this, m); this.avisar('visto', id); return m; }
  aprimorar(id) { const m = this.magias.find((x) => x.id === id); if (m) { m.nivel++; recompilar(this, m); } }
  ganharRuna(id) { this.runas.push(id); this.avisar('visto', id); }
  encaixar(iMagia, slot, iInv) { // troca: a runa que estava no slot volta ao inventário
    const m = this.magias[iMagia], id = this.runas[iInv]; if (!m || !id || slot < 0 || slot >= SLOTS_RUNA) return false;
    this.runas.splice(iInv, 1); if (m.slots[slot]) this.runas.push(m.slots[slot]); m.slots[slot] = id; recompilar(this, m); this.avisar('montagem', m); return true;
  }
  remover(iMagia, slot) { const m = this.magias[iMagia]; if (!m?.slots[slot]) return false; this.runas.push(m.slots[slot]); m.slots[slot] = null; recompilar(this, m); return true; }
  trocarSlots(iMagia, a, b) { const m = this.magias[iMagia]; if (!m) return false; const t = m.slots[a]; m.slots[a] = m.slots[b]; m.slots[b] = t; recompilar(this, m); return true; }

  // --- Combate -------------------------------------------------------------
  escalaNivel() { return 1 + (this.nivel - 1) * 0.035; } // dano geral cresce um pouco por nível
  // origem = {magia, fase, aura?, clone?} | {passiva:true} | {reliquia:id} | null (ambiente); entreInimigos:true quando quem bate é criatura
  // encantada ou em discórdia. SEMPRE passe a origem: é ela que credita o placar de dano e a missão. Devolve true se matou.
  ferir(e, dano, origem = null) {
    if (!e.vivo || e.vida <= 0 || e.nasce > 0 || (origem && !naTela(this, e))) return false; // fora da tela ninguém apanha do caçador
    let d = dano * this.mods.dano * multReliquias(this); if (this.patrono.multDano) d *= this.patrono.multDano(this, e, origem);
    if (e.marca > 0) d *= e.marcaMult; if (origem?.magia) d *= origem.magia.bonus;
    const real = Math.min(d, e.vida), l = linhaDaOrigem(this, origem); l.dano += real; this.placar.total += real; if (real > l.maior) l.maior = real;
    if (e.raro) golpeNoMensageiro(this, e, real);
    e.vida -= d; e.flash = 0.09; e.danoAcum += d;
    ganchoMissao(this, 'aoAcertar', e, origem); this.patrono.aoAcertar?.(this, e, origem);
    if (e.vida <= 0) { this.matar(e, origem); return true; }
    return false;
  }
  matar(e, origem = null) {
    if (!e.vivo) return; e.vivo = false; e.vida = 0; this.abates++; linhaDaOrigem(this, origem).abates++;
    if (e.danoAcum > 0) this.texto(e.x, e.y - e.r, String(Math.round(e.danoAcum)), '#F5EFE0', 1); e.danoAcum = 0;
    this.soltar(e.x, e.y, 'xp', e.xp); if (e.essencia > 0 && !e.chefe) this.soltar(e.x + 8, e.y, 'essencia', e.essencia);
    this.explodirParticulas(e.x, e.y, e.elite ? '#E8B84B' : '#7A5CFF', e.chefe ? 40 : 7); this.efeito('morte', e.x, e.y, e.r, 0.28, '#B79CFF'); this.som('morteInimigo');
    inimigoMorreu(this, e); if (origem?.magia) magiaMatou(this, e, origem);
    ganchoReliquias(this, 'aoMatar', e, origem); this.patrono.aoMatar?.(this, e, origem); ganchoMissao(this, 'aoMatar', e, origem); this.avisar('abate', e);
    if (e.chefe) this.chefeMorreu(e);
  }
  // Único jeito de pôr status em inimigos (segundos; o tempo não acumula, vale o maior). Conta para missões e guarda quem causou.
  // tipos: teia preso gelo lento(f) sono cego marca(mult) queima(dps) encanto discordia
  aplicar(e, tipo, dur, { f = 0.5, dps = 0, mult = 1.3, origem = null } = {}) {
    if (!e.vivo || e.nasce > 0 || (origem && !naTela(this, e))) return false;
    const novo = !(e[tipo] > 0), antes = tipo;
    if ((e.chefe || e.raro) && RESISTE.has(tipo)) { e.lentoF = Math.min(e.lento > 0 ? e.lentoF : 1, 0.7); e.lento = Math.max(e.lento, dur * 0.4); }
    else {
      if (e.elite && (tipo === 'encanto' || tipo === 'sono')) dur *= 0.6;
      if (tipo === 'lento') e.lentoF = Math.min(novo ? 1 : e.lentoF, f);
      else if (tipo === 'queima') { e.queimaDps = Math.max(novo ? 0 : e.queimaDps, dps); e.queimaO = origem; }
      else if (tipo === 'marca') e.marcaMult = Math.max(novo ? 1 : e.marcaMult, mult);
      else if (tipo === 'encanto') e.encantoO = origem; else if (tipo === 'discordia') e.discordiaO = origem;
      e[tipo] = Math.max(e[tipo], dur);
    }
    if (novo) { this.patrono.aoStatus?.(this, e, antes, origem); ganchoMissao(this, 'aoStatus', e, antes, origem); }
    return true;
  }
  empurrar(e, dx, dy, forca) { const m = Math.hypot(dx, dy) || 1, f = forca / e.massa; e.empX += dx / m * f; e.empY += dy / m * f; const v = Math.hypot(e.empX, e.empY); if (v > 420) { e.empX *= 420 / v; e.empY *= 420 / v; } }
  inimigosEm(x, y, r, saida = this._b) { return this.grade.consultar(x, y, r, saida); }
  // Inimigo mais próximo entre os que aparecem na tela (é a mira das magias); `ignorar` = array de ids.
  maisProximo(x, y, alcance, ignorar = null) {
    let m = null, md = alcance * alcance; const P = this.inimigos;
    for (let i = 0; i < P.n; i++) {
      const e = P.itens[i]; if (!e.vivo || e.nasce > 0 || e.encanto > 0) continue; const d = dist2(x, y, e.x, e.y);
      if (d < md && naMira(this, e) && !(ignorar && ignorar.includes(e.id))) { md = d; m = e; }
    }
    return m;
  }
  novoId() { return seq++; }

  // --- Criação de entidades -------------------------------------------------
  zona(tipo, x, y, r, dur, cor, { dano = 0, tique = 0.5, empurra = 0, magia = null, fase = 0, origem = null } = {}) {
    const z = this.zonas.criar(); if (!z) return null;
    z.id = seq++; z.tipo = tipo; z.x = x; z.y = y; z.r = r; z.t = 0; z.dur = dur; z.cor = cor; z.dano = dano; z.tique = tique; z.tiqueT = 0; z.empurra = empurra; z.magia = magia; z.fase = fase; z.origem = origem; z.ang = this.rng() * 6.28; z.a = z.b = z.c = z.alvo = 0; return z;
  }
  efeito(tipo, x, y, r, dur, cor, x2 = 0, y2 = 0) { const e = this.efeitos.criar(); if (!e) return null; e.tipo = tipo; e.x = x; e.y = y; e.r = r; e.t = 0; e.dur = dur; e.cor = cor; e.x2 = x2; e.y2 = y2; e.semente = this.rng() * 1000; return e; }
  telegraph(tipo, x, y, dur, { ang = 0, comp = 0, larg = 0, r = 0, dono = 0 } = {}) { const g = this.telegraphs.criar(); if (!g) return null; g.tipo = tipo; g.x = x; g.y = y; g.t = 0; g.dur = dur; g.ang = ang; g.comp = comp; g.larg = larg; g.r = r; g.dono = dono; return g; }
  projetilInimigo(x, y, vx, vy, dano, r = 8, dur = 5, cor = '#FF6B5E') { const p = this.projInimigos.criar(); if (!p) return null; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.dano = dano; p.r = r; p.t = 0; p.dur = dur; p.cor = cor; p.lentoF = 1; p.guia = p.bomba = p.alt = 0; p.fonte = ''; return p; }
  texto(x, y, txt, cor = '#F5EFE0', tam = 1) { const t = this.textos.criar(); if (!t) return; t.x = x + (this.rng() - 0.5) * 14; t.y = y; t.txt = txt; t.cor = cor; t.t = 0; t.dur = 0.65; t.tam = tam; }
  particula(x, y, vx, vy, dur, cor, tam = 3, grav = 0) { const p = this.particulas.criar(); if (!p) return; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.t = 0; p.dur = dur; p.cor = cor; p.tam = tam; p.grav = grav; }
  explodirParticulas(x, y, cor, n, v = 150) { for (let i = 0; i < n; i++) { const a = this.rng() * 6.283, s = v * (0.35 + this.rng() * 0.65); this.particula(x, y, Math.cos(a) * s, Math.sin(a) * s, 0.25 + this.rng() * 0.35, cor, 2 + this.rng() * 3); } }
  soltar(x, y, tipo, valor) {
    const g = this.gemas.criar();
    if (!g) { if (tipo === 'xp') this.ganharXp(valor); else this.ganharEssencia(valor); return; }
    g.x = x; g.y = y; g.tipo = tipo; g.valor = valor; g.t = 0; g.ima = false; g.v = 0; g.expira = 0; return g;
  }

  // --- Progressão da run ------------------------------------------------------
  ganharXp(v) {
    ganchoReliquias(this, 'aoXp', v);
    this.xp += v * this.mods.xp;
    while (this.xp >= this.xpProx) { this.xp -= this.xpProx; this.nivel++; this.xpProx = xpParaNivel(this.nivel); this.som('nivel'); this.efeito('nivel', this.jogador.x, this.jogador.y, 90, 0.6, '#E8B84B'); this.pedirTela('nivel'); }
  }
  ganharEssencia(v) { this.essencia += v * this.multEssencia * this.mods.essencia; }

  _gemas(dt) {
    const p = this.jogador, G = this.gemas, im = this.mods.ima;
    for (let i = 0; i < G.n; i++) {
      const g = G.itens[i]; if (!g.vivo) continue; g.t += dt; if (g.expira > 0 && g.t > g.expira && !g.ima) { g.vivo = false; continue; } // chuva de essência some
      const dx = p.x - g.x, dy = p.y - g.y, d = Math.hypot(dx, dy) || 1;
      if (g.ima || ((d < im || (this.mods.imaEssencia && g.tipo === 'essencia')) && g.t > 0.15)) {
        g.ima = true; g.v = Math.min(760, g.v + 1300 * dt); g.x += dx / d * g.v * dt; g.y += dy / d * g.v * dt;
        if (d < p.r + 10 + g.v * dt) { g.vivo = false; if (g.tipo === 'xp') { this.som('xp'); this.ganharXp(g.valor); } else { this.som('essencia'); this.ganharEssencia(g.valor); } }
      }
    }
  }
  _visuais(dt) {
    const E = this.efeitos, T = this.textos, P = this.particulas;
    for (let i = 0; i < E.n; i++) { const e = E.itens[i]; e.t += dt; if (e.t >= e.dur) e.vivo = false; }
    for (let i = 0; i < T.n; i++) { const t = T.itens[i]; t.t += dt; t.y -= 42 * dt; if (t.t >= t.dur) t.vivo = false; }
    for (let i = 0; i < P.n; i++) { const q = P.itens[i]; q.t += dt; if (q.t >= q.dur) { q.vivo = false; continue; } q.x += q.vx * dt; q.y += q.vy * dt; q.vy += q.grav * dt; q.vx *= 1 - 2.5 * dt; q.vy *= 1 - 2.5 * dt; }
  }
}

export const xpParaNivel = (n) => Math.round(4 + n * 3.6 + Math.pow(n, 1.75) * 0.9);
export const ehAndarDeChefe = (n) => n % ANDARES_POR_CHEFE === 0;
