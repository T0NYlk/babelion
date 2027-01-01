// HTML de cada tela. Funções puras: recebem dados e devolvem texto; os toques são tratados em ui.js por data-acao.
import { PATROCINADORES, ORDEM_PATROCINADORES } from '../dados/patrocinadores.js';
import { MAGIAS } from '../dados/magias.js';
import { RUNAS } from '../dados/runas.js';
import { nivelFavor, nivelDePontos, proximoFavor, desbloqueiosFavor, NIVEIS_FAVOR } from '../progresso.js';
import { opcoesMissao, SE_FALHAR, textoMissao } from '../patrocinadores.js';
import { tabelaDano } from '../placar.js';
import { formatarTempo } from '../util.js';
import { BONUS_ESSENCIA_POR_CHEFE } from '../config.js';
import { IC, IC_CANTIL, emblema, iconeMagia, iconeRuna, iconeEvento } from './icones.js';
import { cartaoReliquia, filaReliquias } from './reliquias.js';
import { caixaFala, textoFala } from './dialogo.js';
import { tabelaDeDano, num } from './tabela.js';

const mult = (v) => '×' + v.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
export const cores = (d) => `--cd:${d.cor};--cdc:${d.corClara}`;
export const temOuro = (save) => (id) => nivelFavor(save, id) >= 5;
const mini = (id, extra = '') => `<span class="mini ${extra}"><canvas data-mini="${id}"></canvas></span>`;
export const losangos = (save, id) => { const n = nivelFavor(save, id); return Array.from({ length: 5 }, (_, i) => `<i class="${i < n ? 'tem' : ''}"></i>`).join(''); };

// --- Pacto -----------------------------------------------------------------------
export function pacto(save, sel, fala) {
  return `<section class="tela t-pacto" style="${cores(PATROCINADORES[sel])}"><div data-retrato></div><div class="p-veu"></div>
    <button class="redondo p-voltar" data-acao="titulo" aria-label="Voltar ao título">${IC.voltar}</button>
    <div class="p-corpo"><div class="p-detalhe" aria-live="polite">${detalhePacto(save, sel, fala)}</div>
    <div class="p-deuses" role="group" aria-label="Os doze deuses" data-sem-deslize>${ORDEM_PATROCINADORES.map((id) => { const d = PATROCINADORES[id]; return `<button class="p-deus" style="${cores(d)}" data-acao="selecionar" data-id="${id}" aria-pressed="${id === sel}" aria-label="${d.nome}, ${d.titulo}">${mini(id, temOuro(save)(id) ? 'ouro' : '')}</button>`; }).join('')}</div>
    <div class="p-painel">${painelPacto(save, sel)}</div></div>
    <button class="botao grande deus" data-acao="firmar">Firmar pacto</button></section>`;
}
export function detalhePacto(save, id, fala) {
  const d = PATROCINADORES[id], ouro = nivelFavor(save, id) >= 5;
  return `<h2${d.nome.length > 10 ? ' class="longo"' : ''}>${d.nome}</h2><p class="p-titulo">${d.titulo}</p>${ouro ? `<p class="p-honra">${IC.coroa}${d.tituloN5}</p>` : ''}${textoFala(fala)}`;
}
export function painelPacto(save, id) {
  const d = PATROCINADORES[id], m = MAGIAS[d.magia], [facil, dificil] = opcoesMissao({ patrono: { dados: d } }), n = nivelFavor(save, id), pts = Math.floor(save.favor[id] || 0), meta = NIVEIS_FAVOR[Math.min(n, 4)];
  const linha = (ic, rot, txt) => `<li><span class="p-ic">${ic}</span><div><small>${rot}</small><p>${txt}</p></div></li>`;
  return `<ul>${linha(iconeMagia(d.magia), 'Magia inicial', `<b>${m?.nome ?? 'Magia de ' + d.nome}.</b> ${m?.desc ?? 'Ainda em forja.'}`)}${linha(emblema(id), 'Passiva', d.passiva)}${linha(IC.missao, 'Missão típica', `${facil.texto} <em>Prêmio: runa rara, cura de 50% ou 30 de essência.</em>`)}</ul>
    <button class="p-favor" data-acao="verFavor" data-i="${Math.min(n, 4)}" aria-label="Favor ${n} de 5. Ver os desbloqueios"><span class="p-losangos" aria-hidden="true">${NIVEIS_FAVOR.map((v, i) => `<i class="${i < n ? 'tem' : i === n ? 'prox' : ''}${i === Math.min(n, 4) ? ' at' : ''}"></i>`).join('')}</span><span class="p-pts">${n >= 5 ? pts : `${pts}/${meta}`}</span><span class="p-prox" aria-live="polite">${textoFavor(save, id)}</span></button>`;
}
// Sem índice: o próximo desbloqueio. Com índice: aquele nível, para comparar antes de firmar.
export function textoFavor(save, id, i = -1) {
  const n = nivelFavor(save, id); if (i < 0) { const p = proximoFavor(save, id); return p ? p.texto : 'Favor máximo: tudo liberado.'; }
  return `Favor ${i + 1}: ${desbloqueiosFavor(id)[i]}${i < n ? ' <b>Liberado</b>' : ` <span>(${NIVEIS_FAVOR[i]} pontos)</span>`}`;
}

