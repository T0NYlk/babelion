// Conteúdo: inimigos e chefes. Comportamento em js/inimigos.js e js/chefes.js; desenho em js/arte/inimigos.js.
export const INIMIGOS = {
  perseguidor: { id: 'perseguidor', nome: 'Perseguidor', r: 15, vida: 24, vel: 72, dano: 9, xp: 1, massa: 1, desc: 'Sombra faminta. Anda direto até o caçador.' },
  veloz: { id: 'veloz', nome: 'Veloz', r: 11, vida: 13, vel: 142, dano: 7, xp: 1, massa: 0.7, desc: 'Corre em zigue-zague e cai com pouco.' },
  brutamontes: { id: 'brutamontes', nome: 'Brutamontes', r: 27, vida: 130, vel: 44, dano: 20, xp: 5, massa: 4, desc: 'Lento e resistente. Marca uma linha no chão e investe.' },
  atirador: { id: 'atirador', nome: 'Atirador', r: 14, vida: 26, vel: 70, dano: 10, xp: 3, massa: 1, nivelExp: 3, desc: 'Mantém distância, marca uma linha fina e dispara por ela.' },
  explosivo: { id: 'explosivo', nome: 'Explosivo', r: 16, vida: 28, vel: 98, dano: 22, xp: 3, massa: 1, nivelExp: 3, desc: 'Corre até você, para e explode. Derrube-o antes e nada acontece.' },
  curandeiro: { id: 'curandeiro', nome: 'Curandeiro', r: 13, vida: 20, vel: 80, dano: 5, xp: 4, massa: 0.8, nivelExp: 3, desc: 'Foge do caçador e cura as criaturas por perto. Frágil: cace-o primeiro.' },
};
export const ELITE = { escala: 1.45, vida: 4.5, dano: 1.5, xp: 5, essencia: 3, nome: 'Elite', desc: 'Versão maior de qualquer criatura, com aura dourada. Derruba mais essência.' };
export const CHEFES = {
  guardiao: { id: 'guardiao', nome: 'Guardião do Andar', r: 58, vida: 2600, vel: 52, dano: 24, xp: 30, massa: 50, essencia: 40, desc: 'O gigante que tranca a escada a cada cinco andares.' },
  tecela: { id: 'tecela', nome: 'A Tecelã', r: 54, vida: 2600, vel: 60, dano: 22, xp: 30, massa: 50, essencia: 40, nivelExp: 3, desc: 'Prende seus passos em teias e solta enxames de Velozes. O dash rasga a teia.' },
  sino: { id: 'sino', nome: 'O Sino Partido', r: 56, vida: 2600, vel: 46, dano: 22, xp: 30, massa: 50, essencia: 40, nivelExp: 3, desc: 'Cada badalada empurra tudo. Passe pela falha da onda e fuja dos pilares de luz.' },
};
export const ORDEM_CHEFES = ['guardiao', 'tecela', 'sino']; // rodízio por aparição
