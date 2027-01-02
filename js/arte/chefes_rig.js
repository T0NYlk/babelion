// Bonecos articulados dos chefes. Cada parte é pintada uma vez (pincel das criaturas) e vira carimbo; por quadro a pose só compõe carimbos com
// transformações, mais as peças moles (caudas, pescoços, chamas) traçadas ao vivo. Nada aqui altera o inimigo nem aloca por quadro.
// Pés: cada um fica preso a um ponto do chão do mundo (c.pes) e só se solta para o passo seguinte; a cadência vem da distância andada.
// A pose roda duas vezes: modo 0 pinta o aro claro de todas as peças, modo 1 pinta as peças por cima. Por isso ela não pode guardar estado: tudo vem do contexto `c`.
import { TAU, limitar } from '../util.js';
import { Pincel, TINTA } from './criaturas_base.js';
import { criarTela } from './formas.js';
import { CAIXAS } from './chefes_caixas.js';

const ARO = 2.3, TRACO = 2.5, MAX = 260, PASSOS = 6, ESTREITO = 0.8;
export const DEFS = {}; // id → { chao, somb, rim, rimF, passada, pes, apoios, po, enterra, pose(R,c), emite(c,dt,P), partes }
// pes: [x, y, fase 0..1, altura do passo, raio da sombra, fase na corrida]; apoios: [x, raio] de quem se arrasta; po: cor da poeira da pisada
// mat(g, nome, x0, y0, x1, y1, f): material do chefe, pintado uma vez por cima de cada parte já pronta e recortado nela.
// Ganchos opcionais: caixas { parte: [x0,y0,x1,y1] } completa ou corrige js/arte/chefes_caixas.js; aura: cor do anel no chão (padrão: rim);
// ajusta(c, e): última palavra sobre c.alt e c.oculto (só o desenho) antes da pose.
// tona: quanto do lombo continua à vista enquanto ele nada sob o chão (só com enterra).
// ESCALA: o desenho fica com 2,5 a 3 caçadores de altura. Só o desenho: e.r (toque e acerto) não muda.
const ESCALA = { sasabonsamAnciao: 0.66, oniRei: 0.6, cipactli: 0.72, filhoteFenrir: 0.74, boitata: 0.72, minotauro: 0.6, ammit: 0.74, nagaRei: 0.64, lamassuAnciao: 0.6, dullahan: 0.6, mooRei: 0.74, casaBabaYaga: 0.5 };
export function registrar(defs) { for (const id in defs) { const d = DEFS[id] = defs[id]; d.id = id; d.r /= ESCALA[id] || 1; d.cx = { ...CAIXAS[id], ...d.caixas }; for (const n in d.partes) { const p = d.partes[n]; d.partes[n] = typeof p === 'function' ? { d: p, v: '' } : { d: p[1], v: p[0] }; const q = d.partes[n]; q.nome = n; q.miolo = MIOLO.has(n); q.f = q.v.includes('f'); q.q = q.v.includes('q'); q.cor = []; q.aro = []; q.luz = []; q.cx = d.cx[n] || [-170, -170, 170, 170]; } } }

const MIOLO = new Set(['goela', 'boca', 'olho', 'janela', 'folha', 'cilio', 'porta', 'dentesC', 'dentesB', 'perna']); // sempre dentro da silhueta: o aro delas nunca aparece
const PX = new Float32Array(40), PY = new Float32Array(40), CX = new Float32Array(MAX), CY = new Float32Array(MAX), NX = new Float32Array(MAX), NY = new Float32Array(MAX), HW = new Float32Array(MAX);

