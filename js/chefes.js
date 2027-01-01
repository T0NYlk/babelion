// Chefes: máquina comum (anda → ataque telegrafado → pausa vulnerável), uma tabela de ataques genéricos e o roteiro de cada criatura.
// Chefe novo = dados em CHEFES + roteiro em ROTEIROS. A morte é tratada por j.matar → j.chefeMorreu.
import { CHEFES } from './dados/inimigos.js';
import { ARENA, ANDARES_POR_CHEFE, LIMITES } from './config.js';
import { limitar, TAU } from './util.js';
import { planoAndar } from './andares.js';
import { novoInimigo, criarInimigo, seguirAlvo, mirarInvestida, iniciarInvestida, investir, mirarTiro, atirar, soltarProjetil, fogoFatuo, marcarCirculo, marcarLinha, golpeLinha, golpeCirculo, saltar, voar, puxar, deixarPoca } from './inimigos.js';

// CHEFES traz os números do andar 5; a vida cresce um pouco menos que a dos comuns, porque a luta também ganha padrões. O primeiro bate mais leve.
export function criarChefe(j, id, andar) {
  const def = CHEFES[id]; if (!def) return null;
  const base = planoAndar(ANDARES_POR_CHEFE), p = planoAndar(andar);
  const e = novoInimigo(j, def, ARENA.w / 2, ARENA.y0 + 190, { vida: Math.pow(p.vidaMult / base.vidaMult, 0.85), vel: p.velMult / base.velMult, dano: p.danoMult / base.danoMult * (andar <= ANDARES_POR_CHEFE ? 0.78 : 1) }, 1.2);
  if (!e) return null;
  e.chefe = true; e.forca = Math.max(1, Math.floor(andar / ANDARES_POR_CHEFE)); e.estT = 1.6; e.pontos = []; j.chefe = e; j.som('chefe');
  return e;
}

// ataques: sequência fixa, que o jogador aprende. furia: sequência abaixo de 30% da vida. bando: quem a invocação chama.
// cor/queda: cor dos golpes e efeito dos círculos que caem do alto.
export const ROTEIROS = {
  sasabonsamAnciao: { ataques: ['ganchos', 'salto', 'invocacao', 'ganchos', 'leque'], furia: ['ganchos', 'salto', 'leque', 'salto', 'invocacao'], bando: 'mmoatia', cor: '#F0B93A' },
  oniRei: { ataques: ['porrete', 'fogos', 'ondas', 'porrete', 'invocacao'], furia: ['porrete', 'ondas', 'fogos', 'porrete'], bando: 'perseguidor', cor: '#FF8A7A' },
  cipactli: { ataques: ['mergulho', 'bote', 'chuva', 'bote', 'invocacao'], furia: ['mergulho', 'bote', 'chuva', 'mergulho'], bando: 'perseguidor', cor: '#5FF0DC', queda: 'explosao' },
  filhoteFenrir: { ataques: ['investida', 'estilhacos', 'investida', 'invocacao'], furia: ['investida', 'estilhacos', 'salto', 'investida', 'invocacao'], bando: 'loboGelo', cor: '#A8F0FF' },
  boitata: { ataques: ['rastejo', 'espiral', 'cerco', 'rastejo', 'invocacao'], furia: ['rastejo', 'cerco', 'espiral', 'rastejo'], bando: 'veloz', cor: '#FF9A4D' },
  minotauro: { ataques: ['investida', 'pisao', 'chuva', 'investida', 'invocacao'], furia: ['investida', 'chuva', 'pisao', 'investida'], bando: 'perseguidor', cor: '#F5EFE0', queda: 'explosao' },
  ammit: { ataques: ['succao', 'leque', 'salto', 'succao', 'invocacao'], furia: ['succao', 'salto', 'leque', 'salto'], bando: 'perseguidor', cor: '#E6C27A' },
  nagaRei: { ataques: ['mergulho', 'leque', 'bote', 'leque', 'invocacao'], furia: ['mergulho', 'bote', 'leque', 'ondas'], bando: 'veloz', cor: '#3FD0C0' },
};
export const LIMIAR_FURIA = 0.3;

