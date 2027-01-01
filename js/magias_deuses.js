// Magias temáticas dos 12 deuses. Registram formas e zonas em js/magias.js.
// Quase todas disparam por intervalo e criam uma ZONA que vive a magia (projétil guiado, servo, onda...).
// Campos extras dessas zonas (criados uma vez por objeto do pool): ids (quem já foi atingido), refs/vidas (inimigos ligados),
// ref (inimigo acompanhado; z.alvo guarda o id dele), pts (posições para o desenho), ev (pausa do evento de acerto), rt (pausa do rastro), n, k.
import { registrarForma, registrarZona, danoDe, areaDe, forcaArea, tocavel, cresce, cresceLonge, golpear, golpearArea, largarRastro, novoProjetil, zonaDe, reagir, melhorAglomerado, somAcerto, somExplosao } from './magias.js';
import { criarInimigo, inimigoMorreu } from './inimigos.js';
import { INIMIGOS } from './dados/inimigos.js';
import { curar } from './jogador.js';
import { ARENA } from './config.js';
import { TAU, dist2, limitar } from './util.js';

const PTS = 28;
const A = [], C = [], usados = []; // buffers próprios: A nos laços de zona, C nas consultas curtas (nunca aninhadas entre si)
const ST = { f: 0.5, dps: 0, mult: 1.3, origem: null };

// --- Ferramentas ---------------------------------------------------------------
function nova(j, x, m, f, tipo, px, py, r, dur, dano, tique = 9) {
  const z = zonaDe(j, x, m, f, tipo, px, py, r, dur, dano, tique); if (!z) return null;
  if (z.meu !== z) { z.ids = []; z.refs = []; z.vidas = []; z.pts = new Float32Array(PTS); z.meu = z; }
  z.ids.length = z.refs.length = z.vidas.length = 0; z.ref = null; z.ang0 = NaN; z.giro = 0; z.ev = z.rt = z.n = z.k = z.soma = 0; return z;
}
const dentro = (x) => limitar(x, ARENA.x0 + 14, ARENA.x1 - 14), dentroY = (y) => limitar(y, ARENA.y0 + 14, ARENA.y1 - 14);
// A runa Espelho duplica a zona campo a campo: a cópia ganha listas próprias e gira o que for direção (z.ang0 = ângulo de lançamento).
function separar(j, z) {
  z.ids = [...z.ids]; z.refs = [...z.refs]; z.vidas = [...z.vidas]; z.pts = new Float32Array(z.pts); z.meu = z; z.giro = Number.isNaN(z.ang0) ? 0 : z.ang - z.ang0; if (!z.giro) return;
  const p = j.jogador, c = Math.cos(z.giro), s = Math.sin(z.giro); for (let i = 0; i < PTS; i += 2) { const dx = z.pts[i] - p.x, dy = z.pts[i + 1] - p.y; z.pts[i] = p.x + dx * c - dy * s; z.pts[i + 1] = p.y + dx * s + dy * c; }
}
// Zona de magia: cuida do fim, das pausas e da runa Rastro; `viver` roda a cada quadro e `fim` uma vez.
function zona(tipo, viver, fim = null, { semRastro = false, aoCopiar = null } = {}) {
  registrarZona(tipo, (j, x, z, dt, m, f) => {
    if (!m || !z.ids) { z.vivo = false; return; }
    if (z.meu !== z) { separar(j, z); aoCopiar?.(j, x, z, m, f); if (!z.vivo) return; }
    if (z.t < 0) return; // ainda não começou (repetições em fila)
    z.ev -= dt;
    if (f.rastro && !semRastro && (z.rt -= dt) <= 0) { z.rt = 0.45; largarRastro(j, x, m, f, z.x, z.y, limitar(z.r * 0.5, 16, 60), 1.5); }
    if (z.t >= z.dur) { z.vivo = false; fim?.(j, x, z, m, f); return; }
    viver(j, x, z, dt, m, f);
  }, { guiada: true }); // cada uma resolve Perseguir do seu jeito
}
// Um golpe em um inimigo, com o evento de acerto da fase limitado por zona.
function bater(j, x, z, m, f, e, dano, dx, dy, peso = 1, origem = f.origem) {
  golpear(j, e, dano, f, dx, dy, peso, origem); somAcerto(j, x);
  if (f.aoAcertar && z.ev <= 0 && reagir(j, x, m, f, e)) z.ev = 0.35;
}
function baterArea(j, x, z, m, f, px, py, r, dano, origem = f.origem) {
  const n = golpearArea(j, x, m, f, px, py, r, dano, z.ev <= 0 ? 2 : 0, origem); if (n) { somAcerto(j, x); if (z.ev <= 0) z.ev = 0.35; } return n;
}
// Status em todos no círculo (depois do dano).
function aplicarArea(j, px, py, r, tipo, dur, origem) {
  const L = j.inimigosEm(px, py, r, C); ST.origem = origem; let n = 0;
  for (let i = 0; i < L.length; i++) if (tocavel(L[i]) && j.aplicar(L[i], tipo, dur, ST)) n++;
  return n;
}
function rumo(z, tx, ty, v) { const dx = tx - z.x, dy = ty - z.y, d = Math.hypot(dx, dy); if (d > 1) { const q = Math.min(d, v); z.x += dx / d * q; z.y += dy / d * q; } return d; }
function deslizar(j, z, f, alcance, vel, dt) { if (!f.persegue) return; const a = j.maisProximo(z.x, z.y, alcance); if (a) rumo(z, a.x, a.y, vel * f.persegue * f.velMult * dt); }
const passou = (z, dt) => { z.tiqueT -= dt; if (z.tiqueT > 0) return false; z.tiqueT = Math.max(z.tiqueT + z.tique, 0.02); return true; };
const ligado = (z) => !!z.ref && z.ref.vivo && !(z.ref.fora && !(z.ref.encanto > 0)) && z.ref.id === z.alvo; // alvo que saiu da tela está perdido; aliado, não
const ligar = (z, e) => { z.ref = e; z.alvo = e ? e.id : 0; };
function maisForte(j, px, py, alcance, ignorar, comChefe = true) {
  let b = null; const P = j.inimigos;
  for (let i = 0; i < P.n; i++) { const e = P.itens[i]; if (!tocavel(e) || (e.chefe && !comChefe) || ignorar.includes(e.id)) continue; if (dist2(px, py, e.x, e.y) < alcance * alcance && (!b || e.vida > b.vida)) b = e; }
  return b;
}
// Alvos já tomados por outras zonas iguais (em `usados`).
function alvosTomados(j, z, tipo, m) { usados.length = 0; for (let i = 0; i < j.zonas.n; i++) { const o = j.zonas.itens[i]; if (o.vivo && o !== z && o.tipo === tipo && o.magia === m && o.alvo) usados.push(o.alvo); } return usados; }
function contar(j, tipo, m) { let n = 0; for (let i = 0; i < j.zonas.n; i++) { const z = j.zonas.itens[i]; if (z.vivo && z.tipo === tipo && z.magia === m) n++; } return n; }
// Abre vaga: a mais antiga deste tipo sai de cena (termina como se o tempo dela tivesse acabado).
function darVaga(j, tipo, m, teto) { if (contar(j, tipo, m) < teto) return; let v = null; for (let i = 0; i < j.zonas.n; i++) { const z = j.zonas.itens[i]; if (z.vivo && z.tipo === tipo && z.magia === m && z.t < z.dur && (!v || z.id < v.id)) v = z; } if (v) v.t = v.dur; }
const raioDe = (f) => (f.origemRaio ??= { magia: f.origem.magia, fase: f.i, raio: true }); // criada uma vez por fase compilada
const ocupado = (e) => e.estado === 'mira' || e.estado === 'investida' || e.estado === 'carga';
function arrastar(j, e, dx, dy, forca, dt) { if (!ocupado(e)) j.empurrar(e, dx, dy, forca * 6 * dt); } // força contínua: velocidade final perto de `forca`/massa

// Lugar onde o caçador pode aparecer de repente: dentro da arena e longe de inimigos, projéteis, avisos e zonas hostis.
export function lugarSeguro(j, px, py) {
  const R = j.jogador.r, folga = R + 16;
  if (!(px >= ARENA.x0 + R && px <= ARENA.x1 - R && py >= ARENA.y0 + R && py <= ARENA.y1 - R)) return false;
  for (let i = 0, P = j.inimigos; i < P.n; i++) { const e = P.itens[i]; if (!e.vivo || e.encanto > 0) continue; const d = e.r + R + (e.chefe ? 46 : 30); if (dist2(px, py, e.x, e.y) < d * d) return false; }
  for (let i = 0, P = j.projInimigos; i < P.n; i++) { // trajeto do próximo meio segundo
    const q = P.itens[i]; if (!q.vivo) continue; const v2 = q.vx * q.vx + q.vy * q.vy, k = v2 > 0 ? limitar(((px - q.x) * q.vx + (py - q.y) * q.vy) / v2, 0, 0.5) : 0, d = q.r + folga;
    if (dist2(px, py, q.x + q.vx * k, q.y + q.vy * k) < d * d) return false;
  }
  for (let i = 0, P = j.telegraphs; i < P.n; i++) {
    const g = P.itens[i]; if (!g.vivo) continue;
    if (g.tipo !== 'linha') { if (dist2(px, py, g.x, g.y) < (g.r + folga) * (g.r + folga)) return false; continue; }
    const c = Math.cos(g.ang), s = Math.sin(g.ang), dx = px - g.x, dy = py - g.y, ao = dx * c + dy * s; if (ao > -folga && ao < g.comp + folga && Math.abs(dy * c - dx * s) < g.larg / 2 + folga) return false;
  }
  for (let i = 0, P = j.zonas; i < P.n; i++) { const z = P.itens[i]; if (z.vivo && !z.magia && !z.origem && z.tipo !== 'clone' && dist2(px, py, z.x, z.y) < (z.r + folga) * (z.r + folga)) return false; } // sem dono = do cenário ou dos chefes
  return true;
}

