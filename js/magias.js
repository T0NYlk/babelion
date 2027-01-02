// Execução das magias do caçador: disparo por forma, projéteis, anéis, zonas, explosões e status.
// Tudo lê a spec genérica de js/runas.js; nenhuma combinação de runas tem código próprio.
import { MAGIAS } from './dados/magias.js';
import { marcarVisiveis, pontoNaTela, prenderNaTela } from './camera.js';
import { ARENA } from './config.js';
import { TAU, Pool, dist2, limitar } from './util.js';
import { compilar, CONTINUAS, LIMIAR_EXECUCAO, ROUBO, MARCA_FRATURA, BONUS_IMPETO, ACERTOS_PULSO, disparosAteSobrecarga, acertosPorForja, degrausForja, satelites } from './runas.js';
import { curar } from './jogador.js'; // N3
import { bloqueia } from './inimigos.js';

const TETO = { reacoes: 3, reacoesExplosao: 2, rastros: 40, projeteisParaReagir: 330, clones: 8, cinzas: 12, satelites: 16, pocos: 6, ondas: 6 };
const SALTO = { alcance: 270, vel: 440, dur: 0.8, r: 7 };
const EXPLOSAO_R = 64, CLONE_R = 16, DANO_MIN_EVENTO = 11;
const CARGA_SOL = 4, TOLERANCIA_MOVER = 0.2; // segundos
const LENTO_AMPULHETA = 0.35;
const FURA_NATIVA = new Set(['corrente', 'dreno']); // Perfurar já vira saltos ou alcance: sem dano extra
const CURA_TETO = 3; // N3 — vida por segundo, somando todas as fontes de dreno

export function criarMagia(id) { return { id, def: MAGIAS[id], nivel: 1, slots: [null, null, null], spec: null, cd: 0, estado: {}, bonus: 1, placar: null }; } // bonus: peças de Hefesto

const chance = (n, p) => 1 - Math.pow(1 - p, n);
export function recompilar(j, m) {
  m.spec = compilar(m.def, m.slots, { nivel: m.nivel });
  for (const f of m.spec.fases) { // objetos de origem prontos: nada é alocado por acerto
    f.origem = { magia: m, fase: f.i }; f.origemAura = { magia: m, fase: f.i, aura: true }; f.origemClone = { magia: m, fase: f.i, clone: true }; f.origemPulso = { magia: m, fase: f.i, pulso: true };
    f.chancePrisao = chance(f.prisao, 0.28); f.chanceIlusao = chance(f.ilusao, 0.22);
    f.lentoF = Math.pow(0.55, f.atraso);
    prepararRunas(m, f);
  }
  const e = m.estado; e.ang ??= 0; e.carga ??= 0; e.evT ??= 0; e.rastroT = 0; e.px ??= 0; e.py ??= 0; e.raioT ??= 0; e.ecoT = 0; e.vez ??= 0; e.sangue ??= 0; e.forte ??= 0; e.forja ??= 0; e.brasa ??= 0; e.andar ??= 0; e.sangueT = 0;
}
// Campos de execução das runas da rodada 2, guardados na própria fase (nada é alocado em combate).
function prepararRunas(m, f) {
  const sin = m.spec.sin, dobro = sin.delirio ? 2 : 1;
  f.fundo = f.fura && !FURA_NATIVA.has(f.forma) ? 1 + 0.2 * f.fura : 1;
  f.chanceGelo = chance(f.congelar, 0.2); f.chanceSono = Math.min(0.6, chance(f.pesadelo, 0.16) * dobro); f.chanceCaos = Math.min(0.6, chance(f.caos, 0.16) * dobro);
  f.limiar = f.execucao ? LIMIAR_EXECUCAO(f.execucao) * (sin.carrasco ? 2 : 1) : 0;
  f.chanceColheita = chance(f.colheita, 0.3);
  f.tiros = 0; f.sobre = false; f.sobreT = 0; f.sobreN = disparosAteSobrecarga(m.def); f.sobreMult = 1 + 0.22 * f.sobreN * f.sobrecarga;
  f.copias = Math.min(3, f.vezes.espelho ?? 0); f.nSat = f.orbitar ? satelites(f, sin) : 0; f.continua = f.i === 0 && !!MANTER[f.forma]; f.semCopia = f.continua;
  f.hx = f.hy = f.hid = f.hn = 0; f.marcaT = f.corI = f.satT = f.pocoT = f.ondaT = f.garraT = f.voltaT = f.espT = f.evT = f.rasT = f.geloT = f.sonoT = f.caosT = f.presoT = f.ilusaoT = f.colheT = 0;
  f.adiado = !!(f.cores.length || f.aoAcertar || f.rastro);
}

// Estado de execução por partida (buffers e filas próprios).
function execucao(j) {
  const x = j._exec ??= {
    andar: -1, b1: [], b2: [], b3: [], ign: [], ign2: [], rastros: 0, clones: 0, cinzas: 0, satelites: 0, pocos: 0, ondas: 0, acertoT: 0, explosaoT: 0, cura: 0, sangue: 0, emProjetil: false, semIlusao: false, semMarca: false, alvo: { x: 0, y: 0 },
    opc: { dano: 0, tique: 0.5, empurra: 0, magia: null, fase: 0 },
    novas: new Pool(40, () => ({ x: 0, y: 0, r: 0, t: 0, dur: 1, magia: null, fase: 0, fixa: false, acertados: [], eventos: 0, ef: null, semente: 0 })),
    explosoes: new Pool(60, () => ({ x: 0, y: 0, t: 0, magia: null, fase: 0 })),
    ecos: new Pool(60, () => ({ x: 0, y: 0, t: 0, magia: null, fase: 0, id: 0 })),
  };
  if (x.andar !== j.andar.n) { x.andar = j.andar.n; x.novas.limpar(); x.explosoes.limpar(); x.ecos.limpar(); x.clones = x.rastros = x.cinzas = x.satelites = x.pocos = x.ondas = 0; for (const m of j.magias) { m.estado.forja = m.estado.brasa = 0; } }
  return x;
}

// --- Medidas comuns ---------------------------------------------------------
const SOLTAS = new Set(['salto', 'explosao', 'fragmento', 'pulso']); // golpes únicos: têm dano mínimo mesmo vindos de magias de tique fraco
const danoDe = (j, m, f) => (SOLTAS.has(f.forma) ? Math.max(DANO_MIN_EVENTO, m.def.base.dano) : m.def.base.dano) * m.spec.danoNivel * f.danoMult * j.escalaNivel()
  * (f.sobre ? f.sobreMult : 1) * (f.forja ? 1 + 0.04 * m.estado.forja : 1) * (f.vampirismo ? 1 + 0.6 * m.estado.forte : 1);
const areaDe = (j, m, f) => f.areaMult * m.spec.areaNivel * j.mods.area * (f.sobre ? 1.45 : 1) * (f.forja ? 1 + 0.015 * m.estado.forja : 1);
const forcaArea = () => 1; // o golpe mais fundo de Perfurar em formas de área agora é aplicado em golpear (f.fundo)
const intervaloDe = (j, m) => m.def.base.intervalo * m.spec.intervaloMult / j.mods.cadencia;
const tocavel = (e) => e.vivo && !e.fora && e.vida > 0 && !(e.nasce > 0) && !(e.encanto > 0);
// Runa Crescer: `p` = 0..1 (fração de distância ou de tempo). Sem a runa vale 1.
const cresce = (f, p, k = 0.7) => (f.crescer ? 1 + f.crescer * k * limitar(p, 0, 1) : 1);
const cresceLonge = (j, f, x, y) => (f.crescer ? cresce(f, Math.hypot(x - j.jogador.x, y - j.jogador.y) / 300) : 1);

function somAcerto(j, x) { if (x.acertoT <= 0) { x.acertoT = 0.07; j.som('acerto'); } }
function somExplosao(j, x) { if (x.explosaoT <= 0) { x.explosaoT = 0.09; j.som('explosao'); } }

