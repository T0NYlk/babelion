// Criaturas em jogo. Cada tipo × variação × quadro vira um carimbo uma única vez; por quadro só há drawImage.
// Os desenhos estão em js/arte/criaturas*.js; aqui ficam o cache, a animação barata e as marcas de estado.
import { TAU, limitar } from '../util.js';
import { INIMIGOS, CHEFES, MENSAGEIRO } from '../dados/inimigos.js';
import { CRIATURAS } from './criaturas.js';
import { cabecaDullahan } from './criaturas_c.js';
import { Pincel } from './criaturas_base.js';
import * as CH from './criaturas_chefes.js'; // chefes articulados (desenharChefe, prepararChefe, topoChefe)
import { CARIMBOS4, veuEm } from './mundo3.js';
import { criarTela, poli, losango, circulo, estrela, teia } from './formas.js';

const QUADROS = 4, ELITE = 1, ALIADO = 2, FASE2 = 4, POSE = 8, TURQUESA = '#3FF5DC';
const TEM_FASE2 = { nagual: 1, puca: 1 }; // chefes também têm
const ENTERRA = { escaravelhoGuerra: 1, naga: 1, cipactli: 1, nagaRei: 1 }; // somem no chão; os demais ficam transparentes
// Segunda silhueta das criaturas da rodada 3: gesto de preparação, asas abertas, cabeça arremessada ou só a barbatana.
// Cada indivíduo tem escala, tom e passo próprios, sorteados do id: o bando se lê como vários, não como um bolo. Só no desenho; o raio de acerto é o mesmo.
const ESCALAS = [0.92, 1, 1.08], TONS = [null, ['#FFB04A', 0.5, 'overlay'], ['#8C90DC', 0.58, 'multiply']]; // o aro do tipo nunca muda: é ele que diz quem é quem
const sorte = (id) => { let h = Math.imul((id | 0) + 1, 0x9E3779B1); h ^= h >>> 15; h = Math.imul(h, 0x85EBCA6B); return (h ^ (h >>> 13)) >>> 0; };
const EM_CARGA = (e) => e.estado === 'carga';
const POSES = { lamassuJovem: (e) => e.asas > 0.5, mushussu: EM_CARGA, sacerdoteNergal: EM_CARGA, banshee: EM_CARGA, dullahanMenor: (e) => e.cab > 0, moo: EM_CARGA, menehune: EM_CARGA, tubaraoEspirito: (e) => e.oculto > 0.5, domovoi: EM_CARGA, leshyJovem: EM_CARGA, rusalka: (e) => e.estado === 'canta' || e.estado === 'carga' };

