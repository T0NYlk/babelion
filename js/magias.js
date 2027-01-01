// Execução das magias do caçador: disparo por forma, projéteis, anéis, zonas, explosões e status.
// Tudo lê a spec genérica de js/runas.js; nenhuma combinação de runas tem código próprio.
import { MAGIAS } from './dados/magias.js';
import { ARENA } from './config.js';
import { TAU, Pool, dist2, limitar } from './util.js';
import { compilar } from './runas.js';
import { curar } from './jogador.js'; // N3

const TETO = { reacoes: 3, reacoesExplosao: 2, rastros: 40, projeteisParaReagir: 330, clones: 8 };
const SALTO = { alcance: 270, vel: 440, dur: 0.8, r: 7 };
const EXPLOSAO_R = 64, CLONE_R = 16, DANO_MIN_EVENTO = 11;
const CARGA_SOL = 4, TOLERANCIA_MOVER = 0.2; // segundos
const LENTO_AMPULHETA = 0.35;
const CURA_TETO = 3; // N3 — vida por segundo, somando todas as fontes de dreno

export function criarMagia(id) { return { id, def: MAGIAS[id], nivel: 1, slots: [null, null, null], spec: null, cd: 0, estado: {} }; }

const chance = (n, p) => 1 - Math.pow(1 - p, n);
export function recompilar(j, m) {
  m.spec = compilar(m.def, m.slots, { nivel: m.nivel });
  for (const f of m.spec.fases) { // objetos de origem prontos: nada é alocado por acerto
    f.origem = { magia: m, fase: f.i }; f.origemAura = { magia: m, fase: f.i, aura: true }; f.origemClone = { magia: m, fase: f.i, clone: true };
    f.chancePrisao = chance(f.prisao, 0.28); f.chanceIlusao = chance(f.ilusao, 0.22);
    f.lentoF = Math.pow(0.55, f.atraso);
  }
  const e = m.estado; e.ang ??= 0; e.carga ??= 0; e.evT ??= 0; e.rastroT = 0; e.px ??= 0; e.py ??= 0; e.raioT ??= 0; e.ecoT = 0; e.vez ??= 0;
}

// Estado de execução por partida (buffers e filas próprios).
function execucao(j) {
  const x = j._exec ??= {
    andar: -1, b1: [], b2: [], b3: [], ign: [], ign2: [], rastros: 0, clones: 0, acertoT: 0, explosaoT: 0, cura: 0, alvo: { x: 0, y: 0 },
    opc: { dano: 0, tique: 0.5, empurra: 0, magia: null, fase: 0 },
    novas: new Pool(40, () => ({ x: 0, y: 0, r: 0, t: 0, dur: 1, magia: null, fase: 0, fixa: false, acertados: [], eventos: 0, ef: null, semente: 0 })),
    explosoes: new Pool(60, () => ({ x: 0, y: 0, t: 0, magia: null, fase: 0 })),
    ecos: new Pool(60, () => ({ x: 0, y: 0, t: 0, magia: null, fase: 0, id: 0 })),
  };
  if (x.andar !== j.andar.n) { x.andar = j.andar.n; x.novas.limpar(); x.explosoes.limpar(); x.ecos.limpar(); x.clones = x.rastros = 0; }
  return x;
}

// --- Medidas comuns ---------------------------------------------------------
const SOLTAS = new Set(['salto', 'explosao', 'fragmento', 'pulso']); // golpes únicos: têm dano mínimo mesmo vindos de magias de tique fraco
const danoDe = (j, m, f) => (SOLTAS.has(f.forma) ? Math.max(DANO_MIN_EVENTO, m.def.base.dano) : m.def.base.dano) * m.spec.danoNivel * f.danoMult * j.escalaNivel();
const areaDe = (j, m, f) => f.areaMult * m.spec.areaNivel * j.mods.area;
const forcaArea = (f) => 1 + f.perfura * 0.2; // Perfurar em formas de área: o golpe é mais fundo
const intervaloDe = (j, m) => m.def.base.intervalo * m.spec.intervaloMult / j.mods.cadencia;
const tocavel = (e) => e.vivo && e.vida > 0 && !(e.nasce > 0);
// Runa Crescer: `p` = 0..1 (fração de distância ou de tempo). Sem a runa vale 1.
const cresce = (f, p, k = 0.7) => (f.crescer ? 1 + f.crescer * k * limitar(p, 0, 1) : 1);
const cresceLonge = (j, f, x, y) => (f.crescer ? cresce(f, Math.hypot(x - j.jogador.x, y - j.jogador.y) / 300) : 1);

function somAcerto(j, x) { if (x.acertoT <= 0) { x.acertoT = 0.07; j.som('acerto'); } }
function somExplosao(j, x) { if (x.explosaoT <= 0) { x.explosaoT = 0.09; j.som('explosao'); } }

// Um golpe em um inimigo: dano + status da fase. peso < 1 em golpes contínuos (tiques).
function golpear(j, e, dano, f, dx, dy, peso = 1, origem = f.origem) {
  const morreu = j.ferir(e, dano, origem), m = origem.magia;
  if (f.tormenta && m.estado.raioT <= 0) { m.estado.raioT = 0.55 / f.tormenta; raioNoAlvo(j, m, f, e.x, e.y); }
  if (f.ilusao && !origem.clone && j.rng() < f.chanceIlusao * peso) soltarIlusao(j, m, f, e.x, e.y);
  if (morreu || !e.vivo) return;
  if (f.prisao && j.rng() < f.chancePrisao * peso) e.preso = Math.max(e.preso, 0.9);
  if (f.queimadura) { e.queima = 3; e.queimaDps = Math.max(e.queimaDps, (4 + danoDe(j, m, f) * 0.22) * f.queimadura); }
  if (f.atraso) { e.lentoF = Math.min(e.lento > 0 ? e.lentoF : 1, f.lentoF); e.lento = Math.max(e.lento, 1.6); }
  if (f.vendaval) j.empurrar(e, dx, dy, 190 * f.vendaval * peso);
}

