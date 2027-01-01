// As 12 criaturas da rodada 3. Entram em COMPORTAMENTOS (js/inimigos.js), que passa os moldes em `K`; não importe este arquivo direto.
import { ARENA } from './config.js';
import { limitar } from './util.js';
import { folgaToque, soltarProjetil, lancarBomba, marcarCirculo, marcarLinha, golpeLinha, golpeCirculo, mirarTiro, frearCacador, barrarProjeteis, marcarLequeDe, golpeLeque, praga, explodirNoCacador } from './inimigos.js';

const ALC_PISAO = 165, LARG_PISAO = 62, PASSO_PISAO = 0.42, ALC_GRITO = 255, LARG_GRITO = 66, PASSO_GRITO = 0.27;
const RAIO_CAUDA = 88, RAIO_MORDIDA = 62, RAIO_RAIZ = 40, PASSO_RAIZ = 74, TEMPO_RAIZ = 0.17, RAIO_AGUA = 80;
export const RAIO_CANTO = 200, RAIO_CABECA = 11;
const QUEDA_CABECA = 46, VEL_VOLTA = 430, PUXAO_CANTO = 48;

// Empurra o caçador para longe de quem golpeou.
function afastar(j, e, forca) { const p = j.jogador, dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1; p.empX += dx / d * forca; p.empY += dy / d * forca; }

