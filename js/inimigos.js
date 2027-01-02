// Criaturas: criação, status, movimento, contato, projéteis inimigos e telegraphs.
// Para criar um tipo novo: dados em js/dados/inimigos.js + uma função em COMPORTAMENTOS.
import { INIMIGOS, ELITE } from './dados/inimigos.js';
import { moverMensageiro } from './mensageiro.js';
import { naTela, pontoNaTela, prenderNaTela } from './camera.js';
import { ARENA } from './config.js';
import { limitar, TAU } from './util.js';
import { ferirJogador } from './jogador.js';
import { atualizarChefe } from './chefes.js';
import { criarComportamentos3 } from './criaturas3.js';

const ALCANCE_ISCA = 300 * 300, ALCANCE_BRIGA = 340, ALTO = 18; // acima de ALTO (px de voo) o corpo não toca o caçador
const RECARGA_CONTATO = 0.7, TIQUE_QUEIMA = 0.4, INTERVALO_TEXTO = 0.35;
const vizinhos = [], aliados = []; // buffers da separação e dos efeitos em aliados
const ISCAS = new Set(['clone', 'historias', 'mascaras']), clones = []; // zonas que atraem inimigos; lista refeita a cada quadro

// --- Criação ----------------------------------------------------------------
// Preenche todos os campos do pool (vêm sujos). `m` = multiplicadores {vida, vel, dano}.
export function novoInimigo(j, def, x, y, m, nasce = 0.5) {
  const e = j.inimigos.criar(); if (!e) return null;
  e.id = j.novoId(); e.tipo = def.id; e.def = def; e.x = x; e.y = y; e.vx = e.vy = 0; e.r = def.r;
  e.vida = e.vidaMax = def.vida * m.vida; e.dano = def.dano * m.dano; e.vel = def.vel * m.vel; e.massa = def.massa;
  e.elite = false; e.chefe = false; e.raro = false; e.t = j.rng() * TAU; e.flash = 0; e.ang = 0; e.olhar = x > j.jogador.x ? -1 : 1;
  e.estado = 'anda'; e.estT = j.rng.entre(1.5, 3.5); e.estN = 0; e.repete = 0; e.forca = 1; e.velInv = e.alcanceInv = 0;
  e.ataque = ''; e.pontos = null; e.evento = false; e.isca = false; // isca: está atrás de um clone
  e.alvoX = j.jogador.x; e.alvoY = j.jogador.y; e.contatoT = 0;
  e.teia = e.preso = e.lento = 0; e.lentoF = 1; e.queima = e.queimaDps = e.queimaT = e.gelo = e.sono = e.cego = e.marca = e.encanto = e.discordia = 0; e.marcaMult = 1; e.queimaO = e.encantoO = e.discordiaO = null; e.contado = ''; e.empX = e.empY = 0;
  e.alt = e.altV = def.alt || 0; e.oculto = e.ocuV = 0; e.escudoAng = null; e.fase2 = false; e.asas = e.cab = e.cabX = e.cabY = e.cabAlt = 0; // asas do Lamassu (0..1) e cabeça do Dullahan (0 na mão, 1 no ar, 2 no chão, 3 voltando); altV/ocuV: para onde alt e oculto deslizam
  e.animo = e.semDano = e.sonoT = e.brigaT = e.buscaT = 0; e.vidaVista = e.vida; e.presa = null; e.presaId = 0; e.brigaO = e.brigaDe = null; e.filho = false; e.x0 = e.y0 = e.x1 = e.y1 = 0;
  e.danoAcum = e.danoT = 0; e.marcaMissao = 0; e.nasce = nasce; e.xp = def.xp; e.essencia = def.essencia || 0;
  if (!j.conhecidos.has(def.id)) { j.conhecidos.add(def.id); j.avisar('visto', def.id); }
  return e;
}

// Ponto mais perto de (x, y) onde ninguém está: anéis cada vez maiores, sem sorteio. Lotado, fica no menos apertado.
const lugar = { x: 0, y: 0 }, FOLGA_NASCER = 1.1, LONGE = 220; // LONGE: o mesmo DIST_SURGIR de js/andares.js
function aperto(j, x, y, r) { // 1 ou mais = livre; conta também quem ainda está nascendo
  const P = j.inimigos; let pior = 9;
  for (let i = 0; i < P.n; i++) { const o = P.itens[i]; if (o.vivo) pior = Math.min(pior, Math.hypot(o.x - x, o.y - y) / ((o.r + r) * FOLGA_NASCER)); }
  return pior;
}
export function lugarLivre(j, x, y, r) {
  let melhor = -1; const p = j.jogador, perto = Math.min(Math.hypot(x - p.x, y - p.y), LONGE);
  for (let anel = 0, k = 0; anel < 8; k + 1 < anel * 6 ? k++ : (anel++, k = 0)) {
    const a = anel ? k * TAU / (anel * 6) + anel * 0.39 : 0, d = anel * r * 1.6, px = limitar(x + Math.cos(a) * d, ARENA.x0 + r, ARENA.x1 - r), py = limitar(y + Math.sin(a) * d, ARENA.y0 + r, ARENA.y1 - r);
    if (anel && Math.hypot(px - p.x, py - p.y) < perto - 1) continue; // nunca mais perto do caçador do que o pedido
    const q = aperto(j, px, py, r); if (q > melhor) { melhor = q; lugar.x = px; lugar.y = py; } if (q >= 1) return lugar;
  }
  return lugar;
}

