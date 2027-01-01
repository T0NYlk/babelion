// Chefes: máquina comum (anda → golpe avisado → cansaço) com três fases. Chefe novo = dados em CHEFES + roteiro em js/chefes/roteiros.js.
// Golpes em js/chefes/ataques.js; andar, obstáculos e dor em js/chefes/base.js; entrada em js/chefes/entrada.js. A morte é tratada por j.matar → j.chefeMorreu.
import { CHEFES } from './dados/inimigos.js';
import { ARENA, ANDARES_POR_CHEFE } from './config.js';
import { planoAndar } from './andares.js';
import { novoInimigo, iniciarInvestida, investir, golpeCirculo, saltar, voar } from './inimigos.js';
import { ROTEIROS } from './chefes/roteiros.js';
import { ATAQUES, INVESTIDAS, RAIO_SALTO, afastar } from './chefes/ataques.js';
import { ANDAR, corDe, mudar, mover, recuar, rumo, sentir, trombar, quebrarPerto, apagarAvisos, prepararObstaculos } from './chefes/base.js';
import { iniciarEntrada, encerrarEntrada, DUR_ENTRADA } from './chefes/entrada.js';
export { ROTEIROS, ATAQUES };
// 1.3: os chefes se mexem mais que os da rodada 2 e acertam menos; cada golpe pesa um pouco mais para a luta ter o mesmo perigo.
export const LIMIAR_FASE2 = 0.5, LIMIAR_FURIA = 0.3;
const SEQUENCIA = ['', 'ataques', 'meio', 'furia'], CANSACO = [0, 1, 0.9, 0.7], FOLEGO = [0, 0.9, 0.8, 0.55];

// CHEFES traz os números do andar 5; a vida cresce um pouco menos que a dos comuns, porque a luta também ganha padrões.
export function criarChefe(j, id, andar) {
  const def = CHEFES[id]; if (!def) return null; prepararObstaculos();
  const base = planoAndar(ANDARES_POR_CHEFE), p = planoAndar(andar), y = Math.max(ARENA.y0 + 190, Math.min(j.vista.y + j.vista.h * 0.33, j.jogador.y - 330)); // abaixo do HUD, para a entrada ser vista
  const e = novoInimigo(j, def, ARENA.w / 2, y, { vida: Math.pow(p.vidaMult / base.vidaMult, 0.85), vel: p.velMult / base.velMult, dano: p.danoMult / base.danoMult * 1.3 * (ROTEIROS[id].peso ?? 1) }, DUR_ENTRADA);
  if (!e) return null;
  e.chefe = true; e.forca = Math.max(1, Math.floor(andar / ANDARES_POR_CHEFE)); e.pontos = []; e.fase = 1; e.partes = 0; e.quebra = false; e.dor = e.dorX = e.dorY = 0; e.recuoT = 0; e.vidaAnt = e.vida;
  e.lado = j.rng() < 0.5 ? 1 : -1; e.ladoT = e.passaT = e.brasaT = e.estN2 = 0; j.chefe = e; j.som('chefe'); iniciarEntrada(j, e); e.estVisto = e.estado; e.estTVisto = e.estT;
  return e;
}

const pausar = (e, t = 0) => { e.altV = 0; mudar(e, 'pausa', Math.max(t, CANSACO[e.fase])); };
function trocarFase(j, e) {
  const q = e.vida / e.vidaMax, f = q <= LIMIAR_FURIA ? 3 : q <= LIMIAR_FASE2 ? 2 : 1;
  if (f > e.fase) { e.fase = f; e.partes = f - 1; e.quebra = true; if (f === 3) { e.fase2 = true; e.vel *= 1.2; j.avisar('furia', e.tipo); } else e.vel *= 1.06; }
  if (!e.quebra || e.estado === 'salto' || e.alt > 30 || e.ocuV > 0) return; // no ar ou escondido, termina primeiro: a queda já está marcada
  const cor = e.fase === 3 ? '#FF6B5E' : corDe(e); e.quebra = false; e.estN = 0; e.altV = 0; apagarAvisos(j, e); mudar(e, 'quebra', 0.8); e.contatoT = 1; e.dor = 1; const a = rumo(e) + Math.PI; e.dorX = Math.cos(a); e.dorY = Math.sin(a);
  j.efeito('nova', e.x, e.y, 190, 0.6, cor); j.explodirParticulas(e.x, e.y, cor, 26, 240); j.som('chefe'); j.tremor = Math.max(j.tremor, 0.6);
}

function agir(j, e, dt) {
  const visivel = j.jogador.invisivel <= 0;
  if (e.estado === 'investida') {
    if (e.ataque === 'rastejo' && (e.brasaT -= dt) <= 0) { e.brasaT = 0.11; j.zona('brasaInimiga', e.x, e.y, 34, e.fase2 ? 4.5 : 3.5, corDe(e), { dano: e.dano * 0.4 }); }
    const bateu = trombar(j, e, dt); if (bateu && e.tipo === 'minotauro') { j.tremor = Math.max(j.tremor, 0.5); e.altV = 0; pausar(e, 1.9); return; } // deu de cara na coluna: fica tonto
    if (!investir(j, e, dt)) return;
    if (!(e.repete-- > 0 && visivel && ATAQUES[e.ataque].emendar(j, e))) { e.altV = 0; pausar(e); }
    return;
  }
  if (e.estado === 'salto') {
    if (!voar(j, e, dt, 170)) return;
    golpeCirculo(j, e, e.x, e.y, RAIO_SALTO, e.dano, corDe(e)); quebrarPerto(j, e.x, e.y, e.r); afastar(j, e); if (j.fim) return; j.tremor = Math.max(j.tremor, 0.4);
    if (!(e.repete-- > 0 && visivel && saltar(j, e, e.alvoX, e.alvoY, RAIO_SALTO, 0.95))) pausar(e);
    return;
  }
  e.estT -= dt; trombar(j, e, dt);
  if (e.estado === 'anda') {
    ANDAR[ROTEIROS[e.tipo].andar](j, e, dt); if (e.estT > 0 || !visivel) return;
    const lista = ROTEIROS[e.tipo][SEQUENCIA[e.fase]]; e.ataque = lista[e.estN % lista.length]; e.altV = 0;
    if (ATAQUES[e.ataque].iniciar(j, e)) e.estN++; else { e.altV = 0; e.estT = 0.5; }
  } else if (e.estado === 'quebra') { mover(e, rumo(e) + Math.PI, 150 * Math.max(0, e.estT / e.estDur), dt); if (e.estT <= 0) mudar(e, 'anda', 0.5); }
  else if (e.estado === 'pausa') { recuar(e, dt); if (e.estT <= 0) mudar(e, 'anda', FOLEGO[e.fase]); }
  else if (e.estado !== 'mira' && ATAQUES[e.ataque].durante?.(j, e, dt)) return;
  else if (e.estT > 0) return;
  else if (e.estado === 'mira') iniciarInvestida(j, e);
  else if (!ATAQUES[e.ataque].concluir(j, e)) { if (e.vivo && !j.fim) pausar(e); } // true = emendou outra preparação
}
export function atualizarChefe(j, e, dt) {
  if (e.estado === 'entrada') encerrarEntrada(j, e);
  sentir(j, e, dt); trocarFase(j, e); agir(j, e, dt);
  if (e.estado !== e.estVisto || e.estT > e.estTVisto) e.estDur = Math.max(e.estT, 0.01); // estados abertos por js/inimigos.js também têm duração
  e.estVisto = e.estado; e.estTVisto = e.estT;
}
export { INVESTIDAS };
