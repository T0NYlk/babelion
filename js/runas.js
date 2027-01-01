// Pipeline de runas (puro): os slots, lidos em ordem, transformam o disparo em uma sequência de FASES.
// fase 0 = o disparo. Runa comum altera a fase atual. Runa de evento cria uma fase nova, herdeira da atual,
// que passa a ser a atual: o que vem depois vale só do evento em diante. Gatilhos sempre apontam para fases
// de índice maior, então nenhuma combinação entra em laço infinito.
import { RUNAS } from './dados/runas.js';
import { sinergiasDe } from './sinergias.js';

// ctx: { def, spec, fase (atual), n (quantas iguais a fase já tem), cadencia(f), evento(tipo, forma, qtd) → nova fase atual }
// Runa nova = uma entrada aqui + uma em dados/runas.js + (se tiver efeito próprio) leitura do campo em js/magias.js.
// Repetidas rendem cada vez menos: a 1ª vale 1, a 2ª 0,6 e a 3ª 0,4.
const REND = [1, 0.6, 0.4], rend = (l, n) => l[Math.min(n, l.length - 1)];
const contador = (campo) => ({ fase, n }) => { fase[campo] += rend(REND, n); };
// Efeitos resolvidos em pontos comuns de js/magias.js (golpear, lancar, aposImpacto): valem para qualquer forma.
export const CONTADORES = ['persegue', 'rastro', 'prisao', 'queimadura', 'vendaval', 'ilusao', 'tormenta', 'atraso', 'drenar', 'crescer',
  'orbitar', 'retornar', 'congelar', 'vampirismo', 'sobrecarga', 'espelho', 'gravidade', 'execucao', 'reflexo', 'cinzas', 'caos', 'pesadelo', 'forja', 'mare', 'ressonancia', 'fratura', 'colheita', 'impeto'];
// Perfuração nata pertence ao disparo: saltos e fragmentos só levam a que veio de runas.
const semNata = (def, fase, nova) => { if (!fase.solta) nova.perfura -= def.base.perfura ?? 0; nova.solta = true; };

export const TRANSFORMACOES = {
  dividir: ({ fase, n }) => { if (fase.qtd < fase.qtdMax) { fase.qtd++; fase.danoMult *= rend([0.82, 0.79, 0.77], n); } },
  perfurar: ({ fase, n }) => { const v = n ? 1 : 2; fase.perfura += v; fase.fura += v; }, // fura: só a que veio de runas
  perseguir: contador('persegue'),
  ampliar: ({ fase, n, cadencia }) => { fase.areaMult *= rend([1.35, 1.22, 1.14], n); fase.danoMult *= rend([1.3, 1.18, 1.11], n); cadencia(rend([1.25, 1.15, 1.1], n)); },
  acelerar: ({ fase, n, cadencia }) => { fase.velMult *= rend([1.3, 1.18, 1.1], n); fase.danoMult *= 0.9; cadencia(rend([0.72, 0.79, 0.84], n)); },
  rastro: contador('rastro'),
  prisao: contador('prisao'),
  queimadura: contador('queimadura'),
  vendaval: contador('vendaval'),
  ricochete: ({ def, fase, evento }) => {
    const nova = evento('ricochete', 'salto', 1); fase.aoAcertar = { tipo: 'ricochete', fase: nova.i };
    nova.danoMult *= 0.7; semNata(def, fase, nova);
  },
  explodir: ({ spec, evento }) => { // vale para mortes de todas as fases até aqui
    const nova = evento('explodir', 'explosao', 1);
    for (const f of spec.fases) if (f !== nova && !f.aoMatar) f.aoMatar = { tipo: 'explodir', fase: nova.i };
  },
  // --- Nível 2 da expansão ---
  ilusao: contador('ilusao'),
  tormenta: contador('tormenta'),
  atraso: contador('atraso'),
  // >>> NÍVEL 3
  drenar: contador('drenar'),
  crescer: contador('crescer'),
  eco: ({ def, fase, evento }) => { // repete a fase atual inteira (mesma quantidade); magia contínua ecoa em pulsos
    const nova = (CONTINUAS.has(fase.forma) || (fase.i === 0 && def.continua)) ? evento('eco', 'pulso', 1) : evento('eco', fase.forma, fase.qtd);
    fase.aoDisparar = { tipo: 'eco', fase: nova.i }; nova.danoMult *= 0.65;
  },
  fragmentar: ({ def, fase, evento }) => {
    const nova = evento('fragmentar', 'fragmento', 3); fase.aoAcertar = { tipo: 'fragmentar', fase: nova.i };
    nova.danoMult *= 0.4; semNata(def, fase, nova);
  },
  // <<< NÍVEL 3
};
for (const id of CONTADORES) TRANSFORMACOES[id] ??= contador(id); // rodada 2
export const CONTINUAS = new Set(['orbita', 'aura', 'dreno']); // (+ as registradas com `manter`) nunca "disparam": existem o tempo todo

