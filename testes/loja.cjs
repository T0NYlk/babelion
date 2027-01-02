// Loja: compra de cada tipo, cadeado de Mãos de Ouro, prévia grande, seção preservada, cortes e alvos de toque. Uso: node testes/loja.cjs [url]
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const assert = require('node:assert/strict');
(async () => {
  const alvo = process.argv[2], srv = alvo ? null : spawn('python3', ['-m', 'http.server', '8141'], { cwd: __dirname + '/..', stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 800)); const b = await chromium.launch(), ok = (t) => console.log('ok  ' + t);
  const abrir = async (width, height, mais = {}) => {
    const c = await b.newContext({ viewport: { width, height }, hasTouch: true, isMobile: width < 700, ...mais }), p = await c.newPage(), er = []; p.on('pageerror', (e) => er.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') er.push(m.text()); });
    await p.goto(alvo || 'http://localhost:8141/'); await p.waitForFunction(() => window.app);
    const save = async (o) => { await p.evaluate(async (o) => { const S = await import('./js/save.js'); app.save = S.normalizar({ ...S.savePadrao(), ...o }); app.salvar(); app.ui.mostrar('loja'); app.ui.casca.mudou(); }, o); await p.waitForTimeout(450); };
    return { c, p, er, save, aba: async (i) => { await p.locator('.lj-pager .pg-abas [data-pg]').nth(i).click(); await p.waitForTimeout(400); }, s: (f) => p.evaluate(`(${f})(app.save)`), secao: () => p.evaluate(() => document.querySelector('.cs-loja [data-sub]').pager.indice) };
  };
  try {
    const { c, p, er, save, aba, s, secao } = await abrir(390, 844), de = { essencia: 20000, recordeAndar: 28, melhorias: { essencia: 3 }, estat: { chefes: 4 } };
    await save(de); const preco = async (l) => +(await l.locator('b').innerText()).replace(/\D/g, '');
    // Dons: todos os preços à vista e a conta certa
    const dom = p.locator('#lj-melhorar-vida'), L = await p.evaluate(async () => { const P = await import('./js/progresso.js'); return { n: P.niveisMelhoria(app.save, 'vida').map((l) => l.preco.toLocaleString('pt-BR')), falta: P.custoRestante(app.save, 'vida').toLocaleString('pt-BR') }; });
    assert.deepEqual((await dom.locator('.lj-degrau>b,.lj-placa>b').allInnerTexts()).map((t) => t.trim()), L.n); assert.ok((await dom.locator('.lj-resta').innerText()).includes(L.falta)); ok('dom mostra o preço de todos os níveis e o total que falta');
    await p.evaluate(() => { document.querySelector('.cs-loja .m-rola').scrollTop = 30; }); const b0 = dom.locator('[data-acao=melhorar]'), v0 = await preco(b0); await b0.click(); await p.waitForTimeout(350);
    assert.equal(await s('(s)=>s.melhorias.vida'), 1); assert.equal(await s('(s)=>s.essencia'), 20000 - v0); assert.equal(await dom.locator('.lj-degrau.tem').count(), 1); assert.equal(await p.evaluate(() => document.querySelector('.cs-loja .m-rola').scrollTop), 30); ok('comprar um nível desconta, marca o degrau e mantém a rolagem');
    // Cadeado
    const ouro = p.locator('#lj-melhorar-essencia'); assert.equal(await ouro.locator('[data-acao=melhorar]').count(), 0); assert.match(await ouro.locator('.lj-trava').innerText(), /5 chefes[\s\S]*4\/5/); assert.ok(await ouro.locator('.lj-degrau.tranca').count() === 5);
    await save({ ...de, estat: { chefes: 5 } }); assert.equal(await ouro.locator('.lj-trava').count(), 0); await ouro.locator('[data-acao=melhorar]').click(); await p.waitForTimeout(350); assert.equal(await s('(s)=>s.melhorias.essencia'), 4); ok('Mãos de Ouro: trancada com 4 chefes, livre com 5');
    // Runa e magia, com a seção aberta preservada
    for (const [i, acao, lista] of [[1, 'comprar', 'runasLiberadas'], [2, 'comprarMagia', 'magiasLiberadas']]) {
      await aba(i); const bt = p.locator(`.cs-loja [data-acao=${acao}]`).first(); if (!await bt.count()) { assert.ok(await p.locator('.lj-vazia').count()); ok(`${lista}: nada à venda nesta versão`); continue; }
      const id = await bt.getAttribute('data-id'), antes = await s('(s)=>s.essencia'), v = await preco(bt); await bt.click(); await p.waitForTimeout(350); assert.deepEqual(await s(`(s)=>s.${lista}`), [id]); assert.equal(await s('(s)=>s.essencia'), antes - v); assert.equal(await secao(), i); assert.match(await p.locator(`#lj-${acao}-${id}`).innerText(), /Já no sorteio/); ok(`${acao}: entra no sorteio e a seção continua aberta`);
    }
    // Aparência: prévia, compra, tirar e usar, em cada tipo
    await aba(3); for (const t of ['skin', 'rastro', 'aura', 'moldura', 'tema', 'titulo']) {
      await p.locator(`[data-tipo=${t}]`).click(); const it = p.locator('.lj-item').first(), id = await it.getAttribute('data-ver'); await it.click(); await p.waitForTimeout(350); assert.ok(await p.locator('.lj-vista').isVisible());
      if (t !== 'titulo') { const r = await p.evaluate(() => { const e = document.querySelector('[data-palco]'), d = e.getContext('2d').getImageData(0, 0, e.width, e.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return { w: e.clientWidth, n, falhou: !!e.falhou }; }); assert.ok(r.w >= 300, `${t} ${r.w}px`); assert.ok(r.n > 2000, `${t} vazio`); if (r.falhou) console.log(`--  ${id}: ainda sem desenho, mostrou o losango`); }
      assert.ok(!(await s('(s)=>s.cosmeticos')).includes(id)); await p.locator('.lj-vista [data-acao=comprarCosm]').click(); await p.waitForTimeout(350); assert.equal(await s(`(s)=>s.equipado.${t}`), id); assert.ok(await p.locator('.lj-vista').isVisible());
      const us = p.locator('.lj-vista [data-acao=equipar]'); assert.match(await us.innerText(), /Tirar/); await us.click(); await p.waitForTimeout(200); assert.equal(await s(`(s)=>s.equipado.${t}`), ''); await us.click(); await p.waitForTimeout(200); assert.equal(await s(`(s)=>s.equipado.${t}`), id);
      await p.locator('[data-anda="1"]').click(); assert.notEqual(await p.evaluate(() => document.querySelector('.cs-loja').dataset.vista), id); await p.keyboard.press('Escape'); assert.equal(await p.locator('.lj-vista').count(), 0); assert.equal(await p.evaluate(() => app.ui.nome), 'loja'); assert.equal(await secao(), 3); ok(`${t}: prévia grande, comprar, tirar, usar, vizinho e fechar`);
    }
    // Sem saldo não compra; o objetivo do topo leva ao item; sair da loja fecha a prévia
    await save({ ...de, essencia: 3, melhorias: {} }); await aba(0); await p.locator('#lj-melhorar-vida [data-acao=melhorar]').click(); assert.equal(await s('(s)=>s.essencia'), 3); const barata = await p.evaluate(async () => (await import('./js/progresso.js')).aVenda(app.save).find((x) => !x.trava).preco); assert.ok((await p.locator('.lj-prox').innerText()).includes('faltam ' + (barata - 3))); ok('sem saldo nada é comprado e o topo diz quanto falta');
    const tudo = await p.evaluate(async () => { const [D, R, M] = await Promise.all(['loja', 'runas', 'magias'].map((f) => import(`./js/dados/${f}.js`))); return { melhorias: Object.fromEntries(Object.values(D.MELHORIAS).map((m) => [m.id, m.max])), runasLiberadas: Object.values(R.RUNAS).filter((x) => x.preco).map((x) => x.id), magiasLiberadas: Object.values(M.MAGIAS).filter((x) => x.preco).map((x) => x.id) }; }); // só resta aparência, sejam quais forem os preços
    await save({ ...de, ...tudo, essencia: 3 }); await p.locator('.lj-prox').click(); await p.waitForTimeout(450); assert.equal(await p.locator('.lj-vista').count(), 1); await p.locator('.cs-barra button').nth(2).click(); await p.waitForTimeout(450); assert.equal(await p.locator('.lj-vista').count(), 0); ok('próxima compra leva ao item, e trocar de página fecha a prévia');
    assert.deepEqual(er, []); await c.close();
    // Nada corta, em três telas
    for (const [w, h] of [[320, 568], [390, 844], [1280, 800]]) {
      const { c, p, er, save, aba } = await abrir(w, h); await save({ essencia: 4818, recordeAndar: 28, melhorias: { vida: 9, essencia: 3, reroll: 2 }, estat: { chefes: 2 }, cosmeticos: ['skinLoki'], equipado: { skin: 'skinLoki' } });
      const ver = (onde) => p.evaluate((onde) => {
        const m = [], raiz = document.querySelector('.cs-loja'), P = raiz.getBoundingClientRect(), base = raiz.querySelector('.lj-vista') || raiz; if (base.scrollWidth > base.clientWidth + 1) m.push('rola para o lado');
        for (const e of base.querySelectorAll('h2,h3,p,small,strong,b,em,dd,dt,button,[data-palco]')) { const r = e.getBoundingClientRect(); if (!r.width || r.right < P.left || r.left > P.right || e.closest('.pg-longe')) continue; const n = (e.className || e.tagName) + ' ' + e.textContent.trim().slice(0, 24); if (r.left < P.left - 1 || r.right > P.right + 1) m.push('sai da página: ' + n); if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline') m.push('texto maior que a caixa: ' + n); if (e.tagName === 'BUTTON' && (r.height < 43.5 || r.width < 43.5)) m.push(`alvo de ${r.width | 0}x${r.height | 0}: ${n}`); const tam = parseFloat(getComputedStyle(e).fontSize); if (e.textContent && tam < 13) m.push('letra pequena: ' + n); }
        for (const e of base.querySelectorAll('.lj-degrau')) { const [a, b] = e.children; if (a.getBoundingClientRect().bottom > b.getBoundingClientRect().top + 1) m.push('degrau apertado ' + e.textContent); }
        const t = raiz.querySelector('.lj-linha h2').getBoundingClientRect(), v = raiz.querySelector('.lj-vista'); if (!v) { const q = document.elementFromPoint(t.left + t.width / 2, t.top + t.height / 2); if (t.top < 0 || q?.tagName !== 'H2') m.push('título coberto'); } else if (v.scrollHeight > v.clientHeight + 1) m.push('prévia não cabe: ' + v.scrollHeight + ' > ' + v.clientHeight);
        return m.map((x) => onde + ': ' + x);
      }, onde), mau = [];
      for (let i = 0; i < 4; i++) { await aba(i); mau.push(...await ver('seção ' + i)); await p.evaluate((i) => { document.querySelectorAll('.cs-loja .m-rola')[i].scrollTop = 1e5; }, i); await p.waitForTimeout(80); mau.push(...await ver('seção ' + i + ' no fim')); }
      for (const t of ['skin', 'rastro', 'aura', 'moldura', 'tema', 'titulo']) { await p.locator(`[data-tipo=${t}]`).click(); await p.waitForTimeout(60); mau.push(...await ver(t)); await p.locator('.lj-item').last().click(); await p.waitForTimeout(300); mau.push(...await ver('prévia ' + t)); await p.locator('[data-fecha]').click(); }
      assert.deepEqual([...new Set(mau)], [], `${w}x${h}`); assert.deepEqual(er, []); await c.close(); ok(`${w}x${h}: nada corta, título à vista, alvos de 44px`);
    }
    // Movimento reduzido: a prévia é um quadro parado
    const q = await abrir(390, 844, { reducedMotion: 'reduce' }); await q.save({ essencia: 500 }); await q.aba(3); await q.p.locator('[data-tipo=aura]').click(); await q.p.locator('.lj-item').first().click(); await q.p.waitForTimeout(400); const foto = () => q.p.evaluate(() => document.querySelector('[data-palco]').toDataURL()), f1 = await foto(); await q.p.waitForTimeout(300); assert.equal(await foto(), f1); assert.deepEqual(q.er, []); ok('movimento reduzido: prévia parada');
  } finally { await b.close(); srv?.kill(); }
})().catch((e) => { console.error(e); process.exit(1); });