class Rig {
  constructor() { this.g = null; this.modo = 1; this.esc = 1.5; this.def = null; this.o = { f: 0, q: 0 }; this.vetor = null; this.np = 0; this.n = 0; this.corAro = '#fff'; this.claro = 0; this.est = 1; this.pang = 0; this.mx = this.my = this.mr = this.ml = 0; this.msx = this.msy = 1; this.a1 = this.a2 = this.kx = this.ky = this.ex = this.ey = this.px = this.py = 0; this.fila = []; }
  montar(p, f, q, aosPoucos = false) { // devolve o índice de cor; pinta carimbo e aro se ainda não existem
    const ic = (p.f && f ? 3 : 0) + (p.q ? q : 0), ia = (f ? 3 : 0) + (p.q ? q : 0); if (p.aro[ia] && p.cor[ic]) return ic;
    const k = Math.min(3.2, this.esc * 1.08), m = ARO + TRACO + 1, [x0, y0, x1, y1] = p.cx, W = x1 - x0 + m * 2, H = y1 - y0 + m * 2;
    p.x = x0 - m; p.y = y0 - m; p.w = W; p.h = H;
    if (!p.cor[ic]) { const c = criarTela(W * k, H * k), g = c.getContext('2d'); g.scale(c.width / W, c.height / H); g.translate(m - x0, m - y0); p.d(new Pincel(g, TRACO), { f, q }); if (this.def.mat) { g.save(); g.globalCompositeOperation = 'source-atop'; this.def.mat(g, p.nome, x0, y0, x1, y1, f); g.restore(); } if (!p.miolo) volume(c, c.width / W); p.cor[ic] = c; if (aosPoucos) return -1; } // -1: falta o aro, que fica para o quadro seguinte
    const c = p.cor[ic], s = criarTela(c.width, c.height), h = s.getContext('2d'), a = criarTela(c.width, c.height), g = a.getContext('2d');
    h.drawImage(c, 0, 0); h.globalCompositeOperation = 'source-atop'; h.fillStyle = f ? this.def.rimF || '#FF8A6B' : this.def.rim; h.fillRect(0, 0, s.width, s.height);
    for (let i = 0; i < 8; i++) g.drawImage(s, Math.cos(i * TAU / 8) * ARO * k, Math.sin(i * TAU / 8) * ARO * k);
    p.aro[ia] = a; if (this.vetor) return ic; // no retrato ninguém apanha
    const b = criarTela(c.width / 2, c.height / 2), u = b.getContext('2d'); u.drawImage(s, 0, 0, b.width, b.height); u.globalCompositeOperation = 'source-in'; u.fillStyle = '#FFF4F0'; u.fillRect(0, 0, b.width, b.height); p.luz[ia] = b; return ic; // silhueta clara do golpe recebido, em meia resolução
  }
  em(x, y, rot = 0, sx = 1, sy = sx) { const g = this.g; g.save(); g.translate(x, y); if (rot) g.rotate(rot); if (sx !== 1 || sy !== 1) g.scale(sx, sy); }
  fim() { this.g.restore(); }
  p(nome, x = 0, y = 0, rot = 0, sx = 1, sy = Math.abs(sx)) {
    const p = this.def.partes[nome], o = this.o, g = this.g; if (!p || (!this.modo && p.miolo)) return;
    g.save(); g.translate(x, y); if (rot) g.rotate(rot); if (sx !== 1 || sy !== 1) g.scale(sx, sy);
    { const ic = this.montar(p, o.f, o.q), ia = (o.f ? 3 : 0) + (p.q ? o.q : 0); g.drawImage(this.modo ? p.cor[ic] : p.aro[ia], p.x, p.y, p.w, p.h); if (this.modo && this.claro > 0.01) { g.globalAlpha = this.claro; g.drawImage(p.luz[ia], p.x, p.y, p.w, p.h); g.globalAlpha = 1; } }
    g.restore();
  }
  // Peça solta do corpo: leva o próprio contorno claro também por dentro da silhueta, como recorte de papel.
  s(nome, x = 0, y = 0, rot = 0, sx = 1, sy = Math.abs(sx)) { if (this.modo) { const p = this.def.partes[nome], o = this.o, g = this.g; this.montar(p, o.f, o.q); g.save(); g.translate(x, y); if (rot) g.rotate(rot); if (sx !== 1 || sy !== 1) g.scale(sx, sy); g.globalAlpha = 0.62; g.drawImage(p.aro[(o.f ? 3 : 0) + (p.q ? o.q : 0)], p.x, p.y, p.w, p.h); g.globalAlpha = 1; g.restore(); } this.p(nome, x, y, rot, sx, sy); }
  // Membro de dois ossos: (x,y) raiz, (tx,ty) alvo, l1/l2 comprimentos, dobra ±1. As partes apontam para baixo a partir do pivô.
  ik(x, y, tx, ty, l1, l2, dobra) {
    let dx = tx - x, dy = ty - y, d = Math.hypot(dx, dy) || 0.01; let m = (l1 + l2) * 0.998; this.est = 1; if (d > m) { const k = this.est = Math.min(1.34, d / m); l1 *= k; l2 *= k; m *= k; } if (d > m) { dx *= m / d; dy *= m / d; d = m; } const mi = Math.abs(l1 - l2) + 1; if (d < mi) { dx *= mi / d; dy *= mi / d; d = mi; }
    const b = Math.atan2(dy, dx), A = Math.acos(limitar((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) * dobra; this.kx = x + Math.cos(b + A) * l1; this.ky = y + Math.sin(b + A) * l1; this.ex = x + dx; this.ey = y + dy;
    this.a1 = b + A - Math.PI / 2; this.a2 = Math.atan2(this.ey - this.ky, this.ex - this.kx) - Math.PI / 2;
  }
  membro(sup, inf, x, y, tx, ty, l1, l2, dobra, pe = null, angPe = 0, infAntes = false, solta = false) { this.ik(x, y, tx, ty, l1, l2, dobra); const { a1, a2, kx, ky, ex, ey, est } = this; if (infAntes) this.p(inf, kx, ky, a2, 1, est); this.p(sup, x, y, a1, 1, est); if (!infAntes) solta ? this.s(inf, kx, ky, a2, 1, est) : this.p(inf, kx, ky, a2, 1, est); if (pe) this.p(pe, ex, ey, angPe); this.a2 = a2; this.ex = ex; this.ey = ey; }
  // Onde está o pé i, no espaço do corpo: desfaz a inclinação e o esmagar da raiz, para ele não sair do chão quando o corpo se mexe.
  pe(c, i) {
    const d = this.def.pes[i], f = c.pes[i], ar = c.ar; this.pang = 0; if (c.id < 0) { this.px = d[0]; this.py = d[1]; return; }
    const X = (f.wx - c.x - c.ox) / c.z * (c.lado < 0 ? -1 : 1) - this.mx, Y = (f.wy - c.y - c.oy) / c.z - f.h - this.def.chao - this.my, co = Math.cos(this.mr), se = Math.sin(this.mr);
    this.px = ((X * co + Y * se) / this.msx) * (1 - ar) + d[0] * ar; this.py = ((Y * co - X * se) / this.msy + this.def.chao) * (1 - ar) + d[1] * ar; this.pang = (f.h > 0.5 ? (0.55 - f.v) * 1.1 * Math.min(1, f.h / 9) : 0) - this.mr;
  }
  // Perna completa: pé preso ao chão, recolhida no ar. frente = 1 dianteira, -1 traseira; `sobe` levanta a pata num gesto.
  pata(c, i, sup, inf, pe, x, y, l1, l2, dobra, frente = 1, antes = false, sobe = 0, avanca = 0) {
    this.pe(c, i); const ar = c.ar; this.membro(sup, inf, x, y, this.px + ar * frente * 24 + avanca, this.py - ar * 14 - sobe, l1, l2, dobra, pe, this.pang + ar * 0.6 * frente + (sobe > 4 ? 0.3 : 0), antes);
  }
  // --- Tubos ao vivo: ini(), pt()..., tubo(). A curva amostrada fica disponível para faixas e cristas.
  ini() { this.np = 0; }
  pt(x, y) { PX[this.np] = x; PY[this.np++] = y; }
  curva(w0, w1, wm = (w0 + w1) / 2) {
    const n = this.np; let k = 0;
    for (let i = 0; i < n - 1; i++) { const a = Math.max(0, i - 1), d = Math.min(n - 1, i + 2), b = i + 1;
      for (let s = 0; s < PASSOS + (i === n - 2 ? 1 : 0) && k < MAX; s++, k++) {
        const u = s / PASSOS, u2 = u * u, u3 = u2 * u, f0 = -u + 2 * u2 - u3, f1 = 2 - 5 * u2 + 3 * u3, f2 = u + 4 * u2 - 3 * u3, f3 = u3 - u2, h0 = -1 + 4 * u - 3 * u2, h1 = -10 * u + 9 * u2, h2 = 1 + 8 * u - 9 * u2, h3 = 3 * u2 - 2 * u;
        CX[k] = 0.5 * (f0 * PX[a] + f1 * PX[i] + f2 * PX[b] + f3 * PX[d]); CY[k] = 0.5 * (f0 * PY[a] + f1 * PY[i] + f2 * PY[b] + f3 * PY[d]);
        const vx = h0 * PX[a] + h1 * PX[i] + h2 * PX[b] + h3 * PX[d], vy = h0 * PY[a] + h1 * PY[i] + h2 * PY[b] + h3 * PY[d], m = Math.hypot(vx, vy) || 1; NX[k] = -vy / m; NY[k] = vx / m;
        const v = (i + u) / (n - 1); HW[k] = ((1 - v) * (1 - v) * w0 + 2 * v * (1 - v) * (2 * wm - (w0 + w1) / 2) + v * v * w1) / 2;
      } }
    this.n = k;
  }
  contorno(kL = 1, off = 0) { // caminho fechado da curva; off desloca para o lado iluminado
    const g = this.g, n = this.n; g.beginPath(); for (let i = 0; i < n; i++) { const w = HW[i] * kL; g.lineTo(CX[i] + NX[i] * w - off * HW[i], CY[i] + NY[i] * w - off * HW[i]); }
    const e = n - 1, a = Math.atan2(NY[e], NX[e]), r = HW[e] * kL; if (r > 2) g.arc(CX[e] - off * HW[e], CY[e] - off * HW[e], r, a, a - Math.PI, true); for (let i = n - 1; i >= 0; i--) { const w = HW[i] * kL; g.lineTo(CX[i] - NX[i] * w - off * HW[i], CY[i] - NY[i] * w - off * HW[i]); }
    const q = HW[0] * kL; if (q > 2) { const b = Math.atan2(-NY[0], -NX[0]); g.arc(CX[0] - off * HW[0], CY[0] - off * HW[0], q, b, b - Math.PI, true); } g.closePath();
  }
  tubo(w0, w1, cor, somb, wm) { this.curva(w0, w1, wm); this.pele(cor, somb); }
  pele(cor, somb) { const g = this.g; this.contorno(); this.traca(cor && somb ? somb : cor); if (this.modo && somb) { g.fillStyle = cor; this.contorno(0.74, 0.2); g.fill(); g.globalAlpha = 0.16; g.fillStyle = '#FFFFFF'; this.contorno(0.3, 0.42); g.fill(); g.globalAlpha = 1; } } // sombra, cor e um fio de luz: o tubo é roliço
  // Pinta o caminho atual como as demais peças: aro no modo 0, tinta e cor no modo 1.
  traca(cor, tr = TRACO) { const g = this.g; g.lineJoin = g.lineCap = 'round'; if (!this.modo) { if (this.vetor) return; g.strokeStyle = this.corAro; g.lineWidth = (ARO + tr) * 2; g.stroke(); return; } g.strokeStyle = TINTA; g.lineWidth = tr * 2; g.stroke(); g.fillStyle = cor; g.fill(); if (this.claro > 0.01) { g.globalAlpha = this.claro; g.fillStyle = '#FFF4F0'; g.fill(); g.globalAlpha = 1; } }
  idx(u) { return limitar(Math.round(u * (this.n - 1)), 0, this.n - 1); }
  na(u) { const i = this.idx(u); this.px = CX[i]; this.py = CY[i]; this.pa = Math.atan2(-NX[i], NY[i]); } // ponto e direção da curva
  faixas(u0, u1, n, cor, w, kL = 0.8) { if (!this.modo) return; const g = this.g; g.strokeStyle = cor; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); for (let k = 0; k < n; k++) { const i = this.idx(u0 + (u1 - u0) * k / (n - 1 || 1)), q = HW[i] * kL; g.moveTo(CX[i] + NX[i] * q, CY[i] + NY[i] * q); g.quadraticCurveTo(CX[i] - NY[i] * -q * 0.5, CY[i] + NX[i] * -q * 0.5, CX[i] - NX[i] * q, CY[i] - NY[i] * q); } g.stroke(); }
  losangos(u0, u1, n, r, cor, somb) { if (!this.modo) return; const g = this.g; for (const [d, c] of somb ? DUPLO(somb, cor) : DUPLO(null, cor)) { if (!c) continue; g.beginPath(); for (let k = 0; k < n; k++) { const i = this.idx(u0 + (u1 - u0) * k / (n - 1 || 1)), q = r * d, x = CX[i], y = CY[i], tx = NY[i], ty = -NX[i]; g.moveTo(x + NX[i] * q, y + NY[i] * q); g.lineTo(x + tx * q, y + ty * q); g.lineTo(x - NX[i] * q, y - NY[i] * q); g.lineTo(x - tx * q, y - ty * q); g.closePath(); } g.fillStyle = c; g.fill(); } }
  ventre(cor, lado = 1, kL = 0.45, u0 = 0, u1 = 1) { if (!this.modo) return; const g = this.g, a = this.idx(u0), b = this.idx(u1); g.beginPath(); for (let i = a; i <= b; i++) { const w = HW[i] * 0.9 * lado; g.lineTo(CX[i] + NX[i] * w, CY[i] + NY[i] * w); } for (let i = b; i >= a; i--) { const w = HW[i] * (0.9 - kL) * lado; g.lineTo(CX[i] + NX[i] * w, CY[i] + NY[i] * w); } g.closePath(); g.fillStyle = cor; g.fill(); }
  cristas(u0, u1, n, h, cor, lado = -1, incl = 0.5, perfil = 1) { // espinhos de um lado do tubo; chamar depois de curva() e antes de pele()
    const g = this.g; g.beginPath(); for (let k = 0; k < n; k++) { const v = k / (n - 1 || 1), i = this.idx(u0 + (u1 - u0) * v), w = HW[i] * 0.7 * lado, q = h * (perfil ? 0.55 + 0.45 * Math.sin(v * Math.PI) : 1), b = q * 0.42, tx = NY[i], ty = -NX[i], x = CX[i] + NX[i] * w, y = CY[i] + NY[i] * w; g.moveTo(x + tx * b, y + ty * b); g.lineTo(x + NX[i] * lado * (q + HW[i] * 0.3) - tx * q * incl, y + NY[i] * lado * (q + HW[i] * 0.3) - ty * q * incl); g.lineTo(x - tx * b, y - ty * b); g.closePath(); } this.traca(cor);
  }
  // Labareda viva: base em (x,y), cresce para cima no espaço local.
  chama(x, y, w, h, fase, c1 = '#FF6A24', c2 = '#FFD04A', rot = 0) {
    const g = this.g, o = Math.sin(fase) * w * 0.35, q = Math.sin(fase * 1.7 + 1) * w * 0.3, H = h * (0.9 + 0.14 * Math.sin(fase * 1.3)); g.save(); g.translate(x, y); if (rot) g.rotate(rot);
    g.beginPath(); g.moveTo(-w * 0.8, 0); g.bezierCurveTo(-w * 1.3, -H * 0.4, -w * 0.5 + q, -H * 0.42, -w * 0.5 + q, -H * 0.72); g.quadraticCurveTo(-w * 0.05, -H * 0.62, w * 0.1 + o, -H); g.bezierCurveTo(w * 0.35 + o, -H * 0.66, w * 0.5, -H * 0.72, w * 0.62 + q, -H * 0.6); g.bezierCurveTo(w * 0.6, -H * 0.36, w * 1.3, -H * 0.3, w * 0.8, 0); g.quadraticCurveTo(0, w * 0.5, -w * 0.8, 0); this.traca(c1, 1.8);
    if (this.modo) { g.beginPath(); g.moveTo(-w * 0.42, -1); g.quadraticCurveTo(-w * 0.6, -H * 0.3, o * 0.4, -H * 0.58); g.quadraticCurveTo(w * 0.6, -H * 0.28, w * 0.42, -1); g.quadraticCurveTo(0, w * 0.25, -w * 0.42, -1); g.fillStyle = c2; g.fill(); } g.restore();
  }
  // Rastro do golpe: crescente claro por onde a arma acabou de passar. Só nasce quando o golpe já caiu, e apaga em instantes.
  arco(x, y, r, a0, a1, cor, alfa) { if (!this.modo || this.vetor || alfa <= 0.02) return; const g = this.g, m = (a0 + a1) / 2, q = r * (1.74 - Math.cos((a1 - a0) / 2)); g.globalAlpha = Math.min(0.72, alfa * 1.7); g.fillStyle = cor; g.beginPath(); g.arc(x, y, r, a0, a1); g.quadraticCurveTo(x + Math.cos(m) * q, y + Math.sin(m) * q, x + Math.cos(a0) * r, y + Math.sin(a0) * r); g.fill(); g.globalAlpha = 1; }
  // Curva de tinta com miolo colorido (cordas, correntes finas, fios).
  corda(cor, w) { const g = this.g; g.beginPath(); g.moveTo(PX[0], PY[0]); for (let i = 1; i < this.np - 1; i++) g.quadraticCurveTo(PX[i], PY[i], (PX[i] + PX[i + 1]) / 2, (PY[i] + PY[i + 1]) / 2); g.lineTo(PX[this.np - 1], PY[this.np - 1]); g.lineJoin = g.lineCap = 'round'; if (!this.modo) { if (this.vetor) return; g.strokeStyle = this.corAro; g.lineWidth = w + (ARO + TRACO) * 2; g.stroke(); return; } g.strokeStyle = TINTA; g.lineWidth = w + TRACO * 2; g.stroke(); g.strokeStyle = cor; g.lineWidth = w; g.stroke(); }
  brilho(x, y, r, cor, a = 0.5) { if (!this.modo) return; const g = this.g, k = g.globalAlpha; g.globalAlpha = k * a * 0.6; g.drawImage(halo(cor), x - r, y - r, r * 2, r * 2); g.globalAlpha = k; }
  luz(x, y, rx, ry, cor, rot = 0) { if (!this.modo) return; const g = this.g; g.fillStyle = cor; g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU); g.fill(); }
}
// Volume cozido na parte: luz na borda de cima à esquerda, sombra na de baixo à direita, por dentro do contorno de tinta. Roda uma vez por carimbo.
let rasc = null; const FAIXAS_LUZ = [[1, 5, '#FFFFFF', 0.17], [1, 10, '#FFF1DC', 0.1], [-1, 6, '#0B0430', 0.26], [-1, 13, '#0B0430', 0.2]];
function volume(c, k) {
  const W = c.width, H = c.height, lim = Math.min(W, H) * 0.24, tinta = (TRACO * 2 + 0.4) * k; rasc ||= criarTela(1, 1); rasc.width = W; rasc.height = H; const s = rasc.getContext('2d'), g = c.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop';
  for (const [l, d, cor, a] of FAIXAS_LUZ) { const q = Math.min(d * k, lim) * l, t0 = Math.min(tinta, lim) * l * 0.75; s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = 'copy'; s.drawImage(c, t0, t0); s.globalCompositeOperation = 'destination-out'; s.drawImage(c, t0 + q * 0.75, t0 + q); s.globalCompositeOperation = 'source-in'; s.fillStyle = cor; s.fillRect(0, 0, W, H); g.globalAlpha = a; g.drawImage(rasc, 0, 0); }
  const r = g.createLinearGradient(0, 0, W * 0.5, H); r.addColorStop(0, 'rgba(255,255,255,.1)'); r.addColorStop(0.45, 'rgba(255,255,255,0)'); r.addColorStop(1, 'rgba(8,3,40,.2)'); g.globalAlpha = 1; g.fillStyle = r; g.fillRect(0, 0, W, H); g.restore(); rasc.width = rasc.height = 1;
}
const DP = [[1.45, null], [1, null]]; const DUPLO = (a, b) => { DP[0][1] = a; DP[1][1] = b; return DP; };
const halos = new Map();
export function halo(cor) { let c = halos.get(cor); if (!c) { c = criarTela(64, 64); const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 1, 32, 32, 32); r.addColorStop(0, cor); r.addColorStop(0.45, cor + '88'); r.addColorStop(1, cor + '00'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); halos.set(cor, c); } return c; }
export const R = new Rig();

