// Dicas contextuais: cada uma aparece quando faz sentido e some para sempre ao ser cumprida (save.tutorial guarda os ids).
// PASSOS = o básico, durante a ação. DICAS = regras explicadas no lugar em que aparecem; quem as mostra é a interface.
export const PASSOS = [
  { id: 'mover', texto: 'Arraste o polegar na parte de baixo para mover', quando: () => true, feito: (j) => j.jogador.distancia > 220 },
  { id: 'dash', texto: 'Jogue o polegar rápido para fora: dash', quando: (j) => j.tempo > 4, feito: (j) => j.jogador.cargas < j.jogador.cargasMax },
  { id: 'montagem', texto: 'Runa livre! Toque no ícone de runas, no topo', quando: (j) => j.runas.length > 0, feito: (j) => j.magias.some((m) => m.slots.some(Boolean)) },
  { id: 'escada', texto: 'Andar limpo. Suba a escada no topo da arena', quando: (j) => j.andar.escadaAberta, feito: (j) => j.andar.n > 1 || j.subindo },
];
export const DICAS = {
  encaixe: 'Encaixe a runa na magia',
  missao: 'Cumpra enquanto sobe. Cada avanço rende favor; cumprir rende o prêmio.',
  favor: 'Missões e chefes dão favor com este deus. Cada nível abre algo dele para sempre.',
  risco: 'Se você cair, metade da essência em risco se perde. A garantida já é sua.',
};
const RUNS_VETERANO = 3, DUR_RISCO = 7; // acima de 3 runs o básico já foi aprendido; 7 s de ação bastam para ler a dica da essência
export const dicaNova = (save, id) => (id in DICAS && !save.tutorial.includes(id) ? DICAS[id] : '');
export function cumprirDica(save, id) { if (!(id in DICAS) || save.tutorial.includes(id)) return false; save.tutorial.push(id); return true; }

export class Tutorial {
  constructor(save) { this.save = save; this.texto = ''; this.passo = ''; this.riscoEm = -1; if (save.estat.runs > RUNS_VETERANO) for (const p of PASSOS) if (!save.tutorial.includes(p.id)) save.tutorial.push(p.id); }
  get completo() { return PASSOS.every((p) => this.save.tutorial.includes(p.id)); }
  atualizar(j) {
    this.texto = ''; this.passo = ''; const feitos = this.save.tutorial, risco = !feitos.includes('risco'); if (!risco && this.completo) return;
    for (const p of PASSOS) {
      if (feitos.includes(p.id)) continue;
      if (p.feito(j)) { feitos.push(p.id); continue; }
      if (!this.texto && p.quando(j)) { this.texto = p.texto; this.passo = p.id; }
    }
    if (!risco || this.texto || !(j.essencia > 0) || j.chefe || !j.rodando) return; // uma dica por vez, e nunca durante um chefe
    if (this.riscoEm < 0) this.riscoEm = j.tempo;
    if (j.tempo - this.riscoEm >= DUR_RISCO) { cumprirDica(this.save, 'risco'); j.avisar('salvar'); return; }
    this.texto = DICAS.risco; this.passo = 'risco';
  }
}
