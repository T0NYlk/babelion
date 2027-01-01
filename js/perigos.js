// Perigos de cenário: um por área (AREAS[id].perigo). Sempre avisam antes, são leves e deixam saída.
// Define a cada quadro j.perigoVel, j.perigoAtrito e j.perigoEmpX/Y, lidos por js/jogador.js.
import { ARENA } from './config.js';
import { TAU } from './util.js';
import { explodirNoCacador, folgaToque } from './inimigos.js';
import { ferirJogador } from './jogador.js';

const ZONAS = new Set(['poca', 'geloLiso', 'areiaMovedica', 'ventania', 'mandala', 'canal', 'nevoa', 'mare', 'lava']), AVISO = 1.2; // zonas de perigo só agem depois de AVISO s (z.a = 0..1 enquanto avisam)
const DANO = 9, RAIO_LUZ = 50, VENTO = 70, PUXAO = 42, CORRENTE = 82, RESSACA = 40, RAJADA = 62;
export const PERIGOS = {
  seiva: { nome: 'Seiva', desc: 'Poças douradas que freiam os passos.', intervalo: 6, surgir(j, a) { return zona(j, 'poca', j.rng.entre(58, 76), 10, a); } },
  luz: { nome: 'Pilares de luz', desc: 'A luz desce no círculo marcado.', intervalo: 5.5, surgir(j, a) { return agendarCirculo(j, a); } },
  obsidiana: { nome: 'Lâminas de obsidiana', desc: 'Lascas cruzam a arena pela linha marcada.', intervalo: 7, surgir(j, a) { return agendarLinha(j, a, 1400, 58, '#5FF0DC'); } },
  gelo: { nome: 'Gelo liso', desc: 'No gelo, demora a virar e a parar.', intervalo: 7, surgir(j, a) { return zona(j, 'geloLiso', j.rng.entre(95, 130), 12, a); } },
  vento: { nome: 'Ventania', desc: 'O vento empurra para um lado por alguns segundos.', intervalo: 11, unico: true, surgir(j) { const z = j.zona('ventania', ARENA.w / 2, ARENA.h / 2, 800, 5.5, '#FFB067'); if (z) z.ang = Math.round(j.rng() * 8) / 8 * TAU; return z; } },
  colunas: { nome: 'Colunas', desc: 'Uma coluna tomba sobre a linha marcada.', intervalo: 7, surgir(j, a) { return agendarLinha(j, a, 300, 70, '#F5EFE0'); } },
  areia: { nome: 'Areia movediça', desc: 'Puxa para o centro e freia. Ande para fora e ela solta.', intervalo: 8, surgir(j, a) { return zona(j, 'areiaMovedica', j.rng.entre(80, 105), 9, a); } },
  mandala: { nome: 'Mandala', desc: 'O anel se acende. O miolo e o lado de fora são seguros.', intervalo: 8, surgir(j, a) { const z = zona(j, 'mandala', 135, AVISO + 0.45, a); if (z) z.b = 42; return z; } }, // z.r = raio de fora, z.b = largura do anel, z.fase = 1 aceso
  canais: { nome: 'Canais do Eufrates', desc: 'Canais enchem e empurram na direção da corrente.', intervalo: 7.5, surgir(j) { return abrirCanal(j); } },
  nevoa: { nome: 'Névoa', desc: 'Esconde as criaturas até chegarem perto. O contorno continua visível.', intervalo: 16, unico: true, surgir(j) { return baixarNevoa(j); } },
  mareLava: { nome: 'Maré e lava', desc: 'A maré sobe pelas bordas e a lava brota no círculo marcado.', intervalo: 5.5, surgir(j) { return ++j.andar.mareVez % 4 === 2 ? subirMare(j) : brotarLava(j); } },
  nevasca: { nome: 'Nevasca', desc: 'Chão de gelo e rajadas de neve com hora marcada.', intervalo: 7.5, surgir(j, a) { return zona(j, 'geloLiso', j.rng.entre(85, 120), 11, a); } }, // a rajada tem relógio próprio: soprar
};