// --- Contexto de animação --------------------------------------------------------
export const CLASSES = ['bote', 'salto', 'golpe', 'tiro', 'rugido', 'pisao', 'mergulho', 'giro', 'sopro'];
const zero = () => Object.fromEntries(CLASSES.map((k) => [k, 0]));
export const novoContexto = () => ({ id: -1, t: 0, dt: 0, x: 0, y: 0, passo: 0, anda: 0, lado: 1, alvo: 1, dor: 0, cansa: 0, f: 0, ft: 0, q: 0, olha: 0, boca: 0, alt: 0, oculto: 0, vel: 0, resp: 0, a: zero(), g: zero(), k: 'tiro', antes: '', imp: 0, impK: 'tiro', ataque: '', estado: 'anda', prog: 0, suave: false, ang: 0, giro: 0, pouso: 0, quebra: 0, sem: 0, mira: 0, tras: 0, varre: 0, estV: 0, dur0: 0, tensao: 0, prep: 0, // tensao: último aperto antes de soltar o golpe; prep: 0..1 do preparo em curso
 
  z: 1, ox: 0, oy: 0, ar: 0, rasto: 0, corre: 0, vx: 0, vy: 0, valt: 0, solto: 0, pes: Array.from({ length: 5 }, () => ({ wx: 0, wy: 0, sx: 0, sy: 0, v: -1, h: 0 })),
  // molas: inc = inclinação do corpo; cab/cabY = atraso da cabeça; cau/cau2 = cauda, pano e pelo; esq = esmagado (+) ou esticado (-)
  inc: 0, cab: 0, cabY: 0, cau: 0, cau2: 0, esq: 0, bat: 0, mv: new Float32Array(6) });
