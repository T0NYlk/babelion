// Ícones das runas gerais da rodada 3, no mesmo formato de ICONES_RUNA (js/ui/icones.js): miolo 24×24, traço em currentColor.
const T = (d, cheio) => `<path d="${d}"${cheio ? ' fill="currentColor"' : ''}/>`;
const C = (x, y, r, cheio) => `<circle cx="${x}" cy="${y}" r="${r}"${cheio ? ' fill="currentColor"' : ''}/>`;
export const ICONES_RUNAS3 = {
  ressonancia: T('M8 2v7a4 4 0 0 0 8 0V2M12 13v9') + T('M4.500 3.500a9 9 0 0 0 0 8M19.500 3.500a9 9 0 0 1 0 8') + C(12, 21, 1.400, 1),
  fratura: T('M12 2l9 5v10l-9 5-9-5V7z') + T('M13 2.500L9.500 9l5 3-4.500 4 1.500 5.500') + T('M14.500 12l6-2M9.500 9L4 8.500'),
  colheita: T('M5 21C3 10 10 2 21 5c-7 0-12 4-11.500 10z', 1) + T('M9 15l-5 7') + T('M17 13l2.200 3-2.200 3-2.200-3z', 1),
  impeto: T('M9 12h-7M9 7H5M9 17H5') + T('M10 4l11 8-11 8 3-8z', 1),
};
