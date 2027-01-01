import { ARENA, ESCADA, VISTA_W, PALETA } from '../config.js';
import { limitar, TAU } from '../util.js';
export class Render {
  constructor(canvas) { this.c = canvas; this.g = canvas.getContext('2d'); this.redimensionar(); }
  redimensionar() { const d = Math.min(2, devicePixelRatio || 1); this.dpr = d; this.c.width = innerWidth * d; this.c.height = innerHeight * d; this.esc = this.c.width / VISTA_W; }
  desenhar(j, dt, joy) {
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = PALETA.sombra; g.fillRect(0, 0, this.c.width, this.c.height); if (!j) return;
    const vh = this.c.height / this.esc, p = j.jogador, cx = limitar(p.x - VISTA_W / 2, 0, ARENA.w - VISTA_W), cy = vh >= ARENA.h ? (ARENA.h - vh) / 2 : limitar(p.y - vh * 0.5, 0, ARENA.h - vh);
    g.setTransform(this.esc, 0, 0, this.esc, -cx * this.esc, -cy * this.esc);
    g.fillStyle = PALETA.indigo; g.fillRect(0, 0, ARENA.w, ARENA.h); g.strokeStyle = PALETA.dourado; g.lineWidth = 6; g.strokeRect(ARENA.x0, ARENA.y0, ARENA.x1 - ARENA.x0, ARENA.y1 - ARENA.y0);
    g.fillStyle = PALETA.indigoClaro; g.fillRect(ESCADA.x - ESCADA.w / 2, 60, ESCADA.w, ARENA.y0 - 60);
    g.fillStyle = PALETA.violeta; g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill(); g.strokeStyle = PALETA.branco; g.lineWidth = 2; g.stroke();
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (joy.ativo) { g.strokeStyle = PALETA.dourado; g.beginPath(); g.arc(joy.bx, joy.by, joy.raio, 0, TAU); g.stroke(); g.fillStyle = PALETA.turquesa; g.beginPath(); g.arc(joy.px, joy.py, 18, 0, TAU); g.fill(); }
  }
}
