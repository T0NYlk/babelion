// HTML de cada tela. Funções puras: recebem dados e devolvem texto; os toques são tratados em ui.js por data-acao.
import { PATROCINADORES, ORDEM_PATROCINADORES } from '../dados/patrocinadores.js';
import { MAGIAS } from '../dados/magias.js';
import { RUNAS } from '../dados/runas.js';
import { nivelFavor, nivelDePontos, proximoFavor, desbloqueiosFavor, NIVEIS_FAVOR } from '../progresso.js';
import { opcoesMissao, SE_FALHAR, textoMissao } from '../patrocinadores.js';
import { falaDe } from '../falas.js';
import { tabelaDano } from '../placar.js';
import { COSMETICOS } from '../dados/cosmeticos.js';
import { formatarTempo } from '../util.js';
import { BONUS_ESSENCIA_POR_CHEFE } from '../config.js';
import { IC, IC_CANTIL, emblema, iconeMagia, iconeRuna, iconeEvento } from './icones.js';
import { cartaoReliquia, filaReliquias } from './reliquias.js';
import { caixaFala } from './dialogo.js';
import { tabelaDeDano, num } from './tabela.js';

const mult = (v) => '×' + v.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
export const cores = (d) => `--cd:${d.cor};--cdc:${d.corClara}`;
export const temOuro = (save) => (id) => nivelFavor(save, id) >= 5;
const mini = (id, extra = '') => `<span class="mini ${extra}"><canvas data-mini="${id}"></canvas></span>`;
export const losangos = (save, id) => { const n = nivelFavor(save, id); return Array.from({ length: 5 }, (_, i) => `<i class="${i < n ? 'tem' : ''}"></i>`).join(''); };

export const tituloDe = (save) => COSMETICOS[save.equipado?.titulo]?.nome || ''; // cosmético do tipo 'titulo'
// Explicação que aparece uma vez, no lugar da regra (js/tutorial.js, DICAS).
const dica = (t, cls = '') => (t ? `<p class="dica-aqui ${cls}">${t}</p>` : '');