const ST = { f: 1, dps: 0, mult: 1, origem: null }; // opções de j.aplicar reutilizadas
// Escudo frontal (e.escudoAng): projétil de frente morre nele; feixe, órbita, explosão e zona passam com 30%. Perfurar ignora.
const BLOQUEIO = 0.3;
const escudado = (e, f, dx, dy) => e.escudoAng != null && !f.fura && (dx !== 0 || dy !== 0) && bloqueia(e, dx, dy);
function faiscaEscudo(j, e) {
  const c = Math.cos(e.escudoAng), s = Math.sin(e.escudoAng), px = e.x + c * e.r * 1.3, py = e.y + s * e.r * 1.3;
  j.efeito('impacto', px, py, 16, 0.18, '#F5EFE0'); for (let i = -1; i <= 1; i++) j.particula(px, py, c * 130 - s * i * 110, s * 130 + c * i * 110, 0.25, '#FFE0A8', 3);
}
// Um golpe em um inimigo: dano + runas da fase. (dx,dy) = direção do golpe. peso < 1 em golpes contínuos (tiques).
// Runas que criam coisas no mundo só marcam o impacto aqui; aposImpacto as resolve no fim do quadro, sem recursão.
function golpear(j, e, dano, f, dx, dy, peso = 1, origem = f.origem) {
  const m = origem.magia, x = j._exec, E = m.estado, antes = e.vida, ex = e.x, ey = e.y; if (!x.emProjetil) dano *= f.fundo;
  if (f.impeto && e.vida >= e.vidaMax) { dano += Math.max(DANO_MIN_EVENTO * j.escalaNivel(), dano) * BONUS_IMPETO(f.impeto); j.efeito('impacto', ex, ey, e.r + 16, 0.24, '#FF8350'); } // piso: magia de tique fraco também sente
  if (!x.emProjetil && escudado(e, f, dx, dy)) { dano *= BLOQUEIO; j.efeito('impacto', e.x + Math.cos(e.escudoAng) * e.r, e.y + Math.sin(e.escudoAng) * e.r, 14, 0.15, '#F5EFE0'); }
  if (f.execucao && e.chefe && e.vida < e.vidaMax * 0.3) dano *= 1 + 0.35 * f.execucao;
  let morreu = j.ferir(e, dano, origem);
  if (!morreu && f.limiar && e.vivo && !e.chefe && e.vida > 0 && e.vida < e.vidaMax * (e.elite ? f.limiar * 0.5 : f.limiar)) { morreu = j.ferir(e, e.vida * 4, origem); if (morreu) { j.efeito('execucao', ex, ey, 30 + e.r, 0.35, '#FF7A7A'); if (m.spec.sin.ceifa) colher(j, e, ex, ey, 2); } }
  if (f.vampirismo) roubarVida(j, x, E, (antes - Math.max(0, e.vida)) * ROUBO(f.vampirismo), m.spec.sin.banquete);
  if (f.forja && E.forja < degrausForja(f.forja) && (E.brasa += Math.max(0.5, peso)) >= acertosPorForja(E.forja, f.forja, m.spec.sin)) { E.brasa = 0; E.forja++; j.efeito('forja', j.jogador.x, j.jogador.y, 26 + E.forja, 0.4, '#FF9A4D'); }
  if (f.adiado && !x.semMarca && !(f.hn && f.hdir)) { f.hx = ex; f.hy = ey; f.hid = e.id; f.hdir = !x.emProjetil; } // impacto direto tem preferência sobre o de projétil
  if (!x.semMarca) f.hn++;
  if (f.ressonancia) ressoar(j, m, f, e, ex, ey, dano);
  if (f.tormenta && E.raioT <= 0) { E.raioT = 0.55 / f.tormenta; raioNoAlvo(j, m, f, ex, ey); }
  if (f.ilusao && !x.semIlusao && sorte(j, f, 'ilusaoT', f.chanceIlusao * peso)) soltarIlusao(j, m, f, ex, ey);
  if (morreu || !e.vivo) return;
  const o = ST; o.origem = origem; const sin = m.spec.sin;
  if (f.prisao && sorte(j, f, 'presoT', f.chancePrisao * peso)) j.aplicar(e, 'preso', 0.9, o);
  if (f.congelar && !(e.gelo > 0) && sorte(j, f, 'geloT', f.chanceGelo * peso * (sin.inverno && e.lento > 0 ? 2 : 1))) congelarAlvo(j, e, o);
  // Sono e discórdia contagiam: se o alvo já está assim, pega no vizinho mais próximo que não está.
  if (f.pesadelo && sorte(j, f, 'sonoT', f.chanceSono * peso)) { const a = e.sono > 0 ? vizinhoSem(j, e, 'sono') : e; if (a) { j.aplicar(a, 'sono', 1.8, o); j.efeito('sono', a.x, a.y - a.r, 16, 0.6, '#A994FF'); } }
  if (f.caos && sorte(j, f, 'caosT', f.chanceCaos * peso)) { const a = e.discordia > 0 ? vizinhoSem(j, e, 'discordia') : e; if (a) { j.aplicar(a, 'discordia', 2.6, o); j.efeito('caos', a.x, a.y, a.r + 12, 0.5, '#F2CF6B'); } }
  if (f.queimadura) { o.dps = (4 + danoDe(j, m, f) * 0.22) * f.queimadura * (sin.fogueira && (e.preso > 0 || e.teia > 0) ? 2 : 1); j.aplicar(e, 'queima', 3, o); }
  if (f.atraso) { o.f = e.lento > 0 && e.lentoF < f.lentoF - 0.01 ? Math.max(0.18, e.lentoF * 0.6) : f.lentoF; j.aplicar(e, 'lento', 1.6, o); /* soma com lentidões alheias */ }
  if (f.fratura) { o.mult = 1 + MARCA_FRATURA(f.fratura) * (sin.vidro && e.gelo > 0 ? 2 : 1); j.aplicar(e, 'marca', 3, o); o.mult = 1; }
  if (f.vendaval) j.empurrar(e, dx, dy, 190 * f.vendaval * Math.max(0.45, peso));
}
// Ressonância: cada inimigo guarda quantos acertos levou de cada magia; no 4º, um pulso fere quem está em volta (e ele).
// O pulso é dano simples: não conta acertos nem aplica runas, para não se realimentar.
const PULSO_R = 78, PULSO_FORCA = 1.4;
function ressoar(j, m, f, e, px, py, dano) {
  const C = e.acertosDe ??= [0, 0, 0, 0], i = Math.max(0, j.magias.indexOf(m)); if (e.acertosId !== e.id) { e.acertosId = e.id; C.fill(0); } // inimigo reciclado do pool
  C[i] = (C[i] ?? 0) + 1; if (C[i] < ACERTOS_PULSO) return; C[i] = 0;
  const r = PULSO_R * Math.sqrt(areaDe(j, m, f)), d = dano * PULSO_FORCA * f.ressonancia, L = j.inimigosEm(px, py, r, j._exec.b3); j.efeito('nova', px, py, r, 0.3, '#5EE6C4');
  for (let k = 0; k < L.length; k++) if (tocavel(L[k])) j.ferir(L[k], d, f.origemPulso);
}
// Colheita: XP a mais no chão. Cria sem XP próprio (invocada) não rende, para não virar fazenda.
function colher(j, e, px, py, vezes = 1) { if (!(e.xp > 0)) return; j.soltar(px - 8, py + 4, 'xp', e.xp * vezes); j.efeito('impacto', px, py, 20, 0.3, '#D8E04A'); }
// Runas de chance: além do sorteio, um acerto é garantido se a runa ficou AZAR segundos sem agir (magias lentas também mostram o efeito).
const AZAR = 2.6;
function sorte(j, f, campo, p) { if (j.rng() >= p && f[campo] > 0) return false; f[campo] = AZAR; return true; }
function vizinhoSem(j, e, tipo) {
  const P = j.inimigos; let m = null, md = 140 * 140;
  for (let i = 0; i < P.n; i++) { const o = P.itens[i]; if (o === e || o[tipo] > 0 || !tocavel(o)) continue; const d = dist2(e.x, e.y, o.x, o.y); if (d < md) { md = d; m = o; } }
  return m;
}
function congelarAlvo(j, e, o) { j.aplicar(e, 'gelo', 1, o); j.efeito('gelo', e.x, e.y, e.r + 10, 0.45, '#BFF3FF'); }
// Vampirismo: cura até o teto por segundo; de vida cheia, o resto vira força para o próximo disparo.
function roubarVida(j, x, E, v, banquete) {
  const p = j.jogador, c = Math.min(v, p.vidaMax - p.vida, banquete ? x.sangue : Math.max(0, x.sangue - CURA_TETO));
  if (c > 0) { x.sangue -= c; E.roubado = (E.roubado ?? 0) + c; if (E.roubado >= 1) { j.texto(p.x, p.y - 34, '+' + Math.floor(E.roubado), '#FF5C8A', 0.9); E.roubado = 0; } p.vida = Math.min(p.vidaMax, p.vida + c); }
  if (p.vida >= p.vidaMax) E.sangue = Math.min(1, E.sangue + (v - Math.max(0, c)) / 4);
}

// Golpe em todos dentro do círculo; devolve quantos foram atingidos. Até `tetoR` deles disparam o evento da fase.
function golpearArea(j, x, m, f, px, py, r, dano, tetoR = TETO.reacoes, origem = f.origem) {
  const L = j.inimigosEm(px, py, r, x.b2); let ev = 0, n = 0;
  for (let i = 0; i < L.length; i++) {
    const e = L[i]; if (!tocavel(e)) continue; n++; golpear(j, e, dano, f, e.x - px, e.y - py, 1, origem);
    if (f.aoAcertar && ev < tetoR && reagir(j, x, m, f, e)) ev++;
  }
  return n;
}

function largarRastro(j, x, m, f, px, py, r, dur = 1.3) {
  f.rasT = 0.6; if (x.rastros >= TETO.rastros) return; if (m.spec.sin.trilhaFogo) dur *= 1.5;
  const o = x.opc; o.dano = (0.9 + danoDe(j, m, f) * 0.05) * f.rastro; o.tique = 0.4; o.empurra = 0; o.magia = m; o.fase = f.i;
  if (j.zona('rastro', px, py, r, dur, m.def.cor, o)) x.rastros++;
}

function novoProjetil(j, m, f, forma, px, py, ang, vel, r, dur) {
  const p = j.projeteis.criar(); if (!p) return null;
  p.id = j.novoId(); p.x = px; p.y = py; p.vx = Math.cos(ang) * vel; p.vy = Math.sin(ang) * vel; p.ang = ang; p.r = r; p.t = 0; p.dur = dur;
  p.forma = forma; p.cor = m.def.cor; p.magia = m; p.fase = f.i; p.dano = danoDe(j, m, f); p.perfura = f.perfura; p.acertados.length = 0; p.rastroT = 0.05; p.a = p.b = p.c = p.volta = p.resta = 0;
  return p;
}

// Evento de acerto da fase (ricochete, fragmentar...), em qualquer forma, a partir do inimigo atingido.
function reagir(j, x, m, f, e) {
  f.evT = 1; // a forma cuida do próprio evento; sem isto, aposImpacto o dispara
  const g = m.spec.fases[f.aoAcertar.fase]; if (!g || j.projeteis.n > TETO.projeteisParaReagir) return false;
  return lancar(j, x, m, g, e.x, e.y, e.id);
}

// Executa uma fase (disparo, evento ou repetição) e agenda o eco dela, se houver.
function lancar(j, x, m, f, px, py, id = 0) {
  const nP = j.projeteis.n, nZ = j.zonas.n, nN = x.novas.n, E = m.estado;
  if (f.sobrecarga) f.sobre = f.tiros % f.sobreN === 0; // o primeiro já sai sobrecarregado; vale até o próximo
  if (f.vampirismo && f.i === 0) { E.forte = E.sangue; }
  if (!LANCAR[f.forma](j, x, m, f, px, py, id)) return false;
  f.tiros++; if (f.vampirismo && f.i === 0) E.sangue = 0;
  if (f.sobre) j.efeito('sobrecarga', f.i ? px : j.jogador.x, f.i ? py : j.jogador.y, 34, 0.35, '#FFF27A');
  if (f.copias) espelhar(j, x, m, f, px, py, nP, nZ, nN);
  if (f.nSat) soltarSatelites(j, x, m, f, px, py, nZ);
  if (f.aoDisparar) agendarEco(x, m, f, px, py, id); // N3
  return true;
}

// Chamado por Jogo.matar. Só enfileira: a explosão acontece logo depois, sem recursão.
export function magiaMatou(j, e, origem) {
  const m = origem.magia, f = m.spec?.fases[origem.fase]; if (!f) return;
  const x = execucao(j), g = f.aoMatar && m.spec.fases[f.aoMatar.fase]; if (g) lancar(j, x, m, g, e.x, e.y, e.id);
  if (f.colheita && sorte(j, f, 'colheT', f.chanceColheita)) colher(j, e, e.x, e.y);
  if (f.cinzas) { const o = x.opc; o.dano = (2 + danoDe(j, m, f) * 0.14) * f.cinzas; o.tique = 0.4; o.empurra = 0; o.magia = m; o.fase = f.i; if (x.cinzas < TETO.cinzas && j.zona('cinza', e.x, e.y, 34, m.spec.sin.pira ? 4 : 2.6, '#FFB067', o)) x.cinzas++; }
  if (f.drenar || (f.i === 0 && f.forma === 'dreno')) curarPorMorte(j, (f.forma === 'dreno' && f.i === 0 ? 1.5 : 0) + 1.2 * f.drenar * (m.spec.sin.banquete ? 1.5 : 1)); // N3
}

