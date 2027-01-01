// Câmera e janela visível. Vive na lógica, não no desenho: quem está fora da tela não apanha, não atira e não usa habilidade,
// então a janela precisa valer igual no navegador e nos testes. j.vista = retângulo visível em unidades de mundo.
import { ARENA, VISTA_W, CAMERA_TOPO, CAMERA_FOLGA } from './config.js';
import { limitar } from './util.js';

const ANTECIPA_X = 58, ANTECIPA_Y = 48; // quanto a câmera olha adiante na direção do movimento
const SUAVE_OLHAR = 2.6, SUAVE_SEGUIR = 9; // por segundo; o olhar é lento para uma troca de direção não sacudir a tela
const VEL_CHEIA = 190, MARGEM_MIRA = 12, COLEIRA = 26;

export const criarVista = () => ({ x: 0, y: 0, w: VISTA_W, h: VISTA_W * 844 / 390, olharX: 0, olharY: 0 });
const alvoX = (j, v) => (v.w >= ARENA.w ? (ARENA.w - v.w) / 2 : limitar(j.jogador.x + v.olharX - v.w / 2, 0, ARENA.w - v.w));
const alvoY = (j, v) => limitar(j.jogador.y + v.olharY - v.h * 0.47, -CAMERA_TOPO, Math.max(-CAMERA_TOPO, ARENA.h + CAMERA_FOLGA - v.h));

export function centrarCamera(j) { const v = j.vista; v.olharX = v.olharY = 0; v.x = alvoX(j, v); v.y = alvoY(j, v); marcarVisiveis(j); }
// O aparelho diz o tamanho da janela; só recentra quando ele muda de verdade (girar a tela, por exemplo).
export function definirJanela(j, w, h) { const v = j.vista; if (Math.abs(v.w - w) < 0.5 && Math.abs(v.h - h) < 0.5) return; v.w = w; v.h = h; centrarCamera(j); }
export function atualizarCamera(j, dt) {
  const v = j.vista, p = j.jogador, a = 1 - Math.exp(-SUAVE_OLHAR * dt), k = 1 - Math.exp(-SUAVE_SEGUIR * dt);
  v.olharX += (limitar(p.vx / VEL_CHEIA, -1, 1) * ANTECIPA_X - v.olharX) * a; v.olharY += (limitar(p.vy / VEL_CHEIA, -1, 1) * ANTECIPA_Y - v.olharY) * a;
  v.x += (alvoX(j, v) - v.x) * k; v.y += (alvoY(j, v) - v.y) * k;
}

const dentro = (v, x, y, f) => x > v.x - f && x < v.x + v.w + f && y > v.y - f && y < v.y + v.h + f;
export const pontoNaTela = (j, x, y, folga = 0) => dentro(j.vista, x, y, folga);
export const naTela = (j, e) => dentro(j.vista, e.x, e.y, e.r * 0.4); // boa parte do corpo aparece: pode apanhar e pode atacar
export const naMira = (j, e) => dentro(j.vista, e.x, e.y, -MARGEM_MIRA); // bem dentro: a magia pode escolher como alvo
export function marcarVisiveis(j) { const P = j.inimigos, v = j.vista; for (let i = 0; i < P.n; i++) { const e = P.itens[i]; e.fora = !dentro(v, e.x, e.y, e.r * 0.4); } }
// Coleira: o que é do caçador acompanha a tela quando fica para trás.
export function prenderNaTela(j, o, m = COLEIRA) { const v = j.vista; o.x = limitar(o.x, Math.max(ARENA.x0 - 40, v.x + m), Math.min(ARENA.x1 + 40, v.x + v.w - m)); o.y = limitar(o.y, Math.max(ARENA.y0 - 40, v.y + m), Math.min(ARENA.y1 + 40, v.y + v.h - m)); }
