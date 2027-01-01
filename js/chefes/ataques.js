// Golpes dos chefes. Cada um: iniciar(j,e) desenha o aviso e devolve true se conseguiu; durante(j,e,dt) devolve true enquanto segura o estado;
// concluir(j,e) fere e devolve true quando emendou outra preparação. Todo círculo ou linha marca exatamente onde o golpe cai.
import { ARENA, LIMITES } from '../config.js';
import { limitar, TAU } from '../util.js';
import { criarInimigo, mirarInvestida, mirarTiro, atirar, soltarProjetil, fogoFatuo, lancarBomba, marcarCirculo, marcarLinha, golpeLinha, golpeCirculo, saltar, puxar, deixarPoca, sortearDestino, destino, ateParede, folgaToque } from '../inimigos.js';
import { ROTEIROS } from './roteiros.js';
import { corDe, rumo, distancia, mudar, vezes, ateTela, despertarPerigo, ANDAR, andarLento, criarObstaculo, quebrarPerto } from './base.js';

export const RAIO_SALTO = 105;
const RAIO_PISAO = 125, RAIO_EMERGE = 108, RAIO_QUEDA = 56, RAIO_MORDIDA = 120, RAIO_GIRO = 100, RAIO_BOMBA = 54, ALCANCE_LEQUE = 560, LARG_BOTE = 74, LARG_CHUTE = 92, LARG_PORRETE = 84, LARG_GANCHO = 50, R_CABECA = 16, VEL_CABECA = 330;
const COR_CABECA = '#D8FFB0'; // o desenho reconhece a cabeça do Dullahan pela cor e pelo raio