// Golpe em todos dentro do círculo; devolve quantos foram atingidos. Até `tetoR` deles disparam o evento da fase.
function golpearArea(j, x, m, f, px, py, r, dano, tetoR = TETO.reacoes, origem = f.origem) {
  const L = j.inimigosEm(px, py, r, x.b2); let ev = 0, n = 0;
  for (let i = 0; i < L.length; i++) {
    const e = L[i]; if (!tocavel(e)) continue; n++; golpear(j, e, dano, f, e.x - px, e.y - py, 1, origem);
    if (f.aoAcertar && ev < tetoR && reagir(j, x, m, f, e)) ev++;
  }
  return n;
}

function largarRastro(j, x, m, f, px, py, r, dur = 1.3) {
  if (x.rastros >= TETO.rastros) return;
  const o = x.opc; o.dano = (0.9 + danoDe(j, m, f) * 0.05) * f.rastro; o.tique = 0.4; o.empurra = 0; o.magia = m; o.fase = f.i;
  if (j.zona('rastro', px, py, r, dur, m.def.cor, o)) x.rastros++;
}

function novoProjetil(j, m, f, forma, px, py, ang, vel, r, dur) {
  const p = j.projeteis.criar(); if (!p) return null;
  p.id = j.novoId(); p.x = px; p.y = py; p.vx = Math.cos(ang) * vel; p.vy = Math.sin(ang) * vel; p.ang = ang; p.r = r; p.t = 0; p.dur = dur;
  p.forma = forma; p.cor = m.def.cor; p.magia = m; p.fase = f.i; p.dano = danoDe(j, m, f); p.perfura = f.perfura; p.acertados.length = 0; p.rastroT = 0.05; p.a = p.b = p.c = 0;
  return p;
}

// Evento de acerto da fase (ricochete, fragmentar...), em qualquer forma, a partir do inimigo atingido.
function reagir(j, x, m, f, e) {
  const g = m.spec.fases[f.aoAcertar.fase]; if (!g || j.projeteis.n > TETO.projeteisParaReagir) return false;
  return lancar(j, x, m, g, e.x, e.y, e.id);
}

// Executa uma fase (disparo, evento ou repetição) e agenda o eco dela, se houver.
function lancar(j, x, m, f, px, py, id = 0) {
  if (!LANCAR[f.forma](j, x, m, f, px, py, id)) return false;
  if (f.aoDisparar) agendarEco(x, m, f, px, py, id); // N3
  return true;
}

// Chamado por Jogo.matar. Só enfileira: a explosão acontece logo depois, sem recursão.
export function magiaMatou(j, e, origem) {
  const m = origem.magia, f = m.spec?.fases[origem.fase]; if (!f) return;
  const g = f.aoMatar && m.spec.fases[f.aoMatar.fase]; if (g) lancar(j, execucao(j), m, g, e.x, e.y, e.id);
  if (f.drenar || (f.i === 0 && f.forma === 'dreno')) curarPorMorte(j, (f.forma === 'dreno' && f.i === 0 ? 1.5 : 0) + 1.2 * f.drenar); // N3
}

// --- Clones e raios (magias, runas e passivas dos deuses do nível 2) -----------
const ORIGEM_CLONE = { magia: null, clone: true }, OPC_CLONE = { dano: 0, tique: 0.5, empurra: 0, magia: null, fase: 0 };
// Clone parado que atrai inimigos (js/inimigos.js) e explode ao toque ou ao expirar. Devolve a zona ou null no teto.
export function criarClone(j, px, py, { dano = 20, dur = 2.5, magia = null, fase = 0 } = {}) {
  const x = execucao(j); if (x.clones >= TETO.clones) return null;
  const o = OPC_CLONE; o.dano = dano; o.magia = magia; o.fase = fase;
  const z = j.zona('clone', limitar(px, ARENA.x0 + 20, ARENA.x1 - 20), limitar(py, ARENA.y0 + 20, ARENA.y1 - 20), CLONE_R, dur, magia ? magia.def.cor : '#8EE06B', o);
  if (z) { x.clones++; z.b = 0.3; } // z.b: só arma depois de um instante
  return z;
}
function soltarIlusao(j, m, f, px, py) { criarClone(j, px, py, { dano: Math.max(12, danoDe(j, m, f) * 0.9), dur: 1.8, magia: m, fase: f.i }); }

function detonarClone(j, x, z) {
  z.vivo = false; x.clones--; const m = z.magia, f = m ? m.spec.fases[z.fase] ?? m.spec.fases[0] : null, nato = f && f.forma === 'clone';
  const r = (nato ? m.def.base.raio : EXPLOSAO_R) * (f ? areaDe(j, m, f) * cresce(f, z.t / z.dur, 0.35) : j.mods.area);
  j.efeito('explosao', z.x, z.y, r, 0.32, z.cor); j.explodirParticulas(z.x, z.y, z.cor, 8, 200); somExplosao(j, x);
  if (f) { golpearArea(j, x, m, f, z.x, z.y, r, z.dano * forcaArea(f) * cresce(f, z.t / z.dur), nato ? TETO.reacoes : 0, f.origemClone); return; }
  const L = j.inimigosEm(z.x, z.y, r, x.b2); for (let i = 0; i < L.length; i++) if (tocavel(L[i])) j.ferir(L[i], z.dano, ORIGEM_CLONE);
}

// Runa Tempestade: raio extra sobre quem foi atingido. Dano simples (sem status), para não se realimentar.
function raioNoAlvo(j, m, f, px, py) {
  const r = 36 * areaDe(j, m, f), dano = 5 + danoDe(j, m, f) * 0.5, L = j.inimigosEm(px, py, r, execucao(j).b3);
  j.efeito('raioCeu', px, py, r, 0.3, '#FFD76B'); j.som('raio'); for (let i = 0; i < L.length; i++) if (tocavel(L[i])) j.ferir(L[i], dano, f.origem);
}

// --- Lançamentos: (j, x, m, f, px, py, id) → true se saiu algo -------------------
// Formas da fase 0 partem do caçador; as de evento, de (px,py), ignorando o inimigo `id`.
function zonaDe(j, x, m, f, tipo, px, py, r, dur, dano, tique) {
  const o = x.opc; o.dano = dano; o.tique = tique; o.empurra = 0; o.magia = m; o.fase = f.i; return j.zona(tipo, px, py, r, dur, m.def.cor, o);
}
function novoAnel(j, x, m, f, r, atraso) {
  const a = x.novas.criar(); if (!a) return null;
  a.magia = m; a.fase = f.i; a.r = r; a.t = -atraso; a.dur = 0.35 / f.velMult; a.acertados.length = 0; a.eventos = 0; a.ef = null; a.fixa = false; return a;
}

