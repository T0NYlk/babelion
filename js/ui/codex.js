// Códex: o livro da torre. Um capítulo por categoria (pager) e, em áreas, criaturas e chefes, uma página por área (pager de dentro).
// A primeira metade é pura (verbetes, progresso, busca) e roda no node; a segunda monta o DOM.
import { PATROCINADORES, ORDEM_PATROCINADORES } from '../dados/patrocinadores.js';
import { MAGIAS } from '../dados/magias.js';
import { RUNAS } from '../dados/runas.js';
import { INIMIGOS, CHEFES, ELITE, MENSAGEIRO } from '../dados/inimigos.js';
import { AREAS, ORDEM_AREAS, UNIVERSAIS } from '../dados/areas.js';
import { EVENTOS } from '../dados/eventos.js';
import { RELIQUIAS } from '../dados/reliquias.js';
import { SINERGIAS } from '../dados/sinergias.js';
import { ORIGENS, FEMININOS, ARQUETIPOS, SINERGIAS_DO_ARQ } from '../dados/codex.js';
import { nivelFavor, proximoFavor, magiaLiberada, runaLiberada } from '../progresso.js';
import { descrever } from '../runas.js';
import { desenharBicho, TIPOS_DESENHADOS } from '../arte/inimigos.js';
import { construirArena, paletaDaArea, TOPO } from '../arte/arena.js';
import * as ARTE_CHEFES from '../arte/criaturas_chefes.js';
import { movimentoReduzido } from '../arte/retrato.js';
import { IC, emblema, iconeMagia, iconeRuna } from './icones.js';
import { iconeReliquia } from './reliquias.js';
import { Pager } from './pager.js';

export const CATEGORIAS = [
  { id: 'deuses', nome: 'Deuses' }, { id: 'magias', nome: 'Magias' }, { id: 'runas', nome: 'Runas' }, { id: 'areas', nome: 'Áreas', porArea: true },
  { id: 'criaturas', nome: 'Criaturas', porArea: true }, { id: 'chefes', nome: 'Chefes', porArea: true }, { id: 'reliquias', nome: 'Relíquias' },
];
export const FILTROS = [['todos', 'Todos'], ['achados', 'Encontrados'], ['faltam', 'Faltando']];
const TORRE = { id: 'torre', nome: 'Em toda a torre', cultura: 'Universais', cores: { chao: '#17123A', chao2: '#231B55', linha: '#8A6420', brilho: '#E8B84B' } };
const OUTRAS = Object.keys(INIMIGOS).filter((id) => !UNIVERSAIS.includes(id) && !ORDEM_AREAS.some((a) => AREAS[a].inimigos.includes(id))); // sem área: nunca ficam fora do livro