export function compilar(def, slots, { nivel = 1 } = {}) {
  const b = def.base;
  const spec = { forma: def.forma, nivel, danoNivel: 1 + (nivel - 1) * 0.22, areaNivel: 1 + (nivel - 1) * 0.04, intervaloMult: 1, sin: {}, fases: [] };
  let fase = { i: 0, evento: null, forma: def.forma, qtd: b.qtd ?? 1, qtdMax: (b.qtd ?? 1) + 3, danoMult: 1, areaMult: 1, velMult: 1, perfura: b.perfura ?? 0, fura: 0, solta: false, vezes: {}, runas: [], cores: [], aoAcertar: null, aoMatar: null, aoDisparar: null };
  for (const c of CONTADORES) fase[c] = 0;
  spec.fases.push(fase);
  const cadencia = (f) => { spec.intervaloMult *= fase.i === 0 ? f : 1 + (f - 1) / 2; };
  const evento = (tipo, forma, qtd) => {
    fase = { ...fase, i: spec.fases.length, evento: tipo, forma, qtd, qtdMax: qtd + 3, vezes: { ...fase.vezes }, runas: [], cores: [...fase.cores], aoAcertar: null, aoMatar: null, aoDisparar: null };
    spec.fases.push(fase); return fase;
  };
  for (const id of slots) {
    const t = id && TRANSFORMACOES[id]; if (!t) continue;
    const f = fase, n = f.vezes[id] ?? 0, cor = RUNAS[id].cor; f.vezes[id] = n + 1; if (!f.cores.includes(cor)) f.cores.push(cor);
    if (!RUNAS[id].evento) f.runas.push(id);
    t({ def, spec, fase, n, cadencia, evento }); if (fase !== f) { fase.vezes[id] = n + 1; if (!fase.cores.includes(cor)) fase.cores.push(cor); }
  }
  // Sinergias: a maioria é lida em combate (spec.sin); estas mudam a própria pipeline.
  for (const s of sinergiasDe(slots)) spec.sin[s.id] = true;
  for (const f of spec.fases) {
    if (spec.sin.cacada && f.forma === 'salto') { f.danoMult /= 0.7; f.perfura++; f.persegue = Math.max(1, f.persegue); }
    if (spec.sin.ecoPleno && f.evento === 'eco') f.danoMult /= 0.65;
  }
  return spec;
}

// --- Descrição em pt-BR gerada da spec --------------------------------------
// Verbo de abertura; as magias da expansão trazem o seu em def.verbo.
const ABERTURA = { projetil: 'Dispara', nova: 'Emite', orbita: 'Ao seu redor giram', corrente: 'Lança', zona: 'Tece', aura: 'Projeta ao seu redor' };
const NO_CHAO = new Set(['zona', 'invocacao']);
const PROJETEIS = new Set(['projetil', 'salto', 'espinhos', 'fragmento', 'dreno']); // Perfurar = atravessar
const VEZES = ['', '', 'duplamente ', 'triplamente '];
const ORDINAL = ['primeiro', 'segundo', 'terceiro'];
const juntar = (l) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1]);
const contar = (f, id) => f.runas.reduce((n, r) => n + (r === id), 0);
const inimigos = (n) => (n === 1 ? '1 inimigo' : `até ${n} inimigos`);

