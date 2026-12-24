---
name: analise-copabo
description: Analisa o app Defensas Copabo (index.html) com 5 agentes econômicos, corrige os erros confirmados e aprende a cada uso. Use quando pedirem para analisar, testar, revisar ou procurar erros no app.
---

# Análise do Defensas Copabo

Cinco agentes, cada um numa área, lendo só a sua fatia do código. O histórico decide quais áreas valem a pena.
`K` = `.claude/skills/analise-copabo`. `T` = uma pasta temporária nova.

## 1. Preparar (sem agente)
1. Atualize o branch com o `main`: o `index.html` às vezes é enviado direto pelo site do GitHub.
2. Leia `K/aprendizado.md`.
3. `python3 K/scripts/preparar.py T` — gera `T/src.html` (sem imagens em base64), `T/app/` (cópia que roda) e
   `T/<área>.md` (instruções prontas) para as 5 áreas com maior pontuação. Se avisar "sem área", ponha a função em `K/areas.json`.
4. Sirva `T/app` numa porta e rode `BASE=http://localhost:PORTA/ node K/scripts/regressao.js`. Falha aqui já é um achado: não gaste agente com ela.

## 2. Rodar os 5 agentes
- Um agente por arquivo `T/<área>.md`, todos de uma vez, com `model: sonnet`. O pedido é só: "Leia T/<área>.md e siga." Nada mais: contexto repetido é gasto.
- Se o usuário pedir outra área ou outro número de agentes, use `--areas a,b,c`.
- Não repita o trabalho deles enquanto rodam.

## 3. Conferir e corrigir
- Achado de agente é suspeita. Reproduza cada um antes de corrigir; descarte o que não se confirmar.
- Corrija em `index.html` com a menor mudança possível, aumente `APP_VERSION` (só se o app mudou) e rode a regressão de novo.
- Erro confirmado que dá para testar em poucas linhas vira caso novo em `regressao.js`.
- Publicar no `main` só com o ok do usuário.

## 4. Aprender (obrigatório, é o que melhora a próxima vez)
1. Para cada área: `python3 K/scripts/registrar.py --area X --graves N --outros N --falsos N --tokens N`
   (`graves` = perde ou troca dados, ou trava; `falsos` = o agente apontou e não se confirmou; só conte o que foi conferido).
   Erro achado por você na conferência conta para a área dele; o mesmo erro em dois agentes conta uma vez.
   Faça o commit do app e só então `python3 K/scripts/registrar.py --fechar`, que grava a versão e o commit analisados.
2. Atualize `aprendizado.md`: decisões do usuário, falsos achados a não repetir, armadilhas de teste, onde os erros se escondem.
   Junte com a linha que já existe em vez de acrescentar outra; no máximo 40 linhas. Só fatos conferidos, sem dados pessoais (o repositório é público).
3. Se um passo desta skill atrapalhou ou gastou à toa, corrija este arquivo.
4. Inclua esses arquivos no commit. O aprendizado só vale para as próximas sessões depois que chegar ao `main`: diga isso ao usuário.

## 5. Relatório ao usuário
Português simples: o que foi achado e corrigido (graves primeiro), o que não deu para testar, tokens gastos comparados à rodada anterior.
