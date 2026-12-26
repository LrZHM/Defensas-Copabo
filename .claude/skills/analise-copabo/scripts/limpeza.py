#!/usr/bin/env python3
"""Candidatos à limpeza, sem gastar agente. Uso: limpeza.py [area,area]  (sem área: o arquivo todo)
São suspeitas: confira cada uma antes de apagar (nome montado em texto, uso no HTML gerado, dado antigo gravado no aparelho)."""
import json, re, subprocess, sys, tempfile
from pathlib import Path
K = Path(__file__).resolve().parent.parent; R = K.parents[2]
src = re.sub(r'base64,[A-Za-z0-9+/=]{200,}', 'base64,XXX', (R / 'index.html').read_text('utf-8'))
L = src.split('\n'); areas = json.loads((K / 'areas.json').read_text('utf-8'))
so = {f for k in (sys.argv[1].split(',') if len(sys.argv) > 1 else []) for f in areas[k]['fn'].split()}
dec = [(i, m[1]) for i, l in enumerate(L) if (m := re.match(r'(?:async )?(?:function|const|let|class) ([A-Za-z0-9_$]+)', l))]
fim = {i: (dec[j + 1][0] if j + 1 < len(dec) else len(L)) for j, (i, _) in enumerate(dec)}
def dono(i): return next((n for d, n in reversed(dec) if d <= i), '')
vale = lambda n: not so or n in so
conta = lambda n: len(re.findall(r'(?<![\w$-])' + re.escape(n) + r'(?![\w$-])', src))

print('SEM USO (nome aparece uma vez só):', ', '.join(f'{n}:{i + 1}' for i, n in dec if vale(n) and conta(n) == 1) or 'nada')
if not so:
    m = re.search(r'<style[^>]*>(.*?)</style>', src, re.S); css = m[1]; resto = src[:m.start()] + src[m.end():]  # só o primeiro: os outros "<style" são da planilha
    nomes = sorted(set(re.findall(r'\.([a-zA-Z][\w-]{2,})(?=[^{}]*\{)', re.sub(r'/\*.*?\*/', '', css, flags=re.S))))
    print('CLASSE CSS SEM USO:', ', '.join(n for n in nomes if not re.search(r'(?<![\w-])' + re.escape(n) + r'(?![\w-])', resto)
          and not re.search(re.escape(n.rsplit('-', 1)[0]) + r'-[\'`$]', resto)) or 'nada')  # 'bg-' + cor: nome montado em pedaços
print('GRANDES (mais de 120 linhas):', ', '.join(f'{n}:{i + 1} ({fim[i] - i})' for i, n in dec if vale(n) and fim[i] - i > 120) or 'nada')
# blocos iguais de 5 linhas ou mais
vistos, pares, N = {}, [], 5
ini = dec[0][0] if dec else 0; T = [(i, l.strip()) for i, l in enumerate(L) if i >= ini and len(l.strip()) > 12]
for a in range(len(T) - N + 1):
    ch = '\n'.join(t for _, t in T[a:a + N])
    if ch in vistos: pares.append((vistos[ch], a))
    else: vistos[ch] = a
saida, ant = [], None
for x, y in pares:
    if ant != (x - 1, y - 1):
        p, q = T[x][0], T[y][0]
        if vale(dono(p)) or vale(dono(q)): saida.append(f'{dono(p)}:{p + 1} = {dono(q)}:{q + 1}')
    ant = (x, y)
print('REPETIDOS:', '; '.join(saida[:15]) or 'nada')

# variáveis sem uso dentro das funções (eslint baixado na hora; sem internet, pula)
with tempfile.TemporaryDirectory() as t:
    js, ult = '', 0
    for m in re.finditer(r'<script(?![^>]*src=)[^>]*>\n', src):
        e = src.index('</script>', m.end()); js += '\n' * (src.count('\n', 0, m.end()) - ult) + src[m.end():e]; ult = src.count('\n', 0, e)
    Path(t, 'app.js').write_text(js, 'utf-8')
    Path(t, 'eslint.config.mjs').write_text("export default [{languageOptions:{ecmaVersion:2024,sourceType:'script'},rules:{'no-unused-vars':['warn',{args:'none',caughtErrors:'none'}],'no-unreachable':'warn'}}];", 'utf-8')
    try:
        out = subprocess.run(['npx', '--yes', 'eslint@9', 'app.js', '-f', 'json'], cwd=t, capture_output=True, text=True, timeout=90).stdout
        ms = [m for m in json.loads(out)[0]['messages'] if vale(dono(m['line'] - 1))]
        print('VARIÁVEIS SEM USO:', '; '.join(f"{dono(m['line'] - 1)}:{m['line']} {m['message']}" for m in ms) or 'nada')
    except Exception as e: print('VARIÁVEIS SEM USO: não deu para verificar', type(e).__name__)
