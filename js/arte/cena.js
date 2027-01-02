// Cena do chefe, em coordenadas de tela: entrada (faixas de cinema, nome e título) e vitória (explosão na cor da área).
// Tudo sai do tempo da cena e de um índice: não guarda estado nem aloca por quadro.
import { TAU, limitar } from '../util.js';
import { halo } from './chefes_rig.js';
import { criarTela } from './formas.js';

const SERIFA = 'Palatino,"Palatino Linotype","Noto Serif",Georgia,serif', FUNDO = '#0B0820';
const suave = (v) => { v = limitar(v, 0, 1); return v * v * (3 - 2 * v); }, salto = (v) => { v = limitar(v, 0, 1) - 1; return 1 + 2.4 * v * v * v + 1.4 * v * v; };

// Maior corpo (px) em que o texto cabe na largura; guarda o último, porque o nome não muda durante a cena.
let chave = '', corpo = 0;
function caber(g, txt, max, larg) { const k = txt + max + larg; if (k === chave) return corpo; g.font = `700 ${max}px ${SERIFA}`; const w = g.measureText(txt).width; chave = k; return (corpo = Math.floor(max * Math.min(1, larg / w))); }
function letreiro(g, txt, x, y, fonte, cor, traco) { g.font = fonte; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.strokeStyle = FUNDO; g.lineWidth = traco; g.strokeText(txt, x, y); g.fillStyle = cor; g.fillText(txt, x, y); }
function friso(g, x, y, l, u, cor) { // filete com losango no meio, que abre do centro para as pontas
  g.strokeStyle = FUNDO; g.lineWidth = 5 * u; for (let i = 0; i < 2; i++) { g.beginPath(); g.moveTo(x - l, y); g.lineTo(x - 11 * u, y); g.moveTo(x + 11 * u, y); g.lineTo(x + l, y); g.stroke(); g.strokeStyle = cor; g.lineWidth = 1.8 * u; }
  g.fillStyle = cor; g.beginPath(); for (const d of LOS) { g.moveTo(x + d[0] * u, y - d[1] * u); g.lineTo(x + (d[0] + d[1]) * u, y); g.lineTo(x + d[0] * u, y + d[1] * u); g.lineTo(x + (d[0] - d[1]) * u, y); } g.fill();
}
const LOS = [[0, 6], [-15, 2.6], [15, 2.6]];

