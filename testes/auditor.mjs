// Apoio dos testes: confere que todo dano ao caçador teve causa visível (corpo, projétil, onda, brasa acesa ou telegraph que o cobria).
import assert from 'node:assert/strict';
import { Jogo } from '../js/jogo.js';
import { savePadrao } from '../js/save.js';

export const DT = 1 / 60;
export function vazio(semente = 1) { // arena sem ondas, perigos nem magias
  const j = new Jogo({ patronoId: 'anansi', save: savePadrao(), semente });
  j.magias.length = 0; j.andar.fila.length = 0; j.andar.escadaAberta = true; j.jogador.x = 450; j.jogador.y = 700; j.jogador.invT = 0; return j;
}
const vivos = (P) => P.itens.slice(0, P.n).filter((o) => o.vivo);
export function auditar(j) {
  const r = { danos: 0, total: 0, porAviso: 0, antes: [] }, folga = j.jogador.r * 0.6 + 0.5;
  j.avisar = (ev, d) => {
    if (ev !== 'dano') return; r.danos++; r.total += d; const p = j.jogador, perto = (o, rr) => Math.hypot(o.x - p.x, o.y - p.y) <= rr + 6;
    const aviso = r.antes.some((g) => { if (g.dur < 0.45 || g.dur - g.t > 3 * DT) return false; if (g.tipo === 'circulo') return perto(g, g.r); const dx = p.x - g.x, dy = p.y - g.y, c = Math.cos(g.ang), s = Math.sin(g.ang), ao = dx * c + dy * s; return ao >= -6 && ao <= g.comp + 6 && Math.abs(dy * c - dx * s) <= g.larg / 2 + 6; });
    const corpo = vivos(j.inimigos).some((e) => (e.cab === 3 && Math.hypot(e.cabX - p.x, e.cabY - p.y) <= 11 + folga + 6) || (e.alt <= 18 && e.oculto <= 0.5 && e.nasce <= 0 && perto(e, e.r + folga))), proj = j.projInimigos.itens.slice(0, j.projInimigos.n).some((q) => !(q.bomba > 0) && perto(q, q.r + folga));
    const zona = vivos(j.zonas).some((z) => (z.tipo === 'brasaInimiga' && z.a >= 1 && perto(z, z.r)) || (z.tipo === 'onda' && Math.abs(Math.hypot(z.x - p.x, z.y - p.y) - z.r) < z.a));
    if (aviso) r.porAviso++; assert.ok(aviso || corpo || proj || zona, `dano sem causa visível: ${d} de ${j.ultimoDano}`);
  };
  r.passo = (entrada = { x: 0, y: 0 }) => {
    r.antes = r.antes.filter((g) => ++g.idade < 4); for (const g of vivos(j.telegraphs)) r.antes.push({ ...g, idade: 0 }); // o aviso termina até 1 quadro antes do golpe
    j.telas.length = 0; j.jogador.vida = j.jogador.vidaMax; j.atualizar(DT, entrada); if (!Number.isFinite(j.jogador.x + j.jogador.y)) assert.fail('caçador em NaN');
    for (const e of vivos(j.inimigos)) assert.ok(Number.isFinite(e.x + e.y + e.vx + e.vy + e.vida + e.alt + e.oculto + e.r + e.estT) && (e.escudoAng === null || Number.isFinite(e.escudoAng)), `${e.tipo} em NaN`);
  };
  return r;
}
