// Peças comuns dos chefes: estados, movimento, obstáculos e reação a dano.
import { ARENA } from '../config.js';
import { limitar } from '../util.js';
import { AREAS, ORDEM_AREAS } from '../dados/areas.js';
import { intensificarPerigo } from '../perigos.js';
import { registrarZona } from '../magias.js';
import { ROTEIROS } from './roteiros.js';

export const corDe = (e) => ROTEIROS[e.tipo].cor;
export const rumo = (e) => Math.atan2(e.alvoY - e.y, e.alvoX - e.x);
export const distancia = (e) => Math.hypot(e.alvoX - e.x, e.alvoY - e.y);
export function mudar(e, estado, t) { e.estado = estado; e.estT = e.estDur = t; e.vx = e.vy = 0; return true; }
// Repetições: crescem devagar com a aparição e ganham uma na fúria.
export const vezes = (e, base, max) => Math.min(max, base + (e.forca >> 1)) + (e.fase2 ? 1 : 0);
export function apagarAvisos(j, e) { const T = j.telegraphs; for (let i = 0; i < T.n; i++) if (T.itens[i].dono === e.id) T.itens[i].vivo = false; }
// Distância até a borda da tela: quem corre para fora dela desiste no meio.
export function ateTela(j, e, a) {
  const v = j.vista, c = Math.cos(a), s = Math.sin(a), dx = c > 1e-6 ? (v.x + v.w - e.x) / c : c < -1e-6 ? (v.x - e.x) / c : Infinity, dy = s > 1e-6 ? (v.y + v.h - e.y) / s : s < -1e-6 ? (v.y - e.y) / s : Infinity;
  return Math.max(0, Math.min(dx, dy));
}
export const despertarPerigo = (j) => intensificarPerigo(j, 2, 7); // o perigo da área vem já e mais seguido, sempre com o aviso dele