const forma = (id, lancar) => registrarForma(id, { lancar });
// Golpe que cai em grupos diferentes: cada um evita onde já há zona igual desta magia.
function mirarAdiante(j, x, t) { const e = j.maisProximo(x.alvo.x, x.alvo.y, 30); if (e && !(e.preso > 0) && !(e.sono > 0)) { x.alvo.x = dentro(x.alvo.x + limitar(e.vx || 0, -110, 110) * t); x.alvo.y = dentroY(x.alvo.y + limitar(e.vy || 0, -110, 110) * t); } } // golpes que demoram a cair miram onde o alvo vai estar
function emGrupos(tipo, cria, adianta = 0) {
  return (j, x, m, f) => { let saiu = false; const b = m.def.base, r = b.raio * areaDe(j, m, f); for (let k = 0; k < f.qtd; k++) { if (!melhorAglomerado(j, x, m, tipo, b.alcance, r)) break; if (adianta) mirarAdiante(j, x, b.dur * adianta); if (!cria(j, x, m, f, b, x.alvo.x, x.alvo.y, r, k)) break; saiu = true; } return saiu; };
}

// === INICIAIS =====================================================================
// Bastet: Garras do Nilo. Golpe instantâneo de perto, um lado de cada vez.
forma('garras', (j, x, m, f, px, py) => {
  const b = m.def.base, area = areaDe(j, m, f), r = b.raio * area, alcance = b.alcance * Math.sqrt(area) * (1 + 0.3 * f.persegue); usados.length = 0; let ang = 0, saiu = false;
  for (let k = 0; k < f.qtd; k++) {
    const e = j.maisProximo(px, py, alcance, usados); if (!e && !k) return false;
    if (e) { usados.push(e.id); ang = Math.atan2(e.y - py, e.x - px); } else ang += TAU / f.qtd;
    const d = e ? Math.hypot(e.x - px, e.y - py) : 60, ate = f.persegue ? d : Math.min(d, 78 * Math.sqrt(area)), cx = px + Math.cos(ang) * ate, cy = py + Math.sin(ang) * ate, g = cresceLonge(j, f, cx, cy) * cresce(f, 0.3);
    j.efeito('garras', cx, cy, r * Math.sqrt(g), 0.26, m.def.cor, ang, m.estado.vez++ % 2 ? 1 : -1);
    if (f.rastro) largarRastro(j, x, m, f, cx, cy, r * 0.6);
    if (golpearArea(j, x, m, f, cx, cy, r * Math.sqrt(g), danoDe(j, m, f) * forcaArea(f) * g, 2)) somAcerto(j, x);
    saiu = true;
  }
  return saiu;
});

// Magia centrada no caçador: a cópia da runa Espelho nasce ao lado, no rumo do giro.
function deslocarCopia(j, z) { const e = j.maisProximo(z.x, z.y, 400), a = (e ? Math.atan2(e.y - z.y, e.x - z.x) : 0) + z.giro; z.x = dentro(z.x + Math.cos(a) * z.r * 0.85); z.y = dentroY(z.y + Math.sin(a) * z.r * 0.85); }
// Anel que cresce e atinge cada um uma vez. `aoPassar(e)` devolve true se cuidou do inimigo no lugar do golpe.
function anel(j, x, z, dt, m, f, aoPassar) {
  const p = j.jogador; if (!z.k) { z.k = 1; if (f.i === 0) { z.x = p.x; z.y = p.y; } if (z.giro) deslocarCopia(j, z); }
  if (f.persegue) { const e = j.maisProximo(z.x, z.y, z.r + 200, z.ids); if (e && dist2(e.x, e.y, z.x, z.y) > z.r * z.r * 0.8) rumo(z, e.x, e.y, (170 + 150 * f.persegue) * dt); }
  const fr = limitar(z.t / z.dur * 1.12, 0, 1), L = j.inimigosEm(z.x, z.y, z.r * fr, A), g = cresce(f, fr);
  for (let i = 0; i < L.length; i++) { const e = L[i]; if (!tocavel(e) || z.ids.includes(e.id)) continue; z.ids.push(e.id); if (!aoPassar?.(e)) bater(j, x, z, m, f, e, z.dano * g, e.x - z.x, e.y - z.y); }
}
// Shiva: Dança da Destruição. Compasso de três: o terceiro pulso é maior.
forma('danca', (j, x, m, f, px, py) => {
  const b = m.def.base, forte = m.estado.vez % 3 === 2, R = b.raio * areaDe(j, m, f) * (forte ? 1.32 : 1); if (!j.maisProximo(px, py, R + 14 + 70 * f.persegue)) return false;
  for (let k = 0; k < f.qtd; k++) { const z = nova(j, x, m, f, 'danca', px, py, R, b.dur / f.velMult, danoDe(j, m, f) * forcaArea(f) * (forte ? 1.5 : 1)); if (!z) return k > 0; z.ang0 = z.ang; z.t = -0.16 * k; z.a = forte ? 1 : 0; z.b = m.estado.vez; }
  m.estado.vez++; return true;
});
zona('danca', (j, x, z, dt, m, f) => anel(j, x, z, dt, m, f));

// Iara: Canto da Iara. O mesmo anel, que encanta os primeiros que ouvem (z.n = encantos restantes).
forma('canto', (j, x, m, f, px, py) => {
  const b = m.def.base, R = b.raio * areaDe(j, m, f); if (!j.maisProximo(px, py, R + 14 + 70 * f.persegue)) return false;
  for (let k = 0; k < f.qtd; k++) { const z = nova(j, x, m, f, 'canto', px, py, R, b.dur / f.velMult, danoDe(j, m, f) * forcaArea(f)); if (!z) return k > 0; z.ang0 = z.ang; z.t = -0.3 * k; z.n = b.encantos; }
  return true;
});
let _z = null, _j = null, _f = null; // contexto do extra do anel, sem criar função por quadro
const encantarOuvinte = (e) => {
  if (_z.n <= 0 || e.chefe) return false; _z.n--; golpear(_j, e, Math.min(e.vida * 0.4, _z.dano * 0.4), _f, e.x - _z.x, e.y - _z.y, 0.5); if (!e.vivo || e.vida <= 0) return true;
  ST.origem = _f.origem; _j.aplicar(e, 'encanto', _z.magia.def.base.encanta, ST); _j.efeito('encantou', e.x, e.y, e.r + 12, 0.6, _z.cor); return true;
};
zona('canto', (j, x, z, dt, m, f) => { _z = z; _j = j; _f = f; anel(j, x, z, dt, m, f, encantarOuvinte); });

// Éris: Maçã da Discórdia. Voa até o grupo (z.b,z.c = de onde saiu) e cai.
forma('maca', emGrupos('maca', (j, x, m, f, b, tx, ty, r, k) => { const z = nova(j, x, m, f, 'maca', tx, ty, r, (b.dur + k * 0.12) / f.velMult, danoDe(j, m, f) * forcaArea(f)); if (z) { z.b = j.jogador.x; z.c = j.jogador.y; } return z; }, 0.8));
zona('maca', (j, x, z, dt, m, f) => deslizar(j, z, f, 260, 130, dt), (j, x, z, m, f) => {
  const g = cresceLonge(j, f, z.x, z.y), r = z.r * Math.sqrt(g); j.efeito('macaCaiu', z.x, z.y, r, 0.45, z.cor); somExplosao(j, x);
  baterArea(j, x, z, m, f, z.x, z.y, r, z.dano * g); aplicarArea(j, z.x, z.y, r, 'discordia', m.def.base.briga, f.origem);
}, { semRastro: true });

// Morfeu: Areia do Sono. Pousa, adormece quem entra e, ao acabar, o pesadelo golpeia.
forma('areiaSono', emGrupos('areiaSono', (j, x, m, f, b, tx, ty, r) => nova(j, x, m, f, 'areiaSono', tx, ty, r, b.dur / Math.sqrt(f.velMult), danoDe(j, m, f) * forcaArea(f), 0.2)));
zona('areiaSono', (j, x, z, dt, m, f) => { deslizar(j, z, f, 260, 70, dt); if (z.t > 0.18 && passou(z, dt)) aplicarArea(j, z.x, z.y, z.r, 'sono', m.def.base.sono, f.origem); }, (j, x, z, m, f) => {
  const g = cresce(f, 1, 0.5), r = z.r * Math.sqrt(g); j.efeito('pesadelo', z.x, z.y, r, 0.4, z.cor); somExplosao(j, x); baterArea(j, x, z, m, f, z.x, z.y, r, z.dano * g); aplicarArea(j, z.x, z.y, r, 'sono', m.def.base.sono * 0.5, f.origem); // quem acordou com o golpe volta a dormir
});

// Hefesto: Torreta Forjada. Fica onde foi montada e atira sozinha.
const TETO_TORRETA = 3;
forma('torreta', (j, x, m, f, px, py) => {
  const b = m.def.base, e = j.maisProximo(px, py, b.alcance * 1.35); if (!e) return false; const ang = Math.atan2(e.y - py, e.x - px); let saiu = false;
  for (let k = 0; k < f.qtd; k++) {
    darVaga(j, 'torreta', m, TETO_TORRETA + f.qtd - 1); const a = ang + 0.7 + k * TAU / f.qtd + m.estado.vez++ * 2.1;
    const z = nova(j, x, m, f, 'torreta', dentro(px + Math.cos(a) * 58), dentroY(py + Math.sin(a) * 58), 20, b.dur, 0, b.cadencia / f.velMult); if (!z) break; z.ang = ang; z.tiqueT = 0.3; saiu = true;
  }
  if (saiu) j.som('encaixe'); return saiu;
});
zona('torreta', (j, x, z, dt, m, f) => {
  const b = m.def.base, area = areaDe(j, m, f), e = j.maisProximo(z.x, z.y, b.alcance * Math.sqrt(area) * (1 + 0.2 * f.persegue)); z.a = Math.max(0, z.a - dt * 7); // z.a = recuo do cano
  if (!e) { z.tiqueT = Math.max(0, z.tiqueT - dt); return; }
  const alvo = Math.atan2(e.y - z.y, e.x - z.x); let d = Math.atan2(Math.sin(alvo - z.ang), Math.cos(alvo - z.ang)); z.ang += limitar(d, -11 * dt, 11 * dt);
  if (!passou(z, dt)) return; z.ang = alvo; z.a = 1;
  if (novoProjetil(j, m, f, 'rebite', z.x + Math.cos(alvo) * 22, z.y - 8 + Math.sin(alvo) * 22, Math.atan2(e.y - z.y + 8 - Math.sin(alvo) * 22, e.x - z.x - Math.cos(alvo) * 22), b.vel * f.velMult, b.raio * area, b.alcance * 1.25 / b.vel)) j.som('disparo');
}, (j, x, z) => j.explodirParticulas(z.x, z.y, z.cor, 6, 120));

