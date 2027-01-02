// Regras de meta-progressão (puras, operam sobre o objeto de save). Quem chama é responsável por salvar().
import { PATROCINADORES } from './dados/patrocinadores.js';
import { RUNAS } from './dados/runas.js';
import { MAGIAS } from './dados/magias.js';
import { MELHORIAS, precoNivel } from './dados/loja.js';
import { COSMETICOS } from './dados/cosmeticos.js';
import { aberto, CONDICAO_DEUS } from './desbloqueios.js';

export const favorMedio = 12; // pontos de favor de uma run comum; só para estimar o que está perto

// --- Favor: pontos acumulados por deus ------------------------------------------
export const NIVEIS_FAVOR = [10, 30, 60, 100, 150];
export const nivelDePontos = (pts) => NIVEIS_FAVOR.filter((n) => pts >= n).length;
export const nivelFavor = (save, id) => nivelDePontos(save.favor[id] || 0);
// Os cinco desbloqueios, na ordem. Usado pela tela de pacto e pelo códex.
export function desbloqueiosFavor(id) {
  const d = PATROCINADORES[id];
  return [`runa ${RUNAS[d.runa]?.nome ?? d.runa}`, `magia ${MAGIAS[d.magias[1]]?.nome ?? d.magias[1]}`, `passiva aprimorada: ${d.passivaPlus}`, `magia ${MAGIAS[d.magias[2]]?.nome ?? d.magias[2]}`, `título "${d.tituloN5}" e retrato dourado`];
}
// null quando tudo já foi liberado.
export function proximoFavor(save, id) {
  const n = nivelFavor(save, id); if (n >= 5) return null;
  return { nivel: n + 1, pontos: save.favor[id] || 0, meta: NIVEIS_FAVOR[n], texto: `Favor ${n + 1}: ${desbloqueiosFavor(id)[n]}` };
}
// Favor de uma run: progresso da missão (0–10), +5 se cumprida, +2 por chefe. Missão difícil cumprida dobra o total.
export function favorDaRun(j) {
  const m = j.missao, p = m ? Math.floor(Math.min(1, m.prog / m.alvo) * 10 + 1e-9) : 0, cumpriu = m?.cumprida ? 5 : 0, chefes = j.chefesMortos * 2, mult = m?.cumprida && m.dificil ? 2 : 1;
  return { progresso: p, cumpriu, chefes, mult, total: (p + cumpriu + chefes) * mult };
}
// Devolve os níveis recém-alcançados.
export function ganharFavor(save, id, pontos) {
  const antes = nivelFavor(save, id); save.favor[id] = (save.favor[id] || 0) + pontos; const novos = [];
  for (let n = antes + 1; n <= nivelFavor(save, id); n++) novos.push({ nivel: n, texto: desbloqueiosFavor(id)[n - 1] });
  return novos;
}
export function runaLiberada(save, id) {
  const r = RUNAS[id]; if (!r) return false;
  if (r.tematica) return nivelFavor(save, r.tematica) >= 1; // runa de deus só vem do favor
  return !r.preco || save.runasLiberadas.includes(id);     // geral com preço: entra no sorteio depois de comprada
}
// Iniciais pedem favor 1 com o deus; as outras duas, favor 2 e 4. Magias gerais estão sempre no sorteio.
const NIVEL_MAGIA = [1, 2, 4];
export function magiaLiberada(save, id) {
  const d = MAGIAS[id]?.inicial; if (!MAGIAS[id]) return false; if (!d) return !MAGIAS[id].preco || save.magiasLiberadas.includes(id); // geral com preço: entra no sorteio depois de comprada
  return nivelFavor(save, d) >= NIVEL_MAGIA[PATROCINADORES[d].magias.indexOf(id)];
}
// Só runas gerais com `preco` (dados/runas.js). Runa temática é impossível de comprar.
export const runasDaLoja = () => Object.values(RUNAS).filter((r) => r.preco && !r.tematica);
export function comprarRuna(save, id) {
  const r = RUNAS[id]; if (!r || r.tematica || !r.preco || runaLiberada(save, id) || save.essencia < r.preco) return false;
  save.essencia -= r.preco; save.runasLiberadas.push(id); return true;
}
export const magiasDaLoja = () => Object.values(MAGIAS).filter((m) => m.preco && !m.inicial);
export function comprarMagia(save, id) {
  const m = MAGIAS[id]; if (!m || m.inicial || !m.preco || magiaLiberada(save, id) || save.essencia < m.preco) return false;
  save.essencia -= m.preco; save.magiasLiberadas.push(id); return true;
}
// --- Cosméticos: só aparência -------------------------------------------------
export function comprarCosmetico(save, id) { const c = COSMETICOS[id]; if (!c || save.cosmeticos.includes(id) || save.essencia < c.preco) return false; save.essencia -= c.preco; save.cosmeticos.push(id); save.equipado[c.tipo] = id; return true; }
export function equiparCosmetico(save, id) { const c = COSMETICOS[id]; if (!c || !save.cosmeticos.includes(id)) return false; save.equipado[c.tipo] = save.equipado[c.tipo] === id ? '' : id; return true; } // tocar de novo tira
export function registrarAbate(save, id) { registrarVisto(save, id); save.contagem[id] = (save.contagem[id] || 0) + 1; }
// resumo = jogo.resumo(). Essência garantida (missão e chefes) já foi creditada na hora; aqui entra a que restou e o favor.
export function aplicarFimDeRun(save, resumo) {
  const e = save.estat; save.essencia += resumo.essenciaGanha;
  e.runs++; if (resumo.motivo === 'morte') e.mortes++; if (resumo.motivo === 'saida') e.saidas++;
  e.abates += resumo.abates || 0; e.tempo += resumo.tempo || 0; e.chefes += resumo.chefes || 0;
  if (resumo.missao) e.missoes[resumo.patrono] = (e.missoes[resumo.patrono] || 0) + 1;
  const recorde = resumo.andar > save.recordeAndar; if (recorde) save.recordeAndar = resumo.andar;
  const favorNovos = resumo.favor?.total > 0 ? ganharFavor(save, resumo.patrono, resumo.favor.total) : [];
  save.ultimaRun = { deus: resumo.patrono || '', andar: resumo.andar || 0, motivo: resumo.motivo || '', comentada: false };
  return { recorde, favorNovos };
}
export function registrarVisto(save, id) { if (!id || save.vistos.includes(id)) return false; save.vistos.push(id); return true; }