// Lugar da arena: os de dano miram perto do caçador (o aviso dá tempo de sair); as zonas surgem longe dele.
const lugar = { x: 0, y: 0 };
function sortearLugar(j, dmin, dmax) {
  const p = j.jogador;
  for (let i = 0; i < 12; i++) { const a = j.rng() * TAU, d = j.rng.entre(dmin, dmax); lugar.x = p.x + Math.cos(a) * d; lugar.y = p.y + Math.sin(a) * d; if (lugar.x > ARENA.x0 + 50 && lugar.x < ARENA.x1 - 50 && lugar.y > ARENA.y0 + 110 && lugar.y < ARENA.y1 - 50) return true; }
  return false;
}
function zona(j, tipo, r, dur, cor) {
  if (!sortearLugar(j, r + 45, r + 300)) return null; const Z = j.zonas; let n = 0;
  for (let i = 0; i < Z.n; i++) { const z = Z.itens[i]; if (!z.vivo || z.tipo !== tipo) continue; if (++n > 5 || Math.hypot(z.x - lugar.x, z.y - lugar.y) < z.r + r + 70) return null; } // sempre sobra passagem entre duas
  const z = j.zona(tipo, lugar.x, lugar.y, r, dur, cor); if (z) z.c = 1; return z; // c = 1: veio do cenário e avisa antes
}
const AGUA = '#5B9BFF', MAR = '#1FB6CC', LAVA = '#FF7A45', DUR_NEVOA = 10;
const contar = (j, tipo) => { const Z = j.zonas; let n = 0; for (let i = 0; i < Z.n; i++) if (Z.itens[i].vivo && Z.itens[i].tipo === tipo) n++; return n; };
function doCenario(z) { if (z) z.c = 1; return z; }
// Canal reto, na horizontal ou na vertical: z.ang = corrente, z.b = meio comprimento, z.r = meia largura. Nunca cruza outro, para as correntezas não somarem.
function abrirCanal(j) {
  if (contar(j, 'canal') >= 3 || !sortearLugar(j, 0, 330)) return null;
  const deitado = j.rng() < 0.5, r = j.rng.entre(44, 58), b = Math.min(deitado ? ARENA.w * 0.4 : 330, j.rng.entre(230, 330)), Z = j.zonas, mx = deitado ? b : r, my = deitado ? r : b;
  const x = Math.max(ARENA.x0 + mx, Math.min(ARENA.x1 - mx, lugar.x)), y = Math.max(ARENA.y0 + my + 60, Math.min(ARENA.y1 - my, lugar.y)); // a boca da escada fica seca
  for (let i = 0; i < Z.n; i++) { const z = Z.itens[i]; if (!z.vivo || z.tipo !== 'canal') continue; const d = Math.abs(Math.cos(z.ang)) > 0.5, ox = d ? z.b : z.r, oy = d ? z.r : z.b; if (Math.abs(z.x - x) < ox + mx + 50 && Math.abs(z.y - y) < oy + my + 50) return null; }
  const z = doCenario(j.zona('canal', x, y, r, 9, AGUA)); if (z) { z.b = b; z.ang = (deitado ? 0 : Math.PI / 2) + (j.rng() < 0.5 ? Math.PI : 0); } return z;
}
// A zona só carrega o tempo do banco de névoa; quem vale é j.andar.nevoa. Se já há um, ele dura mais.
function baixarNevoa(j) {
  const Z = j.zonas; for (let i = 0; i < Z.n; i++) { const z = Z.itens[i]; if (z.vivo && z.tipo === 'nevoa') { z.dur = Math.max(z.dur, z.t + DUR_NEVOA * 0.7); return null; } }
  return doCenario(j.zona('nevoa', ARENA.w / 2, ARENA.h / 2, 0, DUR_NEVOA, '#B8C8B8'));
}
function subirMare(j) { // z.b = lado (0 esquerda, 1 direita, 2 base); z.r = avanço máximo; z.fase = nível atual
  if (contar(j, 'mare') >= 1) return null; const lado = j.rng.int(0, 2);
  const z = doCenario(j.zona('mare', lado === 0 ? ARENA.x0 : lado === 1 ? ARENA.x1 : ARENA.w / 2, lado === 2 ? ARENA.y1 : ARENA.h / 2, j.rng.entre(125, 165), 8, MAR)); if (z) z.b = lado; return z;
}
function brotarLava(j) {
  const r = j.rng.entre(44, 54), Z = j.zonas; if (contar(j, 'lava') >= 5 || !sortearLugar(j, 0, 190)) return null;
  for (let i = 0; i < Z.n; i++) { const z = Z.itens[i]; if (z.vivo && z.tipo === 'lava' && Math.hypot(z.x - lugar.x, z.y - lugar.y) < z.r + r + 60) return null; }
  if (!j.telegraph('circulo', lugar.x, lugar.y, AVISO, { r: r + folgaToque(j), dono: -1 })) return null; // sem aviso não há lava
  return doCenario(j.zona('lava', lugar.x, lugar.y, r, AVISO + 2.4, LAVA));
}
// Rajada: 1,6 s de aviso (a), 3,4 s de sopro (forca). O rumo já aparece no aviso.
function soprar(j, dt) {
  const a = j.andar, n = a.nevasca; if (!n) return;
  if (a.escadaAberta) { n.a = 0; n.forca = Math.max(0, n.forca - dt * 3); n.t = 0; return; }
  if (n.t <= 0) { n.a = n.forca = 0; if ((n.espera -= dt * forte(a)) > 0) return; n.t = 5; n.ang = Math.round(j.rng() * 8) / 8 * TAU; n.espera = j.rng.entre(9, 13) * (a.plano.chefe ? 1.5 : 1); j.som('telegraph'); return; }
  n.t -= dt; n.a = Math.min(1, (5 - n.t) / 1.6); if (n.a < 1) return;
  n.forca = Math.max(0, Math.min(1, (3.4 - n.t) * 2, n.t * 2)); if (j.jogador.dashT <= 0) { j.perigoEmpX += Math.cos(n.ang) * RAJADA * n.forca; j.perigoEmpY += Math.sin(n.ang) * RAJADA * n.forca; }
}
const forte = (a) => (a.perigoForte > 0 ? a.perigoFator : 1);
// Para os chefes: o perigo da área surge `fator` vezes mais rápido por `dur` s, sempre com o aviso de costume.
export function intensificarPerigo(j, fator = 2, dur = 8) {
  const a = j.andar; if (!a.golpes || a.escadaAberta) return false;
  a.perigoFator = Math.max(1, Math.min(3, fator)); a.perigoForte = dur; a.perigoT = Math.min(a.perigoT, 0.6); if (a.nevasca && a.nevasca.t <= 0) a.nevasca.espera = Math.min(a.nevasca.espera, 0.6); return true;
}
function agendar(j, tipo, x, y, dur, ang, comp, larg, r, cor) {
  const g = j.telegraph(tipo, x, y, dur, { ang, comp, larg, r: r ? r + folgaToque(j) : 0, dono: -1 }); if (!g) return null;
  const q = j.andar.golpes; for (let i = 0; i < q.length; i++) if (!q[i].ativo) { Object.assign(q[i], { ativo: true, tipo, x, y, t: dur, ang, comp, larg, r, cor }); return q[i]; }
  q.push({ ativo: true, tipo, x, y, t: dur, ang, comp, larg, r, cor }); return q[q.length - 1];
}
function agendarCirculo(j, cor) { return sortearLugar(j, 0, 150) ? agendar(j, 'circulo', lugar.x, lugar.y, 1.3, 0, 0, 0, RAIO_LUZ, cor) : null; }
function agendarLinha(j, _a, comp, larg, cor) {
  if (!sortearLugar(j, 0, 130)) return null; const a = j.rng() * TAU; let x = lugar.x, y = lugar.y; const c = Math.cos(a), s = Math.sin(a);
  if (comp > 900) { const k = Math.min(c > 0 ? (x - ARENA.x0) / c : (x - ARENA.x1) / c, s > 0 ? (y - ARENA.y0) / s : (y - ARENA.y1) / s); x -= c * k; y -= s * k; comp = Math.min(c > 0 ? (ARENA.x1 - x) / c : (ARENA.x0 - x) / c, s > 0 ? (ARENA.y1 - y) / s : (ARENA.y0 - y) / s); } // de parede a parede
  else { x -= c * comp / 2; y -= s * comp / 2; }
  return agendar(j, 'linha', x, y, 1.35, a, comp, larg, 0, cor);
}
function golpear(j, g) {
  const p = j.jogador, dano = DANO * j.andar.plano.danoMult, nome = PERIGOS[j.andar.area.perigo].nome;
  if (g.tipo === 'circulo') { j.efeito('pilar', g.x, g.y, g.r, 0.5, g.cor); j.som('explosao'); explodirNoCacador(j, g.x, g.y, g.r, dano, nome); return; }
  const c = Math.cos(g.ang), s = Math.sin(g.ang), dx = p.x - g.x, dy = p.y - g.y, ao = dx * c + dy * s;
  j.efeito('golpeLinha', g.x, g.y, g.larg / 2, 0.4, g.cor, g.x + c * g.comp, g.y + s * g.comp); for (let i = 0; i < 14; i++) { const k = j.rng() * g.comp; j.particula(g.x + c * k, g.y + s * k, j.rng.entre(-70, 70), j.rng.entre(-90, 20), 0.45, g.cor, 5, 200); } j.som('explosao');
  if (ao >= 0 && ao <= g.comp && Math.abs(dy * c - dx * s) <= g.larg / 2) ferirJogador(j, dano, nome);
}

