// Ajuda dos testes. Exemplo (arquivo caso.js):
//   const { rodar } = require('.../ajuda.js');
//   rodar('http://localhost:8301/', {
//     'nome do caso': async ({ abrir, ok }) => {
//       const p = await abrir({ largura: 390, altura: 844 });      // aparelho novo (dados próprios); outra página do mesmo: abrir({ de: p })
//       p.resposta = 'NOVO NOME';                                   // resposta dos prompt(); p.avisos guarda os textos
//       await p.gravar(5, '41', { condition: 'BOA', notes: 'x' });  // grava inspeção: setor 5 (Saboó), defensa 41
//       ok('o que se espera', (await p.notas(5))['41'] === 'x', detalhe);
//     } });
// Dentro de p.evaluate dá para usar o que o app declara no topo: D, list(si), openDef(si, id), put/get('records', key(si, id)),
// blank(), current, settings, buildShareBlob(si, ids), importInspections(file), addSectorPage(), runResumoXlsx()...
const { chromium } = require('playwright');
async function rodar(url, casos, paralelos = 3, limite = 40) {
  const so = process.argv[2], falhas = []; let certos = 0;
  const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  const fila = Object.entries(casos).filter(([n]) => !so || n.includes(so));
  const umCaso = async (nome, fn) => {
    let relogio; const ctxs = [], ok = (n, c, x = '') => { c ? certos++ : falhas.push(`${nome} > ${n} ${typeof x === 'string' ? x : JSON.stringify(x)}`.slice(0, 400)); };
    const abrir = async ({ largura = 390, altura = 844, de, ir = url } = {}) => {
      const c = de ? de.context() : await b.newContext({ viewport: { width: largura, height: altura }, hasTouch: true, isMobile: true, permissions: ['camera'] });
      if (!de) ctxs.push(c);
      const p = await c.newPage(); p.avisos = []; p.resposta = '';
      p.on('pageerror', e => { const f = `${nome} > erro de JavaScript: ${e.message} ${(e.stack || '').split('\n')[1] || ''}`; if (!falhas.includes(f)) falhas.push(f); });
      p.on('dialog', d => { p.avisos.push(d.message()); (d.type() === 'prompt' ? d.accept(p.resposta) : d.accept()).catch(() => {}); });
      p.pronto = async () => { await p.waitForFunction(() => typeof settings !== 'undefined' && document.querySelector('[data-a],.card,button')); await p.waitForTimeout(500); };
      p.gravar = (si, id, v) => p.evaluate(([si, id, v]) => put('records', key(si, id), { ...blank(), ...v }), [si, id, v]);
      p.notas = si => p.evaluate(async si => { const o = {}; for (const [id] of list(si)) { const r = await get('records', key(si, id)); if (r && r.notes) o[id] = r.notes; } return o; }, si);
      p.pacote = (si, ids) => p.evaluate(async ([si, ids]) => (await buildShareBlob(si, ids || list(si).map(x => x[0]))).blob.text(), [si, ids]);
      p.receber = t => p.evaluate(t => importInspections(new File([t], 's.json')), t);
      if (ir) { await p.goto(ir); await p.pronto(); }
      return p;
    };
    try { await Promise.race([fn({ abrir, ok, b }), new Promise((_, no) => { relogio = setTimeout(() => no(new Error(`passou de ${limite} s`)), limite * 1000); })]); }
    catch (e) { falhas.push(`${nome} > ${e.message.slice(0, 300)}`); }
    clearTimeout(relogio);
    for (const c of ctxs) await c.close().catch(() => {});
  };
  await Promise.all(Array.from({ length: paralelos }, async () => { for (let x; (x = fila.shift());) await umCaso(...x); }));
  await b.close();
  falhas.forEach(f => console.log('FALHA', f));
  console.log(`${certos} certos, ${falhas.length} falhas`);
  process.exitCode = falhas.length ? 1 : 0;
}
module.exports = { rodar };