// --- Clones e raios (magias, runas e passivas dos deuses do nível 2) -----------
const ORIGEM_CLONE = { magia: null, clone: true, passiva: true }, OPC_CLONE = { dano: 0, tique: 0.5, empurra: 0, magia: null, fase: 0 };
// Clone parado que atrai inimigos (js/inimigos.js) e explode ao toque ou ao expirar. Devolve a zona ou null no teto.
export function criarClone(j, px, py, { dano = 20, dur = 2.5, magia = null, fase = 0 } = {}) {
  const x = execucao(j); if (x.clones >= TETO.clones) return null;
  const o = OPC_CLONE; o.dano = dano; o.magia = magia; o.fase = fase;
  const z = j.zona('clone', limitar(px, ARENA.x0 + 20, ARENA.x1 - 20), limitar(py, ARENA.y0 + 20, ARENA.y1 - 20), CLONE_R, dur, magia ? magia.def.cor : '#8EE06B', o);
  if (z) { x.clones++; z.b = 0.3; } // z.b: só arma depois de um instante
  return z;
}
function soltarIlusao(j, m, f, px, py) { const z = criarClone(j, px, py, { dano: Math.max(12, danoDe(j, m, f) * 0.75), dur: 1.8, magia: m, fase: f.i }); if (z) z.c = 1; } // c = 1: clone de runa, não gera outro

function detonarClone(j, x, z) {
  z.vivo = false; x.clones--; const m = z.magia, f = m ? m.spec.fases[z.fase] ?? m.spec.fases[0] : null, nato = f && f.forma === 'clone';
  const r = (nato ? m.def.base.raio : EXPLOSAO_R) * (f ? areaDe(j, m, f) * cresce(f, z.t / z.dur, 0.35) : j.mods.area);
  j.efeito('explosao', z.x, z.y, r, 0.32, z.cor); j.explodirParticulas(z.x, z.y, z.cor, 8, 200); somExplosao(j, x);
  if (f) { x.semIlusao = z.c === 1; golpearArea(j, x, m, f, z.x, z.y, r, z.dano * forcaArea(f) * cresce(f, z.t / z.dur), nato ? TETO.reacoes : 0, f.origemClone); x.semIlusao = false; return; }
  const L = j.inimigosEm(z.x, z.y, r, x.b2); for (let i = 0; i < L.length; i++) if (tocavel(L[i])) j.ferir(L[i], z.dano, ORIGEM_CLONE);
}

// Runa Tempestade: raio extra sobre quem foi atingido. Dano simples (sem status), para não se realimentar.
function raioNoAlvo(j, m, f, px, py) {
  const sin = m.spec.sin, r = (sin.olhoFuracao ? 62 : 36) * areaDe(j, m, f), dano = 5 + danoDe(j, m, f) * 0.5, L = j.inimigosEm(px, py, r, execucao(j).b3);
  j.efeito('raioCeu', px, py, r, 0.3, '#FFD76B'); j.som('raio'); for (let i = 0; i < L.length; i++) if (tocavel(L[i])) { if (sin.olhoFuracao) j.empurrar(L[i], L[i].x - px || 1, L[i].y - py, 260); j.ferir(L[i], dano, f.origem); }
}

// --- Lançamentos: (j, x, m, f, px, py, id) → true se saiu algo -------------------
// Formas da fase 0 partem do caçador; as de evento, de (px,py), ignorando o inimigo `id`.
function zonaDe(j, x, m, f, tipo, px, py, r, dur, dano, tique) {
  const o = x.opc; o.dano = dano; o.tique = tique; o.empurra = 0; o.magia = m; o.fase = f.i; return j.zona(tipo, px, py, r, dur, m.def.cor, o);
}
function novoAnel(j, x, m, f, r, atraso) {
  const a = x.novas.criar(); if (!a) return null;
  a.magia = m; a.fase = f.i; a.r = r; a.t = -atraso; a.dur = 0.35 / f.velMult; a.acertados.length = 0; a.eventos = 0; a.ef = null; a.fixa = false; return a;
}

const LANCAR = {
  projetil(j, x, m, f) {
    const b = m.def.base, p = j.jogador, ign = x.ign; ign.length = 0;
    const alvo = j.maisProximo(p.x, p.y, b.alcance); if (!alvo) return false;
    const ang = Math.atan2(alvo.y - p.y, alvo.x - p.x), r = b.raio * areaDe(j, m, f); ign.push(alvo.id); let leque = 0;
    for (let k = 0; k < f.qtd; k++) { // alvos distintos; sem alvo sobrando, abre em leque
      let a = ang;
      if (k) { const o = j.maisProximo(p.x, p.y, b.alcance, ign); if (o) { ign.push(o.id); a = Math.atan2(o.y - p.y, o.x - p.x); } else { leque++; a = ang + 0.16 * (leque % 2 ? (leque + 1) / 2 : -leque / 2); } }
      novoProjetil(j, m, f, b.empurra ? 'lamina' : 'dardo', p.x, p.y, a, b.vel * f.velMult, r, b.dur);
    }
    return true;
  },

  nova(j, x, m, f) {
    const p = j.jogador, r = m.def.base.raio * areaDe(j, m, f) * cresce(f, 1, 0.2);
    if (!j.maisProximo(p.x, p.y, r * 1.15 + 20 + (f.persegue ? 70 : 0))) return false;
    for (let k = 0; k < f.qtd; k++) if (!novoAnel(j, x, m, f, r, 0.2 * k)) break;
    return true;
  },

  corrente(j, x, m, f) {
    const b = m.def.base, p = j.jogador, area = areaDe(j, m, f), busca = 1 + 0.5 * f.persegue;
    const inicio = x.ign2, visto = x.b1; inicio.length = 0; let saiu = false, ev = 0;
    for (let k = 0; k < f.qtd; k++) {
      let e = j.maisProximo(p.x, p.y, b.alcance * busca, inicio) ?? (k ? j.maisProximo(p.x, p.y, b.alcance * busca) : null); if (!e) break;
      let ax = p.x, ay = p.y, dano = danoDe(j, m, f); visto.length = 0; saiu = true;
      for (let s = b.saltos + f.perfura + f.persegue; e && s >= 0; s--) {
        visto.push(e.id); if (k + 1 < f.qtd) inicio.push(e.id);
        j.efeito('raio', ax, ay, 4 * area, b.dur, m.def.cor, e.x, e.y); const ex = e.x, ey = e.y;
        golpear(j, e, dano * cresceLonge(j, f, ex, ey), f, ex - ax, ey - ay); dano *= 0.93;
        if (f.rastro) largarRastro(j, x, m, f, ex, ey, 22 * area);
        if (f.aoAcertar && ev < 2 && reagir(j, x, m, f, e)) ev++;
        ax = ex; ay = ey; e = j.maisProximo(ex, ey, b.raio * area * busca, visto);
      }
    }
    return saiu;
  },

  zona(j, x, m, f) { // teia ou ampulheta (def.zona)
    const b = m.def.base, tipo = m.def.zona ?? 'teia', r = b.raio * areaDe(j, m, f); let saiu = false;
    for (let k = 0; k < f.qtd; k++) {
      if (!melhorAglomerado(j, x, m, tipo, b.alcance, r)) break;
      const z = zonaDe(j, x, m, f, tipo, x.alvo.x, x.alvo.y, k ? r * 0.8 : r, b.dur, danoDe(j, m, f) * forcaArea(f), 0.5); if (!z) break;
      z.c = k ? 0.8 : 1; saiu = true; if (f.rastro) largarRastro(j, x, m, f, z.x, z.y, r * 1.25, 2.4); // z.c: as extras de Dividir são menores
    }
    return saiu;
  },

  clone(j, x, m, f) {
    const b = m.def.base, p = j.jogador, alvo = j.maisProximo(p.x, p.y, 420); if (!alvo) return false;
    const ang = Math.atan2(alvo.y - p.y, alvo.x - p.x); let saiu = false;
    const teto = Math.max(40, Math.hypot(alvo.x - p.x, alvo.y - p.y)); // nunca além do alvo: com ele colado no caçador, o clone explodiria longe dos dois
    for (let k = 0; k < f.qtd; k++) {
      const a = ang + (k % 2 ? -1 : 1) * (k ? 0.5 + k * 0.35 : 0) + (j.rng() - 0.5) * 0.5, d = Math.min(teto, b.alcance * j.rng.entre(0.8, 1.15));
      const z = criarClone(j, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, { dano: danoDe(j, m, f), dur: b.dur, magia: m, fase: f.i }); if (!z) break;
      saiu = true; if (f.rastro) largarRastro(j, x, m, f, z.x, z.y, 40 * areaDe(j, m, f), 2);
    }
    return saiu;
  },

  tempestade(j, x, m, f) {
    const b = m.def.base, p = j.jogador, L = j.inimigosEm(p.x, p.y, b.alcance * (1 + 0.25 * f.persegue), x.b1), r = b.raio * areaDe(j, m, f);
    const dano = danoDe(j, m, f) * forcaArea(f) * (1 + 0.8 * Math.min(1, p.movendo / 2)); let saiu = false;
    for (let k = 0; k < f.qtd; k++) {
      let e = null, nota = -1;
      for (let n = f.persegue ? 3 + f.persegue : 1, c = 0; c < 12 && n > 0 && L.length; c++) { // sorteia; com Perseguir, fica com o mais cercado
        const o = L[Math.floor(j.rng() * L.length)]; if (!tocavel(o)) continue; n--;
        const q = f.persegue ? j.inimigosEm(o.x, o.y, r, x.b2).length : 0; if (q > nota) { nota = q; e = o; }
      }
      if (!e) break; saiu = true;
      const px = e.x, py = e.y; j.efeito('raioCeu', px, py, r, b.dur, m.def.cor); j.som('raio'); if (f.rastro) largarRastro(j, x, m, f, px, py, r * 0.8);
      golpearArea(j, x, m, f, px, py, r, dano * cresceLonge(j, f, px, py), 1); somAcerto(j, x);
    }
    return saiu;
  },

  // Eventos -----------------------------------------------------------------
  salto(j, x, m, f, px, py, id) { // f.qtd projéteis para inimigos diferentes
    const ign = x.ign, alcance = SALTO.alcance * (f.persegue ? 1.3 : 1); ign.length = 0; ign.push(id); let alvo = null, saiu = false;
    for (let k = 0; k < f.qtd; k++) {
      const a = j.maisProximo(px, py, alcance, ign); if (a) { alvo = a; ign.push(a.id); } else if (!alvo) break;
      const ang = Math.atan2(alvo.y - py, alvo.x - px) + (a ? 0 : (j.rng() - 0.5) * 1.2);
      const p = novoProjetil(j, m, f, 'salto', px, py, ang, SALTO.vel * f.velMult, SALTO.r * areaDe(j, m, f), SALTO.dur); if (!p) break;
      p.acertados.push(id); saiu = true;
    }
    return saiu;
  },
  explosao(j, x, m, f, px, py) {
    for (let k = 0; k < f.qtd; k++) {
      const q = x.explosoes.criar(); if (!q) return k > 0;
      q.magia = m; q.fase = f.i; q.t = (0.07 + k * 0.17) / f.velMult; q.x = px + (k ? (j.rng() - 0.5) * 90 : 0); q.y = py + (k ? (j.rng() - 0.5) * 90 : 0);
    }
    return true;
  },
};

