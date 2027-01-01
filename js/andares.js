// Andares: sorteio das áreas, plano puro (dificuldade e ondas) e o condutor que faz as ondas surgirem.
import { ARENA, ANDARES_POR_CHEFE } from './config.js';
import { limitar } from './util.js';
import { criarInimigo } from './inimigos.js';
import { criarChefe } from './chefes.js';
import { iniciarEvento, atualizarEvento } from './eventos.js';
import { iniciarPerigos, atualizarPerigos } from './perigos.js';
import { AREAS, ORDEM_AREAS } from './dados/areas.js';
import { INIMIGOS } from './dados/inimigos.js';

export const MAX_COMUNS = 120;   // vivos ao mesmo tempo; o resto espera na fila
export const DIST_SURGIR = 220;  // ninguém surge mais perto do caçador que isso

// --- Áreas ------------------------------------------------------------------------
// Completa `ordem` com voltas embaralhadas das 12 áreas até ter `n` itens. Cada volta começa por uma área diferente da última.
export function sortearAreas(rng, n, ordem = []) {
  while (ordem.length < n) {
    const v = [...ORDEM_AREAS]; for (let i = v.length - 1; i > 0; i--) { const k = rng.int(0, i), t = v[i]; v[i] = v[k]; v[k] = t; }
    if (v[0] === ordem[ordem.length - 1]) { const k = rng.int(1, v.length - 1), t = v[0]; v[0] = v[k]; v[k] = t; }
    ordem.push(...v);
  }
  return ordem;
}
const ROMANOS = [[40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
export function romano(n) { let s = ''; for (const [v, r] of ROMANOS) while (n >= v) { s += r; n -= v; } return s; }
export const blocoDe = (n) => Math.floor((n - 1) / ANDARES_POR_CHEFE); // 0 = área I

// --- Ondas ------------------------------------------------------------------------
// Quantos de cada papel cabem numa onda cheia do andar n. Massa fica com os universais.
const COTA = {
  leve: (n) => Math.min(18, 2 + n * 0.8), medio: (n) => Math.min(13, 1.1 + n * 0.55),
  pesado: (n) => Math.min(8, 0.6 + n * 0.36), apoio: (n) => Math.min(6, 0.8 + n * 0.2),
};
const ESTREIA = ['leve', 'medio', 'pesado', 'apoio']; // do mais simples ao mais exigente
const exclusivos = (area) => [...area.inimigos].sort((a, b) => ESTREIA.indexOf(INIMIGOS[a].papel) - ESTREIA.indexOf(INIMIGOS[b].papel));

function onda(tempo, massa, parteVeloz, exc = null, elite = null) { // tempo = s até a próxima onda vir mesmo com esta viva
  const itens = [], velozes = Math.round(massa * parteVeloz);
  if (massa - velozes) itens.push({ tipo: 'perseguidor', qtd: massa - velozes });
  if (velozes) itens.push({ tipo: 'veloz', qtd: velozes });
  if (exc) for (const tipo in exc) if (exc[tipo]) itens.push({ tipo, qtd: exc[tipo] });
  if (elite) itens.push({ tipo: elite, qtd: 1, elite: true });
  return { itens, tempo };
}
function ondasDoAndar(n, area) {
  const [a, b, c] = exclusivos(area);
  if (n === 1) return [onda(11, 6, 0), onda(11, 8, 0), onda(12, 9, 0, { [a]: 1 }), onda(14, 13, 0.3, { [a]: 2 })];
  if (n === 2) return [onda(11, 10, 0), onda(12, 14, 0.4, { [a]: 2 }), onda(13, 18, 0.35, { [b]: 1 }), onda(15, 24, 0.4, { [a]: 2, [b]: 2 })];
  // Cada andar sobe até um enxame final de tamanho `pico`. No 1º andar de cada área as criaturas novas vêm em menor número.
  const pico = Math.min(96, 48 + 4 * (n - 3)), partes = n === 3 ? [0.3, 0.5, 1] : [0.35, 0.5, 0.7, 1], pos = (n - 1) % ANDARES_POR_CHEFE;
  return partes.map((f, i) => {
    const exc = {}; let soma = 0;
    [a, b, c].forEach((id, k) => { // na abertura só o primeiro; cada onda destaca um dos três
      if (i === 0 && k) return;
      const q = COTA[INIMIGOS[id].papel](n) * (0.45 + 0.55 * f) * ((i + pos) % 3 === k ? 1.3 : 0.75) * (pos ? 1 : 0.7), v = Math.max(k < 2 ? 1 : 0, Math.round(q)); exc[id] = v; soma += v;
    });
    const tam = Math.round(pico * f) + (i === 3 && n <= 7 ? 14 : 0), sabor = (n + i) % 3; // 0 = revoada de velozes
    const comElite = i === partes.length - 2; // antes do enxame final, para não sobrar sozinha no fim
    return onda(Math.min(22, 11 + tam * 0.13), Math.max(8, tam - soma), sabor ? Math.min(0.4, 0.22 + 0.012 * (n - 3)) : 0.55, exc, comElite ? (n < 6 ? 'perseguidor' : [a, b, 'veloz', c][n % 4]) : null);
  });
}

// Puro. Sem `area`, usa a ordem fixa dos dados (só testes e consultas de números dependem disso).
export function planoAndar(n, area = AREAS[ORDEM_AREAS[blocoDe(n) % ORDEM_AREAS.length]]) {
  const k = n - 1, chefe = n % ANDARES_POR_CHEFE === 0 ? area.chefe : null;
  return {
    n, chefe, area: area.id, bioma: area.id, intensidade: Math.floor(blocoDe(n) / ORDEM_AREAS.length),
    vidaMult: 1 + 0.17 * k + 0.016 * k * k, velMult: Math.min(1.5, 1 + 0.025 * k), danoMult: 1 + 0.05 * k,
    chanceElite: n < 3 ? 0 : Math.min(0.1, 0.008 + 0.006 * (n - 3)),
    ondas: chefe ? [onda(Infinity, Math.min(20, 4 + n * 0.8 | 0), 0, n > 5 ? { [exclusivos(area)[0]]: Math.min(6, n / 5 | 0) } : null)] : ondasDoAndar(n, area),
  };
}

const tamanho = (o) => o.itens.reduce((s, i) => s + i.qtd, 0);

export function iniciarAndar(j, n) {
  const bloco = blocoDe(n); sortearAreas(j.rng, bloco + 1, j.ordemAreas);
  const base = AREAS[j.ordemAreas[bloco]], plano = planoAndar(n, base);
  j.andar = {
    n, escadaAberta: false, plano, area: { ...base, numero: bloco + 1, romano: romano(bloco + 1) }, areaNova: (n - 1) % ANDARES_POR_CHEFE === 0,
    bioma: plano.bioma, intensidade: plano.intensidade, onda: 0, totalOndas: plano.ondas.length, fila: [], ondaT: 0, tamOnda: 0,
    gotaT: 0, ritmo: n === 1 ? 1 / 7 : 1 / 18, grupo: 0, gx: 0, gy: 0,
    vivos: 0, futuros: plano.ondas.reduce((s, o) => s + tamanho(o), 0), restantes: 0, pressa: false, abates: j.abates, semAbate: 0, cansou: false,
  };
  iniciarPerigos(j);
  if (plano.chefe) criarChefe(j, plano.chefe, n);
  iniciarEvento(j);
  proximaOnda(j); j.andar.restantes = j.andar.futuros + j.andar.fila.length + (j.chefe ? 1 : 0);
}

function proximaOnda(j) {
  const a = j.andar, o = a.plano.ondas[a.onda++]; a.ondaT = 0; a.tamOnda = tamanho(o); a.futuros -= a.tamOnda; a.grupo = 0;
  for (const it of o.itens) if (!INIMIGOS[it.tipo].bando || it.elite) for (let i = 0; i < it.qtd; i++) a.fila.push({ tipo: it.tipo, elite: !!it.elite || j.rng() < a.plano.chanceElite * (INIMIGOS[it.tipo].papel === 'pesado' ? 0.3 : 1) });
  for (let i = a.fila.length - 1; i > 0; i--) { const k = j.rng.int(0, i), t = a.fila[i]; a.fila[i] = a.fila[k]; a.fila[k] = t; }
  // Quem anda em bando entra junto, em trechos de até 4; `lider` abre um punhado novo na borda (a fila sai pelo fim).
  for (const it of o.itens) if (INIMIGOS[it.tipo].bando && !it.elite) for (let q = it.qtd; q > 0; q -= 4) {
    const m = Math.min(4, q), em = j.rng.int(0, a.fila.length); for (let i = 0; i < m; i++) a.fila.splice(em, 0, { tipo: it.tipo, elite: j.rng() < a.plano.chanceElite, lider: i === 0 });
  }
}

// Ponto na borda da arena, longe do caçador; em último caso, o canto oposto a ele.
function escolherBorda(j) {
  const a = j.andar, p = j.jogador, { x0, x1, y0, y1 } = ARENA;
  for (let i = 0; i < 10; i++) {
    const u = j.rng() * (x1 - x0 + y1 - y0), lado = j.rng() < 0.5;
    if (u < x1 - x0) { a.gx = x0 + u; a.gy = lado ? y0 : y1; } else { a.gx = lado ? x0 : x1; a.gy = y0 + u - (x1 - x0); }
    if (Math.hypot(a.gx - p.x, a.gy - p.y) > DIST_SURGIR + 70) return;
  }
  a.gx = p.x < (x0 + x1) / 2 ? x1 : x0; a.gy = p.y < (y0 + y1) / 2 ? y1 : y0;
}
// Surgem em punhados de 4 no mesmo trecho da borda.
function surgir(j, item) {
  const a = j.andar, p = j.jogador; let x = 0, y = 0; if (item.lider) a.grupo = 0;
  for (let i = 0; i < 3; i++) {
    if (a.grupo <= 0) { escolherBorda(j); a.grupo = 4; }
    x = limitar(a.gx + j.rng.entre(-38, 38), ARENA.x0 + 30, ARENA.x1 - 30); y = limitar(a.gy + j.rng.entre(-38, 38), ARENA.y0 + 30, ARENA.y1 - 30);
    if (Math.hypot(x - p.x, y - p.y) >= DIST_SURGIR) break; a.grupo = 0;
    if (i === 2) return false; // tenta de novo no próximo quadro
  }
  const e = criarInimigo(j, item.tipo, x, y, item); if (!e) return false;
  e.evento = !!item.evento;
  a.grupo--; return true;
}

export function atualizarAndar(j, dt) {
  const a = j.andar, P = j.inimigos; if (j.fim || !a.plano) return;
  atualizarEvento(j, dt); atualizarPerigos(j, dt); if (j.fim) return;
  let vivos = 0, aliados = 0; // encantados lutam pelo caçador: não seguram o andar
  for (let i = 0; i < P.n; i++) { const e = P.itens[i]; if (e.vivo && !e.chefe && !e.raro) { if (e.encanto > 0) aliados++; else vivos++; } }
  a.ondaT += dt; a.gotaT = Math.min(0.2, a.gotaT + dt);
  while (a.fila.length && a.gotaT >= a.ritmo && vivos + aliados < MAX_COMUNS) {
    a.gotaT -= a.ritmo; if (!surgir(j, a.fila[a.fila.length - 1])) break;
    a.fila.pop(); vivos++;
  }
  const acabou = !a.fila.length && a.onda >= a.totalOndas;
  if (acabou && !vivos && !j.chefe && aliados) for (let i = 0; i < P.n; i++) { const e = P.itens[i]; if (e.vivo && e.encanto > 0) j.matar(e, e.encantoO); } // a sala acabou: o feitiço também
  if (a.escadaAberta) return; // só o desafio ainda pode trazer inimigos
  if (!a.fila.length && a.onda < a.totalOndas && (vivos <= a.tamOnda * 0.2 || a.ondaT >= a.plano.ondas[a.onda - 1].tempo)) proximaOnda(j);
  a.vivos = vivos; a.restantes = vivos + a.fila.length + a.futuros + (j.chefe ? 1 : 0);
  if (!acabou || j.chefe || a.abates !== j.abates) { a.abates = j.abates; a.semAbate = 0; } else if ((a.semAbate += dt) > 15) a.cansou = true; // 15 s de fuga sem abate no fim: eles perdem a paciência
  a.pressa = acabou && !j.chefe && (vivos <= 3 || a.cansou);
  if (acabou && !vivos && !j.chefe) j.abrirEscada();
}
