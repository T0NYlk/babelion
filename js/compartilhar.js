// Texto do resultado da run para copiar ou compartilhar (puro) e a ação no navegador.
import { PATROCINADORES } from './dados/patrocinadores.js';
import { MAGIAS } from './dados/magias.js';
import { formatarTempo } from './util.js';
export const LINK = 'https://t0nylk.github.io/babelion/';
export function textoResultado(r) {
  const fim = r.motivo === 'saida' ? 'Saí da torre com a essência' : 'A torre venceu';
  return [`BABELION: andar ${r.andar}`, `Pacto com ${PATROCINADORES[r.patrono].nome}${r.missao ? ', missão cumprida' : ''}`, `${fim} em ${formatarTempo(r.tempo)}, com ${r.abates} ${r.abates === 1 ? 'abate' : 'abates'}`, `Magias: ${r.magias.map((m) => MAGIAS[m.id].nome).join(', ')}`, LINK].join('\n');
}
// 'compartilhado' | 'copiado' | 'cancelado' | 'falhou'
export async function compartilhar(r) {
  const text = textoResultado(r);
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text }); return 'compartilhado'; } catch (e) { if (e.name === 'AbortError') return 'cancelado'; } }
  try { await navigator.clipboard.writeText(text); return 'copiado'; } catch { return 'falhou'; }
}
