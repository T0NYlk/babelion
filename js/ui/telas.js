// HTML de cada tela. Funções puras: recebem dados e devolvem texto; os toques são tratados em ui.js por data-acao.
import { PATROCINADORES, ORDEM_PATROCINADORES } from '../dados/patrocinadores.js';
import { MAGIAS } from '../dados/magias.js';
import { RUNAS } from '../dados/runas.js';
import * as progresso from '../progresso.js';
import { formatarTempo } from '../util.js';
import { BONUS_ESSENCIA_POR_CHEFE } from '../config.js';
import { IC, emblema, logotipo } from './icones.js';
import { cartaoReliquia, filaReliquias } from './reliquias.js'; // >>> NÍVEL 3 <<<

const { runaLiberada, PRECO_RUNA_TEMATICA } = progresso;
const n = (v) => Math.floor(v).toLocaleString('pt-BR');
const mult = (v) => '×' + v.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
const cores = (d) => `--cd:${d.cor};--cdc:${d.corClara}`;
export const deusLiberado = (save, d) => progresso.deusLiberado?.(save, d.id) ?? !d.desbloqueio;
export const condicao = (d) => (typeof d.desbloqueio === 'string' ? d.desbloqueio : d.desbloqueio?.texto) || 'Este deus ainda não ouviu seu nome.';

export function titulo(save) {
  const ir = (tela, ic, nome) => `<button data-acao="abrir" data-id="${tela}">${ic}<span>${nome}</span></button>`;
  const deuses = ORDEM_PATROCINADORES.map((id) => PATROCINADORES[id]);
  return `<section class="tela t-titulo"><header>${logotipo()}<p>Suba a torre. Honre o pacto.</p></header>
    <button class="redondo t-mudo" data-acao="mudo" aria-label="Som">${save.config.mudo ? IC.mudo : IC.som}</button>
    <div class="t-base"><div class="t-numeros"><span>${IC.torre}<i>Recorde</i><b>${save.recordeAndar ? 'Andar ' + save.recordeAndar : 'Nenhum'}</b></span><span>${IC.essencia}<i>Essência</i><b data-essencia>${n(save.essencia)}</b></span></div>
    <div class="t-deuses">${deuses.map((d) => { const ok = deusLiberado(save, d), f = save.favor[d.id] || 0; return `<button class="t-deus${ok ? '' : ' selado'}" style="${cores(d)}" data-acao="favor" data-id="${d.id}" aria-label="${d.nome}: ${ok ? 'favor ' + f : 'selado. ' + condicao(d)}"><span class="t-emblema">${emblema(d.id)}</span><small>${ok ? IC.favor + f : IC.cadeado}</small></button>`; }).join('')}</div>
    <button class="botao grande" data-acao="jogar">Jogar</button>
    <nav class="t-menu">${ir('loja', IC.loja, 'Loja')}${ir('codex', IC.codex, 'Códex')}${ir('estatisticas', IC.feitos, 'Feitos')}${ir('config', IC.ajustes, 'Ajustes')}</nav></div></section>`;
}

export function pacto(save, sel, icones) {
  const todos = ORDEM_PATROCINADORES.map((id) => PATROCINADORES[id]);
  return `<section class="tela t-pacto"><div class="p-retratos"></div><div class="p-veu"></div>
    <button class="redondo p-voltar" data-acao="titulo" aria-label="Voltar ao título">${IC.voltar}</button>
    <div class="p-corpo"><div class="p-detalhe" aria-live="polite">${detalhePacto(save, sel, icones)}</div>
    <div class="p-deuses ${todos.length > 3 ? 'muitos' : ''}" role="group" aria-label="Deuses">${todos.map((d) => { const ok = deusLiberado(save, d); return `<button class="p-deus moldura${ok ? '' : ' selado'}" style="${cores(d)}" data-acao="selecionar" data-id="${d.id}" aria-pressed="${d.id === sel}"><span class="p-emblema">${emblema(d.id)}${ok ? '' : `<em>${IC.cadeado}</em>`}</span><strong>${d.nome}</strong><small>${ok ? d.estilo : 'Selado'}</small></button>`; }).join('')}</div>
    <button class="botao grande" data-acao="firmar"${deusLiberado(save, PATROCINADORES[sel]) ? '' : ' disabled'}>Firmar pacto</button></div></section>`;
}
export function detalhePacto(save, id, icones) {
  const d = PATROCINADORES[id], m = MAGIAS[d.magia], r = RUNAS[d.runa], ok = deusLiberado(save, d);
  const linha = (ic, rot, txt) => `<li>${ic}<p><b>${rot}</b> ${txt}</p></li>`;
  return `<div class="p-nome"><h2 style="color:${d.corClara}">${d.nome}</h2><p>${d.titulo}</p></div>${ok ? `<blockquote>${d.falas.pacto}</blockquote>` : ''}
    <div class="p-painel moldura" style="${cores(d)}"><ul>${ok ? linha(icones.magia(d.magia), m.nome + '.', m.desc) + linha(IC.olho, 'Passiva.', d.passiva) + linha(IC.missao, 'Missão.', d.missaoTexto)
    + linha(icones.runa(d.runa), `Runa ${r.nome}.`, runaLiberada(save, d.runa) ? `${r.desc} <em>Liberada</em>` : 'Cumpra a missão para liberar.') : linha(IC.cadeado, 'Selado.', condicao(d))}</ul></div>`;
}

