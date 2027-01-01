// Peças de texto comuns às telas fora da run.
import { IC } from './icones.js';
export const n = (v) => Math.floor(v || 0).toLocaleString('pt-BR');
export const cabeca = (titulo, extra = '', voltar = false) => `<header class="m-topo${voltar ? '' : ' solta'}">${voltar ? `<button class="redondo" data-acao="voltar" aria-label="Voltar">${IC.voltar}</button>` : ''}<h2>${titulo}</h2>${extra}</header>`;
export const saldo = (save) => `<span class="m-saldo" role="img" aria-label="${n(save.essencia)} de essência">${IC.essencia}<b data-essencia>${n(save.essencia)}</b></span>`;
// Barra de abas ligada a um Pager (js/ui/pager.js).
export const abas = (nomes, rotulo) => `<div class="pg-abas" data-pg-abas aria-label="${rotulo}">${nomes.map((x, i) => `<button data-pg="${i}">${x}</button>`).join('')}<i class="pg-fio"></i></div>`;
export const paginas = (htmls) => `<div class="pg-trilho">${htmls.map((h) => `<section class="pg-pagina">${h}</section>`).join('')}</div>`;