// >>> NÍVEL 3 — magias meteoro, espinhos e chuva; eventos eco e fragmentar; cura por mortes
Object.assign(LANCAR, {
  meteoro(j, x, m, f) {
    const b = m.def.base, r = b.raio * areaDe(j, m, f); let saiu = false;
    for (let k = 0; k < f.qtd; k++) {
      if (!melhorAglomerado(j, x, m, 'marca', b.alcance, r)) break;
      if (!zonaDe(j, x, m, f, 'marca', x.alvo.x, x.alvo.y, r, (b.dur + k * 0.12) / f.velMult, danoDe(j, m, f) * forcaArea(f), 9)) break; saiu = true;
    }
    return saiu;
  },
  espinhos(j, x, m, f) {
    const b = m.def.base, p = j.jogador; if (!j.maisProximo(p.x, p.y, b.alcance)) return false;
    const giro = m.estado.vez++ % 2 ? Math.PI / f.qtd : 0, r = b.raio * areaDe(j, m, f);
    for (let k = 0; k < f.qtd; k++) novoProjetil(j, m, f, 'espinho', p.x, p.y, giro + k * TAU / f.qtd, b.vel * f.velMult, r, b.dur);
    return true;
  },
  chuva(j, x, m, f) { // cada estilhaço já sai com velocidade para cair no ponto em b.dur
    const b = m.def.base, p = j.jogador, L = j.inimigosEm(p.x, p.y, b.alcance, x.b1).filter(tocavel); if (!L.length) return false; const v = j.vista;
    const gira = j.rng() * TAU, dur = b.dur / f.velMult;
    for (let k = 0; k < f.qtd; k++) {
      // três de cada quatro miram onde o inimigo VAI estar na queda (mirar onde ele está errava toda a horda em perseguição); o resto espalha
      const e = k % 4 === 3 ? null : L[Math.floor(j.rng() * L.length)], a = gira + k * TAU / f.qtd, d = b.alcance * (0.35 + 0.5 * j.rng());
      const tx = limitar(e ? e.x + e.vx * dur : p.x + Math.cos(a) * d, Math.max(ARENA.x0, v.x + 20), Math.min(ARENA.x1, v.x + v.w - 20)), ty = limitar(e ? e.y + e.vy * dur : p.y + Math.sin(a) * d, Math.max(ARENA.y0, v.y + 20), Math.min(ARENA.y1, v.y + v.h - 20));
      novoProjetil(j, m, f, 'estilhaco', p.x, p.y, Math.atan2(ty - p.y, tx - p.x), Math.hypot(tx - p.x, ty - p.y) / dur, 8 * areaDe(j, m, f), dur);
    }
    return true;
  },
  fragmento(j, x, m, f, px, py, id) {
    const gira = j.rng() * TAU, r = 6 * areaDe(j, m, f); let saiu = false;
    for (let k = 0; k < f.qtd; k++) {
      const p = novoProjetil(j, m, f, 'fragmento', px, py, gira + k * TAU / f.qtd, 380 * f.velMult, r, 0.42); if (!p) break;
      p.acertados.push(id); saiu = true;
    }
    return saiu;
  },
  pulso(j, x, m, f, px, py) { // eco das magias contínuas: um anel no lugar onde elas estavam
    for (let k = 0; k < f.qtd; k++) { const a = novoAnel(j, x, m, f, 85 * areaDe(j, m, f), 0.18 * k); if (!a) return k > 0; a.fixa = true; a.x = px; a.y = py; }
    return true;
  },
});

const ATRASO_ECO = 0.5;
function agendarEco(x, m, f, px, py, id) {
  const q = x.ecos.criar(); if (!q) return; q.x = px; q.y = py; q.id = id; q.t = ATRASO_ECO; q.magia = m; q.fase = f.aoDisparar.fase;
}
function atualizarEcos(j, x, dt) {
  const Q = x.ecos, n = Q.n;
  for (let i = 0; i < n; i++) {
    const q = Q.itens[i]; if (!q.vivo) continue; q.t -= dt; if (q.t > 0) continue; q.vivo = false;
    const f = q.magia.spec.fases[q.fase]; if (f && j.projeteis.n <= TETO.projeteisParaReagir) lancar(j, x, q.magia, f, q.x, q.y, q.id);
  }
  Q.compactar();
}
// Magias contínuas não disparam: o eco delas pulsa em intervalos.
function ecoContinuo(j, x, m, f, dt, px, py) {
  const E = m.estado; if (!f.aoDisparar || (E.ecoT -= dt) > 0 || !j.maisProximo(px, py, 130)) return;
  E.ecoT = 1.1 * m.spec.intervaloMult / j.mods.cadencia; agendarEco(x, m, f, px, py, 0);
}
function curarPorMorte(j, v) { const x = execucao(j); v = Math.min(v, x.cura); if (v > 0) { x.cura -= v; curar(j, v); } }
// <<< NÍVEL 3

function explodir(j, x, q) {
  const m = q.magia, f = m.spec.fases[q.fase]; if (!f) return;
  if (f.persegue) { const a = j.maisProximo(q.x, q.y, 110 + 50 * f.persegue); if (a) { q.x = a.x; q.y = a.y; } }
  const g = cresceLonge(j, f, q.x, q.y), r = EXPLOSAO_R * areaDe(j, m, f) * Math.sqrt(g);
  j.efeito('explosao', q.x, q.y, r, 0.32, m.def.cor); j.explodirParticulas(q.x, q.y, m.def.cor, 5, 190); somExplosao(j, x);
  if (f.rastro) largarRastro(j, x, m, f, q.x, q.y, r * 0.75);
  golpearArea(j, x, m, f, q.x, q.y, r, danoDe(j, m, f) * forcaArea(f) * g, TETO.reacoesExplosao);
  const sin = m.spec.sin;
  if (sin.estilhacoGelo) { const L = j.inimigosEm(q.x, q.y, r, x.b2); ST.origem = f.origem; for (let i = 0; i < L.length; i++) if (tocavel(L[i]) && j.rng() < 0.8) congelarAlvo(j, L[i], ST); }
  if (sin.fragmentacao && j.projeteis.n < TETO.projeteisParaReagir) {
    const gira = j.rng() * TAU; for (let k = 0; k < 3; k++) { const p = novoProjetil(j, m, f, 'fragmento', q.x, q.y, gira + k * TAU / 3, 360 * f.velMult, 7 * areaDe(j, m, f), 0.4); if (!p) break; p.dano *= 0.4; }
  }
}

// --- Magias contínuas: existem o tempo todo ao redor do caçador -------------------
// Magias de alvo esperam prontas (cd = 0) até haver alvo.
function pronta(j, m, dt) { m.cd -= dt; if (m.cd > 0) return false; m.cd = 0; return true; }

// Conta as entidades persistentes desta magia em um pool e descarta as que passam de `qtd`.
function contarPersistentes(P, campo, tipo, m, qtd) {
  let n = 0; for (let i = 0; i < P.n; i++) { const o = P.itens[i]; if (o.vivo && o[campo] === tipo && o.magia === m && ++n > qtd) o.vivo = false; }
  return Math.min(n, qtd);
}
const mare = (j, ritmo) => 0.5 - 0.5 * Math.cos(j.tempo * ritmo); // 0..1..0, para Crescer em formas contínuas

