// Conteúdo: magias. `forma` diz ao motor (js/magias.js) como executar; os números são o nível 1 sem runas.
// intervalo = segundos entre disparos; g = gênero do substantivo (para a descrição gerada).
export const MAGIAS = {
  dardo: {
    id: 'dardo', nome: 'Dardo Arcano', forma: 'projetil', cor: '#B79CFF', inicial: null,
    sing: 'dardo', plur: 'dardos', g: 'm',
    desc: 'Projétil rápido no inimigo mais próximo.',
    base: { dano: 14, intervalo: 0.62, vel: 460, raio: 7, qtd: 1, perfura: 0, dur: 1.3, alcance: 480 },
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
    base: { dano: 12, intervalo: 0.45, vel: 2.6, raio: 11, qtd: 2, perfura: 0, dur: 0, alcance: 82 },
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
    base: { dano: 7, intervalo: 1.9, vel: 1, raio: 78, qtd: 1, perfura: 0, dur: 5.2, alcance: 330 },
  },
  circulo: {
    id: 'circulo', nome: 'Círculo Solar', forma: 'aura', cor: '#FFC74A', inicial: 'amaterasu',
    sing: 'círculo de luz', plur: 'círculos de luz', g: 'm',
    desc: 'Luz ao seu redor queima inimigos. Parado, o dano cresce; mover-se zera.',
    base: { dano: 7, intervalo: 0.4, vel: 1, raio: 108, qtd: 1, perfura: 0, dur: 0, alcance: 0 },
  },
  laminas: {
    id: 'laminas', nome: 'Lâminas de Vento', forma: 'projetil', cor: '#5FF0DC', inicial: 'quetzalcoatl',
    sing: 'lâmina de vento', plur: 'lâminas de vento', g: 'f',
    desc: 'Lâminas que atravessam inimigos e os empurram.',
    base: { dano: 15, intervalo: 0.95, vel: 380, raio: 17, qtd: 1, perfura: 4, dur: 1.05, alcance: 420, empurra: 150 },
  },
};