const mult = { vida: 1, vel: 1, dano: 1 };
export function criarInimigo(j, tipo, x, y, { elite = false } = {}) {
  const def = INIMIGOS[tipo]; if (!def) return null;
  const p = j.andar.plano; mult.vida = p?.vidaMult ?? 1; mult.vel = p?.velMult ?? 1; mult.dano = p?.danoMult ?? 1;
  lugarLivre(j, x, y, def.r * (elite ? ELITE.escala : 1)); const e = novoInimigo(j, def, lugar.x, lugar.y, mult); if (!e) return null;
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
  if (e.animo > 0) f *= 1.4; // assobio do Curupira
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
function rondar(j, e, dt, min, max, giro = 0.5) { // giro = fração da velocidade enquanto circula
  if (j.andar.pressa || semAlvo(j, e)) { seguirAlvo(j, e, dt); return; }
  const d = distAlvo(e); let a = anguloAlvo(e);
  if (d < min) {
    let x = -Math.cos(a), y = -Math.sin(a); const m = 70;
    if (e.x < ARENA.x0 + m || e.x > ARENA.x1 - m || e.y < ARENA.y0 + m || e.y > ARENA.y1 - m) { const c = Math.atan2((ARENA.y0 + ARENA.y1) / 2 - e.y, ARENA.w / 2 - e.x); x += Math.cos(c) * 0.9; y += Math.sin(c) * 0.9; }
    a = Math.atan2(y, x);
  } else if (d < max) a += e.id % 2 ? 1.5 : -1.5;
  rumar(e, a, d < min || d > max ? e.vel : e.vel * giro, dt);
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
// Todo projétil de criatura nasce aqui: guia = rad/s com que persegue; bomba = raio da queda (voa por cima de tudo); alt = altura para o desenho.
export function soltarProjetil(j, e, x, y, vx, vy, dano, r, dur, cor) { const q = j.projetilInimigo(x, y, vx, vy, dano, r, dur, cor); if (q) { q.guia = q.bomba = q.alt = 0; q.fonte = e.def.nome; } return q; }
export function atirar(j, e, a, alcance, dano, vel = TIRO.vel) { return soltarProjetil(j, e, e.x, e.y, Math.cos(a) * vel, Math.sin(a) * vel, dano, TIRO.r, alcance / vel); }
export function fogoFatuo(j, e, a, dano, vel = 105, dur = 4.5) { const q = soltarProjetil(j, e, e.x, e.y, Math.cos(a) * vel, Math.sin(a) * vel, dano, 9, dur, '#7FD0FF'); if (q) q.guia = 1.6; return q; }
// Tiro em arco: o círculo no chão marca a queda e continua valendo mesmo que o atirador caia.
export function lancarBomba(j, e, x, y, r, dur, dano, cor = '#FFD27A') {
  x = limitar(x, ARENA.x0 + 10, ARENA.x1 - 10); y = limitar(y, ARENA.y0 + 10, ARENA.y1 - 10);
  if (j.projInimigos.n >= j.projInimigos.max || !j.telegraph('circulo', x, y, dur, { r: r + folgaToque(j) })) return false;
  const q = soltarProjetil(j, e, e.x, e.y, (x - e.x) / dur, (y - e.y) / dur, dano, 10, dur, cor); q.bomba = r; return true;
}

// Trava a direção e desenha a linha que a investida vai varrer. Sem telegraph disponível, não há investida.
export function mirarInvestida(j, e, dur, alcance, vel) {
  const a = anguloAlvo(e), q = folgaToque(j), comp = Math.min(alcance, ateParede(e.x, e.y, a, e.r));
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

// --- Golpes com aviso --------------------------------------------------------------
// Marca um círculo ou uma linha presos ao dono (somem se ele cair). Sem telegraph livre devolvem false e não há golpe.
export const marcarCirculo = (j, e, x, y, r, dur) => !!j.telegraph('circulo', x, y, dur, { r: r + folgaToque(j), dono: e.id });
export function marcarLinha(j, e, a, comp, larg, dur) { e.ang = a; if (Math.abs(Math.cos(a)) > 0.1) e.olhar = Math.cos(a) > 0 ? 1 : -1; return !!j.telegraph('linha', e.x, e.y, dur, { ang: a, comp, larg, dono: e.id }); }
// Golpe instantâneo ao longo da linha marcada: fere se o centro do caçador estiver dentro do desenho.
export function golpeLinha(j, e, a, comp, larg, dano, cor = '#FFD9CF') {
  const p = j.jogador, c = Math.cos(a), s = Math.sin(a), dx = p.x - e.x, dy = p.y - e.y, ao = dx * c + dy * s;
  j.efeito('golpeLinha', e.x, e.y, larg / 2, 0.28, cor, e.x + c * comp, e.y + s * comp); for (let i = 1; i < 7; i++) j.particula(e.x + c * comp * i / 6, e.y + s * comp * i / 6, c * 60, s * 60, 0.3, cor, 4);
  return ao >= 0 && ao <= comp && Math.abs(dy * c - dx * s) <= larg / 2 && ferirJogador(j, dano, e.def.nome);
}
export function golpeCirculo(j, e, x, y, r, dano, cor = '#FF6B5E') { j.efeito('explosao', x, y, r, 0.35, cor); j.som('explosao'); return explodirNoCacador(j, x, y, r, dano, e.def.nome); }
// Salto em arco até (x,y): o círculo marca a queda; no ar o corpo não toca ninguém.
export function saltar(j, e, x, y, r, dur) {
  x = limitar(x, ARENA.x0 + e.r, ARENA.x1 - e.r); y = limitar(y, ARENA.y0 + e.r, ARENA.y1 - e.r); if (!marcarCirculo(j, e, x, y, r, dur)) return false;
  e.estado = 'salto'; e.estT = e.forcaSalto = dur; e.x0 = e.x; e.y0 = e.y; e.x1 = x; e.y1 = y; e.vx = e.vy = 0; e.olhar = x > e.x ? 1 : -1; j.som('telegraph'); return true;
}
export function voar(j, e, dt, altura) { // true ao pousar
  e.estT -= dt; const k = limitar((1 - Math.max(0, e.estT) / e.forcaSalto - 0.25) / 0.75, 0, 1); // o primeiro quarto é o agachamento
  e.x = e.x0 + (e.x1 - e.x0) * k; e.y = e.y0 + (e.y1 - e.y0) * k; e.alt = e.altV = Math.sin(k * Math.PI) * altura;
  if (e.estT > 0) return false; e.alt = 0; e.altV = e.def.alt || 0; return true;
}
// Ponto livre em volta do alvo, entre dmin e dmax do caçador. Resultado em destino.x/y.
export const destino = { x: 0, y: 0 };
export function sortearDestino(j, x, y, dmin, dmax) {
  const p = j.jogador;
  for (let i = 0; i < 8; i++) {
    const a = j.rng() * TAU, d = j.rng.entre(dmin, dmax); destino.x = limitar(x + Math.cos(a) * d, ARENA.x0 + 30, ARENA.x1 - 30); destino.y = limitar(y + Math.sin(a) * d, ARENA.y0 + 30, ARENA.y1 - 30);
    if (Math.hypot(destino.x - p.x, destino.y - p.y) >= dmin * 0.95) return true;
  }
  return false;
}
function reaparecer(j, e, dmin, dmax) { // só enquanto está oculto
  if (sortearDestino(j, e.alvoX, e.alvoY, dmin, dmax)) { e.x = destino.x; e.y = destino.y; }
  e.ocuV = 0; e.contatoT = 0.6; j.explodirParticulas(e.x, e.y, '#D9CCFF', 6, 90);
}
function sumir(j, e, t) { e.estado = 'some'; e.estT = t; e.ocuV = 1; e.vx = e.vy = 0; j.explodirParticulas(e.x, e.y, '#D9CCFF', 6, 90); }
const pausar = (e, t) => { e.estado = 'pausa'; e.estT = t; e.vx = e.vy = 0; };
function descansar(j, e, a, b) { e.vx = e.vy = 0; if (e.estT <= 0) { e.estado = 'anda'; e.estT = j.rng.entre(a, b); } }
function chamarVizinhos(j, e, raio) { const L = j.inimigosEm(e.x, e.y, raio, aliados); let n = 0; for (let i = 0; i < L.length; i++) { const o = L[i]; if (o !== e && o.tipo === e.tipo && o.nasce <= 0 && o.estado === 'anda' && !(o.encanto > 0)) { n++; o.estT = Math.min(o.estT, j.rng.entre(0.05, 0.6)); } } return n; }

// Molde de quem anda, avisa, golpeia e respira. armar(j,e) desenha o aviso; golpear(j,e) devolve o aviso seguinte (s) quando emenda outro golpe.
const golpista = ({ alcance, recarga, aviso, pausa, andar = seguirAlvo, armar, golpear }) => (j, e, dt) => {
  e.estT -= dt;
  if (e.estado === 'anda') {
    andar(j, e, dt); if (e.estT > 0 || semAlvo(j, e) || distAlvo(e) > alcance) return;
    e.estN = 0; if (!armar(j, e)) { e.estT = 0.6; return; }
    e.estado = 'carga'; e.estT = aviso; e.vx = e.vy = 0; j.som('telegraph');
  } else if (e.estado === 'carga') { if (e.estT > 0) return; const mais = golpear(j, e); if (mais > 0) e.estT = mais; else pausar(e, pausa); }
  else descansar(j, e, recarga[0], recarga[1]);
};
const investidor = ({ alcance, aviso, comp, vel, pausa, recarga, andar = seguirAlvo, pode = null }) => (j, e, dt) => {
  if (e.estado === 'investida') { if (investir(j, e, dt)) pausar(e, pausa); return; }
  e.estT -= dt;
  if (e.estado === 'anda') {
    andar(j, e, dt); if (e.estT > 0 || semAlvo(j, e) || distAlvo(e) > alcance || (pode && !pode(j, e))) return;
    if (!mirarInvestida(j, e, aviso, comp, vel)) e.estT = 0.6;
  } else if (e.estado === 'mira') { if (e.estT <= 0) iniciarInvestida(j, e); }
  else descansar(j, e, recarga[0], recarga[1]);
};
const ronda = (min, max, giro) => (j, e, dt) => rondar(j, e, dt, min, max, giro);
const serpear = (j, e, dt) => seguirAlvo(j, e, dt, distAlvo(e) < 70 ? 0 : Math.sin(e.t * 5.5) * 0.95);
const pesado = investidor({ alcance: 360, aviso: 0.8, comp: 330, vel: 540, pausa: 1.1, recarga: [3.5, 5] });
const jaguar = investidor({ alcance: 260, aviso: 0.5, comp: 250, vel: 540, pausa: 0.6, recarga: [1.8, 2.8] });
const mergulhoHarpia = investidor({ alcance: 330, aviso: 0.65, comp: 380, vel: 560, pausa: 0.6, recarga: [2.8, 4.4], andar: ronda(150, 210, 0.9) });
const boteLobo = investidor({ alcance: 250, aviso: 0.55, comp: 240, vel: 500, pausa: 0.5, recarga: [2.2, 3.6], andar: ronda(140, 200, 0.85), pode(j, e) { if (chamarVizinhos(j, e, 170) || j.andar.pressa) return true; e.estT = 0.5; return false; } });
const redemoinho = investidor({ alcance: 330, aviso: 0.6, comp: 430, vel: 330, pausa: 0, recarga: [2.4, 3.8] });
const estocada = golpista({ alcance: 140, recarga: [1.6, 2.6], aviso: 0.65, pausa: 0.9, armar: (j, e) => marcarLinha(j, e, anguloAlvo(e), 165, 40, 0.65), golpear: (j, e) => { golpeLinha(j, e, e.ang, 165, 40, e.dano); } });
const esmagar = golpista({ alcance: 115, recarga: [1.8, 2.8], aviso: 0.9, pausa: 1.2, armar: (j, e) => marcarCirculo(j, e, e.x, e.y, 100, 0.9), golpear: (j, e) => { golpeCirculo(j, e, e.x, e.y, 100, e.dano, '#9FD8C0'); } });

// --- Comportamentos: definem e.vx/e.vy; status e colisão ficam no laço comum ----
export const COMPORTAMENTOS = {
  perseguidor: seguirAlvo,
  veloz: serpear,
  // Akan
  sasabonsam: golpista({
    alcance: 265, recarga: [3, 4.4], aviso: 0.8, pausa: 1, armar: (j, e) => marcarLinha(j, e, anguloAlvo(e), 290, 46, 0.8),
    golpear: (j, e) => { if (golpeLinha(j, e, e.ang, 290, 46, e.dano * 0.7, '#C9874A')) puxar(j, e, 150); },
  }),
  mmoatia(j, e, dt) {
    e.estT -= dt;
    if (e.estado === 'some') {
      if (e.estT > 0) return; reaparecer(j, e, 115, 165); e.estado = 'anda'; e.estT = j.rng.entre(2.6, 4.2); e.estN++;
      if (e.estN === 2 && !e.filho) { const o = criarInimigo(j, 'mmoatia', e.x + e.r * 2 * e.olhar, e.y); if (o) { o.filho = true; o.evento = e.evento; o.nasce = 0.8; o.contatoT = 0.6; j.efeito('cura', e.x, e.y, 50, 0.4, '#E8B84B'); } }
      return;
    }
    serpear(j, e, dt); if (e.estT <= 0 && !semAlvo(j, e)) { sumir(j, e, 0.35); chamarVizinhos(j, e, 130); } // o bando pisca junto
  },
  adze: golpista({
    alcance: Infinity, recarga: [2.6, 3.6], aviso: 0.5, pausa: 0.1, andar: ronda(290, 370), armar: () => true,
    golpear(j, e) {
      const L = j.inimigosEm(e.x, e.y, RAIO_CURA, aliados); j.efeito('cura', e.x, e.y, RAIO_CURA, 0.5, '#7BE38B'); j.som('cura');
      for (let i = 0; i < L.length; i++) { const o = L[i]; if (o.tipo !== 'adze' && !o.chefe && o.nasce <= 0 && !(o.encanto > 0)) o.vida = Math.min(o.vidaMax, o.vida + o.vidaMax * (o.elite ? 0.05 : 0.2)); }
    },
  }),
  // Xintoísta
  oni: golpista({ // pancada dupla: a segunda sai no rumo em que o caçador estiver
    alcance: 130, recarga: [2, 3], aviso: 0.75, pausa: 1.1, armar: (j, e) => marcarLinha(j, e, anguloAlvo(e), 150, 92, 0.75),
    golpear(j, e) { golpeLinha(j, e, e.ang, 150, 92, e.dano, '#FFB08A'); j.som('explosao'); return e.estN++ < 1 && !j.fim && marcarLinha(j, e, anguloAlvo(e), 150, 92, 0.6) ? 0.6 : 0; },
  }),
  tengu(j, e, dt) {
    e.estT -= dt;
    if (e.estado === 'anda') { rondar(j, e, dt, 180, 260); if (e.estT <= 0 && !semAlvo(j, e) && distAlvo(e) < 420) sumir(j, e, 0.4); }
    else if (e.estado === 'some') {
      if (e.estT > 0) return; reaparecer(j, e, 190, 250); e.ang = anguloAlvo(e);
      e.repete = e.olhar * 0.3; const a = mirarTiro(j, e, e.ang, 400, 0.65), b = mirarTiro(j, e, e.ang + e.repete, 400, 0.65); e.estN = (a ? 1 : 0) + (b ? 2 : 0); e.estado = 'carga'; e.estT = 0.65; j.som('telegraph'); // uma no alvo, outra ao lado
    } else if (e.estado === 'carga') { if (e.estT > 0) return; if (e.estN & 1) atirar(j, e, e.ang, 400, e.dano); if (e.estN & 2) atirar(j, e, e.ang + e.repete, 400, e.dano); j.som('disparo'); pausar(e, 0.4); }
    else descansar(j, e, 2.8, 4.2);
  },
  kitsune: golpista({
    alcance: 380, recarga: [3.4, 4.8], aviso: 0.5, pausa: 0.3, andar: ronda(210, 290), armar: () => true,
    golpear(j, e) { fogoFatuo(j, e, anguloAlvo(e) + (e.id % 2 ? 0.7 : -0.7), e.dano); j.som('disparo'); },
  }),
  // Mexica
  guerreiroAguia(j, e, dt) {
    if (e.estado === 'salto') { if (voar(j, e, dt, 110)) { golpeCirculo(j, e, e.x, e.y, 58, e.dano, '#F5C86A'); pausar(e, 1); } return; }
    e.estT -= dt; if (e.estado !== 'anda') { descansar(j, e, 2.4, 3.8); return; }
    seguirAlvo(j, e, dt); if (e.estT <= 0 && !semAlvo(j, e) && distAlvo(e) < 300 && !saltar(j, e, e.alvoX, e.alvoY, 58, 0.95)) e.estT = 0.6;
  },
  nagual(j, e, dt) {
    if (e.fase2) { jaguar(j, e, dt); return; }
    if (e.estado === 'vira') { e.estT -= dt; if (e.estT > 0) return; e.fase2 = true; e.r *= 1.25; e.vel *= 1.7; e.dano *= 1.3; e.estado = 'anda'; e.estT = 0.8; j.explodirParticulas(e.x, e.y, '#FFC74A', 12); return; }
    seguirAlvo(j, e, dt); if (e.vida < e.vidaMax * 0.6) { e.estado = 'vira'; e.estT = 0.7; e.vx = e.vy = 0; j.efeito('cura', e.x, e.y, 46, 0.6, '#FFC74A'); }
  },
  tzitzimitl: golpista({
    alcance: 420, recarga: [3, 4.4], aviso: 0.3, pausa: 0.4, andar: ronda(230, 320), armar: () => true,
    golpear: (j, e) => { lancarBomba(j, e, e.alvoX, e.alvoY, 52, 1.05, e.dano, '#9FE8FF'); if (e.elite) lancarBomba(j, e, e.alvoX + 90 * e.olhar, e.alvoY, 52, 1.3, e.dano, '#9FE8FF'); },
  }),
  // Nórdica
  draugr: seguirAlvo, // ressurge em inimigoMorreu
  loboGelo: boteLobo,
  troll(j, e, dt) { esmagar(j, e, dt); if (e.semDano > 1.6 && e.vida < e.vidaMax) { e.vida = Math.min(e.vidaMax, e.vida + e.vidaMax * (e.elite ? 0.015 : 0.05) * dt); if (j.rng() < dt * 5) j.particula(e.x + j.rng.entre(-e.r, e.r), e.y, 0, -40, 0.5, '#7BE38B', 4); } },
  // Brasileira e iorubá
  saci(j, e, dt) { // gira em linha, some e volta noutro lugar
    if (e.estado === 'some') { e.estT -= dt; if (e.estT <= 0) { reaparecer(j, e, 190, 280); e.estado = 'anda'; e.estT = j.rng.entre(2.2, 3.4); } return; }
    if (e.estado === 'pausa') { sumir(j, e, 0.6); return; }
    redemoinho(j, e, dt);
  },
  curupira: golpista({
    alcance: Infinity, recarga: [3.2, 4.4], aviso: 0.5, pausa: 0.2, andar: ronda(260, 350, 0.7), armar: () => true,
    golpear(j, e) { const L = j.inimigosEm(e.x, e.y, 210, aliados); j.efeito('cura', e.x, e.y, 210, 0.5, '#FF9A4D'); for (let i = 0; i < L.length; i++) if (L[i] !== e && !L[i].chefe && !(L[i].encanto > 0)) L[i].animo = 3; },
  }),
  boitataMenor: serpear, // divide-se em inimigoMorreu
  // Grega
  minotauroJovem: pesado,
  harpia(j, e, dt) { mergulhoHarpia(j, e, dt); e.altV = e.estado === 'investida' || e.estado === 'pausa' ? 0 : e.def.alt; },
  hoplita(j, e, dt) { // o escudo gira devagar e baixa depois da estocada
    estocada(j, e, dt); if (e.estado === 'pausa') { e.escudoAng = null; return; }
    const a = anguloAlvo(e); if (e.escudoAng === null) e.escudoAng = a; let d = a - e.escudoAng; d = Math.atan2(Math.sin(d), Math.cos(d)); e.escudoAng += limitar(d, -2.2 * dt, 2.2 * dt);
  },
  // Egípcia
  escaravelhoGuerra(j, e, dt) {
    e.estT -= dt;
    if (e.estado === 'anda') { seguirAlvo(j, e, dt); if (e.estT <= 0 && !semAlvo(j, e) && distAlvo(e) < 380) { e.estado = 'sob'; e.estT = 1.3; e.ocuV = 1; j.explodirParticulas(e.x, e.y, '#D9B36A', 8); } }
    else if (e.estado === 'sob') {
      rumar(e, anguloAlvo(e), e.vel * 2, dt); terra(j, e, '#D9B36A'); if (e.estT > 0 && distAlvo(e) > 24) return;
      if (marcarCirculo(j, e, e.x, e.y, 64, 0.75)) { e.estado = 'carga'; e.estT = 0.75; e.vx = e.vy = 0; j.som('telegraph'); } else { e.ocuV = 0; pausar(e, 0.5); }
    } else if (e.estado === 'carga') { if (e.estT > 0) return; e.ocuV = e.oculto = 0; golpeCirculo(j, e, e.x, e.y, 64, e.dano, '#F0C878'); pausar(e, 1); }
    else descansar(j, e, 2.6, 4);
  },
  mumia: golpista({
    alcance: 245, recarga: [2.8, 4.2], aviso: 0.75, pausa: 0.7, armar: (j, e) => marcarLinha(j, e, anguloAlvo(e), 270, 36, 0.75),
    golpear: (j, e) => { if (golpeLinha(j, e, e.ang, 270, 36, e.dano, '#F0E2BC')) frearCacador(j, 1.6); },
  }),
  serpopardo: golpista({
    alcance: 290, recarga: [2.6, 3.8], aviso: 0.8, pausa: 1, andar: ronda(150, 220), armar: (j, e) => marcarLinha(j, e, anguloAlvo(e), 330, 46, 0.8),
    golpear: (j, e) => { golpeLinha(j, e, e.ang, 330, 46, e.dano, '#E6B45C'); j.som('investida'); },
  }),
  // Hindu
  naga(j, e, dt) {
    e.estT -= dt;
    if (e.estado === 'anda') { seguirAlvo(j, e, dt); if (e.estT <= 0 && !semAlvo(j, e) && distAlvo(e) < 400) { e.estado = 'sob'; e.estT = 1.5; e.ocuV = 1; deixarPoca(j, e.x, e.y, 46); } }
    else if (e.estado === 'sob') {
      rondar(j, e, dt, 165, 215, 1); terra(j, e, '#3FC7C0'); if (e.estT > 0) return;
      e.ocuV = 0; deixarPoca(j, e.x, e.y, 46); e.ang = anguloAlvo(e); e.estN = mirarTiro(j, e, e.ang, 400, 0.65) ? 1 : 0; e.estado = 'carga'; e.estT = 0.65; e.vx = e.vy = 0; j.som('telegraph');
    } else if (e.estado === 'carga') { if (e.estT > 0) return; if (e.estN) { atirar(j, e, e.ang, 400, e.dano); j.som('disparo'); } pausar(e, 0.5); }
    else descansar(j, e, 3, 4.4);
  },
  rakshasa(j, e, dt) { // invisível não fere; para atacar, aparece e avisa
    e.estT -= dt;
    if (e.estado === 'anda') {
      e.ocuV = e.estT > 0 || semAlvo(j, e) ? 0 : 0.88; seguirAlvo(j, e, dt); if (e.estT > 0 || semAlvo(j, e) || distAlvo(e) > 95) return;
      if (!marcarCirculo(j, e, e.x, e.y, 78, 0.8)) { e.estT = 0.6; return; } e.ocuV = 0; e.estado = 'carga'; e.estT = 0.8; e.vx = e.vy = 0; j.som('telegraph');
    } else if (e.estado === 'carga') { if (e.estT <= 0) { golpeCirculo(j, e, e.x, e.y, 78, e.dano, '#FF8FB8'); pausar(e, 1); } }
    else descansar(j, e, 1, 1.8);
  },
  garudaMenor: golpista({
    alcance: 400, recarga: [3, 4.4], aviso: 0.7, pausa: 0.4, andar: ronda(225, 305, 0.8),
    armar(j, e) { const a = anguloAlvo(e); let n = 0; for (let i = -1; i < 2; i++) if (mirarTiro(j, e, a + i * 0.26, 420, 0.7)) n |= 1 << (i + 1); e.ang = a; e.repete = n; return n > 0; },
    golpear(j, e) { for (let i = -1; i < 2; i++) if (e.repete & (1 << (i + 1))) atirar(j, e, e.ang + i * 0.26, 420, e.dano); j.som('disparo'); },
  }),
};
Object.assign(COMPORTAMENTOS, criarComportamentos3({ golpista, investidor, ronda, rumar, seguirAlvo, anguloAlvo, distAlvo, semAlvo, sumir, reaparecer, pausar, descansar, chamarVizinhos }));
const RAIO_CURA = 130;
// Leque de `n` linhas em volta de `a`. Os bits de e.repete dizem quais têm aviso; só essas golpeiam, e uma basta.
export function marcarLequeDe(j, e, a, n, passo, comp, larg, dur) { let b = 0; for (let i = 0; i < n; i++) if (marcarLinha(j, e, a + (i - (n - 1) / 2) * passo, comp, larg, dur)) b |= 1 << i; e.ang = a; e.repete = b; return b > 0; }
export function golpeLeque(j, e, n, passo, comp, larg, dano, cor) { let feriu = false; for (let i = 0; i < n && !j.fim; i++) if (e.repete & (1 << i) && golpeLinha(j, e, e.ang + (i - (n - 1) / 2) * passo, comp, larg, dano, cor)) feriu = true; return feriu; }
// Chão com praga: brasaInimiga que nasce acesa, porque o círculo do golpe já avisou. z.b = 1 separa da brasa dos chefes.
export function praga(j, x, y, r, dur, dano) { // no máximo 6 ao mesmo tempo: sempre sobra chão limpo
  const Z = j.zonas; let n = 0; for (let i = 0; i < Z.n; i++) if (Z.itens[i].vivo && Z.itens[i].tipo === 'brasaInimiga' && Z.itens[i].b === 1) n++; if (n >= 6) return null;
  const z = j.zona('brasaInimiga', x, y, r, dur, '#A8D84F', { dano }); if (z) { z.b = 1; z.t = 0.6; z.dur += 0.6; z.a = 1; } return z; }
// Asas abertas: projétil que vem de frente morre na faixa de meia largura `larg`, mesmo mirando quem está atrás. Perfurar, órbitas e o que voa por cima passam.
export function barrarProjeteis(j, e, larg) {
  const P = j.projeteis, c = Math.cos(e.escudoAng), s = Math.sin(e.escudoAng), fundo = e.r * 1.3;
  for (let i = 0; i < P.n; i++) {
    const p = P.itens[i]; if (!p.vivo || p.volta || p.forma === 'orbita' || p.forma === 'estilhaco') continue;
    const dx = p.x - e.x, dy = p.y - e.y, ao = dx * c + dy * s; if (ao < 0 || ao > fundo + p.r || Math.abs(dy * c - dx * s) > larg || !bloqueia(e, p.vx, p.vy) || p.magia?.spec.fases[p.fase]?.fura) continue;
    p.vivo = false; j.efeito('impacto', p.x, p.y, 14, 0.18, '#FFE0A8');
  }
}
function terra(j, e, cor) { if (j.rng() < 0.4) j.particula(e.x + j.rng.entre(-10, 10), e.y + 6, 0, -50, 0.4, cor, 5, 120); }
// Puxão: desloca o caçador até `dist` px na direção de quem puxa, sem encostar nele.
export function puxar(j, e, dist) { const p = j.jogador, dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1, k = Math.max(0, Math.min(dist, d - e.r - 45)) * 7; p.empX += dx / d * k; p.empY += dy / d * k; }
export function frearCacador(j, t) { j.andar.lentoT = Math.max(j.andar.lentoT || 0, t); } // perigos.js transforma em perigoVel
export function deixarPoca(j, x, y, r, dur = 6, cor = '#3FC7C0') {
  const Z = j.zonas; let n = 0; for (let i = 0; i < Z.n; i++) if (Z.itens[i].vivo && Z.itens[i].tipo === 'poca') n++;
  return n < 12 ? j.zona('poca', x, y, r, dur, cor) : null;
}
// Escudo frontal: um projétil que viaja na direção (dx,dy) para nele? (`Perfurar` ignora; quem decide é js/magias.js)
export function bloqueia(e, dx, dy) { if (e.escudoAng === null || e.escudoAng === undefined) return false; const d = Math.atan2(-dy, -dx) - e.escudoAng; return Math.cos(d) > 0.5; }

// --- Laço ---------------------------------------------------------------------
const FIRMES = new Set(['mira', 'investida', 'carga', 'salto', 'vira', 'lanca', 'volta', 'canta']);
const baixar = (v, dt) => (v > dt ? v - dt : 0);

function decairStatus(j, e, dt) {
  e.flash = baixar(e.flash, dt); e.contatoT = baixar(e.contatoT, dt);
  e.teia = baixar(e.teia, dt); e.preso = baixar(e.preso, dt); e.lento = baixar(e.lento, dt); if (!e.lento) e.lentoF = 1;
  e.gelo = baixar(e.gelo, dt); e.cego = baixar(e.cego, dt); e.marca = baixar(e.marca, dt); e.encanto = baixar(e.encanto, dt); e.discordia = baixar(e.discordia, dt); e.animo = baixar(e.animo, dt); e.brigaT = baixar(e.brigaT, dt);
  const apanhou = e.vida < e.vidaVista - 0.01; e.semDano = apanhou ? 0 : e.semDano + dt;
  if (e.sono > 0) { e.sonoT += dt; e.sono = baixar(e.sono, dt); if (apanhou && e.sonoT >= 0.6) e.sono = 0; } else e.sonoT = 0; // golpe direto acorda; queimadura não
  const f = Math.exp(-6 * dt); e.empX *= f; e.empY *= f;
  e.danoT += dt;
  if (e.danoT >= INTERVALO_TEXTO && e.danoAcum >= 1) { j.texto(e.x, e.y - e.r, String(Math.round(e.danoAcum))); e.danoAcum = e.danoT = 0; }
  if (e.queima > 0) {
    e.queimaT += Math.min(dt, e.queima); e.queima = baixar(e.queima, dt);
    if (e.queimaT >= TIQUE_QUEIMA || !e.queima) { const d = e.queimaDps * e.queimaT; e.queimaT = 0; e.semDano = 0; j.ferir(e, d, e.queimaO); }
  }
  e.vidaVista = e.vida;
}

function listarClones(j) {
  clones.length = 0; const Z = j.zonas;
  for (let i = 0; i < Z.n; i++) { const z = Z.itens[i]; if (z.vivo && ISCAS.has(z.tipo)) clones.push(z); }
}
// Alvo = clone mais próximo (até 300 e mais perto que o caçador), senão o caçador; se ele estiver invisível, vai até onde o viu e depois vaga.
function escolherAlvo(j, e, dt) {
  const p = j.jogador, visivel = p.invisivel <= 0; e.isca = false; if (e.encanto > 0) { e.alvoX = p.x; e.alvoY = p.y; return; }
  if (clones.length && (!e.chefe || e.estado === 'anda')) {
    let md = visivel ? Math.min(ALCANCE_ISCA, (p.x - e.x) ** 2 + (p.y - e.y) ** 2) : ALCANCE_ISCA;
    for (let i = 0; i < clones.length; i++) { const z = clones[i], d = (z.x - e.x) ** 2 + (z.y - e.y) ** 2; if (d < md) { md = d; e.isca = true; e.alvoX = z.x; e.alvoY = z.y; } }
    if (e.isca) return;
  }
  if (visivel) { // chefe cego mira torto; os comuns nem miram
    e.alvoX = p.x; e.alvoY = p.y; if (e.chefe && e.cego > 0) { e.alvoX += Math.cos(e.t * 1.7) * 130; e.alvoY += Math.sin(e.t * 2.3) * 130; } return;
  }
  if (j.rng() < dt * 1.5 || Math.hypot(e.alvoX - e.x, e.alvoY - e.y) < 30) { e.alvoX = j.rng.entre(ARENA.x0, ARENA.x1); e.alvoY = j.rng.entre(ARENA.y0, ARENA.y1); }
}

// Congelado, dormindo, cego ou virado: larga o que fazia, e o aviso do golpe some junto.
function interromper(j, e) {
  if (e.estado !== 'anda') { apagarAvisos(j, e.id); e.estado = 'anda'; e.estT = Math.max(e.estT, 1); }
  e.altV = e.def.alt || 0; e.ocuV = e.cab = 0; if (e.asas > 0) { e.asas = 0; e.escudoAng = null; }
}
// Encantado luta pelo caçador; em discórdia, briga com quem estiver perto (e leva o troco).
function briguento(j, e, dt) {
  const aliado = e.encanto > 0, O = aliado ? e.encantoO : e.discordiaO; if (!e.brigaO || e.brigaDe !== O) { e.brigaDe = O; e.brigaO = { magia: null, ...O, entreInimigos: true }; }
  e.escudoAng = null; e.buscaT -= dt; let o = e.presa; if (o && (!o.vivo || o.id !== e.presaId || o.encanto > 0)) o = e.presa = null;
  if (e.buscaT <= 0) {
    e.buscaT = 0.35; o = null; let md = (aliado ? 2 : 1) * ALCANCE_BRIGA; md *= md; const P = j.inimigos;
    for (let i = 0; i < P.n; i++) { const q = P.itens[i]; if (q === e || !q.vivo || q.nasce > 0 || q.encanto > 0 || q.fora) continue; const d = (q.x - e.x) ** 2 + (q.y - e.y) ** 2; if (d < md) { md = d; o = q; } }
    e.presa = o; e.presaId = o ? o.id : 0;
  }
  if (!o) { if (!aliado) seguirAlvo(j, e, dt); else if (distAlvo(e) > 90) rumar(e, anguloAlvo(e), e.vel, dt); else e.vx = e.vy = 0; return; }
  const dx = o.x - e.x, dy = o.y - e.y; rumar(e, Math.atan2(dy, dx), Math.max(e.vel * 1.15, 95), dt);
  if (e.brigaT > 0 || Math.hypot(dx, dy) > e.r + o.r + 8) return;
  e.brigaT = 0.5; const k = 2.2 * j.escalaNivel(); j.efeito('impacto', o.x, o.y, 14, 0.2, '#FFD3DA'); j.ferir(o, e.dano * k, e.brigaO);
  if (!aliado && o.vivo && !o.chefe && o.brigaT <= 0) { o.brigaT = 0.5; j.ferir(e, o.dano * k, e.brigaO); }
}
// Fora da tela ninguém atira nem usa habilidade: larga o que fazia e vem até o caçador.
function aproximar(j, e, dt) {
  if (e.estado !== 'anda') { interromper(j, e); e.repete = 0; e.oculto = 0; e.estT = Math.max(e.estT, 0.6); }
  e.escudoAng = null; seguirAlvo(j, e, dt); e.vx *= 1 + 0.25 * Math.min(1, dt * 8); e.vy *= 1 + 0.25 * Math.min(1, dt * 8);
}
function vaguear(j, e, dt) { // cego: sem rumo, sem mira
  e.buscaT -= dt; if (e.buscaT <= 0) { e.buscaT = j.rng.entre(0.5, 1.1); e.ang = j.rng() * TAU; } rumar(e, e.ang, e.vel * 0.6, dt);
}

const FOLGA_BANDO = 1.2; // distância entre vizinhos, em somas de raios: acima de 1 sobra um vão e o bando não vira um bolo
function separar(j, e, dt) {
  const v = j.inimigosEm(e.x, e.y, e.r * 1.5, vizinhos); let sx = 0, sy = 0;
  for (let i = 0, n = 0; i < v.length && n < 8; i++) {
    const o = v[i]; if (o === e || o.nasce > 0) continue; n++;
    let dx = e.x - o.x, dy = e.y - o.y, d = Math.hypot(dx, dy);
    if (d < 0.01) { dx = Math.cos(e.id); dy = Math.sin(e.id); d = 1; }
    const k = Math.max(0, (e.r + o.r) * FOLGA_BANDO - d) * o.massa / (e.massa + o.massa) / d; sx += dx * k; sy += dy * k;
  }
  const px = j.jogador.x - e.x, py = j.jogador.y - e.y, pd = Math.hypot(px, py) || 1, rumo = (sx * px + sy * py) / pd;
  if (rumo > 0) { sx -= px / pd * rumo; sy -= py / pd * rumo; } // espalha para os lados e para trás: a fila de trás não empurra a da frente contra o caçador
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
    escolherAlvo(j, e, dt); const inerte = e.gelo > 0 || e.sono > 0;
    e.fora = !naTela(j, e);
    if (e.raro) moverMensageiro(j, e, dt);
    else if (e.fora && !inerte && !(e.encanto > 0) && e.estado !== 'salto') aproximar(j, e, dt); // quem já pulou termina o pulo: a queda está marcada na tela
    else if (e.chefe) atualizarChefe(j, e, dt);
    else if (inerte || e.encanto > 0 || e.discordia > 0 || e.cego > 0) { interromper(j, e); if (inerte) e.vx = e.vy = 0; else if (e.cego > 0) vaguear(j, e, dt); else briguento(j, e, dt); }
    else COMPORTAMENTOS[e.tipo]?.(j, e, dt);
    if (j.fim) return; if (!e.vivo) continue; // quem briga pode cair no troco
    const sobe = Math.min(1, dt * 9); e.alt += (e.altV - e.alt) * sobe; e.oculto += (e.ocuV - e.oculto) * sobe;
    // Quem mira ou investe não pode ser deslocado: o telegraph tem de dizer a verdade.
    const firme = FIRMES.has(e.estado), f = fatorVelocidade(e);
    if (firme) e.empX = e.empY = 0; else if (f > 0) separar(j, e, dt);
    e.x = limitar(e.x + (e.vx * f + e.empX) * dt, ARENA.x0 + e.r, ARENA.x1 - e.r);
    e.y = limitar(e.y + (e.vy * f + e.empY) * dt, ARENA.y0 + e.r, ARENA.y1 - e.r);
    if (e.encanto > 0) prenderNaTela(j, e, e.r); // aliado não fica para trás
    if (Math.abs(e.vx) > 8) e.olhar = e.vx > 0 ? 1 : -1;
    if (e.raro || inerte || e.encanto > 0 || e.alt > ALTO || e.oculto > 0.5) continue; // nada de dano invisível
    if (e.contatoT <= 0 && p.invT <= 0 && p.invisivel <= 0 && alcanca(j, e.x, e.y, e.r)) {
      e.contatoT = RECARGA_CONTATO; ferirJogador(j, e.dano, e.def.nome); if (j.fim) return;
    }
  }
}

// Zonas dos chefes. brasaInimiga: chão em brasa; acende depois de 0,6 s de aviso (z.a = 0..1 até acender).
// onda: anel que cresce; z.a = espessura, z.ang = centro do vão, z.b = meia-largura do vão (rad), z.tique = velocidade, z.fase = 1 depois de atingir.
export function atualizarZonasHostis(j, dt) {
  const Z = j.zonas, p = j.jogador;
  for (let i = 0; i < Z.n; i++) {
    const z = Z.itens[i]; if (!z.vivo || (z.tipo !== 'brasaInimiga' && z.tipo !== 'onda')) continue;
    z.t += dt; if (z.t >= z.dur) { z.vivo = false; continue; }
    const dx = p.x - z.x, dy = p.y - z.y, d = Math.hypot(dx, dy), fonte = z.b === 1 && z.tipo === 'brasaInimiga' ? 'Praga de Nergal' : j.chefe?.def.nome ?? 'Chão em brasa';
    if (z.tipo === 'brasaInimiga') { z.a = Math.min(1, z.t / 0.6); if (z.tiqueT > 0) { z.tiqueT -= dt; continue; } if (z.a >= 1 && d < z.r && ferirJogador(j, z.dano, fonte)) { if (j.fim) return; if (z.b === 1) z.tiqueT = 1; } continue; } // a praga morde uma vez por segundo
    z.r += z.tique * dt; if (z.fase || p.invT > 0 || Math.abs(d - z.r) > z.a / 2 + folgaToque(j)) continue;
    const a = Math.atan2(dy, dx) - z.ang; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) <= z.b) continue;
    z.fase = 1; ferirJogador(j, z.dano, fonte); if (j.fim) return;
    p.empX += dx / (d || 1) * z.empurra; p.empY += dy / (d || 1) * z.empurra;
  }
}

