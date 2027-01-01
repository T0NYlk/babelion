// Execução das magias do caçador: disparo por forma, projéteis, anéis, zonas, explosões e status.
// Tudo lê a spec genérica de js/runas.js; nenhuma combinação de runas tem código próprio.
import { MAGIAS } from './dados/magias.js';
import { ARENA } from './config.js';
import { TAU, Pool, dist2, limitar } from './util.js';
import { compilar } from './runas.js';

const TETO = { saltosProjetil: 3, saltosNova: 3, saltosCorrente: 2, saltosExplosao: 2, rastros: 40, projeteisParaSalto: 330 };
const SALTO = { alcance: 270, vel: 440, dur: 0.8, r: 7 };
const EXPLOSAO_R = 64, DANO_MIN_EVENTO = 11;
const CARGA_SOL = 4, TOLERANCIA_MOVER = 0.2; // segundos

export function criarMagia(id) { return { id, def: MAGIAS[id], nivel: 1, slots: [null, null, null], spec: null, cd: 0, estado: {} }; }

export function recompilar(j, m) {
  m.spec = compilar(m.def, m.slots, { nivel: m.nivel });
  for (const f of m.spec.fases) { // objetos de origem prontos: nada é alocado por acerto
    f.origem = { magia: m, fase: f.i }; f.origemAura = { magia: m, fase: f.i, aura: true };
    f.chancePrisao = 1 - Math.pow(0.72, f.prisao);
  }
  const e = m.estado; e.ang ??= 0; e.carga ??= 0; e.evT ??= 0; e.rastroT = 0; e.px ??= 0; e.py ??= 0;
}

// Estado de execução por partida (buffers e filas próprios).
function execucao(j) {
  const x = j._exec ??= {
    andar: -1, b1: [], b2: [], ign: [], ign2: [], rastros: 0, acertoT: 0, explosaoT: 0, alvo: { x: 0, y: 0 },
    opc: { dano: 0, tique: 0.5, empurra: 0, magia: null, fase: 0 },
    novas: new Pool(24, () => ({ x: 0, y: 0, r: 0, t: 0, dur: 1, magia: null, fase: 0, acertados: [], eventos: 0, ef: null, semente: 0 })),
    explosoes: new Pool(60, () => ({ x: 0, y: 0, t: 0, magia: null, fase: 0 })),
  };
  if (x.andar !== j.andar.n) { x.andar = j.andar.n; x.novas.limpar(); x.explosoes.limpar(); }
  return x;
}

// --- Medidas comuns ---------------------------------------------------------
const danoDe = (j, m, f) => (f.i ? Math.max(DANO_MIN_EVENTO, m.def.base.dano) : m.def.base.dano) * m.spec.danoNivel * f.danoMult * j.escalaNivel();
const areaDe = (j, m, f) => f.areaMult * m.spec.areaNivel * j.mods.area;
const forcaArea = (f) => 1 + f.perfura * 0.2; // Perfurar em formas de área: o golpe é mais fundo
const intervaloDe = (j, m) => m.def.base.intervalo * m.spec.intervaloMult / j.mods.cadencia;
const tocavel = (e) => e.vivo && e.vida > 0 && !(e.nasce > 0);

function somAcerto(j, x) { if (x.acertoT <= 0) { x.acertoT = 0.07; j.som('acerto'); } }

// Um golpe em um inimigo: dano + status da fase. peso < 1 em golpes contínuos (tiques).
function golpear(j, e, dano, f, dx, dy, peso = 1, origem = f.origem) {
  if (j.ferir(e, dano, origem)) return;
  if (f.prisao && j.rng() < f.chancePrisao * peso) e.preso = Math.max(e.preso, 0.9);
  if (f.queimadura) { e.queima = 3; e.queimaDps = Math.max(e.queimaDps, (4 + danoDe(j, origem.magia, f) * 0.22) * f.queimadura); }
  if (f.vendaval) j.empurrar(e, dx, dy, 190 * f.vendaval * peso);
}

function largarRastro(j, x, m, f, px, py, r, dur = 1.3) {
  if (x.rastros >= TETO.rastros) return;
  const o = x.opc; o.dano = (2 + danoDe(j, m, f) * 0.1) * f.rastro; o.tique = 0.4; o.magia = m; o.fase = f.i;
  if (j.zona('rastro', px, py, r, dur, m.def.cor, o)) x.rastros++;
}