const PREPARA = { mira: 1, carga: 1, invoca: 1 }, LIVRE = { anda: 1, pausa: 1, entrada: 1, semCabeca: 1, quebra: 1 }, POR_ESTADO = { salto: 'salto', sob: 'mergulho', some: 'salto', gira: 'giro', varre: 'golpe', sopro: 'tiro' };
// Classe de gesto de cada ataque da tabela de js/chefes/ataques.js; ataque novo sem entrada aqui vira 'tiro' (abre a boca e cospe).
const GESTO = { investida: 'bote', rastejo: 'bote', galope: 'bote', voo: 'bote', bote: 'bote', pisao: 'pisao', ondas: 'pisao', estilhacos: 'pisao', invocacao: 'rugido', chuva: 'rugido', cerco: 'rugido', erguer: 'rugido', nevoa: 'rugido', perigo: 'rugido', salto: 'salto', queda: 'salto', ganchos: 'golpe', porrete: 'golpe', varredura: 'golpe', chute: 'golpe', cabeca: 'golpe', mergulho: 'mergulho', giro: 'giro', succao: 'sopro' };
export const classeDe = (a) => GESTO[a] || 'tiro';
const molas = ['inc', 'cab', 'cabY', 'cau', 'cau2', 'esq'];
function mola(c, i, alvo, rig, am, dt) { const n = molas[i], v = c.mv[i] += ((alvo - c[n]) * rig - c.mv[i] * am) * dt; c[n] += v * dt; }
const rumoA = (v, alvo, taxa, dt) => v + (alvo - v) * (1 - Math.exp(-taxa * dt));

