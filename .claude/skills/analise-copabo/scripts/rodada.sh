#!/bin/bash
# Tudo o que não gasta agente, num comando só: rodada.sh PASTA [opções do preparar.py]
# Prepara, e roda ao mesmo tempo: regressão, usuário maluco e dois aparelhos (semente nova a cada vez) e candidatos à limpeza.
K="$(cd "$(dirname "$0")/.." && pwd)"; T="$1"; shift; PORTA=${PORTA:-8300}
python3 "$K/scripts/preparar.py" "$T" "$@" | tee "$T.areas" || exit 1
AREAS=$(tail -n +2 "$T.areas" | sed -n 's/^.*\.md: \(.*\) (porta.*/\1/p' | tr '\n' ',' | tr -d ' ' | sed 's/,$//')
(cd "$T/app" && exec python3 -m http.server $PORTA >/dev/null 2>&1) & S=$!; trap 'kill $S 2>/dev/null' EXIT; sleep 1
export BASE=http://localhost:$PORTA/
(echo "== maluco"; node "$K/scripts/maluco.js" $(( $(date +%s) % 1000000 )) 30 2>&1 | cut -c1-400) > "$T/maluco.txt" & M=$!
(echo "== dois aparelhos"; node "$K/scripts/dois.js" $(( $(date +%s) % 100000 )) 20 2>&1 | cut -c1-600) > "$T/dois.txt" & D=$!
(echo "== limpeza"; python3 "$K/scripts/limpeza.py" "$AREAS") > "$T/limpeza.txt" & L=$!
echo "== regressão"; node "$K/scripts/regressao.js"
wait $M $D $L; cat "$T/maluco.txt" "$T/dois.txt" "$T/limpeza.txt"