export class ArteInimigos {
  constructor() { this.suave = false; this.esc = 0; this.cache = Array.from({ length: 16 }, () => new Map()); this.ordem = new Int16Array(256); this.chave = new Float32Array(256); this.yDe = new Float32Array(1024); this.donoY = new Int32Array(1024).fill(-1); this.fila = []; this.area = ''; this.nevoa = false; this.temCabeca = false; }
  preparar(escala) { // refaz o cache quando a tela muda de tamanho
    if (escala === this.esc) return; this.esc = escala; for (const m of this.cache) m.clear(); this.area = ''; this._status(); this.obter('perseguidor'); this.obter('veloz'); CH.prepararChefe?.(null, this.esc);
  }
  // Carimbos da área nova são montados na troca de andar, longe da ação; os da anterior são descartados.
  prepararArea(area) {
    if (!area?.inimigos || area.id === this.area) return; this.area = area.id; this.nevoa = area.perigo === 'nevoa'; this.temCabeca = area.inimigos.includes('dullahanMenor'); for (const m of this.cache) m.clear();
    this.fila.length = 0; for (const t of ['perseguidor', 'veloz', 'mensageiro', ...area.inimigos]) { this.obter(t); if (POSES[t]) this.obter(t, POSE); if (TEM_FASE2[t]) this.obter(t, FASE2); if (t !== 'mensageiro') { this.pedirTons(this.obter(t)); if (POSES[t]) this.pedirTons(this.obter(t, POSE)); if (TEM_FASE2[t]) this.pedirTons(this.obter(t, FASE2)); } }
    if (area.chefe) CH.prepararChefe?.(area.chefe, this.esc);
  }
  obter(tipo, v = 0) {
    const M = this.cache[v], pronto = M.get(tipo); if (pronto) return pronto;
    const b = CRIATURAS[tipo] || CRIATURAS.perseguidor, def = INIMIGOS[tipo] || CHEFES[tipo] || (tipo === 'mensageiro' ? MENSAGEIRO : null), chefe = !!CHEFES[tipo], k = Math.min(4, this.esc * b.u * (chefe ? 1.1 : v & ELITE ? 1.7 : 1.35));
    const aro = (v & ALIADO ? 2.8 : v & ELITE ? 2.6 : chefe ? 2.2 : 1.5) / b.u, traco = (chefe ? 2.4 : 1.5) / b.u, sep = chefe ? 0 : 2 / b.u, m = aro + traco + sep + 1, [x0, y0, x1, y1] = b.caixa, W = x1 - x0 + m * 2, H = y1 - y0 + m * 2;
    const s = { b, r: def ? def.r : 15, u: b.u, x: (x0 - m) * b.u, y: (y0 - m) * b.u, w: W * b.u, h: H * b.u, chao: b.chao * b.u, somb: b.somb * b.u, ritmo: b.ritmo || 8, barra: def?.papel === 'pesado', enterra: !!ENTERRA[tipo], dir: [], claro: [], fora: [], tons: null, pediu: false }; s.tons = [s.dir, s.dir, s.dir];
    s.cru = (f) => { const nu = criarTela(W * k, H * k), g = nu.getContext('2d'), a = f / QUADROS * TAU; g.scale(k, k); g.translate(m - x0, m - y0); b.d(new Pincel(g, traco), { s: Math.sin(a), c: Math.cos(a) }, { fase2: !!(v & FASE2), pose: !!(v & POSE) }); return nu; };
    for (let f = 0; f < QUADROS; f++) {
      const nu = s.cru(f);
      const som = tingir(nu, v & ALIADO ? TURQUESA : v & ELITE ? '#FFCB52' : v & FASE2 && chefe ? '#FF8A6B' : b.rim, 1), c = criarTela(nu.width, nu.height), q = c.getContext('2d'); // aro claro: recorta a criatura do piso escuro
      for (let i = 0; i < 16; i++) q.drawImage(som, Math.cos(i * TAU / 16) * aro * k, Math.sin(i * TAU / 16) * aro * k); q.drawImage(nu, 0, 0);
      s.dir[f] = sep ? this.separar(c, sep * k) : c; s.claro[f] = tingir(c, '#FFF4F0', 0.68);
      if (this.nevoa) { const o = s.fora[f] = criarTela(nu.width, nu.height), w = o.getContext('2d'); w.drawImage(tingir(c, '#D8FFE0', 1), 0, 0); w.globalCompositeOperation = 'destination-out'; w.drawImage(nu, 0, 0); } // só o contorno, para dentro da névoa
    }
    M.set(tipo, s); return s;
  }
  // Filete escuro por fora do aro: some no piso e abre um vão entre dois corpos encostados.
  separar(c, r) { const o = criarTela(c.width, c.height), g = o.getContext('2d'), som = tingir(c, '#0A061E', 1); for (let i = 0; i < 12; i++) g.drawImage(som, Math.cos(i * TAU / 12) * r, Math.sin(i * TAU / 12) * r); g.drawImage(c, 0, 0); return o; }
  // Os outros dois tons do corpo, por cima do carimbo pronto. Só para criaturas comuns. Entram numa fila e saem um tipo por quadro, ainda sob a cortina: a troca de andar não engasga.
  pedirTons(s) { if (!s.pediu) { s.pediu = true; this.fila.push(s); } return s.tons; }
  tingirTons(s) {
    for (let i = 1; i < TONS.length; i++) { const T = []; for (let f = 0; f < QUADROS; f++) { const nu = s.cru(f), c = criarTela(nu.width, nu.height), g = c.getContext('2d'); g.drawImage(s.dir[f], 0, 0); g.drawImage(tingir(nu, ...TONS[i]), 0, 0); T.push(c); } s.tons[i] = T; }
  }
  _status() {
    { const q = Math.min(4, this.esc * 1.6), c = criarTela(56 * q, 60 * q), h = criarTela(56 * q, 60 * q), a = h.getContext('2d'), b = c.getContext('2d'); a.scale(q, q); a.translate(27, 36); cabecaDullahan(new Pincel(a, 2)); const som = tingir(h, '#FF6B5E', 1); for (let i = 0; i < 16; i++) b.drawImage(som, Math.cos(i * TAU / 16) * 2.6 * q, Math.sin(i * TAU / 16) * 2.6 * q); b.drawImage(h, 0, 0); this.cabeca = c; }
    const k = this.esc, R = 32, nova = (f) => { const c = criarTela(R * 2 * k, R * 2 * k), g = c.getContext('2d'); g.scale(k, k); g.translate(R, R); g.lineJoin = 'round'; f(g); return c; }, halo = (c, n = 14) => nova((g) => { estrela(g, 0, 0, 31, 22, n); g.globalAlpha = 0.4; g.fillStyle = c; g.fill(); g.globalAlpha = 1; g.strokeStyle = c; g.lineWidth = 2; g.stroke(); });
    this.portal = nova((g) => { g.scale(30, 30); CARIMBOS4.portalMiolo(g, '#FFC93C'); circulo(g, 0, 0, 0.97); g.strokeStyle = '#FFE9A8'; g.lineWidth = 0.09; g.stroke(); });
    this.raios = nova((g) => { for (const [r, n, a] of [[31, 9, 0.3], [24, 18, 0.34]]) { estrela(g, 0, 0, r, r * 0.45, n); g.fillStyle = `rgba(255,201,60,${a})`; g.fill(); } });
    this.brilho = nova((g) => { estrela(g, 0, 0, 30, 9, 4); g.fillStyle = '#FFD76B'; g.fill(); estrela(g, 0, 0, 17, 5, 4); g.fillStyle = '#FFFFFF'; g.fill(); });
    this.asas = nova((g) => { for (let i = -3; i <= 3; i++) { const y = i * 8.4, x = 6 - Math.abs(i) * 2.6; g.beginPath(); g.moveTo(x - 8, y * 0.94 - 4); g.quadraticCurveTo(x + 9, y - 6, x + 12, y); g.quadraticCurveTo(x + 9, y + 6, x - 8, y * 0.94 + 4); g.closePath(); g.strokeStyle = '#120C2E'; g.lineWidth = 2.6; g.stroke(); g.fillStyle = i % 2 ? '#F2C24A' : '#3A6FE0'; g.fill(); } g.strokeStyle = '#FFF0B8'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(11, -28); g.quadraticCurveTo(24, 0, 11, 28); g.stroke(); }); // muralha de penas do Lamassu: cobre o que de fato barra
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
  // Altura usada só para ordenar: acompanha o y com 4 de folga, para dois vizinhos que tremem lado a lado não trocarem de frente a cada quadro.
  altura(e) { const i = e.id & 1023, y = e.y + e.r, M = this.yDe; if (this.donoY[i] !== e.id) { this.donoY[i] = e.id; return M[i] = y; } return M[i] = limitar(M[i], y - 4, y + 4); }
  // Desenha de cima para baixo na tela (y crescente) para a sobreposição ficar natural; no empate vale o id, não a posição no pool.
  desenhar(g, P, t, x0, y0, x1, y1, nevoa = 0, px = 0, py = 0) {
    this.forcaNevoa = nevoa; this.px = px; this.py = py; if (this.fila.length) this.tingirTons(this.fila.shift()); const O = this.ordem, K = this.chave; let n = 0;
    for (let i = 0; i < P.n && n < 255; i++) {
      const e = P.itens[i]; if (!e.vivo) continue; const mx = e.chefe ? 240 : 90; if (e.x < x0 - mx || e.x > x1 + mx || e.y < y0 - mx || e.y > y1 + mx + 60) continue;
      const y = this.altura(e); let k = n++ - 1; while (k >= 0 && (K[k] > y || (K[k] === y && P.itens[O[k]].id > e.id))) { K[k + 1] = K[k]; O[k + 1] = O[k]; k--; } K[k + 1] = y; O[k + 1] = i;
    }
    for (let i = 0; i < n; i++) this.um(g, P.itens[O[i]], t);
    if (this.temCabeca) this.cabecas(g, P, t);
    g.globalAlpha = 1;
  }
  // Cabeça arremessada do Dullahan menor: fere na volta, então vai por cima de todos, mesmo com o dono longe ou na névoa.
  cabecas(g, P, t) {
    for (let i = 0; i < P.n; i++) {
      const e = P.itens[i]; if (!e.vivo || !(e.cab > 0) || e.tipo !== 'dullahanMenor') continue; const volta = e.cab === 3, r = 21 * (volta ? 1.12 : 1), x = e.cabX, y = e.cabY - (e.cabAlt || 0);
      g.globalAlpha = 0.9; g.drawImage(this.sombra, x - 15, e.cabY - 11, 30, 30);
      if (volta || e.cab === 1) { const a = Math.atan2(e.y - e.cabY, e.x - e.cabX) + (volta ? 0 : Math.PI), c = Math.cos(a), s = Math.sin(a); g.strokeStyle = volta ? '#FF6B5E' : '#9BF06A'; g.lineCap = 'round'; for (let k = 0; k < 3; k++) { const o = (k - 1) * 8, l = 24 + Math.sin(t * 30 + k * 2) * 7; g.globalAlpha = 0.75 - k * 0.12; g.lineWidth = 5 - k; g.beginPath(); g.moveTo(x - s * o - c * 9, y + c * o - s * 9); g.lineTo(x - s * o - c * l, y + c * o - s * l); g.stroke(); } }
      else { const a = 19 + Math.sin(t * 10) * 2; g.globalAlpha = 0.9; g.strokeStyle = '#FF6B5E'; g.lineWidth = 2.6; circulo(g, x, y - 1, a); g.stroke(); } // parada: pulsa antes de voltar
      g.globalAlpha = 1; g.save(); g.translate(x, y); if (e.cab === 1 || volta) g.rotate(t * (volta ? 9 : 14) * (e.olhar < 0 ? -1 : 1)); g.drawImage(this.cabeca, -r * 0.96, -r * 1.2, r * 2, r * 2.14); g.restore();
    }
  }
  // Mensageiro da Torre: halo que gira, rastro de brilhos e, na saída, o portal que o engole.
  mensageiro(g, e, t) {
    const sai = e.estado === 'some', q = sai ? limitar(1 - e.estT / 1.3, 0, 1) : 0, s = this.obter('mensageiro'), pe = e.y + s.chao, v = Math.hypot(e.vx, e.vy) || 1, y0 = e.y - e.alt - 8, n = this.suave ? 4 : 9;
    g.globalAlpha = 1 - q; g.drawImage(this.sombra, e.x - 13, pe - 13, 26, 26); const a = 50 + Math.sin(t * 4) * 3; g.globalAlpha = 1 - q; g.save(); g.translate(e.x, y0); g.rotate(t * 0.8); g.drawImage(this.raios, -a, -a, a * 2, a * 2); g.restore();
    if (!sai) for (let i = 0; i < n; i++) { const k = (t * 1.3 + i / n) % 1, d = 16 + k * 84 * Math.min(1, v / 90), o = Math.sin(i * 4.1 + t * 2) * (5 + k * 15), r = (1 - k) * (i % 3 ? 6 : 10) + 1; g.globalAlpha = (1 - k) * 0.95; g.drawImage(this.brilho, e.x - e.vx / v * d - e.vy / v * o - r, y0 - e.vy / v * d + e.vx / v * o + k * 10 - r, r * 2, r * 2); }
    if (sai) { const r = 44 * Math.min(1, q * 4) * (q > 0.85 ? (1 - q) / 0.15 : 1); if (r > 0.5) { g.globalAlpha = 1; g.save(); g.translate(e.x, y0); g.scale(0.72, 1); g.rotate(-t * 5); g.drawImage(this.portal, -r, -r, r * 2, r * 2); g.restore(); } }
    const k = sai ? limitar(1 - (q - 0.25) / 0.55, 0, 1) : 1; if (k <= 0.02) return; const i = Math.floor(t * s.ritmo + e.id) % QUADROS, lado = e.olhar < 0 ? -1 : 1, b = Math.sin(t * 5) * 3;
    g.save(); g.translate(e.x, y0 + b); g.scale(lado * k, k); g.rotate(sai ? q * 3 : Math.abs(e.vx) / 1100); g.globalAlpha = 1; g.drawImage(s.dir[i], s.x, s.y + 8, s.w, s.h); if (e.flash > 0) { g.globalAlpha = this.suave ? 0.3 : 0.55; g.drawImage(s.claro[i], s.x, s.y + 8, s.w, s.h); } g.restore(); g.globalAlpha = 1;
    if (e.vida < e.vidaMax && !sai) { const l = 46, x = e.x - l / 2, y = y0 + s.y; g.fillStyle = '#0B0820'; g.fillRect(x - 2, y - 2, l + 4, 8); g.fillStyle = '#FFD76B'; g.fillRect(x, y, l * limitar(e.vida / e.vidaMax, 0, 1), 4); }
  }
  um(g, e, t) {
    if (e.tipo === 'mensageiro' && !(e.nasce > 0)) { this.mensageiro(g, e, t); if (!(e.sono > 0 || e.cego > 0 || e.marca > 0 || e.discordia > 0 || e.gelo > 0 || e.preso > 0 || e.teia > 0 || e.queima > 0)) return; }
    const rig = e.chefe && CH.desenharChefe && !!CH.DEFS?.[e.tipo], so = rig || e.tipo === 'mensageiro', aliado = e.encanto > 0, v = (e.elite && !e.chefe ? ELITE : 0) | (aliado ? ALIADO : 0) | (e.fase2 && (e.chefe || TEM_FASE2[e.tipo]) ? FASE2 : 0) | (POSES[e.tipo]?.(e) ? POSE : 0), s = this.obter(e.tipo, v);
    const comum = !(v & ~(POSE | FASE2)), unico = e.chefe || e.raro || e.elite, h0 = sorte(e.id), z0 = e.r / s.r, z = unico ? z0 : z0 * ESCALAS[h0 % 3], w = s.w * z, h = s.h * z, pe = e.y + s.chao * z0, D = comum && !unico ? this.pedirTons(s)[(h0 >>> 8) % 3] : s.dir, passo = (h0 >>> 16 & 255) / 64, ritmo = s.ritmo * (unico ? 1 : 0.9 + (h0 >>> 24) / 1275), rs = s.somb * z, oculto = e.oculto > 0 && e.tipo !== 'tubaraoEspirito' ? Math.min(1, e.oculto) : 0, alt = e.alt > 0 ? e.alt : 0;
    if (rig) { CH.desenharChefe(g, e, t, this.suave); if (e.nasce > 0 || oculto > 0.7) return; }
    const veu = this.forcaNevoa > 0 && !aliado && !so ? veuEm(this.forcaNevoa, Math.hypot(e.x - this.px, e.y - this.py)) : 0, base = pe - alt - s.chao * z, X = s.x * z, Y = (s.y - s.chao) * z;
    if (!so) {
    if (e.nasce > 0) { // surge do chão por uma fenda
      const k = limitar(1 - e.nasce / 0.5, 0.02, 1), f = Math.min(1, k * 2.2) * rs * 1.25, hh = h * k, i = D[0]; g.globalAlpha = 1; g.drawImage(this.fenda, e.x - f, pe - f, f * 2, f * 2); g.globalAlpha = 0.35 + k * 0.65;
      g.drawImage(i, 0, 0, i.width, Math.max(1, i.height * k), e.x + s.x * z, pe - hh + 2, w, hh); g.globalAlpha = 1; return;
    }
    const visivel = (s.enterra ? 1 : 1 - oculto * 0.86) * (1 - veu * 0.9), kS = 1 - Math.min(0.45, alt * 0.006); // no ar, a sombra encolhe mas fica no chão: é ali que a criatura está
    g.globalAlpha = e.tipo === 'tubaraoEspirito' && e.oculto > 0.5 ? 0 : visivel; g.drawImage(this.sombra, e.x - rs * kS, pe - rs * kS, rs * 2 * kS, rs * 2 * kS);
    if (aliado) { const a = Math.max(22, rs * 1.35) * (1 + Math.sin(t * 5 + e.id) * 0.05); g.drawImage(this.aliado, e.x - a, pe - a * 0.5, a * 2, a); }
    else if (e.elite) { const a = rs * (1.5 + Math.sin(t * 5 + e.id) * 0.06); g.drawImage(this.aura, e.x - a, pe - a * 0.5, a * 2, a); }
    if (e.lento > 0) g.drawImage(this.lento, e.x - rs * 1.15, pe - rs * 1.15, rs * 2.3, rs * 2.3);
    // Preparação visível no chão: carmim = vai atacar, violeta = invoca, verde = cura.
    const est = e.estado, arma = est === 'mira' || est === 'carga';
    if (e.animo > 0) { const a = rs * 1.25, q = t * 7 + e.id; g.strokeStyle = '#7BE36B'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 3; i++) { const b = q + i * TAU / 3; g.moveTo(e.x + Math.cos(b) * a, pe + Math.sin(b) * a * 0.45); g.ellipse(e.x, pe, a, a * 0.45, 0, b, b + 1.1); } g.stroke(); } // apressado pelo Curupira
    if (est === 'sopro') { const a = rs * (1.4 + Math.sin(t * 20) * 0.06); g.drawImage(this.halos.ataca, e.x - a, pe - a * 0.5, a * 2, a); }
    if (est === 'invoca' || est === 'cura' || (e.chefe && arma)) { const a = rs * (1.35 + Math.sin(t * 14) * 0.08); g.drawImage(est === 'cura' ? this.halos.cura : est === 'invoca' ? this.halos.invoca : this.halos.ataca, e.x - a, pe - a * 0.5, a * 2, a); }
    const parado = e.preso > 0 || e.gelo > 0 || e.sono > 0, f = parado ? 0 : Math.floor(t * ritmo * (e.chefe && e.fase2 ? 1.5 : 1) + passo) % QUADROS;
    const treme = arma && !parado ? Math.sin(t * 60) * 1.3 : 0, lado = e.olhar < 0 ? -1 : 1, corre = est === 'investida' ? 1.08 : 1, resp = parado || e.chefe ? 1 + Math.sin(t * 2.2 + e.id) * 0.012 : 1;
    g.save(); g.translate(e.x + treme, base + s.chao * z); g.scale(lado * corre, resp / corre); if (e.cego > 0) g.rotate(Math.sin(t * 7 + e.id) * 0.1);
    g.globalAlpha = visivel;
    if (e.tipo === 'saci' && est === 'investida') { const a = e.r * 2.5, i = this.redemoinho[Math.floor(t * 16) % 3]; g.drawImage(i, -a, -a * 1.75, a * 2, a * 2); }
    else if (s.enterra && oculto > 0.02) { const q = 1 - oculto, i = D[f]; if (q > 0.03) g.drawImage(i, 0, 0, i.width, i.height * q, X, Y + h * oculto, w, h * q); }
    else {
      const clarao = e.flash > 0; // clarão translúcido: nem chefe nem horda atingida em área viram um borrão branco
      if (veu < 0.88 || clarao) g.drawImage(D[f], X, Y, w, h); if (clarao) { g.globalAlpha = (e.chefe ? 0.22 : this.suave ? 0.3 : 0.55) * visivel; g.drawImage(s.claro[f], X, Y, w, h); }
    }
    if (veu > 0.02 && s.fora[f] && !(s.enterra && oculto > 0.3)) { g.globalAlpha = veu; g.drawImage(s.fora[f], X, Y, w, h); }
    g.restore(); g.globalAlpha = 1;
    if (s.enterra && oculto > 0.02) { const a = rs * 1.05 * (0.5 + 0.5 * oculto) * (1 + Math.sin(t * 18) * 0.05); g.drawImage(this.monte, e.x - a, pe - a, a * 2, a * 2); if (oculto > 0.7) return; }
    }
    const topo = rig ? CH.topoChefe(e) : base + s.y * z, meio = e.y - alt;
    if (e.tipo === 'lamassuJovem') { if (e.asas > 0.05 && e.escudoAng !== null && e.escudoAng !== undefined) { const a = e.r * 2.1 * (0.4 + 0.6 * e.asas) * 32 / 29; g.save(); g.translate(e.x + Math.cos(e.escudoAng) * e.r, meio + Math.sin(e.escudoAng) * e.r); g.rotate(e.escudoAng); g.globalAlpha = Math.min(1, e.asas * 1.3); g.drawImage(this.asas, -a * 0.75, -a, a * 1.5, a * 2); g.restore(); g.globalAlpha = 1; } }
    else if (e.escudoAng !== null && e.escudoAng !== undefined) { const a = Math.max(22, e.r * 1.75); g.save(); g.translate(e.x, meio); g.rotate(e.escudoAng); g.drawImage(this.escudo, -a, -a, a * 2, a * 2); g.restore(); }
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
function tingir(c, cor, alfa, modo = '') { const o = criarTela(c.width, c.height), g = o.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = alfa; g.fillStyle = cor; if (modo) g.globalCompositeOperation = modo; g.fillRect(0, 0, o.width, o.height); if (modo) { g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.drawImage(c, 0, 0); } return o; } // modo: mistura que preserva o traço escuro
// Criatura parada num canvas da interface (códex). silhueta = ainda não vista.
export function desenharBicho(c, arte, tipo, silhueta) {
  const s = arte.obter(tipo).dir[0], g = c.getContext('2d'), k = Math.min(c.width / s.width, c.height / s.height), w = s.width * k, h = s.height * k;
  g.clearRect(0, 0, c.width, c.height); g.drawImage(s, (c.width - w) / 2, (c.height - h) / 2, w, h);
  if (silhueta) { g.globalCompositeOperation = 'source-in'; g.fillStyle = '#3A3070'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; }
}
export const TIPOS_DESENHADOS = Object.keys(CRIATURAS);
