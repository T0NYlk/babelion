// Passivas e missões de cada deus. Ganchos chamados por js/jogo.js, js/jogador.js e js/magias.js.
import { PATROCINADORES } from './dados/patrocinadores.js';
import { ARENA } from './config.js';
import { limitar } from './util.js';
import { criarClone } from './magias.js';

const TOLERANCIA_PARADO = 0.22; // s de toque acidental que não conta como "mover-se" para Amaterasu
export const DIST_ANDAR = (ARENA.y1 - ARENA.y0) * 4; // "um andar" de corrida na missão de Quetzalcóatl: quatro travessias da arena
const PASSIVA = { magia: null, passiva: true };
const mais = (j) => j.patrono.nivel >= 3; // favor 3: passiva aprimorada

// Cada inimigo conta uma única vez por missão.
const contar = (m, e) => { if (e.contado === 'sim') return; e.contado = 'sim'; m.prog++; };
const aoStatus = (tipo) => ({ aoStatus(j, m, e, t) { if (t === tipo) contar(m, e); } });
const aoAcertar = (...ids) => ({ aoAcertar(j, m, e, o) { if (ids.includes(o?.magia?.id)) contar(m, e); } });
const aoMatar = (id) => ({ aoMatar(j, m, e, o) { if (o?.magia?.id === id) m.prog++; } });

// Ganchos opcionais: iniciarRun(j), atualizar(j,dt), multDano(j,e,origem), aoDash(j), aoReceberDano(j,d), aoMatar(j,e,origem),
// aoAcertar(j,e,origem), aoStatus(j,e,tipo,origem), inicioAndar(j), fimAndar(j).
// `missao` = {atualizar?, aoMatar?, aoAcertar?, aoStatus?, inicioAndar?, fimAndar?}; só soma em m.prog.
const REGRAS = {
  anansi: { multDano: (j, e) => (e.teia > 0 ? (mais(j) ? 1.55 : 1.35) : 1), missao: aoStatus('teia') },
  amaterasu: {
    atualizar(j, dt) {
      const p = j.jogador; if (p.escudo > 0) return;
      if (p.parado > 0) { p.escudoCarga += dt / (mais(j) ? 1.5 : 2.5); if (p.escudoCarga >= 1) { p.escudo = 1; p.escudoCarga = 0; j.som('escudo'); j.efeito('escudo', p.x, p.y, 40, 0.5, '#FFE3A0'); } }
      else if (p.movendo > TOLERANCIA_PARADO) p.escudoCarga = 0;
    },
    aoQuebrarEscudo(j) {
      if (!mais(j)) return; const p = j.jogador, L = j.inimigosEm(p.x, p.y, 130); j.efeito('nova', p.x, p.y, 130, 0.35, '#FFC74A');
      for (let i = 0; i < L.length; i++) j.aplicar(L[i], 'queima', 3, { dps: 14 * j.escalaNivel(), origem: PASSIVA });
    },
    missao: aoAcertar('circulo'),
  },
  quetzalcoatl: {
    atualizar(j, dt) {
      const p = j.jogador, teto = mais(j) ? 0.45 : 0.3;
      p.velBonus = p.movendo > 0 ? Math.min(teto, p.velBonus + dt * 0.075) : Math.max(0, p.velBonus - dt * 1.2);
      if (p.dashT > 0) {
        p.rastroT = (p.rastroT || 0) - dt;
        if (p.rastroT <= 0) { p.rastroT = 0.05; j.zona('tornado', p.x, p.y, 42, 1.5, '#5FF0DC', { dano: (mais(j) ? 20 : 10) * j.escalaNivel(), empurra: 190, tique: 0.3, origem: PASSIVA }); }
      }
    },
    missao: {
      iniciar(j, m) { m.dist = j.jogador.distancia; },
      atualizar(j, m) { const d = j.jogador.distancia; m.prog += (d - m.dist) / DIST_ANDAR; m.dist = d; },
      texto: (j, m) => `${(Math.floor(m.prog * 10) / 10).toFixed(1).replace('.', ',')}/${m.alvo}`,
    },
  },
  loki: {
    aoReceberDano(j) {
      if (j.fim || j.rng() > (mais(j) ? 0.8 : 0.5)) return; const p = j.jogador;
      criarClone(j, p.x, p.y, { dano: 26 * j.escalaNivel(), dur: 3 }); p.invisivel = 1; p.invT = Math.max(p.invT, 0.9);
    },
    missao: { aoAcertar(j, m, e, o) { if (o?.clone) contar(m, e); } },
  },
  iansa: {
    iniciarRun(j) { j.jogador.vento = 0; },
    atualizar(j, dt) {
      const p = j.jogador, teto = mais(j) ? 15 : 10; p.vento = p.movendo > 0 ? Math.min(teto, p.vento + dt * 1.6) : Math.max(0, p.vento - dt * 5);
      p.velBonus = Math.floor(p.vento) * 0.015; p.escudoCarga = p.vento / teto; // o arco do escudo mostra as cargas
    },
    multDano: (j) => 1 + Math.floor(j.jogador.vento) * 0.03,
    missao: { aoAcertar(j, m, e, o) { if (o?.magia?.id === 'tempestade' || o?.magia?.id === 'corrente' || o?.raio) m.prog++; } }, // todo acerto conta, inclusive saltos da cadeia e repetidos no mesmo inimigo
  },
  cronos: {
    iniciarRun(j) { j.mods.recargaDash *= 0.7; j.lentoT = 0; j.lentoCd = 0; },
    atualizar(j, dt) { // dt já vem desacelerado; a recarga conta tempo de jogo
      const p = j.jogador; j.lentoCd -= dt;
      if (j.lentoT > 0) { j.lentoT -= dt; if (j.lentoT <= 0) j.escalaTempo = 1; }
      else if (p.vida < p.vidaMax * 0.3 && j.lentoCd <= 0) { j.lentoT = mais(j) ? 2.2 : 1.1; j.lentoCd = mais(j) ? 12 : 18; j.escalaTempo = 0.4; j.efeito('nova', p.x, p.y, 260, 0.5, '#A9C4FF'); j.som('escudo'); }
    },
    missao: aoStatus('lento'),
  },
  bastet: {
    iniciarRun(j) { j.jogador.botas = 0; },
    aoDash(j) { j.jogador.botas = 1.5; },
    atualizar(j, dt) { const p = j.jogador; p.botas = Math.max(0, p.botas - dt); p.velBonus = p.botas > 0 ? 0.35 : 0; },
    aoMatar(j) { const p = j.jogador; if (p.cargas >= p.cargasMax) return; p.recarga += mais(j) ? 0.25 : 0.15; if (p.recarga >= 1) { p.cargas++; p.recarga = 0; } },
    missao: aoMatar('garras'),
  },
  shiva: {
    atualizar(j) { const p = j.jogador; p.escudoCarga = 1 - p.vida / p.vidaMax; }, // o arco mostra a fúria
    multDano(j) { const p = j.jogador; return 1 + (1 - Math.max(0, p.vida) / p.vidaMax) * (mais(j) ? 0.9 : 0.6); },
    missao: aoAcertar('danca'),
  },
  eris: {
    aoMatar(j, e, o) { if (o?.entreInimigos) j.soltar(e.x, e.y, 'essencia', mais(j) ? 4 : 2); },
    missao: { aoMatar(j, m, e, o) { if (o?.entreInimigos) m.prog++; } },
  },
  morfeu: {
    multDano(j, e) { if (!(e.sono > 0 || e.lento > 0) || j.rng() > (mais(j) ? 0.5 : 0.3)) return 1; j.efeito('impacto', e.x, e.y, 18, 0.2, '#D5CCFF'); return 2; },
    missao: aoStatus('sono'),
  },
  hefesto: {
    inicioAndar(j) {
      if (j.andar.n < 2) return; const m = j.rng.item(j.magias), v = mais(j) ? 0.12 : 0.08; m.bonus += v;
      j.texto(j.jogador.x, j.jogador.y - 50, `Peça: ${m.def.nome} +${Math.round(v * 100)}%`, '#FFB46B', 1.1);
    },
    missao: aoMatar('torreta'),
  },
  iara: {
    aoStatus(j, e, t) { if (t === 'encanto') e.encanto *= 1.4; },
    multDano: (j, e, o) => (o?.entreInimigos && mais(j) ? 1.5 : 1),
    missao: aoStatus('encanto'),
  },
};

