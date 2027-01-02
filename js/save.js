// Meta-progressão em localStorage. Tolerante a save corrompido, de versão antiga ou armazenamento bloqueado.
import { RUNAS } from './dados/runas.js';
import { MELHORIAS, MELHORIAS_RETIRADAS, PRECO_RUNA_TEMATICA_ANTIGO, precoNivel } from './dados/loja.js';

export const CHAVE = 'torre-assiste-save-v1';
export const VERSAO_SAVE = 4; // 4: loja nova (magias, trajes, temas); nada é retirado. 2: favor em pontos. 3: runa de deus só pelo favor e loja enxuta, com devolução da essência

export function savePadrao() {
  return {
    versao: VERSAO_SAVE, essencia: 0, recordeAndar: 0, favor: {}, runasLiberadas: [], magiasLiberadas: [], deuses: [], // deuses = comprados; só vale quando o modo de teste acabar (js/desbloqueios.js)
    melhorias: {}, vistos: [], conquistas: [], tutorial: [],
    ultimaFala: {}, encontros: {}, ultimaRun: { deus: '', andar: 0, motivo: '', comentada: false },
    estat: { runs: 0, mortes: 0, saidas: 0, abates: 0, tempo: 0, chefes: 0, missoes: {} },
    cosmeticos: [], equipado: { skin: '', rastro: '', aura: '', moldura: '', tema: '', titulo: '' }, contagem: {}, // contagem = abates por criatura, para o códex
    migracao: { essencia: 0, itens: [] }, // devolução a mostrar uma vez na tela inicial; itens = nomes
    config: { mudo: false, volume: 0.8, vibracao: true, efeitosReduzidos: false, joystick: 1, tremor: 1, daltonico: false },
  };
}

const ehObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

// Mescla dados desconhecidos sobre o padrão aceitando só tipos compatíveis (números finitos e >= 0).
export function normalizar(bruto, padrao = savePadrao()) {
  if (!ehObj(bruto)) return padrao;
  const mesclar = (base, dado) => {
    for (const k of Object.keys(base)) {
      const b = base[k], d = dado[k];
      if (d === undefined) continue;
      if (typeof b === 'number') { if (Number.isFinite(d) && d >= 0) base[k] = d; }
      else if (Array.isArray(b)) { if (Array.isArray(d)) base[k] = [...new Set(d.filter((x) => typeof x === 'string'))]; }
      else if (ehObj(b)) {
        if (!ehObj(d)) continue;
        if (Object.keys(b).length === 0) { // mapa aberto id -> número
          for (const [id, v] of Object.entries(d)) if (Number.isFinite(v) && v >= 0 && id !== '__proto__') b[id] = v;
        } else mesclar(b, d);
      } else if (typeof d === typeof b) base[k] = d;
    }
    return base;
  };
  const s = mesclar(padrao, bruto), c = s.config;
  if (!(bruto.versao >= 2)) { // cada missão da versão 1 vale o que valeria hoje: 10 de progresso + 5 por cumprir
    for (const id in s.favor) { s.favor[id] = Math.floor(s.favor[id]) * 15; if (s.favor[id] > 0) s.encontros[id] = 1; }
    for (const id in s.estat.missoes) s.encontros[id] = 1;
  }
  if (!(bruto.versao >= 3)) { // devolve o que foi pago por runas de deuses e por melhorias que saíram da loja
    let v = 0; const itens = [], r = (id) => RUNAS[id]?.tematica;
    for (const id of s.runasLiberadas) if (r(id)) { v += PRECO_RUNA_TEMATICA_ANTIGO; itens.push(`Runa ${RUNAS[id].nome}`); }
    for (const id in MELHORIAS_RETIRADAS) { const m = MELHORIAS_RETIRADAS[id], n = Math.min(m.max, Math.floor(s.melhorias[id] || 0)); for (let i = 0; i < n; i++) v += precoNivel(m, i); if (n) itens.push(m.nome); }
    s.essencia += v; s.migracao = { essencia: v, itens };
  }
  s.runasLiberadas = s.runasLiberadas.filter((id) => RUNAS[id] && !RUNAS[id].tematica); for (const id in s.melhorias) if (!MELHORIAS[id]) delete s.melhorias[id];
  s.versao = VERSAO_SAVE;
  c.volume = Math.min(1, c.volume); c.tremor = Math.min(1, c.tremor); c.joystick = Math.min(1.4, Math.max(0.8, c.joystick));
  return s;
}

