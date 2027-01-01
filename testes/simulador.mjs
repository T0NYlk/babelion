// Simulação headless: um bot joga runs completas. Uso: node testes/simulador.mjs [runsPorDeus] [andarMax]
import { pathToFileURL } from 'node:url';
import { Jogo } from '../js/jogo.js';
import { savePadrao } from '../js/save.js';
import { gerarEscolhas, aplicarEscolha, gerarRecompensas, aplicarRecompensa } from '../js/escolhas.js';
import { aceitarMissao } from '../js/patrocinadores.js';
import { aplicarEvento } from '../js/eventos.js';
import { tentarDash } from '../js/jogador.js';
import { ARENA, ESCADA } from '../js/config.js';
import { ORDEM_PATROCINADORES } from '../js/dados/patrocinadores.js';

// Bot mediano: foge da soma das ameaças, circula a arena, pega XP. `estilo` imita o jeito de jogar: 'anda' mantém distância, 'parado' (Amaterasu) planta o pé, 'perto' cola no chefe. Compare deuses no MESMO estilo: 'perto' soma uns 4 andares a qualquer um.
export function botMover(j, mem) {
  const p = j.jogador; let ax = 0, ay = 0, perto = 1e9;
  if (j.andar.escadaAberta) { const dx = ESCADA.x - p.x, dy = (p.y > ARENA.y0 + 60 && Math.abs(dx) > 50 ? ARENA.y0 + 40 : ESCADA.y) - p.y, m = Math.hypot(dx, dy) || 1; return { x: dx / m, y: dy / m }; }
  for (let i = 0; i < j.inimigos.n; i++) { const e = j.inimigos.itens[i]; if (!e.vivo) continue; const dx = p.x - e.x, dy = p.y - e.y, d = Math.max(1, Math.hypot(dx, dy) - e.r - p.r); perto = Math.min(perto, d);
    if (e.chefe && mem.estilo === 'perto' && p.vida > p.vidaMax * 0.45 && d > 24) { const c = Math.hypot(dx, dy) || 1; if (c > mem.alcance) { ax -= dx / c * 0.02; ay -= dy / c * 0.02; } continue; } // encosta no chefe até a magia curta alcançar
    if (d < 240) { const f = 1 / (d * d) * (e.chefe ? 5 : 1); ax += dx * f; ay += dy * f; } }
  for (let i = 0; i < j.projInimigos.n; i++) { const e = j.projInimigos.itens[i]; if (!e.vivo) continue; const dx = p.x - e.x, dy = p.y - e.y, d = Math.max(4, Math.hypot(dx, dy)); if (d < 130) { ax += dx / (d * d); ay += dy / (d * d); perto = Math.min(perto, d); } }
  for (let i = 0; i < j.telegraphs.n; i++) { const g = j.telegraphs.itens[i]; if (!g.vivo) continue; if (g.tipo === 'linha') { const c = Math.cos(g.ang), s = Math.sin(g.ang), rx = p.x - g.x, ry = p.y - g.y, ao = rx * c + ry * s, lat = -rx * s + ry * c; if (ao > -30 && ao < g.comp + 30 && Math.abs(lat) < g.larg / 2 + 30) { const k = lat >= 0 ? 0.12 : -0.12; ax += -s * k; ay += c * k; } } else { const dx = p.x - g.x, dy = p.y - g.y, d = Math.hypot(dx, dy) || 1; if (d < g.r + 25) { ax += dx / d * 0.1; ay += dy / d * 0.1; } } }
  const cx = ARENA.w / 2, cy = (ARENA.y0 + ARENA.y1) / 2;
  if (mem.estilo === 'parado' && perto > 30 && p.vida > p.vidaMax * 0.45 && !(j.telegraphs.n && perto < 400 && (ax || ay) && Math.hypot(ax, ay) > 0.09)) return { x: 0, y: 0 };
  // gravidade para o centro + órbita + gema mais próxima
  ax += (cx - p.x) * 0.00002; ay += (cy - p.y) * 0.00002;
  const bx = Math.min(p.x - ARENA.x0, ARENA.x1 - p.x), by = Math.min(p.y - ARENA.y0, ARENA.y1 - p.y);
  if (bx < 120) ax += (p.x < cx ? 1 : -1) * 0.03 * (1 - bx / 120); if (by < 120) ay += (p.y < cy ? 1 : -1) * 0.03 * (1 - by / 120);
  const rx = p.x - cx, ry = p.y - cy, rm = Math.hypot(rx, ry) || 1; ax += -ry / rm * 0.006; ay += rx / rm * 0.006;
  let g0 = null, gd = 260; for (let i = 0; i < j.gemas.n; i++) { const g = j.gemas.itens[i]; if (!g.vivo) continue; const d = Math.hypot(g.x - p.x, g.y - p.y); if (d < gd) { gd = Math.max(1, d); g0 = g; } }
  if (g0 && perto > 40) { ax += (g0.x - p.x) / gd * 0.014; ay += (g0.y - p.y) / gd * 0.014; }
  const m = Math.hypot(ax, ay) || 1; mem.x = mem.x * 0.75 + ax / m * 0.25; mem.y = mem.y * 0.75 + ay / m * 0.25; const q = Math.hypot(mem.x, mem.y) || 1;
  if (perto < 16 && p.cargas > 0 && p.invT <= 0) tentarDash(j, mem.x, mem.y);
  return { x: mem.x / q, y: mem.y / q };
}
const PREF = ['magia', 'runa', 'aprimorar', 'cura', 'essencia', 'bencao', 'desafio'];
export function botTela(j, log) {
  const t = j.telas[0];
  if (t.nome === 'missao') aceitarMissao(j, log.dif); else if (t.nome === 'nivel') {
    const ops = gerarEscolhas(j), ferido = j.jogador.vida < j.jogador.vidaMax * 0.4;
    const e = (ferido && ops.find((o) => o.tipo === 'cura')) || [...ops].sort((a, b) => PREF.indexOf(a.tipo) - PREF.indexOf(b.tipo))[0]; aplicarEscolha(j, e);
    for (let m = 0; m < j.magias.length && j.runas.length; m++) for (let s = 0; s < 3 && j.runas.length; s++) if (!j.magias[m].slots[s]) j.encaixar(m, s, 0);
  } else if (t.nome === 'recompensa') { if (!t.dados.dificil) aplicarRecompensa(j, gerarRecompensas(j)[j.jogador.vida < 50 ? 1 : 0]); }
  else if (t.nome === 'chefe') j.continuarSubindo();
  else if (t.nome === 'evento') { const o = t.dados.ops; if (t.dados.tipo === 'fonte') aplicarEvento(j, j.jogador.vida < j.jogador.vidaMax * 0.6 ? o[0] : o[1]); else if (t.dados.tipo === 'mercador') { for (const x of o) if (x.preco && !x.falta) aplicarEvento(j, x, o); } }
  log.telas[t.nome] = (log.telas[t.nome] || 0) + 1; j.concluirTela();
}
export function simular({ patronoId, semente = 1, andarMax = 20, tempoMax = 3600, save = savePadrao(), mods, aoAndar, dif = 'facil', estilo }) {
  const log = { dif, telas: {}, andares: [], picoInimigos: 0, picoProj: 0, missaoAndar: 0 };
  let j = null; j = new Jogo({ patronoId, save, semente, mods, avisar: (ev, d) => { if (ev === 'andar') { log.andares.push({ n: d, t: +(j?.tempo ?? 0).toFixed(0), vida: Math.round(j?.jogador.vida ?? 100), nivel: j?.nivel ?? 1 }); aoAndar?.(j, d); } if (ev === 'missao') log.missaoAndar = j.andar.n; } });
  const mem = { x: 0, y: 0, estilo: estilo ?? (patronoId === 'amaterasu' ? 'parado' : 'anda'), alcance: 130 };
  while (!j.fim && j.tempo < tempoMax && j.andar.n <= andarMax) {
    if (j.telas.length) { botTela(j, log); continue; }
    j.atualizar(1 / 60, botMover(j, mem)); log.picoInimigos = Math.max(log.picoInimigos, j.inimigos.n); log.picoProj = Math.max(log.picoProj, j.projeteis.n);
    if (!Number.isFinite(j.jogador.x + j.jogador.vida)) throw new Error('estado inválido');
  }
  return { ...j.resumo(), ...log, causa: j.ultimoDano, j };
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const N = +process.argv[2] || 6, max = +process.argv[3] || 20;
  const so = process.argv[5]?.split(','); // 4º argumento: só estes deuses
  for (const id of ORDEM_PATROCINADORES) {
    if (so && !so.includes(id)) continue;
    const rs = Array.from({ length: N }, (_, i) => simular({ patronoId: id, semente: 100 + i * 7, andarMax: max }));
    const med = (f) => { const a = rs.map(f).sort((x, y) => x - y); return a[a.length >> 1]; };
    console.log(`${id.padEnd(13)} andares: ${rs.map((r) => r.andar).join(',')} | mediana ${med((r) => r.andar)} | tempo ${(med((r) => r.tempo) / 60).toFixed(1)} min | nível ${med((r) => r.nivel)} | pico ${Math.max(...rs.map((r) => r.picoInimigos))} inimigos, ${Math.max(...rs.map((r) => r.picoProj))} projéteis | missão em ${rs.filter((r) => r.missao).length}/${N} (andar ${rs.map((r) => r.missaoAndar || '-').join(',')})`);
    if (process.argv[4]) console.log(rs[0].andares.map((a) => `a${a.n}:${a.t}s v${a.vida} n${a.nivel}`).join(' | '));
  }
}
