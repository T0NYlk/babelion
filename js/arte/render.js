// Orquestra o desenho: câmera, ordem das camadas, joystick e transições. Não altera o estado do jogo.
import { ARENA, ESCADA, VISTA_W, PALETA } from '../config.js';
import { limitar, TAU } from '../util.js';
import { definirJanela, pontoNaTela } from '../camera.js';
import { criarTela, losango, circulo } from './formas.js';
import { desenharOndas, desenharAltos3, desenharEvento, rotularEvento, indicarEvento } from './nivel3.js';
import { paletaDaArea, TOPO, BASE, LAMPADAS, ABERTO, construirArena, construirAberto, construirHalo, desenharChama, desenharSetas, desenharAr, desenharCeu } from './arena.js';
import { desenharCacador, desenharCacadorVivo, silhueta, limparSilhuetas, VESTES } from './cacador.js';
import { ArteInimigos } from './inimigos.js';
import { ArteEfeitos } from './efeitos.js';
import { desenharNevoa, desenharNevasca, desenharTempestade } from './mundo3.js';
import { desenharAura, desenharRastro, limparRastro } from './cosmeticos.js';
import { desenharCena } from './cena.js';
import { CenaTitulo } from './titulo.js';

const N_RASTRO = 7;
export class Render {
  constructor(canvas) {
    this.c = canvas; this.g = canvas.getContext('2d', { alpha: false }); this.t = 0; this.jogoVisto = null;
    this.bichos = new ArteInimigos(); this.fx = new ArteEfeitos(); this.cena = new CenaTitulo();
    this.rastro = new Float32Array(N_RASTRO * 4); this.iRastro = 0; this.rastroT = 0; this.andar = 0; this.luz = 0;
    this.clima = 0; this.modo = ''; this.zoom = 0; this.qualidade = 1; this.lentidao = 0; this.tremor = 1; this.reduzido = false;
    this.est = { t: 0, andar: 0, olhar: 1, costas: false, vx: 0, estica: 0, ouro: false, skin: '' };
    this.redimensionar();
  }
  redimensionar() {
    const d = Math.max(Math.min(1, devicePixelRatio || 1), Math.min(2, devicePixelRatio || 1) * this.qualidade); this.dpr = d; const w = Math.round(innerWidth * d), h = Math.round(innerHeight * d);
    if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; }
    this.esc = Math.min(w / VISTA_W, h / 884); // em telas deitadas mostra mais largura em vez de cortar a altura
    this.palAtual = null; limparSilhuetas(); this.bichos.preparar(this.esc); this.fx.preparar(this.esc);
    const v = this.vinheta = criarTela(64, 112), g = v.getContext('2d'), gr = g.createRadialGradient(32, 56, 26, 32, 56, 64); gr.addColorStop(0, 'rgba(193,39,45,0)'); gr.addColorStop(1, 'rgba(193,39,45,.85)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 112);
  }
  definirConfig(c) { this.tremor = c.tremor ?? 1; this.reduzido = this.fx.reduzido = this.bichos.suave = !!c.efeitosReduzidos; this.fx.daltonico = !!c.daltonico; }
  // Resolução adaptativa: mede quadros lentos durante a ação e reduz a nitidez na próxima troca de andar ou tela.
  medir(dt) { this.lentidao = limitar(this.lentidao + (dt > 0.0215 ? dt : -dt * 1.5), 0, 4); }
  ajustarQualidade() { if (this.lentidao > 2.5 && this.qualidade > 0.55) { this.qualidade -= 0.2; this.lentidao = 0; this.redimensionar(); } }
  cenario(area, intensidade) { // monta piso, portal e carimbos das criaturas da área na cortina, antes de o combate começar
    const id = area?.id || 'grega'; if (this.palAtual === id && this.intAtual === intensidade) return; this.palAtual = id; this.intAtual = intensidade; this.pal = paletaDaArea(id, intensidade); if (area) this.bichos.prepararArea(area);
    this.escArena = Math.min(1.5, this.esc); this.arena = construirArena(this.pal, this.escArena); this.aberto = construirAberto(this.pal, this.escArena); this.haloChama = construirHalo(this.pal.chama);
  }
  desenhar(j, dt, joy) {
    const g = this.g, W = this.c.width, H = this.c.height; this.t += dt; const t = this.t; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
    if (!j) { this.jogoVisto = null; this.cena.desenhar(g, W, H, dt, this.dpr); return; }
    this.cenario(j.andar.area, j.andar.intensidade || 0);
    const e = this.esc, p = j.jogador, vw = W / e, vh = H / e, cam = j.vista; definirJanela(j, vw, vh); // a câmera anda na lógica (js/camera.js)
    if (this.jogoVisto !== j) { this.jogoVisto = j; this.rastro.fill(0); limparRastro(); this.clima = this.zoom = 0; }
    const forca = this.tremor * j.tremor * j.tremor * 11, cx = cam.x + Math.sin(t * 71) * forca, cy = cam.y + Math.cos(t * 83) * forca;
    // Vitória sobre o chefe: a imagem se aproxima de leve do lugar da queda. Só no desenho; a câmera da lógica não muda.
    const cena = j.cena, vence = cena?.tipo === 'vitoria' && !this.reduzido, alvoZ = vence ? 0.09 * Math.min(1, cena.t / 0.35, Math.max(0, (cena.dur - cena.t) / 0.4)) : 0; this.zoom += (alvoZ - this.zoom) * Math.min(1, dt * 9); if (this.zoom < 0.001) this.zoom = 0;
    const ze = e * (1 + this.zoom), fx0 = cena ? limitar(cena.x ?? cx + vw / 2, cx, cx + vw) : cx + vw / 2, fy0 = cena ? limitar(cena.y ?? cy + vh / 2, cy, cy + vh) : cy + vh / 2;
    // piso em cache
    g.fillStyle = this.pal.vazio; g.fillRect(0, 0, W, H); g.setTransform(ze, 0, 0, ze, (fx0 - cx) * e - fx0 * ze, (fy0 - cy) * e - fy0 * ze);
    const s = this.escArena, x0 = Math.max(0, cx), y0 = Math.max(-TOPO, cy), x1 = Math.min(ARENA.w, cx + vw), y1 = Math.min(ARENA.h + BASE, cy + vh);
    if (x1 > x0 && y1 > y0) g.drawImage(this.arena, x0 * s, (y0 + TOPO) * s, (x1 - x0) * s, (y1 - y0) * s, x0, y0, x1 - x0, y1 - y0);
    this.luz += ((j.andar.escadaAberta ? 1 : 0) - this.luz) * Math.min(1, dt * 4);
    if (this.luz > 0.01) { g.globalAlpha = this.luz * (0.9 + Math.sin(t * 3.4) * 0.1); g.drawImage(this.aberto, ABERTO.x, ABERTO.y, ABERTO.w, ABERTO.h); g.globalAlpha = 1; if (cy < 300) desenharSetas(g, t); }
    if (cy < 40 && !this.reduzido) desenharCeu(g, this.pal.nome, t);
    for (const b of LAMPADAS) { if (b[1] < cy - 60 || b[1] > cy + vh + 60) continue; const r = 78 + Math.sin(t * 9 + b[0]) * 4; g.globalAlpha = 0.3; g.drawImage(this.haloChama, b[0] - r, b[1] - 18 - r, r * 2, r * 2); g.globalAlpha = 1; desenharChama(g, b[0], b[1] - 3, t, this.pal); }

    const fx = this.fx;
    if (!this.reduzido) desenharAr(g, this.pal.nome, cx, cy, vw, vh, t, 1 + 0.25 * Math.min(2, j.andar.intensidade || 0));
    // clima: fica no piso, abaixo de tudo que se precisa ler
    const A = j.andar, ev = j.evento, temp = ev?.tipo === 'tempestade' && ev.estado === 'ativo'; if (temp) this.modo = ev.modo; this.clima += ((temp ? 1 : 0) - this.clima) * Math.min(1, dt * 2.5);
    if (this.clima > 0.02) desenharTempestade(fx, g, this.modo, this.clima, cx, cy, vw, vh, t);
    if (A.nevoa > 0.01) desenharNevoa(g, A.nevoa, p.x, p.y, cx, cy, vw, vh, t, this.reduzido);
    if (A.nevasca) desenharNevasca(fx, g, A.nevasca, cx, cy, vw, vh, t);
    if (j.save.equipado?.aura && j.fim !== 'morte') desenharAura(g, j.save.equipado.aura, p.x, p.y + 13, t, 1.5); // cosmético: sob todo aviso e perigo
    // ordem: zonas do jogador, perigos e avisos no chão; criaturas; magias no ar; traço dos avisos; caçador; tiros inimigos
    fx.zonas(g, j.zonas, t); if (j.evento) desenharEvento(fx, g, j.evento, t, A.area.id, A.area.cores?.brilho); fx.zonas(g, j.zonas, t, 1); fx.telegraphs(g, j.telegraphs, t); desenharOndas(g, j.zonas, t, fx.daltonico); fx.gemas(g, j.gemas, t);
    this.bichos.desenhar(g, j.inimigos, t, cx, cy, cx + vw, cy + vh, A.nevoa || 0, p.x, p.y); fx.zonas(g, j.zonas, t, 2); fx.traje = j.save.equipado?.skin || ''; fx.clones(g, j.zonas, t, j.patrono.id); desenharAltos3(fx, g, j.zonas, t);
    fx.projeteis(g, j.projeteis, t); fx.efeitos(g, j.efeitos); fx.particulas(g, j.particulas); fx.contornos(g, j.telegraphs, t);
    this.chao(g, j, p, t); this.cacador(g, j, p, dt); fx.projInimigos(g, j.projInimigos, t); fx.textos(g, j.textos, p.x, p.y - 15);

    if (j.andar.escadaAberta && cy > ESCADA.y + 40) this.seta(g, cx, cy, vw, t);
    this.perigosFora(g, j, cx, cy, vw, vh, t);
    if (j.evento) { rotularEvento(g, j.evento, p); const u = this.dpr / e; indicarEvento(fx, g, j.evento, cx, cy + 150 * u, cx + vw, cy + vh * 0.66, t); } 
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
    const baixa = p.vida / p.vidaMax < 0.3 && !j.fim ? (this.reduzido ? 0.2 : 0.24 + Math.sin(t * 5) * 0.1) : 0, al = j.fim === 'morte' ? 0.8 : Math.max(baixa, p.flash * (this.reduzido ? 0.8 : 3));
    if (al > 0.01) { g.globalAlpha = Math.min(1, al); g.drawImage(this.vinheta, 0, 0, W, H); g.globalAlpha = 1; }
    if (j.cena) { desenharCena(g, j, W, H, this.dpr, this.reduzido); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; }
    if (j.transicao > 0 || j.subindo) this.cortina(g, W, H, j.subindo ? j.transicao / 0.45 : 1 - j.transicao / 0.45);
    if (joy?.ativo) this.joystick(g, joy, j.patrono.id);
  }
  // Círculo sob os pés: sempre visível, com as cargas do dash como arcos.
  chao(g, j, p, t) {
    const v = VESTES[j.patrono.id] || VESTES.anansi, y = p.y + 13; g.save(); g.translate(p.x, y); g.scale(1, 0.55);
    circulo(g, 0, 0, 25); g.fillStyle = 'rgba(6,4,22,.55)'; g.fill(); g.strokeStyle = v.aro; g.lineWidth = 2.6; g.stroke();
    const n = p.cargasMax, vao = 0.28, arco = TAU / n - vao; g.lineCap = 'butt';
    for (let i = 0; i < n; i++) { // meio círculo por carga, começando embaixo
      const a = Math.PI / 2 + i * TAU / n + vao / 2 - TAU / n / 2; g.beginPath(); g.arc(0, 0, 33, a, a + arco); g.lineWidth = 6.5; g.strokeStyle = 'rgba(8,5,26,.8)'; g.stroke();
      const q = i < p.cargas ? 1 : i === p.cargas ? p.recarga : 0; if (q > 0.01) { g.beginPath(); g.arc(0, 0, 33, a, a + arco * q); g.lineWidth = 4; g.strokeStyle = q === 1 ? '#FFD97A' : '#8C7FC4'; g.stroke(); }
    }
    g.restore();
  }
  cacador(g, j, p, dt) {
    const id = j.patrono.id, traje = j.save.equipado?.skin || '', E = this.est, R = this.rastro; // rastro: x,y,olhar,vida
    if (p.dashT > 0) { this.rastroT -= dt; if (this.rastroT <= 0) { this.rastroT = 0.022; const i = this.iRastro = (this.iRastro + 1) % N_RASTRO; R[i * 4] = p.x; R[i * 4 + 1] = p.y; R[i * 4 + 2] = p.olhar; R[i * 4 + 3] = 1; } } else this.rastroT = 0;
    if (j.save.equipado?.rastro) desenharRastro(g, j.save.equipado.rastro, p, dt, this.t, this.reduzido);
    const sil = silhueta(id, this.esc, traje);
    for (let i = 0; i < N_RASTRO; i++) { const a = R[i * 4 + 3]; if (a <= 0) continue; R[i * 4 + 3] = a - dt * 3.4; g.save(); g.translate(R[i * 4], R[i * 4 + 1]); g.scale(R[i * 4 + 2], 1); g.globalAlpha = a * 0.42; g.drawImage(sil, -35, 13 - 78, 70, 84); g.restore(); }
    const v = Math.hypot(p.vx, p.vy); this.andar += (Math.min(1, v / 150) - this.andar) * Math.min(1, dt * 12);
    E.t = this.t; E.andar = this.andar; E.olhar = p.olhar; E.costas = p.dirY < -0.72 && this.andar > 0.3; E.vx = limitar(p.vx * p.olhar / 260, -1, 1); E.estica = p.dashT > 0 ? 1 : 0; E.ouro = (j.patrono.nivel || 0) >= 5; E.skin = traje;
    if (j.andar.lentoT > 0) { g.strokeStyle = '#120C2E'; g.lineWidth = 8; g.beginPath(); for (let i = 0; i < 2; i++) { const a = this.t * 3 + i * 3.1; g.moveTo(p.x + Math.cos(a) * 27, p.y + 8 - i * 7 + Math.sin(a) * 11); g.ellipse(p.x, p.y + 8 - i * 7, 27, 11, 0, a, a + 2.5); } g.stroke(); g.strokeStyle = '#F0E2BC'; g.lineWidth = 4.5; g.stroke(); } // faixas da Múmia
    // piscar: alterna entre cheio e translúcido, sem nunca sumir
    g.globalAlpha = p.invisivel > 0 ? 0.6 : p.invT > 0 && p.dashT <= 0 && (this.reduzido || Math.sin(this.t * 42) > 0.1) ? 0.78 : 1;
    if (j.fim !== 'morte') desenharCacadorVivo(g, id, p.x, p.y + 13, E, this.esc);
    g.globalAlpha = 1;
    if (p.escudo > 0) this.fx.por(g, 'escudo', '#FFE3A0', p.x, p.y - 12, 37 + Math.sin(this.t * 4), this.t * 0.8, 0.95);
    else if (p.escudoCarga > 0.03) { g.beginPath(); g.arc(p.x, p.y - 12, 36, -Math.PI / 2, -Math.PI / 2 + TAU * p.escudoCarga); g.strokeStyle = id === 'amaterasu' ? '#FFE3A0' : VESTES[id].aro; g.lineWidth = 3; g.globalAlpha = 0.8; g.stroke(); }
    if (p.preso > 0) { this.fx.por(g, 'teia', '#F0E6D2', p.x, p.y - 8, 28, 0.3, 0.75); }
    g.globalAlpha = 1;
  }
  seta(g, cx, cy, vw, t) {
    const x = limitar(ESCADA.x, cx + 46, cx + vw - 46), y = cy + 196 * (this.dpr / this.esc) + Math.sin(t * 6) * 7, a = Math.atan2(ESCADA.y - y, ESCADA.x - x) + Math.PI / 2;
    g.save(); g.translate(x, y); g.rotate(a); losango(g, 0, 0, 29); g.fillStyle = 'rgba(20,16,51,.88)'; g.fill(); g.strokeStyle = PALETA.dourado; g.lineWidth = 3; g.stroke();
    g.beginPath(); g.moveTo(0, -17); g.lineTo(13, 0); g.lineTo(5, 0); g.lineTo(5, 13); g.lineTo(-5, 13); g.lineTo(-5, 0); g.lineTo(-13, 0); g.closePath(); g.fillStyle = '#FFE9B0'; g.fill(); g.restore();
  }
  // Elite e chefe fora da tela: seta pequena na borda, abaixo do HUD e acima do polegar.
  perigosFora(g, j, cx, cy, vw, vh, t) {
    const P = j.inimigos, u = this.dpr / this.esc, x0 = cx + 22, x1 = cx + vw - 22, y0 = cy + 150 * u, y1 = cy + vh - 60 * u; let n = 0;
    for (let i = 0; i < P.n; i++) { // Mensageiro da Torre: seta dourada maior, com brilho, à parte das outras
      const e = P.itens[i]; if (!e.vivo || !e.raro || pontoNaTela(j, e.x, e.y, 0)) continue; const x = limitar(e.x, x0 + 14, x1 - 14), y = limitar(e.y, y0 + 14, y1 - 14), r = 19 + Math.sin(t * 8) * 1.6;
      g.save(); g.translate(x, y); g.save(); g.rotate(t * 1.5); g.globalAlpha = 0.9; const a = 31 + Math.sin(t * 8) * 3, c = this.bichos.raios; g.drawImage(c, -a, -a, a * 2, a * 2); g.restore(); g.rotate(Math.atan2(e.y - y, e.x - x)); g.beginPath(); g.moveTo(r, 0); g.lineTo(-r * 0.35, -r * 0.85); g.lineTo(-r * 0.1, 0); g.lineTo(-r * 0.35, r * 0.85); g.closePath(); g.lineJoin = 'round'; g.strokeStyle = '#4A2A08'; g.lineWidth = 6; g.stroke(); g.fillStyle = '#FFD76B'; g.fill(); g.strokeStyle = '#FFFBE0'; g.lineWidth = 1.8; g.stroke(); losango(g, -r * 0.72, 0, 4.5); g.fillStyle = '#FFFBE0'; g.fill(); g.restore();
    }
    for (let i = 0; i < P.n && n < 6; i++) {
      const e = P.itens[i]; if (!e.vivo || e.raro || !(e.chefe || e.elite) || e.encanto > 0 || pontoNaTela(j, e.x, e.y, 0)) continue; n++;
      const x = limitar(e.x, x0, x1), y = limitar(e.y, y0, y1), a = Math.atan2(e.y - y, e.x - x), r = (e.chefe ? 17 : 12) + Math.sin(t * 5) * 0.8;
      g.save(); g.translate(x, y); g.rotate(a); g.globalAlpha = e.chefe ? 0.92 : 0.78; g.beginPath(); g.moveTo(r, 0); g.lineTo(-r * 0.7, -r * 0.78); g.lineTo(-r * 0.3, 0); g.lineTo(-r * 0.7, r * 0.78); g.closePath();
      g.lineJoin = 'round'; g.strokeStyle = '#0B0820'; g.lineWidth = 5; g.stroke(); g.fillStyle = e.chefe ? '#FF6B5E' : '#E8B84B'; g.fill(); g.restore();
    }
    g.globalAlpha = 1;
  }
  cortina(g, W, H, k) { // losango que fecha ao subir e abre ao chegar
    k = limitar(k, 0, 1); const r = (W + H) * 0.62 * k * k; g.beginPath(); g.rect(0, 0, W, H); g.moveTo(W / 2, H / 2 - r); g.lineTo(W / 2 - r, H / 2); g.lineTo(W / 2, H / 2 + r); g.lineTo(W / 2 + r, H / 2); g.closePath(); g.fillStyle = PALETA.sombra; g.fill('evenodd');
    if (r > 4) { losango(g, W / 2, H / 2, r); g.strokeStyle = PALETA.dourado; g.lineWidth = 5 * this.dpr; g.stroke(); }
  }
  joystick(g, q, id) {
    const d = this.dpr, v = VESTES[id] || VESTES.anansi, R = q.raio; g.setTransform(d, 0, 0, d, q.bx * d, q.by * d);
    circulo(g, 0, 0, R); g.fillStyle = 'rgba(20,16,51,.34)'; g.fill(); g.strokeStyle = 'rgba(232,184,75,.6)'; g.lineWidth = 2; g.stroke(); circulo(g, 0, 0, R - 6); g.strokeStyle = 'rgba(232,184,75,.28)'; g.lineWidth = 1; g.stroke();
    for (let i = 0; i < 4; i++) { const a = i * TAU / 4; losango(g, Math.cos(a) * R, Math.sin(a) * R, 5.5); g.fillStyle = '#E8B84B'; g.globalAlpha = 0.8; g.fill(); }
    const dx = q.px - q.bx, dy = q.py - q.by, m = Math.hypot(dx, dy), f = m > R ? R / m : 1; g.translate(dx * f, dy * f); g.globalAlpha = 0.92; circulo(g, 0, 0, 21); g.fillStyle = '#2A2163'; g.fill(); g.strokeStyle = v.aro; g.lineWidth = 2.5; g.stroke(); losango(g, 0, 0, 9); g.fillStyle = v.aro; g.fill(); g.globalAlpha = 1;
  }
}
export { desenharCacador };