// Ricochete em qualquer forma: do inimigo atingido partem f.qtd projéteis "salto" para inimigos diferentes.
function ricochetear(j, x, m, f, e) {
  const g = m.spec.fases[f.aoAcertar.fase], ign = x.ign, P = j.projeteis; if (!g || P.n > TETO.projeteisParaSalto) return false;
  ign.length = 0; ign.push(e.id); const alcance = SALTO.alcance * (g.persegue ? 1.3 : 1); let alvo = null, saiu = false;
  for (let k = 0; k < g.qtd; k++) {
    const a = j.maisProximo(e.x, e.y, alcance, ign); if (a) { alvo = a; ign.push(a.id); } else if (!alvo) break;
    const ang = Math.atan2(alvo.y - e.y, alvo.x - e.x) + (a ? 0 : (j.rng() - 0.5) * 1.2);
    const p = novoProjetil(j, m, g, 'salto', e.x, e.y, ang, SALTO.vel * g.velMult, SALTO.r * areaDe(j, m, g), SALTO.dur); if (!p) break;
    p.acertados.push(e.id); saiu = true;
  }
  return saiu;
}

function novoProjetil(j, m, f, forma, px, py, ang, vel, r, dur) {
  const p = j.projeteis.criar(); if (!p) return null;
  p.id = j.novoId(); p.x = px; p.y = py; p.vx = Math.cos(ang) * vel; p.vy = Math.sin(ang) * vel; p.ang = ang; p.r = r; p.t = 0; p.dur = dur;
  p.forma = forma; p.cor = m.def.cor; p.magia = m; p.fase = f.i; p.dano = danoDe(j, m, f); p.perfura = f.perfura; p.acertados.length = 0; p.rastroT = 0.05; p.a = p.b = p.c = 0;
  return p;
}

function explodir(j, x, q) {
  const m = q.magia, f = m.spec.fases[q.fase]; if (!f) return;
  if (f.persegue) { const a = j.maisProximo(q.x, q.y, 110 + 50 * f.persegue); if (a) { q.x = a.x; q.y = a.y; } }
  const r = EXPLOSAO_R * areaDe(j, m, f), dano = danoDe(j, m, f) * forcaArea(f); let ev = 0;
  j.efeito('explosao', q.x, q.y, r, 0.32, m.def.cor); j.explodirParticulas(q.x, q.y, m.def.cor, 5, 190);
  if (x.explosaoT <= 0) { x.explosaoT = 0.09; j.som('explosao'); }
  if (f.rastro) largarRastro(j, x, m, f, q.x, q.y, r * 0.75);
  const L = j.inimigosEm(q.x, q.y, r, x.b2);
  for (let i = 0; i < L.length; i++) {
    const e = L[i]; if (!tocavel(e)) continue; golpear(j, e, dano, f, e.x - q.x, e.y - q.y);
    if (f.aoAcertar && ev < TETO.saltosExplosao && ricochetear(j, x, m, f, e)) ev++;
  }
}

// Chamado por Jogo.matar. Só enfileira: a explosão acontece logo depois, sem recursão.
export function magiaMatou(j, e, origem) {
  const m = origem.magia, g = m.spec?.fases[origem.fase]?.aoMatar; if (!g) return;
  const f = m.spec.fases[g.fase], x = execucao(j);
  for (let k = 0; k < f.qtd; k++) {
    const q = x.explosoes.criar(); if (!q) return;
    q.magia = m; q.fase = f.i; q.t = (0.07 + k * 0.17) / f.velMult;
    q.x = e.x + (k ? (j.rng() - 0.5) * 90 : 0); q.y = e.y + (k ? (j.rng() - 0.5) * 90 : 0);
  }
}

// --- Disparo por forma ---------------------------------------------------------
// Magias de alvo esperam prontas (cd = 0) até haver alvo.
function pronta(j, m, dt) { m.cd -= dt; if (m.cd > 0) return false; m.cd = 0; return true; }

// Mantém exatamente `qtd` entidades persistentes de um pool (fragmentos orbitais, círculos) desta magia.
function contarPersistentes(P, campo, tipo, m, qtd) {
  let n = 0; for (let i = 0; i < P.n; i++) { const o = P.itens[i]; if (o.vivo && o[campo] === tipo && o.magia === m && ++n > qtd) o.vivo = false; }
  return Math.min(n, qtd);
}

