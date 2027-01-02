// Exportar, copiar, colar e importar pela interface. Uso: node testes/importar.cjs [url]
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const assert = require('node:assert/strict');
(async () => {
  const alvo = process.argv[2], srv = alvo ? null : spawn('python3', ['-m', 'http.server', '8331'], { cwd: __dirname + '/..', stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 800)); const b = await chromium.launch(), er = [];
  try {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, permissions: ['clipboard-read', 'clipboard-write'] }), p = await c.newPage(); p.on('pageerror', (e) => er.push(e.message));
    await p.goto(alvo || 'http://localhost:8331/'); await p.waitForFunction(() => window.app); const ag = (a) => p.locator(`[data-acao=${a}]:visible`).first(), abrir = async () => { await p.evaluate(() => app.ui.mostrar('config')); await p.waitForTimeout(600); }, aviso = () => p.locator('.g-aviso-save').innerText();
    await p.evaluate(() => { const s = app.save; s.essencia = 4818; s.recordeAndar = 28; s.runasLiberadas = ['fratura']; s.melhorias = { vida: 8 }; app.salvar(); });
    await abrir(); await ag('exportar').click(); await ag('copiar').click(); await p.waitForTimeout(200); const t = await p.evaluate(() => navigator.clipboard.readText()), antes = await p.evaluate(() => JSON.stringify(app.save));
    await p.evaluate(() => { app.save.essencia = 1; app.save.recordeAndar = 1; }); // se a importação não trocar o save, o teste percebe
    const conferir = async (txt) => { await ag('importar').click(); await p.locator('[data-save] textarea').fill(txt); await ag('confirmarImportar').click(); await p.waitForTimeout(150); return aviso(); };
    assert.match(await conferir(t.slice(0, -60)), /Copiar/); assert.match(await conferir(t.slice(0, t.lastIndexOf('.'))), /andar 28.*soma de conferência/); await p.waitForTimeout(900); assert.match(await conferir('oi'), /BABELION1/); assert.match(await conferir(''), /Cole/); console.log('ok  cortado, estranho e vazio: recusados com o motivo');
    assert.match(await conferir(t.slice(0, 50) + '\u200B' + t.slice(50) + '\n.'), /andar 28, 4\.818/); console.log('ok  código com sujeira da colagem é aceito');
    await ag('importar').click(); await p.locator('[data-save] textarea').click(); await p.keyboard.press('Control+V'); await ag('confirmarImportar').click(); await p.waitForTimeout(900); await ag('confirmarImportar').click(); await p.waitForTimeout(500);
    assert.equal(await p.evaluate(() => JSON.stringify(app.save)), antes); await p.reload(); await p.waitForFunction(() => window.app); assert.equal(await p.evaluate(() => app.save.essencia), 4818); console.log('ok  exportar, copiar, colar e importar devolve tudo, e sobrevive ao recarregar');
    assert.deepEqual(er, []); console.log('ok  sem erros de página');
  } finally { await b.close(); srv?.kill(); }
})().catch((e) => { console.error(e); process.exit(1); });