// === ANANSI =======================================================================
// Fio do Destino: os ligados tomam dano por tique e dividem entre si metade de qualquer outro dano que um deles sofra.
const PARTILHA = 0.5;
forma('fio', (j, x, m, f, px, py) => {
  const b = m.def.base, area = areaDe(j, m, f), salto = b.raio * area * (1 + 0.3 * f.persegue); usados.length = 0; let saiu = false;
  for (let k = 0; k < f.qtd; k++) {
    let e = j.maisProximo(px, py, b.alcance, usados); if (!e) break;
    const z = nova(j, x, m, f, 'fio', e.x, e.y, 20 * area, b.dur, danoDe(j, m, f) * forcaArea(f), 0.5 / f.velMult); if (!z) break; z.tiqueT = 0.12; saiu = true;
    for (let n = Math.min(b.elos + f.perfura, PTS / 2); e && n > 0; n--) { usados.push(e.id); amarrar(z, e); e = j.maisProximo(e.x, e.y, salto, usados); }
    marcarPontos(z);
  }
  return saiu;
});
function amarrar(z, e) { z.refs.push(e); z.ids.push(e.id); z.vidas.push(e.vida); }
function marcarPontos(z) { z.n = z.refs.length; for (let i = 0; i < z.n; i++) { z.pts[i * 2] = z.refs[i].x; z.pts[i * 2 + 1] = z.refs[i].y; } }
zona('fio', (j, x, z, dt, m, f) => {
  const b = m.def.base, R = z.refs, V = z.vidas;
  for (let i = R.length - 1; i >= 0; i--) {
    const e = R[i], vale = e.vivo && e.id === z.ids[i]; z.soma += Math.max(0, V[i] - (vale ? Math.max(0, e.vida) : 0)); V[i] = vale ? e.vida : 0;
    if (!vale || e.encanto > 0) { const u = R.length - 1; R[i] = R[u]; V[i] = V[u]; z.ids[i] = z.ids[u]; R.length = V.length = z.ids.length = u; }
  }
  if (f.persegue && R.length && R.length < b.elos + f.perfura) { const u = R[R.length - 1], e = j.maisProximo(u.x, u.y, b.raio * areaDe(j, m, f) * (1 + 0.3 * f.persegue), z.ids); if (e) amarrar(z, e); } // busca quem ocupe a ponta solta
  if (!R.length) { z.vivo = false; return; }
  marcarPontos(z); z.x = R[0].x; z.y = R[0].y; if (!passou(z, dt)) return;
  const g = cresce(f, z.t / z.dur), dano = z.dano * g + z.soma * PARTILHA / R.length; z.soma = 0; z.a = 1; const n = R.length;
  for (let i = 0; i < n; i++) { const e = R[i]; if (!tocavel(e)) continue; const o = R[(i + 1) % n]; bater(j, x, z, m, f, e, dano, e.x - o.x || 1, e.y - o.y, 0.5); V[i] = Math.max(0, e.vida); }
}, null, { aoCopiar(j, x, z, m, f) { // a cópia amarra outro grupo
  const b = m.def.base, salto = b.raio * areaDe(j, m, f); usados.length = 0; for (const id of z.ids) usados.push(id); z.ids.length = z.refs.length = z.vidas.length = 0;
  let e = j.maisProximo(z.x, z.y, b.alcance * 1.5, usados); if (!e) { usados.length = 0; e = j.maisProximo(z.x, z.y, b.alcance * 1.5); } for (let n = Math.min(b.elos + f.perfura, PTS / 2); e && n > 0; n--) { usados.push(e.id); amarrar(z, e); e = j.maisProximo(e.x, e.y, salto, usados); }
} });

// Armadilha de Histórias: puxa quem está em volta; no miolo, prende.
forma('historias', emGrupos('historias', (j, x, m, f, b, tx, ty, r) => nova(j, x, m, f, 'historias', tx, ty, r, b.dur, danoDe(j, m, f) * forcaArea(f), 0.5 / f.velMult)));
zona('historias', (j, x, z, dt, m, f) => {
  deslizar(j, z, f, 360, 45, dt); const miolo = z.r * 0.42, L = j.inimigosEm(z.x, z.y, z.r, A), tique = passou(z, dt), g = cresce(f, z.t / z.dur);
  for (let i = 0; i < L.length; i++) {
    const e = L[i]; if (!tocavel(e)) continue; const dx = z.x - e.x, dy = z.y - e.y, d2 = dx * dx + dy * dy;
    if (d2 > 400) arrastar(j, e, dx, dy, 170 * Math.sqrt(f.velMult), dt);
    if (d2 < miolo * miolo) { ST.origem = f.origem; if (!(e.teia > 0)) j.aplicar(e, 'preso', 0.5, ST); j.aplicar(e, 'teia', 0.25, ST); if (tique) bater(j, x, z, m, f, e, z.dano * g, -dx, -dy, 0.4); }
  }
}, (j, x, z, m, f) => { const g = cresce(f, 1), r = z.r * 0.55 * Math.sqrt(g); j.efeito('livroFecha', z.x, z.y, r, 0.45, z.cor); somExplosao(j, x); baterArea(j, x, z, m, f, z.x, z.y, r, z.dano * 3 * g); });

// === AMATERASU ====================================================================
// Espelho Sagrado: gira ao redor do caçador, vai ao encontro do projétil mais próximo e o devolve. Também lança feixes de sol.
forma('espelhoSagrado', (j, x, m, f, px, py) => {
  const b = m.def.base; if (!j.maisProximo(px, py, b.alcance) && !j.projInimigos.n) return false; const base = j.rng() * TAU; let saiu = false;
  for (let k = 0; k < f.qtd; k++) { darVaga(j, 'espelhoSagrado', m, 6); const z = nova(j, x, m, f, 'espelhoSagrado', px, py, b.raio * areaDe(j, m, f), b.dur, 0, 0.6 / f.velMult); if (!z) break; z.ang = base + k * TAU / f.qtd; z.tiqueT = 0.15 + k * 0.1; saiu = true; }
  return saiu;
});
const raioDeLuz = (j, m, f, z, e, forca) => { const b = m.def.base, a = e ? Math.atan2(e.y - z.y, e.x - z.x) : z.ang, p = novoProjetil(j, m, f, 'raioSol', z.x, z.y, a, b.vel * f.velMult, 9 * areaDe(j, m, f), b.alcance * 1.2 / b.vel); if (p) p.dano *= forca; return p; };
zona('espelhoSagrado', (j, x, z, dt, m, f) => {
  const p = j.jogador, b = m.def.base, Q = j.projInimigos, R = 56 + z.r * 0.3; z.a = Math.max(0, z.a - dt * 4); let q = null, md = 190 * 190; // z.a = brilho depois de refletir
  for (let i = 0; i < Q.n; i++) { const o = Q.itens[i]; if (!o.vivo || dist2(o.x, o.y, p.x, p.y) > 240 * 240) continue; const d = dist2(o.x, o.y, z.x, z.y); if (d < md) { md = d; q = o; } }
  if (q) { const d = Math.atan2(q.y - p.y, q.x - p.x) - z.ang, v = 9 * f.velMult * dt; z.ang += limitar(Math.atan2(Math.sin(d), Math.cos(d)), -v, v); } else z.ang = (z.ang + 1.5 * f.velMult * dt) % TAU;
  z.x = p.x + Math.cos(z.ang) * R; z.y = p.y + Math.sin(z.ang) * R;
  for (let i = 0; i < Q.n; i++) {
    const o = Q.itens[i]; if (!o.vivo || dist2(o.x, o.y, z.x, z.y) > (z.r + o.r + 4) ** 2) continue;
    o.vivo = false; z.a = 1; raioDeLuz(j, m, f, z, j.maisProximo(z.x, z.y, b.alcance), 1.8); j.efeito('reflexo', z.x, z.y, z.r + 8, 0.3, z.cor, z.ang); j.som('escudo');
  }
  const e = j.maisProximo(z.x, z.y, b.alcance); if (!e) { z.tiqueT = Math.max(0, z.tiqueT - dt); return; }
  if (passou(z, dt)) { z.a = Math.max(z.a, 0.5); raioDeLuz(j, m, f, z, e, 1); }
});
// Amanhecer: o disco sobe em meio segundo e estoura.
forma('amanhecer', (j, x, m, f, px, py) => {
  const b = m.def.base, r = b.raio * areaDe(j, m, f); if (!j.maisProximo(px, py, r + 90 * f.persegue)) return false;
  for (let k = 0; k < f.qtd; k++) { const z = nova(j, x, m, f, 'amanhecer', px, py, r, (b.dur + 0.4 * k) / f.velMult, danoDe(j, m, f) * forcaArea(f)); if (!z) return k > 0; z.ang0 = z.ang; }
  return true;
});
zona('amanhecer', (j, x, z, dt, m, f) => {
  const p = j.jogador; if (z.giro && !z.k) { z.k = 1; deslocarCopia(j, z); } if (f.i !== 0 || z.giro) { deslizar(j, z, f, z.r + 160, 160, dt); return; }
  let tx = p.x, ty = p.y; if (f.persegue) { const e = j.maisProximo(p.x, p.y, z.r + 160); if (e) { const k = Math.min(0.75, 0.4 * f.persegue); tx += (e.x - p.x) * k; ty += (e.y - p.y) * k; } } rumo(z, tx, ty, 900 * dt);
}, (j, x, z, m, f) => {
  const g = cresce(f, 1, 0.45), r = z.r * Math.sqrt(g); j.efeito('amanhecer', z.x, z.y, r, 0.6, z.cor); somExplosao(j, x); baterArea(j, x, z, m, f, z.x, z.y, r, z.dano * g);
  ST.dps = z.dano * 0.22; aplicarArea(j, z.x, z.y, r, 'queima', 3, f.origem); aplicarArea(j, z.x, z.y, r, 'cego', 2.4, f.origem);
});