export function atualizarContexto(c, e, t, def) {
  if (c.id !== e.id || c.tipo !== e.tipo || t < c.t - 0.001 || t - c.t > 3) { c.id = e.id; c.tipo = e.tipo; c.t = t; c.x = e.x; c.y = e.y; c.passo = 0; c.anda = c.dor = c.cansa = c.ft = c.olha = c.imp = c.pouso = c.boca = 0; c.ar = c.corre = c.vx = c.vy = c.valt = c.solto = c.rasto = 0; for (const n of molas) c[n] = 0; c.mv.fill(0); c.alt = e.alt > 0 ? e.alt : 0; c.z = e.r / def.r; c.q = e.partes || 0; c.lado = c.alvo = e.olhar < 0 ? -1 : 1; for (const k of CLASSES) c.a[k] = c.g[k] = 0; c.estado = e.estado; c.estV = c.dur0 = e.estT || 0; c.tensao = 0; plantar(c, def); limparParticulas(); }
  const dt = c.dt = limitar(t - c.t, 0, 0.05); c.t = t; if (dt <= 0) return;
  const dx = e.x - c.x, dy = e.y - c.y, d = Math.hypot(dx, dy), v = d > 220 ? 0 : d / dt, vx = d > 220 ? 0 : dx / dt; const vy = d > 220 ? 0 : dy / dt; c.x = e.x; c.y = e.y; c.z = e.r / def.r; if (d > 220) plantar(c, def); c.vel = rumoA(c.vel, v, v > 260 ? 34 : 12, dt); const ax0 = c.vx; c.vx = rumoA(c.vx, vx, 14, dt); c.vy = rumoA(c.vy, vy, 14, dt); const ac = (c.vx - ax0) / dt;
  c.anda = rumoA(c.anda, e.alt > 2 ? 0 : limitar(c.vel / Math.max(40, e.vel || 60), 0, 2.2), 10, dt); c.bat += dt * (4.2 + Math.min(1, c.anda * 0.6) * 5 + (e.alt > 8 ? 5 : 0)); c.corre = limitar((c.vel - 170) / 180, 0, 1); c.rasto += v * dt * (vx * c.lado < -12 ? -1 : 1);
  // A varredura junta aviso e golpe num estado só: até a primeira linha cair o corpo ainda está recolhendo. c.varre = 0..1 do arco já varrido.
  const est = e.estado || 'anda', P0 = est === 'varre' && e.pontos?.length > 1 ? e.pontos[1] : 0, recolhe = P0 > 0 && e.brasaT < P0, prep = !!PREPARA[est] || recolhe; c.varre = P0 > 0 ? limitar((e.brasaT - P0) / Math.max(0.05, e.estDur - P0), 0, 1) : 0; const livre = !!LIVRE[est], at = e.ataque || 'leque', k = POR_ESTADO[est] || classeDe(at); c.sem = est === 'semCabeca' ? 1 : 0; c.quebra = rumoA(c.quebra || 0, est === 'quebra' ? 1 : 0, 12, dt);
  // Golpe emendado: o estado continua 'carga', mas o relógio recomeça. O anterior caiu, e o corpo precisa batê-lo antes de recolher de novo.
  const novo = est !== c.estado || e.estT > c.estV + 0.1; if (novo) { c.dur0 = e.estT; if (est === c.estado && PREPARA[est]) { c.imp = 1; c.impK = c.k; if (c.k === 'pisao' || c.k === 'golpe') { c.mv[5] += 2.4; c.mv[2] += 130; } } } c.estV = e.estT;
  if (est !== c.estado) { if (PREPARA[c.estado] && !prep && est !== 'quebra') { c.imp = 1; c.impK = c.k; if (c.k === 'pisao' || c.k === 'golpe') { c.mv[5] += 2.4; c.mv[2] += 130; } } c.estado = est; } if (!livre) { c.ataque = at; c.k = k; }
  c.imp = Math.max(0, c.imp - dt / 0.42); c.prog = recolhe ? limitar(e.brasaT / P0, 0, 1) : c.dur0 > 0 ? limitar(1 - e.estT / c.dur0, 0, 1) : prep ? 0.8 : 0; c.tensao = rumoA(c.tensao, prep ? limitar((c.prog - 0.72) / 0.2, 0, 1) : 0, prep ? 20 : 30, dt); c.prep = prep ? c.prog : 0;
  for (const q of CLASSES) { const ag = (est === 'salto' && c.alt < 4 && c.prog < 0.3) || (est === 'gira' && c.prog < 0.28), sobe = prep && q === k ? (c.imp > 0.5 ? 0 : 0.3 + 0.7 * Math.pow(c.prog, 0.6)) : ag && q === k ? 1 : 0, bate = !ag && !livre && !prep && q === k ? 1 : c.imp > 0 && q === c.impK ? Math.min(1, c.imp * 1.6) : 0; c.a[q] = rumoA(c.a[q], sobe, sobe > c.a[q] ? 11 : 20, dt); c.g[q] = rumoA(c.g[q], bate, bate > c.g[q] ? 26 : 8, dt); }
  c.cansa = rumoA(c.cansa, est === 'pausa' || est === 'atordoado' ? 1 : 0, 6, dt); c.dor = rumoA(c.dor, Math.min(1, e.dor || 0), 24, dt); c.f = e.fase2 ? 1 : 0; c.ft = rumoA(c.ft, c.f, 4, dt); c.q = limitar(e.partes || 0, 0, 2) | 0; c.estProg = c.prog;
  if (!prep && (c.alt > 4 && !(e.alt > 4))) { c.pouso = 1; c.esq = Math.max(c.esq, 0.13); c.mv[5] = 1.6; c.mv[2] += 210; if (c.valt < -60) poeiraDeQueda(c, def, c.z); } c.pouso = Math.max(0, c.pouso - dt / 0.3); const al0 = c.alt; c.alt = e.alt > 0 ? e.alt : 0; c.valt = rumoA(c.valt, (c.alt - al0) / dt, 20, dt); c.ar = rumoA(c.ar, c.alt > 8 ? 1 : 0, c.alt > 8 ? 14 : 30, dt); c.oculto = e.oculto > 0 ? Math.min(1, e.oculto) : 0; def.ajusta?.(c, e);
  // Vira para onde anda; parado ou mirando, encara o alvo.
  const ca = Math.cos(e.ang || 0), al = est === 'quebra' || c.imp > 0.25 || c.alt > 30 ? c.alvo : // no golpe e no ar ele não troca de lado
    (prep || !livre) && Math.abs(ca) > 0.15 && e.ang !== undefined && k !== 'rugido' ? Math.sign(ca) : Math.abs(vx) > 14 ? Math.sign(vx) : e.olhar < 0 ? -1 : 1; if (al !== c.alvo && (c.viraT = (c.viraT || 0) + dt) > 0.12) { c.alvo = al; c.viraT = 0; } else if (al === c.alvo) c.viraT = 0;
  c.lado = rumoA(c.lado, c.alvo, 20, dt); c.ang = e.ang || 0; c.mira = rumoA(c.mira || 0, Math.atan2(Math.sin(c.ang), Math.abs(ca)), 16, dt); c.tras = ca * c.alvo < -0.1 ? 1 : 0; if (c.g.giro > 0.3) c.giro += dt * 17; else c.giro = rumoA(c.giro % TAU, 0, 10, dt);
  const hx = Math.abs((e.alvoX ?? e.x + 100) - e.x) + 60, hy = (e.alvoY ?? e.y) - e.y; c.olha = rumoA(c.olha, limitar(Math.atan2(hy, hx), -0.6, 0.6), 6, dt);
  const B = Math.max(c.a.tiro * 0.35, c.g.tiro, c.a.rugido, c.g.rugido, c.a.sopro * 0.7, c.g.sopro * 1.15, c.a.bote * 0.45, c.g.bote * 0.9, c.a.pisao * 0.3, c.g.mergulho * 0.8, c.quebra, c.cansa * (0.3 + 0.12 * Math.sin(t * 9)), c.f * 0.16, c.dor * 0.5); c.boca = rumoA(c.boca, B, 18, dt);
  // Peso: o corpo inclina para onde acelera e fica para trás ao frear; cabeça, cauda e pano chegam depois e passam do ponto.
  const s = c.lado < 0 ? -1 : 1, vl = limitar(c.vx * s, -420, 420), al2 = limitar(ac * s, -1600, 1600), gesto = c.g.bote * 0.5 - c.a.bote * 0.6 + c.g.golpe * 0.5 - c.a.golpe * 0.5 + c.g.pisao * 0.4 - c.a.pisao * 0.4, voo = limitar(Math.abs(c.valt) / 4200, 0, 0.16);
  mola(c, 0, limitar(vl * 0.00042 + al2 * 0.00011, -0.17, 0.17), 130, 15, dt); mola(c, 1, limitar(-al2 * 0.012 - vl * 0.014 + gesto * 9, -16, 16), 120, 11, dt); mola(c, 2, limitar(c.valt * 0.012, -12, 12), 190, 12, dt);
  mola(c, 3, limitar(-al2 * 0.0006 - vl * 0.0016 - gesto * 0.7, -1.3, 1.3), 62, 7, dt); mola(c, 4, limitar(-al2 * 0.0006 - vl * 0.0016 - gesto * 0.7, -1.3, 1.3), 30, 5, dt);
  const ag2 = c.a.salto * 0.17 * (def.leve || 1) + c.a.pisao * 0.05 + c.a.bote * 0.09 + c.a.mergulho * 0.08 + c.a.rugido * -0.05 + c.cansa * 0.03 - voo - c.g.rugido * 0.05 + c.g.golpe * 0.03; mola(c, 5, ag2, 300, 19, dt);
  andarPes(c, def, v * dt, dt); c.resp = Math.sin(t * (c.cansa > 0.5 ? 6.5 : 2.3 + c.f));
  if (!c.suave || c.f) def.emite?.(c, dt, emitir); moverParticulas(dt);
}

