// Passivas e missões de cada deus. Ganchos chamados por js/jogo.js, js/jogador.js e js/magias.js.
import { PATROCINADORES } from './dados/patrocinadores.js';
import { limitar } from './util.js';

const TOLERANCIA_PARADO = 0.22; // s de toque acidental que não conta como "mover-se" para Amaterasu

// Ganchos opcionais: atualizar(j,dt), multDano(j,e,origem), aoDash(j), aoReceberDano(j,d), aoMatar(j,e,origem),
// aoAcertar(j,e,origem), inicioAndar(j), fimAndar(j). `missao` = {atualizar?, aoMatar?, aoAcertar?, inicioAndar?, fimAndar?}
const REGRAS = {
  anansi: {
    multDano: (j, e) => (e.teia > 0 ? 1.35 : 1),
    missao: {
      atualizar(j, m) {
        let n = 0; const P = j.inimigos;
        for (let i = 0; i < P.n; i++) { const e = P.itens[i]; if (e.vivo && e.teia > 0) n++; }
        m.agora = n; if (n > m.prog) m.prog = n;
      },
    },
  },
  amaterasu: {
    atualizar(j, dt) {
      const p = j.jogador;
      if (p.escudo > 0) return;
      if (p.parado > 0) { p.escudoCarga += dt / 2.5; if (p.escudoCarga >= 1) { p.escudo = 1; p.escudoCarga = 0; j.som('escudo'); j.efeito('escudo', p.x, p.y, 40, 0.5, '#FFE3A0'); } }
      else if (p.movendo > TOLERANCIA_PARADO) p.escudoCarga = 0;
    },
    missao: {
      iniciar(j, m) { m.marca = 1; m.movT = 0; },
      atualizar(j, m, dt) {
        const p = j.jogador; m.movT = p.parado > 0 ? 0 : m.movT + dt;
        if (m.movT > TOLERANCIA_PARADO && m.prog > 0) { m.prog = 0; m.marca++; }
      },
      // Cada inimigo conta uma vez por permanência no mesmo lugar.
      aoAcertar(j, m, e, o) { if (o?.magia?.id === 'circulo' && o.aura && m.movT <= TOLERANCIA_PARADO && e.marcaMissao !== m.marca) { e.marcaMissao = m.marca; m.prog++; } },
    },
  },
  quetzalcoatl: {
    atualizar(j, dt) {
      const p = j.jogador;
      p.velBonus = p.movendo > 0 ? Math.min(0.3, p.velBonus + dt * 0.075) : Math.max(0, p.velBonus - dt * 1.2);
      if (p.dashT > 0) {
        p.rastroT = (p.rastroT || 0) - dt;
        if (p.rastroT <= 0) { p.rastroT = 0.05; j.zona('tornado', p.x, p.y, 42, 1.5, '#5FF0DC', { dano: 10 * j.escalaNivel(), empurra: 190, tique: 0.3 }); }
      }
    },
    missao: {
      iniciar(j, m) { m.parou = false; m.valendo = true; },
      inicioAndar(j, m) { m.parou = false; m.valendo = true; },
      atualizar(j, m) { if (j.jogador.parado > 1 && m.valendo && !j.andar.escadaAberta) { m.valendo = false; } },
      fimAndar(j, m) { if (m.valendo) m.prog = 1; },
      texto: (j, m) => (m.valendo ? 'Sem parar: valendo neste andar' : 'Parou demais: tente no próximo andar'),
    },
  },
};

export function criarPatrono(id) {
  return { ...REGRAS[id], id, dados: PATROCINADORES[id] };
}

// --- Missão ---------------------------------------------------------------
export function iniciarMissao(j) {
  const d = j.patrono.dados;
  j.missao = { ativa: true, cumprida: false, prog: 0, alvo: d.missaoAlvo, agora: 0, texto: d.missaoTexto };
  j.patrono.missao.iniciar?.(j, j.missao);
}
export function ganchoMissao(j, nome, a, b) {
  const m = j.missao; if (!m?.ativa) return;
  j.patrono.missao[nome]?.(j, m, a, b);
  if (m.prog >= m.alvo) { m.prog = m.alvo; m.ativa = false; m.cumprida = true; j.missaoCumprida(); }
}
export function textoMissao(j) { // linha curta do HUD
  const m = j.missao; if (!m) return '';
  if (m.cumprida) return 'Missão cumprida';
  const t = j.patrono.missao.texto; if (t) return t(j, m);
  return `${limitar(Math.floor(m.prog), 0, m.alvo)}/${m.alvo}`;
}
