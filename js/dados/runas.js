// Conteúdo: runas. O efeito de cada uma na pipeline fica em js/runas.js (TRANSFORMACOES[id]).
// evento=true: runas encaixadas DEPOIS dela valem só a partir do evento (ricochete, explosão...).
export const RUNAS = {
  dividir: { id: 'dividir', nome: 'Dividir', cor: '#B79CFF', raridade: 'comum', tematica: null, evento: false, desc: '+1 projétil ou efeito.' },
  ricochete: { id: 'ricochete', nome: 'Ricochete', cor: '#8FE3FF', raridade: 'comum', tematica: null, evento: true, desc: 'Ao acertar, salta para outro inimigo.' },
  perfurar: { id: 'perfurar', nome: 'Perfurar', cor: '#F5EFE0', raridade: 'comum', tematica: null, evento: false, desc: 'Atravessa inimigos.' },
  perseguir: { id: 'perseguir', nome: 'Perseguir', cor: '#FF8AD8', raridade: 'comum', tematica: null, evento: false, desc: 'Curva até o alvo.' },
  ampliar: { id: 'ampliar', nome: 'Ampliar', cor: '#FF9E6B', raridade: 'comum', tematica: null, evento: false, desc: 'Área e dano maiores, cadência menor.' },
  acelerar: { id: 'acelerar', nome: 'Acelerar', cor: '#FFE66B', raridade: 'comum', tematica: null, evento: false, desc: 'Cadência e velocidade maiores, dano menor.' },
  rastro: { id: 'rastro', nome: 'Rastro', cor: '#7BE38B', raridade: 'comum', tematica: null, evento: false, desc: 'Deixa um rastro que fere quem pisar.' },
  explodir: { id: 'explodir', nome: 'Explodir', cor: '#FF6B5E', raridade: 'rara', tematica: null, evento: true, desc: 'Inimigos mortos pela magia explodem.' },
  prisao: { id: 'prisao', nome: 'Prisão', cor: '#9B6BFF', raridade: 'rara', tematica: 'anansi', evento: false, desc: 'Chance de prender o alvo no lugar.' },
  queimadura: { id: 'queimadura', nome: 'Queimadura', cor: '#FFC74A', raridade: 'rara', tematica: 'amaterasu', evento: false, desc: 'Alvos atingidos queimam por alguns segundos.' },
  vendaval: { id: 'vendaval', nome: 'Vendaval', cor: '#2EC4B6', raridade: 'rara', tematica: 'quetzalcoatl', evento: false, desc: 'Impactos empurram inimigos para longe.' },
  // --- Nível 2 da expansão: runas temáticas dos deuses novos ---
  ilusao: { id: 'ilusao', nome: 'Ilusão', cor: '#8EE06B', raridade: 'rara', tematica: 'loki', evento: false, nivelExp: 2, desc: 'Impactos podem deixar um clone que atrai e explode.' },
  tormenta: { id: 'tormenta', nome: 'Tempestade', cor: '#FFD76B', raridade: 'rara', tematica: 'iansa', evento: false, nivelExp: 2, desc: 'Impactos chamam um raio sobre o alvo.' },
  atraso: { id: 'atraso', nome: 'Atraso', cor: '#7FB2FF', raridade: 'rara', tematica: 'cronos', evento: false, nivelExp: 2, desc: 'Alvos atingidos ficam lentos.' },
  // >>> NÍVEL 3
  eco: { id: 'eco', nome: 'Eco', cor: '#C7D0FF', raridade: 'rara', tematica: null, evento: true, nivelExp: 3, desc: 'O efeito se repete meio segundo depois.' },
  fragmentar: { id: 'fragmentar', nome: 'Fragmentar', cor: '#9FD0FF', raridade: 'comum', tematica: null, evento: true, nivelExp: 3, desc: 'Ao acertar, parte-se em 3 fragmentos.' },
  drenar: { id: 'drenar', nome: 'Drenar', cor: '#E0526B', raridade: 'rara', tematica: null, evento: false, nivelExp: 3, desc: 'Cada morte cura um pouco.' },
  crescer: { id: 'crescer', nome: 'Crescer', cor: '#B6E36B', raridade: 'comum', tematica: null, evento: false, nivelExp: 3, desc: 'Cresce e ganha dano com a distância ou o tempo.' },
  // <<< NÍVEL 3
};