const armazem = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };

export function carregar(loja = armazem()) {
  try { const t = loja?.getItem(CHAVE); return t ? normalizar(JSON.parse(t)) : savePadrao(); }
  catch { return savePadrao(); }
}
export function salvar(save, loja = armazem()) {
  try { loja?.setItem(CHAVE, JSON.stringify(save)); return !!loja; } catch { return false; }
}

// --- Exportar / importar como texto copiável: BABELION1.<base64>.<soma> ------------------------------
const PREFIXO = 'BABELION1.';
const soma = (t) => { let h = 5381; for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return h.toString(36); };
export function exportarSave(save) {
  const by = new TextEncoder().encode(JSON.stringify(save)); let t = '';
  for (let i = 0; i < by.length; i += 8192) t += String.fromCharCode(...by.subarray(i, i + 8192)); // em pedaços: save grande estourava a pilha
  const b = btoa(t); return PREFIXO + b + '.' + soma(b);
}
// Copiar e colar estraga o texto de vários jeitos: caracteres invisíveis, quebras, aspas, texto em volta, colagem repetida, '+' virando espaço.
// Tudo isso é desfeito aqui; a soma continua obrigatória, então código cortado ou adulterado não passa.
const INVISIVEIS = /[\u00AD\u034F\u061C\u180E\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFE00-\uFE0F\uFEFF]/g;
const decodificar = (b) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b), (c) => c.charCodeAt(0))));
const ehSave = (o) => ehObj(o) && ['versao', 'essencia', 'recordeAndar', 'favor', 'estat'].filter((k) => k in o).length >= 3;
function lerJson(t) {
  const a = t.indexOf('{'), z = t.lastIndexOf('}'); if (a < 0 || z < a) return null; const c = t.slice(a, z + 1);
  for (const x of [c, c.replace(/[\u201C\u201D\u201E]/g, '"')]) try { const o = JSON.parse(x); if (ehSave(o)) return o; } catch { /* tenta a próxima */ }
  return null;
}
// { save, erro }: erro = '' | 'vazio' | 'incompleto' | 'alterado' | 'desconhecido'
export function lerSave(texto) {
  const t = String(texto ?? '').replace(INVISIVEIS, '').trim(); if (!t) return { save: null, erro: 'vazio' };
  let erro = 'desconhecido';
  try {
    for (const junto of [t.replace(/\s+/g, ''), t.replace(/[\r\n\t]+/g, '').replace(/ /g, '+')]) for (const parte of junto.split(/BABELION1\./i).slice(1)) {
      const m = /^([A-Za-z0-9+/_-]+)(=*)\.([a-z0-9]+)/i.exec(parte); if (!m) { if (erro === 'desconhecido') erro = 'incompleto'; continue; }
      const nu = m[1].replace(/-/g, '+').replace(/_/g, '/'), b = nu + '='.repeat((4 - nu.length % 4) % 4);
      if (m[3].toLowerCase().startsWith(soma(b))) { const o = decodificar(b); if (ehObj(o)) return { save: normalizar(o), erro: '' }; }
      erro = 'alterado';
    }
    const o = erro === 'desconhecido' && lerJson(t); if (o) return { save: normalizar(o), erro: '' }; // JSON puro do save: para depuração, sem soma
  } catch { erro = 'alterado'; }
  return { save: null, erro };
}
export const importarSave = (texto) => lerSave(texto).save; // null se não der para ler
