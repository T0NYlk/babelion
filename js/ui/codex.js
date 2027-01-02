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
export function areaVista(save, id) { const a = AREAS[id], v = save.vistos || []; return v.includes(id) || [...a.inimigos, a.chefe].some((x) => v.includes(x) || save.contagem?.[x] > 0); } // saves antigos não registravam a área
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
      preco: !achado && m.preco && !magiaLiberada(save, m.id) ? m.preco : 0,
      dica: !d && !magiaLiberada(save, m.id) ? 'À venda na loja.' : i === 0 ? `É a magia inicial de ${d.nome}: firme o pacto para recebê-la.` : d && !magiaLiberada(save, m.id) ? `Chega com Favor ${i === 1 ? 2 : 4} de ${d.nome}.` : 'Pode surgir ao subir de nível.' };
  });
  if (cat === 'runas') return Object.values(RUNAS).map((r) => {
    const d = PATROCINADORES[r.tematica], achado = viu(r.id);
    return { id: r.id, cat, nome: r.nome, sub: `Runa ${r.raridade}${d ? ` de ${d.nome}` : ''}`, cor: r.cor, achado, selo: achado ? 'Encontrada' : '', deus: r.tematica, evento: r.evento, comp: r.desc, origem: '', extra: r.evento ? 'runa de evento' : '', preco: !achado && !d && r.preco && !runaLiberada(save, r.id) ? r.preco : 0,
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
// faixa = [largura do módulo, desenho em 12 de altura]; arco = topo da janela do cartão, numa caixa 100x100 esticada, de (0,100) a (100,100).
const V = (d, cor, extra = '') => `<path d="${d}" fill="${cor}" ${extra}/>`, F = (d, cor, l = 1.6) => `<path d="${d}" fill="none" stroke="${cor}" stroke-width="${l}"/>`, O = (x, y, r, cor) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${cor}"/>`, Q = (x, y, w, h, cor) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${cor}"/>`;
const ponto = () => { let s = ''; for (let x = 0; x < 12; x++) for (let y = 0; y < 6; y++) { const d = Math.abs(x - 6) + Math.abs(y - 3); if (d === 3 || d === 0) s += Q(x * 2 + 0.2, y * 2 + 0.2, 1.6, 1.6, '#E8566C'); else if (d === 6 || (d === 1 && y === 3)) s += Q(x * 2 + 0.2, y * 2 + 0.2, 1.6, 1.6, '#F5EFE0'); } return s; };
const MOTIVOS = {
  akan: { arco: 'M0 100V40C0 12 20 16 30 6C38 -2 62 -2 70 6C80 16 100 12 100 40V100', faixa: [48, [0, 1, 2, 3].map((k) => Q(k * 6, 0, 3, 12, ['#F0B93A', '#C4472F', '#3F8F55', '#F0B93A'][k])).join('') + [0, 1, 2].map((k) => Q(24 + k * 4, k * 4, 24 - k * 8, 2.4, ['#F0B93A', '#C4472F', '#F0B93A'][k]) ).join('') + Q(24, 9.6, 24, 2.4, '#3F8F55')] },
  xintoista: { arco: 'M0 100V46H5V26H0V0C22 12 78 12 100 0V26H95V46H100V100', faixa: [24, O(0, 13, 12, '#8E2F3C') + O(24, 13, 12, '#8E2F3C') + [12, 9, 5.5, 2.5].map((q, k) => O(12, 13, q, k % 2 ? '#C9455A' : '#FFC9D6')).join('')] },
  mexica: { arco: 'M0 100V66H8V44H16V22H26V0H74V22H84V44H92V66H100V100', faixa: [24, V('M0 12H12V2.500H9V5H6V7.500H3V10H0Z', '#2A8F89') + F('M14 12V2H22.500V8.500H18V5.500', '#5FF0DC', 2)] },
  nordica: { arco: 'M0 100V62L44 8L40 0H46L50 4L54 0H60L56 8L100 62V100', faixa: [24, F('M0 1L12 11L24 1', '#4C6FA8', 2.4) + F('M0 11L12 1L24 11', '#A8F0D8', 2) + V('M12 4.200l1.800 1.800-1.800 1.800-1.800-1.800zM0 4.200l1.800 1.800L0 7.800zM24 4.200v3.600L22.200 6z', '#F5EFE0')] },
  brasileira: { arco: 'M0 100V64C0 26 34 24 50 0C66 24 100 26 100 64V100', faixa: [30, V('M1 6C5 .5 13 .5 18 6C13 11.500 5 11.500 1 6Z', '#5FA860') + F('M2 6H17M6 6l3-3M6 6l3 3M11 6l2.500-2.500M11 6l2.500 2.500', '#14211A', 1) + O(21, 6, 2, '#FFB067') + O(25.5, 6, 2, '#F5EFE0') + O(29.8, 6, 1.6, '#B0602F')] },
  grega: { arco: 'M0 100V68H4V50H0V42L50 0L100 42V50H96V68H100V100', faixa: [16, F('M0 11H13.500V1.500H3V8H9.500V5', '#F5EFE0', 1.7) + F('M13 11H16', '#F5EFE0', 1.7)] },
  egipcia: { arco: 'M0 100V46H6C6 26 4 12 0 0H100C96 12 94 26 94 46H100V100', faixa: [28, V('M14 0C17.500 4 17.500 9 14 12C10.500 9 10.500 4 14 0Z', '#3FD0C0') + V('M6 2C11 4 13 8 13.500 12C8 11.500 5 8 6 2ZM22 2C17 4 15 8 14.500 12C20 11.500 23 8 22 2Z', '#E8B84B') + O(0, 6, 3, '#C1483A') + O(28, 6, 3, '#C1483A')] },
  hindu: { arco: 'M0 100V70C0 58 8 56 10 50C10 38 20 36 25 32C27 18 42 16 50 0C58 16 73 18 75 32C80 36 90 38 90 50C92 56 100 58 100 70V100', faixa: [20, V('M0 12C0 6 6 4.500 10 0C14 4.500 20 6 20 12Z', '#D0578F') + V('M4.500 12C4.500 8.500 8 7 10 4.500C12 7 15.500 8.500 15.500 12Z', '#FFC74A') + O(0, 2.5, 1.6, '#FFC74A') + O(20, 2.5, 1.6, '#FFC74A')] },
  mesopotamica: { arco: 'M0 100V0H8V14H16V28H26V14H34V0H42V14H46V28H54V14H58V0H66V14H74V28H84V14H92V0H100V100', faixa: [24, Array.from({ length: 8 }, (_, k) => `<ellipse cx="12" cy="2.800" rx="1.500" ry="2.600" fill="${k % 2 ? '#F5EFE0' : '#E8B84B'}" transform="rotate(${k * 45} 12 6)"/>`).join('') + O(12, 6, 1.5, '#5B9BFF') + Q(0, 0, 3, 12, '#5B9BFF') + Q(1, 0, 1, 12, '#E8B84B') + Q(21, 0, 3, 12, '#5B9BFF') + Q(22, 0, 1, 12, '#E8B84B')] },
  celta: { arco: 'M0 100C0 40 20 0 50 0S100 40 100 100', faixa: [24, [['M0 3C6 3 6 9 12 9S18 3 24 3', '#B8F58A'], ['M0 9C6 9 6 3 12 3S18 9 24 9', '#F5EFE0'], ['M12 9C18 9 18 3 24 3', '#B8F58A']].map(([d, c]) => F(d, '#14201C', 4.6) + F(d, c, 2.2)).join('')] },
  polinesia: { arco: 'M0 100V0C10 30 30 34 50 4C70 34 90 30 100 0V100', faixa: [24, V('M0 12L6 1L12 12Z', '#FF7A45') + V('M12 12L18 1L24 12Z', '#F5EFE0') + V('M3 12L6 6.500L9 12ZM15 12L18 6.500L21 12Z', '#1B1A26') + V('M6 0H18L12 9Z', '#1F8FA8')] },
  eslava: { arco: 'M0 100V76C0 44 36 44 45 20C48 12 49 6 50 0C51 6 52 12 55 20C64 44 100 44 100 76V100', faixa: [24, ponto()] },
  torre: { arco: 'M0 100V60C0 22 26 20 50 0C74 20 100 22 100 60V100', faixa: [24, V('M12 0L18 6L12 12L6 6Z', '#5B2EE5') + F('M12 1L17 6L12 11L7 6Z', '#E8B84B', 1.3) + V('M0 3L3 6L0 9ZM24 3V9L21 6Z', '#2EC4B6')] },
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
  let s = ''; const estica = 'preserveAspectRatio="none"';
  for (const [id, m] of Object.entries(MOTIVOS)) { // regras já prontas, sem var(): com SVG dentro de variável o navegador relê o texto todo a cada cartão
    const { brilho } = (AREAS[id] || TORRE).cores, fx = url(m.faixa[0], 12, m.faixa[1]), alvo = `.cx-cartao[data-area=${id}]`, arco = url(100, 100, V(m.arco + 'Z', '#000'), estica), fio = url(100, 100, `<path d="${m.arco}" fill="none" stroke="${brilho}" stroke-width="4" vector-effect="non-scaling-stroke"/>`, estica), cor = `linear-gradient(${brilho} 0 0)`, risco = `linear-gradient(${brilho}A6 0 0)`;
    s += `${alvo}::after{background:${fx} 50% 0/${m.faixa[0]}px 12px round no-repeat,${fx} 50% 100%/${m.faixa[0]}px 12px round no-repeat,${risco} 0 13px/100% 1px no-repeat,${risco} 0 calc(100% - 13px)/100% 1px no-repeat}${alvo} .cx-tapete{background:${fx} 50% 50%/${m.faixa[0] * 2}px 24px}`;
    for (const [q, h] of [['', 44], ['.cx-chefe', 78], ['.cx-area', 78]]) s += `${alvo}${q} .cx-janela{mask:${arco} 0 0/100% ${h}px no-repeat,linear-gradient(#000 0 0) 0 100%/100% calc(100% - ${h - 1}px) no-repeat}${alvo}${q} .cx-janela::after{background:${fio} 0 0/100% ${h}px no-repeat,${cor} 0 100%/2px calc(100% - ${h}px) no-repeat,${cor} 100% 100%/2px calc(100% - ${h}px) no-repeat,${cor} 0 100%/100% 2px no-repeat}`;
  }
  for (const [id, { b: [w, d], c }] of Object.entries(MOLDURAS)) {
    const canto = (t, p) => `${url(40, 40, `<g transform="${t}">${c}</g>`)} ${p}/40px 40px no-repeat`, h = (t, p) => `${url(w, 7, `<g transform="${t}">${d}</g>`)} ${p}/${w}px 7px round no-repeat`, v = (t, p) => `${url(7, w, `<g transform="${t}">${d}</g>`)} ${p}/7px ${w}px no-repeat round`;
    s += `.cx[data-moldura=${id}] .cx-mold{background:${id === 'molduraPacto' ? `${url(40, 40, CERA)} calc(100% - 5px) calc(100% - 4px)/38px 38px no-repeat,` : ''}${[canto('', '0 0'), canto('matrix(-1 0 0 1 40 0)', '100% 0'), canto('matrix(1 0 0 -1 0 40)', '0 100%'), canto('matrix(-1 0 0 -1 40 40)', '100% 100%'), h('', '0 0'), h('matrix(1 0 0 -1 0 7)', '0 100%'), v('matrix(0 1 1 0 0 0)', '0 0'), v('matrix(0 1 -1 0 7 0)', '100% 0')].join(',')}}`;
  }
  return s;
}

// --- HTML dos cartões -------------------------------------------------------------------
const seloHtml = (i) => (i.achado || i.preco ? `<p class="cx-selo${i.derrotado ? ' ouro' : ''}${i.achado ? '' : ' venda'}"><i aria-hidden="true"></i>${i.achado ? i.selo : 'À venda na loja'}</p>` : '');
const nomeHtml = (i) => (i.achado ? i.nome : i.cat === 'deuses' || i.cat === 'chefes' ? 'Não encontrado' : 'Não encontrada');
const QUE = '<b class="cx-que" aria-hidden="true">?</b>'; // pequeno, no canto: a silhueta fica limpa
const tintas = (i) => { const c = (AREAS[i.area] || TORRE).cores; return `--cx:${i.cor};--c1:${c.chao};--c2:${c.chao2};--cl:${c.linha}`; };
const motivo = (i) => `data-area="${i.area}"`; // liga a moldura da cultura
const MOLD = '<i class="cx-mold" aria-hidden="true"></i>'; // só aparece com uma moldura equipada
const telaBicho = (i, px) => (TIPOS_DESENHADOS.includes(i.id) || i.chefe || i.id === 'mensageiro' ? `<canvas width="${px}" height="${px}" data-cx-bicho="${i.id}" data-cx-chefe="${i.chefe ? 1 : ''}" data-cx-oculto="${i.achado ? '' : 1}" aria-hidden="true"></canvas>` : `<span class="cx-semarte">${IC.torre}</span>`) + (i.achado ? '' : QUE);
const textoHtml = (i) => (i.achado ? `${i.origem ? `<p class="cx-origem">${i.origem}</p>` : ''}<p>${i.comp}</p>` : i.preco ? `<p class="cx-dica">Custa ${vezes(i.preco)} de essência. Depois de comprada, pode surgir ao subir de nível.</p>` : `<p class="cx-dica">${i.dica}</p>`);
const duplaHtml = (L) => { const v = L.filter((r) => r !== '?'); return v.length === 2 ? v.join(' + ') : v.length ? `${v[0]} + uma runa não encontrada` : 'duas runas não encontradas'; };
const sinHtml = (save, i) => { const L = sinergiasDoVerbete(save, i); return L.length ? `<div class="cx-sin"><h4>${i.cat === 'magias' ? 'Sinergias que combinam' : 'Sinergias'}</h4>${L.map((s) => `<p><b>${s.nome}</b> ${i.cat === 'magias' ? duplaHtml(s.com) : `com ${s.com[0] === '?' ? 'uma runa não encontrada' : s.com[0]}`}. <span>${s.desc}</span></p>`).join('')}</div>` : ''; };

function cartaoBicho(i) { return `<article class="cx-cartao cx-bicho${i.achado ? '' : ' oculto'}" ${motivo(i)} style="${tintas(i)}"><div class="cx-janela">${telaBicho(i, 288)}</div><div class="cx-texto"><h4 class="cx-nome">${nomeHtml(i)}</h4>${seloHtml(i)}${textoHtml(i)}</div>${MOLD}</article>`; }
function cartaoChefe(i) { return `<article class="cx-cartao cx-chefe${i.achado ? '' : ' oculto'}" ${motivo(i)} style="${tintas(i)}"><div class="cx-janela">${telaBicho(i, 560)}</div><div class="cx-texto"><h4 class="cx-nome">${nomeHtml(i)}</h4>${i.achado ? `<p class="cx-titulo">${i.sub}</p>` : ''}${seloHtml(i)}${textoHtml(i)}</div>${MOLD}</article>`; }
function cartaoIcone(save, i) {
  const ic = i.cat === 'magias' ? iconeMagia(i.id) : i.cat === 'runas' ? iconeRuna(i.id) : iconeReliquia(i.id), A = ARQUETIPOS[i.arq], tags = i.cat === 'magias' ? [A && `<b>${A.nome}</b>${A.desc}`] : i.evento ? ['<b>Runa de evento</b>o que vem depois dela vale só a partir dele'] : [];
  const ex = i.cat === 'runas' && i.achado ? `<p class="cx-ex"><b>No Dardo Arcano:</b> ${descrever(MAGIAS.dardo, [i.id])}</p>` : '';
  return `<article class="cx-cartao cx-item${i.achado ? '' : ' oculto'}" style="--cx:${i.cor}"><div class="cx-janela"><span class="cx-icone">${ic}</span>${i.achado ? '' : QUE}${i.deus ? `<em class="cx-dono" aria-hidden="true">${emblema(i.deus)}</em>` : ''}</div><div class="cx-texto"><h4 class="cx-nome">${nomeHtml(i)}</h4>${i.achado && i.cat !== 'reliquias' ? `<p class="cx-titulo">${i.sub}</p>` : ''}${seloHtml(i)}${textoHtml(i)}${i.achado ? tags.filter(Boolean).map((t) => `<p class="cx-tag">${t}</p>`).join('') + ex + sinHtml(save, i) : ''}</div>${MOLD}</article>`;
}
function cartaoDeus(save, i) {
  const d = PATROCINADORES[i.id], n = nivelFavor(save, i.id), p = proximoFavor(save, i.id), m = MAGIAS[d.magia], lin = (ic, r, t) => `<li><span>${ic}</span><p><b>${r}</b>${t}</p></li>`;
  return `<article class="cx-cartao cx-deus${i.achado ? '' : ' oculto'}${n >= 5 ? ' ouro' : ''}" style="--cx:${d.corClara};--cd:${d.cor}"><div class="cx-palco"><span class="cx-halo"></span>${i.achado ? `<img src="${d.retrato}" alt="" loading="lazy" decoding="async" style="object-position:${enquadrar(d.foco)}">` : `<i class="cx-sombra" style="--img:url('${new URL(d.retrato, document.baseURI).href}');--foco:${enquadrar(d.foco)}"></i>${QUE}`}<div class="cx-fita"><h4 class="cx-nome">${nomeHtml(i)}</h4>${i.achado ? `<p class="cx-titulo">${n >= 5 ? d.tituloN5 : i.sub}</p>` : ''}${seloHtml(i)}</div></div>
    <div class="cx-texto">${i.achado ? `<p class="cx-origem">${i.origem}</p><ul class="cx-dados">${lin(iconeMagia(d.magia), 'Magia inicial', `${m?.nome}. ${m?.desc ?? ''}`)}${lin(emblema(i.id), 'Passiva', d.passiva)}${lin(IC.missao, 'Missão', d.missao.texto(d.missao.facil))}</ul>
    <div class="cx-favor"><span class="cx-gemas" role="img" aria-label="Favor ${n} de 5">${[0, 1, 2, 3, 4].map((k) => `<i class="${k < n ? 'tem' : k === n ? 'prox' : ''}"></i>`).join('')}</span><span>${p ? `${Math.floor(p.pontos)}/${p.meta}` : 'Completo'}</span><p>${p ? `<b>Próximo:</b> ${p.texto.replace(/^Favor \d: /, '')}` : 'Todos os dons deste deus são seus.'}</p></div>` : `<p class="cx-dica">${i.dica}</p>`}</div>${MOLD}</article>`;
}
function cartaoArea(save, i) {
  const a = AREAS[i.id], ev = a.eventoTipico, E = EVENTOS[ev], dentro = [...a.inimigos, a.chefe].map((id) => (INIMIGOS[id] ? criatura(save, INIMIGOS[id], a) : CHEFES[id] ? criatura(save, CHEFES[id], a, true) : null)).filter(Boolean);
  return `<article class="cx-cartao cx-area${i.achado ? '' : ' oculto'}" ${motivo(i)} style="${tintas(i)}"><div class="cx-janela">${i.achado ? `<canvas width="720" height="420" data-cx-area="${i.id}" aria-hidden="true"></canvas>` : `<span class="cx-tapete"></span>${QUE}`}</div><div class="cx-texto"><h4 class="cx-nome">${nomeHtml(i)}</h4>${i.achado ? `<p class="cx-titulo">${i.sub}</p>` : ''}${seloHtml(i)}
    ${i.achado ? `<p class="cx-origem">${i.origem}</p><dl class="cx-fatos"><div><dt>Perigo: ${a.perigoNome}</dt><dd>${a.perigoDesc}</dd></div>${E ? `<div><dt>Evento típico: ${a.eventos?.[ev] || E.nome}</dt><dd>${E.frase}</dd></div>` : ''}</dl>` : `<p class="cx-dica">${i.dica}</p>`}
    <div class="cx-gente">${dentro.map((e) => `<button data-cx="ver" data-cat="${e.cat}" data-area="${i.id}" class="${e.achado ? '' : 'oculto'}${e.chefe ? ' chefe' : ''}" aria-label="${e.achado ? e.nome : 'Não encontrado'}${e.chefe ? ', chefe' : ''}. Abrir">${telaBicho(e, 128)}<span>${e.achado ? e.nome : e.chefe ? 'Chefe' : 'Criatura'}</span></button>`).join('')}</div></div>${MOLD}</article>`;
}
// `foco` é o centro do rosto; no palco largo do cartão ele deve cair a 42% da altura, sem cortar a cabeça.
function enquadrar(foco) { const [x, y] = foco.split(' ').map(parseFloat); return `${x}% ${Math.round(Math.max(0, Math.min(1, (y / 100 * 1.83 - 0.42) / 0.83)) * 100)}%`; }
const cartao = (save, i) => (i.cat === 'deuses' ? cartaoDeus(save, i) : i.cat === 'areas' ? cartaoArea(save, i) : i.cat === 'chefes' ? cartaoChefe(i) : i.cat === 'criaturas' ? cartaoBicho(i) : cartaoIcone(save, i));

// --- Desenho, uma vez por canvas -------------------------------------------------------------
const { retratoChefe } = ARTE_CHEFES; // desenho próprio dos chefes; sem ele, vale o carimbo comum
const FUNDO_OCULTO = '#6A5BB0';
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
  if (chefe && M.retratoChefe) M.retratoChefe(g, id, c.width, oculto);
  else if (M.TIPOS_DESENHADOS.includes(id)) M.desenharBicho(c, arte, id, false);
  else { const x = c.width / 2; g.fillStyle = '#FFD76B'; g.beginPath(); g.moveTo(x, x * 0.3); g.lineTo(x * 1.5, x); g.lineTo(x, x * 1.7); g.lineTo(x * 0.5, x); g.fill(); } // ainda sem arte: a gema da torre
  if (oculto) { g.globalCompositeOperation = 'source-in'; g.fillStyle = tinta; g.fillRect(0, 0, c.width, c.height); }
}
// Ajudante: desenha fora da linha principal, para a troca de página nunca engasgar. Sem ele (navegador antigo), a página desenha, só que parada.
const FALHA = { sim: false };
function criarAjudante() {
  if (FALHA.sim || !globalThis.Worker || !globalThis.OffscreenCanvas?.prototype.transferToImageBitmap) return null;
  const u = (n) => JSON.stringify(new URL(`../arte/${n}.js`, import.meta.url).href);
  const fonte = `self.document={createElement:()=>new OffscreenCanvas(1,1)};self.HTMLCanvasElement=OffscreenCanvas;
const pronto=Promise.all([import(${u('arena')}),import(${u('inimigos')}),import(${u('criaturas_chefes')})]).then(([a,b,c])=>({...a,...b,...c}));let arte;${desenharNovo}
onmessage=async({data:p})=>{try{const M=await pronto;if(!arte){arte=new M.ArteInimigos();arte.esc=p.esc}const c=new OffscreenCanvas(p.w,p.h);desenharNovo(c,p,M,arte,${JSON.stringify(FUNDO_OCULTO)});const b=c.transferToImageBitmap();postMessage({k:p.k,b},[b])}catch(e){postMessage({k:p.k,erro:String(e)})}}`;
  try { const end = URL.createObjectURL(new Blob([fonte], { type: 'text/javascript' })), w = new Worker(end, { type: 'module' }); setTimeout(() => URL.revokeObjectURL(end), 5000); return w; } catch { FALHA.sim = true; return null; }
}

// --- Montagem ----------------------------------------------------------------------------------
const lembra = { cat: 0, area: {} }; // onde o livro ficou aberto nesta visita ao jogo; cada capítulo guarda a sua área
export function montarCodex(container, app, { reduzido, som } = {}) {
  if (!document.querySelector('link[href*="codex.css"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('../../css/codex.css', import.meta.url).href; document.head.append(l); }
  if (!document.getElementById('cx-motivos')) { const e = document.createElement('style'); e.id = 'cx-motivos'; e.textContent = estiloMotivos(); document.head.append(e); }
  const calmo = () => (typeof reduzido === 'function' ? !!reduzido() : reduzido ?? movimentoReduzido(app.save.config)), tocar = (n) => (typeof som === 'function' ? som(n) : app.som?.tocar?.(n));
  const raiz = document.createElement('section'); raiz.className = 'cx'; raiz.setAttribute('aria-label', 'Códex'); container.append(raiz);
  let livro = null, caps = [], dados = {}, vivo = true;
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
    const cat = CATEGORIAS[k], itens = dados[cat.id] ||= verbetes(app.save, cat.id), p = progresso(itens), loja = itens.filter((i) => i.preco).length, cap = caps[k] = { cat, el, itens, busca: '', filtro: 'todos', pager: null };
    el.innerHTML = `<header class="cx-capa"><h3>${cat.nome}</h3><div class="cx-barra" role="img" aria-label="${p.tem} de ${p.total} encontrados"><i style="width:${p.pct}%"></i></div><b>${p.pct}%</b><small>${p.tem}/${p.total}</small></header>${loja ? `<p class="cx-loja">${IC.loja}<span>${loja === 1 ? 'Uma entrada que falta está' : `${loja} das que faltam estão`} à venda na loja.</span></p>` : ''}
      <div class="cx-busca"><label><span aria-hidden="true">${LUPA}</span><input type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Buscar" aria-label="Buscar em ${cat.nome}"></label><div class="cx-filtros" role="group" aria-label="Filtro">${FILTROS.map(([id, n]) => `<button data-cx="filtro" data-id="${id}" aria-pressed="${id === 'todos'}">${n}</button>`).join('')}</div></div><div class="cx-corpo"></div>`;
    el.querySelector('input').addEventListener('input', (e) => { clearTimeout(cap.t); cap.t = setTimeout(() => { if (!vivo) return; cap.busca = e.target.value; corpo(cap); }, 140); });
    corpo(cap);
  }
  function corpo(cap) {
    const { cat, itens } = cap, el = cap.el.querySelector('.cx-corpo'); cap.pager?.destruir(); cap.pager = null; for (const c of el.querySelectorAll('canvas')) largar(c);
    if (cat.porArea && !cap.busca.trim() && cap.filtro === 'todos') { porArea(cap, el); return; }
    const L = filtrar(itens, cap.busca, cap.filtro);
    el.innerHTML = `<div class="m-rola cx-lista">${L.length ? L.map((i) => cartao(app.save, i)).join('') : vazio(cap)}</div>`; telas(el);
  }
  function vazio({ busca, filtro, itens }) {
    const q = busca.trim(), [t, d] = q ? ['Nada com esse nome', 'Talvez seja algo que você ainda não encontrou. Tente outra palavra.'] : filtro === 'achados' ? ['Página em branco', 'Suba a torre: o que você encontrar aparece aqui.'] : ['Capítulo completo', `Os ${itens.length} verbetes já são seus.`];
    return `<div class="cx-vazio">${IC.codex}<h4>${t}</h4><p>${d}</p>${q || filtro !== 'todos' ? '<button data-cx="limpar">Ver tudo</button>' : ''}</div>`;
  }
  function porArea(cap, el) {
    const P = paginasDe(cap.cat), ini = Math.min(lembra.area[cap.cat.id] || 0, P.length - 1);
    el.innerHTML = `<div class="pager cx-areas" data-pager><div class="cx-faixa"><button data-cx="passo" data-d="-1" aria-label="Área anterior">${SETA(-1)}</button><p aria-live="polite"><strong></strong><small></small></p><button data-cx="passo" data-d="1" aria-label="Próxima área">${SETA(1)}</button></div><div class="pg-pontos" data-pg-pontos></div><div class="pg-trilho">${P.map((a) => `<section class="pg-pagina" data-preguica style="--cx:${a.cores.brilho};--c1:${a.cores.chao};--c2:${a.cores.chao2};--cl:${a.cores.linha}"></section>`).join('')}</div></div>`;
    const conta = (a) => { const q = progresso(cap.itens.filter((x) => x.area === a.id)); return q.total > 1 ? ` · ${q.tem}/${q.total} no livro` : ''; };
    const faixa = (i) => { const a = P[i], viu = a === TORRE || areaVista(app.save, a.id), f = el.querySelector('.cx-faixa'); f.style.setProperty('--cx', a.cores.brilho); f.querySelector('strong').textContent = viu ? a.nome : 'Área não encontrada'; f.querySelector('small').textContent = `${a.cultura} · ${i + 1} de ${P.length}${conta(a)}`; f.querySelector('[data-d="-1"]').disabled = !i; f.querySelector('[data-d="1"]').disabled = i === P.length - 1; };
    faixa(ini);
    cap.pager = new Pager(el.firstElementChild, { pagina: ini, reduzido: calmo, aoMudar: (i) => { agitar(); faixa(i); lembra.area[cap.cat.id] = i; tocar('toque'); },
      aoMontar: (i, pg) => { const a = P[i], L = cap.itens.filter((x) => x.area === a.id); pg.innerHTML = `<div class="m-rola cx-pagina">${L.map((x) => cartao(app.save, x)).join('')}${a === TORRE ? `<p class="cx-nota"><b>${ELITE.nome}.</b> ${ELITE.desc}</p>` : ''}</div>`; telas(pg); } });
  }
  function abrir(k) {
    livro?.destruir(); caps.forEach((c) => { clearTimeout(c?.t); c?.pager?.destruir(); }); olho.disconnect(); fila.clear(); caps = []; dados = {}; raiz.dataset.moldura = app.save.equipado?.moldura || '';
    raiz.innerHTML = `<div class="pager cx-livro" data-pager><div class="pg-abas cx-abas" data-pg-abas data-sem-deslize aria-label="Capítulos">${CATEGORIAS.map((c, i) => `<button data-pg="${i}">${c.nome}</button>`).join('')}</div><div class="pg-trilho">${CATEGORIAS.map(() => '<section class="pg-pagina cx-cap" data-preguica></section>').join('')}</div></div>`;
    livro = new Pager(raiz.firstElementChild, { pagina: k, reduzido: calmo, aoMudar: (i) => { agitar(); lembra.cat = i; if (raiz.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') document.activeElement.blur(); tocar('toque'); }, aoMontar: montarCapitulo });
  }
  raiz.addEventListener('pointerdown', agitar, { passive: true }); raiz.addEventListener('pointermove', agitar, { passive: true });
  raiz.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cx]'); if (!b || b.disabled) return; const cap = caps[livro.indice]; if (!cap) return;
    if (b.dataset.cx === 'passo') cap.pager?.ir(cap.pager.indice + +b.dataset.d);
    else if (b.dataset.cx === 'ver') { const k = CATEGORIAS.findIndex((c) => c.id === b.dataset.cat), i = ORDEM_AREAS.indexOf(b.dataset.area); lembra.area[b.dataset.cat] = i; caps[k]?.pager?.ir(i, { direto: true }); livro.ir(k); }
    else { // filtro ou limpar
      if (b.dataset.cx === 'limpar') { cap.busca = ''; cap.filtro = 'todos'; cap.el.querySelector('input').value = ''; } else cap.filtro = b.dataset.id;
      tocar('toque'); for (const f of cap.el.querySelectorAll('[data-cx=filtro]')) f.setAttribute('aria-pressed', f.dataset.id === cap.filtro); corpo(cap);
    }
  });
  raiz.addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT') { e.stopPropagation(); if (e.key === 'Enter') e.target.blur(); } }); // digitar não aciona atalhos do jogo
  abrir(lembra.cat);
  return { destruir() { vivo = false; clearTimeout(vez); fila.clear(); dispensar(); livro.destruir(); caps.forEach((c) => { clearTimeout(c?.t); c?.pager?.destruir(); }); olho.disconnect(); raiz.remove(); }, atualizar() { abrir(livro.indice); } };
}
const SETA = (d) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`;
const LUPA = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/></svg>';