// O que a forma já faz sem runas. v(singular, plural) escolhe a concordância.
const NATO = {
  corrente: (def, f, v) => `${v('salta', 'saltam')} até ${Math.floor(def.base.saltos + f.perfura + f.persegue)} vezes`,
  zona: (def, f, v) => (def.zona === 'ampulheta' ? `${v('desacelera', 'desaceleram')} inimigos e projéteis` : `${v('prende', 'prendem')} quem entra`),
  aura: (def, f, v) => `${v('fere', 'ferem')} mais enquanto você fica parado`,
  clone: (def, f, v) => [`${v('atrai', 'atraem')} inimigos`, v('explode ao ser tocado', 'explodem ao ser tocados')],
  tempestade: (def, f, v) => `${v('causa', 'causam')} mais dano enquanto você se move`,
  // >>> NÍVEL 3
  meteoro: (def, f, v) => `${v('esmaga', 'esmagam')} a área marcada`,
  dreno: (def, f, v) => [v('suga o inimigo mais próximo', 'sugam os inimigos mais próximos'), `${v('cura', 'curam')} você a cada morte`],
  chuva: (def, f, v) => `${v('cai', 'caem')} em arco ao seu redor`,
  // <<< NÍVEL 3
};
const PERSEGUIR = {
  orbita: (v) => `se ${v('estica', 'esticam')} até os inimigos`,
  corrente: (v) => `${v('alcança', 'alcançam')} inimigos mais distantes`,
  explosao: () => 'busca o inimigo mais próximo',
  clone: (v) => `${v('corre', 'correm')} até os inimigos`,
  tempestade: (v) => `${v('procura', 'procuram')} os maiores grupos`,
  dreno: (v) => `${v('alcança', 'alcançam')} mais longe e com mais força`, // N3
  chuva: (v) => `${v('corrige', 'corrigem')} a queda até os inimigos`, // N3
};

const ehProj = (def, f) => PROJETEIS.has(f.forma) || (f.i === 0 && def.arq === 'projetil' && f.forma !== 'chuva');
export const LIMIAR_EXECUCAO = (k) => 0.14 * k, ROUBO = (k) => 0.05 * k, MARCA_FRATURA = (k) => 0.2 * k, BONUS_IMPETO = (k) => 0.8 * k, ACERTOS_PULSO = 4; // usados também em combate
const ehContinua = (def, f) => f.i === 0 && (CONTINUAS.has(def.forma) || !!def.continua);
export const satelites = (f, sin = {}) => Math.ceil(2 * f.orbitar) + (sin.constelacao ? 2 : 0);
const pct = (x) => `${Math.round(x * 100)}%`;
export const disparosAteSobrecarga = (def) => Math.max(2, Math.min(5, Math.round(4 / def.base.intervalo)));
// Forja: cada degrau vale +4% de dano e pede mais acertos que o anterior, até 8.
export const acertosPorForja = (degrau, k, sin) => Math.min(8, 3 + degrau) / k / (sin.ritmo ? 2 : 1), degrausForja = (k) => Math.round(12 * k);

