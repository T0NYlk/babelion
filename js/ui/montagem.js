// Tela de montagem: encaixar runas nos slots das magias. Toque, ou arraste (slot ↔ slot da mesma magia; inventário → slot).
import { RUNAS } from '../dados/runas.js';
import { PATROCINADORES } from '../dados/patrocinadores.js';
import { descrever } from '../runas.js';
import { sinergiasDe, sinergiasPossiveis } from '../sinergias.js';
import { SINERGIAS } from '../dados/sinergias.js';
import { runaLiberada } from '../progresso.js';
import { emblema, iconeRuna, iconeMagia } from './icones.js';

// Selo do deus dono (magia ou runa temática): emblema na cor dele.
const dono = (id) => PATROCINADORES[id] ?? null;
const selo = (d) => (d ? `<i class="mt-deus" style="--cd:${d.corClara}" title="${d.nome}">${emblema(d.id)}</i>` : '');
const rotulo = (r) => `${r.nome}${r.evento ? ', runa de evento' : ''}${r.tematica ? `, runa de ${dono(r.tematica)?.nome}` : ''}`;
const DICA_EVENTO = 'Depois de uma runa de evento, as próximas valem só a partir dele.';

// Sinergias a uma runa de distância nesta magia: [{ sin, falta, tem }]. Só sugere o que o jogador pode de fato conseguir:
// primeiro o que já está na mão, depois o que entra no sorteio dele. Com a magia cheia fica só uma linha.
export function faltasDe(slots, { livres = [], liberada = () => true } = {}) {
  const l = [];
  for (const sin of SINERGIAS) { const [a, b] = sin.runas, temA = slots.includes(a), temB = slots.includes(b); if (temA === temB) continue; const falta = temA ? b : a, tem = livres.includes(falta); if (tem || liberada(falta)) l.push({ sin, falta, tem }); }
  l.sort((x, y) => y.tem - x.tem); return l.slice(0, slots.includes(null) ? 2 : 1);
}

// Garante o estilo mesmo se a página não o tiver ligado no <head>.
function garantirEstilo() {
  if (document.querySelector('link[href*="montagem.css"]')) return;
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('../../css/montagem.css', import.meta.url).href; document.head.append(l);
}

