// Conteúdo: inimigos e chefes. Comportamento em js/inimigos.js e js/chefes.js; desenho em js/arte/.
// papel define quantos vêm por onda (js/andares.js): massa | leve | medio | pesado | apoio. alt = altura de voo; bando = surge junto.
export const INIMIGOS = {
  perseguidor: { id: 'perseguidor', nome: 'Perseguidor', papel: 'massa', r: 15, vida: 24, vel: 72, dano: 9, xp: 1, massa: 1, desc: 'Sombra faminta. Anda direto até o caçador.' },
  veloz: { id: 'veloz', nome: 'Veloz', papel: 'massa', r: 11, vida: 13, vel: 142, dano: 7, xp: 1, massa: 0.7, desc: 'Corre em zigue-zague e cai com pouco.' },
  // Akan
  sasabonsam: { id: 'sasabonsam', nome: 'Sasabonsam', papel: 'medio', r: 20, vida: 58, vel: 60, dano: 13, xp: 4, massa: 2, desc: 'Marca uma linha e lança os pés de gancho. Quem está nela é puxado.' },
  mmoatia: { id: 'mmoatia', nome: 'Mmoatia', papel: 'leve', bando: true, r: 11, vida: 15, vel: 98, dano: 7, xp: 2, massa: 0.6, desc: 'Espírito miúdo da mata. Pisca de um canto a outro e assobia chamando mais um.' },
  adze: { id: 'adze', nome: 'Adze', papel: 'apoio', r: 12, vida: 20, vel: 80, dano: 5, xp: 4, massa: 0.8, alt: 20, desc: 'Vaga-lume que foge e cura as criaturas por perto. Frágil: cace-o primeiro.' },
  // Xintoísta
  oni: { id: 'oni', nome: 'Oni', papel: 'pesado', r: 27, vida: 125, vel: 46, dano: 20, xp: 5, massa: 4, desc: 'Ergue o porrete, marca o chão à frente e bate duas vezes.' },
  tengu: { id: 'tengu', nome: 'Tengu', papel: 'medio', r: 15, vida: 30, vel: 74, dano: 10, xp: 3, massa: 1, desc: 'Some numa lufada, aparece noutro lado e atira penas pela linha marcada.' },
  kitsune: { id: 'kitsune', nome: 'Kitsune', papel: 'leve', r: 14, vida: 22, vel: 84, dano: 8, xp: 3, massa: 0.9, desc: 'Guarda distância e solta um fogo-fátuo lento que segue você.' },
  // Mexica
  guerreiroAguia: { id: 'guerreiroAguia', nome: 'Guerreiro-águia', papel: 'medio', r: 17, vida: 44, vel: 76, dano: 15, xp: 4, massa: 1.6, desc: 'Salta alto e mergulha no círculo marcado.' },
  nagual: { id: 'nagual', nome: 'Nagual', papel: 'leve', r: 16, vida: 38, vel: 68, dano: 10, xp: 3, massa: 1.2, desc: 'Ferido, vira jaguar: cresce, corre e dá botes em linha.' },
  tzitzimitl: { id: 'tzitzimitl', nome: 'Tzitzimitl', papel: 'apoio', r: 16, vida: 30, vel: 58, dano: 13, xp: 4, massa: 1, desc: 'Esqueleto estelar. Atira em arco, por cima de tudo, no círculo marcado.' },
  // Nórdica
  draugr: { id: 'draugr', nome: 'Draugr', papel: 'medio', r: 17, vida: 36, vel: 62, dano: 12, xp: 2, massa: 1.6, desc: 'Cai uma vez e se levanta com metade da vida. Derrube-o de novo.' },
  loboGelo: { id: 'loboGelo', nome: 'Lobo de gelo', papel: 'leve', bando: true, r: 15, vida: 20, vel: 124, dano: 9, xp: 2, massa: 0.9, desc: 'Sozinho, só ronda. Em matilha, dá o bote.' },
  troll: { id: 'troll', nome: 'Troll', papel: 'pesado', r: 30, vida: 140, vel: 42, dano: 20, xp: 6, massa: 5, desc: 'Regenera se ficar sem apanhar e esmaga tudo em volta.' },
  // Brasileira e iorubá
  saci: { id: 'saci', nome: 'Saci', papel: 'leve', r: 14, vida: 24, vel: 96, dano: 8, xp: 3, massa: 0.8, desc: 'Vira redemoinho, atravessa a arena e some dando risada.' },
  curupira: { id: 'curupira', nome: 'Curupira', papel: 'apoio', r: 15, vida: 30, vel: 92, dano: 7, xp: 4, massa: 1, desc: 'Foge de você e assobia para apressar as criaturas em volta.' },
  boitataMenor: { id: 'boitataMenor', nome: 'Boitatá menor', papel: 'medio', r: 19, vida: 48, vel: 74, dano: 12, xp: 2, massa: 1.6, desc: 'Cobra de fogo. Ao morrer, divide-se em duas brasas menores.' },
  // Grega
  minotauroJovem: { id: 'minotauroJovem', nome: 'Minotauro jovem', papel: 'pesado', r: 27, vida: 125, vel: 44, dano: 20, xp: 5, massa: 4, desc: 'Lento e resistente. Marca uma linha no chão e investe.' },
  harpia: { id: 'harpia', nome: 'Harpia', papel: 'leve', r: 14, vida: 22, vel: 108, dano: 10, xp: 3, massa: 0.8, alt: 34, desc: 'Voa em círculos fora de alcance e mergulha pela linha marcada.' },
  hoplita: { id: 'hoplita', nome: 'Hoplita de ossos', papel: 'medio', r: 17, vida: 40, vel: 58, dano: 13, xp: 3, massa: 1.8, desc: 'O escudo para projéteis de frente. Contorne-o ou espere a estocada.' },
  // Egípcia
  escaravelhoGuerra: { id: 'escaravelhoGuerra', nome: 'Escaravelho de guerra', papel: 'medio', r: 19, vida: 52, vel: 66, dano: 15, xp: 4, massa: 2, desc: 'Enterra-se, avança por baixo da areia e surge no círculo marcado.' },
  mumia: { id: 'mumia', nome: 'Múmia', papel: 'leve', r: 17, vida: 46, vel: 48, dano: 9, xp: 3, massa: 1.6, desc: 'Lança uma faixa em linha. Quem é pego anda devagar por um instante.' },
  serpopardo: { id: 'serpopardo', nome: 'Serpopardo', papel: 'pesado', r: 22, vida: 90, vel: 70, dano: 18, xp: 5, massa: 2.5, desc: 'Leopardo de pescoço de serpente. O bote alcança longe, sempre pela linha marcada.' },
  // Hindu
  naga: { id: 'naga', nome: 'Naga', papel: 'leve', r: 17, vida: 40, vel: 70, dano: 10, xp: 3, massa: 1.4, desc: 'Mergulha no chão, deixa poças que freiam os passos e cospe ao emergir.' },
  rakshasa: { id: 'rakshasa', nome: 'Rakshasa', papel: 'medio', r: 18, vida: 56, vel: 82, dano: 17, xp: 4, massa: 1.8, desc: 'Fica quase invisível e inofensivo. Reaparece, marca o círculo e só então ataca.' },
  garudaMenor: { id: 'garudaMenor', nome: 'Garuda menor', papel: 'apoio', r: 16, vida: 32, vel: 92, dano: 9, xp: 4, massa: 1, alt: 34, desc: 'Voa longe do caçador e lança penas em leque.' },
  // Mesopotâmica
  lamassuJovem: { id: 'lamassuJovem', nome: 'Lamassu jovem', papel: 'pesado', r: 27, vida: 120, vel: 46, dano: 19, xp: 5, massa: 4, desc: 'Abre as asas e protege quem está atrás. Depois pisa e empurra em leque.' },
  mushussu: { id: 'mushussu', nome: 'Filhote de Mushussu', papel: 'leve', r: 14, vida: 24, vel: 112, dano: 9, xp: 2, massa: 0.9, desc: 'Dragãozinho de cauda de escorpião. Corre em curva e ferroa a linha marcada.' },
  sacerdoteNergal: { id: 'sacerdoteNergal', nome: 'Sacerdote de Nergal', papel: 'apoio', r: 15, vida: 32, vel: 62, dano: 10, xp: 4, massa: 1, desc: 'Fica longe e marca círculos de praga que demoram a sumir.' },
  // Celta
  banshee: { id: 'banshee', nome: 'Banshee', papel: 'apoio', r: 15, vida: 28, vel: 78, dano: 10, xp: 4, massa: 0.8, alt: 18, desc: 'Flutua e grita: o cone marcado empurra e deixa os passos lentos.' },
  dullahanMenor: { id: 'dullahanMenor', nome: 'Dullahan menor', papel: 'medio', r: 18, vida: 50, vel: 72, dano: 13, xp: 4, massa: 1.8, desc: 'Arremessa a cabeça em arco. Ela volta para a mão pelo mesmo caminho.' },
  puca: { id: 'puca', nome: 'Púca', papel: 'leve', r: 15, vida: 24, vel: 100, dano: 9, xp: 3, massa: 0.9, desc: 'Muda de forma: ora lebre que foge, ora cavalo que investe pela linha.' },
  // Polinésia
  moo: { id: 'moo', nome: "Mo'o", papel: 'medio', r: 19, vida: 52, vel: 70, dano: 13, xp: 4, massa: 1.8, desc: 'Lagarto das águas. Gira e varre com a cauda tudo em volta.' },
  menehune: { id: 'menehune', nome: 'Menehune', papel: 'leve', bando: true, r: 11, vida: 15, vel: 96, dano: 7, xp: 2, massa: 0.6, desc: 'Povo miúdo que trabalha em bando. Ergue pedras e as lança no círculo marcado.' },
  tubaraoEspirito: { id: 'tubaraoEspirito', nome: 'Tubarão-espírito', papel: 'pesado', r: 23, vida: 95, vel: 84, dano: 18, xp: 5, massa: 2.6, desc: 'Nada por baixo do chão, só a barbatana à vista. Morde de baixo para cima.' },
  // Eslava
  domovoi: { id: 'domovoi', nome: 'Domovoi hostil', papel: 'leve', r: 13, vida: 24, vel: 90, dano: 8, xp: 3, massa: 0.9, desc: 'Espírito da casa de mau humor. Some, reaparece e atira a louça.' },
  leshyJovem: { id: 'leshyJovem', nome: 'Leshy jovem', papel: 'pesado', r: 27, vida: 125, vel: 44, dano: 19, xp: 5, massa: 4, desc: 'Guardião da mata. Faz raízes brotarem em fila na sua direção.' },
  rusalka: { id: 'rusalka', nome: 'Rusalka', papel: 'apoio', r: 15, vida: 30, vel: 74, dano: 9, xp: 4, massa: 1, desc: 'Canta e puxa de leve quem está no anel. Quebre o canto acertando-a.' },
};
export const ELITE = { escala: 1.45, vida: 4.5, dano: 1.5, xp: 5, essencia: 3, nome: 'Elite', desc: 'Versão maior de qualquer criatura, com aura dourada. Derruba mais essência.' };
// Aparição rara (js/mensageiro.js). Fora das áreas e das ondas.
export const MENSAGEIRO = { id: 'mensageiro', nome: 'Mensageiro da Torre', r: 17, vida: 300, vel: 150, dano: 0, xp: 12, massa: 3, alt: 12, essencia: 0, desc: 'Criatura dourada que foge soltando essência a cada golpe. Derrote-a antes que escape.' };
export { CHEFES } from './chefes.js';
