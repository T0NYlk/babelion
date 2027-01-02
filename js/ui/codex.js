// Códex: o livro da torre. Um capítulo por categoria (pager) e, em áreas, criaturas e chefes, uma página por área (pager de dentro).
// Abre nos encontrados. O cartão mostra o essencial; o verbete inteiro abre numa folha por cima do livro.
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
export const FILTROS = [['achados', 'Encontrados'], ['faltam', 'Faltam'], ['todos', 'Todos']];
const TORRE = { id: 'torre', nome: 'Em toda a torre', cultura: 'Universais', cores: { chao: '#17123A', chao2: '#231B55', linha: '#8A6420', brilho: '#E8B84B' } };
const OUTRAS = Object.keys(INIMIGOS).filter((id) => !UNIVERSAIS.includes(id) && !ORDEM_AREAS.some((a) => AREAS[a].inimigos.includes(id))); // sem área: nunca ficam fora do livro

// --- Verbetes (puro) ------------------------------------------------------------------
// { id, cat, nome, sub, cor, achado, selo, dica, origem, comp, area?, ... }. Quem desenha e quem busca usa `publico` para não entregar nome de não encontrado.
const vezes = (n) => n.toLocaleString('pt-BR');
export function areaVista(save, id) { const a = AREAS[id], v = save.vistos || []; return v.includes(id) || [...a.inimigos, a.chefe].some((x) => v.includes(x) || save.contagem?.[x] > 0); } // saves antigos não registravam a área
function selo(id, achado, n) { const f = FEMININOS.has(id) ? 'a' : 'o'; return !achado ? '' : n > 0 ? `Derrotad${f} ×${vezes(n)}` : `Encontrad${f}`; }
function criatura(save, e, area, chefe) {
  const n = Math.floor(save.contagem?.[e.id] || 0), achado = n > 0 || !!save.vistos?.includes(e.id), viuArea = area && areaVista(save, area.id);
  const onde = e.id === 'mensageiro' ? 'Aparição rara, do andar 3 em diante: um brilho dourado que foge.' : !area ? 'Anda por qualquer área da torre.'
    : viuArea ? `${chefe ? 'Guarda a escada no último andar da área' : 'Aparece na área'} ${area.nome}.` : `Tradição ${area.cultura.toLowerCase()}: área ainda não visitada.`;
  const partes = e.desc.split(/(?<=\.) /), comp = chefe && partes.length > 1 ? partes.slice(1).join(' ') : e.desc; // nos chefes a 1ª frase repete título e origem
  return { id: e.id, cat: chefe ? 'chefes' : 'criaturas', nome: e.nome, sub: chefe ? e.titulo : area ? area.nome : e.id === 'mensageiro' ? 'Aparição rara' : 'Em toda a torre', cor: (area || TORRE).cores.brilho, achado, derrotado: n > 0, selo: selo(e.id, achado, n), dica: onde, origem: ORIGENS[e.id] || '', comp, area: area?.id || 'torre', chefe };
}
export function verbetes(save, cat) {
  const v = save.vistos || [], viu = (id) => v.includes(id);
  if (cat === 'deuses') return ORDEM_PATROCINADORES.map((id) => {
    const d = PATROCINADORES[id], pactos = Math.floor(save.encontros?.[id] || 0), achado = viu(id) || pactos > 0 || save.favor?.[id] > 0;
    return { id, cat, nome: d.nome, sub: d.titulo, cor: d.corClara, achado, selo: achado ? (pactos ? `${vezes(pactos)} ${pactos > 1 ? 'pactos' : 'pacto'}` : 'Pacto firmado') : '', dica: 'Firme um pacto para abrir o verbete deste deus.', linha: d.linha, origem: ORIGENS[id] || d.origem, comp: d.passiva, extra: d.origem };
  });
  if (cat === 'magias') return Object.values(MAGIAS).map((m) => {
    const d = PATROCINADORES[m.inicial], i = d ? d.magias.indexOf(m.id) : -1, achado = viu(m.id);
    return { id: m.id, cat, nome: m.nome, sub: d ? `Magia de ${d.nome}` : 'Magia geral', cor: m.cor, achado, selo: achado ? d?.nome || 'Geral' : '', arq: m.arq, deus: m.inicial, comp: m.desc, extra: ARQUETIPOS[m.arq]?.nome || '', origem: '',
      preco: !achado && m.preco && !magiaLiberada(save, m.id) ? m.preco : 0,
      dica: !d && !magiaLiberada(save, m.id) ? 'À venda na loja.' : i === 0 ? `É a magia inicial de ${d.nome}: firme o pacto para recebê-la.` : d && !magiaLiberada(save, m.id) ? `Chega com Favor ${i === 1 ? 2 : 4} de ${d.nome}.` : 'Pode surgir ao subir de nível.' };
  });
  if (cat === 'runas') return Object.values(RUNAS).map((r) => {
    const d = PATROCINADORES[r.tematica], achado = viu(r.id);
    return { id: r.id, cat, nome: r.nome, sub: `Runa ${r.raridade}${d ? ` de ${d.nome}` : ''}`, cor: r.cor, achado, selo: achado ? { comum: 'Comum', rara: 'Rara' }[r.raridade] || 'De evento' : '', rara: r.raridade === 'rara', deus: r.tematica, evento: r.evento, comp: r.desc, origem: '', extra: r.evento ? 'runa de evento' : '', preco: !achado && !d && r.preco && !runaLiberada(save, r.id) ? r.preco : 0,
      dica: runaLiberada(save, r.id) ? 'Pode surgir ao subir de nível ou como prêmio.' : d ? `Chega com Favor 1 de ${d.nome}.` : 'À venda na Loja.' };
  });
  if (cat === 'areas') return ORDEM_AREAS.map((id) => {
    const a = AREAS[id], achado = areaVista(save, id), n = Math.floor(save.contagem?.[a.chefe] || 0);
    return { id, cat, nome: a.nome, sub: a.cultura, cor: a.cores.brilho, achado, selo: achado ? (n ? `Vencida ×${vezes(n)}` : 'Visitada') : '', dica: `Tradição ${a.cultura.toLowerCase()}, em algum ponto da subida.`, origem: ORIGENS[id] || '', comp: a.perigoDesc, area: id, extra: a.perigoNome };
  });
  if (cat === 'criaturas') return [...ORDEM_AREAS.flatMap((a) => AREAS[a].inimigos.map((id) => INIMIGOS[id]).filter(Boolean).map((e) => criatura(save, e, AREAS[a]))), ...[...UNIVERSAIS, ...OUTRAS].map((id) => criatura(save, INIMIGOS[id])), criatura(save, MENSAGEIRO)];
  if (cat === 'chefes') return ORDEM_AREAS.filter((a) => CHEFES[AREAS[a].chefe]).map((a) => criatura(save, CHEFES[AREAS[a].chefe], AREAS[a], true));
  return Object.values(RELIQUIAS).map((r) => ({ id: r.id, cat: 'reliquias', nome: r.nome, sub: 'Relíquia', cor: r.cor, achado: viu(r.id), selo: '', dica: 'Chefes e eventos guardam relíquias.', origem: '', comp: r.desc }));
}
export function progresso(itens) { const tem = itens.filter((i) => i.achado).length; return { tem, total: itens.length, pct: itens.length ? Math.floor(tem / itens.length * 100) : 0 }; } // para baixo: 100% só com tudo
// A única conta do livro: capa, páginas e a tela de Feitos leem daqui. aVenda = entradas que só faltam porque ainda não foram compradas.
export function contaCodex(save) {
  const cats = CATEGORIAS.map((c) => { const L = verbetes(save, c.id); return { id: c.id, nome: c.nome, ...progresso(L), aVenda: L.filter((i) => i.preco).length }; }), tem = cats.reduce((t, c) => t + c.tem, 0), total = cats.reduce((t, c) => t + c.total, 0);
  return { cats, tem, total, pct: Math.floor(tem / total * 100) };
}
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

