// Bancada das magias: jogo real, sem andares nem IA. Só as magias agem, sobre alvos fixos que giram devagar e renascem ao cair.
import { Jogo } from '../js/jogo.js'; import { savePadrao } from '../js/save.js'; import { atualizarMagias } from '../js/magias.js'; import { centrarCamera } from '../js/camera.js';
export const DE_RUNA = new Set(['rastro', 'satelite', 'pocoRunico', 'mareRunica', 'cinza']);
const ZERAR = { nasce: 0, teia: 0, preso: 0, lento: 0, lentoF: 1, queima: 0, queimaDps: 0, gelo: 0, sono: 0, cego: 0, marca: 0, marcaMult: 1, encanto: 0, discordia: 0, empX: 0, empY: 0, danoAcum: 0, escudoAng: null, oculto: 0, alt: 0, xp: 1, essencia: 0, contado: '', flash: 0 };
const STATUS = ['teia', 'preso', 'lento', 'queima', 'gelo', 'sono', 'cego', 'marca', 'encanto', 'discordia'];
const VIDA = [26, 420, 70, 420]; // frágil, inteiro, quase no fim, inteiro
export function alvo(j, x, y, vida = 400, atual = vida) { const e = j.inimigos.criar(); if (!e) return null; return Object.assign(e, ZERAR, { id: j.novoId(), tipo: 'perseguidor', def: null, x, y, vx: 0, vy: 0, r: 15, dano: 8, vel: 60, t: 0, vida: atual, vidaMax: vida, massa: 1, elite: false, chefe: false }); }
export function montar(id, slots = [], semente = 7) {
  const j = new Jogo({ patronoId: 'amaterasu', save: savePadrao(), semente }); j.telas.length = 0; j.magias.length = 0;
  for (const P of [j.inimigos, j.zonas, j.projeteis, j.efeitos, j.projInimigos]) P.limpar(); j.pedirTela = () => {}; j.soltar = () => {};
  Object.assign(j.jogador, { x: 450, y: 750, parado: 1, vida: 50 }); centrarCamera(j); j.aprender(id); const m = j.magias[0];
  for (let s = 0; s < 3; s++) m.slots[s] = slots[s] ?? null; j.trocarSlots(0, 0, 0); return { j, m };
}
export const duracao = (def) => Math.max(4, def.base.intervalo * 1.5); // dá para contar um disparo a mais com Acelerar
// Luta padrão: 26 alvos (1 em cada 3 é frágil), projéteis inimigos chegando, caçador parado. Devolve tudo o que dá para medir.
export function medir(id, slots = [], { semente = 7, seg, n = 26, alem = 0, duro = 0 } = {}) {
  const { j, m } = montar(id, slots, semente), dt = 1 / 30, p = j.jogador; seg ??= duracao(m.def); const b = m.def.base, longe = alem ? (b.alcance || b.raio) * alem + 15 * (alem > 1) : 0;
  const M = { dano: 0, acertos: 0, danoEvento: 0, abates: 0, execucoes: 0, curas: 0, disparos: 0, entidades: 0, raio: 0, curva: 0, passeio: 0, curvaP: 0, primeiro: 99, longe: 0, lentidao: 0, empurrao: 0, rajada: 0, atracao: 0, rebatidos: 0, pulsos: 0, danoPulso: 0, xp: 0, cheioN: 0, cheioD: 0, marcaF: 0, voltas: 0, oposto: 0, zonas: {}, formas: {}, efeitos: {}, status: {}, tempo: {}, dps: 0 };
  const posto = (i, k) => { const a = i * 2.399 + k, d = longe ? longe + (i % 3) * 7 : 48 + i * (234 / n); return [450 + Math.cos(a) * d, 750 + Math.sin(a) * d]; };
  const VT = duro || 420, atual = (i) => duro || VIDA[i % 4]; // duro: ninguém cai, para contar acertos seguidos no mesmo alvo
  for (let i = 0; i < n; i++) { const [x, y] = posto(i, 0); alvo(j, x, y, VT, atual(i)); }
  j.soltar = (x, y, t, v) => { if (t === 'xp') M.xp += v; };
  let agora = 0, contaP = 0, mortos = 0, contaZ = 0, contaR = 0;
  const { ferir, aplicar, empurrar, efeito } = j;
  j.ferir = function (e, d, o) { M.primeiro = Math.min(M.primeiro, agora); M.dano += Math.min(d, Math.max(0, e.vida)); M.acertos++; if (o?.pulso) { M.pulsos++; M.danoPulso += d; } else if (e.vida >= e.vidaMax) { M.cheioN++; M.cheioD += d; } if (o?.fase > 0) M.danoEvento += d; M.longe = Math.max(M.longe, Math.hypot(e.x - p.x, e.y - p.y)); const r = ferir.call(this, e, d, o); if (r) { mortos++; M.abates++; } return r; };
  j.aplicar = function (e, t, d, o) { const nova = !(e[t] >= d), r = aplicar.call(this, e, t, d, o); M.status[t] = (M.status[t] ?? 0) + 1; if (r && nova) M.status[`${t}@${d}`] = (M.status[`${t}@${d}`] ?? 0) + 1; /* estado que só quem aplica com esta duração causa */ if (t === 'marca' && o?.mult) M.status[`marca*${o.mult}`] = (M.status[`marca*${o.mult}`] ?? 0) + 1; if (t === 'queima') M.dps += o?.dps ?? 0; return r; };
  j.empurrar = function (e, dx, dy, f) { const s = (e.x - p.x) * dx + (e.y - p.y) * dy; M.empurrao += f; if (f > 70) M.rajada += f; /* arrastos contínuos ficam abaixo disso por quadro */ if (s < 0) M.atracao += f; return empurrar.call(this, e, dx, dy, f); };
  j.efeito = function (t, ...a) { M.efeitos[t] = (M.efeitos[t] ?? 0) + 1; return efeito.call(this, t, ...a); };
  const vistos = new Map(); let cd = m.cd, vida = p.vida, feriu = false;
  const olhar = (o, tipo, cont) => {
    let v = vistos.get(o.id); if (!v) { vistos.set(o.id, v = { x: o.x, y: o.y, ang: o.ang, volta: false }); cont[tipo] = (cont[tipo] ?? 0) + 1; if (!DE_RUNA.has(tipo) && tipo !== 'retorno') M.entidades++; }
    if (!DE_RUNA.has(tipo) && tipo !== 'retorno') { M.raio += o.r; contaR++; let d = o.ang - v.ang; d = Math.atan2(Math.sin(d), Math.cos(d)); M.curva += Math.abs(d); if (cont === M.formas) { M.curvaP += Math.abs(d); contaP++; } M.passeio += Math.hypot(o.x - v.x, o.y - v.y); contaZ++; }
    v.x = o.x; v.y = o.y; v.ang = o.ang; if (o.volta && !v.volta) { v.volta = true; M.voltas++; }
  };
  for (let t = 0; t < seg; t += dt) {
    agora = t; if (!feriu && t > 0.4) { feriu = true; p.vida -= 10; vida = p.vida; }
    while (j.projInimigos.n < 8) { const a = j.projInimigos.n * 0.8 + t, q = j.projetilInimigo(450 + Math.cos(a) * 150, 750 + Math.sin(a) * 150, -Math.cos(a) * 30, -Math.sin(a) * 30, 5, 8, 3); if (!q) break; }
    j.tempo += dt; j.grade.montar(j.inimigos); const antesProj = j.projInimigos.n; atualizarMagias(j, dt); let vivos = 0;
    for (let i = 0; i < antesProj; i++) { const q = j.projInimigos.itens[i]; if (!q.vivo) { M.rebatidos++; continue; } q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.t > q.dur) q.vivo = false; }
    if (m.cd > cd) M.disparos++; cd = m.cd; if (p.vida > vida) M.curas += p.vida - vida; vida = p.vida;
    for (let i = 0; i < j.projeteis.n; i++) { const o = j.projeteis.itens[i]; if (o.vivo) olhar(o, o.forma, M.formas); } for (let i = 0; i < j.zonas.n; i++) { const o = j.zonas.itens[i]; if (o.vivo) olhar(o, o.tipo, M.zonas); }
    for (let i = 0; i < j.inimigos.n; i++) {
      const e = j.inimigos.itens[i]; if (!e.vivo) continue; vivos++; for (const s of STATUS) if (e[s] > 0) { M.tempo[s] = (M.tempo[s] ?? 0) + dt; if (s === 'lento') M.lentidao += (1 - e.lentoF) * dt; e[s] -= dt; }
      if (!(e.preso > 0 || e.gelo > 0)) { const dx = e.x - 450, dy = e.y - 750, d = Math.hypot(dx, dy) || 1, v = (e.id % 2 ? 50 : -50) * (e.lento > 0 ? e.lentoF : 1) * dt; e.x -= dy / d * v; e.y += dx / d * v; }
      e.x += e.empX * dt; e.y += e.empY * dt; e.empX *= 0.85; e.empY *= 0.85;
    }
    for (const k of ['inimigos', 'projeteis', 'projInimigos', 'zonas', 'textos', 'particulas']) j[k].compactar(); for (let i = 0; i < j.efeitos.n; i++) { const e = j.efeitos.itens[i]; if ((e.t += dt) > e.dur) e.vivo = false; } j.efeitos.compactar(); for (let i = 0; i < j.textos.n; i++) j.textos.itens[i].vivo = false; for (let i = 0; i < j.particulas.n; i++) j.particulas.itens[i].vivo = false;
    for (let i = 0; vivos + i < n; i++) { const [x, y] = posto((mortos * 7 + i) % n, t); alvo(j, x, y, VT, atual(mortos + i)); }
  }
  M.raio = contaR ? M.raio / contaR : 0; M.porAcerto = M.acertos ? M.dano / M.acertos : 0; M.curva /= Math.max(1, contaZ); M.curvaP /= Math.max(1, contaP); M.rapidez = 1 / (0.1 + M.primeiro); M.passeio /= Math.max(1, contaZ); M.cheio = M.cheioN ? M.cheioD / M.cheioN : 0; M.colhido = M.xp - j.abates; M.seg = seg; M.forma = m.def.forma; M.forja = m.estado.forja; M.sangue = m.estado.sangue + m.estado.forte; M.vida = p.vida; M.j = j; M.m = m; return M;
}