function mudar(e, estado, t) { e.estado = estado; e.estT = t; e.vx = e.vy = 0; return true; }
const pausar = (e) => mudar(e, 'pausa', e.fase2 ? 0.75 : e.forca < 2 ? 1.4 : 1.1);
const corDe = (e) => ROTEIROS[e.tipo].cor;
const rumo = (e) => Math.atan2(e.alvoY - e.y, e.alvoX - e.x);
// Repetições: crescem devagar com a aparição e ganham uma na fúria.
const vezes = (e, base, max) => Math.min(max, base + (e.forca >> 1)) + (e.fase2 ? 1 : 0);

function enfurecer(j, e) {
  e.fase2 = true; e.vel *= 1.2; e.estN = 0; j.efeito('nova', e.x, e.y, 190, 0.6, '#FF6B5E'); j.explodirParticulas(e.x, e.y, '#FF6B5E', 24, 220); j.som('chefe'); j.tremor = Math.max(j.tremor, 0.6); j.avisar('furia', e.tipo);
}

export function atualizarChefe(j, e, dt) {
  const visivel = j.jogador.invisivel <= 0;
  if (!e.fase2 && e.vida <= e.vidaMax * LIMIAR_FURIA) enfurecer(j, e);
  if (e.estado === 'investida') {
    const brasas = e.ataque === 'rastejo'; if (brasas && (e.brasaT = (e.brasaT || 0) - dt) <= 0) { e.brasaT = 0.11; j.zona('brasaInimiga', e.x, e.y, 34, e.fase2 ? 4.5 : 3.5, corDe(e), { dano: e.dano * 0.4 }); }
    if (!investir(j, e, dt)) return;
    if (!(e.repete-- > 0 && visivel && mirarInvestida(j, e, 0.65, 460, brasas ? 470 : 640))) pausar(e);
    return;
  }
  if (e.estado === 'salto') {
    if (!voar(j, e, dt, 170)) return;
    golpeCirculo(j, e, e.x, e.y, RAIO_SALTO, e.dano, corDe(e)); afastar(j, e); if (j.fim) return; j.tremor = Math.max(j.tremor, 0.4);
    if (!(e.repete-- > 0 && visivel && saltar(j, e, e.alvoX, e.alvoY, RAIO_SALTO, 0.95))) pausar(e);
    return;
  }
  e.estT -= dt;
  if (e.estado === 'anda') {
    seguirAlvo(j, e, dt); if (e.estT > 0 || !visivel) return;
    const R = ROTEIROS[e.tipo], lista = e.fase2 ? R.furia : R.ataques; e.ataque = lista[e.estN % lista.length];
    if (ATAQUES[e.ataque].iniciar(j, e)) e.estN++; else e.estT = 0.5;
  } else if (e.estado !== 'mira' && e.estado !== 'pausa' && ATAQUES[e.ataque].durante?.(j, e, dt)) return;
  else if (e.estT > 0) return;
  else if (e.estado === 'mira') iniciarInvestida(j, e);
  else if (e.estado === 'pausa') mudar(e, 'anda', e.fase2 ? 0.85 : e.forca < 2 ? 1.9 : 1.6);
  else if (!ATAQUES[e.ataque].concluir(j, e)) { if (e.vivo && !j.fim) pausar(e); } // true = emendou outra preparação
}

// Quem foi pego debaixo do chefe é jogado para fora: um golpe, não três.
function afastar(j, e) { const p = j.jogador, dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy); e.contatoT = 1; if (d > e.r + 50) return; const a = d > 1 ? Math.atan2(dy, dx) : e.ang; p.empX += Math.cos(a) * 620; p.empY += Math.sin(a) * 620; }

// --- Peças dos ataques ----------------------------------------------------------
const RAIO_PISAO = 125, RAIO_EMERGE = 108, RAIO_QUEDA = 56, RAIO_SALTO = 105, RAIO_MORDIDA = 120, ALCANCE_LEQUE = 560, LARG_BOTE = 74, LARG_PORRETE = 84, LARG_GANCHO = 50;

