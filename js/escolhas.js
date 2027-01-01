// Ofertas de level up e recompensas de missão. Lógica pura sobre o estado do jogo.
import { MAGIAS } from './dados/magias.js';
import { RUNAS } from './dados/runas.js';
import { MAX_MAGIAS } from './config.js';
import { runaLiberada } from './progresso.js';
import { curar } from './jogador.js';

const peso = (r, sorte) => (r.raridade === 'rara' ? 0.45 * (1 + sorte) : 1);

export function sortearRuna(j, { rara = false, excluir = [] } = {}) {
  const pool = Object.values(RUNAS).filter((r) => runaLiberada(j.save, r.id) && !excluir.includes(r.id) && (!rara || r.raridade === 'rara'));
  if (!pool.length) return null;
  let tot = 0; for (const r of pool) tot += peso(r, j.mods.sorte);
  let x = j.rng() * tot; for (const r of pool) { x -= peso(r, j.mods.sorte); if (x <= 0) return r.id; }
  return pool[pool.length - 1].id;
}

// Escolha = {tipo:'magia'|'aprimorar'|'runa'|'cura'|'essencia', id?, nome, desc, cor, tag}
export function opcao(j, tipo, id) {
  if (tipo === 'magia') { const m = MAGIAS[id]; return { tipo, id, nome: m.nome, desc: m.desc, cor: m.cor, tag: 'Magia nova' }; }
  if (tipo === 'aprimorar') { const m = MAGIAS[id], n = j.magias.find((x) => x.id === id).nivel; return { tipo, id, nome: m.nome, desc: `Nível ${n + 1}: +22% de dano e +4% de área.`, cor: m.cor, tag: 'Aprimorar' }; }
  if (tipo === 'runa') { const r = RUNAS[id]; return { tipo, id, nome: r.nome, desc: r.desc, cor: r.cor, tag: r.raridade === 'rara' ? 'Runa rara' : 'Runa' }; }
  if (tipo === 'cura') return { tipo, nome: 'Fôlego', desc: 'Recupera 35% da vida.', cor: '#7BE38B', tag: 'Cura' };
  return { tipo: 'essencia', nome: 'Essência', desc: `+${essenciaDoNivel(j)} de essência nesta run.`, cor: '#E8B84B', tag: 'Essência' };
}
const essenciaDoNivel = (j) => 8 + j.andar.n * 2;

export function gerarEscolhas(j) {
  const ops = [], tem = new Set(j.magias.map((m) => m.id));
  const novas = Object.values(MAGIAS).filter((m) => !tem.has(m.id) && (!m.inicial || j.save.favor[m.inicial] > 0));
  const slotsLivres = j.magias.length * 3 - j.magias.reduce((s, m) => s + m.slots.filter(Boolean).length, 0) - j.runas.length;
  const podeMagia = j.magias.length < MAX_MAGIAS && novas.length > 0;
  // Nos primeiros níveis garante uma magia e uma runa para a montagem aparecer cedo.
  if (podeMagia && (j.nivel <= 3 || j.rng() < 0.55)) ops.push(opcao(j, 'magia', j.rng.item(novas).id));
  const qtdRunas = slotsLivres > 0 ? (j.rng() < 0.45 ? 2 : 1) : (j.rng() < 0.35 ? 1 : 0);
  for (let i = 0; i < qtdRunas; i++) { const r = sortearRuna(j, { excluir: ops.filter((o) => o.tipo === 'runa').map((o) => o.id) }); if (r) ops.push(opcao(j, 'runa', r)); }
  const apri = [...tem]; while (ops.length < 3 && apri.length && ops.filter((o) => o.tipo === 'aprimorar').length < 2) ops.push(opcao(j, 'aprimorar', apri.splice(Math.floor(j.rng() * apri.length), 1)[0]));
  const ferido = j.jogador.vida < j.jogador.vidaMax * 0.55;
  if (ferido && ops.length >= 3 && j.rng() < 0.5) ops[2] = opcao(j, 'cura');
  if (ops.length < 3) ops.push(opcao(j, 'cura'));
  if (ops.length < 3) ops.push(opcao(j, 'essencia'));
  return ops.slice(0, 3);
}
export function aplicarEscolha(j, o) {
  if (o.tipo === 'magia') j.aprender(o.id);
  else if (o.tipo === 'aprimorar') j.aprimorar(o.id);
  else if (o.tipo === 'runa') j.ganharRuna(o.id);
  else if (o.tipo === 'cura') curar(j, j.jogador.vidaMax * 0.35);
  else if (o.tipo === 'essencia') j.ganharEssencia(essenciaDoNivel(j));
}

// Recompensa da missão do deus: runa rara, cura total ou essência permanente na hora.
export function gerarRecompensas(j) {
  const r = sortearRuna(j, { rara: true });
  return [
    { ...opcao(j, 'runa', r), tag: 'Runa rara' },
    { tipo: 'curaTotal', nome: 'Cura total', desc: 'Recupera toda a vida.', cor: '#7BE38B', tag: 'Cura' },
    { tipo: 'essenciaFixa', valor: 60 + j.andar.n * 10, nome: 'Essência bônus', desc: `+${60 + j.andar.n * 10} de essência permanente, mesmo se você cair.`, cor: '#E8B84B', tag: 'Essência' },
  ];
}
export function aplicarRecompensa(j, o) {
  if (o.tipo === 'curaTotal') curar(j, j.jogador.vidaMax);
  else if (o.tipo === 'essenciaFixa') { j.save.essencia += o.valor; j.essenciaMissao += o.valor; j.avisar('salvar'); }
  else aplicarEscolha(j, o);
}