// --- Moldura de cada cultura ---------------------------------------------------------------
// [largura do módulo, desenho em 12 de altura]. A faixa tecida aparece uma vez só, fora dos cartões: no alto da página da área e da folha.
const V = (d, cor, extra = '') => `<path d="${d}" fill="${cor}" ${extra}/>`, F = (d, cor, l = 1.6) => `<path d="${d}" fill="none" stroke="${cor}" stroke-width="${l}"/>`, O = (x, y, r, cor) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${cor}"/>`, Q = (x, y, w, h, cor) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${cor}"/>`;
const ponto = () => { let s = ''; for (let x = 0; x < 12; x++) for (let y = 0; y < 6; y++) { const d = Math.abs(x - 6) + Math.abs(y - 3); if (d === 3 || d === 0) s += Q(x * 2 + 0.2, y * 2 + 0.2, 1.6, 1.6, '#E8566C'); else if (d === 6 || (d === 1 && y === 3)) s += Q(x * 2 + 0.2, y * 2 + 0.2, 1.6, 1.6, '#F5EFE0'); } return s; };
const MOTIVOS = {
  akan: [48, [0, 1, 2, 3].map((k) => Q(k * 6, 0, 3, 12, ['#F0B93A', '#C4472F', '#3F8F55', '#F0B93A'][k])).join('') + [0, 1, 2].map((k) => Q(24 + k * 4, k * 4, 24 - k * 8, 2.4, ['#F0B93A', '#C4472F', '#F0B93A'][k]) ).join('') + Q(24, 9.6, 24, 2.4, '#3F8F55')],
  xintoista: [24, O(0, 13, 12, '#8E2F3C') + O(24, 13, 12, '#8E2F3C') + [12, 9, 5.5, 2.5].map((q, k) => O(12, 13, q, k % 2 ? '#C9455A' : '#FFC9D6')).join('')],
  mexica: [24, V('M0 12H12V2.500H9V5H6V7.500H3V10H0Z', '#2A8F89') + F('M14 12V2H22.500V8.500H18V5.500', '#5FF0DC', 2)],
  nordica: [24, F('M0 1L12 11L24 1', '#4C6FA8', 2.4) + F('M0 11L12 1L24 11', '#A8F0D8', 2) + V('M12 4.200l1.800 1.800-1.800 1.800-1.800-1.800zM0 4.200l1.800 1.800L0 7.800zM24 4.200v3.600L22.200 6z', '#F5EFE0')],
  brasileira: [30, V('M1 6C5 .5 13 .5 18 6C13 11.500 5 11.500 1 6Z', '#5FA860') + F('M2 6H17M6 6l3-3M6 6l3 3M11 6l2.500-2.500M11 6l2.500 2.500', '#14211A', 1) + O(21, 6, 2, '#FFB067') + O(25.5, 6, 2, '#F5EFE0') + O(29.8, 6, 1.6, '#B0602F')],
  grega: [16, F('M0 11H13.500V1.500H3V8H9.500V5', '#F5EFE0', 1.7) + F('M13 11H16', '#F5EFE0', 1.7)],
  egipcia: [28, V('M14 0C17.500 4 17.500 9 14 12C10.500 9 10.500 4 14 0Z', '#3FD0C0') + V('M6 2C11 4 13 8 13.500 12C8 11.500 5 8 6 2ZM22 2C17 4 15 8 14.500 12C20 11.500 23 8 22 2Z', '#E8B84B') + O(0, 6, 3, '#C1483A') + O(28, 6, 3, '#C1483A')],
  hindu: [20, V('M0 12C0 6 6 4.500 10 0C14 4.500 20 6 20 12Z', '#D0578F') + V('M4.500 12C4.500 8.500 8 7 10 4.500C12 7 15.500 8.500 15.500 12Z', '#FFC74A') + O(0, 2.5, 1.6, '#FFC74A') + O(20, 2.5, 1.6, '#FFC74A')],
  mesopotamica: [24, Array.from({ length: 8 }, (_, k) => `<ellipse cx="12" cy="2.800" rx="1.500" ry="2.600" fill="${k % 2 ? '#F5EFE0' : '#E8B84B'}" transform="rotate(${k * 45} 12 6)"/>`).join('') + O(12, 6, 1.5, '#5B9BFF') + Q(0, 0, 3, 12, '#5B9BFF') + Q(1, 0, 1, 12, '#E8B84B') + Q(21, 0, 3, 12, '#5B9BFF') + Q(22, 0, 1, 12, '#E8B84B')],
  celta: [24, [['M0 3C6 3 6 9 12 9S18 3 24 3', '#B8F58A'], ['M0 9C6 9 6 3 12 3S18 9 24 9', '#F5EFE0'], ['M12 9C18 9 18 3 24 3', '#B8F58A']].map(([d, c]) => F(d, '#14201C', 4.6) + F(d, c, 2.2)).join('')],
  polinesia: [24, V('M0 12L6 1L12 12Z', '#FF7A45') + V('M12 12L18 1L24 12Z', '#F5EFE0') + V('M3 12L6 6.500L9 12ZM15 12L18 6.500L21 12Z', '#1B1A26') + V('M6 0H18L12 9Z', '#1F8FA8')],
  eslava: [24, ponto()],
  torre: [24, V('M12 0L18 6L12 12L6 6Z', '#5B2EE5') + F('M12 1L17 6L12 11L7 6Z', '#E8B84B', 1.3) + V('M0 3L3 6L0 9ZM24 3V9L21 6Z', '#2EC4B6')],
};
// Molduras compradas: canto superior esquerdo 40x40 (os outros são espelhos) e bordas de 7 de altura, repetidas.
const MOLDURAS = {
  molduraTeia: { b: [26, F('M0 1.200H26', '#E8B84B', 1.6) + F('M0 1.500Q6.500 7 13 1.500T26 1.500', '#FFE3A0', 0.9) + O(6.5, 4.3, 1.1, '#FFF6DC')], c: F('M0 0L38 7M0 0L33 19M0 0L19 33M0 0L7 38', '#E8B84B', 1.1) + [12, 21, 30].map((r) => F(`M${r} ${r * 0.18}Q${r * 0.78} ${r * 0.32} ${r * 0.87} ${r * 0.5}Q${r * 0.6} ${r * 0.6} ${r * 0.5} ${r * 0.87}Q${r * 0.32} ${r * 0.78} ${r * 0.18} ${r}`, '#FFE3A0', 1)).join('') },
  molduraBronze: { b: [30, Q(0, 0, 30, 7, '#8A5526') + Q(0, 0, 30, 2, '#E8AE70') + Q(0, 5.6, 30, 1.4, '#4A2A12') + O(15, 3.6, 1.9, '#4A2A12') + O(15, 3.2, 1.6, '#F2C48E')], c: V('M0 0H36L30 8H17L8 17V30L0 36Z', '#4A2A12') + V('M0 0H34L28.500 7H16L7 16V28.500L0 34Z', '#B5763A') + F('M2 32V2H32', '#F2C48E', 1.4) + [[13, 6], [6, 13], [25, 4], [4, 25]].map(([x, y]) => O(x, y + 0.5, 2.3, '#4A2A12') + O(x, y, 1.9, '#F2C48E')).join('') },
  molduraCeleste: { b: [34, F('M0 1.400H34', '#DCE8FF', 1.3) + F('M0 5H11M23 5H34', '#8FB2EE', 0.8) + V('M17 1.800l.9 2.100 2.100.9-2.100.9-.9 2.100-.9-2.100-2.100-.9 2.100-.9z', '#FFFFFF')], c: F('M1 36V9L9 1H36', '#DCE8FF', 1.4) + F('M5 34C5 16 16 5 34 5', '#8FB2EE', 0.9) + V('M13 4l2 6.500 6.500 2.500-6.500 2.500-2 6.500-2-6.500L4.500 13 11 10.500z', '#FFFFFF') + O(25, 9, 1.3, '#DCE8FF') + O(9, 25, 1.3, '#DCE8FF') + O(31, 13, 0.9, '#8FB2EE') },
  molduraPacto: { b: [20, Q(0, 0, 20, 5, '#5A1E8C') + Q(0, 0, 20, 1.3, '#C77BFF') + F('M0 5.600L5 7L10 5.600L15 7L20 5.600', '#E8B84B', 1)], c: V('M0 18L18 0H33L0 33Z', '#3E1266') + V('M0 20L20 0H31L0 31Z', '#8A35CC') + F('M0 22.500L22.500 0M0 28.500L28.500 0', '#E8B84B', 1) },
};
const CERA = '<path d="M20 1.500C25 .5 27 4 31 5.500S38 11 37.500 16 40 22 37.500 27 33 33 28.500 36 20 38 15 37.500 7 35 4.500 30.500 1 23 2 18 3 9 8 6 15 2.500 20 1.500Z" fill="#7A1440"/><path d="M20 3.500C25 3 29 6 32 9S35.500 17 35 22 31 31 26 33.500 15 35.500 10.500 32 4 24 4.500 18 9 7 20 3.500Z" fill="#C1274F"/><circle cx="20" cy="19.500" r="11.500" fill="#9E1B42"/><path d="M11 14a11.500 11.500 0 0 1 18-2" fill="none" stroke="#FF8FA8" stroke-width="1.400"/><path d="M20 10l8 9.500-8 9.500-8-9.500zM20 14.500v10M16 19.500h8" fill="none" stroke="#FFC2D0" stroke-width="1.700"/>';
const url = (w, h, d, extra = '') => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" ${extra}>${d}</svg>`)}")`;
// Uma folha de estilo só, com os desenhos em SVG: os cartões apenas apontam para a área e para a moldura.
function estiloMotivos() {
  let s = '';
  for (const [id, [w, d]] of Object.entries(MOTIVOS)) s += `.cx-fio[data-area=${id}]{background:${url(w, 12, d)} 50% 50%/${w}px 12px round no-repeat}`; // regras já prontas, sem var(): com SVG dentro de variável o navegador relê o texto todo
  for (const [id, { b: [w, d], c }] of Object.entries(MOLDURAS)) {
    const canto = (t, p) => `${url(40, 40, `<g transform="${t}">${c}</g>`)} ${p}/40px 40px no-repeat`, h = (t, p) => `${url(w, 7, `<g transform="${t}">${d}</g>`)} ${p}/${w}px 7px round no-repeat`, v = (t, p) => `${url(7, w, `<g transform="${t}">${d}</g>`)} ${p}/7px ${w}px no-repeat round`;
    s += `.cx[data-moldura=${id}] .cx-mold{background:${id === 'molduraPacto' ? `${url(40, 40, CERA)} calc(100% - 5px) calc(100% - 4px)/38px 38px no-repeat,` : ''}${[canto('', '0 0'), canto('matrix(-1 0 0 1 40 0)', '100% 0'), canto('matrix(1 0 0 -1 0 40)', '0 100%'), canto('matrix(-1 0 0 -1 40 40)', '100% 100%'), h('', '0 0'), h('matrix(1 0 0 -1 0 7)', '0 100%'), v('matrix(0 1 1 0 0 0)', '0 0'), v('matrix(0 1 -1 0 7 0)', '100% 0')].join(',')}}`;
  }
  return s;
}