export function atualizarProjInimigos(j, dt) {
  const P = j.projInimigos, p = j.jogador;
  for (let i = 0; i < P.n; i++) {
    const q = P.itens[i]; if (!q.vivo) continue;
    if (q.bomba > 0) { // em arco: só toca o chão, na hora e no lugar marcados
      q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.alt = Math.sin(Math.min(1, q.t / q.dur) * Math.PI) * 130; if (q.t < q.dur) continue;
      q.vivo = false; j.efeito('explosao', q.x, q.y, q.bomba, 0.35, q.cor); explodirNoCacador(j, q.x, q.y, q.bomba, q.dano, q.fonte); if (j.fim) return; continue;
    }
    if (q.guia > 0 && p.invisivel <= 0) {
      const a = Math.atan2(q.vy, q.vx), v = Math.hypot(q.vx, q.vy), d = Math.atan2(p.y - q.y, p.x - q.x) - a, n = a + limitar(Math.atan2(Math.sin(d), Math.cos(d)), -q.guia * dt, q.guia * dt); q.vx = Math.cos(n) * v; q.vy = Math.sin(n) * v;
    }
    q.t += dt; q.x += q.vx * q.lentoF * dt; q.y += q.vy * q.lentoF * dt;
    q.lentoF = 1; // zonas que desaceleram reaplicam a cada quadro (rodam antes, em atualizarMagias)
    if (q.t >= q.dur || q.x < ARENA.x0 - q.r || q.x > ARENA.x1 + q.r || q.y < ARENA.y0 - q.r || q.y > ARENA.y1 + q.r || !pontoNaTela(j, q.x, q.y, q.r + 20)) { q.vivo = false; continue; }
    if (p.invT <= 0 && alcanca(j, q.x, q.y, q.r)) { q.vivo = false; ferirJogador(j, q.dano, q.fonte || 'Projétil'); if (j.fim) return; }
  }
}