const MANTER = {
  orbita(j, x, m, dt) {
    const b = m.def.base, f = m.spec.fases[0], p = j.jogador, P = j.projeteis, E = m.estado, auge = mare(j, 1.9), area = areaDe(j, m, f) * cresce(f, auge, 0.4);
    for (let n = contarPersistentes(P, 'forma', 'orbita', m, f.qtd); n < f.qtd; n++) if (!novoProjetil(j, m, f, 'orbita', p.x, p.y, 0, 0, 1, 1e9)) break;
    E.ang = (E.ang + b.vel * f.velMult * dt) % TAU;
    const renova = pronta(j, m, dt); if (renova) m.cd = intervaloDe(j, m); // cada fragmento fere cada inimigo 1x por intervalo
    // Inimigo colado no caçador: a órbita se fecha para alcançá-lo.
    const aberta = b.alcance * (0.6 + 0.4 * area) * cresce(f, auge, 0.3), colado = j.maisProximo(p.x, p.y, aberta * 0.5);
    E.px += ((colado ? Math.max(18, Math.hypot(colado.x - p.x, colado.y - p.y)) : aberta) - E.px) * Math.min(1, dt * 6);
    const R = E.px, dano = danoDe(j, m, f) * forcaArea(f) * cresce(f, auge); let k = 0;
    if (f.aoDisparar) ecoContinuo(j, x, m, f, dt, p.x, p.y); // N3
    for (let i = 0; i < P.n; i++) {
      const q = P.itens[i]; if (!q.vivo || q.forma !== 'orbita' || q.magia !== m) continue;
      if (renova) q.acertados.length = 0;
      const ang = E.ang + k++ * TAU / f.qtd, bx = p.x + Math.cos(ang) * R, by = p.y + Math.sin(ang) * R; let ox = 0, oy = 0;
      if (f.persegue) { const a = j.maisProximo(bx, by, 70 + 50 * f.persegue); if (a) { ox = a.x - bx; oy = a.y - by; } }
      const s = Math.min(1, dt * 9); q.a += (ox - q.a) * s; q.b += (oy - q.b) * s;
      const nx = bx + q.a, ny = by + q.b; q.vx = (nx - q.x) / dt; q.vy = (ny - q.y) / dt; q.x = nx; q.y = ny; q.ang = ang + TAU / 4; q.r = b.raio * area; q.dano = dano; q.fase = 0; q.c -= dt;
      if (f.rastro && (q.rastroT -= dt) <= 0) { q.rastroT = 0.22; largarRastro(j, x, m, f, nx, ny, 15 * area, 0.9); }
      const L = j.inimigosEm(nx, ny, q.r, x.b1);
      for (let n = 0; n < L.length; n++) {
        const e = L[n]; if (!tocavel(e) || q.acertados.includes(e.id)) continue;
        q.acertados.push(e.id); golpear(j, e, dano, f, e.x - p.x, e.y - p.y, 0.6); somAcerto(j, x);
        if (f.aoAcertar && q.c <= 0 && reagir(j, x, m, f, e)) q.c = 0.6;
      }
    }
  },

  aura(j, x, m, dt) {
    const b = m.def.base, f = m.spec.fases[0], p = j.jogador, Z = j.zonas, E = m.estado, auge = mare(j, 1.9), R = b.raio * areaDe(j, m, f) * cresce(f, auge, 0.35);
    if (p.parado > 0) E.carga = Math.min(1, E.carga + dt / CARGA_SOL); else if (p.movendo > TOLERANCIA_MOVER || p.dashT > 0) E.carga = 0;
    for (let n = contarPersistentes(Z, 'tipo', 'sol', m, f.qtd); n < f.qtd; n++) if (!zonaDe(j, x, m, f, 'sol', p.x, p.y, R, 1e9, 0, b.intervalo)) break;
    let ox = 0, oy = 0; // Perseguir: o centro desliza em direção aos inimigos, preso ao caçador
    if (f.persegue) { const a = j.maisProximo(p.x, p.y, R * 2.4); if (a) { const d = Math.hypot(a.x - p.x, a.y - p.y) || 1, v = Math.min(d, R * (0.35 + 0.3 * f.persegue)); ox = (a.x - p.x) / d * v; oy = (a.y - p.y) / d * v; } }
    const s = Math.min(1, dt * 3.5); E.px += (ox - E.px) * s; E.py += (oy - E.py) * s;
    E.ang = (E.ang + 0.9 * f.velMult * dt) % TAU; E.evT -= dt;
    const cx = p.x + E.px, cy = p.y + E.py, tique = pronta(j, m, dt); if (tique) m.cd = intervaloDe(j, m);
    if (f.aoDisparar) ecoContinuo(j, x, m, f, dt, cx, cy); // N3
    if (f.rastro) { E.rastroT -= dt * (p.movendo > 0 ? 4 : 1); if (E.rastroT <= 0) { E.rastroT = 1.2; largarRastro(j, x, m, f, cx, cy, R * 0.5, 1.8); } }
    const dano = danoDe(j, m, f) * forcaArea(f) * (1 + 2.5 * E.carga) * cresce(f, auge); let k = 0;
    for (let i = 0; i < Z.n; i++) {
      const z = Z.itens[i]; if (!z.vivo || z.tipo !== 'sol' || z.magia !== m) continue;
      // O primeiro círculo é o principal; os extras (Dividir) orbitam na borda dele.
      if (k === 0) { z.x = cx; z.y = cy; z.r = R; } else { const a = E.ang + k * TAU / (f.qtd - 1); z.x = cx + Math.cos(a) * R; z.y = cy + Math.sin(a) * R; z.r = R * 0.62; }
      k++; z.a = E.carga; z.ang += dt * 0.4; z.t += dt;
      if (!tique) continue;
      const L = j.inimigosEm(z.x, z.y, z.r, x.b1);
      for (let n = 0; n < L.length; n++) {
        const e = L[n]; if (!tocavel(e)) continue; golpear(j, e, dano, f, e.x - p.x, e.y - p.y, 0.4, f.origemAura);
        if (f.aoAcertar && E.evT <= 0 && reagir(j, x, m, f, e)) E.evT = 0.45;
      }
    }
  },

  // >>> NÍVEL 3
  // Um feixe por alvo (zona 'feixe' de x,y até a,b). Crescer: fica mais forte enquanto segue ligado; zera quando perde o alvo.
  dreno(j, x, m, dt) {
    const b = m.def.base, f = m.spec.fases[0], p = j.jogador, Z = j.zonas, E = m.estado, T = x.alvos ??= [], ign = x.ign, alcance = b.alcance * (1 + 0.35 * f.persegue);
    T.length = ign.length = 0;
    for (let k = 0; k < f.qtd; k++) { const e = j.maisProximo(p.x, p.y, alcance, ign); if (!e) break; T.push(e); ign.push(e.id); }
    E.carga = T.length ? Math.min(1, E.carga + dt / 3) : 0; E.evT -= dt; E.rastroT -= dt;
    for (let n = contarPersistentes(Z, 'tipo', 'feixe', m, T.length); n < T.length; n++) if (!zonaDe(j, x, m, f, 'feixe', p.x, p.y, b.raio, 1e9, 0, b.intervalo)) break;
    const tique = pronta(j, m, dt); if (!T.length) return; if (tique) m.cd = intervaloDe(j, m);
    if (f.aoDisparar) ecoContinuo(j, x, m, f, dt, T[0].x, T[0].y);
    const larg = b.raio * areaDe(j, m, f) * cresce(f, E.carga), dano = danoDe(j, m, f) * (1 + 0.2 * f.persegue) * cresce(f, E.carga); let k = 0;
    for (let i = 0; i < Z.n && k < T.length; i++) {
      const z = Z.itens[i]; if (!z.vivo || z.tipo !== 'feixe' || z.magia !== m) continue;
      const e = T[k++]; z.x = p.x; z.y = p.y; z.a = e.x; z.b = e.y; z.r = larg; z.t += dt;
      if (f.rastro && E.rastroT <= 0) { E.rastroT = 0.4; largarRastro(j, x, m, f, e.x, e.y, 24 * areaDe(j, m, f)); }
      if (tique) golpearFeixe(j, x, m, f, e, larg, dano, alcance);
    }
  },
  // <<< NÍVEL 3
};
// >>> NÍVEL 3
function golpearFeixe(j, x, m, f, alvo, larg, dano, alcance) {
  const p = j.jogador, d = Math.hypot(alvo.x - p.x, alvo.y - p.y) || 1, c = (alvo.x - p.x) / d, s = (alvo.y - p.y) / d, E = m.estado;
  const ferir = (e) => { golpear(j, e, dano, f, c, s, 0.3); somAcerto(j, x); if (f.aoAcertar && E.evT <= 0 && reagir(j, x, m, f, e)) E.evT = 0.55; };
  // Quem está no caminho (ou logo atrás, com Perfurar) também é atingido: largura sempre conta, profundidade vem da runa.
  let resta = f.perfura + (larg > 9 ? 1 : 0); const P = j.inimigos;
  for (let i = 0; i < P.n && resta > 0; i++) {
    const e = P.itens[i]; if (e === alvo || !tocavel(e)) continue; const dx = e.x - p.x, dy = e.y - p.y, ao = dx * c + dy * s;
    if (ao > 0 && ao < alcance && Math.abs(dy * c - dx * s) < e.r + larg) { resta--; ferir(e); }
  }
  if (tocavel(alvo)) ferir(alvo);
}
// <<< NÍVEL 3

// Escolhe em x.alvo o centro com mais inimigos ao alcance, fugindo de onde já há zona igual desta magia.
function melhorAglomerado(j, x, m, tipo, alcance, r) {
  const p = j.jogador, C = j.inimigosEm(p.x, p.y, alcance, x.b1); let melhor = -1e9, achou = false;
  const passo = Math.max(1, Math.floor(C.length / 14));
  for (let i = 0; i < C.length; i += passo) {
    const e = C[i]; if (!tocavel(e)) continue;
    let nota = j.inimigosEm(e.x, e.y, r * 0.8, x.b2).length - dist2(e.x, e.y, p.x, p.y) / (alcance * alcance);
    for (let k = 0; k < j.zonas.n; k++) { const z = j.zonas.itens[k]; if (z.vivo && z.magia === m && z.tipo === tipo && dist2(z.x, z.y, e.x, e.y) < r * r) nota -= 5; }
    if (nota > melhor) { melhor = nota; x.alvo.x = e.x; x.alvo.y = e.y; achou = true; }
  }
  return achou;
}
// Inimigo mais próximo que ainda está além do raio `min` (o anel não precisa ir até quem já vai alcançar).
function proximoFora(j, x, y, min, max, ignorar) {
  let m = null, md = max * max; const P = j.inimigos;
  for (let i = 0; i < P.n; i++) { const e = P.itens[i]; if (!tocavel(e)) continue; const d = dist2(x, y, e.x, e.y); if (d < md && d > min * min && !ignorar.includes(e.id)) { md = d; m = e; } }
  return m;
}

// --- Entidades em andamento ------------------------------------------------------
function atualizarNovas(j, x, dt) {
  const N = x.novas;
  for (let i = 0; i < N.n; i++) {
    const a = N.itens[i]; if (!a.vivo) continue; const m = a.magia, f = m.spec.fases[a.fase]; if (!f) { a.vivo = false; continue; } a.t += dt; if (a.t < 0) continue;
    if (!a.ef) {
      if (!a.fixa) { a.x = j.jogador.x; a.y = j.jogador.y; }
      a.ef = j.efeito('nova', a.x, a.y, a.r, a.dur, m.def.cor); a.semente = a.ef ? a.ef.semente : 0; a.ef ??= a; // a.ef = a: pool de efeitos cheio
      if (f.rastro) largarRastro(j, x, m, f, a.x, a.y, a.r * 0.8, 2);
    }
    if (f.persegue) {
      const e = proximoFora(j, a.x, a.y, a.r * 0.95, a.r + 200, a.acertados);
      if (e) { const d = Math.hypot(e.x - a.x, e.y - a.y) || 1, v = (200 + 180 * f.persegue) * dt; a.x += (e.x - a.x) / d * v; a.y += (e.y - a.y) / d * v; }
      if (a.ef !== a && a.ef.vivo && a.ef.semente === a.semente) { a.ef.x = a.x; a.ef.y = a.y; }
    }
    const fr = limitar(a.t / a.dur, 0, 1), dano = danoDe(j, m, f) * forcaArea(f) * cresce(f, fr), L = j.inimigosEm(a.x, a.y, a.r * fr, x.b1);
    for (let k = 0; k < L.length; k++) {
      const e = L[k]; if (!tocavel(e) || a.acertados.includes(e.id)) continue;
      a.acertados.push(e.id); golpear(j, e, dano, f, e.x - a.x, e.y - a.y); somAcerto(j, x);
      if (f.aoAcertar && a.eventos < TETO.reacoes && reagir(j, x, m, f, e)) a.eventos++;
    }
    if (a.t >= a.dur) { a.vivo = false; a.ef = null; }
  }
  N.compactar();
}

