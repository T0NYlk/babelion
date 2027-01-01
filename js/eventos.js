// Eventos de andar: no máximo um, do 3º andar em diante, nunca com chefe. Conteúdo em js/dados/eventos.js.
// j.evento = null | { tipo, nome, frase, cor, x, y, r, estado:'aviso'|'espera'|'ativo'|'feito', t, progresso:0..1, premio, resta, modo, mod }
// aviso: conta `resta` segundos e começa sozinho (tempestade, chuva). espera: só age se o caçador parar no círculo.
import { ARENA } from './config.js';
import { EVENTOS, TEMPESTADES } from './dados/eventos.js';
import { RUNAS } from './dados/runas.js';
import { INIMIGOS, MENSAGEIRO } from './dados/inimigos.js';
import { criarInimigo, novoInimigo } from './inimigos.js';
import { DUR_MENSAGEIRO } from './mensageiro.js';
import { sortearRuna } from './escolhas.js';
import { curar } from './jogador.js';
import { limitar } from './util.js';

const TEMPO_ATIVAR = 0.8, CHANCE = 0.55, AVISO = 4, DUR_TEMPESTADE = 35, DUR_CHUVA = 12, GEMA_DURA = 7, TEMPO_DESAFIO = 20;
export const TIPOS_EVENTO = Object.keys(EVENTOS).filter((t) => !EVENTOS[t].raro); // sorteio comum; o raro tem chance própria
const CHANCE_MENSAGEIRO = 0.06; // por andar sem chefe, até aparecer: perto de metade das runs de 12 a 15 andares
export const RECUSAR = { tipo: 'recusar', nome: 'Recusar', desc: 'Seguir como está.', cor: '#9A93C4', tag: 'Sem troca' };
const SEGUIR = { tipo: 'recusar', nome: 'Seguir viagem', desc: 'Fecha a banca.', cor: '#9A93C4', tag: 'Sair' };

// --- Cartões das telas de evento. Formato de js/escolhas.js, mais `preco` (essência da run), `custo` (vida), `vendido` e `falta` ---
function opsAltar(j) {
  const v = Math.max(1, Math.floor(j.jogador.vida)), a = Math.min(v - 1, Math.ceil(v * 0.35)), b = Math.min(v - 1, Math.ceil(v * 0.25)), ess = 45 + 10 * j.andar.n, runa = sortearRuna(j, { rara: true }), r = RUNAS[runa];
  return [
    { tipo: 'sacrificioRuna', id: runa, custo: a, nome: r.nome, desc: r.desc, muda: `Custa ${a} de vida`, cor: r.cor, raridade: 'rara', deus: r.tematica ?? null, tag: 'Sangue por runa' },
    { tipo: 'sacrificioEssencia', valor: ess, custo: b, nome: `+${ess} de essência`, desc: 'Entra em risco, como a da run.', muda: `Custa ${b} de vida`, cor: '#E8B84B', raridade: 'comum', deus: null, tag: 'Sangue por essência' },
    RECUSAR,
  ];
}
function opsMercador(j) {
  const k = 1 + j.andar.n * 0.06, p = (v) => Math.round(v * k / 5) * 5, c = sortearRuna(j), rara = sortearRuna(j, { rara: true, excluir: [c] });
  const runa = (id, preco, tag) => ({ tipo: 'comprarRuna', id, preco, nome: RUNAS[id].nome, desc: RUNAS[id].desc, cor: RUNAS[id].cor, raridade: RUNAS[id].raridade, deus: RUNAS[id].tematica ?? null, tag });
  const ops = [runa(c, p(RUNAS[c].raridade === 'rara' ? 60 : 30), 'Runa'), runa(rara, p(60), 'Runa rara'), { tipo: 'comprarCura', preco: p(25), nome: 'Unguento', desc: 'Recupera 40% da vida.', cor: '#7BE38B', raridade: 'comum', deus: null, tag: 'Cura' }, { ...SEGUIR }];
  atualizarPrecos(j, ops); return ops;
}
const atualizarPrecos = (j, ops) => { for (const o of ops) if (o.preco) { o.falta = !o.vendido && j.essencia < o.preco; o.muda = o.vendido ? 'Comprado' : `Custa ${o.preco} de essência da run`; } };
function opsFonte(j) {
  const p = j.jogador, v = Math.round(p.vidaMax * 0.5);
  return [
    { tipo: 'curarFonte', valor: v, nome: 'Beber agora', desc: 'Recupera 50% da vida.', muda: `Vida ${Math.round(p.vida)} → ${Math.min(p.vidaMax, Math.round(p.vida + v))}`, cor: '#7BE38B', raridade: 'comum', deus: null, tag: 'Cura' },
    { tipo: 'guardarFonte', valor: v, nome: 'Encher o cantil', desc: 'Guarda a cura. Ela age sozinha quando a vida cai abaixo de 30%.', muda: j.curaGuardada ? 'Troca a cura que você já guarda' : 'Vale até o fim da run', cor: '#5FF0DC', raridade: 'comum', deus: null, tag: 'Guardar' },
  ];
}
const OPS = { altar: opsAltar, mercador: opsMercador, fonte: opsFonte };
// Aplica o cartão tocado. Devolve 'fecha' (chamar j.concluirTela()) ou 'fica' (mercador: redesenhar com os mesmos dados.ops, já atualizados).
export function aplicarEvento(j, op, ops = null) {
  const p = j.jogador;
  if (op.tipo === 'sacrificioRuna') { p.vida = Math.max(1, p.vida - op.custo); j.ganharRuna(op.id); }
  else if (op.tipo === 'sacrificioEssencia') { p.vida = Math.max(1, p.vida - op.custo); j.essencia += op.valor; }
  else if (op.tipo === 'curarFonte') curar(j, op.valor);
  else if (op.tipo === 'guardarFonte') j.curaGuardada = op.valor;
  else if (op.preco) {
    if (op.vendido || j.essencia < op.preco) return 'fica';
    j.essencia -= op.preco; op.vendido = true; if (op.tipo === 'comprarRuna') j.ganharRuna(op.id); else curar(j, p.vidaMax * 0.4);
    if (ops) atualizarPrecos(j, ops); return 'fica';
  }
  return 'fecha';
}

