// Feitos: um selo por conquista (metal, carimbo ou cera) e os números, em duas páginas.
import { PATROCINADORES, ORDEM_PATROCINADORES } from '../dados/patrocinadores.js';
import { CONQUISTAS } from '../dados/conquistas.js';
import { criarRng, formatarTempo } from '../util.js';
import { IC, emblema } from './icones.js';
import { losangos } from './telas.js';
import { n, cabeca, abas, paginas } from './pecas.js';
import { contaCodex } from './codex.js';

// Garante o estilo mesmo se a página não o tiver ligado no <head>.
function garantirEstilo() {
  if (!globalThis.document || document.querySelector('link[href*="feitos.css"]')) return;
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('../../css/feitos.css', import.meta.url).href; document.head.append(l);
}

// --- Selos -----------------------------------------------------------------------------
// Feitos da torre: material, marca no centro, o que dizer depois de ganho e, quando dá para medir, [o que tem, o que pede].
const MEDE = {
  primeiroChefe: { mat: 'metal', tom: 'bronze', marca: IC.caveira, feito: 'Primeiro chefe derrotado.' },
  andar10: { mat: 'metal', tom: 'prata', marca: '<b>10</b>', feito: 'Andar 10 alcançado.', prog: (s) => [s.recordeAndar, 10], falta: (k) => `${k === 1 ? 'Falta 1 andar' : `Faltam ${k} andares`}.` },
  andar15: { mat: 'metal', tom: 'ouro', marca: '<b>15</b>', feito: 'Andar 15 alcançado.', prog: (s) => [s.recordeAndar, 15], falta: (k) => `${k === 1 ? 'Falta 1 andar' : `Faltam ${k} andares`}.` },
  tresRunas: { mat: 'carimbo', tinta: '#5B2EE5', marca: IC.runas, feito: 'Três runas numa só magia.' },
  saidaRica: { mat: 'carimbo', tinta: '#B3243B', marca: IC.essencia, feito: 'Saiu da torre com essência.' },
  mil: { mat: 'metal', tom: 'ferro', marca: '<b class="fs-mil">1000</b>', feito: '1.000 abates somados.', prog: (s) => [s.estat.abates, 1000], falta: (k) => `${k === 1 ? 'Falta 1 abate' : `Faltam ${n(k)} abates`}.` },
};
const METAIS = { bronze: ['#F6C08A', '#B8703A', '#5E3115'], prata: ['#FFFFFF', '#A9B4D6', '#4D5680'], ouro: ['#FFF3C4', '#E8B84B', '#7E5516'], ferro: ['#C9CBE0', '#6C6F96', '#2C2D4C'] };
const ponto = (a, r) => [50 + Math.cos(a) * r, 50 + Math.sin(a) * r].map((v) => v.toFixed(1)).join(' ');
// Pingo de cera: círculo de borda irregular, sempre o mesmo para a mesma semente.
function pingo(semente, base = 43) {
  const r = criarRng(semente * 97 + 13), N = 11, P = Array.from({ length: N }, (_, i) => [i / N * Math.PI * 2 + (r() - 0.5) * 0.2, base + (r() - 0.45) * 9]), meio = (j) => { const i = j % N, a = P[i], b = P[(i + 1) % N], A = a[0], B = b[0] + (i === N - 1 ? Math.PI * 2 : 0); return ponto((A + B) / 2, (a[1] + b[1]) / 2); };
  return `M${meio(0)}` + P.map((_, i) => `Q${ponto(P[(i + 1) % N][0], P[(i + 1) % N][1] + 1.5)} ${meio(i + 1)}`).join('') + 'Z';
}
const serrilha = (k = 28) => `M${Array.from({ length: k * 2 }, (_, i) => ponto(i * Math.PI / k, i % 2 ? 44 : 48)).join('L')}Z`;
const ETIQUETA = 'M8 20L14 16 30 18 52 14 74 17 90 14 93 24 90 44 94 62 90 82 76 86 56 83 34 88 16 84 7 86 9 62 5 42Z';
const circ = (r, resto) => `<circle cx="50" cy="50" r="${r}" ${resto}/>`;
function corpo(mat, k, { tom = 'ouro', tinta = '#5B2EE5' } = {}) {
  if (mat === 'cera') {
    const d = pingo(k); return `<path d="${d}" fill="color-mix(in srgb,var(--s) 42%,#0B0414)" transform="translate(0 4)"/><path d="${d}" fill="var(--s)"/><path d="${d}" fill="none" stroke="color-mix(in srgb,var(--s) 55%,#fff)" stroke-width="1.600" stroke-dasharray="60 400" stroke-dashoffset="${-150 - k * 3}" stroke-linecap="round" transform="translate(50 50) scale(.93) translate(-50 -50)"/>`
      + circ(33.5, 'fill="color-mix(in srgb,var(--s) 74%,#0B0414)"') + '<path d="M18 57A33.500 33.500 0 0 0 82 57" fill="none" stroke="color-mix(in srgb,var(--s) 60%,#fff)" stroke-width="2" stroke-linecap="round"/>' + circ(29, 'fill="none" stroke="color-mix(in srgb,var(--s) 50%,#0B0414)" stroke-width="1.800" stroke-dasharray="1.500 4.570" stroke-linecap="round"');
  }
  if (mat === 'metal') {
    const [a, b, c] = METAIS[tom]; return `<defs><linearGradient id="fs-${tom}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".42" stop-color="${b}"/><stop offset=".56" stop-color="${a}"/><stop offset="1" stop-color="${c}"/></linearGradient></defs><path d="${serrilha()}" fill="${c}" transform="translate(0 3)"/><path d="${serrilha()}" fill="url(#fs-${tom})"/>`
      + circ(39, `fill="none" stroke="${c}" stroke-width="1.600"`) + circ(35, `fill="none" stroke="${c}" stroke-width="3.600" stroke-dasharray=".1 6.100" stroke-linecap="round"`) + circ(30.5, `fill="${b}" stroke="${c}" stroke-width="1.600"`) + `<path d="M28 71A30.500 30.500 0 0 0 80 54" fill="none" stroke="${a}" stroke-width="1.800" stroke-linecap="round"/>`;
  }
  const r = criarRng(k * 31 + 7), falhas = Array.from({ length: 34 }, () => `<circle cx="${(16 + r() * 68).toFixed(1)}" cy="${(16 + r() * 68).toFixed(1)}" r="${(0.5 + r() * 1.5).toFixed(1)}"/>`).join(''); // tinta que não pegou no papel
  return `<path d="${ETIQUETA}" fill="#8A7547" transform="translate(0 3)"/><path d="${ETIQUETA}" fill="#F1E4C3"/><path d="M12 28H88M11 40H89M11 64H89M12 76H87" stroke="#D9C797" stroke-width="1"/><g fill="none" stroke="${tinta}">${circ(31, 'stroke-width="3.400"')}${circ(25.5, 'stroke-width="1.200"')}</g><g fill="#F1E4C3">${falhas}</g>`;
}
const FORMA = { cera: (k) => pingo(k), metal: () => serrilha(), carimbo: () => ETIQUETA };
const vazio = (mat, k) => `<path d="${FORMA[mat](k)}" fill="#150F3D"/><path d="${FORMA[mat](k)}" fill="none" stroke="#7A6CB8" stroke-width="1.800" transform="translate(0 1.200)"/><path d="${FORMA[mat](k)}" fill="none" stroke="#070422" stroke-width="3.500" transform="translate(50 50) scale(.95) translate(-50 -50)"/>${circ(31, 'fill="none" stroke="#54489A" stroke-width="1.500" stroke-dasharray="4 4"')}`;
function selo(save, c, k) {
  const tem = save.conquistas.includes(c.id), d = PATROCINADORES[c.deus], m = MEDE[c.id] || { mat: 'cera', marca: d ? emblema(c.deus) : IC.feitos }, [a, b] = m.prog ? m.prog(save) : [0, 0], resta = Math.max(0, Math.ceil(b - (a || 0)));
  const arte = `<span class="fs-selo fs-${m.mat}${tem ? '' : ' fs-vazio'}" aria-hidden="true"><svg viewBox="0 0 100 100">${tem ? corpo(m.mat, k, m) : vazio(m.mat, k)}</svg><i>${m.marca}</i></span>`;
  const vezes = Math.floor(save.estat.missoes[c.deus] || 0), texto = tem ? m.feito || (vezes > 1 ? `Missão cumprida ${n(vezes)} vezes.` : d ? 'Missão cumprida.' : c.desc) : m.prog && resta ? `${c.desc} ${m.falta(resta)}` : c.desc, barra = !tem && m.prog && a > 0 ? `<span class="fs-barra"><u style="width:${Math.min(100, a / b * 100).toFixed(1)}%"></u></span>` : '';
  return `<li class="${tem ? 'ganha' : 'falta'}" style="--s:${d ? d.cor : m.tinta || '#E8B84B'};--sc:${d ? d.corClara : '#FFE3A0'}${m.tom ? `;--m:${METAIS[m.tom][2]};--mc:${METAIS[m.tom][0]}` : ''}">${arte}<strong>${c.nome}</strong><p>${texto}</p>${barra}<small>${tem ? 'Conquistado' : 'Falta este'}</small></li>`;
}

