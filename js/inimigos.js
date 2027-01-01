// Criaturas: criação, status, movimento, contato, projéteis inimigos e telegraphs.
// Para criar um tipo novo: dados em js/dados/inimigos.js + uma função em COMPORTAMENTOS.
import { INIMIGOS, ELITE } from './dados/inimigos.js';
import { ARENA } from './config.js';
import { limitar, TAU } from './util.js';
import { ferirJogador } from './jogador.js';
import { atualizarChefe } from './chefes.js';

const ALCANCE_ISCA = 300 * 300;
const RECARGA_CONTATO = 0.7, TIQUE_QUEIMA = 0.4, INTERVALO_TEXTO = 0.35;
const vizinhos = [], aliados = []; // buffers da separação e da cura
const clones = []; // zonas 'clone' vivas, refeita a cada quadro

// --- Criação ----------------------------------------------------------------
// Preenche todos os campos do pool (vêm sujos). `m` = multiplicadores {vida, vel, dano}.
export function novoInimigo(j, def, x, y, m, nasce = 0.5) {
  const e = j.inimigos.criar(); if (!e) return null;
  e.id = j.novoId(); e.tipo = def.id; e.def = def; e.x = x; e.y = y; e.vx = e.vy = 0; e.r = def.r;
  e.vida = e.vidaMax = def.vida * m.vida; e.dano = def.dano * m.dano; e.vel = def.vel * m.vel; e.massa = def.massa;
  e.elite = false; e.chefe = false; e.t = j.rng() * TAU; e.flash = 0; e.ang = 0; e.olhar = x > j.jogador.x ? -1 : 1;
  e.estado = 'anda'; e.estT = j.rng.entre(1.5, 3.5); e.estN = 0; e.repete = 0; e.forca = 1; e.velInv = e.alcanceInv = 0;
  e.ataque = ''; e.pontos = null; e.evento = false; e.isca = false; // isca: está atrás de um clone
  e.alvoX = j.jogador.x; e.alvoY = j.jogador.y; e.contatoT = 0;
  e.teia = e.preso = e.lento = 0; e.lentoF = 1; e.queima = e.queimaDps = e.queimaT = 0; e.empX = e.empY = 0;
  e.danoAcum = e.danoT = 0; e.marcaMissao = 0; e.nasce = nasce; e.xp = def.xp; e.essencia = def.essencia || 0;
  return e;
}

const mult = { vida: 1, vel: 1, dano: 1 };
export function criarInimigo(j, tipo, x, y, { elite = false } = {}) {
  const def = INIMIGOS[tipo]; if (!def) return null;
  const p = j.andar.plano; mult.vida = p?.vidaMult ?? 1; mult.vel = p?.velMult ?? 1; mult.dano = p?.danoMult ?? 1;
  const e = novoInimigo(j, def, x, y, mult); if (!e) return null;
  if (elite) {
    e.elite = true; e.r *= ELITE.escala; e.vida = e.vidaMax *= ELITE.vida; e.dano *= ELITE.dano; e.massa *= 2.5;
    e.xp *= ELITE.xp; e.essencia += ELITE.essencia;
  }
  return e;
}

// --- Regras compartilhadas ----------------------------------------------------
// Distância entre centros a partir da qual o caçador é atingido. Os telegraphs usam a mesma folga:
// com o centro do caçador fora do desenho, ele está a salvo.
export const folgaToque = (j) => j.jogador.r * 0.6;
const alcanca = (j, x, y, r) => { const p = j.jogador, dx = p.x - x, dy = p.y - y, a = r + folgaToque(j); return dx * dx + dy * dy < a * a; };

export function fatorVelocidade(e) {
  let f = e.preso > 0 ? 0 : 1;
  if (e.teia > 0) f *= 0.45;
  if (e.lento > 0) f *= e.lentoF;
  return e.chefe ? Math.max(0.5, f) : f;
}

