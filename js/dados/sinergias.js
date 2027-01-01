// Conteúdo: sinergias. Duas runas na mesma magia, em qualquer ordem, ganham um efeito além da soma.
// O efeito em combate lê spec.sin[id] (js/runas.js e js/magias.js).
export const SINERGIAS = [
  { id: 'fragmentacao', nome: 'Fragmentação', runas: ['dividir', 'explodir'], desc: 'Cada explosão atira 3 estilhaços.' },
  { id: 'cacada', nome: 'Caçada', runas: ['perseguir', 'ricochete'], desc: 'Ricochetes perseguem com força total e atravessam um alvo a mais.' },
  { id: 'trilhaFogo', nome: 'Trilha de Fogo', runas: ['rastro', 'queimadura'], desc: 'O rastro incendeia quem pisa e dura mais.' },
  { id: 'estilhacoGelo', nome: 'Estilhaço de Gelo', runas: ['congelar', 'explodir'], desc: 'Explosões congelam quase todos que alcançam.' },
  { id: 'colapso', nome: 'Colapso', runas: ['gravidade', 'explodir'], desc: 'O poço de gravidade implode ao fechar.' },
  { id: 'banquete', nome: 'Banquete', runas: ['vampirismo', 'drenar'], desc: 'Dobra a cura que esta magia pode dar por segundo.' },
  { id: 'ecoPleno', nome: 'Eco Pleno', runas: ['sobrecarga', 'eco'], desc: 'O eco repete com força total.' },
  { id: 'constelacao', nome: 'Constelação', runas: ['orbitar', 'dividir'], desc: 'Mais 2 satélites, e todos giram mais longe.' },
  { id: 'carrasco', nome: 'Carrasco', runas: ['execucao', 'perfurar'], desc: 'Dobra o limite de vida da execução.' },
  { id: 'idaEVolta', nome: 'Ida e Volta', runas: ['retornar', 'espelho'], desc: 'Tudo que volta fere o dobro.' },
  { id: 'olhoFuracao', nome: 'Olho do Furacão', runas: ['vendaval', 'tormenta'], desc: 'O raio da runa cai maior e arremessa todos em volta.' },
  { id: 'delirio', nome: 'Delírio', runas: ['caos', 'pesadelo'], desc: 'Sono e discórdia vêm com o dobro de chance.' },
  { id: 'inverno', nome: 'Inverno', runas: ['atraso', 'congelar'], desc: 'Alvos lentos congelam com o dobro de chance.' },
  { id: 'fogueira', nome: 'Fogueira', runas: ['prisao', 'queimadura'], desc: 'Quem está preso queima com o dobro de força.' },
  { id: 'ritmo', nome: 'Ritmo da Forja', runas: ['forja', 'acelerar'], desc: 'A forja precisa de metade dos acertos.' },
  { id: 'pira', nome: 'Pira', runas: ['cinzas', 'queimadura'], desc: 'As brasas duram mais e incendeiam quem pisa.' },
  { id: 'ressaca', nome: 'Ressaca', runas: ['mare', 'vendaval'], desc: 'As ondas ficam maiores e batem o dobro.' },
  { id: 'ceifa', nome: 'Ceifa', runas: ['colheita', 'execucao'], desc: 'Quem é executado sempre solta XP extra, e em dobro.' },
  { id: 'vidro', nome: 'Vidro Partido', runas: ['fratura', 'congelar'], desc: 'Em alvos congelados, a marca da fratura vale o dobro.' },
];
