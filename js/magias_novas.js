// Magias gerais da rodada 2. Registram formas e zonas em js/magias.js; runas de impacto, espelho, satélites e retorno vêm de lá.
import { ARENA } from './config.js';
import { TAU, limitar } from './util.js';
import { pontoNaTela } from './camera.js';
import { registrarForma, registrarZona, registrarProjetil, danoDe, areaDe, intervaloDe, tocavel, cresce, cresceLonge, golpear, golpearArea, largarRastro, novoProjetil, zonaDe, reagir, melhorAglomerado, somAcerto, somExplosao, contarPersistentes } from './magias.js';

const noX = (x) => limitar(x, ARENA.x0 + 16, ARENA.x1 - 16), noY = (y) => limitar(y, ARENA.y0 + 16, ARENA.y1 - 16);

// --- Singularidade: puxa, fere de leve e implode ao fechar. z.b = dano da implosão ---------
registrarForma('singularidade', { lancar(j, x, m, f) {
  const b = m.def.base, r = b.raio * areaDe(j, m, f); let saiu = false;
  for (let k = 0; k < f.qtd; k++) {
    if (!melhorAglomerado(j, x, m, 'singularidade', b.alcance, r)) break;
    const J = j.jogador, dx = x.alvo.x - J.x, dy = x.alvo.y - J.y, d = Math.hypot(dx, dy) || 1, s = Math.max(1, (r + 15) / d); // abre longe o bastante para nunca juntar a horda em cima do caçador
    const z = zonaDe(j, x, m, f, 'singularidade', J.x + dx * s, J.y + dy * s, k ? r * 0.8 : r, b.dur / f.velMult, danoDe(j, m, f), 0.3); if (!z) break;
    saiu = true; z.b = z.r; if (f.rastro) largarRastro(j, x, m, f, z.x, z.y, r * 0.6, 2.4);
  }
  if (saiu) j.som('singularidade'); return saiu;
} });
registrarZona('singularidade', (j, x, z, dt, m, f) => {
  const g = cresce(f, z.t / z.dur); z.r = z.b * Math.sqrt(g); z.tiqueT -= dt; const tique = z.tiqueT <= 0; if (tique) z.tiqueT = z.tique;
  const L = j.inimigosEm(z.x, z.y, z.r, x.b1);
  for (let i = 0; i < L.length; i++) {
    const e = L[i]; if (!tocavel(e)) continue; const dx = z.x - e.x, dy = z.y - e.y;
    if (dx * dx + dy * dy > 144) j.empurrar(e, dx, dy, 1000 * dt); if (tique) golpear(j, e, z.dano * 0.1 * g, f, dx, dy, 0.25);
  }
  if (z.t < z.dur) return; z.vivo = false;
  j.efeito('implosao', z.x, z.y, z.r, 0.4, z.cor); somExplosao(j, x); golpearArea(j, x, m, f, z.x, z.y, z.r * 0.9, z.dano * g);
});

// --- Serpente Arcana: projétil que vira para o alvo mais próximo ainda não mordido ---------
registrarForma('serpenteArcana', { lancar(j, x, m, f) {
  const b = m.def.base, p = j.jogador, alvo = j.maisProximo(p.x, p.y, b.alcance); if (!alvo) return false;
  const ang = Math.atan2(alvo.y - p.y, alvo.x - p.x), r = b.raio * areaDe(j, m, f);
  for (let k = 0; k < f.qtd; k++) novoProjetil(j, m, f, 'serpente', p.x, p.y, ang + (k % 2 ? 1 : -1) * (0.9 + 0.5 * (k >> 1)), b.vel * f.velMult, r, b.dur); // sai de lado e curva para o alvo
  return true;
} });
registrarProjetil('serpente', (j, x, p, dt, m, f) => {
  const a = j.maisProximo(p.x, p.y, 300 + 120 * f.persegue, p.acertados), v = Math.hypot(p.vx, p.vy);
  let d = a ? Math.atan2(a.y - p.y, a.x - p.x) - p.ang : 0; d = Math.atan2(Math.sin(d), Math.cos(d));
  const g = (4.6 + 3 * f.persegue) * dt; p.ang += limitar(d, -g, g) + Math.sin(p.t * 15) * 2.4 * dt; p.vx = Math.cos(p.ang) * v; p.vy = Math.sin(p.ang) * v;
  if ((p.c -= dt) <= 0) { p.c = 0.04; j.efeito('serpenteCorpo', p.x, p.y, p.r * 0.72, 0.34, p.cor); }
});

