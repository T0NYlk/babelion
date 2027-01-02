// Ícones das runas gerais da rodada 3, no mesmo formato de ICONES_RUNA (js/ui/icones.js): miolo 24×24, traço em currentColor.
const T = (d, cheio) => `<path d="${d}"${cheio ? ' fill="currentColor"' : ''}/>`;
const C = (x, y, r, cheio) => `<circle cx="${x}" cy="${y}" r="${r}"${cheio ? ' fill="currentColor"' : ''}/>`;
export const ICONES_RUNAS3 = {
  ressonancia: T('M8 2v7a4 4 0 0 0 8 0V2M12 13v9') + T('M4.500 3.500a9 9 0 0 0 0 8M19.500 3.500a9 9 0 0 1 0 8') + C(12, 21, 1.400, 1),
  fratura: T('M10.500 2.300A9.800 9.800 0 0 0 9 21.300l2.500-5-4-3.800 4-4zM15 2.600a9.800 9.800 0 0 1-2.500 19.200l2.800-6.300-4-3.700 4.500-4.300z', 1),
  colheita: T('M5 21C3 10 10 2 21 5c-7 0-12 4-11.500 10z', 1) + T('M9 15l-5 7') + T('M17 13l2.200 3-2.200 3-2.200-3z', 1),
  impeto: T('M12 1.500l8.500 9H15V16H9v-5.500H3.500z', 1) + T('M9 19h6M9 22.300h6'),
};
