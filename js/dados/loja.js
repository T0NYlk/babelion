// Conteúdo: melhorias permanentes compradas com essência. efeito(n) = texto do nível n; aplicar(mods, n) muda a run.
// Os primeiros níveis (`comuns`) são números, com preço em curva. Os `especiais`, no fim, mudam como se joga e têm preço próprio.
const pc = (v) => Math.round(v * 100) + '%';
const E = (preco, nome, efeito) => ({ preco, nome, efeito });
const dom = (d) => ({ ...d, max: d.comuns + d.especiais.length });
export const MELHORIAS = {
  vida: dom({
    id: 'vida', nome: 'Carne de Torre', desc: 'Vida máxima e proteção.', comuns: 8, preco: 40, efeito: (n) => `+${Math.min(8, n) * 8} de vida`,
    especiais: [E(900, 'Selo do Degrau', 'Todo andar começa com um escudo que anula um golpe.'), E(1500, 'Selo Partido', 'Quando o escudo quebra, explode e fere quem está perto.')],
    aplicar: (m, n) => { m.vidaMax += Math.min(8, n) * 8; m.escudoAndar = Math.max(0, n - 8); },
  }),
  dash: dom({
    id: 'dash', nome: 'Fôlego Curto', desc: 'Recarga e força do dash.', comuns: 6, preco: 60, efeito: (n) => `Recarrega ${pc(Math.min(6, n) * 0.05)} mais rápido`,
    especiais: [E(800, 'Passo Cortante', 'O dash deixa um rastro que fere quem pisa.'), E(1400, 'Passo Profundo', 'O rastro fica maior, dura o dobro e deixa lento.')],
    aplicar: (m, n) => { m.recargaDash *= 1 - Math.min(6, n) * 0.05; m.rastroDash = Math.max(0, n - 6); },
  }),
  essencia: dom({
    id: 'essencia', nome: 'Mãos de Ouro', desc: 'Ganho de essência.', comuns: 8, preco: 70, efeito: (n) => `+${pc(Math.min(8, n) * 0.06)} de essência`,
    especiais: [E(1600, 'Chamado do Ouro', 'A essência do chão vem sozinha até você.')],
    marco: { nivel: 3, chefes: 5 }, // do 4º nível em diante só depois de 5 chefes: ela encurta a própria loja
    aplicar: (m, n) => { m.essencia *= 1 + Math.min(8, n) * 0.06; m.imaEssencia = n > 8; },
  }),
  reroll: dom({
    id: 'reroll', nome: 'Segunda Opinião', desc: 'Trocar e ampliar as opções ao subir de nível.', comuns: 4, preco: 90, efeito: (n) => { const k = Math.min(4, n); return `${k} ${k === 1 ? 'troca' : 'trocas'} por run`; },
    especiais: [E(1200, 'Quarta Via', 'Subir de nível oferece quatro opções.'), E(1700, 'Olho Clínico', 'Uma das opções é sempre rara ou melhor.')],
    aplicar: (m, n) => { m.rerolls = (m.rerolls || 0) + Math.min(4, n); m.quartaOpcao = n > 4; m.opcaoRara = n > 5; },
  }),
};
// Saíram da loja na versão 3 do save: quem comprou recebe tudo de volta (js/save.js). Guardam só o preço, para a conta da devolução.
export const MELHORIAS_RETIRADAS = { velocidade: { nome: 'Passo Leve', max: 6, preco: 50 }, xp: { nome: 'Memória dos Mortos', max: 8, preco: 45 }, sorte: { nome: 'Olhar dos Deuses', max: 5, preco: 70 } };
export const PRECO_RUNA_TEMATICA_ANTIGO = 400;
export const CRESCIMENTO_PRECO = 1.45;
export const precoNivel = (m, n) => (n >= m.comuns ? m.especiais[n - m.comuns].preco : Math.round(m.preco * Math.pow(CRESCIMENTO_PRECO, n) / 5) * 5); // custo para ir do nível n ao n+1
