// Partitura da torre: harmonia, temas escritos, células de cada área e motivos dos deuses. Puro e determinístico: o mesmo compasso sai sempre igual.
// Tudo nasce da mesma base: um baixo que desce do ré (ré dó si♭ lá | sol fá mi♭ lá), como uma escada de torre, em modo de ré antigo.
const NOTA = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const midi = (s) => { const m = /^([A-G])([#b]?)(\d)$/.exec(s); return 12 * (+m[3] + 1) + NOTA[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
// "D5:1.5 -:.5 | ..." → compassos de notas { t, d, m } em tempos; "-" é respiração.
export const ler = (txt) => txt.split('|').map((c) => { let t = 0; const r = []; for (const p of c.trim().split(/\s+/)) { const [n, d] = p.split(':'); if (n !== '-') r.push({ t, d: +d, m: midi(n) }); t += +d; } r.total = t; return r; });

const ACORDES = { Dm: [2, 5, 9], C: [0, 4, 7], Bb: [10, 2, 5], Am: [9, 0, 4], Gm: [7, 10, 2], DmF: [5, 9, 2], Eb: [3, 7, 10], A: [9, 1, 4], As: [9, 2, 4], F: [5, 9, 0] };
const cifra = (s) => s.split('|').map((c) => c.trim().split(' ')); // um ou dois acordes por compasso

// Harmonia comum (menu, áreas e fim): A A' B A'', 32 compassos.
export const HARMONIA = cifra('Dm|C|Bb|Am|Gm|DmF|Eb|As A|Dm|C|Bb|Am|Gm|Eb|As A|Dm|F|C|Gm|Dm|Bb|F|Eb|C|Dm|C|Bb|Am|Gm|DmF|Eb A|Dm');
// Chefe: o mesmo baixo, mas preso num pedal de ré com mi♭ batendo à porta.
export const HARMONIA_CHEFE = cifra('Dm|Dm|Eb|Dm|Bb|C|Eb|A|Dm|C|Bb|Am|Gm|DmF|Eb A|Dm|Gm|Dm|Eb|Bb|Gm|F|Eb|A|Dm|Dm|Eb|Dm|Bb|Gm|Eb A|Dm');

// Tema da Torre: sobe enquanto o baixo desce. Menu, fim e as voltas de descanso do combate.
export const TORRE = ler(`A4:1 D5:2 E5:1|E5:1.5 D5:.5 G5:2|F5:2 D5:1 F5:1|E5:3 -:1|Bb5:1.5 A5:.5 G5:2|A5:1 F5:1 D5:2|G5:1.5 F5:.5 Eb5:1 D5:1|E5:3 -:1
|A4:1 D5:1.5 E5:.5 F5:1|G5:2 E5:1 C5:1|D5:1 F5:1 Bb5:2|A5:2.5 G5:.5 E5:1|G5:1.5 F5:.5 D5:2|Eb5:1 F5:1 G5:1.5 F5:.5|E5:2 C#5:1 E5:1|D5:3 -:1
|F5:1 A5:2 G5:.5 F5:.5|E5:1.5 F5:.5 G5:2|Bb5:1.5 A5:.5 G5:1 D5:1|F5:1 A5:2 -:1|D6:1.5 C6:.5 Bb5:1 F5:1|C6:1.5 A5:.5 F5:2|G5:1 Bb5:1 G5:1 Eb5:1|E5:1 G5:2 -:1
|D5:1 A5:2 G5:.5 F5:.5|E5:1.5 F5:.5 G5:1 C5:1|D5:1 F5:1 D5:.5 C5:.5 Bb4:1|C5:1 E5:2 -:1|G5:1 Bb5:1.5 A5:.5 G5:1|F5:1.5 E5:.5 D5:1 A4:1|Eb5:2 E5:1 C#5:1|D5:4`);
// Tema da Subida: o canto do solista de cada área.
export const SUBIDA = ler(`D5:.5 -:.5 D5:.5 E5:.5 F5:1 A5:1|G5:1.5 F5:.5 E5:1 C5:1|D5:.5 F5:.5 Bb5:1 A5:.5 G5:.5 F5:1|E5:2 -:2|G5:.5 A5:.5 Bb5:1 G5:1 D5:1|F5:.5 G5:.5 A5:1 F5:1 D5:1|Eb5:1 G5:1 F5:.5 Eb5:.5 D5:1|E5:1.5 -:2.5
|A5:1 A5:.5 G5:.5 F5:1 D5:1|E5:.5 F5:.5 G5:1.5 E5:.5 C5:1|F5:1 D5:.5 F5:.5 Bb5:1.5 A5:.5|A5:2 -:.5 G5:.5 F5:.5 E5:.5|D5:1 G5:1 Bb5:1 A5:.5 G5:.5|G5:1.5 F5:.5 Eb5:1 G5:1|A5:1 E5:1 G5:.5 F5:.5 E5:.5 C#5:.5|D5:2 -:2
|A5:1.5 G5:.5 F5:1 C5:1|E5:.5 F5:.5 G5:2 -:1|Bb5:1.5 A5:.5 G5:.5 F5:.5 D5:1|F5:1 A5:1.5 -:1.5|D6:1 C6:.5 Bb5:.5 F5:1 Bb5:1|C6:1.5 A5:.5 F5:1 A5:1|G5:.5 Bb5:.5 G5:.5 F5:.5 Eb5:1 G5:1|G5:1 E5:1 C5:.5 D5:.5 E5:1
|D5:1 A5:1 A5:.5 G5:.5 F5:.5 E5:.5|G5:1 E5:.5 G5:.5 C6:1 G5:1|F5:1 D5:.5 F5:.5 Bb5:1 F5:1|E5:1 A5:1.5 -:1.5|Bb5:.5 A5:.5 G5:1 D5:1 G5:1|A5:1.5 F5:.5 D5:1 F5:1|Eb5:.5 F5:.5 G5:1 E5:.5 G5:.5 C#5:1|D5:2 -:2`);
// Tema do Guardião: curto, pesado, girando em volta do mi♭.
export const GUARDIAO = ler(`D5:1.5 Eb5:.5 D5:1 A4:1|D5:1.5 F5:.5 A5:2|Bb5:1.5 A5:.5 G5:1 Eb5:1|F5:1 D5:2 -:1|D5:1.5 C5:.5 Bb4:1 F5:1|E5:1 G5:1 C6:2|Bb5:1 G5:1 Eb5:1 G5:1|A5:2 C#5:1 E5:1
|A4:1.5 Bb4:.5 A4:1 D5:1|G4:1.5 A4:.5 G4:1 C5:1|F4:1.5 G4:.5 F4:1 Bb4:1|E4:2 A4:2|Bb4:1.5 A4:.5 G4:1 D5:1|A4:1.5 G4:.5 F4:1 D5:1|G4:1 Bb4:1 A4:1 C#5:1|D5:3 -:1
|D5:2 Bb4:1 G4:1|F5:2 D5:1 A4:1|G5:2 Eb5:1 Bb4:1|F5:3 -:1|D5:1 Eb5:1 D5:1 Bb4:1|C5:1 D5:1 C5:1 A4:1|Bb4:1.5 C5:.5 Bb4:1 G4:1|A4:1 C#5:1 E5:2
|A5:1.5 Bb5:.5 A5:1 D5:1|F5:1.5 E5:.5 D5:2|G5:1 Bb5:1.5 A5:.5 G5:1|A5:1 D5:2 -:1|D5:1 F5:1 D5:1 Bb4:1|G5:1 F5:.5 Eb5:.5 D5:1 Bb4:1|Eb5:1 G5:1 E5:1 C#5:1|D5:3 -:1`);
// Contracanto em notas longas, sempre no sentido contrário ao tema.
export const CONTRA = ler(`F4:2 A4:2|G4:4|F4:2 Bb4:2|C5:2 A4:2|Bb4:2 D5:2|A4:4|G4:2 Bb4:2|A4:2 G4:2|F4:2 A4:2|G4:2 E4:2|F4:2 D4:2|E4:4|D4:2 G4:2|Bb4:2 G4:2|A4:2 G4:2|F4:4
|A4:2 C5:2|C5:2 G4:2|D5:2 Bb4:2|A4:4|F4:2 Bb4:2|A4:2 C5:2|Bb4:4|C5:2 G4:2|F4:4|G4:4|F4:2 D4:2|E4:4|D4:2 G4:2|A4:2 F4:2|G4:2 A4:2|A4:4`);

// Cada área troca solista, acompanhamento, tambores, ornamento e célula rítmica (2 compassos; 16 ou 12 passos cada). Inspiração de timbre, nenhum toque ritual citado.
// Célula de acompanhamento: número = nota do acorde, do grave ao agudo. Tambor: X forte, x médio, o leve. Metal: a/b = duas campânulas.
const celula = (a, b = a) => [a, b];
export const AREAS = {
  akan: { bpm: 100, solo: 'kora', orn: ['oitava', 'apojatura'], p: 0.5, acomp: 'balafon', base: 57, cel: celula('0.2.1.3.0.2.3.1.', '0.2.1.4.3.2.1.2.'), g: ['tamborao', 'X.....x.X...x...', 'X.....x.X..x..x.'], m: ['falante', '...x..x....x..x.', '..x...x.x..x.xx.'], a: ['caxixi', 'x.ox.ox.x.ox.ox.'] },
  xintoista: { bpm: 84, solo: 'koto', orn: ['repique', 'escorrega', 'cascata'], p: 0.6, acomp: 'koto', base: 50, cel: celula('0.......3.2.1...', '0.....4.3...2.1.'), g: ['taiko', 'X...........x...', 'X.......x.x.xxxx'], m: ['taikoAro', '......x.......o.', '......x...o.o.oo'], a: ['hyoshigi', '........x.......', '........x...o...'] },
  mexica: { bpm: 104, solo: 'barro', orn: ['mordente', 'escorrega'], p: 0.35, acomp: 'teponaztli', base: 50, cel: celula('0..1.0..1..0.1..', '0..1.0..1.0.1.1.'), g: ['huehuetl', 'X...X...X.x.X...', 'X...X...X.x.X.x.'], m: ['huehuetlAro', '..x...x.....x.x.', '..x...x...xx..x.'], a: ['chocalho', 'x.o.x.o.x.o.x.oo'] },
  nordica: { bpm: 88, solo: 'tagelharpa', oit: -12, orn: ['mordente', 'bordao'], p: 0.5, acomp: 'liraEscura', base: 45, cel: celula('0...2...1...2...', '0...2...3...1...'), g: ['moldura', 'X.......x.......', 'X.......x.....x.'], m: ['moldura', '......o.......o.', '......o...o...x.'], a: ['aro', '....x.......x...'] },
  brasileira: { bpm: 108, solo: 'viola', orn: ['terca', 'apojatura'], p: 0.5, acomp: 'viola', base: 50, cel: celula('0.12..1.0.2.1.2.', '0.12..3.2.1..12.'), g: ['tambor', 'X..x....X..x..x.', 'X..x....X.x...x.'], m: ['tamborAgudo', '..x...xo..x...xo', '..x...xo..x.x.xo'], a: ['caxixi', 'x.oxx.oxx.oxx.ox'], metal: ['agogo', 'a..b.a.b..a.b.b.', 'a..b.a..a.b..b.b'] },
  grega: { bpm: 96, solo: 'lira', orn: ['rolo', 'apojatura'], p: 0.45, acomp: 'lira', base: 50, cel: celula('0.1.2...3.2.1...', '0.1.2.3.4...2.1.'), g: ['timpano', 'X.....X...x.....', 'X.....X...x...x.'], m: ['timpano', '....o.......o.x.', '....o...o...o.x.'], a: ['crotalo', '..x.x.....x.x...', '..x.x...x.x.x...'] },
  egipcia: { bpm: 92, solo: 'ney', orn: ['mordente', 'escorrega'], p: 0.5, acomp: 'harpaNilo', base: 45, cel: celula('0...2.1...2.1...', '0...2.1.3...2.1.'), g: ['moldura', 'X.....x.X.......', 'X.....x.X...x...'], m: ['tamborAgudo', '...x....x.x.....', '...x....x.x..xo.'], metal: ['sistro', 'x...o...x...o.xo'] },
  hindu: { bpm: 102, solo: 'sitar', oit: -12, orn: ['escorrega', 'repique', 'mordente'], p: 0.65, acomp: 'tanpura', base: 45, cel: celula('1...2...2...0...'), g: ['bayan', 'X.....x...X...x.', 'X.....x.X...x...'], m: ['dayan', '..x.o..xx.o..x.o', '..x.o.xxx.o.xx.o'], metal: ['talas', 'x.......x.......', 'x.......x.....x.'] },
  mesopotamica: { bpm: 80, solo: 'liraTouro', oit: -12, orn: ['rolo', 'oitava'], p: 0.5, acomp: 'liraTouro', base: 38, cel: celula('0.....1...0...1.', '0.....1.2.1.0...'), g: ['tamborao', 'X.........X.....', 'X.........X...x.'], m: ['moldura', '....x..o....x...', '....x..o....x.xo'], metal: ['cimbalo', 'x...............', '........o.......'] },
  celta: { bpm: 104, solo: 'flauta', orn: ['mordente', 'apojatura'], p: 0.55, terc: true, acomp: 'harpaCelta', base: 57, cel: celula('0.21.20.21.3', '0.21.23.42.1'), g: ['bodhran', 'X..x..X..x.x', 'X..x..X.xx.x'], m: ['bodhran', '.ox.ox.ox.o.', '.ox.ox.o.xox'], a: ['aro', '..x..x..x..x'] },
  polinesia: { bpm: 106, solo: 'voz', oit: -12, orn: ['escorrega'], p: 0.5, acomp: 'bambu', base: 57, cel: celula('0.0.1.0.2.0.1.0.', '0.0.1.0.2.2.1.1.'), g: ['pahu', 'X..X..x.X.......', 'X..X..x.X...x.x.'], m: ['fenda', '..x..xo...x.xxo.', '..x..xo.x.x.xxoo'], a: ['aro', 'x.......x.......'] },
  eslava: { bpm: 86, solo: 'gusli', orn: ['rolo', 'repique'], p: 0.6, acomp: 'gusli', base: 50, cel: celula('0.2.3.2.1.2.3.2.', '0.2.3.4.3.2.1.2.'), g: ['tamborao', 'X.......X.......', 'X.......X...x...'], m: ['moldura', '....o.......o...', '....o.......o.o.'], metal: ['guizos', 'x.o.x.o.x.o.x.o.'], coro: 'coroGrave' },
};
const AREA0 = 'grega';

// Motivos dos pactos: 4 a 5 tempos, no tom da música. `mais` = sons de apoio [tempo, instrumento, nota].
export const MOTIVOS = {
  anansi: { ins: 'kora', txt: 'A4:.25 D5:.25 A5:.25 E5:.25 G5:.25 D5:.25 F5:.25 C5:.25 E5:.5 A4:.5 D5:1.5', mais: [[3, 'falante', 0]] }, // fio que vai e volta
  amaterasu: { ins: 'koto', txt: 'D4:.5 A4:.5 D5:1 E5:.5 A5:2', mais: [[2.5, 'sino', 74], [2.5, 'sino', 81]] }, // o sol sobe em quintas
  quetzalcoatl: { ins: 'barro', txt: 'D5:.5 E5:.25 G5:.25 F5:.25 A5:.5 G5:.25 C6:.5 A5:.5 D6:1.5', mais: [[0, 'huehuetl', 0], [3, 'chocalho', 0], [3.25, 'chocalho', 0]] }, // ondula e levanta voo
  loki: { ins: 'lira', txt: 'D5:.25 Eb5:.25 D5:.25 -:.25 G#4:.5 A4:.25 -:.25 C#5:.25 D5:.25 F5:.25 -:.25 G#5:.5 A5:1', mais: [[1, 'aro', 0], [3, 'aro', 3]] }, // passo em falso
  iansa: { ins: 'viola', txt: 'A4:.125 C5:.125 D5:.125 E5:.125 F5:.125 G5:.125 A5:.25 G5:.125 A5:.125 C6:.125 A5:.125 G5:.5 A5:.5 D5:.5 D6:1.25', mais: [[0, 'tamborao', 0], [3, 'tamborao', 0], [3.25, 'tambor', 0], [3.5, 'tambor', 2]] }, // rajada e trovão
  cronos: { ins: 'harpa', txt: 'D5:.5 A4:.5 D5:.5 A4:.5 C5:.5 G4:.5 A4:1.5', mais: [[0, 'sinoGrave', 50], [1, 'hyoshigi', 0], [2, 'hyoshigi', 0], [3, 'sinoGrave', 45]] }, // pêndulo
  bastet: { ins: 'ney', txt: 'A5:.75 Bb5:.25 A5:.25 G5:.25 F5:.5 E5:.25 F5:.25 D5:1.75', mais: [[0, 'sistro', 0], [1.5, 'sistro', 0], [2.5, 'sistro', 0]] }, // passo macio
  shiva: { ins: 'sitar', txt: 'D4:.5 D5:.25 Eb5:.25 D5:.25 A4:.25 Bb4:.25 A4:.25 D5:.5 F#5:.5 G5:.25 A5:1.5', mais: [[0, 'bayan', 0], [2, 'dayan', 0], [2.5, 'dayan', 0], [2.75, 'dayan', 0], [3.25, 'bayan', 0]] }, // dança que acende
  eris: { ins: 'arco', txt: 'A4:.5 Ab4:.5 D5:.5 Eb5:.5 C#5:.25 D5:.25 G#4:.5 A4:1.5', par: 1, mais: [[3, 'cimbalo', 0]] }, // duas vozes que discordam
  morfeu: { ins: 'coro', txt: 'F5:.75 E5:.75 D5:.5 A4:1 C5:.5 D5:1.5', mais: [[0, 'harpa', 62], [0.75, 'harpa', 69], [1.5, 'harpa', 74], [2, 'sino', 81], [3.5, 'harpa', 65]] }, // acalanto
  hefesto: { ins: 'liraTouro', txt: 'D3:.5 D3:.25 D3:.25 F3:.5 D3:.5 G3:.5 F3:.25 E3:.25 D3:1.25', mais: [[0, 'bigorna', 0], [1, 'bigorna', 0], [1.5, 'bigorna', 3], [2, 'bigorna', 0], [3, 'bigorna', 0]] }, // martelo na bigorna
  iara: { ins: 'voz', txt: 'A4:.75 D5:.5 C5:.25 F5:1 E5:.25 D5:.25 G5:.5 A5:1.25', liga: true, mais: [[0, 'harpa', 57], [0.25, 'harpa', 62], [0.5, 'harpa', 69], [1.5, 'harpa', 60], [1.75, 'harpa', 65], [2, 'harpa', 72]] }, // canto que puxa para a água
};
for (const m of Object.values(MOTIVOS)) { m.notas = ler(m.txt)[0]; m.tempos = m.notas.total; }

// --- ferramentas -------------------------------------------------------------------
const acaso = (a, b = 0, c = 0) => { let t = Math.imul(a + 1, 0x9e3779b1) ^ Math.imul(b + 7, 0x85ebca6b) ^ Math.imul(c + 13, 0xc2b2ae35); t = Math.imul(t ^ (t >>> 15), 0x2c1b3c6d); t = Math.imul(t ^ (t >>> 12), 0x297a2d39); return ((t ^ (t >>> 15)) >>> 0) / 4294967296; };
const notaAcima = (pc, base) => base + ((((pc - base) % 12) + 12) % 12);
const SALTO = (ac, k) => (((ac[k] - ac[0]) % 12) + 12) % 12;
const grauAcorde = (ac, i, base) => notaAcima(ac[0], base) + [0, SALTO(ac, 2), 12, 12 + SALTO(ac, 1), 12 + SALTO(ac, 2), 24][i]; // fundamental, quinta, oitava, terça, quinta, oitava
const ESCALA = [2, 4, 5, 7, 9, 10, 12]; // ré mi fá sol lá si♭ dó
export const vizinha = (m, d) => { for (let k = m + d; ; k += d) if (ESCALA.includes(((k % 12) + 12) % 12) || ((k % 12) + 12) % 12 === 0) return k; };
const acordeEm = (H, c, t) => { const h = H[c % 32]; return ACORDES[h.length > 1 && t >= 2 ? h[1] : h[0]]; };
// Três vozes do coro dentro de uma tessitura: a mais próxima da fundamental de cima, sem saltos.
const vozes = (ac, base = 57) => ac.map((pc) => notaAcima(pc, base)).sort((a, b) => a - b);

// Tensão do combate pelos andares: 0 a 4.
export const nivelDe = (andar = 1) => (andar >= 21 ? 4 : andar >= 11 ? 3 : andar >= 6 ? 2 : andar >= 3 ? 1 : 0);
export const andamento = ({ estado, area, andar = 1, fase = 1 }) => estado === 'titulo' ? 60 : estado === 'fim' ? 52 : estado === 'chefe' ? [126, 126, 133, 142][fase] || 142 : (AREAS[area] || AREAS[AREA0]).bpm * (1 + nivelDe(andar) * 0.015);

const FORCA = { X: 1, x: 0.68, o: 0.4, a: 0.8, b: 0.66 };
const VIRADAS = ['..x.x.x.X.xxX.xX', 'x..x..x.x.xxxxXX', '....x.xxX..xX.XX'];

// Devolve os eventos de um compasso: { t, d } em tempos, ca = camada, ins, m = nota (ou afinação do tambor), v = força, de = nota de onde escorrega, p = prioridade (2 cai primeiro).
export function compasso({ estado, area, c, andar = 1, fase = 1, pacto = '' }) {
  const E = [], poe = (t, d, ca, ins, m, v, x) => { const h = acaso(c, E.length, ins.length), k = acaso(c, E.length, 99); E.push({ t: Math.max(0, t + (t ? (h - 0.5) * 0.026 : 0)), d, ca, ins, m, v: v * (0.9 + 0.2 * k), de: x?.de ?? 0, p: x?.p ?? 1 }); };
  if (estado === 'chefe') chefe(poe, c, AREAS[area] || AREAS[AREA0], fase);
  else if (estado === 'andar') combate(poe, c, AREAS[area] || AREAS[AREA0], nivelDe(andar), pacto);
  else if (estado === 'fim') recolhida(poe, c); else menu(poe, c);
  return E.sort((a, b) => a.t - b.t);
}

const batida = (poe, ca, txt, ins, v, op = {}) => { const passo = 4 / txt.length; for (let i = 0; i < txt.length; i++) { const f = FORCA[txt[i]]; if (f) poe(i * passo, 1, ca, ins, txt[i] === 'b' ? -5 : 0, f * v, op); } };
const arpejo = (poe, H, c, txt, ins, base, v, d, op = { p: 2 }, gira = 0) => { const passo = 4 / txt.length; for (let i = 0; i < txt.length; i++) if (txt[i] !== '.') { const t = i * passo, g = (+txt[i] + (gira && i % 4 ? gira : 0)) % 5; poe(t, d, op.ca ?? 'acomp', ins, grauAcorde(acordeEm(H, c, t), g, base), v * (i ? 0.82 : 1) * (g > 2 ? 0.85 : 1), op); } };
const baixoE = (poe, H, c, txt, ins, v, d) => { // a última nota do compasso caminha para a fundamental seguinte
  const passo = 4 / txt.length, prox = notaAcima(acordeEm(H, c + 1, 0)[0], 36); for (let i = 0; i < txt.length; i++) { const t = i * passo, ch = txt[i]; if (ch === '.') continue; const r = notaAcima(acordeEm(H, c, t)[0], 36); poe(t, d, 'baixo', ins, ch === 'p' ? vizinha(prox, r > prox ? 1 : -1) : ch === '5' ? r + 7 : r, v * (i ? 0.8 : 1), { p: 0 }); }
};
const pedal = (poe, H, c, v, quinta = true) => { const h = H[c % 32], n = h.length; h.forEach((a, i) => { const r = notaAcima(ACORDES[a][0], 38); poe(i * 2, 4 / n, 'drone', 'drone', r, v, { p: 0 }); if (quinta) poe(i * 2, 4 / n, 'drone', 'drone', r + 7, v * 0.5); }); };
const coral = (poe, H, c, ins, base, v) => { const h = H[c % 32], n = h.length; h.forEach((a, i) => vozes(ACORDES[a], base).forEach((m, k) => poe(i * 2 + k * 0.06, 4 / n, 'coro', ins, m, v * (k === 1 ? 0.8 : 1)))); };
const canto = (poe, tema, c, ins, oit, v, ca = 'canto', liga = false) => { let ant = 0; for (const n of tema[c % 32]) { poe(n.t, n.d, ca, ins, n.m + oit, v * (n.t ? 0.9 : 1), { p: 0, de: liga && ant ? Math.max(-3, Math.min(3, ant - n.m)) : 0 }); ant = n.m; } };

// Solista da área: a mesma linha, com o sotaque do instrumento.
function solista(poe, tema, c, A, v, oit = 0, fim = 4) {
  const o = (A.oit || 0) + oit, su = (t) => (A.terc ? Math.floor(t) + (t % 1 ? 0.667 : 0) : t); let ant = 0;
  tema[c % 32].forEach((n, i) => {
    if (n.t >= fim) return; const t = su(n.t), m = n.m + o, r = acaso(c, i, 31), orn = r < A.p ? A.orn[Math.floor(acaso(c, i, 57) * A.orn.length)] : '', w = v * (n.t % 2 ? 0.86 : 1), P = { p: 0 };
    if (orn === 'apojatura' && n.d >= 1) { poe(t, 0.12, 'solo', A.solo, vizinha(m, 1), w * 0.7, P); poe(t + 0.12, n.d - 0.12, 'solo', A.solo, m, w, P); }
    else if (orn === 'mordente' && n.d >= 1) { poe(t, 0.14, 'solo', A.solo, m, w * 0.8, P); poe(t + 0.14, 0.14, 'solo', A.solo, vizinha(m, 1), w * 0.75, P); poe(t + 0.28, n.d - 0.28, 'solo', A.solo, m, w, P); }
    else if (orn === 'repique' && n.d >= 1) { let u = 0, k = 0.5; while (u < n.d - 0.08) { poe(t + u, 0.5, 'solo', A.solo, m, w * (u ? 0.5 + 0.1 * (u / n.d) : 1), P); u += k; k = Math.max(0.16, k * 0.72); } }
    else if (orn === 'escorrega') poe(t, n.d, 'solo', A.solo, m, w, { p: 0, de: ant && ant < m ? -2 : n.d >= 1 ? -1 : 1 });
    else if (orn === 'oitava') { poe(t, n.d, 'solo', A.solo, m, w, P); poe(t + Math.min(0.25, n.d / 2), 0.5, 'solo', A.solo, m > 70 ? m - 12 : m + 12, w * 0.42); }
    else if (orn === 'terca') { poe(t, n.d, 'solo', A.solo, m, w, P); poe(t + 0.03, n.d, 'solo', A.solo, vizinha(vizinha(m, -1), -1), w * 0.66); }
    else if (orn === 'rolo' && n.d >= 1) { const ac = acordeEm(HARMONIA, c, n.t); [0, 1, 3].forEach((g, k) => { const q = grauAcorde(ac, g, m - 16); if (q < m - 1) poe(t + k * 0.045, n.d, 'solo', A.solo, q, w * 0.5); }); poe(t + 0.15, n.d, 'solo', A.solo, m, w, P); }
    else if (orn === 'cascata' && n.d >= 2) { poe(t, n.d, 'solo', A.solo, m, w, P); let q = m; for (let k = 0; k < 6; k++) { q = vizinha(q, -1); poe(t + n.d / 2 + k * 0.14, 0.6, 'solo', A.solo, q, w * (0.34 + k * 0.03)); } }
    else if (orn === 'bordao') { poe(t, n.d, 'solo', A.solo, m, w, P); if (m - 62 > 4) poe(t, n.d, 'solo', A.solo, 57, w * 0.34); }
    else poe(t, n.d, 'solo', A.solo, m, w, P);
    ant = m;
  });
}
function motivo(poe, id, t0, v) { const M = MOTIVOS[id]; if (!M) return; let ant = 0; for (const n of M.notas) { poe(t0 + n.t, n.d, 'motivo', M.ins, n.m, v, { p: 0, de: M.liga && ant ? Math.max(-4, Math.min(4, ant - n.m)) : 0 }); if (M.par) poe(t0 + n.t + 0.02, n.d, 'motivo', M.ins, n.m + M.par, v * 0.6); ant = n.m; } for (const [t, ins, m] of M.mais) poe(t0 + t, 1.5, 'motivo', ins, m, v * 0.6); }

// (a) Menu: harpa e saltério, sino ao longe, coro. Três voltas de 32 compassos com arranjos diferentes.
const DEDOS = ['0.2.4.3.2.4.3.1.', '0.1.2.3.4.3.2.1.', '0...2.3.4...3.2.', '0.2.3.4...3.2...'];
function menu(poe, c) {
  const n = c % 32, sec = n >> 3, volta = Math.floor(c / 32) % 3, H = HARMONIA, fimFrase = n % 8 === 7;
  pedal(poe, H, c, 0.7, n % 4 < 2);
  arpejo(poe, H, c, volta === 2 && sec === 1 ? '0.12.34.32.1' : fimFrase ? '0.2.3...........' : DEDOS[(n + volta + sec) % 4], 'harpa', 50, 0.5, 2.5);
  if (n % 8 === 0) { poe(0, 8, 'sino', 'sino', 62, 0.9, { p: 0 }); poe(2, 8, 'sino', 'sino', 69, 0.4); } else if (n % 8 === 4) poe(2, 8, 'sino', 'sino', notaAcima(acordeEm(H, c, 2)[2], 67), 0.5);
  if (volta || n > 3) coral(poe, H, c, 'coro', sec === 2 ? 60 : 57, (sec === 3 ? 0.44 : 0.34) * Math.min(1, 0.3 + (volta || n > 7 ? n % 8 : n - 4) * 0.18)); // entra de longe e cresce na frase
  if (sec === 1 || sec === 3) coral(poe, H, c, 'coroGrave', 45, 0.26);
  const T = TORRE;
  if (volta === 0) { if (sec !== 2) canto(poe, T, c, 'harpa', 0, 1); else { canto(poe, T, c, 'salterio', 0, 0.9); canto(poe, CONTRA, c, 'arco', -12, 0.5, 'contra', true); } if (sec === 3) canto(poe, T, c, 'coro', 0, 0.36, 'coro', true); }
  else if (volta === 1) { if (sec === 0) { if (n % 4 > 1) canto(poe, T, c, 'salterio', 0, 0.7); } else if (sec === 1) canto(poe, T, c, 'arco', -12, 0.85, 'contra', true); else if (sec === 2) canto(poe, T, c, 'coro', 0, 0.8, 'coro', true); else { canto(poe, T, c, 'harpa', 0, 1); canto(poe, CONTRA, c, 'arco', -12, 0.5, 'contra', true); } }
  else { if (sec < 2) canto(poe, T, c, sec ? 'harpa' : 'salterio', 0, 0.95); else { canto(poe, T, c, 'harpa', sec === 2 ? -12 : 0, 1); canto(poe, CONTRA, c, 'coro', 0, 0.5, 'coro', true); } if (sec === 1) canto(poe, CONTRA, c, 'salterio', 0, 0.4); }
}
// Fim da run: o tema do menu recolhido, uma voz de harpa, coro baixo e muito silêncio.
function recolhida(poe, c) {
  const n = [24, 8, 16, 0][(c >> 3) % 4] + (c % 8), H = HARMONIA; pedal(poe, H, n, 0.6, false);
  if (n % 4 === 0) poe(0, 8, 'sino', 'sino', n % 8 ? 69 : 62, 0.55, { p: 0 });
  arpejo(poe, H, n, n % 8 === 7 ? '0...............' : ['0.....2...3.....', '0...1...2.......'][n % 2], 'harpa', 50, 0.55, 3); canto(poe, TORRE, n, 'harpa', (c >> 3) % 2 ? -12 : 0, 0.95);
  if (n % 8 > 1) coral(poe, H, n, 'coro', 57, 0.42); if ((c >> 3) % 4 > 1) canto(poe, CONTRA, n, 'arco', -12, 0.4, 'contra', true);
}
// (b, d) Combate: a área canta, a percussão é dela, e as cordas apertam com o andar.
function combate(poe, c, A, nv, pacto) {
  const n = c % 32, sec = n >> 3, volta = Math.floor(c / 32) % 3, H = HARMONIA, par = c % 2, cita = n % 16 === 15 && !!pacto, vazio = volta > 0 && sec === 2 && n % 8 < 4 && nv < 4, vira = n % 8 === 7;
  pedal(poe, H, c, 0.55, nv > 1); baixoE(poe, H, c, nv < 2 ? ['0.....0.5.....p.', '0.......5...0.p.'][par] : ['0..0..0.5..0..p.', '0..0..0.5.0.p.p.'][par], 'baixo', 0.9, 0.9);
  if (!(volta === 2 && sec === 0 && n % 2)) arpejo(poe, H, c, A.cel[par], A.acomp, A.base, A.acomp === 'tanpura' ? 0.34 : 0.62, 1.2, { p: 2 }, sec === 2 ? 1 : volta === 1 && sec === 3 ? 2 : 0);
  // percussão
  batida(poe, 'grave', A.g[1 + par] || A.g[1], A.g[0], 0.9, { p: 0 }); if (A.metal) batida(poe, 'metal', A.metal[1 + par] || A.metal[1], A.metal[0], 0.7);
  if (!vazio) { batida(poe, 'medio', vira ? VIRADAS[(volta + sec) % 3] : A.m[1 + par] || A.m[1], A.m[0], vira ? 0.6 + nv * 0.06 : 0.55 + nv * 0.08); if (A.a && nv > 0) batida(poe, 'agudo', A.a[1 + par] || A.a[1], A.a[0], 0.45 + nv * 0.06, { p: 2 }); }
  if (nv >= 4 && !par) batida(poe, 'grave', '......x.......xx', 'tamborao', 0.6);
  // cordas tensas
  if (nv >= 1 && !(vazio && nv < 3)) arpejo(poe, H, c, nv < 3 ? ['0.0.1.0.0.0.2.1.', '0.0.1.0.2.0.1.0.'][par] : ['0.001.000.002.10', '0.001.000.201.01'][par], 'arcoCurto', 45, 0.42 + nv * 0.09, 0.3, { p: 2, ca: 'arco' });
  if (nv >= 2) canto(poe, CONTRA, c, 'arco', 0, 0.5 + nv * 0.05, 'contra', true);
  if (A.coro || nv >= 3) coral(poe, H, c, A.coro || 'coro', A.coro ? 45 : 57, A.coro ? 0.7 : 0.5);
  if (nv >= 3 && n % 8 > 3) poe(0, 4, 'arco', 'arcoTremolo', notaAcima(acordeEm(H, c, 0)[2], 69), 0.4 + (n % 4) * 0.08);
  if (nv >= 4 && n % 8 === 0) poe(0, 8, 'sino', 'sinoGrave', 50, 0.7);
  // canto
  const f = cita ? 2 : 4;
  if (volta === 1 && sec < 2) { canto(poe, TORRE, c, sec ? 'coro' : 'arco', sec ? 0 : -12, 0.72, 'canto', true); if (n % 4 > 1) solista(poe, SUBIDA, c, A, 0.8, 0, f); }
  else if (volta === 2 && sec === 2) solista(poe, TORRE, c, A, 1, 0, f);
  else { solista(poe, SUBIDA, c, A, 1, volta === 2 && sec === 0 && A.solo !== 'voz' && !A.oit ? -12 : 0, f); if (volta === 2 && sec === 3 && nv) canto(poe, CONTRA, c, 'coro', 0, 0.45, 'coro', true); }
  if (cita) motivo(poe, pacto, 2, 0.5);
}
// (c) Chefe: o sino grave conta a fase (1, 2 ou 3 badaladas) e cada fase soma camadas.
function chefe(poe, c, A, fase) {
  const n = c % 32, sec = n >> 3, volta = Math.floor(c / 32) % 2, H = HARMONIA_CHEFE, par = c % 2, vira = n % 8 === 7;
  pedal(poe, H, c, 0.55);
  if (n % 4 === 0) for (let i = 0; i < fase; i++) poe(i, 8, 'sino', 'sinoGrave', 50, 1 - i * 0.12, { p: 0 });
  batida(poe, 'grave', [['X.....x.X.......', 'X.....x.X...x...'], ['X..x..X.X..x..X.', 'X..x..X.X..xX.X.'], ['X.xx..X.X.xx.xX.', 'X.xx..X.X.xxX.XX']][fase - 1][par], 'tamborao', 1 - fase * 0.06, { p: 0 });
  batida(poe, 'medio', vira ? VIRADAS[(sec + fase) % 3] : (A.m[1 + par] || A.m[1]), A.m[0], 0.55 + fase * 0.1);
  if (A.metal) batida(poe, 'metal', A.metal[1 + par] || A.metal[1], A.metal[0], 0.5); if (fase > 1 && A.a) batida(poe, 'agudo', A.a[1 + par] || A.a[1], A.a[0], 0.55, { p: 2 });
  if (fase > 2) batida(poe, 'medio', par ? '....x.......x.xx' : '....x.......x...', 'taiko', 0.8);
  baixoE(poe, H, c, fase < 2 ? '0.0.0.0.0.0.5.p.' : ['0.000.000.005.p.', '0.000.005.000.pp'][par], 'baixo', 1 - fase * 0.17, 0.28);
  arpejo(poe, H, c, [['0...0.1.0...0.2.', '0...0.1.0.2.1.0.'], ['0.001.000.002.10', '0.001.000.201.01'], ['0010020100100212', '0010020102102120']][fase - 1][par], 'arcoCurto', 45, 0.5, 0.3, { p: 2, ca: 'arco' });
  // tema: cordas graves, depois em oitavas, depois com o coro inteiro; o solista da área toma a parte B
  const B = sec === 2, T = GUARDIAO;
  if (B && !(volta && fase > 1)) { solista(poe, T, c, A, 1); if (fase > 1) canto(poe, T, c, 'arco', -12, 0.5, 'canto', true); } else { canto(poe, T, c, 'arco', volta ? 0 : -12, 0.9, 'canto', true); if (fase > 1) canto(poe, T, c, 'arco', volta ? -12 : 0, 0.6, 'canto', true); if (sec === 1 && n % 4 > 1) solista(poe, T, c, A, 0.7); }
  if (fase > 1 || B) coral(poe, H, c, fase > 2 && !B ? 'coro' : 'coroGrave', fase > 2 && !B ? 57 : 45, fase > 2 ? 0.42 : 0.5);
  if (fase > 2) { canto(poe, T, c, 'coro', 0, 0.55, 'coro', true); poe(0, 4, 'arco', 'arcoTremolo', notaAcima(acordeEm(H, c, 0)[2], 74), 0.3); }
  else if (fase > 1 && n % 8 > 3) poe(0, 4, 'arco', 'arcoTremolo', notaAcima(acordeEm(H, c, 0)[0], 69), 0.3);
}
// Troca de fase: a harmonia para, o tambor rufa crescendo, as cordas sobem e o sino anuncia quantas fases já foram.
export function virada(fase) {
  const E = [], p = (t, d, ca, ins, m, v) => E.push({ t, d, ca, ins, m, v, de: 0, p: 0 }); p(0, 8, 'sino', 'sinoGrave', 45, 1);
  for (let i = 0; i < 12; i++) p(1 + i * 0.25, 1, i % 4 ? 'medio' : 'grave', i % 4 ? 'taiko' : 'tamborao', i > 7 ? 2 : 0, 0.5 + i * 0.06); [57, 58, 61, 64].forEach((m, i) => p(i, 1, 'arco', 'arcoTremolo', m + (fase > 2 ? 12 : 0), 0.5 + i * 0.14)); p(0, 4, 'drone', 'drone', 45, 0.9); p(0, 4, 'coro', 'coroGrave', 45, 0.8); if (fase > 2) p(2, 2, 'coro', 'coro', 69, 0.8); return E;
}
// Pacto: dois compassos de porta aberta; o motivo do deus sobre ré vazio, e os tambores chamando a subida.
export const PRELUDIO = 2;
export function preludio(i, pacto) {
  const E = [], poe = (t, d, ca, ins, m, v, x) => E.push({ t, d, ca, ins, m, v, de: x?.de ?? 0, p: x?.p ?? 1 });
  if (!i) { poe(0, 8, 'drone', 'drone', 38, 0.8); poe(0, 8, 'drone', 'drone', 45, 0.5); poe(0, 8, 'sino', 'sino', 62, 0.7); [50, 57].forEach((m) => poe(0, 7, 'coro', 'coroGrave', m, 0.5)); motivo(poe, pacto, 0, pacto === 'shiva' ? 0.55 : 0.8); }
  else [[1, 0.45], [2, 0.6], [2.5, 0.5], [3, 0.8], [3.5, 0.9]].forEach(([t, v]) => poe(t, 1, 'grave', 'tamborao', 0, v));
  return E;
}

// Instrumentos de que uma cena precisa: o tocador fabrica antes de entrar.
export function instrumentosDe({ estado, area, pacto = '' }) {
  if (estado === 'titulo') return ['harpa', 'sino', 'drone', 'coro', 'coroGrave', 'salterio', 'arco']; if (estado === 'fim') return ['harpa', 'sino', 'drone', 'coro', 'arco'];
  const A = AREAS[area] || AREAS[AREA0], M = estado === 'andar' && MOTIVOS[pacto], r = [A.solo, A.acomp, A.g[0], A.m[0], A.a?.[0], A.metal?.[0], 'drone', 'baixo', 'arco', 'arcoCurto', 'tamborao', 'sinoGrave', 'coro', 'coroGrave', 'arcoTremolo']; if (estado === 'chefe') r.push('taiko'); else r.push('sino');
  if (M) r.push(M.ins, ...M.mais.map((x) => x[1])); return [...new Set(r.filter(Boolean))];
}
