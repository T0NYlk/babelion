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
  // --- Rodada 2: gerais ---
  orbitar: { id: 'orbitar', nome: 'Orbitar', cor: '#6BE0FF', raridade: 'comum', tematica: null, evento: false, desc: 'Cada disparo deixa satélites girando que ferem ao contato.' },
  retornar: { id: 'retornar', nome: 'Retornar', cor: '#FFB98A', raridade: 'comum', tematica: null, evento: false, desc: 'O golpe volta para você e fere o que cruzar.' },
  congelar: { id: 'congelar', nome: 'Congelar', cor: '#BFF3FF', raridade: 'rara', tematica: null, evento: false, desc: 'Chance de congelar: o alvo para e não ataca.' },
  vampirismo: { id: 'vampirismo', nome: 'Vampirismo', cor: '#FF5C8A', raridade: 'rara', tematica: null, evento: false, desc: 'Parte do dano vira vida. De vida cheia, o excesso fortalece o próximo disparo.' },
  sobrecarga: { id: 'sobrecarga', nome: 'Sobrecarga', cor: '#FFF27A', raridade: 'rara', tematica: null, evento: false, desc: 'De tempos em tempos, um disparo sai enorme e muito mais forte.' },
  espelho: { id: 'espelho', nome: 'Espelho', cor: '#E3E9FF', raridade: 'comum', tematica: null, evento: false, desc: 'O disparo sai também na direção oposta.' },
  gravidade: { id: 'gravidade', nome: 'Gravidade', cor: '#8F7BFF', raridade: 'comum', tematica: null, evento: false, desc: 'O impacto abre um poço que puxa os inimigos em volta.' },
  execucao: { id: 'execucao', nome: 'Execução', cor: '#FF7A7A', raridade: 'rara', tematica: null, evento: false, desc: 'Inimigos com pouca vida morrem na hora. Chefes feridos sofrem mais.' },
  // --- Rodada 3: gerais vendidas na loja (entram no sorteio depois de compradas) ---
  ressonancia: { id: 'ressonancia', nome: 'Ressonância', cor: '#5EE6C4', raridade: 'rara', tematica: null, evento: false, preco: 260, desc: 'A cada 4º acerto no mesmo inimigo, um pulso fere em volta.' },
  fratura: { id: 'fratura', nome: 'Fratura', cor: '#E8A0B4', raridade: 'comum', tematica: null, evento: false, preco: 180, desc: 'O golpe marca o alvo: ele recebe 20% mais dano por 3 segundos.' },
  colheita: { id: 'colheita', nome: 'Colheita', cor: '#D8E04A', raridade: 'comum', tematica: null, evento: false, preco: 200, desc: 'Abates com a magia podem soltar XP extra.' },
  impeto: { id: 'impeto', nome: 'Ímpeto', cor: '#FF8350', raridade: 'rara', tematica: null, evento: false, preco: 240, desc: 'O primeiro golpe em quem está com a vida cheia causa bem mais dano.' },
  // --- Rodada 2: temáticas ---
  reflexo: { id: 'reflexo', nome: 'Reflexo', cor: '#FFD97A', raridade: 'rara', tematica: 'bastet', evento: false, desc: 'O impacto rebate projéteis inimigos próximos e solta uma garra espelhada.' },
  cinzas: { id: 'cinzas', nome: 'Cinzas', cor: '#FFB067', raridade: 'rara', tematica: 'shiva', evento: false, desc: 'Cada morte deixa brasas que ferem inimigos e curam você de perto.' },
  caos: { id: 'caos', nome: 'Caos', cor: '#F2CF6B', raridade: 'rara', tematica: 'eris', evento: false, desc: 'Chance de discórdia: o alvo briga com os outros.' },
  pesadelo: { id: 'pesadelo', nome: 'Pesadelo', cor: '#A994FF', raridade: 'rara', tematica: 'morfeu', evento: false, desc: 'Chance de fazer o alvo dormir em pé.' },
  forja: { id: 'forja', nome: 'Forja', cor: '#FF9A4D', raridade: 'rara', tematica: 'hefesto', evento: false, desc: 'A cada poucos acertos, a magia fica mais forte até o fim do andar.' },
  mare: { id: 'mare', nome: 'Maré', cor: '#4FD8E0', raridade: 'rara', tematica: 'iara', evento: false, desc: 'O impacto solta uma onda que arrasta e pode encantar.' },
};