// --- Pacto -----------------------------------------------------------------------
export function pacto(save, sel, dicaFavor = '') {
  return `<section class="tela t-pacto" style="${cores(PATROCINADORES[sel])}"><div data-retrato></div><div class="p-veu"></div>
    <button class="redondo p-voltar" data-acao="titulo" aria-label="Voltar ao título">${IC.voltar}</button>
    <div class="p-corpo"><div class="p-detalhe" aria-live="polite">${detalhePacto(save, sel)}</div>
    <div class="p-deuses" role="group" aria-label="Os doze deuses" data-sem-deslize>${ORDEM_PATROCINADORES.map((id) => { const d = PATROCINADORES[id]; return `<button class="p-deus" style="${cores(d)}" data-acao="selecionar" data-id="${id}" aria-pressed="${id === sel}" aria-label="${d.nome}, ${d.linha}">${mini(id, temOuro(save)(id) ? 'ouro' : '')}</button>`; }).join('')}</div>
    <div class="p-pe"><div class="p-painel">${painelPacto(save, sel, dicaFavor)}</div></div></div>
    <button class="botao grande deus" data-acao="firmar">Firmar pacto</button></section>`;
}
// Selo do pacto: o carimbo de bronze desce, encosta e deixa a marca em tinta. A borda irregular e as falhas imitam serigrafia.
export function carimbo(id) {
  const d = PATROCINADORES[id], n = 40, volta = (f) => Array.from({ length: n }, (_, i) => f(i * 2 * Math.PI / n, i)).join(''), p = (a, r) => `${(Math.sin(a) * r).toFixed(1)} ${(-Math.cos(a) * r).toFixed(1)}`;
  const dentes = volta((a, i) => `M${p(a - 0.06, 84)}L${p(a, i % 2 ? 91 : 95)}L${p(a + 0.06, 84)}Z`), borrao = volta((a, i) => `${i ? 'L' : 'M'}${p(a, 99 + Math.sin(i * 2.7) * 2.6 + Math.sin(i * 7.1) * 1.8)}`) + 'Z';
  const gotas = [[0.5, 111, 3.2], [1.2, 118, 1.8], [2.1, 109, 2.4], [2.9, 120, 3], [3.7, 112, 1.6], [4.4, 116, 3.4], [5.2, 108, 2.2], [5.9, 121, 1.9], [1.7, 126, 1.3], [4.9, 127, 1.5]].map(([a, r, q]) => `<circle cx="${(Math.sin(a) * r).toFixed(1)}" cy="${(-Math.cos(a) * r).toFixed(1)}" r="${q}"/>`).join('');
  const arte = (cor) => `<path d="${dentes}" fill="${cor}"/><circle r="80" fill="none" stroke="${cor}" stroke-width="3.500"/><circle r="73" fill="none" stroke="${cor}" stroke-width="1.300"/><svg x="-50" y="-50" width="100" height="100" color="${cor}">${emblema(id)}</svg>`;
  return `<div class="carimbo" style="${cores(d)}" role="status"><div class="cb-campo"><svg class="cb-marca" viewBox="-130 -130 260 260" aria-hidden="true"><defs><filter id="cb-tinta" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5" result="d"/><feColorMatrix in="n" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 -9 0 0 6.900" result="f"/><feComposite in="d" in2="f" operator="in"/></filter></defs><g filter="url(#cb-tinta)"><path d="${borrao}" fill="${d.cor}"/>${arte('#FFF3D6')}<g class="cb-gotas" fill="${d.cor}">${gotas}</g></g></svg>
    <div class="cb-onda" aria-hidden="true"></div><svg class="cb-ferro" viewBox="-130 -130 260 260" aria-hidden="true"><circle r="101" fill="#3A2410"/><circle r="99" fill="#C48D2C"/><path d="M-70 -70A99 99 0 0 1 70 -70L60 -60A85 85 0 0 0 -60 -60Z" fill="#FFE3A0"/><circle r="92" fill="#8A6420"/>${arte('#F9DF9A')}</svg></div><p class="cb-texto"><strong>Pacto firmado</strong><span>com ${d.nome}</span></p></div>`;
}
export function detalhePacto(save, id) {
  const d = PATROCINADORES[id], ouro = nivelFavor(save, id) >= 5;
  return `<h2>${d.nome}</h2><p class="p-linha">${d.linha}</p>${ouro ? `<p class="p-honra">${IC.coroa}${d.tituloN5}</p>` : ''}`;
}
export function painelPacto(save, id, dicaFavor = '') {
  const d = PATROCINADORES[id], m = MAGIAS[d.magia], [facil] = opcoesMissao({ patrono: { dados: d } }), n = nivelFavor(save, id), pts = Math.floor(save.favor[id] || 0), meta = NIVEIS_FAVOR[Math.min(n, 4)];
  const linha = (ic, nome, txt) => `<li><span class="p-ic">${ic}</span><div><strong>${nome}</strong><p>${txt}</p></div></li>`;
  return `<ul>${linha(iconeMagia(d.magia), `${m.nome}<small>magia inicial</small>`, m.desc)}${linha(emblema(id), 'Passiva', d.passiva)}${linha(IC.missao, 'Missão típica', facil.texto)}</ul>
    <button class="p-favor" data-acao="verFavor" data-i="${Math.min(n, 4)}" aria-label="Favor ${n} de 5. Ver os desbloqueios"><span class="p-rot">Favor</span><span class="p-losangos" aria-hidden="true">${NIVEIS_FAVOR.map((v, i) => `<i class="${i < n ? 'tem' : ''}${i === Math.min(n, 4) ? ' at' : ''}"></i>`).join('')}</span><span class="p-pts">${n >= 5 ? `${pts} pontos` : `${pts}/${meta}`}</span><span class="p-prox${dicaFavor ? ' ensina' : ''}" aria-live="polite">${dicaFavor || textoFavor(save, id)}</span></button>`;
}
// Sem índice: o próximo desbloqueio. Com índice: aquele nível, para comparar antes de firmar.
export function textoFavor(save, id, i = -1) {
  const n = nivelFavor(save, id); if (i < 0) { const p = proximoFavor(save, id); return p ? p.texto : 'Favor máximo: tudo liberado.'; }
  return `Favor ${i + 1}: ${desbloqueiosFavor(id)[i]}${i < n ? ' <b>Liberado</b>' : ` <span>(${NIVEIS_FAVOR[i]} pontos)</span>`}`;
}

