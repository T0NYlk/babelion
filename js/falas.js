// Escolhe a fala do deus pelo contexto, sem repetir a última daquele contexto.
import { FALAS } from './dados/falas.js';
export const ANDAR_LONGE = 8; // daqui para cima a morte merece respeito

export function falaDe(save, id, contexto, sorteio = Math.random) {
  const l = FALAS[id]?.[contexto]; if (!l?.length) return ''; if (l.length === 1) return l[0];
  const k = id + '.' + contexto, ant = (save.ultimaFala[k] ?? 0) - 1; // gravado como índice+1
  let i = Math.floor(sorteio() * (ant >= 0 ? l.length - 1 : l.length)); if (ant >= 0 && i >= ant) i++;
  save.ultimaFala[k] = i + 1; return l[i];
}
// Na tela de pacto: reage à última run; de vez em quando, cutuca um rival.
export function falaDePacto(save, id, sorteio = Math.random) {
  const u = save.ultimaRun;
  if (!(save.encontros[id] > 0)) return falaDe(save, id, 'primeira');
  if (u.deus === id && u.motivo === 'morte' && !u.comentada) { u.comentada = true; return falaDe(save, id, u.andar >= ANDAR_LONGE ? 'voltouLonge' : 'voltouRapido'); }
  return falaDe(save, id, sorteio() < 0.2 ? 'rival' : 'pacto', sorteio);
}
export const falaDeFim = (save, id, r) => falaDe(save, id, r.motivo === 'saida' ? 'saida' : r.andar >= ANDAR_LONGE ? 'morteLonga' : r.missaoProg && !r.missao && r.missaoProg.prog >= r.missaoProg.alvo * 0.4 ? 'falhou' : 'morteRapida');
