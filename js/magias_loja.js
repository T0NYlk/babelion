// Magias à venda na loja (rodada 4). Mesmo motor das outras: registram formas, zonas e projéteis em js/magias.js.
import { TAU, limitar } from './util.js';
import { ARENA } from './config.js';
import { registrarForma, registrarZona, registrarProjetil, danoDe, areaDe, tocavel, cresce, golpear, golpearArea, largarRastro, novoProjetil, zonaDe, melhorAglomerado, somAcerto, somExplosao } from './magias.js';

// --- Gêiser: a água ferve (aviso) e sobe em três jatos que jogam os inimigos para fora. z.b = próximo jato, z.a = força do jato na tela ---
registrarForma('geiser', { lancar(j, x, m, f) {
  const b = m.def.base, r = b.raio * areaDe(j, m, f); let saiu = false;
  for (let k = 0; k < f.qtd; k++) {
    if (!melhorAglomerado(j, x, m, 'geiser', b.alcance, r)) break;
    const z = zonaDe(j, x, m, f, 'geiser', limitar(x.alvo.x, ARENA.x0 + 16, ARENA.x1 - 16), limitar(x.alvo.y, ARENA.y0 + 16, ARENA.y1 - 16), r, b.dur, danoDe(j, m, f), 9); if (!z) break;
    z.b = (0.4 + k * 0.12) / f.velMult; saiu = true; if (f.rastro) largarRastro(j, x, m, f, z.x, z.y, r * 0.6, 2.2);
  }
  return saiu;
} });
registrarZona('geiser', (j, x, z, dt, m, f) => {
  z.a = Math.max(0, z.a - dt * 3); if (z.t >= z.dur) { z.vivo = false; return; }
  if (f.persegue) { const e = j.maisProximo(z.x, z.y, 220); if (e) { const d = Math.hypot(e.x - z.x, e.y - z.y) || 1, v = Math.min(d, 60 * f.persegue * dt); z.x += (e.x - z.x) / d * v; z.y += (e.y - z.y) / d * v; } }
  if ((z.b -= dt) > 0) return; z.b = m.def.base.batida / f.velMult; z.a = 1; const g = cresce(f, z.t / z.dur), r = z.r * Math.sqrt(g);
  j.efeito('geiser', z.x, z.y, r, 0.4, z.cor); somExplosao(j, x); golpearArea(j, x, m, f, z.x, z.y, r, z.dano * g, 1.6);
});

// --- Farol: um facho gira uma volta em torno do caçador e corta quem cruza, uma vez por volta. z.ang = ângulo, z.a = comprimento ---
registrarForma('farol', { lancar(j, x, m, f) {
  const b = m.def.base, p = j.jogador, alvo = j.maisProximo(p.x, p.y, b.alcance + 60); if (!alvo) return false;
  const a0 = Math.atan2(alvo.y - p.y, alvo.x - p.x) - 0.35; let saiu = false;
  for (let k = 0; k < f.qtd; k++) { const z = zonaDe(j, x, m, f, 'farol', p.x, p.y, b.raio, b.dur / f.velMult, danoDe(j, m, f), 9); if (!z) break; z.ang = a0 + k * TAU / f.qtd; z.a = b.alcance * Math.sqrt(areaDe(j, m, f)); z.b = 0; saiu = true; }
  return saiu;
} });
registrarZona('farol', (j, x, z, dt, m, f) => {
  const p = j.jogador; z.x = p.x; z.y = p.y; if (z.t >= z.dur) { z.vivo = false; return; }
  const passo = Math.min(TAU / z.dur * dt * (1 + 0.15 * f.persegue), 0.6), g = cresce(f, z.t / z.dur), L = j.inimigosEm(z.x, z.y, z.a, x.b1); let n = 0;
  for (let i = 0; i < L.length; i++) {
    const e = L[i]; if (!tocavel(e)) continue; const dx = e.x - z.x, dy = e.y - z.y, d = Math.hypot(dx, dy) || 1; let r = Math.atan2(dy, dx) - z.ang; r = ((r % TAU) + TAU) % TAU;
    if (r < passo) { n++; golpear(j, e, z.dano * g, f, dx, dy, 0.6); } // o centro do inimigo entra no facho uma única vez por volta
  }
  z.ang += passo; if (n) somAcerto(j, x);
  if (f.rastro && (z.b -= dt) <= 0) { z.b = 0.2; largarRastro(j, x, m, f, z.x + Math.cos(z.ang) * z.a * 0.75, z.y + Math.sin(z.ang) * z.a * 0.75, 20); }
});

// --- Enxame: vagalumes abrem em leque e fecham cada um num alvo. p.c = fase do zigue-zague ---
registrarForma('enxame', { lancar(j, x, m, f) {
  const b = m.def.base, p = j.jogador, alvo = j.maisProximo(p.x, p.y, b.alcance); if (!alvo) return false;
  const ang = Math.atan2(alvo.y - p.y, alvo.x - p.x), r = b.raio * areaDe(j, m, f);
  for (let k = 0; k < f.qtd; k++) { const q = novoProjetil(j, m, f, 'vagalume', p.x, p.y, ang + (k - (f.qtd - 1) / 2) * Math.min(0.5, 3.6 / f.qtd), b.vel * f.velMult * (0.85 + 0.3 * j.rng()), r, b.dur); if (!q) break; q.c = k; }
  return true;
} });
registrarProjetil('vagalume', (j, x, p, dt, m, f) => {
  const a = p.t > 0.16 ? j.maisProximo(p.x, p.y, 210 + 90 * f.persegue, p.acertados) : null, v = Math.hypot(p.vx, p.vy); let d = a ? Math.atan2(a.y - p.y, a.x - p.x) - p.ang : 0; d = Math.atan2(Math.sin(d), Math.cos(d));
  const g = (6.5 + 3 * f.persegue) * dt; p.ang += limitar(d, -g, g) + Math.sin(p.t * 17 + p.c * 2) * 2.2 * dt; p.vx = Math.cos(p.ang) * v; p.vy = Math.sin(p.ang) * v;
});
