# Histórico: Mensagens e Notas
<!-- Não ler inteiro: python3 .claude/skills/economia/economia.py buscar "palavra" --area mensagens -->

- **Editar e apagar mensagens** (Mensagens e chat da equipe; PR depois do #37), `msg-acoes.js` (janelas comuns):
  apagar para mim = `usuarios/{uid}.ocultasMsg` (`{conv: [ids]}`, equipe usa `"eq_"+conv`, sem regra nova);
  apagar para todos = a mensagem vira `{remetenteId, criadoEm, apagada:{por,em}}` (equipe: `autorId,nome,em,apagada`)
  e o conteúdo vai junto (writeBatch) para `conversas/{c}/apagadas/{id}` / `equipe_apagadas/{id}`; lê por 24 h a
  partir de `apagadaEm` (sem `expiraEm`: o cliente não grava request.time+24h), depois quem abrir a conversa apaga.
  Denunciar marca `denunciada`; e se existe `denuncias/mensagem_{id}_{quemRecebeu}` (mesmo feita antes de apagar) só a moderação apaga o conteúdo. Editar: `texto`, `editadaEm`, `edicoes` (lista de
  `{texto, em}`, `em` = `editadaEm` ou `criadoEm`/`em` anterior; regra usa `concat`, slice `[0:0]` dá erro).
  Editar e apagar para todos só até 10 min do envio (regra `noPrazoDeMexer`, cliente `podeMexer`; apagar de vez também). Cartões (pedido/avaliação) não se editam. Com as regras antigas: apagar p/ todos apaga de vez, editar avisa.
  PR #38 mesclado (sem o commit dos 10 min, que foi para o PR seguinte). **Regras publicadas por ele em 13/10/2026**
  (versão 4ª das 9 partes, com equipe_info, editar/apagar e 10 min; 137 testes). Menu do painel: trava só `html`.
- **Mesmo PR (#69), parte 3 (sem regra nova):** cartão de pedido novo no chat (`cartaoPedido` em mensagens.html:
  número `#`+6 do id da mensagem, negócio, situação + etapas com nome `pd-passos`, itens com "ver todos", subtotal/entrega/
  cupom/total, entrega, pagamento, obs; negócio tem "Confirmar pedido"/"Marcar: próxima" + ⋯; cliente cancela só antes
  de confirmar; `mudarStatusPedido` publica o cartão de status de sempre); `pedido.prazo` ("30–45 min") gravado pela
  vitrine. Vitrines: botão **Filtros** (`FILTROS[TIPO]`, gaveta com contagem ao vivo "Ver N resultados", quartos e preço
  nos imóveis, `hf-filtros-{tipo}` no aparelho, etiquetas `#vtAtivos` com ×); Local + Filtros em cima e categorias
  embaixo. Início: filtro por tipo nos carrosséis (`filtroTipos`, `.hm-filtro`; revezar tem `_geracao`). Teste
  `t-pedido.mjs`, `t-filtros.mjs`. Hashtag hoje abre o Diário filtrado (`feed.html?tag=`); sugerido: página da tag no Explorar.
- **Mesmo PR (#69), parte 4:** prévia do perfil no chat com média das estrelas (`lerResumos` dos `neg_`), estrelas em
  cada negócio, selo "Perfil verificado" e @/cidade em chips; gaveta não seleciona texto. Clipe do chat = gaveta
  **Anexar** (`abrirAnexar`: Galeria, Câmera `#inputCamera capture`, Localização e Endereço vão para o campo de texto,
  Fazer pedido = prévia do perfil, cartão de cada negócio meu via `cartaoDeNegocio`). Teste `t-anexar.mjs`.
- **Localização no chat + teclado (PR depois do #70, sem regra nova):** Localização e Endereço do Anexar viram **cartão**
  (`cartao {tipo:"local", lat, lng, precisao, endereco}` / `{tipo:"endereco", endereco, linha2, lat?, lng?}`; `cartaoLocal`
  com mapa de azulejos do OpenStreetMap `mapaEstatico` (z16, sem chave, crédito "© OpenStreetMap"), "Como chegar" e
  "Copiar"; antes de enviar abre a gaveta com a prévia). Nome da rua (reverse) e ponto do endereço (search) pelo Nominatim
  só na hora de enviar. CSP do mensagens.html: img-src `tile.openstreetmap.org`, connect-src `nominatim.openstreetmap.org`.
  Localização antiga em texto ("📍 Minha localização: https://maps.google.com/?q=...") é desenhada como cartão.
  **Teclado escondia o campo:** todos os .html com `interactive-widget=resizes-content` no viewport; no mensagens.html a
  `.app` usa `var(--vv)` (altura do visualViewport quando o teclado abre, reserva p/ Safari). No teste os azulejos e o
  Nominatim são simulados (`ctx.route`), a rede daqui bloqueia o OpenStreetMap. Teste `t-anexar.mjs`.
- **Flash: limitador, desfazer/refazer, respostas no chat e Responder direto no Mensagens (02/11/2026, PR depois do #131,
  sem regra nova):** prints dele. **Limitador de fotos:** o seletor do celular não limita quantas a pessoa marca; se vierem
  mais do que cabe, `escolherDentre(arqs, max)` abre "Escolha até N fotos" (`.fe-escolha`, as primeiras já marcadas com o
  número da ordem, "N de N", a 5ª não entra, "Usar N"); "Foto por cima" conta as que já estão (`vagas`, botão "mais 2"/
  "4 de 4"). **Desfazer/refazer** (`.flash-hist` no alto do cartão: ↶ · "Desfeito: Mover texto" · ↷; `marcar(rotulo)`,
  `nomeFig(t)`, `renomearUltimo`, `avisarHist`, pilhas `historico`/`refeitos` até 40, Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y; some
  ao arrastar e com painel aberto; apagar na lixeira avisa "Foto apagada · toque em ↶ para desfazer"). **Chat no modelo
  único (como o Instagram):** `cartaoFlash`/`cartaoCaixa` em mensagens.html = `.rsp`: linha pequena ("Você respondeu ao
  flash de Ana"), miniatura compacta 132 px 9:16 (`.rsp-mini`, toque abre; "Flash indisponível" cinza) ou cartão da caixa
  compacto (`a.rsp-cx`), emoji da reação no canto (`.rsp-emoji`) e o texto num balão igual aos outros (`.rsp-txt`, cores
  `--bubble-me/other`); a bolha não tem mais fundo/borda. **Responder (caixa) abre a página de Mensagens de vez**:
  `responderNoChat` → `irParaPagina(url)` (rede.js: fecha as folhas, espera o passo sair do histórico e navega) com
  `mensagens.html?conversa=ID&volta=1` (abre a conversa sem passo próprio: um voltar volta ao flash, que reabre). Teste
  `t-flash-limite-desfazer.mjs` (18); `t-flash-respostas`, `t-flash3`, `t-voltar` atualizados.
- **Balões "vidro e neon" (09/11/2026, PR depois do #171, sem regra nova):** pedido dele ("feios, quero profissional e
  futurista"). Bloco no fim do mensagens.css (v=7) substituiu o "preto e azul" do #171: seus balões em degradê ciano com
  brilho de vidro e halo azul, os da outra pessoa em vidro escuro com borda luminosa (branco no claro), cantos de 20 px,
  hora com números alinhados. Player de áudio (audio-ondas.js v=2, vale também no chat da equipe e nas denúncias): anel de
  progresso em volta do play (`--p` gravado no `progresso`, conic-gradient com máscara), botão com brilho e pulso tocando,
  ondas arredondadas que acendem com brilho, velocidade em pílula com borda.
  2ª versão (mesmo PR, prints dele: "o play branco ficou estranho"): no SEU balão o play é vidro escuro com ícone branco
  (sem disco branco) e os cartões que você manda (Pix, localização, avaliação, pedido...) ficam neutros com borda ciano
  (`.minha .bolha.cartao-msg:not(...)`), em vez de pintados de ciano pelo balão. mensagens.css v=8.
  **Deslizar para responder (mesmo PR):** `ligarDeslizarResponder(bolha, msgAtual)` em mensagens-app.js: só toque, para a
  direita (decide nos primeiros 10 px; mais para o lado que para cima ×1,4), balão com resistência depois de `LIMITE_RESP`
  58 px, ícone `.desliza-resp` atrás (fica ciano `.pronto` e vibra), soltar depois do ponto chama `responder(m)`; apagada e
  pendente não deslizam; `.bolha { touch-action: pan-y }`. **Lista de conversas reorganizada:** cabeçalho com título 26 px e
  botões redondos (Nova conversa em degradê), abas em controle segmentado, busca 44 px, filtros com contorno e número de não
  lidas da aba (`.pill-n`), conversas em linhas arredondadas sem divisória (não lida com fundo ciano leve), avatar 52 px,
  títulos `.conv-secao` "Fixadas"/"Conversas" e alfinete (`pin`) no nome da fixada. Teste `t-deslizar-responder.mjs` (12).
- **Mensagens no jeito do WhatsApp (09/11/2026, PR depois do #172, sem regra nova):** prints dele. **Papel de parede Ponte
  SAIU** (ele não tem autorização da imagem `ponte-help.webp`; quem tinha vai para o Pontilhado; a imagem continua em outras
  páginas — perguntar se também deve sair de lá). Topo só com Suporte e Configurações (Início, Selecionar e Nova conversa
  saíram); **"+" flutuante** `.fab-nova` (`#btnNovaConversa`, embaixo à direita acima da barra; na aba Chamadas vira Nova
  chamada, `pintarFab`). **Segurar a conversa = seleção** (`ligarToqueLongo(el, (x, y, porToque))`: toque → `entrarSelecao`;
  clique direito do mouse → menu antigo; o `contextmenu` do Android conta como toque): barra `#barraSelecao` com voltar, número,
  Fixar, Silenciar (`marcarLote`), Arquivar, Apagar e ⋯ (`#selMais`: Selecionar/Desmarcar todas, Classificar e Abrir quando 1);
  caixinha ✓ na foto (`.sel-marca`); sem nenhuma marcada sai; voltar.js trata `body.selecionando #barraSelecao` como camada
  (voltar do celular sai da seleção; Esc no `#barraSelecao`). **Nada de selecionar texto ao segurar** (`user-select: none` em
  `.app`/menus/balões; campos continuam). **Prévias** `previaLista`: ícone no lugar de 📍🏠🎥📞⚡💬 e para Foto, Vídeo,
  Mensagem de voz, Pix, Pedido, Orçamento..., perdida em vermelho, "Nova conversa" em itálico. **Balões 3ª versão** (ele não
  gostou do ciano/brilho): seus = azul profundo `#0b7cb3→#096896` no escuro / `#d2effc` no claro, da outra pessoa `#1b252c` /
  branco, sem halo. **Áudio no modelo do WhatsApp** (`criarPlayerAudio({ foto, lado })` em audio-ondas.js v=3, classe `.wa`):
  foto de quem gravou com microfone (sua à direita, da outra pessoa à esquerda), play sem disco, onda com ponto `.hf-audio-ponto`
  (`--p`), velocidade no lugar da foto enquanto toca; chat da equipe e denúncias continuam com o player sem foto. Enviar com
  **avião de papel** (`i-enviar`). Teste `t-mensagens-whats.mjs` (17); `t-papel-parede` e `t-deslizar-responder` atualizados.
- **Topo do Mensagens + faixa do atendimento + citação (09/11/2026, PR depois do #173, sem regra nova):** prints dele. Topo da
  lista: logo `icone-192.png` (`.side-logo`) + "Mensagens" + `#sideResumo` "Help Floripa · N não lidas" (preenchido no
  `renderizarLista`), Suporte e Configurações em botões redondos; busca ANTES das abas; abas Pessoal | Negócios | Chamadas
  sublinhadas (`.modos` sem o bloco). Faixa do atendimento (`pintarAtendimento`) virou PÍLULA de uma linha no alto da conversa
  (só a situação de agora: "Atendendo agora · até 18h" / "Ausente · volta..." / "Costuma responder em ~X"); horário, recado e
  tempo de resposta ficam na gaveta (tocar). Foto do topo da conversa SEM anel (parecia flash não visto). Citação no seu balão
  `rgba(0,18,32,.55)` (estava quase da cor do balão), na da outra pessoa clara. Teste `t-mensagens-topo.mjs` (9).
- **Ajustes do Mensagens (09/11/2026, PR depois do #174, sem regra nova):** prints dele. Citação no seu balão agora OPACA
  `#0c1f2b` com barra/nome `#4fd2ff` (a semitransparente ainda ficava parecida com o balão). Ponto do áudio quadro a quadro
  (`seguir`/`comecarSeguir` com requestAnimationFrame em audio-ondas.js v=4; o `timeupdate` só chega ~4×/s e a bolinha pulava).
  Prévia do perfil (`.pv-perfil .avatar`) sem anel azul. Aba Chamadas usa a MESMA lupa do topo (`#buscaConversas`, placeholder
  "Pesquisar chamadas" no `trocarModo`; a `.rc-busca` de dentro saiu). Menu ⋮/segurar mensagem (`#menuMsg`) ganha a classe
  `aberto` (MutationObserver no `hidden`) e entrou nas CAMADAS do voltar.js (v=11): o voltar do celular fecha só o menu;
  `fecharConversa` fecha o menu (antes ele ficava aberto por cima da lista). Teste `t-mensagens-ajustes.mjs` (11);
  `t-registro-chamadas` e `t-mensagens-topo` atualizados.
  **Mesmo PR: áudio no jeito do WhatsApp** (pedido dele: rolando a conversa com o dedo em cima da onda o áudio pulava):
  `.hf-audio-onda { touch-action: pan-y }` e nada de pular no `pointerdown` da onda. No modelo com foto (`.wa`) só a
  BOLINHA arrasta (`.hf-audio-ponto` com área de toque maior `::before`, `.arrastando` aumenta; `pintarArr` mostra o ponto e o
  tempo; ao soltar muda `currentTime`, ou guarda `posPendente` e o áudio começa dali quando tocar); tocar na onda não faz nada.
  Sem a bolinha (chat da equipe/denúncias) pula só no `click` (não acontece quando o dedo rola). audio-ondas.js v=5.
  Teste `t-audio-arrastar.mjs` (7).
- **Emojis e figurinhas no chat (09/11/2026, PR depois do #176, sem regra nova):** pedido dele (prints do WhatsApp).
  Composer: botão de emoji à esquerda (`#btnEmoji`), clipe foi para a direita. Painel no lugar do teclado (`#painelEmoji`,
  classe `aberto`, nas CAMADAS do voltar.js com `.pe-menu` e `.fg-ed`): abas Emojis | Figurinhas, busca, ⌫ (apaga o emoji
  inteiro com Intl.Segmenter). `emojis.js` (sem deps): `EMOJI_CATS` (8 categorias, ~1.400, desenho do próprio celular),
  `buscarEmojis` (palavras em português), recentes por conta `hf-emojis-<uid>`, `soEmojis` (até 3 = balão sem fundo e grande,
  `.so-emoji e1..e3`). `figurinhas.js` (sem deps): figurinha = imagem com `nomeArquivo: "figurinha.webp"` (`ehFigurinha`,
  `NOME_FIG`; SEM regra nova — versão antiga mostra como foto), WebP 512×512 até 100 KB dentro da mensagem (data:);
  guardadas NO APARELHO (IndexedDB `hf-figurinhas`, por conta: suas, favoritas, recentes), pacote **Help Floripa**
  (16 figurinhas do mascote, `figurinhas/hf-XX.webp` + `pacote.json` + `capa.png`, gerados por
  `scripts/arte/gerar-figurinhas.py`), "Criar ou importar" (`#inputFigurinha`: WebP 512×512 do WhatsApp entra direto, inclusive
  animada ≤500 KB; foto abre o editor `criarFigurinha`: Quadrada/Redonda/Inteira, contorno branco, texto com 5 cores em
  cima/embaixo, arrastar/pinça/tamanho; Safari grava PNG). Segurar uma figurinha = Enviar/Favoritar/Apagar. No chat
  `.figurinha-msg` (150 px, sem balão); tocar numa recebida = "Adicionar às suas figurinhas"/favoritas. Prévia "Figurinha".
  Teste `t-emojis-figurinhas.mjs` (25).
- **Mensagens: nome curto, seleção, chamadas, figurinhas e sem copiar (09/11/2026, PR depois do #177, sem regra nova):**
  prints dele. `nomeCurto` (mensagens-app.js: 1ª + última palavra, pula da/de/dos; "Bianca suelane da Silva Dantas" →
  "Bianca Dantas") na lista (`.conv-nm` + `.conv-nick` "@nick" que encolhe primeiro), Chamadas, histórico e topo da conversa
  (nome completo no `title`). Seleção: Fixar e Silenciar NÃO saem mais (`avisarLote(..., sair=false)`, muda na hora na lista),
  botões mostram o desfazer (`#i-sino`/`#i-pin-off`), `#i-sino-off` redesenhado, marcada só com fundo leve (sem barra
  lateral). Chamadas: linha = seta + ícone + situação (`.rc-sit`, vermelho só "Perdida") · hora + pílula da duração
  (`.rc-dur`); várias ligações = etiquetas "4 chamadas" e "2 perdidas" (`.rc-etq`). Painel de emojis/figurinhas: alça
  `#peAlca` + topo + a lista arrastam (cresce até a tela quase toda `.expandido`, `--pe-h`; para baixo volta/fecha; tocar na
  alça alterna), humores nas figurinhas (`HUMORES`: Oi, Haha, Amor, Valeu, Ok, Uau, Triste, pelo `texto`), grade 4/5/6
  colunas, "+" na barra de baixo e tile Criar → menu Nova figurinha (foto, câmera `#inputFigCamera`, importar), "Editar (salva
  uma nova)" no segurar. **Editor novo** (`criarFigurinha(img, {forma, contorno, titulo})` resolve `{url, texto}`):
  Recortar (quadrada, redonda, coração, estrela, balão, inteira, girar, espelhar, centralizar, tamanho), Fundo (remover fundo
  liso pelas bordas, varinha mágica com sensibilidade, borracha e restaurar com pincel), Contorno (cor/nenhum, espessura,
  sombra), Texto (até 4, 5 fontes, 3 estilos, 9 cores, tamanho, arrastar/pinça/girar), Emoji (até 10), Desenhar (cores,
  pincel, neon), Ajustes (brilho, contraste, saturação), desfazer/refazer (Ctrl+Z), fundo da prévia claro/escuro e
  "Descartar a figurinha?". **Celular sem "Copiar / Selecionar tudo"** em todo o site (`sem-menu-imagem.js`, `pointer:
  coarse`): user-select none fora de campos/`[data-selecionavel]`, contextmenu bloqueado e seleção fora de campo desfeita.
  Testes `t-figurinhas-pro.mjs` (25), `t-emojis-figurinhas`, `t-mensagens-whats`, `t-registro-chamadas` atualizados.
- **Selo no lugar do @, Negócios, visto e mensagens no aparelho (09/11/2026, PR depois do #178, sem regra nova):** prints
  dele. Lista: o @ saiu, entra o selo de verificado (`perfis_publicos.verificado` → `c.verificado`, `.selo-v` com `#i-selo`);
  Negócios sem o anel na foto e sem a faixa do lado: selinho do tipo no canto da foto (`.conv-tipo-ic`, `ICONE_ASSUNTO`,
  ícone novo `i-saude`) e linha `.conv-meta` "● Freelances · título do contexto · etiquetas" (a pílula da prévia saiu).
  Topo da conversa em 2 linhas: `strong.quem-nome` (`#topNome` + `#topSelo`, use `toggleAttribute("hidden")` — `.hidden` não
  funciona em SVG) e `#topSub` (tipo `.assunto-topo` + `#topStatus`). Visto (`vistoPorUltimo` + `statusTopo(el, texto, cls,
  simbolo)`): olho `i-olho-visto` + "agora" / "há N min" (1–59 min) / "18:16" / "ontem 18:16" / "seg. 18:16" / data; online =
  bolinha verde; atualiza a cada 30 s. Botões do topo 38 px no celular. **Mensagens guardadas no aparelho** (`cache-msgs.js`,
  sem deps): IndexedDB `hf-msgs` (por conta|conversa, últimas 200, até 80 conversas, datas `{__ts}`); `ouvirMensagens` (async)
  desenha a cópia na hora e escuta só `criadoEm > última guardada − 15 min` (editar/apagar só valem até 10 min), juntando com
  `juntar`; leitura completa (limitToLast 150) 1×/dia (`CHEIO_MS`) e ao "carregar anteriores"; 1ª resposta do servidor sem som;
  sem conexão mantém as guardadas. Medido: conversa aparece em ~0,1 s com o servidor atrasado 3,5 s. Teste
  `t-mensagens-cache.mjs` (14); `t-figurinhas-pro` atualizado.
- **Figurinha segurada, Chamadas sem atraso e Negócios em 2 linhas (10/11/2026, PR depois do #179, sem regra nova):** prints
  dele. Segurar figurinha: o tile ganha `.segurada` e abre a folha `.pe-folha-fundo.pe-menu` (position fixed no `body`, tela
  toda): figurinha grande + "Nome · Pacote/Suas figurinhas" + Enviar/Favoritas/Editar/Remover; tocar fora, X, Esc ou voltar
  fecham só a folha. Chamadas: `renderizarChamadas(ler)` desenha na hora com `chamadasLidas` (ou esqueleto `.rc-esqueleto`) e
  relê por trás (`geracaoCham`); antes a lista de conversas ficava alguns segundos. Negócios: o tipo foi para a linha do nome
  (`.conv-tipo-nm` "· Freelances", título do contexto no `title`), `.conv-meta` só com etiquetas do cliente. `statusTopo` vazio
  limpa o campo (sumia o "·" sozinho). Teste `t-mensagens-ajustes2.mjs` (11); `t-mensagens-cache` e `t-emojis-figurinhas`
  atualizados.
- **Menu ⋮ da conversa e "ver mais" do texto com imagem (10/11/2026, PR depois do #186, sem regra nova):** relato dele.
  "Configurações do chat" (e as outras ações do menu ⋮ da conversa) abria e sumia: fechar o menu tira o passo dele do histórico
  (voltar.js `history.go(-1)`, que chega depois) e esse "voltar" fechava o painel recém-aberto. `depoisDoMenu(fn)` em
  mensagens-app.js espera o popstate (máx. 450 ms) antes da ação. Cartão de texto com imagem (`blocoCasado`, opção `verMais`
  no Diário e na tela da publicação do perfil) ganhou "ver mais / ver menos" (`.casada-texto.recolhido`, 7 linhas);
  `descricaoPost` (feed.js) só mede com o texto à vista (ResizeObserver; escondido a altura 0 tirava o "ver mais").
  Teste `t-menu-vermais.mjs` (7; precisa de `saida/seed-ids.json` = última linha do seed.mjs).
- **Solicitações de mensagem, Negócios só para quem tem e atalhos no perfil (12/11/2026, PR depois do #192, MUDA REGRAS —
  não publicadas; 21 partes, 1024 testes):** prints dele. `conversa-acesso.js` (sem deps): `MSG_PESSOAL` todos|seguindo
  (padrão)|fechado e `MSG_NEGOCIOS` todos (padrão)|pedidos em `pref_publicas.msgPessoal/msgNegocios`; `acessoMensagem` (segue
  quem escreve = `relacoes/{outro}_{eu}`, vínculo aceito = `vinculos/{idConversa}`, negócio = contexto do tipo + `negocios/
  {outro}_{tipo}`) → direto | pedido | fechado; `garantirConversa(fb, eu, outro, {contexto, servico})` cria com
  `pedido {de, status: pendente, em}` quando precisa (regras de antes recusam o campo → cria direto) e lança
  `ConversaFechada` ("Essa pessoa só recebe mensagens de quem ela segue."); `servico {tipo: corrida|sos|pet|achado, id}` vai
  direto (corrida/SOS/pet perdido/animal achado entre desconhecidos; regra `servicoOk` confere no documento do serviço);
  `decidirSolicitacao` (aceito | recusado + `ocultaPara`). Todos os lugares que criavam conversa usam ele (rede.js
  `mandarMensagem(uid, msg, resumo, {servico})` e `responderNoChat`, mensagens-app `iniciarConversaCom`, vitrine
  `prepararConversa`, entregas-comum `garantirConversa(fb, meu, outro, servico)`, alertas, entregas, entregador). Regras:
  `acessoNova()` no create de `conversas` (keys + `pedido`, `servico`), `pedidoMudaOk()` (só quem recebeu decide),
  `pedidoLibera()` nas mensagens (pendente: só quem pediu escreve; recusado: ninguém), chamadas só com pedido aceito,
  `pref_publicas` aceita msgPessoal/msgNegocios/negociosNoPerfil. Mensagens: solicitação recebida não entra em Todas, não
  conta como não lida (mensagens-novas `temNovas`, rede.js, categoria.js), não avisa e não marca lida/vista; faixa
  `.sol-faixa` "Solicitações de mensagem" + pílula `#pillSolicitacoes` (filtro "solicitacoes"); aberta: `#barraPedido`
  Bloquear · Recusar · Aceitar no lugar do campo; quem pediu vê `#avisoPedido` e, recusada, a barra de bloqueio com o texto;
  Vídeo/Ligar escondidos até aceitar. Configurações → "Quem pode mandar mensagem" (`#cfgQuemManda`, `pintarQuemManda`; a parte
  dos negócios só para quem tem). **Aba Negócios só para quem tem negócio** (`temNegocio`, `conferirTemNegocio`, guardado em
  `hf-tem-negocio-<uid>`; sem negócio tudo fica em Pessoal). Chamadas: "Nova chamada" saiu do topo (o botão flutuante faz isso),
  "Limpar registro de chamadas" no fim da lista. Lista: `.conv-item` margem 4 px (fotos, busca e filtros alinhados em 14 px).
  **Perfil:** sem negócio não aparece a fileira (nem o "Novo negócio"); o dono vê `.neg-visib` (Visível · Esconder / Escondido ·
  Mostrar) → `pref_publicas.negociosNoPerfil` (`atalhosNoPerfil`), visitantes só veem se não for false. Ajuda: pergunta
  "Quem pode me mandar mensagem?". Teste `t-solicitacoes.mjs` (27). **Conta privada (pedido dele no mesmo print) NÃO feita:**
  perguntado o que deve ficar só para seguidores aprovados (é uma etapa à parte: pedidos para seguir + filtro em Diário,
  Flash, perfil, listas e regras).
- **Topo da rede, Explorar, Mensagens e Notas (12/11/2026, PR depois do #199, sem regra nova):** prints dele. Ponte do
  Diário maior (72×46) e nas cores do tema: 2 máscaras `logo-ponte-estrutura.webp` (pintada com `--text`) e
  `logo-ponte-ondas.webp` (degradê azul) em `.marca-ponte .mp i` (os webp de antes saíram). "+" saiu do topo e virou
  `.fab-hf` (quadradinho escuro do lado, como no X; `#btnComporFeed` no feed.html e `#btnPublicarMural` no mural.html; some
  no Explorar e no modo lugar). Engrenagem SÓ no Perfil; Diário/Comunidade: casinha | meio | sino. Explorar sem "Sugestões
  para você" e sem "Perto de você"/"Publicações perto" (`pintarSugestoes`/`pintarPostsPerto` não são chamadas; negócios =
  da cidade ou destaques; sugestões continuam no meio do Diário, sem "Ver tudo"). Mensagens: sem as pílulas Todas/Não lidas
  (`.pills.vazia` some; "Voltar a todas" só aparece com outro filtro ativo); Notas com a foto no jeito das conversas,
  alfinete `.notas-pin` tira o atalho (`config.atalhoNotas`) e Configurações → "Atalho para as Notas" põe de volta;
  etiqueta do dia abaixo da faixa do atendimento. Notas: caixa de digitação `#ntComp` (como o campo do chat: "+" = lista/
  modelos (`#ntNova`), campo que cresce, botão de lista de tarefas, enviar = nota nova na pasta aberta; Enter salva no
  computador), sem o botão "Nova nota" no topo, aviso de uma linha, números das tarefas numa fileira. Testes
  `t-marca-ponte` (16), `t-notas-rapida.mjs` (13); `t-comunidade-rede`, `t-x-transicoes`, `t-auditoria-diario`,
  `t-solicitacoes`, `t-deslizar-responder` atualizados. Desatualizados (testam o que saiu): sugestões/perto em `t-explorar`,
  `t-sugestoes-online`, `t-perto`, `t-principais`; `t-deslizar-responder` já parava antes (aba Negócios escondida para a Ana).
- `audio-ondas.js`: player com ondas (onda calculada do áudio e guardada no aparelho, sem campo novo).
- `mensagens.html`: conversa desenhada aos poucos (`nosConversa`), cartão de avaliação com cache
  (`situacaoAval`). Não voltar a usar `replaceChildren` na lista inteira.
- **Mensagens: tamanho e topo (13/11/2026, PR depois do #210, sem regra nova):** print dele ("parece que encurta"). Causa:
  `--vv` era sempre `min(innerHeight, visualViewport.height)`; no Android de ponta a ponta a parte visível deixa de fora a
  faixa de gestos e a página ficava mais curta que as outras abas. Agora (mensagens-app.js `acompanhar`): sem teclado =
  `innerHeight`, com teclado = `vv.height` (o rodapé da conversa confere contra o mesmo limite). Barra de baixo no escuro
  só com a linha de cima (a regra antiga `border: 1px solid` deixava uma caixa em volta). Topo: sem a logo e sem "Help
  Floripa"; "Mensagens" 22 px + número de não lidas numa bolinha (`#sideResumo.side-nl`, some sem não lidas), Suporte e
  Configurações só ícones, busca em pílula 40 px. Teste `t-mensagens-topo.mjs` (14).
- **Abas do Mensagens sem negócio (13/11/2026, PR depois do #214, sem regra nova):** pedido dele. Com só Pessoal e Chamadas
  (`.modos.sem-negocios`), uma aba em cada ponta, alinhadas com as fotos e a hora das conversas (14 px; sublinhado do largo da
  aba). Fim do mensagens.css. Conferido no `t-mensagens-topo-some.mjs`.
- **Chamada, ✓✓ entregue, áudio ouvido, fotos do chat e RG do pet (17/11/2026, PR depois do #235, MUDA REGRA — não publicada;
  23 partes, 1246 testes):** prints dele. Chamada (chamadas.js): câmera desligada na chamada de vídeo mostra a MINHA foto no
  quadradinho (`.hfl-eu`, "Câmera off"); minimizar chamada de vídeo = janelinha do vídeo (chamada-mini.js v=3 `.hfm.janela`
  112×150, arrasta e gruda no canto mais perto acima da barra/abaixo do topo, `canto` em `hf-lig-mini`; sem vídeo mostra a foto;
  voz continua pílula/bolha); nome curto no topo (`nomeCurto`). Volume baixo de quem atende (não reproduzido aqui): quem atende
  espera a campainha (AudioContext) fechar antes de pedir o microfone (`pararCampainha` devolve a promessa) e o `<audio>` vai com
  volume 1. **✓✓ entregue:** `conversas.entregueEm.{uid}` gravado pelo app de quem recebe ao ver a conversa com mensagem nova
  (`marcarEntregue`), e reserva pela presença (`perfis_publicos.ultimoAcesso` depois do envio); status Enviada ✓ / Entregue ✓✓
  cinza / Lida ✓✓ azul. **Áudio ouvido:** `conversas.ouvidos.{uid}` = últimos 50 ids (`marcarOuvido` no 1º play, `aoTocar` do
  criarPlayerAudio; não manda com confirmação de leitura desligada/restrito) + `hf-ouvidos-<uid>` no aparelho; `pintarOuvidos`:
  meu áudio ouvido = microfone azul (`.audio-ouvido`), recebido não ouvido = azul (`.audio-novo`). Regra: `entregueEm`/`ouvidos`
  no hasOnly + `soMinhaChave`, lista ≤50. Áudio: play na altura da onda e bolinha sem encostar (audio-ondas.js). Foto do chat:
  largura fixa, hora em pílula no canto da foto; o visor (`#visualizador`) está nas CAMADAS do voltar.js (voltar fecha só a foto).
  **RG do pet** (pet-cadastro.js v=2): cartão do RG no topo (foto com RECORTE quadrado pelo editor-imagem.js, "Ajustar foto"/"Tirar",
  nome, resumo e barra de completo), seções Identificação · Características (sexo/porte em cartões com ✓ azul, porte com kg, cores
  em grade "N de 4") · Para achar se ele sumir; página de trás travada (`html.pc-travado`). Social: gaveta aberta trava a rolagem
  da página de trás (`html:has(.folha-fundo...)`). Testes `t-chat-ouvido.mjs` (11), `t-ligacao5.mjs` (13), `t-pet-cadastro.mjs` (7).
  `t-help-pets`, `t-social-completo` e `t-mensagens-cache` já falhavam antes (dados/abas que mudaram).
- **Cartões do chat conferidos (13/12/2026, mesmo PR #274, MUDA REGRAS — não publicadas; 9 partes, 1242 testes; texto
  97.955 → 103.636):** item 4 da `REGRAS-PENDENTES.md`. `cartaoOk(ct)` no `mensagemOk` (cartão sem `pedido`): andamento do
  pedido (`statusPedidoOk`: refMsg é um pedido desta conversa, mesmo tipo, status da lista; quem fez o pedido só cancela),
  `pixOk` (campos fixos, chave ≤80, valor 0–1 mi, nada de "help floripa" no nome/descrição nem o CNPJ 61935934000100 na
  chave), chamada (modo/resultado/duração), local/endereço (números e textos curtos), `local_vivo` (locais_vivos meu e desta
  conversa), `sosCartaoOk` (quem pediu → quem está em `avisados`; "ajudando" só de `ajudanteId` → quem pediu; sosTipo igual),
  `petCartaoOk` (vi/achado → tutor; dono → quem achou; nome igual ao do pet; nota 0–100), `presenteCartaoOk` (de → para;
  vale "usar" de quem recebeu → `donoId`; ptipo igual), `entregaCartaoOk` (cliente → destinatário/pagador/paraId conforme o
  papel), flash (stories/{flashId}.autorId == autorId), caixa (autorId = eu), publicação (link `feed.html?post=`, foto só do
  Storage) e cartões de negócio (tipo conhecido, link só das páginas do site). Tipo desconhecido é recusado. Tela: o nome do
  Help e o resumo do presente vêm do documento (o do cartão só enquanto carrega). Testes no bloco "cartões:" do testes-regras.
- **Mensagens "Enviada" com a pessoa online, notificações e ligações (19/12/2026, PR depois do #298, MUDA 1 REGRA —
  não publicada; 9 partes, 1259 testes):** pedido dele. (1) **✓✓ entregue** só era gravado pela página de Mensagens:
  quem estava no Diário/Início/vitrine aparecia como "Enviada" (✓) até a presença (4 min). Agora `marcarEntregue(fs, db, uid,
  c)` em mensagens-novas.js roda também nos ouvintes de conversas do rede.js e do categoria.js (1 gravação por mensagem,
  guardada em `hf-entregue` no sessionStorage). (2) **Notificação com a aba escondida** usava `new Notification`, que o
  Chrome do Android recusa ("Illegal constructor") → caía num aviso dentro da página. `aviso-local.js` (sem deps,
  `avisoLocal(titulo, corpo, {url})`) usa `registration.showNotification` (o sw.js abre a `data.url`); a mesma conversa
  avisada pelo sino e pelas Mensagens vira uma notificação só (tag `msg-<conversa>`). `notificar` (rede.js e
  mensagens-app.js) ganhou o parâmetro `url`. (3) **Ligação que cai ao trocar de rede:** antes só esperava 15 s a rede voltar
  sozinha (quase nunca volta quando o endereço muda); agora quem ligou faz reconexão ICE (`createOffer({iceRestart:true})`)
  combinada pelo banco: `chamadas.reoferta` (quem ligou) / `reresposta` (quem recebeu), regra nova só com status `aceita`;
  2,5 s depois de cair e de novo a cada 7 s, espera até 25 s (`QUEDA_MS`). Sem a regra publicada fica como antes.
  Testes `t-entregue-notif.mjs` (7), `t-ligacao-reconectar.mjs` (12). **Com o app/site FECHADO nada disso avisa:** precisa
  do push — falta ele: a chave Web Push (Firebase → Configurações do projeto → Cloud Messaging → Configuração da Web →
  Gerar par de chaves; a chave PÚBLICA pode vir no chat e vai em `PUSH_VAPID` no servidor.js). O app Android JÁ tem o
  `google-services.json` (segredo GOOGLE_SERVICES_JSON no GitHub desde 14/12/2026; o workflow app-android.yml compila
  "com notificações", conferido no log de 16/12): no app o push já funciona. **Chave Web Push posta no site em 19/12/2026**
  (`PUSH_VAPID` em servidor.js, mandada por ele; conferida como ponto válido da P-256): o navegador passa a oferecer as
  notificações depois do merge. FCM de verdade não dá para testar daqui (rede bloqueada): conferir com ele no celular. Ligação no 4G/5G continua precisando do TURN (Cloudflare, segredos `CF_TURN_*`).
- **Mensagens baixadas em segundo plano (19/12/2026, etapa 2 do mesmo pedido, sem regra nova):** `sincronia-msgs.js`
  (`sincronizarMensagens(fs, db, uid, [{id, quando}], {exceto})`, chamado pelos ouvintes de conversas do rede.js,
  categoria.js e mensagens-app.js `ouvirConversas`): 2,5 s depois do último aviso, com a tela à vista e internet, até 15
  conversas (5 com economia de dados) com atividade depois da última mensagem guardada; incremental desde a última − 15
  min (`FOLGA_MS`, até 300; mais que isso = as últimas 60), conversa nunca guardada = últimas 60 (só se teve atividade
  nos últimos 6 meses, `RECENTE_MS`); `navigator.locks` (uma aba por vez); `sessionStorage hf-sinc-msgs-tentadas` não
  relê conversa que mudou sem mensagem nova; permission-denied pula, sem conexão para. Fotos/áudios do Storage vão para o
  SW (`hf-guardar-fotos`); sw.js serve o áudio do Storage guardado (`destination audio`). cache-msgs.js: 600 mensagens
  por conversa, 400 conversas, teto `MAX_BYTES` 20 MB por conversa (saem as mais antigas, `temMais`), índice no
  localStorage `hf-msgs-ultima-<uid>` (`ultimasGuardadas`), `guardarAgora`, `resumoGuardado`, `apagarTudo`.
  Teste `t-msgs-sinc.mjs` (12).
- **Notas sem internet, aba atual sem recarregar e ícone de internet embaixo (19/12/2026, PR depois do #311, sem regra
  nova):** prints dele. (1) Notas dentro do Mensagens (iframe aninhado = cache só na memória) mostrava "Failed to get document
  because the client is offline": `iniciarRede` (rede.js) agora segue sem a conta quando a leitura falha por falta de rede
  (lê de novo no evento `online`) e notas.js abre do aparelho (`hf-notas-<uid>`) se `eu` já é conhecido; `sincronizar` roda
  ao voltar a internet (envia o que foi feito sem rede). (2) Foto própria das Notas `notas-avatar.webp` (bloquinho com tarefas
  e lápis, `scripts/arte/gerar-notas-avatar.py`) em `.notas-av` (lista, topo da conversa) e no título da notas.html.
  (3) Tocar na aba em que a pessoa já está (barra de baixo) não segue o link: `subirAoTopo()` em quadro-rede.js (evento
  `hf:aba-de-novo`, sobe a página e `#listaConversas`), dentro e fora da rede. (4) sem-internet.js: ícone 34 px EMBAIXO,
  acima da barra (`--hf-si-baixo` 76 px; 16 px sem barra), fica enquanto não há internet e some quando volta (verde 1,6 s).
  Teste `t-notas-offline.mjs` (13); `t-sw-rapido` e `t-notas-rapida` atualizados.
- **Conversa grudada no fim (20/12/2026, mesmo PR da tela cheia, sem regra nova):** prints dele (teclado abrindo deixava a
  conversa no meio com o ⌄ por cima). mensagens-app.js `grudadoFim`: fica true enquanto a pessoa está na última mensagem
  (distância < 40) e só vira false quando ELA rola para cima (scrollTop diminui) ou num ponto guardado (anteriores, busca);
  `ResizeObserver` na `#msgs` e em cada linha desenhada (teclado, campo crescendo, áudio/foto/cartão que cresce) leva ao fim
  e atualiza o botão. Etiqueta do dia mede pela caixa (getBoundingClientRect; offsetTop contava o cabeçalho). Teste
  `t-chat-fim.mjs` (9; o código antigo falha em 3).
- **Teclado, "lida" verde e gravação de áudio (20/12/2026, mesmo PR #314, sem regra nova):** prints dele. `#texto` com
  spellcheck/autocorrect/autocapitalize/lang explícitos (Gboard sem sugestões; simulação de composição pelo CDP não achou nada
  que interrompa a palavra). `--read` = verde-menta (#3ee89e escuro / #0a9461 claro) para ✓✓ lida e microfone do áudio ouvido
  (o azul sumia no balão azul). Gravação (mensagens-app.js `grav`, `iniciarGravacao(modo)`, `terminarGravacao`, `pausarOuContinuar`,
  `ouvirPrevia`; variáveis no topo perto do `storageFns`): campo vazio = `#btnEnviar.mic` (ícone #i-mic; `#btnAudio` escondido),
  segurar grava e soltar envia, ← 110 px cancela, ↑ 70 px trava (`#gravTrava`), toque < 280 ms começa travado (`grav.engolir`
  segura o click seguinte), travado = lixeira/pausa/onda (`#gravOnda`, AnalyserNode)/enviar, pausado = prévia
  (`requestData` + Blob), < 0,7 s não envia, áudio vai para `grav.conv`, abrir/fechar outra conversa descarta. `touch-action: none`
  no botão (senão o navegador tomava o deslize). Teste `t-gravar-audio.mjs` (23). **Próximo (pedido dele, uma coisa de cada vez):**
  aba Chamadas: perdidas de semanas atrás contadas como novas e o "visto" virando ao tocar no filtro Perdidas (`renderizarChamadas`
  grava `visto: Date.now()` em cada desenho; visto só no aparelho `hf-chamadas-<uid>`).
- **Varredura do chat (22/12/2026, PR depois do #327, sem regra nova):** reproduzidos no emulador e corrigidos (mensagens-app.js):
  (1) mensagem enviada só aparecia DEPOIS da resposta do servidor nas conversas guardadas no aparelho: `where("criadoEm", ">", data)`
  não casa com a hora pendente do servidor (outro tipo no SDK) → `orderBy + startAfter`. **Não usar where de data num ouvinte que
  precisa mostrar o que a própria pessoa acabou de gravar.** (2) Texto escrito passava para a conversa de outra pessoa: rascunho por
  conversa (`hf-rascunhos-<uid>`, `salvarRascunho` no `ajustarAltura`, "Rascunho:" na lista, sai ao sair da conta). (3) Foto/vídeo/áudio
  com a conversa fechada ou trocada no meio se perdia: `enviarMidia` (envio-fundo.js, opções `dica/noAr/falha`; mesmo id nas
  tentativas), conversa capturada antes de qualquer espera em tudo o que envia; áudio recusado pelo Storage vai na mensagem se couber.
  (4) Sem internet/na gaveta as últimas guardadas sumiam: `somar` (cache-msgs.js) até a 1ª resposta do servidor. (5) "Carregar
  anteriores" mostrava menos do que já estava (cópia de até 600): `brutas`. (6) Citada/fixada antiga: `carregarAte`. (7) "digitando..."
  eterno com o relógio atrasado: `estaDigitando` conta da chegada. (8) No limite do dia a outra pessoa via "mensagem nova" que não
  existia: resumo da conversa só dentro do `comRitmo`; `prepararRitmo` e espera máxima de 2,5 s. (9) Cartão + texto sem internet;
  2º toque em enviar gravava áudio; 2 toques no microfone abriam 2 microfones; lista antiga por cima da nova; lista refeita a cada 3 s.
  Teste `t-chat-bugs.mjs` (partes `1`, `2,10`, `3`, `4,6`, `5` juntas; `7,8` sozinha; rodar `seed.mjs` antes dos outros testes de chat). Fica de fora: lista até 300 conversas.
- **Varredura do chat, 2ª rodada (22/12/2026, PR #329, sem regra nova):** (1) leitura completa (`limitToLast`): com 150+ mensagens a nova
  empurrava a antiga (mesmo tamanho = sem som/contagem e a tela andava): as já carregadas ficam em `brutas`. (2) Dois toques em
  "Confirmar pedido" marcavam "Preparando" (`mudouPedido`, 1,5 s). (3) Bloqueio feito em outra tela: `relerBloqueios` ao voltar (5 s) e
  no permission-denied. (4) Áudio: `pararAudio()` ao sair da conversa; reação/edição reaproveita o player. (5) Busca na conversa: sem
  acento, só no texto (antes achava pela hora) e `buscarNasAntigas` (até 1.000 por toque); busca da lista sem acento (`semAcento`).
  (6) Menu da mensagem não some quando o teclado sobe/desce. (7) Conversa apagada só para mim não conta como não lida. (8)
  `garantirConversa` avisa quando a internet falha; "Nova conversa" com quem já está na lista abre sem servidor. (9) "Hoje" das Notas pela
  data daqui. Teste `t-chat-bugs2.mjs` (6 · 2 · 3,4 · 5,7 · 8,9 juntas; 1 sozinha). **Não usar `sed s///e`** (executa a linha como comando).
- **Varredura do chat, 3ª rodada (22/12/2026, PR #329, sem regra nova):** (1) reação em mensagem com mais de 15 min não aparecia (a escuta só
  lia o que era novo): agora relê também as últimas 30 ao abrir, e a minha reação antiga vai para a cópia do aparelho. (2) Abrir a página
  virava um aviso por conversa com o que chegou fechado (cópia do aparelho → servidor): `semAviso` até a 1ª resposta do servidor
  (`includeMetadataChanges`, mensagens-app.js e rede.js; número das Mensagens lê 300 conversas, eram 60). (3) Foto terminando de subir com a conversa
  fechada marcava como lido o que ninguém viu. (4) Sem internet: lista diz "Enviando"; `semEsperar` (1,5 s) para arquivar/apagar/fixar.
  (5) `hf-previa-oculta-<uid>`: última mensagem apagada só para mim some da lista. (6) Contagem do botão de descer quando chegam várias. (7) `.hf-ma-fundo`
  no voltar.js. (8) Lista refeita com o dedo na tela ligava a seleção escondida (`ligarToqueLongo` ouve o soltar no documento). (9) Título sem as
  arquivadas; pílula Arquivadas com número. **Equipe (admin-chat.js):** texto, foto e áudio iam para a conversa errada ao trocar (`daConv`, `rascunhosEquipe`);
  `C.chatNaTela`/`marcarVisto`: não marca lida com a aba escondida ou, no celular, com a lista na frente. Teste `t-chat-bugs3.mjs`.
- **Lista de conversas nativa (22/12/2026, PR depois do #335, sem regra nova; só APK novo + site):** pedido dele ("comece
  pelas mensagens nativas, a aba de conversas"). `ConversasActivity.java` (lista desenhada pelo app, abre na hora com a cópia
  do Firestore do celular e acompanha ao vivo): `conversas` participantes array-contains (300), perfis `perfis_publicos`
  (cópia primeiro, servidor 1×/10 min por pessoa), `usuarios.restritos/privacidade.confirmacaoLeitura`, número de não lidas
  por contagem no servidor (como o site), fixadas primeiro, ✓/✓✓/✓✓ verde, digitando, selo, tipo do negócio, busca sem
  acento, abas Pessoal | Negócios (`negocios` donoId, guardado em prefs), filtros Não lidas · Solicitações · Arquivadas ·
  Restritas, segurar = Fixar/Silenciar/Arquivar/Apagar só para mim (mesmas gravações do site), "+" = Nova conversa do site.
  `FotosLista.java` (fotos redondas, memória + cache do app, só Storage/Google/data:), `IconeDesenhado.java` (ícones de traço).
  `ConversasNativasPlugin` ("ConversasNativas": `abrir({uid, escuro, temNegocio, volta})` recusa "conta" se o Firebase do app
  não é a mesma conta e "fundo" com volta e o app atrás; evento "fechou"). Tocar numa conversa: `MainActivity.abrirNoMensagens`
  → `window.__hfMensagensNativa({conversa})` (rede-app.js troca para a aba Mensagens e passa ao quadro; mensagens-app.js abre;
  reserva = `mensagens.html?conversa=ID&nativa=1`). Fechar essa conversa reabre a lista (`daNativa`/`reabrirListaNativa`);
  sair da lista pelo voltar devolve a aba de antes (`abaAntesNativa`). Só o TOQUE na aba Mensagens abre a lista nativa
  (deslizar mostra a do site). Chave `MENSAGENS_NATIVAS` no rede-app.js; precisa da ligação nativa pronta
  (`window.__hfNativaPronta` agora exposto pelo chamadas.js; a rede aquece 3 s depois de abrir). Sair da conta: o app apaga
  a cópia do Firestore nativo (terminate + clearPersistence) e as fotos da lista. Fica no site: Notas, rascunhos, "Online
  agora", aba Chamadas. Teste `t-conversas-nativas.mjs` (22, app de mentira). Não testado num celular.
- **7ª varredura (22/12/2026, mesmo PR #336, só site):** "+" da lista nativa → Nova conversa do site: fechar sem escolher
  ninguém deixava a lista do SITE à mostra; agora reabre a nativa, e escolher alguém faz a conversa contar como vinda da
  lista (fechar ela volta para a nativa). `novaDaNativa`/`aberturas`/`ultimaPedida` em mensagens-app.js (MutationObserver no
  `#painelNova`; iniciarConversaCom fecha o painel e chama abrirConversa na mesma hora). `t-conversas-nativas` 27.
  `t-mensagens-whats` ("avião de papel") e `t-solicitacoes` (3) falham igual no código de antes (testes velhos).
- **8ª varredura da lista nativa (22/12/2026, PR depois do #336, sem regra nova; site + APK novo):** com uma conversa já aberta no
  quadro (ex.: atalho "Mensagens" do ícone), a escolhida na lista só abria depois de 8 s e recarregando: `emCasa("mensagens")`
  é false com `?conversa=` → `noMensagens()` e `ir(k, { manter })` em rede-app.js. A nova toma o lugar da anterior no histórico
  (voltar = lista, não a conversa de antes); `reabrirListaNativa` desiste se outra conversa abriu enquanto conferia a conta
  (`aberturas`); ConversasActivity religa a escuta 10 s depois de um erro (o Firestore encerra a escuta no erro).
  `t-conversas-nativas` 31 (usa firebase-admin para criar a 2ª conversa).
- **Áudio, emojis, localização e perfil pelo chat; Notas como ferramenta (22/12/2026, prints do dono, PR depois do #351, sem regra nem função nova; APK
  novo + site):** **Áudio:** travado/pausado = gavetinha de 2 linhas (`.composer.gaveta`); arrastar para baixo ou para a esquerda e soltar descarta; voltar do
  celular pergunta. No app grava pelo celular (`GravadorPlugin.java` + `gravador-nativo.js`, mesma "cara" do MediaRecorder; .m4a; cada pausa fecha um pedaço
  e no fim junta; `GravacaoServico` segura o microfone com a tela apagada); falhou = grava pela página. **Localização ao vivo:** no app quem manda é o
  `LocalVivoServico.java` (plugin `LocalVivo`; continua com a tela apagada, notificação com "Parar"; item com `nativo: true` em `hf-local-vivo-<uid>`, a
  página volta a mandar se o serviço caiu); cartão diz "Encerrado às", "Sem sinal há N min" (3 min sem posição) e não oferece "Ver ao vivo" depois do fim.
  **Perfil pelo chat** (`usuarios.html?perfil=`): `html.hf-outro-perfil` esconde o seu até o da outra pessoa abrir; vindo do site, fechar = `history.back()`.
  **Painel de emojis:** altura do teclado (`hf-altura-teclado`), grande = 62% da tela, rolar não aumenta; categorias em cima, `.pe-base` embaixo (lupa, abas,
  apagar/`#peNovo`); segurar = tom de pele (`hf-emoji-tom`). **Notas:** visões Notas | Tarefas | Agenda (`.nt-visoes`, `?ver=tarefas|agenda`), assistente do
  dia (`pintarPainel`), tarefa com dia próprio ("14/11", `diaDaLinha`), selecionar várias (segurar), menu `#ntMenu` (ordem, lista/grade, pastas, arquivo,
  lixeira, baixar tudo), editor com desfazer/refazer, Organizar (`ORGANIZAR`, regras no aparelho, não é IA) e versões anteriores (`-versoes`, só neste
  aparelho). Painel de emojis e Notas em NATIVO não foram feitos (duas telas para a mesma coisa; nada a ganhar em velocidade). Testes `t-chat-gaveta.mjs`
  (audio | nativo | painel | perfil | vivo) e `t-notas-pro.mjs`. Nada testado num celular.
- **Notas, Suporte e cartão da ligação (22/12/2026, prints do dono, PR depois do #347, sem regra nem função nova; só site):** cartão da ligação SEM
  ✓/✓✓ (na conversa e na lista): o "entregue" só chega com notificação de mensagem e a ligação não manda essa. Suporte com a ponte
  (`icone-192.png`; `logo.png` antiga saiu do site, fica só `email-logo.png` nos e-mails). **Notas:** campo cortado (altura medida fora da
  tela dava 0); preto dentro do Mensagens (`:root.embutido`); marcar tarefa no cartão marcava a LINHA ERRADA quando a nota não tinha título
  (`desenharTexto(..., desloc)`); tocar no texto da tarefa abria a nota e desfazia a marca; nota apagada de vez em outro aparelho voltava
  (`n.nuvem` + só com resposta do servidor); abrir e fechar não muda mais a data (`retrato`). Abrem do aparelho sem esperar a conta
  (`uidPai`, 1,8 → 0,9 s num celular simples; `_testes/_medir-paineis.mjs`). **Suporte:** cada chamado guarda a sua resposta (ia para o
  errado); sem conexão avisa e oferece "Tentar de novo". Notas/Suporte em nativo NÃO: a 2ª abertura já leva ~0,1 s ou menos. `versoes.py` 14 s
  (guarda o HEAD). Teste `t-notas-suporte.mjs` (notas | suporte | ligacao).
- **Mensagens com UM modelo só + Configurações em páginas (22/12/2026, PR #344, sem regra nem função nova; site + APK novo):**
  print dele: tocar na aba abria a lista nativa (ConversasActivity), deslizar mostrava a do site. **A lista nativa foi APAGADA (NÃO
  refazer):** não tinha Notas, Chamadas, Suporte, Configurações, barra de baixo nem o gesto, e a do site já fica carregada na rede. As
  notas acima sobre lista de conversas nativa/`MENSAGENS_NATIVAS` valem só como história; o atalho "Mensagens" do ícone abre a aba do
  site. **Configurações do Mensagens:** `#cfgInicio` (menu com o valor de agora, `pintarResumosConfig`) e `.cfg-pag[data-pag]`
  (`PAGS_CONFIG`: notificacoes, quem, privacidade, aparencia, conversas, atendimento, dicas); `abrirPagConfig(k)` = 1 passo no histórico
  (`state.cfgPag`). Notificações: chave do push (push.js) e, só no app, ajustes do Android (`HFNotif.ajusteNotif({canal})`, tela cheia,
  janelinha; app antigo mostra só o que sabe). "Mostrar o texto na notificação" agora vale com o app/site fechado (`HFNotif.texto`,
  sw.js cache `hf-pref-1`). `configuracoes.html#notificacoes` abre a folha das categorias. Teste `t-config-mensagens.mjs` (partes 1–4).
- **Varredura dos envios do chat e das Configurações do Mensagens (22/12/2026, PR depois do #345, sem regra nem função nova; só site):**
  (1) **Pix "50.00" virava R$ 5.000,00** (o teclado de números de muitos Androids só tem ponto): `valor-br.js` `valorBR(texto)` (NaN = não é
  valor; quem chama avisa) é o ÚNICO jeito de ler dinheiro digitado; usado no Pix, presentes, troco, rateio da Comunidade e no painel (texto
  ilegível virava 0 = plano de graça na hora). (2) `pix.js`: CPF e CNPJ com dígitos conferidos; CPF com 9 no 3º número era lido como celular.
  (3) **Cartão de localização no polo (lat −90) travava o chat e o Flash de quem recebia** (laço sem fim no mapa): latitude presa em ±85;
  `linhaSegura` = mensagem que não dá para desenhar vira aviso, sem derrubar a conversa. (4) Cartões (Pix, local, endereço) vão para a conversa
  em que foram abertos e, sem internet, a janela fecha e eles esperam na conversa (`semPrender`). (5) Localização: fechar antes de o mapa
  carregar deixava o GPS ligado; ao vivo cujo cartão não foi = para de compartilhar. (6) Avaliação pelo menu ⋮: uma por negócio a cada 24 h; só
  com negócio no ar. (7) Anexar: só meus negócios no ar e não pausados; "Fazer pedido" só se a pessoa tem negócio. (8) Vídeo do chat com
  andamento de verdade e motivo do erro (`subirVideo`/`erroVideo`). (9) `copiar.js` `copiarTexto` (com reserva sem a área de transferência).
  (10) Configurações: Arquivadas/Restritas/Solicitações vindo da aba Chamadas não mostravam nada; voltar do Suporte cai nas Configurações;
  "Restaurar padrões" ligava de novo o "digitando" e o texto da notificação; respostas rápidas por conta (`hf-chat-respostas-<uid>`).
  Não existe envio de PDF/documento no chat (pede regra nova no Firestore e no Storage). Teste `t-chat-envios.mjs` (partes 1 a 4).
- **2ª varredura dos envios e das Configurações do Mensagens (22/12/2026, PR depois do #346, sem regra nem função nova; só site):** Notas do
  cliente (⋮ da conversa) abriam pela lista do começo (300 primeiras, sem o que mudou em outro aparelho): podiam vir em branco e salvar
  APAGAVA a anotação antiga → `abrirNotas` lê o documento na hora e não abre se não der para ler. Mapa com longitude absurda (link
  `feed.html?local=` montado de propósito) travava a página: `mapaEstatico`/`mapaDoLugar` prendem lat ±85 e lng ±180. Atendimento não
  relê enquanto está salvando. Arquivadas/Restritas/Solicitações esperam o "voltar" do painel acabar. Chave Pix salva sem travar offline;
  `pix.js` aceita o CNPJ novo com letras (só na chave Pix: o CNPJ do perfil de negócio continua 14 números, regra). Teste: parte 5 do
  `t-chat-envios.mjs`. `t-flash-atividade` (lugar) e `t-explorar-alta` (2) falham igual no main (telas que mudaram).
- **Anexar, menu ⋮ e Pix do chat em gavetas (22/12/2026, PR depois do #348, sem regra nem função nova; só site):** prints dele. **Pix abria vazio:**
  a janela esperava o servidor para desenhar; agora `abrirPix(conv)` (uma janela só; sem `conv` = Configurações → Chave Pix) usa a chave já lida com a
  conta (`pixConta`/`pixCerto`, `guardarPixLido`) e relê por trás: sem chave = convite "Criar meu cartão de Pix" → formulário → valor e enviar; com chave
  = a chave + Alterar, valor, enviar; não leu = "Tentar de novo". Remover fica em Alterar. **Menu ⋮** (`opcoesConversa`): no celular (≤820 px) gaveta com 4
  atalhos (Perfil, Pesquisar, Silenciar, Arquivar) e cartões; no computador, o menu ao lado do botão. Pix é um item só (eram dois). **Anexar**: Enviar ·
  Pagar e pedir · Negócios (linhas) · Help. `abrirOpcoes(titulo, ops)`/`linhaOpcao` = escolhas em gaveta (classificar, avaliação, respostas rápidas):
  usar isto, não o `#menuMsg`. Toda gaveta (`abrirGaveta`) acompanha o dedo (`arrastarParaFechar`; `data-sem-arrastar` tira). Ação que abre outra
  janela passa por `depoisDoMenu`. Localização encerrada: "Ver o último lugar". Sem endereço salvo: botão que abre `configuracoes.html#endereco`. NÃO refazer
  em Java (seriam dois modelos de novo). Testes `t-gavetas-chat.mjs`, `t-config-pix.mjs`.
- **Mensagens de quem tem negócio (22/12/2026, PR depois do #350, sem regra nem função nova; só site):** **Classificar conversa agora é só de quem classifica**
  (`usuarios.classConversas {conversa: {t, de, em}}`, até 300; `assuntoDe(dados)` usa ela enquanto `chaveContexto` for o mesmo: pedido novo de outro assunto
  manda de novo); antes gravava em `conversas.contexto` e mudava a aba da outra pessoa. `contexto` só muda quando o cartão do negócio é ENVIADO
  (`contextoPendente` → `publicarMensagem(..., contexto)`; `mandarMensagem` do rede.js também grava em conversa que já existe): antes, abrir e desistir
  mudava a conversa, e pedido feito pela prévia dentro do chat caía em Pessoal. Título do assunto = `tituloAssunto(dados, tipo)` (a avaliação saía com o
  título do negócio da outra pessoa). Busca da lista vale nas duas abas. Aba Negócios aparece/some na hora (`hf-tem-negocio-<uid>` gravado pelo
  negocios.js, evento storage). Atendimento: ausência com data vencida aparece desligada (bloqueava salvar) e horário que passa da meia-noite
  (`viraNoite`, 18:00-02:00). Notas do cliente salvam ao voltar (`salvarNotasCliente`). Teste `t-negocio-chat.mjs` (partes 1, 2, 3; a 1 e a 2 não rodam juntas).
- **5 varreduras do Mensagens (22/12/2026, mesmo PR #352, sem regra nem função nova; só site):** (1) `voltar.js` (todas as páginas): fecharam duas
  janelas de uma vez e abriu outra (seleção + menu → Classificar) = o 1º voltar do celular não fazia nada; `abriu` agora desfaz os passos que sobram.
  (2) **Sem internet o Firestore não dá erro: a busca vem VAZIA da cópia do aparelho.** A aba Negócios sumia e o Pix dizia "você ainda não tem";
  `semResposta(snap)` (vazio + fromCache = não sei). Usar isso sempre que "vazio" mudar algo na tela ou for guardado. (3) Dois toques na mesma
  opção de gaveta faziam a ação duas vezes (`umaVez`). (4) Bloquear/Restringir sem internet não respondiam (`semEsperar`; o bloqueio vale já no
  aparelho). (5) Bloqueada ou solicitação não aceita: o ⋮ não oferece Pix, respostas rápidas nem avaliação (`semEscrever`). (6) Classificação feita
  em outro aparelho aparece ao voltar para a tela (`relerClassificacao`, com a conferência de 10 min do negócio). Teste `t-varredura-chat.mjs` (1 a 4).
- **Varredura depois do #352 (22/12/2026, sem regra nem função nova; só site):** sem internet e sem a cópia no aparelho, **Meus negócios dizia "Crie seu
  primeiro perfil" a quem já tem**, e criar de novo gravava por cima do antigo. Agora mostra "Não deu para carregar" (`pintarFalha`) e, ao criar, confere
  se o perfil já existe (outro aparelho/aba) antes de gravar. O mesmo aviso no Perfil (publicações, `postsSemResposta`; negócios e números ficam os de
  antes) e na lista do Mensagens (`conversasSemResposta`). Teste: parte 5 do `t-varredura-chat.mjs`.
- **Mensagens e Chamadas abrindo na hora (22/12/2026, PR depois do #353, sem regra nem função nova; só site):** relato dele ("demorando pra carregar"). Medido
  (`_testes/_medir-msgs.mjs`, celular 4x mais lento + 4G, 40 conversas): Mensagens 2,2 → 1 s, vindo do Diário 4,8 → 1,8 s, Chamadas 2,1 → 0,2 s. Causas: o
  nome de cada pessoa era UMA leitura e a lista esperava todas (agora `perfisDaLista`, em lote pelo `docsPorIds`, que ganhou `aoAtualizar`; **não voltar a
  chamar `obterPerfil` em laço**); Chamadas lia até 100 documentos a cada visita. Agora a última lista de cada uma fica no aparelho (`hf-lista-msgs-<uid>`,
  `hf-lista-cham-<uid>`, em cache-msgs.js: `lerLista/guardarLista/apagarListas`) e aparece antes de o Firebase abrir; as chamadas pedem só o que é novo
  (`chamadasDesde`; tudo de novo 1×/dia) e guardam sem oferta/resposta. As listas somem ao sair da conta e em "Apagar as cópias". Lista desenha 60 conversas
  por vez (as outras entram ao rolar), número de não lidas só das 40 mais recentes, redesenho juntado (`pedirLista`). Na rede o Mensagens carrega logo depois do
  Diário (antes vinha a Comunidade). Também: "Nenhuma conversa ainda" aparecia antes de o servidor responder em aparelho sem cópia; Chamadas sem resposta
  diz "Não deu para carregar". Teste `t-abrir-rapido.mjs`. Emulador muito usado fica lento e dá falha falsa (t-chat-bugs3 8): reiniciar.
- **Solicitação de mensagem só com mensagem (22/12/2026, PR depois do #355, MUDA 1 REGRA — não publicada; 9 partes, 1267 testes):** relato dele: abrir o chat e
  sair já mandava a solicitação. A conversa era gravada ao ABRIR; pior, quem abria o perfil pessoal e depois pedia pelo negócio da mesma pessoa caía como solicitação,
  sem aviso ao dono. Agora `garantirConversa(..., { soAbrir: true })` não grava nada quando seria solicitação (`nova`); ela nasce com a 1ª mensagem (`porCriar`/
  `criarSeNova` em mensagens-app.js: chamar ANTES de subir arquivo ou gravar algo da conversa). **Botão novo que só abre o chat = usar `soAbrir`.** As vazias antigas não
  aparecem para quem recebe (`semMensagem`); escrever nela vale como aceitar (`aceitaAoEscrever`). Quem recusou via o campo e nada saía: agora "Você recusou esta
  solicitação · Aceitar" (só isto depende da regra nova `pedidoMudaOk`: recusado → aceito por quem recebeu). Teste `t-solic-abrir.mjs`.
- **Arquivos no chat e anexos/comentários nas Notas (22/12/2026, PR depois do #361, MUDA REGRAS — não publicadas; 9 partes, 1313 testes; deploy JUNTO de
  `arquivos,conferirArquivoEnviado,suporte,planos`; APK novo):** pedido dele ("todo cuidado com malware"). O arquivo vai direto para a função **`arquivos`**
  (documentos.js `enviarArquivo`, base64 por XHR com andamento) e **só ganha link depois do exame** (`functions/exame-arquivo.js`, sem dependências): lista fechada
  pdf/docx/xlsx/pptx/txt até 20 MB; recusa JavaScript, abrir programa, arquivo embutido, formulário que manda para fora, macro, ActiveX/OLE, DDE, modelo/imagem buscados
  em outro site, entidade XML, ZIP adulterado, bomba e o que não dá para abrir (inclusive disfarçado em código ou em partes comprimidas). **NÃO é antivírus**: não
  reconhece vírus conhecido nem golpe no texto (antivírus de verdade = serviço pago, decisão dele). Guardado em `documentos/{uid}/{id}` (só o servidor grava; a versão
  ANTIGA da `conferirArquivoEnviado` apagaria os Word/Excel: publicar juntas), sempre baixa como anexo. Coleções `documentos/{id}` (id = o da MENSAGEM; regra
  `documentoOk` compara dono, conversa, link e nome), `documentos_uso`, `documentos_bloqueados/{sha256}`. Limites: 100 arquivos e 500 MB por dia, 3 perigosos
  = envio pausado no dia (registro no painel), 1 GB nas Notas. Solicitação não aceita ou bloqueio = não manda. Moderação: "Bloquear este arquivo" na denúncia apaga todas
  as cópias. PDF do suporte e comprovante passam pelo mesmo exame (`pdfPerigoso`). **Notas:** `anexos` (até 20: foto, áudio até 10 min, arquivo; sem vídeo) e
  `comentarios` (até 100, com data) na nota; `notas-anexos.js` guarda no aparelho (IndexedDB `hf-notas-anexos`) e sobe quando há internet; sem as regras novas a nota sobe sem
  eles (`faltou`) e completa depois. O arquivo só é apagado quando nenhuma nota usa (`soltarAnexos`). Conversa → segurar a mensagem → "Guardar nas Notas" (cópia própria).
  "Compartilhar" do Android aceita os documentos e tem "Guardar nas Notas". Corrigidos junto: nota aberta mostrava a lista por trás (fundo 9% transparente); voltar/Esc
  numa janela por cima fechava a nota toda. Nada testado num celular. Testes `t-exame-arquivo`, `t-arquivos-servidor`, `t-arquivos-tela`.
- **Pedido grande dele (23/12/2026): Mensagens, Perfil e Configurações NATIVOS no app, uma de cada vez, "sem pressa", "sem quebrar nada". Isto SUBSTITUI o "não refazer a
  lista nativa" das notas acima.** Autorizou também: **"faça os merge automático"** = o Claude mescla os PRs depois do CI passar (ele continua publicando regras e funções).
  A lista nativa de antes foi apagada porque tocar na aba abria uma e deslizar mostrava a outra, e faltavam Notas, Chamadas, Suporte e Configurações: a nativa só entra quando
  estiver COMPLETA, igual em todo caminho (toque, gesto, notificação, atalho), com chave para voltar à do site. O código antigo está no git (`git show 23997b98^:app-android/.../ConversasActivity.java`).
  **Etapa 1 (PR #377, mesclado; 2 funções para publicar: `ligacao`, `conferirMensagem`; APK novo):** foto da pessoa na notificação (`Pessoas.java`: do Android 11 em diante só aparece se a
  notificação aponta para um atalho de conversa; conferido no Android virtual); arquivar com a conversa aberta fecha, dá para desfazer e o voltar não reabre; **arquivada volta quando chega
  mensagem** (`arquivadaPara` em mensagens-novas.js: usar sempre ela, nunca só a marca; silenciada continua guardada); quem manda pede o aviso na hora (função `ligacao` ação `mensagem`; sai uma
  vez só, `servidor_eventos/msg_*`; teste que reaproveita o id de uma mensagem precisa apagar a marca); notificação que chega antes da mensagem religa a conexão (`__hfChegouMsg`). Teste `t-arquivar.mjs`.
  **Etapa 3, parte 1 (23/12/2026): a LISTA nativa** (conversas, Negócios, Chamadas, seleção), DENTRO da MainActivity e por cima da página, acima da barra de baixo, que continua a da página:
  toque, gesto e voltar mostram a mesma (era o defeito da de 22/12). `MensagensPlugin` (ponte), `MsgLista` (tela), `MsgDados` (Firestore do app), `MsgTextos` (contas, testadas), `MsgVisual`,
  `MsgGaveta`, `IconesMsg` (GERADO do mensagens.html: `scripts/arte/gerar-icones-app.py`). Página: `msgs-nativa.js` (na casca) decide quando aparece; o quadro responde `__hfMsgLivre`, `__hfEstadoNativa`
  (rascunhos, Notas, suporte, etiquetas) e `__hfDaNativa`. **`MSGS_NATIVA = "teste"`** (msgs-nativa.js): só a equipe, com a chave em Configurações do Mensagens → Escrita e atalhos; `true` = todos. Só virar `true`
  com a conversa pronta. Janela nova no quadro do Mensagens que não esteja em CAMADAS (deslizar-flash.js) ficaria atrás da lista. **Mudou a lista do site, mudar a do app.** Testes: `t-msgs-nativa.mjs` e, no Android
  virtual com o emulador do Firebase, `MensagensNoAparelhoTest` (`dados-msgs.mjs` depois do seed).
  **Etapa 3, parte 2 (24/12/2026): a CONVERSA nativa.** A página continua o cérebro: abre a mesma conversa por baixo (lê, envia, marca lida, limites, solicitação) e `conversa-nativa.js` manda ao app só o retrato
  do que mudou; o app desenha (`MsgConversa`, `MsgLinha`, `MsgAudio`, `MsgFoto`, `MsgGravacao`, `MsgMenu`, `MsgAvisos`) e devolve toques (`__hfConversaApp`). **Cartão novo no site não precisa de código no app:**
  `retratar()` copia o DOM do cartão e `MsgCartao` desenha; o toque aperta o botão de verdade. Menu, pergunta e aviso do Mensagens: usar as funções de sempre (`abrirOpcoes`, `confirmarHF`, `toast`), que já vão para o app;
  gaveta própria nova (Pix, localização, prévia...) precisa estar em CAMADAS: a tela do app sai da frente enquanto ela está aberta. A mesma chave liga lista e conversa ("Mensagens do app (em teste)"). Testes:
  `t-conversa-nativa.mjs [claro]` (grava `saida/conversa-modelo*.json`) e, no Android virtual com esses arquivos em files/ do app, `ConversaNoAparelhoTest`. Não testado num celular.
  **Balões no tema claro (pedido dele, 24/12/2026):** os seus em azul da marca com letra branca, igual ao escuro, no app e no site; NÃO voltar ao azul clarinho ("parecia os avisos do WhatsApp").
  **Etapa 3, parte 3 (24/12/2026, 23 prints do dono testando o app: "ficou perfeito", com estes acertos; PR seguinte ao #381; deploy de `ligacao` e `conferirMensagem`; APK novo):** `chat-midia.js` (contas puras: álbum, "há 5 min",
  hora em que cada uma foi vista, tentativas juntas). (1) **Sem ✓ nos balões e sem "entregue" (NÃO voltar):** uma linha só, embaixo da última minha: Enviando… / Enviada / olhinho "Visto há 5 min" (`marcasDeLeitura`); na lista, relógio ou
  olho. "Dados da mensagem" no menu (hora em que foi vista: o banco só guarda a última leitura, por isso cada aparelho anota em `hf-leituras-<uid>`; "Até 10:00" = não viu acontecer). (2) **Envio dentro da conversa** (`mandarMidias`, `saindo`,
  `midiaLocal`): a mensagem aparece na hora com o andamento, um de cada vez, cancelar e tentar de novo; a barrinha do alto só no Diário e no Flash. **Teste que esperava `.hf-envio` no chat: usar `.msg-visto`.** No app, notificação com o andamento
  (`HFNotif.envio` → `EnvioServico`, tipo dataSync: declarar na Play). (3) Fotos/vídeos seguidos (5 min, mesma pessoa) = álbum desenhado na tela, sem mudar o banco; arquivos seguidos = um balão; até 10 arquivos por vez. (4) Áudio: não ouvido ciano, ouvido apagado, o meu
  ouvido verde. (5) Emojis e figurinhas nativos no lugar do teclado (`MsgEmojis`; lista, busca e recentes vêm da página). (6) **Número que não zerava:** o app também grava a leitura (`MsgDados.lendo`) e acorda a página parada. (7) Localização ao vivo não diz mais
  "Conferindo". (8) Cartão de ligação que entra atrasado diz a hora dela (a de 21:47 era a ligação das 21:42). (9) **Registro:** uma linha por pessoa por dia; histórico com um bloco por dia (quantas, tempo) e cada ligação com tipo, lado, hora e duração. (10) No app não há marca
  d'água: a conversa protegida inteira sai preta no print (`TelaSeguraPlugin.pedir`); a marca fica só no navegador. (11) Foto da notificação redonda em todos (ícone do atalho não "adaptável"). (12) Mensagem na ligação e toque na notificação vão direto à conversa, sem recarregar
  (`MensagensPlugin.abrirDireto`). (13) A tela da ligação aparece antes de o motor começar (`abrirTela(depois)`). **Número no ícone:** o app já manda; depende do launcher do celular (nos Tecno/Infinix não há jeito documentado). Recusa esporádica de gravação no emulador sob carga é do emulador
  (`t-limite-expressoes.mjs` prova a folga). Testes `t-envio-chat.mjs` (album | doc | leitura | ligacao | gps), `ConversaNoAparelhoTest`.
  **Configurações das mensagens + etapa 2 do roteiro (25/12/2026, print do dono; MUDA REGRAS — não publicadas; 9 partes, 1483 testes; APK novo só pela lista de solicitações):** título "Configurações das mensagens", selo de verificado ao lado do nome (só
  aparece em quem é verificado) e **Quem pode me ligar** (`pref_publicas.ligacoes` todos | seguindo | ninguem; `aceitaLigacao` em conversa-acesso.js; `ligar()` avisa na hora "não recebe ligações suas"; entre colegas pelo chat da equipe não vale: `equipe: true`). **A criação de
  `chamadas` usa 10 consultas no pior caso, o máximo do Firestore (exists + get do mesmo documento contam 2): não acrescentar outra.** Por isso "Quem eu sigo" vale só para quem ela segue, sem as conexões. Etapa 2 conferida com duas contas no emulador: tudo passou; achados: a lista do app
  mostrava como solicitação um chat só aberto, e enviar no instante em que a tela do app ainda carregava aceitava a solicitação sem perguntar. Testes `t-quem-liga.mjs`, `t-solic-nativa.mjs`.
  **Um toque só, Suporte e Notas no app, configurações do Flash (27/12/2026, prints dele; PR depois do #406; sem regra nem função nova; só site, APK novo só pelo ícone das Notas na lista):** (1) **"Dois toques":** Configurações e Meu diário trocavam a página dentro do quadro do Perfil, que
  recarregava inteiro na volta: até chegar, tudo que a pessoa segurava se perdia. Agora abrem POR CIMA (`abrirPagina`; o Perfil fica vivo e se atualiza com `__hfRelerPerfil`); **`location.href` para elas a partir do Perfil, nunca: `irPagina`.** O app guarda o último desenho de cada página de cima (`lembra`) e mostra na hora;
  o toque dado antes de a página chegar vale (também o segurar), pelo nome do botão. Meu diário abre pela cópia do aparelho (`hf-diario-visto-<uid>`) e atualiza por trás. (2) **Suporte e Notas desenhados pelo app** (`QUADROS.pagina`), em linhas: suporte com assunto por `abrirOpcoes`; Notas em lista (grade é opção), "+" no lugar
  da caixa de digitação, pesquisa no topo, só pastas com notas. (3) **Configurações do Flash** em linhas `cfgv` (`.cfgf`), valor à direita, sem textos: os cartões `cfg2` saíram, NÃO voltar. Testes `t-um-toque.mjs` (paginas), `t-notas-suporte-app.mjs` (notas | suporte | claro), `PerfilNoAparelhoTest#notasSuporte`.
  **Notas e Suporte organizados (27/12/2026, 8 prints dele; PR depois do #408; sem regra, função nem app novo):** Notas = barra de escrever sempre embaixo, como no Mensagens (`#ntComp`, `ligarEscrita`): enviar já salva e o campo fica pronto; nas Tarefas vira tarefa, na Agenda vale para o dia escolhido;
  campo vazio = microfone; o "+" guarda nota completa, lista, foto, câmera, arquivo e modelos (NÃO voltar os modelos para a tela). No app o campo é desenhado e o toque traz a barra de verdade por cima (`.nt-comp.digitando`, nas CAMADAS). Suporte = três abas (Em andamento · Encerrados · Avisos) e o resto no "+" (`#supMais`); abre com a última
  lista guardada (`hf-sup-lista-<uid>`, some ao sair da conta). As duas não têm mais a barra de baixo da rede (`body.sem-barra` mantém o preto; `semBarra` em telas-nativas.js). Campo em folha com `display: grid` precisa de `grid-auto-rows: max-content`, senão o teclado espreme o texto. Teste `t-notas-suporte-app.mjs [claro]`.
- **"Mensagem" no perfil não fazia nada (27/12/2026, vídeo do dono; PR depois do #419; sem regra, função nem app novo):** (1) **O Firebase deixa leitura presa:** as abas da rede dividem a cópia do aparelho e, quando duas pedem o MESMO documento quase juntas, a principal às vezes nunca
  avisa a outra: o `getDoc` espera para sempre, sem erro (provado no registro do SDK). `leitura-segura.js` `comReserva(firestore)`: passou de 1 s, lê também direto do servidor (leitura de transação) e vale a primeira. Ligado no `fb` de rede.js, mensagens-app.js e social.html; **página nova da rede que monta o próprio `fb` = usar.**
  Não cobre `getDocs` nem `onSnapshot`. (2) Abrir conversa na rede = SEMPRE `casca().abrirConversa(id)` (`prepararConversa` em vitrine.js), que abre já com "abrindo"; antes o quadro do Perfil virava a página do Mensagens, escondida atrás da tela do app. Sem resposta em 12 s, avisa. (3) "Seguir" aparecia para quem já se segue: `seguindoCerto` (rede.js); seguir
  num quadro acerta os outros (`hf-seguiu`). Aviso da vitrine.js também aparece com a tela do app por cima. Quem não segue você recebe como solicitação: é a regra que ele escolheu. Teste `t-mensagem-perfil.mjs`.
- **Mensagens sem conversas (02/01/2027):** abre pronta (`eraVazia("conversas-…")`), 1,3 s → 0,2 s; conversa nova entra por trás. Teste `t-paginas-rapidas.mjs vazias`.