// Quem foi pego debaixo do chefe é jogado para fora: um golpe, não três.
export function afastar(j, e) { const p = j.jogador, dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy); e.contatoT = 1; if (d > e.r + 50) return; const a = d > 1 ? Math.atan2(dy, dx) : e.ang; p.empX += Math.cos(a) * 620; p.empY += Math.sin(a) * 620; }
function preparar(j, e, dur, r) { if (!marcarCirculo(j, e, e.x, e.y, r, dur)) return false; j.som('telegraph'); return mudar(e, 'carga', dur); }
function guardarPonto(j, e, x, y, r, dur) { x = limitar(x, ARENA.x0 + 20, ARENA.x1 - 20); y = limitar(y, ARENA.y0 + 20, ARENA.y1 - 20); if (!marcarCirculo(j, e, x, y, r, dur)) return false; e.pontos.push(x, y); return true; }
// Marca `n` círculos: o primeiro no caçador, os outros ao redor dele. As posições ficam em e.pontos (x,y,x,y...).
function marcarPontos(j, e, n, r, dur) {
  const giro = j.rng() * TAU; e.pontos.length = 0;
  for (let i = 0; i < n; i++) { const a = giro + i / Math.max(1, n - 1) * TAU, d = i ? j.rng.entre(110, 230) : 0; guardarPonto(j, e, e.alvoX + Math.cos(a) * d, e.alvoY + Math.sin(a) * d, r, dur); }
  if (!e.pontos.length) return false;
  j.som('telegraph'); return mudar(e, 'carga', dur);
}
function cairPontos(j, e, r, dano) {
  const tipo = ROTEIROS[e.tipo].queda || 'pilar'; for (let i = 0; i < e.pontos.length && !j.fim; i += 2) { const x = e.pontos[i], y = e.pontos[i + 1]; if (tipo === 'pilar') j.efeito('pilar', x, y, r, 0.5, corDe(e)); golpeCirculo(j, e, x, y, r, dano, corDe(e)); }
}
// Marca `n` linhas em leque; os ângulos ficam em e.pontos.
function marcarLeque(j, e, n, passo, comp, larg, dur) {
  const a0 = rumo(e); e.pontos.length = 0;
  for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * passo; if (marcarLinha(j, e, a, comp, larg, dur)) e.pontos.push(a); }
  e.ang = a0; if (!e.pontos.length) return false; j.som('telegraph'); return mudar(e, 'carga', dur);
}
// Anel de projéteis com quatro vãos largos, girado ao acaso.
function anel(j, e, n) {
  const giro = j.rng() * TAU, porSetor = n / 4, v = 165 + 10 * Math.min(4, e.forca - 1);
  for (let i = 0; i < n; i++) { if (i % porSetor === 0) continue; const a = giro + i / n * TAU, c = Math.cos(a), s = Math.sin(a); soltarProjetil(j, e, e.x + c * e.r, e.y + s * e.r, c * v, s * v, e.dano * 0.55, 9, 7, corDe(e)); }
  j.som('explosao');
}
function invocar(j, e, tipo, n) {
  const p = j.jogador;
  for (let i = 0; i < n && j.inimigos.n < LIMITES.inimigos * 0.45; i++) {
    const a = i / n * TAU, x = limitar(e.x + Math.cos(a) * 125, ARENA.x0 + 20, ARENA.x1 - 20), y = limitar(e.y + Math.sin(a) * 125, ARENA.y0 + 20, ARENA.y1 - 20);
    if (Math.hypot(x - p.x, y - p.y) > 90) criarInimigo(j, tipo, x, y);
  }
  j.efeito('nova', e.x, e.y, 150, 0.5, corDe(e));
}
// Onda de choque com um vão em direção próxima à do caçador, para dar tempo de alcançá-lo.
function ondaDeChoque(j, e) {
  const r0 = e.r, vel = 165 + 6 * Math.min(5, e.forca), z = j.zona('onda', e.x, e.y, r0, (720 - r0) / vel, corDe(e), { dano: e.dano * 0.45, empurra: 420, tique: vel });
  if (z) { z.a = 24; z.ang = rumo(e) + j.rng.entre(-1, 1); z.b = Math.max(0.36, 0.55 - 0.03 * e.forca); }
  j.som('explosao');
}
// Golpes cujo aviso não depende do corpo: o chefe continua andando enquanto eles caem.
const andando = (j, e, dt) => { if (e.estT <= 0) return false; andarLento(j, e, dt, 0.6); return true; };
const arrancada = (aviso, alcance, vel, rep, outro = 0.65) => ({ iniciar(j, e) { e.repete = rep(e); e.altV = e.ataque === 'voo' ? 16 : 0; return this.mirar(j, e, aviso); }, emendar(j, e) { return this.mirar(j, e, outro); }, mirar: (j, e, t) => mirarInvestida(j, e, t, alcance(j, e), vel) });
const atravessar = (j, e) => limitar(ateTela(j, e, rumo(e)) - e.r * 0.5, 260, 1400); // vai até a borda da tela, passando pelo caçador
// Some (no chão, na água ou nas copas), persegue e surge no círculo marcado.
const emboscada = (estado, alt, tempo, raio) => ({
  iniciar(j, e) { e.repete = vezes(e, 0, 2); e.ocuV = 1; e.altV = alt; e.contatoT = 1; if (!alt) rastroSob(j, e, 60); else j.explodirParticulas(e.x, e.y, corDe(e), 14, 160); j.som('investida'); return mudar(e, estado, tempo); },
  durante(j, e) {
    if (e.estado !== estado) return false; const d = distancia(e), larga = e.estT > e.estDur - 0.45 && d < 90, a = larga ? Math.atan2((ARENA.y0 + ARENA.y1) / 2 - e.y, ARENA.w / 2 - e.x) : rumo(e), v = larga || d > 12 ? 300 : 0; // mergulhou em cima da presa: nada para o meio e volta
    e.vx = Math.cos(a) * v; e.vy = Math.sin(a) * v;
    if (j.rng() < 0.6) j.particula(e.x + j.rng.entre(-e.r, e.r) * 0.6, e.y - alt, 0, alt ? 60 : -70, 0.45, corDe(e), 7, 140);
    if (d < 14 && e.estT < e.estDur - 0.5) e.estT = 0; if (e.estT <= 0 && !preparar(j, e, e.fase2 ? 1 : 1.15, raio)) e.estT = 0.2; return true;
  },
  concluir(j, e) { e.ocuV = e.oculto = 0; e.alt = e.altV = 0; golpeCirculo(j, e, e.x, e.y, raio, e.dano, corDe(e)); quebrarPerto(j, e.x, e.y, raio * 0.7); afastar(j, e); j.tremor = Math.max(j.tremor, 0.35); if (e.fase2) { if (!alt) rastroSob(j, e, 66); anel(j, e, 12); } if (!j.fim && e.repete-- > 0) { e.ocuV = 1; e.altV = alt; return mudar(e, estado, 1.1); } return false; },
});
function rastroSob(j, e, r) { const t = ROTEIROS[e.tipo].sob; if (t) j.zona(t, e.x, e.y, r + 16, 7, corDe(e)); else deixarPoca(j, e.x, e.y, r, 6, corDe(e)); }