// --- Verbetes (puro) ------------------------------------------------------------------
// { id, cat, nome, sub, cor, achado, selo, dica, origem, comp, area?, ... }. Quem desenha e quem busca usa `publico` para não entregar nome de não encontrado.
const tradicao = (a) => `de tradição ${a.cultura.toLowerCase()}`;
const vezes = (n) => n.toLocaleString('pt-BR');
export function areaVista(save, id) { const a = AREAS[id], v = save.vistos || []; return v.includes(id) || [...a.inimigos, a.chefe].some((x) => v.includes(x)); } // saves antigos não registravam a área
function selo(id, achado, n) { const f = FEMININOS.has(id) ? 'a' : 'o'; return !achado ? '' : n > 0 ? `Derrotad${f} ×${vezes(n)}` : `Encontrad${f}`; }
function criatura(save, e, area, chefe) {
  const n = Math.floor(save.contagem?.[e.id] || 0), achado = n > 0 || !!save.vistos?.includes(e.id), viuArea = area && areaVista(save, area.id);
  const onde = e.id === 'mensageiro' ? 'Aparição rara. Do andar 3 em diante, procure um brilho dourado que foge de você.' : !area ? 'Anda por qualquer área da torre.'
    : viuArea ? `${chefe ? 'Guarda a escada no último andar da área' : 'Aparece na área'} ${area.nome}.` : `${chefe ? 'Guarda o fim de' : 'Vive em'} uma área ${tradicao(area)} que você ainda não visitou.`;
  const partes = e.desc.split(/(?<=\.) /), comp = chefe && partes.length > 1 ? partes.slice(1).join(' ') : e.desc; // nos chefes a 1ª frase repete título e origem
  return { id: e.id, cat: chefe ? 'chefes' : 'criaturas', nome: e.nome, sub: chefe ? e.titulo : area ? area.nome : e.id === 'mensageiro' ? 'Aparição rara' : 'Em toda a torre', cor: (area || TORRE).cores.brilho, achado, derrotado: n > 0, selo: selo(e.id, achado, n), dica: onde, origem: ORIGENS[e.id] || '', comp, area: area?.id || 'torre', chefe };
}
export function verbetes(save, cat) {
  const v = save.vistos || [], viu = (id) => v.includes(id);
  if (cat === 'deuses') return ORDEM_PATROCINADORES.map((id) => {
    const d = PATROCINADORES[id], pactos = Math.floor(save.encontros?.[id] || 0), achado = viu(id) || pactos > 0 || save.favor?.[id] > 0;
    return { id, cat, nome: d.nome, sub: d.titulo, cor: d.corClara, achado, selo: achado ? (pactos ? `${vezes(pactos)} ${pactos > 1 ? 'pactos' : 'pacto'}` : 'Pacto firmado') : '', dica: 'Espera por você na tela do pacto. Firme o primeiro para abrir este verbete.', origem: ORIGENS[id] || d.origem, comp: d.passiva, extra: d.origem };
  });
  if (cat === 'magias') return Object.values(MAGIAS).map((m) => {
    const d = PATROCINADORES[m.inicial], i = d ? d.magias.indexOf(m.id) : -1, achado = viu(m.id);
    return { id: m.id, cat, nome: m.nome, sub: d ? `Magia de ${d.nome}` : 'Magia geral', cor: m.cor, achado, selo: achado ? 'Encontrada' : '', arq: m.arq, deus: m.inicial, comp: m.desc, extra: ARQUETIPOS[m.arq]?.nome || '', origem: '',
      dica: i === 0 ? `É a magia inicial de ${d.nome}: firme o pacto para recebê-la.` : d && !magiaLiberada(save, m.id) ? `Chega com Favor ${i === 1 ? 2 : 4} de ${d.nome}.` : 'Pode surgir ao subir de nível.' };
  });
  if (cat === 'runas') return Object.values(RUNAS).map((r) => {
    const d = PATROCINADORES[r.tematica], achado = viu(r.id);
    return { id: r.id, cat, nome: r.nome, sub: `Runa ${r.raridade}${d ? ` de ${d.nome}` : ''}`, cor: r.cor, achado, selo: achado ? 'Encontrada' : '', deus: r.tematica, evento: r.evento, comp: r.desc, origem: '', extra: r.evento ? 'runa de evento' : '',
      dica: runaLiberada(save, r.id) ? 'Pode surgir ao subir de nível ou como prêmio.' : d ? `Chega com Favor 1 de ${d.nome}.` : 'À venda na Loja.' };
  });
  if (cat === 'areas') return ORDEM_AREAS.map((id) => {
    const a = AREAS[id], achado = areaVista(save, id), n = Math.floor(save.contagem?.[a.chefe] || 0);
    return { id, cat, nome: a.nome, sub: a.cultura, cor: a.cores.brilho, achado, selo: achado ? (n ? `Vencida ×${vezes(n)}` : 'Visitada') : '', dica: `Uma área ${tradicao(a)} espera em algum ponto da subida. A ordem muda a cada run.`, origem: ORIGENS[id] || '', comp: a.perigoDesc, area: id, extra: a.perigoNome };
  });
  if (cat === 'criaturas') return [...ORDEM_AREAS.flatMap((a) => AREAS[a].inimigos.map((id) => INIMIGOS[id]).filter(Boolean).map((e) => criatura(save, e, AREAS[a]))), ...[...UNIVERSAIS, ...OUTRAS].map((id) => criatura(save, INIMIGOS[id])), criatura(save, MENSAGEIRO)];
  if (cat === 'chefes') return ORDEM_AREAS.filter((a) => CHEFES[AREAS[a].chefe]).map((a) => criatura(save, CHEFES[AREAS[a].chefe], AREAS[a], true));
  return Object.values(RELIQUIAS).map((r) => ({ id: r.id, cat: 'reliquias', nome: r.nome, sub: 'Relíquia', cor: r.cor, achado: viu(r.id), selo: viu(r.id) ? 'Encontrada' : '', dica: 'Chefes e eventos guardam relíquias.', origem: '', comp: r.desc }));
}
export function progresso(itens) { const tem = itens.filter((i) => i.achado).length; return { tem, total: itens.length, pct: itens.length ? Math.floor(tem / itens.length * 100) : 0 }; } // para baixo: 100% só com tudo
const plano = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['‘’´`]/g, '').toLowerCase().trim();
// O que um verbete deixa ler. Não encontrado mostra só a dica, e a busca só acha por ela.
export const publico = (i) => (i.achado ? [i.nome, i.sub, i.extra, i.origem, i.comp] : ['?', i.dica]).filter(Boolean).join(' ');
export function filtrar(itens, busca = '', filtro = 'todos') {
  const q = plano(busca).split(/\s+/).filter(Boolean);
  return itens.filter((i) => { if (filtro === 'achados' ? !i.achado : filtro === 'faltam' ? i.achado : false) return false; const t = q.length ? plano(publico(i)) : ''; return q.every((p) => t.includes(p)); });
}
export function sinergiasDoVerbete(save, i) {
  if (i.cat === 'magias') return (SINERGIAS_DO_ARQ[i.arq] || []).map((id) => SINERGIAS.find((s) => s.id === id)).filter(Boolean).map((s) => ({ nome: s.nome, com: s.runas.map((r) => nomeRuna(save, r)), desc: s.desc }));
  return i.cat === 'runas' ? SINERGIAS.filter((s) => s.runas.includes(i.id)).map((s) => ({ nome: s.nome, com: s.runas.filter((r) => r !== i.id).map((r) => nomeRuna(save, r)), desc: s.desc })) : [];
}
const nomeRuna = (save, id) => (save.vistos?.includes(id) ? RUNAS[id]?.nome ?? id : '?');

// --- HTML dos cartões -------------------------------------------------------------------
const seloHtml = (i) => `<p class="cx-selo${i.derrotado ? ' ouro' : ''}${i.achado ? '' : ' falta'}"><i aria-hidden="true"></i>${i.achado ? i.selo : 'Não encontrado'}</p>`;
const nomeHtml = (i) => (i.achado ? i.nome : '<span aria-label="Não encontrado">?</span>');
const tintas = (i) => { const c = (AREAS[i.area] || TORRE).cores; return `--cx:${i.cor};--c1:${c.chao};--c2:${c.chao2};--cl:${c.linha}`; };
const telaBicho = (i, px) => (TIPOS_DESENHADOS.includes(i.id) || i.chefe || i.id === 'mensageiro' ? `<canvas width="${px}" height="${px}" data-cx-bicho="${i.id}" data-cx-chefe="${i.chefe ? 1 : ''}" data-cx-oculto="${i.achado ? '' : 1}" aria-hidden="true"></canvas>` : `<span class="cx-semarte">${IC.torre}</span>`) + (i.achado ? '' : '<b class="cx-que" aria-hidden="true">?</b>');
const textoHtml = (i) => (i.achado ? `${i.origem ? `<p class="cx-origem">${i.origem}</p>` : ''}<p>${i.comp}</p>` : `<p class="cx-dica">${i.dica}</p>`);
const duplaHtml = (L) => { const v = L.filter((r) => r !== '?'); return v.length === 2 ? v.join(' + ') : v.length ? `${v[0]} + uma runa não encontrada` : 'duas runas não encontradas'; };
const sinHtml = (save, i) => { const L = sinergiasDoVerbete(save, i); return L.length ? `<div class="cx-sin"><h4>${i.cat === 'magias' ? 'Sinergias que combinam' : 'Sinergias'}</h4>${L.map((s) => `<p><b>${s.nome}</b> ${i.cat === 'magias' ? duplaHtml(s.com) : `com ${s.com[0] === '?' ? 'uma runa não encontrada' : s.com[0]}`}. <span>${s.desc}</span></p>`).join('')}</div>` : ''; };

function cartaoBicho(i) { return `<article class="cx-cartao cx-bicho${i.achado ? '' : ' oculto'}" style="${tintas(i)}"><div class="cx-janela">${telaBicho(i, 288)}</div><div class="cx-texto"><h4 class="cx-nome">${nomeHtml(i)}</h4>${seloHtml(i)}${textoHtml(i)}</div></article>`; }
function cartaoChefe(i) { return `<article class="cx-cartao cx-chefe${i.achado ? '' : ' oculto'}" style="${tintas(i)}"><div class="cx-janela">${telaBicho(i, 560)}</div><div class="cx-texto"><h4 class="cx-nome">${nomeHtml(i)}</h4>${i.achado ? `<p class="cx-titulo">${i.sub}</p>` : ''}${seloHtml(i)}${textoHtml(i)}</div></article>`; }
function cartaoIcone(save, i) {
  const ic = i.cat === 'magias' ? iconeMagia(i.id) : i.cat === 'runas' ? iconeRuna(i.id) : iconeReliquia(i.id), A = ARQUETIPOS[i.arq], tags = i.cat === 'magias' ? [A && `<b>${A.nome}</b>${A.desc}`] : i.evento ? ['<b>Runa de evento</b>o que vem depois dela vale só a partir dele'] : [];
  const ex = i.cat === 'runas' && i.achado ? `<p class="cx-ex"><b>No Dardo Arcano:</b> ${descrever(MAGIAS.dardo, [i.id])}</p>` : '';
  return `<article class="cx-cartao cx-item${i.achado ? '' : ' oculto'}" style="--cx:${i.cor}"><div class="cx-janela"><span class="cx-icone">${ic}</span>${i.achado ? '' : '<b class="cx-que" aria-hidden="true">?</b>'}${i.deus ? `<em class="cx-dono" aria-hidden="true">${emblema(i.deus)}</em>` : ''}</div><div class="cx-texto"><h4 class="cx-nome">${nomeHtml(i)}</h4>${i.achado && i.cat !== 'reliquias' ? `<p class="cx-titulo">${i.sub}</p>` : ''}${seloHtml(i)}${textoHtml(i)}${i.achado ? tags.filter(Boolean).map((t) => `<p class="cx-tag">${t}</p>`).join('') + ex + sinHtml(save, i) : ''}</div></article>`;
}
function cartaoDeus(save, i) {
  const d = PATROCINADORES[i.id], n = nivelFavor(save, i.id), p = proximoFavor(save, i.id), m = MAGIAS[d.magia], lin = (ic, r, t) => `<li><span>${ic}</span><p><b>${r}</b>${t}</p></li>`;
  return `<article class="cx-cartao cx-deus${i.achado ? '' : ' oculto'}${n >= 5 ? ' ouro' : ''}" style="--cx:${d.corClara};--cd:${d.cor}"><div class="cx-palco"><span class="cx-halo"></span>${i.achado ? `<img src="${d.retrato}" alt="" loading="lazy" decoding="async" style="object-position:${enquadrar(d.foco)}">` : `<i class="cx-sombra" style="--img:url('${new URL(d.retrato, document.baseURI).href}');--foco:${enquadrar(d.foco)}"></i><b class="cx-que" aria-hidden="true">?</b>`}<div class="cx-fita"><h4 class="cx-nome">${nomeHtml(i)}</h4>${i.achado ? `<p class="cx-titulo">${n >= 5 ? d.tituloN5 : i.sub}</p>` : ''}${seloHtml(i)}</div></div>
    <div class="cx-texto">${i.achado ? `<p class="cx-origem">${i.origem}</p><ul class="cx-dados">${lin(iconeMagia(d.magia), 'Magia inicial', `${m?.nome}. ${m?.desc ?? ''}`)}${lin(emblema(i.id), 'Passiva', d.passiva)}${lin(IC.missao, 'Missão', d.missao.texto(d.missao.facil))}</ul>
    <div class="cx-favor"><span class="cx-gemas" role="img" aria-label="Favor ${n} de 5">${[0, 1, 2, 3, 4].map((k) => `<i class="${k < n ? 'tem' : k === n ? 'prox' : ''}"></i>`).join('')}</span><span>${p ? `${Math.floor(p.pontos)}/${p.meta}` : 'Completo'}</span><p>${p ? `<b>Próximo:</b> ${p.texto.replace(/^Favor \d: /, '')}` : 'Todos os dons deste deus são seus.'}</p></div>` : `<p class="cx-dica">${i.dica}</p>`}</div></article>`;
}
function cartaoArea(save, i) {
  const a = AREAS[i.id], ev = a.eventoTipico, E = EVENTOS[ev], dentro = [...a.inimigos, a.chefe].map((id) => (INIMIGOS[id] ? criatura(save, INIMIGOS[id], a) : CHEFES[id] ? criatura(save, CHEFES[id], a, true) : null)).filter(Boolean);
  return `<article class="cx-cartao cx-area${i.achado ? '' : ' oculto'}" style="${tintas(i)}"><div class="cx-janela">${i.achado ? `<canvas width="720" height="420" data-cx-area="${i.id}" aria-hidden="true"></canvas>` : `<span class="cx-semarte">${IC.torre}</span><b class="cx-que" aria-hidden="true">?</b>`}</div><div class="cx-texto"><h4 class="cx-nome">${nomeHtml(i)}</h4>${i.achado ? `<p class="cx-titulo">${i.sub}</p>` : ''}${seloHtml(i)}
    ${i.achado ? `<p class="cx-origem">${i.origem}</p><dl class="cx-fatos"><div><dt>Perigo: ${a.perigoNome}</dt><dd>${a.perigoDesc}</dd></div>${E ? `<div><dt>Evento típico: ${a.eventos?.[ev] || E.nome}</dt><dd>${E.frase}</dd></div>` : ''}</dl>` : `<p class="cx-dica">${i.dica}</p>`}
    <div class="cx-gente">${dentro.map((e) => `<button data-cx="ver" data-cat="${e.cat}" data-area="${i.id}" class="${e.achado ? '' : 'oculto'}${e.chefe ? ' chefe' : ''}" aria-label="${e.achado ? e.nome : 'Não encontrado'}${e.chefe ? ', chefe' : ''}. Abrir">${telaBicho(e, 128)}<span>${e.achado ? e.nome : e.chefe ? 'Chefe' : 'Criatura'}</span></button>`).join('')}</div></div></article>`;
}
// `foco` é o centro do rosto; no palco largo do cartão ele deve cair a 42% da altura, sem cortar a cabeça.
function enquadrar(foco) { const [x, y] = foco.split(' ').map(parseFloat); return `${x}% ${Math.round(Math.max(0, Math.min(1, (y / 100 * 1.83 - 0.42) / 0.83)) * 100)}%`; }
const cartao = (save, i) => (i.cat === 'deuses' ? cartaoDeus(save, i) : i.cat === 'areas' ? cartaoArea(save, i) : i.cat === 'chefes' ? cartaoChefe(i) : i.cat === 'criaturas' ? cartaoBicho(i) : cartaoIcone(save, i));

// --- Desenho, uma vez por canvas -------------------------------------------------------------
const { retratoChefe } = ARTE_CHEFES; // desenho próprio dos chefes; sem ele, vale o carimbo comum
const FUNDO_OCULTO = '#6A5BB0';
function pintar(c, app) {
  if (c.dataset.pronto) return; c.dataset.pronto = 1; const g = c.getContext('2d');
  try {
    if (c.dataset.cxArea) { // a própria arena, reduzida: portal, parede e começo do piso
      const k = 0.8, a = construirArena(paletaDaArea(c.dataset.cxArea), k), h = 525 * k; g.drawImage(a, 0, (TOPO - 112) * k, 900 * k, h, 0, 0, c.width, c.height); a.width = a.height = 0; return;
    }
    const id = c.dataset.cxBicho, oculto = !!c.dataset.cxOculto;
    if (c.dataset.cxChefe && retratoChefe) { const q = retratoChefe(g, id, c.width, oculto); if (q instanceof HTMLCanvasElement) g.drawImage(q, 0, 0, c.width, c.height); }
    else if (TIPOS_DESENHADOS.includes(id)) desenharBicho(c, app.render.bichos, id, false);
    else { const x = c.width / 2; g.fillStyle = '#FFD76B'; g.beginPath(); g.moveTo(x, x * 0.3); g.lineTo(x * 1.5, x); g.lineTo(x, x * 1.7); g.lineTo(x * 0.5, x); g.fill(); } // ainda sem arte: a gema da torre
    if (oculto) { g.globalCompositeOperation = 'source-in'; g.fillStyle = FUNDO_OCULTO; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; }
  } catch (e) { console.warn('códex', e); }
}

// --- Montagem ----------------------------------------------------------------------------------
const lembra = { cat: 0, area: 0 }; // onde o livro ficou aberto nesta visita ao jogo
export function montarCodex(container, app, { reduzido, som } = {}) {
  if (!document.querySelector('link[href*="codex.css"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('../../css/codex.css', import.meta.url).href; document.head.append(l); }
  const calmo = () => (typeof reduzido === 'function' ? !!reduzido() : reduzido ?? movimentoReduzido(app.save.config)), tocar = (n) => (typeof som === 'function' ? som(n) : app.som?.tocar?.(n));
  const raiz = document.createElement('section'); raiz.className = 'cx'; raiz.setAttribute('aria-label', 'Códex'); container.append(raiz);
  let livro = null, caps = [], dados = {}, vivo = true;
  const olho = new IntersectionObserver((L) => { for (const e of L) if (e.isIntersecting) { olho.unobserve(e.target); pintar(e.target, app); } }, { root: null, rootMargin: '240px 400px' });
  // O que está na tela é desenhado já; o resto (páginas vizinhas, fim da lista) um por vez, no ócio, para nada pesar durante o gesto.
  const ocio = globalThis.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 1500 }) : (f) => setTimeout(f, 60), fila = []; let andando = false;
  const seguir = () => { let c; while ((c = fila.shift()) && (c.dataset.pronto || !c.isConnected)); andando = !!c && vivo; if (!andando) return; olho.unobserve(c); pintar(c, app); ocio(seguir); };
  const telas = (el) => { for (const c of el.querySelectorAll('canvas')) { olho.observe(c); fila.push(c); } if (!andando) { andando = true; ocio(seguir); } };
  const paginasDe = (cat) => [...ORDEM_AREAS.map((id) => AREAS[id]), ...(cat.id === 'criaturas' ? [TORRE] : [])];

  function montarCapitulo(k, el) {
    const cat = CATEGORIAS[k], itens = dados[cat.id] ||= verbetes(app.save, cat.id), p = progresso(itens), cap = caps[k] = { cat, el, itens, busca: '', filtro: 'todos', pager: null };
    el.innerHTML = `<header class="cx-capa"><h3>${cat.nome}</h3><div class="cx-barra" role="img" aria-label="${p.tem} de ${p.total} encontrados"><i style="width:${p.pct}%"></i></div><b>${p.pct}%</b><small>${p.tem}/${p.total}</small></header>
      <div class="cx-busca"><label><span aria-hidden="true">${LUPA}</span><input type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Buscar" aria-label="Buscar em ${cat.nome}"></label><div class="cx-filtros" role="group" aria-label="Filtro">${FILTROS.map(([id, n]) => `<button data-cx="filtro" data-id="${id}" aria-pressed="${id === 'todos'}">${n}</button>`).join('')}</div></div><div class="cx-corpo"></div>`;
    el.querySelector('input').addEventListener('input', (e) => { clearTimeout(cap.t); cap.t = setTimeout(() => { if (!vivo) return; cap.busca = e.target.value; corpo(cap); }, 140); });
    corpo(cap);
  }
  function corpo(cap) {
    const { cat, itens } = cap, el = cap.el.querySelector('.cx-corpo'); cap.pager?.destruir(); cap.pager = null; for (const c of el.querySelectorAll('canvas')) olho.unobserve(c);
    if (cat.porArea && !cap.busca.trim() && cap.filtro === 'todos') { porArea(cap, el); return; }
    const L = filtrar(itens, cap.busca, cap.filtro);
    el.innerHTML = `<div class="m-rola cx-lista">${L.length ? L.map((i) => cartao(app.save, i)).join('') : vazio(cap)}</div>`; telas(el);
  }
  function vazio({ busca, filtro, itens }) {
    const q = busca.trim(), [t, d] = q ? ['Nada com esse nome', 'Talvez seja algo que você ainda não encontrou. Tente outra palavra.'] : filtro === 'achados' ? ['Página em branco', 'Suba a torre: o que você encontrar aparece aqui.'] : ['Capítulo completo', `Os ${itens.length} verbetes já são seus.`];
    return `<div class="cx-vazio">${IC.codex}<h4>${t}</h4><p>${d}</p>${q || filtro !== 'todos' ? '<button data-cx="limpar">Ver tudo</button>' : ''}</div>`;
  }
  function porArea(cap, el) {
    const P = paginasDe(cap.cat), ini = Math.min(lembra.area, P.length - 1);
    el.innerHTML = `<div class="pager cx-areas" data-pager><div class="cx-faixa"><button data-cx="passo" data-d="-1" aria-label="Área anterior">${SETA(-1)}</button><p aria-live="polite"><strong></strong><small></small></p><button data-cx="passo" data-d="1" aria-label="Próxima área">${SETA(1)}</button></div><div class="pg-pontos" data-pg-pontos></div><div class="pg-trilho">${P.map((a) => `<section class="pg-pagina" data-preguica style="--cx:${a.cores.brilho};--c1:${a.cores.chao};--c2:${a.cores.chao2};--cl:${a.cores.linha}"></section>`).join('')}</div></div>`;
    const faixa = (i) => { const a = P[i], viu = a === TORRE || areaVista(app.save, a.id), f = el.querySelector('.cx-faixa'); f.style.setProperty('--cx', a.cores.brilho); f.querySelector('strong').textContent = viu ? a.nome : 'Área não encontrada'; f.querySelector('small').textContent = `${a.cultura} · ${i + 1} de ${P.length}`; f.querySelector('[data-d="-1"]').disabled = !i; f.querySelector('[data-d="1"]').disabled = i === P.length - 1; };
    faixa(ini);
    cap.pager = new Pager(el.firstElementChild, { pagina: ini, reduzido: calmo, aoMudar: (i) => { faixa(i); if (cap.mudo) return; tocar('toque'); if (i < ORDEM_AREAS.length) { lembra.area = i; alinhar(cap); } },
      aoMontar: (i, pg) => { const a = P[i], L = cap.itens.filter((x) => x.area === a.id); pg.innerHTML = `<div class="m-rola cx-pagina">${L.map((x) => cartao(app.save, x)).join('')}${a === TORRE ? `<p class="cx-nota"><b>${ELITE.nome}.</b> ${ELITE.desc}</p>` : ''}</div>`; telas(pg); } });
  }
  function alinhar(menos) { for (const c of caps) if (c && c !== menos && c.pager && c.pager.indice !== lembra.area) { c.mudo = true; c.pager.ir(lembra.area, { direto: true }); c.mudo = false; } } // os três capítulos abrem na mesma área
  function abrir(k) {
    livro?.destruir(); caps.forEach((c) => { clearTimeout(c?.t); c?.pager?.destruir(); }); olho.disconnect(); fila.length = 0; caps = []; dados = {};
    raiz.innerHTML = `<div class="pager cx-livro" data-pager><div class="pg-abas cx-abas" data-pg-abas data-sem-deslize aria-label="Capítulos">${CATEGORIAS.map((c, i) => `<button data-pg="${i}">${c.nome}</button>`).join('')}</div><div class="pg-trilho">${CATEGORIAS.map(() => '<section class="pg-pagina cx-cap" data-preguica></section>').join('')}</div></div>`;
    livro = new Pager(raiz.firstElementChild, { pagina: k, reduzido: calmo, aoMudar: (i) => { lembra.cat = i; if (raiz.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') document.activeElement.blur(); tocar('toque'); }, aoMontar: montarCapitulo });
  }
  raiz.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cx]'); if (!b || b.disabled) return; const cap = caps[livro.indice]; if (!cap) return;
    if (b.dataset.cx === 'passo') cap.pager?.ir(cap.pager.indice + +b.dataset.d);
    else if (b.dataset.cx === 'ver') { lembra.area = ORDEM_AREAS.indexOf(b.dataset.area); alinhar(null); livro.ir(CATEGORIAS.findIndex((c) => c.id === b.dataset.cat)); }
    else { // filtro ou limpar
      if (b.dataset.cx === 'limpar') { cap.busca = ''; cap.filtro = 'todos'; cap.el.querySelector('input').value = ''; } else cap.filtro = b.dataset.id;
      tocar('toque'); for (const f of cap.el.querySelectorAll('[data-cx=filtro]')) f.setAttribute('aria-pressed', f.dataset.id === cap.filtro); corpo(cap);
    }
  });
  raiz.addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT') { e.stopPropagation(); if (e.key === 'Enter') e.target.blur(); } }); // digitar não aciona atalhos do jogo
  abrir(lembra.cat);
  return { destruir() { vivo = false; livro.destruir(); caps.forEach((c) => { clearTimeout(c?.t); c?.pager?.destruir(); }); olho.disconnect(); raiz.remove(); }, atualizar() { abrir(livro.indice); } };
}
const SETA = (d) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`;
const LUPA = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/></svg>';