// --- Movimento ---------------------------------------------------------------------
const MAX_PASSO = 172; // andando, o caçador sempre consegue abrir distância
export function mover(e, ang, vel, dt) { vel = Math.min(vel, MAX_PASSO); const k = Math.min(1, dt * 7); e.vx += (Math.cos(ang) * vel - e.vx) * k; e.vy += (Math.sin(ang) * vel - e.vy) * k; e.ang = ang; }
// Gira em volta do alvo à distância `raio`; encostou na parede, troca de lado.
export function orbitar(e, raio, vel, dt) {
  const a = rumo(e), r = limitar((distancia(e) - raio) / 90, -1.4, 1.4), m = 30; let x = Math.cos(a) * r - Math.sin(a) * e.lado, y = Math.sin(a) * r + Math.cos(a) * e.lado;
  const px = e.x < ARENA.x0 + e.r + m ? 1 : e.x > ARENA.x1 - e.r - m ? -1 : 0, py = e.y < ARENA.y0 + e.r + m ? 1 : e.y > ARENA.y1 - e.r - m ? -1 : 0;
  if ((px || py) && e.ladoT <= 0 && x * px + y * py < 0) { e.lado = -e.lado; e.ladoT = 1.2; } e.ladoT -= dt; x += px * 1.2; y += py * 1.2;
  mover(e, Math.atan2(y, x), vel, dt);
}
const pulso = (e, freq) => Math.sin(e.t * freq) > 0;
// Em cima da presa ele passa por ela e abre espaço: parado ali viraria estátua.
function cacar(e, ang, vel, dt) { if (distancia(e) < e.r + 12) e.passaT = 0.7; if (e.passaT > 0) { e.passaT -= dt; orbitar(e, 150, vel, dt); } else mover(e, ang, vel, dt); }
// Rodeia por `tr` s e então corta pelo meio, atrás do caçador, até fechar o ciclo `tt`.
function ronda(e, raio, v, corte, tr, tt, dt) { if (e.t % tt < tr) orbitar(e, raio, e.vel * v, dt); else cacar(e, rumo(e), e.vel * corte, dt); }
export const ANDAR = {
  marcha: (j, e, dt) => cacar(e, rumo(e), e.vel * 1.6, dt),
  bicho: (j, e, dt) => ronda(e, 165, 1.5, 1.9, 1.5, 3, dt),
  arranco: (j, e, dt) => cacar(e, rumo(e), e.vel * (pulso(e, 4.2) ? 2 : 0.45), dt),
  tranco: (j, e, dt) => cacar(e, rumo(e) + Math.sin(e.t * 1.3) * 0.35, e.vel * (pulso(e, 2.6) ? 1.75 : 0.5), dt),
  casco: (j, e, dt) => cacar(e, rumo(e), e.vel * (1 + 0.7 * Math.abs(Math.sin(e.t * 3))), dt),
  orbita: (j, e, dt) => ronda(e, 165, 1.6, 2, 1.7, 2.8, dt),
  trote: (j, e, dt) => ronda(e, 180, 1.9, 2.1, 1.7, 3, dt),
  desliza: (j, e, dt) => ronda(e, 170 + Math.sin(e.t * 2.2) * 45, 1.5, 1.9, 1.7, 3, dt),
  serpente: (j, e, dt) => cacar(e, rumo(e) + Math.sin(e.t * 2.6) * 1.15, e.vel * 1.5, dt),
  ziguezague: (j, e, dt) => cacar(e, rumo(e) + (pulso(e, 3.4) ? 0.85 : -0.85), e.vel * (Math.sin(e.t * 6.8) > -0.4 ? 1.85 : 0.5), dt),
  pulinhos(j, e, dt) { const k = e.t % 0.62 / 0.44; cacar(e, rumo(e), k < 1 ? e.vel * 2 : e.vel * 0.3, dt); e.altV = k < 1 ? Math.sin(k * Math.PI) * 14 : 0; }, // perto do chão: o corpo ainda fere, e dá para ver
};
export function andarLento(j, e, dt, f) { const v = e.vel; e.vel *= f; ANDAR[ROTEIROS[e.tipo].andar](j, e, dt); e.vel = v; }
// Cansado: abre distância devagar e de lado, sem nunca fincar o pé.
export const recuar = (e, dt) => orbitar(e, 180, e.vel * 0.75, dt);

