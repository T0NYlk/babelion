// Conteúdo: conquistas. A verificação fica em js/conquistas.js.
import { PATROCINADORES } from './patrocinadores.js';
const lista = [
  { id: 'primeiroChefe', nome: 'O Portão Cede', desc: 'Derrote um chefe da torre.' },
  { id: 'andar10', nome: 'Ar Rarefeito', desc: 'Alcance o andar 10.' },
  { id: 'andar15', nome: 'Acima das Nuvens', desc: 'Alcance o andar 15.' },
  { id: 'tresRunas', nome: 'Gramática Arcana', desc: 'Monte uma magia com 3 runas.' },
  { id: 'saidaRica', nome: 'Saber Partir', desc: 'Saia da torre com essência.' },
  { id: 'mil', nome: 'Mil Sombras', desc: 'Some 1.000 abates.' },
  ...Object.values(PATROCINADORES).map((d) => ({ id: 'missao_' + d.id, nome: `Pacto de ${d.nome}`, desc: `Cumpra a missão de ${d.nome}.`, deus: d.id })),
];
export const CONQUISTAS = Object.fromEntries(lista.map((c) => [c.id, c]));