// --- Totem: fincado perto do grupo mais cheio, pulsa até sumir. z.b = próximo pulso ---------
registrarForma('totem', { lancar(j, x, m, f) {
  const b = m.def.base, r = b.raio * areaDe(j, m, f); let saiu = false;
  for (let k = 0; k < f.qtd; k++) {
    if (!melhorAglomerado(j, x, m, 'totem', b.alcance, r)) break;
    const z = zonaDe(j, x, m, f, 'totem', noX(x.alvo.x), noY(x.alvo.y), r, b.dur, danoDe(j, m, f), 9); if (!z) break; saiu = true; z.b = 0.25 + k * 0.15;
  }
  return saiu;
} });
registrarZona('totem', (j, x, z, dt, m, f) => {
  if (z.t >= z.dur) { z.vivo = false; return; } z.b -= dt; z.a = Math.max(0, z.a - dt * 4);
  if (f.rastro && f.persegue && (z.c += dt) > 0.6) { z.c = 0; largarRastro(j, x, m, f, z.x, z.y, 26); }
  if (z.b > 0) return; z.b = m.def.base.batida / f.velMult; z.a = 1; const g = cresce(f, z.t / z.dur), r = z.r * Math.sqrt(g);
  j.efeito('nova', z.x, z.y, r, 0.3, z.cor); if (golpearArea(j, x, m, f, z.x, z.y, r, z.dano * g, 2)) somAcerto(j, x);
});

// --- Minas Rúnicas: z.r = gatilho, z.b = raio da explosão -------------------------------------
const MAX_MINAS = 14;
registrarForma('minas', { lancar(j, x, m, f) {
  const b = m.def.base, p = j.jogador, Z = j.zonas; if (!j.maisProximo(p.x, p.y, 380)) return false; let n = 0, velha = null, saiu = false;
  for (let i = 0; i < Z.n; i++) { const z = Z.itens[i]; if (z.vivo && z.tipo === 'mina' && z.magia === m) { n++; if (!velha || z.t > velha.t) velha = z; } }
  if (n + f.qtd > MAX_MINAS && velha) velha.t = velha.dur; // a mais antiga detona e abre espaço
  const gira = j.rng() * TAU, a0 = areaDe(j, m, f);
  for (let k = 0; k < f.qtd; k++) {
    const e = k ? null : j.maisProximo(p.x, p.y, 260), a = e ? Math.atan2(e.y - p.y, e.x - p.x) + (j.rng() - 0.5) * 0.6 : gira + k * TAU / f.qtd, d = b.alcance * (0.45 + 0.55 * j.rng());
    const z = zonaDe(j, x, m, f, 'mina', noX(p.x + Math.cos(a) * d), noY(p.y + Math.sin(a) * d), 20 * Math.sqrt(a0), b.dur, danoDe(j, m, f), 9); if (!z) break;
    z.b = b.raio * a0; saiu = true; if (f.rastro) largarRastro(j, x, m, f, z.x, z.y, 30 * a0, 2);
  }
  return saiu;
} });
registrarZona('mina', (j, x, z, dt, m, f) => {
  let toca = z.t >= z.dur; z.a = Math.min(1, z.t / 0.35); // arma em 0,35 s
  if (!toca && z.a >= 1) { const L = j.inimigosEm(z.x, z.y, z.r, x.b1); for (let i = 0; i < L.length && !toca; i++) toca = tocavel(L[i]); }
  if (!toca) return; z.vivo = false; const g = cresce(f, z.t / 2), r = z.b * Math.sqrt(g);
  j.efeito('explosao', z.x, z.y, r, 0.32, z.cor); j.explodirParticulas(z.x, z.y, z.cor, 6, 200); somExplosao(j, x); golpearArea(j, x, m, f, z.x, z.y, r, z.dano * g);
});

// --- Lâmina Bumerangue: freia, para e volta ao caçador ------------------------------------------
registrarForma('bumerangue', { lancar(j, x, m, f) {
  const b = m.def.base, p = j.jogador, alvo = j.maisProximo(p.x, p.y, b.alcance + 40); if (!alvo) return false;
  const ang = Math.atan2(alvo.y - p.y, alvo.x - p.x), r = b.raio * areaDe(j, m, f);
  for (let k = 0; k < f.qtd; k++) { const q = novoProjetil(j, m, f, 'bumerangue', p.x, p.y, ang + (k % 2 ? 1 : -1) * 0.38 * ((k + 1) >> 1), b.vel * f.velMult, r, b.dur); if (!q) break; q.resta = 1; q.c = b.vel * f.velMult; }
  return true;
} });
registrarProjetil('bumerangue', (j, x, p, dt, m, f) => {
  const q = j.jogador;
  if (!p.b) { const v = p.c * Math.max(0.12, 1.5 * (1 - p.t / p.dur)); p.vx = Math.cos(p.ang) * v; p.vy = Math.sin(p.ang) * v; if (p.t >= p.dur - 0.02 || !pontoNaTela(j, p.x + p.vx * dt, p.y + p.vy * dt, -p.r)) { p.b = 1; // na beira da tela, volta
 if (p.resta > 0) p.resta = 0; p.t = 0; p.dur = 1.6; p.perfura = f.perfura; p.acertados.length = 0; } return; }
  const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy), v = Math.min(1, 0.25 + p.t * 2.2) * p.c * 1.15;
  if (d < 20) { // com a runa Retornar, sai de novo para o outro lado
    if (f.retornar && p.resta !== -1) { p.b = 0; p.resta = -1; p.t = 0; p.dur = m.def.base.dur; p.dano *= 0.6 + 0.2 * f.retornar; p.acertados.length = 0; p.perfura = f.perfura; return; }
    p.vivo = false; return;
  }
  p.vx = dx / d * v; p.vy = dy / d * v; p.ang = Math.atan2(dy, dx);
});

