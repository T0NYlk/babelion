// Sinergias ativas em um conjunto de slots (puro).
import { SINERGIAS } from './dados/sinergias.js';
export function sinergiasDe(slots) { return SINERGIAS.filter((s) => slots.includes(s.runas[0]) && slots.includes(s.runas[1])); }
// Sinergias que a runa `id` abriria se entrasse nestes slots (dica da montagem).
export function sinergiasPossiveis(slots, id) { return slots.includes(id) ? [] : SINERGIAS.filter((s) => s.runas.includes(id) && slots.includes(s.runas[0] === id ? s.runas[1] : s.runas[0])); }