// --- Loja --------------------------------------------------------------------
export const nivelMelhoria = (save, id) => Math.min(MELHORIAS[id].max, Math.floor(save.melhorias[id] || 0));
export function precoMelhoria(save, id) { // null = nível máximo
  const m = MELHORIAS[id], n = nivelMelhoria(save, id); return n >= m.max ? null : precoNivel(m, n);
}
// null = livre; senão o feito que falta para o próximo nível.
export function travaMelhoria(save, id) {
  const m = MELHORIAS[id].marco; if (!m || nivelMelhoria(save, id) < m.nivel || precoMelhoria(save, id) === null || save.estat.chefes >= m.chefes) return null;
  return { texto: `Derrote ${m.chefes} chefes`, prog: Math.floor(save.estat.chefes), alvo: m.chefes };
}
// Todos os níveis de um dom: [{ nivel, preco, tem, especial, nome, efeito }]. nome só nos especiais.
export function niveisMelhoria(save, id) {
  const m = MELHORIAS[id], nv = nivelMelhoria(save, id);
  return Array.from({ length: m.max }, (_, i) => { const e = m.especiais[i - m.comuns]; return { nivel: i + 1, preco: precoNivel(m, i), tem: i < nv, especial: !!e, nome: e?.nome ?? '', efeito: e?.efeito ?? m.efeito(i + 1) }; });
}
export const custoRestante = (save, id) => niveisMelhoria(save, id).reduce((t, l) => t + (l.tem ? 0 : l.preco), 0);
// Tudo o que ainda se pode comprar agora: [{ grupo, id, nome, preco, trava }] do mais barato ao mais caro. grupo = ação de compra.
export function aVenda(save) {
  const L = [];
  for (const m of Object.values(MELHORIAS)) { const p = precoMelhoria(save, m.id); if (p !== null) { const e = m.especiais[nivelMelhoria(save, m.id) - m.comuns]; L.push({ grupo: 'melhorar', id: m.id, nome: e?.nome ?? `${m.nome} ${nivelMelhoria(save, m.id) + 1}`, preco: p, trava: travaMelhoria(save, m.id) }); } }
  for (const r of runasDaLoja()) if (!runaLiberada(save, r.id)) L.push({ grupo: 'comprar', id: r.id, nome: `Runa ${r.nome}`, preco: r.preco, trava: null });
  for (const m of magiasDaLoja()) if (!magiaLiberada(save, m.id)) L.push({ grupo: 'comprarMagia', id: m.id, nome: m.nome, preco: m.preco, trava: null });
  for (const c of Object.values(COSMETICOS)) if (!save.cosmeticos.includes(c.id) && aberto('cosmeticos', c.id)) L.push({ grupo: 'comprarCosm', id: c.id, nome: c.nome, preco: c.preco, trava: null });
  return L.sort((a, b) => a.preco - b.preco);
}
// { total, gasto, falta, pct } da loja inteira, em essência a preço de hoje.
export function resumoLoja(save) {
  let falta = 0, total = 0; for (const id in MELHORIAS) for (const l of niveisMelhoria(save, id)) { total += l.preco; if (!l.tem) falta += l.preco; }
  for (const r of runasDaLoja()) { total += r.preco; if (!runaLiberada(save, r.id)) falta += r.preco; }
  for (const m of magiasDaLoja()) { total += m.preco; if (!magiaLiberada(save, m.id)) falta += m.preco; }
  for (const c of Object.values(COSMETICOS)) { total += c.preco; if (!save.cosmeticos.includes(c.id)) falta += c.preco; }
  return { total, gasto: total - falta, falta, pct: total ? Math.floor((total - falta) / total * 100) : 100 };
}
export function comprarMelhoria(save, id) {
  const p = precoMelhoria(save, id); if (p === null || save.essencia < p || travaMelhoria(save, id)) return false;
  save.essencia -= p; save.melhorias[id] = nivelMelhoria(save, id) + 1; return true;
}
export function aplicarMelhorias(save, mods) { for (const m of Object.values(MELHORIAS)) { const n = nivelMelhoria(save, m.id); if (n) m.aplicar(mods, n); } return mods; }

// Deuses: hoje o modo de teste abre todos. Na versão de lançamento, cada um pede um feito e essência (js/desbloqueios.js).
export const deusLiberado = (save, id) => !!PATROCINADORES[id] && (aberto('deuses', id) || save.deuses.includes(id));
export function condicaoDeus(save, id) { const c = CONDICAO_DEUS[id]; if (!c || deusLiberado(save, id)) return null; const prog = Math.floor(c.medir(save)); return { texto: c.texto, prog: Math.min(prog, c.alvo), alvo: c.alvo, cumprida: prog >= c.alvo, preco: c.preco }; }
export function comprarDeus(save, id) { const c = condicaoDeus(save, id); if (!c?.cumprida || save.essencia < c.preco) return false; save.essencia -= c.preco; save.deuses.push(id); return true; }