// --- Sorteio ------------------------------------------------------------------------
// `tipo` força um evento (depuração e testes).
export function iniciarEvento(j, tipo = null) {
  desfazer(j, j.evento); j.evento = null; const a = j.andar, area = a.area;
  if (!tipo) { if (a.n < 3 || a.plano.chefe) return; if (!j.mensageiroVeio && j.rng() < CHANCE_MENSAGEIRO) tipo = 'mensageiro'; else if (j.rng() >= CHANCE) return; }
  if (!tipo) { tipo = j.rng() < 0.35 && area.eventoTipico ? area.eventoTipico : j.rng.item(TIPOS_EVENTO); }
  // Nas laterais da metade de cima: longe da chegada, da escada e do meio, onde se luta.
  if (tipo === 'mensageiro') j.mensageiroVeio = true;
  const d = EVENTOS[tipo], x = j.rng() < 0.5 ? ARENA.x0 + 95 : ARENA.x1 - 95, solto = tipo === 'mensageiro' || tipo === 'tempestade' || tipo === 'chuva';
  const ev = j.evento = { tipo, nome: area.eventos?.[tipo] ?? d.nome, frase: d.frase, cor: d.cor, x, y: j.rng.entre(400, 760), r: 44, estado: solto ? 'aviso' : 'espera', t: 0, progresso: 0, premio: '', resta: solto ? AVISO : 0, modo: '', mod: null, alvo: 0, ref: null, fugiu: false, velI: 1, gotaT: 0 };
  if (tipo === 'tempestade') { ev.modo = j.rng.item(Object.keys(TEMPESTADES)); const t = TEMPESTADES[ev.modo]; if (!area.eventos?.[tipo]) ev.nome = t.nome; ev.frase = t.desc; }
  if (tipo === 'desafio') { ev.modo = j.rng() < 0.5 ? 'sobreviver' : 'elite'; ev.frase = ev.modo === 'elite' ? 'Derrube a elite e ganhe uma runa.' : `Sobreviva ${TEMPO_DESAFIO} segundos e ganhe uma runa.`; }
}

