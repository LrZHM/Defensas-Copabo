---
name: analise-copabo
description: Analisa o app Defensas Copabo (index.html) com 1 agente econômico, corrige os erros confirmados e aprende a cada uso. Use quando pedirem para analisar, testar, revisar ou procurar erros no app.
---

# Análise do Defensas Copabo

Um agente por rodada, nas 2 áreas que mais valem a pena, lendo só a fatia delas. O histórico escolhe e reveza as áreas;
a regressão protege o resto sem gastar agente.
`K` = `.claude/skills/analise-copabo`. `T` = uma pasta temporária nova.

## 1. Preparar (sem agente)
1. Atualize o branch com o `main`: o `index.html` às vezes é enviado direto pelo site do GitHub.
2. Leia `K/aprendizado.md`.
3. `python3 K/scripts/preparar.py T` — gera `T/src.html` (sem imagens em base64), `T/app/` (cópia que roda) e
   `T/agente.md` (instruções prontas) com as 2 áreas de maior pontuação. Se avisar "sem área", ponha a função em `K/areas.json`.
4. Sirva `T/app` numa porta e rode `BASE=http://localhost:PORTA/ node K/scripts/regressao.js`. Falha aqui já é um achado: não gaste agente com ela.

## 2. Rodar o agente
- Um só, com `model: sonnet`. O pedido é só: "Leia T/agente.md e siga." Nada mais: contexto repetido é gasto.
- Não solte outros por conta própria, nem para conferir: a conferência é sua. Não repita o trabalho dele enquanto roda.
- Só se o usuário pedir: `--areas a,b` escolhe as áreas; `--agentes N` gera N arquivos `T/<área>.md`, um por agente.

## 3. Conferir e corrigir
- Achado do agente é suspeita. Reproduza cada um antes de corrigir; descarte o que não se confirmar.
- Corrija em `index.html` com a menor mudança possível, aumente `APP_VERSION` (só se o app mudou) e rode a regressão de novo.
- Erro confirmado que dá para testar em poucas linhas vira caso novo em `regressao.js`.
- Publicar no `main` só com o ok do usuário.

## 4. Aprender (obrigatório, é o que melhora a próxima vez)
1. Para cada área: `python3 K/scripts/registrar.py --area X --graves N --outros N --falsos N --tokens N`
   (com 1 agente, divida os tokens dele pelas áreas)
   (`graves` = perde ou troca dados, ou trava; `falsos` = o agente apontou e não se confirmou; só conte o que foi conferido).
   Erro achado por você na conferência conta para a área dele; o mesmo erro em dois agentes conta uma vez.
   Faça o commit do app e só então `python3 K/scripts/registrar.py --fechar`, que grava a versão e o commit analisados.
2. Atualize `aprendizado.md`: decisões do usuário, falsos achados a não repetir, armadilhas de teste, onde os erros se escondem.
   Junte com a linha que já existe em vez de acrescentar outra; no máximo 40 linhas. Só fatos conferidos, sem dados pessoais (o repositório é público).
3. Se um passo desta skill atrapalhou ou gastou à toa, corrija este arquivo.
4. Inclua esses arquivos no commit. O aprendizado só vale para as próximas sessões depois que chegar ao `main`: diga isso ao usuário.

## 5. Relatório ao usuário
Português simples: o que foi achado e corrigido (graves primeiro), o que não deu para testar, tokens gastos comparados à rodada anterior, e quais áreas ficam para a próxima.
