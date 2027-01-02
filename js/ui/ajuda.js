// Como jogar e glossário, em duas páginas. Abre pela pausa e pelos Ajustes: qualquer botão com data-acao="ajuda" (js/ui/ui.js cuida do resto).
import { IC, iconeEvento, iconeRuna } from './icones.js';
import { abas, paginas } from './pecas.js';

// [ícone, título, texto]
export const COMO_JOGAR = [
  [IC.mover, 'Mova-se', 'Arraste o polegar na metade de baixo da tela. As magias disparam sozinhas.'],
  [IC.flick, 'Use o dash', 'Jogue o polegar rápido para fora. Durante o dash nada fere você.'],
  [IC.risco, 'Leia o chão', 'Todo golpe é marcado antes de cair. Saia da marca.'],
  [IC.runas, 'Monte as magias', 'Ao subir de nível, escolha magias e runas. Encaixe até 3 runas por magia: a ordem muda o efeito.'],
  [IC.torre, 'Suba', 'Vença as ondas e a escada se abre. A cada 5 andares há um chefe.'],
  [IC.essencia, 'Saia ou arrisque', 'Depois do chefe, saia com toda a essência ou continue, com ganho maior.'],
];
export const GLOSSARIO = [
  [IC.garantida, 'Essência garantida', 'Já é sua, mesmo se você cair. Vem de missões e chefes.'],
  [IC.essencia, 'Essência em risco', 'Junta durante a subida. Cair ou desistir deixa metade na torre; sair depois de um chefe leva tudo.'],
  [IC.missao, 'Missão', 'O deus pede algo no andar 2. Na fácil você escolhe o prêmio; na difícil ele é maior e dobra o favor.'],
  [IC.favor, 'Favor', 'Sua ligação com cada deus. Cresce com missões e chefes. São 5 níveis: runa, duas magias, passiva melhor e título.'],
  [iconeRuna('dividir'), 'Runa', 'Muda uma magia. Repetir a mesma runa soma o efeito.'],
  [iconeRuna('explodir'), 'Runa de evento', 'Age em um momento, como ao acertar ou ao matar. As runas à direita dela valem só a partir dali. Tem um traço dourado em cima e embaixo.'],
  [iconeRuna('orbitar'), 'Sinergia', 'Duas runas certas na mesma magia ganham um efeito a mais. A montagem mostra qual falta.'],
  [IC.flick, 'Dash', 'Um arranco rápido que atravessa golpes. As cargas aparecem no círculo aos seus pés e voltam sozinhas.'],
  [iconeEvento('mensageiro'), 'Mensageiro da Torre', 'Raro. Aparece, foge e guarda uma runa rara. Derrote-o antes que escape.'],
  [IC.reliquia, 'Relíquia', 'Presente de um chefe. Vale até o fim da run.'],
];
const linha = ([ic, t, d], i, passo) => `<li><span class="aj-ic">${ic}</span><div><strong>${passo ? `<i>${i + 1}</i>` : ''}${t}</strong><p>${d}</p></div></li>`;
export const ajuda = () => `<section class="tela t-ajuda" role="dialog" aria-modal="true" aria-label="Como jogar e glossário"><header class="m-topo"><button class="redondo" data-acao="fecharAjuda" aria-label="Voltar">${IC.voltar}</button><h2>Ajuda</h2></header>
  <div class="pager" data-pager>${abas(['Como jogar', 'Glossário'], 'Ajuda')}${paginas([`<div class="m-rola"><ol class="aj-lista">${COMO_JOGAR.map((x, i) => linha(x, i, true)).join('')}</ol></div>`, `<div class="m-rola"><ul class="aj-lista">${GLOSSARIO.map((x, i) => linha(x, i)).join('')}</ul></div>`])}</div></section>`;
