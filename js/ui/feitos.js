// Feitos: conquistas e números, em duas páginas.
import { PATROCINADORES, ORDEM_PATROCINADORES } from '../dados/patrocinadores.js';
import { CONQUISTAS } from '../dados/conquistas.js';
import { formatarTempo } from '../util.js';
import { IC } from './icones.js';
import { losangos } from './telas.js';
import { n, cabeca, abas, paginas } from './pecas.js';
export function feitos(save) {
  const C = Object.values(CONQUISTAS), tem = (c) => save.conquistas.includes(c.id), e = save.estat, ganhas = C.filter(tem).length;
  const lin = (c) => `<li class="moldura${tem(c) ? ' ganha' : ' falta'}"><span class="l-icone">${tem(c) ? IC.feitos : IC.cadeado}</span><div class="l-texto"><strong>${c.nome}</strong><p>${c.desc}</p></div>${tem(c) ? `<span class="f-ok" role="img" aria-label="Conquistado">${IC.certo}</span>` : ''}</li>`;
  const num = (ic, r, v) => `<li>${ic}<span>${r}</span><b>${v}</b></li>`;
  const numeros = `<ul class="f-numeros">${num(IC.torre, 'Andar mais alto', save.recordeAndar || 'Nenhum')}${num(IC.runas, 'Runs', n(e.runs))}${num(IC.caveira, 'Quedas', n(e.mortes))}${num(IC.voltar, 'Saídas com a essência', n(e.saidas))}${num(IC.missao, 'Abates', n(e.abates))}${num(IC.feitos, 'Chefes derrotados', n(e.chefes))}${num(IC.tempo, 'Tempo na torre', e.tempo >= 3600 ? `${Math.floor(e.tempo / 3600)} h ${Math.floor(e.tempo % 3600 / 60)} min` : formatarTempo(e.tempo || 0))}</ul>
    <h3>Missões cumpridas</h3><ul class="f-numeros">${ORDEM_PATROCINADORES.map((id) => `<li><span class="mini"><canvas data-mini="${id}"></canvas></span><span>${PATROCINADORES[id].nome}</span><span class="losangos">${losangos(save, id)}</span><b>${n(e.missoes[id])}</b></li>`).join('')}</ul>`;
  return `${cabeca('Feitos', `<span class="m-saldo"><b>${ganhas}/${C.length}</b></span>`)}<div class="pager" data-pager data-sub>${abas(['Conquistas', 'Números'], 'Feitos')}${paginas([`<div class="m-rola"><ul class="m-lista">${[...C.filter(tem), ...C.filter((c) => !tem(c))].map(lin).join('')}</ul></div>`, `<div class="m-rola">${numeros}</div>`])}</div>`;
}
