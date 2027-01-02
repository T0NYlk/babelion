// Conteúdo: magias. `forma` diz ao motor (js/magias.js) como executar; os números são o nível 1 sem runas.
// arq = arquétipo (projetil zona orbita feixe invocacao explosao): decide como cada runa a transforma.
// faz = [singular, plural]: o que a magia já faz sem runas, para a descrição gerada.
// continua: true = existe o tempo todo (registrada com `manter`), não dispara.
// intervalo = segundos entre disparos; g = gênero do substantivo (para a descrição gerada).
import { MAGIAS_DEUSES } from './magias_deuses.js';
export const MAGIAS = {
  dardo: {
    id: 'dardo', nome: 'Dardo Arcano', forma: 'projetil', arq: 'projetil', cor: '#B79CFF', inicial: null,
    sing: 'dardo', plur: 'dardos', g: 'm',
    desc: 'Projétil rápido no inimigo mais próximo.',
    base: { dano: 22, intervalo: 0.53, vel: 460, raio: 7, qtd: 1, perfura: 0, dur: 1.3, alcance: 480 },
  },
  nova: {
    id: 'nova', nome: 'Nova', forma: 'nova', arq: 'explosao', cor: '#FF9E6B', inicial: null,
    sing: 'explosão radial', plur: 'explosões radiais', g: 'f',
    desc: 'Explosão radial ao redor do caçador.',
    base: { dano: 20, intervalo: 1.9, vel: 420, raio: 120, qtd: 1, perfura: 0, dur: 0.35, alcance: 0 },
  },
  orbita: {
    id: 'orbita', nome: 'Órbita', forma: 'orbita', arq: 'orbita', cor: '#8FE3FF', inicial: null,
    sing: 'fragmento orbital', plur: 'fragmentos orbitais', g: 'm',
    desc: 'Fragmentos giram ao seu redor e ferem ao contato.',
    base: { dano: 13, intervalo: 0.45, vel: 2.6, raio: 14, qtd: 2, perfura: 0, dur: 0, alcance: 62 },
  },
  corrente: {
    id: 'corrente', nome: 'Corrente', forma: 'corrente', arq: 'feixe', cor: '#FFE66B', inicial: null,
    sing: 'raio encadeado', plur: 'raios encadeados', g: 'm',
    desc: 'Raio que salta entre inimigos próximos.',
    base: { dano: 15, intervalo: 1.15, vel: 1, raio: 130, qtd: 1, perfura: 0, dur: 0.18, alcance: 330, saltos: 3 },
  },
  teia: {
    id: 'teia', nome: 'Teia Viva', forma: 'zona', arq: 'zona', cor: '#C9A6FF', inicial: 'anansi',
    sing: 'teia', plur: 'teias', g: 'f',
    desc: 'Teias no chão que prendem e desaceleram inimigos.',
    base: { dano: 4, intervalo: 2.2, vel: 1, raio: 88, qtd: 1, perfura: 0, dur: 4, alcance: 330 },
  },
  circulo: {
    id: 'circulo', nome: 'Círculo Solar', forma: 'aura', arq: 'zona', cor: '#FFC74A', inicial: 'amaterasu',
    sing: 'círculo de luz', plur: 'círculos de luz', g: 'm',
    desc: 'Luz ao seu redor queima inimigos. Parado, o dano cresce; mover-se zera.',
    base: { dano: 14, intervalo: 0.4, vel: 1, raio: 136, qtd: 1, perfura: 0, dur: 0, alcance: 0 },
  },
  laminas: {
    id: 'laminas', nome: 'Lâminas de Vento', forma: 'projetil', arq: 'projetil', cor: '#5FF0DC', inicial: 'quetzalcoatl',
    sing: 'lâmina de vento', plur: 'lâminas de vento', g: 'f',
    desc: 'Lâminas que atravessam inimigos e os empurram.',
    base: { dano: 20, intervalo: 0.9, vel: 380, raio: 17, qtd: 1, perfura: 4, dur: 1.05, alcance: 420, empurra: 150 },
  },
  // --- Nível 2 da expansão: magias iniciais dos deuses novos ---
  espelhos: {
    id: 'espelhos', nome: 'Espelhos', forma: 'clone', arq: 'invocacao', cor: '#8EE06B', inicial: 'loki', nivelExp: 2,
    sing: 'clone ilusório', plur: 'clones ilusórios', g: 'm', verbo: 'Conjura',
    desc: 'Clones ilusórios atraem inimigos e explodem ao toque ou quando somem.',
    base: { dano: 38, intervalo: 1.8, vel: 60, raio: 78, qtd: 1, perfura: 0, dur: 2.8, alcance: 105 },
  },
  tempestade: {
    id: 'tempestade', nome: 'Tempestade', forma: 'tempestade', arq: 'explosao', cor: '#FFD76B', inicial: 'iansa', nivelExp: 2,
    sing: 'raio do céu', plur: 'raios do céu', g: 'm', verbo: 'Faz cair',
    desc: 'Raios caem em inimigos ao redor. Em movimento, causam até 80% mais dano.',
    base: { dano: 13, intervalo: 0.95, vel: 1, raio: 46, qtd: 2, perfura: 0, dur: 0.3, alcance: 300 },
  },
  ampulheta: {
    id: 'ampulheta', nome: 'Ampulheta', forma: 'zona', arq: 'zona', zona: 'ampulheta', cor: '#7FB2FF', inicial: 'cronos', nivelExp: 2,
    sing: 'campo de tempo', plur: 'campos de tempo', g: 'm', verbo: 'Abre',
    desc: 'Um campo amplo onde inimigos e projéteis quase param.',
    base: { dano: 6, intervalo: 3.2, vel: 1, raio: 170, qtd: 1, perfura: 0, dur: 7.5, alcance: 300 },
  },
  // >>> NÍVEL 3
  meteoro: {
    id: 'meteoro', nome: 'Meteoro', forma: 'meteoro', arq: 'explosao', cor: '#FF7A4D', inicial: null, nivelExp: 3,
    sing: 'meteoro', plur: 'meteoros', g: 'm', verbo: 'Faz cair',
    desc: 'Marca uma área cheia de inimigos e a esmaga do céu.',
    base: { dano: 30, intervalo: 2.15, vel: 1, raio: 78, qtd: 1, perfura: 0, dur: 0.75, alcance: 340 },
  },
  espinhos: {
    id: 'espinhos', nome: 'Espinhos', forma: 'espinhos', arq: 'projetil', cor: '#FF8AD8', inicial: null, nivelExp: 3,
    sing: 'espinho em cruz', plur: 'espinhos em cruz', g: 'm', verbo: 'Lança',
    desc: 'Lâminas em cruz nas 4 direções, alternando entre reta e diagonal.',
    base: { dano: 17, intervalo: 1.05, vel: 430, raio: 13, qtd: 4, perfura: 1, dur: 0.75, alcance: 320 },
  },
  dreno: {
    id: 'dreno', nome: 'Dreno', forma: 'dreno', arq: 'feixe', cor: '#E0526B', inicial: null, nivelExp: 3,
    sing: 'feixe vital', plur: 'feixes vitais', g: 'm', verbo: 'Mantém',
    desc: 'Feixe contínuo no inimigo mais próximo. Cura quando ele morre.',
    base: { dano: 8.5, intervalo: 0.2, vel: 1, raio: 7, qtd: 1, perfura: 0, dur: 0, alcance: 260 },
  },
  chuva: {
    id: 'chuva', nome: 'Chuva de Fragmentos', forma: 'chuva', arq: 'projetil', cor: '#9FD0FF', inicial: null, nivelExp: 3,
    sing: 'estilhaço', plur: 'estilhaços', g: 'm', verbo: 'Arremessa',
    desc: 'Estilhaços voam em arco e caem ao redor do caçador.',
    base: { dano: 15, intervalo: 1.5, vel: 1, raio: 40, qtd: 4, perfura: 0, dur: 0.7, alcance: 230 },
  },
  // <<< NÍVEL 3
  // --- Rodada 2 (js/magias_novas.js) ---
  singularidade: {
    id: 'singularidade', nome: 'Singularidade', forma: 'singularidade', arq: 'zona', cor: '#8F6BFF', inicial: null,
    sing: 'singularidade', plur: 'singularidades', g: 'f', verbo: 'Abre', faz: ['puxa tudo para o centro e implode', 'puxam tudo para o centro e implodem'],
    desc: 'Um buraco negro puxa inimigos para o centro e implode.',
    base: { dano: 34, intervalo: 2.9, vel: 1, raio: 110, qtd: 1, perfura: 0, dur: 1.5, alcance: 320 },
  },
  serpenteArcana: {
    id: 'serpenteArcana', nome: 'Serpente Arcana', forma: 'serpenteArcana', arq: 'projetil', cor: '#5FE08A', inicial: null,
    sing: 'serpente arcana', plur: 'serpentes arcanas', g: 'f', verbo: 'Solta', faz: ['caça em curva, mordendo um alvo atrás do outro', 'caçam em curva, mordendo um alvo atrás do outro'],
    desc: 'Uma serpente de luz persegue em curva e morde um alvo após o outro.',
    base: { dano: 30, intervalo: 2, vel: 320, raio: 13, qtd: 1, perfura: 5, dur: 2.4, alcance: 420 },
  },
  totem: {
    id: 'totem', nome: 'Totem', forma: 'totem', arq: 'invocacao', cor: '#F2A93B', inicial: null,
    sing: 'totem', plur: 'totens', g: 'm', verbo: 'Finca', faz: ['pulsa e fere em volta', 'pulsam e ferem em volta'],
    desc: 'Um totem fincado no chão pulsa e fere quem chega perto.',
    base: { dano: 14, intervalo: 4.2, vel: 1, raio: 92, qtd: 1, perfura: 0, dur: 4.4, alcance: 260, batida: 0.75 },
  },
  minas: {
    id: 'minas', nome: 'Minas Rúnicas', forma: 'minas', arq: 'explosao', cor: '#FF8FB0', inicial: null,
    sing: 'mina rúnica', plur: 'minas rúnicas', g: 'f', verbo: 'Espalha', faz: ['explode quando alguém pisa', 'explodem quando alguém pisa'],
    desc: 'Espalha minas ao seu redor. Quem pisa, explode.',
    base: { dano: 26, intervalo: 1.6, vel: 1, raio: 66, qtd: 2, perfura: 0, dur: 7, alcance: 120 },
  },
  bumerangue: {
    id: 'bumerangue', nome: 'Lâmina Bumerangue', forma: 'bumerangue', arq: 'projetil', cor: '#7FD4FF', inicial: null,
    sing: 'lâmina bumerangue', plur: 'lâminas bumerangue', g: 'f', verbo: 'Arremessa', faz: ['vai, para no ar e volta', 'vão, param no ar e voltam'],
    desc: 'Vai, para no ar e volta, cortando duas vezes.',
    base: { dano: 23, intervalo: 1.35, vel: 430, raio: 16, qtd: 1, perfura: 2, dur: 0.6, alcance: 300 },
  },
  familiar: {
    id: 'familiar', nome: 'Familiar', forma: 'familiar', arq: 'invocacao', continua: true, cor: '#C7A6FF', inicial: null,
    sing: 'familiar', plur: 'familiares', g: 'm', verbo: 'Tem ao seu lado', faz: ['voa e ataca por conta própria', 'voam e atacam por conta própria'],
    desc: 'Um companheiro alado voa ao seu lado e mergulha nos inimigos.',
    base: { dano: 26, intervalo: 0.75, vel: 440, raio: 15, qtd: 1, perfura: 0, dur: 0, alcance: 300 },
  },
  // --- Rodada 4 (js/magias_loja.js): entram no sorteio depois de compradas na loja (`preco`) ---
  enxame: {
    id: 'enxame', nome: 'Enxame', forma: 'enxame', arq: 'projetil', cor: '#C6F05A', inicial: null, preco: 900,
    sing: 'vagalume', plur: 'vagalumes', g: 'm', verbo: 'Solta', faz: ['caça um alvo próprio', 'caçam cada um o seu alvo'],
    desc: 'Vagalumes abrem em leque e cada um caça o seu alvo.',
    base: { dano: 12, intervalo: 1.5, vel: 330, raio: 9, qtd: 5, perfura: 0, dur: 1.5, alcance: 400 },
  },
  geiser: {
    id: 'geiser', nome: 'Gêiser', forma: 'geiser', arq: 'zona', cor: '#6FE0E8', inicial: null, preco: 1200,
    sing: 'gêiser', plur: 'gêiseres', g: 'm', verbo: 'Abre', faz: ['jorra três vezes e joga os inimigos para longe', 'jorram três vezes e jogam os inimigos para longe'],
    desc: 'A água ferve sob o bando e jorra três vezes, jogando todos para longe.',
    base: { dano: 20, intervalo: 2.7, vel: 1, raio: 84, qtd: 1, perfura: 0, dur: 1.75, alcance: 300, batida: 0.5 },
  },
  farol: {
    id: 'farol', nome: 'Farol', forma: 'farol', arq: 'feixe', cor: '#FFE07A', inicial: null, preco: 1500,
    sing: 'facho de luz', plur: 'fachos de luz', g: 'm', verbo: 'Acende', faz: ['dá uma volta ao seu redor e corta quem cruza', 'dão uma volta ao seu redor e cortam quem cruza'],
    desc: 'Um facho de luz dá uma volta ao seu redor e corta quem cruza.',
    base: { dano: 32, intervalo: 2.3, vel: 1, raio: 20, qtd: 1, perfura: 0, dur: 1.3, alcance: 215 },
  },
  ...MAGIAS_DEUSES,
};
