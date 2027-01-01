// Criaturas: criação, status, movimento, contato, projéteis inimigos e telegraphs.
// Para criar um tipo novo: dados em js/dados/inimigos.js + uma função em COMPORTAMENTOS.
import { INIMIGOS, ELITE } from './dados/inimigos.js';
import { ARENA } from './config.js';
import { limitar, TAU } from './util.js';
import { ferirJogador } from './jogador.js';
import { atualizarChefe } from './chefes.js';

const RECARGA_CONTATO = 0.7, TIQUE_QUEIMA = 0.4, INTERVALO_TEXTO = 0.35;
const vizinhos = []; // buffer da separação

// --- Criação ----------------------------------------------------------------
// Preenche todos os campos do pool (vêm sujos). `m` = multiplicadores {vida, vel, dano}.
export function novoInimigo(j, def, x, y, m, nasce = 0.5) {
  const e = j.inimigos.criar(); if (!e) return null;
  e.id = j.novoId(); e.tipo = def.id; e.def = def; e.x = x; e.y = y; e.vx = e.vy = 0; e.r = def.r;
  e.vida = e.vidaMax = def.vida * m.vida; e.dano = def.dano * m.dano; e.vel = def.vel * m.vel; e.massa = def.massa;
  e.elite = false; e.chefe = false; e.t = j.rng() * TAU; e.flash = 0; e.ang = 0; e.olhar = x > j.jogador.x ? -1 : 1;
  e.estado = 'anda'; e.estT = j.rng.entre(1.5, 3.5); e.estN = 0; e.repete = 0; e.forca = 1; e.velInv = e.alcanceInv = 0;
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
const anguloAlvo = (e) => Math.atan2(e.alvoY - e.y, e.alvoX - e.x);
export function seguirAlvo(j, e, dt, desvio = 0) {
  let v = e.vel;
  if (j.jogador.invisivel > 0) v *= 0.6;
  else if (j.andar.pressa) { v = limitar(v * 1.8, 130, 185); desvio = 0; } // os últimos correm até o caçador
  rumar(e, anguloAlvo(e) + desvio, v, dt);
}

// Trava a direção e desenha a linha que a investida vai varrer. Sem telegraph disponível, não há investida.
export function mirarInvestida(j, e, dur, alcance, vel) {
  const a = anguloAlvo(e), c = Math.cos(a), s = Math.sin(a), q = folgaToque(j);
  const ateParede = (pos, d, min, max) => (d > 1e-6 ? (max - pos) / d : d < -1e-6 ? (min - pos) / d : Infinity);
  const comp = Math.max(0, Math.min(alcance, ateParede(e.x, c, ARENA.x0 + e.r, ARENA.x1 - e.r), ateParede(e.y, s, ARENA.y0 + e.r, ARENA.y1 - e.r)));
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

// --- Comportamentos: definem e.vx/e.vy; status e colisão ficam no laço comum ----
export const COMPORTAMENTOS = {
  perseguidor: seguirAlvo,
  veloz(j, e, dt) {
    const perto = Math.hypot(e.alvoX - e.x, e.alvoY - e.y) < 70;
    seguirAlvo(j, e, dt, perto ? 0 : Math.sin(e.t * 5.5) * 0.95);
  },
  brutamontes(j, e, dt) {
    if (e.estado === 'investida') { if (investir(j, e, dt)) { e.estado = 'pausa'; e.estT = 1.1; } return; }
    e.estT -= dt;
    if (e.estado === 'anda') {
      seguirAlvo(j, e, dt);
      if (e.estT > 0 || j.jogador.invisivel > 0 || Math.hypot(e.alvoX - e.x, e.alvoY - e.y) > 360) return;
      if (!mirarInvestida(j, e, 0.8, 330, 540)) e.estT = 0.6;
    } else if (e.estado === 'mira') { if (e.estT <= 0) iniciarInvestida(j, e); }
    else { e.vx = e.vy = 0; if (e.estT <= 0) { e.estado = 'anda'; e.estT = j.rng.entre(3.5, 5); } }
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

// Alvo = caçador; se ele estiver invisível, vai até onde o viu e depois vaga.
function escolherAlvo(j, e, dt) {
  const p = j.jogador;
  if (p.invisivel <= 0) { e.alvoX = p.x; e.alvoY = p.y; return; }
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
  const P = j.inimigos, p = j.jogador;
  for (let i = 0; i < P.n; i++) {
    const e = P.itens[i]; if (!e.vivo) continue;
    e.t += dt;
    if (e.nasce > 0) { e.nasce = baixar(e.nasce, dt); continue; }
    decairStatus(j, e, dt); if (!e.vivo) continue;
    escolherAlvo(j, e, dt);
    if (e.chefe) atualizarChefe(j, e, dt); else COMPORTAMENTOS[e.tipo]?.(j, e, dt);
    if (j.fim) return;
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
}
// Dano em área de inimigo, com a mesma folga do telegraph 'circulo' de raio `r + folgaToque(j)`.
export function explodirNoCacador(j, x, y, r, dano, fonte) { return alcanca(j, x, y, r) && ferirJogador(j, dano, fonte); }