function atualizarExplosoes(j, x, dt) {
  const Q = x.explosoes, n = Q.n; // as enfileiradas durante o laço ficam para o próximo quadro
  for (let i = 0; i < n; i++) { const q = Q.itens[i]; if (!q.vivo) continue; q.t -= dt; if (q.t <= 0) { q.vivo = false; explodir(j, x, q); } }
  Q.compactar();
}

function atualizarProjeteis(j, x, dt) {
  const P = j.projeteis, M = 60;
  for (let i = 0; i < P.n; i++) {
    const p = P.itens[i]; if (!p.vivo || p.forma === 'orbita') continue;
    const m = p.magia, f = m?.spec.fases[p.fase]; p.t += dt;
    if (f && p.forma === 'estilhaco') { voarEstilhaco(j, x, m, f, p, dt); continue; } // N3
    const extra = PROJ_EXTRA.get(p.forma); if (extra && f && !p.volta) { extra(j, x, p, dt, m, f); if (!p.vivo) continue; }
    if (f && p.volta) { retornando(j, p); if (!p.vivo) continue; }
    if (p.volta || p.b) prenderNaTela(j, p, 2); // quem está voltando não se perde quando a câmera anda
    if (!f || p.t >= p.dur || !pontoNaTela(j, p.x, p.y, p.r) || p.x < ARENA.x0 - M || p.x > ARENA.x1 + M || p.y < ARENA.y0 - M || p.y > ARENA.y1 + M) { if (!(f && f.retornar && !p.volta && virar(j, p, f))) p.vivo = false; continue; }
    if (f.crescer && !p.volta) { const v = Math.hypot(p.vx, p.vy) / 300, g = cresce(f, p.t * v) / cresce(f, (p.t - dt) * v); p.r *= g; p.dano *= g; }
    if (f.persegue && !p.volta) {
      const a = j.maisProximo(p.x, p.y, 260, p.acertados);
      if (a) {
        let d = Math.atan2(a.y - p.y, a.x - p.x) - p.ang; d = Math.atan2(Math.sin(d), Math.cos(d));
        const g = 6.5 * f.persegue * dt, v = Math.hypot(p.vx, p.vy); p.ang += limitar(d, -g, g); p.vx = Math.cos(p.ang) * v; p.vy = Math.sin(p.ang) * v;
      }
    }
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (f.rastro && (p.rastroT -= dt) <= 0) { p.rastroT = 0.13; largarRastro(j, x, m, f, p.x, p.y, 14 + p.r * 0.6); }
    const L = j.inimigosEm(p.x, p.y, p.r, x.b1);
    for (let k = 0; k < L.length; k++) {
      const e = L[k]; if (!tocavel(e) || p.acertados.includes(e.id)) continue;
      if (escudado(e, f, p.vx, p.vy)) { p.vivo = false; faiscaEscudo(j, e); somAcerto(j, x); break; }
      p.acertados.push(e.id); j.efeito('impacto', p.x, p.y, 9 + p.r * 0.5, 0.16, p.cor); somAcerto(j, x);
      if (m.def.base.empurra) j.empurrar(e, p.vx, p.vy, m.def.base.empurra * (f.i ? 0.6 : 1));
      x.emProjetil = true; golpear(j, e, p.dano, f, p.vx, p.vy); x.emProjetil = false;
      if (f.aoAcertar && p.a < TETO.reacoes && reagir(j, x, m, f, e)) p.a++;
      if (--p.perfura < 0) { if (p.resta > 0) { p.resta--; p.perfura = f.perfura; p.b = 1; p.t = 0; p.dur = 1.6; p.acertados.length = 0; } else if (!(f.retornar && !p.volta && virar(j, p, f))) p.vivo = false; break; }
    }
  }
}

// Runa Retornar: no fim do caminho o projétil dá meia-volta e fere tudo até chegar ao caçador.
function virar(j, p, f) {
  p.volta = 1; p.t = 0; p.dur = 1.6; p.perfura = 99; p.acertados.length = 0; p.dano *= forcaVolta(p.magia, f); retornando(j, p); return p.vivo;
}
const forcaVolta = (m, f) => (0.45 + 0.25 * f.retornar) * (m.spec.sin.idaEVolta ? 2 : 1);
function retornando(j, p) {
  const q = j.jogador, dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy); if (d < 18) { p.vivo = false; return; }
  p.vx = dx / d * 520; p.vy = dy / d * 520; p.ang = Math.atan2(dy, dx);
}

// >>> NÍVEL 3
// Estilhaço da Chuva: voa por cima de todos (altura em p.b) e só fere ao cair.
function voarEstilhaco(j, x, m, f, p, dt) {
  const falta = Math.max(dt, p.dur - p.t);
  if (p.t > p.dur * 0.3) { // corrige um pouco a queda sozinho; Perseguir corrige muito mais
    const a = j.maisProximo(p.x + p.vx * falta, p.y + p.vy * falta, 80 + 70 * f.persegue);
    if (a) { const k = Math.min(1, dt * (3.5 + 9 * f.persegue)); p.vx += ((a.x - p.x) / falta - p.vx) * k; p.vy += ((a.y - p.y) / falta - p.vy) * k; p.ang = Math.atan2(p.vy, p.vx); }
  }
  p.x += p.vx * dt; p.y += p.vy * dt; prenderNaTela(j, p, 2); p.b = Math.sin(Math.min(1, p.t / p.dur) * Math.PI) * 80;
  if (p.t < p.dur) return;
  p.vivo = false; p.b = 0; const g = cresceLonge(j, f, p.x, p.y), r = m.def.base.raio * areaDe(j, m, f) * Math.sqrt(g);
  j.efeito('explosao', p.x, p.y, r, 0.22, p.cor); if (f.rastro) largarRastro(j, x, m, f, p.x, p.y, r * 0.8);
  if (golpearArea(j, x, m, f, p.x, p.y, r, p.dano * forcaArea(f) * g, 1)) somAcerto(j, x);
}
function cairMeteoro(j, x, z, m, f) {
  const g = cresceLonge(j, f, z.x, z.y), r = z.r * Math.sqrt(g); j.efeito('meteoro', z.x, z.y, r, 0.45, z.cor); j.explodirParticulas(z.x, z.y, z.cor, 12, 240); somExplosao(j, x);
  if (f.rastro) largarRastro(j, x, m, f, z.x, z.y, r * 0.9, 2);
  golpearArea(j, x, m, f, z.x, z.y, r, z.dano * g);
}
// <<< NÍVEL 3

function deslizar(j, z, alcance, vel, dt) {
  const a = j.maisProximo(z.x, z.y, alcance); if (!a) return;
  const dx = a.x - z.x, dy = a.y - z.y, d = Math.hypot(dx, dy); if (d > 4) { const v = Math.min(d, vel * dt); z.x += dx / d * v; z.y += dy / d * v; }
}

// Zonas do caçador que vivem no chão. Tipos fora da lista (zonas inimigas) são ignorados; 'sol' e 'feixe' são das magias contínuas.
const SEM_RUNAS = {}; // zonas criadas por relíquias e passivas, sem magia dona
const MEUS = new Set(['teia', 'ampulheta', 'rastro', 'tornado', 'clone', 'marca', 'satelite', 'pocoRunico', 'mareRunica', 'cinza']);
const DAS_RUNAS = { satelite: atualizarSatelite, pocoRunico: atualizarPoco, mareRunica: atualizarOnda, cinza: atualizarCinza };
function atualizarZonas(j, x, dt) {
  const Z = j.zonas; let rastros = 0, clones = 0, cinzas = 0, sats = 0, pocos = 0, ondas = 0;
  for (let i = 0; i < Z.n; i++) { const z = Z.itens[i], T = z.tipo; if (!z.vivo) continue; if (T === 'clone') clones++; else if (T === 'satelite') sats++; else if (T === 'cinza') cinzas++; else if (T === 'pocoRunico') pocos++; else if (T === 'mareRunica') ondas++; }
  x.clones = clones; x.satelites = sats; x.cinzas = cinzas; x.pocos = pocos; x.ondas = ondas;
  for (let i = 0; i < Z.n; i++) {
    const z = Z.itens[i], T = z.tipo; if (!z.vivo) continue;
    if (T === 'rastro') { if (!pontoNaTela(j, z.x, z.y, z.r)) { z.vivo = false; continue; } } else if (z.magia || z.origem) prenderNaTela(j, z); // pegada some; o resto acompanha a tela
    const extra = ZONAS_EXTRA.get(T); if (extra) { z.t += dt; const m = z.magia, f = m ? m.spec.fases[z.fase] ?? m.spec.fases[0] : SEM_RUNAS, ox = z.x, oy = z.y; extra(j, x, z, dt, m, f);
      if (f.persegue && z.vivo && z.x === ox && z.y === oy && !GUIADAS.has(T)) deslizar(j, z, 320, 70 * f.persegue * f.velMult, dt); // zona parada segue devagar quem estiver mais perto
      continue; }
    if (!MEUS.has(T)) continue;
    z.t += dt; const m = z.magia, f = m ? m.spec.fases[z.fase] ?? m.spec.fases[0] : SEM_RUNAS, fim = z.t >= z.dur;
    if (T === 'clone') {
      z.b -= dt; if (f?.forma === 'clone') {
        if (f.persegue) deslizar(j, z, 320, 80 * f.persegue * f.velMult, dt);
        if (f.rastro && (z.a += dt) > 0.35) { z.a = 0; largarRastro(j, x, m, f, z.x, z.y, 26 * areaDe(j, m, f)); }
      }
      let toque = fim; if (!toque && z.b <= 0) { const L = j.inimigosEm(z.x, z.y, z.r, x.b1); for (let k = 0; k < L.length && !toque; k++) toque = tocavel(L[k]); }
      if (toque) detonarClone(j, x, z); continue;
    }
    if (T === 'marca') { if (fim) { z.vivo = false; cairMeteoro(j, x, z, m, f); } else if (f.persegue) deslizar(j, z, 260, 110 * f.persegue, dt); continue; } // N3
    const runa = DAS_RUNAS[T]; if (runa) { if (!f || !m) z.vivo = false; else runa(j, x, z, dt, m, f, fim); continue; }
    if (fim) { z.vivo = false; continue; }
    if (T === 'rastro') rastros++;
    z.tiqueT -= dt; const tique = z.tiqueT <= 0; if (tique) z.tiqueT = z.tique;
    if (T === 'tornado' || T === 'rastro') {
      if (T === 'tornado') z.ang += dt * 9; if (!tique) continue;
      const L = j.inimigosEm(z.x, z.y, z.r, x.b1);
      for (let k = 0; k < L.length; k++) { const e = L[k]; if (!tocavel(e)) continue; if (z.empurra) j.empurrar(e, e.x - z.x, e.y - z.y, z.empurra); if (T === 'rastro' && m && m.spec.sin.trilhaFogo) { ST.origem = f.origem; ST.dps = 5 + danoDe(j, m, f) * 0.25; j.aplicar(e, 'queima', 2, ST); } if (!m && z.origem?.lento) { ST.origem = z.origem; ST.f = LENTO_AMPULHETA; j.aplicar(e, 'lento', 0.6, ST); } j.ferir(e, z.dano, m ? f.origem : z.origem); }
      continue;
    }
    // Campos: teia e ampulheta.
    const g = cresce(f, z.t / z.dur); z.b -= dt; if (f.crescer) z.r = m.def.base.raio * areaDe(j, m, f) * (z.c || 1) * Math.sqrt(g);
    if (f.persegue) { deslizar(j, z, 320, 55 * f.persegue * f.velMult, dt); if (f.rastro && (z.a += dt) > 0.7) { z.a = 0; largarRastro(j, x, m, f, z.x, z.y, z.r * 0.6); } }
    const L = j.inimigosEm(z.x, z.y, z.r, x.b1), teia = T === 'teia';
    for (let k = 0; k < L.length; k++) {
      const e = L[k]; if (!tocavel(e)) continue;
      ST.origem = m ? f.origem : z.origem; ST.f = LENTO_AMPULHETA;
      if (teia) { if (!(e.teia > 0)) j.aplicar(e, 'preso', 0.4, ST); j.aplicar(e, 'teia', 0.25, ST); } else j.aplicar(e, 'lento', 0.3, ST);
      if (!tique) continue;
      if (m) golpear(j, e, z.dano * g, f, e.x - z.x, e.y - z.y, 0.4); else j.ferir(e, z.dano, z.origem);
      if (f.aoAcertar && z.b <= 0 && reagir(j, x, m, f, e)) z.b = 0.9;
    }
    if (!teia) { const Q = j.projInimigos; for (let k = 0; k < Q.n; k++) { const q = Q.itens[k]; if (q.vivo && dist2(q.x, q.y, z.x, z.y) < (z.r + q.r) * (z.r + q.r)) q.lentoF = Math.min(q.lentoF, LENTO_AMPULHETA); } }
  }
  x.rastros = rastros;
}

