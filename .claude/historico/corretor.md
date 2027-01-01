# Histórico: Corretor de texto
<!-- Não ler inteiro: python3 .claude/skills/economia/economia.py buscar "palavra" --area corretor -->

- **Ligação, corretor, Notas, SOS em etapas e vale-presente (12/11/2026, PR depois do #193, MUDA REGRAS — não publicadas;
  21 partes, 1037 testes):** prints dele. (1) **Arrastar para atender** (chamadas.js `montarEntrada`): o dedo começa em
  qualquer ponto do trilho (antes só na bola), movimento ouvido na janela (captura), reserva com toque, soltar depois de 55%
  vale; volta com mola, conclusão e setas animadas por requestAnimationFrame (funcionam com "remover animações", que zera as
  transições do CSS); `.hfl` com `data-sem-deslizar`/`data-sem-puxar` e nas CAMADAS do deslizar-flash.js. Teste
  `t-ligacao-arrastar.mjs` (toque real pelo CDP + reduced motion; o código antigo falhava começando fora da bola).
  (2) **Corretor** `corretor.js` (sem deps, por regras, no aparelho): acentos (dicionário + terminações -ção/-ções/-ência/
  -ância/-ável/-ível/-óvel/-zão), abreviações (vc, tbm, pq, hj, vlw...), erros comuns (concerteza, derrepente, seje, menas,
  mecher...), concordância frequente (a gente vamos, nós vai, fazem 3 anos, houveram, para mim fazer, entre eu e), "e/é",
  "esta/está", "ai/aí", "nos/nós", "tem/têm" com contexto, pontuação (espaços, "!!!!!!", vírgula antes de "mas", "?" nas
  perguntas, ponto final só em publicação), maiúsculas e nomes (Brasil, Florianópolis), letras/palavras repetidas; links,
  @, #, e-mails, domínios e números protegidos. `corrigirTexto(texto, {modo, pular, abreviacoes})` → mudanças com chave
  "de→para"; `corretor-tela.js` `revisarTexto` = folha "Revisar texto" (prévia com riscado/destacado, correções por tipo com
  chave liga/desliga, no chat "Escrever por inteiro | Manter abreviações"). Diário: "Formatar texto" virou **Corrigir e
  formatar** (corretor → formatarTexto) também na edição. Mensagens: chip `#chipCorretor` "Corrigir · N" acima do campo
  (450 ms depois de digitar, × dispensa; Configurações do chat "Sugerir correções ao escrever" = `config.corretor`).
  (3) **Notas** `notas.html/js/css` (menu → Minha conta): pastas (Pessoal, Ideias, Estratégias, Trabalho + novas), fixar,
  7 cores, arquivo, lixeira 30 dias com Desfazer, texto com "[ ] tarefa" (marca no cartão e no modo Ver), "• lista",
  "# título", "**negrito**", "---", #etiquetas, Enter continua a lista, prazo (Hoje/Amanhã/Sexta/escolher) com sugestão pelo
  texto (`prazoNoTexto`: amanhã, sexta, 14/11, dia 20), resumo (tarefas abertas, atrasadas, hoje, semana), 6 modelos
  (Estratégia, Plano da semana, Reunião, Metas, Ideia de negócio, Compras), busca sem acento, ordenar, duplicar, copiar,
  compartilhar, baixar .txt, corretor. Guarda no aparelho (`hf-notas-<uid>`) e na conta `notas/{uid}/itens/{id}` (regra
  nova, só o dono; sem ela avisa "guardadas neste aparelho"). Limpeza de conta apaga notas e rascunhos. Teste `t-notas.mjs`.
  (4) **SOS em etapas** (alertas.js): 1) Social na hora; 2) quem está perto "Se ninguém do Social aceitar em 3 min"
  (padrão com Social) | Na hora (padrão sem Social) | Não avisar; 3) equipe de segurança (`sos.equipe`, padrão ligado) =
  chamado `suporte` categoria `sos` prioridade urgente (fila Segurança, prazo 10 min em `prazoDe`) com mapa e link. A
  escalada é feita pelo aparelho de quem pediu (tela do SOS ou a lista "Seus pedidos", `precisaEscalar`/`escalarSos`;
  botão "Avisar quem está perto agora"); etapas ao vivo `etapasSos` com contagem. Regras: `sos` create com `equipe`/
  `escalarMin` (0–15), dono grava `publico: true`/`escaladoEm`/`suporteId`; `suporte` aceita `sos`. Sem servidor: se quem
  pediu fechar o app antes dos 3 min, a escalada só acontece quando ele abrir de novo (Cloud Function resolveria; Blaze).
  (5) **Ícones no lugar dos emojis** (`icones-hf.js`, sem deps: `iconeHtml/iconeEl`, `iconeSos`, `iconeMimo`,
  `iconePresente`, `iconeEspecie`) em SOS, pets, presentes (tipos, 12 mimos, cartão, lista, "quem pode mandar") e nos
  cartões do Mensagens; resumos das mensagens sem emoji. (6) **Vale-presente** (`presentes.tipo: "vale"`): valor para usar em
  qualquer negócio (serviço, saúde, oficina, imóveis...), dono conferido na regra; "Dar de presente" aparece em todos os perfis
  de negócio da vitrine (delivery/loja com itens = produto; os outros = `presentes.html?negocio=ID&tipo=vale`); quem recebe
  toca "Usar o vale" → cartão `acao: "usar"` para o negócio no Mensagens (contexto do negócio: `mandarMensagem` aceita
  `contexto`) e marca usado. Teste `t-sos-etapas.mjs` (21).
