// Chefes: máquina comum (anda → ataque telegrafado → pausa vulnerável) e uma tabela de ataques.
// Chefe novo = dados em CHEFES + sequência em CICLOS. A morte é tratada por j.matar → j.chefeMorreu.
import { CHEFES } from './dados/inimigos.js';
import { ARENA, ANDARES_POR_CHEFE, LIMITES } from './config.js';
import { limitar, TAU } from './util.js';
import { planoAndar } from './andares.js';
import { novoInimigo, criarInimigo, seguirAlvo, mirarInvestida, iniciarInvestida, investir, explodirNoCacador, folgaToque, mirarTiro, atirar } from './inimigos.js';

// CHEFES traz os números do andar 5; daí em diante crescem na mesma proporção dos inimigos comuns.
export function criarChefe(j, id, andar) {
  const def = CHEFES[id]; if (!def) return null;
  const base = planoAndar(ANDARES_POR_CHEFE), p = planoAndar(andar);
  const e = novoInimigo(j, def, ARENA.w / 2, ARENA.y0 + 190, { vida: p.vidaMult / base.vidaMult, vel: p.velMult / base.velMult, dano: p.danoMult / base.danoMult }, 1.2);
  if (!e) return null;
  e.chefe = true; e.forca = Math.max(1, Math.floor(andar / ANDARES_POR_CHEFE)); e.estT = 1.6; e.pontos = []; j.chefe = e; j.som('chefe');
  return e;
}

const CICLOS = {
  guardiao: ['investida', 'explosao', 'investida', 'invocacao', 'explosao'],
  tecela: ['teias', 'leque', 'enxame', 'leque', 'teias', 'leque'],
  sino: ['ondas', 'pilares', 'ondas', 'invocacao', 'pilares'],
};
const furia = (e) => e.vida < e.vidaMax * 0.5; // com metade da vida, respira menos entre ataques
function mudar(e, estado, t) { e.estado = estado; e.estT = t; e.vx = e.vy = 0; return true; }
const pausar = (e) => mudar(e, 'pausa', furia(e) ? 0.8 : 1.1);

export function atualizarChefe(j, e, dt) {
  const visivel = j.jogador.invisivel <= 0;
  if (e.estado === 'investida') {
    if (!investir(j, e, dt)) return;
    if (!(e.repete-- > 0 && visivel && mirarInvestida(j, e, 0.65, 460, 640))) pausar(e);
    return;
  }
  e.estT -= dt;
  if (e.estado === 'anda') {
    seguirAlvo(j, e, dt); if (e.estT > 0 || !visivel) return;
    const ciclo = CICLOS[e.tipo]; e.ataque = ciclo[e.estN % ciclo.length];
    if (ATAQUES[e.ataque].iniciar(j, e)) e.estN++; else e.estT = 0.5;
  } else if (e.estT > 0) return;
  else if (e.estado === 'mira') iniciarInvestida(j, e);
  else if (e.estado === 'pausa') mudar(e, 'anda', furia(e) ? 1.1 : 1.8);
  else if (!ATAQUES[e.ataque].concluir(j, e)) pausar(e); // true = emendou outra preparação
}

// --- Peças dos ataques ----------------------------------------------------------
const RAIO_EXPLOSAO = 125, RAIO_TEIA = 62, RAIO_PILAR = 56, ALCANCE_LEQUE = 560;

function preparar(j, e, dur, r) {
  if (!j.telegraph('circulo', e.x, e.y, dur, { r, dono: e.id })) return false;
  j.som('telegraph'); return mudar(e, 'carga', dur);
}
// Marca `n` círculos: o primeiro no caçador, os outros ao redor dele. As posições ficam em e.pontos (x,y,x,y...).
function marcarPontos(j, e, n, r, dur) {
  const p = j.jogador, giro = j.rng() * TAU; e.pontos.length = 0;
  for (let i = 0; i < n; i++) {
    const a = giro + i / Math.max(1, n - 1) * TAU, d = i ? j.rng.entre(110, 230) : 0;
    const x = limitar(p.x + Math.cos(a) * d, ARENA.x0 + 20, ARENA.x1 - 20), y = limitar(p.y + Math.sin(a) * d, ARENA.y0 + 20, ARENA.y1 - 20);
    if (j.telegraph('circulo', x, y, dur, { r, dono: e.id })) e.pontos.push(x, y);
  }
  if (!e.pontos.length) return false;
  j.som('telegraph'); return mudar(e, 'carga', dur);
}
// Anel de projéteis com quatro vãos largos, girado ao acaso.
function anel(j, e, n) {
  const giro = j.rng() * TAU, porSetor = n / 4, v = 165 + 10 * Math.min(4, e.forca - 1);
  for (let i = 0; i < n; i++) {
    if (i % porSetor === 0) continue;
    const a = giro + i / n * TAU, c = Math.cos(a), s = Math.sin(a);
    j.projetilInimigo(e.x + c * e.r, e.y + s * e.r, c * v, s * v, e.dano * 0.55, 9, 7);
  }
  j.som('explosao');
}
function invocar(j, e, tipo, n) {
  const p = j.jogador;
  for (let i = 0; i < n && j.inimigos.n < LIMITES.inimigos * 0.45; i++) {
    const a = i / n * TAU, x = limitar(e.x + Math.cos(a) * 125, ARENA.x0 + 20, ARENA.x1 - 20), y = limitar(e.y + Math.sin(a) * 125, ARENA.y0 + 20, ARENA.y1 - 20);
    if (Math.hypot(x - p.x, y - p.y) > 90) criarInimigo(j, tipo, x, y);
  }
  j.efeito('nova', e.x, e.y, 150, 0.5, '#B79CFF');
}
// Onda com um vão em direção próxima à do caçador, para dar tempo de alcançá-lo.
function badalar(j, e) {
  const r0 = e.r, vel = 165 + 6 * Math.min(5, e.forca), z = j.zona('onda', e.x, e.y, r0, (720 - r0) / vel, '#FFE3A0', { dano: e.dano * 0.45, empurra: 420, tique: vel });
  if (z) { z.a = 24; z.ang = Math.atan2(j.jogador.y - e.y, j.jogador.x - e.x) + j.rng.entre(-1, 1); z.b = Math.max(0.36, 0.55 - 0.03 * e.forca); }
  j.som('sino');
}