// Põe todos os pés na posição de repouso, sob o corpo.
function plantar(c, def) { const P = def.pes, s = c.lado < 0 ? -1 : 1; if (P) for (let i = 0; i < P.length; i++) { const f = c.pes[i]; f.wx = c.x + s * P[i][0] * c.z; f.wy = c.y + P[i][1] * c.z; f.v = -1; f.h = 0; } c.ladoPes = s; }
// Subindo ou descendo a tela o passo é mais curto: a perna não se estica para baixo.
// Correndo, o apoio é curto e há fase de voo: nenhuma pata fica no chão por mais tempo do que a perna alcança, então nenhuma escorrega.
// Cada pé espera no chão até chegar a vez dele no ciclo (medido em distância) e então vai pousar à frente do corpo.
function andarPes(c, def, dist, dt) {
  const P = def.pes, cor = c.corre, frente = Math.abs(c.vy) / (Math.abs(c.vx) + Math.abs(c.vy) + 1), ciclo = TAU * (def.passada || 13) * (1 + cor * 0.9) * (1 - 0.42 * frente), D = 0.62 - cor * 0.34, du = dist / ciclo; c.passo = (c.passo + du * TAU) % (TAU * 1000); if (!P) return;
  const s = c.lado < 0 ? -1 : 1; if (s !== c.ladoPes) { c.ladoPes = s; for (let i = 0; i < P.length; i++) { const f = c.pes[i]; f.wx = 2 * c.x - f.wx; f.sx = 2 * c.x - f.sx; } } // virou: o boneco inteiro espelha, os pés também
  const v = Math.hypot(c.vx, c.vy), m = limitar(v / 45, 0, 1) * D * ciclo * 0.5 / (v || 1), parado = v < 22; c.solto = parado ? c.solto + dt : 0; let noAr = 0; for (let i = 0; i < P.length; i++) if (c.pes[i].v >= 0) noAr++;
  for (let i = 0; i < P.length; i++) {
    const f = c.pes[i], d = P[i], rx = c.x + s * d[0] * c.z, ry = c.y + d[1] * c.z; if (c.alt > 6 || c.oculto > 0.9) { f.wx = rx; f.wy = ry; f.v = -1; f.h = 0; continue; }
    const tx = rx + c.vx * m, ty = ry + c.vy * m, longe = Math.hypot(f.wx - rx, f.wy - ry), teto = D * ciclo * 0.5 + 16 - cor * 9; let u = (c.passo / TAU + (cor > 0.3 && d[5] !== undefined ? d[5] : d[2])) % 1;
    if (f.v < 0 && ((!parado && u >= D && u < D + (1 - D) * 0.5) || longe > teto * (1.35 - cor * 0.3) || (c.solto > 0.1 && longe > 8 && !noAr))) { f.v = 0; f.sx = f.wx; f.sy = f.wy; noAr++; }
    if (f.v >= 0) { f.sx += c.vx * dt * cor * 0.85; f.sy += c.vy * dt * cor * 0.85; // no galope a pata vai junto com o corpo enquanto recolhe
      f.v += Math.max(du / (1 - D), dt / (parado || longe > teto * 1.5 ? 0.2 : 0.42)); if (f.v >= 1) { f.v = -1; f.h = 0; f.wx = tx; f.wy = ty; if (def.po && !parado) { emitir(1, tx - s * 6, ty + 8, -c.vx * 0.12 - 12, -14, 0, 6 + cor * 5, 0.45, def.po); emitir(1, tx + s * 8, ty + 8, -c.vx * 0.12 + 14, -9, 0, 5 + cor * 4, 0.4, def.po); } if (!parado) c.mv[2] += 24 + cor * 20; continue; }
      const k = f.v * f.v * (3 - 2 * f.v); f.wx = f.sx + (tx - f.sx) * k; f.wy = f.sy + (ty - f.sy) * k; f.h = Math.sin(f.v * Math.PI) * d[3] * (1 + cor * 0.4) * (parado ? 0.5 : 1);
    }
  }
}

// --- Partículas do chefe: buffer próprio, com teto; as mais antigas cedem a vaga. Tipos: 0 brasa 1 poeira 2 folha 3 gota 4 floco 5 fumaça 6 pena
const NP = 54, pT = new Float32Array(NP), pD = new Float32Array(NP), pX = new Float32Array(NP), pY = new Float32Array(NP), pVX = new Float32Array(NP), pVY = new Float32Array(NP), pG = new Float32Array(NP), pS = new Float32Array(NP), pK = new Uint8Array(NP), pC = new Array(NP).fill(''); let pi = 0, acum = 0;
function limparParticulas() { pT.fill(9); pD.fill(0); }
function emitir(tipo, x, y, vx, vy, grav, tam, dur, cor) { const i = pi; pi = (pi + 1) % NP; pK[i] = tipo; pX[i] = x; pY[i] = y; pVX[i] = vx; pVY[i] = vy; pG[i] = grav; pS[i] = tam; pT[i] = 0; pD[i] = dur; pC[i] = cor; }
function moverParticulas(dt) { for (let i = 0; i < NP; i++) { if (pT[i] >= pD[i]) continue; pT[i] += dt; pVY[i] += pG[i] * dt; pX[i] += pVX[i] * dt; pY[i] += pVY[i] * dt; } }
// Taxa por segundo sem acumular estado por chefe: devolve quantas nascem neste quadro.
export function taxa(porSeg, dt) { acum += porSeg * dt; const n = acum | 0; acum -= n; return Math.min(3, n); }
const acaso = Math.random; // só enfeite: a lógica continua em j.rng
export const aoAcaso = (a, b) => a + acaso() * (b - a);
function desenharParticulas(g, t, camada) { // 1 = atrás do corpo (poeira, fumaça), 0 = na frente
  for (let i = 0; i < NP; i++) {
    if (pT[i] >= pD[i]) continue; const k = pK[i], atras = k === 1 || k === 5; if (atras !== !!camada) continue; const u = pT[i] / pD[i], a = 1 - u, s = pS[i], x = pX[i], y = pY[i]; g.fillStyle = pC[i]; g.beginPath();
    if (k === 0) { g.globalAlpha = Math.min(1, a * 2); const q = s * (0.5 + a * 0.5); g.moveTo(x, y - q * 1.5); g.lineTo(x + q * 0.7, y); g.lineTo(x, y + q); g.lineTo(x - q * 0.7, y); }
    else if (k === 1 || k === 5) { g.globalAlpha = a * (k === 1 ? 0.5 : 0.42); g.arc(x, y, s * (0.5 + u * 1.1), 0, TAU); }
    else if (k === 2 || k === 6) { g.globalAlpha = Math.min(1, a * 2.5); const q = t * 3 + i, c = Math.cos(q) * s, d = Math.sin(q) * s; g.moveTo(x - c, y - d); g.quadraticCurveTo(x - d * 0.7, y + c * 0.7, x + c, y + d); g.quadraticCurveTo(x + d * 0.7, y - c * 0.7, x - c, y - d); }
    else if (k === 3) { g.globalAlpha = Math.min(1, a * 2); g.ellipse(x, y, s * 0.6, s, 0, 0, TAU); }
    else { g.globalAlpha = Math.min(1, a * 1.6); g.moveTo(x - s, y); g.lineTo(x, y - s * 1.3); g.lineTo(x + s, y); g.lineTo(x, y + s * 1.3); }
    g.fill();
  } g.globalAlpha = 1;
}

// --- Composição ------------------------------------------------------------------
// Gesto de corpo inteiro comum a todos: agacha antes do salto, estica no bote, recua na dor.
function raiz(c, def) {
  const a = c.a, b = c.g, K = def.chao; let x = 0, rot = c.inc, sy = 1 - limitar(c.esq + c.pouso * 0.05 + Math.max(0, 1 - Math.abs(c.lado)) * 0.07 + c.tensao * 0.05, -0.2, 0.26); // na virada ele se abaixa e gira sobre os pés
  rot -= c.tensao * 0.035; x -= c.tensao * 5; rot += -a.bote * 0.1 + b.bote * 0.1 - a.rugido * 0.03 - a.tiro * 0.05 + b.tiro * 0.06 - a.golpe * 0.05 + b.golpe * 0.07; x += -a.bote * 22 + b.bote * 12 - a.tiro * 7 + b.tiro * 9 - a.golpe * 8 + b.golpe * 10;
  rot -= c.dor * 0.07; rot -= c.quebra * 0.14; x -= c.quebra * 12; const tr = c.quebra > 0.3 ? Math.sin(c.t * 70) * 2.5 : Math.max(a.bote, a.golpe, a.pisao, a.tiro * 0.6) > 0.8 ? Math.sin(c.t * 58) * 1.4 : 0; x += tr;
  const sx = (1 / sy) * (1 + b.bote * 0.07); sy *= 1 - b.bote * 0.06; // mais largo quando baixo, mais fino quando alto: o volume não muda
  let l = (c.lado < 0 ? -1 : 1) * Math.max(ESTREITO, Math.abs(c.lado)); // a virada pula o meio: de perfil, o boneco chapado viraria um risco
  if (c.g.giro > 0.25 && !def.giroProprio) { const q = Math.cos(c.giro); l *= (q < 0 ? -1 : 1) * Math.max(ESTREITO / Math.abs(l), Math.abs(q)); rot += Math.sin(c.giro) * 0.07; }
  if (def.apoios && !def.pes && def.rasteja) rot *= 0.3; // quem se arrasta não levanta a cauda do chão ao inclinar
  R.mx = x; R.my = 0; R.mr = rot; R.msx = sx; R.msy = sy; R.g.scale(l, 1); R.g.translate(x, K); R.g.rotate(rot); R.g.scale(sx, sy); R.g.translate(0, -K);
}
function corpo(g, c, def) { R.g = g; R.def = def; R.o.f = c.f; R.o.q = c.q; R.corAro = c.f ? def.rimF || '#FF8A6B' : def.rim; for (R.modo = 0; R.modo < 2; R.modo++) { g.save(); raiz(c, def); def.pose(R, c); g.restore(); } R.modo = 1; }

