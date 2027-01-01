// Pipeline de runas (puro): os slots, lidos em ordem, transformam o disparo em uma sequência de FASES.
// fase 0 = o disparo. Runa comum altera a fase atual. Runa de evento cria uma fase nova, herdeira da atual,
// que passa a ser a atual: o que vem depois vale só do evento em diante. Gatilhos sempre apontam para fases
// de índice maior, então nenhuma combinação entra em laço infinito.
import { RUNAS } from './dados/runas.js';

const QTD_MAX = 6;

// ctx: { def, spec, fase (atual), cadencia(f), evento(tipo) → nova fase atual }
// Runa nova = uma entrada aqui + uma em dados/runas.js + (se tiver efeito próprio) leitura do campo em js/magias.js.
export const TRANSFORMACOES = {
  dividir: ({ fase }) => { if (fase.qtd < QTD_MAX) { fase.qtd++; fase.danoMult *= 0.82; } },
  perfurar: ({ fase }) => { fase.perfura += 2; },
  perseguir: ({ fase }) => { fase.persegue++; },
  ampliar: ({ fase, cadencia }) => { fase.areaMult *= 1.35; fase.danoMult *= 1.3; cadencia(1.25); },
  acelerar: ({ fase, cadencia }) => { fase.velMult *= 1.3; fase.danoMult *= 0.9; cadencia(0.72); },
  rastro: ({ fase }) => { fase.rastro++; },
  prisao: ({ fase }) => { fase.prisao++; },
  queimadura: ({ fase }) => { fase.queimadura++; },
  vendaval: ({ fase }) => { fase.vendaval++; },
  ricochete: ({ def, fase, evento }) => {
    const nova = evento('ricochete', 'salto'); fase.aoAcertar = { tipo: 'ricochete', fase: nova.i };
    nova.danoMult *= 0.7; if (fase.i === 0) nova.perfura -= def.base.perfura; // perfuração nata é do disparo, não do salto
  },
  explodir: ({ spec, evento }) => { // vale para mortes de todas as fases até aqui
    const nova = evento('explodir', 'explosao');
    for (const f of spec.fases) if (f !== nova && !f.aoMatar) f.aoMatar = { tipo: 'explodir', fase: nova.i };
  },
};

export function compilar(def, slots, { nivel = 1 } = {}) {
  const b = def.base;
  const spec = { forma: def.forma, nivel, danoNivel: 1 + (nivel - 1) * 0.22, areaNivel: 1 + (nivel - 1) * 0.04, intervaloMult: 1, fases: [] };
  let fase = { i: 0, evento: null, forma: def.forma, qtd: b.qtd, danoMult: 1, areaMult: 1, velMult: 1, perfura: b.perfura, persegue: 0, rastro: 0, prisao: 0, queimadura: 0, vendaval: 0, runas: [], aoAcertar: null, aoMatar: null };
  spec.fases.push(fase);
  const cadencia = (f) => { spec.intervaloMult *= fase.i === 0 ? f : 1 + (f - 1) / 2; };
  const evento = (tipo, forma) => {
    fase = { ...fase, i: spec.fases.length, evento: tipo, forma, qtd: 1, runas: [], aoAcertar: null, aoMatar: null };
    spec.fases.push(fase); return fase;
  };
  for (const id of slots) {
    const t = id && TRANSFORMACOES[id]; if (!t) continue;
    if (!RUNAS[id]?.evento) fase.runas.push(id);
    t({ def, spec, fase, cadencia, evento });
  }
  return spec;
}

// --- Descrição em pt-BR gerada da spec --------------------------------------
const ABERTURA = {
  projetil: 'Dispara', nova: 'Emite', orbita: 'Ao seu redor giram', corrente: 'Lança', zona: 'Tece', aura: 'Projeta ao seu redor',
};
const VEZES = ['', '', 'duplamente ', 'triplamente '];
const ORDINAL = ['primeiro', 'segundo', 'terceiro'];
const juntar = (l) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1]);
const contar = (f, id) => f.runas.reduce((n, r) => n + (r === id), 0);
const inimigos = (n) => (n === 1 ? '1 inimigo' : `até ${n} inimigos`);

