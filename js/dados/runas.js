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
};
