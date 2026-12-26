#!/usr/bin/env python3
"""Grava o resultado conferido de uma área (é o que muda a escolha das áreas na próxima vez)."""
import argparse, json, re, subprocess
from datetime import date
from pathlib import Path
K = Path(__file__).resolve().parent.parent; R = K.parents[2]; F = K / 'historico.json'
ap = argparse.ArgumentParser(); ap.add_argument('--area'); ap.add_argument('--fechar', action='store_true')
for x in ('graves', 'outros', 'falsos', 'tokens', 'limpas'): ap.add_argument('--' + x, type=int, default=0)
a = ap.parse_args(); H = json.loads(F.read_text('utf-8'))
if a.area:
    if a.area not in json.loads((K / 'areas.json').read_text('utf-8')): raise SystemExit('área desconhecida: ' + a.area)
    H['rodadas'].append({'n': H['n'] + 1, 'data': str(date.today()), 'area': a.area, 'graves': a.graves, 'outros': a.outros, 'falsos': a.falsos, 'tokens': a.tokens, 'limpas': a.limpas})
if a.fechar:
    H['n'] += 1
    H['commit'] = subprocess.run(['git', '-C', str(R), 'rev-parse', 'HEAD'], capture_output=True, text=True, check=True).stdout.strip()
    H['versao'] = re.search(r"APP_VERSION = '(\d+)'", (R / 'index.html').read_text('utf-8'))[1]
    for n in sorted({r['n'] for r in H['rodadas']}):
        rs = [r for r in H['rodadas'] if r['n'] == n]
        print(f"rodada {n}: {len(rs)} áreas, {sum(r['graves'] for r in rs)} graves, {sum(r['outros'] for r in rs)} outros, {sum(r['falsos'] for r in rs)} falsos, {sum(r['tokens'] for r in rs)} tokens, {sum(r.get('limpas', 0) for r in rs)} linhas limpas")
F.write_text(json.dumps(H, ensure_ascii=False, indent=1) + '\n', 'utf-8')