// Vira suavemente a velocidade na direção `ang`.
function rumar(e, ang, vel, dt) {
  const k = Math.min(1, dt * 8);
  e.vx += (Math.cos(ang) * vel - e.vx) * k; e.vy += (Math.sin(ang) * vel - e.vy) * k; e.ang = ang;
}
const semAlvo = (j, e) => j.jogador.invisivel > 0 && !e.isca;
const distAlvo = (e) => Math.hypot(e.alvoX - e.x, e.alvoY - e.y);
const anguloAlvo = (e) => Math.atan2(e.alvoY - e.y, e.alvoX - e.x);
export function seguirAlvo(j, e, dt, desvio = 0) {
  let v = e.vel;
  if (semAlvo(j, e)) v *= 0.6;
  else if (j.andar.pressa) { v = limitar(v * 1.8, 130, 185); desvio = 0; } // os últimos correm até o caçador
  rumar(e, anguloAlvo(e) + desvio, v, dt);
}

// Ronda o alvo entre `min` e `max` de distância; encurralado na borda, escapa para o centro.
function rondar(j, e, dt, min, max) {
  if (j.andar.pressa || semAlvo(j, e)) { seguirAlvo(j, e, dt); return; }
  const d = distAlvo(e); let a = anguloAlvo(e);
  if (d < min) {
    let x = -Math.cos(a), y = -Math.sin(a); const m = 70;
    if (e.x < ARENA.x0 + m || e.x > ARENA.x1 - m || e.y < ARENA.y0 + m || e.y > ARENA.y1 - m) { const c = Math.atan2((ARENA.y0 + ARENA.y1) / 2 - e.y, ARENA.w / 2 - e.x); x += Math.cos(c) * 0.9; y += Math.sin(c) * 0.9; }
    a = Math.atan2(y, x);
  } else if (d < max) a += e.id % 2 ? 1.5 : -1.5;
  rumar(e, a, d < min || d > max ? e.vel : e.vel * 0.5, dt);
}

// Distância de (x,y) até a parede na direção `a`, para um corpo de raio `r`.
export function ateParede(x, y, a, r) {
  const c = Math.cos(a), s = Math.sin(a);
  const eixo = (pos, d, min, max) => (d > 1e-6 ? (max - pos) / d : d < -1e-6 ? (min - pos) / d : Infinity);
  return Math.max(0, Math.min(eixo(x, c, ARENA.x0 + r, ARENA.x1 - r), eixo(y, s, ARENA.y0 + r, ARENA.y1 - r)));
}
// Disparo em linha: o telegraph mostra exatamente a faixa que o projétil varre.
export const TIRO = { r: 7, vel: 290 };
export function mirarTiro(j, e, a, alcance, dur) {
  const q = TIRO.r + folgaToque(j);
  return j.telegraph('linha', e.x, e.y, dur, { ang: a, comp: Math.min(alcance, ateParede(e.x, e.y, a, 0)) + q, larg: 2 * q, dono: e.id });
}
export function atirar(j, e, a, alcance, dano, vel = TIRO.vel) { j.projetilInimigo(e.x, e.y, Math.cos(a) * vel, Math.sin(a) * vel, dano, TIRO.r, alcance / vel); }

// Trava a direção e desenha a linha que a investida vai varrer. Sem telegraph disponível, não há investida.
export function mirarInvestida(j, e, dur, alcance, vel) {
  const p = j.jogador, a = e.chefe ? Math.atan2(p.y - e.y, p.x - e.x) : anguloAlvo(e), q = folgaToque(j), comp = Math.min(alcance, ateParede(e.x, e.y, a, e.r));
  if (!j.telegraph('linha', e.x, e.y, dur, { ang: a, comp: comp + e.r + q, larg: 2 * (e.r + q), dono: e.id })) return false;
  e.estado = 'mira'; e.estT = dur; e.ang = a; e.velInv = vel; e.alcanceInv = comp; e.vx = e.vy = 0; j.som('telegraph');
  return true;
}
export function iniciarInvestida(j, e) { e.estado = 'investida'; e.estT = e.alcanceInv / e.velInv; e.contatoT = 0; j.som('investida'); }
// Devolve true quando a investida termina; nunca passa do fim da linha.
export function investir(j, e, dt) {
  const v = e.velInv * Math.min(1, Math.max(0, e.estT) / dt); e.estT -= dt;
  e.vx = Math.cos(e.ang) * v; e.vy = Math.sin(e.ang) * v;
  if (j.rng() < 0.5) j.particula(e.x, e.y + e.r * 0.7, -e.vx * 0.15, -e.vy * 0.15, 0.35, '#8A7BC8', 4);
  return e.estT <= 0;
}

