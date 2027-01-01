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
};
export const ELITE = { escala: 1.45, vida: 4.5, dano: 1.5, xp: 5, essencia: 3, nome: 'Elite', desc: 'Versão maior de qualquer criatura, com aura dourada. Derruba mais essência.' };
// Números do andar 5; daí em diante crescem com a profundidade (js/chefes.js).
const chefe = (id, nome, r, vel, dano, desc, vida = 4700) => ({ id, nome, r, vida, vel, dano, xp: 30, massa: 50, essencia: 40, desc });
export const CHEFES = {
  sasabonsamAnciao: chefe('sasabonsamAnciao', 'Sasabonsam Ancião', 56, 56, 20, 'Senhor das copas. Puxa com ganchos, despenca do alto e chama os Mmoatia.'),
  oniRei: chefe('oniRei', 'Oni Rei', 60, 50, 22, 'Porrete de ferro. Bate em leque, racha o chão em ondas e cospe fogo-fátuo.'),
  cipactli: chefe('cipactli', 'Cipactli', 62, 54, 22, 'O crocodilo primordial. Mergulha, morde em linha e faz chover pedras.'),
  filhoteFenrir: chefe('filhoteFenrir', 'Filhote de Fenrir', 54, 72, 20, 'Botes em sequência, uivo que chama a matilha e estilhaços de gelo.'),
  boitata: chefe('boitata', 'Boitatá', 58, 66, 20, 'Serpente de fogo. Deixa brasas no caminho, cospe espirais e cerca a presa.'),
  minotauro: chefe('minotauro', 'Minotauro', 60, 54, 22, 'Dono do labirinto. Investe várias vezes, pisa forte e derruba colunas.'),
  ammit: chefe('ammit', 'Ammit', 60, 52, 22, 'A devoradora. Suga com a bocarra, salta com peso e lança ossos.'),
  nagaRei: chefe('nagaRei', 'Naga Rei', 58, 58, 20, 'Rei das águas fundas. Submerge, deixa poças, cospe veneno e dá o bote.'),
};
