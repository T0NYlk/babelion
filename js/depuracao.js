// Modo de depuração (?debug=1): FPS, contagem de entidades e atalhos. Carregado só quando pedido.
import { RUNAS } from './dados/runas.js';
import { ganharReliquia, sortearReliquia } from './reliquias.js';
import { iniciarEvento } from './eventos.js';
export function iniciarDepuracao(app) {
  const c = document.createElement('div'); c.id = 'debug';
  c.style.cssText = 'position:fixed;left:6px;top:30%;z-index:99;font:12px monospace;color:#9DF5EA;background:#0B0820cc;border:1px solid #2EC4B6;padding:6px;max-width:132px';
  c.innerHTML = '<pre style="margin:0 0 6px;white-space:pre-wrap"></pre>'; const pre = c.firstChild;
  let imortal = false; const j = () => app.jogo;
  const acoes = {
    'Andar +1': () => { if (j().rodando) j().irParaAndar(j().andar.n + 1); },
    'Ir ao chefe': () => { if (j().rodando) j().irParaAndar(Math.ceil((j().andar.n + 1) / 5) * 5); },
    'Dar runas': () => { for (const id of Object.keys(RUNAS)) j().ganharRuna(id); },
    'Subir nível': () => j().ganharXp(j().xpProx / j().mods.xp),
    'Relíquia': () => { const r = sortearReliquia(j()); if (r) ganharReliquia(j(), r); },
    'Evento': () => iniciarEvento(j(), j().rng.item(['altar', 'bau', 'desafio'])),
    'Limpar': () => { const P = j().inimigos; for (let i = 0; i < P.n; i++) if (P.itens[i].vivo) j().matar(P.itens[i]); },
    'Imortal: não': (b) => { imortal = !imortal; b.textContent = 'Imortal: ' + (imortal ? 'sim' : 'não'); },
    '+500 essência': () => { app.save.essencia += 500; app.salvar(); },
  };
  for (const [nome, f] of Object.entries(acoes)) {
    const b = document.createElement('button'); b.textContent = nome; b.style.cssText = 'display:block;width:100%;min-height:34px;margin:3px 0;font:12px monospace;color:#F5EFE0;background:#241C5C;border:1px solid #5B2EE5';
    b.onclick = (e) => { e.stopPropagation(); if (nome.startsWith('+500') || nome.startsWith('Imortal') || j()) f(b); }; c.append(b);
  }
  document.body.append(c);
  let n = 0, t0 = performance.now(), pior = 0, ant = t0;
  const medir = (t) => {
    requestAnimationFrame(medir); n++; pior = Math.max(pior, t - ant); ant = t; const g = j(); if (g && imortal) g.jogador.vida = g.jogador.vidaMax;
    if (t - t0 < 500) return;
    pre.textContent = `${Math.round(n * 1000 / (t - t0))} fps (pior ${pior.toFixed(0)} ms)\nnitidez ${app.render.dpr.toFixed(2)}` + (g ? `\ninim ${g.inimigos.n}\nproj ${g.projeteis.n}/${g.projInimigos.n}\nzonas ${g.zonas.n} efeit ${g.efeitos.n}\npart ${g.particulas.n} gemas ${g.gemas.n}` : ''); n = 0; pior = 0; t0 = t;
  };
  requestAnimationFrame(medir);
}