const ALCANCE_TIRO = 430, RAIO_EXPLOSIVO = 90, RAIO_CURA = 130;
// --- Comportamentos: definem e.vx/e.vy; status e colisão ficam no laço comum ----
export const COMPORTAMENTOS = {
  perseguidor: seguirAlvo,
  veloz(j, e, dt) {
    const perto = distAlvo(e) < 70;
    seguirAlvo(j, e, dt, perto ? 0 : Math.sin(e.t * 5.5) * 0.95);
  },
  brutamontes(j, e, dt) {
    if (e.estado === 'investida') { if (investir(j, e, dt)) { e.estado = 'pausa'; e.estT = 1.1; } return; }
    e.estT -= dt;
    if (e.estado === 'anda') {
      seguirAlvo(j, e, dt);
      if (e.estT > 0 || semAlvo(j, e) || distAlvo(e) > 360) return;
      if (!mirarInvestida(j, e, 0.8, 330, 540)) e.estT = 0.6;
    } else if (e.estado === 'mira') { if (e.estT <= 0) iniciarInvestida(j, e); }
    else { e.vx = e.vy = 0; if (e.estT <= 0) { e.estado = 'anda'; e.estT = j.rng.entre(3.5, 5); } }
  },
  atirador(j, e, dt) {
    e.estT -= dt;
    if (e.estado === 'mira') { // direção travada em e.ang
      if (e.estT > 0) return;
      atirar(j, e, e.ang, ALCANCE_TIRO, e.dano); j.som('disparo'); e.estado = 'anda'; e.estT = j.rng.entre(2.4, 3.6); return;
    }
    rondar(j, e, dt, 205, 280);
    if (e.estT > 0 || semAlvo(j, e) || distAlvo(e) > 380) return;
    const a = anguloAlvo(e); if (!mirarTiro(j, e, a, ALCANCE_TIRO, 0.6)) { e.estT = 0.6; return; }
    e.estado = 'mira'; e.estT = 0.6; e.ang = a; e.vx = e.vy = 0; if (Math.abs(Math.cos(a)) > 0.1) e.olhar = Math.cos(a) > 0 ? 1 : -1;
  },
  explosivo(j, e, dt) {
    if (e.estado === 'carga') {
      e.estT -= dt; if (e.estT > 0) return;
      j.efeito('explosao', e.x, e.y, RAIO_EXPLOSIVO, 0.35, '#FF6B5E'); j.som('explosao'); e.xp = 1; j.matar(e);
      explodirNoCacador(j, e.x, e.y, RAIO_EXPLOSIVO, e.dano, e.def.nome); return;
    }
    seguirAlvo(j, e, dt);
    if (semAlvo(j, e) || distAlvo(e) > 75 || !j.telegraph('circulo', e.x, e.y, 0.8, { r: RAIO_EXPLOSIVO + folgaToque(j), dono: e.id })) return;
    e.estado = 'carga'; e.estT = 0.8; e.vx = e.vy = 0; j.som('telegraph');
  },
  curandeiro(j, e, dt) {
    e.estT -= dt;
    if (e.estado === 'cura') {
      e.vx = e.vy = 0; if (e.estT > 0) return;
      const L = j.inimigosEm(e.x, e.y, RAIO_CURA, aliados); j.efeito('cura', e.x, e.y, RAIO_CURA, 0.5, '#7BE38B'); j.som('cura');
      for (let i = 0; i < L.length; i++) { const o = L[i]; if (o.tipo !== 'curandeiro' && !o.chefe && o.nasce <= 0) o.vida = Math.min(o.vidaMax, o.vida + o.vidaMax * (o.elite ? 0.05 : 0.2)); }
      e.estado = 'anda'; e.estT = 3.2; return;
    }
    rondar(j, e, dt, 290, 370); if (e.estT <= 0) { e.estado = 'cura'; e.estT = 0.5; }
  },
};

// --- Laço ---------------------------------------------------------------------
const baixar = (v, dt) => (v > dt ? v - dt : 0);