// --- Cartões de escolha --------------------------------------------------------------
const RARIDADE = { comum: ['Comum', 1], rara: ['Rara', 2], epica: ['Épica', 3] };
const cartaoEscolha = (o, i) => {
  const ic = o.tipo === 'magia' || o.tipo === 'aprimorar' ? iconeMagia(o.id) : o.id ? iconeRuna(o.id) : /^(cura|comprarCura)/.test(o.tipo) ? IC.cura : o.tipo === 'guardarFonte' ? IC_CANTIL : o.tipo === 'recusar' ? IC.voltar : o.tipo === 'essenciaFixa' ? IC.garantida : IC.essencia;
  const d = o.deus ? PATROCINADORES[o.deus] : null, [rot, q] = (o.id && !/rara/i.test(o.tag) && RARIDADE[o.raridade]) || ['', 0];
  const conta = o.vendido ? ['ok', IC.certo, 'Comprado'] : o.falta ? ['ruim', IC.essencia, `${o.preco} de essência, falta juntar mais`] : o.preco ? ['', IC.essencia, `${o.preco} de essência da run`] : o.custo ? ['vida', IC.cura, `Custa ${o.custo} de vida`] : null;
  return `<button${o.vendido || o.falta ? ' disabled' : ''} class="escolha ${o.raridade || ''}${o.tipo === 'recusar' ? ' recusa' : ''}${o.vendido ? ' vendida' : o.falta ? ' cara' : ''}${d ? ' divina' : ''}" style="--ce:${o.cor};--i:${i}${d ? ';' + cores(d) : ''}" data-acao="escolher" data-i="${i}"><span class="e-icone">${ic}</span><span class="e-texto"><small><span>${o.tag}</span>${q ? `<em aria-label="Raridade ${rot}">${'<i></i>'.repeat(q)}${rot}</em>` : ''}</small><strong>${o.nome}</strong><span class="e-desc">${o.desc}</span>${conta ? `<span class="e-conta ${conta[0]}">${conta[1]}${conta[2]}</span>` : o.muda ? `<span class="e-muda">${o.muda}</span>` : ''}</span>${d ? `<span class="e-deus" aria-label="De ${d.nome}">${emblema(o.deus)}</span>` : ''}</button>`;
};
export const nivel = (j, ops) => `<section class="tela t-nivel veu"><header><small>Nível</small><h2>${j.nivel}</h2><p>Escolha uma dádiva</p></header><div class="escolhas">${ops.map(cartaoEscolha).join('')}</div><div class="n-pe">${j.rerolls > 0 ? `<button class="n-trocar" data-acao="trocar">${IC.reiniciar}Trocar opções (${j.rerolls})</button>` : ''}</div></section>`;

