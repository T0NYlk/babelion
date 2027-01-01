// Ícones vetoriais próprios da interface (nada de emoji). Emblemas dos deuses em 64×64, utilitários em 24×24.
const u = (d) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const c = (d) => `<path d="${d}" fill="currentColor" stroke="none"/>`;
export const IC = {
  pausa: u(c('M6 4h4v16H6zM14 4h4v16h-4z')),
  som: u(c('M3 9h4l6-5v16l-6-5H3z') + '<path d="M16 8.500a5 5 0 0 1 0 7M18.500 5.500a9 9 0 0 1 0 13"/>'),
  mudo: u(c('M3 9h4l6-5v16l-6-5H3z') + '<path d="M16.500 9.500l5 5M21.500 9.500l-5 5"/>'),
  runas: u('<path d="M12 2l9 10-9 10L3 12z"/><path d="M12 7v10M12 9l4 3M12 13l-4-3"/>'),
  essencia: u('<circle cx="12" cy="12" r="9.500"/>' + c('M12 4.500l2 5.500 5.500 2-5.500 2-2 5.500-2-5.500L4.500 12l5.500-2z')),
  torre: u('<path d="M5 21h14M6 21l1-5h10l1 5M8 16l.8-5h6.400L16 16M9.600 11l.8-4h3.200l.8 4"/>' + c('M12 2l2 4h-4z')),
  caveira: u(c('M12 3c-5 0-8 3.300-8 7.500 0 2.700 1.300 4.300 3 5.500V20h10v-4c1.700-1.200 3-2.800 3-5.500C20 6.300 17 3 12 3zM8.800 9.300a1.900 1.900 0 1 1 0 3.800 1.900 1.900 0 0 1 0-3.800zm6.400 0a1.900 1.900 0 1 1 0 3.800 1.900 1.900 0 0 1 0-3.800z')),
  tempo: u('<path d="M6 3h12M6 21h12M7 3c0 5 3 6.500 5 9-2 2.500-5 4-5 9M17 3c0 5-3 6.500-5 9 2 2.500 5 4 5 9"/>'),
  cura: u(c('M12 21C5 16 2.500 12.500 2.500 8.800A4.800 4.800 0 0 1 12 6.500a4.800 4.800 0 0 1 9.500 2.300C21.500 12.500 19 16 12 21z')),
  cadeado: u('<path d="M8 11V8a4 4 0 0 1 8 0v3"/>' + c('M5 11h14v10H5z')),
  favor: u(c('M12 2l2.700 6.600L22 9.300l-5.500 4.800L18.200 21 12 17.300 5.800 21l1.700-6.900L2 9.300l7.300-.7z')),
  missao: u('<path d="M12 2l10 10-10 10L2 12z"/>' + c('M12 7.500l4.500 4.500-4.500 4.500L7.500 12z')),
  chama: u('<path d="M12 2c1 5 7 7 7 13a7 7 0 0 1-14 0c0-4 3-5 3-8 2 1 3 2 3 4 2-2 2-5 1-9z"/>' + c('M12 13l3 3.500-3 3.500-3-3.500z')),
  loja: u('<path d="M4 9h16l-1.500 12h-13zM8 9a4 4 0 0 1 8 0"/>' + c('M12 11.500l3 3.500-3 3.500-3-3.500z')),
  codex: u('<path d="M12 6C9 3.500 5.500 3.500 2.500 4.500v14c3-1 6.500-1 9.500 1.500 3-2.500 6.500-2.500 9.500-1.500v-14C18.500 3.500 15 3.500 12 6zM12 6v14"/>'),
  feitos: u('<path d="M7 3h10v6a5 5 0 0 1-10 0zM7 5H3c0 4 1.500 6 4.500 6M17 5h4c0 4-1.500 6-4.500 6M12 14v4"/>' + c('M7 18h10v3H7z')),
  ajustes: u('<path d="M4 6h16M4 12h16M4 18h16"/>' + c('M8 3l3 3-3 3-3-3zM16 9l3 3-3 3-3-3zM10 15l3 3-3 3-3-3z')),
  certo: u('<path d="M4 12.500l5.500 5.500L20 6"/>'),
  reliquia: u('<path d="M7 3h10l4 6-9 12L3 9zM3 9h18M9 9l3 12 3-12-3-6z"/>'),
  reiniciar: u('<path d="M19.500 12a7.500 7.500 0 1 1-2.500-5.600"/>' + c('M20 2v7h-7z')),
  mover: u('<circle cx="12" cy="12" r="4"/>' + c('M12 1l3 4H9zM12 23l3-4H9zM1 12l4-3v6zM23 12l-4-3v6z')),
  flick: u('<path d="M3 20c2-7 6-11 12-13M8 21c1-4 3-7 6-9"/>' + c('M13 3l9 0-4 8z')),
  voltar: u('<path d="M15 4l-8 8 8 8"/>'),
  olho: u('<path d="M2 12c5-8 15-8 20 0-5 8-15 8-20 0z"/>' + c('M12 8.500a3.500 3.500 0 1 1 0 7 3.500 3.500 0 0 1 0-7z')),
  // rosto encapuzado do caçador, para o medalhão do HUD
  cacador: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M5 40C4 20 8 8 16 4l-2-3c10 0 21 8 21 39z" fill="var(--cd)"/><path d="M24 5c7 5 11 16 11 35H24z" fill="#0006"/><path d="M11 31c-2-13 3-19 10-20 7 2 10 9 8 19-3 5-14 6-18 1z" fill="#07041A" stroke="#E8B84B" stroke-width="1.800"/><path d="M14.500 20.500l5 2.500-1 3-4-2zM26.500 20.500l-4 2.500 .6 3 3.400-2z" fill="var(--cdc)"/></svg>',
};