// === QUETZALCÓATL =================================================================
// Serpente de Vento: entra pelas costas do caçador e ondula até sair da arena. z.a = direção; z.b,z.c = eixo; pts = corpo.
forma('serpenteVento', (j, x, m, f, px, py) => {
  const b = m.def.base, r = b.raio * areaDe(j, m, f); if (!melhorAglomerado(j, x, m, 'serpenteVento', b.alcance, r * 2.5)) return false; const ang = Math.atan2(x.alvo.y - py, x.alvo.x - px); let saiu = false;
  for (let k = 0; k < f.qtd; k++) {
    const a = ang + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.42, sx = px - Math.cos(a) * 190, sy = py - Math.sin(a) * 190;
    const z = nova(j, x, m, f, 'serpenteVento', sx, sy, r, b.dur, danoDe(j, m, f) * forcaArea(f), 0.035); if (!z) break; z.a = z.ang = z.ang0 = a; z.b = sx; z.c = sy; for (let i = 0; i < PTS; i += 2) { z.pts[i] = sx; z.pts[i + 1] = sy; } saiu = true;
  }
  return saiu;
});
const foraDaArena = (px, py, M) => px < ARENA.x0 - M || px > ARENA.x1 + M || py < ARENA.y0 - M || py > ARENA.y1 + M;
zona('serpenteVento', (j, x, z, dt, m, f) => {
  const v = m.def.base.vel * f.velMult, T = z.pts;
  if (f.persegue) { const e = j.maisProximo(z.x, z.y, 320, z.ids); if (e) { const d = Math.atan2(e.y - z.y, e.x - z.x) - z.a; z.a += limitar(Math.atan2(Math.sin(d), Math.cos(d)), -2.6 * f.persegue * dt, 2.6 * f.persegue * dt); } }
  z.b += Math.cos(z.a) * v * dt; z.c += Math.sin(z.a) * v * dt; const o = Math.sin(z.t * 7) * 30, nx = z.b - Math.sin(z.a) * o, ny = z.c + Math.cos(z.a) * o; z.ang = Math.atan2(ny - z.y, nx - z.x); z.x = nx; z.y = ny;
  if (passou(z, dt)) { T.copyWithin(2, 0, PTS - 2); T[0] = nx; T[1] = ny; }
  if (z.t > 0.7 && foraDaArena(T[PTS - 2], T[PTS - 1], 60)) { z.vivo = false; return; }
  const g = cresce(f, z.t * v / 700), r = z.r * Math.sqrt(g);
  for (let s = 0; s < 3; s++) { // cabeça e dois trechos do corpo
    const L = j.inimigosEm(s ? T[s * 10] : nx, s ? T[s * 10 + 1] : ny, s ? r * 0.7 : r, A);
    for (let i = 0; i < L.length; i++) { const e = L[i]; if (!tocavel(e)) continue; if (!s) arrastar(j, e, Math.cos(z.a), Math.sin(z.a), 330, dt); if (z.ids.includes(e.id)) continue; z.ids.push(e.id); bater(j, x, z, m, f, e, z.dano * g, Math.cos(z.a), Math.sin(z.a)); j.empurrar(e, Math.cos(z.a), Math.sin(z.a), 260); }
  }
}, null, { aoCopiar(j, x, z) { z.a += z.giro; z.b = z.x; z.c = z.y; } });
// Chuva de Penas: cada pena fere um círculo pequeno.
forma('penas', emGrupos('penas', (j, x, m, f, b, tx, ty, r) => nova(j, x, m, f, 'penas', tx, ty, r, b.dur, danoDe(j, m, f) * forcaArea(f), 0.13 / f.velMult)));
zona('penas', (j, x, z, dt, m, f) => {
  deslizar(j, z, f, 340, 95, dt); const g = cresce(f, z.t / z.dur);
  for (let q = 0; q < 3 && passou(z, dt); q++) {
    let a = j.rng() * TAU, d = Math.sqrt(j.rng()) * z.r, px = z.x + Math.cos(a) * d, py = z.y + Math.sin(a) * d;
    if (z.n++ % 2) { const L = j.inimigosEm(z.x, z.y, z.r, A), e = L.length ? L[Math.floor(j.rng() * L.length)] : null; if (e && tocavel(e)) { px = e.x; py = e.y; } } // metade mira alguém
    j.efeito('penaCai', px, py, 15, 0.4, z.n % 3 ? z.cor : '#3FE0B8'); baterArea(j, x, z, m, f, px, py, 27 * areaDe(j, m, f) * Math.sqrt(g), z.dano * g);
  }
});

// === LOKI =========================================================================
// Máscaras: pousa num canto livre perto do caçador. Ao fim, se ele estiver cercado e o lugar for seguro, os dois trocam; senão ela pula no grupo.
const CERCO = 105;
forma('mascaras', (j, x, m, f, px, py) => {
  const b = m.def.base; if (!j.maisProximo(px, py, b.alcance)) return false; const r = b.raio * areaDe(j, m, f); let saiu = false;
  for (let k = 0; k < f.qtd; k++) {
    let mx = px, my = py, nota = -1; const gira = j.rng() * TAU;
    for (let i = 0; i < 8; i++) { const a = gira + i * TAU / 8, qx = dentro(px + Math.cos(a) * (150 + 14 * k)), qy = dentroY(py + Math.sin(a) * (150 + 14 * k)), e = j.maisProximo(qx, qy, 400), q = (e ? dist2(qx, qy, e.x, e.y) : 2e5) + dist2(qx, qy, px, py); if (q > nota) { nota = q; mx = qx; my = qy; } }
    const z = nova(j, x, m, f, 'mascaras', mx, my, r, (b.dur + 0.18 * k) / f.velMult, danoDe(j, m, f) * forcaArea(f)); if (!z) break; z.k = f.i === 0 && k === 0 ? 1 : 0; saiu = true;
  }
  return saiu;
});
zona('mascaras', () => {}, (j, x, z, m, f) => {
  const p = j.jogador; let ex = z.x, ey = z.y;
  if (z.k && !j.subindo && p.dashT <= 0 && j.maisProximo(p.x, p.y, CERCO) && lugarSeguro(j, z.x, z.y)) { ex = p.x; ey = p.y; j.efeito('troca', p.x, p.y, 34, 0.45, z.cor, z.x, z.y); p.x = z.x; p.y = z.y; p.vx = p.vy = 0; p.invT = Math.max(p.invT, 0.45); }
  else { const e = j.maisProximo(z.x, z.y, 300 * (1 + 0.3 * f.persegue)); if (e) { j.efeito('troca', z.x, z.y, 20, 0.3, z.cor, e.x, e.y); ex = e.x; ey = e.y; } }
  if (f.persegue && melhorAglomerado(j, x, m, '', m.def.base.alcance, z.r)) { const d = Math.hypot(x.alvo.x - ex, x.alvo.y - ey) || 1, v = Math.min(d, 110 * f.persegue); ex += (x.alvo.x - ex) / d * v; ey += (x.alvo.y - ey) / d * v; } // procura o miolo do grupo
  const g = cresceLonge(j, f, ex, ey) * cresce(f, 0.3), r = z.r * Math.sqrt(g); z.x = ex; z.y = ey; j.efeito('mascaraRi', ex, ey, r, 0.5, z.cor); j.explodirParticulas(ex, ey, '#54F08A', 8, 210); somExplosao(j, x);
  baterArea(j, x, z, m, f, ex, ey, r, z.dano * g, f.origemClone);
}, { aoCopiar: (j, x, z) => { z.k = 0; } });
const SOLTA = { aoCopiar(j, x, z) { if (z.ref) z.ids.push(z.alvo); ligar(z, null); z.k = 1; } }; // a cópia procura outro alvo
// Saltador: corre até o alvo, golpeia ao chegar e escolhe o próximo. z.n = saltos que restam, z.c = distância do salto atual.
function saltar(j, x, z, dt, m, f, raio, vel, aoChegar) {
  if (!ligado(z) || !tocavel(z.ref)) { const e = j.maisProximo(z.x, z.y, m.def.base.alcance * (z.k ? 0.7 : 1) * (1 + 0.35 * f.persegue), z.ids); ligar(z, e); if (!e) return false; z.c = Math.max(20, Math.hypot(e.x - z.x, e.y - z.y)); }
  const e = z.ref; z.ang = Math.atan2(e.y - z.y, e.x - z.x); const d = rumo(z, e.x, e.y, vel * f.velMult * (1 + 0.25 * f.persegue) * dt); z.b = Math.sin(limitar(d / z.c, 0, 1) * Math.PI) * Math.min(46, z.c * 0.32); // altura do pulo
  if (d > e.r * 0.6 + vel * dt) return true;
  z.ids.push(e.id); ligar(z, null); z.k++; z.n--; z.b = 0; aoChegar(j, x, z, m, f, raio * areaDe(j, m, f)); return true;
}
// Chamas Verdes
forma('chamasVerdes', (j, x, m, f, px, py, id) => {
  const b = m.def.base; usados.length = 0; if (id) usados.push(id); let saiu = false;
  for (let k = 0; k < f.qtd; k++) { const e = j.maisProximo(px, py, b.alcance, usados) ?? (k ? j.maisProximo(px, py, b.alcance) : null); if (!e) break; usados.push(e.id); const z = nova(j, x, m, f, 'chamaVerde', px, py, b.raio, b.dur, danoDe(j, m, f)); if (!z) break; if (id) z.ids.push(id); ligar(z, e); z.c = Math.max(20, Math.hypot(e.x - px, e.y - py)); z.n = b.saltos + f.perfura; saiu = true; }
  return saiu;
});
const queimarVerde = (j, x, z, m, f, r) => { const g = cresce(f, z.k / 6); baterArea(j, x, z, m, f, z.x, z.y, r, z.dano * g); ST.dps = z.dano * 0.3; aplicarArea(j, z.x, z.y, r, 'queima', 2, f.origem); j.efeito('fogoVerde', z.x, z.y, r, 0.35, z.cor); };
zona('chamaVerde', (j, x, z, dt, m, f) => { if (z.n <= 0 || !saltar(j, x, z, dt, m, f, m.def.base.raio, m.def.base.vel, queimarVerde)) z.t = Math.max(z.t, z.dur - 0.25); }, null, SOLTA);