// --- Familiar: z.a = estado (0 ao lado, 1 mergulho, 2 volta), z.alvo = id, z.b = espera, z.c = atravessados ---------
registrarForma('familiar', { manter(j, x, m, dt) {
  const b = m.def.base, f = m.spec.fases[0], p = j.jogador, Z = j.zonas, area = areaDe(j, m, f), vel = b.vel * f.velMult * (1 + 0.25 * f.persegue) * dt;
  for (let n = contarPersistentes(Z, 'tipo', 'familiar', m, f.qtd); n < f.qtd; n++) { const z = zonaDe(j, x, m, f, 'familiar', p.x, p.y - 30, b.raio, 1e9, 0, 9); if (!z) break; z.b = 0.2 * n; }
  let k = 0;
  for (let i = 0; i < Z.n; i++) {
    const z = Z.itens[i]; if (!z.vivo || z.tipo !== 'familiar' || z.magia !== m) continue;
    z.t += dt; z.b -= dt; z.r = b.raio * Math.sqrt(area); const a = j.tempo * 1.6 + k++ * TAU / f.qtd; let tx = p.x + Math.cos(a) * 46, ty = p.y - 26 + Math.sin(a) * 20;
    if (z.a === 0 && z.b <= 0) { // alvos diferentes para cada familiar
      x.ign.length = 0; for (let q = 0; q < Z.n; q++) { const o = Z.itens[q]; if (o !== z && o.vivo && o.tipo === 'familiar' && o.magia === m && o.a === 1) x.ign.push(o.alvo); }
      const e = j.maisProximo(p.x, p.y, b.alcance * (1 + 0.35 * f.persegue), x.ign); if (e) { z.a = 1; z.alvo = e.id; z.c = 0; z.rastroT = 0; }
    }
    if (z.a === 1) {
      let e = null; for (let q = 0; q < j.inimigos.n && !e; q++) { const o = j.inimigos.itens[q]; if (o.id === z.alvo && tocavel(o)) e = o; }
      if (!e) z.a = 2; else {
        tx = e.x; ty = e.y; const d = Math.hypot(tx - z.x, ty - z.y); if (f.rastro && (z.rastroT -= dt) <= 0) { z.rastroT = 0.12; largarRastro(j, x, m, f, z.x, z.y, 16); }
        if (d < e.r + z.r) {
          const L = j.inimigosEm(z.x, z.y, z.r * 1.5, x.b1), dano = danoDe(j, m, f) * cresceLonge(j, f, z.x, z.y); j.efeito('garraFamiliar', e.x, e.y, 20 * area, 0.22, z.cor); somAcerto(j, x); let n = 0;
          for (let q = 0; q < L.length && n < 3; q++) { const o = L[q]; if (!tocavel(o)) continue; n++; golpear(j, o, o === e ? dano : dano * 0.5, f, tx - p.x, ty - p.y); }
          if (f.aoAcertar) reagir(j, x, m, f, e);
          if (z.c < f.perfura) { z.c++; x.ign.length = 0; x.ign.push(e.id); const o = j.maisProximo(z.x, z.y, 150, x.ign); if (o) z.alvo = o.id; else z.a = 2; } else z.a = 2; // Perfurar: emenda no próximo
          if (z.a === 2) z.b = intervaloDe(j, m);
        }
      }
    }
    const dx = tx - z.x, dy = ty - z.y, d = Math.hypot(dx, dy), v = Math.min(d, z.a === 0 ? Math.max(vel * 0.5, d * 6 * dt) : vel); if (z.a === 2 && d < 26) z.a = 0;
    if (d > 0.5) { z.x += dx / d * v; z.y += dy / d * v; if (z.a) z.ang = Math.atan2(dy, dx); else z.ang = p.olhar > 0 ? 0 : Math.PI; }
  }
} });
