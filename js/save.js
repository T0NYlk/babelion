// Meta-progressão em localStorage. Tolerante a save corrompido, de versão antiga ou armazenamento bloqueado.
export const CHAVE = 'torre-assiste-save-v1';
export const VERSAO_SAVE = 1;

export function savePadrao() {
  return {
    versao: VERSAO_SAVE, essencia: 0, recordeAndar: 0, favor: {}, runasLiberadas: [],
    config: { mudo: false },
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
  const s = mesclar(padrao, bruto); s.versao = VERSAO_SAVE; return s;
}

const armazem = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };

export function carregar(loja = armazem()) {
  try { const t = loja?.getItem(CHAVE); return t ? normalizar(JSON.parse(t)) : savePadrao(); }
  catch { return savePadrao(); }
}
export function salvar(save, loja = armazem()) {
  try { loja?.setItem(CHAVE, JSON.stringify(save)); return !!loja; } catch { return false; }
}
