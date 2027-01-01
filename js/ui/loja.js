// Loja: melhorias permanentes com teto, runas gerais novas e cosméticos. Runa de deus nunca aparece aqui: ela vem do favor.
import { MELHORIAS } from '../dados/loja.js';
import { COSMETICOS } from '../dados/cosmeticos.js';
import { precoMelhoria, nivelMelhoria, runaLiberada, runasDaLoja } from '../progresso.js';
import { aberto } from '../desbloqueios.js';
import { IC, iconeRuna } from './icones.js';
import { n, cabeca, saldo } from './pecas.js';

const preco = (v, pode, dados, rot) => `<button class="m-preco${pode ? '' : ' falta'}" ${dados} aria-label="${rot}, ${v} de essência${pode ? '' : ', essência insuficiente'}">${IC.essencia}<b>${n(v)}</b></button>`;
export function loja(save) {
  const tem = (v) => save.essencia >= v;
  const dom = (m) => {
    const nv = nivelMelhoria(save, m.id), p = precoMelhoria(save, m.id), marcas = Array.from({ length: m.max }, (_, i) => `<i class="${i < nv ? 'tem' : ''}"></i>`).join('');
    return `<li class="moldura"><div class="l-texto"><strong>${m.nome}</strong><div class="l-marcas" role="img" aria-label="Nível ${nv} de ${m.max}">${marcas}</div><p>${m.desc}</p><p class="l-efeito">${nv ? m.efeito(nv) : 'Ainda sem bônus'}${p === null ? '' : ` <span aria-hidden="true">→</span> <b>${m.efeito(nv + 1)}</b>`}</p></div>${p === null ? '<span class="m-cheio">Máximo</span>' : preco(p, tem(p), `data-acao="melhorar" data-id="${m.id}"`, `Melhorar ${m.nome}`)}</li>`;
  };
  const runa = (r) => `<li class="moldura" style="--cd:${r.cor}"><span class="l-icone">${iconeRuna(r.id)}</span><div class="l-texto"><strong>${r.nome}</strong><p>${r.desc}</p></div>${runaLiberada(save, r.id) ? `<span class="m-cheio">${IC.certo}No sorteio</span>` : preco(r.preco, tem(r.preco), `data-acao="comprar" data-id="${r.id}"`, `Liberar runa ${r.nome}`)}</li>`;
  const cosm = (c) => {
    const meu = save.cosmeticos.includes(c.id), usa = save.equipado[c.tipo] === c.id;
    return `<li class="l-cosm${usa ? ' usa' : ''}" style="--cd:${c.cor}"><canvas data-cosm="${c.id}" aria-hidden="true"></canvas><strong>${c.nome}</strong><p>${c.desc}</p>${meu ? `<button class="l-usar" data-acao="equipar" data-id="${c.id}" aria-pressed="${usa}" aria-label="${usa ? 'Tirar' : 'Usar'} ${c.nome}">${usa ? `${IC.certo}Tirar` : 'Usar'}</button>` : preco(c.preco, tem(c.preco), `data-acao="comprarCosm" data-id="${c.id}"`, `Comprar ${c.nome}`)}</li>`;
  };
  const runas = runasDaLoja(), cs = Object.values(COSMETICOS).filter((c) => aberto('cosmeticos', c.id));
  return `${cabeca('Loja', saldo(save))}<div class="m-rola"><h3>Dons permanentes</h3><ul class="m-lista">${Object.values(MELHORIAS).map(dom).join('')}</ul>
    ${runas.length ? `<h3>Runas novas</h3><p class="nota l-nota">Entram no sorteio de todas as runs. Runas de deuses só vêm do favor.</p><ul class="m-lista">${runas.map(runa).join('')}</ul>` : ''}
    <h3>Aparência</h3><p class="nota l-nota">Só enfeite: nada aqui muda a força do caçador.</p><ul class="l-grade">${cs.map(cosm).join('')}</ul></div>`;
}

// Prévias: o desenho é de js/arte/cosmeticos.js; sem ele fica um losango na cor do cosmético. Só anima o que está à vista.
let arte; const pedir = () => (arte ||= import('../arte/cosmeticos.js').then((m) => m.previaCosmetico || null, () => null));
export function ligarPrevias(raiz, { deus = 'anansi', reduzido = false } = {}) {
  const cs = [...raiz.querySelectorAll('[data-cosm]')]; let vivo = true, q = 0; const d = Math.min(2, devicePixelRatio || 1);
  for (const c of cs) { c.width = c.height = Math.round(96 * d); const g = c.getContext('2d'), m = c.width / 2; g.fillStyle = COSMETICOS[c.dataset.cosm].cor; g.beginPath(); g.moveTo(m, m * 0.5); g.lineTo(m * 1.35, m); g.lineTo(m, m * 1.5); g.lineTo(m * 0.65, m); g.fill(); }
  pedir().then((pinta) => {
    if (!pinta || !vivo) return; let ult = 0;
    const quadro = (t) => { if (!vivo) return; q = reduzido ? 0 : requestAnimationFrame(quadro); if (t - ult < 30) return; ult = t; for (const c of cs) { if (!reduzido) { const r = c.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue; } try { pinta(c, c.dataset.cosm, t / 1000, deus); } catch { vivo = false; return; } } };
    quadro(reduzido ? 1400 : performance.now());
  });
  return () => { vivo = false; cancelAnimationFrame(q); };
}
