// Dois aparelhos ao acaso: cada um renomeia, adiciona e inspeciona defensas diferentes; um envia e o outro recebe .
// Nenhuma inspeção pode sumir sem aviso, se repetir ou ir para outro nome. BASE=... node dois.js [semente] [segundos]
const { rodar } = require('./ajuda.js');
const S0 = Number(process.argv[2]) || Date.now() % 1e6, SEG = Number(process.argv[3]) || 20; process.argv.length = 2;
const mexer = (p, si, lado, semente, renomeia) => p.evaluate(async ([si, lado, r, renomeia]) => {
  const ac = n => { r = (r * 1103515245 + 12345) % 2147483648; return Math.floor(r / 2147483648 * n); }, feito = [];
  // cada aparelho inspeciona metade das 8 primeiras defensas de fábrica: nunca a mesma nos dois
  const fab = D[si][2].slice(0, 8).map(x => ORIGINAL_DEFENSA_ID.get(x) ?? x[0]);
  const nomes = [...fab, 'N1', 'N2'], livre = () => nomes.filter(n => !list(si).some(x => x[0] === n)), atual = o => localDefensaId(si, o);
  for (let i = 0; i < (renomeia ? 6 : 0); i++) {
    const l = livre(), q = fab[ac(8)], de = atual(q); if (!l.length || de === undefined) continue;
    const n = l[ac(l.length)]; await applyDefensaRename(si, de, n); feito.push(de + '→' + n);
  }
  if (ac(3) === 0) { await ensureDefensaListed(si, 'Extra' + lado); await put('records', key(si, 'Extra' + lado), { ...blank(), notes: lado + ':extra' }); }
  for (const [i, o] of fab.entries()) if (i % 2 === (lado === 'A' ? 0 : 1) && ac(3)) await put('records', key(si, atual(o)), { ...blank(), notes: lado + ':' + o });
  return feito.join(' ');
}, [si, lado, semente, renomeia]);
const casos = {};
for (let n = 0; n < 3; n++) casos['trio ' + n] = async ({ abrir, ok }) => {
  const fim = Date.now() + SEG * 1000; let vezes = 0, perguntas = 0;
  for (let s = S0 + n; Date.now() < fim && vezes < 200; s += 4, vezes++) {
    const A = await abrir(), B = await abrir(), si = await A.evaluate(x => { const v = [...D.keys()].filter(i => list(i).length > 8); return v[x % v.length]; }, s);
    const quem = s % 3, fa = await mexer(A, si, 'A', s * 7919 + 1, quem !== 1), fb = await mexer(B, si, 'B', s * 104729 + 2, quem !== 0); // só A, só B ou os dois renomeiam
    const na = await A.notas(si), quer = [...Object.values(na), ...Object.values(await B.notas(si))].sort(), lista = await B.evaluate(si => list(si).map(x => x[0]), si);
    await B.evaluate(() => { window.conflitos = 0; askConflictChoice = async n => { window.conflitos = n; return 'replace'; }; });
    await B.receber(await A.pacote(si));
    const tem = await B.notas(si), veio = Object.values(tem).sort();
    // o app casa pelo nome da tela (é o pintado na defensa); nome igual com dados nos dois: ele pergunta, e perder uma é escolha da pessoa
    if (await B.evaluate(() => window.conflitos)) perguntas++;
    else ok(`semente ${s} some ou repete`, String(veio) === String(quer), { si, A: fa, B: fb, na, tem });
    ok(`semente ${s} foi para outro nome`, lista.every(n => !na[n] || tem[n] === na[n]), { si, A: fa, B: fb, na, tem });
    await A.context().close(); await B.context().close();
  }
  if (process.env.VER) console.log(vezes, 'trocas,', perguntas, 'com pergunta');
};
rodar(process.env.BASE || 'http://localhost:8301/', casos, 3, SEG + 25);
