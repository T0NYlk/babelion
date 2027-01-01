// HTML das telas fora da run: loja, códex, feitos e configurações. Funções puras, como telas.js.
import { PATROCINADORES, ORDEM_PATROCINADORES } from '../dados/patrocinadores.js';
import { MAGIAS } from '../dados/magias.js';
import { RUNAS } from '../dados/runas.js';
import { INIMIGOS, CHEFES, ELITE } from '../dados/inimigos.js';
import { MELHORIAS } from '../dados/loja.js';
import { CONQUISTAS } from '../dados/conquistas.js';
import { precoMelhoria, runaLiberada, PRECO_RUNA_TEMATICA } from '../progresso.js';
import { deusLiberado, condicao } from './telas.js';
import { CAL } from '../controles.js';
import { formatarTempo } from '../util.js';
import { IC, emblema } from './icones.js';
import { iconeReliquia } from './reliquias.js';

const n = (v) => Math.floor(v || 0).toLocaleString('pt-BR');
const lista = (o) => (Array.isArray(o) ? o : Object.values(o));
const cabeca = (titulo, extra = '') => `<header class="m-topo"><button class="redondo" data-acao="voltar" aria-label="Voltar">${IC.voltar}</button><h2>${titulo}</h2>${extra}</header>`;
const saldo = (save) => `<span class="m-saldo">${IC.essencia}<b>${n(save.essencia)}</b></span>`;
const preco = (v, pode, dados, rot) => `<button class="m-preco${pode ? '' : ' falta'}" ${dados} aria-label="${rot}, ${v} de essência${pode ? '' : ', essência insuficiente'}">${IC.essencia}<b>${n(v)}</b></button>`;
const abas = (itens, atual) => `<div class="m-abas" role="tablist">${itens.map(([id, nome]) => `<button role="tab" data-acao="aba" data-id="${id}" aria-selected="${id === atual}">${nome}</button>`).join('')}</div>`;

// --- Loja ------------------------------------------------------------------------
export function loja(save, icones) {
  const linha = (m) => {
    const nv = save.melhorias?.[m.id] || 0, p = precoMelhoria(save, m.id), marcas = Array.from({ length: m.max }, (_, i) => `<i class="${i < nv ? 'tem' : ''}"></i>`).join('');
    return `<li class="moldura"><div class="l-texto"><strong>${m.nome}</strong><div class="l-marcas" role="img" aria-label="Nível ${nv} de ${m.max}">${marcas}</div><p>${m.desc}</p><p class="l-efeito">${nv ? m.efeito(nv) : 'Ainda sem bônus'}${p === null ? '' : ` <span aria-hidden="true">→</span> <b>${m.efeito(nv + 1)}</b>`}</p></div>${p === null ? '<span class="m-cheio">Máximo</span>' : preco(p, save.essencia >= p, `data-acao="melhorar" data-id="${m.id}"`, `Melhorar ${m.nome}`)}</li>`;
  };
  const runas = ORDEM_PATROCINADORES.map((id) => PATROCINADORES[id]).filter((d) => RUNAS[d.runa] && deusLiberado(save, d)).map((d) => {
    const r = RUNAS[d.runa], tem = runaLiberada(save, r.id);
    return `<li class="moldura" style="--cd:${r.cor}"><span class="l-icone">${icones.runa(r.id)}</span><div class="l-texto"><strong>${r.nome}</strong><p>${r.desc}</p>${tem ? '' : `<p class="l-efeito">Ou cumpra a missão de ${d.nome}.</p>`}</div>${tem ? '<span class="m-cheio">Liberada</span>' : preco(PRECO_RUNA_TEMATICA, save.essencia >= PRECO_RUNA_TEMATICA, `data-acao="comprar" data-id="${d.id}"`, `Liberar runa ${r.nome}`)}</li>`;
  }).join('');
  return `<section class="tela t-meta">${cabeca('Loja', saldo(save))}<div class="m-rola"><h3>Dons permanentes</h3><ul class="m-lista">${lista(MELHORIAS).map(linha).join('')}</ul><h3>Runas dos deuses</h3><ul class="m-lista">${runas}</ul></div></section>`;
}

