// Telas fora do combate, com toque de verdade (CDP): deslize troca, rolagem rola, botão é botão, nada se sobrepõe.
// Uso: node testes/telas.cjs [url]. Sem url, sobe um servidor local. Precisa de Playwright global.
const { chromium } = require('playwright'), { spawn } = require('child_process'), assert = require('assert/strict'), path = require('path');
const SAVE = { versao: 3, essencia: 99740, recordeAndar: 128, favor: { loki: 34, iansa: 160 }, runasLiberadas: [], melhorias: { vida: 1 }, vistos: [], conquistas: [], tutorial: ['mover', 'dash', 'montagem', 'escada'], ultimaFala: {}, encontros: {}, ultimaRun: { deus: 'quetzalcoatl', andar: 14, motivo: 'morte', comentada: true }, estat: { runs: 1234, mortes: 9, saidas: 4, abates: 5120, tempo: 20400, chefes: 9, missoes: {} } };
let url = process.argv[2], srv, b; const ok = (t) => console.log('ok  ' + t);
async function abrir(w, h, save = SAVE) {
  const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true }), p = await c.newPage(), erros = []; p.on('pageerror', (e) => erros.push(e.message));
  await p.addInitScript((s) => { if (!sessionStorage.x) { sessionStorage.x = 1; localStorage.setItem('torre-assiste-save-v1', JSON.stringify(s)); } }, save);
  await p.goto(url); await p.waitForSelector('[data-acao=jogar]'); await p.waitForTimeout(500); const cdp = await c.newCDPSession(p);
  const toque = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  const arrastar = async (x0, y0, x1, y1, { passos = 9, ms = 16 } = {}) => { await toque('touchStart', x0, y0); for (let i = 1; i <= passos; i++) { await toque('touchMove', x0 + (x1 - x0) * i / passos, y0 + (y1 - y0) * i / passos); await p.waitForTimeout(ms); } await toque('touchEnd'); await p.waitForTimeout(480); };
  return { p, c, erros, arrastar, nome: () => p.evaluate(() => app.ui.nome) };
}
(async () => {
  if (!url) { srv = spawn('python3', ['-m', 'http.server', '8307'], { cwd: path.join(__dirname, '..'), stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 900)); url = 'http://localhost:8307/'; }
  b = await chromium.launch();
  // 1) Início: nada cortado, nada por cima de nada
  for (const [w, h] of [[390, 844], [360, 640], [320, 568]]) {
    const { p, c, erros } = await abrir(w, h);
    const r = await p.evaluate(() => {
      const ret = (e) => { const q = e.getBoundingClientRect(); return { x: q.left, y: q.top, r: q.right, b: q.bottom }; }, rola = document.querySelector('.in-rola'), falhas = [];
      const bate = (a, c) => a.x < c.r - 1 && c.x < a.r - 1 && a.y < c.b - 1 && c.y < a.b - 1, um = (s) => document.querySelector(s);
      const blocos = ['.in-palco .logo', '.in-palco header p', '.in-palco .t-mudo', '.in-numeros li:nth-child(1)', '.in-numeros li:nth-child(2)', '.in-numeros li:nth-child(3)', '.in-obj', '.in-fila', '.in-favor'].map((s) => [s, ret(um(s))]);
      blocos.forEach(([s, a], i) => { if (a.x < -1 || a.r > innerWidth + 1) falhas.push('sai da tela: ' + s); blocos.slice(i + 1).forEach(([t, c]) => { if (bate(a, c)) falhas.push(s + ' x ' + t); }); });
      const pe = ret(um('.in-pe')), barra = ret(um('.cs-barra')), area = ret(rola); if (bate(pe, barra)) falhas.push('jogar x barra'); if (area.b > pe.y + 1) falhas.push('conteúdo x jogar'); if (barra.b > innerHeight + 1) falhas.push('barra cortada');
      for (const e of document.querySelectorAll('.in-deus.at strong,.in-numeros b,.in-numeros span,.in-obj strong,.in-obj p,.in-jogar,.cs-barra span')) if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') falhas.push('texto cortado: ' + e.textContent);
      if (rola.scrollWidth > rola.clientWidth + 1) falhas.push('rola de lado'); rola.scrollTop = 1e5; if (ret(um('.in-favor')).b > pe.y + 1) falhas.push('fim do conteúdo inalcançável'); return falhas;
    });
    assert.deepEqual(r, [], `${w}x${h}`); assert.deepEqual(erros, []); await c.close(); ok(`início ${w}x${h}: sem sobreposição nem corte`);
  }
  const { p, erros, arrastar, nome } = await abrir(360, 640);
  // 2) Casca: horizontal troca e a barra acompanha; vertical rola e não troca
  await arrastar(300, 110, 60, 116); assert.equal(await nome(), 'loja'); assert.equal(await p.locator('.cs-barra [aria-selected=true]').textContent(), 'Loja'); ok('deslizar leva do Início à Loja e a barra acompanha');
  const y = () => p.evaluate(() => document.querySelector('.cs-loja .m-rola').scrollTop); await arrastar(180, 500, 190, 200); assert.ok(await y() > 150, 'rolou ' + await y()); assert.equal(await nome(), 'loja'); ok('arrasto vertical rola a loja sem trocar de página');
  // 3) Botão: arrastar por cima não compra; tocar compra
  await p.evaluate(() => { document.querySelector('.cs-loja .m-rola').scrollTop = 0; }); await p.waitForTimeout(300); const bt = await p.locator('.cs-loja [data-acao=melhorar]').first().boundingBox(), cx = bt.x + bt.width / 2, cy = bt.y + bt.height / 2, nv = () => p.evaluate(() => app.save.melhorias.vida);
  await arrastar(cx, cy, cx - 34, cy); assert.equal(await nv(), 1); assert.equal(await nome(), 'loja'); await p.touchscreen.tap(cx, cy); await p.waitForTimeout(300); assert.equal(await nv(), 2); ok('botão não dispara depois de arrastar e funciona ao toque');
  assert.equal(await p.evaluate(async () => { const { RUNAS } = await import('./js/dados/runas.js'); return [...document.querySelectorAll('.cs-loja [data-acao=comprar]')].filter((e) => RUNAS[e.dataset.id].deus).length; }), 0); ok('nenhuma runa de deus à venda');
  // 4) Aninhado: o de dentro consome até a ponta, depois o de fora assume
  await p.locator('.cs-barra button', { hasText: 'Feitos' }).tap(); await p.waitForTimeout(500); const sub = () => p.evaluate(() => document.querySelector('.cs-estatisticas [data-sub]').pager.indice);
  await arrastar(300, 300, 60, 300); assert.equal(await sub(), 1); assert.equal(await nome(), 'estatisticas'); await arrastar(300, 300, 60, 300); assert.equal(await nome(), 'config'); ok('páginas aninhadas: dentro primeiro, na ponta passa para fora');
  // 5) Carrossel: deslizar escolhe, tocar abre o pacto naquele deus; no pacto, deslizar troca o deus
  await p.locator('.cs-barra button', { hasText: 'Início' }).tap(); await p.waitForTimeout(500); await p.evaluate(() => { document.querySelector('.in-rola').scrollTop = 1e5; }); await p.waitForTimeout(200); const car = await p.locator('.in-fila').boundingBox(), fav = () => p.locator('.in-favor').textContent(), antes = await fav();
  await arrastar(290, car.y + 45, 90, car.y + 47, { ms: 30 }); await p.waitForTimeout(500); assert.equal(await nome(), 'titulo'); assert.notEqual(await fav(), antes); assert.equal(await p.evaluate(() => { const f = document.querySelector('.in-fila'), r = f.querySelector('.at').getBoundingClientRect(); return Math.abs((r.left + r.right) / 2 - innerWidth / 2) < 3; }), true, 'encaixou no meio'); ok('carrossel dos deuses rola com o dedo, encaixa e não troca de tela');
  assert.deepEqual(await p.evaluate(async () => { const f = document.querySelector('.in-fila'), L = []; for (const b of f.children) { f.scrollTo({ left: b.offsetLeft - f.children[0].offsetLeft, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 60)); const r = document.createRange(); r.selectNodeContents(b.querySelector('strong')); const q = r.getBoundingClientRect(), c = b.getBoundingClientRect(); if (q.left < c.left || q.right > c.right || !b.classList.contains('at')) L.push(b.dataset.id); } f.scrollTo({ left: f.children[3].offsetLeft - f.children[0].offsetLeft, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 120)); return L; }), []); ok('os doze nomes aparecem inteiros no carrossel');
  const id = await p.locator('.in-deus.at').getAttribute('data-id'); await p.locator('.in-deus.at').tap(); await p.waitForTimeout(700); assert.equal(await nome(), 'pacto'); assert.equal(await p.evaluate(() => app.ui.sel), id);
  await arrastar(280, 120, 80, 124); const outro = await p.evaluate(() => app.ui.sel); assert.notEqual(outro, id); assert.equal(await p.locator('.p-deus[aria-pressed=true]').getAttribute('data-id'), outro); ok('tocar num deus abre o pacto nele; deslizar no pacto troca o deus');
  // Pacto: só a linha fixa, inteira, sem fala nem nada por cima do que se lê
  for (const [w, h] of [[390, 844], [320, 568]]) {
    const { p: r, c, erros: er } = await abrir(w, h); await r.evaluate(() => app.ui.mostrar('pacto'));
    const f = await r.evaluate(async () => { const { PATROCINADORES: P } = await import('./js/dados/patrocinadores.js'), L = [], um = (s) => document.querySelector(s), ret = (e) => e.getBoundingClientRect();
      for (const id of Object.keys(P)) { app.ui.selecionar(id); await new Promise((r) => setTimeout(r, 330)); const l = um('.p-linha'); if (l.textContent !== P[id].linha) L.push(id + ' linha'); if (l.scrollWidth > l.clientWidth + 1 || ret(l).bottom > ret(um('.p-deus[aria-pressed=true]')).top + 1) L.push(id + ' linha cortada');
        if (um('[data-fala],blockquote') || um('.t-pacto').textContent.includes(P[id].titulo)) L.push(id + ' fala'); const li = [...document.querySelectorAll('.p-painel li')], fv = ret(um('.p-favor')); if (ret(li.at(-1)).bottom > fv.top + 1 || fv.bottom > ret(um('[data-acao=firmar]')).top + 1) L.push(id + ' sobreposto'); } return L; });
    assert.deepEqual(f, [], `pacto ${w}x${h}`); assert.deepEqual(er, []); await c.close(); ok(`pacto ${w}x${h}: linha fixa inteira nos doze deuses, nada sobreposto`);
  }
  // 6) Ajustes na pausa não perde a run; fim em três páginas
  await p.evaluate(() => { app.novaRun('loki'); const j = app.jogo; j.telas.length = 0; app.sincronizarTela(); app.ui.pausar(); }); await p.waitForTimeout(400); await p.locator('#telas [data-id=config]').tap(); await p.waitForTimeout(400); assert.equal(await nome(), 'config'); await p.locator('#telas [data-acao=voltar]').tap(); await p.waitForTimeout(300); assert.equal(await nome(), 'pausa'); assert.ok(await p.evaluate(() => !!app.jogo && !app.jogo.fim)); ok('ajustes abre da pausa e volta à mesma run');
  await p.evaluate(() => { app.ui.alternarPausa(); app.jogo.telas.length = 0; app.ui.feitos.push({ nome: 'Mil Sombras', desc: 'Some 1.000 abates.' }); app.jogo.terminar('morte'); }); await p.waitForFunction(() => app.ui.nome === 'fim'); await p.waitForTimeout(700);
  assert.match(await p.locator('.fm-feitos').textContent(), /Mil Sombras/); assert.equal(await p.locator('#feitos .feito').count(), 0); assert.equal(await p.locator('.t-fim [data-fala]').count(), 0); assert.ok(await p.evaluate(() => document.querySelector('.fm-topo .rt-figura').getBoundingClientRect().top >= document.querySelector('.t-fim .pg-abas').getBoundingClientRect().bottom - 8)); ok('resumo: conquista dentro da página, fala inteira e cabeça do deus abaixo das abas');
  await p.evaluate(() => { document.querySelector('.t-fim .m-rola').scrollTop = 0; }); const pg = () => p.locator('.t-fim .pg-abas [aria-selected=true]').textContent();
  assert.equal(await pg(), 'Resumo'); await arrastar(300, 380, 60, 380); assert.equal(await pg(), 'Dano por magia'); await arrastar(300, 380, 60, 380); assert.equal(await pg(), 'Missão e favor'); ok('resumo da run desliza pelas três páginas');
  // 7) Nível e eventos cabem em 320×568
  const q = await abrir(320, 568); await q.p.evaluate(() => { app.novaRun('loki'); const j = app.jogo; j.rerolls = 2; j.ganharXp(j.xpProx); }); await q.p.waitForTimeout(500);
  const cabe = (n) => q.p.evaluate(() => { const s = document.querySelector('.t-nivel'), e = [...s.querySelectorAll('.escolha,.n-trocar,h2')].map((x) => x.getBoundingClientRect()); return { topo: Math.min(...e.map((r) => r.top)), base: Math.max(...e.map((r) => r.bottom)), sobra: s.scrollHeight - s.clientHeight }; }).then((r) => assert.ok(r.topo >= 0 && r.base <= 568 && r.sobra <= 1, n + JSON.stringify(r)));
  await cabe('nível'); await q.p.locator('[data-acao=trocar]').tap(); await q.p.waitForTimeout(500); assert.match(await q.p.locator('[data-acao=trocar]').textContent(), /\(1\)/); await cabe('nível trocado');
  for (const t of ['mercador', 'altar', 'fonte']) { await q.p.evaluate(async (t) => { const E = await import('./js/eventos.js'), j = app.jogo; j.telas.length = 0; j.concluirTela(); j.essencia = 45; j.irParaAndar(3); j.telas.length = 0; j.concluirTela(); j.jogador.vida = 80; E.iniciarEvento(j, t); j.jogador.x = j.evento.x; j.jogador.y = j.evento.y; }, t); await q.p.waitForFunction(() => app.ui.nome === 'evento', null, { timeout: 9000 }); await q.p.waitForTimeout(400); await cabe(t); }
  // 8) Quatro cartões, alvos de toque, montagem só com runa nova, carimbo, arena escondida, ajuda e sair pela pausa
  const CHEIO = structuredClone(SAVE); CHEIO.melhorias = { vida: 1, reroll: 6 };
  for (const [w, h] of [[390, 844], [320, 568]]) {
    const { p: r, c, erros: er } = await abrir(w, h, CHEIO), e = (ms) => r.waitForTimeout(ms), tela = () => r.evaluate(() => app.ui.nome), toca = async (s) => { await r.locator(s).first().tap(); await e(450); };
    const arena = () => r.evaluate(() => getComputedStyle(document.querySelector('#tela')).visibility);
    // Mede o que o dedo alcança: a caixa do controle (ou a do rótulo que o envolve).
    const alvos = async (n) => { const f = await r.evaluate(() => { const l = []; for (const x of document.querySelectorAll('button,a[href],input:not([type=file]),textarea,select,[role=button],[role=tab],[data-acao]')) { if (!x.checkVisibility({ visibilityProperty: true }) || x.closest('[inert]')) continue; const q = (x.closest('label') || x).getBoundingClientRect(); if (Math.min(q.width, q.height) < 43.5) l.push(`${x.className || x.tagName}[${x.dataset.acao || ''}] ${q.width.toFixed(0)}x${q.height.toFixed(0)}`); } return [...new Set(l)]; }); assert.deepEqual(f, [], `${n} ${w}x${h}`); };
    for (const t of ['titulo', 'loja', 'codex', 'estatisticas', 'config']) { await r.evaluate((t) => app.ui.mostrar(t), t); await e(650); assert.equal(await arena(), 'hidden', t); await alvos(t); }
    await r.evaluate(() => app.ui.mostrar('pacto')); await e(700); assert.equal(await arena(), 'hidden'); await alvos('pacto');
    await r.evaluate(() => { const o = app.novaRun; app.novaRun = function (...a) { window.fimT = performance.now(); return o.apply(this, a); }; document.querySelector('[data-acao=firmar]').addEventListener('click', () => { window.iniT = performance.now(); }); });
    await r.locator('[data-acao=firmar]').tap(); await e(120); assert.equal(await r.locator('.carimbo').count(), 1); await r.waitForFunction(() => window.fimT); const ms = await r.evaluate(() => fimT - iniT); assert.ok(ms > 600 && ms <= 960, 'carimbo ' + ms); await e(300); assert.equal(await arena(), 'visible');
    await r.evaluate(() => { const j = app.jogo; j.telas.length = 0; j.concluirTela(); app.sincronizarTela(); }); await e(200); await alvos('run');
    await r.evaluate(() => { const j = app.jogo; j.ganharXp(j.xpProx); }); await e(600); assert.equal(await r.locator('.escolha').count(), 4); await alvos('nível');
    const q4 = await r.evaluate(() => { const s = document.querySelector('.t-nivel'), x = [...s.querySelectorAll('.escolha,.n-trocar,h2')].map((a) => a.getBoundingClientRect()); return [Math.min(...x.map((a) => a.top)), Math.max(...x.map((a) => a.bottom)), s.scrollHeight - s.clientHeight]; }); assert.ok(q4[0] >= 0 && q4[1] <= h && q4[2] <= 1, 'quatro cartões ' + q4);
    const escolher = async (tipo) => { for (let i = 0; i < 60; i++) { const k = await r.evaluate((t) => app.ui.ops.findIndex((o) => o.tipo === t), tipo); if (k >= 0) { await e(350); await r.locator('.escolha').nth(k).tap(); await e(500); return; } await r.evaluate(() => app.ui.mostrar('nivel')); } assert.fail('não sorteou ' + tipo); };
    await escolher('runa'); assert.equal(await tela(), 'montagem', 'runa nova abre a montagem');
    await alvos('montagem'); await toca('.mt-voltar'); await r.evaluate(() => { const j = app.jogo; j.telas.length = 0; j.concluirTela(); j.ganharXp(j.xpProx); app.sincronizarTela(); }); await e(450);
    assert.ok(await r.evaluate(() => app.jogo.runas.length) > 0); await escolher('magia'); assert.notEqual(await tela(), 'montagem', 'magia nova não abre a montagem');
    await r.evaluate(() => { const j = app.jogo; j.telas.length = 0; j.concluirTela(); app.sincronizarTela(); j.irParaAndar(2); }); await r.waitForFunction(() => app.ui.nome === 'missao'); await e(500); await alvos('missão'); await toca('.ms-op.facil');
    await r.evaluate(() => { const j = app.jogo; j.telas.length = 0; j.concluirTela(); app.sincronizarTela(); app.ui.pausar(); }); await e(450); await alvos('pausa');
    await toca('.pz-acoes [data-acao=montar]'); assert.equal(await tela(), 'montagem'); await toca('.mt-voltar'); assert.equal(await tela(), 'pausa', 'a montagem aberta na pausa volta à pausa');
    await toca('[data-acao=ajuda]'); await alvos('ajuda'); assert.ok(await r.locator('.t-ajuda .aj-lista li').count() > 10); await toca('[data-acao=fecharAjuda]'); assert.equal(await r.locator('.t-ajuda').count(), 0); assert.equal(await tela(), 'pausa');
    await toca('[data-acao=sairTitulo]'); assert.equal(await tela(), 'pausa', 'pede confirmação'); await toca('[data-acao=sairTitulo]'); await r.waitForFunction(() => app.ui.nome === 'fim'); await e(600); await alvos('fim'); assert.equal(await arena(), 'hidden');
    const txt = await r.locator('.t-fim').textContent(); assert.match(txt, /Subida interrompida/); assert.doesNotMatch(txt, /A torre venceu|perdida|morreu/); assert.equal(await r.locator('.t-fim .pg-abas [data-pg]').count(), 3);
    assert.deepEqual(er, []); await c.close(); ok(`${w}x${h}: 4 cartões, alvos de 44px, montagem, carimbo (${Math.round(ms)} ms), arena, ajuda e sair pela pausa`);
  }
  ok('nível (com trocar opções) e eventos cabem em 320x568'); assert.deepEqual([...erros, ...q.erros], []); ok('sem erros de página');
})().catch((e) => { console.error(e); process.exitCode = 1; }).finally(async () => { await b?.close(); srv?.kill(); });