export const FORMAS = {
  projetil(j, x, m, dt) {
    if (!pronta(j, m, dt)) return;
    const b = m.def.base, f = m.spec.fases[0], p = j.jogador, ign = x.ign; ign.length = 0;
    const alvo = j.maisProximo(p.x, p.y, b.alcance); if (!alvo) return;
    const ang = Math.atan2(alvo.y - p.y, alvo.x - p.x), r = b.raio * areaDe(j, m, f); ign.push(alvo.id); let leque = 0;
    for (let k = 0; k < f.qtd; k++) { // alvos distintos; sem alvo sobrando, abre em leque
      let a = ang;
      if (k) { const o = j.maisProximo(p.x, p.y, b.alcance, ign); if (o) { ign.push(o.id); a = Math.atan2(o.y - p.y, o.x - p.x); } else { leque++; a = ang + 0.16 * (leque % 2 ? (leque + 1) / 2 : -leque / 2); } }
      novoProjetil(j, m, f, b.empurra ? 'lamina' : 'dardo', p.x, p.y, a, b.vel * f.velMult, r, b.dur);
    }
    m.cd = intervaloDe(j, m); j.som('disparo');
  },

  nova(j, x, m, dt) {
    if (!pronta(j, m, dt)) return;
    const b = m.def.base, f = m.spec.fases[0], p = j.jogador, r = b.raio * areaDe(j, m, f);
    if (!j.maisProximo(p.x, p.y, r * 1.15 + 20 + (f.persegue ? 70 : 0))) return;
    for (let k = 0; k < f.qtd; k++) {
      const a = x.novas.criar(); if (!a) break;
      a.magia = m; a.fase = 0; a.r = r; a.t = -0.2 * k; a.dur = b.dur / f.velMult; a.acertados.length = 0; a.eventos = 0; a.ef = null;
    }
    m.cd = intervaloDe(j, m); j.som('disparo');
  },

  orbita(j, x, m, dt) {
    const b = m.def.base, f = m.spec.fases[0], p = j.jogador, P = j.projeteis, E = m.estado, area = areaDe(j, m, f);
    for (let n = contarPersistentes(P, 'forma', 'orbita', m, f.qtd); n < f.qtd; n++) if (!novoProjetil(j, m, f, 'orbita', p.x, p.y, 0, 0, 1, 1e9)) break;
    E.ang = (E.ang + b.vel * f.velMult * dt) % TAU;
    const renova = pronta(j, m, dt); if (renova) m.cd = intervaloDe(j, m); // cada fragmento fere cada inimigo 1x por intervalo
    const R = b.alcance * (0.6 + 0.4 * area), dano = danoDe(j, m, f) * forcaArea(f); let k = 0;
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
        if (f.aoAcertar && q.c <= 0 && ricochetear(j, x, m, f, e)) q.c = 0.6;
      }
    }
  },

  corrente(j, x, m, dt) {
    if (!pronta(j, m, dt)) return;
    const b = m.def.base, f = m.spec.fases[0], p = j.jogador, area = areaDe(j, m, f), busca = 1 + 0.5 * f.persegue;
    const inicio = x.ign2, visto = x.b1; inicio.length = 0; let saiu = false, ev = 0;
    for (let k = 0; k < f.qtd; k++) {
      let e = j.maisProximo(p.x, p.y, b.alcance * busca, inicio) ?? (k ? j.maisProximo(p.x, p.y, b.alcance * busca) : null); if (!e) break;
      let ax = p.x, ay = p.y, dano = danoDe(j, m, f); visto.length = 0; saiu = true;
      for (let s = b.saltos + f.perfura + f.persegue; e && s >= 0; s--) {
        visto.push(e.id); if (k + 1 < f.qtd) inicio.push(e.id);
        j.efeito('raio', ax, ay, 4 * area, b.dur, m.def.cor, e.x, e.y); const ex = e.x, ey = e.y;
        golpear(j, e, dano, f, ex - ax, ey - ay); dano *= 0.93;
        if (f.rastro) largarRastro(j, x, m, f, ex, ey, 22 * area);
        if (f.aoAcertar && ev < TETO.saltosCorrente && ricochetear(j, x, m, f, e)) ev++;
        ax = ex; ay = ey; e = j.maisProximo(ex, ey, b.raio * area * busca, visto);
      }
    }
    if (saiu) { m.cd = intervaloDe(j, m); j.som('disparo'); }
  },

  zona(j, x, m, dt) {
    if (!pronta(j, m, dt)) return;
    const b = m.def.base, f = m.spec.fases[0], r = b.raio * areaDe(j, m, f), o = x.opc; let saiu = false;
    for (let k = 0; k < f.qtd; k++) {
      if (!melhorAglomerado(j, x, m, b.alcance, r)) break;
      o.dano = danoDe(j, m, f) * forcaArea(f); o.tique = 0.5; o.magia = m; o.fase = 0;
      const z = j.zona('teia', x.alvo.x, x.alvo.y, r, b.dur, m.def.cor, o); if (!z) break;
      saiu = true; if (f.rastro) largarRastro(j, x, m, f, z.x, z.y, r * 1.25, 2.4);
    }
    if (saiu) { m.cd = intervaloDe(j, m); j.som('disparo'); }
  },

  aura(j, x, m, dt) {
    const b = m.def.base, f = m.spec.fases[0], p = j.jogador, Z = j.zonas, E = m.estado, R = b.raio * areaDe(j, m, f), o = x.opc;
    if (p.parado > 0) E.carga = Math.min(1, E.carga + dt / CARGA_SOL); else if (p.movendo > TOLERANCIA_MOVER || p.dashT > 0) E.carga = 0;
    o.dano = 0; o.tique = b.intervalo; o.magia = m; o.fase = 0;
    for (let n = contarPersistentes(Z, 'tipo', 'sol', m, f.qtd); n < f.qtd; n++) if (!j.zona('sol', p.x, p.y, R, 1e9, m.def.cor, o)) break;
    let ox = 0, oy = 0; // Perseguir: o centro desliza em direção aos inimigos, preso ao caçador
    if (f.persegue) { const a = j.maisProximo(p.x, p.y, R * 2.4); if (a) { const d = Math.hypot(a.x - p.x, a.y - p.y) || 1, v = Math.min(d, R * (0.35 + 0.3 * f.persegue)); ox = (a.x - p.x) / d * v; oy = (a.y - p.y) / d * v; } }
    const s = Math.min(1, dt * 3.5); E.px += (ox - E.px) * s; E.py += (oy - E.py) * s;
    E.ang = (E.ang + 0.9 * f.velMult * dt) % TAU; E.evT -= dt;
    const cx = p.x + E.px, cy = p.y + E.py, tique = pronta(j, m, dt); if (tique) m.cd = intervaloDe(j, m);
    if (f.rastro) { E.rastroT -= dt * (p.movendo > 0 ? 4 : 1); if (E.rastroT <= 0) { E.rastroT = 1.2; largarRastro(j, x, m, f, cx, cy, R * 0.5, 1.8); } }
    const dano = danoDe(j, m, f) * forcaArea(f) * (1 + 2.5 * E.carga); let k = 0;
    for (let i = 0; i < Z.n; i++) {
      const z = Z.itens[i]; if (!z.vivo || z.tipo !== 'sol' || z.magia !== m) continue;
      // O primeiro círculo é o principal; os extras (Dividir) orbitam na borda dele.
      if (k === 0) { z.x = cx; z.y = cy; z.r = R; } else { const a = E.ang + k * TAU / (f.qtd - 1); z.x = cx + Math.cos(a) * R; z.y = cy + Math.sin(a) * R; z.r = R * 0.62; }
      k++; z.a = E.carga; z.ang += dt * 0.4; z.t += dt;
      if (!tique) continue;
      const L = j.inimigosEm(z.x, z.y, z.r, x.b1);
      for (let n = 0; n < L.length; n++) {
        const e = L[n]; if (!tocavel(e)) continue; golpear(j, e, dano, f, e.x - p.x, e.y - p.y, 0.4, f.origemAura);
        if (f.aoAcertar && E.evT <= 0 && ricochetear(j, x, m, f, e)) E.evT = 0.45;
      }
    }
  },
};

