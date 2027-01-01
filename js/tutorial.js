// Dicas contextuais: cada passo aparece quando faz sentido e some para sempre ao ser cumprido.
export const PASSOS = [
  { id: 'mover', texto: 'Arraste o polegar na parte de baixo para mover', quando: () => true, feito: (j) => j.jogador.distancia > 220 },
  { id: 'dash', texto: 'Jogue o polegar rápido para fora: dash', quando: (j) => j.tempo > 4, feito: (j) => j.jogador.cargas < j.jogador.cargasMax },
  { id: 'montagem', texto: 'Runa livre! Toque no ícone de runas, no topo', quando: (j) => j.runas.length > 0, feito: (j) => j.magias.some((m) => m.slots.some(Boolean)) },
  { id: 'escada', texto: 'Andar limpo. Suba a escada no topo da arena', quando: (j) => j.andar.escadaAberta, feito: (j) => j.andar.n > 1 || j.subindo },
];
export class Tutorial {
  constructor(save) { this.save = save; this.texto = ''; this.passo = ''; }
  get completo() { return this.save.tutorial.length >= PASSOS.length; }
  atualizar(j) {
    this.texto = ''; this.passo = ''; if (this.completo) return;
    for (const p of PASSOS) {
      if (this.save.tutorial.includes(p.id)) continue;
      if (p.feito(j)) { this.save.tutorial.push(p.id); continue; }
      if (!this.texto && p.quando(j)) { this.texto = p.texto; this.passo = p.id; }
    }
  }
}