// --- HTML -------------------------------------------------------------------------------
// Cartão = arte, nome, um selo e duas linhas. Quem falta vira silhueta pequena, e a dica aparece uma vez por grupo.
const seloHtml = (i) => (i.selo ? `<p class="cx-selo${i.derrotado || i.rara ? ' ouro' : ''}">${i.selo}</p>` : '');
const falta = (i) => (i.cat === 'deuses' || i.cat === 'chefes' ? 'Não encontrado' : 'Não encontrada');
const MOLD = '<i class="cx-mold" aria-hidden="true"></i>'; // só aparece com uma moldura equipada
const telaBicho = (i, w, h = w) => (TIPOS_DESENHADOS.includes(i.id) || i.chefe || i.id === 'mensageiro' ? `<canvas width="${w}" height="${h}" data-cx-bicho="${i.id}" data-cx-chefe="${i.chefe ? 1 : ''}" data-cx-oculto="${i.achado ? '' : 1}" aria-hidden="true"></canvas>` : `<span class="cx-semarte">${IC.torre}</span>`);
const telaArea = (i) => `<canvas width="720" height="420" data-cx-area="${i.id}" aria-hidden="true"></canvas>`;
const icone = (i) => `<span class="cx-icone" aria-hidden="true">${i.cat === 'magias' ? iconeMagia(i.id) : i.cat === 'runas' ? iconeRuna(i.id) : iconeReliquia(i.id)}</span>`;
const figura = (i) => `<img src="${PATROCINADORES[i.id].retrato}" alt="" loading="lazy" decoding="async">`;
const duplaHtml = (L) => { const v = L.filter((r) => r !== '?'); return v.length === 2 ? v.join(' + ') : v.length ? `${v[0]} + uma runa não encontrada` : 'duas runas não encontradas'; };
const sinHtml = (save, i) => { const L = sinergiasDoVerbete(save, i); return L.length ? `<h4>${i.cat === 'magias' ? 'Sinergias que combinam' : 'Sinergias'}</h4>${L.map((s) => `<p><b>${s.nome}:</b> ${i.cat === 'magias' ? duplaHtml(s.com) : `com ${s.com[0] === '?' ? 'uma runa não encontrada' : s.com[0]}`}. ${s.desc}</p>`).join('')}` : ''; };