// === IANSÃ ========================================================================
// Espada de Cobre: um arco que avança. z.a = raio atual.
forma('espadaCobre', (j, x, m, f, px, py) => {
  const b = m.def.base, area = areaDe(j, m, f), e = j.maisProximo(px, py, b.alcance * Math.sqrt(area) * 1.05); if (!e) return false; const ang = Math.atan2(e.y - py, e.x - px);
  for (let k = 0; k < f.qtd; k++) { const z = nova(j, x, m, f, 'corteCobre', px, py, b.raio * area, b.dur / f.velMult, danoDe(j, m, f) * forcaArea(f)); if (!z) return k > 0; z.ang = ang + (k ? [Math.PI, TAU / 4, -TAU / 4, 0.8, -0.8][(k - 1) % 5] : 0); z.b = (m.estado.vez + k) % 2 ? 1 : -1; z.c = 0.78 + 0.16 * f.persegue; } // z.c = meia-abertura
  m.estado.vez++; return true;
});
zona('corteCobre', (j, x, z, dt, m, f) => {
  const b = m.def.base, fr = z.t / z.dur, area = areaDe(j, m, f), g = cresce(f, fr); z.a = 26 + b.alcance * Math.sqrt(area) * fr;
  if (f.persegue) { const e = j.maisProximo(z.x, z.y, 260, z.ids); if (e) { const d = Math.atan2(e.y - z.y, e.x - z.x) - z.ang; z.ang += limitar(Math.atan2(Math.sin(d), Math.cos(d)), -4 * dt, 4 * dt); } }
  const L = j.inimigosEm(z.x, z.y, z.a + z.r, A);
  for (let i = 0; i < L.length; i++) {
    const e = L[i]; if (!tocavel(e) || z.ids.includes(e.id)) continue; const dx = e.x - z.x, dy = e.y - z.y, d = Math.hypot(dx, dy); if (d < z.a - z.r - e.r - 26) continue;
    const q = Math.atan2(dy, dx) - z.ang; if (Math.abs(Math.atan2(Math.sin(q), Math.cos(q))) > z.c + e.r / Math.max(30, d)) continue;
    z.ids.push(e.id); bater(j, x, z, m, f, e, z.dano * g, dx, dy);
    if (!z.n) { z.n = 1; const o = j.maisProximo(e.x, e.y, 150 * area, z.ids); if (o) { j.efeito('raio', e.x, e.y, 4, 0.2, '#FFE58A', o.x, o.y); z.ids.push(o.id); golpear(j, o, z.dano * 0.8 * g, f, o.x - e.x, o.y - e.y, 1, raioDe(f)); } }
  }
});
// Vendaval Sagrado: acompanha o caçador (ou, com Perseguir, caça por perto dele).
forma('vendavalSagrado', (j, x, m, f, px, py) => {
  const b = m.def.base; if (!j.maisProximo(px, py, b.alcance)) return false; let saiu = false; const a = j.rng() * TAU;
  for (let k = 0; k < f.qtd; k++) { darVaga(j, 'vendavalSagrado', m, 5); const z = nova(j, x, m, f, 'vendavalSagrado', px + Math.cos(a + k * TAU / f.qtd) * 30, py + Math.sin(a + k * TAU / f.qtd) * 30, b.raio * areaDe(j, m, f), b.dur, danoDe(j, m, f) * forcaArea(f), 0.34 / Math.sqrt(f.velMult)); if (!z) break; z.c = z.ang = z.ang0 = a + k * TAU / f.qtd; z.b = 0.5; saiu = true; }
  return saiu;
});
zona('vendavalSagrado', (j, x, z, dt, m, f) => {
  const p = j.jogador, v = m.def.base.vel * f.velMult; z.c += 1.1 * dt; z.ang += dt * 7; const e = f.persegue ? j.maisProximo(p.x, p.y, 150 + 70 * f.persegue) : null;
  rumo(z, e ? e.x : p.x + Math.cos(z.c) * 62, e ? e.y : p.y + Math.sin(z.c) * 62, v * dt);
  const g = cresce(f, z.t / z.dur), r = z.r * Math.sqrt(g), tique = passou(z, dt), L = j.inimigosEm(z.x, z.y, r, A); z.b -= dt; let alvo = null;
  for (let i = 0; i < L.length; i++) { const o = L[i]; if (!tocavel(o)) continue; const dx = o.x - z.x, dy = o.y - z.y; arrastar(j, o, -dy - dx * 0.3, dx - dy * 0.3, 120, dt); alvo = o; if (tique) bater(j, x, z, m, f, o, z.dano * g, dx, dy, 0.35); }
  if (alvo && alvo.vivo && z.b <= 0) { z.b = 1.1 / f.velMult; const ax = alvo.x, ay = alvo.y; j.efeito('raioCeu', ax, ay, 34, 0.3, '#FFE58A'); j.som('raio'); golpearArea(j, x, m, f, ax, ay, 34 * areaDe(j, m, f), z.dano * 1.8 * g, 0, raioDe(f)); }
}, null, { aoCopiar: (j, x, z) => { z.c += z.giro; } });

