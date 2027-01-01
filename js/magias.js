import { MAGIAS } from './dados/magias.js';
export function criarMagia(id) { return { id, def: MAGIAS[id], nivel: 1, slots: [null, null, null], spec: null, cd: 0, estado: {} }; }
export function recompilar() {}
export function atualizarMagias() {}
export function magiaMatou() {}