function decairStatus(j, e, dt) {
  e.flash = baixar(e.flash, dt); e.contatoT = baixar(e.contatoT, dt);
  e.teia = baixar(e.teia, dt); e.preso = baixar(e.preso, dt); e.lento = baixar(e.lento, dt); if (!e.lento) e.lentoF = 1;
  const f = Math.exp(-6 * dt); e.empX *= f; e.empY *= f;
  e.danoT += dt;
  if (e.danoT >= INTERVALO_TEXTO && e.danoAcum >= 1) { j.texto(e.x, e.y - e.r, String(Math.round(e.danoAcum))); e.danoAcum = e.danoT = 0; }
  if (e.queima > 0) {
    e.queimaT += Math.min(dt, e.queima); e.queima = baixar(e.queima, dt);
    if (e.queimaT >= TIQUE_QUEIMA || !e.queima) { const d = e.queimaDps * e.queimaT; e.queimaT = 0; j.ferir(e, d, ORIGEM_QUEIMA); }
  }
}
const ORIGEM_QUEIMA = { magia: null, queima: true };

function listarClones(j) {
  clones.length = 0; const Z = j.zonas;
  for (let i = 0; i < Z.n; i++) { const z = Z.itens[i]; if (z.vivo && z.tipo === 'clone') clones.push(z); }
}
// Alvo = clone mais próximo (até 300 e mais perto que o caçador), senão o caçador; se ele estiver invisível, vai até onde o viu e depois vaga.
function escolherAlvo(j, e, dt) {
  const p = j.jogador, visivel = p.invisivel <= 0; e.isca = false;
  if (clones.length && (!e.chefe || e.estado === 'anda')) {
    let md = visivel ? Math.min(ALCANCE_ISCA, (p.x - e.x) ** 2 + (p.y - e.y) ** 2) : ALCANCE_ISCA;
    for (let i = 0; i < clones.length; i++) { const z = clones[i], d = (z.x - e.x) ** 2 + (z.y - e.y) ** 2; if (d < md) { md = d; e.isca = true; e.alvoX = z.x; e.alvoY = z.y; } }
    if (e.isca) return;
  }
  if (visivel) { e.alvoX = p.x; e.alvoY = p.y; return; }
  if (j.rng() < dt * 1.5 || Math.hypot(e.alvoX - e.x, e.alvoY - e.y) < 30) { e.alvoX = j.rng.entre(ARENA.x0, ARENA.x1); e.alvoY = j.rng.entre(ARENA.y0, ARENA.y1); }
}

function separar(j, e, dt) {
  const v = j.inimigosEm(e.x, e.y, e.r, vizinhos); let sx = 0, sy = 0;
  for (let i = 0, n = 0; i < v.length && n < 8; i++) {
    const o = v[i]; if (o === e || o.nasce > 0) continue; n++;
    let dx = e.x - o.x, dy = e.y - o.y, d = Math.hypot(dx, dy);
    if (d < 0.01) { dx = Math.cos(e.id); dy = Math.sin(e.id); d = 1; }
    const k = Math.max(0, (e.r + o.r) * 0.92 - d) * o.massa / (e.massa + o.massa) / d; sx += dx * k; sy += dy * k;
  }
  const m = Math.hypot(sx, sy), max = 160 * dt; if (m > max) { sx *= max / m; sy *= max / m; }
  e.x += sx; e.y += sy;
}

export function atualizarInimigos(j, dt) {
  const P = j.inimigos, p = j.jogador; listarClones(j);
  atualizarZonasHostis(j, dt); if (j.fim) return;
  for (let i = 0; i < P.n; i++) {
    const e = P.itens[i]; if (!e.vivo) continue;
    e.t += dt;
    if (e.nasce > 0) { e.nasce = baixar(e.nasce, dt); continue; }
    decairStatus(j, e, dt); if (!e.vivo) continue;
    escolherAlvo(j, e, dt);
    if (e.chefe) atualizarChefe(j, e, dt); else COMPORTAMENTOS[e.tipo]?.(j, e, dt);
    if (j.fim) return; if (!e.vivo) continue; // o explosivo morre ao detonar
    // Quem mira ou investe não pode ser deslocado: o telegraph tem de dizer a verdade.
    const firme = e.estado === 'mira' || e.estado === 'investida' || e.estado === 'carga', f = fatorVelocidade(e);
    if (firme) e.empX = e.empY = 0; else if (f > 0) separar(j, e, dt);
    e.x = limitar(e.x + (e.vx * f + e.empX) * dt, ARENA.x0 + e.r, ARENA.x1 - e.r);
    e.y = limitar(e.y + (e.vy * f + e.empY) * dt, ARENA.y0 + e.r, ARENA.y1 - e.r);
    if (Math.abs(e.vx) > 8) e.olhar = e.vx > 0 ? 1 : -1;
    if (e.contatoT <= 0 && p.invT <= 0 && p.invisivel <= 0 && alcanca(j, e.x, e.y, e.r)) {
      e.contatoT = RECARGA_CONTATO; ferirJogador(j, e.dano, e.def.nome); if (j.fim) return;
    }
  }
}