// === CRONOS =======================================================================
// Reverso. Uma zona 'memoria' por andar grava 2,4 s de passos em m.estado (anel de x,y,vida a cada 0,1 s) e vigia a hora de voltar.
// Como ela nasce na luta e some com o andar, a volta nunca atravessa a transição.
const MEMORIA = 24, VOLTA = 20; // amostras; 20 = 2 s
function gravarPassos(j, m, dt) {
  const E = m.estado, p = j.jogador; E.passos ??= new Float32Array(MEMORIA * 3);
  E.volta = Math.max(0, (E.volta ?? 0) - dt); E.tP -= dt; if (E.tP > 0) return; E.tP = 0.1;
  const k = E.iP * 3; E.passos[k] = p.x; E.passos[k + 1] = p.y; E.passos[k + 2] = p.vida; E.iP = (E.iP + 1) % MEMORIA; E.nP = Math.min(MEMORIA, E.nP + 1);
}
const passo = (E, atras) => ((E.iP - 1 - atras + MEMORIA * 2) % MEMORIA) * 3; // índice de `atras` amostras atrás
// Volta no tempo se apanhou nos últimos 2 s. Procura do ponto mais antigo ao mais novo o primeiro lugar seguro; se nenhum for, cura sem mover.
export function tentarReverso(j, x, m) {
  const E = m.estado, p = j.jogador, f = m.spec.fases[0], b = m.def.base; if (E.volta > 0 || !(E.nP > 1) || j.subindo || j.transicao > 0 || p.vida <= 0 || p.dashT > 0) return false;
  const n = Math.min(VOLTA, E.nP - 1); let perda = 0; for (let i = n; i > 0; i--) perda += Math.max(0, E.passos[passo(E, i) + 2] - E.passos[passo(E, i - 1) + 2]);
  perda += Math.max(0, E.passos[passo(E, 0) + 2] - p.vida); if (perda < Math.max(4, p.vidaMax * 0.05)) return false;
  E.volta = E.voltaMax = b.recarga * m.spec.intervaloMult / j.mods.cadencia; const ox = p.x, oy = p.y;
  for (let i = n; i > 0; i--) { const k = passo(E, i), qx = E.passos[k], qy = E.passos[k + 1]; if (!lugarSeguro(j, qx, qy)) continue; p.x = qx; p.y = qy; p.vx = p.vy = p.empX = p.empY = 0; break; }
  curar(j, perda); p.invT = Math.max(p.invT, 0.8); E.nP = E.iP = 0; E.tP = 0;
  j.efeito('relogio', ox, oy, 120, 0.7, m.def.cor); j.efeito('relogio', p.x, p.y, 70, 0.7, '#E3C27A'); j.efeito('troca', ox, oy, 26, 0.5, m.def.cor, p.x, p.y); j.som('escudo');
  const r = 130 * areaDe(j, m, f); golpearArea(j, x, m, f, ox, oy, r, danoDe(j, m, f) * 2 * forcaArea(f), 2); ST.f = 0.35; aplicarArea(j, ox, oy, r, 'lento', 2, f.origem); return true;
}
forma('reverso', (j, x, m, f, px, py) => {
  const b = m.def.base, E = m.estado, r = b.raio * areaDe(j, m, f); if (!j.maisProximo(px, py, b.alcance)) return false; let saiu = false;
  if (!contar(j, 'memoria', m)) { E.nP = E.iP = E.tP = 0; }
  for (let k = 0; k < f.qtd; k++) { const z = nova(j, x, m, f, 'reverso', px, py, r, b.dur / f.velMult, danoDe(j, m, f) * forcaArea(f)); if (!z) break; z.t = -0.22 * k; z.deus = j.patrono.id; z.n = Math.min(12, Math.max(1, E.nP || 1)); for (let i = 0; i < z.n; i++) { const s = E.nP ? passo(E, Math.round((z.n - 1 - i) * (E.nP - 1) / Math.max(1, z.n - 1))) : -1; z.pts[i * 2] = s < 0 ? px : E.passos[s]; z.pts[i * 2 + 1] = s < 0 ? py : E.passos[s + 1]; } z.x = z.pts[0]; z.y = z.pts[1]; z.ang0 = z.ang; saiu = true; }
  if (!contar(j, 'memoria', m)) { const z = nova(j, x, m, m.spec.fases[0], 'memoria', px, py, 30, 1e9, 0); if (z) gravarPassos(j, m, 0); }
  return saiu;
});
zona('memoria', (j, x, z, dt, m) => { const p = j.jogador, E = m.estado; z.x = p.x; z.y = p.y; gravarPassos(j, m, dt); z.a = 1 - E.volta / (E.voltaMax || 1); tentarReverso(j, x, m); }, null, { semRastro: true, aoCopiar: (j, x, z) => { z.vivo = false; } });
zona('reverso', (j, x, z, dt, m, f) => {
  const q = z.t / z.dur * (z.n - 1), i = Math.min(z.n - 1, Math.floor(q)), o = Math.min(z.n - 1, i + 1), s = q - i; let nx = z.pts[i * 2] + (z.pts[o * 2] - z.pts[i * 2]) * s, ny = z.pts[i * 2 + 1] + (z.pts[o * 2 + 1] - z.pts[i * 2 + 1]) * s;
  if (f.persegue) { const e = j.maisProximo(nx, ny, 190 + 60 * f.persegue, z.ids); if (e) { z.b += (e.x - nx - z.b) * Math.min(1, dt * 7); z.c += (e.y - ny - z.c) * Math.min(1, dt * 7); } nx += z.b * 0.8; ny += z.c * 0.8; }
  z.x = nx; z.y = ny; const g = cresce(f, z.t / z.dur), L = j.inimigosEm(nx, ny, z.r * Math.sqrt(g), A);
  for (let k = 0; k < L.length; k++) { const e = L[k]; if (!tocavel(e) || z.ids.includes(e.id)) continue; z.ids.push(e.id); bater(j, x, z, m, f, e, z.dano * g, e.x - nx, e.y - ny); if (e.vivo) { ST.origem = f.origem; ST.f = 0.55; j.aplicar(e, 'lento', 1, ST); } }
});
// Areia do Tempo: o dano triplica até o fim.
forma('areiaTempo', emGrupos('areiaTempo', (j, x, m, f, b, tx, ty, r) => nova(j, x, m, f, 'areiaTempo', tx, ty, r, b.dur, danoDe(j, m, f) * forcaArea(f), 0.5 / f.velMult)));
zona('areiaTempo', (j, x, z, dt, m, f) => {
  deslizar(j, z, f, 320, 55, dt); const fr = z.t / z.dur, r = z.r * Math.sqrt(cresce(f, fr)), tique = passou(z, dt), L = j.inimigosEm(z.x, z.y, r, A), d = z.dano * (1 + 2 * fr) * cresce(f, fr);
  for (let i = 0; i < L.length; i++) { const e = L[i]; if (!tocavel(e)) continue; ST.origem = f.origem; ST.f = 0.7; j.aplicar(e, 'lento', 0.3, ST); if (tique) bater(j, x, z, m, f, e, d, e.x - z.x, e.y - z.y, 0.4); }
});

// === BASTET =======================================================================
// Olho de Bastet: paira sobre o mais forte; se ele cai, passa para o seguinte.
forma('olhoBastet', (j, x, m, f, px, py) => {
  const b = m.def.base; let saiu = false; alvosTomados(j, null, 'olhoBastet', m);
  for (let k = 0; k < f.qtd; k++) { const e = maisForte(j, px, py, b.alcance, usados); if (!e) break; usados.push(e.id); const z = nova(j, x, m, f, 'olhoBastet', e.x, e.y, b.raio * areaDe(j, m, f) * (1 + 0.2 * f.persegue), b.dur, danoDe(j, m, f) * forcaArea(f), 0.55 / f.velMult); if (!z) break; ligar(z, e); z.tiqueT = 0.25; saiu = true; }
  return saiu;
});
zona('olhoBastet', (j, x, z, dt, m, f) => {
  const b = m.def.base; if (!ligado(z) || z.ref.encanto > 0) { const e = maisForte(j, z.x, z.y, b.alcance * (1 + 0.35 * f.persegue), alvosTomados(j, z, 'olhoBastet', m)); ligar(z, e); if (!e) { z.t = Math.max(z.t, z.dur - 0.3); return; } z.tiqueT = Math.max(z.tiqueT, 0.16 / (1 + f.persegue)); }
  const e = z.ref; rumo(z, e.x, e.y, 1500 * dt); z.a = Math.max(0, z.a - dt * 5); ST.origem = f.origem; ST.mult = 1.4; j.aplicar(e, 'marca', 0.3, ST); ST.mult = 1.3;
  if (!passou(z, dt)) return; z.a = 1; const g = cresce(f, z.t / z.dur); j.efeito('golpeOlho', e.x, e.y, z.r, 0.25, z.cor); baterArea(j, x, z, m, f, e.x, e.y, z.r, z.dano * g);
}, null, { aoCopiar: (j, x, z) => ligar(z, null) });
// Dança dos Gatos: saltam até o tempo acabar; sem alvo, voltam para o dono.
forma('gatos', (j, x, m, f, px, py, id) => {
  const b = m.def.base; if (!j.maisProximo(px, py, b.alcance)) return false; usados.length = 0; if (id) usados.push(id); let saiu = false;
  for (let k = 0; k < f.qtd; k++) { darVaga(j, 'gato', m, 8); const e = j.maisProximo(px, py, b.alcance, usados), a = k * TAU / f.qtd, z = nova(j, x, m, f, 'gato', px + Math.cos(a) * 24, py + Math.sin(a) * 24, b.raio, b.dur, danoDe(j, m, f) * forcaArea(f)); if (!z) break; if (e) { usados.push(e.id); ligar(z, e); z.c = Math.max(20, Math.hypot(e.x - z.x, e.y - z.y)); } z.n = 1e9; z.a = k; saiu = true; }
  return saiu;
});
const unhada = (j, x, z, m, f, r) => { const g = cresce(f, z.t / z.dur); z.tiqueT = 0.13 / f.velMult; j.efeito('garras', z.x, z.y, r * 0.8, 0.2, z.cor, z.ang, z.k % 2 ? 1 : -1); baterArea(j, x, z, m, f, z.x, z.y, r, z.dano * g); if (z.ids.length > 2) z.ids.shift(); };
zona('gato', (j, x, z, dt, m, f) => {
  z.tiqueT -= dt; if (z.tiqueT > 0) return; // pousa um instante entre os saltos
  if (saltar(j, x, z, dt, m, f, m.def.base.raio, m.def.base.vel, unhada)) return;
  z.ids.length = 0; const p = j.jogador, dx = p.x - z.x; z.b = 0; if (Math.hypot(dx, p.y - z.y) > 52) { z.ang = Math.atan2(p.y - z.y, dx); rumo(z, p.x, p.y, 230 * dt); }
}, null, SOLTA);