// --- Códex -------------------------------------------------------------------------
export const ABAS_CODEX = [['deuses', 'Deuses'], ['magias', 'Magias'], ['runas', 'Runas'], ['inimigos', 'Inimigos'], ['reliquias', 'Relíquias']];
export function itensCodex(save, aba, icones, reliquias) {
  const viu = (id) => !!save.vistos?.includes(id);
  if (aba === 'deuses') return ORDEM_PATROCINADORES.map((id) => { const d = PATROCINADORES[id], ok = deusLiberado(save, d); return { id, nome: d.nome, cor: d.corClara, visto: ok, arte: emblema(id), sub: `${d.titulo}. ${d.origem}.`, desc: `${d.passiva} Missão: ${d.missaoTexto}`, falta: condicao(d) }; });
  if (aba === 'magias') return lista(MAGIAS).map((m) => ({ id: m.id, nome: m.nome, cor: m.cor, visto: viu(m.id), arte: icones.magia(m.id), sub: m.inicial ? `Magia de ${PATROCINADORES[m.inicial]?.nome ?? 'um deus'}` : 'Magia comum', desc: m.desc, falta: 'Aprenda esta magia numa run.' }));
  if (aba === 'runas') return lista(RUNAS).map((r) => ({ id: r.id, nome: r.nome, cor: r.cor, visto: viu(r.id), arte: icones.runa(r.id), sub: `${r.raridade === 'rara' ? 'Rara' : 'Comum'}${r.evento ? ', runa de evento' : ''}${r.tematica ? `, de ${PATROCINADORES[r.tematica]?.nome ?? 'um deus'}` : ''}`, desc: r.desc, falta: 'Encontre esta runa numa run.' }));
  if (aba === 'inimigos') return [...lista(INIMIGOS), ...lista(CHEFES)].map((e) => ({ id: e.id, nome: e.nome, cor: '#CFC4EE', visto: viu(e.id), bicho: true, sub: CHEFES[e.id] ? 'Chefe' : `Vida ${e.vida}, dano ${e.dano}`, desc: e.desc + (CHEFES[e.id] ? '' : ` ${ELITE.nome}: versão maior, com aura dourada.`), falta: 'Encontre esta criatura na torre.' }));
  return lista(reliquias || {}).map((r) => ({ id: r.id, nome: r.nome, cor: r.cor, visto: viu(r.id), arte: iconeReliquia(r.id), sub: 'Relíquia', desc: r.desc, falta: 'Chefes e eventos guardam relíquias.' }));
}
export function codex(save, aba, sel, icones, reliquias) {
  const itens = itensCodex(save, aba, icones, reliquias), at = itens.find((i) => i.id === sel) || itens.find((i) => i.visto) || itens[0], vistos = itens.filter((i) => i.visto).length;
  const lam = (i) => `<button class="c-item moldura${i.visto ? '' : ' oculto'}" style="--cd:${i.cor}" data-acao="verbete" data-id="${i.id}" aria-pressed="${i === at}"><span class="c-arte">${i.bicho ? `<canvas width="112" height="112" data-bicho="${i.id}" data-oculto="${i.visto ? '' : 1}"></canvas>` : i.arte}</span><strong>${i.visto ? i.nome : '???'}</strong></button>`;
  const det = at ? `<div class="moldura caixa c-detalhe" style="--cd:${at.cor}" aria-live="polite"><small>${at.visto ? at.sub : 'Não visto'}</small><strong>${at.visto ? at.nome : '???'}</strong><p>${at.visto ? at.desc : at.falta}</p></div>` : '';
  return `<section class="tela t-meta t-codex">${cabeca('Códex', `<span class="m-saldo"><b>${vistos}/${itens.length}</b></span>`)}${abas(ABAS_CODEX.filter(([id]) => id !== 'reliquias' || reliquias), aba)}<div class="m-rola"><div class="c-grade">${itens.map(lam).join('')}</div></div>${det}</section>`;
}

