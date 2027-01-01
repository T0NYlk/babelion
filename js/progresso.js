// Regras de meta-progressão (puras, operam sobre o objeto de save). Quem chama é responsável por salvar().
import { PATROCINADORES } from './dados/patrocinadores.js';
import { RUNAS } from './dados/runas.js';
import { MELHORIAS, CRESCIMENTO_PRECO } from './dados/loja.js';

export const PRECO_RUNA_TEMATICA = 400; // alternativa ao favor: liberar a runa pagando essência

export function runaLiberada(save, id) {
  const r = RUNAS[id]; if (!r) return false;
  return !r.tematica || (save.favor[r.tematica] || 0) >= 1 || save.runasLiberadas.includes(id);
}
export function ganharFavor(save, patronoId) {
  save.favor[patronoId] = (save.favor[patronoId] || 0) + 1;
  const runa = PATROCINADORES[patronoId].runa;
  const nova = !save.runasLiberadas.includes(runa);
  if (nova) save.runasLiberadas.push(runa);
  return nova ? runa : null; // id da runa recém-liberada
}
export function comprarRuna(save, id) {
  if (!RUNAS[id] || runaLiberada(save, id) || save.essencia < PRECO_RUNA_TEMATICA) return false;
  save.essencia -= PRECO_RUNA_TEMATICA; save.runasLiberadas.push(id); return true;
}
// resumo = jogo.resumo(). Favor e essência de missão já foram creditados na hora em que aconteceram.
export function aplicarFimDeRun(save, resumo) {
  const e = save.estat; save.essencia += resumo.essenciaGanha;
  e.runs++; if (resumo.motivo === 'morte') e.mortes++; if (resumo.motivo === 'saida') e.saidas++;
  e.abates += resumo.abates || 0; e.tempo += resumo.tempo || 0; e.chefes += resumo.chefes || 0;
  if (resumo.missao) e.missoes[resumo.patrono] = (e.missoes[resumo.patrono] || 0) + 1;
  const recorde = resumo.andar > save.recordeAndar;
  if (recorde) save.recordeAndar = resumo.andar;
  return { recorde };
}
export function registrarVisto(save, id) { if (!id || save.vistos.includes(id)) return false; save.vistos.push(id); return true; }

// --- Loja --------------------------------------------------------------------
export const nivelMelhoria = (save, id) => Math.min(MELHORIAS[id].max, Math.floor(save.melhorias[id] || 0));
export function precoMelhoria(save, id) { // null = nível máximo
  const m = MELHORIAS[id], n = nivelMelhoria(save, id); return n >= m.max ? null : Math.round(m.preco * Math.pow(CRESCIMENTO_PRECO, n) / 5) * 5;
}
export function comprarMelhoria(save, id) {
  const p = precoMelhoria(save, id); if (p === null || save.essencia < p) return false;
  save.essencia -= p; save.melhorias[id] = nivelMelhoria(save, id) + 1; return true;
}
export function aplicarMelhorias(save, mods) { for (const m of Object.values(MELHORIAS)) { const n = nivelMelhoria(save, m.id); if (n) m.aplicar(mods, n); } return mods; }

// --- Deuses desbloqueáveis ------------------------------------------------------
export const deusLiberado = (save, id) => !!PATROCINADORES[id] && (!PATROCINADORES[id].desbloqueio || save.deuses.includes(id));
const CONDICOES = {
  loki: (s) => Object.keys(PATROCINADORES).filter((id) => s.favor[id] >= 1).length >= 2,
  iansa: (s, ev) => ev.chefe || s.estat.chefes > 0,
  cronos: (s, ev) => Math.max(ev.andar || 0, s.recordeAndar) >= 10,
};
// Devolve os deuses recém-liberados. ev = {andar?, chefe?} com o que acabou de acontecer na run.
export function verificarDeuses(save, ev = {}) {
  const novos = []; for (const [id, f] of Object.entries(CONDICOES)) if (PATROCINADORES[id] && !deusLiberado(save, id) && f(save, ev)) { save.deuses.push(id); novos.push(id); }
  return novos;
}