// Verbos de efeito de uma fase.
function efeitos(def, f, v, unico) {
  const l = [], T = [], F = f.forma, n = (id) => contar(f, id), muito = (id) => (n(id) > 1 ? ' com muita força' : ''), nato = f.i === 0;
  // T: verbos sobre o alvo [verbo, complemento]; juntos no fim citam o alvo uma vez só ("persegue, queima e empurra o alvo").
  const alvo = unico ? 'o alvo' : 'os alvos', proj = ehProj(def, f);
  if (nato && def.faz) l.push(v(def.faz[0], def.faz[1])); else if (nato && NATO[F]) l.push(...[NATO[F](def, f, v)].flat());
  if (proj ? n('perfurar') > 0 || (nato && f.perfura > 0) : n('perfurar') > 0) {
    if (proj) l.push(`${v('atravessa', 'atravessam')} ${inimigos(f.perfura)}${n('perfurar') > 0 ? ' e escudos' : ''}`);
    else if (F !== 'corrente') l.push(`${v('ignora', 'ignoram')} escudos e ${v('causa', 'causam')} ${n('perfurar') > 1 ? 'muito ' : ''}dano extra`);
    else if (!nato) l.push(`${v('salta', 'saltam')} mais vezes`);
  }
  if (n('perseguir')) { if (proj && !PERSEGUIR[F]) T.push([v('persegue', 'perseguem'), '']); else l.push(PERSEGUIR[F] ? PERSEGUIR[F](v) : `${v('desliza', 'deslizam')} até os inimigos`); }
  if (n('crescer')) l.push(F === 'orbita' || F === 'aura' || (nato && def.continua) ? `${v('pulsa', 'pulsam')} em tamanho e dano` : `${v('cresce', 'crescem')} com ${F === 'zona' || F === 'clone' || F === 'dreno' ? 'o tempo' : 'a distância'}`); // N3
  if (n('rastro')) l.push(`${v('deixa', 'deixam')} um rastro que fere`);
  if (n('prisao')) { if (F === 'zona' && def.zona !== 'ampulheta') l.push(`${v('pode', 'podem')} prender de novo a cada ferida`); else T.push([`${v('pode', 'podem')} prender`, '']); }
  if (n('queimadura')) T.push([v('queima', 'queimam'), muito('queimadura')]);
  if (n('atraso')) { if (nato && F === 'zona' && def.zona === 'ampulheta') l.push(`${v('mantém', 'mantêm')} a lentidão depois da saída`); else T.push([v('desacelera', 'desaceleram'), n('atraso') > 1 ? ' com muita força' : '']); }
  if (n('tormenta')) l.push(`${v('chama', 'chamam')} ${n('tormenta') > 1 ? 'muitos raios' : 'raios'} sobre ${alvo}`);
  if (n('ilusao')) l.push(`${v('pode', 'podem')} deixar clones explosivos no impacto`);
  if (n('drenar')) l.push(`${v('cura', 'curam')} ${nato && F === 'dreno' ? 'ainda mais' : 'você a cada morte'}`); // N3
  // >>> RODADA 2
  if (n('congelar')) T.push([`${v('pode', 'podem')} congelar`, '']);
  if (n('pesadelo')) T.push([`${v('pode', 'podem')} adormecer`, '']);
  if (n('caos')) l.push(`${v('pode', 'podem')} jogar ${alvo} contra os outros`);
  if (n('espelho')) l.push(ehContinua(def, f) || F === 'corrente' || F === 'tempestade' ? `${v('golpeia', 'golpeiam')} também do lado oposto` : `${v('sai', 'saem')} também ${n('espelho') > 1 ? `em mais ${Math.min(3, n('espelho'))} direções` : 'na direção oposta'}`);
  if (n('orbitar')) l.push(`${v('mantém', 'mantêm')} até ${satelites(f)} satélites girando ${nato ? (NO_CHAO.has(def.arq) && !ehContinua(def, f) ? 'na própria borda' : 'ao seu redor') : 'no impacto'}`);
  if (n('retornar')) l.push(proj && F !== 'dreno' ? `${v('volta', 'voltam')} para você ferindo o caminho` : `${v('solta', 'soltam')} lâminas que voltam para você`);
  if (n('gravidade')) l.push(`${v('abre', 'abrem')} ${n('gravidade') > 1 ? 'grandes poços que puxam' : 'um poço que puxa'} inimigos`);
  if (n('mare')) l.push(`${v('solta', 'soltam')} ondas que arrastam e podem encantar`);
  if (n('reflexo')) l.push(`${v('rebate', 'rebatem')} projéteis inimigos e ${v('solta', 'soltam')} garras espelhadas`);
  if (n('vampirismo')) l.push(`${v('cura', 'curam')} você em ${pct(ROUBO(f.vampirismo))} do dano`);
  if (n('execucao')) l.push(`${v('executa', 'executam')} quem tem menos de ${pct(LIMIAR_EXECUCAO(f.execucao))} da vida`);
  if (n('cinzas')) l.push(`${v('deixa', 'deixam')} brasas que ferem e curam você a cada morte`);
  if (n('forja')) l.push(`${v('ganha', 'ganham')} força conforme ${v('acerta', 'acertam')}, até ${pct(0.04 * degrausForja(f.forja))} de dano a mais`);
  if (n('sobrecarga')) l.push(nato ? (ehContinua(def, f) ? `se ${v('sobrecarrega', 'sobrecarregam')} a cada 3 segundos` : `${v('sai enorme', 'saem enormes')} a cada ${disparosAteSobrecarga(def)} disparos`) : `às vezes ${v('sai enorme', 'saem enormes')}`);
  // <<< RODADA 2
  if (n('impeto')) l.push(`${v('causa', 'causam')} ${pct(BONUS_IMPETO(f.impeto))} a mais no primeiro golpe em quem está com a vida cheia`);
  if (n('ressonancia')) l.push(`${v('solta', 'soltam')} um pulso${n('ressonancia') > 1 ? ' mais forte' : ''} a cada ${ACERTOS_PULSO}º acerto no mesmo inimigo`);
  if (n('fratura')) l.push(`${v('marca', 'marcam')} ${alvo} para receber ${pct(MARCA_FRATURA(f.fratura))} mais dano`);
  if (n('colheita')) l.push(`${v('pode', 'podem')} soltar ${n('colheita') > 1 ? 'muito ' : ''}XP extra a cada morte`);
  const empurra = def.base.empurra && (nato || F === 'projetil') ? 1 : 0;
  if (n('vendaval')) T.push([v('empurra', 'empurram'), empurra ? ' com muita força' : muito('vendaval')]);
  else if (nato && empurra) T.push([v('empurra', 'empurram'), '']);
  T.forEach(([verbo, resto], i) => l.push(i < T.length - 1 && !resto ? verbo : `${verbo} ${alvo}${resto}`));
  return l;
}
// O evento de acerto que esta fase dispara.
function gatilho(def, f, v) {
  const g = f.aoAcertar?.tipo, proj = ehProj(def, f) && f.forma !== 'dreno'; if (!g) return null;
  if (g === 'fragmentar') return proj ? `se ${v('parte', 'partem')} em 3 fragmentos ao acertar` : `${v('arranca', 'arrancam')} fragmentos dos atingidos`; // N3
  if (f.forma === 'salto') return 'salta de novo para outro inimigo';
  return proj ? `${v('ricocheteia', 'ricocheteiam')} para outro inimigo` : `${v('lança', 'lançam')} ricochetes dos atingidos para outros inimigos`;
}
const REPETE = { salto: 'o ricochete', explosao: 'a explosão', fragmento: 'os fragmentos', projetil: 'o disparo', espinhos: 'o disparo' }; // N3

