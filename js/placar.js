// Placar de dano da run: todo dano causado a inimigos é creditado a uma linha, para a soma fechar 100%.
// Linhas: uma por magia equipada, "passiva" do deus, uma por relíquia e "ambiente" (perigos da área e criaturas).
import { MAGIAS } from './dados/magias.js';
import { RELIQUIAS } from './dados/reliquias.js';
import { PATROCINADORES } from './dados/patrocinadores.js';

const linha = (tipo, id) => ({ tipo, id, dano: 0, abates: 0, maior: 0 });
export function criarPlacar() { return { linhas: new Map(), total: 0 }; }
export function linhaDe(placar, tipo, id) {
  const k = tipo + ':' + id; let l = placar.linhas.get(k); if (!l) { l = linha(tipo, id); placar.linhas.set(k, l); } return l;
}
// origem = {magia} | {passiva:true} | {reliquia:id} | null
export function linhaDaOrigem(j, o) {
  if (o?.magia) return (o.magia.placar ??= linhaDe(j.placar, 'magia', o.magia.id));
  if (o?.passiva) return (j.linhaPassiva ??= linhaDe(j.placar, 'passiva', j.patrono.id));
  if (o?.dom) return linhaDe(j.placar, 'dom', o.dom);
  if (o?.reliquia) return linhaDe(j.placar, 'reliquia', o.reliquia);
  return (j.linhaAmbiente ??= linhaDe(j.placar, 'ambiente', ''));
}
// Tabela pronta para a tela de pausa e de fim: maior para menor; magia equipada aparece mesmo com 0.
const NOME_DOM = { vida: 'Selo Partido', dash: 'Passo Cortante' };
export function tabelaDano(j) {
  const t = j.placar.total, out = [];
  for (const l of j.placar.linhas.values()) {
    if (l.tipo !== 'magia' && !l.dano) continue;
    const d = l.tipo === 'magia' ? MAGIAS[l.id] : l.tipo === 'reliquia' ? RELIQUIAS[l.id] : l.tipo === 'passiva' ? { nome: `Passiva — ${PATROCINADORES[l.id].nome}`, cor: PATROCINADORES[l.id].corClara } : l.tipo === 'dom' ? { nome: NOME_DOM[l.id], cor: '#FFD97A' } : { nome: 'Ambiente', cor: '#9A93C4' };
    const m = l.tipo === 'magia' ? j.magias.find((x) => x.id === l.id) : null;
    out.push({ tipo: l.tipo, id: l.id, nome: d.nome, cor: d.cor, nivel: m?.nivel ?? 0, runas: m ? m.slots.filter(Boolean) : [], dano: l.dano, pct: t > 0 ? l.dano / t * 100 : 0, abates: l.abates, maior: l.maior, mvp: false });
  }
  out.sort((a, b) => b.dano - a.dano); const c = out.find((l) => l.tipo === 'magia'); if (c?.dano > 0) c.mvp = true;
  return out;
}
