// Conteúdo: cosméticos da loja. Só aparência: nada aqui muda a run. Desenho em js/arte/cosmeticos.js.
// tipo: 'rastro' (marca deixada pelo dash) | 'aura' (chão sob o caçador). Um de cada pode ficar equipado: save.equipado[tipo] = id ou ''.
export const COSMETICOS = {
  rastroBrasas: { id: 'rastroBrasas', tipo: 'rastro', nome: 'Rastro de Brasas', desc: 'O dash solta fagulhas que sobem.', cor: '#FF9A4D', preco: 120 },
  rastroPetalas: { id: 'rastroPetalas', tipo: 'rastro', nome: 'Rastro de Pétalas', desc: 'O dash espalha pétalas que giram.', cor: '#FF9CC2', preco: 160 },
  rastroRunas: { id: 'rastroRunas', tipo: 'rastro', nome: 'Rastro de Runas', desc: 'O dash escreve glifos no ar.', cor: '#9B8CFF', preco: 220 },
  auraConstelacao: { id: 'auraConstelacao', tipo: 'aura', nome: 'Constelação', desc: 'Estrelas ligadas por linhas giram aos seus pés.', cor: '#8FE3FF', preco: 180 },
  auraLotus: { id: 'auraLotus', tipo: 'aura', nome: 'Lótus', desc: 'Uma flor se abre sob o caçador.', cor: '#FFC74A', preco: 240 },
  auraEclipse: { id: 'auraEclipse', tipo: 'aura', nome: 'Eclipse', desc: 'Um anel escuro com borda de fogo.', cor: '#FF6B5E', preco: 320 },
};