export function criarPatrono(id, nivel = 0) { return { ...REGRAS[id], id, nivel, dados: PATROCINADORES[id] }; }

// --- Missão ---------------------------------------------------------------
// As duas opções da tela de missão, com a recompensa exata.
export function opcoesMissao(j) {
  const m = j.patrono.dados.missao;
  return [
    { dif: 'facil', nome: 'Fácil', alvo: m.facil, texto: m.texto(m.facil), recompensa: 'Você escolhe: runa rara, cura de 50% ou 30 de essência garantida.' },
    { dif: 'dificil', nome: 'Difícil', alvo: m.dificil, texto: m.texto(m.dificil), recompensa: 'Runa rara, 60 de essência garantida e favor em dobro.' },
  ];
}
export const SE_FALHAR = 'Se não cumprir, não perde nada: o progresso vira favor no fim da run.';
export function aceitarMissao(j, dif = 'facil') {
  const o = opcoesMissao(j).find((x) => x.dif === dif);
  j.missao = { ativa: true, cumprida: false, dificil: dif === 'dificil', prog: 0, alvo: o.alvo, texto: o.texto };
  j.patrono.missao.iniciar?.(j, j.missao); j.avisar('missaoAceita', dif);
}
export function ganchoMissao(j, nome, a, b, c) {
  const m = j.missao; if (!m?.ativa) return; const antes = Math.floor(m.prog);
  j.patrono.missao[nome]?.(j, m, a, b, c);
  if (Math.floor(m.prog) > antes) j.avisar('progresso', m);
  if (m.prog >= m.alvo) { m.prog = m.alvo; m.ativa = false; m.cumprida = true; j.missaoCumprida(); }
}
export function textoMissao(j) { // linha curta do HUD
  const m = j.missao; if (!m) return ''; if (m.cumprida) return 'Cumprida';
  return j.patrono.missao.texto?.(j, m) ?? `${limitar(Math.floor(m.prog), 0, m.alvo)}/${m.alvo}`;
}