// --- Cartões de escolha --------------------------------------------------------------
const RARIDADE = { comum: ['Comum', 1], rara: ['Rara', 2], epica: ['Épica', 3] };
// O que muda na build, em selos curtos; as frases inteiras ficam nos dados (js/escolhas.js).
const selosDe = (o) => {
  const t = o.muda || ''; if (o.tipo === 'runa') { const q = t.match(/já tem (\d+)/); return q ? [`Você tem ${q[1]}: empilha`] : []; }
  return o.tipo === 'magia' ? [t.split(',')[0]] : o.tipo === 'aprimorar' ? t.split(/, (?=área)/).map((x) => x.replace('área', 'Área')) : o.tipo === 'essencia' ? ['Em risco'] : t ? [t] : [];
};
const cartaoEscolha = (o, i, bolso = 0) => {
  const ic = o.tipo === 'magia' || o.tipo === 'aprimorar' ? iconeMagia(o.id) : o.id ? iconeRuna(o.id) : /^(cura|comprarCura)/.test(o.tipo) ? IC.cura : o.tipo === 'guardarFonte' ? IC_CANTIL : o.tipo === 'recusar' ? IC.voltar : o.tipo === 'essenciaFixa' ? IC.garantida : IC.essencia;
  const d = o.deus ? PATROCINADORES[o.deus] : null, [rot, q] = (o.id && !/rara/i.test(o.tag) && RARIDADE[o.raridade]) || ['', 0], selos = selosDe(o);
  const conta = o.vendido ? ['ok', IC.certo, 'Comprado'] : o.falta ? ['ruim', IC.essencia, `${o.preco} de essência, ${o.preco - bolso === 1 ? 'falta 1' : `faltam ${o.preco - bolso}`}`] : o.preco ? ['', IC.essencia, `${o.preco} de essência`] : o.custo ? ['vida', IC.cura, `Custa ${o.custo} de vida`] : null;
  return `<button${o.vendido || o.falta ? ' disabled' : ''} class="escolha ${o.raridade || ''}${o.tipo === 'recusar' ? ' recusa' : ''}${o.vendido ? ' vendida' : o.falta ? ' cara' : ''}${d ? ' divina' : ''}" style="--ce:${o.cor};--i:${i}${d ? ';' + cores(d) : ''}" data-acao="escolher" data-i="${i}"><span class="e-icone">${ic}</span><span class="e-texto"><small><span>${o.tag}</span>${q ? `<em aria-label="Raridade ${rot}">${'<i></i>'.repeat(q)}${rot}</em>` : ''}</small><strong>${o.nome}</strong><span class="e-desc">${o.desc}</span>${conta ? `<span class="e-conta ${conta[0]}">${conta[1]}${conta[2]}</span>` : selos.length ? `<span class="selos">${selos.map((x) => `<span class="selo">${x}</span>`).join('')}</span>` : ''}</span>${d ? `<span class="e-deus" aria-label="De ${d.nome}">${emblema(o.deus)}</span>` : ''}</button>`;
};
export const nivel = (j, ops) => `<section class="tela t-nivel${ops.length > 3 ? ' com-quatro' : ''} veu"><header><small>Nível</small><h2>${j.nivel}</h2><p>Escolha uma dádiva</p></header><div class="escolhas">${ops.map((o, i) => cartaoEscolha(o, i)).join('')}</div><div class="n-pe">${j.rerolls > 0 ? `<button class="botao sec n-trocar" data-acao="trocar">${IC.reiniciar}Trocar opções (${j.rerolls})</button>` : ''}</div></section>`;

