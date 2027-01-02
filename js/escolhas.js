// Ofertas de level up e recompensas de missão. Lógica pura sobre o estado do jogo.
import { MAGIAS } from './dados/magias.js';
import { RUNAS } from './dados/runas.js';
import { PATROCINADORES } from './dados/patrocinadores.js';
import { MAX_MAGIAS } from './config.js';
import { runaLiberada, magiaLiberada } from './progresso.js';
import { curar } from './jogador.js';

const REPETIDA = 0.35; // peso do que apareceu nas duas últimas ofertas
const recente = (j, k) => (j.nivel - (j.ofertas.get(k) ?? -9) <= 2 ? REPETIDA : 1);
function sortearPeso(j, lista, peso) {
  let tot = 0; for (const x of lista) tot += peso(x); let u = j.rng() * tot;
  for (const x of lista) { u -= peso(x); if (u <= 0) return x; } return lista[lista.length - 1] ?? null;
}
const doDeus = (j, deus) => (deus && deus === j.patrono.id ? 2.6 : 1);

export function sortearRuna(j, { rara = false, excluir = [] } = {}) {
  const pool = Object.values(RUNAS).filter((r) => runaLiberada(j.save, r.id) && !excluir.includes(r.id) && (!rara || r.raridade === 'rara'));
  return sortearPeso(j, pool, (r) => (r.raridade === 'rara' ? 0.45 * (1 + j.mods.sorte) : 1) * doDeus(j, r.tematica) * recente(j, r.id))?.id ?? null;
}
function sortearMagia(j, excluir = []) {
  const tem = new Set(j.magias.map((m) => m.id));
  const pool = Object.values(MAGIAS).filter((m) => !tem.has(m.id) && !excluir.includes(m.id) && magiaLiberada(j.save, m.id));
  return sortearPeso(j, pool, (m) => (m.inicial === j.patrono.id ? 4 : 1) * recente(j, m.id))?.id ?? null;
}

// Escolha = {tipo:'magia'|'aprimorar'|'runa'|'cura'|'essencia', id?, n?, nome, desc, muda, cor, raridade:'comum'|'rara'|'epica', deus, tag}
// `muda` = o que acontece com a build, em uma linha; `deus` = id do deus dono da magia/runa temática, ou null.
const num = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
export function opcao(j, tipo, id, n = 1) {
  if (tipo === 'magia') {
    const m = MAGIAS[id], d = m.inicial ?? null, r = d ? (PATROCINADORES[d].magias.indexOf(id) === 2 ? 'epica' : 'rara') : 'comum';
    return { tipo, id, nome: m.nome, desc: m.desc, muda: `Magia ${j.magias.length + 1} de ${MAX_MAGIAS}, com 3 espaços de runa`, cor: m.cor, raridade: r, deus: d, tag: 'Magia nova' };
  }
  if (tipo === 'aprimorar') {
    const m = MAGIAS[id], a = j.magias.find((x) => x.id === id).nivel, dano = (k) => num(m.base.dano * (1 + (k - 1) * 0.22));
    return { tipo, id, n, nome: m.nome, desc: `Nível ${a} → ${a + n}`, muda: `Dano ${dano(a)} → ${dano(a + n)}, área +${4 * n}%`, cor: m.cor, raridade: n >= 3 ? 'epica' : n === 2 ? 'rara' : 'comum', deus: m.inicial ?? null, tag: 'Aprimorar' };
  }
  if (tipo === 'runa') {
    const r = RUNAS[id], q = j.runas.filter((x) => x === id).length + j.magias.reduce((s, m) => s + m.slots.filter((x) => x === id).length, 0);
    return { tipo, id, nome: r.nome, desc: r.desc, muda: q ? `Você já tem ${q}: repetida na mesma magia, empilha` : 'Encaixe na montagem, em qualquer magia', cor: r.cor, raridade: r.raridade, deus: r.tematica ?? null, tag: 'Runa' };
  }
  if (tipo === 'cura') { const p = j.jogador, v = Math.round(p.vida); return { tipo, nome: 'Fôlego', desc: 'Recupera 35% da vida.', muda: `Vida ${v} → ${Math.min(p.vidaMax, Math.round(v + p.vidaMax * 0.35))}`, cor: '#7BE38B', raridade: 'comum', deus: null, tag: 'Cura' }; }
  return { tipo: 'essencia', nome: 'Essência', desc: `+${essenciaDoNivel(j)} de essência.`, muda: 'Entra em risco: metade se perde na morte', cor: '#E8B84B', raridade: 'comum', deus: null, tag: 'Essência' };
}
const essenciaDoNivel = (j) => 8 + j.andar.n * 2;