// --- Desenhos de obstáculo: cada posição é avisada, fere ao brotar e fica de pé ---
const DESENHOS = {
  muralha(e, fn) { const a = rumo(e), c = Math.cos(a), s = Math.sin(a), x = e.alvoX + c * 125, y = e.alvoY + s * 125; for (let i = -2; i < 3; i++) fn(x - s * i * 60, y + c * i * 60, 30); }, // atrás do caçador: corta a retirada, as pontas ficam abertas
  blocos(e, fn) { for (let i = 0; i < 5; i++) { const a = e.ang + i * 2.4, d = 105 + i * 26; fn(e.alvoX + Math.cos(a) * d, e.alvoY + Math.sin(a) * d, 32); } },
  cerca(e, fn) { const a0 = rumo(e); for (let i = 0; i < 9; i++) if (i % 3) { const a = a0 + i / 9 * TAU; fn(e.alvoX + Math.cos(a) * 175, e.alvoY + Math.sin(a) * 175, 28); } }, // três portões
};
function passoGiro(j, e, dur) {
  const a = rumo(e), d = limitar(distancia(e), 110, 175); e.x0 = e.x; e.y0 = e.y; e.x1 = limitar(e.x + Math.cos(a) * d, ARENA.x0 + e.r, ARENA.x1 - e.r); e.y1 = limitar(e.y + Math.sin(a) * d, ARENA.y0 + e.r, ARENA.y1 - e.r);
  if (!marcarCirculo(j, e, e.x1, e.y1, RAIO_GIRO, dur)) return false; j.som('telegraph'); e.ang = a; return mudar(e, 'gira', dur);
}
function marcarVarredura(j, e, t0) { // linha por linha, num arco: cada uma cai na sua hora
  const R = ROTEIROS[e.tipo].varre, a0 = rumo(e) - e.lado * R.arco / 2; e.pontos.length = 0; let t = 0;
  for (let i = 0; i < R.n; i++) { const a = a0 + e.lado * R.arco * i / (R.n - 1); t = t0 + i * R.passo * (e.fase2 ? 0.8 : 1); if (!j.telegraph('linha', e.x, e.y, t, { ang: a, comp: R.comp, larg: R.larg, dono: e.id })) break; e.pontos.push(a, t); }
  if (!e.pontos.length) return false; e.ang = a0; e.estN2 = 0; e.brasaT = 0; e.x0 = e.x; e.y0 = e.y; j.som('telegraph'); return mudar(e, 'varre', e.pontos[e.pontos.length - 1] + 0.04);
}
function lancarCabeca(j, e, x, y, x2, y2) { const d = Math.hypot(x2 - x, y2 - y) || 1, q = soltarProjetil(j, e, x, y, (x2 - x) / d * VEL_CABECA, (y2 - y) / d * VEL_CABECA, e.dano * 0.75, R_CABECA, d / VEL_CABECA, COR_CABECA); j.som('investida'); return q ? d / VEL_CABECA : 0; }
function mirarCabeca(j, e, dur) { const a = rumo(e), comp = Math.max(160, Math.min(440, ateParede(e.x, e.y, a, R_CABECA), ateTela(j, e, a) - 10)); e.alcanceInv = comp; if (!marcarLinha(j, e, a, comp + R_CABECA, 2 * (R_CABECA + folgaToque(j)), dur)) return false; j.som('telegraph'); return mudar(e, 'carga', dur); }
const qtdChuva = (e) => 3 + Math.min(4, e.forca);

