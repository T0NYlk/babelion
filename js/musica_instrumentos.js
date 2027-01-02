// Oficina de instrumentos: cada som é calculado uma vez, nota por nota, em Float32Array. Sem WebAudio aqui: roda no Worker e no Node.
import { criarRng } from './util.js';
const TAU = Math.PI * 2, hz = (m) => 440 * 2 ** ((m - 69) / 12), faixa = (a, b, p) => { const r = []; for (let m = a; m <= b; m += p) r.push(m); return r; };
const LACO = 3; // segundos do trecho que se repete: toda frequência é múltipla de 1/LACO, então a volta é contínua

// --- tipos de som --------------------------------------------------------------------
// Corda dedilhada (Karplus-Strong): a linha de atraso é a corda, o filtro do laço é o material.
function corda(f, sr, o, rng) {
  const n = Math.floor(sr * o.dur), y = new Float32Array(n), S = Math.max(0.012, Math.min(0.5, o.escuro * 110 / f)), P = sr / f - S, N = Math.floor(P - 0.1), fr = P - N, C = (1 - fr) / (1 + fr), ro = 10 ** (-3 / (f * o.t60 * (220 / f) ** 0.45));
  const e = new Float32Array(N), a = 1 - Math.exp(-TAU * Math.min(o.ponta * (0.6 + f / 900), sr * 0.4) / sr); let lp = 0, md = 0; const k0 = Math.max(1, Math.floor(N * o.pos));
  for (let i = 0; i < N; i++) { const tri = i < k0 ? i / k0 : 1 - (i - k0) / (N - k0); e[i] = (rng() * 2 - 1) * o.ruido + (tri - 0.5) * 1.6 * (1 - o.ruido); }
  const r = new Float32Array(N); for (let i = 0; i < N; i++) r[i] = e[i] - e[(i - k0 + N) % N] * 0.85; // onde o dedo belisca
  for (let v = 0; v < 2; v++) for (let i = 0; i < N; i++) { lp += a * (r[i] - lp); e[i] = lp; } for (let i = 0; i < N; i++) md += e[i] / N;
  const d = new Float32Array(N); for (let i = 0; i < N; i++) d[i] = e[i] - md; let p = 0, x1 = d[N - 1], ap = ro * x1, ax = ap; // começa como se já estivesse vibrando: sem degrau na primeira volta
  for (let i = 0; i < n; i++) { const x = d[p]; y[i] = x; const q = ro * ((1 - S) * x + S * x1); x1 = x; ap = C * q + ax - C * ap; ax = q; d[p] = ap > 1e-9 || ap < -1e-9 ? ap : 0; if (++p === N) p = 0; }
  return y;
}
function cordaCheia(f, sr, o, rng) {
  let y = corda(f, sr, o, rng); if (o.dupla) { const [cents, vol, atraso] = o.dupla, z = corda(f * 2 ** (cents / 1200), sr, o, rng), k = Math.floor(atraso * sr); for (let i = k; i < y.length; i++) y[i] += z[i - k] * vol; }
  if (o.zumbe) { let m = 0; for (const v of y) m = Math.max(m, Math.abs(v)); for (let i = 0; i < y.length; i++) { const v = y[i] / m; y[i] = v + o.zumbe * (Math.max(0, v - 0.12) ** 0.7 * 0.6 - Math.max(0, -v - 0.3) * 0.3); } }
  if (o.corpo) ressoar(y, sr, o.corpo); if (o.dedo) for (let i = 0, lp = 0; i < sr * 0.03; i++) { lp += 0.35 * (rng() * 2 - 1 - lp); y[i] += lp * o.dedo * Math.exp(-i / sr / 0.006); } return y;
}
// Cítara: harmônicos que se abrem e descem, o ponte larga roçando a corda.
function citara(f, sr, o) {
  const n = Math.floor(sr * o.dur), y = new Float32Array(n), K = Math.min(o.harm, Math.floor(sr * 0.42 / f));
  for (let k = 1; k <= K; k++) { const w = TAU * f * k * Math.sqrt(1 + 0.00006 * k * k) / sr, c = 2 * Math.cos(w); let s1 = Math.sin(-w + k), s2 = Math.sin(-2 * w + k), g = 0, alvo = 0; const d = o.cai + k * o.caiH, a = k ** -0.75 * (k % 5 ? 1 : 0.3);
    for (let i = 0; i < n; i++) { if (i % 64 === 0) { const t = i / sr, kc = 2.5 + o.harm * Math.exp(-t * o.desce), q = Math.log(k / kc); alvo = a * Math.exp(-t * d) * (0.35 + o.jawari * Math.exp(-q * q * 2.4)); if (!i) g = 0; } g += (alvo - g) * 0.01; const s = c * s1 - s2; s2 = s1; s1 = s; y[i] += s * g; } }
  return y;
}
// Som sustentado: vozes com vibrato desencontrado sobre uma tabela de onda com formantes; cabeça com ataque e depois o laço.
function sustentado(f, sr, o, rng) {
  const cab = o.cab ?? 0.7, n = Math.floor(sr * (cab + LACO)), y = new Float32Array(n), T = 2048, K = Math.min(o.harm ?? 40, Math.floor(sr * 0.45 / f)), tabs = (o.vogais || [o.forma || []]).map((fo) => { const t = new Float32Array(T); for (let k = 1; k <= K; k++) { const F = f * k; let g = o.seco ?? 0.12; for (const [c, b, a] of fo) g += a * Math.exp(-(((F - c) / b) ** 2)); g *= k ** -o.queda * (o.impar && k % 2 === 0 ? o.impar : 1); const fa = rng() * TAU; for (let i = 0; i < T; i++) t[i] += g * Math.sin(TAU * k * i / T + fa); } return t; });
  const per = (x) => Math.max(1, Math.round(x * LACO)) / LACO, A = tabs[0], B = tabs[1] || A;
  for (let v = 0; v < o.vozes; v++) {
    const f0 = per(f * 2 ** ((o.vozes > 1 ? (v / (o.vozes - 1) - 0.5) * 2 * o.abre : 0) / 1200)), fv = per(o.vib[0] * (0.9 + 0.2 * rng())), pv = rng() * TAU, prof = f0 * (2 ** (o.vib[1] / 1200) - 1) / fv / TAU, p0 = rng(), fm = per(0.34 + 0.3 * v), pm = rng() * TAU, am = (o.treme ? 0 : 0.1), ft = o.treme ? per(o.treme + v * 0.34) : 1, atr = o.vozes > 1 ? rng() * 0.05 : 0;
    // vibrato, vogal e força mudam devagar: calculados a cada 32 amostras e ligados por retas
    const ponto = (t) => { const q = t - cab, ab = Math.min(1, Math.max(0, (t - 0.12) / (cab - 0.12))); let g = 1 + am * Math.sin(TAU * fm * q + pm); if (o.treme) g *= 0.32 + 0.68 * Math.abs(Math.sin(Math.PI * ft * q)) ** 0.6; return [p0 + f0 * (q + cab) - prof * ab * Math.cos(TAU * fv * q + pv) * TAU, B === A ? 0 : 0.5 + 0.5 * Math.sin(TAU * q / LACO + pm), g * (t < atr ? 0 : Math.min(1, (t - atr) / 0.02))]; };
    for (let i = 0, x = ponto(0); i < n; i += 32) { const z = ponto((i + 32) / sr), dp = (z[0] - x[0]) / 32, dm = (z[1] - x[1]) / 32, dg = (z[2] - x[2]) / 32; for (let k = 0, fim = Math.min(32, n - i); k < fim; k++) { const ph = x[0] + dp * k + 8, u = (ph - Math.floor(ph)) * T, j = u | 0, w = u - j, j1 = (j + 1) & (T - 1), a0 = A[j] + (A[j1] - A[j]) * w, b0 = B === A ? a0 : B[j] + (B[j1] - B[j]) * w; y[i + k] += (a0 + (b0 - a0) * (x[1] + dm * k)) * (x[2] + dg * k); } x = z; }
  }
  if (o.ar) { const L = Math.floor(sr * LACO), r = new Float32Array(L), b = ressoador(o.ar[1] || Math.min(f * 2, 6000), o.ar[2], sr); let pot = 0, pr = 0; for (let i = 0; i < L; i++) r[i] = rng() * 2 - 1; const z = new Float32Array(L); for (let k = 0; k < 2; k++) for (let i = 0; i < L; i++) z[i] = b(r[i]); for (const v of z) pr += v * v; for (let i = n - L; i < n; i++) pot += y[i] * y[i]; const g = o.ar[0] * Math.sqrt(pot / pr), c0 = Math.floor(cab * sr); for (let i = 0; i < n; i++) { const t = i / sr, sop = t < cab ? 1 + (o.chiado || 0) * Math.exp(-t / 0.045) * (1 - Math.exp(-t / 0.004)) : 1; y[i] += z[(i - c0 + L * 2) % L] * g * sop; } }
  return y;
}
// Corpo rígido (lâmina, sino, bloco): soma de parciais inarmônicas, cada uma com sua queda.
function modal(f, sr, o, rng) {
  const n = Math.floor(sr * o.dur), y = new Float32Array(n);
  for (const [r, a, t60] of o.parciais) { const F = f * r; if (F > sr * 0.45) continue; for (const bat of o.bate && r > 0.9 ? [-o.bate, o.bate] : [0]) { const w = TAU * (F + bat * Math.sqrt(r)) / sr, c = 2 * Math.cos(w), d = Math.exp(-6.9 / (t60 * sr)); let s1 = -Math.sin(w), s2 = -Math.sin(2 * w), g = a; for (let i = 0; i < n; i++) { const s = c * s1 - s2; s2 = s1; s1 = s; y[i] += s * g; g *= d; } } }
  if (o.estalo) for (let i = 0, lp = 0, m = sr * 0.05; i < m; i++) { lp += (o.estaloCor ?? 0.5) * (rng() * 2 - 1 - lp); y[i] += lp * o.estalo * Math.exp(-i / sr / 0.005); } if (o.zumbe) for (let i = 0; i < n; i++) y[i] += o.zumbe * Math.max(0, y[i] - 0.25); return y;
}
// Pele esticada: modos de membrana com a afinação caindo no golpe, estalo da mão e corpo do tambor.
const MEMBRANA = [[1, 1, 1], [1.59, 0.6, 0.55], [2.14, 0.42, 0.4], [2.3, 0.28, 0.35], [2.65, 0.24, 0.3], [2.92, 0.2, 0.26], [3.5, 0.14, 0.2]], HARMONICA = [[1, 0.9, 1], [2, 0.75, 0.8], [3, 0.5, 0.6], [4.02, 0.3, 0.45], [5.05, 0.16, 0.3]];
function pele(sr, o, rng) {
  const n = Math.floor(sr * o.dur), y = new Float32Array(n);
  for (const [r, a, q] of o.harm ? HARMONICA : MEMBRANA) { let ph = 0; const t60 = o.t60 * q, am = a * (r > 1 ? o.brilho : 1), forca = (t) => am * Math.exp(-6.9 * t / t60) * Math.min(1, t / 0.0015), tom = (t) => TAU * o.f * r * (o.glissa ? 1 + o.glissa * Math.sin(Math.min(1, t / 0.28) * Math.PI) : 1 + o.cai * Math.exp(-t / (o.tcai || 0.028))) / sr;
    for (let i = 0, g = 0, w = tom(0); i < n; i += 16) { const t = (i + 16) / sr, g1 = forca(t), w1 = tom(t); for (let k = 0; k < 16 && i + k < n; k++) { ph += w + (w1 - w) * k / 16; y[i + k] += Math.sin(ph) * (g + (g1 - g) * k / 16); } g = g1; w = w1; if (g < 1e-5 && i > 200) break; } }
  const b = ressoador(o.tapaF, o.tapaQ || 0.8, sr), m = Math.floor(sr * Math.min(o.dur, 0.25)); for (let i = 0; i < m; i++) { const t = i / sr; y[i] += b(rng() * 2 - 1) * o.tapa * Math.exp(-t / (o.tapaT || 0.012)); } return y;
}
// Grãos, guizos e pratos: ruído em faixas altas, com ou sem metal.
function graos(sr, o, rng) {
  const n = Math.floor(sr * o.dur), y = new Float32Array(n), bs = o.bandas.map(([f, q]) => ressoador(f, q, sr)); for (let i = 0; i < n; i++) { const t = i / sr; let g = o.golpes.reduce((s, [t0, v, d]) => s + (t < t0 ? 0 : v * Math.exp(-(t - t0) / d) * Math.min(1, (t - t0) / o.ataque)), 0); const r = (rng() * 2 - 1) * (o.grao ? (rng() < o.grao ? 3 : 0.15) : 1); let s = 0; for (const b of bs) s += b(r); y[i] = s * g; }
  for (const [f, a, t60] of o.metais || []) for (const [t0, v] of o.golpes) { const k = Math.floor(t0 * sr), w = TAU * f / sr; for (let i = k; i < n; i++) y[i] += Math.sin(w * (i - k)) * a * v * Math.exp(-6.9 * (i - k) / sr / t60) * Math.min(1, (i - k) / 20); } return y;
}
function ressoador(f, q, sr) { const w = TAU * Math.min(f, sr * 0.45) / sr, al = Math.sin(w) / (2 * q), a0 = 1 + al, b0 = al / a0, a1 = -2 * Math.cos(w) / a0, a2 = (1 - al) / a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return (x) => { const y = b0 * (x - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; }; }
function ressoar(y, sr, corpo) { const bs = corpo.map(([f, q, g]) => [ressoador(f, q, sr), g]); for (let i = 0; i < y.length; i++) { const x = y[i]; let s = x; for (const [b, g] of bs) s += b(x) * g; y[i] = s; } }

// --- instrumentos -----------------------------------------------------------------------
// notas = o que é fabricado (o tocador afina até dois semitons em volta); at/so = ataque e soltura em s; anel = quanto a corda ressoa além da nota.
const AGUDA = faixa(56, 84, 4), MEDIA = faixa(44, 80, 4), C = (o) => ({ tipo: 'corda', sr: 32000, at: 0, so: 0.3, anel: 1.2, dur: 2.6, ...o }), V = (o) => ({ tipo: 'voz', sr: 24000, at: 0.08, so: 0.3, anel: 0, laco: true, vozes: 1, abre: 0, ...o });
const AH = [[650, 130, 1], [1080, 160, 0.5], [2500, 300, 0.16]], OH = [[430, 110, 1], [800, 130, 0.45], [2400, 300, 0.08]], UU = [[330, 90, 1], [700, 120, 0.3], [2300, 300, 0.05]];
export const INSTRUMENTOS = {
  harpa: C({ notas: faixa(48, 84, 4), t60: 3.4, escuro: 0.55, ponta: 2600, pos: 0.36, ruido: 0.22, corpo: [[190, 2, 0.5], [420, 3, 0.35]], anel: 1.8, dur: 3.4 }),
  harpaCelta: C({ notas: faixa(56, 88, 4), t60: 3.6, escuro: 0.22, ponta: 5200, pos: 0.24, ruido: 0.3, corpo: [[300, 3, 0.5]], anel: 1.5 }),
  harpaNilo: C({ notas: faixa(44, 76, 4), t60: 1.5, escuro: 0.8, ponta: 1700, pos: 0.3, ruido: 0.35, corpo: [[150, 2, 0.9], [330, 4, 0.8]], dedo: 0.4, anel: 0.8, dur: 1.8 }),
  salterio: C({ notas: AGUDA, t60: 2.6, escuro: 0.16, ponta: 6000, pos: 0.13, ruido: 0.3, dupla: [4, 0.7, 0.004], corpo: [[500, 3, 0.4], [1400, 4, 0.3]], anel: 1.4 }),
  kora: C({ notas: AGUDA, t60: 1.5, escuro: 0.3, ponta: 4600, pos: 0.2, ruido: 0.25, zumbe: 0.35, corpo: [[230, 3, 0.9], [620, 4, 0.5]], dedo: 0.5, anel: 0.7, dur: 1.8 }),
  koto: C({ notas: faixa(48, 84, 4), t60: 2.1, escuro: 0.1, ponta: 6000, pos: 0.07, ruido: 0.34, corpo: [[380, 4, 0.7], [1150, 5, 0.7], [2600, 5, 0.5]], dedo: 1.1, anel: 1.2, dur: 2.4 }),
  lira: C({ notas: faixa(48, 84, 4), t60: 1.25, escuro: 0.5, ponta: 3400, pos: 0.42, ruido: 0.15, corpo: [[350, 5, 1.2], [780, 5, 0.8]], dedo: 0.5, anel: 0.6, dur: 1.7 }),
  liraEscura: C({ notas: faixa(44, 72, 4), t60: 1.9, escuro: 0.95, ponta: 1500, pos: 0.3, ruido: 0.3, corpo: [[240, 3, 0.9]], anel: 0.9, dur: 2 }),
  liraTouro: C({ notas: faixa(36, 76, 4), t60: 2.6, escuro: 0.42, ponta: 2600, pos: 0.16, ruido: 0.2, zumbe: 0.85, dupla: [-6, 0.5, 0.008], corpo: [[140, 2, 0.9], [520, 4, 0.9]], anel: 1, dur: 2.6 }),
  viola: C({ notas: faixa(48, 84, 4), t60: 2.2, escuro: 0.14, ponta: 7000, pos: 0.15, ruido: 0.35, dupla: [7, 0.85, 0.011], corpo: [[210, 3, 0.7], [460, 3, 0.5]], dedo: 0.35, anel: 0.8, dur: 2 }),
  gusli: C({ notas: faixa(48, 84, 4), t60: 4, escuro: 0.07, ponta: 9000, pos: 0.11, ruido: 0.5, dupla: [5, 0.8, 0.002], corpo: [[620, 4, 0.5], [2100, 5, 0.6]], anel: 1.9, dur: 3.2 }),
  baixo: C({ sr: 24000, notas: faixa(36, 52, 4), t60: 2.2, escuro: 0.9, ponta: 1300, pos: 0.3, ruido: 0.12, corpo: [[110, 2, 0.5], [240, 2, 0.7]], anel: 0.3, dur: 2.2, so: 0.16 }),
  sitar: { tipo: 'citara', sr: 32000, notas: faixa(50, 74, 4), at: 0, so: 0.3, anel: 1, dur: 2.4, harm: 26, cai: 1.2, caiH: 0.075, desce: 2.4, jawari: 1.7 },
  tanpura: { tipo: 'citara', sr: 24000, notas: faixa(45, 65, 4), at: 0.02, so: 0.5, anel: 2.2, dur: 3, harm: 26, cai: 0.8, caiH: 0.03, desce: 0.9, jawari: 2.6 },
  coro: V({ notas: faixa(57, 85, 4), vozes: 5, abre: 15, vib: [5.1, 22], queda: 0.9, vogais: [AH, OH], ar: [0.05, 2600, 0.6], at: 0.45, so: 0.9, cab: 0.9 }),
  coroGrave: V({ notas: faixa(44, 64, 4), vozes: 4, abre: 12, vib: [4.3, 16], queda: 0.7, vogais: [OH, UU], ar: [0.03, 1500, 0.6], at: 0.4, so: 0.8 }),
  voz: V({ notas: faixa(52, 80, 4), vozes: 1, vib: [5.3, 34], queda: 0.8, vogais: [AH, OH], ar: [0.07, 2800, 0.7], chiado: 1, at: 0.09, so: 0.25, legato: 0.11 }),
  flauta: V({ notas: faixa(60, 88, 4), vib: [5.2, 11], queda: 1.9, seco: 1, harm: 9, ar: [0.09, 0, 1.2], chiado: 5, at: 0.025, so: 0.09 }),
  ney: V({ notas: faixa(56, 84, 4), vib: [4.8, 20], queda: 1.35, seco: 1, harm: 12, ar: [0.42, 0, 0.9], chiado: 3, at: 0.07, so: 0.2, legato: 0.09 }),
  barro: V({ notas: faixa(56, 88, 4), vib: [4.1, 26], queda: 2.9, seco: 1, impar: 0.25, harm: 6, ar: [0.16, 0, 2.5], chiado: 4, at: 0.045, so: 0.12, legato: 0.07 }),
  tagelharpa: V({ notas: faixa(48, 76, 4), vozes: 2, abre: 7, vib: [4.6, 9], queda: 0.62, seco: 0.35, forma: [[480, 160, 1], [1150, 220, 0.9], [2300, 380, 0.6]], harm: 48, ar: [0.16, 2200, 0.7], chiado: 2, at: 0.05, so: 0.14, legato: 0.06 }),
  arco: V({ notas: faixa(45, 81, 4), vozes: 4, abre: 9, vib: [5.5, 15], queda: 1, seco: 0.4, forma: [[300, 130, 0.9], [560, 180, 0.5], [1500, 420, 0.4]], harm: 40, ar: [0.05, 2400, 0.6], at: 0.11, so: 0.28 }),
  arcoTremolo: V({ notas: faixa(57, 85, 4), vozes: 4, abre: 10, vib: [5.5, 10], treme: 9.5, queda: 0.95, seco: 0.4, forma: [[520, 180, 0.7], [1700, 500, 0.5]], harm: 30, ar: [0.08, 3000, 0.6], at: 0.7, so: 0.5 }),
  arcoCurto: { ...V({ notas: faixa(45, 73, 4), vozes: 3, abre: 8, vib: [5, 4], queda: 0.85, seco: 0.4, forma: [[300, 130, 0.9], [620, 200, 0.7], [1600, 420, 0.5]], harm: 40, ar: [0.13, 2400, 0.6], chiado: 2, at: 0.012, so: 0.09 }), laco: false, curto: 0.34 },
  drone: V({ notas: faixa(36, 56, 4), vozes: 3, abre: 6, vib: [0.34, 5], queda: 1.1, seco: 0.35, forma: [[150, 90, 0.8], [420, 180, 0.5]], harm: 22, ar: [0.04, 700, 0.5], at: 0.6, so: 0.9 }),
  balafon: { tipo: 'modal', sr: 24000, notas: faixa(56, 88, 4), at: 0, so: 0.1, anel: 0.5, dur: 0.9, parciais: [[1, 1, 0.75], [2.76, 0.32, 0.25], [5.4, 0.16, 0.1], [2, 0.12, 0.4]], estalo: 0.5, zumbe: 0.7 },
  teponaztli: { tipo: 'modal', sr: 24000, notas: faixa(48, 76, 4), at: 0, so: 0.1, anel: 0.4, dur: 0.6, parciais: [[1, 1, 0.42], [2.9, 0.28, 0.12], [5.1, 0.12, 0.06]], estalo: 0.9, estaloCor: 0.25 },
  bambu: { tipo: 'modal', sr: 24000, notas: faixa(56, 84, 4), at: 0, so: 0.1, anel: 0.3, dur: 0.45, parciais: [[1, 1, 0.26], [3, 0.3, 0.1], [4.7, 0.2, 0.07]], estalo: 1.1, estaloCor: 0.6 },
  sino: { tipo: 'modal', sr: 24000, notas: [62, 68, 74, 80], at: 0.006, so: 1.5, anel: 4, dur: 6, bate: 0.35, parciais: [[0.5, 0.55, 7], [1, 0.8, 5], [1.19, 0.5, 3.8], [1.5, 0.28, 2.6], [2, 0.6, 2.4], [2.67, 0.2, 1.4], [3.01, 0.2, 1.1], [4.1, 0.12, 0.7], [5.4, 0.06, 0.4]] },
  sinoGrave: { tipo: 'modal', sr: 24000, notas: [45, 50], at: 0.003, so: 1.5, anel: 4, dur: 6.5, bate: 0.22, parciais: [[0.5, 0.9, 9], [1, 1, 6.5], [1.19, 0.75, 5], [1.5, 0.5, 3.6], [2, 0.9, 3.2], [2.51, 0.4, 2], [2.67, 0.35, 1.9], [3.01, 0.35, 1.5], [4.1, 0.28, 1], [5.4, 0.2, 0.7], [6.8, 0.14, 0.45]], estalo: 0.5 },
};
const P = (o) => ({ tipo: 'pele', sr: 24000, notas: [0], at: 0, so: 0.05, anel: 9, dur: 0.9, brilho: 0.7, cai: 0.35, tapa: 0.6, tapaF: 900, ...o }), G = (o) => ({ tipo: 'graos', sr: 32000, notas: [0], at: 0, so: 0.03, anel: 9, dur: 0.14, ataque: 0.002, golpes: [[0, 1, 0.03]], ...o }), B = (f, o) => ({ tipo: 'modal', sr: 32000, notas: [0], f, at: 0, so: 0.05, anel: 9, ...o });
Object.assign(INSTRUMENTOS, {
  tamborao: P({ f: 76, t60: 0.72, dur: 0.9, cai: 0.5, tapa: 0.7, tapaF: 420, brilho: 0.8 }), taiko: P({ f: 62, t60: 1.5, dur: 1.5, cai: 0.35, tapa: 1, tapaF: 700, brilho: 0.95, tapaT: 0.02 }), taikoAro: P({ f: 410, t60: 0.12, dur: 0.25, cai: 0.05, tapa: 1.2, tapaF: 2400 }),
  falante: P({ f: 190, t60: 0.5, dur: 0.6, glissa: 0.42, brilho: 0.45, harm: true, tapa: 0.35, tapaF: 1200 }), huehuetl: P({ f: 88, t60: 0.7, dur: 0.9, cai: 0.25, tapa: 0.8, tapaF: 520, brilho: 1 }), huehuetlAro: P({ f: 205, t60: 0.28, dur: 0.4, cai: 0.1, tapa: 1, tapaF: 1400, brilho: 1 }),
  moldura: P({ f: 98, t60: 0.75, dur: 0.9, cai: 0.2, tapa: 0.5, tapaF: 1100, brilho: 1.1, tapaT: 0.03 }), tambor: P({ f: 82, t60: 0.6, dur: 0.8, cai: 0.6, tapa: 0.6, tapaF: 600, brilho: 0.75 }), tamborAgudo: P({ f: 262, t60: 0.3, dur: 0.4, cai: 0.15, tapa: 1, tapaF: 1800, brilho: 0.9 }),
  timpano: P({ f: 120, t60: 0.55, dur: 0.7, cai: 0.12, tapa: 0.9, tapaF: 1700, brilho: 1, tapaT: 0.018 }), bayan: P({ f: 86, t60: 0.9, dur: 0.9, glissa: 0.28, harm: true, brilho: 0.5, tapa: 0.3, tapaF: 500 }), dayan: P({ f: 293.7, t60: 0.5, dur: 0.6, harm: true, cai: 0.02, brilho: 1.1, tapa: 0.7, tapaF: 2600, tapaT: 0.006 }),
  bodhran: P({ f: 104, t60: 0.32, dur: 0.45, cai: 0.3, tapa: 0.8, tapaF: 1300, brilho: 0.8, tapaT: 0.014 }), pahu: P({ f: 78, t60: 0.75, dur: 0.9, cai: 0.4, tapa: 0.9, tapaF: 380, brilho: 0.9 }),
  fenda: B(330, { dur: 0.35, parciais: [[1, 1, 0.2], [1.62, 0.6, 0.14], [3.3, 0.35, 0.07]], estalo: 1 }), aro: B(620, { dur: 0.16, parciais: [[1, 1, 0.07], [2.3, 0.6, 0.04], [3.9, 0.3, 0.03]], estalo: 1.3 }), hyoshigi: B(1480, { dur: 0.25, parciais: [[1, 1, 0.13], [1.9, 0.4, 0.07], [2.8, 0.4, 0.05]], estalo: 0.9 }), crotalo: B(980, { dur: 0.14, parciais: [[1, 1, 0.05], [1.5, 0.8, 0.04], [2.7, 0.6, 0.03]], estalo: 1.4 }),
  agogo: B(880, { dur: 0.7, parciais: [[1, 1, 0.5], [1.48, 0.55, 0.4], [2.54, 0.5, 0.25], [3.9, 0.3, 0.15], [5.6, 0.18, 0.08]], estalo: 0.4 }), bigorna: B(1130, { dur: 1.1, parciais: [[1, 1, 0.9], [1.37, 0.7, 0.7], [2.21, 0.7, 0.5], [3.17, 0.5, 0.35], [4.6, 0.3, 0.2]], estalo: 1 }), talas: B(2350, { dur: 1, bate: 3, parciais: [[1, 1, 0.9], [1.52, 0.5, 0.6], [2.6, 0.4, 0.4]], estalo: 0.3 }),
  caxixi: G({ dur: 0.13, ataque: 0.014, grao: 0.3, bandas: [[4800, 1.2], [7600, 2]], golpes: [[0, 1, 0.026]] }), chocalho: G({ dur: 0.2, ataque: 0.01, grao: 0.12, bandas: [[2700, 1.4], [5200, 2]], golpes: [[0, 0.8, 0.03], [0.045, 1, 0.035]] }),
  sistro: G({ dur: 0.3, grao: 0.2, bandas: [[6200, 3], [8800, 3]], golpes: [[0, 1, 0.03], [0.05, 0.7, 0.05]], metais: [[5210, 0.07, 0.25], [6730, 0.06, 0.2], [8120, 0.05, 0.16]] }), guizos: G({ dur: 0.4, grao: 0.1, bandas: [[4200, 5], [6900, 5]], golpes: [[0, 1, 0.04], [0.03, 0.6, 0.04]], metais: [[3320, 0.08, 0.3], [4190, 0.08, 0.32], [5480, 0.06, 0.26], [7010, 0.05, 0.2]] }),
  cimbalo: G({ dur: 2, ataque: 0.004, bandas: [[3600, 1], [7200, 1]], golpes: [[0, 1, 0.45]], metais: [[1210, 0.05, 1.6], [1890, 0.05, 1.3], [2730, 0.04, 1.1], [3910, 0.04, 0.9]] }),
});

// Fabrica uma nota: { dados, sr, laco: [ini, fim] em s } — todas com a mesma força percebida, para o equilíbrio ficar na partitura.
export function fabricar(id, m) {
  const o = INSTRUMENTOS[id], sr = o.sr, f = o.f || hz(m), rng = criarRng([...id].reduce((s, c) => (Math.imul(s, 31) + c.charCodeAt(0)) >>> 0, 7) + m);
  let y = o.tipo === 'corda' ? cordaCheia(f, sr, o, rng) : o.tipo === 'citara' ? citara(f, sr, o) : o.tipo === 'voz' ? sustentado(f, sr, o, rng) : o.tipo === 'modal' ? modal(f, sr, o, rng) : o.tipo === 'pele' ? pele(sr, o, rng) : graos(sr, o, rng);
  if (o.curto) { y = y.slice(0, Math.floor(sr * o.curto)); for (let i = 0; i < y.length; i++) y[i] *= Math.exp(-i / sr / (o.curto * 0.45)); }
  for (let i = 0, x1 = 0, y1 = 0, r = 1 - TAU * 22 / sr; i < y.length; i++) { const x = y[i]; y1 = x - x1 + r * y1; x1 = x; y[i] = y1; } // sem corrente contínua
  if (o.laco) { const k = 256, L = LACO * sr, n = y.length; for (let i = 0; i < k; i++) { const a = i / k; y[n - k + i] = y[n - k + i] * (1 - a) + y[n - k + i - L] * a; } } else { const k = Math.min(y.length >> 2, Math.floor(sr * 0.06)); for (let i = 0; i < k; i++) y[y.length - 1 - i] *= i / k; }
  if (o.tipo !== 'pele' && !o.at) for (let i = 0; i < 24; i++) y[i] *= i / 24;
  const J = Math.floor(sr * 0.1); let pico = 0, forte = 0, s = 0; for (let i = 0; i < y.length; i++) { pico = Math.max(pico, Math.abs(y[i])); s += y[i] * y[i]; if (i >= J) s -= y[i - J] * y[i - J]; forte = Math.max(forte, s); }
  const g = Math.min(0.2 / Math.sqrt(forte / J), 0.95 / pico); for (let i = 0; i < y.length; i++) y[i] *= g;
  return { dados: y, sr, laco: o.laco ? [y.length / sr - LACO, y.length / sr] : null };
}
// Sala de pedra: poucas reflexões cedo, depois uma cauda que escurece enquanto some.
export function sala(sr, dur = 2.6) {
  return [11, 23].map((s, c) => { const r = criarRng(s), n = Math.floor(sr * dur), y = new Float32Array(n); let a = 0, b = 0; for (let i = 0; i < n; i++) { const t = i / sr, k = 1 - Math.exp(-TAU * (700 + 5200 * Math.exp(-t * 3.2)) / sr); a += k * (r() * 2 - 1 - a); b += k * (a - b); y[i] = b * Math.exp(-6.9 * t / dur) * (1 - Math.exp(-t / 0.018)) * (1 + 2 * Math.exp(-t * 3.2)) ; } for (const [t, v] of [[0.013, 0.5], [0.021, 0.42], [0.034, 0.36], [0.047, 0.3], [0.068, 0.22]]) y[Math.floor((t + c * 0.0037) * sr)] += v * 0.5; return y; });
}
