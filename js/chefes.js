// Chefes: um objeto por id em PADROES, com atualizar(j,e,dt). A morte é tratada por j.matar → j.chefeMorreu.
import { CHEFES } from './dados/inimigos.js';
import { ARENA, ANDARES_POR_CHEFE, LIMITES } from './config.js';
import { limitar, TAU } from './util.js';
import { planoAndar } from './andares.js';
import { novoInimigo, criarInimigo, seguirAlvo, mirarInvestida, iniciarInvestida, investir, explodirNoCacador, folgaToque } from './inimigos.js';

// CHEFES traz os números da 1ª aparição; daí em diante crescem na mesma proporção dos inimigos comuns.
export function criarChefe(j, id, andar) {
  const def = CHEFES[id]; if (!def) return null;
  const base = planoAndar(ANDARES_POR_CHEFE), p = planoAndar(andar);
  const e = novoInimigo(j, def, ARENA.w / 2, ARENA.y0 + 190, { vida: p.vidaMult / base.vidaMult, vel: p.velMult / base.velMult, dano: p.danoMult / base.danoMult }, 1.2);
  if (!e) return null;
  e.chefe = true; e.forca = Math.max(1, Math.floor(andar / ANDARES_POR_CHEFE)); e.estT = 1.6; j.chefe = e; j.som('chefe');
  return e;
}
export function atualizarChefe(j, e, dt) { PADROES[e.tipo]?.(j, e, dt); }

function mudar(e, estado, t) { e.estado = estado; e.estT = t; e.vx = e.vy = 0; }
const RAIO_EXPLOSAO = 125;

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
function prepararExplosao(j, e, dur) {
  if (!j.telegraph('circulo', e.x, e.y, dur, { r: RAIO_EXPLOSAO + folgaToque(j), dono: e.id })) return false;
  mudar(e, 'carga', dur); j.som('telegraph'); return true;
}
function invocar(j, e) {
  const n = 4 + 2 * Math.min(6, e.forca), p = j.jogador;
  for (let i = 0; i < n && j.inimigos.n < LIMITES.inimigos * 0.45; i++) {
    const a = i / n * TAU, x = limitar(e.x + Math.cos(a) * 125, ARENA.x0 + 20, ARENA.x1 - 20), y = limitar(e.y + Math.sin(a) * 125, ARENA.y0 + 20, ARENA.y1 - 20);
    if (Math.hypot(x - p.x, y - p.y) > 90) criarInimigo(j, 'perseguidor', x, y);
  }
  j.efeito('nova', e.x, e.y, 150, 0.5, '#B79CFF');
}

const CICLO = ['investida', 'explosao', 'investida', 'invocacao', 'explosao'];
const PADROES = {
  // Anda → ataque telegrafado → pausa vulnerável. Com metade da vida, anda menos entre os ataques.
  guardiao(j, e, dt) {
    const furia = e.vida < e.vidaMax * 0.5, pausa = () => mudar(e, 'pausa', furia ? 0.8 : 1.1);
    if (e.estado === 'investida') {
      if (!investir(j, e, dt)) return;
      if (e.repete-- > 0 && j.jogador.invisivel <= 0 && mirarInvestida(j, e, 0.65, 460, 640)) return;
      pausa(); return;
    }
    e.estT -= dt;
    if (e.estado === 'anda') {
      seguirAlvo(j, e, dt); if (e.estT > 0 || j.jogador.invisivel > 0) return;
      const ataque = CICLO[e.estN % CICLO.length]; let ok = true;
      if (ataque === 'investida') { e.repete = Math.min(2, e.forca - 1); ok = mirarInvestida(j, e, 0.95, 520, 600); }
      else if (ataque === 'explosao') { e.repete = e.forca >= 3 ? 1 : 0; ok = prepararExplosao(j, e, 0.9); }
      else mudar(e, 'invoca', 0.7);
      if (ok) e.estN++; else e.estT = 0.5;
      return;
    }
    if (e.estT > 0) return;
    if (e.estado === 'mira') iniciarInvestida(j, e);
    else if (e.estado === 'carga') {
      anel(j, e, Math.min(24, 12 + 4 * (e.forca - 1))); j.efeito('explosao', e.x, e.y, RAIO_EXPLOSAO, 0.4, '#FF6B5E');
      explodirNoCacador(j, e.x, e.y, RAIO_EXPLOSAO, e.dano, e.def.nome);
      if (e.repete-- > 0 && prepararExplosao(j, e, 0.7)) return;
      pausa();
    } else if (e.estado === 'invoca') { invocar(j, e); pausa(); }
    else mudar(e, 'anda', furia ? 1.1 : 1.8);
  },
};