export function descrever(def, slots) {
  const { fases, intervaloMult } = compilar(def, slots), f0 = fases[0], um = f0.qtd === 1;
  const v = (s, p) => (um ? s : p), sing = (s) => s;
  const adj = []; for (const [id, raiz] of [['ampliar', 'ampliad'], ['acelerar', 'acelerad']]) {
    const n = contar(f0, id); if (n) adj.push((VEZES[n] ?? 'muito ') + raiz + (def.g === 'f' ? 'a' : 'o') + (um ? '' : 's'));
  }
  const l0 = efeitos(def, f0, v, um && def.forma === 'projetil'), g0 = gatilho(def, f0, v); if (g0) l0.push(g0);
  const abre = def.verbo ?? (def.forma === 'orbita' && um ? 'Ao seu redor gira' : ABERTURA[def.forma] ?? 'Cria');
  let t = `${abre} ${f0.qtd} ${um ? def.sing : def.plur}${adj.length ? ' ' + juntar(adj) : ''}${l0.length ? ' que ' + juntar(l0) : ''}`;

  const total = (ev) => fases.filter((f) => f.evento === ev).length, vistos = { ricochete: 0, explodir: 0, eco: 0, fragmentar: 0 };
  for (let i = 1; i < fases.length; i++) {
    const f = fases[i], ev = f.evento, k = vistos[ev]++, l = [], boom = ev === 'explodir', w = ev === 'fragmentar' ? (s, p) => p : sing;
    if (ev === 'fragmentar') { if (f.qtd > 3) l.push(`são ${f.qtd}`); } // N3
    else if (ev === 'eco') { if (contar(f, 'dividir')) l.push(REPETE[f.forma] && f.forma !== 'projetil' && f.forma !== 'espinhos' ? `vem em ${f.qtd} partes` : f.forma === 'pulso' ? `vem em ${f.qtd} ondas` : `traz ${f.qtd} ${def.plur}`); } // N3
    else // N3
    if (f.qtd > 1) l.push(boom ? `acontece ${f.qtd} vezes` : `divide-se em ${f.qtd}`);
    if (contar(f, 'ampliar')) l.push(w(boom ? 'é maior e mais forte' : 'fica maior e mais forte', 'ficam maiores e mais fortes'));
    if (contar(f, 'acelerar')) l.push(w(boom ? 'vem mais rápido' : 'fica mais veloz', 'ficam mais velozes'));
    l.push(...efeitos(def, f, w, ev === 'ricochete' || (ev === 'eco' && f.forma === 'projetil' && f.qtd === 1)));
    const g = gatilho(def, f, w); if (g) l.push(g);
    if (boom) {
      t += (k === 0 ? '; inimigos mortos explodem' : k === 1 ? '; quem morre na explosão também explode' : '; quem morre na segunda explosão explode de novo') + (l.length ? `, e ${k > 1 ? 'a última explosão' : k ? 'a segunda explosão' : 'a explosão'} ${juntar(l)}` : '');
    // >>> NÍVEL 3
    } else if (ev === 'eco') {
      const pai = fases[i - 1].evento === 'eco';
      t += f.forma === 'pulso' && !pai ? '; de tempos em tempos, um eco pulsa e fere ao redor' : `; meio segundo depois, ${k === 0 ? 'um eco' : k === 1 ? 'outro eco' : 'um terceiro eco'} repete ${REPETE[f.forma] ?? (f.forma === 'pulso' ? 'o pulso' : 'a magia')}`;
      if (l.length) t += `, e esse eco ${juntar(l)}`;
    } else if (ev === 'fragmentar') {
      if (l.length) t += `; ${total(ev) > 1 ? ['os primeiros fragmentos', 'os segundos fragmentos', 'os últimos fragmentos'][k] : 'os fragmentos'} ${juntar(l)}`;
    // <<< NÍVEL 3
    } else if (l.length) t += `; no ${total(ev) > 1 ? ORDINAL[k] + ' ' : ''}ricochete, ${juntar(l).replace(/^se parte /, 'parte-se ')}`;
  }
  t += '.';
  const fere = ehContinua(def, f0);
  if (intervaloMult > 1.04) t += fere ? ' Fere com menos frequência.' : ' Cadência menor.';
  else if (intervaloMult < 0.96) t += fere ? ' Fere com mais frequência.' : ' Cadência maior.';
  return t;
}
