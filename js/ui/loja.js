// Loja: quatro seções num pager de dentro (Dons, Runas, Magias, Aparência), sob um cabeçalho que encolhe ao rolar e mantém o saldo à vista.
// Runa de deus nunca aparece aqui: ela vem do favor. Nenhuma regra de preço mora neste arquivo: tudo vem de js/progresso.js.
import { MELHORIAS } from '../dados/loja.js';
import { COSMETICOS, TIPOS_COSMETICO } from '../dados/cosmeticos.js';
import { MAGIAS } from '../dados/magias.js';
import { RUNAS } from '../dados/runas.js';
import { SINERGIAS } from '../dados/sinergias.js';
import { PATROCINADORES } from '../dados/patrocinadores.js';
import { AREAS } from '../dados/areas.js';
import { ARQUETIPOS } from '../dados/codex.js';
import { nivelMelhoria, precoMelhoria, niveisMelhoria, custoRestante, travaMelhoria, resumoLoja, aVenda, runaLiberada, runasDaLoja, magiaLiberada, magiasDaLoja } from '../progresso.js';
import { descrever } from '../runas.js';
import { aberto } from '../desbloqueios.js';
import { IC, iconeRuna, iconeMagia } from './icones.js';
import { n, abas, paginas } from './pecas.js';

