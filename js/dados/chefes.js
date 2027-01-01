// Conteúdo: chefes. Números do andar 5; daí em diante crescem com a profundidade. Lógica em js/chefes.js; desenho em js/arte/chefes*.js.
// titulo aparece na entrada cinematográfica, embaixo do nome.
const chefe = (id, nome, titulo, r, vel, dano, desc, vida = 4700) => ({ id, nome, titulo, r, vida, vel, dano, xp: 30, massa: 50, essencia: 40, desc });
export const CHEFES = {
  sasabonsamAnciao: chefe('sasabonsamAnciao', 'Sasabonsam Ancião', 'Senhor das Copas', 56, 56, 20, 'Senhor das copas. Puxa com ganchos, despenca do alto e chama os Mmoatia.'),
  oniRei: chefe('oniRei', 'Oni Rei', 'O Porrete de Ferro', 60, 50, 22, 'Porrete de ferro. Bate em leque, racha o chão em ondas e cospe fogo-fátuo.'),
  cipactli: chefe('cipactli', 'Cipactli', 'O Crocodilo Primordial', 62, 54, 22, 'O crocodilo primordial. Mergulha, morde em linha e faz chover pedras.'),
  filhoteFenrir: chefe('filhoteFenrir', 'Filhote de Fenrir', 'A Fome do Inverno', 54, 72, 20, 'Botes em sequência, uivo que chama a matilha e estilhaços de gelo.'),
  boitata: chefe('boitata', 'Boitatá', 'A Serpente de Fogo', 58, 66, 20, 'Serpente de fogo. Deixa brasas no caminho, cospe espirais e cerca a presa.'),
  minotauro: chefe('minotauro', 'Minotauro', 'Dono do Labirinto', 60, 54, 22, 'Dono do labirinto. Investe várias vezes, pisa forte e derruba colunas.'),
  ammit: chefe('ammit', 'Ammit', 'A Devoradora', 60, 52, 22, 'A devoradora. Suga com a bocarra, salta com peso e lança ossos.'),
  nagaRei: chefe('nagaRei', 'Naga Rei', 'Rei das Águas Fundas', 58, 58, 20, 'Rei das águas fundas. Submerge, deixa poças, cospe veneno e dá o bote.'),
  // Rodada 3
  lamassuAnciao: chefe('lamassuAnciao', 'Lamassu Ancião', 'Guardião do Zigurate', 62, 52, 22, 'Touro alado de rosto humano. Ergue muralhas de tijolo, pisa fundo e abre os canais.'),
  dullahan: chefe('dullahan', 'Dullahan', 'O Cavaleiro Sem Cabeça', 58, 74, 21, 'Cavalga pela névoa, estala o chicote de ossos e arremessa a própria cabeça.'),
  mooRei: chefe('mooRei', "Mo'o Rei do Vulcão", 'Escamas de Lava', 62, 56, 22, 'Lagarto do vulcão. Varre com a cauda, cospe lava e chama a maré.'),
  casaBabaYaga: chefe('casaBabaYaga', 'Casa de Baba Yaga', 'A Cabana que Caminha', 62, 60, 21, 'Cabana com pernas de galinha. Salta, chuta, gira e cospe feitiços pela chaminé.'),
};
