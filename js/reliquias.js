// Relíquias da run: cada uma muda uma regra por ganchos. iniciar | aoDash | aoReceberDano | aoMatar | aoXp | aoGolpeFatal | multDano | inicioAndar
import { RELIQUIAS } from './dados/reliquias.js';

const perto = [];
const ORIGEM_BRASA = { magia: null, brasa: true, reliquia: 'brasaViva' }, ORIGEM_FIO = { magia: null, reliquia: 'fioSolto' }, LENTO_GRAO = { f: 0.4, origem: { magia: null, reliquia: 'graoParado' } };
const EFEITOS = {
  fioSolto: { aoDash(j) { const p = j.jogador; j.zona('teia', p.x, p.y, 74, 3.5, '#C9A6FF', { dano: 5 * j.escalaNivel(), tique: 0.5, origem: ORIGEM_FIO }); } },
  seivaRubra: { aoXp(j, v) { const p = j.jogador; p.vida = Math.min(p.vidaMax, p.vida + 0.22 * Math.min(4, v)); } },
  chaveTorta: { inicioAndar(j) { const a = j.andar; if (a.plano.chefe || a.totalOndas < 3) return; const o = a.plano.ondas.splice(a.onda, 1)[0]; a.totalOndas--; for (const i of o.itens) { a.futuros -= i.qtd; a.restantes -= i.qtd; } } },
  mascaraRachada: { aoGolpeFatal(j) { if (j.mascaraUsada) return false; j.mascaraUsada = true; const p = j.jogador; p.vida = p.vidaMax * 0.3; p.invT = 2; j.efeito('nova', p.x, p.y, 220, 0.6, '#F5EFE0'); for (const e of j.inimigosEm(p.x, p.y, 200, perto)) j.empurrar(e, e.x - p.x, e.y - p.y, 420); j.som('escudo'); return true; } },
  penaViva: { iniciar(j) { j.jogador.cargasMax++; j.jogador.cargas++; } },
  moedaPartida: { iniciar(j) { j.mods.essencia *= 1.4; } },
  graoParado: { aoReceberDano(j) { const p = j.jogador; j.efeito('nova', p.x, p.y, 210, 0.45, '#A9C4FF'); for (const e of j.inimigosEm(p.x, p.y, 210, perto)) j.aplicar(e, 'lento', 2.5, LENTO_GRAO); } },
  brasaViva: { aoMatar(j, e, o) { if (o?.brasa || j.rng() > 0.15) return; j.brasas.push(e.x, e.y); } },
  olhoVitral: { iniciar(j) { j.mods.sorte += 1; } },
  sandaliaLeve: { aoDash(j) { j.sandaliaT = 1.5; }, multDano: (j) => (j.sandaliaT > 0 ? 1.3 : 1) },
};


export function ganharReliquia(j, id) {
  if (!RELIQUIAS[id] || j.reliquias.includes(id)) return false;
  j.reliquias.push(id); EFEITOS[id].iniciar?.(j); j.avisar('visto', id); j.avisar('reliquia', id); j.som('feito'); return true;
}
export function sortearReliquia(j) { const l = Object.keys(RELIQUIAS).filter((id) => !j.reliquias.includes(id)); return l.length ? j.rng.item(l) : null; }
export function ganchoReliquias(j, nome, a, b) { for (let i = 0; i < j.reliquias.length; i++) EFEITOS[j.reliquias[i]][nome]?.(j, a, b); }
export function reliquiaSalva(j) { for (const id of j.reliquias) if (EFEITOS[id].aoGolpeFatal?.(j)) return true; return false; }
export function multReliquias(j) { let m = 1; for (let i = 0; i < j.reliquias.length; i++) { const f = EFEITOS[j.reliquias[i]].multDano; if (f) m *= f(j); } return m; }
// Brasas explodem um quadro depois da morte, sem recursão.
export function atualizarReliquias(j, dt) {
  if (j.sandaliaT > 0) j.sandaliaT -= dt;
  const n = j.brasas.length; if (!n) return;
  for (let i = 0; i < n; i += 2) { const x = j.brasas[i], y = j.brasas[i + 1]; j.efeito('explosao', x, y, 62, 0.32, '#FF9E6B'); for (const e of j.inimigosEm(x, y, 62, perto)) j.ferir(e, 16 * j.escalaNivel(), ORIGEM_BRASA); }
  j.brasas.splice(0, n);
}
