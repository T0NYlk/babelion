// NÍVEL 3: ícones e listas de relíquias. Os dados são carregados sob demanda e a interface segue sem eles se o arquivo não existir.
const R = (d) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${d}</svg>`, c = (d) => `<path d="${d}" fill="currentColor" stroke="none"/>`;
const ICONES = {
  fioSolto: R('<path d="M7 4h9M7 20h9M8.500 4v16M14.500 4v16M8.500 8l6 2M8.500 12l6 2M8.500 16l6 2M14.500 9c5 0 7 3 5 6s-1 5 2 5"/>'),
  seivaRubra: R('<path d="M12 2.500c4 5 6.500 8 6.500 12a6.500 6.500 0 0 1-13 0c0-4 2.500-7 6.500-12z"/>' + c('M10.500 11h3v2.500H16v3h-2.500V19h-3v-2.500H8v-3h2.500z')),
  chaveTorta: R('<path d="M8 3l4.500 4.500L8 12 3.500 7.500zM11 10l3 3-1 3 7 5M15.500 17.500l2.500-3M18 19.300l2-2.500"/>'),
  mascaraRachada: R('<path d="M4 4c5-2 11-2 16 0 .5 8-2 14-8 17.500C6 18 3.500 12 4 4zM13 3l-2.500 5 3 3-2.500 4 1.500 2"/>' + c('M6.500 9.500c1.500-1 2.800-.7 3.500.8-1.500.7-2.700.5-3.500-.8zM17.500 9.500c-1.300-1-2.300-.9-3 .3 1.100.9 2.100.8 3-.3z')),
  penaViva: R('<path d="M4 21C7 12 12 6 20.500 3c.5 7-3 13-11 14.500M9 14l5-5M10.500 17l-.5-4M14 15l-.5-4.500"/>'),
  moedaPartida: R('<path d="M13 3.200A9 9 0 1 0 9 20.500l2-5-2.500-3 3.500-3zM16.500 4.500a9 9 0 0 1-3.500 16.400l1.500-5.400-2-3 3.500-3z"/>'),
  graoParado: R('<path d="M6 3h12M6 21h12M7.500 3c0 5 3.500 6 4.500 9-1 3-4.500 4-4.500 9M16.500 3c0 5-3.500 6-4.500 9 1 3 4.500 4 4.500 9"/>' + c('M12 9.800l2 2.200-2 2.200-2-2.200z')),
  brasaViva: R('<path d="M12 2.500c1 4 6 6 6 11.500a6 6 0 0 1-12 0c0-3 2-4 2.500-6.500 1.500 1 2 2 2 3.500C12.500 9 12.500 6 12 2.500z"/>' + c('M12 13l2.500 3.200L12 19l-2.500-2.800z')),
  olhoVitral: R('<path d="M2 12C6 5.500 18 5.500 22 12 18 18.500 6 18.500 2 12zM12 7.200v9.600M7.200 12h9.600M12 7.200L7.200 12l4.800 4.800 4.800-4.800z"/>' + c('M12 7.200V12H7.200zM12 16.800V12h4.800z')),
  sandaliaLeve: R('<path d="M3 15.500c4 0 5-3 6.500-4.500 2 3 6 4 11.500 5v3H3zM7 13.500l3 3M10 11.500l3 4.200"/><path d="M9 8C7 7 4.500 7 2.500 8.500M10 5.500C8 4 5 3.700 2.800 4.800M11 3C9.500 1.800 7.500 1.600 6 2"/>'),
};
export const iconeReliquia = (id) => ICONES[id] || R('<path d="M7 3h10l4 6-9 12L3 9zM3 9h18M9 9l3 12 3-12-3-6z"/>');

let dados = null, pedido = null;
export const reliquias = () => dados;
export function carregarReliquias(depois) { // Promise reaproveitada; falha em silêncio
  pedido ||= import('../dados/reliquias.js').then((m) => { dados = m.RELIQUIAS; }, () => {}); if (depois) pedido.then(() => dados && depois());
}
const cor = (id) => dados?.[id]?.cor || '#E8B84B';
export const filaReliquias = (ids) => ids.map((id) => `<span style="color:${cor(id)}" role="img" aria-label="${dados?.[id]?.nome || 'Relíquia'}">${iconeReliquia(id)}</span>`).join('');
export const cartaoReliquia = (id) => { const r = dados?.[id]; return r ? `<div class="moldura caixa r-ganha" style="--cd:${r.cor}"><span>${iconeReliquia(id)}</span><p><small>Relíquia</small><strong>${r.nome}</strong>${r.desc}</p></div>` : ''; };
