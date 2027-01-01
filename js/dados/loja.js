// Conteúdo: melhorias permanentes compradas com essência. efeito(n) = texto do nível n; aplicar(mods, n) muda a run.
const pc = (v) => Math.round(v * 100) + '%';
export const MELHORIAS = {
  vida: { id: 'vida', nome: 'Carne de Torre', desc: 'Vida máxima.', max: 8, preco: 40, efeito: (n) => `+${n * 8} de vida`, aplicar: (m, n) => { m.vidaMax += n * 8; } },
  dash: { id: 'dash', nome: 'Fôlego Curto', desc: 'Recarga do dash.', max: 6, preco: 60, efeito: (n) => `Recarrega ${pc(n * 0.05)} mais rápido`, aplicar: (m, n) => { m.recargaDash *= 1 - n * 0.05; } },
  essencia: { id: 'essencia', nome: 'Mãos de Ouro', desc: 'Ganho de essência.', max: 8, preco: 55, efeito: (n) => `+${pc(n * 0.06)} de essência`, aplicar: (m, n) => { m.essencia *= 1 + n * 0.06; } },
  reroll: { id: 'reroll', nome: 'Segunda Opinião', desc: 'Trocar as opções ao subir de nível.', max: 4, preco: 90, efeito: (n) => `${n} ${n === 1 ? 'troca' : 'trocas'} por run`, aplicar: (m, n) => { m.rerolls = (m.rerolls || 0) + n; } },
};
// Saíram da loja na versão 3 do save: quem comprou recebe tudo de volta (js/save.js). Guardam só o preço, para a conta da devolução.
export const MELHORIAS_RETIRADAS = { velocidade: { nome: 'Passo Leve', max: 6, preco: 50 }, xp: { nome: 'Memória dos Mortos', max: 8, preco: 45 }, sorte: { nome: 'Olhar dos Deuses', max: 5, preco: 70 } };
export const PRECO_RUNA_TEMATICA_ANTIGO = 400;
export const precoNivel = (m, n) => Math.round(m.preco * Math.pow(CRESCIMENTO_PRECO, n) / 5) * 5; // custo para ir do nível n ao n+1
export const CRESCIMENTO_PRECO = 1.45;