// --- Obstáculos ----------------------------------------------------------------------
// Zona `obstaculo`: sobe em AVISO_OBSTACULO s (z.a 0..1) e então barra o passo do caçador e os projéteis dos inimigos. O dash atravessa.
export const AVISO_OBSTACULO = 1, MAX_OBSTACULOS = 10;
const variantes = {}; let registrada = false;
export function prepararObstaculos() { // na primeira criação, não na carga: js/magias.js importa este módulo de volta
  if (registrada) return; registrada = true; registrarZona('obstaculo', atualizarObstaculo); ORDEM_AREAS.forEach((id, i) => { variantes[AREAS[id].chefe] = i; });
}
export function criarObstaculo(j, e, x, y, r, { pronto = false, dur = 14, colado = false } = {}) {
  const p = j.jogador, Z = j.zonas, m = r + 40; if (x < ARENA.x0 + m || x > ARENA.x1 - m || y < ARENA.y0 + m || y > ARENA.y1 - m) return null; // junto da parede sempre sobra passagem
  if (Math.hypot(x - p.x, y - p.y) < r + 34) return null; let n = 0, velho = null;
  for (let i = 0; i < Z.n; i++) { const z = Z.itens[i]; if (!z.vivo || z.tipo !== 'obstaculo') continue; n++; if (!velho || z.t > velho.t) velho = z; if (Math.hypot(z.x - x, z.y - y) < z.r + r + (colado ? -8 : 40)) return null; }
  if (n >= MAX_OBSTACULOS) quebrarObstaculo(j, velho);
  const z = j.zona('obstaculo', x, y, r, dur, corDe(e)); if (!z) return null; z.b = variantes[e.tipo] ?? 0; z.ang = 0; if (pronto) { z.t = AVISO_OBSTACULO; z.a = 1; } return z;
}
export function quebrarObstaculo(j, z) { z.vivo = false; j.efeito('explosao', z.x, z.y, z.r * 1.3, 0.3, z.cor); j.explodirParticulas(z.x, z.y, z.cor, 12, 190); j.som('explosao'); }
function atualizarObstaculo(j, _x, z, dt) {
  if (!j.chefe && z.dur - z.t > 0.4) z.dur = z.t + 0.4;
  if (z.t >= z.dur) { z.vivo = false; return; }
  z.a = Math.min(1, z.t / AVISO_OBSTACULO); if (z.a < 1 || z.dur - z.t < 0.3) return;
  const p = j.jogador, R = z.r + p.r * 0.6, dx = p.x - z.x, dy = p.y - z.y, d = Math.hypot(dx, dy);
  if (d < R && p.dashT <= 0) { const k = Math.min(R - d, 420 * dt), c = d > 0.5 ? dx / d : 0, s = d > 0.5 ? dy / d : 1; p.x = limitar(p.x + c * k, ARENA.x0 + p.r, ARENA.x1 - p.r); p.y = limitar(p.y + s * k, ARENA.y0 + p.r, ARENA.y1 - p.r); }
  const Q = j.projInimigos; for (let i = 0; i < Q.n; i++) { const q = Q.itens[i]; if (q.vivo && !(q.bomba > 0) && Math.hypot(q.x - z.x, q.y - z.y) < z.r) { q.vivo = false; j.efeito('impacto', q.x, q.y, 12, 0.2, q.cor); } }
}
const ARROMBA = new Set(['investida', 'gira']);
// Chefe contra obstáculo: investindo, arrebenta; andando, contorna, e abre caminho na marra se ficar preso. true = arrebentou numa investida.
export function trombar(j, e, dt) {
  if (e.alt > 18 || e.oculto > 0.5) return false; const Z = j.zonas, forca = ARROMBA.has(e.estado), passo = e.estado === 'anda' || e.estado === 'pausa'; let bateu = false; if (!forca && !passo) return false;
  for (let i = 0; i < Z.n; i++) {
    const z = Z.itens[i]; if (!z.vivo || z.tipo !== 'obstaculo' || z.a < 1) continue; const dx = e.x - z.x, dy = e.y - z.y, d = Math.hypot(dx, dy) || 1, R = z.r + e.r * 0.75; if (d > R) continue;
    if (forca || (z.c += dt) > 0.5) { quebrarObstaculo(j, z); bateu ||= forca; continue; }
    const k = Math.min(R - d, 200 * dt); e.x += dx / d * k; e.y += dy / d * k;
  }
  return bateu;
}
export function quebrarPerto(j, x, y, r) { const Z = j.zonas; for (let i = 0; i < Z.n; i++) { const z = Z.itens[i]; if (z.vivo && z.tipo === 'obstaculo' && z.a >= 1 && Math.hypot(z.x - x, z.y - y) < z.r + r) quebrarObstaculo(j, z); } }

// --- Dor --------------------------------------------------------------------------------
// e.dor é só para o desenho; o empurrão real existe apenas andando ou cansado, e no máximo um a cada 0,9 s: nunca trava o golpe.
export function sentir(j, e, dt) {
  const perda = (e.vidaAnt - e.vida) / e.vidaMax; e.vidaAnt = e.vida; e.dor = Math.max(0, e.dor - dt * 3); e.recuoT -= dt; if (perda <= 0) return;
  e.dor = Math.min(1, e.dor + perda * 18); if (perda < 0.012 || e.recuoT > 0) return;
  const p = j.jogador, a = Math.atan2(e.y - p.y, e.x - p.x); e.dor = 1; e.recuoT = 0.9; e.dorX = Math.cos(a); e.dorY = Math.sin(a); if (e.estado === 'anda' || e.estado === 'pausa') { e.empX += e.dorX * 90; e.empY += e.dorY * 90; }
}