const LANCAR = {
  projetil(j, x, m, f) {
    const b = m.def.base, p = j.jogador, ign = x.ign; ign.length = 0;
    const alvo = j.maisProximo(p.x, p.y, b.alcance); if (!alvo) return false;
    const ang = Math.atan2(alvo.y - p.y, alvo.x - p.x), r = b.raio * areaDe(j, m, f); ign.push(alvo.id); let leque = 0;
    for (let k = 0; k < f.qtd; k++) { // alvos distintos; sem alvo sobrando, abre em leque
      let a = ang;
      if (k) { const o = j.maisProximo(p.x, p.y, b.alcance, ign); if (o) { ign.push(o.id); a = Math.atan2(o.y - p.y, o.x - p.x); } else { leque++; a = ang + 0.16 * (leque % 2 ? (leque + 1) / 2 : -leque / 2); } }
      novoProjetil(j, m, f, b.empurra ? 'lamina' : 'dardo', p.x, p.y, a, b.vel * f.velMult, r, b.dur);
    }
    return true;
  },

  nova(j, x, m, f) {
    const p = j.jogador, r = m.def.base.raio * areaDe(j, m, f) * cresce(f, 1, 0.2);
    if (!j.maisProximo(p.x, p.y, r * 1.15 + 20 + (f.persegue ? 70 : 0))) return false;
    for (let k = 0; k < f.qtd; k++) if (!novoAnel(j, x, m, f, r, 0.2 * k)) break;
    return true;
  },

  corrente(j, x, m, f) {
    const b = m.def.base, p = j.jogador, area = areaDe(j, m, f), busca = 1 + 0.5 * f.persegue;
    const inicio = x.ign2, visto = x.b1; inicio.length = 0; let saiu = false, ev = 0;
    for (let k = 0; k < f.qtd; k++) {
      let e = j.maisProximo(p.x, p.y, b.alcance * busca, inicio) ?? (k ? j.maisProximo(p.x, p.y, b.alcance * busca) : null); if (!e) break;
      let ax = p.x, ay = p.y, dano = danoDe(j, m, f); visto.length = 0; saiu = true;
      for (let s = b.saltos + f.perfura + f.persegue; e && s >= 0; s--) {
        visto.push(e.id); if (k + 1 < f.qtd) inicio.push(e.id);
        j.efeito('raio', ax, ay, 4 * area, b.dur, m.def.cor, e.x, e.y); const ex = e.x, ey = e.y;
        golpear(j, e, dano * cresceLonge(j, f, ex, ey), f, ex - ax, ey - ay); dano *= 0.93;
        if (f.rastro) largarRastro(j, x, m, f, ex, ey, 22 * area);
        if (f.aoAcertar && ev < 2 && reagir(j, x, m, f, e)) ev++;
        ax = ex; ay = ey; e = j.maisProximo(ex, ey, b.raio * area * busca, visto);
      }
    }
    return saiu;
  },

  zona(j, x, m, f) { // teia ou ampulheta (def.zona)
    const b = m.def.base, tipo = m.def.zona ?? 'teia', r = b.raio * areaDe(j, m, f); let saiu = false;
    for (let k = 0; k < f.qtd; k++) {
      if (!melhorAglomerado(j, x, m, tipo, b.alcance, r)) break;
      const z = zonaDe(j, x, m, f, tipo, x.alvo.x, x.alvo.y, r, b.dur, danoDe(j, m, f) * forcaArea(f), 0.5); if (!z) break;
      saiu = true; if (f.rastro) largarRastro(j, x, m, f, z.x, z.y, r * 1.25, 2.4);
    }
    return saiu;
  },

  clone(j, x, m, f) {
    const b = m.def.base, p = j.jogador, alvo = j.maisProximo(p.x, p.y, 420); if (!alvo) return false;
    const ang = Math.atan2(alvo.y - p.y, alvo.x - p.x); let saiu = false;
    for (let k = 0; k < f.qtd; k++) {
      const a = ang + (k % 2 ? -1 : 1) * (k ? 0.5 + k * 0.35 : 0) + (j.rng() - 0.5) * 0.5, d = b.alcance * j.rng.entre(0.8, 1.15);
      const z = criarClone(j, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, { dano: danoDe(j, m, f), dur: b.dur, magia: m, fase: f.i }); if (!z) break;
      saiu = true; if (f.rastro) largarRastro(j, x, m, f, z.x, z.y, 40 * areaDe(j, m, f), 2);
    }
    return saiu;
  },

  tempestade(j, x, m, f) {
    const b = m.def.base, p = j.jogador, L = j.inimigosEm(p.x, p.y, b.alcance * (1 + 0.25 * f.persegue), x.b1), r = b.raio * areaDe(j, m, f);
    const dano = danoDe(j, m, f) * forcaArea(f) * (1 + 0.8 * Math.min(1, p.movendo / 2)); let saiu = false;
    for (let k = 0; k < f.qtd; k++) {
      let e = null, nota = -1;
      for (let n = f.persegue ? 3 + f.persegue : 1, c = 0; c < 12 && n > 0 && L.length; c++) { // sorteia; com Perseguir, fica com o mais cercado
        const o = L[Math.floor(j.rng() * L.length)]; if (!tocavel(o)) continue; n--;
        const q = f.persegue ? j.inimigosEm(o.x, o.y, r, x.b2).length : 0; if (q > nota) { nota = q; e = o; }
      }
      if (!e) break; saiu = true;
      const px = e.x, py = e.y; j.efeito('raioCeu', px, py, r, b.dur, m.def.cor); j.som('raio'); if (f.rastro) largarRastro(j, x, m, f, px, py, r * 0.8);
      golpearArea(j, x, m, f, px, py, r, dano * cresceLonge(j, f, px, py), 1); somAcerto(j, x);
    }
    return saiu;
  },

  // Eventos -----------------------------------------------------------------
  salto(j, x, m, f, px, py, id) { // f.qtd projéteis para inimigos diferentes
    const ign = x.ign, alcance = SALTO.alcance * (f.persegue ? 1.3 : 1); ign.length = 0; ign.push(id); let alvo = null, saiu = false;
    for (let k = 0; k < f.qtd; k++) {
      const a = j.maisProximo(px, py, alcance, ign); if (a) { alvo = a; ign.push(a.id); } else if (!alvo) break;
      const ang = Math.atan2(alvo.y - py, alvo.x - px) + (a ? 0 : (j.rng() - 0.5) * 1.2);
      const p = novoProjetil(j, m, f, 'salto', px, py, ang, SALTO.vel * f.velMult, SALTO.r * areaDe(j, m, f), SALTO.dur); if (!p) break;
      p.acertados.push(id); saiu = true;
    }
    return saiu;
  },
  explosao(j, x, m, f, px, py) {
    for (let k = 0; k < f.qtd; k++) {
      const q = x.explosoes.criar(); if (!q) return k > 0;
      q.magia = m; q.fase = f.i; q.t = (0.07 + k * 0.17) / f.velMult; q.x = px + (k ? (j.rng() - 0.5) * 90 : 0); q.y = py + (k ? (j.rng() - 0.5) * 90 : 0);
    }
    return true;
  },
};