// --- O deus em cena: missão, recompensa, chefe e fim ------------------------------------------
function deus(d, { sub, fala, meio = '', acoes, cls = '' }) {
  return `<section class="tela t-cena ${cls}" style="${cores(d)}"><div data-retrato></div><div class="d-veu"></div><div class="d-corpo">${caixaFala(d.nome, fala, sub)}${meio}</div>${acoes ? `<div class="acoes">${acoes}</div>` : ''}</section>`;
}
export function missao(j, fala, dicaMissao = '') {
  const d = j.patrono.dados;
  return deus(d, { cls: 't-missao', sub: 'Missão do pacto', fala, meio: `${dica(dicaMissao, 'ms-dica')}<div class="ms-opcoes">${opcoesMissao(j).map((o, i) => `<button class="ms-op ${o.dif}" style="--i:${i}" data-acao="aceitar" data-id="${o.dif}"><span class="ms-num">${o.alvo}</span><span class="ms-txt"><small>${o.nome}</small><strong>${o.texto}</strong><span>${o.recompensa}</span></span></button>`).join('')}</div><p class="nota ms-falha">${SE_FALHAR}</p>` });
}
export function recompensa(j, ops, { dificil, runa }, fala) {
  const d = j.patrono.dados, r = RUNAS[runa], ganho = (ic, v, t, cor = '') => `<li${cor ? ` style="color:${cor}"` : ''}>${ic}<b>${v}</b><span>${t}</span></li>`;
  return deus(d, { cls: 't-recompensa', fala, meio: `<h2 class="rc-selo"><span>Missão cumprida</span></h2>${dificil
    ? `<ul class="rc-ganhos">${ganho(IC.garantida, '+60', 'de essência garantida')}${r ? ganho(iconeRuna(r.id), r.nome, 'runa rara', r.cor) : ''}${ganho(IC.favor, '×2', `no favor de ${d.nome}`)}</ul>`
    : `<p class="nota">Escolha sua recompensa.</p><div class="escolhas">${ops.map((o, i) => cartaoEscolha(o, i)).join('')}</div>`}`, acoes: dificil ? '<button class="botao grande deus" data-acao="receber">Receber</button>' : '' });
}
const ficaSeCair = (j) => Math.round(j.garantida || 0) + j.essenciaSeTerminar('morte');
export const essenciaTres = (j) => `<div class="ess-tres"><p class="gar">${IC.garantida}<b>${num(j.garantida)}</b><span>garantida</span></p><p class="ris">${IC.essencia}<b>${num(Math.ceil(j.essencia))}</b><span>em risco</span></p><p class="fic">${IC.caveira}<b>${num(ficaSeCair(j))}</b><span>fica se cair agora</span></p></div>`;
export function chefe(j, { reliquia = null } = {}, fala) {
  const d = j.patrono.dados, m = j.multEssencia, tudo = Math.round(j.garantida || 0) + j.essenciaSeTerminar('saida');
  return deus(d, { cls: 't-chefe', sub: `Andar ${j.andar.n} vencido`, fala, meio: `${reliquia ? cartaoReliquia(reliquia) : ''}${essenciaTres(j)}
    <div class="ch-dois"><p><b>Sair agora</b>Você leva 100%: <em>${num(tudo)}</em>${m > 1 ? `, com ${mult(m)} já somado` : ''}.</p><p><b>Continuar</b>Tudo que ganhar daqui em diante vale <em>${mult(m + BONUS_ESSENCIA_POR_CHEFE)}</em>.</p></div>`,
    acoes: '<button class="botao sec" data-acao="sair">Sair da torre</button><button class="botao deus" data-acao="subir">Continuar subindo</button>' });
}
// Altar, mercador e fonte: o mesmo quadro, na cor do evento. `bolso` = o que se gasta ali.
export function evento(j, { tipo, nome, frase, cor, ops }) {
  const p = j.jogador, bolso = tipo === 'mercador' ? `${IC.essencia}<b>${num(Math.floor(j.essencia))}</b> de essência em risco` : `${IC.cura}<b>${Math.ceil(p.vida)}</b> de ${p.vidaMax} de vida`;
  return `<section class="tela t-nivel t-evento veu" style="--ce:${cor}"><header><div class="ev-selo" aria-hidden="true">${iconeEvento(tipo)}</div><h2>${nome}</h2><p>${frase}</p><p class="ev-bolso">${bolso}</p></header><div class="escolhas${ops.length > 3 ? ' quatro' : ''}">${ops.map((o, i) => cartaoEscolha(o, i, Math.floor(j.essencia))).join('')}</div></section>`;
}