// --- Runas da rodada 2: coisas que elas põem no mundo -----------------------------------
// Espelho: copia o que o disparo acabou de criar, girado em torno do caçador. Golpes instantâneos são espelhados em aposImpacto.
const GIRO_COPIA = [Math.PI, Math.PI / 2, -Math.PI / 2], FORCA_COPIA = 0.7;
const DE_RUNA = new Set(['rastro', 'satelite', 'pocoRunico', 'mareRunica', 'cinza']);
function espelhar(j, x, m, f, px, py, nP, nZ, nN) {
  const q = j.jogador, P = j.projeteis, Z = j.zonas, N = x.novas, fP = P.n, fZ = Z.n, fN = N.n, longe = f.i > 0 && f.forma !== 'explosao' && f.forma !== 'pulso'; let fez = false;
  const ox = longe ? px : q.x, oy = longe ? py : q.y;
  for (let c = 0; c < f.copias; c++) {
    const g = GIRO_COPIA[c], co = Math.cos(g), se = Math.sin(g);
    if (P.n < TETO.projeteisParaReagir) for (let i = nP; i < fP; i++) {
      const o = P.itens[i], p = o.vivo && P.criar(); if (!p) continue; fez = true; const lista = p.acertados, rx = o.x - ox, ry = o.y - oy;
      for (const k in o) if (k !== 'acertados') p[k] = o[k]; p.acertados = lista; lista.length = 0; for (let k = 0; k < o.acertados.length; k++) lista.push(o.acertados[k]);
      p.id = j.novoId(); p.x = ox + rx * co - ry * se; p.y = oy + rx * se + ry * co; p.vx = o.vx * co - o.vy * se; p.vy = o.vx * se + o.vy * co; p.ang = o.ang + g; p.dano *= FORCA_COPIA;
    }
    for (let i = nZ; i < fZ; i++) {
      const o = Z.itens[i]; if (!o.vivo || DE_RUNA.has(o.tipo) || Z.n > 70) continue; if (o.tipo === 'clone' && x.clones >= TETO.clones) continue; const z = Z.criar(); if (!z) break; fez = true;
      for (const k in o) z[k] = o[k]; const rx = o.x - ox, ry = o.y - oy; if (o.tipo === 'clone') x.clones++;
      z.id = j.novoId(); z.x = limitar(ox + rx * co - ry * se, ARENA.x0, ARENA.x1); z.y = limitar(oy + rx * se + ry * co, ARENA.y0, ARENA.y1); z.ang = o.ang + g; z.dano *= FORCA_COPIA;
    }
    for (let i = nN; i < fN; i++) { // anéis nascem no caçador: a cópia abre ao lado, no sentido contrário ao inimigo mais próximo
      const o = N.itens[i], a = o.vivo && N.criar(); if (!a) continue; fez = true; const e = j.maisProximo(q.x, q.y, 400), ang = (e ? Math.atan2(e.y - q.y, e.x - q.x) : 0) + g;
      a.magia = m; a.fase = f.i; a.r = o.r * 0.85; a.t = o.t - 0.06; a.dur = o.dur; a.acertados.length = 0; a.eventos = 0; a.ef = null; a.fixa = true; a.x = (o.fixa ? o.x : q.x) + Math.cos(ang) * o.r * 0.9; a.y = (o.fixa ? o.y : q.y) + Math.sin(ang) * o.r * 0.9;
    }
  }
  f.semCopia = !fez;
}
// Orbitar: satélites em volta do caçador, da própria zona/invocação (arquétipos de chão) ou do ponto do evento.
const NO_CHAO = { zona: true, invocacao: true };
function soltarSatelites(j, x, m, f, px, py, nZ) {
  const Z = j.zonas; let dono = null, n = 0;
  if (f.i === 0 && !f.continua && NO_CHAO[m.def.arq]) for (let i = nZ; i < Z.n && !dono; i++) { const z = Z.itens[i]; if (z.vivo && !DE_RUNA.has(z.tipo)) dono = z; }
  for (let i = 0; i < Z.n; i++) { const z = Z.itens[i]; if (z.vivo && z.tipo === 'satelite' && z.magia === m && z.fase === f.i) { n++; z.t = Math.min(z.t, 0.5); if (dono) { z.alvo = dono.id; z.b = dono.r; } else if (f.i) { z.cx = px; z.cy = py; } } }
  for (; n < f.nSat && x.satelites < TETO.satelites; n++) {
    const z = zonaDe(j, x, m, f, 'satelite', dono ? dono.x : f.i ? px : j.jogador.x, dono ? dono.y : f.i ? py : j.jogador.y, 12 * Math.sqrt(areaDe(j, m, f)), f.i ? 1.4 : 3.2, 0, 0.45); if (!z) return;
    x.satelites++; z.cor = '#6BE0FF'; z.c = n; z.alvo = dono ? dono.id : f.i ? -1 : 0; z.b = dono ? dono.r : m.spec.sin.constelacao ? 84 : 58; z.cx = px; z.cy = py;
  }
}
function atualizarSatelite(j, x, z, dt, m, f, fim) {
  if (fim || !f.nSat) { z.vivo = false; return; }
  let cx = j.jogador.x, cy = j.jogador.y, R = z.b; const Z = j.zonas;
  if (z.alvo === -1) { cx = z.cx; cy = z.cy; R = 46; }
  else if (z.alvo) { let d = null; for (let i = 0; i < Z.n && !d; i++) if (Z.itens[i].vivo && Z.itens[i].id === z.alvo) d = Z.itens[i]; if (!d) { z.alvo = 0; z.b = 58; } else { cx = d.x; cy = d.y; R = limitar(d.r, 40, 130); } }
  const a = m.estado.giroSat = (m.estado.giroSat ?? 0) + (z.c === 0 ? dt * 3.4 * f.velMult : 0), ang = a + z.c * TAU / f.nSat; z.x = cx + Math.cos(ang) * R; z.y = cy + Math.sin(ang) * R; z.ang = ang;
  z.tiqueT -= dt; if (z.tiqueT > 0) return; const L = j.inimigosEm(z.x, z.y, z.r, x.b1); let n = 0;
  for (let i = 0; i < L.length && n < 4; i++) { const e = L[i]; if (!tocavel(e)) continue; n++; golpear(j, e, Math.max(DANO_MIN_EVENTO * j.escalaNivel(), danoDe(j, m, f)) * 0.4, f, e.x - cx, e.y - cy, 0.5); }
  if (n) { z.tiqueT = z.tique; somAcerto(j, x); }
}
// Gravidade: puxa todos para o centro; com Colapso, implode ao fechar.
function atualizarPoco(j, x, z, dt, m, f, fim) {
  const L = j.inimigosEm(z.x, z.y, z.r, x.b1);
  for (let i = 0; i < L.length; i++) { const e = L[i]; if (!tocavel(e)) continue; const dx = z.x - e.x, dy = z.y - e.y, d = Math.hypot(dx, dy); if (d > 10) j.empurrar(e, dx, dy, 1150 * dt); }
  if (!fim) return; z.vivo = false;
  if (m.spec.sin.colapso) { j.efeito('explosao', z.x, z.y, z.r * 0.8, 0.3, '#8F7BFF'); somExplosao(j, x); x.semMarca = true; golpearArea(j, x, m, f, z.x, z.y, z.r * 0.8, Math.max(DANO_MIN_EVENTO * j.escalaNivel(), danoDe(j, m, f)) * 0.9, 0); x.semMarca = false; }
}
// Maré: onda que corre para fora, arrasta quem toca e às vezes encanta.
function atualizarOnda(j, x, z, dt, m, f, fim) {
  if (fim) { z.vivo = false; return; } const c = Math.cos(z.ang), s = Math.sin(z.ang); z.x += c * 240 * dt; z.y += s * 240 * dt;
  const L = j.inimigosEm(z.x, z.y, z.r, x.b1); z.tiqueT -= dt; const tique = z.tiqueT <= 0; if (tique) z.tiqueT = z.tique;
  for (let i = 0; i < L.length; i++) {
    const e = L[i]; if (!tocavel(e)) continue; if (!e.chefe) { const k = Math.min(1, 1.4 / e.massa) * 200 * dt; e.x = limitar(e.x + c * k, ARENA.x0, ARENA.x1); e.y = limitar(e.y + s * k, ARENA.y0, ARENA.y1); }
    if (!tique) continue; ST.origem = f.origem; if (j.rng() < 0.05 * f.mare) { j.aplicar(e, 'encanto', 4, ST); j.efeito('encanto', e.x, e.y - e.r, 16, 0.6, '#4FD8E0'); } else j.ferir(e, z.dano, f.origem);
  }
}
// Cinzas: brasas que ferem inimigos e curam o caçador por perto.
function atualizarCinza(j, x, z, dt, m, f, fim) {
  if (fim) { z.vivo = false; return; } z.tiqueT -= dt; if (z.tiqueT > 0) return; z.tiqueT = z.tique;
  const L = j.inimigosEm(z.x, z.y, z.r, x.b1), p = j.jogador; for (let i = 0; i < L.length; i++) if (tocavel(L[i])) j.ferir(L[i], z.dano, f.origem);
  if (m.spec.sin.pira) { ST.origem = f.origem; ST.dps = 5 + danoDe(j, m, f) * 0.25; for (let i = 0; i < L.length; i++) if (tocavel(L[i])) j.aplicar(L[i], 'queima', 2, ST); }
  if (dist2(p.x, p.y, z.x, z.y) < 110 * 110) curarPorMorte(j, 0.35 * f.cinzas);
}
// Fim do quadro: resolve, com recargas, o que o último impacto de cada fase deve deixar no mundo.
function aposImpacto(j, x, m, dt) {
  const F = m.spec.fases, E = m.estado, sin = m.spec.sin, p = j.jogador;
  for (let i = 0; i < F.length; i++) {
    const f = F[i]; if (!f.adiado) continue;
    f.marcaT -= dt; f.evT -= dt; f.rasT -= dt; f.satT -= dt; f.pocoT -= dt; f.ondaT -= dt; f.garraT -= dt; f.voltaT -= dt; f.espT -= dt; f.geloT -= dt; f.sonoT -= dt; f.caosT -= dt; f.presoT -= dt; f.ilusaoT -= dt; f.colheT -= dt;
    if (f.continua) {
      if (f.sobrecarga) { f.sobreT += dt; const s = f.sobreT % 3 < 0.8; if (s && !f.sobre) j.efeito('sobrecarga', p.x, p.y, 34, 0.35, '#FFF27A'); f.sobre = s; f.sobreMult = 1 + f.sobrecarga; }
      if (f.vampirismo && (E.sangueT -= dt) <= 0) { E.sangueT = 1; E.forte = E.sangue; E.sangue = 0; }
      if (f.nSat && f.satT <= 0 && j.maisProximo(p.x, p.y, 400)) { f.satT = 1; soltarSatelites(j, x, m, f, p.x, p.y, 0); }
    }
    if (!f.hn) continue; f.hn = 0; const hx = f.hx, hy = f.hy, area = areaDe(j, m, f), base = Math.max(DANO_MIN_EVENTO * j.escalaNivel(), danoDe(j, m, f)), dir = Math.atan2(hy - p.y, hx - p.x);
    if (f.cores.length && f.marcaT <= 0) { // pista visual: faísca e selo na cor de cada runa, em rodízio
      f.marcaT = 0.14; const c = f.cores[f.corI++ % f.cores.length]; j.efeito('runa', hx, hy, 15, 0.3, c); for (let k = 0; k < 3; k++) { const a = f.corI * 1.3 + k * TAU / 3; j.particula(hx, hy, Math.cos(a) * 110, Math.sin(a) * 110, 0.35, c, 3); }
    }
    if (f.aoAcertar && f.evT <= 0) { const g = F[f.aoAcertar.fase]; if (g && j.projeteis.n <= TETO.projeteisParaReagir) lancar(j, x, m, g, hx, hy, f.hid); f.evT = 0.6; }
    if (f.rastro && f.rasT <= 0) largarRastro(j, x, m, f, hx, hy, 24 * area);
    if (f.gravidade && f.pocoT <= 0 && x.pocos < TETO.pocos) { f.pocoT = 0.8; const z = zonaDe(j, x, m, f, 'pocoRunico', hx, hy, (70 + 45 * f.gravidade) * Math.sqrt(area), 0.65, 0, 1); if (z) { z.cor = '#8F7BFF'; x.pocos++; } }
    if (f.mare && f.ondaT <= 0 && x.ondas < TETO.ondas) { f.ondaT = 0.9; const k = sin.ressaca ? 1.5 : 1, z = zonaDe(j, x, m, f, 'mareRunica', hx, hy, 44 * k * Math.sqrt(area), 0.7, base * 0.3 * f.mare * (sin.ressaca ? 2 : 1), 0.3); if (z) { z.ang = dir; z.cor = '#4FD8E0'; x.ondas++; } }
    if (f.reflexo && f.garraT <= 0) { f.garraT = 0.6; rebater(j, m, f, hx, hy, 95 * Math.sqrt(area)); golpeOposto(j, x, m, f, hx, hy, base * 0.42 * f.reflexo, 'garraReflexo', '#FFD97A'); }
    if (f.copias && f.semCopia && f.espT <= 0) { f.espT = 0.7 / f.copias; golpeOposto(j, x, m, f, hx, hy, base * FORCA_COPIA, 'raio', '#E3E9FF'); }
    if (f.retornar && f.hdir && f.voltaT <= 0 && j.projeteis.n < TETO.projeteisParaReagir) { f.voltaT = 0.6; const q = novoProjetil(j, m, f, 'retorno', hx, hy, dir + Math.PI, 520, 11 * Math.sqrt(area), 1.6); if (q) { q.cor = '#FFB98A'; q.volta = 1; q.perfura = 99; q.dano = base * 0.7 * forcaVolta(m, f); q.acertados.push(f.hid); } }
  }
}
// Golpe no inimigo mais próximo do ponto oposto ao impacto, em relação ao caçador.
function golpeOposto(j, x, m, f, hx, hy, dano, efeito, cor) {
  const p = j.jogador, ox = 2 * p.x - hx, oy = 2 * p.y - hy, e = j.maisProximo(ox, oy, 190), tx = e ? e.x : ox, ty = e ? e.y : oy;
  if (efeito === 'raio') j.efeito('raio', p.x, p.y, 4, 0.2, cor, tx, ty); else j.efeito(efeito, tx, ty, 30, 0.28, cor);
  if (e) { x.semMarca = true; golpear(j, e, dano, f, tx - p.x, ty - p.y, 0.7); x.semMarca = false; }
}
// Reflexo: projéteis inimigos perto do impacto viram projéteis do caçador.
function rebater(j, m, f, px, py, r) {
  const Q = j.projInimigos; let n = 0;
  for (let i = 0; i < Q.n && n < 6; i++) {
    const q = Q.itens[i]; if (!q.vivo || dist2(q.x, q.y, px, py) > (r + q.r) * (r + q.r)) continue; q.vivo = false; n++;
    const e = j.maisProximo(q.x, q.y, 420), a = e ? Math.atan2(e.y - q.y, e.x - q.x) : Math.atan2(-q.vy, -q.vx), p = novoProjetil(j, m, f, 'retorno', q.x, q.y, a, 460, 9, 1); if (p) { p.cor = '#FFD97A'; p.perfura = 0; }
  }
}

