// Erros que já aconteceram e não podem voltar. BASE=http://localhost:8301/ node regressao.js [parte do nome do caso]
const { rodar } = require('./ajuda.js');
const S = 5; // Saboó
const igual = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());
const renomear = (p, a, b) => p.evaluate(([s, a, b]) => applyDefensaRename(s, a, b), [S, a, b]);
const nomes = p => p.evaluate(s => list(s).map(x => x[0]), S);
rodar(process.env.BASE || 'http://localhost:8301/', {
  'receber numeração deslocada': async ({ abrir, ok }) => {
    const A = await abrir(), B = await abrir(), [a, b, c] = await nomes(A);
    await renomear(A, c, 'Z9'); await renomear(A, b, c); await renomear(A, a, b);
    const quer = { Z9: 'c', [c]: 'b', [b]: 'a' }; for (const [k, n] of Object.entries(quer)) await A.gravar(S, k, { notes: n });
    await B.receber(await A.pacote(S)); ok('chega tudo', igual(await B.notas(S), quer), await B.notas(S));
    await B.reload(); await B.pronto(); ok('depois de reabrir', igual(await B.notas(S), quer), await B.notas(S));
  },
  'receber nome reaproveitado': async ({ abrir, ok }) => {
    const A = await abrir(), B = await abrir(), [a] = await nomes(A); await renomear(A, a, 'V');
    await A.evaluate(([s, a]) => ensureDefensaListed(s, a), [S, a]); await A.gravar(S, 'V', { notes: 'velha' }); await A.gravar(S, a, { notes: 'nova' });
    await B.receber(await A.pacote(S)); ok('duas inspeções', igual(await B.notas(S), { V: 'velha', [a]: 'nova' }), await B.notas(S));
  },
  'os dois renomearam': async ({ abrir, ok }) => {
    const A = await abrir(), B = await abrir(), [a, b] = await nomes(A);
    await renomear(A, a, 'A'); await renomear(A, b, 'B'); await renomear(B, a, 'B'); await A.gravar(S, 'A', { notes: 'a' }); await A.gravar(S, 'B', { notes: 'b' });
    await B.receber(await A.pacote(S)); ok('não mistura', igual(await B.notas(S), { A: 'a', B: 'b' }), await B.notas(S));
  },
  'fechar logo após digitar': async ({ abrir, ok }) => {
    const p = await abrir(), [a] = await nomes(p); await p.evaluate(([s, a]) => openDef(s, a), [S, a]); await p.waitForTimeout(300);
    await p.fill('#notes', 'fim'); await p.reload(); await p.pronto(); ok('texto gravado', (await p.notas(S))[a] === 'fim');
  },
  'Ruim e depois Boa': async ({ abrir, ok }) => {
    const p = await abrir(), [a] = await nomes(p); await p.evaluate(([s, a]) => openDef(s, a), [S, a]); await p.waitForTimeout(300);
    await p.evaluate(() => applyPreset('RUIM')); await p.waitForTimeout(300); await p.fill('#notes', await p.inputValue('#notes') + ' Trocar painel.'); await p.waitForTimeout(600);
    await p.evaluate(() => applyPreset('BOA')); await p.waitForTimeout(300);
    const v = await p.evaluate(() => [current.v.notes, Object.values(current.v.partQty || {}).filter(x => x).length]); ok('sem sobra', v[0] === 'Trocar painel.' && !v[1], v);
  },
  'duas abas': async ({ abrir, ok }) => {
    const A = await abrir(), [a] = await nomes(A); await A.evaluate(([s, a]) => openDef(s, a), [S, a]); await A.waitForTimeout(300);
    const B = await abrir({ de: A }); await B.evaluate(([s, a]) => openDef(s, a), [S, a]); await B.waitForTimeout(300); await B.fill('#notes', 'da B'); await B.waitForTimeout(700);
    await A.bringToFront(); await A.mouse.click(300, 300); await A.waitForTimeout(1500);
    ok('aba antiga recarrega', !(await A.$('#notes'))); ok('nota preservada', (await A.notas(S))[a] === 'da B');
  },
  'menu aberto, toque duplo e voltar': async ({ abrir, ok }) => {
    const p = await abrir({ largura: 360, altura: 640 });
    await p.locator('text=Ver setor').first().tap(); await p.waitForTimeout(500); await p.goBack(); await p.waitForTimeout(500);
    ok('voltar no início fecha a janela', !(await p.evaluate(() => overlayOpen())));
    await p.tap('[data-a=start]'); await p.waitForTimeout(500); const r = await p.locator('[data-a=sector][data-si="0"]').boundingBox();
    for (let i = 0; i < 2; i++) { await p.touchscreen.tap(r.x + 100, r.y + 20); await p.waitForTimeout(130); } await p.waitForTimeout(800);
    ok('toque duplo não abre defensa', !(await p.$('#notes')));
    await p.tap('[data-a=moremenu]'); await p.waitForTimeout(400); const d = p.locator('.item[data-a=def]').nth(2), id = await d.getAttribute('data-id'), x = await d.boundingBox();
    await p.touchscreen.tap(x.x + 130, x.y + 20); await p.waitForTimeout(700); ok('abre a defensa tocada', (await p.innerText('.tl-title')).endsWith('Defensa ' + id));
  },
  'câmera sem imagem e interrompida': async ({ abrir, ok }) => {
    const p = await abrir({ largura: 844, altura: 390 }); await p.evaluate(s => openDef(s, list(s)[0][0]), S); await p.waitForTimeout(400);
    await p.evaluate(() => { const m = navigator.mediaDevices; window.g = m.getUserMedia.bind(m); m.getUserMedia = async () => new MediaStream(); startLive(0, 'landscape'); });
    await p.waitForSelector('#camX'); await p.waitForTimeout(400); await p.tap('#camX'); await p.waitForTimeout(400); ok('cancelar fecha', !(await p.$('#cam')));
    await p.evaluate(() => { navigator.mediaDevices.getUserMedia = async c => (window.st = await window.g(c)); startLive(0, 'landscape'); });
    await p.waitForSelector('#cam video'); await p.waitForTimeout(1800); await p.evaluate(() => window.st.getTracks().forEach(t => t.stop())); await p.waitForTimeout(200);
    await p.evaluate(() => [...document.querySelectorAll('#cam button')].find(x => /shot|tirar/i.test(x.id + x.textContent + x.getAttribute('aria-label'))).click()); await p.waitForTimeout(400);
    ok('avisa e não guarda foto velha', p.avisos.some(m => m.includes('interrompida')) && !(await p.$('#ed')), p.avisos);
  },
  'setor criado, renome e planilha': async ({ abrir, ok }) => {
    const p = await abrir(); await p.evaluate(() => addSectorPage()); await p.check('#nsNoDiag'); await p.fill('#nsName', "Terminal Barcaças Caixa d'Água"); await p.fill('#nsMat', 'Placa'); await p.fill('#nsMatQty', '2'); await p.click('#nsAddMat');
    for (const x of ['X1', 'X2']) { await p.fill('#nsDef', x); await p.click('#nsAddDef'); } await p.click('#nsSave'); await p.waitForTimeout(600);
    const si = await p.evaluate(() => D.length - 1); await p.gravar(si, 'X1', { notes: 'n' }); await p.evaluate(si => applyDefensaRename(si, 'X1', 'X1b'), si); await p.reload(); await p.pronto();
    ok('renome mantém inspeção', igual(await p.notas(si), { X1b: 'n' }), await p.notas(si));
    await p.evaluate(() => { runResumoXlsx(); }); await p.waitForSelector('text=Planilha pronta', { timeout: 20000 });
  },
  'caixa rola com o celular deitado': async ({ abrir, ok }) => {
    const p = await abrir({ largura: 667, altura: 320 }); await p.evaluate(() => { showPdfBox('<p>' + 'l<br>'.repeat(30) + '</p><button id="zz">Fechar</button>'); });
    await p.locator('#zz').scrollIntoViewIfNeeded(); const r = await p.locator('#zz').boundingBox(); ok('Fechar aparece', r.y + r.height <= 321, r);
  },
  'pacote completo reabre o app': async ({ abrir, ok }) => {
    const A = await abrir(), B = await abrir(); await A.gravar(S, '41', { notes: 'z' }); await A.evaluate(() => { shareFullApp(); });
    const [d] = await Promise.all([A.waitForEvent('download'), A.click('#pdfBox button:has-text("Baixar")')]), t = require('fs').readFileSync(await d.path(), 'utf8');
    let cargas = 0; B.on('load', () => cargas++); await B.evaluate(t => { importFullBackup(new File([t], 'x.html')); }, t);
    await B.getByText('Substituir pelos dados recebidos').click(); for (let i = 0; i < 40 && !cargas; i++) await B.waitForTimeout(100);
    ok('reabriu', cargas === 1, cargas); await B.pronto(); ok('dados', (await B.notas(S))['41'] === 'z');
  },
  'arquivo antigo do Armazém 31': async ({ abrir, ok }) => { // até a v74 a 300.1 era outra defensa; a de hoje chamava-se 300A.1
    const A = await abrir(), B = await abrir(), s = await A.evaluate(() => D_ORIG.indexOf('Armazém 31')); await A.gravar(s, '300.1', { notes: 'velha' }); await A.gravar(s, '301.1', { notes: 'nova' });
    const t = (await A.pacote(s)).replace('"version":6', '"version":3').replace('"id":"301.1"', '"id":"300A.1"'); await B.receber(t);
    ok('não mistura', igual(await B.notas(s), { '300.1': 'nova', '300.1 (anterior)': 'velha' }), await B.notas(s));
  },
  'reordenar arrastando': async ({ abrir, ok }) => {
    const p = await abrir(), ids = () => p.evaluate(() => [...document.querySelectorAll('.item[data-id]')].map(e => e.dataset.id));
    await p.evaluate(s => sector(s), S); await p.waitForTimeout(500);
    for (const [de, para, passos] of [[1, 6, 2], [1, 6, 25], [6, 2, 2]]) { // rápido, devagar e para cima
      const antes = await ids(), h = await p.$$('[data-handle]'), a = await h[de].boundingBox(), b = await h[para].boundingBox();
      await p.mouse.move(a.x + 9, a.y + 20); await p.mouse.down(); await p.waitForTimeout(100);
      await p.mouse.move(b.x + 9, b.y + (para > de ? 22 : 18), { steps: passos }); await p.mouse.up(); await p.waitForTimeout(400);
      const quer = antes.slice(); quer.splice(para, 0, quer.splice(de, 1)[0]); const veio = await ids();
      ok(`${de} para ${para} em ${passos} passos`, String(veio) === String(quer), [veio.indexOf(antes[de])]);
      ok('gravou', String(await p.evaluate(async s => (await get('settings', 'order'))[s], S)) === String(veio));
    }
  },
  'situação da cópia na tela inicial': async ({ abrir, ok }) => {
    const p = await abrir(), ver = async () => { await p.evaluate(() => home()); await p.waitForTimeout(500); return p.innerText('#copyState'); };
    ok('sem inspeção não diz nada', (await ver()) === '', await ver());
    await p.gravar(S, '41', { notes: 'a' }); await p.gravar(S, '42.1', { notes: 'b' }); ok('conta', (await ver()) === '2 sem cópia', await ver());
    await p.evaluate(() => markCopied()); await p.waitForTimeout(400); ok('em dia sem reabrir', /^Em dia · última em \d\d\/\d\d\/\d{4}$/.test(await p.innerText('#copyState')), await p.innerText('#copyState'));
    await p.evaluate(s => openDef(s, '41'), S); await p.waitForTimeout(300); await p.fill('#notes', 'mudou'); await p.waitForTimeout(700); ok('mudou depois da cópia', /^1 sem cópia · última/.test(await ver()), await ver());
  },
  'aviso de que não está gravando': async ({ abrir, ok, b }) => {
    const p = await abrir(), faixa = () => p.$('#notSaving'); await p.evaluate(s => openDef(s, '41'), S); await p.waitForTimeout(300); ok('normal: sem faixa', !(await faixa()));
    await p.evaluate(() => { const f = IDBObjectStore.prototype.put; window.solta = () => { IDBObjectStore.prototype.put = f; }; IDBObjectStore.prototype.put = () => { throw new DOMException('cheio', 'QuotaExceededError'); }; });
    await p.fill('#notes', 'fila'); await p.waitForTimeout(900); ok('faixa aparece', !!(await faixa())); await p.tap('#notSaving button'); await p.waitForTimeout(400); ok('continua se falhar de novo', !!(await faixa()));
    await p.evaluate(() => window.solta()); await p.tap('#notSaving button'); await p.waitForTimeout(500); ok('some ao gravar', !(await faixa())); await p.reload(); await p.pronto(); ok('gravou', (await p.notas(S))['41'] === 'fila');
    const q = await abrir({ ir: '' }); await q.addInitScript(() => { Object.defineProperty(window, 'indexedDB', { value: { open() { throw new Error('bloqueado'); } } }); }); await q.goto(p.url()); await q.pronto();
    await q.evaluate(s => openDef(s, '41'), S); await q.waitForTimeout(400); ok('sem banco: avisa na ficha', !!(await q.$('#notSaving')) && !(await q.innerText('#app')).includes('permanecem neste aparelho'));
  },
  'zoom da página': async ({ abrir, ok }) => {
    const p = await abrir(), c = await p.context().newCDPSession(p), escala = () => p.evaluate(() => visualViewport.scale);
    const pinca = async f => { await c.send('Input.synthesizePinchGesture', { x: 190, y: 400, scaleFactor: f, relativeSpeed: 1500 }); await p.waitForTimeout(300); };
    await p.evaluate(s => openDef(s, '41'), S); await p.waitForTimeout(400); await pinca(2); ok('a pinça amplia', (await escala()) > 1.5, String(await escala()));
    await p.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 40; current.v.photos[0] = c.toDataURL(); openPhotoView(0); }); await p.waitForTimeout(500);
    ok('foto ampliada volta ao normal', (await escala()) === 1, String(await escala())); await pinca(2); ok('e fica travada', (await escala()) === 1, String(await escala()));
    await p.tap('#pvClose'); await p.waitForTimeout(500); await pinca(2); ok('volta a ampliar', (await escala()) > 1.5, String(await escala()));
  }
});