// === SHIVA ========================================================================
// Terceiro Olho: carrega, depois queima em linha. z.a = comprimento; z.c = 1 quando aceso.
const CARGA_OLHO = 0.28;
function naLinha(j, px, py, ang, comp, larg) { const c = Math.cos(ang), s = Math.sin(ang), P = j.inimigos; let n = 0; for (let i = 0; i < P.n; i++) { const e = P.itens[i]; if (!tocavel(e)) continue; const dx = e.x - px, dy = e.y - py, ao = dx * c + dy * s; if (ao > 0 && ao < comp && Math.abs(dy * c - dx * s) < e.r + larg) n += e.chefe ? 4 : 1; } return n; }
forma('terceiroOlho', (j, x, m, f, px, py) => {
  const b = m.def.base, area = areaDe(j, m, f), larg = b.raio * area, comp = b.alcance * (1 + 0.1 * (area - 1)), L = j.inimigosEm(px, py, comp * 0.9, A); let melhor = 0, ang = 0;
  for (let i = 0, q = Math.max(1, L.length >> 4); i < L.length; i += q) { if (!tocavel(L[i])) continue; const a = Math.atan2(L[i].y - py, L[i].x - px), n = naLinha(j, px, py, a, comp, larg); if (n > melhor) { melhor = n; ang = a; } }
  if (!melhor) return false;
  for (let k = 0; k < f.qtd; k++) { const z = nova(j, x, m, f, 'terceiroOlho', px, py, larg, b.dur, danoDe(j, m, f) * forcaArea(f), 0.11 / f.velMult); if (!z) return k > 0; z.ang = ang + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (TAU / Math.max(3, f.qtd)); z.a = comp; }
  return true;
});
zona('terceiroOlho', (j, x, z, dt, m, f) => {
  const p = j.jogador; if (f.i === 0) { z.x = p.x; z.y = p.y; }
  if (f.persegue) { const e = j.maisProximo(z.x, z.y, z.a); if (e) { const d = Math.atan2(e.y - z.y, e.x - z.x) - z.ang; z.ang += limitar(Math.atan2(Math.sin(d), Math.cos(d)), -2.2 * f.persegue * dt, 2.2 * f.persegue * dt); } }
  if (z.t < CARGA_OLHO) return; if (!z.c) { z.c = 1; j.som('raio'); } if (!passou(z, dt)) return;
  const g = cresce(f, (z.t - CARGA_OLHO) / (z.dur - CARGA_OLHO)), c = Math.cos(z.ang), s = Math.sin(z.ang), P = j.inimigos, larg = z.r * Math.sqrt(g);
  if (f.rastro) { const d = z.a * (0.15 + 0.7 * j.rng()); largarRastro(j, x, m, f, z.x + c * d, z.y + s * d, 26 * areaDe(j, m, f)); }
  for (let i = 0; i < P.n; i++) { const e = P.itens[i]; if (!tocavel(e)) continue; const dx = e.x - z.x, dy = e.y - z.y, ao = dx * c + dy * s; if (ao < 0 || ao > z.a || Math.abs(dy * c - dx * s) > e.r + larg) continue; bater(j, x, z, m, f, e, z.dano * g, c, s, 0.35); if (e.vivo) { ST.origem = f.origem; ST.dps = z.dano * 0.4; j.aplicar(e, 'queima', 2, ST); } }
}, null, { semRastro: true });
// Cinzas e Lótus: z.soma = quantos golpes a cinza deu; sem golpe, não floresce.
forma('cinzasLotus', emGrupos('cinzas', (j, x, m, f, b, tx, ty, r) => nova(j, x, m, f, 'cinzas', tx, ty, r, b.dur, danoDe(j, m, f) * forcaArea(f), 0.42 / f.velMult)));
zona('cinzas', (j, x, z, dt, m, f) => { deslizar(j, z, f, 300, 60, dt); if (passou(z, dt)) { const g = cresce(f, z.t / z.dur); z.soma += baterArea(j, x, z, m, f, z.x, z.y, z.r * Math.sqrt(g), z.dano * g); } }, (j, x, z, m, f) => {
  if (!z.soma) return; const g = cresce(f, 1); j.efeito('floresce', z.x, z.y, z.r, 0.5, z.cor); baterArea(j, x, z, m, f, z.x, z.y, z.r * Math.sqrt(g), z.dano * 2 * g);
  const l = nova(j, x, m, f, 'lotus', dentro(z.x), dentroY(z.y), 20, 7, 0); if (l) l.a = Math.min(4, 1 + z.soma * 0.12);
});
zona('lotus', (j, x, z, dt, m, f) => { const p = j.jogador, d = dist2(p.x, p.y, z.x, z.y); if (z.t > 0.3 && d < (z.r + p.r + 12) ** 2) { z.vivo = false; curar(j, z.a); j.efeito('floresce', p.x, p.y, 40, 0.5, '#FFD3E4'); j.som('xp'); } else if (f.persegue || d < 95 * 95) rumo(z, p.x, p.y, 130 * (1 + f.persegue) * dt); }, null, { semRastro: true });

// === ÉRIS =========================================================================
forma('discordiaMaior', emGrupos('discordiaMaior', (j, x, m, f, b, tx, ty, r) => nova(j, x, m, f, 'discordiaMaior', tx, ty, r, b.dur, danoDe(j, m, f) * forcaArea(f), 0.5 / f.velMult)));
zona('discordiaMaior', (j, x, z, dt, m, f) => {
  deslizar(j, z, f, 340, 60, dt); const fr = z.t / z.dur, g = cresce(f, fr), tique = passou(z, dt), L = j.inimigosEm(z.x, z.y, z.r * Math.sqrt(g), A);
  for (let i = 0; i < L.length; i++) { const e = L[i]; if (!tocavel(e)) continue; const dx = e.x - z.x, dy = e.y - z.y; if (dx * dx + dy * dy > z.r * z.r * 0.35) arrastar(j, e, -dx, -dy, 70, dt); if (tique) bater(j, x, z, m, f, e, z.dano * g, dx, dy, 0.4); if (e.vivo) { ST.origem = f.origem; j.aplicar(e, 'discordia', 0.6, ST); } } // puxa a borda para o meio da briga
});
// Aliado: a zona acompanha um inimigo encantado (z.ref) e golpeia em volta dele. O corpo a corpo entre criaturas é de js/inimigos.js.
function manterAliado(j, z, f, dt) {
  if (!ligado(z)) return false; const e = z.ref; z.x = e.x; z.y = e.y; ST.origem = f.origem; if (!e.chefe) e.sono = 0; j.aplicar(e, 'encanto', 0.5, ST);
  if (f.persegue && !e.chefe) { const o = j.maisProximo(e.x, e.y, 420); if (o) { const d = Math.hypot(o.x - e.x, o.y - e.y) || 1, v = Math.min(d, 70 * f.persegue * dt); e.x += (o.x - e.x) / d * v; e.y += (o.y - e.y) / d * v; } }
  return true;
}
function golpeAliado(j, x, z, m, f, efeito) { const g = cresce(f, z.t / z.dur), r = z.r * Math.sqrt(g); j.efeito(efeito, z.x, z.y, r, 0.35, z.cor); return baterArea(j, x, z, m, f, z.x, z.y, r, z.dano * g); }
// Convite Indesejado: o penetra não dá xp nem essência e some no fim.
const TETO_CONVITE = 3;
function tipoDoPenetra(j) { const P = j.inimigos; for (let i = 0; i < 6 && P.n; i++) { const e = P.itens[Math.floor(j.rng() * P.n)]; if (e.vivo && !e.chefe && INIMIGOS[e.tipo] && e.tipo !== 'explosivo') return e.tipo; } return INIMIGOS.perseguidor ? 'perseguidor' : Object.keys(INIMIGOS)[0]; }
forma('convite', (j, x, m, f, px, py) => {
  const b = m.def.base, perto = j.maisProximo(px, py, b.alcance); if (!perto) return false; const ang = Math.atan2(perto.y - py, perto.x - px); let saiu = false;
  for (let k = 0; k < f.qtd; k++) {
    if (contar(j, 'convite', m) >= TETO_CONVITE + f.qtd - 1) break; const a = ang + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.8, e = criarInimigo(j, tipoDoPenetra(j), dentro(px + Math.cos(a) * 60), dentroY(py + Math.sin(a) * 60), { elite: true }); if (!e) break;
    const z = nova(j, x, m, f, 'convite', e.x, e.y, b.raio * areaDe(j, m, f), b.dur, danoDe(j, m, f) * forcaArea(f), 0.95 / f.velMult); if (!z) { e.vivo = false; break; }
    e.nasce = 0; e.xp = e.essencia = 0; e.contado = 'sim'; z.tiqueT = 0.5; ligar(z, e); manterAliado(j, z, f, 0); j.efeito('convite', e.x, e.y, 60, 0.6, z.cor); saiu = true;
  }
  return saiu;
});
function dispensar(j, x, z, m, f) { if (ligado(z)) { const e = z.ref; e.vivo = false; inimigoMorreu(j, e); } j.explodirParticulas(z.x, z.y, z.cor, 12, 220); golpeAliado(j, x, z, m, f, 'macaCaiu'); }
zona('convite', (j, x, z, dt, m, f) => {
  if (!manterAliado(j, z, f, dt)) { z.vivo = false; dispensar(j, x, z, m, f); return; } if (!passou(z, dt)) return;
  golpeAliado(j, x, z, m, f, 'pisao'); aplicarArea(j, z.x, z.y, z.r, 'discordia', 1.6, f.origem); if (j.rng() < 0.5) { const a = j.rng() * TAU; j.empurrar(z.ref, Math.cos(a), Math.sin(a), 420 * z.ref.massa); } // esbarra em tudo
}, dispensar, { aoCopiar: (j, x, z) => ligar(z, null) }); // a cópia não traz outro penetra: só o estouro da chegada

// === MORFEU =======================================================================
// Pesadelo Vivo: escolhe quem já dorme; sem ninguém dormindo, adormece o mais próximo primeiro. z.c = 1 quando virou sombra.
const TETO_SOMBRA = 4;
function adormecido(j, px, py, alcance, ignorar) { let b = null, md = alcance * alcance; const P = j.inimigos; for (let i = 0; i < P.n; i++) { const e = P.itens[i]; if (!tocavel(e) || !(e.sono > 0) || ignorar.includes(e.id)) continue; const d = dist2(px, py, e.x, e.y); if (d < md) { md = d; b = e; } } return b; }
forma('pesadeloVivo', (j, x, m, f, px, py) => {
  const b = m.def.base; let saiu = false; alvosTomados(j, null, 'pesadeloVivo', m);
  for (let k = 0; k < f.qtd; k++) { darVaga(j, 'pesadeloVivo', m, TETO_SOMBRA + f.qtd - 1); const e = adormecido(j, px, py, b.alcance, usados) ?? j.maisProximo(px, py, b.alcance * 0.85, usados); if (!e) break; usados.push(e.id); const z = nova(j, x, m, f, 'pesadeloVivo', e.x, e.y, b.raio * areaDe(j, m, f), b.dur, danoDe(j, m, f) * forcaArea(f), 0.7 / f.velMult); if (!z) break; ligar(z, e); z.b = e.sono > 0 ? 0.1 : 0.7; z.tiqueT = 0.35; saiu = true; }
  return saiu;
});
zona('pesadeloVivo', (j, x, z, dt, m, f) => {
  if (!ligado(z)) { z.vivo = false; if (z.c) golpeAliado(j, x, z, m, f, 'pesadelo'); return; } const e = z.ref; z.x = e.x; z.y = e.y;
  if (!z.c) { if (z.t < z.b) { ST.origem = f.origem; j.aplicar(e, 'sono', 0.6, ST); return; } z.c = 1; j.efeito('pesadelo', e.x, e.y, e.r + 24, 0.45, z.cor); }
  manterAliado(j, z, f, dt); if (passou(z, dt)) golpeAliado(j, x, z, m, f, 'unhaSombra');
}, (j, x, z, m, f) => { if (ligado(z)) { const e = z.ref; e.encanto = 0; golpear(j, e, z.dano * 2, f, 0, 1); } golpeAliado(j, x, z, m, f, 'pesadelo'); }, { aoCopiar(j, x, z, m) { ligar(z, j.maisProximo(z.x, z.y, m.def.base.alcance, alvosTomados(j, null, 'pesadeloVivo', m))); z.c = 0; z.b = 0.7; } });
// Sonho Lúcido: a cópia anda do outro lado do caçador e atira com ele.
forma('sonhoLucido', (j, x, m, f, px, py) => {
  const b = m.def.base; if (!j.maisProximo(px, py, b.alcance)) return false; let saiu = false;
  for (let k = 0; k < f.qtd; k++) { darVaga(j, 'sonho', m, 5); const z = nova(j, x, m, f, 'sonho', px, py, 16, b.dur, 0, 0.5 / f.velMult); if (!z) break; z.deus = j.patrono.id; z.b = j.rng.entre(-0.4, 0.4) + k * TAU / f.qtd; z.ang0 = z.ang; z.tiqueT = 0.25 + 0.1 * k; saiu = true; }
  return saiu;
});
zona('sonho', (j, x, z, dt, m, f) => {
  const p = j.jogador, b = m.def.base, e = j.maisProximo(z.x, z.y, b.alcance), a = Math.atan2(p.dirY, p.dirX) + Math.PI / 2 + z.b; z.a = Math.max(0, z.a - dt * 4);
  rumo(z, dentro(p.x + Math.cos(a) * 54), dentroY(p.y + Math.sin(a) * 54), Math.max(60, Math.hypot(z.x - p.x, z.y - p.y) * 5) * dt); if (e) z.ang = Math.atan2(e.y - z.y, e.x - z.x);
  if (!e) { z.tiqueT = Math.max(0, z.tiqueT - dt); return; } if (passou(z, dt)) { z.a = 1; novoProjetil(j, m, f, 'estrelaSonho', z.x, z.y, z.ang, b.vel * f.velMult, b.raio * areaDe(j, m, f), b.alcance * 1.2 / b.vel); }
}, (j, x, z) => j.explodirParticulas(z.x, z.y, z.cor, 7, 130), { aoCopiar: (j, x, z) => { z.b += z.giro; } });

