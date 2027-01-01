// Entrada cinematográfica: ~2 s em que o chefe chega do seu jeito, intocável e inofensivo (e.nasce > 0).
// O laço das criaturas pula quem está nascendo; por isso a pose acompanha j.cena.t, que js/jogo.js soma a cada quadro.
import { ARENA } from '../config.js';
import { limitar } from '../util.js';
import { ROTEIROS } from './roteiros.js';
import { corDe, mudar } from './base.js';

export const DUR_ENTRADA = 2;
const macio = (k) => 1 - (1 - k) ** 3;
// pose(e, k, lado): k 0..1. `toque` = instante em que ele bate no chão.
const ENTRADAS = {
  cai: { toque: 0.55, pose(e, k) { const q = Math.min(1, k / 0.55); e.alt = (1 - q * q) * 620; } },
  pousa: { toque: 0.7, pose(e, k) { const q = macio(Math.min(1, k / 0.7)); e.alt = (1 - q) * 300; e.x = e.x1 + e.lado * 260 * (1 - q); } },
  emerge: { toque: 0.5, pose(e, k) { e.oculto = 1 - limitar((k - 0.42) / 0.25, 0, 1); } },
  corre: { toque: 0.72, pose(e, k) { const q = Math.min(1, k / 0.72); e.x = e.x1 + e.lado * (ARENA.w / 2 + 120) * (1 - macio(q)); e.y = e.y1 + Math.sin(q * 9) * 14 * (1 - q); e.olhar = -e.lado; } },
};
function posar(j, e, t) {
  const E = ENTRADAS[ROTEIROS[e.tipo].entrada], k = limitar(t / DUR_ENTRADA, 0, 1); e.estT = Math.max(0, DUR_ENTRADA - t); E.pose(e, k);
  if (k >= E.toque && !e.entrou) { e.entrou = true; j.tremor = Math.max(j.tremor, 0.55); j.efeito('nova', e.x, e.y, 170, 0.6, corDe(e)); j.explodirParticulas(e.x, e.y + e.r * 0.6, corDe(e), 22, 210); j.som('explosao'); }
  else if (!e.entrou && j.rng() < 0.4) j.particula(e.x + j.rng.entre(-e.r, e.r), e.y + e.r * 0.5, 0, -50, 0.5, corDe(e), 5, 120);
}
export function iniciarEntrada(j, e) {
  e.x1 = e.x; e.y1 = e.y; e.entrou = false; mudar(e, 'entrada', DUR_ENTRADA); let t = 0;
  const cena = { tipo: 'entrada', id: e.tipo, nome: e.def.nome, titulo: e.def.titulo, dur: DUR_ENTRADA, get t() { return t; }, set t(v) { t = v; if (e.vivo && e.estado === 'entrada' && j.chefe === e) posar(j, e, v); else if (j.cena === cena) j.cena = null; } };
  j.cena = cena; if (j.andar.gotaT !== undefined) j.andar.gotaT = -DUR_ENTRADA; // a escolta espera a apresentação
  posar(j, e, 0);
}
// Primeira vez que o chefe pensa: a apresentação acabou (ou um teste zerou e.nasce no meio dela).
export function encerrarEntrada(j, e) { e.x = e.x1; e.y = e.y1; e.alt = e.altV = e.oculto = e.ocuV = 0; e.contatoT = 0.8; if (j.cena?.tipo === 'entrada') j.cena = null; mudar(e, 'anda', 0.7); }