const ATAQUES = {
  investida: { iniciar: (j, e) => { e.repete = Math.min(2, e.forca - 1); return mirarInvestida(j, e, 0.95, 520, 600); } },
  explosao: {
    iniciar: (j, e) => { e.repete = e.forca >= 3 ? 1 : 0; return preparar(j, e, 0.9, RAIO_EXPLOSAO + folgaToque(j)); },
    concluir(j, e) {
      anel(j, e, Math.min(24, 12 + 4 * (e.forca - 1))); j.efeito('explosao', e.x, e.y, RAIO_EXPLOSAO, 0.4, '#FF6B5E');
      explodirNoCacador(j, e.x, e.y, RAIO_EXPLOSAO, e.dano, e.def.nome);
      return e.repete-- > 0 && preparar(j, e, 0.7, RAIO_EXPLOSAO + folgaToque(j));
    },
  },
  invocacao: { iniciar: (j, e) => mudar(e, 'invoca', 0.7), concluir: (j, e) => invocar(j, e, 'perseguidor', 4 + 2 * Math.min(6, e.forca)) },
  enxame: { iniciar: (j, e) => mudar(e, 'invoca', 0.7), concluir: (j, e) => invocar(j, e, 'veloz', 6 + 2 * Math.min(6, e.forca)) },
  teias: {
    iniciar: (j, e) => marcarPontos(j, e, 3 + Math.min(4, e.forca), RAIO_TEIA, 0.9),
    concluir(j, e) { for (let i = 0; i < e.pontos.length; i += 2) j.zona('teiaInimiga', e.pontos[i], e.pontos[i + 1], RAIO_TEIA, 5.5, '#E6DAFF'); },
  },
  leque: {
    iniciar(j, e) {
      const n = Math.min(9, 3 + 2 * Math.min(3, e.forca >> 1)), p = j.jogador, a0 = Math.atan2(p.y - e.y, p.x - e.x); e.pontos.length = 0;
      for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * 0.26; if (mirarTiro(j, e, a, ALCANCE_LEQUE, 0.8)) e.pontos.push(a); }
      if (!e.pontos.length) return false;
      j.som('telegraph'); return mudar(e, 'carga', 0.8);
    },
    concluir(j, e) { for (const a of e.pontos) atirar(j, e, a, ALCANCE_LEQUE, e.dano * 0.6, 330); j.som('disparo'); },
  },
  ondas: {
    iniciar: (j, e) => { e.repete = 1 + (e.forca >= 6 ? 1 : 0); return preparar(j, e, 0.9, e.r + 30); },
    concluir(j, e) { badalar(j, e); return e.repete-- > 0 && preparar(j, e, 1.1, e.r + 30); },
  },
  pilares: {
    iniciar: (j, e) => { e.repete = furia(e) ? 2 : 1; return marcarPontos(j, e, 3 + Math.min(4, e.forca), RAIO_PILAR + folgaToque(j), 1); },
    concluir(j, e) {
      for (let i = 0; i < e.pontos.length; i += 2) { const x = e.pontos[i], y = e.pontos[i + 1]; j.efeito('pilar', x, y, RAIO_PILAR, 0.5, '#FFE3A0'); explodirNoCacador(j, x, y, RAIO_PILAR, e.dano, e.def.nome); }
      j.som('explosao'); return e.repete-- > 0 && marcarPontos(j, e, 3 + Math.min(4, e.forca), RAIO_PILAR + folgaToque(j), 0.9);
    },
  },
};