// >>> NÍVEL 3 — magias meteoro, espinhos e chuva; eventos eco e fragmentar; cura por mortes
Object.assign(LANCAR, {
  meteoro(j, x, m, f) {
    const b = m.def.base, r = b.raio * areaDe(j, m, f); let saiu = false;
    for (let k = 0; k < f.qtd; k++) {
      if (!melhorAglomerado(j, x, m, 'marca', b.alcance, r)) break;
      if (!zonaDe(j, x, m, f, 'marca', x.alvo.x, x.alvo.y, r, (b.dur + k * 0.12) / f.velMult, danoDe(j, m, f) * forcaArea(f), 9)) break; saiu = true;
    }
    return saiu;
  },
  espinhos(j, x, m, f) {
    const b = m.def.base, p = j.jogador; if (!j.maisProximo(p.x, p.y, b.alcance)) return false;
    const giro = m.estado.vez++ % 2 ? Math.PI / f.qtd : 0, r = b.raio * areaDe(j, m, f);
    for (let k = 0; k < f.qtd; k++) novoProjetil(j, m, f, 'espinho', p.x, p.y, giro + k * TAU / f.qtd, b.vel * f.velMult, r, b.dur);
    return true;
  },
  chuva(j, x, m, f) { // cada estilhaço já sai com velocidade para cair no ponto em b.dur
    const b = m.def.base, p = j.jogador, L = j.inimigosEm(p.x, p.y, b.alcance, x.b1); if (!L.length) return false;
    const gira = j.rng() * TAU, dur = b.dur / f.velMult;
    for (let k = 0; k < f.qtd; k++) {
      const e = k % 2 ? null : L[Math.floor(j.rng() * L.length)], a = gira + k * TAU / f.qtd, d = b.alcance * (0.35 + 0.5 * j.rng());
      const tx = limitar(e ? e.x : p.x + Math.cos(a) * d, ARENA.x0, ARENA.x1), ty = limitar(e ? e.y : p.y + Math.sin(a) * d, ARENA.y0, ARENA.y1);
      novoProjetil(j, m, f, 'estilhaco', p.x, p.y, Math.atan2(ty - p.y, tx - p.x), Math.hypot(tx - p.x, ty - p.y) / dur, 8 * areaDe(j, m, f), dur);
    }
    return true;
  },
  fragmento(j, x, m, f, px, py, id) {
    const gira = j.rng() * TAU, r = 6 * areaDe(j, m, f); let saiu = false;
    for (let k = 0; k < f.qtd; k++) {
      const p = novoProjetil(j, m, f, 'fragmento', px, py, gira + k * TAU / f.qtd, 380 * f.velMult, r, 0.42); if (!p) break;
      p.acertados.push(id); saiu = true;
    }
    return saiu;
  },
  pulso(j, x, m, f, px, py) { // eco das magias contínuas: um anel no lugar onde elas estavam
    for (let k = 0; k < f.qtd; k++) { const a = novoAnel(j, x, m, f, 85 * areaDe(j, m, f), 0.18 * k); if (!a) return k > 0; a.fixa = true; a.x = px; a.y = py; }
    return true;
  },
});

const ATRASO_ECO = 0.5;
function agendarEco(x, m, f, px, py, id) {
  const q = x.ecos.criar(); if (!q) return; q.x = px; q.y = py; q.id = id; q.t = ATRASO_ECO; q.magia = m; q.fase = f.aoDisparar.fase;
}
function atualizarEcos(j, x, dt) {
  const Q = x.ecos, n = Q.n;
  for (let i = 0; i < n; i++) {
    const q = Q.itens[i]; if (!q.vivo) continue; q.t -= dt; if (q.t > 0) continue; q.vivo = false;
    const f = q.magia.spec.fases[q.fase]; if (f && j.projeteis.n <= TETO.projeteisParaReagir) lancar(j, x, q.magia, f, q.x, q.y, q.id);
  }
  Q.compactar();
}
// Magias contínuas não disparam: o eco delas pulsa em intervalos.
function ecoContinuo(j, x, m, f, dt, px, py) {
  const E = m.estado; if (!f.aoDisparar || (E.ecoT -= dt) > 0 || !j.maisProximo(px, py, 130)) return;
  E.ecoT = 1.1 * m.spec.intervaloMult / j.mods.cadencia; agendarEco(x, m, f, px, py, 0);
}
function curarPorMorte(j, v) { const x = execucao(j); v = Math.min(v, x.cura); if (v > 0) { x.cura -= v; curar(j, v); } }
// <<< NÍVEL 3

