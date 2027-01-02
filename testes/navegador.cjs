// Ponta a ponta no Chromium emulando um celular: critérios de aceite. Uso: node testes/navegador.cjs [url] [pasta de capturas]
// Precisa de Playwright instalado globalmente; sem url, sobe um servidor local.
const { chromium, devices } = require('playwright'); const { spawn } = require('child_process'); const assert = require('assert/strict'); const path = require('path');
const pasta = process.argv[3]; let url = process.argv[2], srv;
(async () => {
  if (!url || url === '-') { srv = spawn('python3', ['-m', 'http.server', '8177'], { cwd: path.join(__dirname, '..'), stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 900)); url = 'http://localhost:8177/'; }
  const b = await chromium.launch(), ctx = await b.newContext({ ...devices['Pixel 7'], deviceScaleFactor: 1 }), p = await ctx.newPage(), erros = (global.erros = []);
  p.on('pageerror', (e) => erros.push(e.message)); p.on('console', (m) => m.type() === 'error' && erros.push(m.text() + ' ' + (m.location()?.url || ''))); p.on('response', (r) => r.status() >= 400 && erros.push(r.status() + ' ' + r.url()));
  const foto = (n) => (pasta ? p.screenshot({ path: path.join(pasta, `e2e_${n}.png`) }) : null), ok = (t) => console.log('ok  ' + t), espera = (ms) => p.waitForTimeout(ms);
  const tocar = async (sel) => { await espera(420); await p.locator(sel).first().tap(); await espera(120); };
  const estado = () => p.evaluate(() => { const j = app.jogo; return { tela: app.ui.nome, andar: j?.andar.n, fim: j?.fim, vida: j?.jogador.vida, magias: j?.magias.map((m) => ({ id: m.id, slots: m.slots })), runas: j?.runas, missao: j?.missao, ess: j?.essencia, mult: j?.multEssencia }; });
  await p.goto(url); await p.waitForSelector('[data-acao=jogar]'); await foto('titulo'); await tocar('[data-acao=jogar]');
  // Pacto: tocar em cartões só troca a área de destaque
  const nome = () => p.locator('.p-detalhe h2').textContent(); assert.equal(await nome(), 'Anansi');
  await tocar('.p-deus[data-id=amaterasu]'); assert.equal(await nome(), 'Amaterasu'); await espera(700); await foto('pacto'); await tocar('.p-deus[data-id=quetzalcoatl]'); assert.equal(await nome(), 'Quetzalcóatl'); assert.equal(await p.evaluate(() => app.jogo), null);
  await tocar('[data-acao=firmar]'); await p.waitForFunction(() => app.jogo && !app.jogo.fim); await espera(300); assert.equal((await estado()).andar, 1); ok('pacto: cartões comparam, só o botão confirma');
  // Joystick e flick por eventos de ponteiro na metade inferior
  const mov = await p.evaluate(async () => {
    const c = document.getElementById('tela'), j = app.jogo, q = j.jogador, y = innerHeight * 0.75, f = (t, x, yy) => c.dispatchEvent(new PointerEvent(t, { pointerId: 9, clientX: x, clientY: yy, bubbles: true })), dorme = (ms) => new Promise((r) => setTimeout(r, ms));
    const x0 = q.x; f('pointerdown', 150, y); for (let i = 1; i <= 8; i++) { f('pointermove', 150 + i * 6, y); await dorme(40); } await dorme(250); const andou = q.x - x0, c0 = q.cargas; f('pointerup', 198, y); await dorme(60);
    f('pointerdown', 150, y); for (let i = 1; i <= 5; i++) { f('pointermove', 150, y - i * 24); await dorme(8); } const c1 = q.cargas; f('pointerup', 150, y - 120);
    const a0 = app.controles.joy.ativo; f('pointerdown', 150, innerHeight * 0.3); const alto = app.controles.joy.ativo; f('pointerup', 150, 100); return { andou, c0, c1, a0, alto };
  });
  assert.ok(mov.andou > 8, 'andou ' + mov.andou); assert.equal(mov.c0 - mov.c1, 1); assert.equal(mov.alto, false); ok('joystick move, flick gasta 1 carga de dash, metade de cima não vira joystick');
  // Level up → montagem com 3 runas → ordem muda a descrição
  await p.evaluate(() => { const j = app.jogo; j.aprender('dardo'); j.ganharRuna('dividir'); j.ganharRuna('ricochete'); j.ganharRuna('perfurar'); j.ganharXp(j.xpProx); });
  assert.equal((await estado()).tela, 'nivel'); await espera(500); await foto('nivel'); assert.equal(await p.locator('.escolha').count(), 3); await tocar('.escolha'); await espera(300); if (!(await estado()).tela) await tocar('#hud [data-acao=montar]'); assert.equal((await estado()).tela, 'montagem'); // só abre sozinha quando a escolha foi runa
  await p.evaluate(() => { const j = app.jogo, i = j.magias.findIndex((m) => m.id === 'dardo'); for (let s = 0; s < 3; s++) j.encaixar(i, s, 0); }); await tocar('#telas button:has-text("Voltar à torre")'); await espera(300);
  assert.equal(await p.evaluate(() => app.jogo.rodando), true); await p.locator('#hud [data-acao=montar]').tap(); await espera(500);
  const texto = () => p.locator('#telas').textContent(), antes = await texto(); await foto('montagem'); await p.evaluate(() => { const j = app.jogo; j.trocarSlots(j.magias.findIndex((m) => m.id === 'dardo'), 0, 1); });
  await tocar('#telas button:has-text("Voltar à torre")'); await espera(200); await p.locator('#hud [data-acao=montar]').tap(); await espera(500); assert.notEqual(await texto(), antes); await tocar('#telas button:has-text("Voltar à torre")'); ok('level up, montagem com 3 runas, ordem muda o resultado');
  // Missão no andar 2: escolha, progresso e recompensa
  await p.evaluate(() => app.jogo.irParaAndar(2)); assert.equal((await estado()).tela, 'missao'); await espera(500); await foto('missao'); await tocar('[data-acao=aceitar][data-id=facil]'); await espera(300); assert.equal(await p.evaluate(() => app.jogo.missao.alvo), 5);
  await p.evaluate(() => { const j = app.jogo; j.missao.prog = 4.99; j.missao.dist -= 1e4; }); await espera(300); assert.equal((await estado()).tela, 'recompensa'); await espera(300); await foto('recompensa'); await tocar('.escolha:nth-child(3)'); await espera(400);
  if ((await estado()).tela === 'montagem') await tocar('#telas button:has-text("Voltar à torre")'); ok('missão aparece no andar 2; cumprir abre recompensa');
  // Chefe, continuar, sair
  await p.evaluate(() => { const j = app.jogo; j.irParaAndar(5); j.jogador.vida = j.jogador.vidaMax = 1e6; }); await espera(6000); await foto('chefe_luta'); assert.ok(await p.evaluate(() => !!app.jogo.chefe));
  const limpar = async () => { for (let i = 0; i < 12; i++) { let t = (await estado()).tela; if (!t) { await espera(2400); t = (await estado()).tela; } if (t === 'nivel') await tocar('.escolha'); else if (t === 'montagem') await tocar('#telas button:has-text("Voltar à torre")'); else return t; await espera(250); } };
  await p.evaluate(() => { const j = app.jogo; j.matar(j.chefe); }); await espera(300); await limpar(); assert.equal((await estado()).tela, 'chefe'); await espera(400); await foto('decisao'); await tocar('[data-acao=subir]'); await limpar(); assert.ok((await estado()).mult >= 1.5);
  await p.evaluate(() => { app.jogo.irParaAndar(10); app.jogo.matar(app.jogo.chefe); }); await espera(300); await limpar(); await tocar('[data-acao=sair]'); await espera(900); await foto('saida'); assert.equal((await estado()).tela, 'fim'); ok('chefe, continuar com ×1,5 e sair com a essência');
  const s1 = await p.evaluate(() => structuredClone(app.save)); assert.ok(s1.essencia > 0 && s1.recordeAndar === 10 && s1.favor.quetzalcoatl >= 19);
  // Nova run → morte
  await tocar('[data-acao=jogar]'); assert.equal((await estado()).tela, 'pacto'); await tocar('.p-deus[data-id=amaterasu]'); await tocar('[data-acao=firmar]'); await p.waitForFunction(() => app.jogo && !app.jogo.fim); await espera(300); await espera(1500);
  await p.evaluate(() => { const j = app.jogo; j.jogador.vida = 1; j.jogador.invT = 0; j.projetilInimigo(j.jogador.x, j.jogador.y, 0, 0, 50); }); await espera(1900); assert.equal((await estado()).tela, 'fim'); { const t = await texto(); for (const x of [/coletada/, /mantida/, /perdida/, /Dano por magia/]) assert.match(t, x); } await foto('morte'); ok('morte mostra o resumo');
  // Sair pela pausa: o mesmo resumo completo
  await p.evaluate(() => app.novaRun('loki')); await espera(1500); await p.evaluate(() => { app.jogo.essencia = 40; }); await p.locator('#hud [data-acao=pausar]').tap(); await tocar('[data-acao=sairTitulo]'); await espera(500); await tocar('[data-acao=sairTitulo]'); await espera(1900);
  { const e = await estado(), t = await texto(); assert.equal(e.tela, 'fim'); assert.equal(e.fim, 'abandono'); for (const x of [/coletada/, /mantida/, /ficou na torre/, /Dano por magia/]) assert.match(t, x); assert.equal(await p.locator('[data-pager] .pg-pagina').count(), 3); } await foto('desistiu'); ok('sair pela pausa mostra o resumo completo'); await p.evaluate(() => { app.save.essencia -= 20; app.salvar(); });
  await p.reload(); await p.waitForSelector('[data-acao=jogar]'); const s2 = await p.evaluate(() => structuredClone(app.save)); assert.equal(s2.essencia, s1.essencia); assert.equal(s2.recordeAndar, 10); ok('recarregar mantém a meta-progressão');
  await p.evaluate(() => localStorage.setItem('torre-assiste-save-v1', '{lixo')); await p.reload(); await p.waitForSelector('[data-acao=jogar]'); ok('save corrompido não trava');
  assert.deepEqual(erros, []); ok('nenhum erro no console'); await b.close(); srv?.kill();
})().catch((e) => { console.error('FALHOU', e, global.erros); srv?.kill(); process.exit(1); });