const E = (d) => `<svg class="emblema" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${d}</svg>`;
const gira = (n, f) => Array.from({ length: n }, (_, i) => f(i * 2 * Math.PI / n, i)).join('');
const P = (a, r) => `${(32 + Math.sin(a) * r).toFixed(1)} ${(32 - Math.cos(a) * r).toFixed(1)}`;
const teia = () => { let d = gira(8, (a) => `M32 32L${P(a, 29)}`); for (const r of [27, 20, 13]) d += gira(8, (a) => `M${P(a, r)}Q${P(a + Math.PI / 8, r * 0.78)} ${P(a + Math.PI / 4, r)}`); return d; };
const EMBLEMAS = {
  anansi: `<path d="${teia()}" stroke-width="1.200" opacity=".75"/><path d="M29 29l-8-7-5 3M28 32l-10-1-5 5M28 35l-8 4-2 7M35 29l8-7 5 3M36 32l10-1 5 5M36 35l8 4 2 7" stroke-width="2.200"/><path d="M32 23l4 4-2 3c4 2 5 11-2 15-7-4-6-13-2-15l-2-3z" fill="currentColor"/>`,
  amaterasu: `<path d="${gira(12, (a, i) => `M${P(a - 0.17, 17.5)}L${P(a, i % 2 ? 25 : 30)}L${P(a + 0.17, 17.5)}Z`)}" fill="currentColor" stroke="none"/><circle cx="32" cy="32" r="14.500"/><circle cx="32" cy="32" r="9" fill="currentColor"/>`,
  quetzalcoatl: '<path d="M20 20L7 15l10 9L5 26l13 4-8 5 13-1zM24 15l-5-11 11 8 2-9 5 11z" fill="currentColor" stroke="none"/><path d="M22 27c0-9 8-14 17-12l15 7-4 3 3 4-12-1c-5 0-8 3-6 7 3 6 13 6 12 15-1 8-13 11-25 7 9-1 15-3 15-7 0-5-15-9-15-23z" fill="currentColor" stroke="none"/><path d="M39 19l4 1.500-4 2z" fill="#0B0820" stroke="none"/><path d="M30 29c0 9 12 9 13 18M29 53l-7 7M36 53l-3 8" stroke-width="1.600"/>',
  cronos: '<circle cx="32" cy="32" r="27"/><circle cx="32" cy="32" r="22" stroke-width="1"/><path d="M22 15h20M22 49h20M24 15c0 10 6 12 8 17-2 5-8 7-8 17M40 15c0 10-6 12-8 17 2 5 8 7 8 17"/><path d="M27 48c0-5 3-7 5-9 2 2 5 4 5 9zM28 22h8l-4 7z" fill="currentColor" stroke="none"/>',
  iansa: '<path d="M36 4L15 35h14l-5 25 25-34H34z" fill="currentColor" stroke="none"/><path d="M8 20c6-5 10-5 14-2M6 44c6-3 9-2 13 1M44 46c5 4 9 4 14 0M46 17c4-3 8-3 12 0"/>',
  loki: '<path d="M14 24C4 20 5 9 9 4c1 9 7 11 13 13M50 24c10-4 9-15 5-20-1 9-7 11-13 13" fill="currentColor"/><path d="M14 20c12-5 24-5 36 0 1 18-5 32-18 40-13-8-19-22-18-40z"/><path d="M19 30c4-3 8-2 10 2-4 2-8 1-10-2zM45 30c-4-3-8-2-10 2 4 2 8 1 10-2zM22 44c7 4 14 3 21-3-2 9-15 12-21 3z" fill="currentColor" stroke="none"/>',
};
export const emblema = (id) => E(EMBLEMAS[id] || '<path d="M32 4l28 28-28 28L4 32z"/>');

// Título em letras geométricas próprias: traço dourado talhado, com miolo em losango no A e no O.
const LETRAS = [
  [58, 'M8 92V8H37L50 20V37L38 49L52 62V79L38 92ZM8 49H38'], [66, 'M4 97L31 6L58 97'], [58, 'M8 92V8H37L50 20V37L38 49L52 62V79L38 92ZM8 49H38'], [54, 'M50 8H8V92H50M8 50H41'],
  [52, 'M8 2V92H50'], [22, 'M8 2V98'], [68, 'M31 6L58 33V67L31 94L4 67V33Z'], [58, 'M8 98V9L48 91V2'],
];
export function logotipo() {
  let x = 8, d = '', g = ''; LETRAS.forEach(([w, p], i) => { const t = `transform="translate(${x} 0)"`; d += `<path ${t} d="${p}"/>`; if (i === 1) g += `<path ${t} d="M31 57l8 13-8 13-8-13z"/>`; if (i === 6) g += `<path ${t} d="M31 33l11 17-11 17-11-17z"/>`; x += w + 9; });
  return `<svg class="logo" viewBox="-4 -6 ${x + 6} 118" role="img" aria-label="BABELION"><defs><linearGradient id="og" x1="0" y1="0" x2="0" y2="100" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FFEDB5"/><stop offset=".48" stop-color="#E8B84B"/><stop offset=".5" stop-color="#B9822B"/><stop offset="1" stop-color="#E8B84B"/></linearGradient></defs>
  <g fill="none" stroke-linejoin="miter" stroke-miterlimit="6"><g stroke="#0B0820" stroke-width="20">${d}</g><g stroke="#5B2EE5" stroke-width="11" transform="translate(0 5)">${d}</g><g stroke="url(#og)" stroke-width="11">${d}</g><g stroke="#FFF6DC" stroke-width="1.600" opacity=".75">${d}</g></g><g fill="#2EC4B6" stroke="#0B0820" stroke-width="2">${g}</g></svg>`;
}