// --- O deus em cena: missão, recompensa, chefe e fim ------------------------------------------
function deus(d, { sub, fala, meio = '', acoes, cls = '' }) {
  return `<section class="tela t-cena ${cls}" style="${cores(d)}"><div data-retrato></div><div class="d-veu"></div><div class="d-corpo">${caixaFala(d.nome, fala, sub)}${meio}</div>${acoes ? `<div class="acoes">${acoes}</div>` : ''}</section>`;
}
export function missao(j, fala) {
  const d = j.patrono.dados;
  return deus(d, { cls: 't-missao', sub: 'Missão do pacto', fala, meio: `<div class="ms-opcoes">${opcoesMissao(j).map((o, i) => `<button class="ms-op ${o.dif}" style="--i:${i}" data-acao="aceitar" data-id="${o.dif}"><span class="ms-num">${o.alvo}</span><span class="ms-txt"><small>${o.nome}</small><strong>${o.texto}</strong><span>${o.recompensa}</span></span></button>`).join('')}</div><p class="nota ms-falha">${SE_FALHAR}</p>` });
}
export function recompensa(j, ops, { dificil, runa }, fala) {
  const d = j.patrono.dados, r = RUNAS[runa], ganho = (ic, v, t, cor = '') => `<li${cor ? ` style="color:${cor}"` : ''}>${ic}<b>${v}</b><span>${t}</span></li>`;
  return deus(d, { cls: 't-recompensa', fala, meio: `<h2 class="rc-selo"><span>Missão cumprida</span></h2>${dificil
    ? `<ul class="rc-ganhos">${ganho(IC.garantida, '+60', 'de essência garantida')}${r ? ganho(iconeRuna(r.id), r.nome, 'runa rara', r.cor) : ''}${ganho(IC.favor, '×2', `no favor de ${d.nome}`)}</ul>`
    : `<p class="nota">Escolha sua recompensa.</p><div class="escolhas">${ops.map(cartaoEscolha).join('')}</div>`}`, acoes: dificil ? '<button class="botao grande deus" data-acao="receber">Receber</button>' : '' });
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
  return `<section class="tela t-nivel t-evento veu" style="--ce:${cor}"><header><div class="ev-selo" aria-hidden="true">${iconeEvento(tipo)}</div><h2>${nome}</h2><p>${frase}</p><p class="ev-bolso">${bolso}</p></header><div class="escolhas${ops.length > 3 ? ' quatro' : ''}">${ops.map(cartaoEscolha).join('')}</div></section>`;
}

export function pausa(j) {
  const m = j.missao, d = j.patrono.dados;
  return `<section class="tela t-pausa veu" style="${cores(d)}"><header><h2>Pausa</h2><p>Andar ${j.andar.n}${j.andar.area ? ` · ${j.andar.area.nome}` : ''}</p></header>
    <div class="m-rola">${essenciaTres(j)}${m ? `<div class="pz-missao">${mini(d.id)}<div><strong>${m.texto}</strong><p>${textoMissao(j)}${m.cumprida ? '' : m.dificil ? ', difícil' : ', fácil'}</p><div class="h-prog"><i style="transform:scaleX(${Math.min(1, m.prog / m.alvo)})"></i></div></div></div>` : ''}${tabelaDeDano(tabelaDano(j), 'Dano até agora')}</div>
    <p class="nota" data-aviso role="status"></p><div class="pz-acoes"><button class="botao sec" data-acao="sairTitulo">Sair</button><button class="botao sec" data-acao="reiniciar">Reiniciar</button><button class="botao sec" data-acao="abrir" data-id="config">Ajustes</button></div><button class="botao grande" data-acao="continuar">Continuar</button></section>`;
}

