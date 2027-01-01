// Pincel das criaturas: formas chapadas de pôster, contorno índigo grosso e sombra em um segundo tom, sempre do lado de baixo à direita.
// Só é usado ao montar os carimbos em cache (js/arte/inimigos.js); nada daqui roda por quadro.
import { TAU } from '../util.js';

export const TINTA = '#120C2E', OSSO = '#F3E6C4', OSSO_S = '#BFA277', OURO = '#F0B93A', OURO_S = '#A8741F', BRONZE = '#D08A45', BRONZE_S = '#8A4F26', FERRO = '#8FA0BF', FERRO_S = '#55628A';

export class Pincel {
  constructor(g, traco) {
    this.g = g; this.traco = traco; g.lineJoin = 'round'; g.lineCap = 'round';
    for (const m of ['f', 'q', 't', 'o', 'l', 'e', 'amendoa', 'perna', 'em', 'dente']) this[m] = this[m].bind(this);
  }
  _pinta(P, cor, s, d) {
    const g = this.g; if (this.traco > 0) { g.strokeStyle = TINTA; g.lineWidth = this.traco * 2; g.stroke(P); }
    g.fillStyle = s || cor; g.fill(P); if (!s) return;
    g.save(); g.clip(P); g.translate(-d, -d * 0.8); g.fillStyle = cor; g.fill(P); g.restore();
  }
  f(d, cor, s = null, desloca = 5) { this._pinta(new Path2D(d), cor, s, desloca); }                // caminho SVG
  q(pts, cor, s = null, desloca = 4) { const P = new Path2D(); for (let i = 0; i < pts.length; i += 2) P.lineTo(pts[i], pts[i + 1]); P.closePath(); this._pinta(P, cor, s, desloca); } // polígono
  o(x, y, rx, ry, cor, s = null, rot = 0, desloca = null) { const P = new Path2D(); P.ellipse(x, y, rx, ry, rot, 0, TAU); this._pinta(P, cor, s, desloca ?? Math.min(rx, ry) * 0.35); } // elipse
  // Tubo afilado por pontos (braços, caudas, pescoços): largura w0 → w1.
  t(pts, w0, w1, cor, s = null, desloca = null) {
    const n = pts.length / 2, E = [], D = [], px = (i) => pts[Math.max(0, Math.min(n - 1, i)) * 2], py = (i) => pts[Math.max(0, Math.min(n - 1, i)) * 2 + 1], N = 7;
    for (let i = 0; i < n - 1; i++) for (let k = 0; k <= (i === n - 2 ? N : N - 1); k++) {
      const u = k / N, c = (a, b, cc, d) => 0.5 * (2 * b + (cc - a) * u + (2 * a - 5 * b + 4 * cc - d) * u * u + (3 * b - a - 3 * cc + d) * u * u * u), v = (a, b, cc, d) => 0.5 * ((cc - a) + 2 * (2 * a - 5 * b + 4 * cc - d) * u + 3 * (3 * b - a - 3 * cc + d) * u * u);
      const x = c(px(i - 1), px(i), px(i + 1), px(i + 2)), y = c(py(i - 1), py(i), py(i + 1), py(i + 2)), dx = v(px(i - 1), px(i), px(i + 1), px(i + 2)), dy = v(py(i - 1), py(i), py(i + 1), py(i + 2)), m = Math.hypot(dx, dy) || 1, w = (w0 + (w1 - w0) * (i + u) / (n - 1)) / 2;
      E.push([x - dy / m * w, y + dx / m * w]); D.push([x + dy / m * w, y - dx / m * w]);
    }
    const P = new Path2D(); for (const q of E) P.lineTo(q[0], q[1]); for (let i = D.length - 1; i >= 0; i--) P.lineTo(D[i][0], D[i][1]); P.closePath();
    this._pinta(P, cor, s, desloca ?? Math.max(w0, w1) * 0.28);
  }
  l(d, cor, w = 2) { const g = this.g; g.strokeStyle = cor; g.lineWidth = w; g.stroke(new Path2D(d)); } // traço interno, sem contorno
  e(x, y, rx, ry = rx, rot = 0, cor = '#FFE14D') { // olho aceso
    const g = this.g; g.fillStyle = TINTA; g.beginPath(); g.ellipse(x, y, rx * 1.6, ry * 1.7, rot, 0, TAU); g.fill(); g.fillStyle = cor; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fill(); g.fillStyle = '#FFFFFF'; g.beginPath(); g.ellipse(x + rx * 0.1, y - ry * 0.1, rx * 0.42, ry * 0.42, rot, 0, TAU); g.fill();
  }
  // Olho amendoado com pálpebra e olhar dirigido (dx: -1..1), para rostos de gente e de espíritos.
  amendoa(x, y, w, h, rot = 0, iris = '#3A2216', dx = 0, branco = '#F7EFDC') {
    this.em(x, y, rot, 1, () => { const g = this.g; g.beginPath(); g.moveTo(-w, h * 0.25); g.quadraticCurveTo(0, -h * 1.5, w, -h * 0.1); g.quadraticCurveTo(0, h * 1.2, -w, h * 0.25); g.closePath(); g.fillStyle = branco; g.fill(); g.save(); g.clip(); g.beginPath(); g.ellipse(dx * w * 0.42, -h * 0.1, h * 0.62, h * 0.85, 0, 0, TAU); g.fillStyle = iris; g.fill(); g.restore(); g.beginPath(); g.moveTo(-w * 1.1, h * 0.3); g.quadraticCurveTo(0, -h * 1.6, w * 1.15, -h * 0.15); g.strokeStyle = TINTA; g.lineWidth = 2.3; g.stroke(); });
  }
  // Perna com joelho e pé. pe = 1 aponta para a frente, -1 para trás (curupira, mmoatia).
  perna(x, y, dx, chao, w, cor, s, pe = 1, corPe = cor) {
    const sobe = Math.max(0, dx) * 0.35, yy = chao - sobe; this.t([x, y, x + dx * 0.45 + w * 0.25, (y + yy) / 2, x + dx, yy - w * 0.3], w, w * 0.72, cor, s); this.o(x + dx + pe * w * 0.42, yy - w * 0.22, w * 0.78, w * 0.4, corPe, s, 0, 2);
  }
  em(x, y, rot, esc, fn) { const g = this.g; g.save(); g.translate(x, y); g.rotate(rot); g.scale(esc, Math.abs(esc)); fn(); g.restore(); }
  dente(x, y, w, h, cor = OSSO) { const g = this.g; g.fillStyle = cor; g.beginPath(); g.moveTo(x - w, y); g.lineTo(x + w, y); g.lineTo(x, y + h); g.closePath(); g.fill(); }
}