const limpar = (j) => { j.perigoVel = 1; j.perigoAtrito = 0; j.perigoEmpX = j.perigoEmpY = 0; };
export function iniciarPerigos(j) {
  limpar(j); const a = j.andar; a.golpes = []; a.lentoT = a.puxaX = a.puxaY = 0; a.perigoT = a.areaNova ? 14 : 7; a.perigoForte = 0; a.perigoFator = 1; a.mareVez = 0; a.nevoa = 0;
  a.nevasca = a.area.perigo === 'nevasca' ? { a: 0, forca: 0, ang: 0, t: 0, espera: a.areaNova ? 16 : 9 } : null; // no 1º andar da área, tarde e raro
}
const ritmo = (j) => { const a = j.andar; return PERIGOS[a.area.perigo].intervalo * (a.areaNova ? 2 : 1) * (a.plano.chefe ? 1.7 : 1) * Math.max(0.6, 1 - 0.02 * a.n) * j.rng.entre(0.85, 1.2); };

export function atualizarPerigos(j, dt) {
  const a = j.andar, p = j.jogador, Z = j.zonas; limpar(j); if (!a.golpes) return;
  if (a.perigoForte > 0) a.perigoForte -= dt; let nevoa = 0;
  if (!a.escadaAberta && (a.perigoT -= dt * forte(a)) <= 0) {
    a.perigoT = ritmo(j); const P = PERIGOS[a.area.perigo], n = a.areaNova || P.unico ? 1 : 1 + Math.min(2, a.n / 8 | 0);
    for (let i = 0; i < n; i++) if (P.surgir(j, a.area.cores.brilho) && !i) j.som('telegraph');
  }
  for (let i = 0; i < a.golpes.length; i++) { const g = a.golpes[i]; if (!g.ativo || (g.t -= dt) > 0) continue; g.ativo = false; golpear(j, g); if (j.fim) return; }
  soprar(j, dt); const solto = p.dashT > 0; // o dash atravessa qualquer chão
  for (let i = 0; i < Z.n; i++) {
    const z = Z.itens[i]; if (!z.vivo || !ZONAS.has(z.tipo)) continue;
    z.t += dt; if (z.t >= z.dur) { z.vivo = false; continue; } if (a.escadaAberta && z.dur - z.t > 0.5) z.dur = z.t + 0.5;
    const aviso = z.tipo === 'poca' && !z.c ? 0.35 : AVISO; z.a = Math.min(1, z.t / aviso);
    if (z.tipo === 'nevoa') { nevoa = Math.min(1, z.t / 2.2, (z.dur - z.t) / 1.5) * (a.perigoForte > 0 ? 1 : a.plano.chefe || a.areaNova ? 0.75 : 0.9); continue; } // desce devagar: a própria subida é o aviso
    if (z.tipo === 'lava' && z.a < 1 && a.escadaAberta) { z.vivo = false; continue; }
    if (z.a < 1) continue;
    if (z.tipo === 'ventania') { const k = Math.min(1, (z.t - aviso) * 2, (z.dur - z.t) * 2); if (!solto) { j.perigoEmpX += Math.cos(z.ang) * VENTO * k; j.perigoEmpY += Math.sin(z.ang) * VENTO * k; } if (j.rng() < 0.5) j.particula(j.rng.entre(ARENA.x0, ARENA.x1), j.rng.entre(ARENA.y0, ARENA.y1), Math.cos(z.ang) * 420, Math.sin(z.ang) * 420, 0.7, z.cor, 3); continue; }
    if (z.tipo === 'canal') {
      if (solto) continue; const c = Math.cos(z.ang), s = Math.sin(z.ang), rx = p.x - z.x, ry = p.y - z.y; if (Math.abs(rx * c + ry * s) > z.b || Math.abs(ry * c - rx * s) > z.r) continue;
      const k = Math.min(1, (z.t - aviso) * 2.5, (z.dur - z.t) * 2.5); j.perigoEmpX += c * CORRENTE * k; j.perigoEmpY += s * CORRENTE * k; continue;
    }
    if (z.tipo === 'mare') { // sobe, fica e recua; a água freia e devolve para dentro da arena
      z.fase = Math.max(0, Math.min(1, (z.t - aviso) / 1.4, (z.dur - z.t) / 1.2)); const d = z.b === 0 ? p.x - ARENA.x0 : z.b === 1 ? ARENA.x1 - p.x : ARENA.y1 - p.y; if (solto || d > z.r * z.fase) continue;
      j.perigoVel = Math.min(j.perigoVel, 0.7); if (z.b === 2) j.perigoEmpY -= RESSACA; else j.perigoEmpX += z.b ? -RESSACA : RESSACA; continue;
    }
    const dx = z.x - p.x, dy = z.y - p.y, d = Math.hypot(dx, dy);
    if (z.tipo === 'mandala') { if (!z.fase) { z.fase = 1; j.som('explosao'); } if (d < z.r && d > z.r - z.b && ferirJogador(j, DANO * a.plano.danoMult, PERIGOS.mandala.nome) && j.fim) return; continue; }
    if (z.tipo === 'lava') { // fere no máximo uma vez por poça
      if (!z.b) { z.b = 1; j.efeito('explosao', z.x, z.y, z.r, 0.35, LAVA); j.som('explosao'); }
      if (!z.fase && d < z.r && p.invT <= 0) { z.fase = 1; ferirJogador(j, DANO * a.plano.danoMult, 'Lava'); if (j.fim) return; } continue;
    }
    if (d > z.r || solto) continue;
    if (z.tipo === 'poca') j.perigoVel = Math.min(j.perigoVel, 0.55);
    else if (z.tipo === 'geloLiso') j.perigoAtrito = 1;
    else { j.perigoVel = Math.min(j.perigoVel, 0.7); j.perigoEmpX += dx / (d || 1) * PUXAO; j.perigoEmpY += dy / (d || 1) * PUXAO; }
  }
  a.nevoa = nevoa;
  if (a.lentoT > 0) { a.lentoT -= dt; if (!solto) j.perigoVel = Math.min(j.perigoVel, 0.55); if (j.rng() < dt * 14) j.particula(p.x + j.rng.entre(-12, 12), p.y + 12, 0, -20, 0.5, '#F0E2BC', 4); } // faixa da Múmia
  j.perigoEmpX += solto ? 0 : a.puxaX; j.perigoEmpY += solto ? 0 : a.puxaY; a.puxaX = a.puxaY = 0; // bocarra da Ammit
  const m = Math.hypot(j.perigoEmpX, j.perigoEmpY), teto = 110; if (m > teto) { j.perigoEmpX *= teto / m; j.perigoEmpY *= teto / m; } // correr sempre vence
}