function explodir(j, x, q) {
  const m = q.magia, f = m.spec.fases[q.fase]; if (!f) return;
  if (f.persegue) { const a = j.maisProximo(q.x, q.y, 110 + 50 * f.persegue); if (a) { q.x = a.x; q.y = a.y; } }
  const g = cresceLonge(j, f, q.x, q.y), r = EXPLOSAO_R * areaDe(j, m, f) * Math.sqrt(g);
  j.efeito('explosao', q.x, q.y, r, 0.32, m.def.cor); j.explodirParticulas(q.x, q.y, m.def.cor, 5, 190); somExplosao(j, x);
  if (f.rastro) largarRastro(j, x, m, f, q.x, q.y, r * 0.75);
  golpearArea(j, x, m, f, q.x, q.y, r, danoDe(j, m, f) * forcaArea(f) * g, TETO.reacoesExplosao);
}

// --- Magias contínuas: existem o tempo todo ao redor do caçador -------------------
// Magias de alvo esperam prontas (cd = 0) até haver alvo.
function pronta(j, m, dt) { m.cd -= dt; if (m.cd > 0) return false; m.cd = 0; return true; }

// Conta as entidades persistentes desta magia em um pool e descarta as que passam de `qtd`.
function contarPersistentes(P, campo, tipo, m, qtd) {
  let n = 0; for (let i = 0; i < P.n; i++) { const o = P.itens[i]; if (o.vivo && o[campo] === tipo && o.magia === m && ++n > qtd) o.vivo = false; }
  return Math.min(n, qtd);
}
const mare = (j, ritmo) => 0.5 - 0.5 * Math.cos(j.tempo * ritmo); // 0..1..0, para Crescer em formas contínuas

const MANTER = {
  orbita(j, x, m, dt) {
    const b = m.def.base, f = m.spec.fases[0], p = j.jogador, P = j.projeteis, E = m.estado, auge = mare(j, 1.9), area = areaDe(j, m, f) * cresce(f, auge, 0.4);
    for (let n = contarPersistentes(P, 'forma', 'orbita', m, f.qtd); n < f.qtd; n++) if (!novoProjetil(j, m, f, 'orbita', p.x, p.y, 0, 0, 1, 1e9)) break;
    E.ang = (E.ang + b.vel * f.velMult * dt) % TAU;
    const renova = pronta(j, m, dt); if (renova) m.cd = intervaloDe(j, m); // cada fragmento fere cada inimigo 1x por intervalo
    // Inimigo colado no caçador: a órbita se fecha para alcançá-lo.
    const aberta = b.alcance * (0.6 + 0.4 * area) * cresce(f, auge, 0.3), colado = j.maisProximo(p.x, p.y, aberta * 0.5);
    E.px += ((colado ? Math.max(18, Math.hypot(colado.x - p.x, colado.y - p.y)) : aberta) - E.px) * Math.min(1, dt * 6);
    const R = E.px, dano = danoDe(j, m, f) * forcaArea(f) * cresce(f, auge); let k = 0;
    if (f.aoDisparar) ecoContinuo(j, x, m, f, dt, p.x, p.y); // N3
    for (let i = 0; i < P.n; i++) {
      const q = P.itens[i]; if (!q.vivo || q.forma !== 'orbita' || q.magia !== m) continue;
      if (renova) q.acertados.length = 0;
      const ang = E.ang + k++ * TAU / f.qtd, bx = p.x + Math.cos(ang) * R, by = p.y + Math.sin(ang) * R; let ox = 0, oy = 0;
      if (f.persegue) { const a = j.maisProximo(bx, by, 70 + 50 * f.persegue); if (a) { ox = a.x - bx; oy = a.y - by; } }
      const s = Math.min(1, dt * 9); q.a += (ox - q.a) * s; q.b += (oy - q.b) * s;
      const nx = bx + q.a, ny = by + q.b; q.vx = (nx - q.x) / dt; q.vy = (ny - q.y) / dt; q.x = nx; q.y = ny; q.ang = ang + TAU / 4; q.r = b.raio * area; q.dano = dano; q.fase = 0; q.c -= dt;
      if (f.rastro && (q.rastroT -= dt) <= 0) { q.rastroT = 0.22; largarRastro(j, x, m, f, nx, ny, 15 * area, 0.9); }
      const L = j.inimigosEm(nx, ny, q.r, x.b1);
      for (let n = 0; n < L.length; n++) {
        const e = L[n]; if (!tocavel(e) || q.acertados.includes(e.id)) continue;
        q.acertados.push(e.id); golpear(j, e, dano, f, e.x - p.x, e.y - p.y, 0.6); somAcerto(j, x);
        if (f.aoAcertar && q.c <= 0 && reagir(j, x, m, f, e)) q.c = 0.6;
      }
    }
  },

  aura(j, x, m, dt) {
    const b = m.def.base, f = m.spec.fases[0], p = j.jogador, Z = j.zonas, E = m.estado, auge = mare(j, 1.9), R = b.raio * areaDe(j, m, f) * cresce(f, auge, 0.35);
    if (p.parado > 0) E.carga = Math.min(1, E.carga + dt / CARGA_SOL); else if (p.movendo > TOLERANCIA_MOVER || p.dashT > 0) E.carga = 0;
    for (let n = contarPersistentes(Z, 'tipo', 'sol', m, f.qtd); n < f.qtd; n++) if (!zonaDe(j, x, m, f, 'sol', p.x, p.y, R, 1e9, 0, b.intervalo)) break;
    let ox = 0, oy = 0; // Perseguir: o centro desliza em direção aos inimigos, preso ao caçador
    if (f.persegue) { const a = j.maisProximo(p.x, p.y, R * 2.4); if (a) { const d = Math.hypot(a.x - p.x, a.y - p.y) || 1, v = Math.min(d, R * (0.35 + 0.3 * f.persegue)); ox = (a.x - p.x) / d * v; oy = (a.y - p.y) / d * v; } }
    const s = Math.min(1, dt * 3.5); E.px += (ox - E.px) * s; E.py += (oy - E.py) * s;
    E.ang = (E.ang + 0.9 * f.velMult * dt) % TAU; E.evT -= dt;
    const cx = p.x + E.px, cy = p.y + E.py, tique = pronta(j, m, dt); if (tique) m.cd = intervaloDe(j, m);
    if (f.aoDisparar) ecoContinuo(j, x, m, f, dt, cx, cy); // N3
    if (f.rastro) { E.rastroT -= dt * (p.movendo > 0 ? 4 : 1); if (E.rastroT <= 0) { E.rastroT = 1.2; largarRastro(j, x, m, f, cx, cy, R * 0.5, 1.8); } }
    const dano = danoDe(j, m, f) * forcaArea(f) * (1 + 2.5 * E.carga) * cresce(f, auge); let k = 0;
    for (let i = 0; i < Z.n; i++) {
      const z = Z.itens[i]; if (!z.vivo || z.tipo !== 'sol' || z.magia !== m) continue;
      // O primeiro círculo é o principal; os extras (Dividir) orbitam na borda dele.
      if (k === 0) { z.x = cx; z.y = cy; z.r = R; } else { const a = E.ang + k * TAU / (f.qtd - 1); z.x = cx + Math.cos(a) * R; z.y = cy + Math.sin(a) * R; z.r = R * 0.62; }
      k++; z.a = E.carga; z.ang += dt * 0.4; z.t += dt;
      if (!tique) continue;
      const L = j.inimigosEm(z.x, z.y, z.r, x.b1);
      for (let n = 0; n < L.length; n++) {
        const e = L[n]; if (!tocavel(e)) continue; golpear(j, e, dano, f, e.x - p.x, e.y - p.y, 0.4, f.origemAura);
        if (f.aoAcertar && E.evT <= 0 && reagir(j, x, m, f, e)) E.evT = 0.45;
      }
    }
  },

  // >>> NÍVEL 3
  // Um feixe por alvo (zona 'feixe' de x,y até a,b). Crescer: fica mais forte enquanto segue ligado; zera quando perde o alvo.
  dreno(j, x, m, dt) {
    const b = m.def.base, f = m.spec.fases[0], p = j.jogador, Z = j.zonas, E = m.estado, T = x.alvos ??= [], ign = x.ign, alcance = b.alcance * (1 + 0.35 * f.persegue);
    T.length = ign.length = 0;
    for (let k = 0; k < f.qtd; k++) { const e = j.maisProximo(p.x, p.y, alcance, ign); if (!e) break; T.push(e); ign.push(e.id); }
    E.carga = T.length ? Math.min(1, E.carga + dt / 3) : 0; E.evT -= dt; E.rastroT -= dt;
    for (let n = contarPersistentes(Z, 'tipo', 'feixe', m, T.length); n < T.length; n++) if (!zonaDe(j, x, m, f, 'feixe', p.x, p.y, b.raio, 1e9, 0, b.intervalo)) break;
    const tique = pronta(j, m, dt); if (!T.length) return; if (tique) m.cd = intervaloDe(j, m);
    if (f.aoDisparar) ecoContinuo(j, x, m, f, dt, T[0].x, T[0].y);
    const larg = b.raio * areaDe(j, m, f) * cresce(f, E.carga), dano = danoDe(j, m, f) * (1 + 0.2 * f.persegue) * cresce(f, E.carga); let k = 0;
    for (let i = 0; i < Z.n && k < T.length; i++) {
      const z = Z.itens[i]; if (!z.vivo || z.tipo !== 'feixe' || z.magia !== m) continue;
      const e = T[k++]; z.x = p.x; z.y = p.y; z.a = e.x; z.b = e.y; z.r = larg; z.t += dt;
      if (f.rastro && E.rastroT <= 0) { E.rastroT = 0.4; largarRastro(j, x, m, f, e.x, e.y, 24 * areaDe(j, m, f)); }
      if (tique) golpearFeixe(j, x, m, f, e, larg, dano, alcance);
    }
  },
  // <<< NÍVEL 3
};
// >>> NÍVEL 3
function golpearFeixe(j, x, m, f, alvo, larg, dano, alcance) {
  const p = j.jogador, d = Math.hypot(alvo.x - p.x, alvo.y - p.y) || 1, c = (alvo.x - p.x) / d, s = (alvo.y - p.y) / d, E = m.estado;
  const ferir = (e) => { golpear(j, e, dano, f, c, s, 0.3); somAcerto(j, x); if (f.aoAcertar && E.evT <= 0 && reagir(j, x, m, f, e)) E.evT = 0.55; };
  // Quem está no caminho (ou logo atrás, com Perfurar) também é atingido: largura sempre conta, profundidade vem da runa.
  let resta = f.perfura + (larg > 9 ? 1 : 0); const P = j.inimigos;
  for (let i = 0; i < P.n && resta > 0; i++) {
    const e = P.itens[i]; if (e === alvo || !tocavel(e)) continue; const dx = e.x - p.x, dy = e.y - p.y, ao = dx * c + dy * s;
    if (ao > 0 && ao < alcance && Math.abs(dy * c - dx * s) < e.r + larg) { resta--; ferir(e); }
  }
  if (tocavel(alvo)) ferir(alvo);
}
// <<< NÍVEL 3

