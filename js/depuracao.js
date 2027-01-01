// Modo de depuração (?debug=1): FPS, contagem de entidades e atalhos. Carregado só quando pedido.
import { RUNAS } from './dados/runas.js';
import { MAGIAS } from './dados/magias.js';
import { AREAS, ORDEM_AREAS } from './dados/areas.js';
import { ARENA, MAX_MAGIAS } from './config.js';
import { ganharReliquia, sortearReliquia } from './reliquias.js';
import { iniciarEvento, TIPOS_EVENTO } from './eventos.js';
import { criarInimigo } from './inimigos.js';
import { tabelaDano } from './placar.js';

export function iniciarDepuracao(app) {
  const c = document.createElement('div'); c.id = 'debug';
  c.style.cssText = 'position:fixed;left:6px;top:24%;z-index:99;font:12px monospace;color:#9DF5EA;background:#0B0820ee;border:1px solid #2EC4B6;padding:6px;width:150px;max-height:66vh;overflow:auto';
  const pre = document.createElement('pre'); pre.style.cssText = 'margin:0 0 6px;white-space:pre-wrap'; c.append(pre);
  let imortal = false; const j = () => app.jogo;
  const estilo = 'display:block;width:100%;min-height:34px;margin:3px 0;font:12px monospace;color:#F5EFE0;background:#241C5C;border:1px solid #5B2EE5';
  const corpo = document.createElement('div');
  const botao = (nome, f, sempre = false) => { const b = document.createElement('button'); b.textContent = nome; b.style.cssText = estilo; b.onclick = (e) => { e.stopPropagation(); if (sempre || j()) f(b); }; corpo.append(b); return b; };
  const lista = (rotulo, itens, f) => { const s = document.createElement('select'); s.style.cssText = estilo; s.setAttribute('aria-label', rotulo); s.innerHTML = `<option value="">${rotulo}</option>` + itens.map(([v, n]) => `<option value="${v}">${n}</option>`).join(''); s.onchange = () => { const v = s.value; s.value = ''; if (v && j()) f(v); }; corpo.append(s); };
  const abre = botao('Recolher', () => {}, true); c.append(abre); abre.onclick = (e) => { e.stopPropagation(); corpo.hidden = !corpo.hidden; abre.textContent = corpo.hidden ? 'Abrir' : 'Recolher'; }; c.append(corpo);

  // Arena de treino: andar sem ondas, com um boneco que não morre nem ataca e mostra o dano por segundo.
  let boneco = null, d0 = 0, t0d = 0;
  const treino = () => {
    const g = j(); g.telas.length = 0; g.concluirTela(); for (const k of ['inimigos', 'projeteis', 'projInimigos', 'zonas', 'telegraphs']) g[k].limpar(); g.chefe = null; g.evento = null; g.andar.fila.length = 0; g.andar.onda = g.andar.totalOndas = 1; g.andar.escadaAberta = true;
    boneco = []; for (const [x, y] of [[450, 700], [360, 620], [540, 620]]) { const e = criarInimigo(g, 'perseguidor', x, y); if (!e) continue; e.vel = 0; e.dano = 0; e.massa = 999; e.r = 22; e.vida = e.vidaMax = 1e9; e.nasce = 0; boneco.push(e); }
    g.jogador.x = 450; g.jogador.y = 790; d0 = g.placar.total; t0d = g.tempo;
  };
  lista('Ir para a área…', ORDEM_AREAS.map((id) => [id, AREAS[id].nome]), (id) => { const g = j(), bloco = Math.floor((g.andar.n - 1) / 5) + 1; g.ordemAreas[bloco] = id; g.telas.length = 0; g.irParaAndar(bloco * 5 + 1); });
  lista('Dar magia…', Object.values(MAGIAS).map((m) => [m.id, m.nome]), (id) => { const g = j(); if (g.magias.length >= MAX_MAGIAS) g.magias.pop(); g.aprender(id); });
  lista('Dar runa…', Object.values(RUNAS).map((r) => [r.id, r.nome]), (id) => j().ganharRuna(id));
  botao('Boneco de treino', treino);
  botao('Andar +1', () => { j().telas.length = 0; j().irParaAndar(j().andar.n + 1); });
  botao('Ir ao chefe', () => { j().telas.length = 0; j().irParaAndar(Math.ceil((j().andar.n + 1) / 5) * 5); });
  botao('Subir nível', () => j().ganharXp(j().xpProx / j().mods.xp));
  botao('Cumprir missão', () => { const m = j().missao; if (m?.ativa) m.prog = m.alvo; });
  botao('Relíquia', () => { const r = sortearReliquia(j()); if (r) ganharReliquia(j(), r); });
  botao('Evento', () => iniciarEvento(j(), j().rng.item(TIPOS_EVENTO)));
  botao('Mensageiro', () => iniciarEvento(j(), 'mensageiro'));
  botao('Limpar', () => { const P = j().inimigos; for (let i = 0; i < P.n; i++) if (P.itens[i].vivo) j().matar(P.itens[i]); });
  botao('Morrer', () => { if (!j().fim) { j().telas.length = 0; j().terminar('morte'); } });
  botao('Imortal: não', (b) => { imortal = !imortal; b.textContent = 'Imortal: ' + (imortal ? 'sim' : 'não'); }, true);
  botao('+500 essência', () => { app.save.essencia += 500; app.salvar(); }, true);
  botao('Favor +30 (todos)', () => { for (const d of Object.keys(app.save.encontros).length ? Object.keys(app.save.encontros) : ['anansi']) app.save.favor[d] = (app.save.favor[d] || 0) + 30; app.salvar(); }, true).textContent = 'Favor +30 (já pactuados)';
  document.body.append(c);

  let n = 0, t0 = performance.now(), pior = 0, ant = t0;
  const medir = (t) => {
    requestAnimationFrame(medir); n++; pior = Math.max(pior, t - ant); ant = t; const g = j(); if (g && imortal) g.jogador.vida = g.jogador.vidaMax;
    if (boneco && g) { if (!boneco[0] || !g.inimigos.itens.includes(boneco[0]) || boneco[0].vidaMax < 1e8) boneco = null; else for (const e of boneco) { e.vida = 1e9; e.x = Math.max(ARENA.x0 + 40, Math.min(ARENA.x1 - 40, e.x)); } }
    if (t - t0 < 500) return;
    const dps = boneco && g && g.tempo > t0d ? `\ntreino ${((g.placar.total - d0) / (g.tempo - t0d)).toFixed(0)} dano/s\n` + tabelaDano(g).slice(0, 4).map((l) => `${l.nome.slice(0, 13)} ${l.pct.toFixed(0)}%`).join('\n') : '';
    pre.textContent = `${Math.round(n * 1000 / (t - t0))} fps (pior ${pior.toFixed(0)} ms)\nnitidez ${app.render.dpr.toFixed(2)}` + (g ? `\ninim ${g.inimigos.n}\nproj ${g.projeteis.n}/${g.projInimigos.n}\nzonas ${g.zonas.n} efeit ${g.efeitos.n}\npart ${g.particulas.n} gemas ${g.gemas.n}` : '') + dps; n = 0; pior = 0; t0 = t;
  };
  requestAnimationFrame(medir);
}