const cartaoEscolha = (o, i, icones) => {
  const ic = o.tipo === 'magia' || o.tipo === 'aprimorar' ? icones.magia(o.id) : o.tipo === 'runa' ? icones.runa(o.id) : o.tipo.startsWith('cura') ? IC.cura : o.tipo === 'bencao' ? IC.chama : o.tipo === 'recusar' ? IC.voltar : IC.essencia;
  return `<button class="escolha moldura${/rara/i.test(o.tag) ? ' rara' : ''}" style="--cd:${o.cor};--i:${i}" data-acao="escolher" data-i="${i}"><span class="e-icone">${ic}</span><span class="e-texto"><small>${o.tag}</small><strong>${o.nome}</strong><span>${o.desc}</span></span></button>`;
};
export const nivel = (j, ops, icones) => `<section class="tela t-nivel veu"><header><small>Nível</small><h2>${j.nivel}</h2><p>Escolha uma dádiva</p></header><div class="escolhas">${ops.map((o, i) => cartaoEscolha(o, i, icones)).join('')}</div></section>`;

function deus(d, { rotulo, titulo: tit, fala, corpo = '', acoes, cls = '' }) {
  return `<section class="tela t-deus-fala ${cls}" style="${cores(d)}"><div class="d-retrato"><img src="${d.retrato}" alt="${d.nome}" style="object-position:${d.foco}"></div><div class="d-corpo"><div class="d-quem"><small>${rotulo}</small><h2>${tit}</h2></div><blockquote>${fala}</blockquote>${corpo}<div class="acoes">${acoes}</div></div></section>`;
}
export function missao(j) {
  const d = j.patrono.dados, r = RUNAS[d.runa], ja = runaLiberada(j.save, d.runa);
  return deus(d, { rotulo: 'Missão do patrono', titulo: d.nome, fala: d.falas.missao, corpo: `<div class="moldura caixa"><p class="d-missao">${IC.missao}<span>${d.missaoTexto}</span></p><p class="nota">Prêmio: ${ja ? 'favor e uma recompensa à escolha.' : `favor, runa ${r.nome} e uma recompensa à escolha.`}</p></div>`, acoes: '<button class="botao grande" data-acao="concluir">Aceitar missão</button>' });
}
export function recompensa(j, ops, icones) {
  const d = j.patrono.dados, r = RUNAS[j.runaLiberada];
  return deus(d, { cls: 'compacta', rotulo: 'Missão cumprida', titulo: d.nome, fala: d.falas.recompensa, corpo: `<div class="ganhos"><span>${IC.favor}+1 favor</span>${r ? `<span style="color:${r.cor}">${icones.runa(r.id)}Runa ${r.nome} liberada</span>` : ''}</div>`, acoes: `<div class="escolhas">${ops.map((o, i) => cartaoEscolha(o, i, icones)).join('')}</div>` });
}
// >>> NÍVEL 3: altar de pactos
export const altar = (ops, icones) => `<section class="tela t-nivel t-altar veu"><header><div class="a-altar" aria-hidden="true">${ALTAR}</div><small>Altar</small><h2>Um preço por um dom</h2><p>O pacto vale até o fim da run, salvo aviso.</p></header><div class="escolhas">${ops.map((o, i) => cartaoEscolha(o, i, icones)).join('')}</div></section>`;
const ALTAR = '<svg viewBox="0 0 120 104"><path d="M60 2L96 40 60 78 24 40Z" fill="#5B2EE5" opacity=".35"/><path d="M60 2L96 40 60 78 24 40ZM60 14L84 40 60 66 36 40Z" fill="none" stroke="#E8B84B" stroke-width="1.500"/><path d="M50 62c-10-8-7-19 0-25 1 5 4 5 4 5 0-9 3-14 8-19 1 9 11 15 10 27 0 6-3 9-7 12z" fill="#B79CFF"/><path d="M55 62c-4-5-1-10 4-16 4 5 7 11 3 16z" fill="#fff"/><path d="M34 62h52l-5 9H39z" fill="#E8B84B"/><path d="M42 71h36l7 22H35z" fill="#54469E"/><path d="M60 71h18l7 22H60z" fill="#33286E"/><path d="M26 93h68l5 9H21z" fill="#E8B84B"/><path d="M60 74l6 8-6 8-6-8z" fill="#2EC4B6"/></svg>';
// <<< NÍVEL 3
export function chefe(j, { reliquia = null } = {}) {
  const d = j.patrono.dados;
  return deus(d, { rotulo: `Andar ${j.andar.n} vencido`, titulo: 'A torre oferece saída', fala: d.falas.chefe, cls: reliquia ? 'compacta' : '', corpo: `${reliquia ? cartaoReliquia(reliquia) : ''}<div class="moldura caixa d-dois"><p><i>Leva agora</i><b>${IC.essencia}${n(j.essencia)}</b></p><p><i>Ganho se subir</i><b>${mult(j.multEssencia + BONUS_ESSENCIA_POR_CHEFE)}</b></p></div><p class="nota risco">Se cair depois daqui, a essência desta run se perde.</p>`,
    acoes: `<button class="botao sec" data-acao="sair">Sair da torre</button><button class="botao" data-acao="subir">Continuar subindo</button>` });
}
export const pausa = (j) => `<section class="tela t-pausa veu"><div class="moldura caixa"><small>Andar ${j.andar.n}</small><h2>Pausa</h2><p class="nota" data-aviso>Respire. A torre espera.</p></div><div class="acoes"><button class="botao sec" data-acao="sairTitulo">Voltar ao título</button><button class="botao sec" data-acao="reiniciar">Reiniciar run</button><button class="botao sec" data-acao="abrir" data-id="config">Configurações</button><button class="botao grande" data-acao="continuar">Continuar</button></div></section>`;

