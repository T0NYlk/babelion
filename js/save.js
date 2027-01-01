// Meta-progressão em localStorage. Tolerante a save corrompido, de versão antiga ou armazenamento bloqueado.
export const CHAVE = 'torre-assiste-save-v1';
export const VERSAO_SAVE = 2; // 2: favor passou de "missões cumpridas" para pontos;

export function savePadrao() {
  return {
    versao: VERSAO_SAVE, essencia: 0, recordeAndar: 0, favor: {}, runasLiberadas: [], deuses: [],
    melhorias: {}, vistos: [], conquistas: [], tutorial: [],
    ultimaFala: {}, encontros: {}, ultimaRun: { deus: '', andar: 0, motivo: '', comentada: false },
    estat: { runs: 0, mortes: 0, saidas: 0, abates: 0, tempo: 0, chefes: 0, missoes: {} },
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
  const b = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(save)))); return PREFIXO + b + '.' + soma(b);
}
export function importarSave(texto) { // null se o texto estiver incompleto ou adulterado
  try {
    const t = String(texto).replace(/\s+/g, ''); if (!t.startsWith(PREFIXO)) return null;
    const [b, s] = t.slice(PREFIXO.length).split('.'); if (!b || soma(b) !== s) return null;
    const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b), (c) => c.charCodeAt(0)))); return ehObj(o) ? normalizar(o) : null;
  } catch { return null; }
}