// Escolhe em x.alvo o centro com mais inimigos ao alcance, fugindo de onde já há teia desta magia.
function melhorAglomerado(j, x, m, alcance, r) {
  const p = j.jogador, C = j.inimigosEm(p.x, p.y, alcance, x.b1); let melhor = -1e9, achou = false;
  const passo = Math.max(1, Math.floor(C.length / 14));
  for (let i = 0; i < C.length; i += passo) {
    const e = C[i]; if (!tocavel(e)) continue;
    let nota = j.inimigosEm(e.x, e.y, r * 0.8, x.b2).length - dist2(e.x, e.y, p.x, p.y) / (alcance * alcance);
    for (let k = 0; k < j.zonas.n; k++) { const z = j.zonas.itens[k]; if (z.vivo && z.magia === m && z.tipo === 'teia' && dist2(z.x, z.y, e.x, e.y) < r * r) nota -= 5; }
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
    const a = N.itens[i], m = a.magia, f = m.spec.fases[0]; if (!a.vivo) continue; a.t += dt; if (a.t < 0) continue;
    if (!a.ef) {
      a.x = j.jogador.x; a.y = j.jogador.y; a.ef = j.efeito('nova', a.x, a.y, a.r, a.dur, m.def.cor); a.semente = a.ef ? a.ef.semente : 0; a.ef ??= a; // a.ef = a: pool de efeitos cheio
      if (f.rastro) largarRastro(j, x, m, f, a.x, a.y, a.r * 0.8, 2);
    }
    if (f.persegue) {
      const e = proximoFora(j, a.x, a.y, a.r * 0.95, a.r + 200, a.acertados);
      if (e) { const d = Math.hypot(e.x - a.x, e.y - a.y) || 1, v = (200 + 180 * f.persegue) * dt; a.x += (e.x - a.x) / d * v; a.y += (e.y - a.y) / d * v; }
      if (a.ef !== a && a.ef.vivo && a.ef.semente === a.semente) { a.ef.x = a.x; a.ef.y = a.y; }
    }
    const dano = danoDe(j, m, f) * forcaArea(f), L = j.inimigosEm(a.x, a.y, a.r * limitar(a.t / a.dur, 0, 1), x.b1);
    for (let k = 0; k < L.length; k++) {
      const e = L[k]; if (!tocavel(e) || a.acertados.includes(e.id)) continue;
      a.acertados.push(e.id); golpear(j, e, dano, f, e.x - a.x, e.y - a.y); somAcerto(j, x);
      if (f.aoAcertar && a.eventos < TETO.saltosNova && ricochetear(j, x, m, f, e)) a.eventos++;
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
    if (!f || p.t >= p.dur || p.x < ARENA.x0 - M || p.x > ARENA.x1 + M || p.y < ARENA.y0 - M || p.y > ARENA.y1 + M) { p.vivo = false; continue; }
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
      if (f.aoAcertar && p.a < TETO.saltosProjetil && ricochetear(j, x, m, f, e)) p.a++;
      if (--p.perfura < 0) { p.vivo = false; break; }
    }
  }
}

