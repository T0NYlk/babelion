// Verifica conquistas a partir dos eventos do jogo. Devolve as recém-ganhas e já as grava no save.
import { CONQUISTAS } from './dados/conquistas.js';
const REGRAS = {
  chefeMorreu: () => ['primeiroChefe'],
  andar: (n) => [n >= 10 && 'andar10', n >= 15 && 'andar15'],
  montagem: (m) => [m?.slots.every(Boolean) && 'tresRunas'],
  missao: (deus) => ['missao_' + deus],
  fim: (r, save) => [r.motivo === 'saida' && r.essenciaGanha > 0 && 'saidaRica', save.estat.abates >= 1000 && 'mil'],
};
export function verificarConquistas(save, evento, dado) {
  const novas = []; if (!REGRAS[evento]) return novas;
  for (const id of REGRAS[evento](dado, save)) if (id && CONQUISTAS[id] && !save.conquistas.includes(id)) { save.conquistas.push(id); novas.push(CONQUISTAS[id]); }
  return novas;
}
