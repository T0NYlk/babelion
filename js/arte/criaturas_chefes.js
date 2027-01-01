// Os 12 chefes: o desenho articulado vive em chefes_a/b/c.js (motor em chefes_rig.js). Aqui ficam os pontos de entrada usados pelo resto do jogo.
import './chefes_a.js';
import './chefes_b.js';
import './chefes_c.js';
import { DEFS, desenharParado } from './chefes_rig.js';
import { criarTela } from './formas.js';
import { TAU } from '../util.js';
export { DEFS, desenharChefe, prepararChefe, topoChefe } from './chefes_rig.js';

// Carimbo parado, no formato das demais criaturas: serve a js/arte/inimigos.js (obter) e ao códex antigo.
export const CHEFES_ARTE = {};
for (const id in DEFS) { const d = DEFS[id]; CHEFES_ARTE[id] = { u: 1, caixa: d.cx._ || [-170, -190, 170, 90], chao: d.chao, somb: d.somb, rim: d.rim, ritmo: 4, d: (p, a, o) => desenharParado(p.g, id, p.traco, o?.fase2) }; }

// Chefe parado e inteiro, centralizado no quadrado 0..tam de g. oculto = silhueta lisa.
export function retratoChefe(g, id, tam, oculto = false) {
  const d = DEFS[id]; if (!d) return; const [x0, y0, x1, y1] = CHEFES_ARTE[id].caixa, m = 7, k = tam / Math.max(x1 - x0 + m * 2, y1 - y0 + m * 2), T = g.getTransform(), e = Math.max(1, Math.hypot(T.a, T.b)), L = Math.ceil(tam * e);
  const c = criarTela(L, L), q = c.getContext('2d'); q.setTransform(k * e, 0, 0, k * e, L / 2 - (x0 + x1) / 2 * k * e, L / 2 - (y0 + y1) / 2 * k * e); desenharParado(q, id, 2.5);
  const s = criarTela(L, L), h = s.getContext('2d'); h.drawImage(c, 0, 0); h.globalCompositeOperation = 'source-in'; h.fillStyle = oculto ? '#3A3070' : d.rim; h.fillRect(0, 0, L, L);
  if (oculto) { g.drawImage(s, 0, 0, tam, tam); return; } const r = Math.min(3, 2.4 * k); for (let i = 0; i < 16; i++) g.drawImage(s, Math.cos(i * TAU / 16) * r, Math.sin(i * TAU / 16) * r, tam, tam); g.drawImage(c, 0, 0, tam, tam);
}

// Cabeça arremessada pelo Dullahan (projétil), girando na altura em que voa. Usa o mesmo carimbo do chefe.
export function desenharCabecaDullahan(g, x, y, t, r = 16) { const d = DEFS.dullahan, p = d.partes.cabeca, c = p.cor[0] || p.cor[3]; if (!c) return; const k = r / 27, a = p.aro[0] || p.aro[3]; g.save(); g.translate(x, y); g.rotate(t * 11); g.scale(k, k); g.drawImage(a, p.x, p.y + 12, p.w, p.h); g.drawImage(c, p.x, p.y + 12, p.w, p.h); g.restore(); }
