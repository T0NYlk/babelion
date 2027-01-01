// Conteúdo: melhorias permanentes compradas com essência. efeito(n) = texto do nível n; aplicar(mods, n) muda a run.
const pc = (v) => Math.round(v * 100) + '%';
export const MELHORIAS = {
  vida: { id: 'vida', nome: 'Carne de Torre', desc: 'Vida máxima.', max: 8, preco: 40, efeito: (n) => `+${n * 8} de vida`, aplicar: (m, n) => { m.vidaMax += n * 8; } },
  velocidade: { id: 'velocidade', nome: 'Passo Leve', desc: 'Velocidade de movimento.', max: 6, preco: 50, efeito: (n) => `+${pc(n * 0.02)} de velocidade`, aplicar: (m, n) => { m.vel *= 1 + n * 0.02; } },
  dash: { id: 'dash', nome: 'Fôlego Curto', desc: 'Recarga do dash.', max: 6, preco: 60, efeito: (n) => `Recarrega ${pc(n * 0.05)} mais rápido`, aplicar: (m, n) => { m.recargaDash *= 1 - n * 0.05; } },
  xp: { id: 'xp', nome: 'Memória dos Mortos', desc: 'Ganho de XP.', max: 8, preco: 45, efeito: (n) => `+${pc(n * 0.04)} de XP`, aplicar: (m, n) => { m.xp *= 1 + n * 0.04; } },
  essencia: { id: 'essencia', nome: 'Mãos de Ouro', desc: 'Ganho de essência.', max: 8, preco: 55, efeito: (n) => `+${pc(n * 0.06)} de essência`, aplicar: (m, n) => { m.essencia *= 1 + n * 0.06; } },
  sorte: { id: 'sorte', nome: 'Olhar dos Deuses', desc: 'Chance de runas raras nas escolhas.', max: 5, preco: 70, efeito: (n) => `+${pc(n * 0.25)} de chance de raras`, aplicar: (m, n) => { m.sorte += n * 0.25; } },
};
export const CRESCIMENTO_PRECO = 1.45;