// Verbos de efeito de uma fase. v(sing, plur) escolhe a concordância; alvo muda com a forma.
function efeitos(def, f, v, unico) {
  const l = [], F = f.forma, n = (id) => contar(f, id), muito = (id) => (n(id) > 1 ? ' com muita força' : '');
  const alvo = unico ? 'o alvo' : 'os alvos', area = F !== 'projetil' && F !== 'salto';
  if (f.i === 0) {
    if (F === 'corrente') l.push(`${v('salta', 'saltam')} até ${def.base.saltos + f.perfura + f.persegue} vezes`);
    else if (F === 'zona') l.push(`${v('prende', 'prendem')} quem entra`);
    else if (F === 'aura') l.push(`${v('fere', 'ferem')} mais enquanto você fica parado`);
  }
  if (F === 'projetil' ? f.perfura > 0 : n('perfurar') > 0) {
    if (!area) l.push(`${v('atravessa', 'atravessam')} ${inimigos(f.perfura)}`);
    else if (F !== 'corrente') l.push(`${v('causa', 'causam')} ${n('perfurar') > 1 ? 'muito ' : ''}mais dano`);
  }
  if (n('perseguir')) {
    l.push(F === 'orbita' ? `se ${v('estica', 'esticam')} até os inimigos` : F === 'corrente' ? `${v('alcança', 'alcançam')} inimigos mais distantes`
      : F === 'explosao' ? 'busca o inimigo mais próximo' : area ? `${v('desliza', 'deslizam')} até os inimigos` : `${v('persegue', 'perseguem')} ${alvo}`);
  }
  if (n('rastro')) l.push(`${v('deixa', 'deixam')} um rastro que fere`);
  if (n('prisao')) l.push(F === 'zona' ? `${v('pode', 'podem')} prender de novo a cada ferida` : `${v('pode', 'podem')} prender ${alvo}`);
  if (n('queimadura')) l.push(`${v('queima', 'queimam')} ${alvo}${muito('queimadura')}`);
  if (n('vendaval')) l.push(`${v('empurra', 'empurram')} ${alvo}${f.i === 0 && def.base.empurra ? ' com muita força' : muito('vendaval')}`);
  else if (f.i === 0 && def.base.empurra) l.push(`${v('empurra', 'empurram')} ${alvo}`);
  return l;
}

export function descrever(def, slots) {
  const { fases, intervaloMult } = compilar(def, slots), f0 = fases[0], um = f0.qtd === 1;
  const v = (s, p) => (um ? s : p);
  const adj = []; for (const [id, raiz] of [['ampliar', 'ampliad'], ['acelerar', 'acelerad']]) {
    const n = contar(f0, id); if (n) adj.push((VEZES[n] ?? 'muito ') + raiz + (def.g === 'f' ? 'a' : 'o') + (um ? '' : 's'));
  }
  const l0 = efeitos(def, f0, v, um && def.forma === 'projetil');
  if (f0.aoAcertar) l0.push(def.forma === 'projetil' ? `${v('ricocheteia', 'ricocheteiam')} para outro inimigo` : `${v('lança', 'lançam')} ricochetes dos atingidos para outros inimigos`);
  const abre = def.forma === 'orbita' && um ? 'Ao seu redor gira' : ABERTURA[def.forma] ?? 'Cria';
  let t = `${abre} ${f0.qtd} ${um ? def.sing : def.plur}${adj.length ? ' ' + juntar(adj) : ''}${l0.length ? ' que ' + juntar(l0) : ''}`;

  const s = (a) => a, nRic = fases.filter((f) => f.evento === 'ricochete').length; let ric = 0, exp = 0;
  for (let i = 1; i < fases.length; i++) {
    const f = fases[i], l = [], boom = f.evento === 'explodir';
    if (f.qtd > 1) l.push(boom ? `acontece ${f.qtd} vezes` : `divide-se em ${f.qtd}`);
    if (contar(f, 'ampliar')) l.push(boom ? 'é maior e mais forte' : 'fica maior e mais forte');
    if (contar(f, 'acelerar')) l.push(boom ? 'vem mais rápido' : 'fica mais veloz');
    l.push(...efeitos(def, f, s, !boom));
    if (f.aoAcertar) l.push(boom ? 'lança ricochetes dos atingidos para outros inimigos' : 'salta de novo para outro inimigo');
    if (boom) {
      const qual = exp ? 'a segunda explosão' : 'a explosão';
      t += (exp === 0 ? '; inimigos mortos explodem' : exp === 1 ? '; quem morre na explosão também explode' : '; quem morre na segunda explosão explode de novo') + (l.length ? `, e ${exp > 1 ? 'a última explosão' : qual} ${juntar(l)}` : ''); exp++;
    } else { if (l.length) t += `; no ${nRic > 1 ? ORDINAL[ric] + ' ' : ''}ricochete, ${juntar(l)}`; ric++; }
  }
  t += '.';
  const fere = def.forma === 'orbita' || def.forma === 'aura';
  if (intervaloMult > 1.04) t += fere ? ' Fere com menos frequência.' : ' Cadência menor.';
  else if (intervaloMult < 0.96) t += fere ? ' Fere com mais frequência.' : ' Cadência maior.';
  return t;
}