export function pausa(j) {
  const m = j.missao, d = j.patrono.dados;
  return `<section class="tela t-pausa veu" style="${cores(d)}"><header><h2>Pausa</h2><p>Andar ${j.andar.n}${j.andar.area ? ` · ${j.andar.area.nome}` : ''}</p></header>
    <div class="m-rola">${essenciaTres(j)}${m ? `<div class="pz-missao">${mini(d.id)}<div><strong>${m.texto}</strong><p>${textoMissao(j)}${m.cumprida ? '' : m.dificil ? ', difícil' : ', fácil'}</p><div class="h-prog"><i style="transform:scaleX(${Math.min(1, m.prog / m.alvo)})"></i></div></div></div>` : ''}${tabelaDeDano(tabelaDano(j), 'Dano até agora')}</div>
    <p class="nota" data-aviso role="status"></p><div class="pz-acoes"><button class="botao sec" data-acao="montar">Montagem</button><button class="botao sec" data-acao="abrir" data-id="config">Ajustes</button><button class="botao sec" data-acao="ajuda">Ajuda</button><button class="botao sec largo" data-acao="reiniciar">Reiniciar</button><button class="botao sec largo" data-acao="sairTitulo">Sair</button></div><button class="botao grande" data-acao="continuar">Continuar</button></section>`;
}

// Quem desiste ouve outra coisa: ninguém caiu, a subida só ficou pela metade.
const DESISTIU = {
  anansi: 'Parou no meio do conto? Tudo bem. Eu invento o final e fico com o crédito.', amaterasu: 'O sol também se põe. Mas avisa antes e volta na hora.', quetzalcoatl: 'Até o vento recua para tomar impulso. Respire e volte.',
  loki: 'Sumir no meio da cena? Essa saída é minha. Cobro direitos.', iansa: 'Tempestade que muda de rumo continua tempestade.', cronos: 'Você parou. O relógio, não. Ele guarda o seu lugar.',
  bastet: 'Cansou e foi embora sem olhar para trás. Eu faria igual.', shiva: 'Interromper também é um passo da dança.', eris: 'Largou no meio? Adoro. Deixou a torre inteira confusa.',
  morfeu: 'Você acordou antes do fim. O sonho continua onde parou.', hefesto: 'Peça que sai cedo do fogo volta para o fogo. Sem drama.', iara: 'O rio deixa você ir à margem. Ele sabe que você volta.',
};
export const falaAbandono = (save, id) => falaDe(save, id, 'abandono') || DESISTIU[id] || '';

// Conquista nova, dentro do resumo: nada flutua por cima dos botões.
export const linhaFeito = (c) => `<li style="--cf:${c.cor || '#E8B84B'}">${c.icone || IC.feitos}<p><strong>${c.nome}</strong><span>${c.desc}</span></p></li>`;

