// Operário da música: fabrica as notas fora da linha principal, para o jogo nunca engasgar.
import { fabricar, sala } from './musica_instrumentos.js';
onmessage = ({ data: { id, m, sr } }) => { if (id === 'sala') { const y = sala(sr); postMessage({ id, m, sala: y }, y.map((x) => x.buffer)); } else { const r = fabricar(id, m); postMessage({ id, m, ...r }, [r.dados.buffer]); } };