export function criarComportamentos3(K) {
  const { golpista, investidor, ronda, rumar, seguirAlvo, anguloAlvo, distAlvo, semAlvo, sumir, reaparecer, pausar, descansar, chamarVizinhos } = K;
  const pisao = golpista({
    alcance: 150, recarga: [2.2, 3.4], aviso: 0.85, pausa: 1.2, armar: (j, e) => marcarLequeDe(j, e, anguloAlvo(e), 3, PASSO_PISAO, ALC_PISAO, LARG_PISAO, 0.85),
    golpear(j, e) { j.som('explosao'); if (golpeLeque(j, e, 3, PASSO_PISAO, ALC_PISAO, LARG_PISAO, e.dano, '#8FB8FF')) afastar(j, e, 520); },
  });
  const curva = (j, e, dt) => seguirAlvo(j, e, dt, distAlvo(e) < 95 ? 0 : (e.id % 2 ? 0.75 : -0.75)); // chega de lado, em arco
  const serpentear = (j, e, dt) => seguirAlvo(j, e, dt, distAlvo(e) < 90 ? 0 : Math.sin(e.t * 3) * 0.5);
  const cavalo = investidor({ alcance: 320, aviso: 0.6, comp: 320, vel: 560, pausa: 0.7, recarga: [1, 1.4] });
  const longeDaLebre = ronda(220, 310, 0.9), nadar = ronda(160, 225, 1.1), rondaDomovoi = ronda(150, 230, 0.8), rondaRusalka = ronda(130, 180, 0.7);
  const trocarForma = (j, e) => { e.fase2 = !e.fase2; e.r *= e.fase2 ? 1.25 : 0.8; e.estado = 'anda'; e.estT = e.fase2 ? 0.3 : j.rng.entre(2.2, 3.4); j.explodirParticulas(e.x, e.y, '#B8F58A', 9, 110); };
  const virar = (e) => { e.estado = 'vira'; e.estT = 0.5; e.vx = e.vy = 0; };

  return {
    // --- Mesopotâmica ---
    lamassuJovem(j, e, dt) { // asas abertas enquanto anda; fecham para pisar e no cansaço: é a hora de acertar o grupo
      pisao(j, e, dt); const abertas = e.estado === 'anda' && !semAlvo(j, e);
      e.asas += ((abertas ? 1 : 0) - e.asas) * Math.min(1, dt * 7);
      if (!abertas) { e.escudoAng = null; return; }
      const a = anguloAlvo(e); if (e.escudoAng === null) e.escudoAng = a; const d = Math.atan2(Math.sin(a - e.escudoAng), Math.cos(a - e.escudoAng)); e.escudoAng += limitar(d, -1.7 * dt, 1.7 * dt);
      if (e.asas > 0.5) barrarProjeteis(j, e, e.r * 2.1);
    },
    mushussu: golpista({
      alcance: 105, recarga: [2, 3.2], aviso: 0.5, pausa: 0.6, andar: curva, armar: (j, e) => marcarLinha(j, e, anguloAlvo(e), 130, 30, 0.5),
      golpear: (j, e) => { golpeLinha(j, e, e.ang, 130, 30, e.dano, '#E8C25A'); j.som('investida'); },
    }),
    sacerdoteNergal: golpista({
      alcance: 400, recarga: [4.2, 5.8], aviso: 1, pausa: 0.5, andar: ronda(235, 320, 0.6),
      armar(j, e) { e.x1 = limitar(e.alvoX, ARENA.x0 + 10, ARENA.x1 - 10); e.y1 = limitar(e.alvoY, ARENA.y0 + 10, ARENA.y1 - 10); e.ang = anguloAlvo(e); return marcarCirculo(j, e, e.x1, e.y1, 50, 1); },
      golpear(j, e) { golpeCirculo(j, e, e.x1, e.y1, 50, e.dano, '#A8D84F'); if (!j.fim) praga(j, e.x1, e.y1, 50, e.elite ? 6 : 4.5, e.dano * 0.4); },
    }),
    // --- Celta ---
    banshee: golpista({
      alcance: 235, recarga: [3, 4.4], aviso: 0.8, pausa: 0.7, andar: ronda(165, 225, 0.7), armar: (j, e) => marcarLequeDe(j, e, anguloAlvo(e), 3, PASSO_GRITO, ALC_GRITO, LARG_GRITO, 0.8),
      golpear(j, e) { j.som('investida'); if (golpeLeque(j, e, 3, PASSO_GRITO, ALC_GRITO, LARG_GRITO, e.dano, '#C9F5D8')) { afastar(j, e, 420); frearCacador(j, 1.4); } },
    }),
    dullahanMenor(j, e, dt) { // a cabeça voa em arco, espera um instante no chão e volta rente a ele, pela linha marcada
      e.estT -= dt;
      if (e.estado === 'anda') {
        seguirAlvo(j, e, dt); if (e.estT > 0 || semAlvo(j, e) || distAlvo(e) > 290) return;
        e.x1 = limitar(e.alvoX, ARENA.x0 + 10, ARENA.x1 - 10); e.y1 = limitar(e.alvoY, ARENA.y0 + 10, ARENA.y1 - 10); if (!marcarCirculo(j, e, e.x1, e.y1, QUEDA_CABECA, 0.9)) { e.estT = 0.6; return; }
        e.estado = 'lanca'; e.estT = 0.9; e.cab = 1; e.cabX = e.x; e.cabY = e.y; e.cabAlt = 20; e.ang = anguloAlvo(e); e.vx = e.vy = 0; e.olhar = e.x1 > e.x ? 1 : -1; j.som('telegraph');
      } else if (e.estado === 'lanca') {
        const k = limitar(1 - e.estT / 0.9, 0, 1); e.cabX = e.x + (e.x1 - e.x) * k; e.cabY = e.y + (e.y1 - e.y) * k; e.cabAlt = 20 * (1 - k) + Math.sin(k * Math.PI) * 110; if (e.estT > 0) return;
        e.cabAlt = 0; golpeCirculo(j, e, e.x1, e.y1, QUEDA_CABECA, e.dano, '#B8F58A'); if (j.fim) return;
        const a = Math.atan2(e.y - e.y1, e.x - e.x1), q = 2 * (RAIO_CABECA + folgaToque(j)), d = Math.hypot(e.x - e.x1, e.y - e.y1); e.cab = 2; e.estado = 'volta';
        if (d > 1 && j.telegraph('linha', e.x1, e.y1, 0.55, { ang: a, comp: d, larg: q, dono: e.id })) e.estT = 0.55; else { e.cab = 0; pausar(e, 0.8); } // sem aviso livre, só reaparece na mão
      } else if (e.estado === 'volta') {
        if (e.estT > 0) return; e.cab = 3; const dx = e.x - e.cabX, dy = e.y - e.cabY, d = Math.hypot(dx, dy), v = VEL_VOLTA * dt;
        if (d <= v + e.r * 0.5) { e.cab = 0; pausar(e, 0.8); return; }
        e.cabX += dx / d * v; e.cabY += dy / d * v; if (j.rng() < 0.5) j.particula(e.cabX, e.cabY, 0, -30, 0.35, '#B8F58A', 4); explodirNoCacador(j, e.cabX, e.cabY, RAIO_CABECA, e.dano * 0.7, e.def.nome);
      } else descansar(j, e, 2.6, 4);
    },
    puca(j, e, dt) { // lebre que foge, cavalo que investe uma vez e desvira
      if (e.estado === 'vira') { e.estT -= dt; if (e.estT <= 0) trocarForma(j, e); return; }
      if (e.fase2) { const antes = e.estado; cavalo(j, e, dt); if (antes === 'pausa' && e.estado === 'anda') virar(e); return; }
      e.estT -= dt; if (e.estado !== 'anda') { e.estado = 'anda'; e.estT = 1; }
      longeDaLebre(j, e, dt); if (e.estT <= 0 && !semAlvo(j, e)) virar(e);
    },
    // --- Polinésia ---
    moo: golpista({
      alcance: 92, recarga: [1.5, 2.4], aviso: 0.8, pausa: 0.9, andar: serpentear, armar: (j, e) => { e.ang = anguloAlvo(e); return marcarCirculo(j, e, e.x, e.y, RAIO_CAUDA, 0.8); },
      golpear(j, e) { if (golpeCirculo(j, e, e.x, e.y, RAIO_CAUDA, e.dano, '#4FD8C0')) afastar(j, e, 380); },
    }),
    menehune: golpista({ // um do bando ergue a pedra e os outros acompanham; cada pedra cai num canto
      alcance: 290, recarga: [2.6, 4], aviso: 0.45, pausa: 0.5, andar: ronda(135, 215, 0.8), armar(j, e) { chamarVizinhos(j, e, 130); e.ang = anguloAlvo(e); return true; },
      golpear(j, e) { const k = e.id % 3, a = e.id * 2.4, d = k * 22; lancarBomba(j, e, e.alvoX + Math.cos(a) * d, e.alvoY + Math.sin(a) * d, 38, 1, e.dano, '#B9A68E'); },
    }),
    tubaraoEspirito(j, e, dt) { // submerso não fere; a mordida sobe no lugar marcado
      e.estT -= dt;
      if (e.estado === 'anda') {
        e.ocuV = semAlvo(j, e) ? 0 : 1; nadar(j, e, dt); if (j.rng() < dt * 12) j.particula(e.x, e.y, -e.vx * 0.3, -e.vy * 0.3, 0.45, '#8FE8FF', 4);
        if (e.estT > 0 || semAlvo(j, e) || distAlvo(e) > 330) return;
        e.x0 = e.x; e.y0 = e.y; e.x1 = limitar(e.alvoX, ARENA.x0 + e.r, ARENA.x1 - e.r); e.y1 = limitar(e.alvoY, ARENA.y0 + e.r, ARENA.y1 - e.r);
        if (!marcarCirculo(j, e, e.x1, e.y1, RAIO_MORDIDA, 0.85)) { e.estT = 0.6; return; }
        e.estado = 'carga'; e.estT = 0.85; e.ang = anguloAlvo(e); e.vx = e.vy = 0; e.olhar = e.x1 > e.x ? 1 : -1; j.som('telegraph');
      } else if (e.estado === 'carga') {
        const k = limitar(1 - e.estT / 0.85, 0, 1); e.x = e.x0 + (e.x1 - e.x0) * k; e.y = e.y0 + (e.y1 - e.y0) * k; if (e.estT > 0) return;
        e.ocuV = e.oculto = 0; e.contatoT = 0.5; golpeCirculo(j, e, e.x, e.y, RAIO_MORDIDA, e.dano, '#8FE8FF'); pausar(e, 1.3);
      } else descansar(j, e, 2.2, 3.4);
    },
    // --- Eslava ---
    domovoi(j, e, dt) {
      e.estT -= dt;
      if (e.estado === 'anda') { rondaDomovoi(j, e, dt); if (e.estT <= 0 && !semAlvo(j, e) && distAlvo(e) < 400) sumir(j, e, 0.4); }
      else if (e.estado === 'some') {
        if (e.estT > 0) return; reaparecer(j, e, 150, 220); e.ang = anguloAlvo(e); e.olhar = Math.cos(e.ang) < 0 ? -1 : 1; e.repete = 0;
        for (let i = 0; i < (e.elite ? 3 : 1); i++) if (mirarTiro(j, e, e.ang + PRATOS[i], 360, 0.6)) e.repete |= 1 << i; e.estado = 'carga'; e.estT = 0.6; j.som('telegraph');
      } else if (e.estado === 'carga') {
        if (e.estT > 0) return; for (let i = 0; i < 3; i++) if (e.repete & (1 << i)) { const a = e.ang + PRATOS[i]; soltarProjetil(j, e, e.x, e.y, Math.cos(a) * 300, Math.sin(a) * 300, e.dano, 7, 360 / 300, '#F0E6D0'); } j.som('disparo'); pausar(e, 0.5);
      } else descansar(j, e, 2.2, 3.4);
    },
    leshyJovem(j, e, dt) { // fila de raízes: brotam uma a uma, do pé dele para fora
      e.estT -= dt;
      if (e.estado === 'anda') {
        seguirAlvo(j, e, dt); if (e.estT > 0 || semAlvo(j, e) || distAlvo(e) > 300) return;
        const n = e.elite ? 5 : 4, a = e.ang = anguloAlvo(e); e.repete = 0; e.estN = 0;
        for (let i = 0; i < n; i++) { const x = e.x + Math.cos(a) * raizEm(e, i), y = e.y + Math.sin(a) * raizEm(e, i); if (x < ARENA.x0 || x > ARENA.x1 || y < ARENA.y0 || y > ARENA.y1) break; if (marcarCirculo(j, e, x, y, RAIO_RAIZ, 0.8 + i * TEMPO_RAIZ)) e.repete |= 1 << i; }
        if (!e.repete) { e.estT = 0.6; return; } e.estado = 'carga'; e.estT = 0.8; e.vx = e.vy = 0; e.olhar = Math.cos(a) < 0 ? -1 : 1; j.som('telegraph');
      } else if (e.estado === 'carga') {
        if (e.estT > 0) return; const i = e.estN++, d = raizEm(e, i), x = e.x + Math.cos(e.ang) * d, y = e.y + Math.sin(e.ang) * d;
        if (e.repete & (1 << i)) { golpeCirculo(j, e, x, y, RAIO_RAIZ, e.dano, '#A9C77B'); for (let k = 0; k < 4; k++) j.particula(x + j.rng.entre(-22, 22), y + 8, 0, -110, 0.45, '#7A5A3A', 6, 260); if (j.fim) return; }
        if (e.repete >> e.estN) e.estT += TEMPO_RAIZ; else pausar(e, 1.1);
      } else descansar(j, e, 2.6, 3.8);
    },
    rusalka(j, e, dt) { // qualquer golpe quebra o canto; completo, termina num golpe d'água avisado
      e.estT -= dt;
      if (e.estado === 'anda') { rondaRusalka(j, e, dt); if (e.estT <= 0 && !semAlvo(j, e) && distAlvo(e) < RAIO_CANTO - 15) { e.estado = 'canta'; e.estT = 2.6; e.repete = 0; e.vx = e.vy = 0; } }
      else if (e.estado === 'canta') {
        if (e.semDano === 0 && e.estT < 2.35) { j.efeito('impacto', e.x, e.y - e.r, 18, 0.25, '#DFF6FF'); pausar(e, 1.4); return; } // o primeiro instante não quebra: dá tempo de ver o canto
        if ((e.repete -= dt) <= 0) { e.repete = 0.5; j.efeito('cura', e.x, e.y, RAIO_CANTO, 0.5, '#7FD0FF'); }
        const a = j.andar, dx = e.x - e.alvoX, dy = e.y - e.alvoY, d = Math.hypot(dx, dy), v = PUXAO_CANTO * Math.min(1, (2.6 - e.estT) * 2);
        if (!semAlvo(j, e) && !e.isca && d < RAIO_CANTO && d > e.r + 30 && Math.hypot(a.puxaX || 0, a.puxaY || 0) < v) { a.puxaX = dx / d * v; a.puxaY = dy / d * v; } // duas cantando não somam
        if (e.estT > 0) return; if (marcarCirculo(j, e, e.x, e.y, RAIO_AGUA, 0.7)) { e.estado = 'carga'; e.estT = 0.7; j.som('telegraph'); } else pausar(e, 0.8);
      } else if (e.estado === 'carga') { if (e.estT <= 0) { golpeCirculo(j, e, e.x, e.y, RAIO_AGUA, e.dano * 1.2, '#7FD0FF'); pausar(e, 0.9); } }
      else descansar(j, e, 2.8, 4.2);
    },
  };
}
const PRATOS = [0, 0.3, -0.3];
const raizEm = (e, i) => e.r + 34 + i * PASSO_RAIZ;