// Zonas dos chefes. teiaInimiga: prende uma vez e some (dash atravessa e liberta).
// onda: anel que cresce; z.a = espessura, z.ang = centro do vão, z.b = meia-largura do vão (rad), z.tique = velocidade, z.fase = 1 depois de atingir.
export function atualizarZonasHostis(j, dt) {
  const Z = j.zonas, p = j.jogador;
  for (let i = 0; i < Z.n; i++) {
    const z = Z.itens[i]; if (!z.vivo || (z.tipo !== 'teiaInimiga' && z.tipo !== 'onda')) continue;
    z.t += dt; if (z.t >= z.dur) { z.vivo = false; continue; }
    const dx = p.x - z.x, dy = p.y - z.y, d = Math.hypot(dx, dy);
    if (z.tipo === 'teiaInimiga') {
      if (z.fase || p.dashT > 0 || d > z.r) continue;
      z.fase = 1; p.preso = Math.max(p.preso, 1); z.dur = z.t + 1; continue; // some junto com a soltura
    }
    z.r += z.tique * dt; if (z.fase || p.invT > 0 || Math.abs(d - z.r) > z.a / 2 + folgaToque(j)) continue;
    const a = Math.atan2(dy, dx) - z.ang; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) <= z.b) continue;
    z.fase = 1; ferirJogador(j, z.dano, 'Onda sonora'); if (j.fim) return;
    p.empX += dx / (d || 1) * z.empurra; p.empY += dy / (d || 1) * z.empurra;
  }
}

export function atualizarProjInimigos(j, dt) {
  const P = j.projInimigos, p = j.jogador;
  for (let i = 0; i < P.n; i++) {
    const q = P.itens[i]; if (!q.vivo) continue;
    q.t += dt; q.x += q.vx * q.lentoF * dt; q.y += q.vy * q.lentoF * dt;
    q.lentoF = 1; // zonas que desaceleram reaplicam a cada quadro (rodam antes, em atualizarMagias)
    if (q.t >= q.dur || q.x < ARENA.x0 - q.r || q.x > ARENA.x1 + q.r || q.y < ARENA.y0 - q.r || q.y > ARENA.y1 + q.r) { q.vivo = false; continue; }
    if (p.invT <= 0 && alcanca(j, q.x, q.y, q.r)) { q.vivo = false; ferirJogador(j, q.dano, 'Projétil'); if (j.fim) return; }
  }
}

export function atualizarTelegraphs(j, dt) {
  const T = j.telegraphs;
  for (let i = 0; i < T.n; i++) { const g = T.itens[i]; if (!g.vivo) continue; g.t += dt; if (g.t >= g.dur) g.vivo = false; }
}

export function inimigoMorreu(j, e) {
  const T = j.telegraphs;
  for (let i = 0; i < T.n; i++) if (T.itens[i].dono === e.id) T.itens[i].vivo = false;
  if (!e.chefe) return;
  const Z = j.zonas; for (let i = 0; i < Z.n; i++) { const z = Z.itens[i]; if (z.tipo === 'teiaInimiga' || z.tipo === 'onda') z.vivo = false; }
}
// Dano em área de inimigo, com a mesma folga do telegraph 'circulo' de raio `r + folgaToque(j)`.
export function explodirNoCacador(j, x, y, r, dano, fonte) { return alcanca(j, x, y, r) && ferirJogador(j, dano, fonte); }
