// Regras de meta-progressão (puras, operam sobre o objeto de save). Quem chama é responsável por salvar().
import { PATROCINADORES } from './dados/patrocinadores.js';
import { RUNAS } from './dados/runas.js';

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
  save.essencia += resumo.essenciaGanha;
  const recorde = resumo.andar > save.recordeAndar;
  if (recorde) save.recordeAndar = resumo.andar;
  return { recorde };
}