// --- Feitos e números ------------------------------------------------------------------
export function estatisticas(save, aba) {
  const C = lista(CONQUISTAS), tem = (c) => !!save.conquistas?.includes(c.id), e = save.estat || {}, ganhas = C.filter(tem).length;
  const lin = (c) => `<li class="moldura${tem(c) ? ' ganha' : ' falta'}"><span class="l-icone">${tem(c) ? IC.feitos : IC.cadeado}</span><div class="l-texto"><strong>${c.nome}</strong><p>${c.desc}</p></div>${tem(c) ? `<span class="f-ok" role="img" aria-label="Conquistado">${IC.certo}</span>` : ''}</li>`;
  const num = (ic, r, v) => `<li>${ic}<span>${r}</span><b>${v}</b></li>`;
  const corpo = aba === 'numeros' ? `<ul class="f-numeros">${num(IC.torre, 'Andar mais alto', save.recordeAndar || 'Nenhum')}${num(IC.runas, 'Runs', n(e.runs))}${num(IC.caveira, 'Quedas', n(e.mortes))}${num(IC.voltar, 'Saídas com a essência', n(e.saidas))}${num(IC.missao, 'Abates', n(e.abates))}${num(IC.feitos, 'Chefes derrotados', n(e.chefes))}${num(IC.tempo, 'Tempo na torre', e.tempo >= 3600 ? `${Math.floor(e.tempo / 3600)} h ${Math.floor(e.tempo % 3600 / 60)} min` : formatarTempo(e.tempo || 0))}</ul>
    <h3>Missões cumpridas</h3><ul class="f-numeros">${ORDEM_PATROCINADORES.map((id) => PATROCINADORES[id]).filter((d) => deusLiberado(save, d)).map((d) => `<li style="color:${d.corClara}">${emblema(d.id)}<span>${d.nome}</span><b>${n(e.missoes?.[d.id])}</b></li>`).join('')}</ul>`
    : `<ul class="m-lista">${[...C.filter(tem), ...C.filter((c) => !tem(c))].map(lin).join('')}</ul>`;
  return `<section class="tela t-meta">${cabeca('Feitos', `<span class="m-saldo"><b>${ganhas}/${C.length}</b></span>`)}${abas([['feitos', 'Conquistas'], ['numeros', 'Números']], aba)}<div class="m-rola">${corpo}</div></section>`;
}

// --- Configurações -------------------------------------------------------------------------
export function config(save, naRun) {
  const c = save.config, pct = (v) => Math.round(v * 100) + '%';
  const barra = (k, nome, min, max, passo) => `<label class="g-barra"><span>${nome}<output data-val="${k}">${pct(c[k])}</output></span><input type="range" data-config="${k}" min="${min}" max="${max}" step="${passo}" value="${c[k]}" style="--p:${(c[k] - min) / (max - min) * 100}%"></label>`;
  const chave = (k, nome, desc = '') => `<button class="g-chave" role="switch" aria-checked="${!!c[k]}" data-acao="chave" data-id="${k}"><span>${nome}${desc ? `<small>${desc}</small>` : ''}</span><i aria-hidden="true"></i></button>`;
  return `<section class="tela t-meta t-config">${cabeca('Configurações')}<div class="m-rola">
    <h3>Som</h3>${barra('volume', 'Volume', 0, 1, 0.05)}${chave('mudo', 'Sem som')}${chave('vibracao', 'Vibração', 'Ao tomar dano, se o aparelho permitir.')}
    <h3>Controle</h3>${barra('joystick', 'Tamanho do joystick', 0.8, 1.4, 0.05)}<div class="g-previa" aria-hidden="true"><div class="g-joy" style="--r:${CAL.RAIO_JOYSTICK * c.joystick}px"><i></i></div></div>
    <h3>Imagem</h3>${barra('tremor', 'Tremor de tela', 0, 1, 0.1)}${chave('efeitosReduzidos', 'Reduzir flashes e partículas')}${chave('daltonico', 'Avisos para daltônicos', 'Azul e amarelo, com listras e sinal de alerta.')}<div class="g-previa"><canvas class="g-aviso" width="520" height="150" role="img" aria-label="Exemplo de aviso de ataque"></canvas></div>
    <h3>Progresso salvo</h3><div class="g-save"><div class="acoes"><button class="botao sec" data-acao="exportar">Exportar</button>${naRun ? '' : '<button class="botao sec" data-acao="importar">Importar</button>'}</div>${naRun ? '<p class="nota">Para importar, volte ao título.</p>' : ''}<div data-save></div></div></div></section>`;
}
export const caixaExportar = () => '<label class="nota" for="txt-save">Guarde este texto para recuperar seu progresso.</label><textarea id="txt-save" readonly rows="4"></textarea><button class="botao" data-acao="copiar">Copiar</button><p class="g-aviso-save" role="status"></p>';
export const caixaImportar = () => '<label class="nota" for="txt-save">Cole aqui o texto exportado.</label><textarea id="txt-save" rows="4" autocapitalize="off" autocomplete="off" spellcheck="false"></textarea><button class="botao" data-acao="confirmarImportar">Conferir</button><p class="g-aviso-save" role="status"></p>';
export const resumoImportar = (s) => `Progresso encontrado: ${s.recordeAndar ? 'andar ' + s.recordeAndar : 'sem recorde'}, ${n(s.essencia)} de essência. O progresso atual será substituído.`;
