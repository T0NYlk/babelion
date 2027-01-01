// Eventos opcionais de andar: altar, baú e desafio. No máximo um por andar, a partir do 3º, nunca com chefe.
// j.evento = null | { tipo, x, y, r, estado:'espera'|'ativo'|'feito', t, progresso:0..1, premio }
import { ARENA } from './config.js';
import { RUNAS } from './dados/runas.js';
import { INIMIGOS } from './dados/inimigos.js';
import { criarInimigo } from './inimigos.js';
import { sortearRuna } from './escolhas.js';
import { curar } from './jogador.js';

const TEMPO_ATIVAR = 0.8, CHANCE = 0.45;
export const TIPOS_EVENTO = ['altar', 'bau', 'desafio'];

// Pactos do altar. Valem pela run, salvo quando o texto diz "neste andar".
export const PACTOS = {
  furia: { nome: 'Sangue por Fúria', desc: '+30% de dano. −20% de vida máxima.', cor: '#FF6B5E', aplicar(j) { j.mods.dano *= 1.3; const p = j.jogador; p.vidaMax = Math.round(p.vidaMax * 0.8); p.vida = Math.min(p.vida, p.vidaMax); } },
  folego: { nome: 'Fôlego Roubado', desc: 'Cura total. Inimigos 15% mais rápidos neste andar.', cor: '#7BE38B', serve: (j) => j.jogador.vida < j.jogador.vidaMax * 0.9, aplicar(j) { curar(j, j.jogador.vidaMax); j.andar.plano.velMult *= 1.15; for (let i = 0; i < j.inimigos.n; i++) j.inimigos.itens[i].vel *= 1.15; } },
  vento: { nome: 'Passo de Vidro', desc: '+15% de velocidade. +15% de dano recebido.', cor: '#5FF0DC', aplicar(j) { j.mods.vel *= 1.15; j.mods.danoRecebido *= 1.15; } },
  vastidao: { nome: 'Mão Aberta', desc: '+25% de área das magias. −10% de velocidade.', cor: '#B79CFF', aplicar(j) { j.mods.area *= 1.25; j.mods.vel *= 0.9; } },
  cobica: { nome: 'Dízimo', desc: '+50% de essência. +15% de dano recebido.', cor: '#E8B84B', aplicar(j) { j.mods.essencia *= 1.5; j.mods.danoRecebido *= 1.15; } },
  sabedoria: { nome: 'Saber Pesado', desc: '+30% de XP. −10% de dano.', cor: '#8FE3FF', aplicar(j) { j.mods.xp *= 1.3; j.mods.dano *= 0.9; } },
};
export const RECUSAR = { tipo: 'recusar', nome: 'Recusar', desc: 'Seguir como está.', cor: '#9A93C4', tag: 'Sem pacto' };

export function gerarAltar(j) {
  const ids = Object.keys(PACTOS).filter((id) => PACTOS[id].serve?.(j) ?? true), ops = [];
  while (ops.length < 2) { const id = ids.splice(Math.floor(j.rng() * ids.length), 1)[0], p = PACTOS[id]; ops.push({ tipo: 'bencao', id, nome: p.nome, desc: p.desc, cor: p.cor, tag: 'Pacto' }); }
  return [...ops, RECUSAR];
}
export function aplicarAltar(j, op) { if (op?.tipo === 'bencao') PACTOS[op.id]?.aplicar(j); }

// `tipo` força um evento (depuração e testes).
export function iniciarEvento(j, tipo = null) {
  j.evento = null; const a = j.andar;
  if (!tipo) { if (a.n < 3 || a.plano.chefe || j.rng() >= CHANCE) return; tipo = j.rng.item(TIPOS_EVENTO); }
  // Nas laterais da metade de cima: longe da chegada, da escada e do meio, onde se luta.
  const x = j.rng() < 0.5 ? ARENA.x0 + 95 : ARENA.x1 - 95;
  j.evento = { tipo, x, y: j.rng.entre(400, 760), r: 44, estado: 'espera', t: 0, progresso: 0, premio: '' };
}

const daArea = (j, ...papeis) => { for (const p of papeis) { const id = j.andar.area.inimigos.find((i) => INIMIGOS[i].papel === p); if (id) return id; } return 'perseguidor'; };
function ativar(j, ev) {
  if (ev.tipo === 'altar') { ev.estado = 'feito'; j.pedirTela('altar', { ops: gerarAltar(j) }); }
  else if (ev.tipo === 'bau') {
    const e = criarInimigo(j, daArea(j, 'pesado', 'medio'), ev.x + (ev.x < ARENA.w / 2 ? 160 : -160), ev.y, { elite: true }); if (!e) return; // arena lotada: tenta de novo
    e.evento = true; e.nasce = 1; e.vida = e.vidaMax *= 0.6; ev.estado = 'ativo';
  } else {
    const n = 20 + Math.min(20, j.andar.n * 2), vel = Math.round(n * 0.35), leve = daArea(j, 'leve');
    for (let i = 0; i < n; i++) j.andar.fila.push({ tipo: i < vel ? 'veloz' : i < vel + 3 ? leve : 'perseguidor', elite: i === 0, evento: true }); // o fim da fila surge primeiro
    ev.estado = 'ativo';
  }
  j.som('feito'); j.avisar('evento', ev);
}

function premiar(j, ev) {
  const dobro = ev.tipo === 'desafio', runa = dobro || j.rng() < 0.65 ? sortearRuna(j) : null, n = j.andar.n;
  ev.estado = 'feito'; ev.premio = '';
  if (runa) { j.ganharRuna(runa); ev.premio = `Runa ${RUNAS[runa].nome}`; }
  if (dobro || !runa) { const v = dobro ? 30 + 8 * n : 15 + 4 * n; j.ganharEssencia(v); ev.premio += `${runa ? ' e ' : ''}+${v} essência`; }
  if (dobro) curar(j, j.jogador.vidaMax * 0.25);
  j.texto(j.jogador.x, j.jogador.y - 52, ev.premio, '#E8B84B', 1.1); j.efeito('nivel', ev.x, ev.y, 80, 0.6, '#E8B84B'); j.som('feito'); j.avisar('evento', ev);
}

export function atualizarEvento(j, dt) {
  const ev = j.evento; if (!ev || ev.estado === 'feito') return;
  ev.t += dt;
  if (ev.estado === 'espera') {
    const p = j.jogador, dentro = Math.hypot(p.x - ev.x, p.y - ev.y) < ev.r;
    ev.progresso = Math.max(0, Math.min(1, ev.progresso + (dentro ? dt / TEMPO_ATIVAR : -dt * 2)));
    if (ev.progresso >= 1) ativar(j, ev);
    return;
  }
  const F = j.andar.fila, P = j.inimigos;
  for (let i = 0; i < F.length; i++) if (F[i].evento) return;
  for (let i = 0; i < P.n; i++) if (P.itens[i].vivo && P.itens[i].evento) return;
  premiar(j, ev);
}