- **Corretor profissional (12/11/2026, PR depois do #194, sem regra nova):** pedido dele ("não identificou todos os erros").
  **Vocabulário** `corretor/lexico.txt` (205 mil palavras do português do Brasil, da mais usada para a menos; 2,1 MB, ~900 KB
  comprimido, baixa só quando o corretor é usado e o service worker guarda pelo `?v=1` — sw.js agora trata `.txt?v=`), gerado por
  `scripts/corretor/gerar-lexico.py` (hunspell + hunspell-pt-br = VERO 24.2 confere cada palavra da lista FrequencyWords pt_br_full;
  licenças em `corretor/LEIA-ME.txt`: VERO LGPL/MPL, lista CC-BY-SA 4.0, então o lexico.txt é CC-BY-SA). O pacote npm
  dictionary-pt-br vem SEM `FLAG UTF-8` (recusa palavras certas) e o nspell é lentíssimo com pt: usar o hunspell do sistema.
  `corretor.js`: `carregarLexico()`/`definirLexico(texto)`/`lexicoPronto`, `sugerirPalavra(w)` = acento (`ACC`: sem acento →
  com acento) > som (`chaveSom`: ç/ss/sc/xc, ch/x, s entre vogais = z, g/j, lh = i, l no fim da sílaba = u, ei/ai antes de x, ou = o,
  n/m antes de consoante, e/o finais; `FON` = melhor palavra por chave; som ganha bônus) > digitação (`umaLetra`: trocada/faltando/
  sobrando/invertida, tecla vizinha `VIZ` e letra dobrada custam menos), escolhida por frequência; `conf` alta (aplica) ou media
  (sugestão desligada, a pessoa liga); `acentoProvavel` (palavra sem acento que existe mas é rara: "ate" → "até"; `AMBIGUAS` fora);
  `gemeaComum` (rara que soa igual a uma muito usada: "pexe" → "peixe", sugestão); palavras sem sugestão → `desconhecidas`
  ("Não encontradas no dicionário" + "+ dicionário" = `adicionarAoDicionario`, `hf-dicionario` no aparelho); `ESTRANGEIRAS`
  (pet, cookies, e-mail, Google, delivery...) não são erro; nome próprio no meio da frase, siglas e palavras com número ficam de fora.
  Regras novas: crase (às vezes, à vontade, ir à praia, à direita, ontem à noite, "as 10h" → "às 10h"), mal/mau, traz/trás, pôr,
  vêm/têm, aí/dá/tô com contexto, concordância "eu vai/vocês vai/eles foi", plural "as coisa" (sugestão), futuro "se eu ver/quando
  puder" (sugestão), "há 5 anos atrás" (sugestão), "a fim de", "o porquê", "com eu" → "comigo", oque/denovo/encima/atoa..., vírgula
  do cumprimento ("Oi, tudo bem?", "Bom dia, Ana,"), "por favor" entre vírgulas (sugestão), "?" só em pergunta de verdade (não com
  "me avise/por favor"; frase longa = sugestão), horas e valores ("10hrs" → "10h", "R$50" → "R$ 50"), sem ponto final em linha de
  tarefa/título das Notas. Tela (`corretor-tela.js`): carrega o dicionário com rodinha, grupos por tipo (inclui Crase), "Sugestões
  para conferir" (etiqueta Sugestão, desligadas), "Não encontradas no dicionário". Mensagens: o dicionário baixa ao focar o campo e o
  "Corrigir · N" conta correções + sugestões + não encontradas. Medido: 63/63 frases (`t-corretor.mjs`, sem emulador), 108 de 112
  erros comuns e ZERO mudança nos textos certos das páginas Termos/Ajuda/Sobre/Privacidade/Diretrizes/Segurança; ~8 ms num texto de
  1.600 letras. Teste de tela `t-corretor-tela.mjs` (14).
- **Corretor 2ª etapa + Notas no Mensagens (12/11/2026, PR depois do #195, sem regra nova):** texto do dono que o corretor
  não pegava. `corretor.js`: `concordarSujeito` (passo 3b depois das REGRAS): quem faz a ação (nós/nois, eu, eles/vocês, artigo
  no plural + palavra, menos depois de preposição) → 1º verbo (pula não/já/me...) conjugado por `conjugar(w, pessoa, tempo)`
  (`VERBOS_IRR` + `TERMINACOES` ava/ia/ou/eu/iu/asse/esse/isse/ará/presente; a forma nova PRECISA existir no léxico) e o verbo
  ligado por "e" sem outro sujeito ("fomos ao mercado e compra" → "compramos"; depois de passado, presente -ar vira passado:
  "fui ... e compra" → "comprei"); oração sem sujeito depois de "quando/assim que" = sugestão. REGRAS novas: "foi umas X" →
  "uma", plural com `pluralizar` (ão/el/ol/l/m/r/z; alta, sugestão só com os/as/nos/nas + cara de verbo), "sem compra nada" →
  "sem comprar", "ninguém não" → "ninguém", ", mais quando" → ", mas", "agente" + verbo, "ir no mercado" → "ao", "na praia" →
  "à", "vamos ... ontem" → "fomos", gênero `generoAdj` ("uma situação muito complicado", "a casa é muito bonito"; sem
  intensificador só com cara de adjetivo; não depois de infinitivo). Sub das REGRAS pode devolver `{para, conf}`. "Como se" não é
  pergunta. Falsos alarmes: ZERO nas páginas Termos/Ajuda/Sobre/Privacidade/Diretrizes/Segurança/Como ordenamos/Clientes/
  Profissionais. `t-corretor.mjs` 95/95. **Notas como conversa:** linha fixa `#convNotas` no alto da aba Pessoal (`itemNotas`,
  `resumoNotas` lê `hf-notas-<uid>`: última nota, tarefas abertas, atrasadas; evento storage atualiza), abre `#notasPane`
  (iframe `notas.html`, `html.embutido` sem topo/barra) no lugar da conversa, `mensagens.html?notas=1`, voltar/seta fecham
  (`abrirMinhasNotas`/`fecharMinhasNotas`; `abrirNotas` antigo = notas do CLIENTE). Teste `t-notas-chat.mjs` (16).
- **Corretor que aprende (12/11/2026, PR depois do #196, sem regra nova):** `corretor/contexto.json` (~770 KB, ~250 KB
  comprimido; carrega junto com o léxico em `carregarLexico`, service worker guarda `.json?v=`) gerado por
  `scripts/corretor/gerar-contexto.py` do Machado de Assis (domínio público, corpus "machado" do NLTK baixado do
  raw.githubusercontent.com — a rede daqui só alcança GitHub e registros de pacotes; Mac-Morpho/Floresta NÃO usados: licença
  "distributed with permission"). 26 grupos que se confundem (e/é, a/à/há, as/às, mas/mais, mal/mau, esta/está, nos/nós,
  pais/país, da/dá, ai/aí, traz/trás, por/pôr, ate/até...); traços = palavra antes/depois e os pares (sem acento); Bayes
  ingênuo com mistura na frequência geral do traço; `lim[grupo] = [alta, media]` = margem medida em 10% das frases fora do
  treino (≥99% acerto liga sozinho, ≥93% vira sugestão; 99 = nunca), no aparelho com piso 4/3 (`corrigirPeloContexto`, passo
  1b, só em palavra escrita SEM acento, não em nome próprio). **Aprende com a pessoa** (`aprenderEscolhas` chamado pelo
  "Aplicar" da corretor-tela, `hf-corretor-gosto` no aparelho): desligou 2+ vezes → vem desligada; 4+ e nunca aceitou → some;
  sugestão ligada 2+ vezes → vem ligada (`confAprendida` dentro do `anotar`). Regras novas: "Dá pra", "me da atenção" → dá,
  "o carro e azul" → é, "ontem ... pode vir" → pôde, "mau educado" → mal-educado. REGRA com lookahead precisa de sub função
  (a troca por texto re-aplica a regex só no trecho casado). Falsos alarmes nas 9 páginas: só 3 sugestões desligadas.
  `t-corretor` 110/110; `t-corretor-tela` confere o contexto.json e o aprendizado.
- **Corretor com textos atuais + regressão logística (12/11/2026, PR depois do #197, sem regra nova):** pedido dele ("treinar
  com textos atuais"). `gerar-contexto.py` agora: `python3 gerar-contexto.py ../../corretor/contexto.json machado.txt:1
  modernos.txt:6` (fonte:peso; `HF_C` = regularização, padrão 1.0; usa scikit-learn: `pip install scikit-learn`).
  modernos.txt = frases "# text =" dos .conllu das Universal Dependencies (GSD, Bosque só ids "CF", PUD, PetroGold, Porttinari,
  DANTEStocks; CC BY/CC BY-SA; baixar de raw.githubusercontent.com/UniversalDependencies/UD_Portuguese-X/master/pt_x-ud-
  {train,dev,test}.conllu; os .conllu ficam na MESMA pasta do 1º arquivo, o script lê as classes deles). Modelo v3: regressão
  logística por grupo (`m[grupo] = {c, b, w}`), traços l/r/ll/rr (palavras), lp/rp/pp/rq/lq (classes: `pos` = "palavra=N,..."
  12 mil palavras, reserva pela terminação em `classeCtx`, igual ao `classe` do python) e rs/ls (3 últimas letras);
  `lim[grupo] = [alta, media]` = probabilidade mínima medida fora do treino (99,7% de acerto com 30+ casos / 95%; 1 = nunca),
  no aparelho com piso 0,9/0,7 (`probCtx`). Grupos só se as formas sem acento são palavras do lexico.txt. contexto.json ~230 KB
  comprimido (`?v=2`). **Padrões com classe** em `corrigirPeloContexto`: artigo + substantivo + "e" + adjetivo/advérbio no fim
  da frase → "é" (`fecha`), "já e tarde" → "já é", "esta" + adjetivo depois de pronome ou artigo+substantivo → "está".
  **Falsos alarmes medidos** (`_testes/corretor-falsos.mjs PASTA`: 6 mil frases certas de cada fonte, mudanças automáticas):
  128 → 23 (vários são erros de verdade nos tweets). Correções nas regras antigas: plural só com substantivo/adjetivo
  (`classeSegura`), "fazem" só com tempo, haver/desde/ora/presente não conjugam, "eu é que"/"X é que" não mexe, pronome depois
  de preposição não é sujeito (lookbehind nas regras de eles/nós/eu), "nos" sem acento só com vai/está/foi/precisa/ficou,
  artigo+palavra depois de "e/ou" vira sugestão, expressões de tempo ("alguns minutos") e "outros/alguns" no meio da frase
  não são sujeito, gênero não depois de preposição nem com "mais/menos" + palavra que não é adjetivo, "como esta" só no fim.
  `t-corretor` 129/129.
- **Dicionários do corretor compactos (19/11/2026, PR depois do #239, sem regra nova):** pedido dele ("converta, vê se vale
  a pena"). O site agora baixa `corretor/lexico2.txt` (palavras em ordem alfabética só com o que muda da anterior + faixa de
  uso q = 1,02) e `corretor/contexto2.json` (v4: 1 peso por pista em centésimos inteiros, pistas juntas por tipo; SEM perda).
  Os legíveis foram para `scripts/corretor/fonte/` (não publicados); `scripts/corretor/compactar.py` gera os compactos
  (rodar depois do gerar-lexico/gerar-contexto). `definirLexico`/`definirContexto` aceitam os dois formatos. Medido:
  1.180 → 709 KB comprimidos (−40%); abrir +36 ms (1× por sessão). Comparado com o antigo: 10 de 8.448 textos e 89 de
  48.519 palavras erradas (0,2%) com outra sugestão, todos quase empate. Testados: faixa 1,05 (−49%, 0,5% muda) e as mais
  usadas na ordem exata (pouco ganho).
- **Corretor v5: hashing + grupos novos (19/11/2026, PR depois do #240, sem regra nova):** pedido dele ("converter em
  sequência de números"). `gerar-contexto.py` (v5, padrão; `HF_HASH=0` = v3 antigo): cada pista vira FNV-1a 32 bits & máscara
  = posição numa tabela do grupo (potência de 2 ≥ 4× as pistas, `HF_FATOR`), treino já feito no espaço do hash (`Hasher`),
  pesos < 0,05 zerados, 1 byte com escala por grupo (`m[g] = {c, b, bits, off, s}`); fonte em base64 (`tabela`), `compactar.py`
  separa em `corretor/contexto3.json` + `corretor/pesos3.bin` (contexto2.json saiu). corretor.js: `definirContexto(dados,
  pesos)` (v5 lê Int8Array; também aceita base64), `fnv`, `carregarContexto` baixa os dois; sw.js guarda `.bin?v=`. Grupos
  novos (só entram os que o treino acerta): onde/aonde, conserto/concerto, senso/censo, sexta/cesta (vêm como sugestão);
  haja/aja, cumprimento/comprimento, assento/acento, cela/sela não passaram. `HF_AVALIAR=1` = treino 80%/calibração 10%/
  avaliação 10% com erros simulados (antigo: 5.549 corrigidos, 10 certos estragados; v5: 5.773 e 16, em ~15,9 mil certos).
  Pesos 201 → 115 KB comprimidos (−43%), abrir 20 → 3 ms; corretor real igual (1.728 × 1.733 textos consertados).
  Textos: baixar machado.zip do nltk_data e os .conllu das UD pelo raw.githubusercontent.com (Tatoeba/HuggingFace bloqueados
  daqui; ele mandou o `por_sentences.tsv.bz2`). **Tatoeba (mesmo PR #241):** `preparar-tatoeba.py` tira as frases com cara
  de Portugal (439 mil ficam) e entra como `tatoeba.txt:1:x` (peso 1; 10% fora do treino). A calibração usa teste + essas
  frases (com só o teste o "e/é" perdia a correção automática) e a sugestão exige 97% (era 95%). Resultado no corretor:
  textos consertados 1.690 → 1.810 (atuais), 1.658 → 1.711 (Machado), 2.295 → 2.617 (dia a dia), 0 textos certos
  estragados; 42 grupos (novos: tem/têm, de/dê, dúvida, séria, mágoa, fábrica, haja/aja; conserto/concerto quase não
  sugere mais). Nas páginas do site: 0 mudanças automáticas, sugestões erradas 6 → 23 em 1.408 frases (quase todas
  "X e" → "X é" em listas; piso da sugestão 0,8/0,9 testado e não compensou). Pesos 115 → 161 KB comprimidos.
  `contexto3.json`/`pesos3.bin` agora `?v=2`. t-corretor 135/135.
- **Regras senão/demais/sessão/mas + Tatoeba no main (19/11/2026, PR depois do #241, sem regra do Firestore):** o #241 foi
  mesclado ANTES do commit do Tatoeba (e531065), que veio neste PR (cherry-pick). corretor.js REGRAS (depois do "a onde"):
  "senão" + chover/der/for/puder... → "se não" (alta); ", se não (você) vai/perde/fica..." → "senão" (sugestão); "nada demais"
  → "nada de mais", "demais ou de menos", "os/as/dos... de mais" + verbo/fim → "demais", adjetivo/verbo + "de mais" no fim →
  "demais"; sessão (cinema, terapia, fotos...) × seção (frios, jornal, eleitoral...) × cessão (direitos, uso, crédito,
  imóvel) — "cessão" escrito nunca é trocado por sessão/seção ("cessão de livros" é certo); "pessoas/coisas/notícias... mas"
  no fim → "más", "boas ou mas" → "más", ", más eu/não..." e "Más" no começo → "mas". Conferido: 0 mudanças nas páginas do
  site; em 10 mil frases certas que têm essas palavras, 1 automática ("Nada demais", erro de verdade no texto) e 2 sugestões.
  t-corretor 153/153.
- **Prova independente do corretor + listas sem "e/é" (19/11/2026, PR depois do #242, sem regra nova):** pedido dele (itens 1 e 2
  da avaliação do corretor). `_testes/corretor-prova.mjs` + `_testes/corretor-prova/nilc-ugc.json` (corpus NILC de erros reais,
  CC0: 1.699 frases de avaliações de produtos, 4.083 erros marcados por linguistas; frases ÍMPARES = ajuste, PARES = prova — não
  olhar caso a caso). Nota = F0,5 (precisão pesa o dobro). `_testes/corretor-paginas.mjs` = falsos alarmes nas 960 frases das
  páginas do site. Achados e correções (corretor.js): palavra colada em número/código não é corrigida (mp4, 80cm, n8, v=abc),
  palavra sem vogal é sigla (hd, pc, lg), palavra de 2–3 letras só vira sugestão (al→ao, of→o, the→te eram automáticas),
  termos de eletrônicos/marcas em ESTRANGEIRAS, risadas "hahaa", "ou silencio uma conversa" (verbo antes do objeto não ganha
  acento), "para que eu possa" (subjuntivo não vira "posso"), `naoSugerir` (e/é em listas: "você e a pessoa", "o plano e o
  período", "X, Y e Z", "agora e edite"; "não publica" verbo; "mais corridas"). Resultado: prova 81,5 → 89,2 (precisão 82,7% →
  93,1%; palavras certas estragadas 1,7% → 0,4%; corrigidos sozinhos 76,4%); páginas do site 23 sugestões erradas → 0;
  frases certas atuais (UD) automáticas 1.265 → 1.046 e e→é sugeridas 78 → 58. Regras novas de "não e"/"isso e" testadas e
  tiradas (5 acertos a mais, 5 alarmes falsos a mais). t-corretor 153/153.
- **Corretor: regência, verbo antes do sujeito e vírgula (19/11/2026, mesmo PR #244, sem regra nova):** itens 3 e 4 dele. Tipo
  novo `regencia` (TIPOS_CORRECAO, grupo e ícone no corretor-tela.js). REGRAS: "assistir o filme/a novela/os jogos" → ao/à/aos
  (só com o que se VÊ: lista fechada; "assistiu o paciente" fica; "a" + plural já é preposição), "obedecer as regras" → às
  (sugestão), "prefiro mais X" → "prefiro X" (sugestão; "mais tarde/cedo" ficam), "namorar com" → "namorar" (sugestão; "meu
  namoro com" fica). Sujeito depois do verbo: "existe/falta/sobra/acontece + os/as/muitos/dois... + plural" → plural (alta);
  "chegou/começou/terminou/acabou/saiu/apareceu/surgiu" → sugestão; só no começo da frase ou depois de que/quando/ainda/já/não...
  (com sujeito antes não mexe); vezes/horas/dias/anos só contam com faltar/sobrar ("aparece duas vezes" fica). "devem/podem/vão
  haver" → singular. Vírgula: conectivo no começo (Porém, Contudo, No entanto, Além disso, Ou seja, Por exemplo, Por outro lado,
  Sendo assim, Dessa forma...; Aliás/De fato/Na verdade/Infelizmente/Felizmente/Resumindo só sugestão; "Isto é" e "Em seguida"
  NÃO: "Isto é feito"), ", pois" (não "pois é/pois não", nem depois de e/ou/mas/que) e "Sim, eu vou" / "Não, eu..." (sugestão).
  `vocativo "Obrigado, Ana"` e ", mas" já existiam. Conferido em 37,5 mil frases certas (UD, baixadas para o scratchpad):
  66 automáticas + 21 sugestões, quase todas vírgulas que faltavam de verdade ("Porém o uso..."). Prova NILC 89,1 (só ortografia:
  os 2 "estragos" novos são "assistir aos jogos"/"à tv", corretos). Páginas do site: 0. t-corretor 177/177; t-corretor-tela ok.
- **Corretor profissional (19/11/2026, mesmo PR #244, sem regra nova):** pedido dele ("mais profissional e completo").
  `_testes/corretor-banco.mjs` (190 erros em 11 categorias + 41 certas) e `_testes/corretor-banco-prova.mjs` (65 erros + 15 certas
  escritos ANTES das regras, nunca usados para ajustar). Antes → depois (com sugestões): banco 44,7% → 98,4%; prova do banco 38,5% →
  98,5%, 0 frases certas mexidas. Regras novas (bloco "regras profissionais" nas REGRAS): por que/porque/por quê (pergunta direta,
  fim, indireta), crase que não existe (à pé/prazo/ela/você/partir, à + verbo) e que falta (à disposição, à vista no pagamento,
  à noite/tarde depois de verbo, à procura, à espera, à mão, à milanesa, à uma hora), nada a ver/tem a ver, a meu ver, haja vista,
  sob medida/ponto de vista, iminente, infringir, vultoso, despercebido, em vez de (sugestão), acerca de, há cerca de (sugestão),
  preferir X a Y (sugestão), senão, menor de idade, mal-humorado, consertar (o carro), futuro do subjuntivo com pronome (se eu vir,
  se eles tiverem, quando nós pudermos), eu dei/eu caibo, tinha chegado/trazido, gerundismo (sugestão), vendem-se casas, meio
  cansada, é proibida a entrada (sugestão), elas mesmas, conosco, para eu + verbo, hífen (ex-, pós-/pré-/pró-, vice-, recém-,
  sem-terra, boas-vindas, mal-entendido; prefixo + hífen que o acordo juntou só com a lista `PREF`: autoestima, antirrugas,
  minissérie, coautor, infraestrutura; não junta pronome "vende-se" nem "Mega-Sena"/"nova-iorquino"), repetição de ideia (tipo novo
  `estilo`, sugestão: subir pra cima, repetir de novo, há anos atrás, elo de ligação, ganhe grátis...), "e etc"/"etc...", "10:00h"
  → "10h" (em `unidades`: números são protegidos nas REGRAS), "....", dia/mês com minúscula no meio da frase ("Sete de Setembro"
  fica). ORTOGRAFIA: fazerei/trazerei/dizerei, fazido, ponhei, trusse, manteu/deteu/interviu, requiz, microondas, dia-a-dia,
  fim-de-semana, mão-de-obra. Bugs: "Quando eu puder, vou" ganhava "?" (`subordinada`), "Nos vemos" virava "Nós vemos"
  (`naoSugerir`), "fazerei" virava "fazerem", "requiz" virava "cheques". Atenção nas REGRAS: regra com texto fixo e lookahead
  POSITIVO não funciona (a troca reaplica a regex só no trecho casado) → use função; e P() termina com `(?![L])`, então padrão
  que acaba em espaço precisa de `new RegExp` sem o P. Maiúscula não passa pelo `comoOriginal`. Conferido: páginas do site 0;
  NILC 88,9 (os "estragos" novos são acertos: pós-venda, micro-ondas, pra eu descrever); UD +44 automáticas, quase todas ortografia
  antiga (fim-de-semana, auto-estrada, co-autor) e passiva ("fez-se modificações"). t-corretor 177/177, t-corretor-tela ok.
- **Corretor: verbo na forma errada (19/11/2026, PRs #246 e seguinte, sem regra nova):** frase do dono ("não conseguir toma café,
  depois sair correndo... mais esqueci... tive que volta"). REGRAS novas: depois de tive que/vou/quero/posso/preciso/consegui/
  comecei a... o verbo vai com R ("volta" → "voltar"; substantivo fica depois de verbo transitivo: "conseguiu tutela"; pronome
  colado "espalhá-la" fica); "pra/para + verbo" (só verbo de verdade: "para casa" fica); infinitivo -ir no lugar do passado
  ("eu não conseguir" → "consegui", "depois sair" → "saí", acento quando a raiz acaba em vogal, menos gu/qu) só quando a frase
  conta o que aconteceu (tem "eu" ou outro verbo -ei/-i), não depois de de/pra/vou/quero..., não com se/quando/caso (futuro do
  subjuntivo) nem coordenado a infinitivo/gerúndio ("reagir e impedir"); "mais" + verbo no passado/estava/não → "mas" (não em
  "cada vez mais", "nada mais", "mais nada/ninguém" sem verbo no passado depois, "mais X do que"). Também (#246): "à noite"
  depois de verbo de ação, "prefiro mais ... do que" numa sugestão só, "se eu vir" sozinho. Banco: categoria "Verbo na forma
  errada" (11); prova do banco +8 casos e +8 certas escritos antes das regras (98,6%). UD (38 mil frases certas): só 2 mudanças
  novas, ambas erros reais ("pode causa", "podemos encontra"). t-corretor 191/191.
- **Rede neural do corretor testada e NÃO adotada (19/11/2026, PR depois do #242, site não muda):** pedido dele ("entender a
  frase toda"). `scripts/corretor/treinar-neural.py` (PyTorch, `pip install torch`, só CPU): GRU bidirecional sobre até 20
  palavras de cada lado, palavras por hashing FNV (V=2^14, 24 números por palavra, 48 de memória; 425 mil parâmetros ≈ 400 KB a
  mais para baixar), a palavra em dúvida vira marcador do grupo; mesma divisão do `HF_AVALIAR`. Resultado (frases nunca vistas,
  60 mil/200 mil exemplos por grupo, 3/5 passadas, ~13 min): sozinha corrige MENOS que o modelo atual (5.223 × 6.475; dia a dia
  19.071 × 22.987); média das duas +4% de correções (6.730; 23.922) mas estraga o dobro de palavras certas (15 × 6; 19 × 13).
  Não compensa o download nem o risco. Caminhos se ele quiser de novo: rede "por cima" do modelo atual (empilhada), muito mais
  texto, ou revisão por IA no servidor (Claude API numa Cloud Function, precisa do Blaze).