function preparar(j, e, dur, r) { if (!marcarCirculo(j, e, e.x, e.y, r, dur)) return false; j.som('telegraph'); return mudar(e, 'carga', dur); }
function guardarPonto(j, e, x, y, r, dur) { x = limitar(x, ARENA.x0 + 20, ARENA.x1 - 20); y = limitar(y, ARENA.y0 + 20, ARENA.y1 - 20); if (marcarCirculo(j, e, x, y, r, dur)) e.pontos.push(x, y); }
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
const pisar = (repete) => ({
  iniciar: (j, e) => { e.repete = repete(e); return preparar(j, e, 0.9, RAIO_PISAO); },
  concluir(j, e) { anel(j, e, Math.min(24, 12 + 4 * (e.forca - 1))); golpeCirculo(j, e, e.x, e.y, RAIO_PISAO, e.dano, corDe(e)); return !j.fim && e.repete-- > 0 && preparar(j, e, 0.75, RAIO_PISAO); },
});

export const ATAQUES = {
  investida: { iniciar: (j, e) => { e.repete = vezes(e, 0, 2); return mirarInvestida(j, e, 0.95, 520, 600); } },
  rastejo: { iniciar: (j, e) => { e.repete = vezes(e, 1, 2); return mirarInvestida(j, e, 0.9, 480, 470); } }, // investida que deixa o chão em brasa
  pisao: pisar((e) => vezes(e, 0, 1)),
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
    iniciar: (j, e) => { e.repete = vezes(e, 1, 2); return preparar(j, e, 0.9, e.r + 30); },
    concluir(j, e) { ondaDeChoque(j, e); golpeCirculo(j, e, e.x, e.y, e.r + 30, e.dano * 0.6, corDe(e)); return !j.fim && e.repete-- > 0 && preparar(j, e, 1.1, e.r + 30); },
  },
  chuva: { // colunas, pedras: círculos que caem do alto
    iniciar: (j, e) => { e.repete = vezes(e, 1, 2); return marcarPontos(j, e, 3 + Math.min(4, e.forca), RAIO_QUEDA, 1); },
    concluir(j, e) { cairPontos(j, e, RAIO_QUEDA, e.dano); return !j.fim && e.repete-- > 0 && marcarPontos(j, e, 3 + Math.min(4, e.forca), RAIO_QUEDA, 0.9); },
  },
  salto: { iniciar: (j, e) => { e.repete = vezes(e, 0, 2); return saltar(j, e, e.alvoX, e.alvoY, RAIO_SALTO, 1.1); } },
  ganchos: {
    iniciar: (j, e) => { e.repete = vezes(e, 0, 1); return marcarLeque(j, e, e.forca >= 3 ? 5 : 3, 0.5, 430, LARG_GANCHO, 0.9); },
    concluir(j, e) { for (let i = 0; i < e.pontos.length && !j.fim; i++) if (golpeLinha(j, e, e.pontos[i], 430, LARG_GANCHO, e.dano * 0.7, corDe(e))) puxar(j, e, 190); j.som('investida'); return !j.fim && e.repete-- > 0 && marcarLeque(j, e, 2, 0.5, 430, LARG_GANCHO, 0.75); },
  },
  porrete: { // três lados, depois o meio: quem se abriga num vão precisa trocar de lugar
    iniciar: (j, e) => { e.repete = vezes(e, 1, 2); return marcarLeque(j, e, 3, 0.75, 330, LARG_PORRETE, 0.95); },
    concluir(j, e) { for (let i = 0; i < e.pontos.length && !j.fim; i++) golpeLinha(j, e, e.pontos[i], 330, LARG_PORRETE, e.dano, corDe(e)); j.som('explosao'); j.tremor = Math.max(j.tremor, 0.3); return !j.fim && e.repete-- > 0 && marcarLeque(j, e, 2, 0.75, 330, LARG_PORRETE, 0.75); },
  },
  fogos: {
    iniciar: (j, e) => mudar(e, 'invoca', 0.8),
    concluir(j, e) { const n = vezes(e, 3, 6), a0 = rumo(e); for (let i = 0; i < n; i++) fogoFatuo(j, e, a0 + (i - (n - 1) / 2) * 0.7, e.dano * 0.5, 110, 5); j.som('disparo'); },
  },
  bote: {
    iniciar: (j, e) => { e.repete = vezes(e, 1, 2); return marcarLeque(j, e, 1, 0, 480, LARG_BOTE, 0.9); },
    concluir(j, e) { golpeLinha(j, e, e.ang, 480, LARG_BOTE, e.dano, corDe(e)); j.som('investida'); return !j.fim && e.repete-- > 0 && marcarLeque(j, e, 1, 0, 480, LARG_BOTE, 0.75); },
  },
  mergulho: { // some no chão, persegue por baixo e surge no círculo marcado, deixando poças
    iniciar(j, e) { e.repete = vezes(e, 0, 2); e.ocuV = 1; deixarPoca(j, e.x, e.y, 60, 6, corDe(e)); j.som('investida'); return mudar(e, 'sob', 1.5); },
    durante(j, e, dt) {
      if (e.estado !== 'sob') return false; const a = rumo(e), d = Math.hypot(e.alvoX - e.x, e.alvoY - e.y), v = d > 12 ? 300 : 0; e.vx = Math.cos(a) * v; e.vy = Math.sin(a) * v;
      if (j.rng() < 0.6) j.particula(e.x + j.rng.entre(-e.r, e.r) * 0.6, e.y, 0, -70, 0.45, corDe(e), 7, 140);
      if (e.estT <= 0 && !preparar(j, e, 1.15, RAIO_EMERGE)) e.estT = 0.2; return true;
    },
    concluir(j, e) { e.ocuV = e.oculto = 0; golpeCirculo(j, e, e.x, e.y, RAIO_EMERGE, e.dano, corDe(e)); afastar(j, e); if (e.fase2) { deixarPoca(j, e.x, e.y, 66, 6, corDe(e)); anel(j, e, 12); } if (!j.fim && e.repete-- > 0) { e.ocuV = 1; return mudar(e, 'sob', 1.1); } return false; },
  },
  espiral: { // dois braços de fagulhas que giram devagar: ande junto com o vão
    iniciar(j, e) { e.repete = 0; e.brasaT = 0; return preparar(j, e, 0.9, e.r + 26); },
    durante(j, e, dt) {
      if (e.estado !== 'sopro') return false; if ((e.brasaT -= dt) > 0 || e.estT <= 0) return e.estT > 0; e.brasaT += 0.13; e.ang += 0.19;
      const n = e.fase2 || e.forca >= 4 ? 3 : 2; for (let i = 0; i < n; i++) { const a = e.ang + i / n * TAU, c = Math.cos(a), s = Math.sin(a); soltarProjetil(j, e, e.x + c * e.r, e.y + s * e.r, c * 160, s * 160, e.dano * 0.5, 9, 6, corDe(e)); } return true;
    },
    concluir(j, e) { if (e.repete++) return false; golpeCirculo(j, e, e.x, e.y, e.r + 26, e.dano * 0.6, corDe(e)); return !j.fim && mudar(e, 'sopro', e.fase2 ? 3.6 : 2.8); },
  },
  cerco: { // anel de círculos em volta do caçador, com duas saídas; depois o centro
    iniciar(j, e) {
      const giro = j.rng() * TAU; e.repete = 1; e.pontos.length = 0; for (let i = 0; i < 9; i++) if (i % 4 !== 3) { const a = giro + i / 9 * TAU; guardarPonto(j, e, e.alvoX + Math.cos(a) * 165, e.alvoY + Math.sin(a) * 165, 50, 1); }
      if (!e.pontos.length) return false; j.som('telegraph'); return mudar(e, 'carga', 1);
    },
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
};