const daArea = (j, ...papeis) => { for (const p of papeis) { const id = j.andar.area.inimigos.find((i) => INIMIGOS[i].papel === p); if (id) return id; } return 'perseguidor'; };
function guarda(j, ev, vida) {
  const e = criarInimigo(j, daArea(j, 'pesado', 'medio'), ev.x + (ev.x < ARENA.w / 2 ? 160 : -160), ev.y, { elite: true }); if (!e) return null;
  e.evento = true; e.nasce = 1; e.vida = e.vidaMax *= vida; return e;
}
function ativar(j, ev) {
  if (OPS[ev.tipo]) { ev.estado = 'feito'; j.pedirTela('evento', { tipo: ev.tipo, nome: ev.nome, frase: ev.frase, cor: ev.cor, ops: OPS[ev.tipo](j) }); }
  else if (ev.tipo === 'portal' || ev.modo === 'elite') { if (!guarda(j, ev, ev.tipo === 'portal' ? 0.95 : 0.65)) return; ev.estado = 'ativo'; } // arena lotada: tenta de novo
  else if (ev.tipo === 'desafio') {
    const n = 18 + Math.min(18, j.andar.n * 2), vel = Math.round(n * 0.35), leve = daArea(j, 'leve');
    for (let i = 0; i < n; i++) j.andar.fila.push({ tipo: i < vel ? 'veloz' : i < vel + 3 ? leve : 'perseguidor', elite: i === 0 }); // o fim da fila surge primeiro
    ev.estado = 'ativo'; ev.resta = TEMPO_DESAFIO;
  } else if (ev.tipo === 'mensageiro') { // só agora é anunciado: a surpresa é aparecer
    if (!soltarMensageiro(j, ev)) return; ev.estado = 'ativo'; ev.resta = DUR_MENSAGEIRO; j.som('mensageiro'); j.avisar('evento', ev); return;
  } else { // tempestade e chuva começam depois do aviso
    ev.estado = 'ativo'; ev.resta = ev.tipo === 'chuva' ? DUR_CHUVA : DUR_TEMPESTADE;
    if (ev.tipo === 'tempestade') { const t = ev.mod = TEMPESTADES[ev.modo]; for (const k in t.mods) j.mods[k] *= t.mods[k]; ev.velI = t.velInimigos || 1; velocidade(j, ev.velI); }
  }
  j.som('feito'); j.avisar('evento', ev);
}
function soltarMensageiro(j, ev) { // surge dentro da tela, longe do caçador
  const v = j.vista, p = j.jogador, lado = p.x < v.x + v.w / 2 ? 0.85 : 0.15, e = novoInimigo(j, MENSAGEIRO, limitar(v.x + v.w * lado, ARENA.x0 + 40, ARENA.x1 - 40), limitar(p.y - 230, ARENA.y0 + 60, ARENA.y1 - 60), { vida: j.andar.plano.vidaMult, dano: 0, vel: 1 }, 0.8);
  if (!e) return false; e.raro = true; e.fugaX = e.x; e.fugaY = e.y; ev.alvo = e.id; ev.ref = e; j.efeito('nivel', e.x, e.y, 90, 0.8, ev.cor); return true;
}
function velocidade(j, f) { if (f === 1) return; j.andar.plano.velMult *= f; for (let i = 0; i < j.inimigos.n; i++) j.inimigos.itens[i].vel *= f; }
function desfazer(j, ev) { if (!ev?.mod) return; for (const k in ev.mod.mods) j.mods[k] /= ev.mod.mods[k]; ev.mod = null; }

function premiar(j, ev) {
  const portal = ev.tipo === 'portal' || ev.tipo === 'mensageiro', n = j.andar.n, v = portal ? 30 + 8 * n : 20 + 6 * n, runa = sortearRuna(j, { rara: portal }); ev.estado = 'feito';
  if (runa) { j.ganharRuna(runa); ev.premio = `Runa ${RUNAS[runa].nome} e `; } j.ganharEssencia(v); ev.premio += `+${v} de essência`; if (!portal) curar(j, j.jogador.vidaMax * 0.2);
  j.texto(j.jogador.x, j.jogador.y - 52, ev.premio, '#E8B84B', 1.1); j.efeito('nivel', ev.x, ev.y, 80, 0.6, '#E8B84B'); j.som('feito'); j.avisar('evento', ev);
}
function terminar(j, ev) { if (ev.mod) velocidade(j, 1 / ev.velI); desfazer(j, ev); ev.estado = 'feito'; j.avisar('evento', ev); }

export function atualizarEvento(j, dt) {
  const ev = j.evento; if (!ev || ev.estado === 'feito') return;
  ev.t += dt; const p = j.jogador;
  if (ev.estado === 'aviso') { ev.resta -= dt; if (ev.resta <= 0) ativar(j, ev); return; }
  if (ev.estado === 'espera') {
    const dentro = Math.hypot(p.x - ev.x, p.y - ev.y) < ev.r;
    ev.progresso = Math.max(0, Math.min(1, ev.progresso + (dentro ? dt / TEMPO_ATIVAR : -dt * 2)));
    if (ev.progresso >= 1) ativar(j, ev);
    return;
  }
  if (ev.resta > 0) ev.resta = Math.max(0, ev.resta - dt);
  if (ev.tipo === 'tempestade') { if (ev.resta <= 0) terminar(j, ev); return; }
  if (ev.tipo === 'chuva') {
    if ((ev.gotaT -= dt) <= 0) { // cai dentro da tela, a uma corrida de distância
      ev.gotaT = 0.75; const v = j.vista, x = limitar(v.x + v.w * j.rng.entre(0.1, 0.9), ARENA.x0 + 20, ARENA.x1 - 20), y = limitar(v.y + v.h * j.rng.entre(0.18, 0.82), ARENA.y0 + 20, ARENA.y1 - 20);
      const g = j.soltar(x, y, 'essencia', 2 + Math.floor(j.andar.n / 4)); if (g) g.expira = GEMA_DURA; j.efeito('impacto', x, y, 26, 0.35, ev.cor);
    }
    if (ev.resta <= 0) terminar(j, ev); return;
  }
  if (ev.tipo === 'mensageiro') { // venceu = caiu com a vida zerada; fugiu = sumiu com vida
    const e = ev.ref; if (e.vivo && e.id === ev.alvo) return; ev.ref = null; if (e.id === ev.alvo && e.vida <= 0) premiar(j, ev); else { ev.fugiu = true; terminar(j, ev); } return;
  }
  if (ev.modo === 'sobreviver') { if (ev.resta <= 0) premiar(j, ev); return; }
  const P = j.inimigos; for (let i = 0; i < P.n; i++) if (P.itens[i].vivo && P.itens[i].evento) return;
  premiar(j, ev);
}
