import test from 'node:test'; import assert from 'node:assert/strict';
import { Jogo } from '../js/jogo.js'; import { savePadrao } from '../js/save.js'; import { criarInimigo } from '../js/inimigos.js'; import { AREAS } from '../js/dados/areas.js';
import { RUNAS } from '../js/dados/runas.js'; import { EVENTOS, TEMPESTADES } from '../js/dados/eventos.js'; import { iniciarEvento, aplicarEvento, TIPOS_EVENTO } from '../js/eventos.js';
const DT = 1 / 60, PARADO = { x: 0, y: 0 };
function montar(tipo, semente = 1, n = 4) { // andar sem ondas comuns, caçador sobre o marcador
  const j = new Jogo({ patronoId: 'anansi', save: savePadrao(), semente }); j.irParaAndar(n); j.telas.length = 0; j.magias.length = 0;
  j.andar.fila.length = 0; j.andar.onda = j.andar.totalOndas; iniciarEvento(j, tipo); j.jogador.x = j.evento.x; j.jogador.y = j.evento.y; return j;
}
const passo = (j) => { j.jogador.vida = Math.max(50, j.jogador.vida); j.jogador.invT = 1; j.atualizar(DT, PARADO); }, avancar = (j, s) => { for (let i = 0; i < s * 60; i++) passo(j); };
test('no máximo um evento por andar, nunca no do chefe, do 3º em diante, e os sete tipos aparecem', () => {
  const j = new Jogo({ patronoId: 'anansi', save: savePadrao(), semente: 5 }), vistos = {}; let com = 0, tot = 0;
  for (let n = 1; n <= 500; n++) { j.irParaAndar(n); const ev = j.evento; assert.ok(ev === null || !Array.isArray(ev)); if (n < 3 || n % 5 === 0) { assert.equal(ev, null, `andar ${n}`); continue; } tot++; if (ev) { com++; vistos[ev.tipo] = 1; assert.ok(ev.nome && ev.frase); assert.ok(Math.hypot(ev.x - 450, ev.y - j.jogador.y) > 400 && Math.abs(ev.x - 450) > 200); } }
  assert.ok(com / tot > 0.45 && com / tot < 0.65, `${com}/${tot}`); assert.deepEqual(Object.keys(vistos).filter((t) => t !== 'mensageiro').sort(), [...TIPOS_EVENTO].sort());
});
test('depois de resolvido, o andar não ganha outro evento', () => { const j = montar('fonte'), ev = j.evento; avancar(j, 1); j.telas.length = 0; avancar(j, 20); assert.equal(j.evento, ev); assert.equal(ev.estado, 'feito'); assert.equal(j.telas.length, 0); });
test('cada área tem um evento típico com nome próprio', () => { for (const a of Object.values(AREAS)) { assert.ok(EVENTOS[a.eventoTipico], a.id); assert.ok(a.eventos[a.eventoTipico]); } });
test('ativação exige permanência e recua ao sair; ignorar não custa nada', () => {
  const j = montar('altar'); avancar(j, 0.5); assert.ok(j.evento.progresso > 0.5 && j.evento.estado === 'espera'); j.jogador.x = 450; avancar(j, 0.5); assert.equal(j.evento.progresso, 0); assert.equal(j.telas.length, 0);
});
test('altar: vida por runa ou essência, sem nunca matar', () => {
  const j = montar('altar'); avancar(j, 1); const { nome, dados } = j.telas[0]; assert.equal(nome, 'evento'); assert.equal(dados.ops.length, 3); const [a, b, r] = dados.ops, v = j.jogador.vida, e = j.essencia, q = j.runas.length;
  assert.equal(aplicarEvento(j, r), 'fecha'); assert.equal(j.jogador.vida, v); aplicarEvento(j, a); assert.equal(j.jogador.vida, v - a.custo); assert.equal(j.runas.length, q + 1); aplicarEvento(j, b); assert.equal(j.essencia, e + b.valor);
  j.jogador.vida = 1; aplicarEvento(j, a); assert.ok(j.jogador.vida >= 1);
});
test('mercador: cobra da essência da run, uma vez por item, e avisa o que falta', () => {
  const j = montar('mercador'); j.essencia = 0; avancar(j, 1); const o = j.telas[0].dados.ops; assert.ok(o.slice(0, 3).every((x) => x.falta)); assert.equal(aplicarEvento(j, o[0], o), 'fica'); assert.equal(j.runas.length, 0);
  j.essencia = o[0].preco + 1; assert.equal(aplicarEvento(j, o[0], o), 'fica'); assert.equal(j.runas.length, 1); assert.equal(j.essencia, 1); assert.ok(o[0].vendido && o[1].falta); j.essencia = 999; aplicarEvento(j, o[0], o); assert.equal(j.essencia, 999); assert.equal(aplicarEvento(j, o[3], o), 'fecha');
});
test('fonte: cura agora ou guardada, que age sozinha abaixo de 30%', () => {
  const j = montar('fonte'); avancar(j, 1); const o = j.telas[0].dados.ops; j.jogador.vida = 20; aplicarEvento(j, o[0]); assert.equal(j.jogador.vida, 70); aplicarEvento(j, o[1]); assert.equal(j.curaGuardada, 50);
  j.telas.length = 0; j.atualizar(DT, PARADO); assert.equal(j.jogador.vida, 70); j.jogador.vida = 25; j.atualizar(DT, PARADO); assert.equal(j.curaGuardada, 0); assert.ok(j.jogador.vida >= 75);
});
test('portal e desafio de elite: caem e pagam', () => {
  for (let s = 1; s <= 8; s++) for (const t of ['portal', 'desafio']) {
    const j = montar(t, s); if (j.evento.modo === 'sobreviver') continue; avancar(j, 1); assert.equal(j.evento.estado, 'ativo'); const r = j.runas.length, e = j.essencia;
    for (let i = 0; i < 300 && j.evento.estado === 'ativo'; i++) { passo(j); j.telas.length = 0; for (let k = 0; k < j.inimigos.n; k++) { const q = j.inimigos.itens[k]; if (q.vivo && q.evento && q.nasce <= 0) j.matar(q); } }
    assert.equal(j.evento.estado, 'feito'); assert.equal(j.runas.length, r + 1); assert.ok(j.essencia > e); assert.ok(j.evento.premio);
  }
});
test('desafio de sobreviver paga aos 20 s', () => { let s = 1, j; do j = montar('desafio', s++); while (j.evento.modo !== 'sobreviver'); avancar(j, 1); assert.ok(j.inimigos.n + j.andar.fila.length > 10); avancar(j, 15); j.telas.length = 0; assert.equal(j.evento.estado, 'ativo'); for (let i = 0; i < 400; i++) { j.telas.length = 0; passo(j); } assert.equal(j.evento.estado, 'feito'); });
test('tempestade: avisa antes, age por um tempo e devolve tudo, inclusive trocando de andar', () => {
  for (let s = 1; s <= 6; s++) {
    const j = montar('tempestade', s), antes = { ...j.mods }; assert.equal(j.evento.estado, 'aviso'); avancar(j, 2); assert.deepEqual({ ...j.mods }, antes); avancar(j, 2.5); assert.equal(j.evento.estado, 'ativo'); assert.notDeepEqual({ ...j.mods }, antes); assert.equal(j.evento.frase, TEMPESTADES[j.evento.modo].desc);
    if (s % 2) { for (let i = 0; i < 36 * 60; i++) { j.telas.length = 0; passo(j); } assert.equal(j.evento.estado, 'feito'); } else j.irParaAndar(6); for (const k in antes) assert.ok(Math.abs(j.mods[k] - antes[k]) < 1e-9, k);
  }
});
test('chuva de essência: gemas caem na tela e somem se ninguém pega', () => {
  const j = montar('chuva'); criarInimigo(j, 'perseguidor', 450, 300).nasce = 99; j.jogador.y = 1200; avancar(j, 8); const n = j.gemas.itens.slice(0, j.gemas.n).filter((g) => g.expira > 0).length; assert.ok(n >= 3, String(n)); avancar(j, 18); assert.equal(j.evento.estado, 'feito'); assert.equal(j.gemas.itens.slice(0, j.gemas.n).filter((g) => g.vivo && g.expira > 0).length, 0);
});
const criatura = (j) => j.inimigos.itens.slice(0, j.inimigos.n).find((e) => e.vivo && e.raro);
test('Mensageiro: no máximo um por run, nunca com chefe, e aparece em parte das runs', () => {
  let runs = 0; for (let s = 1; s <= 120; s++) { const j = new Jogo({ patronoId: 'anansi', save: savePadrao(), semente: s }); let v = 0; for (let n = 1; n <= 40; n++) { j.irParaAndar(n); if (j.evento?.tipo === 'mensageiro') { v++; assert.ok(n >= 3 && n % 5); } if (n === 13) runs += v; } assert.ok(v <= 1); } assert.ok(runs > 25 && runs < 75, String(runs));
});
test('Mensageiro: anunciado ao surgir, não fere, solta essência a cada golpe e dá runa rara', () => {
  const j = montar('mensageiro'), avisos = [], sons = []; j.avisar = (e, d) => avisos.push([e, d?.estado]); j.som = (n) => sons.push(n); avancar(j, 3); assert.ok(!criatura(j)); avancar(j, 2.2); const e = criatura(j); assert.ok(e); assert.ok(sons.includes('mensageiro') && avisos.some((a) => a[0] === 'evento' && a[1] === 'ativo'));
  const o = { passiva: true }; for (let i = 0; i < 6; i++) { const g = j.gemas.n, es = j.essencia; j.ferir(e, e.vidaMax / 20, o); avancar(j, 0.2); assert.ok(j.gemas.n > g || j.essencia > es, 'golpe solta essência'); }
  j.jogador.invT = 0; j.jogador.x = e.x; j.jogador.y = e.y; const v = j.jogador.vida; j.atualizar(DT, PARADO); assert.equal(j.jogador.vida, v);
  assert.ok(j.aplicar(e, 'encanto', 5, { origem: o }) && !(e.encanto > 0), 'não vira aliado'); const r = j.runas.length; j.ferir(e, 1e9, o); avancar(j, 0.1); assert.equal(j.evento.estado, 'feito'); assert.equal(j.runas.length, r + 1); assert.equal(RUNAS[j.runas.at(-1)].raridade, 'rara'); assert.ok(j.evento.premio);
});
test('Mensageiro: foge sempre pela tela, escapa no prazo sem prêmio e não segura a escada', () => {
  for (let s = 1; s <= 6; s++) { const j = montar('mensageiro', s); avancar(j, 5); const e = criatura(j), id = e.id; assert.ok(j.andar.escadaAberta); let anda = 0, fora = 0, n = 0; while (criatura(j) && n < 1200) { const x = e.x, y = e.y; passo(j); n++; anda += Math.hypot(e.x - x, e.y - y); if (e.fora) fora++; } assert.equal(e.id, id); assert.ok(n > 13 * 60 && n < 17 * 60, String(n)); assert.ok(anda > 900, String(anda)); assert.ok(fora < n * 0.1); avancar(j, 0.1); assert.ok(j.evento.fugiu && !j.evento.premio); assert.equal(j.runas.length, 0); }
});