// === HEFESTO ======================================================================
forma('martelo', emGrupos('martelo', (j, x, m, f, b, tx, ty, r, k) => nova(j, x, m, f, 'martelo', tx, ty, r, (b.dur + k * 0.14) / f.velMult, danoDe(j, m, f) * forcaArea(f)), 0.9));
zona('martelo', (j, x, z, dt, m, f) => deslizar(j, z, f, 280, 110, dt), (j, x, z, m, f) => {
  const g = cresceLonge(j, f, z.x, z.y), r = z.r * Math.sqrt(g); j.efeito('martelada', z.x, z.y, r, 0.5, z.cor); j.explodirParticulas(z.x, z.y, '#FFD08A', 12, 260); somExplosao(j, x); j.tremor = Math.max(j.tremor, 0.25);
  baterArea(j, x, z, m, f, z.x, z.y, r, z.dano * g); aplicarArea(j, z.x, z.y, r, 'preso', 0.8, f.origem);
}, { semRastro: true });
// Autômatos: andam até o inimigo mais próximo do caçador e socam. z.ang = para onde olham; z.a = soco.
forma('automatos', (j, x, m, f, px, py) => {
  const b = m.def.base; if (!j.maisProximo(px, py, b.alcance)) return false; let saiu = false;
  for (let k = 0; k < f.qtd; k++) { darVaga(j, 'automato', m, 6); const a = k * TAU / f.qtd + 0.3, z = nova(j, x, m, f, 'automato', dentro(px + Math.cos(a) * 46), dentroY(py + Math.sin(a) * 46), b.raio * areaDe(j, m, f), b.dur, danoDe(j, m, f) * forcaArea(f), 0.62 / f.velMult); if (!z) break; z.k = k; saiu = true; }
  return saiu;
});
zona('automato', (j, x, z, dt, m, f) => {
  const b = m.def.base, p = j.jogador; z.a = Math.max(0, z.a - dt * 4); z.tiqueT = Math.max(0, z.tiqueT - dt); alvosTomados(j, z, 'automato', m); // cada servo cuida de um alvo
  if (!ligado(z) || !tocavel(z.ref) || dist2(z.ref.x, z.ref.y, p.x, p.y) > (b.alcance * 1.3) ** 2) ligar(z, j.maisProximo(p.x, p.y, b.alcance * (1 + 0.25 * f.persegue), usados) ?? j.maisProximo(p.x, p.y, b.alcance));
  const e = z.ref, v = b.vel * f.velMult * (1 + 0.4 * f.persegue) * dt; z.c = 0; // z.c = andando
  if (!e) { const a = z.k * Math.PI + 0.3, tx = p.x + Math.cos(a) * 46, ty = p.y + Math.sin(a) * 46; if (Math.hypot(tx - z.x, ty - z.y) > 8) { z.ang = Math.atan2(ty - z.y, tx - z.x); z.c = 1; rumo(z, tx, ty, v); } return; }
  const d = Math.hypot(e.x - z.x, e.y - z.y); z.ang = Math.atan2(e.y - z.y, e.x - z.x); if (d > e.r + 20) { z.c = 1; rumo(z, e.x, e.y, Math.min(v, d - e.r - 18)); }
  if (d < e.r + 34 && z.tiqueT <= 0) { z.tiqueT = z.tique; z.a = 1; const g = cresce(f, z.t / z.dur), hx = z.x + Math.cos(z.ang) * 22, hy = z.y + Math.sin(z.ang) * 22; j.efeito('pisao', hx, hy, z.r * 0.8 * Math.sqrt(g), 0.25, z.cor); baterArea(j, x, z, m, f, hx, hy, z.r * Math.sqrt(g), z.dano * g); }
}, (j, x, z) => j.explodirParticulas(z.x, z.y, z.cor, 8, 150));

// === IARA =========================================================================
// Correnteza: faixa que passa pelo grupo na direção em que ele está. z.a = até onde a água já chegou (de -CURSO a +CURSO).
const CURSO = 900;
forma('correnteza', (j, x, m, f, px, py) => {
  const b = m.def.base, r = b.raio * areaDe(j, m, f); if (!melhorAglomerado(j, x, m, 'correnteza', b.alcance, r * 1.3)) return false; const ang = Math.atan2(x.alvo.y - py, x.alvo.x - px), tx = x.alvo.x, ty = x.alvo.y;
  for (let k = 0; k < f.qtd; k++) { const z = nova(j, x, m, f, 'correnteza', tx, ty, r, b.dur, danoDe(j, m, f) * forcaArea(f), 0.35 / f.velMult); if (!z) return k > 0; z.ang = ang + k * 0.95; z.a = -CURSO; z.b = 0; }
  return true;
});
zona('correnteza', (j, x, z, dt, m, f) => {
  z.a = Math.min(CURSO, z.a + 3000 * f.velMult * dt); z.b += dt * 260 * f.velMult; const c = Math.cos(z.ang), s = Math.sin(z.ang), P = j.inimigos, g = cresce(f, z.t / z.dur), larg = z.r * Math.sqrt(g), tique = passou(z, dt);
  if (f.persegue) { const e = j.maisProximo(z.x, z.y, 420); if (e) { const l = (e.y - z.y) * c - (e.x - z.x) * s, v = limitar(l, -1, 1) * 75 * f.persegue * dt; z.x -= s * v; z.y += c * v; } }
  if (f.rastro && tique) { const d = (j.rng() - 0.5) * 420; largarRastro(j, x, m, f, z.x + c * d, z.y + s * d, larg * 0.6); }
  for (let i = 0; i < P.n; i++) { const e = P.itens[i]; if (!tocavel(e)) continue; const dx = e.x - z.x, dy = e.y - z.y, ao = dx * c + dy * s; if (ao > z.a || Math.abs(dy * c - dx * s) > larg + e.r * 0.5) continue; arrastar(j, e, c, s, 210 * f.velMult, dt); if (tique) bater(j, x, z, m, f, e, z.dano * g, c, s, 0.4); }
});
// Beijo do Rio: voa até o mais forte e o conquista. Chefes não cedem: só apanham da água. z.c = 1 quando chegou.
forma('beijoRio', (j, x, m, f, px, py) => {
  const b = m.def.base; let saiu = false; alvosTomados(j, null, 'beijoRio', m);
  for (let k = 0; k < f.qtd; k++) { const e = maisForte(j, px, py, b.alcance, usados, false) ?? maisForte(j, px, py, b.alcance, usados); if (!e) break; usados.push(e.id); const z = nova(j, x, m, f, 'beijoRio', px, py, b.raio * areaDe(j, m, f), b.dur + 1, danoDe(j, m, f) * forcaArea(f), 0.75 / f.velMult); if (!z) break; ligar(z, e); saiu = true; }
  return saiu;
});
zona('beijoRio', (j, x, z, dt, m, f) => {
  if (!ligado(z)) { if (z.c) { z.vivo = false; golpeAliado(j, x, z, m, f, 'respingo'); return; } const e = maisForte(j, z.x, z.y, m.def.base.alcance, alvosTomados(j, z, 'beijoRio', m), false); ligar(z, e); if (!e) { z.vivo = false; return; } }
  const e = z.ref; if (!z.c) { z.ang = Math.atan2(e.y - z.y, e.x - z.x); if (rumo(z, e.x, e.y, m.def.base.vel * f.velMult * dt) > e.r + 8) return; z.c = 1; z.tiqueT = 0.2; j.efeito('encantou', e.x, e.y, e.r + 20, 0.7, z.cor); }
  manterAliado(j, z, f, dt); if (passou(z, dt)) golpeAliado(j, x, z, m, f, 'respingo');
}, (j, x, z, m, f) => { if (ligado(z)) { const e = z.ref; if (!e.chefe) e.encanto = 0; golpear(j, e, z.dano * 2, f, 0, 1); } golpeAliado(j, x, z, m, f, 'respingo'); }, { aoCopiar: (j, x, z) => ligar(z, null) });
