// Usuário maluco: toca ao acaso e confere regras que nunca podem quebrar. Não gasta agente.
// BASE=http://localhost:8301/ node maluco.js [semente] [segundos]   (a mesma semente repete a mesma sequência de sorteios)
const { rodar } = require('./ajuda.js');
const S0 = Number(process.argv[2]) || Date.now() % 1e6, SEG = Number(process.argv[3]) || 30; process.argv.length = 2;
const TELAS = [[320, 568], [390, 844], [844, 390]];
const nomeCaso = (n, t) => `${n} passos, ${new Set(t).size} alvos diferentes`;
const casos = {};
TELAS.forEach(([largura, altura], n) => {
  const semente = S0 + n;
  casos[`${largura}x${altura} semente ${semente}`] = async ({ abrir, ok }) => {
    let r = semente; const ac = () => { r = (r + 0x6D2B79F5) | 0; let t = Math.imul(r ^ (r >>> 15), 1 | r); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const p = await abrir({ largura, altura }), trilha = [], fim = Date.now() + SEG * 1000, ruins = new Set(); let passos = 0;
    await p.evaluate(() => { window.confirm = () => true; window.alert = () => {}; window.prompt = (_, v) => (v || '') + 'x'; });
    const anota = (o, x) => { if (!ruins.has(o)) { ruins.add(o); ok(o, false, `${x} | ${trilha.slice(-6).join(' > ')}`); } };
    while (Date.now() < fim) {
      passos++;
      if (passos % 30 === 1) { // muda de lugar: sozinho ele se perde na lista de setores
        const onde = Math.floor(ac() * 6), x = ac(); trilha.push('ir ' + onde);
        await p.evaluate(async ([o, x]) => { if (overlayOpen()) return; const si = Math.floor(x * D.length), l = list(si); await flushPendingSave();
          if (o < 3 && l.length) await openDef(si, l[Math.floor(x * 97) % l.length][0]); else if (o === 3) await sector(si); else if (o === 4) await settingsPage(); else await exportPage(); }, [onde, x]);
      }
      const sorte = ac();
      if (sorte < .06) { trilha.push('voltar'); await p.evaluate(() => { if (history.state && history.state.appBack) history.back(); }); }
      else if (sorte < .09) { trilha.push('rolar'); await p.evaluate(y => scrollTo(0, y * document.body.scrollHeight), ac()); }
      else {
        // só o que está mesmo por cima e na tela, como o dedo encontraria
        const alvo = await p.evaluate(x => {
          const v = [...document.querySelectorAll('button,a,select,textarea,input:not([type=file]),[data-a],summary')].filter(e => { const b = e.getBoundingClientRect(), cx = b.x + b.width / 2, cy = b.y + b.height / 2;
            if (!b.width || e.disabled || cx < 0 || cy < 0 || cx > innerWidth || cy > innerHeight) return false; const t = document.elementFromPoint(cx, cy); return t && (e === t || e.contains(t)); });
          const e = v[Math.floor(x * v.length)]; if (!e) return null; const b = e.getBoundingClientRect();
          return { x: b.x + b.width / 2, y: b.y + b.height / 2, tag: e.tagName, tipo: e.type, nome: (e.dataset.a || e.id || e.textContent.trim() || e.tagName).slice(0, 25) };
        }, ac());
        if (alvo) {
          trilha.push(alvo.nome); await p.touchscreen.tap(alvo.x, alvo.y);
          if (alvo.tag === 'TEXTAREA' || /^(text|number|search)$/.test(alvo.tipo || '')) await p.keyboard.type(alvo.tipo === 'number' ? '3' : 'ab ç');
        }
      }
      await p.waitForTimeout(40 + ac() * 120);
      if (passos % 12) continue;
      await p.waitForTimeout(700);
      const m = await p.evaluate(async () => {
        const o = []; if (document.documentElement.scrollWidth > innerWidth + 1) o.push('tela rola para o lado');
        for (const c of ['order', 'extra', 'removed', 'defensaRenames', 'sectorRenames', 'customSectors']) { const lim = x => JSON.stringify(x && Object.keys(x).length ? x : null); if (lim(settings[c]) !== lim(await get('settings', c))) o.push('lista na memória diferente da gravada: ' + c); }
        if (typeof onDefScreen === 'function' && onDefScreen() && !pendingSaves.size) { const g = await get('records', key(current.si, current.id)); if (g && (g.notes !== current.v.notes || g.condition !== current.v.condition)) o.push('ficha diferente da gravada'); }
        if (!document.body.innerText.trim()) o.push('tela em branco');
        for (const [si] of D.entries()) { const l = list(si).map(x => x[0]); if (new Set(l).size !== l.length) o.push('defensa repetida na lista ' + si); }
        return o;
      });
      m.forEach(x => anota(x, passos));
      // janela aberta há muito tempo sem nada tocável = preso
      if (await p.evaluate(() => overlayOpen() && ![...document.querySelectorAll('button')].some(b => { const c = b.getBoundingClientRect(); const t = c.width && document.elementFromPoint(c.x + c.width / 2, c.y + c.height / 2); return t && b.contains(t); }))) { await p.waitForTimeout(4000); if (await p.evaluate(() => overlayOpen() && !document.querySelector('.spinner') && ![...document.querySelectorAll('button')].some(b => b.getBoundingClientRect().width && b.offsetParent !== null))) anota('janela sem saída', passos); }
    }
    if (process.env.VER) console.log(nomeCaso(passos, trilha));
    ok(`${passos} passos`, passos > 20, 'andou pouco: ' + trilha.slice(-5).join(' > '));
  };
});
rodar(process.env.BASE || 'http://localhost:8301/', casos, 3, SEG + 25);