// Escolhe em x.alvo o centro com mais inimigos ao alcance, fugindo de onde já há zona igual desta magia.
function melhorAglomerado(j, x, m, tipo, alcance, r) {
  const p = j.jogador, C = j.inimigosEm(p.x, p.y, alcance, x.b1); let melhor = -1e9, achou = false;
  const passo = Math.max(1, Math.floor(C.length / 14));
  for (let i = 0; i < C.length; i += passo) {
    const e = C[i]; if (!tocavel(e)) continue;
    let nota = j.inimigosEm(e.x, e.y, r * 0.8, x.b2).length - dist2(e.x, e.y, p.x, p.y) / (alcance * alcance);
    for (let k = 0; k < j.zonas.n; k++) { const z = j.zonas.itens[k]; if (z.vivo && z.magia === m && z.tipo === tipo && dist2(z.x, z.y, e.x, e.y) < r * r) nota -= 5; }
    if (nota > melhor) { melhor = nota; x.alvo.x = e.x; x.alvo.y = e.y; achou = true; }
  }
  return achou;
}
// Inimigo mais próximo que ainda está além do raio `min` (o anel não precisa ir até quem já vai alcançar).
function proximoFora(j, x, y, min, max, ignorar) {
  let m = null, md = max * max; const P = j.inimigos;
  for (let i = 0; i < P.n; i++) { const e = P.itens[i]; if (!tocavel(e)) continue; const d = dist2(x, y, e.x, e.y); if (d < md && d > min * min && !ignorar.includes(e.id)) { md = d; m = e; } }
  return m;
}

