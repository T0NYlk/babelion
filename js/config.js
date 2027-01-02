// Constantes globais do BABELION. Nada aqui depende de DOM: pode ser importado em testes.
export const VERSAO = '5.0.0';

export const PALETA = {
  indigo: '#141033', indigoClaro: '#241C5C', violeta: '#5B2EE5', dourado: '#E8B84B',
  turquesa: '#2EC4B6', branco: '#F5EFE0', carmim: '#C1272D', sombra: '#0B0820',
};

// Arena em unidades de mundo. O caçador anda dentro de [x0..x1] x [y0..y1]; a escada fica no topo.
export const ARENA = { w: 900, h: 1360, x0: 50, x1: 850, y0: 190, y1: 1310 };
export const ESCADA = { x: 450, y: 130, w: 170, zonaY: 232 }; // sobe quem encosta em y<=zonaY com |x-450|<w/2
export const VISTA_W = 612; // largura visível em unidades de mundo: 28% mais arena na tela que os 540 de antes (a altura depende do aparelho)
export const CAMERA_TOPO = 220, CAMERA_FOLGA = 215; // quanto a câmera passa da arena: espaço para o HUD em cima e para o polegar embaixo

export const LIMITES = {
  inimigos: 130, projeteis: 420, projInimigos: 160, zonas: 90, efeitos: 160,
  telegraphs: 40, gemas: 260, particulas: 420, textos: 70,
};

export const JOGADOR = {
  vidaMax: 100, vel: 190, raio: 14, ima: 78,
  dashVel: 940, dashDur: 0.17, dashInv: 0.25, dashCargas: 2, dashRecarga: 2.5,
  invAposDano: 0.55,
};

export const MAX_MAGIAS = 4;
export const SLOTS_RUNA = 3;
export const ANDARES_POR_CHEFE = 5;
export const BONUS_ESSENCIA_POR_CHEFE = 0.5;
export const ESSENCIA_POR_ANDAR = (n) => 8 + 2 * n; // garantida a cada escada: uma queda cedo ainda rende algo (curva da loja na rodada 4)