export const INVESTIDAS = new Set(['investida', 'rastejo', 'galope', 'voo', 'nevoa']);
export const ATAQUES = {
  investida: arrancada(0.95, () => 520, 600, (e) => vezes(e, 0, 2)),
  rastejo: arrancada(0.9, () => 480, 470, (e) => vezes(e, 1, 2)), // investida que deixa o chão em brasa
  galope: arrancada(1, atravessar, 680, (e) => vezes(e, 1, 2)),
  voo: arrancada(1, (j, e) => Math.min(720, atravessar(j, e)), 500, (e) => vezes(e, 0, 1), 0.8),
  nevoa: { // some, a névoa fecha, e ele volta de outro lado já avisando a passagem
    iniciar(j, e) { e.repete = 0; e.ocuV = 1; e.contatoT = 2; despertarPerigo(j); j.explodirParticulas(e.x, e.y, '#CFE8DA', 22, 130); j.som('investida'); return mudar(e, 'some', 1.1); },
    durante(j, e, dt) { if (e.estado !== 'some' || e.estT <= 0) return false; ANDAR.trote(j, e, dt); if (j.rng() < 0.5) j.particula(e.x, e.y, 0, -30, 0.6, '#CFE8DA', 7); return true; },
    concluir(j, e) { if (sortearDestino(j, e.alvoX, e.alvoY, 220, 290)) { e.x = limitar(destino.x, ARENA.x0 + e.r, ARENA.x1 - e.r); e.y = limitar(destino.y, ARENA.y0 + e.r, ARENA.y1 - e.r); } e.ocuV = 0; e.contatoT = 0.6; j.explodirParticulas(e.x, e.y, '#CFE8DA', 16, 120); return ATAQUES.galope.mirar(j, e, 1); },
    emendar: () => false,
  },
  pisao: {
    iniciar: (j, e) => { e.repete = vezes(e, 0, 1); return preparar(j, e, 0.9, RAIO_PISAO); },
    concluir(j, e) { anel(j, e, Math.min(24, 12 + 4 * (e.forca - 1))); golpeCirculo(j, e, e.x, e.y, RAIO_PISAO, e.dano, corDe(e)); quebrarPerto(j, e.x, e.y, RAIO_PISAO * 0.7); return !j.fim && e.repete-- > 0 && preparar(j, e, 0.75, RAIO_PISAO); },
  },
  estilhacos: { // gelo em anel e pedaços que caem em volta do caçador
    iniciar: (j, e) => { const n = vezes(e, 2, 5); return marcarPontos(j, e, n, RAIO_QUEDA, 1) && preparar(j, e, 1, e.r + 24); },
    concluir(j, e) { anel(j, e, Math.min(20, 12 + 4 * (e.forca >> 1))); cairPontos(j, e, RAIO_QUEDA, e.dano * 0.8); },
  },
  invocacao: { iniciar: (j, e) => mudar(e, 'invoca', 0.8), concluir(j, e) { const t = ROTEIROS[e.tipo].bando, n = t === 'perseguidor' || t === 'veloz' ? 4 + 2 * Math.min(6, e.forca) : 2 + Math.min(5, e.forca); invocar(j, e, t, n); } },
  leque: {
    iniciar(j, e) {
      const n = Math.min(9, 3 + 2 * Math.min(3, e.forca >> 1) + (e.fase2 ? 2 : 0)), a0 = rumo(e); e.pontos.length = 0;
      for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * 0.26; if (mirarTiro(j, e, a, ALCANCE_LEQUE, 0.8)) e.pontos.push(a); }
      e.ang = a0; if (!e.pontos.length) return false; j.som('telegraph'); return mudar(e, 'carga', 0.8);
    },
    concluir(j, e) { for (const a of e.pontos) atirar(j, e, a, ALCANCE_LEQUE, e.dano * 0.6, 330); j.som('disparo'); },
  },
  ondas: {
    iniciar: (j, e) => { e.repete = 1; return preparar(j, e, e.fase2 ? 0.75 : 0.9, e.r + 30); },
    concluir(j, e) { ondaDeChoque(j, e); if (ROTEIROS[e.tipo].ondaPerigo) despertarPerigo(j); golpeCirculo(j, e, e.x, e.y, e.r + 30, e.dano * 0.6, corDe(e)); return !j.fim && e.repete-- > 0 && preparar(j, e, 1, e.r + 30); },
  },
  perigo: { // ruge: uma onda e o perigo da área desperta
    iniciar: (j, e) => preparar(j, e, 1, e.r + 40),
    concluir(j, e) { ondaDeChoque(j, e); despertarPerigo(j); golpeCirculo(j, e, e.x, e.y, e.r + 40, e.dano * 0.6, corDe(e)); j.efeito('nova', e.x, e.y, 200, 0.6, corDe(e)); },
  },
  chuva: { // caem do alto; em alguns roteiros, parte fica no chão
    iniciar: (j, e) => { e.repete = vezes(e, 1, 2); return marcarPontos(j, e, qtdChuva(e), RAIO_QUEDA, 1); },
    durante: andando,
    concluir(j, e) {
      cairPontos(j, e, RAIO_QUEDA, e.dano); if (j.fim) return false; const resto = ROTEIROS[e.tipo].resto;
      for (let i = 2, n = 0; i < e.pontos.length && n < 2; i += 2, n++) if (resto === 'obstaculo') criarObstaculo(j, e, e.pontos[i], e.pontos[i + 1], 30, { pronto: true, dur: 11 }); else if (resto === 'brasa') j.zona('brasaInimiga', e.pontos[i], e.pontos[i + 1], 44, 4.5, corDe(e), { dano: e.dano * 0.4 });
      return e.repete-- > 0 && marcarPontos(j, e, qtdChuva(e), RAIO_QUEDA, 0.9);
    },
  },
  salto: { iniciar: (j, e) => { e.repete = vezes(e, 0, 2); return saltar(j, e, e.alvoX, e.alvoY, RAIO_SALTO, 1.1); } },
  ganchos: {
    iniciar: (j, e) => { e.repete = vezes(e, 0, 1); return marcarLeque(j, e, e.forca >= 3 ? 5 : 3, 0.5, 430, LARG_GANCHO, 0.9); },
    concluir(j, e) { for (let i = 0; i < e.pontos.length && !j.fim; i++) if (golpeLinha(j, e, e.pontos[i], 430, LARG_GANCHO, e.dano * 0.7, corDe(e))) puxar(j, e, 190); j.som('investida'); return !j.fim && e.repete-- > 0 && marcarLeque(j, e, 2, 0.5, 430, LARG_GANCHO, 0.75); },
  },
  porrete: { // três lados, depois o meio: quem se abriga num vão precisa trocar de lugar
    iniciar: (j, e) => { e.repete = vezes(e, 1, 1); return marcarLeque(j, e, 3, 0.75, 330, LARG_PORRETE, 0.95); },
    concluir(j, e) { for (let i = 0; i < e.pontos.length && !j.fim; i++) golpeLinha(j, e, e.pontos[i], 330, LARG_PORRETE, e.dano, corDe(e)); j.som('explosao'); j.tremor = Math.max(j.tremor, 0.3); return !j.fim && e.repete-- > 0 && marcarLeque(j, e, e.repete < 0 ? 2 : 3, 0.75, 330, LARG_PORRETE, 0.75); },
  },
  fogos: {
    iniciar: (j, e) => mudar(e, 'invoca', 0.8),
    durante: andando,
    concluir(j, e) { const n = vezes(e, 3, 6), a0 = rumo(e); for (let i = 0; i < n; i++) fogoFatuo(j, e, a0 + (i - (n - 1) / 2) * 0.7, e.dano * 0.5, 110, 5); j.som('disparo'); },
  },
  bote: {
    iniciar: (j, e) => { e.repete = vezes(e, 1, 2); return marcarLeque(j, e, 1, 0, 480, LARG_BOTE, 0.9); },
    concluir(j, e) { golpeLinha(j, e, e.ang, 480, LARG_BOTE, e.dano, corDe(e)); j.som('investida'); return !j.fim && e.repete-- > 0 && marcarLeque(j, e, 1, 0, 480, LARG_BOTE, 0.75); },
  },
  chute: { // perna esticada: pega mais curto e mais largo que o bote, e manda longe
    iniciar: (j, e) => { e.repete = vezes(e, 0, 1); return marcarLeque(j, e, 1, 0, 300, LARG_CHUTE, 0.9); },
    concluir(j, e) { const p = j.jogador; if (golpeLinha(j, e, e.ang, 300, LARG_CHUTE, e.dano, corDe(e))) { p.empX += Math.cos(e.ang) * 900; p.empY += Math.sin(e.ang) * 900; } j.som('investida'); return !j.fim && e.repete-- > 0 && marcarLeque(j, e, 1, 0, 300, LARG_CHUTE, 0.75); },
  },
  mergulho: emboscada('sob', 0, 1.5, RAIO_EMERGE),
  queda: emboscada('some', 170, 1.4, RAIO_EMERGE),
  espiral: { // dois braços de fagulhas que giram devagar: ande junto com o vão
    iniciar(j, e) { e.repete = 0; e.brasaT = 0; return preparar(j, e, 0.9, e.r + 26); },
    durante(j, e, dt) {
      if (e.estado !== 'sopro') return false; if (e.estT <= 0) return false; const giro = e.ang; andarLento(j, e, dt, 0.5); e.ang = giro; if ((e.brasaT -= dt) > 0) return true; e.brasaT += 0.13; e.ang += 0.19;
      const n = e.fase2 || e.forca >= 4 ? 3 : 2; for (let i = 0; i < n; i++) { const a = e.ang + i / n * TAU, c = Math.cos(a), s = Math.sin(a); soltarProjetil(j, e, e.x + c * e.r, e.y + s * e.r, c * 160, s * 160, e.dano * 0.5, 9, 6, corDe(e)); } return true;
    },
    concluir(j, e) { if (e.repete++) return false; golpeCirculo(j, e, e.x, e.y, e.r + 26, e.dano * 0.6, corDe(e)); return !j.fim && mudar(e, 'sopro', e.fase2 ? 3.6 : 2.8); },
  },
  cerco: { // anel de círculos em volta do caçador, com duas saídas; depois o centro
    iniciar(j, e) {
      const giro = j.rng() * TAU; e.repete = 1; e.pontos.length = 0; for (let i = 0; i < 9; i++) if (i % 4 !== 3) { const a = giro + i / 9 * TAU; guardarPonto(j, e, e.alvoX + Math.cos(a) * 165, e.alvoY + Math.sin(a) * 165, 50, 1); }
      if (!e.pontos.length) return false; j.som('telegraph'); return mudar(e, 'carga', 1);
    },
    durante: andando,
    concluir(j, e) { cairPontos(j, e, e.repete ? 50 : 90, e.dano); if (!e.repete || j.fim) return false; e.repete = 0; e.pontos.length = 0; guardarPonto(j, e, e.alvoX, e.alvoY, 90, 0.95); return e.pontos.length > 0 && mudar(e, 'carga', 0.95); },
  },
  succao: { // a bocarra puxa; quem corre para fora escapa
    iniciar: (j, e) => preparar(j, e, e.fase2 ? 1.35 : 1.6, RAIO_MORDIDA),
    durante(j, e) {
      if (e.estT <= 0) return false; const dx = e.x - j.jogador.x, dy = e.y - j.jogador.y, d = Math.hypot(dx, dy) || 1, v = d < 420 ? 95 : 0; j.andar.puxaX = dx / d * v; j.andar.puxaY = dy / d * v;
      const a = j.rng() * TAU; j.particula(e.x + Math.cos(a) * 260, e.y + Math.sin(a) * 260, -Math.cos(a) * 420, -Math.sin(a) * 420, 0.5, corDe(e), 4); return true;
    },
    concluir(j, e) { golpeCirculo(j, e, e.x, e.y, RAIO_MORDIDA, e.dano * 1.15, corDe(e)); afastar(j, e); if (!j.fim) anel(j, e, Math.min(20, 8 + 4 * e.forca)); },
  },
  varredura: {
    iniciar: (j, e) => { e.repete = vezes(e, 0, 1); return marcarVarredura(j, e, e.fase2 ? 0.9 : 1); },
    durante(j, e, dt) {
      if (e.estado !== 'varre') return false; e.x = e.x0; e.y = e.y0; e.brasaT += dt; const R = ROTEIROS[e.tipo].varre; // preso ao lugar do aviso
      while (e.estN2 < e.pontos.length && e.pontos[e.estN2 + 1] <= e.brasaT + 1e-6) { e.ang = e.pontos[e.estN2]; e.estN2 += 2; golpeLinha(j, e, e.ang, R.comp, R.larg, e.dano * 0.85, corDe(e)); if (j.fim || !e.vivo) return true; }
      return e.estT > 0;
    },
    concluir(j, e) { j.som('investida'); e.lado = -e.lado; return e.repete-- > 0 && marcarVarredura(j, e, e.fase2 ? 0.6 : 0.8); },
  },
  giro: {
    iniciar: (j, e) => { e.repete = 2 + (e.fase2 ? 1 : 0); return passoGiro(j, e, 1); },
    durante(j, e) { if (e.estado !== 'gira') return false; const k = limitar((1 - Math.max(0, e.estT) / e.estDur - 0.3) / 0.7, 0, 1); e.x = e.x0 + (e.x1 - e.x0) * k; e.y = e.y0 + (e.y1 - e.y0) * k; e.contatoT = Math.max(e.contatoT, 0.2); return e.estT > 0; }, // quem fere é o círculo, não o esbarrão
    concluir(j, e) { golpeCirculo(j, e, e.x1, e.y1, RAIO_GIRO, e.dano * 0.85, corDe(e)); return !j.fim && e.repete-- > 0 && passoGiro(j, e, 0.75); },
  },
  erguer: {
    iniciar(j, e) { e.pontos.length = 0; e.ang = j.rng() * TAU; DESENHOS[ROTEIROS[e.tipo].erguer](e, (x, y, r) => { if (x > ARENA.x0 + 70 && x < ARENA.x1 - 70 && y > ARENA.y0 + 70 && y < ARENA.y1 - 70 && criarObstaculo(j, e, x, y, r, { colado: true })) guardarPonto(j, e, x, y, r, 1); }); if (!e.pontos.length) return false; j.som('telegraph'); return mudar(e, 'carga', 1); },
    durante: andando,
    concluir(j, e) { for (let i = 0; i < e.pontos.length && !j.fim; i += 2) golpeCirculo(j, e, e.pontos[i], e.pontos[i + 1], 30, e.dano * 0.6, corDe(e)); if (e.tipo === 'filhoteFenrir') j.zona('geloLiso', e.alvoX, e.alvoY, 115, 7, corDe(e)); },
  },
  cabeca: { // vai e volta pela linha marcada; sem ela, ele continua trotando
    iniciar: (j, e) => { e.repete = e.fase2 ? 1 : 0; return mirarCabeca(j, e, 0.9); },
    durante(j, e, dt) {
      if (e.estado !== 'semCabeca') return false; ANDAR.trote(j, e, dt); e.brasaT -= dt;
      if (e.estN2 && e.brasaT <= 0) { e.estN2 = 0; e.estT = e.estDur = lancarCabeca(j, e, e.x1, e.y1, e.x, e.y) + 0.15; } return e.estT > 0;
    },
    concluir(j, e) {
      if (e.estado === 'semCabeca') return e.repete-- > 0 && mirarCabeca(j, e, 0.75);
      e.x1 = e.x + Math.cos(e.ang) * e.alcanceInv; e.y1 = e.y + Math.sin(e.ang) * e.alcanceInv; e.brasaT = lancarCabeca(j, e, e.x, e.y, e.x1, e.y1); e.estN2 = 1; return mudar(e, 'semCabeca', e.brasaT + 1);
    },
  },
  cuspe: { // bolas em arco: o círculo no chão é o aviso, e vale mesmo que o chefe caia
    iniciar: (j, e) => { e.repete = e.fase2 ? 1 : 0; return mudar(e, 'carga', 0.5); },
    durante: andando,
    concluir(j, e) { const n = vezes(e, 3, 6), a0 = j.rng() * TAU; for (let i = 0; i < n; i++) { const a = a0 + i * 2.4, d = i ? j.rng.entre(85, 190) : 0; lancarBomba(j, e, e.alvoX + Math.cos(a) * d, e.alvoY + Math.sin(a) * d, RAIO_BOMBA, 1.1 + i * 0.14, e.dano * 0.8, corDe(e)); } j.som('disparo'); return e.repete-- > 0 && mudar(e, 'carga', 0.7); },
  },
};