export function fim(d, fala, { titulo = '', dicaFavor = '' } = {}) {
  const p = PATROCINADORES[d.patrono], saiu = d.motivo === 'saida', parou = d.motivo === 'abandono', g = d.essenciaGarantida || 0, f = d.favor || { progresso: 0, cumpriu: 0, chefes: 0, mult: 1, total: 0 }, m = d.missaoProg, v = (x) => Math.floor(x).toLocaleString('pt-BR');
  const conta = [[f.progresso, 'da missão'], [f.cumpriu, 'por cumprir'], [f.chefes, d.chefes === 1 ? 'por 1 chefe' : `por ${d.chefes} chefes`]].filter((x) => x[0]).map(([a, b]) => `${a} ${b}`).join(' + ');
  const ess = saiu ? `<div class="ess-tres dois"><p class="gar">${IC.essencia}<b>${num(g + d.essenciaGanha)}</b><span>levada, 100%</span></p><p class="fic">${IC.feitos}<b>${mult(d.mult || 1)}</b><span>multiplicador já somado</span></p></div>`
    : `<div class="ess-tres"><p class="col">${IC.essencia}<b>${num(g + d.essenciaRun)}</b><span>coletada</span></p><p class="gar">${IC.garantida}<b>${num(g + d.essenciaGanha)}</b><span>mantida</span></p><p class="ris">${parou ? IC.risco : IC.caveira}<b>${num(d.essenciaPerdida)}</b><span>${parou ? 'ficou na torre' : 'perdida'}</span></p></div><p class="nota fm-conta">${g ? `${num(g)} garantida + metade` : 'Metade'} dos ${num(d.essenciaRun)} em risco</p>`;
  const n = nivelDePontos(d.favorPontos), prox = d.favorProximo, aba = (i, t) => `<button data-pg="${i}">${t}</button>`;
  const resumo = `<div class="m-rola"><div class="fm-topo"><div data-retrato></div><div class="d-veu"></div><div class="fm-titulo"><small>${d.recorde ? 'Novo recorde' : saiu ? 'Você saiu da torre' : parou ? 'Subida interrompida' : 'A torre venceu'}</small><h2>Andar ${d.andar}</h2>${titulo ? `<p class="fm-honra">${IC.coroa}${titulo}</p>` : ''}${d.area ? `<p>${d.area}</p>` : ''}</div></div>
    ${caixaFala(p.nome, fala, '', { inteira: true })}<ul class="fm-feitos" aria-live="polite"></ul>${ess}
    <ul class="fm-dados"><li>${IC.tempo}<span>Tempo</span><b>${formatarTempo(d.tempo)}</b></li><li>${IC.caveira}<span>Abates</span><b>${v(d.abates)}</b></li><li>${IC.feitos}<span>Chefes</span><b>${d.chefes || 0}</b></li><li>${IC.coroa}<span>Nível</span><b>${d.nivel}</b></li></ul>
    ${d.reliquias?.length ? `<div class="r-fila"><small>Relíquias</small>${filaReliquias(d.reliquias)}</div>` : ''}<button class="botao sec f-comp" data-acao="compartilhar" aria-live="polite">Compartilhar resultado</button></div>`;
  const dano = `<div class="m-rola">${(d.dano || []).length ? tabelaDeDano(d.dano) : '<p class="nota fm-vazio">Nenhum dano nesta run.</p>'}</div>`;
  const missao = `<div class="m-rola"><h3 class="fm-h">Missão</h3>${m ? `<div class="pz-missao">${mini(d.patrono)}<div><strong>${m.texto}</strong><p>${d.missao ? 'Cumprida' : `${String(m.prog).replace('.', ',')} de ${m.alvo}`}, ${m.dificil ? 'difícil' : 'fácil'}</p><div class="h-prog"><i style="transform:scaleX(${Math.min(1, m.prog / m.alvo)})"></i></div></div></div>` : '<p class="nota">A missão chega no andar 2. Desta vez não deu tempo.</p>'}
    <h3 class="fm-h">Favor com ${p.nome}</h3>${dica(dicaFavor, 'fm-dica')}<div class="fm-favor"><span class="p-ic">${emblema(d.patrono)}</span><div><strong>+${f.total} de favor</strong><p>${f.total ? (f.mult > 1 ? `(${conta}) × ${f.mult}, missão difícil` : conta) : 'Avance na missão ou derrube um chefe para ganhar favor.'}</p>${(d.favorNovos || []).map((x) => `<p class="fm-novo">${IC.favor}<span><b>Favor ${x.nivel}:</b> ${x.texto}</span></p>`).join('')}</div></div>
    <div class="fm-nivel"><span class="p-losangos" aria-hidden="true">${NIVEIS_FAVOR.map((_, i) => `<i class="${i < n ? 'tem' : ''}"></i>`).join('')}</span><p>${prox ? `<b>${prox.pontos}/${prox.meta}</b> Próximo: ${prox.texto}` : 'Favor máximo: tudo liberado.'}</p></div></div>`;
  return `<section class="tela t-cena t-fim ${saiu ? 'saiu' : parou ? 'parou' : 'caiu'}" style="${cores(p)}"><div class="pager" data-pager><div class="pg-abas" data-pg-abas aria-label="Resumo da run">${aba(0, 'Resumo')}${aba(1, 'Dano por magia')}${aba(2, 'Missão e favor')}<i class="pg-fio"></i></div><div class="pg-trilho">${[resumo, dano, missao].map((h) => `<section class="pg-pagina">${h}</section>`).join('')}</div></div>
    <div class="acoes"><button class="botao sec" data-acao="titulo">Início</button><button class="botao deus" data-acao="jogar">Nova run</button></div></section>`;
}