export function gerarEscolhas(j) {
  const ops = [], usados = (t) => ops.filter((o) => o.tipo === t).map((o) => o.id);
  const slotsLivres = j.magias.length * 3 - j.magias.reduce((s, m) => s + m.slots.filter(Boolean).length, 0) - j.runas.length;
  const por = (tipo, id, n) => { if (id) ops.push(opcao(j, tipo, id, n)); };
  const magia = () => por('magia', sortearMagia(j, usados('magia'))), runa = () => por('runa', sortearRuna(j, { excluir: usados('runa') }));
  const aprimorar = () => {
    const l = j.magias.filter((m) => !usados('aprimorar').includes(m.id)); if (!l.length) return;
    const m = sortearPeso(j, l, (x) => recente(j, '+' + x.id) / (1 + x.nivel * 0.1)), u = j.rng() / (1 + j.mods.sorte * 0.5); por('aprimorar', m.id, u < 0.05 ? 3 : u < 0.22 ? 2 : 1);
  };
  const podeMagia = j.magias.length < MAX_MAGIAS;
  // Nos primeiros níveis garante uma magia e uma runa para a montagem aparecer cedo.
  if (podeMagia && (j.nivel <= 3 || j.rng() < 0.6)) { magia(); if (j.nivel > 2 && j.rng() < 0.25) magia(); }
  if (slotsLivres > 0) { runa(); if (ops.length < 3 && j.rng() < 0.45) runa(); } else if (j.rng() < 0.35) runa();
  while (ops.length < 3) { const n = ops.length; aprimorar(); if (ops.length === n) break; }
  if (j.jogador.vida < j.jogador.vidaMax * 0.55 && ops.length >= 3 && j.rng() < 0.5) ops[2] = opcao(j, 'cura');
  if (ops.length < 3) ops.push(opcao(j, 'cura')); if (ops.length < 3) ops.push(opcao(j, 'essencia'));
  ops.length = 3;
  if (j.mods.quartaOpcao) { const n = ops.length; if (slotsLivres > 0 && !usados('runa').length) runa(); if (ops.length === n) aprimorar(); if (ops.length === n) runa(); if (ops.length === n) ops.push(opcao(j, 'essencia')); }
  if (j.mods.opcaoRara && !ops.some((o) => o.raridade !== 'comum')) { const r = sortearRuna(j, { rara: true }); if (r) ops[ops.length - 1] = opcao(j, 'runa', r); }
  for (const o of ops) if (o.id) j.ofertas.set(o.tipo === 'aprimorar' ? '+' + o.id : o.id, j.nivel);
  return ops;
}
export function aplicarEscolha(j, o) {
  if (o.tipo === 'magia') j.aprender(o.id);
  else if (o.tipo === 'aprimorar') for (let i = 0; i < (o.n || 1); i++) j.aprimorar(o.id);
  else if (o.tipo === 'runa') j.ganharRuna(o.id);
  else if (o.tipo === 'cura') curar(j, j.jogador.vidaMax * 0.35);
  else if (o.tipo === 'essencia') j.ganharEssencia(essenciaDoNivel(j));
}

// Recompensa da missão fácil: runa rara, cura de 50% ou 30 de essência garantida. (A difícil é automática: jogo.missaoCumprida.)
export function gerarRecompensas(j) {
  return [
    { ...opcao(j, 'runa', sortearRuna(j, { rara: true })), tag: 'Runa rara' },
    { tipo: 'cura50', nome: 'Cura', desc: 'Recupera 50% da vida.', muda: '', cor: '#7BE38B', raridade: 'comum', deus: null, tag: 'Cura' },
    { tipo: 'essenciaFixa', valor: 30, nome: 'Essência garantida', desc: '+30 de essência, sua mesmo se você cair.', muda: '', cor: '#E8B84B', raridade: 'comum', deus: null, tag: 'Essência' },
  ];
}
export function aplicarRecompensa(j, o) {
  if (o.tipo === 'cura50') curar(j, j.jogador.vidaMax * 0.5); else if (o.tipo === 'essenciaFixa') j.garantir(o.valor); else aplicarEscolha(j, o);
}

// Troca as três opções do level up, se ainda houver trocas nesta run (melhoria da loja). null = acabou.
export function rerolar(j) { if (!(j.rerolls > 0)) return null; j.rerolls--; return gerarEscolhas(j); }
