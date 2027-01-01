// Conteúdo: eventos de andar. Lógica em js/eventos.js. `frase` é o anúncio do início do andar; AREAS[id].eventos troca o nome por área.
export const EVENTOS = {
  altar: { id: 'altar', nome: 'Altar', frase: 'Troque vida por uma runa ou por essência.', cor: '#B79CFF' },
  mercador: { id: 'mercador', nome: 'Mercador andarilho', frase: 'Compre com a essência desta run.', cor: '#E8B84B' },
  fonte: { id: 'fonte', nome: 'Fonte', frase: 'Cure-se agora ou guarde a cura.', cor: '#7BE38B' },
  desafio: { id: 'desafio', nome: 'Desafio', frase: 'Aceite a prova e ganhe uma runa.', cor: '#FF6B5E' },
  tempestade: { id: 'tempestade', nome: 'Eclipse', frase: 'As regras do andar mudam por um tempo.', cor: '#8FE3FF' },
  chuva: { id: 'chuva', nome: 'Chuva de essência', frase: 'Recolha antes que suma.', cor: '#FFC74A' },
  portal: { id: 'portal', nome: 'Portal instável', frase: 'Uma elite guarda uma runa rara.', cor: '#FF8AD8' },
  mensageiro: { id: 'mensageiro', nome: 'Mensageiro da Torre', frase: 'Derrote-o antes que escape: ele guarda uma runa rara.', cor: '#FFD76B', raro: true },
};
// Modificadores temporários da tempestade. Valem para os dois lados e são sempre anunciados antes de começar.
export const TEMPESTADES = {
  eclipse: { nome: 'Eclipse', desc: 'Suas magias causam +25% de dano. Você recebe +20% de dano.', mods: { dano: 1.25, danoRecebido: 1.2 } },
  ventania: { nome: 'Tempestade', desc: 'O dash recarrega em metade do tempo. Inimigos 12% mais rápidos.', mods: { recargaDash: 0.5 }, velInimigos: 1.12 },
  bruma: { nome: 'Bruma dourada', desc: '+60% de essência. Inimigos 12% mais rápidos.', mods: { essencia: 1.6 }, velInimigos: 1.12 },
};
