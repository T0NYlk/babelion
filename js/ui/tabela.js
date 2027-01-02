// Tabela de dano por magia (pausa e fim). Recebe as linhas de tabelaDano(j) já ordenadas.
import { RUNAS } from '../dados/runas.js';
import { IC, emblema, iconeMagia, iconeRuna } from './icones.js';
import { iconeReliquia } from './reliquias.js';

export const num = (v) => Math.round(v || 0).toLocaleString('pt-BR');
const pct = (v) => v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%';
// Dons permanentes da loja que causam dano: o selo que estoura e o passo que corta.
const D = (d) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONE_DOM = {
  vida: D('<path d="M12 2l8.500 3.500v6c0 5-3.500 8.500-8.500 10.500-5-2-8.500-5.500-8.500-10.500v-6z"/><path d="M13 2.500l-3 6 4 3-3.500 4.500 1.500 6"/>'),
  dash: D('<path d="M2 7h6M1 12h5M3 17h5"/><path d="M10 20c7-2 11-8 11-17-7 2-10 7-11 17z" fill="currentColor" stroke="none"/>'),
};
const icone = (l) => (l.tipo === 'dom' ? ICONE_DOM[l.id] ?? IC.favor : iconeComum(l));
const iconeComum = (l) => (l.tipo === 'magia' ? iconeMagia(l.id) : l.tipo === 'passiva' ? emblema(l.id) : l.tipo === 'reliquia' ? iconeReliquia(l.id) : IC.ambiente);

export function tabelaDeDano(linhas, titulo = 'Dano por magia') {
  const topo = Math.max(1, ...linhas.map((l) => l.dano)), total = linhas.reduce((s, l) => s + l.dano, 0);
  return `<section class="dano"><header><h3>${titulo}</h3><span>Total <b>${num(total)}</b></span></header><ol>${linhas.map((l) => `<li class="${l.mvp ? 'mvp' : ''}${l.dano ? '' : ' zero'}" style="--c:${l.cor};--p:${(l.dano / topo).toFixed(4)}">
    <span class="dn-ic">${icone(l)}</span><div class="dn-nome"><strong>${l.nome}</strong>${l.runas.length ? `<span class="dn-runas">${l.runas.map((r) => `<i style="color:${RUNAS[r]?.cor ?? '#CFC4EE'}" role="img" aria-label="Runa ${RUNAS[r]?.nome ?? r}">${iconeRuna(r)}</i>`).join('')}</span>` : ''}</div>
    <div class="dn-val"><b>${num(l.dano)}</b><em>${pct(l.pct)}</em></div><div class="dn-barra" aria-hidden="true"><i></i></div>
    <p>${l.mvp ? `<b class="dn-mvp">${IC.coroa}MVP da run</b>` : ''}<span>${num(l.abates)} ${l.abates === 1 ? 'abate' : 'abates'}</span><span>maior acerto ${num(l.maior)}</span></p></li>`).join('')}</ol></section>`;
}