export function desenharCena(g, j, W, H, dpr = 1, reduzido = false) {
  const c = j.cena; if (!c) return; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); const u = Math.min(dpr * 1.15, W / 340, H / 520);
  if (c.tipo === 'entrada') entrada(g, j, c, W, H, u, reduzido); else if (c.tipo === 'vitoria') vitoria(g, j, c, W, H, u, reduzido); g.restore(); g.globalAlpha = 1;
}
// Penumbra com um claro no lugar do chefe: a presença vem da luz e da sombra, não do tamanho dele. Um carimbo só, esticado.
let penumbra = null;
function escurecer(g, j, W, H, alfa) {
  if (!penumbra) { penumbra = criarTela(128, 128); const q = penumbra.getContext('2d'), r = q.createRadialGradient(64, 64, 8, 64, 64, 64); r.addColorStop(0, 'rgba(5,3,15,0)'); r.addColorStop(0.42, 'rgba(5,3,15,.12)'); r.addColorStop(1, 'rgba(5,3,15,1)'); q.fillStyle = r; q.fillRect(0, 0, 128, 128); }
  const e = j.chefe, v = j.vista; if (!e || !v?.w || alfa < 0.02) return; const k = W / v.w, x = ((e.x1 ?? e.x) - v.x) * k, y = ((e.y1 ?? e.y) - v.y) * k, r = Math.hypot(Math.max(x, W - x), Math.max(y, H - y)); g.globalAlpha = alfa; g.drawImage(penumbra, x - r, y - r, r * 2, r * 2); g.globalAlpha = 1;
}
function entrada(g, j, c, W, H, u, reduzido) {
  escurecer(g, j, W, H, 0.62 * Math.min(suave(c.t / 0.35), suave((c.dur - c.t) / 0.5)));
  const t = c.t, fim = c.dur - t, k = Math.min(suave(t / 0.3), suave(fim / 0.3)), cor = j.andar?.area?.cores?.brilho || '#E8B84B', hs = H * 0.075, hi = H * 0.08, ds = reduzido ? 0 : (1 - k) * hs, di = reduzido ? 0 : (1 - k) * hi;
  g.globalAlpha = reduzido ? k : 1; g.fillStyle = '#05030F'; g.fillRect(0, -ds, W, hs); g.fillRect(0, H - hi + di, W, hi); g.fillStyle = cor; g.fillRect(0, hs - ds - 2 * u, W, 2 * u);
  // véu sob o letreiro: texto legível em qualquer piso, sem tapar o chefe (que fica acima)
  const y = H - hi - 54 * u; for (let i = 0; i < 8; i++) { g.globalAlpha = k * 0.11; g.fillStyle = '#05030F'; g.fillRect(0, y - (70 - i * 9) * u, W, H - hi + di - y + (70 - i * 9) * u); } g.globalAlpha = reduzido ? k : 1; g.fillStyle = cor; g.fillRect(0, H - hi + di, W, 2 * u);
  const a = Math.min(suave((t - 0.2) / 0.3), suave(fim / 0.25)), q = reduzido ? 0 : 1, f = caber(g, c.nome || '', Math.round(40 * u), W * 0.88), e = q ? salto((t - 0.18) / 0.4) : 1;
  g.globalAlpha = a; g.save(); g.translate(W / 2, y); const s = 1 + q * (1 - Math.min(1.05, e)) * 0.5; g.scale(s, s); letreiro(g, c.nome || '', 0, 0, `700 ${f}px ${SERIFA}`, '#FFF3D6', 7 * u); g.restore();
  friso(g, W / 2, y + 17 * u, W * 0.36 * (q ? suave((t - 0.3) / 0.45) : 1) + 12 * u, u, cor); g.globalAlpha = Math.min(suave((t - 0.45) / 0.3), suave(fim / 0.25));
  letreiro(g, c.titulo || '', W / 2, y + 42 * u, `italic 600 ${Math.round(19 * u)}px ${SERIFA}`, cor, 5 * u);
}
const N = 84;
function vitoria(g, j, c, W, H, u, reduzido) {
  const t = c.t, v = j.vista, e = v?.w ? W / v.w : 1, x = limitar(v ? (c.x - v.x) * e : W / 2, W * 0.1, W * 0.9), y = limitar(v ? (c.y - v.y) * e : H * 0.4, H * 0.16, H * 0.72), cor = c.cor || '#E8B84B', fim = suave((c.dur - t) / 0.45), D = Math.hypot(W, H);
  const luz = Math.min(1, t / 0.12) * Math.max(0.35, 1 - t * 0.5) * fim, r = D * 0.42 * Math.min(1, 0.3 + t * 1.4); g.globalAlpha = luz * (reduzido ? 0.35 : 0.55); g.drawImage(halo(cor), x - r, y - r, r * 2, r * 2);
  if (!reduzido) {
    g.fillStyle = cor; for (let m = 0; m < 2; m++) { const n = m ? 7 : 11, L = D * (m ? 0.5 : 0.62) * suave(t / 0.5); g.globalAlpha = fim * (m ? 0.3 : 0.2) * Math.max(0.4, 1 - t * 0.35); g.fillStyle = m ? '#FFF3D6' : cor; g.beginPath(); for (let i = 0; i < n; i++) { const a = i * TAU / n + t * (m ? -0.28 : 0.2) + i * i * 0.13, w = 0.05 + 0.035 * (i % 3); g.moveTo(x, y); g.lineTo(x + Math.cos(a - w) * L * 0.72, y + Math.sin(a - w) * L * 0.72); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.lineTo(x + Math.cos(a + w) * L * 0.72, y + Math.sin(a + w) * L * 0.72); } g.closePath(); g.fill(); }
    for (let i = 0; i < 2; i++) { const q = limitar((t - i * 0.16) / 0.8, 0, 1); if (q > 0 && q < 1) { g.globalAlpha = (1 - q) * 0.9; g.strokeStyle = i ? '#FFF3D6' : cor; g.lineWidth = (1 - q) * 16 * u + 1; g.beginPath(); g.arc(x, y, suave(q) * D * 0.42, 0, TAU); g.stroke(); } }
  }
  // estilhaços: posição exata em função do tempo, com freio do ar e um pouco de queda
  const n = reduzido ? 18 : N; for (let m = 0; m < 3; m++) { g.fillStyle = m === 0 ? cor : m === 1 ? '#FFE3A0' : '#FFFFFF'; g.globalAlpha = fim * limitar(2.2 - t * 0.95, 0, 1); g.beginPath(); for (let i = m; i < n; i += 3) { const a = i * 2.39996, f = 0.3 + ((i * i * 0.1373 + i * 0.371) % 1) * 1.05, d = f * 300 * u * (1 - Math.exp(-t * 3.2)), X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d * 0.9 + 46 * u * t * t * (0.5 + f), s = (3 + (i % 5) * 1.5) * u * Math.max(0.25, 1 - t * 0.32), b = t * (3 + i % 4) + i, C = Math.cos(b) * s, S = Math.sin(b) * s; g.moveTo(X + C * 1.7, Y + S * 1.7); g.lineTo(X - S, Y + C); g.lineTo(X - C * 1.7, Y - S * 1.7); g.lineTo(X + S, Y - C); g.closePath(); } g.fill(); }
  const a = Math.min(suave((t - 0.3) / 0.25), fim), yt = H * 0.32, q = reduzido ? 1 : salto((t - 0.3) / 0.4); if (a <= 0) return; g.globalAlpha = a; g.save(); g.translate(W / 2, yt); const s = 1 + (1 - Math.min(1.05, q)) * 0.6; g.scale(s, s); letreiro(g, 'Chefe derrotado', 0, 0, `700 ${caber(g, 'Chefe derrotado', Math.round(36 * u), W * 0.86)}px ${SERIFA}`, '#FFE3A0', 7 * u); g.restore(); friso(g, W / 2, yt + 17 * u, W * 0.3 * (reduzido ? 1 : suave((t - 0.35) / 0.4)) + 12 * u, u, cor);
}