if (globalThis.document && !document.querySelector('link[href*="loja.css"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('../../css/loja.css', import.meta.url).href; document.head.append(l); }

const SECOES = ['Dons', 'Runas', 'Magias', 'Aparência'], SECAO_DE = { melhorar: 0, comprar: 1, comprarMagia: 2, comprarCosm: 3 };
const CURTO = { skin: 'Trajes', rastro: 'Rastros', aura: 'Auras', moldura: 'Molduras', tema: 'Torre', titulo: 'Títulos' }, UM = { skin: 'Traje', rastro: 'Rastro', aura: 'Aura', moldura: 'Moldura do códex', tema: 'Tema da torre', titulo: 'Título' };
const ROSTO = { vida: [IC.cura, '#F0605A'], dash: [IC.flick, '#3FD6C6'], essencia: [IC.essencia, '#F2C14E'], reroll: [IC.reiniciar, '#A98BFF'] };
const NO_CACADOR = ['skin', 'rastro', 'aura'];

// A casca refaz a página inteira a cada compra. O que precisa sobreviver a isso fica aqui: o tipo aberto na Aparência, o foco e o que já era do jogador.
let S = null, tipo = 'skin', foco = null, antes = { save: null, tem: new Set() }, novos = new Set();
const posse = (s) => new Set([...Object.keys(MELHORIAS).flatMap((id) => Array.from({ length: nivelMelhoria(s, id) }, (_, i) => id + (i + 1))), ...s.runasLiberadas, ...s.magiasLiberadas, ...s.cosmeticos]);

// Botão de compra: o preço sempre à vista; sem saldo, diz quanto falta.
const compra = (v, acao, id, rot, verbo = 'Comprar') => {
  const falta = v - Math.floor(S.essencia);
  return `<button class="lj-compra${falta > 0 ? ' falta' : ''}" data-acao="${acao}" data-id="${id}" aria-label="${rot}, ${n(v)} de essência${falta > 0 ? `, faltam ${n(falta)}` : ''}"><span>${falta > 0 ? `Faltam ${n(falta)}` : verbo}</span><b>${IC.essencia}${n(v)}</b></button>`;
};
const feito = (t) => `<span class="lj-feito">${IC.certo}${t}</span>`;

// --- Topo ---------------------------------------------------------------------------
// A torre se acende de baixo para cima conforme a loja vai sendo comprada.
const PEDRA = 'M32 3l4 9h-8zM25 13h14l1.500 12h-17zM21 27h22l2 13h-26zM17 42h30l2 14H15zM12 58h40l2.500 15h-45zM6 75h52v8H6z', JANELA = 'M30 17h4v5h-4zM26 31h4v6h-4zM34 31h4v6h-4zM23 46h4v7h-4zM30 46h4v7h-4zM37 46h4v7h-4zM20 63h4v7h-4zM28 61h8v12h-8zM40 63h4v7h-4z';
const torre = (pct) => { const y = 83 - pct * 0.8; return `<svg class="lj-torre" viewBox="0 0 64 86" aria-hidden="true"><defs><clipPath id="lj-luz"><rect x="0" y="${y.toFixed(1)}" width="64" height="86"/></clipPath><clipPath id="lj-lado"><path d="${PEDRA}"/></clipPath></defs><path d="${PEDRA}" fill="#2C2470"/><path d="${JANELA}" fill="#120C33"/><g clip-path="url(#lj-luz)"><path d="${PEDRA}" fill="#E8B84B"/><path d="M38 3h26v80H38z" fill="#B5651F" clip-path="url(#lj-lado)"/><path d="${JANELA}" fill="#4A1F8F"/></g><path d="${PEDRA}" fill="none" stroke="#E8B84B" stroke-width="1.200"/></svg>`; };
const comTipo = (c) => (/^(Rastro|Moldura|Torre)/.test(c.nome) ? c.nome : `${UM[c.tipo].split(' ')[0]} ${c.nome}`); // "Eclipse" sozinho não diz que é uma aura
// O objetivo é a compra mais barata que ainda não cabe. Se tudo cabe, a mais cara delas; se só restou o que está trancado, o feito que falta.
function proxima() {
  const L = aVenda(S), livres = L.filter((x) => !x.trava), cabem = livres.filter((x) => x.preco <= S.essencia), alvo = livres.find((x) => x.preco > S.essencia) || cabem.at(-1) || L[0];
  if (!alvo) return `<p class="lj-prox tudo">${IC.coroa}<span><strong>A torre inteira é sua</strong><small>Loja completa</small></span></p>`;
  const falta = alvo.preco - Math.floor(S.essencia), trava = alvo.trava, p = trava ? trava.prog / trava.alvo : S.essencia / alvo.preco, cabe = falta <= 0 && !trava, mais = falta > 0 && cabem.length;
  const dir = trava ? `${trava.texto} (${trava.prog}/${trava.alvo})` : falta > 0 ? `faltam ${n(falta)}${mais ? ` · ${cabem.length} ${cabem.length === 1 ? 'outra já cabe' : 'outras já cabem'}` : ''}` : 'já cabe no seu saldo';
  return `<button class="lj-prox${cabe ? ' cabe' : ''}" data-leva="${alvo.grupo}" data-id="${alvo.id}"><span><small>Próxima compra</small><strong>${alvo.grupo === 'comprarCosm' ? comTipo(COSMETICOS[alvo.id]) : alvo.nome}</strong><small>${dir}</small></span><b>${trava ? IC.cadeado : IC.essencia}${n(alvo.preco)}</b>${cabe ? '' : `<i><u style="transform:scaleX(${Math.min(1, p).toFixed(3)})"></u></i>`}</button>`;
}
// O cabeçalho flutua sobre as páginas e só anda por transform: a altura da lista nunca muda, então encolher não mexe na rolagem.
function topo() {
  const r = resumoLoja(S);
  return `<header class="lj-cab"><div class="lj-linha">${torre(r.pct)}<h2>Loja</h2><span class="m-saldo" role="img" aria-label="${n(S.essencia)} de essência">${IC.essencia}<b data-essencia>${n(S.essencia)}</b></span></div><p class="lj-pct"><span><b>${r.pct}%</b> da loja é sua</span><span>${r.falta ? `faltam ${n(r.falta)}` : 'nada mais a comprar'}</span></p>${abas(SECOES, 'Seções da loja')}</header>`;
}

// --- Dons: a escada -------------------------------------------------------------------
function dom(m) {
  const nv = nivelMelhoria(S, m.id), p = precoMelhoria(S, m.id), L = niveisMelhoria(S, m.id), trava = travaMelhoria(S, m.id), resta = custoRestante(S, m.id), [ic, cor] = ROSTO[m.id] || [IC.favor, '#A98BFF'], marco = m.marco && S.estat.chefes < m.marco.chefes ? m.marco.nivel : Infinity;
  const atual = nv ? m.efeito(nv) : 'Ainda sem bônus', prox = L[nv], q = m.comuns;
  const estado = (l) => `${l.tem ? ' tem' : l.nivel === nv + 1 ? ' prox' : ''}${!l.tem && l.nivel > marco ? ' tranca' : ''}${novos.has(m.id + l.nivel) ? ' novo' : ''}`, diz = (l) => (l.tem ? 'comprado' : l.nivel > marco ? 'trancado' : l.nivel === nv + 1 ? 'próximo' : 'à frente');
  const degrau = (l, i) => `<li class="lj-degrau${estado(l)}" style="--i:${q - 1 - i}" aria-label="Nível ${l.nivel}: ${l.efeito}, ${n(l.preco)} de essência, ${diz(l)}"><b>${n(l.preco)}</b></li>`;
  const placa = (l) => `<li class="lj-placa${estado(l)}"><span class="lj-gema" aria-hidden="true">${l.tem ? IC.certo : l.nivel > marco ? IC.cadeado : l.nivel}</span><div><strong>${l.nome}</strong><p>${l.efeito}</p></div><b aria-label="${n(l.preco)} de essência, ${diz(l)}">${n(l.preco)}</b></li>`;
  const acao = p === null ? `<p class="lj-cheia">${IC.coroa}Escada completa</p>` : trava
    ? `<div class="lj-trava">${IC.cadeado}<div><strong>${trava.texto} para subir</strong><span><i style="transform:scaleX(${Math.min(1, trava.prog / trava.alvo)})"></i></span></div><b>${trava.prog}/${trava.alvo}</b></div>`
    : compra(p, 'melhorar', m.id, `Comprar ${m.nome}, nível ${nv + 1}`, `Subir ao nível ${nv + 1}`);
  return `<li class="lj-dom" id="lj-melhorar-${m.id}" style="--cd:${cor}"><header><span class="lj-selo">${ic}</span><div><h3>${m.nome}</h3><p>${m.desc}</p></div><em>${nv}<i>/${m.max}</i></em></header>
    <div class="lj-agora"><p><small>Agora</small>${atual}${nv > m.comuns ? L.slice(m.comuns, nv).map((l) => ` · ${l.nome}`).join('') : ''}</p>${prox ? `<p class="vem"><small>Nível ${nv + 1}</small>${prox.especial ? `<b>${prox.nome}</b>` : prox.efeito}</p>` : ''}</div>
    ${acao}<ol class="lj-escada" style="--n:${q}" aria-label="Degraus">${L.filter((l) => !l.especial).map(degrau).join('')}</ol><ol class="lj-placas" aria-label="Níveis que mudam o jogo">${L.filter((l) => l.especial).map(placa).join('')}</ol>
    <p class="lj-resta">${resta ? `Falta para completar <b>${IC.essencia}${n(resta)}</b>` : 'Nada mais a pagar neste dom.'}</p></li>`;
}

// --- Runas e magias ---------------------------------------------------------------------
const RARIDADE = { comum: 'Comum', rara: 'Rara', epica: 'Épica' };
// Com sinergia conhecida, mostra a dupla; sem ela, a frase real da montagem com a runa no Dardo.
const dica = (r) => { const x = SINERGIAS.find((s) => s.runas.includes(r.id)), par = x && RUNAS[x.runas.find((k) => k !== r.id)]; return par ? `<p class="lj-exemplo"><b>Com ${par.nome}, ${x.nome}:</b> ${x.desc}</p>` : `<p class="lj-exemplo"><b>No ${MAGIAS.dardo.nome}:</b> ${descrever(MAGIAS.dardo, [r.id])}</p>`; };
const runa = (r) => { const tem = runaLiberada(S, r.id); return `<li class="lj-obra${tem ? ' tem' : ''}${novos.has(r.id) ? ' novo' : ''}" id="lj-comprar-${r.id}" style="--cd:${r.cor}"><span class="lj-vitral">${iconeRuna(r.id)}</span><div class="lj-diz"><small class="r-${r.raridade}">${RARIDADE[r.raridade] || 'Runa'}</small><h3>${r.nome}</h3><p>${r.desc}</p>${dica(r)}</div>${tem ? feito('Já no sorteio') : compra(r.preco, 'comprar', r.id, `Comprar runa ${r.nome}`)}</li>`; };
const seg = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
const magia = (m) => {
  const tem = magiaLiberada(S, m.id), A = ARQUETIPOS[m.arq], b = m.base || {}, ficha = [A && ['Tipo', A.nome], b.dano && ['Dano', n(b.dano)], m.continua ? ['Ritmo', 'Sempre ativa'] : b.intervalo && ['Ritmo', `a cada ${seg(b.intervalo)} s`]].filter(Boolean);
  return `<li class="lj-obra${tem ? ' tem' : ''}${novos.has(m.id) ? ' novo' : ''}" id="lj-comprarMagia-${m.id}" style="--cd:${m.cor}"><span class="lj-vitral">${iconeMagia(m.id)}</span><div class="lj-diz"><h3>${m.nome}</h3><p>${m.desc}</p></div><dl>${ficha.map(([a, v]) => `<div><dt>${a}</dt><dd>${v}</dd></div>`).join('')}</dl>${tem ? feito('Já no sorteio') : compra(m.preco, 'comprarMagia', m.id, `Comprar magia ${m.nome}`)}</li>`;
};
const lista = (html, vazio) => (html ? `<ul class="lj-obras">${html}</ul>` : `<p class="lj-vazia">${IC.torre}${vazio}</p>`);

// --- Aparência -----------------------------------------------------------------------------
const doTipo = (t) => Object.values(COSMETICOS).filter((c) => c.tipo === t && (aberto('cosmeticos', c.id) || S.cosmeticos.includes(c.id)));
const origem = (c) => (c.deus ? PATROCINADORES[c.deus]?.nome : c.area ? AREAS[c.area]?.nome : '') || '';
function item(c) {
  const meu = S.cosmeticos.includes(c.id), usa = S.equipado[c.tipo] === c.id, sub = origem(c), est = usa ? `${IC.certo}Em uso` : meu ? 'É seu' : `${IC.essencia}${n(c.preco)}`;
  return `<li><button class="lj-item t-${c.tipo}${usa ? ' usa' : meu ? ' meu' : c.preco > S.essencia ? ' falta' : ''}" data-ver="${c.id}" style="--cd:${c.cor}" aria-label="Ver ${c.nome}, ${usa ? 'em uso' : meu ? 'já é seu' : `${n(c.preco)} de essência`}">${c.tipo === 'titulo' ? '' : `<canvas data-cosm="${c.id}" aria-hidden="true"></canvas>`}<strong>${c.nome}</strong>${sub ? `<small>${sub}</small>` : ''}<b>${est}</b></button></li>`;
}
function aparencia() {
  const conta = (t) => { const L = doTipo(t); return `${L.filter((c) => S.cosmeticos.includes(c.id)).length}/${L.length}`; };
  return `<div class="lj-tipos" role="group" aria-label="Tipos de aparência">${Object.keys(TIPOS_COSMETICO).map((t) => `<button data-tipo="${t}" aria-pressed="${t === tipo}" aria-label="${TIPOS_COSMETICO[t]}, ${conta(t).replace('/', ' de ')}">${CURTO[t]}<small>${conta(t)}</small></button>`).join('')}</div><p class="lj-nota">Só enfeite: não muda a força. Toque para ver de perto antes de comprar.</p><ul class="lj-grade g-${tipo}">${doTipo(tipo).map(item).join('')}</ul>`;
}
// A prévia grande cobre a página da loja. Rastro, aura e traje aparecem no caçador junto com o que já está em uso.
function vista(id) {
  const c = COSMETICOS[id], L = doTipo(c.tipo), meu = S.cosmeticos.includes(id), usa = S.equipado[c.tipo] === id, andar = S.recordeAndar || 1;
  const junto = NO_CACADOR.includes(c.tipo) ? NO_CACADOR.filter((t) => t !== c.tipo && COSMETICOS[S.equipado[t]]).map((t) => COSMETICOS[S.equipado[t]].nome) : [];
  const palco = c.tipo === 'titulo' ? `<div class="lj-letreiro"><div><small>No Início</small><p>Recorde</p><b>Andar ${andar}</b><strong>${c.nome}</strong></div><div><small>No resumo da run</small><p>A torre venceu</p><b class="g">Andar ${andar}</b><strong>${c.nome}</strong></div></div>` : `<canvas data-palco="${id}" role="img" aria-label="Prévia de ${c.nome}"></canvas>${''}`;
  return `<section class="lj-vista" role="dialog" aria-label="Prévia: ${c.nome}" data-sem-deslize style="--cd:${c.cor}"><header><button class="redondo" data-fecha aria-label="Fechar prévia">${IC.voltar}</button><p>${UM[c.tipo]}<small>${L.indexOf(c) + 1} de ${L.length}</small></p><span class="m-saldo" role="img" aria-label="${n(S.essencia)} de essência">${IC.essencia}<b>${n(S.essencia)}</b></span></header>
    <div class="lj-palco p-${c.tipo}${c.tipo === 'titulo' ? ' letra' : NO_CACADOR.includes(c.tipo) ? ' cena' : ''}">${palco}</div>
    <div class="lj-sobre"><button class="redondo" data-anda="-1" aria-label="Anterior">${IC.voltar}</button><div aria-live="polite"><h3>${c.nome}</h3>${origem(c) ? `<small>${c.deus ? 'Traje de ' : ''}${origem(c)}</small>` : ''}</div><button class="redondo vira" data-anda="1" aria-label="Próximo">${IC.voltar}</button></div>
    <p class="lj-desc">${c.desc}${junto.length ? ` <span>Com ${junto.join(' e ')}, que você está usando.</span>` : ''}</p>
    <div class="lj-acoes">${meu ? `<button class="lj-usar" data-acao="equipar" data-id="${id}" aria-pressed="${usa}">${usa ? `${IC.certo}Em uso · Tirar` : 'Usar'}</button>` : compra(c.preco, 'comprarCosm', id, `Comprar ${c.nome}`, 'Comprar e usar')}</div></section>`;
}

export function loja(save) {
  S = save; const tem = posse(save); novos = new Set(antes.save === save ? [...tem].filter((k) => !antes.tem.has(k)) : []); antes = { save, tem };
  const a = globalThis.document?.activeElement; foco = a?.closest?.('.cs-loja') && a.dataset.acao ? { acao: a.dataset.acao, id: a.dataset.id } : null;
  const so = (r) => `<div class="m-rola">${r}</div>`, runas = runasDaLoja(), magias = magiasDaLoja();
  return `<div class="pager lj-pager" data-pager data-sub>${topo()}${paginas([
    so(`${proxima()}<ul class="lj-dons">${Object.values(MELHORIAS).map(dom).join('')}</ul>`),
    so(`<p class="lj-nota">Depois de comprada, a runa entra no sorteio de todas as runs. Runas de deuses só vêm do favor.</p>${lista(runas.map(runa).join(''), 'Nenhuma runa à venda agora.')}`),
    so(`<p class="lj-nota">Depois de comprada, a magia entra no sorteio de todas as runs. Magias de deuses só vêm do favor.</p>${lista(magias.map(magia).join(''), 'Nenhuma magia à venda agora.')}`),
    so(`<div data-aparencia>${aparencia()}</div>`),
  ])}</div>`;
}

// --- Prévias e toques ------------------------------------------------------------------------
// O desenho é de js/arte/cosmeticos.js. Só anima o que está à vista; sem nada à vista, o laço para.
let arte; const pedir = () => (arte ||= import('../arte/cosmeticos.js').catch(() => ({})));
const quieto = (c) => (c.dataset.palco ? 1.44 : 0.62); // instante mostrado com movimento reduzido: o dash acabou de deixar o rastro
export function ligarPrevias(raiz, { deus = 'anansi', reduzido = false } = {}) {
  let vivo = true, t0 = 0, q = 0, ult = 0, vez = 0, A = null, palco = null; const d = Math.min(2, globalThis.devicePixelRatio || 1), vistos = new Set(), toque = () => globalThis.app?.som?.tocar('toque');
  raiz.classList.toggle('lj-quieta', reduzido);
  const losango = (c) => { const g = c.getContext('2d'), m = c.width / 2; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.fillStyle = COSMETICOS[c.dataset.cosm || c.dataset.palco].cor; g.beginPath(); g.moveTo(m, m * 0.5); g.lineTo(m * 1.35, m); g.lineTo(m, m * 1.5); g.lineTo(m * 0.65, m); g.fill(); };
  const medir = (c) => { const w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d); if (w && h && (c.width !== w || c.height !== h)) { c.width = w; c.height = h; } };
  const pintar = (c, t) => {
    if (c.falhou) return; const id = c.dataset.palco || c.dataset.cosm, co = COSMETICOS[id];
    try {
      if (c.dataset.palco && NO_CACADOR.includes(co.tipo) && A.previaCacador) { const e = S.equipado; c.traje ||= { skin: e.skin, rastro: e.rastro, aura: e.aura, deus, [co.tipo]: id }; A.previaCacador(c, c.traje, t); } else A.previaCosmetico(c, id, t, deus);
    } catch { c.falhou = true; losango(c); } // um desenho que falta não derruba os outros
  };
  const quadro = (t) => {
    q = 0; if (!vivo || !A) return;
    if (t - ult >= 30) { ult = t; vez ^= 1; let i = 0; if (palco) { if (vistos.has(palco)) pintar(palco, Math.max(0, t - t0) / 1000); } else for (const c of vistos) if ((i++ & 1) === vez) pintar(c, t / 1000); } // miniaturas se alternam: metade por quadro
    if (vistos.size) q = requestAnimationFrame(quadro);
  };
  const acordar = () => { if (!A || !vivo) return; if (reduzido) for (const c of vistos) pintar(c, quieto(c)); else if (vistos.size && !q) q = requestAnimationFrame(quadro); };
  const olho = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { medir(e.target); vistos.add(e.target); if (A) pintar(e.target, reduzido ? quieto(e.target) : e.target === palco ? 0 : performance.now() / 1000); } else vistos.delete(e.target); acordar(); });
  const ligar = (em) => em.querySelectorAll('canvas[data-cosm],canvas[data-palco]').forEach((c) => olho.observe(c));
  const largar = (em) => em.querySelectorAll('canvas').forEach((c) => { olho.unobserve(c); vistos.delete(c); });
  const tamanho = new ResizeObserver(() => { if (palco) { medir(palco); pintar(palco, reduzido ? quieto(palco) : Math.max(0, performance.now() - t0) / 1000); } });

  // Cabeçalho: acompanha a rolagem da seção aberta até sobrar a barra baixa. As seções perto do topo andam juntas, para trocar de aba sem salto.
  const cab = raiz.querySelector('.lj-cab'), rolas = [...raiz.querySelectorAll('.lj-pager .m-rola')], sub = () => raiz.querySelector('[data-sub]').pager?.indice || 0; let curso = 0, em = -1;
  const encolher = () => { const k = sub(), y = Math.max(0, rolas[k].scrollTop), s = Math.min(curso, y); if (k !== em) { cab.classList.toggle('troca', em >= 0); em = k; } else cab.classList.remove('troca'); cab.style.setProperty('--s', s + 'px'); cab.style.setProperty('--p', curso ? (s / curso).toFixed(3) : 0); cab.classList.toggle('baixo', y > curso + 2); return s; };
  const rolou = (e) => { if (e.target !== rolas[sub()]) return; const s = encolher(); for (const r of rolas) if (r !== e.target && r.scrollTop < curso && r.scrollTop !== s) r.scrollTop = s; };
  const medirCab = () => { curso = cab.querySelector('.lj-pct').offsetHeight; encolher(); }, olhoCab = new ResizeObserver(medirCab); olhoCab.observe(cab); medirCab();
  const virou = new MutationObserver(encolher); rolas.forEach((r) => { r.addEventListener('scroll', rolou, { passive: true }); virou.observe(r.parentElement, { attributes: true, attributeFilter: ['inert'] }); });

  const fechar = (volta = true) => {
    const v = raiz.querySelector('.lj-vista'), id = raiz.dataset.vista; delete raiz.dataset.vista; if (!v) return; largar(v); tamanho.disconnect(); palco = null; v.remove(); for (const e of raiz.children) e.inert = false;
    if (volta) raiz.querySelector(`[data-ver="${id}"]`)?.focus({ preventScroll: true }); acordar();
  };
  // entra = acabou de abrir (com animação e foco no voltar); ao refazer depois da compra, aparece já no lugar.
  const abrir = (id, entra = true, alvo = '[data-fecha]') => {
    const velha = raiz.querySelector('.lj-vista'); if (velha) { largar(velha); tamanho.disconnect(); velha.remove(); }
    raiz.dataset.vista = id; for (const e of raiz.children) e.inert = true; raiz.insertAdjacentHTML('beforeend', vista(id)); const v = raiz.lastElementChild; v.classList.toggle('entra', entra); palco = v.querySelector('[data-palco]'); t0 = performance.now(); // a cena começa do início: o dash vem logo
    if (palco) { ligar(v); tamanho.observe(palco); } if (alvo) v.querySelector(alvo)?.focus({ preventScroll: true });
  };
  const trocarTipo = (t) => { tipo = t; const cx = raiz.querySelector('[data-aparencia]'); largar(cx); cx.innerHTML = aparencia(); const ro = cx.closest('.m-rola'); ro.scrollTop = Math.min(ro.scrollTop, curso); ligar(cx); };
  const levar = (b) => { // o objetivo do topo leva até o item
    const { leva, id } = b.dataset; raiz.querySelector('[data-sub]').pager?.ir(SECAO_DE[leva]);
    if (leva === 'comprarCosm') { trocarTipo(COSMETICOS[id].tipo); abrir(id); return; }
    const e = raiz.querySelector(`#lj-${leva}-${id}`), r = e?.closest('.m-rola'); if (!r) return; r.scrollTo({ top: e.offsetTop - r.offsetTop - (cab.offsetHeight - curso) - 12, behavior: reduzido ? 'instant' : 'smooth' }); e.classList.remove('chama'); void e.offsetWidth; e.classList.add('chama');
  };
  const clique = (e) => {
    const b = e.target.closest('[data-ver],[data-tipo],[data-leva],[data-fecha],[data-anda]'); if (!b) return; toque(); const o = b.dataset;
    if (o.ver) abrir(o.ver); else if (o.tipo) { trocarTipo(o.tipo); raiz.querySelector(`[data-tipo="${o.tipo}"]`).focus({ preventScroll: true }); } else if (o.leva) levar(b); else if (o.anda) { const c = COSMETICOS[raiz.dataset.vista], L = doTipo(c.tipo); abrir(L[(L.indexOf(c) + +o.anda + L.length) % L.length].id, false, `[data-anda="${o.anda}"]`); } else fechar();
  };
  const tecla = (e) => { if (!raiz.dataset.vista) return; if (e.key === 'Escape') { e.stopPropagation(); fechar(); } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.stopPropagation(); e.preventDefault(); raiz.querySelector(`[data-anda="${e.key === 'ArrowLeft' ? -1 : 1}"]`).click(); } };
  raiz.addEventListener('click', clique); raiz.addEventListener('keydown', tecla);
  const saiu = new MutationObserver(() => { if (raiz.inert) fechar(false); }); saiu.observe(raiz, { attributes: true, attributeFilter: ['inert'] }); // foi para outra página do menu: a prévia não espera aberta

  ligar(raiz); if (raiz.dataset.vista) abrir(raiz.dataset.vista, false, foco && '.lj-acoes button'); else if (foco) raiz.querySelector(`[data-acao="${foco.acao}"][data-id="${foco.id}"]`)?.focus({ preventScroll: true });
  pedir().then((m) => { A = m; if (!vivo) return; if (!m.previaCosmetico && !m.previaCacador) { raiz.querySelectorAll('canvas').forEach((c) => { c.falhou = true; medir(c); losango(c); }); return; } acordar(); });
  return () => { vivo = false; cancelAnimationFrame(q); olho.disconnect(); tamanho.disconnect(); saiu.disconnect(); olhoCab.disconnect(); virou.disconnect(); raiz.removeEventListener('click', clique); raiz.removeEventListener('keydown', tecla); };
}