// --- Entidades em andamento ------------------------------------------------------
function atualizarNovas(j, x, dt) {
  const N = x.novas;
  for (let i = 0; i < N.n; i++) {
    const a = N.itens[i]; if (!a.vivo) continue; const m = a.magia, f = m.spec.fases[a.fase]; if (!f) { a.vivo = false; continue; } a.t += dt; if (a.t < 0) continue;
    if (!a.ef) {
      if (!a.fixa) { a.x = j.jogador.x; a.y = j.jogador.y; }
      a.ef = j.efeito('nova', a.x, a.y, a.r, a.dur, m.def.cor); a.semente = a.ef ? a.ef.semente : 0; a.ef ??= a; // a.ef = a: pool de efeitos cheio
      if (f.rastro) largarRastro(j, x, m, f, a.x, a.y, a.r * 0.8, 2);
    }
    if (f.persegue) {
      const e = proximoFora(j, a.x, a.y, a.r * 0.95, a.r + 200, a.acertados);
      if (e) { const d = Math.hypot(e.x - a.x, e.y - a.y) || 1, v = (200 + 180 * f.persegue) * dt; a.x += (e.x - a.x) / d * v; a.y += (e.y - a.y) / d * v; }
      if (a.ef !== a && a.ef.vivo && a.ef.semente === a.semente) { a.ef.x = a.x; a.ef.y = a.y; }
    }
    const fr = limitar(a.t / a.dur, 0, 1), dano = danoDe(j, m, f) * forcaArea(f) * cresce(f, fr), L = j.inimigosEm(a.x, a.y, a.r * fr, x.b1);
    for (let k = 0; k < L.length; k++) {
      const e = L[k]; if (!tocavel(e) || a.acertados.includes(e.id)) continue;
      a.acertados.push(e.id); golpear(j, e, dano, f, e.x - a.x, e.y - a.y); somAcerto(j, x);
      if (f.aoAcertar && a.eventos < TETO.reacoes && reagir(j, x, m, f, e)) a.eventos++;
    }
    if (a.t >= a.dur) { a.vivo = false; a.ef = null; }
  }
  N.compactar();
}

function atualizarExplosoes(j, x, dt) {
  const Q = x.explosoes, n = Q.n; // as enfileiradas durante o laço ficam para o próximo quadro
  for (let i = 0; i < n; i++) { const q = Q.itens[i]; if (!q.vivo) continue; q.t -= dt; if (q.t <= 0) { q.vivo = false; explodir(j, x, q); } }
  Q.compactar();
}

function atualizarProjeteis(j, x, dt) {
  const P = j.projeteis, M = 60;
  for (let i = 0; i < P.n; i++) {
    const p = P.itens[i]; if (!p.vivo || p.forma === 'orbita') continue;
    const m = p.magia, f = m?.spec.fases[p.fase]; p.t += dt;
    if (f && p.forma === 'estilhaco') { voarEstilhaco(j, x, m, f, p, dt); continue; } // N3
    if (!f || p.t >= p.dur || p.x < ARENA.x0 - M || p.x > ARENA.x1 + M || p.y < ARENA.y0 - M || p.y > ARENA.y1 + M) { p.vivo = false; continue; }
    if (f.crescer) { const v = Math.hypot(p.vx, p.vy) / 300, g = cresce(f, p.t * v) / cresce(f, (p.t - dt) * v); p.r *= g; p.dano *= g; }
    if (f.persegue) {
      const a = j.maisProximo(p.x, p.y, 260, p.acertados);
      if (a) {
        let d = Math.atan2(a.y - p.y, a.x - p.x) - p.ang; d = Math.atan2(Math.sin(d), Math.cos(d));
        const g = 6.5 * f.persegue * dt, v = Math.hypot(p.vx, p.vy); p.ang += limitar(d, -g, g); p.vx = Math.cos(p.ang) * v; p.vy = Math.sin(p.ang) * v;
      }
    }
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (f.rastro && (p.rastroT -= dt) <= 0) { p.rastroT = 0.13; largarRastro(j, x, m, f, p.x, p.y, 14 + p.r * 0.6); }
    const L = j.inimigosEm(p.x, p.y, p.r, x.b1);
    for (let k = 0; k < L.length; k++) {
      const e = L[k]; if (!tocavel(e) || p.acertados.includes(e.id)) continue;
      p.acertados.push(e.id); j.efeito('impacto', p.x, p.y, 9 + p.r * 0.5, 0.16, p.cor); somAcerto(j, x);
      if (m.def.base.empurra) j.empurrar(e, p.vx, p.vy, m.def.base.empurra * (f.i ? 0.6 : 1));
      golpear(j, e, p.dano, f, p.vx, p.vy);
      if (f.aoAcertar && p.a < TETO.reacoes && reagir(j, x, m, f, e)) p.a++;
      if (--p.perfura < 0) { p.vivo = false; break; }
    }
  }
}

// >>> NÍVEL 3
// Estilhaço da Chuva: voa por cima de todos (altura em p.b) e só fere ao cair.
function voarEstilhaco(j, x, m, f, p, dt) {
  const falta = Math.max(dt, p.dur - p.t);
  if (f.persegue) {
    const a = j.maisProximo(p.x + p.vx * falta, p.y + p.vy * falta, 120 + 50 * f.persegue);
    if (a) { const k = Math.min(1, dt * 9 * f.persegue); p.vx += ((a.x - p.x) / falta - p.vx) * k; p.vy += ((a.y - p.y) / falta - p.vy) * k; p.ang = Math.atan2(p.vy, p.vx); }
  }
  p.x += p.vx * dt; p.y += p.vy * dt; p.b = Math.sin(Math.min(1, p.t / p.dur) * Math.PI) * 80;
  if (p.t < p.dur) return;
  p.vivo = false; p.b = 0; const g = cresceLonge(j, f, p.x, p.y), r = m.def.base.raio * areaDe(j, m, f) * Math.sqrt(g);
  j.efeito('explosao', p.x, p.y, r, 0.22, p.cor); if (f.rastro) largarRastro(j, x, m, f, p.x, p.y, r * 0.8);
  if (golpearArea(j, x, m, f, p.x, p.y, r, p.dano * forcaArea(f) * g, 1)) somAcerto(j, x);
}
function cairMeteoro(j, x, z, m, f) {
  const g = cresceLonge(j, f, z.x, z.y), r = z.r * Math.sqrt(g); j.efeito('meteoro', z.x, z.y, r, 0.45, z.cor); j.explodirParticulas(z.x, z.y, z.cor, 12, 240); somExplosao(j, x);
  if (f.rastro) largarRastro(j, x, m, f, z.x, z.y, r * 0.9, 2);
  golpearArea(j, x, m, f, z.x, z.y, r, z.dano * g);
}
// <<< NÍVEL 3

