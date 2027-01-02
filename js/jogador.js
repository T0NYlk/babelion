// Movimento, dash, vida e escudo do caçador.
import { JOGADOR, ARENA, ESCADA } from './config.js';
import { limitar } from './util.js';
import { ganchoReliquias, reliquiaSalva } from './reliquias.js';

export function criarJogador() {
  return {
    x: ARENA.w / 2, y: ARENA.y1 - 90, vx: 0, vy: 0, r: JOGADOR.raio, vida: JOGADOR.vidaMax, vidaMax: JOGADOR.vidaMax,
    dirX: 1, dirY: 0, // última direção de movimento (normalizada)
    olhar: 1,         // 1 = direita, -1 = esquerda (espelhar o desenho)
    parado: 0, movendo: 0, // segundos contínuos parado / em movimento
    cargas: JOGADOR.dashCargas, cargasMax: JOGADOR.dashCargas, recarga: 0,
    dashT: 0, dashX: 0, dashY: 0, invT: 0, escudo: 0, escudoCarga: 0,
    velBonus: 0, invisivel: 0, preso: 0, empX: 0, empY: 0, flash: 0, t: 0, distancia: 0,
  };
}

export function atualizarJogador(j, dt, entrada) {
  const p = j.jogador; p.t += dt;
  p.invT = Math.max(0, p.invT - dt); p.flash = Math.max(0, p.flash - dt); p.invisivel = Math.max(0, p.invisivel - dt); p.preso = Math.max(0, p.preso - dt);
  if (p.cargas < p.cargasMax) { p.recarga += dt / j.mods.recargaDash; if (p.recarga >= 1) { p.cargas++; p.recarga = 0; } } else p.recarga = 0;
  let ix = entrada.x, iy = entrada.y; const m = Math.hypot(ix, iy);
  const ox = p.x, oy = p.y;
  if (p.dashT > 0) {
    p.dashT -= dt; if (j.mods.rastroDash && (p.rastroDomT = (p.rastroDomT || 0) - dt) <= 0) { const f = j.mods.rastroDash > 1; p.rastroDomT = 0.045; j.zona('rastro', p.x, p.y, f ? 34 : 24, f ? 2.4 : 1.2, '#FFD97A', { dano: (f ? 11 : 9) * j.escalaNivel(), tique: 0.3, origem: { dom: 'dash', lento: f } }); }
    p.vx = p.dashX * JOGADOR.dashVel; p.vy = p.dashY * JOGADOR.dashVel;
  } else {
    const v = p.preso > 0 ? 0 : JOGADOR.vel * j.mods.vel * (1 + p.velBonus) * j.perigoVel, k = Math.min(1, dt * 16 * (1 - 0.85 * j.perigoAtrito)); // gelo: demora a virar e a parar
    p.vx += (ix * v - p.vx) * k; p.vy += (iy * v - p.vy) * k;
  }
  const f = Math.exp(-7 * dt); p.empX *= f; p.empY *= f;
  p.x += (p.vx + p.empX + j.perigoEmpX) * dt; p.y += (p.vy + p.empY + j.perigoEmpY) * dt;
  // Com a escada aberta, o vão dela também é chão.
  const noVao = j.andar.escadaAberta && Math.abs(p.x - ESCADA.x) < ESCADA.w / 2 - p.r;
  p.x = limitar(p.x, ARENA.x0 + p.r, ARENA.x1 - p.r);
  p.y = limitar(p.y, (noVao ? ESCADA.y : ARENA.y0) + p.r, ARENA.y1 - p.r);
  if (m > 0.05 || p.dashT > 0) p.distancia += Math.hypot(p.x - ox, p.y - oy); // ser levado pelo vento não conta como correr
  if (m > 0.05 || p.dashT > 0) {
    p.movendo += dt; p.parado = 0;
    const d = p.dashT > 0 ? 1 : m, dx = p.dashT > 0 ? p.dashX : ix, dy = p.dashT > 0 ? p.dashY : iy;
    p.dirX = dx / d; p.dirY = dy / d; if (Math.abs(p.dirX) > 0.15) p.olhar = p.dirX > 0 ? 1 : -1;
  } else { p.parado += dt; if (p.parado > 0.12) p.movendo = 0; }
}

export function tentarDash(j, x, y) {
  const p = j.jogador; if (p.cargas < 1 || p.dashT > 0 || !j.rodando) return false;
  let m = Math.hypot(x, y); if (m < 0.01) { x = p.dirX; y = p.dirY; m = Math.hypot(x, y) || 1; }
  p.cargas--; p.dashX = x / m; p.dashY = y / m; p.dashT = JOGADOR.dashDur; p.preso = 0;
  p.invT = Math.max(p.invT, JOGADOR.dashInv); j.som('dash'); ganchoReliquias(j, 'aoDash'); j.patrono.aoDash?.(j);
  return true;
}

export function ferirJogador(j, dano, fonte = '') {
  const p = j.jogador; if (!j.rodando || p.invT > 0 || p.vida <= 0) return false;
  if (p.escudo > 0) {
    p.escudo = 0; p.escudoCarga = 0; p.parado = 0; p.invT = 0.6; j.efeito('escudo', p.x, p.y, 46, 0.4, '#FFE3A0'); j.som('escudo'); j.patrono.aoQuebrarEscudo?.(j);
    if (j.mods.escudoAndar > 1) { j.efeito('nova', p.x, p.y, 140, 0.35, '#FFE3A0'); for (const e of [...j.inimigosEm(p.x, p.y, 140)]) j.ferir(e, 22 * j.escalaNivel(), { dom: 'vida' }); }
    return false;
  }
  p.vida -= dano * j.mods.danoRecebido; p.invT = JOGADOR.invAposDano; p.flash = 0.25; j.tremor = Math.min(1, j.tremor + 0.55); j.ultimoDano = fonte;
  j.som('dano'); j.avisar('dano', dano); ganchoReliquias(j, 'aoReceberDano', dano); j.patrono.aoReceberDano?.(j, dano);
  if (p.vida <= 0 && !reliquiaSalva(j)) { p.vida = 0; j.terminar('morte'); }
  return true;
}
export function curar(j, v) {
  const p = j.jogador, a = p.vida; p.vida = Math.min(p.vidaMax, p.vida + v);
  if (p.vida - a >= 1) j.texto(p.x, p.y - 34, '+' + Math.round(p.vida - a), '#7BE38B', 1);
}
