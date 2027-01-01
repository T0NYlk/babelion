// Criaturas em jogo. Cada tipo × variação × quadro vira um carimbo uma única vez; por quadro só há drawImage.
// Os desenhos estão em js/arte/criaturas*.js; aqui ficam o cache, a animação barata e as marcas de estado.
import { TAU, limitar } from '../util.js';
import { INIMIGOS, CHEFES } from '../dados/inimigos.js';
import { CRIATURAS } from './criaturas.js';
import { Pincel } from './criaturas_base.js';
import { criarTela, poli, losango, circulo, estrela, teia } from './formas.js';

const QUADROS = 4, ELITE = 1, ALIADO = 2, FASE2 = 4, TURQUESA = '#3FF5DC';
const TEM_FASE2 = { nagual: 1 }; // chefes também têm
const ENTERRA = { escaravelhoGuerra: 1, naga: 1, cipactli: 1, nagaRei: 1 }; // somem no chão; os demais ficam transparentes

export class ArteInimigos {
  constructor() { this.suave = false; this.esc = 0; this.cache = Array.from({ length: 8 }, () => new Map()); this.ordem = new Int16Array(256); this.chave = new Float32Array(256); this.area = ''; }
  preparar(escala) { // refaz o cache quando a tela muda de tamanho
    if (escala === this.esc) return; this.esc = escala; for (const m of this.cache) m.clear(); this.area = ''; this._status(); this.obter('perseguidor'); this.obter('veloz');
  }
  // Carimbos da área nova são montados na troca de andar, longe da ação; os da anterior são descartados.
  prepararArea(area) {
    if (!area?.inimigos || area.id === this.area) return; this.area = area.id; for (const m of this.cache) m.clear();
    for (const t of ['perseguidor', 'veloz', ...area.inimigos]) this.obter(t);
  }
  obter(tipo, v = 0) {
    const M = this.cache[v], pronto = M.get(tipo); if (pronto) return pronto;
    const b = CRIATURAS[tipo] || CRIATURAS.perseguidor, def = INIMIGOS[tipo] || CHEFES[tipo], chefe = !!CHEFES[tipo], k = Math.min(4, this.esc * b.u * (chefe ? 1.1 : v & ELITE ? 1.7 : 1.35));
    const aro = (v & ALIADO ? 2.8 : v & ELITE ? 2.6 : chefe ? 2.2 : 1.5) / b.u, traco = (chefe ? 2.4 : 1.5) / b.u, m = aro + traco + 1, [x0, y0, x1, y1] = b.caixa, W = x1 - x0 + m * 2, H = y1 - y0 + m * 2;
    const s = { b, r: def ? def.r : 15, u: b.u, x: (x0 - m) * b.u, y: (y0 - m) * b.u, w: W * b.u, h: H * b.u, chao: b.chao * b.u, somb: b.somb * b.u, ritmo: b.ritmo || 8, barra: def?.papel === 'pesado', enterra: !!ENTERRA[tipo], dir: [], claro: [] };
    for (let f = 0; f < QUADROS; f++) {
      const nu = criarTela(W * k, H * k), g = nu.getContext('2d'), a = f / QUADROS * TAU; g.scale(k, k); g.translate(m - x0, m - y0); b.d(new Pincel(g, traco), { s: Math.sin(a), c: Math.cos(a) }, { fase2: !!(v & FASE2) });
      const som = tingir(nu, v & ALIADO ? TURQUESA : v & ELITE ? '#FFCB52' : v & FASE2 && chefe ? '#FF8A6B' : b.rim, 1), c = criarTela(nu.width, nu.height), q = c.getContext('2d'); // aro claro: recorta a criatura do piso escuro
      for (let i = 0; i < 16; i++) q.drawImage(som, Math.cos(i * TAU / 16) * aro * k, Math.sin(i * TAU / 16) * aro * k); q.drawImage(nu, 0, 0);
      s.dir[f] = c; s.claro[f] = tingir(c, '#FFF4F0', 0.68);
    }
    M.set(tipo, s); return s;
  }
  _status() {
    const k = this.esc, R = 32, nova = (f) => { const c = criarTela(R * 2 * k, R * 2 * k), g = c.getContext('2d'); g.scale(k, k); g.translate(R, R); g.lineJoin = 'round'; f(g); return c; }, halo = (c, n = 14) => nova((g) => { estrela(g, 0, 0, 31, 22, n); g.globalAlpha = 0.4; g.fillStyle = c; g.fill(); g.globalAlpha = 1; g.strokeStyle = c; g.lineWidth = 2; g.stroke(); });
    this.sombra = nova((g) => { g.scale(1, 0.42); circulo(g, 0, 0, 30); g.fillStyle = 'rgba(4,2,16,.55)'; g.fill(); });
    this.aura = nova((g) => { estrela(g, 0, 0, 31, 23, 12); g.fillStyle = 'rgba(240,185,58,.34)'; g.fill(); g.strokeStyle = '#FFD36E'; g.lineWidth = 2.4; g.stroke(); circulo(g, 0, 0, 20); g.lineWidth = 1.4; g.stroke(); });
    this.halos = { cura: halo('#5FE39A'), invoca: halo('#B08CFF'), ataca: halo('#FF4B4F') };
    this.aliado = nova((g) => { circulo(g, 0, 0, 29); g.fillStyle = 'rgba(46,196,182,.32)'; g.fill(); g.strokeStyle = '#06363F'; g.lineWidth = 5; g.stroke(); g.strokeStyle = TURQUESA; g.lineWidth = 2.8; g.stroke(); g.fillStyle = TURQUESA; for (let i = 0; i < 6; i++) { const a = i * TAU / 6; losango(g, Math.cos(a) * 21, Math.sin(a) * 21, 4); g.fill(); } });
    this.redemoinho = [0, 1, 2].map((f) => nova((g) => { g.lineCap = 'round'; for (let i = 0; i < 6; i++) { const y = 24 - i * 9.5, w = 7 + i * 4, x = Math.sin(f * 2.1 + i * 0.9) * 3.5; for (const [l, c] of [[11, '#120C2E'], [6.5, i % 2 ? '#D9B98A' : '#F3E6C4']]) { g.beginPath(); g.ellipse(x, y, w, 4, 0, f * 2.1 + i, f * 2.1 + i + 5); g.strokeStyle = c; g.lineWidth = l; g.stroke(); } } poli(g, [-7, -22, 9, -22, 14, -31, 2, -30], '#E0352F'); })); // o saci dentro do vento, só o gorro de fora
    this.teia = nova((g) => { g.strokeStyle = '#F1E8FF'; g.lineWidth = 1.7; teia(g, 0, 0, 27, 8, 3); g.stroke(); });
    this.preso = nova((g) => { g.strokeStyle = '#2A1260'; g.lineWidth = 6; circulo(g, 0, 0, 24); g.stroke(); g.strokeStyle = '#D9BEFF'; g.lineWidth = 2.6; g.setLineDash([9, 5]); circulo(g, 0, 0, 24); g.stroke(); });
    this.lento = nova((g) => { g.scale(1, 0.45); g.strokeStyle = '#9CC8FF'; g.lineWidth = 2.6; circulo(g, 0, 0, 27); g.stroke(); g.fillStyle = 'rgba(120,170,255,.16)'; g.fill(); g.lineWidth = 4; g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * TAU / 4; g.moveTo(Math.cos(a) * 27, Math.sin(a) * 27); g.lineTo(Math.cos(a) * 18, Math.sin(a) * 18); } g.stroke(); });
    this.bloco = nova((g) => { const P = [-20, 26, -28, 4, -19, -18, -6, -12, 1, -29, 12, -15, 22, -19, 28, 6, 19, 26]; poli(g, P, 'rgba(150,215,255,.5)'); g.strokeStyle = '#1E4C8F'; g.lineWidth = 4; g.stroke(); g.strokeStyle = '#E9FAFF'; g.lineWidth = 2; g.stroke(); g.beginPath(); g.moveTo(-14, -6); g.lineTo(-18, 10); g.moveTo(-8, -2); g.lineTo(-11, 12); g.moveTo(14, -6); g.lineTo(18, 8); g.moveTo(1, -20); g.lineTo(2, -8); g.lineWidth = 2.4; g.stroke(); });
    this.fogo = nova((g) => { poli(g, [-9, 14, -12, 2, -5, -4, -3, -17, 5, -8, 11, -2, 9, 14], '#FF8A2B'); poli(g, [-4, 14, -6, 5, 0, -5, 6, 4, 4, 14], '#FFE48A'); });
    this.fenda = nova((g) => { g.scale(1, 0.5); estrela(g, 0, 0, 29, 17, 8); g.fillStyle = '#05020F'; g.fill(); g.strokeStyle = '#B79CFF'; g.lineWidth = 2.5; g.stroke(); });
    this.monte = nova((g) => { for (const [x, y, w, h, c] of [[0, 2, 29, 13, '#120C2E'], [0, 1, 26, 10, '#6E5334'], [-5, -1, 17, 7, '#A8834F']]) { g.beginPath(); g.ellipse(x, y, w, h, 0, 0, TAU); g.fillStyle = c; g.fill(); } g.strokeStyle = '#F3DDA6'; g.lineWidth = 2; g.beginPath(); g.moveTo(-15, 1); g.lineTo(-6, -4); g.lineTo(2, 0); g.lineTo(11, -5); g.stroke(); for (const [x, y] of [[-24, -7], [-13, -13], [5, -14], [20, -9]]) poli(g, [x - 3, y + 3, x, y - 4, x + 4, y + 2], '#C9A468'); }); // terra revolta de quem está enterrado
    this.escudo = nova((g) => { const A = 0.95; g.lineCap = 'round'; for (const [w, c, r] of [[13, '#120C2E', 24], [9, '#D08A45', 24], [2.4, '#FFE9B8', 27]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, -A, A); g.stroke(); } for (const a of [-0.55, 0, 0.55]) { losango(g, Math.cos(a) * 23.5, Math.sin(a) * 23.5, 3.2); g.fillStyle = '#7A2230'; g.fill(); } });
    // Marcas sobre a cabeça: cada uma com silhueta própria, não só cor.
    const Z = (g, x, y, t, c) => { g.strokeStyle = c; g.beginPath(); g.moveTo(x - t, y - t); g.lineTo(x + t, y - t); g.lineTo(x - t, y + t); g.lineTo(x + t, y + t); g.stroke(); };
    this.iSono = nova((g) => { g.lineCap = 'round'; for (const [w, c] of [[11, '#1B1248'], [5.5, '#E3DAFF']]) { g.lineWidth = w; Z(g, -8, 9, 10, c); g.lineWidth = w * 0.8; Z(g, 16, -12, 6.5, c); } });
    this.iCego = nova((g) => { g.beginPath(); g.moveTo(-28, 0); g.quadraticCurveTo(0, -25, 28, 0); g.quadraticCurveTo(0, 25, -28, 0); g.fillStyle = '#F5EFE0'; g.fill(); g.strokeStyle = '#120C2E'; g.lineWidth = 5; g.stroke(); circulo(g, 0, 0, 8); g.fillStyle = '#8E86B5'; g.fill(); g.lineCap = 'round'; for (const [w, c] of [[12, '#120C2E'], [6, '#FFC247']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(-20, 20); g.lineTo(20, -20); g.stroke(); } });
    this.iMarca = nova((g) => { poli(g, [0, 30, -9, 16, 9, 16], '#FFCB52'); g.strokeStyle = '#120C2E'; g.lineWidth = 4; g.stroke(); g.beginPath(); g.moveTo(-29, -2); g.quadraticCurveTo(0, -30, 29, -2); g.quadraticCurveTo(0, 24, -29, -2); g.fillStyle = '#FFCB52'; g.fill(); g.lineWidth = 5; g.stroke(); circulo(g, 0, -3, 10); g.fillStyle = '#12A594'; g.fill(); g.beginPath(); g.ellipse(0, -3, 3, 9, 0, 0, TAU); g.fillStyle = '#120C2E'; g.fill(); });
    this.iEncanto = nova((g) => { g.beginPath(); g.moveTo(0, 26); g.bezierCurveTo(-40, 0, -25, -32, 0, -13); g.bezierCurveTo(25, -32, 40, 0, 0, 26); g.closePath(); g.strokeStyle = '#06363F'; g.lineWidth = 8; g.stroke(); g.fillStyle = TURQUESA; g.fill(); g.fillStyle = '#FFFFFF'; g.beginPath(); g.ellipse(-12, -8, 5, 7, 0.7, 0, TAU); g.fill(); });
    this.iDiscordia = nova((g) => { g.beginPath(); g.moveTo(0, -9); g.bezierCurveTo(-34, -24, -32, 24, -8, 25); g.quadraticCurveTo(0, 21, 8, 25); g.bezierCurveTo(32, 24, 34, -24, 0, -9); g.strokeStyle = '#3A0A1C'; g.lineWidth = 7; g.stroke(); g.fillStyle = '#FFC93C'; g.fill(); g.lineWidth = 4; g.beginPath(); g.moveTo(0, -9); g.lineTo(3, -20); g.stroke(); poli(g, [4, -17, 18, -27, 17, -14], '#5FC46A'); poli(g, [3, -8, -6, 6, 1, 7, -4, 22, 10, 2, 2, 1], '#C1272D'); }); // maçã rachada por um raio
  }
  // Desenha de cima para baixo na tela (y crescente) para a sobreposição ficar natural.
  desenhar(g, P, t, x0, y0, x1, y1) {
    const O = this.ordem, K = this.chave; let n = 0;
    for (let i = 0; i < P.n && n < 255; i++) {
      const e = P.itens[i]; if (!e.vivo) continue; const mx = e.chefe ? 170 : 90; if (e.x < x0 - mx || e.x > x1 + mx || e.y < y0 - mx || e.y > y1 + mx + 60) continue;
      const y = e.y + e.r; let k = n++ - 1; while (k >= 0 && K[k] > y) { K[k + 1] = K[k]; O[k + 1] = O[k]; k--; } K[k + 1] = y; O[k + 1] = i;
    }
    for (let i = 0; i < n; i++) this.um(g, P.itens[O[i]], t);
    g.globalAlpha = 1;
  }
  um(g, e, t) {
    const aliado = e.encanto > 0, v = (e.elite && !e.chefe ? ELITE : 0) | (aliado ? ALIADO : 0) | (e.fase2 && (e.chefe || TEM_FASE2[e.tipo]) ? FASE2 : 0), s = this.obter(e.tipo, v);
    const z = e.r / s.r, w = s.w * z, h = s.h * z, pe = e.y + s.chao * z, rs = s.somb * z, oculto = e.oculto > 0 ? Math.min(1, e.oculto) : 0, alt = e.alt > 0 ? e.alt : 0;
    if (e.nasce > 0) { // surge do chão por uma fenda
      const k = limitar(1 - e.nasce / 0.5, 0.02, 1), f = Math.min(1, k * 2.2) * rs * 1.25, hh = h * k, i = s.dir[0]; g.globalAlpha = 1; g.drawImage(this.fenda, e.x - f, pe - f, f * 2, f * 2); g.globalAlpha = 0.35 + k * 0.65;
      g.drawImage(i, 0, 0, i.width, Math.max(1, i.height * k), e.x + s.x * z, pe - hh + 2, w, hh); g.globalAlpha = 1; return;
    }
    const visivel = s.enterra ? 1 : 1 - oculto * 0.86, kS = 1 - Math.min(0.45, alt * 0.006); // no ar, a sombra encolhe mas fica no chão: é ali que a criatura está
    g.globalAlpha = visivel; g.drawImage(this.sombra, e.x - rs * kS, pe - rs * kS, rs * 2 * kS, rs * 2 * kS);
    if (aliado) { const a = Math.max(22, rs * 1.35) * (1 + Math.sin(t * 5 + e.id) * 0.05); g.drawImage(this.aliado, e.x - a, pe - a * 0.5, a * 2, a); }
    else if (e.elite) { const a = rs * (1.5 + Math.sin(t * 5 + e.id) * 0.06); g.drawImage(this.aura, e.x - a, pe - a * 0.5, a * 2, a); }
    if (e.lento > 0) g.drawImage(this.lento, e.x - rs * 1.15, pe - rs * 1.15, rs * 2.3, rs * 2.3);
    // Preparação visível no chão: carmim = vai atacar, violeta = invoca, verde = cura.
    const est = e.estado, arma = est === 'mira' || est === 'carga';
    if (e.animo > 0) { const a = rs * 1.25, q = t * 7 + e.id; g.strokeStyle = '#7BE36B'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 3; i++) { const b = q + i * TAU / 3; g.moveTo(e.x + Math.cos(b) * a, pe + Math.sin(b) * a * 0.45); g.ellipse(e.x, pe, a, a * 0.45, 0, b, b + 1.1); } g.stroke(); } // apressado pelo Curupira
    if (est === 'sopro') { const a = rs * (1.4 + Math.sin(t * 20) * 0.06); g.drawImage(this.halos.ataca, e.x - a, pe - a * 0.5, a * 2, a); }
    if (est === 'invoca' || est === 'cura' || (e.chefe && arma)) { const a = rs * (1.35 + Math.sin(t * 14) * 0.08); g.drawImage(est === 'cura' ? this.halos.cura : est === 'invoca' ? this.halos.invoca : this.halos.ataca, e.x - a, pe - a * 0.5, a * 2, a); }
    const parado = e.preso > 0 || e.gelo > 0 || e.sono > 0, f = parado ? 0 : Math.floor(t * s.ritmo * (e.chefe && e.fase2 ? 1.5 : 1) + e.id * 0.7) % QUADROS;
    const treme = arma && !parado ? Math.sin(t * 60) * 1.3 : 0, lado = e.olhar < 0 ? -1 : 1, corre = est === 'investida' ? 1.08 : 1, resp = parado || e.chefe ? 1 + Math.sin(t * 2.2 + e.id) * 0.012 : 1, base = pe - alt - s.chao * z;
    g.save(); g.translate(e.x + treme, base + s.chao * z); g.scale(lado * corre, resp / corre); if (e.cego > 0) g.rotate(Math.sin(t * 7 + e.id) * 0.1);
    const X = s.x * z, Y = (s.y - s.chao) * z;
    if (e.tipo === 'saci' && est === 'investida') { const a = e.r * 2.5, i = this.redemoinho[Math.floor(t * 16) % 3]; g.drawImage(i, -a, -a * 1.75, a * 2, a * 2); }
    else if (s.enterra && oculto > 0.02) { const q = 1 - oculto, i = s.dir[f]; if (q > 0.03) g.drawImage(i, 0, 0, i.width, i.height * q, X, Y + h * oculto, w, h * q); }
    else {
      const clarao = e.flash > 0; // clarão translúcido: nem chefe nem horda atingida em área viram um borrão branco
      g.drawImage(s.dir[f], X, Y, w, h); if (clarao) { g.globalAlpha = (e.chefe ? 0.22 : this.suave ? 0.3 : 0.55) * visivel; g.drawImage(s.claro[f], X, Y, w, h); }
    }
    g.restore(); g.globalAlpha = 1;
    if (s.enterra && oculto > 0.02) { const a = rs * 1.05 * (0.5 + 0.5 * oculto) * (1 + Math.sin(t * 18) * 0.05); g.drawImage(this.monte, e.x - a, pe - a, a * 2, a * 2); if (oculto > 0.7) return; }
    const topo = base + s.y * z, meio = e.y - alt;
    if (e.escudoAng !== null && e.escudoAng !== undefined) { const a = Math.max(22, e.r * 1.75); g.save(); g.translate(e.x, meio); g.rotate(e.escudoAng); g.drawImage(this.escudo, -a, -a, a * 2, a * 2); g.restore(); }
    if (e.teia > 0) { const a = e.chefe ? 40 : Math.max(20, Math.min(w, h) * 0.55); g.globalAlpha = e.chefe ? 0.6 : 0.8; g.drawImage(this.teia, e.x - a, meio - a * 0.9, a * 2, a * 2); g.globalAlpha = 1; }
    if (e.preso > 0) { const a = Math.min(w, h) * 0.6; g.drawImage(this.preso, e.x - a, meio - a, a * 2, a * 2); }
    if (e.gelo > 0) { const a = Math.min(w, h) * 0.6; g.drawImage(this.bloco, e.x - a, pe - alt - a * 1.85, a * 2, a * 2); }
    if (e.queima > 0) { const a = 13 * Math.min(1.8, e.r / 15) * (1 + Math.sin(t * 22 + e.id) * 0.14); g.drawImage(this.fogo, e.x - a * 0.4, meio - e.r * 0.8 - a, a * 2, a * 2); g.drawImage(this.fogo, e.x - a * 1.7, meio - a * 0.5, a * 1.5, a * 1.5); }
    let y = topo + 2;
    if (!e.chefe && e.vida < e.vidaMax && (e.elite || s.barra)) { const l = Math.max(34, w * 0.5), x = e.x - l / 2; g.fillStyle = '#0B0820'; g.fillRect(x - 2, y - 8, l + 4, 8); g.fillStyle = aliado ? TURQUESA : e.elite ? '#E8B84B' : '#FF7BA8'; g.fillRect(x, y - 6, l * limitar(e.vida / e.vidaMax, 0, 1), 4); y -= 10; }
    const n = (e.sono > 0) + (e.cego > 0) + (e.marca > 0) + (aliado) + (e.discordia > 0); if (!n) return;
    const a = e.chefe ? 17 : 12.5; let x = e.x - (n - 1) * a; y -= a - 2 + Math.sin(t * 4 + e.id) * 1.6;
    if (aliado) { const q = a * (1 + Math.max(0, Math.sin(t * 6)) * 0.16); g.drawImage(this.iEncanto, x - q, y - q, q * 2, q * 2); x += a * 2; }
    if (e.discordia > 0) { g.drawImage(this.iDiscordia, x - a, y - a, a * 2, a * 2); x += a * 2; }
    if (e.marca > 0) { const q = a * 1.1; g.drawImage(this.iMarca, x - q, y - q, q * 2, q * 2); x += a * 2; }
    if (e.cego > 0) { g.drawImage(this.iCego, x - a, y - a, a * 2, a * 2); x += a * 2; }
    if (e.sono > 0) g.drawImage(this.iSono, x - a, y - a + Math.sin(t * 2 + e.id) * 2, a * 2, a * 2);
  }
}
function tingir(c, cor, alfa) { const o = criarTela(c.width, c.height), g = o.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = alfa; g.fillStyle = cor; g.fillRect(0, 0, o.width, o.height); return o; }
// Criatura parada num canvas da interface (códex). silhueta = ainda não vista.
export function desenharBicho(c, arte, tipo, silhueta) {
  const s = arte.obter(tipo).dir[0], g = c.getContext('2d'), k = Math.min(c.width / s.width, c.height / s.height), w = s.width * k, h = s.height * k;
  g.clearRect(0, 0, c.width, c.height); g.drawImage(s, (c.width - w) / 2, (c.height - h) / 2, w, h);
  if (silhueta) { g.globalCompositeOperation = 'source-in'; g.fillStyle = '#3A3070'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; }
}
export const TIPOS_DESENHADOS = Object.keys(CRIATURAS);