export function atualizarMagias(j, dt) {
  marcarVisiveis(j); const x = execucao(j); x.acertoT -= dt; x.explosaoT -= dt;
  x.cura = Math.min(CURA_TETO, x.cura + CURA_TETO * dt); // N3
  x.sangue = Math.min(2 * CURA_TETO, x.sangue + 2 * CURA_TETO * dt); // Vampirismo: metade, ou tudo com Banquete
  for (let i = 0; i < j.magias.length; i++) {
    const m = j.magias[i], forma = m.def.forma; m.estado.raioT -= dt;
    if (MANTER[forma]) { MANTER[forma](j, x, m, dt); if (ECO_GERAL.has(forma)) ecoContinuo(j, x, m, m.spec.fases[0], dt, m.spec.fases[0].hx || j.jogador.x, m.spec.fases[0].hy || j.jogador.y); }
    else if (pronta(j, m, dt) && lancar(j, x, m, m.spec.fases[0], j.jogador.x, j.jogador.y)) { m.cd = intervaloDe(j, m); j.som('disparo'); }
  }
  atualizarEcos(j, x, dt); // N3
  atualizarNovas(j, x, dt); atualizarExplosoes(j, x, dt); atualizarProjeteis(j, x, dt); atualizarZonas(j, x, dt);
  for (let i = 0; i < j.magias.length; i++) aposImpacto(j, x, j.magias[i], dt);
}

// --- Registro: módulos de magias (magias_novas.js, magias_deuses.js) acrescentam formas e zonas aqui ---------
// lancar(j,x,m,f,px,py,id) → true se saiu algo; manter(j,x,m,dt) para magias contínuas (substitui o disparo por intervalo).
export function registrarForma(nome, { lancar, manter }) { if (lancar) LANCAR[nome] = lancar; if (manter) { MANTER[nome] = manter; CONTINUAS.add(nome); ECO_GERAL.add(nome); } }
const ECO_GERAL = new Set(); // formas contínuas registradas: o eco é dado aqui, não pela forma
// atualizar(j,x,z,dt,m,f) a cada quadro para zonas desse tipo; z.t já foi somado. Quem registra decide quando z.vivo=false.
// guiada: true = a zona já resolve Perseguir sozinha (senão, quando parada, desliza devagar até o inimigo mais próximo).
const ZONAS_EXTRA = new Map(), GUIADAS = new Set();
export function registrarZona(tipo, atualizar, { guiada = false } = {}) { ZONAS_EXTRA.set(tipo, atualizar); if (guiada) GUIADAS.add(tipo); }
// atualizar(j,x,p,dt,m,f) antes do movimento comum: muda p.vx/p.vy à vontade; acerto, perfuração, rastro e fim seguem no laço comum.
// p.resta = meias-voltas grátis (Bumerangue); p.b = 1 depois da primeira.
const PROJ_EXTRA = new Map();
export function registrarProjetil(forma, atualizar) { PROJ_EXTRA.set(forma, atualizar); }
export { execucao, danoDe, areaDe, forcaArea, intervaloDe, tocavel, cresce, cresceLonge, golpear, golpearArea, largarRastro, novoProjetil, novoAnel, zonaDe, reagir, lancar, pronta, melhorAglomerado, somAcerto, somExplosao, contarPersistentes, deslizar };
