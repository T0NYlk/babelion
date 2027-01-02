// Tela inicial: a torre viva, os três números, o próximo objetivo, os doze deuses e o botão de jogar.
import { PATROCINADORES, ORDEM_PATROCINADORES } from '../dados/patrocinadores.js';
import { nivelFavor, proximoFavor } from '../progresso.js';
import { COSMETICOS } from '../dados/cosmeticos.js';
import { proximoObjetivo } from '../objetivos.js';
import { CenaTitulo } from '../arte/titulo.js';
import { pintarMinis } from '../arte/retrato.js';
import { IC, emblema, logotipo } from './icones.js';
import { cores, losangos, temOuro, tituloDe } from './telas.js';
import { Pager } from './pager.js';
import { n } from './pecas.js';

const OBJ = { andar: IC.torre, favor: IC.favor, chefe: IC.caveira, loja: IC.loja };
const ultimo = (save) => (PATROCINADORES[save.ultimaRun.deus] ? save.ultimaRun.deus : '');
const cartao = (ic, rot, v, extra = '') => `<li${extra ? ' class="com-titulo"' : ''}>${ic}<span>${rot}</span><b>${v}</b>${extra ? `<em>${extra}</em>` : ''}</li>`;
const numeros = (s) => cartao(IC.torre, 'Recorde', s.recordeAndar ? `Andar ${s.recordeAndar}` : 'Nenhum', tituloDe(s)) + cartao(IC.essencia, 'Essência', n(s.essencia)) + cartao(IC.runas, 'Runs', n(s.estat.runs));
function objetivo(save) {
  const o = proximoObjetivo(save), d = PATROCINADORES[o.deus], p = Math.floor(o.prog);
  const barra = o.alvo > 1 ? `<div class="in-barra" role="progressbar" aria-valuemin="0" aria-valuemax="${o.alvo}" aria-valuenow="${p}" aria-label="${o.texto}"><div><i style="transform:scaleX(${Math.min(1, o.prog / o.alvo).toFixed(3)})"></i></div><b>${p}/${o.alvo}</b></div>` : '';
  const loja = o.tipo === 'loja', tag = loja ? 'button' : 'div'; // o que se compra na loja leva à loja
  return `<${tag} class="in-obj"${loja ? ' data-acao="abrir" data-id="loja"' : ''} style="${d ? cores(d) : '--cd:#5B2EE5;--cdc:#FFE3A0'}"><span class="p-ic">${d ? emblema(o.deus) : OBJ[o.tipo] || IC.missao}</span><div><small>Próximo objetivo</small><strong>${o.texto}</strong><p>${o.detalhe}</p>${barra}</div>${loja ? `<i class="in-vai">${IC.voltar}</i>` : ''}</${tag}>`;
}
const deuses = (save) => ORDEM_PATROCINADORES.map((id) => { const d = PATROCINADORES[id], k = nivelFavor(save, id); return `<button class="pg-pagina in-deus" style="${cores(d)}" data-acao="irPacto" data-id="${id}" aria-label="${d.nome}, favor ${k} de 5. Abrir o pacto"><span class="mini${temOuro(save)(id) ? ' ouro' : ''}"><canvas data-mini="${id}"></canvas></span><strong>${d.nome}</strong><span class="losangos" aria-hidden="true">${losangos(save, id)}</span></button>`; }).join('');
function favor(save, id) {
  const p = proximoFavor(save, id), d = PATROCINADORES[id], falta = p && p.meta - p.pontos;
  return p ? `<b>Favor ${p.nivel - 1} de 5 com ${d.nome}.</b> Com mais ${n(falta)} ${falta === 1 ? 'ponto' : 'pontos'}: ${p.texto.replace(/^Favor \d: /, '').replace(/\.$/, '')}.` : `<b>Favor 5 de 5 com ${d.nome}.</b> Tudo liberado: ${d.tituloN5}.`;
}
const botao = (save) => { const u = ultimo(save); return `<button class="botao grande in-jogar" data-acao="jogar"><span>Jogar</span>${u ? `<small>pacto com ${PATROCINADORES[u].nome}</small>` : ''}</button>`; };
// Devolução da migração do save: uma vez só, some ao confirmar.
const devolucao = (m) => `<div class="in-aviso" role="dialog" aria-modal="true" aria-labelledby="dv-t"><div class="moldura"><span class="dv-ic">${IC.essencia}</span><h2 id="dv-t">Sua essência voltou</h2><p class="dv-total">+${n(m.essencia)}</p><p>A loja mudou, e devolvemos tudo o que você pagou por:</p><ul>${m.itens.map((x) => `<li>${x}</li>`).join('')}</ul><p class="nota">Runas de deuses agora vêm só do favor. As que o seu favor já liberou continuam com você.</p><button class="botao" data-acao="entendi">Entendi</button></div></div>`;