export function fim(d, fala) {
  const p = PATROCINADORES[d.patrono], saiu = d.motivo === 'saida', g = d.essenciaGarantida || 0, f = d.favor || { progresso: 0, cumpriu: 0, chefes: 0, mult: 1, total: 0 }, m = d.missaoProg, v = (x) => Math.floor(x).toLocaleString('pt-BR');
  const conta = [[f.progresso, 'da missão'], [f.cumpriu, 'por cumprir'], [f.chefes, d.chefes === 1 ? 'por 1 chefe' : `por ${d.chefes} chefes`]].filter((x) => x[0]).map(([a, b]) => `${a} ${b}`).join(' + ');
  const ess = saiu ? `<div class="ess-tres dois"><p class="gar">${IC.essencia}<b>${num(g + d.essenciaGanha)}</b><span>levada, 100%</span></p><p class="fic">${IC.feitos}<b>${mult(d.mult || 1)}</b><span>multiplicador já somado</span></p></div>`
    : `<div class="ess-tres"><p class="col">${IC.essencia}<b>${num(g + d.essenciaRun)}</b><span>coletada</span></p><p class="gar">${IC.garantida}<b>${num(g + d.essenciaGanha)}</b><span>mantida</span></p><p class="ris">${IC.caveira}<b>${num(d.essenciaPerdida)}</b><span>perdida</span></p></div><p class="nota fm-conta">${g ? `${num(g)} garantida + metade` : 'Metade'} do que estava em risco (${num(d.essenciaGanha)} de ${num(d.essenciaRun)})</p>`;
  const n = nivelDePontos(d.favorPontos), prox = d.favorProximo, aba = (i, t) => `<button data-pg="${i}">${t}</button>`;
  const resumo = `<div class="m-rola"><div class="fm-topo"><div data-retrato></div><div class="d-veu"></div><div class="fm-titulo"><small>${d.recorde ? 'Novo recorde' : saiu ? 'Você saiu da torre' : 'A torre venceu'}</small><h2>Andar ${d.andar}</h2>${d.area ? `<p>${d.area}</p>` : ''}</div></div>
    ${caixaFala(p.nome, fala)}${ess}
    <ul class="fm-dados"><li>${IC.tempo}<span>Tempo</span><b>${formatarTempo(d.tempo)}</b></li><li>${IC.caveira}<span>Abates</span><b>${v(d.abates)}</b></li><li>${IC.feitos}<span>Chefes</span><b>${d.chefes || 0}</b></li><li>${IC.coroa}<span>Nível</span><b>${d.nivel}</b></li></ul>
    ${d.reliquias?.length ? `<div class="r-fila"><small>Relíquias</small>${filaReliquias(d.reliquias)}</div>` : ''}<button class="botao sec f-comp" data-acao="compartilhar" aria-live="polite">Compartilhar resultado</button></div>`;
  const dano = `<div class="m-rola">${(d.dano || []).length ? tabelaDeDano(d.dano) : '<p class="nota fm-vazio">Nenhum dano nesta run.</p>'}</div>`;
  const missao = `<div class="m-rola"><h3 class="fm-h">Missão</h3>${m ? `<div class="pz-missao">${mini(d.patrono)}<div><strong>${m.texto}</strong><p>${d.missao ? 'Cumprida' : `${String(m.prog).replace('.', ',')} de ${m.alvo}`}, ${m.dificil ? 'difícil' : 'fácil'}</p><div class="h-prog"><i style="transform:scaleX(${Math.min(1, m.prog / m.alvo)})"></i></div></div></div>` : '<p class="nota">A missão chega no andar 2. Desta vez não deu tempo.</p>'}
    <h3 class="fm-h">Favor com ${p.nome}</h3><div class="fm-favor"><span class="p-ic">${emblema(d.patrono)}</span><div><strong>+${f.total} de favor</strong><p>${f.total ? (f.mult > 1 ? `(${conta}) × ${f.mult}, missão difícil` : conta) : 'Avance na missão ou derrube um chefe para ganhar favor.'}</p>${(d.favorNovos || []).map((x) => `<p class="fm-novo">${IC.favor}<span><b>Favor ${x.nivel}:</b> ${x.texto}</span></p>`).join('')}</div></div>
    <div class="fm-nivel"><span class="p-losangos" aria-hidden="true">${NIVEIS_FAVOR.map((_, i) => `<i class="${i < n ? 'tem' : i === n ? 'prox' : ''}"></i>`).join('')}</span><p>${prox ? `<b>${prox.pontos}/${prox.meta}</b> Próximo: ${prox.texto}` : 'Favor máximo: tudo liberado.'}</p></div></div>`;
  return `<section class="tela t-cena t-fim ${saiu ? 'saiu' : 'caiu'}" style="${cores(p)}"><div class="pager" data-pager><div class="pg-abas" data-pg-abas aria-label="Resumo da run">${aba(0, 'Resumo')}${aba(1, 'Dano por magia')}${aba(2, 'Missão e favor')}<i class="pg-fio"></i></div><div class="pg-trilho">${[resumo, dano, missao].map((h) => `<section class="pg-pagina">${h}</section>`).join('')}</div></div>
    <div class="acoes"><button class="botao sec" data-acao="titulo">Início</button><button class="botao deus" data-acao="jogar">Nova run</button></div></section>`;
}