const MEIA = 240, ACIMA = 270, ABAIXO = 130; let tela = null, ctx = null;
const VIVOS = [novoContexto(), novoContexto()];
function contextoDe(e) { if (VIVOS[0].id === e.id) return VIVOS[0]; if (VIVOS[1].id === e.id) return VIVOS[1]; return VIVOS[0].t <= VIVOS[1].t ? VIVOS[0] : VIVOS[1]; }

export function prepararChefe(id, esc) { // id null: só troca a escala e descarta tudo
  if (esc && esc !== R.esc) { R.esc = esc; tela = null; for (const i in DEFS) soltar(DEFS[i]); } if (!id || !DEFS[id]) return;
  for (const i in DEFS) if (i !== id) soltar(DEFS[i]); const d = R.def = DEFS[id]; R.fila.length = 0;
  for (const n in d.partes) R.montar(d.partes[n], 0, 0); for (const [f, q] of [[0, 1], [0, 2], [1, 2], [1, 1], [1, 0]]) for (const n in d.partes) { const p = d.partes[n]; if (f || p.q) R.fila.push(p, f, q); }
}
function soltar(d) { for (const n in d.partes) { const p = d.partes[n]; p.cor.length = p.aro.length = p.luz.length = 0; } }

export function desenharChefe(g, e, t, suave = false) {
  const def = DEFS[e.tipo]; if (!def) return; const c = contextoDe(e); c.suave = suave; atualizarContexto(c, e, t, def); c.ge = e;
  if (R.fila.length) { const q = R.fila.pop(), f = R.fila.pop(), p = R.fila.pop(); if (def.partes[p.nome] === p) { R.def = def; if (R.montar(p, f, q, true) < 0) R.fila.push(p, f, q); } } // fases seguintes prontas antes de chegar nelas
  const z = e.r / def.r, pe = e.y + def.chao * z, some = def.enterra ? c.oculto : 0, alfa = def.enterra ? 1 : 1 - c.oculto * 0.94;
  // No ar, a sombra encolhe mas fica no chão: é ali que o chefe está. O anel marca a área de contato.
  const k = 1 - Math.min(c.estado === 'entrada' ? 0.75 : 0.4, c.alt * (c.estado === 'entrada' ? 0.0016 : 0.004)), as = c.alt > 40 ? 1 : alfa, rs = def.somb * z * k; if (some < 0.9) { g.globalAlpha = 0.34 * as; g.fillStyle = '#04020F'; g.beginPath(); g.ellipse(e.x, pe, rs, rs * 0.3, 0, 0, TAU); g.fill(); g.globalAlpha = 0.24 * as; g.beginPath(); g.ellipse(e.x, pe, rs * 1.22, rs * 0.38, 0, 0, TAU); g.fill(); contato(g, c, def, pe, as * (1 - some)); g.globalAlpha = 1; }
  if (c.estado === 'entrada') facho(g, e, c, def, t);
  if (some < 0.9) aura(g, e, c, def, t, alfa * (1 - some), suave);
  desenharParticulas(g, t, 1);
  const nada = def.tona > 0 && e.estado === 'sob'; c.tona = rumoA(c.tona || 0, nada ? 1 : 0, nada ? 5 : 14, c.dt);
  if (some > 0.97 && c.tona < 0.05) { buraco(g, e.x, pe, rs, t, def, some, z, c.tona); desenharParticulas(g, t, 0); return; }
  const flash = e.flash > 0 ? (suave ? 0.12 : 0.22) : 0, dor = c.dor * (suave ? 0.1 : 0.22), claro = Math.max(flash, dor);
  if (c.g.giro > 0.2) { g.strokeStyle = def.rim; g.lineCap = 'round'; for (let i = 0; i < 4; i++) { const q = c.giro * 0.9 + i * 1.7, u = rs * (1.15 + i * 0.1), y = pe - 12 - i * 34; g.globalAlpha = 0.5 * c.g.giro; g.lineWidth = 5 - i; g.beginPath(); g.ellipse(e.x, y, u, u * 0.3, 0, q, q + 2.1); g.stroke(); } g.globalAlpha = 1; }
  c.ox = (e.dorX || 0) * c.dor * 9; c.oy = (e.dorY || 0) * c.dor * 7; R.claro = claro;
  const ox = e.x + c.ox, oy = e.y - c.alt + c.oy, H = (ACIMA + ABAIXO) * z, desce = some * ((def.altura || 210) - c.tona * (def.tona || 0)) * z;
  if (alfa < 0.1) { desenharParticulas(g, t, 0); return; } // sumiu: ficam só a sombra e o rastro
  if (alfa < 0.99) { // sumindo: o boneco inteiro precisa da mesma transparência, então passa por uma tela à parte
    const s = Math.min(1.5, R.esc); if (!tela) { tela = criarTela(MEIA * 2 * s, (ACIMA + ABAIXO) * s); ctx = tela.getContext('2d'); } const kx = tela.width / (MEIA * 2), ky = tela.height / (ACIMA + ABAIXO);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, tela.width, tela.height); ctx.setTransform(kx, 0, 0, ky, MEIA * kx, ACIMA * ky); corpo(ctx, c, def);
    g.globalAlpha = Math.max(0, alfa); g.drawImage(tela, ox - MEIA * z, oy - ACIMA * z, MEIA * 2 * z, H);
  } else { g.save(); if (some > 0) recorte(g, e.x, pe, H); g.translate(ox, oy + desce); g.scale(z, z); corpo(g, c, def); g.restore(); }
  R.claro = 0;
  g.globalAlpha = 1; if (some > 0.02) buraco(g, e.x, pe, rs, t, def, some, z, c.tona); desenharParticulas(g, t, 0);
}
// Sombra de contato: uma mancha curta e escura sob cada apoio. Encolhe quando o pé sobe e some no salto.
function contato(g, c, def, pe, alfa) {
  const k = limitar(1 - c.alt / 70, 0, 1), z = c.z; if (k <= 0) return; const s = c.lado < 0 ? -1 : 1, P = def.pes, A = def.apoios;
  if (P) for (let i = 0; i < P.length; i++) { const f = c.pes[i], d = P[i], r = (d[4] || 22) * z * k * (1 - Math.min(0.5, f.h * 0.022)); g.globalAlpha = 0.62 * alfa * k * (1 - Math.min(0.6, f.h * 0.03)); g.beginPath(); g.ellipse(f.wx + s * 5 * z, f.wy + (def.chao - d[1]) * z, r, r * 0.32, 0, 0, TAU); g.fill(); }
  if (A) for (let i = 0; i < A.length; i++) { const d = A[i], w = Math.sin((d[0] + c.rasto) * 0.05), r = d[1] * z * k * (1 - 0.25 * Math.max(0, -w)); g.globalAlpha = (0.52 + 0.14 * w) * alfa * k; g.beginPath(); g.ellipse(c.x + s * d[0] * z, pe - 2 * z, r, r * 0.26, 0, 0, TAU); g.fill(); }
}
function recorte(g, x, pe, H) { g.beginPath(); g.rect(x - 300, pe - H - 260, 600, H + 266); g.clip(); }
function buraco(g, x, y, r, t, def, some, z, tona = 0) { // terra ou água remexida onde ele afunda
  const m = limitar((some - 0.7) / 0.3, 0, 1), L = Math.max(r, def.cx._ ? (def.cx._[2] - def.cx._[0]) * 0.5 * z : 0), q = (L * (0.78 + 0.36 * some) * (1 - m) + (r * 0.95 * (1 - tona) + L * 0.74 * tona) * m) * (1 + Math.sin(t * 16) * 0.03), A = def.agua, cores = A ? AGUA : TERRA; for (let i = 0; i < 3; i++) { g.globalAlpha = A ? 0.92 : 1; g.fillStyle = cores[i]; g.beginPath(); g.ellipse(x, y + 4 - i * 2, q * (1 - i * 0.16), Math.min(q * 0.3, r * 0.5) * (1 - i * 0.2), 0, 0, TAU); g.fill(); }
  g.globalAlpha = 1; g.strokeStyle = cores[3]; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 3; i++) { const a = t * 3 + i * TAU / 3, u = q * (0.55 + i * 0.16); g.moveTo(x + Math.cos(a) * u, y + Math.sin(a) * u * 0.3); g.ellipse(x, y, u, u * 0.3, 0, a, a + 1.5); } g.stroke();
  if (!A) { g.fillStyle = cores[3]; g.beginPath(); for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + 0.3, p = q * (0.95 + 0.1 * Math.sin(t * 13 + i * 2)), X = x + Math.cos(a) * p, Y = y + Math.sin(a) * p * 0.3 - Math.abs(Math.sin(t * 9 + i)) * 7; g.moveTo(X - 6, Y + 4); g.lineTo(X, Y - 7); g.lineTo(X + 7, Y + 3); g.closePath(); } g.fill(); }
}
const AGUA = ['#120C2E', '#14506E', '#2A8FA8', '#C9FFF2'], TERRA = ['#120C2E', '#4A3626', '#7E5E38', '#E8CF9A'];
// Aura: anel de vitral no chão, do tamanho exato da área de toque (e.r). Discreta andando, acesa no preparo (vermelha no golpe, lilás na invocação) e na fúria.
const auras = new Map();
function carimboAura(cor) { // 48 cacos com vãos: lê como luz colorida, não como mais um aviso cheio
  let a = auras.get(cor); if (a) return a; a = criarTela(192, 192); const g = a.getContext('2d'); g.translate(96, 96); const r = g.createRadialGradient(0, 0, 30, 0, 0, 90); r.addColorStop(0, cor + '00'); r.addColorStop(0.7, cor + '3A'); r.addColorStop(1, cor + '90'); g.fillStyle = r; g.beginPath(); g.arc(0, 0, 90, 0, TAU); g.fill();
  g.strokeStyle = cor; for (let i = 0; i < 24; i++) { const q = i * TAU / 24; g.lineWidth = i & 1 ? 3 : 6; g.beginPath(); g.arc(0, 0, i & 1 ? 88.5 : 87, q + 0.03, q + TAU / 24 - 0.03); g.stroke(); } auras.set(cor, a); return a;
}
function anel(g, x, y, r, cor, alfa, gira) { if (alfa < 0.02) return; g.save(); g.globalAlpha = Math.min(1, alfa); g.translate(x, y); g.rotate(gira); const q = r * 96 / 90; g.drawImage(carimboAura(cor), -q, -q, q * 2, q * 2); g.restore(); }
function aura(g, e, c, def, t, alfa, suave) {
  const baixo = limitar(1 - c.alt / 40, 0, 1), chega = c.estado === 'entrada' ? limitar(c.prog * 1.6 - 0.5, 0, 1) : 1, v = alfa * chega * (0.25 + 0.75 * baixo), cor = c.f ? def.rimF || '#FF8A6B' : def.aura || def.rim, p = PREPARA[c.estado] || c.prep > 0 ? 1 : 0, invoca = c.estado === 'invoca', pul = Math.sin(t * (5 + c.f * 3)); c.brasa = rumoA(c.brasa || 0, p, 12, c.dt);
  const calma = c.brasa < 1 ? 1 - c.brasa : 0; anel(g, e.x, e.y, e.r, cor, v * (0.4 + 0.24 * c.ft + 0.05 * pul) * (0.35 + 0.65 * calma), t * 0.25);
  if (c.brasa > 0.02) anel(g, e.x, e.y, e.r * (1 + (suave ? 0.01 : 0.03) * Math.sin(t * 15) * c.brasa), invoca ? '#B08CFF' : '#FF4B4F', v * c.brasa * (0.5 + 0.5 * c.prep), -t * 1.2);
  if (c.ft > 0.02) { const q = e.r * (1.55 + 0.07 * pul); g.globalAlpha = (suave ? 0.1 : 0.16) * c.ft * v; g.drawImage(halo(def.rimF || '#FF6A4A'), e.x - q, e.y - q, q * 2, q * 2); g.globalAlpha = 1; }
}
// Entrada: um facho da cor do chefe marca o lugar, a sombra cresce e, no toque, o chão responde com poeira em anel.
function facho(g, e, c, def, t) {
  const k = c.prog, v = Math.min(limitar(k / 0.16, 0, 1), limitar((0.98 - k) / 0.3, 0, 1)); if (v <= 0) return; const cor = def.aura || def.rim, q = e.r * 2.5; g.globalAlpha = 0.5 * v; g.drawImage(halo(cor), e.x - q, e.y - q * 0.6, q * 2, q * 1.5);
  g.fillStyle = cor; for (let i = 0; i < 3; i++) { const w = e.r * (1.25 - i * 0.36), x = e.x + Math.sin(t * 1.3 + i * 2) * 5, y = e.y + e.r * 0.5; g.globalAlpha = 0.09 * v; g.beginPath(); g.moveTo(x - w * 0.5, y - 640); g.lineTo(x + w * 0.5, y - 640); g.lineTo(x + w, y); g.quadraticCurveTo(x, y + w * 0.55, x - w, y); g.closePath(); g.fill(); } g.globalAlpha = 1;
}
function poeiraDeQueda(c, def, z) { const y = c.y + def.chao * z; for (let i = 0; i < 14; i++) { const a = i * TAU / 14, q = Math.cos(a), w = Math.sin(a); emitir(1, c.x + q * def.somb * z * 0.8, y + w * 8, q * aoAcaso(90, 170), w * 34 - 16, 30, aoAcaso(8, 15), 0.75, def.po || '#8A7BC8'); } }
export function topoChefe(e) { const d = DEFS[e.tipo]; return d ? e.y - (e.alt > 0 ? e.alt : 0) + ((d.cx._ || [0, -150])[1]) * e.r / d.r * (1 - (d.enterra ? Math.min(1, e.oculto || 0) : 0)) : e.y - e.r * 2; }