// Zonas do caçador que vivem no chão. Tipos desconhecidos (zonas inimigas) são ignorados; 'sol' é cuidado pela forma aura.
function atualizarZonas(j, x, dt) {
  const Z = j.zonas; let rastros = 0;
  for (let i = 0; i < Z.n; i++) {
    const z = Z.itens[i], T = z.tipo; if (!z.vivo || (T !== 'teia' && T !== 'rastro' && T !== 'tornado')) continue;
    z.t += dt; if (z.t >= z.dur) { z.vivo = false; continue; }
    if (T === 'rastro') rastros++;
    const m = z.magia, f = m ? m.spec.fases[z.fase] ?? m.spec.fases[0] : null; z.tiqueT -= dt; const tique = z.tiqueT <= 0; if (tique) z.tiqueT = z.tique;
    if (T === 'tornado') z.ang += dt * 9;
    else if (T === 'teia') {
      z.b -= dt;
      if (f.persegue) {
        const a = j.maisProximo(z.x, z.y, 320);
        if (a) { const dx = a.x - z.x, dy = a.y - z.y, d = Math.hypot(dx, dy); if (d > 4) { const v = Math.min(d, 55 * f.persegue * f.velMult * dt); z.x += dx / d * v; z.y += dy / d * v; } }
        if (f.rastro && (z.a += dt) > 0.7) { z.a = 0; largarRastro(j, x, m, f, z.x, z.y, z.r * 0.6); }
      }
    }
    if (!tique && T !== 'teia') continue;
    const L = j.inimigosEm(z.x, z.y, z.r, x.b1);
    for (let k = 0; k < L.length; k++) {
      const e = L[k]; if (!tocavel(e)) continue;
      if (T === 'teia') {
        if (!(e.teia > 0)) e.preso = Math.max(e.preso, 0.4);
        e.teia = Math.max(e.teia, 0.25); if (!tique) continue;
        golpear(j, e, z.dano, f, e.x - z.x, e.y - z.y, 0.4);
        if (f.aoAcertar && z.b <= 0 && ricochetear(j, x, m, f, e)) z.b = 0.9;
      } else {
        if (z.empurra) j.empurrar(e, e.x - z.x, e.y - z.y, z.empurra);
        j.ferir(e, z.dano, f ? f.origem : null);
      }
    }
  }
  x.rastros = rastros;
}

export function atualizarMagias(j, dt) {
  const x = execucao(j); x.acertoT -= dt; x.explosaoT -= dt;
  for (let i = 0; i < j.magias.length; i++) { const m = j.magias[i]; FORMAS[m.def.forma]?.(j, x, m, dt); }
  atualizarNovas(j, x, dt); atualizarExplosoes(j, x, dt); atualizarProjeteis(j, x, dt); atualizarZonas(j, x, dt);
}
