#!/usr/bin/env python3
"""Escolhe as áreas e gera as instruções enxutas. Uso: preparar.py PASTA [--n 2] [--areas a,b] [--agentes 1]
Com 1 agente, as áreas vão juntas em agente.md; com mais, um arquivo por área."""
import argparse, json, math, re, subprocess
from pathlib import Path
K = Path(__file__).resolve().parent.parent
R = K.parents[2]
ap = argparse.ArgumentParser(); ap.add_argument('pasta'); ap.add_argument('--n', type=int); ap.add_argument('--agentes', type=int, default=1); ap.add_argument('--areas')
a = ap.parse_args(); T = Path(a.pasta).resolve(); T.mkdir(parents=True, exist_ok=True)
areas = json.loads((K / 'areas.json').read_text('utf-8')); H = json.loads((K / 'historico.json').read_text('utf-8'))
git = lambda *c: subprocess.run(['git', '-C', str(R), *c], capture_output=True, text=True)

html = (R / 'index.html').read_text('utf-8')
src = re.sub(r'base64,[A-Za-z0-9+/=]{200,}', 'base64,XXX', html); (T / 'src.html').write_text(src, 'utf-8')
app = T / 'app'; app.mkdir(exist_ok=True)
for f in git('ls-files', '-z').stdout.split('\0'):
    if f and not f.startswith('.'):
        (app / f).parent.mkdir(parents=True, exist_ok=True); (app / f).write_bytes((R / f).read_bytes())

# trechos do código: cada declaração no início da linha vai até a próxima
L = src.split('\n'); dec = []
for i, l in enumerate(L, 1):
    m = re.match(r'(?:async )?(?:function|const|let|class) ([A-Za-z0-9_$]+)', l)
    if m: dec.append((i, m[1]))
span = {}
for j, (i, n) in enumerate(dec): span.setdefault(n, (i, (dec[j + 1][0] if j + 1 < len(dec) else len(L)) - 1))
dono = {f: k for k, v in areas.items() for f in v['fn'].split()}

# o que mudou desde a última análise
base = H.get('commit'); mud = {}
if base and git('cat-file', '-e', base).returncode == 0:
    for m in re.finditer(r'^@@ -\S+ \+(\d+)(?:,(\d+))? @@', git('diff', '-U0', base, '--', 'index.html').stdout, re.M):
        ini, q = int(m[1]), int(m[2] or 1)
        for x in range(ini, ini + max(q, 1)):
            f = next((n for i, n in reversed(dec) if i <= x), None)
            if f: mud[f] = mud.get(f, 0) + 1
    if git('diff', '--quiet', base, '--', 'sw.js').returncode: mud['openDB'] = mud.get('openDB', 0) + 10
churn = {k: 0 for k in areas}
for f, q in mud.items():
    if f in dono: churn[dono[f]] += q
sem = sorted(f for f in mud if f not in dono and f != 'APP_VERSION')

def pontos(k):
    """O que a área rendeu (rodadas recentes pesam o dobro) + o que mudou nela + há quanto tempo não é vista."""
    rs = [r for r in H['rodadas'] if r['area'] == k]
    if not rs: rende, idade = 6, 3
    else:
        w = s = 0
        for r in rs:
            p = 2.0 ** r['n']; w += p; s += p * max(0, 3 * r['graves'] + r['outros'] - r['falsos'])
        rende, idade = s / w, H['n'] - rs[-1]['n']
    # área já testada e sem mudança rende menos do que rendeu
    return rende * (1 if churn[k] else .4) + 4 * math.log2(1 + churn[k] / 8) + 1.5 * idade
rank = sorted(areas, key=pontos, reverse=True)
esc = a.areas.split(',') if a.areas else rank[:a.n or (2 if a.agentes == 1 else a.agentes)]
print('áreas:', ', '.join(f'{k}={pontos(k):.1f}(mudou {churn[k]})' for k in rank))
if sem: print('sem área:', ' '.join(sem))

apr = (K / 'aprendizado.md').read_text('utf-8').split('\n', 1)[1].strip()
linhas_src = src.split('\n')
def secao(k):
    v = areas[k]; tre = sorted((span[f], f) for f in v['fn'].split() if f in span)
    cod = '\n'.join(f'// ==== {f}, linhas {i}-{e}\n' + '\n'.join(l.rstrip() for l in linhas_src[i - 1:e] if l.strip()) for (i, e), f in tre)
    (T / f'codigo-{k}.js').write_text(cod, 'utf-8')
    novos = [f for f in mud if dono.get(f) == k]
    return f"""# Área: {k}
Foco: {v['foco']}.
{'**Mudou desde a última análise, comece por aqui:** ' + ', '.join(novos) if novos else 'Nada mudou aqui desde a última análise: procure combinações ainda não testadas.'}
Código da área, já recortado e com o número das linhas: {T}/codigo-{k}.js ({len(cod) // 1000} mil letras)
"""

grupos = [esc] if a.agentes == 1 else [[k] for k in esc]
for p, g in enumerate(grupos):
    nome = 'agente' if a.agentes == 1 else g[0]
    visual = any(areas[k].get('visual') for k in g)
    (T / f'{nome}.md').write_text(f"""App PWA de um arquivo só (inspeção de defensas portuárias; IndexedDB; PDF, planilha e troca por arquivo).
{'Faça as áreas nesta ordem. Reserve cerca de metade das chamadas para cada uma.' if len(g) == 2 else ''}

{chr(10).join(secao(k) for k in g)}
## Limites (economia)
- No máximo {25 if len(g) == 1 else 40} chamadas de ferramenta. Comece com uma rodada só de leitura: os códigos acima, com Read, e a ajuda. Fora deles, só função que você precisar, com `grep -n` e `sed -n`.
- Faça tudo sozinho: não solte outros agentes.
- Junte vários casos num script só. Imprima apenas falhas e contagens. {'Até 6 imagens, com deviceScaleFactor 1.' if visual else 'Não abra imagens, a não ser para confirmar um achado.'}
- Toques ao acaso, regressão e código sem uso já foram conferidos por script: vá no que exige raciocínio.
- Pare quando os casos importantes estiverem cobertos. Não achar nada é um resultado válido.

## Arquivos
- Código inteiro, para consultas: {T}/src.html
- Service worker: {R}/sw.js. Não altere nada em {R} nem use git para gravar.
- Versão da última análise: `git -C {R} show {(base or 'HEAD')[:9]}:index.html`.
- Sua pasta: {T}/{nome}/ (scripts, e cópia corrigida para testar a correção).
- App: `cd {T}/app && python3 -m http.server {8301 + p}` (em segundo plano; encerre só o seu, pelo pid).
- Ajuda pronta: `const {{ rodar }} = require('{K}/scripts/ajuda.js')` (leia, é curta). Um navegador por vez.

## Já se sabe
{apr}

## Resposta final (até {300 if len(g) == 1 else 450} palavras, em português)
Só erros que um usuário real alcança e com resultado errado concreto; sem opinião de estilo nem ideia nova.
Para cada um: área, gravidade (grave = perde/troca dados ou trava), função e linha, como acontece, resultado errado, se foi
reproduzido ou só lido, e a correção mínima em ANTES/DEPOIS (o ANTES deve ser único no index.html).
Depois, até 5 linhas de "Limpeza": código sem uso, repetido ou enganoso que você notou de passagem (função e linha). Não procure à parte.
Termine com uma linha por área do que passou sem erro.
""", 'utf-8')
    print(f'{T}/{nome}.md: {", ".join(g)} (porta {8301 + p})')