// --- Parado, para carimbos e códex -------------------------------------------------
const PARADO = novoContexto(); PARADO.boca = 0.12; PARADO.t = 0.6; PARADO.resp = 0.2;
let quadro = null; // cópia das partes na escala do retrato: some assim que o código da vez termina, para não pesar na luta
function partesDoRetrato(def, id, esc) {
  if (quadro?.id === id && quadro.esc === esc) return quadro.def; const d = Object.create(def); d.partes = {}; for (const n in def.partes) d.partes[n] = { ...def.partes[n], cor: [], aro: [], luz: [] };
  quadro = { id, esc, def: d }; queueMicrotask(() => { quadro = null; }); return d;
}
// Desenha a pose neutra na transformação atual de g, com o mesmo material e volume da luta.
export function desenharParado(g, id, traco = TRACO, furia = false) {
  const def = DEFS[id]; if (!def) return; const antes = R.vetor, esc = R.esc, T = g.getTransform(); R.vetor = true; R.esc = Math.max(0.5, Math.hypot(T.a, T.b)) / 1.08; R.def = partesDoRetrato(def, id, R.esc); R.g = g; R.modo = 1; R.claro = 0;
  R.o.f = PARADO.f = furia ? 1 : 0; PARADO.ft = PARADO.f; R.o.q = PARADO.q = 0; R.mx = R.my = R.mr = 0; R.msx = R.msy = 1; g.save(); def.pose(R, PARADO); g.restore(); R.vetor = antes; R.esc = esc; R.def = def;
}
