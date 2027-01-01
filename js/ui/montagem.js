// Tela de montagem: encaixar runas nos slots das magias. Toque, ou arraste (slot ↔ slot da mesma magia; inventário → slot).
import { RUNAS } from '../dados/runas.js';
import { descrever } from '../runas.js';

// --- Ícones (SVG 24x24, currentColor) -----------------------------------------
const svg = (d, cls) => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const P = (d, cheio) => `<path d="${d}"${cheio ? ' fill="currentColor"' : ''}/>`;
const C = (x, y, r, cheio) => `<circle cx="${x}" cy="${y}" r="${r}"${cheio ? ' fill="currentColor"' : ''}/>`;
const ICONES_RUNA = {
  dividir: P('M12 21v-7M12 14 6 7M12 14l6-7') + P('M4 9V4h5zM20 9V4h-5z', 1),
  ricochete: P('M3 6l8 12 6-9') + P('M14 7l6-3-1 7z', 1) + P('M6 21h10'),
  perfurar: P('M2 12h14') + P('M15 7l7 5-7 5z', 1) + P('M9 5v4M9 15v4'),
  perseguir: P('M4 20C4 11 9 7 14 7') + P('M12 3l6 4-6 4z', 1) + C(19, 17, 3) + C(19, 17, .6, 1),
  ampliar: C(12, 12, 3.2, 1) + P('M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4'),
  acelerar: P('M4 5l7 7-7 7M12 5l7 7-7 7'),
  rastro: C(18, 6, 3.2, 1) + C(12, 12, 2.3) + C(7.4, 16.6, 1.6) + C(4, 20, .7, 1),
  explodir: P('M12 2l2.4 6L20 5l-2.6 5.6L22 13l-5.600 1.600L18 21l-6-3.600L6 21l1.600-6.400L2 13l4.600-2.400L4 5l5.600 3z') + C(12, 12.6, 1.8, 1),
  prisao: P('M12 2l8.700 5v10L12 22l-8.700-5V7z') + P('M12 2v20M3.300 7l17.400 10M20.700 7 3.300 17') + C(12, 12, 2, 1),
  queimadura: P('M12 2c1 5 6 6.500 6 12a6 6 0 0 1-12 0c0-3 2-4 2.500-7C10.500 8 11.500 6 12 2z') + P('M12 13c.5 2 2 2.300 2 4a2 2 0 0 1-4 0c0-1.700 1.500-2 2-4z', 1),
  vendaval: P('M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7a2 2 0 1 1-2 2'),
  ilusao: P('M12 3l6.500 4v6c0 4-3 6.500-6.500 8-3.500-1.500-6.500-4-6.500-8V7z') + P('M12 3v18') + P('M14.500 11.500h1.500M8 11.500h1.500M9 16c1 .8 2 1 3 1'),
  tormenta: P('M7 11a4 4 0 0 1 .5-8 5 5 0 0 1 9 1.500A3.500 3.500 0 0 1 17 11') + P('M13 9l-4.500 6.500H12L10.500 22l5.500-8h-3.500z', 1),
  atraso: P('M6 3h12M6 21h12M7.500 3c0 5 4.500 6 4.500 9s-4.500 4-4.500 9M16.500 3c0 5-4.500 6-4.500 9s4.500 4 4.500 9') + P('M9.500 20.500c.5-2.500 2-3 2.500-4 .5 1 2 1.500 2.500 4z', 1),
  // >>> NÍVEL 3
  eco: C(6, 12, 2.500, 1) + P('M11 7a7 7 0 0 1 0 10M15 4.500a11 11 0 0 1 0 15M19 2.500a15.500 15.500 0 0 1 0 19'),
  fragmentar: P('M12 9l2.500 3-2.500 3-2.500-3z', 1) + P('M12 6V2M7.500 15.500 4 19M16.500 15.500 20 19') + P('M12 1l1.800 3h-3.600zM3 20.500l.6-3.600 2.800 2.800zM21 20.500l-.6-3.600-2.800 2.800z', 1),
  drenar: P('M12 2c4 5.500 6.500 8.500 6.500 12.500a6.500 6.500 0 0 1-13 0C5.500 10.500 8 7.500 12 2z') + P('M12 11v7M8.500 14.500h7'),
  crescer: C(5, 19, 1.300, 1) + C(9.500, 14.500, 2.300, 1) + C(16, 8, 4.500) + C(16, 8, 1.500, 1),
  // <<< NÍVEL 3
};
const ICONES_MAGIA = {
  dardo: P('M4 20L14 10') + P('M21 3l-3.500 10L11 6.500z', 1) + P('M4 15v5h5'),
  nova: C(12, 12, 3, 1) + C(12, 12, 7) + P('M12 1v2M12 21v2M1 12h2M21 12h2M4.200 4.200l1.400 1.400M18.400 18.400l1.400 1.400M4.200 19.800l1.400-1.400M18.400 5.600l1.400-1.400'),
  orbita: C(12, 12, 2, 1) + C(12, 12, 8) + P('M12 1l2.500 3-2.500 3-2.500-3zM12 17l2.500 3-2.500 3-2.500-3z', 1),
  corrente: P('M14 2L6 12h5l-2 10 9-12h-6z', 1),
  teia: P('M12 2v20M3.300 7l17.400 10M20.700 7L3.300 17') + P('M12 5l6 3.500v7L12 19l-6-3.500v-7zM12 9l2.600 1.500v3L12 15l-2.600-1.500v-3z'),
  circulo: C(12, 12, 4.500, 1) + C(12, 12, 9) + P('M12 3v2M12 19v2M3 12h2M19 12h2'),
  laminas: P('M3 8c6-6 14-5 18 1-5-3-11-3-18-1z', 1) + P('M3 17c5-5 11-5 15 0-4-2-9-2-15 0z', 1),
  espelhos: P('M7 3l4 3v10l-4 5-4-5V6zM17 3l4 3v10l-4 5-4-5V6z') + C(7, 10, 1.500, 1) + C(17, 10, 1.500) + P('M5.500 14h3M15.500 14h3'),
  tempestade: P('M6.500 9.500a3.500 3.500 0 0 1 .5-7 5 5 0 0 1 9.500 1 3 3 0 0 1 1 6') + P('M9 8l-3.500 6H8l-1.500 7 5-8.500H9zM17 11l-3 5h2l-1 5.500 4-7h-2z', 1),
  ampulheta: P('M5 2h14M5 22h14M7 2c0 6 5 6.500 5 10S7 16 7 22M17 2c0 6-5 6.500-5 10s5 4 5 10') + P('M9 21.500c.5-3.500 2.500-4 3-5.500.5 1.500 2.500 2 3 5.500zM9 5.500h6L12 10z', 1),
  // >>> NÍVEL 3
  meteoro: C(8.500, 15.500, 5.500) + C(8.500, 15.500, 2, 1) + P('M12 9l7-7M15 12.500l6-6M9 7l4-4'),
  espinhos: P('M12 1l2 8h-4zM12 23l2-8h-4zM1 12l8 2v-4zM23 12l-8 2v-4z', 1) + C(12, 12, 1.500),
  dreno: C(5, 19, 2.800, 1) + C(19, 5, 3) + P('M7 17c1-4 3.500-2 5-5s4-1 5-5'),
  chuva: P('M3 14C4 6 11 2 16 6') + P('M16 9l2 4-2 4-2-4zM9 13l1.700 3.300L9 20l-1.700-3.700zM20.500 15l1.500 3-1.500 3.500-1.500-3.500z', 1),
  // <<< NÍVEL 3
};
const GENERICO = P('M12 2l8 10-8 10-8-10z') + C(12, 12, 2.5, 1);
export const iconeRuna = (id) => svg(ICONES_RUNA[id] ?? GENERICO, 'icone icone-runa');
export const iconeMagia = (id) => svg(ICONES_MAGIA[id] ?? GENERICO, 'icone icone-magia');