function deslizar(j, z, alcance, vel, dt) {
  const a = j.maisProximo(z.x, z.y, alcance); if (!a) return;
  const dx = a.x - z.x, dy = a.y - z.y, d = Math.hypot(dx, dy); if (d > 4) { const v = Math.min(d, vel * dt); z.x += dx / d * v; z.y += dy / d * v; }
}

// Zonas do caçador que vivem no chão. Tipos fora da lista (zonas inimigas) são ignorados; 'sol' e 'feixe' são das magias contínuas.
const SEM_RUNAS = {}; // zonas criadas por relíquias e passivas, sem magia dona
const MEUS = new Set(['teia', 'ampulheta', 'rastro', 'tornado', 'clone', 'marca']);
function atualizarZonas(j, x, dt) {
  const Z = j.zonas; let rastros = 0, clones = 0;
  for (let i = 0; i < Z.n; i++) if (Z.itens[i].vivo && Z.itens[i].tipo === 'clone') clones++;
  x.clones = clones;
  for (let i = 0; i < Z.n; i++) {
    const z = Z.itens[i], T = z.tipo; if (!z.vivo || !MEUS.has(T)) continue;
    z.t += dt; const m = z.magia, f = m ? m.spec.fases[z.fase] ?? m.spec.fases[0] : SEM_RUNAS, fim = z.t >= z.dur;
    if (T === 'clone') {
      z.b -= dt; if (f?.forma === 'clone') {
        if (f.persegue) deslizar(j, z, 320, 80 * f.persegue * f.velMult, dt);
        if (f.rastro && (z.a += dt) > 0.35) { z.a = 0; largarRastro(j, x, m, f, z.x, z.y, 26 * areaDe(j, m, f)); }
      }
      let toque = fim; if (!toque && z.b <= 0) { const L = j.inimigosEm(z.x, z.y, z.r, x.b1); for (let k = 0; k < L.length && !toque; k++) toque = tocavel(L[k]); }
      if (toque) detonarClone(j, x, z); continue;
    }
    if (T === 'marca') { if (fim) { z.vivo = false; cairMeteoro(j, x, z, m, f); } else if (f.persegue) deslizar(j, z, 260, 110 * f.persegue, dt); continue; } // N3
    if (fim) { z.vivo = false; continue; }
    if (T === 'rastro') rastros++;
    z.tiqueT -= dt; const tique = z.tiqueT <= 0; if (tique) z.tiqueT = z.tique;
    if (T === 'tornado' || T === 'rastro') {
      if (T === 'tornado') z.ang += dt * 9; if (!tique) continue;
      const L = j.inimigosEm(z.x, z.y, z.r, x.b1);
      for (let k = 0; k < L.length; k++) { const e = L[k]; if (!tocavel(e)) continue; if (z.empurra) j.empurrar(e, e.x - z.x, e.y - z.y, z.empurra); j.ferir(e, z.dano, f.origem); }
      continue;
    }
    // Campos: teia e ampulheta.
    const g = cresce(f, z.t / z.dur); z.b -= dt; if (f.crescer) z.r = m.def.base.raio * areaDe(j, m, f) * Math.sqrt(g);
    if (f.persegue) { deslizar(j, z, 320, 55 * f.persegue * f.velMult, dt); if (f.rastro && (z.a += dt) > 0.7) { z.a = 0; largarRastro(j, x, m, f, z.x, z.y, z.r * 0.6); } }
    const L = j.inimigosEm(z.x, z.y, z.r, x.b1), teia = T === 'teia';
    for (let k = 0; k < L.length; k++) {
      const e = L[k]; if (!tocavel(e)) continue;
      if (teia) { if (!(e.teia > 0)) e.preso = Math.max(e.preso, 0.4); e.teia = Math.max(e.teia, 0.25); }
      else { e.lentoF = Math.min(e.lento > 0 ? e.lentoF : 1, LENTO_AMPULHETA); e.lento = Math.max(e.lento, 0.3); }
      if (!tique) continue;
      if (m) golpear(j, e, z.dano * g, f, e.x - z.x, e.y - z.y, 0.4); else j.ferir(e, z.dano);
      if (f.aoAcertar && z.b <= 0 && reagir(j, x, m, f, e)) z.b = 0.9;
    }
    if (!teia) { const Q = j.projInimigos; for (let k = 0; k < Q.n; k++) { const q = Q.itens[k]; if (q.vivo && dist2(q.x, q.y, z.x, z.y) < (z.r + q.r) * (z.r + q.r)) q.lentoF = Math.min(q.lentoF, LENTO_AMPULHETA); } }
  }
  x.rastros = rastros;
}

export function atualizarMagias(j, dt) {
  const x = execucao(j); x.acertoT -= dt; x.explosaoT -= dt;
  x.cura = Math.min(CURA_TETO, x.cura + CURA_TETO * dt); // N3
  for (let i = 0; i < j.magias.length; i++) {
    const m = j.magias[i], forma = m.def.forma; m.estado.raioT -= dt;
    if (MANTER[forma]) MANTER[forma](j, x, m, dt);
    else if (pronta(j, m, dt) && lancar(j, x, m, m.spec.fases[0], j.jogador.x, j.jogador.y)) { m.cd = intervaloDe(j, m); j.som('disparo'); }
  }
  atualizarEcos(j, x, dt); // N3
  atualizarNovas(j, x, dt); atualizarExplosoes(j, x, dt); atualizarProjeteis(j, x, dt); atualizarZonas(j, x, dt);
}
