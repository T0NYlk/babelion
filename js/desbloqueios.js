// Flags de acesso a conteúdo, separadas do save: o save guarda o que o jogador CONQUISTOU, aqui fica o que a versão do jogo ABRE.
// Nenhuma cobrança existe hoje e tudo está aberto. Se um dia algo for restrito, muda-se só este arquivo.
export const CHAVE_DESBLOQUEIOS = 'babelion-desbloqueios-v1';
const PADRAO = { deuses: '*', areas: '*', cosmeticos: '*' }; // '*' = tudo; ou lista de ids abertos
let extras = null; // ids abertos neste aparelho: { deuses: ['loki'] }
export function definirDesbloqueios(o) { extras = o && typeof o === 'object' ? o : null; }
export function carregarDesbloqueios(loja) { try { definirDesbloqueios(JSON.parse(loja?.getItem(CHAVE_DESBLOQUEIOS) ?? 'null')); } catch { extras = null; } }
export const aberto = (grupo, id, flags = PADRAO) => flags[grupo] === '*' || !!flags[grupo]?.includes(id) || !!(Array.isArray(extras?.[grupo]) && extras[grupo].includes(id));