export function montarInicio(raiz, app, { reduzido = () => false } = {}) {
  let vivo = true, quadroId = 0, ult = 0, car = null, sel = ORDEM_PATROCINADORES[0], alvoX = 0, alvoY = 0; const cena = new CenaTitulo(), q = (s) => raiz.querySelector(s);
  raiz.innerHTML = `<div class="m-rola in-rola"><div class="in-palco"><canvas class="in-cena" aria-hidden="true"></canvas><header><h1>${logotipo()}</h1><p>Suba a torre. Honre o pacto.</p></header><button class="redondo t-mudo" data-acao="mudo" aria-label="Som"></button></div>
    <ul class="in-numeros"></ul><div data-obj></div>
    <section class="in-deuses" aria-label="Os doze deuses"><div class="pager" data-pager><div class="pg-trilho"></div><div class="pg-pontos" data-pg-pontos></div></div><p class="in-favor" aria-live="polite"></p></section></div><div class="in-pe"></div><div data-aviso-save></div>`;
  const canvas = q('canvas'), g = canvas.getContext('2d', { alpha: false });
  const pintar = (dt) => {
    const d = Math.min(2, devicePixelRatio || 1), w = Math.round(canvas.clientWidth * d), h = Math.round(canvas.clientHeight * d); if (!w || !h) return; if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    cena.parada = reduzido(); cena.px += (alvoX - cena.px) * Math.min(1, dt * 5); cena.py += (alvoY - cena.py) * Math.min(1, dt * 5); cena.desenhar(g, w, h, dt, d);
  };
  const quadro = (t) => { if (!vivo) return; quadroId = requestAnimationFrame(quadro); const dt = Math.min(0.05, (t - ult) / 1000); ult = t; if (reduzido() && cena.w) return; const r = canvas.getBoundingClientRect(); if (r.right > 2 && r.left < innerWidth - 2 && r.bottom > 0) pintar(dt); }; // fora da vista não desenha
  const mexe = (e) => { alvoX = (e.clientX / innerWidth - 0.5) * 2; alvoY = (e.clientY / innerHeight - 0.5) * 2; }, larga = () => { alvoX = alvoY = 0; };
  raiz.addEventListener('pointerdown', mexe); raiz.addEventListener('pointermove', mexe); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) raiz.addEventListener(k, larga);
  const medir = () => { const c = q('header'); cena.definir({ topo: c.offsetTop + c.offsetHeight }); cena.w = 0; }, ro = new ResizeObserver(() => { medir(); pintar(0); }); ro.observe(q('.in-palco'));

  function atualizar() {
    const s = app.save, u = ultimo(s), d = PATROCINADORES[u]; q('.in-numeros').innerHTML = numeros(s); q('[data-obj]').innerHTML = objetivo(s); q('.in-pe').innerHTML = botao(s); q('.t-mudo').innerHTML = s.config.mudo ? IC.mudo : IC.som; if (u) sel = u;
    const caixa = q('.in-favor'), dizer = (i) => { sel = ORDEM_PATROCINADORES[i]; caixa.innerHTML = favor(s, sel); caixa.style.cssText = cores(PATROCINADORES[sel]); };
    car?.destruir(); q('.in-deuses .pg-trilho').innerHTML = deuses(s); car = new Pager(q('.in-deuses .pager'), { pagina: ORDEM_PATROCINADORES.indexOf(sel), varios: true, reduzido, aoMudar: dizer }); dizer(car.indice); pintarMinis(q('.in-deuses'), temOuro(s));
    q('[data-aviso-save]').innerHTML = s.migracao.essencia > 0 ? devolucao(s.migracao) : '';
    cena.definir({ deus: u, cor: d?.cor ?? '#5B2EE5', clara: d?.corClara ?? '#FFE3A0', marca: null, tema: COSMETICOS[s.equipado.tema] ? s.equipado.tema : '' }); cena.est.ouro = !!u && nivelFavor(s, u) >= 5; cena.est.skin = s.equipado.skin || '';
    if (u) { const i = new Image(); i.onload = () => { cena.marca = i; if (reduzido()) pintar(0); }; i.src = 'data:image/svg+xml,' + encodeURIComponent(emblema(u).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" color="#FFF3CF"')); }
    medir(); pintar(0);
  }
  raiz.addEventListener('focusin', (e) => { const i = ORDEM_PATROCINADORES.indexOf(e.target.closest?.('.in-deus:focus-visible')?.dataset.id); if (i >= 0) car.ir(i); });
  raiz.addEventListener('click', (e) => { if (!e.target.closest('[data-acao=entendi]')) return; app.save.migracao = { essencia: 0, itens: [] }; app.salvar(); q('[data-aviso-save]').replaceChildren(); app.som.tocar('confirma'); });
  atualizar(); quadroId = requestAnimationFrame((t) => { ult = t; quadro(t); });
  return { atualizar, destruir() { vivo = false; cancelAnimationFrame(quadroId); ro.disconnect(); car?.destruir(); } };
}