function cartao(i) {
  const arte = { deuses: figura, areas: telaArea, chefes: (x) => telaBicho(x, 640, 480), criaturas: (x) => telaBicho(x, 208) }[i.cat] || icone, d = PATROCINADORES[i.id], tipo = { deuses: 'deus', areas: 'area', chefes: 'chefe', criaturas: 'bicho' }[i.cat] || 'item';
  return `<article class="cx-cartao cx-${tipo}" style="--cx:${i.cor}"><div class="cx-arte">${arte(i)}</div><div class="cx-texto"><h4><button class="cx-abre" data-cx="abrir" data-cat="${i.cat}" data-id="${i.id}" aria-haspopup="dialog">${i.nome}</button></h4>${seloHtml(i)}<p class="cx-resumo">${i.cat === 'deuses' ? i.linha || d.origem : i.cat === 'areas' ? i.origem : i.comp}</p></div>${MOLD}</article>`;
}
function sombra(i) {
  const arte = i.cat === 'deuses' ? `<i class="cx-vulto" style="--img:url('${new URL(PATROCINADORES[i.id].retrato, document.baseURI).href}')"></i>` : i.cat === 'areas' ? `<i class="cx-fio" data-area="${i.id}"></i>` : i.cat === 'criaturas' || i.cat === 'chefes' ? telaBicho(i, 128) : icone(i);
  return `<li class="cx-sombra cx-s-${i.cat}" data-id="${i.id}"><span role="img" aria-label="${falta(i)}">${arte}</span>${i.preco ? `<small>${IC.essencia}${vezes(i.preco)}</small>` : ''}</li>`;
}
const plural = (t) => t.replace(/^(Aparece|Chega)\b/, '$1m').replace(/^Pode\b/, 'Podem').replace('deste deus', 'de cada deus');
function lista(L) {
  const G = new Map(); for (const i of L) if (!i.achado) { if (!G.has(i.dica)) G.set(i.dica, []); G.get(i.dica).push(i); }
  return L.filter((i) => i.achado).map(cartao).join('') + [...G].map(([dica, g]) => `<section class="cx-falta${g.length === 1 ? ' um' : ''}"><p>${g.length === 1 ? dica : plural(dica)}</p><ul>${g.map(sombra).join('')}</ul></section>`).join('');
}
// Quem vive na área: encontrados abrem o próprio verbete.
function genteHtml(save, id) {
  const a = AREAS[id], L = [...a.inimigos.filter((x) => INIMIGOS[x]).map((x) => criatura(save, INIMIGOS[x], a)), ...(CHEFES[a.chefe] ? [criatura(save, CHEFES[a.chefe], a, true)] : [])];
  return `<div class="cx-gente">${L.map((e) => (e.achado ? `<button data-cx="abrir" data-cat="${e.cat}" data-id="${e.id}" aria-haspopup="dialog">${telaBicho(e, 128)}<span>${e.nome}</span></button>` : `<div class="cx-sombra"><span role="img" aria-label="${e.chefe ? 'Chefe não encontrado' : 'Criatura não encontrada'}">${telaBicho(e, 128)}</span></div>`)).join('')}</div>`;
}
// O verbete inteiro.
function folhaHtml(save, i) {
  const par = (t, d) => `<div><dt>${t}</dt><dd>${d}</dd></div>`, d = PATROCINADORES[i.id], a = AREAS[i.cat === 'areas' ? i.id : i.area]; let arte, sub = i.sub, corpo = '';
  if (i.cat === 'deuses') {
    const n = nivelFavor(save, i.id), p = proximoFavor(save, i.id), m = MAGIAS[d.magia]; arte = figura(i); sub = i.linha; if (n >= 5) sub += `<br>${d.tituloN5}`;
    corpo = `<dl>${par('Magia inicial', `${m?.nome}. ${m?.desc ?? ''}`)}${par('Passiva', d.passiva)}${par('Missão', d.missao.texto(d.missao.facil))}</dl><h4>Favor</h4><div class="cx-favor"><span class="cx-gemas" role="img" aria-label="Favor ${n} de 5">${[0, 1, 2, 3, 4].map((k) => `<i class="${k < n ? 'tem' : ''}"></i>`).join('')}</span><span>${p ? `${Math.floor(p.pontos)}/${p.meta}` : 'Completo'}</span></div><p>${p ? `Próximo dom: ${p.texto.replace(/^Favor \d: /, '')}` : 'Todos os dons deste deus são seus.'}</p>`;
  } else if (i.cat === 'areas') {
    const ev = a.eventoTipico, E = EVENTOS[ev]; arte = telaArea(i); corpo = `<dl>${par(`Perigo: ${a.perigoNome}`, a.perigoDesc)}${E ? par(`Evento típico: ${a.eventos?.[ev] || E.nome}`, E.frase) : ''}</dl><h4>Quem vive aqui</h4>${genteHtml(save, i.id)}`;
  } else if (i.cat === 'criaturas' || i.cat === 'chefes') { arte = telaBicho(i, 640, 480); corpo = `<dl>${par('Como age', i.comp)}${i.cat === 'chefes' || i.area === 'torre' ? par('Onde', i.dica) : ''}</dl>`; } else {
    const A = ARQUETIPOS[i.arq]; arte = icone(i); corpo = `<dl>${par('Efeito', i.comp)}${A ? par(A.nome, `${A.desc[0].toUpperCase()}${A.desc.slice(1)}.`) : ''}${i.evento ? par('Runa de evento', 'O que vem depois dela vale só a partir dele.') : ''}${i.cat === 'runas' ? par('No Dardo Arcano', descrever(MAGIAS.dardo, [i.id])) : ''}</dl>${sinHtml(save, i)}`;
  }
  const mostra = i.cat === 'criaturas' || i.cat === 'chefes' || i.cat === 'areas' || i.cat === 'deuses' ? seloHtml(i) : '';
  return `<button class="cx-fechar" data-cx="fechar" aria-label="Fechar">${FECHAR}</button><div class="m-rola"><div class="cx-arte cx-a-${i.cat}">${arte}</div>${a || i.area === 'torre' ? `<i class="cx-fio" data-area="${i.area}"></i>` : ''}<div class="cx-miolo"><h3 id="cx-folha-t">${i.nome}</h3><p class="cx-sub">${sub}</p>${mostra}${i.origem ? `<p class="cx-origem">${i.origem}</p>` : ''}${corpo}</div></div>`;
}

