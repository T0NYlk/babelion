// Andares: plano puro (dificuldade e ondas) e o condutor que faz as ondas surgirem.
import { ARENA, ANDARES_POR_CHEFE } from './config.js';
import { limitar } from './util.js';
import { criarInimigo } from './inimigos.js';
import { criarChefe } from './chefes.js';
import { iniciarEvento, atualizarEvento } from './eventos.js';
import { ORDEM_CHEFES } from './dados/inimigos.js';

export const MAX_COMUNS = 120;   // vivos ao mesmo tempo; o resto espera na fila
export const DIST_SURGIR = 220;  // ninguém surge mais perto do caçador que isso

const onda = (tempo, perseguidor, veloz = 0, brutamontes = 0, elite = null, extras = null) => {
  const itens = [];
  if (perseguidor) itens.push({ tipo: 'perseguidor', qtd: perseguidor });
  if (veloz) itens.push({ tipo: 'veloz', qtd: veloz });
  if (brutamontes) itens.push({ tipo: 'brutamontes', qtd: brutamontes });
  if (extras) for (const tipo in extras) if (extras[tipo]) itens.push({ tipo, qtd: extras[tipo] });
  if (elite) itens.push({ tipo: elite, qtd: 1, elite: true });
  return { itens, tempo }; // tempo = s até a próxima onda vir mesmo com esta viva
};

// Especialistas por onda: poucos, e nunca na onda de abertura.
function especialistas(n, i) {
  if (n < 6 || !i) return null;
  return {
    atirador: Math.min(4, 1 + Math.floor((n - 6) / 3)),
    explosivo: n < 7 ? 0 : Math.min(5, 1 + Math.floor((n - 7) / 2)),
    curandeiro: n < 8 || i === 2 ? 0 : Math.min(2, 1 + Math.floor((n - 8) / 6)),
  };
}
function ondasDoAndar(n) {
  if (n === 1) return [onda(11, 6), onda(11, 8), onda(12, 10), onda(14, 10, 5)];
  if (n === 2) return [onda(11, 10), onda(12, 10, 6), onda(13, 14, 8), onda(15, 16, 12)];
  // Cada andar sobe até um enxame final de tamanho `pico`.
  const pico = Math.min(90, 50 + 4 * (n - 3));
  const partes = n === 3 ? [0.3, 0.45, 1] : [0.35, 0.5, 0.7, 1];
  return partes.map((f, i) => {
    const tam = Math.round(pico * f), sabor = (n + i) % 3; // 0 revoada de velozes, 1 muralha, 2 misto
    const brutos = Math.max(1, Math.round(tam * Math.min(0.09, 0.03 + 0.005 * (n - 3)) * (sabor === 1 ? 1.6 : 1)));
    const velozes = Math.round(tam * (sabor === 0 ? 0.55 : Math.min(0.4, 0.24 + 0.015 * (n - 3))));
    const comElite = i === partes.length - 2; // antes do enxame final, para não sobrar sozinha no fim
    const reforco = i === 3 && n <= 7 ? 20 : 0; // enxame final de sombras fracas: torna possíveis as missões de multidão
    return onda(Math.min(22, 11 + tam * 0.13), tam - brutos - velozes + reforco, velozes, brutos, comElite ? (n % 2 ? 'perseguidor' : 'veloz') : null, especialistas(n, i));
  });
}

export const BIOMAS = ['salao', 'jardim', 'forja', 'observatorio']; // 1–4, 5–9, 10–14, 15–19; depois repete com mais intensidade
export function planoAndar(n) {
  const k = n - 1, faixa = Math.floor(n / ANDARES_POR_CHEFE);
  const chefe = n % ANDARES_POR_CHEFE === 0 ? ORDEM_CHEFES[(faixa - 1) % ORDEM_CHEFES.length] : null;
  return {
    n, chefe, bioma: BIOMAS[faixa % BIOMAS.length], intensidade: Math.floor(faixa / BIOMAS.length),
    vidaMult: 1 + 0.17 * k + 0.016 * k * k, velMult: Math.min(1.5, 1 + 0.025 * k), danoMult: 1 + 0.05 * k,
    chanceElite: n < 3 ? 0 : Math.min(0.1, 0.008 + 0.006 * (n - 3)),
    ondas: chefe ? [onda(Infinity, Math.min(20, 4 + n * 0.8 | 0), 0)] : ondasDoAndar(n),
  };
}

const tamanho = (o) => o.itens.reduce((s, i) => s + i.qtd, 0);

export function iniciarAndar(j, n) {
  const plano = planoAndar(n);
  j.andar = {
    n, escadaAberta: false, plano, bioma: plano.bioma, intensidade: plano.intensidade, onda: 0, totalOndas: plano.ondas.length, fila: [], ondaT: 0, tamOnda: 0,
    gotaT: 0, ritmo: n === 1 ? 1 / 7 : 1 / 18, grupo: 0, gx: 0, gy: 0,
    vivos: 0, futuros: plano.ondas.reduce((s, o) => s + tamanho(o), 0), restantes: 0, pressa: false,
  };
  if (plano.chefe) criarChefe(j, plano.chefe, n);
  iniciarEvento(j);
  proximaOnda(j); j.andar.restantes = j.andar.futuros + j.andar.fila.length + (j.chefe ? 1 : 0);
}

function proximaOnda(j) {
  const a = j.andar, o = a.plano.ondas[a.onda++]; a.ondaT = 0; a.tamOnda = tamanho(o); a.futuros -= a.tamOnda; a.grupo = 0;
  for (const it of o.itens) for (let i = 0; i < it.qtd; i++) a.fila.push({ tipo: it.tipo, elite: !!it.elite || j.rng() < a.plano.chanceElite * (it.tipo === 'brutamontes' ? 0.3 : 1) });
  for (let i = a.fila.length - 1; i > 0; i--) { const k = j.rng.int(0, i), t = a.fila[i]; a.fila[i] = a.fila[k]; a.fila[k] = t; }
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
  const a = j.andar, p = j.jogador; let x = 0, y = 0;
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
  atualizarEvento(j, dt);
  let vivos = 0; for (let i = 0; i < P.n; i++) if (P.itens[i].vivo && !P.itens[i].chefe) vivos++;
  a.ondaT += dt; a.gotaT = Math.min(0.2, a.gotaT + dt);
  while (a.fila.length && a.gotaT >= a.ritmo && vivos < MAX_COMUNS) {
    a.gotaT -= a.ritmo; if (!surgir(j, a.fila[a.fila.length - 1])) break;
    a.fila.pop(); vivos++;
  }
  if (a.escadaAberta) return; // só o desafio ainda pode trazer inimigos
  if (!a.fila.length && a.onda < a.totalOndas && (vivos <= a.tamOnda * 0.2 || a.ondaT >= a.plano.ondas[a.onda - 1].tempo)) proximaOnda(j);
  const acabou = !a.fila.length && a.onda >= a.totalOndas;
  a.vivos = vivos; a.restantes = vivos + a.fila.length + a.futuros + (j.chefe ? 1 : 0);
  a.pressa = acabou && !j.chefe && vivos <= 3;
  if (acabou && !vivos && !j.chefe) j.abrirEscada();
}
