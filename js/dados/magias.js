// Conteúdo: magias. `forma` diz ao motor (js/magias.js) como executar; os números são o nível 1 sem runas.
// intervalo = segundos entre disparos; g = gênero do substantivo (para a descrição gerada).
export const MAGIAS = {
  dardo: {
    id: 'dardo', nome: 'Dardo Arcano', forma: 'projetil', cor: '#B79CFF', inicial: null,
    sing: 'dardo', plur: 'dardos', g: 'm',
    desc: 'Projétil rápido no inimigo mais próximo.',
    base: { dano: 22, intervalo: 0.53, vel: 460, raio: 7, qtd: 1, perfura: 0, dur: 1.3, alcance: 480 },
  },
  nova: {
    id: 'nova', nome: 'Nova', forma: 'nova', cor: '#FF9E6B', inicial: null,
    sing: 'explosão radial', plur: 'explosões radiais', g: 'f',
    desc: 'Explosão radial ao redor do caçador.',
    base: { dano: 20, intervalo: 1.9, vel: 420, raio: 120, qtd: 1, perfura: 0, dur: 0.35, alcance: 0 },
  },
  orbita: {
    id: 'orbita', nome: 'Órbita', forma: 'orbita', cor: '#8FE3FF', inicial: null,
    sing: 'fragmento orbital', plur: 'fragmentos orbitais', g: 'm',
    desc: 'Fragmentos giram ao seu redor e ferem ao contato.',
    base: { dano: 13, intervalo: 0.45, vel: 2.6, raio: 14, qtd: 2, perfura: 0, dur: 0, alcance: 62 },
  },
  corrente: {
    id: 'corrente', nome: 'Corrente', forma: 'corrente', cor: '#FFE66B', inicial: null,
    sing: 'raio encadeado', plur: 'raios encadeados', g: 'm',
    desc: 'Raio que salta entre inimigos próximos.',
    base: { dano: 15, intervalo: 1.15, vel: 1, raio: 130, qtd: 1, perfura: 0, dur: 0.18, alcance: 330, saltos: 3 },
  },
  teia: {
    id: 'teia', nome: 'Teia Viva', forma: 'zona', cor: '#C9A6FF', inicial: 'anansi',
    sing: 'teia', plur: 'teias', g: 'f',
    desc: 'Teias no chão que prendem e desaceleram inimigos.',
    base: { dano: 5, intervalo: 1.9, vel: 1, raio: 88, qtd: 1, perfura: 0, dur: 5, alcance: 330 },
  },
  circulo: {
    id: 'circulo', nome: 'Círculo Solar', forma: 'aura', cor: '#FFC74A', inicial: 'amaterasu',
    sing: 'círculo de luz', plur: 'círculos de luz', g: 'm',
    desc: 'Luz ao seu redor queima inimigos. Parado, o dano cresce; mover-se zera.',
    base: { dano: 10.5, intervalo: 0.4, vel: 1, raio: 126, qtd: 1, perfura: 0, dur: 0, alcance: 0 },
  },
  laminas: {
    id: 'laminas', nome: 'Lâminas de Vento', forma: 'projetil', cor: '#5FF0DC', inicial: 'quetzalcoatl',
    sing: 'lâmina de vento', plur: 'lâminas de vento', g: 'f',
    desc: 'Lâminas que atravessam inimigos e os empurram.',
    base: { dano: 17, intervalo: 0.9, vel: 380, raio: 17, qtd: 1, perfura: 4, dur: 1.05, alcance: 420, empurra: 150 },
  },
  // --- Nível 2 da expansão: magias iniciais dos deuses novos ---
  espelhos: {
    id: 'espelhos', nome: 'Espelhos', forma: 'clone', cor: '#8EE06B', inicial: 'loki', nivelExp: 2,
    sing: 'clone ilusório', plur: 'clones ilusórios', g: 'm', verbo: 'Conjura',
    desc: 'Clones ilusórios atraem inimigos e explodem ao toque ou quando somem.',
    base: { dano: 38, intervalo: 1.8, vel: 60, raio: 78, qtd: 1, perfura: 0, dur: 2.8, alcance: 105 },
  },
  tempestade: {
    id: 'tempestade', nome: 'Tempestade', forma: 'tempestade', cor: '#FFD76B', inicial: 'iansa', nivelExp: 2,
    sing: 'raio do céu', plur: 'raios do céu', g: 'm', verbo: 'Faz cair',
    desc: 'Raios caem em inimigos ao redor. Em movimento, causam até 80% mais dano.',
    base: { dano: 13, intervalo: 0.95, vel: 1, raio: 46, qtd: 2, perfura: 0, dur: 0.3, alcance: 300 },
  },
  ampulheta: {
    id: 'ampulheta', nome: 'Ampulheta', forma: 'zona', zona: 'ampulheta', cor: '#7FB2FF', inicial: 'cronos', nivelExp: 2,
    sing: 'campo de tempo', plur: 'campos de tempo', g: 'm', verbo: 'Abre',
    desc: 'Um campo amplo onde inimigos e projéteis quase param.',
    base: { dano: 6, intervalo: 3.2, vel: 1, raio: 170, qtd: 1, perfura: 0, dur: 7.5, alcance: 300 },
  },
  // >>> NÍVEL 3
  meteoro: {
    id: 'meteoro', nome: 'Meteoro', forma: 'meteoro', cor: '#FF7A4D', inicial: null, nivelExp: 3,
    sing: 'meteoro', plur: 'meteoros', g: 'm', verbo: 'Faz cair',
    desc: 'Marca uma área cheia de inimigos e a esmaga do céu.',
    base: { dano: 30, intervalo: 2.15, vel: 1, raio: 78, qtd: 1, perfura: 0, dur: 0.75, alcance: 340 },
  },
  espinhos: {
    id: 'espinhos', nome: 'Espinhos', forma: 'espinhos', cor: '#FF8AD8', inicial: null, nivelExp: 3,
    sing: 'espinho em cruz', plur: 'espinhos em cruz', g: 'm', verbo: 'Lança',
    desc: 'Lâminas em cruz nas 4 direções, alternando entre reta e diagonal.',
    base: { dano: 17, intervalo: 1.05, vel: 430, raio: 13, qtd: 4, perfura: 1, dur: 0.75, alcance: 320 },
  },
  dreno: {
    id: 'dreno', nome: 'Dreno', forma: 'dreno', cor: '#E0526B', inicial: null, nivelExp: 3,
    sing: 'feixe vital', plur: 'feixes vitais', g: 'm', verbo: 'Mantém',
    desc: 'Feixe contínuo no inimigo mais próximo. Cura quando ele morre.',
    base: { dano: 8.5, intervalo: 0.2, vel: 1, raio: 7, qtd: 1, perfura: 0, dur: 0, alcance: 260 },
  },
  chuva: {
    id: 'chuva', nome: 'Chuva de Fragmentos', forma: 'chuva', cor: '#9FD0FF', inicial: null, nivelExp: 3,
    sing: 'estilhaço', plur: 'estilhaços', g: 'm', verbo: 'Arremessa',
    desc: 'Estilhaços voam em arco e caem ao redor do caçador.',
    base: { dano: 15, intervalo: 1.5, vel: 1, raio: 40, qtd: 4, perfura: 0, dur: 0.7, alcance: 230 },
  },
  // <<< NÍVEL 3
};