export function montarTelaMontagem(container, j, { aoFechar = () => {}, aoSom = () => {}, ensinar = '', aoEnsinar = () => {} } = {}) {
  garantirEstilo();
  let dica = ensinar && j.runas.length && j.magias.some((m) => m.slots.includes(null)) ? ensinar : ''; // primeira runa: a seta aponta o espaço vazio
  let sel = dica ? j.runas.length - 1 : -1, mexeu = ''; // sel = índice em j.runas; mexeu = "m-s" do slot recém-alterado
  const raiz = document.createElement('section'), vago = j.magias.findIndex((m) => m.slots.includes(null)); raiz.className = 'montagem'; raiz.setAttribute('aria-label', 'Montagem');
  raiz.innerHTML = `<header class="mt-topo"><h2>Montagem</h2><p>A ordem importa: leia da esquerda para a direita.</p></header>
    <div class="mt-lista"></div>
    <footer class="mt-base"><div class="mt-info" aria-live="polite"></div><div class="mt-inv" role="group" aria-label="Runas livres"></div><button type="button" class="mt-voltar">Voltar à torre</button></footer>`;
  const lista = raiz.querySelector('.mt-lista'), info = raiz.querySelector('.mt-info'), inv = raiz.querySelector('.mt-inv');

  const htmlSlot = (m, im, s) => {
    const id = m.slots[s], r = id && RUNAS[id], abre = sel >= 0 && sinergiasPossiveis(m.slots.filter((_, k) => k !== s), j.runas[sel]).length ? ' abre' : '', alvo = sel >= 0 ? ' alvo' + abre : '', novo = mexeu === `${im}-${s}` ? ' novo' : '';
    if (!r) return `<button type="button" class="mt-slot vazio${alvo}" data-m="${im}" data-s="${s}" aria-label="Slot ${s + 1} de ${m.def.nome}, vazio"><i>${s + 1}</i></button>`;
    return `<button type="button" class="mt-slot${alvo}${novo}${r.evento ? ' evento' : ''}" style="--c:${r.cor}" data-m="${im}" data-s="${s}" aria-label="Slot ${s + 1} de ${m.def.nome}: ${rotulo(r)}">${iconeRuna(id)}<b>${r.nome}</b>${selo(dono(r.tematica))}</button>`;
  };
  const htmlMagia = (m, im) => {
    let depois = false, slots = '';
    for (let s = 0; s < m.slots.length; s++) { if (s) slots += `<span class="mt-seta${depois ? ' depois' : ''}" aria-hidden="true">→</span>`; slots += htmlSlot(m, im, s); if (RUNAS[m.slots[s]]?.evento) depois = true; }
    const d = dono(m.def.inicial), sin = sinergiasDe(m.slots), faltas = faltasDe(m.slots, { livres: j.runas, liberada: (id) => runaLiberada(j.save, id) });
    return `<article class="mt-cartao${d ? ' divina' : ''}" style="--cm:${m.def.cor}${d ? `;--cd:${d.corClara}` : ''}"><h3>${iconeMagia(m.id)}<span>${m.def.nome}${d ? `<small>${emblema(d.id)}de ${d.nome}</small>` : ''}</span><em>Nível ${m.nivel}</em></h3><div class="mt-slots">${slots}</div>${sin.length ? `<ul class="mt-sin">${sin.map((x) => `<li><b>${x.nome}</b> ${x.desc}</li>`).join('')}</ul>` : ''}${faltas.length ? `<ul class="mt-falta">${faltas.map((x) => `<li class="${x.tem ? 'tem' : ''}" style="--c:${RUNAS[x.falta].cor}">${iconeRuna(x.falta)}<span>${x.tem ? 'Encaixe' : 'Falta'} <b>${RUNAS[x.falta].nome}</b> para <b class="s">${x.sin.nome}</b></span></li>`).join('')}</ul>` : ''}<p class="mt-desc">${descrever(m.def, m.slots)}</p></article>`;
  };
  function desenhar() {
    if (sel >= j.runas.length) sel = -1;
    const rolagem = lista.scrollTop, rolagemInv = inv.scrollLeft;
    lista.innerHTML = j.magias.map(htmlMagia).join('');
    inv.innerHTML = j.runas.length ? j.runas.map((id, i) => { const r = RUNAS[id]; return `<button type="button" class="mt-runa${i === sel ? ' sel' : ''}${r.evento ? ' evento' : ''}" style="--c:${r.cor}" data-i="${i}" aria-pressed="${i === sel}" aria-label="${rotulo(r)}">${iconeRuna(id)}<b>${r.nome}</b>${selo(dono(r.tematica))}</button>`; }).join('')
      : '<p class="mt-nada">Nenhuma runa livre. Toque num slot para soltar a runa dele.</p>';
    const temEvento = j.runas.some((id) => RUNAS[id].evento) || j.magias.some((m) => m.slots.some((id) => RUNAS[id]?.evento)), r = sel >= 0 ? RUNAS[j.runas[sel]] : null, par = r ? j.magias.flatMap((m) => sinergiasPossiveis(m.slots, r.id).map((x) => `${x.nome} em ${m.def.nome}`))[0] : '';
    info.innerHTML = r ? `<p><strong style="color:${r.cor}">${r.nome}</strong>${r.evento ? '<span class="mt-selo">evento</span>' : ''} ${r.desc}</p><p class="mt-dica">${par ? `<span class="mt-selo sin">sinergia</span> ${par}` : r.evento ? DICA_EVENTO : r.tematica ? `Runa de ${dono(r.tematica).nome}. Toque num slot para encaixar.` : 'Toque num slot para encaixar.'}</p>`
      : `<p>${j.runas.length ? 'Toque numa runa e depois num slot.' : 'Arraste um slot sobre outro para trocar a ordem.'}</p>${temEvento ? `<p class="mt-dica">${DICA_EVENTO}</p>` : ''}`;
    if (dica) apontar();
    lista.scrollTop = rolagem; inv.scrollLeft = rolagemInv; mexeu = '';
  }
  function apontar() {
    const alvo = lista.querySelector(`[data-m="${vago}"].vazio`); if (!alvo) return; alvo.classList.add('ensina'); const b = document.createElement('p'); b.className = 'mt-aponta'; b.setAttribute('role', 'status'); b.style.setProperty('--n', +alvo.dataset.s); b.innerHTML = `<i aria-hidden="true"></i><span>${dica}</span>`; alvo.closest('.mt-slots').after(b);
  }
  const encaixar = (im, s, i) => { if (j.encaixar(im, s, i)) { sel = -1; if (dica) { dica = ''; aoEnsinar(); } mexeu = `${im}-${s}`; aoSom('encaixe'); desenhar(); } };

  raiz.addEventListener('click', (ev) => {
    if (arrastou) { arrastou = false; return; }
    const b = ev.target.closest('button'); if (!b) return;
    if (b.classList.contains('mt-voltar')) { aoSom('confirma'); aoFechar(); return; }
    if (b.dataset.i !== undefined) { const i = +b.dataset.i; sel = sel === i ? -1 : i; aoSom('toque'); desenhar(); return; }
    const im = +b.dataset.m, s = +b.dataset.s;
    if (sel >= 0) encaixar(im, s, sel);
    else if (j.remover(im, s)) { aoSom('toque'); desenhar(); }
  });

  // Arraste: slots na horizontal (a vertical rola a lista); runas do inventário na vertical (a horizontal rola a faixa).
  let pega = null, arrastou = false;
  const sobre = (x, y) => {
    const t = document.elementFromPoint(x, y)?.closest?.('.mt-slot'); if (!t || !raiz.contains(t) || t === pega.el) return null;
    return pega.i !== undefined || t.dataset.m === pega.m ? t : null;
  };
  const largar = () => { pega?.fantasma?.remove(); pega?.el.classList.remove('arrastando'); raiz.querySelector('.mira')?.classList.remove('mira'); pega = null; };
  raiz.addEventListener('pointerdown', (ev) => {
    arrastou = false; if (pega || !ev.isPrimary) return;
    const el = ev.target.closest('.mt-runa, .mt-slot:not(.vazio)'); if (!el) return;
    pega = { el, m: el.dataset.m, s: el.dataset.s, i: el.dataset.i, x: ev.clientX, y: ev.clientY, id: ev.pointerId, fantasma: null };
  });
  raiz.addEventListener('pointermove', (ev) => {
    if (!pega || ev.pointerId !== pega.id) return;
    if (!pega.fantasma) {
      if (Math.hypot(ev.clientX - pega.x, ev.clientY - pega.y) < 10) return;
      const r = pega.el.getBoundingClientRect(), f = pega.el.cloneNode(true); f.classList.add('mt-fantasma'); f.classList.remove('sel'); f.style.width = r.width + 'px'; f.style.height = r.height + 'px';
      raiz.append(f); pega.fantasma = f; pega.el.classList.add('arrastando'); try { pega.el.setPointerCapture(ev.pointerId); } catch { /* ponteiro já solto */ }
    }
    const c = raiz.getBoundingClientRect(); pega.fantasma.style.left = ev.clientX - c.left + 'px'; pega.fantasma.style.top = ev.clientY - c.top + 'px';
    const t = sobre(ev.clientX, ev.clientY), a = raiz.querySelector('.mira'); if (a !== t) { a?.classList.remove('mira'); t?.classList.add('mira'); }
  });
  raiz.addEventListener('pointerup', (ev) => {
    if (!pega || ev.pointerId !== pega.id) return;
    if (!pega.fantasma) { pega = null; return; }
    const t = sobre(ev.clientX, ev.clientY), o = pega; largar(); arrastou = true; setTimeout(() => { arrastou = false; }, 0);
    if (!t) return;
    if (o.i !== undefined) encaixar(+t.dataset.m, +t.dataset.s, +o.i);
    else if (j.trocarSlots(+o.m, +o.s, +t.dataset.s)) { mexeu = `${t.dataset.m}-${t.dataset.s}`; aoSom('encaixe'); desenhar(); }
  });
  raiz.addEventListener('pointercancel', largar);

  container.replaceChildren(raiz); desenhar();
  return raiz;
}
