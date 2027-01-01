// Mensageiro da Torre: evento raro, no máximo um por run. Foge pela arena e solta essência a cada golpe; derrotado, dá uma runa rara.
// Quem cria e premia é js/eventos.js; aqui ficam o passo, a essência e a fuga. Não fere ninguém e não segura a escada.
import { ARENA } from './config.js';
import { limitar } from './util.js';

export const DUR_MENSAGEIRO = 16, SAIDA = 1.3; // segundos no andar; os últimos 1,3 s são a saída pelo portal
const GOTA = 0.12; // junta os golpes desse intervalo numa gema só, para magia de muitos acertos não entupir a tela

// Chamado por j.ferir: todo golpe conta, em proporção à vida que tirou. Assim bater rápido não rende mais do que bater forte.
export function golpeNoMensageiro(j, e, real) { e.x0 += real / e.vidaMax * (40 + 5 * j.andar.n); }

function rumoNovo(j, e) { // dentro da tela e longe do caçador: sempre dá para persegui-lo
  const v = j.vista, p = j.jogador; let melhor = -1;
  for (let i = 0; i < 7; i++) {
    const x = limitar(v.x + v.w * j.rng.entre(0.12, 0.88), ARENA.x0 + 40, ARENA.x1 - 40), y = limitar(v.y + v.h * j.rng.entre(0.2, 0.8), ARENA.y0 + 40, ARENA.y1 - 40);
    const anda = Math.hypot(x - e.x, y - e.y), d = Math.min(260, Math.hypot(x - p.x, y - p.y)) + (anda < 140 ? 0 : 120) + j.rng() * 60; if (d > melhor) { melhor = d; e.fugaX = x; e.fugaY = y; }
  }
  e.estT = j.rng.entre(0.9, 1.6);
}
export function moverMensageiro(j, e, dt) {
  const p = j.jogador; e.x1 += dt; e.y1 -= dt; // x1 = tempo no andar; y1 = espera da próxima gota; x0 = essência por soltar
  if (e.x0 > 0 && e.y1 <= 0) { e.y1 = GOTA; j.soltar(e.x, e.y, 'essencia', e.x0); e.x0 = 0; }
  if (e.estado !== 'some' && e.x1 >= DUR_MENSAGEIRO - SAIDA) { e.estado = 'some'; e.estT = SAIDA; j.efeito('nivel', e.x, e.y, 70, SAIDA, '#FFD76B'); j.som('telegraph'); }
  if (e.estado === 'some') { e.vx = e.vy = 0; if (e.x1 >= DUR_MENSAGEIRO) { e.vivo = false; j.explodirParticulas(e.x, e.y, '#FFD76B', 14); } return; }
  const perto = Math.hypot(e.x - p.x, e.y - p.y) < 130; e.estT -= dt * (perto ? 2.2 : 1);
  const dx = e.fugaX - e.x, dy = e.fugaY - e.y, d = Math.hypot(dx, dy); if (d < 24 || e.estT <= 0) rumoNovo(j, e);
  const v = e.vel * (perto ? 1.3 : 1), k = Math.min(1, dt * 7); e.vx += ((d ? dx / d : 0) * v - e.vx) * k; e.vy += ((d ? dy / d : 0) * v - e.vy) * k; if (d) e.ang = Math.atan2(dy, dx);
}