export function fim(d) {
  const p = PATROCINADORES[d.patrono], saiu = d.motivo === 'saida', r = RUNAS[d.runaLiberada];
  const cel = (ic, rot, v, cls = '') => `<div class="${cls}">${ic}<i>${rot}</i><b>${v}</b></div>`;
  return deus(p, { cls: 'compacta t-fim', rotulo: d.recorde ? 'Novo recorde' : saiu ? 'Você saiu com a luz' : 'A torre venceu', titulo: `Andar ${d.andar}`, fala: saiu ? p.falas.saida || 'O portão se fecha às suas costas. O que você juntou é seu.' : p.falas.morte,
    corpo: `<div class="moldura caixa grade">${cel(IC.tempo, 'Tempo', formatarTempo(d.tempo))}${cel(IC.caveira, 'Abates', n(d.abates))}${cel(IC.missao, 'Missão', d.missao ? 'Cumprida' : 'Incompleta')}${cel(IC.favor, 'Favor', d.favor ? '+' + d.favor : '0')}
      ${saiu ? cel(IC.essencia, 'Essência ganha', '+' + n(d.essenciaGanha + d.essenciaMissao), 'larga ganho') : cel(IC.essencia, 'Essência perdida', n(d.essenciaRun), 'larga perda') + (d.essenciaMissao ? cel(IC.essencia, 'Salva pela missão', '+' + n(d.essenciaMissao), 'larga ganho') : '')}
      ${r ? cel(IC.runas, 'Runa liberada', r.nome, 'larga ganho') : ''}</div>${d.reliquias?.length ? `<div class="r-fila"><small>Relíquias</small>${filaReliquias(d.reliquias)}</div>` : ''}<button class="botao sec f-comp" data-acao="compartilhar" aria-live="polite">Compartilhar resultado</button>`,
    acoes: '<button class="botao sec" data-acao="titulo">Título</button><button class="botao" data-acao="jogar">Nova run</button>' });
}
