# Histórico: Flash
<!-- Não ler inteiro: python3 .claude/skills/economia/economia.py buscar "palavra" --area flash -->

- **Social etapa 3 – Flash completo (PR depois do #52, MUDA REGRAS — não publicadas):** respostas, reações, menções,
  enviar e repost vão como **cartão** no Mensagens (`msgFlash` em stories.js → `cartao: {tipo:"flash", acao:
  resposta|reacao|mencao|enviar|repost, flashId, autorId, nome, emoji?, texto?}`; `cartaoFlash` em mensagens.html lê
  `stories/{id}` e mostra a miniatura 9:16 enquanto o flash tem < 24 h, senão "Flash indisponível"; links com
  `target=_top` por causa da gaveta). Menção recebida: "Adicionar ao seu flash" (`feed.html?repostar=ID` →
  `repostarFlash` → `abrirCriador({ repost })` com a foto e o selo; grava `stories.repostDe {storyId, autorId, nome}`,
  regra `repostOk`: só quem foi mencionado e o original existe; autor recebe "Repostou o seu flash"; visor mostra
  "Flash de X"). Figurinha **Link do negócio** (`escolherNegocio`: seus negócios + busca em `negocios` limit 300;
  `stories.link {negocioId, nome, tipo, x, y}`, regra `linkFlashOk` com exists; no visor `.story-link` →
  `servicos.html?negocio=ID` etc.; não vai desenhada). Botão Enviar no topo do visor (`enviarFlash`). Abrir pelo link:
  `feed.html?flash=ID` (`abrirFlashPorId`). Regras do flash juntas em `extrasFlashOk` (estava perto do limite de 1.000:
  o emulador avisa o estouro só ao explicar recusas; teste "flash com TUDO junto" prova que a gravação máxima cabe).
  Teste `t-flash3.mjs`.
  **Flash nos perfis de negócio (mesmo PR):** no criador, "Publicar em" (só aparece se a pessoa tem negócio): Seu perfil
  e cada negócio dela (um, alguns ou todos; pelo menos um) → `stories.negocios` [uid_tipo] (≤4) e `perfil: false` quando
  é só nos negócios (regra `negociosFlashOk`: ids `^uid_(servicos|delivery|lojinha|imoveis)$` num regex só; perfil false
  exige negócios; o "Publicar em" fica num botão da barra de cima `.flash-onde` com o número de lugares e como 1º item
  das Figurinhas, e abre o painel `escolherDestinos` — embaixo empurrava o Compartilhar para fora da tela; a dica
  embaixo resume onde vai e também abre o painel). `perfil: false` não aparece no Diário nem no anel do perfil pessoal (só o dono vê). `flash-negocio.js`
  (sem rede.js): `flashesDoNegocio` (array-contains), `anelNegocio` (anel por box-shadow, cinza quando visto) e
  `abrirVisorNegocio` (visor leve com o nome do negócio, "por Fulano", Enviar mensagem, Ver quem postou, link). Ligado
  na foto do perfil do negócio (`abrirDetalhe` em vitrine.js) e nas bolinhas de negócio do perfil (usuarios.html).
  Visor normal mostra "Também no/Só no perfil de N negócios". **Configurações do Flash refeitas** (`abrirConfigFlash`,
  cartões `.cfg2-card`): Seus flashes agora (ver/novo), Quem vê (todos/amigos, Amigos próximos, Ocultar de), Onde publicar
  por padrão (`flashConfig.ondePerfil/ondeNegocios`, já vem marcado no "Publicar em"), Respostas, Câmera e vídeo
  (`cameraDireto`, `somVideo`), Salvar no aparelho e atalho de Menções (`configuracoes.html#diario`). "+" do Flash no
  perfil e no "Seu flash" do Diário: o mesmo degradê azul com brilho (pedido dele); foto do perfil e bolinhas de negócio com borda neutra sem flash
  (o anel azul/colorido parecia flash). Teste `t-flash-cfg.mjs`. Enquete: opções conferidas num regex só (`join('\n')`)
  para caber no limite. Teste `t-flash-neg.mjs`; 270 testes de regras.
- **Estrela no Flash + Visualizações + resposta da caixa no flash (29/10/2026, mesmo PR #120, MUDA 1 REGRA — não publicada;
  16 partes, 650 testes):** pedido dele: trocar o raio por uma estrela para curtir o flash e deixar perguntas, visualizações
  e quem reagiu como no Instagram. Visor: `.story-estrela` (no lugar do `⚡`, `curtir()`; dourada quando dada, estrela grande
  `.story-estrela-voa`; com respostas desligadas fica sozinha `.story-so-estrela`). Grava `stories/{id}/reacoes/{uid}`
  {curtiu, emoji, em} (merge; regra: só o próprio uid, não no próprio flash, emoji da lista REACOES + ⭐, `em == request.time`;
  lê só ele e o autor); o que eu curti fica no aparelho (`hf-flash-curtidos`, sem leitura por flash). Reações rápidas
  continuam indo como cartão no Mensagens e também gravam `emoji`. Sem a regra: a estrela vai como reação "⭐" pelo Mensagens.
  Autor: "Visto por N" + estrela com o número (`.story-vistos-est`); `verQuemViu` = folha "Visualizações" (números de
  visualizações/estrelas/reações, filtros Todos · Estrelas · Reações, estrela e emoji na foto de cada pessoa, quem curtiu
  primeiro, botão de mensagem que escreve ali e manda pelo Mensagens). "Ver publicação" sem o nome (como no Instagram; o nome
  fica no aria-label). Caixa de perguntas: "No flash" em cada resposta (`compartilharRespostaNoFlash` em stories.js: cartão
  1080×1920 com a pergunta e a resposta, sem o nome de quem respondeu → `abrirCriador({ imagem, selo })`). Testes
  `t-social2` (estrela, reação gravada, Visualizações, mensagem) e `t-diario-compacto` (caixa → flash, estrela sozinha).
- **Correções do celular (29/10/2026, PR depois do #122, sem regra nova):** prints dele. (1) **"Já vi" do Flash por conta**:
  `hf-stories-vistos-<uid>` e `hf-flash-curtidos-<uid>` (`conjuntoDaConta` em stories.js; flash-negocio.js idem) — antes uma
  chave só por aparelho: a outra conta via os flashes como vistos. (2) **Gaveta do chat fechada** (chat-gaveta.js, o iframe fica
  carregado escondido) marcava como lidas as mensagens da conversa aberta e não avisava: `avisarQuadro` põe
  `__hfGavetaAberta` no iframe + evento `hf:gaveta`; mensagens.html `escondida()` (aba escondida OU gaveta fechada) em
  marcarComoLida/notificar/som. (3) **Número das Mensagens conta mensagens** (não conversas): `mensagens-novas.js`
  (`contarNovas`: 1 contagem por conversa com novidade, `criadoEm > última leitura`, guardada por `atualizadoEm` em
  sessionStorage; `textoMensagens` → "enviou 26 mensagens") em rede.js (`avisos.mensagens[].n`), categoria.js, painel-avisos.js
  e notificacoes.js; menu até "99+". `mandarMensagem` (rede.js) grava `vistoEm` de quem envia. (4) **"Ver publicação" no Flash
  como no Instagram**: área de toque `.story-post-area` sobre o cartão → balão `.story-post.balao` onde tocou (pausa o flash);
  o balão abre a publicação POR CIMA do flash (`abrirPublicacao(id, {sobreFlash, aoFechar})`, `.visor-exp.sobre-flash` z 4950)
  e o "voltar" retorna ao flash, que continua. (5) **Enquetes antigas zeradas**: votos de antes da contagem em pedaços —
  `lerContasEnquete` cai para o documento único antigo + `enquete_votos` contados por opção quando os pedaços somam 0
  (`resultadoFinal` não guarda zero de vez); enquete sem `fimEm` termina 7 dias depois de publicada (`DIAS_ENQUETE_ANTIGA`
  em blocoEnquete, `comFimImplicito` no cartão do Flash). Quem votou vê "Voto registrado · o resultado sai em <data> e você
  recebe uma notificação"; autor sem votos vê "Nenhum voto ainda". (6) **Local no topo da publicação**: nome numa linha e
  `.sub-linha` "📍 Local · 3 h" numa linha só (o local encurta com "…"; sem local, "@nick · 3 h"). (7) **Marcados no cartão
  da publicação no Flash**: até 3 fotinhas + "+N" e "com Ana e mais 2 pessoas" (`imagemDaPublicacao`, `MARC_H`).
  O "com Douglas e Edilson" sem fotinhas do print era a versão antiga em cache (não era por causa das regras).
  Teste `t-correcoes-social.mjs`; `t-diario-compacto` (balão e voltar ao flash).
- **Flash: teclado, Aa, visor e Visualizações (30/10/2026, PR depois do #123, sem regra nova):** prints dele comparando com o
  Instagram ("não faça igual, seja original"). (1) **Teclado espremia o criador** (`resizes-content` + `.flash-caixa 100dvh`):
  `medirCartao` em stories.js prende a altura do `.flash-palco` em px no celular (`pointer: coarse`) enquanto um campo do
  criador está focado; `--tecl` (quanto o teclado cobre) e `.flash-criar.teclado` fazem `.flash-figs`/`.flash-edtxt` terminarem
  acima do teclado, o modo Texto centralizar na parte à vista e a legenda subir; `.flash-criar { overflow: clip }`.
  (2) **Aa refeito:** alinhamento (`t.alinha` center/left/right, `ALINHAS`, `iconeAlinha`; vale no DOM e no canvas), fundo atrás
  do texto, régua em cunha na lateral (`.fe-regua`), letras em pílulas com o nome (`.fe-letra`; LETRAS + "Forte" e
  "Manuscrita"), cores numa fileira; tocar fora conclui. (3) **Visor:** `.story-post-area` só no miolo (22% de cada lado
  ficam para voltar/passar) e o balão só com toque rápido e parado (≤10 px, ≤350 ms); deslizar acompanha o dedo
  (`translateX` + `rotateY`, `perspective` no `.story-visor`), toque rápido para o lado também troca, gesto curto volta.
  (4) **Visualizações** (`verQuemViu(s, aoFechar, flashes)`): fita dos seus flashes no ar com a contagem (`getCountFromServer`
  em `vistos`), "Publicado há X · some em N h" (`restaTexto`), estrela e emoji como selos na foto, ⋯ de cada pessoa abre
  `.vv-acoes` (Mensagem, Ver perfil, Ocultar/Mostrar flashes → `flashConfig.ocultarDe`). Ícones novos `i-olho-off`, `i-pessoa`.
  (5) Configurações do Flash: `.cfg2-ic` sem cor (pedido dele). Teste `t-flash-teclado.mjs` (teclado simulado encolhendo a
  tela com o campo focado; toques/arrastos pelo CDP).
- **Flash igual ao que foi feito (30/10/2026, PR depois do #124, sem regra nova):** 20 prints dele comparando com o Instagram.
  **Visor:** `.story-quadro` 9:16 (palco, sombra, legenda e as figurinhas interativas dentro; `object-fit: contain`) — antes no
  celular a foto era `cover` em 100vw×100dvh, cortava as laterais e as figurinhas não ficavam onde foram postas. Celular
  comprido (`max-aspect-ratio: 9/17.4`): `--reserva` 68 px e o campo de responder fica embaixo do quadro. Enquete/perguntas:
  `encaixar(w, fx, fy)` desenha em 300 px e escala (`--k`) para 74% do quadro (= criador), centro preso entre 11% e o rodapé;
  `.story-quadro` tem `pointer-events: none` (só figurinhas/links/área da publicação recebem toque). Tempo ao lado do nome;
  `tempoDoFlash`: 5 s por foto, +2,5 s com enquete/perguntas/publicação/link, +1,5 s com legenda > 80. ⋯ do seu flash:
  Visualizações, Salvar foto (`salvarFotoFlash`), Compartilhar (`compartilharLinkFlash`, feed.html?flash=ID), Configurações
  do Flash. Fita das Visualizações troca o flash de trás (`irPara`, 4º parâmetro de `verQuemViu`). Estrela sem as regras: a
  reação "⭐" pelo Mensagens vai uma vez por flash (`estrelaAvisada`); o cartão diz "Deu uma estrela no seu flash".
  **Criador:** ferramentas em coluna à direita (`.flash-ferr` column); "Amigos próximos" virou a estrela `.flash-amigos` por
  flash (`paraAmigos`, `_publico` em `camposDestino`, o `gravar` tira o "_"; botão verde "Amigos próximos"; sem lista abre
  `escolherPessoas`); texto na foto `width: max-content` (perto da borda quebrava letra a letra) e o canvas quebra igual
  (`quebrarLinhas`, 88% da largura); `.flash-palco { overflow: clip }` (com texto passando da borda o cartão rolava para o lado
  e cortava os painéis); figurinhas em pílulas `.fig-pilula` (ícone colorido, `i-calendario` novo). **Mensagens:** cartão do
  flash `.fc-mini > img` (a foto do perfil no topo ficava esticada como faixa), emoji da reação no canto. Respostas da caixa:
  `.cx-acoes` quebra linha. **Bug antigo:** o X da `#folhaPerfil` FECHADA continuava tocável no canto de cima (só com
  `.aberta` agora). Teste `t-flash-visor.mjs`; `t-caixa` e `t-enquete2` passam de novo.
- **Flash parte 2 – Arquivo, Destaques, pincel e sino (30/10/2026, mesmo PR #125, MUDA REGRAS — não publicadas; 16 partes,
  718 testes; 2 índices novos, agora 14):** pedido dele "completo como no Instagram, com o estilo da Help Floripa".
  **Arquivo:** o site APAGAVA os flashes vencidos (`limparVencidos`); agora ficam guardados (`flashConfig.arquivo`, padrão
  ligado; desligado apaga os vencidos menos os destacados). Regra de `stories` nova: lê o autor, o que tem < 26 h
  (`request.time - duration.value(26,'h')`) ou `destacado == true` (e moderação); o autor só atualiza `destacado`. Por isso
  consultas de flashes de OUTRA pessoa precisam do prazo: `flashesNoArDe(uid)` (autorId + criadoEm >= 24 h, índice novo;
  sem ele, as últimas 24 h de todos filtradas; com as regras antigas, a consulta antiga) em anelNoPerfil, abrirFlashPorId e
  config; `flash-negocio.js` `noAr` igual (índice negocios array-contains + criadoEm). Mensagens: cartão de flash com
  permission-denied = "Flash indisponível". `abrirArquivo({selecionar, marcados, titulo, botao})` (12 por vez, índice
  autorId + criadoEm desc; sem ele 60 de uma vez; abrir um flash fecha a folha e volta para ela ao fechar o visor).
  **Destaques:** `destaques/{id}` {uid, nome ≤30, ids 1–100, capa (∈ ids), capaMini JPEG 132 px ≤30000, criadoEm,
  atualizadoEm} (regra `destaqueOk`); `destaquesNoPerfil(corpo, uid)` (usuarios.html, no fim do `.pf-corpo`: Novo · destaques ·
  Arquivo no seu; só os destaques nos outros; segurar = `editarDestaque`), `abrirDestaque` (visor com `lista` + `destaque`:
  nome no topo, data do flash), `adicionarAoDestaque` (botão "Destacar" no rodapé do seu flash e no ⋯), `novoDestaque`
  (arquivo → nome), `gravarDestaque`/`tirarDoDestaque`/`marcarDestacados` (põe/tira `stories.destacado`). `abrirVisor`
  usa `mapa` (lista própria) no lugar de `porAutor`. Sem as regras: criar destaque avisa que falta publicar.
  **Criador:** pincel `abrirPincel` (caneta, marca-texto, neon, borracha, espessura, desfazer; traços 0–1 em `tracos`,
  `pintarTracos` no canvas `.flash-desenho` e na foto final), figurinhas Emoji (`EMOJIS_FIG`, `t.emoji`, toque troca o
  tamanho) e Hashtag (`fig-hashtag`), fundo do texto em 3 estilos (sem → cor cheia → escuro transparente `t.vidro`,
  `FUNDO_VIDRO`). **Sino:** `flash-avisos.js` (`lerReacoesFlash`: seus flashes de 48 h + reacoes; tipo `flash`, id
  `f_<flash>_<uid>`, "deu uma estrela e reagiu com 🔥 ao seu flash", abre `feed.html?flash=`) em rede.js/painel-avisos/
  notificacoes/avisos-lista. Conta apagada: conta.js e limpar-contas.mjs apagam `stories` (com vistos/reacoes) e `destaques`.
  `vitrine.js?tipo=X&v=53` aumentado à mão. Teste `t-flash-destaques.mjs` (23).
- **Flash: @, figurinhas tocáveis, cores e respostas (02/11/2026, PR depois do #125, MUDA REGRAS — não publicadas; 16 partes,
  732 testes):** prints dele. (1) **Modo Texto espremido ao trocar a letra:** o `pintar()` tirava e recolocava o campo (perdia o
  foco → `medirCartao` media de novo com o teclado aberto). Agora o campo fica, `bLetra/bFundo` com `pointerdown`
  preventDefault e `medirCartao` também considera teclado aberto quando a tela está 120 px menor que a maior vista (`vhMax`).
  (2) **Menções (@):** botão `.flash-arroba` com o número (foto, vídeo e texto) → lista "Menções" (`abrirMencoes`: figurinhas
  com mostrar/ocultar/tirar, escritos no texto, ocultas); sugestões ao digitar "@" no texto, na legenda e no Aa (`ligarArroba`,
  `.fe-arroba`; ordem: @ que começa > nome > contém, recentes `hf-mencoes-rec-<uid>` sobem; com 2+ letras busca em
  `nicknames` por prefixo de documentId); olho cortado = **menção oculta** (só o aviso; figurinha oculta fica tracejada e não vai
  desenhada). Grava `stories.mencoes` (todas) + `stories.mencoesOcultas` (`mencoesParaGravar`); visor esconde as ocultas.
  (3) **Figurinhas tocáveis** `stories.toques` (até 8 textos): `l|nome|lat|lng|x|y|w|h` (Localização agora usa a busca de lugar
  `escolherLocal(aoEscolher)` exportada do rede.js), `h|tag|...`, `m|uid|...`; posições medidas no `desenharFoto` (`t._area`);
  visor `figurinhasTocaveis` → `.story-fig-toque` + balão (feed.html?local= / ?tag= / perfil). Legenda do visor com `comMencoes`.
  (4) **Enquete/caixa com cor** (`cor` escuro|azul|rosa|laranja|verde|roxo, `CORES_FIG`/`temaFig` no rede.js, `seletorCor` no
  criador, classes `tema-*`) e opções com borda à vista. (5) **Publicação apagada:** `apagarFlashesDaPublicacao` (feed.js e
  usuarios.html) apaga os seus flashes com `postDe.postId`; o visor confere (`publicacaoExiste`) e pula/apaga (`pularFlash`).
  (6) **Respostas da caixa** (`verRespostasCaixa`): topo com a pergunta e números, Todas | Novas (`hf-cx-visto-<uid>`), busca
  (8+), por dia, balão e ações. Regras: criação do flash virou `flashNovoOk(d)` (o "TUDO junto" estava no limite de 1.000;
  `local` como mapa separado estourava, por isso foi para dentro de `toques`); sem as regras grava sem os campos novos
  (`semCamposNovos`). Galeria: o site abre o seletor do sistema (Android "Fotos"); grade própria só como app instalado.
  Teste `t-flash-mencoes.mjs`.
- **Flash parte 2 dos prints de 02/11 (mesmo PR #126, sem regra nova):** celular: cartão do criador de ponta a ponta (sem a
  moldura em degradê, `@media (max-width: 699px)`). **Todo flash começa para todos** (`paraAmigos = false`; a escolha "Quem vê"
  saiu das Configurações do Flash — ele reclamou que sempre abria em Amigos próximos; a estrela verde vale só para aquele flash).
  **Pinça e giro** com dois dedos em textos, figurinhas, emojis e fotos por cima (`gesto` + `baseGesto/moverGesto/soltarGesto`;
  o 2º dedo pode cair fora da figurinha: `pointerdown` em captura no palco; `t.rot` em graus, desenhado com `g.rotate`;
  `LIMITE_TAM`); enquete/perguntas/link só arrastam. **Figurinhas no modo Texto** (camada à mostra, `desenharCamada` usada por
  `desenharFoto` e pelo `extra` do `desenharTexto`; publicar texto e foto pelo mesmo caminho, com enquete/caixa/toques).
  **Fotos** (`bImagens`, `abrirImagens`): trocar o fundo, **foto por cima** (`t.ft`, `lerImagem` reduz, até 4; toque troca a
  moldura sem/branca/redonda e traz para a frente; lixeira tira) e **modelos com várias fotos** (`MODELOS` 2/2/1+2/3/4/6,
  `montarModelo` monta 1080×1920 e vira o fundo). **@:** a mesma pessoa não entra duas vezes; cada figurinha de menção tem
  Na tela | Só na lista (`t.soLista`: não é desenhada, aparece em "Mencionados") | Oculta. Cor da enquete/caixa com **prévia ao
  vivo** (`previaFig`) e as 7 cores numa fileira. Painel aberto esconde a coluna de botões. Segurar o flash não abre o menu
  "baixar imagem" (`contextmenu` + `-webkit-touch-callout`). **Visor com teclado** (responder/caixa): o `.story-quadro` fica
  com o tamanho preso em px enquanto um campo está em uso (`teclado-preso`). Uma enquete e uma caixa por flash (como o
  Instagram). Teste `t-flash-gestos.mjs` (pinça via CDP com dois toques).
- **Flash parte 3 dos prints de 02/11 (PR depois do #127, sem regra nova):** os prints dele mostravam localização, # e @ sem
  abrir nada porque as **regras não estão publicadas** (sem elas o `semCamposNovos` grava sem `toques`) — avisado a ele.
  **Atividade do flash** (`verQuemViu`, opções `{aoApagar, aba}`): barra `.vv-barra` com o número de quem viu + Destacar +
  lixeira (apaga e tira da lista do visor, `tirarDaLista`), abas Visualizações | Enquete (opções com %, barra e quem votou;
  anônima só números) | Respostas (cartões `.vv-resp` na cor da caixa, tocar = Pôr no flash/Ver perfil/Apagar); no seu flash,
  "Ver votos" e "N respostas · ver" abrem a atividade na aba certa (`paraAtividade`). Segurar miniatura/imagem não abre o menu
  do navegador (`contextmenu`). **Lugar e # como no Instagram:** o balão abre folha (`abrirLugarFlash`: mapa de azulejos do
  OSM `mapaDoLugar` — CSP img-src `tile.openstreetmap.org` em feed.html/usuarios.html —, Como chegar, Ver no Diário e grade
  das publicações ≤3 km entre as 80 recentes; `abrirHashtagFlash`: contagem + grade `tags array-contains`). **@ escrito no
  Aa** vira área tocável (`t._arrobas` medidos no canvas, girados junto; entram em `toques` como `m|uid`). **"Também em N
  negócios"** numa linha, tocável → lista com o link de cada negócio. Temporizador: desligado → 3 s → 10 s. Aviso (toast) no
  criador/visor: pílula escura embaixo (não cobre a coluna). Menções: "N de 10" e botão "Tirar os @ da foto e mostrar só em
  Mencionados" (3+ figurinhas). Teste `t-flash-atividade.mjs`.
- **Flash etapa 1 "profissional" (PR #129, sem regra nova):** enquete/caixa no visor e na prévia do criador no padrão do
  Instagram (cartão branco, faixa `--band` na cor com a pergunta em branco, pílulas, barra animada na cor; Escuro = cartão
  escuro; Diário não muda); lugar/#/@ no 1º estilo com texto em degradê (`GRAD_FIG`, DOM `.fig-grad` e canvas). **Mesmo PR,
  lista nova dele:** resposta da caixa vira FIGURINHA (`compartilharRespostaNoFlash` → cartão PNG transparente como `t.ft`
  estilo 3 = pronto, fundo em degradê; "Trocar o fundo" não apaga); ⋯ das Visualizações = `abrirOpcoes` (Enviar mensagem,
  Ver perfil, Ocultar); **barra do tempo por requestAnimationFrame** (`animarBarra`; o categoria.css desliga transições com
  "remover animações"); tempos: foto 5 s, com enquete/caixa/publicação/link 10 s, legenda longa +3 s, máx. 15 s, vídeo o
  tempo dele; **voltar/Esc/X no criador**: painel aberto fecha só o painel (`fecharPainel`), com conteúdo abre "Sair do
  flash?" (Salvar como rascunho / Descartar / Continuar editando; com essa folha aberta, voltar = continuar); **rascunhos**
  no aparelho (IndexedDB `hf-flash-<uid>`, até 10: `guardarRascunho/lerRascunhos/apagarRascunho/abrirRascunhos`, pílula
  "Rascunhos · N" no cartão vazio, reabre foto/posição/filtro/figurinhas/pincel/menções ocultas; publicar apaga o rascunho);
  **desfazer** (↶ `.flash-desfazer`, `marcar()` antes de cada mudança, até 40 passos; lixeira mostra "toque para desfazer").
  Testes `t-flash-figurinhas.mjs`, `t-flash-rascunho.mjs`.
- **Flash: responder no chat, voltar ao flash e fotos sem menu (02/11/2026, PR depois do #129, sem regra nova):**
  Responder uma resposta da caixa de perguntas (atividade do flash e `verRespostasCaixa`) = `responderNoChat(uid, cartao)`
  (rede.js): garante a conversa, guarda o cartão em `hf-cartao-pendente` e abre a GAVETA do chat (`chat-gaveta.js`) por cima,
  com o cartão `{tipo:"caixa", pergunta, resposta, cor, itemTipo f|d, itemId, autorId}` (`cartaoRespostaCaixa`) pronto; a
  pessoa escreve e envia lá (cartão + texto). mensagens.html: `cartaoCaixa` (faixa da cor + resposta + "Ver flash/publicação"),
  barra pendente "Respondendo: …", resumo "💬 Caixa de perguntas: …"; na gaveta, `?conversa=` abre sem passo no histórico
  (um voltar fecha e volta ao flash). **voltar.js:** `.hfc` virou `div.hfc` (a gaveta do chat também é `.hfc` e ficava
  como camada sempre aberta: 2 voltar para fechar). chat-gaveta tira o foco do iframe ao fechar. **Voltar ao flash:** ao
  sair da página com um flash aberto (`pagehide`, `_flashAtual`) ou por `irParaPerfil`, guarda `hf-flash-volta` {id, pagina};
  `voltarAoFlash()` (feed.js e usuarios.html; também no `pageshow` da memória do navegador) reabre o mesmo flash se a
  navegação é "voltar". Atalho **Salvar rascunho** no criador (`.flash-salvar-rasc`, aparece com algo feito). Bolinhas
  de cor com espaço para o anel. **`sem-menu-imagem.js`** (firebase.js, rede.js, categoria.js, mensagens.html): segurar
  foto/vídeo/canvas não abre "Copiar/Baixar/Compartilhar imagem" em nenhuma página (pedido dele; campos de texto normais).
  **Barra de flashes nacional:** `carregar()` lia os 400 MAIS ANTIGOS do país (24 h); agora só de quem você segue
  (`autorId in` 30 por consulta + criadoEm, índice existente autorId + criadoEm desc; sem ele, os 300 mais novos).
  Teste `t-flash-respostas.mjs`.
- **Flash: editor na figurinha, rascunho e voltar dos perfis (02/11/2026, PR depois do #130, sem regra nova):** prints
  dele (Instagram). Enquete e caixa de perguntas editadas NA PRÓPRIA FIGURINHA (`editorVivo(tipo, t)` em stories.js,
  `.flash-fig-viva`): cartão no meio da parte que o teclado deixa à vista, pergunta escrita na faixa colorida (`.fv-perg`),
  opções nas pílulas e a tracejada "Adicionar outra opção..." vira opção ao digitar (`.fv-nova`; Backspace na vazia tira a
  partir da 3ª), botão colorido em cima troca a cor a cada toque (`.fv-cor`, ordem de `CORES_FIG`), pílulas embaixo:
  Anônima e "Termina em 24 h ▾" (1/6/12/24 h). `seletorCor`/`previaFig` saíram. Atalho de rascunho pergunta antes
  ("Quer salvar como rascunho?": Salvar e continuar / Salvar e sair / Cancelar); "Rascunhos · N" acompanha quando apaga
  (`abrirRascunhos(aoAbrir, aoMudar)`). **Voltar ao flash depois de abrir um perfil:** `irParaPerfil` não fecha mais o
  visor antes de trocar de página (o passo do histórico era desfeito junto); vindo de uma lista (Mencionados,
  Visualizações) espera o passo dela sair antes de navegar; `window.__hfNavegando` (rede.js `abrirPerfil`) faz o
  voltar.js não desfazer passo durante a troca; usuarios.html: perfil aberto por `?perfil=` vindo de outra página do site
  fica sem passo próprio (`data-sem-voltar`), então UM voltar volta ao flash; na página de perfis, fechar o perfil reabre o
  mesmo flash (`vaiReabrir`). @ da legenda e lista Mencionados passam pelo visor (`comMencoes(alvo, texto, abrir)`,
  `pessoasEmPilha` `opc.abrirPerfil`, `perfilDoFlash`). **Bug achado:** o flash aberto de dentro de uma folha (foto de
  outra pessoa no perfil) abria POR BAIXO dela; folhas agora sobem de 2 em 2 (`5000 + pilha.length * 2`) e o visor fica
  em cima da folha aberta. Teste `t-flash-editor-vivo.mjs` (22). `t-caixa` (linha 81), `t-diario-compacto` (104) e
  `t-social2` (102) já falhavam antes, iguais.
- **Flash: topo, caixa em foco, câmera direto e voltar mais rápido (02/11/2026, PR depois do #132, sem regra nova):**
  prints dele. Topo do visor: foto e nome abrem o perfil (`.story-vai-perfil` → `irParaPerfil`), texto do topo em
  `.story-quem-tx` (min-width 0: o "Também em 1 negócio" passava por baixo do avião). **Caixa de perguntas em foco:**
  tocar no campo leva o `.story-cx` para `.story-cx-foco` (fixo, do tamanho do `visualViewport`, cartão no meio acima do
  teclado, `focarCaixa`/`soltarCaixa`/`medirFoco`); topo/rodapé somem (`.cx-foco`); tocar fora devolve. **Criador:** com
  "Abrir a câmera direto", o cartão fica escuro com "Abrindo a câmera…" (`.abrindo-cam`, `hf-cam-ok` no aparelho) em vez de
  mostrar por 1 s a tela Câmera/Galeria. **Voltar de um @/link do flash:** feed.html/usuarios.html têm um script no `<head>`
  que, se `hf-flash-volta` bate e a navegação é "voltar", põe `html.hf-volta-flash` (tela preta, z 4890) até o visor
  abrir (`tirarCapa` em stories.js, 7 s no máximo); feed.js chama `voltarAoFlash()` logo depois do `iniciarRede`
  (antes esperava o Diário carregar). Teste `t-flash-topo-volta.mjs` (11).
- **Flash: Teste (quiz), nome fixo e configurações (02/11/2026, PR depois do #133, MUDA 1 REGRA — não publicada; 16
  partes, 741 testes):** figurinha **Teste** (como o "Teste" do Instagram) = enquete com `enquete.certa` (índice da opção,
  sem `fimEm`; regra `enqueteOk`: `certa` int < opções; x/y agora num regex só para caber no limite de 1.000). Criador:
  pílula "Teste" (verde), `editorVivo("teste")` com letras A–D (tocar marca a certa, `.fv-letra`), uma enquete OU um teste
  por flash; prévia `.fe-teste`. Visor (`blocoEnquete` em rede.js, `teste`): letras, a certa só aparece depois de
  responder (verde ✓, a errada vermelha ✗), % na hora, "Você acertou!"/"a certa era a C", animação `acertou`/`errou`; o
  autor vê "N respostas · X% acertaram"; sem notificação de resultado (`registrarEnquete` pula). Sem as regras:
  `semCamposNovos` tira `certa` e grava como enquete de 24 h (avisa). Topo do visor: linhas extras em `.story-quem-sub`
  (absolutas) — o nome fica na altura da foto. **Configurações do Flash:** cartão "Criar flash" (`flashConfig.modoInicial`
  foto|texto, `perguntarRascunho`, Rascunhos N + "Apagar todos") e textos de Respostas/Atividade atualizados. Teste
  `t-flash-quiz.mjs` (14). Pergunta aberta: o que falha no teclado do app instalado (PWA).
- **Flash: Contagem regressiva + Público do flash (02/11/2026, PR depois do #134, MUDA REGRAS — não publicadas; 16 partes,
  758 testes):** pedido dele "completo e profissional". **Contagem** `stories.contagem {titulo ≤40, fim (5 min a 1 ano),
  cor?, x, y}`: `cartaoContagem(c)` (module-level em stories.js: faixa com o título, "CONTAGEM REGRESSIVA", casas dias/h/min/s
  andando a cada 1 s, "Termina seg. 9 de nov., 14:50", "Terminou! 🎉"), pílula "Contagem" nas figurinhas, `editarContagem(t)`
  (nome na faixa, Dia/Hora com o calendário e relógio do campos.js, atalhos Em 1 hora/Hoje 20h/Amanhã 20h/Em 7 dias, cor),
  `t.ct` no criador (não vai desenhada, não gira). Visor: `.story-enq.story-ct` (encaixar), quem vê toca "Lembrar-me" →
  `contagem_lembretes/{flash}_{uid}` {flashId, autorId, uid, titulo, fim, criadoEm} (regra: confere título/fim/autor no
  flash com get; lê a pessoa e o autor; apaga a pessoa); o autor vê "N pessoas pediram lembrete" (count + lista). Aviso no
  sino: `lerReacoesFlash` (flash-avisos.js) junta os lembretes que acabaram (até 7 dias) como tipo `flash` com `contagem`
  (`textoFlash` → "· a contagem “X” terminou ⏰"). Conta apagada: conta.js e limpar-contas apagam os lembretes.
  **Público do flash** `stories.alvo` (mesmo formato de `diario.publico`): botão `.flash-alvo` (ícone alvo) na barra de cima
  do criador abre `escolherPublico` (publico-tela.js, `ajuda.sub` "Quem vê este flash"; `ajudaPublico` exportado do rede.js),
  dica embaixo mostra o público, rascunho guarda. Quem vê: `podeVer` → `noPublico` (`combinaPublico` com `leitorAgora()`:
  dados da conta + lugar escolhido + posição). Regras: `flashNovos2Ok` dentro de `extrasFlashOk` (contagem: chaves, título,
  fim; alvo: só as chaves) — para caber no limite de 1.000, x/y da enquete e da caixa viraram um regex só e saíram
  conferências repetidas (tamanho das opções, tipo da pergunta). Sem as regras: `semCamposNovos` tira contagem/alvo e avisa.
  Teste `t-flash-contagem.mjs` (16); `t-flash-cfg` atualizado ("Criar flash").
- **Deslizar para o Flash, avisos e regiões (02/11/2026, PR depois do #134, sem regra nova):** `deslizar-flash.js` (sem deps):
  deslizar o dedo para a direita abre o criador do Flash (indicador "Novo flash" com anel que enche; abre ao passar de
  ~110 px). Só no toque, com a conta entrada, começando a 28 px da borda (a borda é do "voltar" do celular) e até 70% da
  tela, ignorando campos/vídeo/canvas, listas que rolam para o lado (`overflow-x` auto/scroll), `[data-sem-deslizar]`,
  qualquer janela aberta (`CAMADAS`) e conversa aberta (`body.chat-aberto`). Ligado pelo `montarBarra` (barra-rede.js: Diário,
  Explorar, Mural, Mensagens, Perfil, Notificações), mensagens.html e inicio.js. Abre na hora com `window.__hfAbrirFlash`
  (feed.js e usuarios.html); nas outras vai para `feed.html?novoFlash=1`. **Avisos (toasts)** iguais em todas as páginas
  (`.toast`, `.vt-toast`, `.cm-toast`, `.ad-toast`, mensagens/social): `width: max-content`, até 440 px, centralizados,
  `text-wrap: balance`, entrada suave; número fica junto da palavra seguinte (`(R\$|\d)\s+` → espaço fixo); no Flash
  ficam embaixo, acima do rodapé (`bottom: 92px`). Contagem: dia e hora com `minmax(0, …)` (cortava a hora). Público →
  Estados: atalhos das 5 regiões (`REGIOES`, toque põe/tira, acesa quando completa). Teste `t-deslizar-flash.mjs`.
- **Figurinhas do Flash no negócio e no repost (03/11/2026, PR depois do #148, sem regra nova):** relato dele: as figurinhas
  só funcionavam no flash de quem criou. Causas: o perfil do negócio usava um visor leve à parte (`abrirVisorNegocio` em
  flash-negocio.js: só a foto e o link) e o repost só levava a foto do original. Agora: `abrirFlashesDoNegocio(n, {comecarEm,
  aoFechar, lista})` em stories.js abre o visor COMPLETO com `negocio` {id, nome, foto, tipo} (topo com o negócio, `.story-por`
  "por Fulano", foto/nome levam ao perfil do negócio); `window.__hfVisorNegocio` = ela onde o stories.js está carregado
  (Diário, perfis); nas vitrines o anel (`anelNegocio`) vai para `feed.html?flash=ID&negocio=UID_tipo` (feed.js lê o negócio
  e, vindo de outra página do site, fechar faz `history.back()`); o visor leve ficou só de reserva. **Repost:** o visor lê o
  original 1× (`s._orig`, como o postDe) e `figurinhasDe(s)` junta as figurinhas que o repost não tem (enquete/teste, caixa,
  contagem, link, toques de lugar/#/@) com o id do ORIGINAL (voto, resposta e lembrete contam lá; a contagem usa o `meu` do
  original); "Ver votos"/atividade só nas do próprio flash. Criador do repost: foto do original parada (`fotoFixa`) e aviso de
  quais figurinhas vão junto. Teste `t-flash-figurinhas-negocio.mjs` (17); `t-flash-neg` atualizado (visor completo e texto
  "Também em 2 negócios", que já falhava antes).
- **Arrastar figurinhas do Flash (03/11/2026, PR depois do #154, sem regra nova):** prints dele ("mal consigo mover").
  Causa: cada movimento chamava `pintarTexto`, que remontava a figurinha (enquete/caixa/contagem) embaixo do dedo; a enquete
  podia ir para fora do cartão (só o centro era limitado) e ficar pela metade; ouvintes no `window` em fase de bolha
  (um `stopPropagation` de pointerup deixava a figurinha "presa"). Agora (stories.js): `moverFig` (só left/top/transform) e
  `ajustarTam` (só tamanho) num quadro por vez (`requestAnimationFrame`), `limitar` (enquete/teste/caixa/contagem inteiras e
  entre as faixas, igual ao `encaixar` do visor; as outras com o meio no cartão), `afastarDosBotoes` (soltou embaixo da
  coluna da direita ou da barra de cima = vai para o lado), guias vertical e horizontal com vibração, lixeira pelo dedo
  (`.no-lixo` encolhe a figurinha com `scale`), `.segurando`, área de toque 14 px maior (`.flash-txt::after`), ouvintes em
  captura e `zerarGesto` no 1º dedo de um toque novo (`isPrimary`). Enquete/caixa/contagem continuam só arrastando (tamanho
  fixo no visor; mudar exigiria campo novo nas regras). firebase.js: "complete sua cidade" abria para quem tem cidade
  (a leitura da conta vinha com a gravação do e-mail pendente, só com esses campos): agora relê do servidor
  (`getDocFromServer`) quando `fromCache`/`hasPendingWrites`. Teste `t-flash-arrastar.mjs` (15). `t-flash-contagem` (linha 60),
  `t-flash-mencoes` (73) e `t-flash-limite-desfazer` ("Você respondeu") falham igual sem a mudança.
- **Flash: 2ª leva dos prints de 03/11 + varredura geral (PR depois do #155, sem regra nova):** (1) zoom da página travado
  com o criador aberto (`travarZoom` em stories.js: viewport `maximum-scale=1, user-scalable=no` no documento E na página de
  cima da rede.html; `.flash-criar { touch-action: pan-x pan-y }`), volta ao fechar; (2) toque parado numa figurinha engole o
  `click` seguinte (o painel abria embaixo do dedo e o mesmo toque escolhia um negócio: o link "trocava sozinho"); painel do
  link: "Fechar" só fecha, `.lk-atual` com "No flash agora" + "Tirar o link" (desfazível), dica "o seu ou o de outra pessoa";
  (3) feed.js abre `?flash=`/`?repostar=`/`?novoFlash=1` logo depois do `iniciarRede` (antes esperava o Diário) e o feed.html
  cobre de preto (`hf-volta-flash`) até o criador/visor abrir; (4) repost mostra no criador as figurinhas interativas do
  original (`doOriginal`, `pintarOriginal`, `.flash-orig` sem toque); menção OCULTA com as regras do ar não fica em `mencoes`
  (`semCamposNovos`) → repostar explica que precisa das regras novas; (5) visor: `empilhar`/`separar` (módulo + visor) tira
  enquete/caixa/contagem/link de cima uma da outra (ResizeObserver refaz quando a enquete cresce); criador faz o mesmo nas
  prévias do original. **Conta incompleta ao entrar (bug de verdade):** o `anotarEmail` gravava (merge) sem a conta na cópia
  do aparelho e as leituras de logo depois (firebase.js e rede.js, até `getDocFromServer`) vinham só com 3 campos: a janela
  "complete sua cidade" abria para quem tem cidade, a cidade não convertia ("Sua cidade" sumia do Local, público por estado
  falhava) e a conferência de conta desativada olhava um doc incompleto. Agora o `anotarEmail` lê a conta antes de gravar e a
  conferência lê do servidor (espera a gravação se ainda vier incompleta); local-conta não pergunta se a lista de cidades não
  baixou (`cidadesDe`). Diário: Publicar espera a foto terminar de comprimir (`preparandoFoto`, prazo 60 s; antes saía o texto
  sem a foto). Testes atualizados (estavam velhos): t-caixa e t-diario-compacto (Responder abre o Mensagens com cartão + texto
  em 2 mensagens; respostas do flash na Atividade `.vv-resp`), t-publico-reels e t-auditoria-diario (máx. 3 por autor),
  t-social2 (botão de letra), t-tipos-pub (aviso usa espaço fixo `\u00a0` entre número e palavra), t-flash-figurinhas-negocio
  e t-caixa (responder a caixa tocando e digitando: `fill` direto foca sem o toque e a caixa muda de lugar), t-flash-respostas
  (seed.mjs cria mensagem no futuro; espera até 10 s). Teste novo `t-flash-correcoes3.mjs` (21). Varredura: 51 testes, 937
  verificações; só `t-email-confirmado` falha no "apagar conta" (precisa de `FUNCOES=1`) e `t-enquete-escala` precisa de
  `FS_PORTA=8086` (medidor).
- **Deslizar da rede + Diário/Flash rápidos + criar (04/11/2026, PR depois do #156, sem regra nova):** o Perfil NÃO
  deslizava: `deslizar-flash.js` contava qualquer `[aria-modal='true']` como janela aberta e as folhas do usuarios.html
  ficam no HTML com aria-modal mesmo fechadas → `camadaAberta()` (ignora folha fechada/invisível). rede-app.js: durante o
  deslize a barra de baixo fica parada (`copiaDaBarra`: cópia com o estilo calculado por cima dos quadros, a de dentro
  some; o item acende na metade, `acenderNaCopia`), sombra na aba que entra (`.hf-quadro.entra`) e a animação termina na
  velocidade do dedo (`terminar(vai, v)`, 140–320 ms). Diário: não espera mais a posição (`prepararLeitor` síncrono;
  `esperarPosicaoSePrecisa` só com público "perto"), Flash começa junto com a lista de quem segue, cópia da última lista
  (`hf-diario-ultimos-<uid>`, 8 ids lidos do cache do Firebase) aparece na hora e a do servidor entra por trás (se a
  pessoa já rolou, mantém e põe o resto embaixo), voltar do Explorar não recarrega (`feedAtual`, 4 min; `carregarFeed({forcar})`).
  Fileira do Flash na hora (`hf-flash-barra-<uid>`, ids e horários; anel `_leve` espera a leitura ao tocar, `.carregando`).
  Botão do topo do Diário: lápis com brilho num quadradinho em degradê (`i-criar`, `.tc-ic`), não o "+" das outras redes.
  Nova publicação: trocar o tipo NÃO abre a galeria nem o teclado (`mudarTipo(t, {abrir:false})`); Foto/Vídeo sem arquivo
  mostram o quadro `#pubEscolher`. Testes `t-deslizar-rede.mjs`, `t-diario-rapido.mjs`.
- **Flash como o Instagram (04/11/2026, mesmo PR):** tocar num anel guardado (`_leve`, só id) abre o visor NA HORA
  (antes esperava a fileira inteira com todas as fotos); `carregarFlash(s)` lê só aquele `stories/{id}` quando vai
  aparecer (rodinha `.story-lendo`; sumiu/venceu = pula), `adiantar` lê o próximo (desta pessoa ou o 1º não visto da
  próxima) e decodifica a foto por trás (`prepararFoto`); encostar o dedo no anel (`pointerdown`) já começa a baixar.
  **Campo da foto do flash é `midia` (+ `tipo` video), não `mediaUrl`** — a face do cubo do PR #158 usava `mediaUrl` e
  aparecia vazia (o teste também usava o nome errado). Medido (fotos reais, 4G): fileira 1 s, visor 0,16 s, 1ª foto 3,8 s,
  próximo flash 0,02 s. Teste `t-flash-rapido.mjs`.
- **Flash nos negócios organizado (04/11/2026, PR depois do #161, sem regra nova):** prints dele. (1) **Anel do negócio
  sem recarregar:** `flash-negocio.js` guardava a lista de cada negócio para sempre na página (na rede o Perfil fica aberto):
  agora 60 s (`VALIDADE`), `ligados` (fotos com anel) e `avisarFlashNegocio(ids)` (stories.js chama ao publicar e ao apagar)
  pinta de novo na hora e avisa as outras páginas/quadros por `localStorage` `hf-flash-negocio-mudou` (evento storage, 1,2 s);
  ao voltar a aparecer (`visibilitychange`/`hf:gaveta`) confere o que venceu. Sem flash no ar, o anel sai e o toque na foto
  volta a abrir o perfil do negócio (`alvo._fnLista`). (2) **Botão da vitrine no flash do negócio** (`.story-vitrine`: Ver
  serviços/cardápio/produtos/imóveis, Ver perfil e agendar): `abrirFlashesDoNegocio(n, {aoVitrine})` → no perfil
  (usuarios-app.js) fecha o flash e abre `abrirPerfilNegocio` ali; vindo da vitrine (feed.js `daVitrine`) só fecha (volta);
  sem `aoVitrine` vai para `linkNegocio`. (3) "Também em N negócios": o `font: inherit` deixava 16 px e cortava; agora 12 px;
  no flash visto pelo negócio só o dono vê, com "Também em mais N lugares". `.story-por` menor. (4) Figurinhas de @/lugar/#/
  hora saem INTEIRAS na foto (o canvas mede a letra mais larga que o DOM e a ponta ficava cortada): `desenharCamada` prende o
  centro dentro e o `limitar` do criador faz igual. `vitrine.js?tipo=X&v=60` à mão. Teste `t-flash-negocio-anel.mjs` (11).
- **Flash: menções e negócios em lote, ocultos, limites e público (11/11/2026, PR depois do #191, MUDA REGRA — não
  publicada; 20 partes, 995 testes; sem campo novo):** prints dele. **Menções:** "Mencionar pessoas" marca várias de uma vez
  (`escolherMencao`: caixinhas, olho cortado por pessoa = oculta, rodapé "Mencionar N pessoas · N de 10"); elas vão para a
  lista "Mencionados" (`listaM`, sem @ na foto); o @ só aparece na tela quando é escrito pelo teclado e sai **sublinhado**
  (`sublinharArrobas` no canvas do Aa e do texto de fundo — que agora também vira área tocável —, `.fe-arroba-u` no criador).
  Lista "Menções": Na tela (figurinha) | Na lista | Oculta (`mudarModo`; figurinhas antigas soLista/oculta viram lista/oculta;
  `arrumarMencoes` deixa cada pessoa num lugar só; desfazer/rascunho guardam `avisos`, `listaM` e `negLista`). **Negócios:**
  até 10 por flash (`abrirLinks` "Links de negócios" com Na tela | Na lista | Oculto, `escolherNegocios` em lote; pílula
  "Negócios"); gravados DENTRO de `stories.toques` (`n|uid_tipo|t|nome|x|y|k|0`, `n|uid_tipo|l|nome|0|0|0|0`, `…|o|…`; regra
  `toquesOk` aceita até 18 itens num regex só — um campo `links` novo estourava o limite de 1.000 do "flash com TUDO junto");
  o 1º na tela continua em `link` (versões antigas). Visor: `linksDoFlash`, várias `.story-link`, chip `.story-negs` "N
  negócios" → `abrirNegociosDoFlash` (nome/foto de agora; o que não existe some). Dono do negócio de outra pessoa recebe o
  cartão `acao: "negocio"` (`avisarDonosNegocios`, 1 por dono, só se `podeMarcar`). **Ocultos para quem criou:**
  `pessoasEmPilha(..., { ocultos })` (rede.js) põe olho cortado + "Oculta · só você vê"; negócios ocultos idem.
  **Anti-spam** (`passaDoLimite`, `limparSpam`): até 5 hashtags (figurinhas + textos + legenda), 10 textos Aa, 12 emojis,
  1 localização, 2 horários/datas, 30 figurinhas; 5 letras iguais seguidas no máximo; Aa até 6 linhas, texto 10, legenda 1;
  publicar recusa > 10 menções / > 5 hashtags. **Público:** `escolherPublico(..., { flash: true })` sem números de alcance
  (decidido por ele: "não é para impulsionar"), sem "só quem ainda não segue", resumo do que vale e onde; Configurações do
  Flash → "Público padrão" (`flashConfig.alvo`, o criador começa com ele); público "perto" espera a posição de quem vê
  (`posicaoDoLeitor`, 1,5 s). Teste `t-flash-lote.mjs` (35); `t-flash-mencoes`, `t-flash-gestos`, `t-flash3`,
  `t-flash-correcoes3` atualizados (seleção em lote; pílula "Negócios").
- **Flash privado + votos só do autor (13/11/2026, mesmo PR #205, MUDA REGRAS — não publicadas; 21 partes, 1074 testes;
  5 índices novos, agora 32):** decidido por ele. `stories.restrito` (= Amigos próximos ou com `ocultoPara`); Amigos próximos
  leva só `lista` (sem os ocultados, sem `ocultoPara`), para todos não leva `lista`. Regra de `stories` separada: **get**
  confere lista/ocultoPara; **list** só com `restrito == false` ou `lista array-contains eu` (ATENÇÃO: numa consulta, campo
  não filtrado vale o padrão do `.get(campo, padrão)` — por isso a conferência de ocultoPara não pode ficar no list; o emulador
  devolvia o flash ocultado). "Para todos menos os ocultados" ganha `stories_restritos/{id}` {autorId, criadoEm, negocios?,
  perfil?} (sem foto/texto) e a fileira abre cada um (`flash-privado.js` sem deps: `lerFlashesVisiveis(fb, uid, {autores |
  negocio})` tenta a consulta antiga e, recusada, marca `hf-flash-privado` e usa públicos + amigos (1 consulta/60 s) +
  restritos; `privacidadeDoFlash(d)` monta o doc e o índice). Usado na fileira (`carregar`), `flashesNoArDe` e flash-negocio
  `noAr`. `apagarFlashDoc` apaga o índice junto; conta.js/limpeza-conta apagam `stories_restritos`. Flash antigo sem o campo:
  o autor completa (`completarPrivacidade`, regra deixa só o valor certo). Votos: `enquete_votos.autorId` (opcional, conferido;
  `gravarVoto` cai sem ele com as regras de antes), leitura só de quem votou/autor/moderação; `votosDaEnquete` (rede.js) lista
  com `autorId == eu`. Votos de antes, sem autorId, só quem votou vê. Teste `t-flash-privado.mjs` (7).
- **Achados dos prints de 12/11 (13/11/2026, PR depois do #207, sem regra nova):** Mensagens: "+" (`.fab-nova`) no mesmo
  quadrado do Diário/Comunidade (`.tc-ic` + `#i-mais-novo`; nas Chamadas continua o telefone), lista com espaço no fim
  (`.sidebar > .conv-list` 150 px), conversa sem `ultimaMensagem` some da lista (menos a aberta e solicitação). Perfil: no seu
  perfil o @ fica só no topo (`preencherCabecalho` pula o @ quando `h === meuCab`). Explorar › Em alta: `contarAssuntos` só
  com 2+ publicações (a seção some se não houver). `automotivo.svg` sem a estrela solta. Diário: só o "Seu flash" (sem flash e
  ninguém que você segue com flash) = fileira baixinha `.stories.so-meu` ("Criar um flash" + "Ninguém que você segue tem flash
  agora"). Comunidade: `lerPorLocal` devolve `erro` (nenhuma leitura funcionou) e `foraDoAr` (vencidos/reservados); o Mural
  mostra "Não deu para carregar" + Tentar de novo ou explica que os anúncios passaram de 60 dias/estão reservados.
  Testes: `t-comunidade-inicio` precisa de `saida/fotos-previa.json` (fotos lisas servem); se um teste falhar com
  permission-denied estranho, `node trocar-regras.mjs main` (algum teste deixou outras regras no emulador).
- **Envio em segundo plano, capa dos vídeos e vários flashes (16/12/2026, PR depois do #285, sem regra nova):** prints dele.
  `envio-fundo.js` (sem deps, `enviarEmSegundoPlano(trabalho, {titulo, miniatura, numero, sucesso, aoTerminar})`): Publicar
  com foto/vídeo no Diário e Compartilhar no Flash FECHAM na hora e a barrinha `.hf-envio` (fixa no alto, z 3990) mostra o %;
  erro = "Tentar de novo" (continua de onde parou: `feito` no Diário, `t.feito/_url/_link` no Flash) e "Descartar";
  `beforeunload` pergunta. rede.js: `publicarDiario(ctx, feito, andar)` (o corpo do antigo Publicar; texto puro continua na
  hora), mesmo doc no tentar de novo (`feito.id`); `minhasRecentes()` (30 min) entra no topo do Diário em QUALQUER filtro
  (antes, no "Seguindo", a própria publicação não aparecia); terminou rolando = a publicação entra no topo sem recarregar
  (`ganchos.aoPublicar`, `.post-card[data-id]`). **Capa dos vídeos sem regra nova:** vai no fim do link, como as partes:
  `#capa=<link do JPEG>` (`comCapa`/`capaDe`/`capaValida` em video-arquivo.js; só Storage do site, `window.__hfCapaTeste`
  nos testes); Diário: botão "Capa" na prévia (`capa-video.js` `escolherCapa`: faixa de quadros, `.vc-fundo` no voltar.js);
  Flash: capa de cada parte = quadro do começo dela. `capas-videos.js` (firebase.js, todas as páginas) põe a capa em todo
  `<video>` (poster); vídeos antigos sem capa: quadro tirado no aparelho perto da tela (`miniaturaVideo`, CORS do bucket,
  sessionStorage), nunca o ▶ cinza do celular; vídeo autoplay sem capa não tira quadro. **Flash vários de uma vez:** galeria
  com `multiple` → até `MAX_LOTE` 10 fotos, cada uma um flash com a própria edição (`lote`, `estadoAtual`/`irPara`, fileira
  `.flash-lote` embaixo do cartão, "+" e "×"); vídeo: partes de 15 s · 30 s · 1 min ou Personalizar (`abrirCorte`: começa/
  termina/cada parte 5–60 s; `partesDoVideo(dur, parte, max, corte)`, até `MAX_PARTES_FLASH` 20), legenda por parte, prévia
  toca só a parte; o cartão encolhe com a fileira (`--fl-lote`). Publicar: `prepararAtual()` (antigo corpo da foto) monta cada
  flash e `enviarFlashes` sobe (vídeo 1 vez) e grava. Diário: escolher várias fotos de uma vez (entram até 4, avisa).
  Própria publicação: botão "Republicações" (não dá para republicar a própria). Testes `t-envio-fundo.mjs` (29),
  `t-video-partes` atualizado; testes do Flash esperam `.hf-envio.ok` depois de fechar o criador.
- **"Como chegar" nas Vitrines/Explorar e começo nativo do Flash e do Publicar (23/12/2026, PR depois do #364, sem regra nem função nova; APK novo + site):**
  `como-chegar.js` `comoChegar(link, {lat, lng} | {endereco, geo, perto})` liga o percurso.js no perfil do negócio, na página de lugar do Explorar, no Flash e
  no Help; endereço sem ponto é procurado e só vale a até 3 km do `geo` (60 km da cidade); não achou = pergunta se abre o Google Maps. Página nova que usar:
  liberar rotas e mapa na CSP (`t-como-chegar.mjs csp`). `.pcr-tela` z 9050 (o perfil do negócio é 9000); tela da ligação 9600 e pílula 9610 (ficavam atrás do
  perfil). **Começo nativo:** `criar-nativo.js` + `CriarPlugin.java`/`Criar.java`: "+" (`novaPublicacao`), "Seu flash" (`novoFlash`), atalhos e gesto abrem a
  GaleriaActivity/CameraActivity com a barra Publicação · Flash · Texto · Enquete (extra `criar`; no Flash, "Aa Só texto" e "Rascunhos"); limites em
  `Criar.porQueNao` (4 fotos / 10 fotos / vídeo sozinho); os arquivos vêm pelo `Recebido` (`copiarNossos`). Sem permissão ou app antigo = caminho do site.
  Publicação não terminada = o "+" vai direto ao formulário. Câmera com temporizador 3/10 s; no Flash fotografa em 9:16. **O editor do Flash (figurinhas, texto,
  filtros) e o formulário de publicar continuam os do site, de propósito:** refazer em Java daria dois modelos. Com o app, a câmera de dentro do criador também
  é a nativa (os filtros entram depois da foto). Testes `t-como-chegar`, `t-criar-nativo`, `CriarTest.java` e, num Android, `CriarNoAparelhoTest.java`.
  **Editor do Flash no app, estilo novo (26/12/2026, pedido dele: "deixe o flash nativo também"; PR depois do #400; sem regra nem função nova; APK novo). SUBSTITUI o "o editor do Flash fica na página de propósito" das notas acima:** o app desenha o cartão, as figurinhas,
  o texto, o pincel, os filtros e cuida dos dedos e do teclado (`EditorFlash.java` tela, `EditorPalco.java` cartão e gestos, `EditorContas.java` contas testadas, `FlashPlugin.java`); a página (stories.js) continua com as regras, os painéis e a imagem final, e manda cada figurinha já desenhada (`recorteDaFig`: o
  MESMO desenho da foto publicada; enquete, perguntas e contagem vão pelo retrato.js). `flash-nativo.js` liga os dois: página → app `receber({m})`, app → página `top.__hfFlashDoApp({acao})`; painel aberto = página transparente por cima do editor parado (`vidro`). App antigo ou erro ao abrir = o editor da página, como antes.
  **Mudou letra, cor, filtro ou limite de figurinha no stories.js: conferir `EditorFlash.letra`, `Filtro.java` e `EditorContas.limitar`** (se a quantidade ou o nome dos filtros não bater, o app recusa e fica a página). Vídeo toca na página, por um buraco no editor. No navegador e no app: os 4 botões do alto viraram a pílula "Quem vê"
  (Todos, Amigos próximos, Público, Publicar em, Configurações), Figurinhas/Fotos em folha de baixo com ícones neutros, Compartilhar branco. Testes `t-flash-nativo.mjs` (foto | texto | painel | falha | lote | video com STORAGE=1; uma por vez) e `FlashNoAparelhoTest` (compilar com `-PnoAparelho`). Não testado num celular.
  Bug achado: desde 16/12 os filtros do criador no navegador estavam vazios (duas funções `pintarTira` no mesmo lugar: a de baixo valia; a dos filtros agora é `pintarFiltros`).
  **Baralho piscando, perfil por cima dos comentários, sugestões e câmera do Flash (26/12/2026, vídeo e prints dele; PR depois do #401; sem regra nem função nova; APK novo):** (1) **Pisca:** no app cada foto abria até 4x maior que o necessário e uma publicação com 4 fotos
  estourava a memória comum (48 MB): uma expulsava a outra e o cartão se redesenhava sem parar. `MsgMidia.abrir` abre no tamanho pedido e o `MsgCartao` guarda as fotos dele enquanto está na tela. (2) O desenho do app não conhecia z-index, inclinação, recorte em polígono nem brilho (no baralho
  a carta de cima nunca mudava; na pizza só aparecia uma foto): retrato.js ganhou "q" (inclinado), "k" (forma), "z" (fim), "a" (carta que voa: `el._hfMonte`) e a ordem do z-index; o toque leva o ponto do dedo (`fx/fy`). **Modelo novo de publicação = conferir com `t-modelos-app.mjs`** (gera
  saida/modelos-app.json para `DiarioNoAparelhoTest#modelos`; fotos em `saida/modelos-fotos/*.jpg`). (3) **Perfil de outra pessoa abre POR CIMA** (`S.abrirPerfil` no rede-app.js, `window.__hfPerfilCima` no usuarios-app.js): usa o quadro do Perfil, já carregado; voltar cai nos comentários, na mesma rolagem, sem
  recarregar. Dentro do perfil, comentário → outra pessoa → voltar também volta (`outroPerfil`). Abrir alguém = SEMPRE `ganchos.abrirPerfil(uid)` ou link `usuarios.html?perfil=`. (4) Profissão, LinkedIn e redes ficam no aparelho (`hf-pf-extra-<uid>`) e saem junto com o nome. (5) Sugestões do Diário sem
  caixa, capa maior e "Ver todos" (`abrirSugestoes`). (6) Câmera do Flash sem a barra "Publicação · Flash · Texto · Enquete" nem "Só texto": uma fileira Texto · Foto · Vídeo e os rascunhos no alto. A câmera é o 1º passo; o editor novo vem depois da foto. Testes `t-perfil-cima`, `t-sugestoes-novo [claro]`.
  **Flash como nos stories, "+" do Seu flash e mensagem respondida (26/12/2026, print e vídeo dele; PR depois do #405; sem regra nem função nova; APK novo):** (1) O "+" do "Seu flash" abria o flash já publicado: o app só diz QUAL botão foi tocado. Pedaço de um
  botão que faz outra coisa = `data-ponto="folga em px"` (tela-nativa.js `apertar` acha pelo ponto do dedo). Conserta também no APK antigo. (2) **Tirou a foto, já cai no editor** (sem "Tirar outra / Avançar", só no Flash); a foto fica na tela desde a câmera até o editor do app estar com ela (`EsperaFlash.java`; antes aparecia o Diário por
  1,2 s e o editor vazio por 0,5 s). Quem tira: `EditorFlash` ao mostrar a foto, a página (`esperaPronta()` em criar-nativo.js: **caminho novo que não chega ao editor do app precisa chamar**), o voltar ou o prazo. Foto sem nada feito: o X e o voltar devolvem para a câmera (`outraFoto`). A câmera entra pela esquerda. (3) **Mensagem respondida fica EM CIMA do balão, neutra,
  com "Você respondeu a Bianca"** (`.linha-msg > .citacao`, `frasePessoa`; no app `MsgLinha`), sem azul e só com o primeiro nome: não voltar para dentro do balão. (4) **Chat de negócio** (4 prints): faixa do horário encostada no topo, uma linha da largura da tela (solta, tapava a mensagem); gavetas Atendimento e Perfil em linhas,
  sem caixas, etiquetas nem cores por tipo (`.pv-simples`). Desenho simples do retrato.js agora leva círculos e linhas dos ícones (o relógio do "Flash indisponível" saía pela metade no app). (5) **Respostas rápidas** numa página delas (Escrita e atalhos → Respostas rápidas): campo grande, tocar na resposta edita. (6) Contorno laranja do Android nos campos: agora na cor do site (sem-menu-imagem.js). Testes `t-respostas-rapidas.mjs`, `t-gavetas-negocio.mjs`, `t-flash-direto.mjs` (mais | volta | citacao) e `FlashNoAparelhoTest#espera`.
  **Flash e Vídeos no estilo da casa (27/12/2026, PR depois do #413; sem regra nem função nova; APK novo só pela câmera):** visor com menus sem explicação (apagar por último; de outra pessoa: Ver perfil · Compartilhar link · Silenciar ·
  Denunciar — a denúncia vai como "perfil" com "Flash ID" no trecho, as regras não têm o tipo flash), "Repostar", rodapé só com ícones; enquete/perguntas/contagem em cor lisa, faixa quase preta quando ninguém escolheu a cor. **Atividade** (antes Visualizações):
  fita pequena, UMA linha "5 visualizações · some em 18 h", filtros e abas em texto, respostas em linhas (tocar abre o menu). NÃO voltar os cartões de números nem as notas. Arquivo e Editar destaque sem textos. **Vídeos:** coluna só com ícone e número (curtir, comentar, republicar,
  enviar, salvar, ⋯; Compartilhar e Denunciar no ⋯), legenda em 1 linha com "mais", hashtags separadas, vídeo deitado aparece inteiro. **Vídeo do dono (14:38):** (1) câmera abria com os botões empilhados até ser medida (`arrumar` agora vale antes do 1º desenho);
  (2) a prévia ao segurar uma foto ficava até 4 s atrás da tela do app: janela que nasce transparente não conta como aberta → `.pp-previa` nas duas listas CAMADAS e nova conferência no fim da animação (tela-nativa.js). **Janela nova = pôr nas duas CAMADAS.** Teste `t-flash-videos.mjs [360] [claro]`
  (dados: `dados-flash.mjs`, apaga os flashes do emulador: não rodar junto com outro teste do Flash).