const DICA_EVENTO = 'O que vem depois de uma runa de evento vale só a partir dele.';

// Garante o estilo mesmo se a página não o tiver ligado no <head>.
function garantirEstilo() {
  if (document.querySelector('link[href*="montagem.css"]')) return;
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('../../css/montagem.css', import.meta.url).href; document.head.append(l);
}

export function montarTelaMontagem(container, j, { aoFechar = () => {}, aoSom = () => {} } = {}) {
  garantirEstilo();
  let sel = -1, mexeu = ''; // sel = índice em j.runas; mexeu = "m-s" do slot recém-alterado
  const raiz = document.createElement('section'); raiz.className = 'montagem'; raiz.setAttribute('aria-label', 'Montagem');
  raiz.innerHTML = `<header class="mt-topo"><h2>Montagem</h2><p>A ordem importa: leia da esquerda para a direita.</p></header>
    <div class="mt-lista"></div>
    <footer class="mt-base"><div class="mt-info" aria-live="polite"></div><div class="mt-inv" role="group" aria-label="Runas livres"></div><button type="button" class="mt-voltar">Voltar à torre</button></footer>`;
  const lista = raiz.querySelector('.mt-lista'), info = raiz.querySelector('.mt-info'), inv = raiz.querySelector('.mt-inv');

  const htmlSlot = (m, im, s) => {
    const id = m.slots[s], r = id && RUNAS[id], alvo = sel >= 0 ? ' alvo' : '', novo = mexeu === `${im}-${s}` ? ' novo' : '';
    if (!r) return `<button type="button" class="mt-slot vazio${alvo}" data-m="${im}" data-s="${s}" aria-label="Slot ${s + 1} de ${m.def.nome}, vazio"><i>${s + 1}</i></button>`;
    return `<button type="button" class="mt-slot${alvo}${novo}${r.evento ? ' evento' : ''}" style="--c:${r.cor}" data-m="${im}" data-s="${s}" aria-label="Slot ${s + 1} de ${m.def.nome}: ${r.nome}${r.evento ? ', runa de evento' : ''}">${iconeRuna(id)}<b>${r.nome}</b></button>`;
  };
  const htmlMagia = (m, im) => {
    let depois = false, slots = '';
    for (let s = 0; s < m.slots.length; s++) { if (s) slots += `<span class="mt-seta${depois ? ' depois' : ''}" aria-hidden="true">→</span>`; slots += htmlSlot(m, im, s); if (RUNAS[m.slots[s]]?.evento) depois = true; }
    return `<article class="mt-cartao" style="--cm:${m.def.cor}"><div class="mt-dentro"><h3>${iconeMagia(m.id)}<span>${m.def.nome}</span><em>Nível ${m.nivel}</em></h3><div class="mt-slots">${slots}</div><p class="mt-desc">${descrever(m.def, m.slots)}</p></div></article>`;
  };
  function desenhar() {
    if (sel >= j.runas.length) sel = -1;
    const rolagem = lista.scrollTop, rolagemInv = inv.scrollLeft;
    lista.innerHTML = j.magias.map(htmlMagia).join('');
    inv.innerHTML = j.runas.length ? j.runas.map((id, i) => { const r = RUNAS[id]; return `<button type="button" class="mt-runa${i === sel ? ' sel' : ''}${r.evento ? ' evento' : ''}" style="--c:${r.cor}" data-i="${i}" aria-pressed="${i === sel}" aria-label="${r.nome}${r.evento ? ', runa de evento' : ''}">${iconeRuna(id)}<b>${r.nome}</b></button>`; }).join('')
      : '<p class="mt-nada">Nenhuma runa livre. Toque num slot para soltar a runa dele.</p>';
    const r = sel >= 0 ? RUNAS[j.runas[sel]] : null;
    info.innerHTML = r ? `<p><strong style="color:${r.cor}">${r.nome}</strong>${r.evento ? '<span class="mt-selo">evento</span>' : ''} ${r.desc}</p><p class="mt-dica">${r.evento ? DICA_EVENTO : 'Toque num slot para encaixar.'}</p>`
      : `<p>${j.runas.length ? 'Toque numa runa e depois num slot.' : 'Arraste um slot sobre outro para trocar a ordem.'}</p><p class="mt-dica"><span class="mt-selo">evento</span> ${DICA_EVENTO}</p>`;
    lista.scrollTop = rolagem; inv.scrollLeft = rolagemInv; mexeu = '';
  }
  const encaixar = (im, s, i) => { if (j.encaixar(im, s, i)) { sel = -1; mexeu = `${im}-${s}`; aoSom('encaixe'); desenhar(); } };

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
