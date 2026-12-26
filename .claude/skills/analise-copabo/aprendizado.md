# Aprendizado (máximo 40 linhas; junte em vez de acumular)

## Decidido pelo usuário: não apontar como erro
- Coluna POS do PDF fica 1, 2, 3, mesmo diferente do número no desenho. Tamanhos de letra, ordem dos botões da tela inicial e aviso de "próximo setor". Botão "Compartilhar Dados" fica com esse nome e sem contagem de cópia (recusado na v79).
- Ficha sem o título "Componentes / materiais"; Renomear e Limpar só no menu ⋯.

## Aceito ou conhecido: não apontar
- A aba mais antiga recarrega quando outra abre; reordenar não rola a tela sozinho na borda.
- O app casa defensas pelo nome da tela (o pintado nela), não pela posição de fábrica. Nome igual com dados nos dois aparelhos: ele pergunta. Não é troca. Traço na faixa preta fora da foto não aparece nem é salvo.
- Abas de placa/elemento/cunha da planilha mostram só números.
- "Corrrente", "AIUSTADOR", "cilindrico": grafia copiada do desenho; só mudar se o usuário pedir.

## Onde os erros se escondem
- Código novo da rodada anterior: a v73 perdia inspeções ao receber setor renomeado; a v74 impedia o app de reabrir após o pacote completo. Ataque primeiro o que mudou.
- Mudou a lista de defensas? Teste todos os pares de versão (antiga envia/nova recebe e o contrário). Se um nome passa a ser outra defensa, `SHARE_VERSION` precisa subir.
- Mesma ação por caminhos diferentes: o pacote completo funcionava pelas Configurações e falhava pela tela inicial.
- `history.back()` do próprio app cancela `location.reload()`: use `reopenApp()`.
- Casar defensas por nome: trocas, nomes reaproveitados, os dois aparelhos renomeando, arquivo de versão antiga.
- Gravação interrompida: fechar logo após digitar, celular sem espaço, duas abas.
- Telas com altura pequena (celular deitado): caixas sem rolagem escondem o "Fechar".
- Passos assíncronos lentos (GPS, endereço, PDF, câmera): a tela muda antes de terminarem.

## Agentes
- Dois agentes podem achar o mesmo erro com correções diferentes: teste as duas contra todos os casos antes de escolher.
- Na 3ª rodada, 56% dos tokens do agente eram bagagem de ferramentas que ele não usa: meça antes de cortar. Correção de agente pode esconder dados sem avisar: confira também quem já tem a versão publicada.
- O GitHub roda regressão, `dois.js` e `maluco.js` a cada envio (`.github/workflows/testes.yml`): caso novo entra sozinho.

## Limpeza
- O código já é enxuto: na v78 não restava variável sem uso. O `<label>` sem campo em `materialRowHtml` dá a aparência da linha: fica. `bindReorder` é grande mas é um gesto só, com estado compartilhado: dividir não ajuda.
- Classe `bg-r/g/y` é usada: o nome é montado em pedaços (`'bg-' + cor`).

## Armadilhas de teste
- Setor criado: use a tela (`addSectorPage`) ou chave válida para `isValidCustomKey`; marque "Não usar diagrama".
- Sabotou uma cópia para provar um teste? Confira que a sabotagem entrou mesmo antes de concluir algo.
- Toques com menos de 350 ms no mesmo lugar após troca de tela são ignorados de propósito.
- Material adicionado usa a chave `extra:0`, não o nome.
- nominatim é bloqueado neste ambiente: simule a resposta.
- Confira o texto dos avisos contra a tela: um aviso novo dizia "fora da lista" e a defensa estava na lista.
- openpyxl abre planilha que o Excel recusa: confira também com o LibreOffice.
- Só há Chromium: iPhone e Android de verdade nunca foram testados. Diga isso no relatório. O zoom da página (v79) no iPhone depende do Safari: não testado.