// --- Números ------------------------------------------------------------------------------
const tempo = (t) => (t >= 3600 ? `${Math.floor(t / 3600)} h ${Math.floor(t % 3600 / 60)} min` : formatarTempo(t || 0));
function numeros(save) {
  const e = save.estat, L = contaCodex(save), num = (ic, r, v) => `<li>${ic}<b>${v}</b><span>${r}</span></li>`;
  return `<div class="fs-recorde">${IC.torre}<p><span>Andar mais alto</span><b>${save.recordeAndar || 'Nenhum'}</b></p></div>
    <ul class="fs-placas">${num(IC.runas, 'Runs', n(e.runs))}${num(IC.caveira, 'Quedas', n(e.mortes))}${num(IC.voltar, 'Saídas com a essência', n(e.saidas))}${num(IC.missao, 'Abates', n(e.abates))}${num(IC.coroa, 'Chefes derrotados', n(e.chefes))}${num(IC.tempo, 'Tempo na torre', tempo(e.tempo))}</ul>
    <h3>Códex <small>${L.pct}%, ${L.tem} de ${L.total}</small></h3><ul class="fs-codex">${L.cats.map((c) => `<li><span>${c.nome}</span><span class="fs-barra"><u style="width:${c.pct}%"></u></span><b data-codex="${c.id}">${c.tem}/${c.total}</b></li>`).join('')}</ul>
    <h3>Missões cumpridas</h3><ul class="f-numeros">${ORDEM_PATROCINADORES.map((id) => `<li><span class="mini"><canvas data-mini="${id}"></canvas></span><span>${PATROCINADORES[id].nome}</span><span class="losangos">${losangos(save, id)}</span><b>${n(e.missoes[id])}</b></li>`).join('')}</ul>`;
}
export function feitos(save) {
  garantirEstilo();
  const C = Object.values(CONQUISTAS), tem = (c) => save.conquistas.includes(c.id), grupo = (t, cls, L) => `<h3>${t} <small>${L.filter(tem).length} de ${L.length}</small></h3><ul class="fs-quadro ${cls}">${L.map((c) => selo(save, c, C.indexOf(c))).join('')}</ul>`;
  const selos = grupo('Selos da torre', 'largo', C.filter((c) => !c.deus)) + grupo('Selos dos pactos', '', C.filter((c) => c.deus));
  return `${cabeca('Feitos', `<span class="m-saldo" role="img" aria-label="${C.filter(tem).length} de ${C.length} conquistas"><b>${C.filter(tem).length}/${C.length}</b></span>`)}<div class="pager" data-pager data-sub>${abas(['Conquistas', 'Números'], 'Feitos')}${paginas([`<div class="m-rola">${selos}</div>`, `<div class="m-rola">${numeros(save)}</div>`])}</div>`;
}