// --- Desenho, uma vez por canvas -------------------------------------------------------------
const { retratoChefe } = ARTE_CHEFES; // desenho próprio dos chefes; sem ele, vale o carimbo comum
const FUNDO_OCULTO = '#5A4DA0';
// Os desenhos ficam guardados entre visitas: voltar a uma área só carimba. Os mais antigos saem quando passa do limite.
const GUARDA = 44, guardados = new Map(), chave = (c) => `${c.dataset.cxArea || c.dataset.cxBicho}|${c.width}|${c.dataset.cxOculto || ''}`;
function guardar(k, o) { guardados.delete(k); guardados.set(k, o); if (guardados.size > GUARDA) { const [v, x] = guardados.entries().next().value; guardados.delete(v); x.close?.(); } }
function carimbar(c) { // devolve false se ainda não há desenho
  const k = chave(c), o = guardados.get(k); if (!o) return false; guardar(k, o); if (!c.dataset.pronto) { c.getContext('2d', { willReadFrequently: true }).drawImage(o, 0, 0); c.dataset.pronto = 1; } return true; // imagem parada: em memória comum ela não vira camada própria
}
const pedido = (c, esc) => ({ k: chave(c), w: c.width, h: c.height, area: c.dataset.cxArea, id: c.dataset.cxBicho, chefe: !!c.dataset.cxChefe, oculto: !!c.dataset.cxOculto, esc });
// Roda na página ou no ajudante (por isso só usa o que recebe). M = módulos de arte; c = canvas do tamanho pedido.
function desenharNovo(c, { area, id, chefe, oculto }, M, arte, tinta) {
  const g = c.getContext('2d');
  if (area) { // a própria arena, reduzida: portal, parede e começo do piso
    const k = 0.8, a = M.construirArena(M.paletaDaArea(area), k), h = 525 * k; g.drawImage(a, 0, (M.TOPO - 112) * k, 900 * k, h, 0, 0, c.width, c.height); a.width = a.height = 0; return;
  }
  const L = Math.ceil(Math.max(c.width, c.height) * (chefe ? 1.3 : 1)), o = document.createElement('canvas'); o.width = o.height = L; const q = o.getContext('2d', { willReadFrequently: true });
  if (chefe && M.retratoChefe) M.retratoChefe(q, id, L, oculto);
  else if (M.TIPOS_DESENHADOS.includes(id)) M.desenharBicho(o, arte, id, false);
  else { const x = L / 2; q.fillStyle = '#FFD76B'; q.beginPath(); q.moveTo(x, x * 0.3); q.lineTo(x * 1.5, x); q.lineTo(x, x * 1.7); q.lineTo(x * 0.5, x); q.fill(); } // ainda sem arte: a gema da torre
  const px = q.getImageData(0, 0, L, L).data; let x0 = L, y0 = L, x1 = 0, y1 = 0; for (let y = 0; y < L; y += 2) for (let x = 0; x < L; x += 2) if (px[(y * L + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 <= x0) return; x0 = Math.max(0, x0 - 3); y0 = Math.max(0, y0 - 3); const w = Math.min(L, x1 + 4) - x0, h = Math.min(L, y1 + 4) - y0, k = Math.min(c.width / w, c.height / h) * 0.97; // a figura inteira, do tamanho que couber, com os pés no mesmo chão
  g.imageSmoothingQuality = 'high'; g.drawImage(o, x0, y0, w, h, (c.width - w * k) / 2, (c.height - h * k) * 0.5, w * k, h * k); o.width = o.height = 0;
  if (oculto) { g.globalCompositeOperation = 'source-in'; g.fillStyle = tinta; g.fillRect(0, 0, c.width, c.height); }
}
// Ajudante: desenha fora da linha principal, para a troca de página nunca engasgar. Sem ele (navegador antigo), a página desenha, só que parada.
const FALHA = { sim: false };
function criarAjudante() {
  if (FALHA.sim || !globalThis.Worker || !globalThis.OffscreenCanvas?.prototype.transferToImageBitmap) return null;
  const u = (n) => JSON.stringify(new URL(`../arte/${n}.js`, import.meta.url).href);
  const fonte = `self.document={createElement:()=>new OffscreenCanvas(1,1)};self.HTMLCanvasElement=OffscreenCanvas;
const pronto=Promise.all([import(${u('arena')}),import(${u('inimigos')}),import(${u('criaturas_chefes')})]).then(([a,b,c])=>({...a,...b,...c}));const artes={};${desenharNovo}
onmessage=async({data:p})=>{try{const M=await pronto;const e=p.w>400?p.esc*3:p.esc,arte=artes[e]||=Object.assign(new M.ArteInimigos(),{esc:e});const c=new OffscreenCanvas(p.w,p.h);desenharNovo(c,p,M,arte,${JSON.stringify(FUNDO_OCULTO)});const b=c.transferToImageBitmap();postMessage({k:p.k,b},[b])}catch(e){postMessage({k:p.k,erro:String(e)})}}`;
  try { const end = URL.createObjectURL(new Blob([fonte], { type: 'text/javascript' })), w = new Worker(end, { type: 'module' }); setTimeout(() => URL.revokeObjectURL(end), 5000); return w; } catch { FALHA.sim = true; return null; }
}

// --- Montagem ----------------------------------------------------------------------------------
const lembra = { cat: 0, area: {} }; // onde o livro ficou aberto nesta visita ao jogo; cada capítulo guarda o id da sua área
export function montarCodex(container, app, { reduzido, som } = {}) {
  if (!document.querySelector('link[href*="codex.css"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('../../css/codex.css', import.meta.url).href; document.head.append(l); }
  if (!document.getElementById('cx-motivos')) { const e = document.createElement('style'); e.id = 'cx-motivos'; e.textContent = estiloMotivos(); document.head.append(e); }
  const calmo = () => (typeof reduzido === 'function' ? !!reduzido() : reduzido ?? movimentoReduzido(app.save.config)), tocar = (n) => (typeof som === 'function' ? som(n) : app.som?.tocar?.(n));
  const raiz = document.createElement('section'); raiz.className = 'cx'; raiz.setAttribute('aria-label', 'Códex'); container.append(raiz);
  let livro = null, caps = [], dados = {}, vivo = true, pilha = [], folha = null, deOnde = null;
  // Fila de desenhos, um por vez, o que está à vista primeiro. Na linha principal, nada é pintado com o dedo na tela ou a página andando.
  let calmaEm = 0, vez = 0, ajuda = null, espera = null, vigia = 0; const fila = new Set(), PAUSA = 340, agitar = () => { calmaEm = performance.now() + PAUSA; }, ocio = globalThis.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 500 }) : (f) => setTimeout(f, 30);
  const olho = new IntersectionObserver((L) => { for (const e of L) e.target.cxVe = e.isIntersecting; }, { rootMargin: '60px 0px' });
  const largar = (c) => { fila.delete(c); olho.unobserve(c); }, dispensar = () => { clearTimeout(vigia); ajuda?.terminate(); ajuda = espera = null; };
  const desistir = (e) => { console.warn('códex: desenho na linha principal', e?.message || e || ''); FALHA.sim = true; const c = espera; dispensar(); if (c) { fila.add(c); olho.observe(c); } seguir(); };
  const chegou = ({ data }) => { clearTimeout(vigia); const c = espera; espera = null; if (data.erro) { if (c) espera = c; desistir(data.erro); return; } guardar(data.k, data.b); if (!vivo) return; if (c?.isConnected) carimbar(c); seguir(); };
  const aqui = (c) => { const o = document.createElement('canvas'), p = pedido(c, 0); o.width = p.w; o.height = p.h; try { desenharNovo(o, p, { construirArena, paletaDaArea, TOPO, retratoChefe, desenharBicho, TIPOS_DESENHADOS }, app.render.bichos, FUNDO_OCULTO); } catch (e) { console.warn('códex', e); } guardar(p.k, o); carimbar(c); };
  const seguir = () => {
    clearTimeout(vez); vez = 0; if (!vivo || espera) return;
    let c = null; for (const x of fila) { if (!x.isConnected || carimbar(x)) { largar(x); continue; } if (x.cxVe) { c = x; break; } c ||= x; }
    if (!c) { if (ajuda) vigia = setTimeout(dispensar, 8000); return; } // parado, o ajudante devolve a memória
    if (!ajuda && (ajuda = criarAjudante())) { ajuda.onmessage = chegou; ajuda.onerror = desistir; }
    if (ajuda) { clearTimeout(vigia); largar(c); espera = c; ajuda.postMessage(pedido(c, app.render.bichos.esc || 2)); vigia = setTimeout(desistir, 9000, 'sem resposta'); return; }
    const falta = calmaEm - performance.now(); if (falta > 0) { vez = setTimeout(seguir, falta + 10); return; }
    largar(c); aqui(c); vez = setTimeout(() => ocio(seguir), c.cxVe ? 0 : 60);
  };
  const telas = (el) => { for (const c of el.querySelectorAll('canvas')) if (!carimbar(c)) { fila.add(c); olho.observe(c); } if (!vez && !espera && fila.size) vez = setTimeout(seguir, 20); }; // 20 ms: o observador já disse o que está à vista
  const paginasDe = (cat) => [...ORDEM_AREAS.map((id) => AREAS[id]), ...(cat.id === 'criaturas' ? [TORRE] : [])];

  function montarCapitulo(k, el) {
    const cat = CATEGORIAS[k], itens = dados[cat.id] ||= verbetes(app.save, cat.id), p = progresso(itens), cap = caps[k] = { cat, el, itens, busca: '', filtro: 'achados', procura: false, pager: null };
    el.innerHTML = `<header class="cx-capa"><h3>${cat.nome}</h3><p>${p.tem} de ${p.total}</p></header>
      <div class="cx-busca"><div class="cx-filtros" role="group" aria-label="Filtro">${FILTROS.map(([id, n]) => `<button data-cx="filtro" data-id="${id}" aria-pressed="${id === cap.filtro}">${n}</button>`).join('')}</div><label hidden><input type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Buscar em ${cat.nome}" aria-label="Buscar em ${cat.nome}"></label><button class="cx-lupa" data-cx="lupa" aria-label="Buscar" aria-expanded="false">${LUPA}</button></div><div class="cx-corpo"></div>`;
    el.querySelector('input').addEventListener('input', (e) => { clearTimeout(cap.t); cap.t = setTimeout(() => { if (!vivo) return; cap.busca = e.target.value; corpo(cap); }, 140); });
    corpo(cap);
  }
  function corpo(cap) {
    const { cat, itens } = cap, el = cap.el.querySelector('.cx-corpo'), q = cap.busca.trim(); cap.pager?.destruir(); cap.pager = null; for (const c of el.querySelectorAll('canvas')) largar(c);
    const L = q ? filtrar(itens, q) : filtrar(itens, '', cap.filtro); // a busca olha o capítulo inteiro
    if (L.length && !q && cat.porArea && (cap.filtro === 'achados' || (cap.filtro === 'todos' && cat.id === 'criaturas'))) { porArea(cap, el, L); return; } // em Áreas e Chefes cada página teria um item só: os que faltam ficam juntos numa lista
    el.innerHTML = `<div class="m-rola cx-lista">${L.length ? lista(L) : vazio(cap, q)}</div>`; telas(el);
  }
  function vazio({ filtro, itens }, q) {
    const [t, d, ir] = q ? ['Nada com esse nome', 'Talvez seja algo que você ainda não encontrou.', ''] : filtro === 'achados' ? ['Página em branco', 'O que você encontrar na torre aparece aqui.', 'faltam'] : ['Capítulo completo', `Os ${itens.length} verbetes já são seus.`, 'achados'];
    return `<div class="cx-vazio">${IC.codex}<h4>${t}</h4><p>${d}</p>${q ? '<button data-cx="lupa">Limpar busca</button>' : `<button data-cx="filtro" data-id="${ir}">${ir === 'faltam' ? 'Ver os que faltam' : 'Ver os encontrados'}</button>`}</div>`;
  }
  function porArea(cap, el, L) {
    const P = paginasDe(cap.cat).filter((a) => L.some((x) => x.area === a.id)), meu = lembra.area[cap.cat.id], ini = Math.max(0, P.findIndex((a) => (meu ? a.id === meu : L.some((x) => x.achado && x.area === a.id))));
    el.innerHTML = `<div class="pager cx-areas" data-pager><div class="cx-faixa"${P.length < 2 ? ' data-so' : ''}><button data-cx="passo" data-d="-1" aria-label="Área anterior">${SETA(-1)}</button><div><strong aria-live="polite"></strong><div class="pg-pontos" data-pg-pontos></div></div><button data-cx="passo" data-d="1" aria-label="Próxima área">${SETA(1)}</button></div><i class="cx-fio" aria-hidden="true"></i><div class="pg-trilho">${P.map(() => '<section class="pg-pagina" data-preguica></section>').join('')}</div></div>`;
    const faixa = (i) => { const a = P[i], f = el.querySelector('.cx-faixa'); f.querySelector('strong').textContent = a !== TORRE && (cap.cat.id === 'areas' || !areaVista(app.save, a.id)) ? `Tradição ${a.cultura.toLowerCase()}` : a.nome; el.querySelector('.cx-fio').dataset.area = a.id; f.querySelector('[data-d="-1"]').disabled = !i; f.querySelector('[data-d="1"]').disabled = i === P.length - 1; };
    faixa(ini);
    cap.pager = new Pager(el.firstElementChild, { pagina: ini, reduzido: calmo, aoMudar: (i) => { agitar(); faixa(i); lembra.area[cap.cat.id] = P[i].id; tocar('toque'); },
      aoMontar: (i, pg) => { const a = P[i]; pg.innerHTML = `<div class="m-rola cx-pagina">${lista(L.filter((x) => x.area === a.id))}${cap.cat.id === 'areas' ? genteHtml(app.save, a.id) : a === TORRE ? `<p class="cx-nota"><b>${ELITE.nome}.</b> ${ELITE.desc}</p>` : ''}</div>`; telas(pg); } });
  }
  function filtro(cap, id) { cap.filtro = id; for (const f of cap.el.querySelectorAll('.cx-filtros button')) f.setAttribute('aria-pressed', f.dataset.id === id); corpo(cap); }
  function procurar(cap, sim) { // a lupa troca os filtros pelo campo; fechar devolve tudo como estava
    const r = cap.el.querySelector('label'), b = cap.el.querySelector('.cx-lupa'), i = r.firstElementChild; clearTimeout(cap.t); r.hidden = !sim; cap.el.querySelector('.cx-filtros').hidden = sim; b.innerHTML = sim ? FECHAR : LUPA; b.setAttribute('aria-expanded', sim); b.setAttribute('aria-label', sim ? 'Fechar a busca' : 'Buscar');
    if (sim) i.focus(); else { i.value = ''; if (cap.busca) { cap.busca = ''; corpo(cap); } b.focus({ preventScroll: true }); }
  }
  // Folha: o verbete inteiro por cima do livro. `pilha` guarda o caminho (da área para a criatura e de volta).
  function pintarFolha() {
    for (const c of folha?.querySelectorAll('canvas') || []) largar(c);
    const i = pilha.at(-1), livroEl = raiz.firstElementChild;
    if (!i) { folha?.remove(); folha = null; livroEl.inert = false; if (deOnde?.isConnected) deOnde.focus({ preventScroll: true }); deOnde = null; return; }
    if (!folha) { folha = document.createElement('section'); folha.className = 'cx-folha'; folha.tabIndex = -1; folha.dataset.semDeslize = ''; folha.setAttribute('role', 'dialog'); folha.setAttribute('aria-labelledby', 'cx-folha-t'); raiz.append(folha); livroEl.inert = true; }
    folha.style.setProperty('--cx', i.cor); folha.innerHTML = folhaHtml(app.save, i); folha.focus({ preventScroll: true }); telas(folha);
  }
  function verFolha(cat, id, de) { const i = (dados[cat] ||= verbetes(app.save, cat)).find((x) => x.id === id); if (!i?.achado) return; if (!pilha.length) deOnde = de; pilha.push(i); tocar('toque'); pintarFolha(); }
  function voltarFolha() { pilha.pop(); tocar('toque'); pintarFolha(); }
  function abrir(k) {
    livro?.destruir(); caps.forEach((c) => { clearTimeout(c?.t); c?.pager?.destruir(); }); olho.disconnect(); fila.clear(); caps = []; dados = {}; pilha = []; folha = deOnde = null; raiz.dataset.moldura = app.save.equipado?.moldura || '';
    raiz.innerHTML = `<div class="pager cx-livro" data-pager><div class="pg-abas cx-abas" data-pg-abas data-sem-deslize aria-label="Capítulos">${CATEGORIAS.map((c, i) => `<button data-pg="${i}">${c.nome}</button>`).join('')}</div><div class="pg-trilho">${CATEGORIAS.map(() => '<section class="pg-pagina cx-cap" data-preguica></section>').join('')}</div></div>`;
    livro = new Pager(raiz.firstElementChild, { pagina: k, reduzido: calmo, aoMudar: (i) => { agitar(); lembra.cat = i; if (raiz.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') document.activeElement.blur(); tocar('toque'); }, aoMontar: montarCapitulo });
  }
  raiz.addEventListener('pointerdown', agitar, { passive: true }); raiz.addEventListener('pointermove', agitar, { passive: true });
  raiz.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cx]'); if (!b || b.disabled) return; const cap = caps[livro.indice], a = b.dataset.cx;
    if (a === 'abrir') verFolha(b.dataset.cat, b.dataset.id, b);
    else if (a === 'fechar') voltarFolha();
    else if (!cap) return;
    else if (a === 'passo') cap.pager?.ir(cap.pager.indice + +b.dataset.d);
    else { tocar('toque'); if (a === 'lupa') procurar(cap, cap.el.querySelector('label').hidden); else filtro(cap, b.dataset.id); }
  });
  raiz.addEventListener('keydown', (e) => {
    if (folha) { if (e.key === 'Escape') { e.preventDefault(); voltarFolha(); } e.stopPropagation(); return; }
    if (e.target.tagName === 'INPUT') { e.stopPropagation(); if (e.key === 'Enter') e.target.blur(); else if (e.key === 'Escape') procurar(caps[livro.indice], false); } // digitar não aciona atalhos do jogo
  });
  abrir(lembra.cat);
  return { destruir() { vivo = false; clearTimeout(vez); fila.clear(); dispensar(); livro.destruir(); caps.forEach((c) => { clearTimeout(c?.t); c?.pager?.destruir(); }); olho.disconnect(); raiz.remove(); }, atualizar() { abrir(livro.indice); } };
}
const SETA = (d) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`;
const FECHAR = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const LUPA = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/></svg>';
