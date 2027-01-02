// "Próximo objetivo" da tela inicial: sempre um alvo concreto, perto do que o jogador já fez. Puro sobre o save.
import { PATROCINADORES, ORDEM_PATROCINADORES } from './dados/patrocinadores.js';
import { AREAS, ORDEM_AREAS } from './dados/areas.js';
import { CHEFES } from './dados/chefes.js';
import { proximoFavor, favorMedio, aVenda } from './progresso.js';

// → { tipo:'andar'|'favor'|'chefe'|'loja', texto, detalhe, prog, alvo, deus }. prog/alvo servem para a barra.
export function proximoObjetivo(save) {
  const rec = save.recordeAndar, runs = save.estat.runs, c = save.contagem;
  if (rec < 5) return { tipo: 'andar', texto: 'Alcance o andar 5', detalhe: 'O primeiro chefe espera lá.', prog: rec, alvo: 5, deus: null };
  const ops = [], deus = save.ultimaRun.deus, favor = (id) => {
    const p = PATROCINADORES[id] && proximoFavor(save, id); if (!p) return; const falta = p.meta - p.pontos;
    ops.push({ tipo: 'favor', texto: `Favor ${p.nivel} com ${PATROCINADORES[id].nome}`, detalhe: `Faltam ${falta} ${falta === 1 ? 'ponto' : 'pontos'}: ${p.texto.replace(/^Favor \d: /, '')}.`, prog: p.pontos, alvo: p.meta, deus: id, custo: falta / favorMedio });
  };
  if (deus) favor(deus); // o deus da última run primeiro
  const perto = ORDEM_PATROCINADORES.filter((id) => id !== deus && save.favor[id] > 0).sort((a, b) => falta(save, a) - falta(save, b))[0]; if (perto) favor(perto);
  const m = Math.floor(rec / 5) * 5 + 5; ops.push({ tipo: 'andar', texto: `Alcance o andar ${m}`, detalhe: `Seu recorde é o andar ${rec}.`, prog: rec, alvo: m, deus: null, custo: 1 + (m - rec) * 0.15 });
  const ch = ORDEM_AREAS.find((id) => save.vistos.includes(AREAS[id].chefe) && !(c[AREAS[id].chefe] > 0)); // já viu, ainda não venceu
  if (ch) ops.push({ tipo: 'chefe', texto: `Derrote ${CHEFES[AREAS[ch].chefe].nome}`, detalhe: `Chefe da Área ${AREAS[ch].cultura}: ${AREAS[ch].nome}.`, prog: 0, alvo: 1, deus: null, custo: 1.4 });
  const q = aVenda(save).filter((x) => !x.trava && x.preco > save.essencia)[0]; // a próxima compra que ainda não cabe no bolso
  if (q) ops.push({ tipo: 'loja', texto: `Junte ${q.preco.toLocaleString('pt-BR')} para ${q.nome}`, detalhe: `Faltam ${Math.ceil(q.preco - save.essencia).toLocaleString('pt-BR')} de essência.`, prog: Math.floor(save.essencia), alvo: q.preco, deus: null, custo: 0.9 + (q.preco - save.essencia) / 900 });
  ops.sort((a, b) => a.custo - b.custo); const o = ops[runs % Math.min(2, ops.length)]; delete o.custo; return o; // alterna entre os dois mais próximos
}
const falta = (save, id) => { const p = proximoFavor(save, id); return p ? p.meta - p.pontos : 1e9; };
