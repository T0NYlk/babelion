// Flags de acesso a conteúdo, separadas do save: o save guarda o que o jogador CONQUISTOU, aqui fica o que a versão do jogo ABRE.
// Nenhuma cobrança existe hoje e tudo está aberto. Se um dia algo for restrito, muda-se só este arquivo.
export const CHAVE_DESBLOQUEIOS = 'babelion-desbloqueios-v1';
export const MODO_TESTE = true; // true = todos os deuses abertos. Na versão de lançamento vira false e passa a valer CONDICAO_DEUS
const PADRAO = { deuses: MODO_TESTE ? '*' : ['anansi', 'amaterasu', 'quetzalcoatl'], areas: '*', cosmeticos: '*' }; // '*' = tudo; ou lista de ids abertos
let extras = null; // ids abertos neste aparelho: { deuses: ['loki'] }
export function definirDesbloqueios(o) { extras = o && typeof o === 'object' ? o : null; }
export function carregarDesbloqueios(loja) { try { definirDesbloqueios(JSON.parse(loja?.getItem(CHAVE_DESBLOQUEIOS) ?? 'null')); } catch { extras = null; } }
export const aberto = (grupo, id, flags = PADRAO) => flags[grupo] === '*' || !!flags[grupo]?.includes(id) || !!(Array.isArray(extras?.[grupo]) && extras[grupo].includes(id));
// Feito + essência que abrem cada deus quando MODO_TESTE for false. Estrutura pronta, sem uso hoje.
const C = (texto, alvo, preco, medir) => ({ texto, alvo, preco, medir }), chefes = (s) => s.estat.chefes, recorde = (s) => s.recordeAndar, runs = (s) => s.estat.runs, abates = (s) => s.estat.abates;
export const CONDICAO_DEUS = {
  loki: C('Jogue 3 runs', 3, 300, runs), iansa: C('Alcance o andar 8', 8, 400, recorde), cronos: C('Derrote 2 chefes', 2, 500, chefes),
  bastet: C('Derrote 1.500 inimigos', 1500, 600, abates), shiva: C('Alcance o andar 12', 12, 700, recorde), eris: C('Derrote 5 chefes', 5, 800, chefes),
  morfeu: C('Jogue 10 runs', 10, 900, runs), hefesto: C('Derrote 4.000 inimigos', 4000, 1000, abates), iara: C('Alcance o andar 20', 20, 1200, recorde),
};