export function atualizarTelegraphs(j, dt) {
  const T = j.telegraphs;
  for (let i = 0; i < T.n; i++) { const g = T.itens[i]; if (!g.vivo) continue; g.t += dt; if (g.t >= g.dur) g.vivo = false; }
}

function apagarAvisos(j, id) { const T = j.telegraphs; for (let i = 0; i < T.n; i++) if (T.itens[i].dono === id) T.itens[i].vivo = false; }
// Quem volta ou se divide: nasce inofensivo por `nasce` segundos, no lugar da queda.
function renascer(j, e, x, y, vida, r, nasce) {
  const o = criarInimigo(j, e.tipo, x, y); if (!o) return null;
  o.filho = true; o.evento = e.evento; o.elite = e.elite && r === 1; o.r = e.r * r; o.vida = o.vidaMax = e.vidaMax * vida; o.dano = e.dano * (r === 1 ? 1 : 0.7); o.massa = e.massa * r; o.xp = 1; o.nasce = nasce; o.contatoT = 0.5; return o;
}
export function inimigoMorreu(j, e) {
  apagarAvisos(j, e.id);
  if (!e.chefe) {
    if (e.filho || e.encanto > 0) return;
    if (e.tipo === 'draugr') renascer(j, e, e.x, e.y, 0.5, 1, 1.5);
    else if (e.tipo === 'boitataMenor') for (let k = -1; k < 2; k += 2) { const o = renascer(j, e, limitar(e.x + k * e.r, ARENA.x0 + e.r, ARENA.x1 - e.r), e.y, 0.35, 0.68, 0.45); if (o) o.vel *= 1.35; }
    return;
  }
  const Z = j.zonas; for (let i = 0; i < Z.n; i++) { const t = Z.itens[i].tipo; if (t === 'brasaInimiga' || t === 'onda' || t === 'poca') Z.itens[i].vivo = false; }
}
// Dano em área de inimigo, com a mesma folga do telegraph 'circulo' de raio `r + folgaToque(j)`.
export function explodirNoCacador(j, x, y, r, dano, fonte) { return alcanca(j, x, y, r) && ferirJogador(j, dano, fonte); }
