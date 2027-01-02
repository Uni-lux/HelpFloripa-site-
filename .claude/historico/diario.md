# Histórico: Diário, Explorar, publicações, enquetes e comentários
<!-- Não ler inteiro: python3 .claude/skills/economia/economia.py buscar "palavra" --area diario -->

- **Diário (PR depois do #39):** estrelas com reserva se a soma no servidor falhar (índice), prévia de foto alta com
  "Ver inteira", toque duplo = 5 estrelas (`darRapido`), "quem deu estrelas" (dono toca no resumo), Salvos
  (`usuarios.salvos`, filtro "Salvos" no feed, botão na publicação do perfil), carrossel `carrosselFotos`/`fotosDoPost`
  (`diario.midias` 2–4, `midias[0]==mediaUrl`; sem Storage as fotos encolhem para caber no doc). "Se curtir": estrelas
  na própria publicação (regra sem `postAutorId != uid`; não conta em `estrelasDoAutor` nem nos avisos).
  **Resumo das estrelas** `diario_notas/{postId}` {total,soma,n1..n5}: muda na MESMA gravação da nota (regra
  `contaCerta` confere antes/depois; `resumoJunto` obriga a nota a mexer no resumo); sem resumo (posts antigos) conta com
  5 `getCountFromServer`; painel → Publicações → "Recalcular estrelas" (moderação) remonta tudo. Folha
  `abrirResumoEstrelas` (média, barras 5→1, sua nota, quem deu com filtro só p/ dono). Estrela grande do toque duplo
  aparece também com "remover animações" (antes sumia na hora). Conta apagada: `conta.js` e `limpar-contas.mjs`
  tiram a nota do resumo.
  **Diário/comentários (PR depois do #41):** filtro "Principais ▾" (Principais = recentes por engajamento:
  `buscarPrincipais` lê 120 posts + `lerResumosEstrelas` + comentários dos 40 melhores, nota decai com a idade;
  Quem eu sigo; Amigos = vínculos aceitos + seguidores mútuos). Salvos foi para o Perfil (abas Publicações | Salvos).
  Foto sem "ver inteira" (proporção da publicação, entre 4:5 e 1,91:1). Toque duplo = `contadorEstrelas` (1→5,
  tocar para parar; na 5ª as estrelas se fundem). Comentários (`montarComentarios`): fixado (`diario.comentarioFixo`;
  sem escolha = o 1º; "" = nenhum), ordem por engajamento (reações + 2×respostas), reações `curtidas_comentarios.reacao`,
  `diario.quemComenta` (todos/seguidores/mutuos/ninguem; regra `podeComentar`), barra Salvar/Enviar/Compartilhar
  (`acoesPublicacao`; Enviar = cartão `tipo: publicacao` no Mensagens), link `usuarios.html?post=ID`. Quem deu estrelas:
  rolagem infinita, 1º quem você segue, 2º `minhaRede()` (seguidos por quem você segue/seus seguidores).
  **Diário parte 2:** avisos de reação (`curtidas_comentarios.comentarioAutorId`) e de marcação (`diario.marcados`)
  em rede.js/painel-avisos.js/categoria.js/notificacoes.js; `diario.tags` (de `tagsDoTexto`, busca `feed.html?tag=` e
  "#x" no Explorar), `diario.marcados` (≤10), `diario.agendadoPara` (até 60 dias; feeds escondem; perfil mostra
  "Agendada" + "Publicar agora"), rascunhos em `rascunhos/{uid}/itens`, alcance `diario/{id}/vistas/{uid}` (origem;
  `marcarVista` 1 s na tela), `salvamentos/{post_uid}` (o autor conta), `curtidas.origem`; `estatisticas-post.js`;
  silenciar `usuarios.silenciados`; `stories.js` (stories/{id} 24 h, vistos/{uid}; vídeo só com Storage); vídeo curto
  ≤60 s, toca sem som quando aparece.
  **Regras de `midias`, "se curtir", `diario_notas`, comentários e Diário parte 2 NÃO publicadas** (10 partes em `_regras/`, 191 testes; depois de publicar, apertar "Recalcular estrelas" no painel); com as regras do ar
  publica só a primeira foto e avisa; estrela na própria publicação avisa que falta publicar.
- **Diário parte 3 (PR depois do #43, sem regra nova):** toque duplo = estrelas SURGINDO espalhadas pela foto e
  crescendo (`contadorEstrelas`, `.est-voa` com SVG dourado em `data:`; 5 lugares em `LUGARES_ESTRELAS`), pílula
  "★★★ 3 · toque para parar". Barra da publicação estilo Instagram (`barraInteracao`): linha 1 = estrelas + comentar,
  enviar, compartilhar e salvar (à direita); linha 2 = média/notas e "Ver os N comentários". Os botões saíram da folha
  de comentários (`acoesPublicacao` foi apagada). Filtros: só **Principais** e **Amigos** ("Quem eu sigo" guardado vira
  Principais). Principais = 120 recentes + recentes de quem segue; nota = engajamento × (1 + `afinidade`) × 1,8 se
  segue × 0,35 se já vista ÷ idade^(1,35 ou 1,1 se segue), ±10% de mistura, `espalharAutores`. `gosto.js`: gosto no
  aparelho (`hf-gosto`, autores e hashtags, meia-vida 14 dias) por estrelas, comentar, salvar, enviar, compartilhar,
  abrir e 4 s olhando; `sincronizarGosto` lê `curtidas.uid` 1×/dia. **Stories viraram Flash ⚡** (coleção continua
  `stories`): anel segmentado por flash (`fundoAnel`), criador em tela cheia (Foto/vídeo com legenda ou Texto com
  8 fundos e 4 letras, desenhado em canvas 1080×1920 e salvo como foto), visor com selo "⚡ Flash", som, deslizar entre
  pessoas, segurar esconde tudo, "Visto por N" com rostos, responder e reações (vão como texto pela `mandarMensagem`
  do rede.js), anel na foto do perfil (`anelNoPerfil`). Visor e criador ficam em z-index 4900 (folhas por cima).
- **Diário parte 4 (PR depois do #44, sem regra nova):** barra da publicação em 2 faixas: estrelas + média em cima
  (`.int-topo`), embaixo 4 ações iguais com ícone e nome (`.acoes-post`: Comentar/N comentários, Enviar,
  Compartilhar, Salvar/Salvo). Editor de imagem (`editor-imagem.js`) estilo Instagram: tela preta, "Concluir" no topo
  (`.hfe-btn.pri`, `op.botao` troca o texto), moldura fina, grade dos terços e margem tracejada só ao mexer, linhas
  rosa que encaixam no meio, faixas "Nome e hora"/"Responder" quando é em pé, toque duplo volta ao início. Flash:
  criador com cartão 9:16 de bordas arredondadas; a foto é ajustada no próprio cartão (arrastar/pinça, guias e faixas
  de segurança), "Aa" escreve por cima (cor, letra, destaque, tamanho; arrastar até a lixeira apaga), Câmera/Galeria;
  `desenharFoto` grava o cartão em 1080×1920. Nome: ficou **Flash** (o dono perguntou "Registro"; recomendado Flash).
  Explorar: busca no topo, atalhos, "Em alta agora" (hashtags das 120 recentes), "Destaques para você" (mosaico, 1ª
  grande, `usuarios.html?post=`), "Sugestões para você" (cartões com Seguir) e "Ativos recentemente" (8).
- **Diário parte 5 (PR depois do #45, sem regra nova):** `confirm()` do navegador trocado pela janela do site
  (`confirmarHF`, ícones novos lixo/bloquear/pessoa/alerta/selo, `cor: "normal"` = azul) no Flash, Diário, perfil,
  bloquear/restringir/remover seguidor, comentário e rascunho. Publicação enviada no Mensagens vira cartão estilo
  Instagram (`cartaoPublicacao` em mensagens.html: lê `diario/{id}` do link, autor + foto 4:5 + legenda; apagada =
  "Publicação indisponível"). Flash: câmera do próprio app (`getUserMedia`, abre direto se a permissão já foi dada;
  sem permissão cai na câmera do celular), virar câmera, lanterna (se o aparelho deixa), temporizador 3 s, deslizar
  troca o filtro. `filtros-foto.js`: 8 filtros (Normal, Pele suave, Luz, Vívido, Quente, Frio, Retrô, P&B) iguais na
  prévia (CSS) e na foto (`ctx.filter` ou matriz pixel a pixel no Safari antigo); "Pele suave" = cópia desfocada por
  cima. Comentários: tocar nas reações abre "Reações" (quem reagiu, emoji de cada um, filtro por emoji). Testes:
  `navegador({ camera: true })` liga câmera de mentira com permissão.
- **Diário parte 6 (PR depois do #46, sem regra nova):** `filtros-foto.js` refeito: 10 filtros (Original, Beleza,
  Beleza+, Radiante, HD, Dourado, Brisa, Cinema, Retrô, P&B) processados pixel a pixel (`aplicarFiltro`/`imagemFiltrada`):
  pele lisa só onde é tom de pele (YCbCr) e sem contorno, nitidez, glow, temperatura, desbotado, tons de cinema,
  vinheta. Câmera com filtro desenha cada quadro num canvas (`ligarQuadros`, ~380 px); foto processada por filtro em
  cache (1100 px) e em tamanho cheio só ao publicar; bolinhas com a prévia real. Criador do Flash quase tela cheia com
  moldura em degradê (`.flash-moldura`); ícones `i-raio`/`i-raio-off`/`i-figurinha`/`i-local` no rede.js; figurinhas
  Horário/Data/Localização (`EST_FIG`, toque troca o estilo, localização do perfil editável). Menções: `uidsMencionados`
  (nicknames/{nick}) entram em `diario.marcados` ao publicar. Perfil: grade com filtros Tudo/Fotos/Vídeos/Textos/
  Marcações (`renderizarGrade` com `uid`; marcações = `marcados array-contains`, `_marcacao` abre sem editar/apagar),
  cartão de texto com aspas e tom fixo por id (`tomDoTexto`), grade 4:5. Diário: texto curto sem foto vira cartão.
  Estatísticas refeitas (cabeçalho, comparação com a média das últimas 12, engajamento, destaques, gráfico de alcance e
  de interações no tempo com dica ao tocar, horários, distribuição das estrelas, seguidores × não seguidores).
- **Diário parte 7 (PR depois do #47, MUDA REGRAS — não publicadas):** perfil novo (`.pf2`: nome, @, cidade e bio
  sobre a capa; cartão de números com seta → estatísticas; botão "Estatísticas do perfil" `.pf-painel`; abas com
  ícone e sublinhado `.abas-perfil`: Publicações | Reels | Textos | Salvos | Marcados, `ABAS_PERFIL`/`renderizarGrade`;
  Textos em lista estilo Threads/X `desenharTextos` `.texto-item`). Texto da publicação voltou ao simples
  (`post-texto so-texto`) com toque duplo = estrelas. **Toque duplo = 5 estrelas na hora** (`contadorEstrelas` não
  conta mais); arrastar o dedo pela fileira dá a nota onde soltar; estrelas são SVG (`icone("estrela")`,
  `estrelasEmLinha`), nada de ★ emoji. Filtros na GPU: `FiltroGL` (WebGL, mesmo efeito do `aplicarFiltro`, que fica de
  reserva). **Enquetes**: `diario.enquete`/`stories.enquete` {pergunta, opcoes 2–4, x, y}, votos em
  `enquete_votos/{d|f}_{itemId}_{uid}` {alvo,tipo,itemId,uid,opcao,criadoEm} (`blocoEnquete`, conta com count por
  opção). Flash: menções (`stories.mencoes`, manda DM), configurações `usuarios.flashConfig` (respostas, publico
  todos/amigos + `lista`, `ocultoPara`, salvarAparelho; `abrirConfigFlash`; filtro de quem vê é no cliente, `podeVer`),
  anel verde de amigos próximos. "Quem pode me marcar": `pref_publicas/{uid}.permiteMarcar` (`podeMarcar`; em
  `perfis_publicos` estourava 1.000 expressões). Configurações → "Diário e Flash". `insights.js`: estatísticas do
  perfil (7/30/90 dias, variação vs período anterior, gráficos, melhores publicações, público). Teste: `t-enquete.mjs`.
  Regras: 10 partes em `_regras/`, 208 testes.
- **Diário parte 8 (PR depois do #48, muda 1 regra — não publicada):** perfil no modelo que ele mandou: no tema
  escuro sem cartão (capa sangrando até as bordas e se fundindo no fundo, `--pf-fundo`), Editar perfil em azul,
  perfil dos outros com Seguir · Mensagem · ⋯ (Social e Compartilhar foram para o ⋯), negócios em grade de 5 sem
  rolar ("Criar / de negócio"), números sem fundo. **Fio vermelho e foto do duo na capa saíram**: rosinha ao lado do
  nome (`.pf-rosa`, `desenharDuoCapa`), configuração "Rosinha do duo no perfil" (Clicável / Só a rosinha / Ocultar,
  mesmo campo `duoCapa`); a rosinha fica no canto da foto de perfil (no seu perfil a câmera vai para a esquerda) e
  tocar nela mostra a fotinho do duo (`.pf-duo-bolha`, abre o perfil só se for clicável). Tocar e SEGURAR a foto de
  perfil (`segurarFoto`/`abrirFotoGrande`): foto grande estilo Instagram com lápis (sua) e 4 opções do Help Floripa. Toque duplo em texto/enquete: sem estrelas voando, só as da barra acendem
  (`seletor.pular()`, `toqueDuplo(..., simples)`). **Enquete: voto único** (regra `allow update, delete: if false`;
  `limpar-contas.mjs` apaga os votos da conta). Enquete aparece também na aba Textos. Teste: `t-perfil.mjs`.
  Regras: 10 partes em `_regras/`, 209 testes.
- **Diário parte 9 / Social etapa 1 (PR depois do #49, sem regra nova):** pedido dele dividido em 4 etapas:
  **1) perfil, seguidores e salvos** (PR #51, mesclado), **2) enquete profissional** (duração até 1 dia ou personalizada, resultado
  nas notificações de quem votou e do dono; MUDA REGRA), **3) Flash completo** (repostar quando mencionado, figurinha de
  link para perfil de negócio, reações/respostas/menções como cartão no Mensagens), **4) Explorar** (o que falta e
  sugestões da atualidade). Etapa 1: "+" azul na foto do seu perfil = novo flash (`novoFlash(aoPublicar)` em
  stories.js; trocar a foto ficou só no lápis da foto grande, que também tem "Novo flash"); anel do seu flash no seu
  perfil (`anelNoPerfil` serve para os dois e não liga o clique duas vezes). Seguidores/Seguindo numa folha só ("Sua
  rede"/"Conexões"): abas com número, busca sem acento por nome/@, filtros com contagem (seus seguidores: não segue de
  volta/mútuos; quem você segue: não seguem você de volta/mútuos; de outra pessoa: quem você segue/seguem você), selo
  "Segue você" (`meusSeguidores()` lê 1× por página). Salvos com **coleções** `usuarios.colecoes`
  [{id,nome,ids}] (≤30, só o dono; `listaColecoes/gravarColecoes/novaColecao/escolherColecao` no rede.js; folha
  "Salvar em"; toast depois de salvar abre a folha; feed ⋯ "Salvar em uma coleção"); capa em mosaico, filtros
  Tudo/Fotos/Vídeos/Textos, autor em cada item e marcador com opções. Atalhos do Explorar: ícone no fluxo (não cobre
  mais o nome). Teste: `t-salvos.mjs`.
- **Social etapa 2 – enquete profissional (PR depois do #51, MUDA REGRAS — não publicadas):** `enquetes.js` (sem
  dependência do rede.js): `enquete.fimEm` (publicação: 1 h/6 h/12 h/1 dia padrão ou personalizado até 7 dias a partir
  de quando aparece — agendada conta da data agendada; flash: até 24 h), `seletorDuracao`/`fimEscolhido`. Regras:
  `enqueteOk(e, inicio, maxMin)` (10090 min na publicação, 1450 no flash), voto só antes do fim e com `fimEm` igual ao
  da enquete (opcional, versão antiga não manda). `blocoEnquete` novo: selo do prazo ("Termina em 5 h"/"Encerrada"),
  bolinhas antes de votar, resultado final para todos depois do fim, troféu na mais votada, "Ver votos" do autor
  (`verVotosEnquete`, por opção). Resultado nas notificações (página com aba Enquetes + resultado na linha, sino,
  painel e número das páginas de categoria): dono = `usuarios.enquetes` [{a,p,o,f}] (`registrarEnquete`, ≤40);
  quem votou = `enquete_votos` uid==eu com `fimEm`; pergunta/opções do voto guardadas no aparelho (`hf-enq-info`,
  o flash some), resultado final guardado (`hf-enq-res`); `abrirResultadoEnquete` (folha) e
  `notificacoes.html?enquete=ALVO`. Teste `t-enquete2.mjs`; 11 partes em `_regras/`.
  Obs.: no teste, o painel do sino não carrega com duas abas do mesmo navegador (já era assim).
  **Enquete anônima e caixa de perguntas (mesmo PR):** `enquete.anonima` → voto em `enquete_anon/{alvo}_{uid}` (get só o
  próprio id, list só `uid == eu`) + contagem `enquete_contas/{alvo}` {n0..n3} que sobe +1 na MESMA gravação (writeBatch;
  regras conferem com getAfter); enquete_votos recusa enquete anônima; autor não tem "Ver votos". **Caixa de perguntas**
  (`diario.caixa`/`stories.caixa` = {pergunta, anonima, x?, y?}, `caixaOk`): `blocoCaixa` (quem vê escreve e envia; o autor
  vê "N respostas · ver" → `verRespostasCaixa`, apagar e Responder pelo Mensagens só se não for anônima);
  `caixa_respostas/{id}` {alvo,tipo,itemId,autorId,uid?,nome?,foto?,texto≤300,anonima,criadoEm}; anônima sem
  uid/nome/foto e com `caixa_autoria/{id}` {uid} (só a moderação lê). Compositor: botão Caixa de perguntas + chaves
  "Votação anônima"/"Respostas anônimas" (`linhaChave` em enquetes.js); Flash: figurinha "Perguntas" (`editarCaixa`,
  não vai desenhada; no visor `.story-cx`, digitar pausa). Notificações das respostas (tipo `caixa`, aba "Enquetes e
  perguntas", painel, sino). `limpar-contas.mjs` tira votos anônimos da contagem e apaga respostas/autorias.
  Teste `t-caixa.mjs`; 255 testes de regras.
- **Social etapa 4 – Explorar (PR depois do #54, sem regra nova):** `explorar.js` (saiu do feed.js; `abrirExplorar()`).
  Busca com abas Tudo | Pessoas | Negócios | Hashtags | Publicações (`#abasBusca`; negócios = 200 de `negocios` por
  `atualizadoEm` guardados 10 min e filtrados sem acento por nome/categoria/bairro/cidade/descrição; hashtags = prefixo
  nas 120 recentes + a exata contada no servidor, some se 0; publicações = legenda/tags/pergunta das 120 recentes),
  buscas recentes no aparelho (`hf-buscas`, ≤10, Enter ou abrir um resultado guarda). Em alta com "subindo" (metade+ do
  uso nas últimas 24 h), **Enquetes abertas** (`#secEnquetes`, as que terminam antes primeiro), **Negócios em {cidade}**
  (`chaveCidade`: "Florianópolis/SC" = "florianopolis"; < 3 na cidade = todos; selo Novo < 14 dias), sugestões com
  motivo (Segue você > Seguido por X via `minhaRede` exportada do rede.js > mesma cidade > ativo) e X para dispensar
  (`hf-sug-dispensados`), destaques com filtros Tudo/Fotos/Vídeos/Textos (`hf-explorar-filtro`) e "Ver mais". Teste
  `t-explorar.mjs`.
  **Tocar numa publicação do Explorar** (destaques e busca) abre a tela `.visor-exp` (estilo Instagram, z-index 4000,
  `history.pushState({hfVisorExp})`, voltar fecha): o cartão do Diário (`definirCartao(cartaoPost)` vindo do feed.js),
  a tocada em cima e as parecidas embaixo (`parecida`: hashtags, tipo, enquete, autor, gosto, engajamento, idade, já
  vista), 6 por vez com rolagem infinita; acabando as 120 recentes, busca as mais antigas (30 por vez, `startAfter`).
  Vistas dali gravam origem "principais" (as regras só aceitam a lista atual; "explorar" pediria regra nova).
  **Seu flash no Diário:** foto = abre os seus flashes direto; "+" = criador direto (o menu saiu).
- **Enquetes para muita gente (PR depois do #87, MUDA REGRAS — não publicadas; 15 partes, 561 testes):** contagem em 10
  pedaços `enquete_contas/{alvo}_{fatia}` {n0..n3} para enquete pública E anônima: o voto leva `fatia` (0–9, `sortearFatia`)
  e o pedaço sobe +1 na MESMA gravação (writeBatch; regra `fatiaSobe(d)` nos dois votos; `enquete_contas/{cid}` só aceita id
  `^[df]_id_[0-9]$` com o voto da pessoa sendo criado agora, na fatia dele). Documento único antigo (`enquete_contas/{alvo}`)
  e voto sem fatia são recusados (nada disso estava no ar). `enquetes.js`: `FATIAS`, `lerContasEnquete` (consulta
  `documentId in` os 10 ids, soma; guardado 90 s em `hf-enq-contas`; o autor sempre lê na hora), `contarVotos` usa os pedaços.
  `blocoEnquete` (pedido dele, 22/10): as % só aparecem para o AUTOR (sempre, lido na hora) e para os outros quando a
  enquete ACABA (`precisaContas` = autor || encerrada || votou numa enquete antiga sem fim); quem votou vê a escolha marcada
  e "Voto registrado · resultado em <data>". Encerrada lê `resultadoFinal` (guardado de vez em `hf-enq-res`).
  Votar ou passar pela enquete não lê a contagem. "Ver votos": números pela contagem + "Mostrando as N pessoas mais recentes"
  (lista até 300). `limpar-contas.mjs` desconta o pedaço do voto (público e anônimo). Teste `t-enquete-escala.mjs`
  (FS_PORTA=8086, medidor conta `contagensPor` coleção). `t-caixa` (para em `.notif`) e `t-enquete2` (notificação do Bruno)
  falham igual no código de antes.
- **Enquete no Flash (PR depois do #88, sem regra nova):** "Adicionar ao seu flash" de publicação com enquete:
  `imagemDaPublicacao` (stories.js) desenha o cartão com selo ENQUETE, prazo ("Termina em"/"Encerrada"), pergunta e opções;
  com resultado (barras, %, 🏆 na mais votada, "Resultado final · N votos") quando a enquete acabou, ou "Parcial" quando quem
  compartilha é o autor (`resultadoParaCartao`); senão "Toque em “Ver publicação” para votar". Layout cabe entre y=250 e
  1690 (`TOPO`/`MAXH`): com enquete a foto vai até 3:4 e a legenda encolhe para 1 linha se faltar espaço; texto sem foto em
  letra grande. Imagens com limite de 4 s (`carregarImg(url, limite)`; antes uma foto lenta travava o "Preparando...") e
  carregadas junto com o resultado (`Promise.all`); desfoque do fundo por miniatura 54×96 esticada (sem `ctx.filter`).
  Selo do criador "Enquete de X". Teste `t-enquete-flash.mjs` (CPU 6× mais lenta: 0,9–1,8 s).
- **Publicações no Flash + compositor (PR depois do #89, sem regra nova):** pedido dele: os outros tipos no Flash no mesmo
  modelo da enquete (o Diário NÃO muda). `imagemDaPublicacao` em blocos: cabeçalho (foto, nome, "local ou Diário · data",
  marca HELP FLORIPA), foto com "1/N" + bolinhas quando tem várias, só texto = cartão de citação (aspas, letra 56→40 até
  caber), legenda, bloco ENQUETE ou CAIXA DE PERGUNTAS (`caixaBloco`, campo "Escreva sua resposta…", pílula "Anônima"),
  estrelas embaixo quando há notas (`lerResumosEstrelas`), rodapé em 1 linha (letra encolhe). Selo do criador por tipo.
  **Nova publicação:** a barra de 8 ícones + contador passava da largura no celular (a folha escorregava para o lado);
  agora `.pub-campo` (contador dentro, campo cresce até 45% da tela), selo "Publicando no Diário" e grade 4 colunas
  "Adicionar à publicação" (`.pub-ferr` com ícone + nome; `.ativo` em Enquete, Perguntas, Marcar, Local, Agendar).
  Testes `t-enquete-flash.mjs` (6 tipos), `t-compositor.mjs` (360/390 px e computador, sem passar da largura).
  **Diário no mesmo modelo (pedido dele depois):** só texto ≤500 sem foto/enquete/caixa = `.post-texto.citacao` (feed.js; caixa
  com aspas, letra 18 px, "ver mais" com 7 linhas); enquete e caixa de perguntas no Diário com o MESMO bloco (fundo
  accent 7% sobre `--panel-2`, borda accent 20%, opções/campo em pílula com borda); a caixa perdeu o degradê laranja/roxo
  (o visor do Flash `.escura` continua branco). Cores pelas variáveis do tema: no escuro ficam os tons escuros do site.
- **Salvos no mesmo modelo (PR depois do #90, sem regra nova):** `miniModelo(post, autor)` em usuarios.html (só quando
  `desenharGrade(..., { salvo: true })`; a grade do perfil não mudou): enquete = selo ENQUETE + pergunta (2 linhas) + até 2
  opções em pílula com bolinha ("+N opções"); caixa = selo PERGUNTAS + pergunta + campo "Escreva sua resposta…"; texto =
  citação (aspas azuis à direita, abaixo do marcador). Fundo accent 7% sobre `--panel-2` (cores do tema). Foto com
  enquete/caixa ganha o selo `.sv-tipo`. Capas das coleções: texto em `.col-cel.txt.mm-capa` (sem as cores sortidas do
  `tomDoTexto`). CSS `.mm*` no fim do rede.css.
  **Parte 3 – Diário + página (PR depois do #113, sem regra nova):** feed.js `ordenarPrincipais`: mistura fixa
  (`sorteioFixo(uid:janela:id)` no lugar do `Math.random`) e `comDescoberta` (relevancia.js): 1 a cada 5 a partir da 3ª =
  publicação de quem a pessoa não segue, não vista, com ≤3 notas e ≤1 comentário; no máximo 2 do mesmo autor nas 10
  primeiras; depois `espalharAutores`. O que já foi visto continua descendo (×0,35). Página `como-ordenamos.html` (modelo das
  Diretrizes, 8 seções), link no rodapé das 13 páginas institucionais, no menu (seção Help Floripa), Termos seção 6, Ajuda,
  Profissionais (FAQ) e na nota da gaveta dos planos. Teste `t-diario-justo.mjs` (Diário mostra 10 por vez: clicar `#maisFeed`).
  Em aberto: com perfis iguais, o bônus pode pôr 4 pagantes nos 5 primeiros (sugerido a ele: no máximo 1 pagante nos 4
  depois de cada espaço pago; ainda sem resposta). As 3 partes estão feitas.
- **Barra de baixo + Diário | Registros (PR depois do #115, sem regra nova):** pedido dele: Explorar e Comunidade na barra de
  baixo; no topo, no lugar do Explorar, **Registros** (textos e enquetes). `barra-rede.js` (sem deps): 5 itens Diário ·
  Explorar (`feed.html?aba=explorar`) · Comunidade · Mensagens · Perfil, `montarBarra/marcarBarra/pintarAvatarBarra`, CSS
  próprio só sem o rede.css; `rede.js` `montarBarraRede` usa ele; mensagens.html tem a barra fixa no HTML (5 itens) e a
  comunidade.html monta a barra (Comunidade marcada). feed.js: `ABAS` diario|registros|explorar, `urlAba`, `abaDaUrl`;
  **Diário = com foto/vídeo (`temMidia`), Registros = sem mídia (texto, enquete, caixa)**, `daAba` (com #hashtag ou local
  mostra tudo); Registros sem a fileira do Flash e com outro texto no campo de publicar; publicar leva à aba certa; Explorar
  sem as abas do topo; na barra, Diário/Explorar trocam sem recarregar (clique interceptado). Testes: os que criam texto/
  enquete abrem `feed.html?aba=registros`; Explorar = `#barraRede [data-barra=explorar]`; duas abas no mesmo navegador
  travam o Firestore do teste (t-salvos usa a mesma aba). Teste `t-barra-registros.mjs`. Etapa B (com Blaze): exibições somadas no servidor e ranking pré-calculado por cidade/categoria.
- **Diário único + Republicar + nome atual (29/10/2026, PR depois do #117, MUDA 1 REGRA — não publicada; 16 partes, 640
  testes):** pedido dele: Diário e Registros viram UM Diário (fotos, vídeos, textos, enquetes). feed.js: `ABAS` diario|explorar
  (`?aba=registros` antigo abre o Diário), sem `#abasFeed`, filtro de tipo `#tiposFeed` (`TIPOS_FEED` Tudo/Fotos e vídeos/Textos/
  Enquetes e perguntas, `doTipo`, filtra o já lido: `todosPosts` → `posts`, `mostrarFiltrados`), atalhos Foto/Enquete/Flash/Local;
  formulário sem o seletor `#pubModo` ("Publicando no Diário"). **Republicar** (rede.js): `republicacoes/{postId}_{uid}` {postId,
  uid, postAutorId, nome, criadoEm} (regra: não a própria, autor confere, sem bloqueio; delete quem republicou/moderação);
  `carregarMeusRepublicados` (cache "repub-uid" 10 min), `contarRepublicacoes` (count 5 min), `alternarRepublicar`,
  `verQuemRepublicou` (no próprio post o botão abre a lista). Barra: Comentar · Salvar · **Republicar (meio)** · Compartilhar ·
  **Enviar (último)**, números num selo no ícone (`b.contar`), nomes com `clamp` para caber em 360 px. Diário: `buscarRepublicados`
  (de quem você segue, 7 dias, índice `republicacoes` uid+criadoEm — agora 11 índices) → "Fulano republicou" (`.post-repost`),
  idade conta da republicação, empurrão social. Aviso para o autor (tipo `republicacao`, id `p_`) em rede.js/notificacoes/
  painel-avisos/avisos-lista/categoria.js. `gosto.js` PESO.republicar. Conta apagada: conta.js e limpar-contas apagam.
  **Nome antigo no Flash:** cada `diario` guarda o nome/foto de quando foi publicado; `compartilharNoFlash` usa o perfil de
  agora, `atualizarMinhasPublicacoes()` (rede.js, roda ao entrar se nome/foto mudaram — marca `hf-pub-perfil-<uid>` — e ao
  salvar o perfil/foto) grava o nome/foto atuais nas até 300 publicações da pessoa (uma por uma); sino/notificações trocam
  nome/foto pelos do perfil (`ganchos.perfis` em avisos-lista.js, `docsPorIds`). **Entrega revisada (ordenarPrincipais):** as
  suas publicações só sobem nas 3 primeiras horas (antes ficavam sempre em cima com o empurrão de "sigo"), agendada conta a
  idade de quando apareceu, região = lugar escolhido (`regiaoLeitor`, antes só o perfil), já vista ×0,3, filtro por tipo depois
  da ordem (antes o Diário de fotos filtrava as 60 lidas e quebrava o 1 a cada 5 da descoberta). Teste `t-republicar.mjs`;
  `t-sino` espera os nomes atuais do perfil.
- **Diário compacto + link da publicação (29/10/2026, PR depois do #118, sem regra nova):** pedido dele: tirar do topo o
  cartão "Diário", a caixa de publicar (com os atalhos Foto/Enquete/Flash/Local) e a fileira de filtros. Agora: "+" no topo
  (`#btnComporFeed.topo-criar`, no lugar do `.topo-espaco`, abre o formulário direto), flash pelo "Seu flash", e uma linha fina
  `.filtro-feed.compacto`: "Principais ▾" (texto, sem pílula) + `#tiposFeed` só com ícones (grade/imagem/registros/enquete,
  nome no title). **Link de uma publicação = `feed.html?post=ID`** (`abrirPublicacao` em explorar.js: a tela `.visor-exp` com
  topo "Publicação · Nome · @nick", a publicação e "Mais para você" embaixo; vistas com origem "link"); `ganchos.abrirPublicacao`
  no feed: o "Ver publicação" do Flash fecha o visor e abre a publicação ali (antes ia para `usuarios.html?post=`, que abria o
  perfil com uma folha por cima). Cartão do Mensagens, notificações, Explorar, estatísticas e "Copiar link" usam o link novo;
  `usuarios.html?post=` continua funcionando (links antigos). Flash: "Ver publicação" menor e no rodapé, logo acima do "Responder" (`.story-post-linha`; solto por cima cobria a
  legenda do cartão), reações rápidas (`.story-bandeja`) flutuando em cima do rodapé (escondidas ocupavam espaço), t-flash-cfg dá
  plano ao Bruno (flash no negócio só com plano),
  "Preparando..." some quando o criador abre, foto do criador medida com `offsetWidth` (durante a animação de abrir
  `getBoundingClientRect` pegava o cartão encolhido e sobrava uma faixa escura) + ResizeObserver. Teste `t-diario-compacto.mjs`.
  Testes do Flash/Diário falham com dados que sobraram de outros testes (flashes da Ana, 60 recentes cheios): rodar `seed.mjs` antes.
- **Reels + público da publicação + auditoria do Diário (29/10/2026, mesmo PR #120, MUDA 1 REGRA — não publicada; 16 partes,
  663 testes; 1 índice novo, agora 12):** pedido dele: "no lugar de fotos, os vídeos (tipo reels)" → no filtro do Diário o
  ícone de foto virou **Reels** (`TIPOS_FEED` tudo/reels/textos/enquetes; "reels" não filtra, abre `reels.js`
  `abrirReels({lista, oculto, comecarEm, aoNovo})`: tela cheia `.reels` z 4000, um vídeo por vez com scroll-snap, toca com 70%
  na tela, som 🔇/🔊, toque = pausa, toque duplo = 5 estrelas, `barraInteracao` na coluna da direita `.reel-lado` e as
  estrelas + autor + Seguir + legenda embaixo `.reel-info`; vídeos = já lidos + `diario mediaTipo == video` (índice
  mediaTipo + criadoEm; sem ele 60 sem ordem); `feed.html?reels=1|ID`; voltar fecha). **Vídeo novo só com Storage**
  (`USAR_STORAGE`): sem ele o botão Vídeo do formulário fica escondido e os Reels ficam vazios.
  **Público da publicação** (`publico-alvo.js` sem deps + `publico-tela.js`, que recebe as funções do rede.js por parâmetro):
  `diario.publico` {idadeMin/idadeMax 16–100, genero f|m, local brasil|estados(ufs ≤27)|cidades(códigos IBGE em texto, ≤10)|
  perto({lat,lng,km 5–300,nome}), seguidores todos|seguidores|novos}; regra `publicoOk` (create e update; "TUDO junto" cabe).
  Formulário: botão "Público: Todos ▾" (`#pubPublicoBtn`) ao lado de "Publicando no Diário" → folha (Quem vê, Idade com faixas
  e De/até, Gênero, Lugar com UFs/cidades por estado/perto da minha cidade ou localização + raio, resumo e nota). Sem a regra:
  não publica e avisa. ⋯ da sua publicação → "Público da publicação" (`editarPublicoDoPost`) e aviso `.post-publico` só para o
  autor. **Quem lê** (`leitorDe`/`combinaPublico`, tudo no aparelho): idade de `usuarios.dataNascimento`, `usuarios.genero`
  (novo, privado: Configurações → Gênero `#cfgGenero` e campo opcional no cadastro), lugar escolhido ou cidade do perfil,
  posição (`minhaPosicao`, espera 1,5 s), segue ou não. Vale no Diário (`postOculto` do feed.js), Explorar e Reels; no perfil
  e pelo link continua aparecendo (direcionamento, não privacidade — dito na tela e na Política de Privacidade). Sem idade/gênero
  informado = não vê publicação com esse filtro.
  **Auditoria** (`t-auditoria-diario.mjs`, 86 verificações celular+computador): achou e corrigiu o voto perdido na enquete
  (tocar antes de carregar não fazia nada: `votar` espera `carregar()`; `recarregar` zera o cache) e o Explorar usando o
  estado do perfil em vez do lugar escolhido (`regiaoEu`). Medido (carga): Diário 318 leituras/3,7 MB na 1ª visita (fotos em
  `data:`), 38 na 2ª; Explorar 444/36. Os ouvintes do sino (rede.js `ouvir`, até 100 docs cada) releem a cada página.
- **Promover, tipos de publicação, Reels e marcações (29/10/2026, PR depois do #121, MUDA REGRA — não publicada; 16 partes,
  692 testes):** Público virou PÁGINA em tela cheia no estilo "Promover" (`publico-tela.js` `escolherPublico(atual, ajuda)`,
  `.pa-pagina` z 5300, Esc/voltar fecham só ela): Automático | Personalizado, Quem vê, Localização em abas (Todo o Brasil,
  Estados com atalhos Sul/Sudeste, Cidades por UF, Raio 5–300 km), Idade (faixas + controle duplo), Gênero, **alcance estimado
  real** (`estimarAlcance`: `getCountFromServer` em `perfis_publicos` por `uf in`/`cidadeIbge in` em lotes de 30, raio = cidades
  do `geo-cidades.json` dentro do círculo, até 300; seguidores pela contagem de `relacoes`; barra = fração do Brasil; idade e
  gênero só dizem "até") e **públicos salvos** (`usuarios.publicosSalvos` ≤10). No formulário: tile "Público" na grade e no topo
  só o rótulo (`#pubPublicoBtn` é um span). **Tipos de publicação** (`TIPOS_PUB` em rede.js, seletor `#pubTipos`: Texto · Foto ·
  Vídeo (só com Storage) · Enquete (`#pubEnqueteBtn`) · Perguntas (`#pubCaixaBtn`), um por vez, `mudarTipo` tira o que não cabe
  e avisa): `diario.tipo` + regra `tipoOk` (ver `_regras/LEIA-ME.md`); **texto com UMA imagem = cartão casado**
  (`blocoCasado` em rede.js, `estilo: "casada"`, até 500 letras; Diário, tela da publicação, perfil → aba Textos, Explorar
  `.casada-tile`); no Texto, a 2ª imagem muda para Foto. Grade com 8 botões: Imagem/Fotos ou Vídeo, Marcar, Hashtag (põe "#"),
  Local, Agendar, Público, **Ajustes** (`abrirAjustesPub`: quem pode comentar desta publicação, ocultar o número de estrelas
  `diario.ocultarNotas` → `.sem-notas` para os outros, anônima da enquete/caixa e as regras do tipo), Rascunhos. **Marcações**
  `pessoasEmPilha(uids, opc)` em rede.js: até 3 fotinhas + "+N" e "com Ana e mais 2 pessoas", toque = lista; no Diário (todos
  os tipos), tela da publicação, perfil, Reels e menções do Flash (`.story-mencoes escuro`). **Reels:** ícone novo `i-reels`
  (filtro, aba do perfil, vazio), som com ícones `i-som`/`i-mudo` (sem emoji), legenda em 2 linhas com "mais", marcados, local,
  barra de progresso, no computador coluna 9:16 no centro; vídeo do Diário tem botão "Abrir nos Reels" (`.video-reels`) e o do
  Explorar abre direto nos Reels. **Links:** `usuarios.html?post=` redireciona para `feed.html?post=`; aberta de outra página
  do site, um "voltar" volta para ela (`daOrigem`); aberta de fora, a proteção "Sair?" (confirmar.js) só arma depois que a
  tela da publicação/Reels fecha. Testes `t-tipos-pub.mjs`, `t-video.mjs` (Storage ligado: vídeo sobe e toca no Diário/Reels,
  Flash e Mensagens), `t-publico-reels.mjs` (alcance nacional: SC+PR, Salvador+Manaus), `t-compositor.mjs`, `t-coment.mjs`.
- **Gestos estilo Instagram, prerender, envio duplo e enquete (02/11/2026, PR depois do #136, sem regra nova):**
  `deslizar-flash.js` refeito: a página (`main.pagina` ou `.app`) acompanha o dedo e a aba vizinha aparece ao lado
  (`.df-painel` com ícone e nome; no Diário para a direita = painel azul "Novo flash"); solta depois de 1/3 da tela ou com
  deslize rápido (> 0,45 px/ms e > 30 px); sem aba para o lado, "estica" 44 px e volta; Diário ↔ Explorar entra pelo outro
  lado (mesma página). **Prerender** (`preparar`, speculation rules `immediate`, só Chrome; até 4 por página): a página de
  destino é preparada quando o gesto trava e no toque num item da barra. No teste o prerender não liga (o roteamento do
  Playwright desativa), então não foi medido. `marcarVista` espera `prerenderingchange` (página preparada não conta vista).
  Barra: `:active` com escala e `touch-action: manipulation`. **Chat:** o teclado Android devolvia a palavra para o campo
  depois de enviar e o 2º toque mandava duas vezes: `ultimoEnviado` (2 s), `limparEco` em input/compositionend/keyup e
  depois de 0/120/400 ms; mesmo texto na mesma conversa em 2 s não sai de novo. Enquete do autor: "1 voto · só você vê até
  acabar" numa linha com "Ver votos"; "Visto por N | ★ N" com divisória e rostos 24 px. Testes `t-deslizar-flash.mjs` (deslize
  rápido com toques sintéticos: o CDP manda devagar demais), `t-chat-eco.mjs`.
- **Vistas em lote + "já vi" na conta (03/11/2026, PR #141 mesclado, sem regra nova):** `marcarVista` (rede.js) põe a
  vista numa fila (`filaVistas`) que sai numa gravação só (writeBatch) a cada 6 s, com 20 na fila ou quando a página some
  (`visibilitychange` hidden, `pagehide`, aba escondida na rede = `hf:gaveta`). Mesmo documento `diario/{id}/vistas/{uid}`.
  Lote recusado (vista que já existia) é dividido ao meio até isolar a recusada. "Já vi" agora é da CONTA:
  `usuarios.vistos` (últimas 400, gravada ao esconder a página e no máximo 1×/min junto com os lotes) + `hf-vistas-<uid>`
  no aparelho (a chave antiga `hf-vistas`, por aparelho, passa para a 1ª conta que abrir); `juntarVistosDaConta` no
  `montar` do iniciarRede. Outro aparelho não tenta gravar de novo e o Diário desce o já visto nos dois. Obs.: o Firestore
  cobra cada documento do lote; o ganho é menos envios/bateria e nenhuma gravação repetida entre aparelhos. Teste
  `t-vistas-lote.mjs`. `t-social2` para no `.flash-ferr-btn.letra` (antes da conferência da vista), igual sem a mudança.
- **Anti-spam do Diário e do Flash (03/11/2026, PR depois do #141, MUDA REGRAS — não publicadas; 16 partes,
  762 testes):** Diário (feed.js): `POR_AUTOR = 3`; `buscarSeguindo` corta em 3 por pessoa (`limitarPorAutor`) e, se 1–2
  pessoas encheram as 20 do lote de quem você segue, lê o lote de novo SEM elas (só nesse caso); `ordenarPrincipais`:
  cada publicação a mais da mesma pessoa ×0,55 e só as 3 melhores de cada pessoa por leitura (as suas não contam).
  Publicar no Diário já tinha limite de 20/dia (`ritmo.js` + `ritmoOk('pub')`). **Flash:** tipo `flash` no `ritmo`
  (50/dia; `LIMITES.flash`, chave `flash` só vai quando é flash — com as regras do ar as outras ações continuam), regra
  `ritmoOk('flash')` no create de `stories`; `gravar` (stories.js) usa `comRitmo` e, com as regras de antes
  (permission-denied), grava sozinho como antes. Para caber no limite de 1.000 do "flash com TUDO junto", x/y do
  `linkFlashOk` viraram um regex só. Teste `t-antispam.mjs`; `t-vistas-lote` agora espalha os autores.
  **Mesmo PR: novas não ficam embaixo das antigas** (ele via as que acabou de postar abaixo de outras velhas; reproduzido:
  publicação de 40 h com 12 estrelas e 6 comentários em 2º, acima das novas). `ordenarPrincipais`: engajamento com
  retorno decrescente (`Math.log1p(eng + 2×comentários)`, antes contava cheio), **frescor** até 24 h para o que não foi
  visto (até ×3,5, cai ao quadrado), idade ÷ (h+2)^1,3 (quem você segue 1,2; antes 1,1), segue ×1,6, as suas ×12 nas 3
  primeiras horas. Já vista continua ×0,3 (por isso, depois de aparecer na tela, a nova desce). Outras pessoas: a lista
  dos recentes fica 3 min no aparelho (`DIARIO_VALIDADE`), então uma publicação nova dos outros pode levar até 3 min para
  aparecer. Teste `t-diario-recentes.mjs`. `t-auditoria-diario` para na linha 150 (`Reforma completa`), igual antes.
- **Seguindo + "Você está em dia" (03/11/2026, PR depois do #142, sem regra nova):** pedido dele (comparação com o
  Instagram). Filtro **Seguindo** (`FILTROS.seguindo`, `buscarSeguindoCrono`): só quem você segue (sem você), em ordem de
  data, sem nota e sem limite por pessoa; 20 por grupo de 30 pessoas (índice autorId + criadoEm, o mesmo de sempre); a página
  para no ponto em que todos os grupos cheios estão completos (`cursorSeguindo` = o mais recente dos "mais antigos" dos grupos
  cheios) e "Ver mais" continua com `criadoEm <` (nada pulado nem repetido). **Você está em dia** (Principais, `comEmDia` +
  `cartaoEmDia`): novidades = de quem você segue, não vistas, até 3 dias (e as suas das últimas 3 h) vêm primeiro, com a
  descoberta nos lugares 3, 8, 13 e no máximo 2 da mesma pessoa nas 10 primeiras (se só sobrar novidade da mesma pessoa, entra
  assim mesmo); depois o item `{_emDia}` (`.feed-em-dia`: check, "Você está em dia", "Ver as anteriores de quem você segue" →
  Seguindo, título "Sugestões para você") e o resto na ordem de sempre. Só aparece se você segue alguém e há sugestões depois;
  não entra no "Ver mais" nem nos filtros de tipo. Teste `t-seguindo.mjs`; `t-diario-justo` carrega até 20 cartões.
- **Diário rápido de verdade (04/11/2026, PR depois do #158, sem regra nova):** o cache do aparelho nos quadros da rede
  (PR #158, `naCascaDaRede`) foi DESFEITO: com as 4 abas disputando o cache (multi-tab) e as fotos dentro dos documentos, o
  Diário levou 158 s (`Failed to obtain primary lease` sem parar). Quadros da rede = só memória, NÃO religar. Medido com
  fotos reais (`carga-seed.mjs` + `carga-fotos.mjs doc`) e 4G simulado (`_testes/medir-rede.mjs`: 4 Mbit/s, 120 ms;
  `BYTES=1` mostra quem baixa o quê por quadro): antes 48–56 s até a 1ª publicação. Causa: tudo baixando junto (60
  publicações com foto, o sino com as marcações em publicações com foto, o Flash e as outras 3 abas da rede). Agora:
  1º só as 4 mais novas (`limit(4)`, sozinha, até 9 s) e elas aparecem; depois a lista completa por trás; o sino
  (`ouvirAvisos`) e a leitura do Flash (`montarStories(alvo, {esperar})`) esperam `primeirasPublicacoes` (ou 5 s); a rede só
  carrega as outras abas depois de `__hfShell.conteudoPronto()` (feed) ou 10 s. Resultado: 3 s até a 1ª publicação, mural
  5,6 s. A solução definitiva é o Storage (fotos fora dos documentos).
- **Novidades em toda a parte social + fotos suaves (04/11/2026, PR depois do #165, sem regra nova):** pedido dele (1, 2 e 3
  + "no sino e nas mensagens também"). `novidades.js` (sem deps): `maisNovo(lista, campo)` (Timestamp com nanossegundos),
  `marcoOu(marco, desdeMs)` (lista vazia = hora da leitura), `haNovidade(fs, db, col, filtros, campo, marco, n)` (`campo >
  marco`, orderBy desc, limit n; n=1 → boolean, n>1 → lista; erro = true/[] e a página relê como antes), `pilulaNovidades
  ({aoTocar, topo, sumirNoTopo})` (`.hf-novas`: seta, até 3 rostos, texto; tocar sobe e chama aoTocar) e `conferirDeTempos
  (fn, ms)` (só com a página à vista; `window.__hfTesteNovidades` encurta nos testes). **Puxar esperto:** Diário
  (`atualizarDiario`: com menos de 10 min só relê se `haNovidade` em `diario`; `marcoFeed` gravado no carregarFeed), Explorar
  (`recarregarExplorar`: diario + negocios), Mural (comunidade por `atualizadoEm`), painel do sino (`temNovidade`: as 6
  fontes do sino-fontes desde `carregadoEm - 60 s`; com mais de 5 min relê tudo; puxar dentro de `.pa-corpo`, `indicadorEm:
  painel`), Notificações (o resto já é ao vivo: `atualizarAvisos()` do rede.js relê só plano, enquetes e contagens do Flash
  — `recarregarSoltos` dentro do `ligarAvisos`) e Mensagens (`ligarPuxarConversas`: conversas já são ao vivo; de 10 em 10 min
  relê nome/foto das 30 primeiras com `docsPorIds(..., 0)`; não puxa com conversa ou painel aberto). **Pílula:** Diário "Novas
  publicações" (de 2 em 2 min: quem você segue, 30 primeiros, `autorId in`; sem seguir ninguém, todas; 1 leitura), Mural
  "Novas na Comunidade", Notificações "N novas notificações" (do que chega ao vivo com a lista rolada > 200 px). Tocar na
  pílula chama `buscarDeNovo()` antes de recarregar (senão a cópia de 3–10 min voltava). **Fotos suaves** (`fotos-suaves.js`,
  ligado no firebase.js, rede.js, categoria.js e mensagens-app.js): toda `<img>` que ainda não chegou ganha `.hf-suave`
  (brilho + desfoque 14 px) e fica nítida em 0,45 s; já pronta, ícone ≤ 40 px, logos, topo, criador/visor do Flash, Vídeos,
  canvas e `[data-sem-suave]` ficam de fora; 15 s no máximo. `fundoSuave(div, url)` para fundos (inicio.js `fundo` e as 15
  capas/fotos de fundo do vitrine.js). Teste `t-novidades.mjs` (FS_PORTA=8086, 20 verificações).
- **Publicações formatadas, modelos, comentários ricos e reações no chat (10/11/2026, PR depois do #180, MUDA REGRAS — não
  publicadas; 17 partes, 817 testes):** pedido dele (prints). `texto-pub.js` (sem deps): `formatarTexto` (espaços, linhas em
  branco, maiúscula no começo das frases, espaço depois da pontuação, "- item" → "• Item", "!!!!!!" → "!!!"; não mexe em links,
  @, # e números), `organizarHashtags` (as #hashtags SEMPRE no fim, numa linha; as do meio da frase viram palavra), `partesDoTexto`
  {corpo, tags}, `limparTitulo`. `diario.titulo` (≤90) e `diario.layout` (regra em `publicacaoOk`, criar e editar). `pub-modelos.js`
  (sem deps): `MODELOS` por grupo (texto citação/simples/destaque · texto+imagem em cima/ao lado/no fundo · 1 foto normal/polaroid ·
  2–4 fotos carrossel/grade/mosaico/baralho/pizza · enquete lista/cartões/duelo (só 2 opções) · vídeo normal/cinema/vertical),
  `grupoModelo`, `layoutDe`, `modelosDe`, `blocoFotos` (grade/mosaico/baralho = tocar passa a carta/pizza = fatias com clip-path,
  tocar abre a foto/polaroid), `abrirVisorFotos` (`.md-visor`), `tomDestaque`, `desenhoModelo` (SVG dos botões). Cartão do Diário
  (feed.js `cartaoPost`): título `.post-titulo` em cima, mídia, enquete/caixa, descrição embaixo (`descricaoPost`: "ver mais / ver
  menos" medido depois de desenhar; o recorte é no `span.pt-c` — antes o padding mostrava meia linha), etiquetas `.post-tags`; a
  classe do invólucro é `mod-<layout>` (com `md-` colidia com o bloco de dentro). Formulário: `#pubTitulo`, "Formatar texto" com
  Desfazer, `#pubTagsPrev` ("Vão para o fim"), `#pubModelos` + "Ver como vai ficar" (`ganchos.cartaoPrevia` = cartaoPost; `_previa`
  não conta vista), **rascunho automático** no aparelho (`hf-pub-auto-<uid>`, a cada digitação e ao esconder a página; volta ao abrir
  com `#pubRecuperado`; o Diário mostra `.pub-guardada` "Publicação não terminada"), fechar com conteúdo pergunta "Sair da
  publicação?" (Salvar rascunho · Descartar · Continuar editando; `fecharFolha` aceita `f.antesDeFechar`). Publicar tenta com tudo →
  sem os campos novos (`NOVOS_PUB`, título junto no texto) → básico. Editar publicação: título + Formatar texto, tags atualizadas.
  **Comentários** (rede.js `montarComentarios`): emojis rápidos, Foto (`reduzirFoto` JPEG ≤650 KB), Áudio (MediaRecorder 16 kbps,
  ≤60 s, player do audio-ondas.js), Figurinha (pacote + suas, figurinhas.js), Enquete só do autor → `comentarios.midia`
  {tipo imagem|audio|figurinha, url, dur} / `comentarios.enquete` {pergunta, opcoes}; votos `comentario_votos/{com}_{uid}`
  (limpeza de conta apaga). **Reações no chat** (mensagens-app.js): `reacoes.{uid}` (8 emojis `REACOES_MSG`), fileira em cima do
  menu ao segurar, pílula `.msg-reacoes` no pé do balão (tocar = quem reagiu / tirar a sua), toque duplo = ❤️, entra na
  `assinaturaMsg`. Testes `t-pub-formatada.mjs` (36), `t-coment-ricos.mjs` (12), `t-reacoes-msg.mjs` (7); fotos de teste em
  `saida/fotos-pub/`. `t-tipos-pub` atualizado (hashtag vira etiqueta).
- **Explorar: Em alta (Top 20), Hall da fama e página da #hashtag/lugar + Mural refeito (10/11/2026, mesmo PR do item
  acima, sem regra nova):** pedido dele (prints). Como no Instagram, **#hashtag e lugar abrem uma página no EXPLORAR**, não um
  filtro do Diário: `abrirTopico({tag|local}, {daUrl})` em explorar.js (`.topico`, z 3950, `history.pushState({hfTopico})`,
  voltar fecha; mapa `mapaDoLugar` exportado do stories.js; "N publicações" por `getCountFromServer`, selo "Nº em alta",
  Publicar com a # / Publicar aqui (`abrirCompositor({texto, local})` novo), Como chegar, Compartilhar, "Nos flashes agora",
  Relacionados e grade Principais | Recentes com `tilePost`). feed.js: `feed.html?tag=`/`?local=` viram `topicoDaUrl` (abre o
  Explorar com a página por cima; `tagAtual/localAtual` ficam vazios), clique em qualquer `a[href*="feed.html?tag="|"?local="]`
  abre a página sem recarregar, `abrirLocal` idem; `ganchos.abrirTopico`; folhas do Flash dizem "Ver no Explorar".
  **Em alta** (`contarAssuntos`): hashtags e lugares das publicações recentes (as que o Explorar já leu) + figurinhas `toques`
  (`h|tag`, `l|nome|lat|lng`) dos flashes JÁ carregados na página (`flashesCarregados()` exportado do stories.js; só de quem a
  pessoa segue — ler os flashes do país custaria as fotos inteiras sem Storage); peso por região, recência e nº de pessoas;
  lista 1–20 (top 5 + "Ver o Top 20"), abas Tudo/Hashtags/Lugares, ouro/prata/bronze, "↑ Subindo"; `vigiarFlashes` repinta quando
  a fileira do Flash termina de carregar; `atualizarAlta` exportado. **Hall da fama** (`pintarHall`): soma das estrelas
  (`diario_notas`) das publicações dos últimos 7 dias entre as lidas, pódio 2-1-3 (coroa no 1º, medalhas), 4º–10º em lista,
  "Você está em Nº lugar". Busca do Explorar com aba **Lugares**. Ordem do Explorar: atalhos numa fileira deslizante (celular),
  Em alta, Hall da fama, Enquetes, Destaques, Negócios, Comunidade, Perto, Sugestões. "Top 20 da internet" NÃO foi feito:
  não há fonte de dados (seria inventar) — explicado a ele. **Mural da Comunidade refeito** (mural.html/js/css): topo com
  local, "Tudo de graça", busca (`#muBusca`: filtra na hora + `buscarNoServidor` com 3+ letras) e números reais; publicar em
  cartões que deslizam; regra amarela vira `<details>` "Como funciona"; "Perto de você" (`.mu-mini`, com posição); filtros com
  os 5 tipos sempre (zero esmaecido) + Ordenar Recentes | Mais perto (`#muOrdem`) numa barra fixa; cartão com "Novo" (<24 h) e
  distância na foto; vazio com Doar/Pedir/Trocar, "Ver em todo o Brasil" e "Convidar alguém". perto.js: "1000 m" virou "1 km".
  Testes `t-explorar-alta.mjs` (19), `t-mural-novo.mjs` (14).
  **Sem emojis na Comunidade (pedido dele, mesmo PR):** `iconeCom(k)` em comunidade-cartao.js (SVG de traço: presente, setas,
  mão, cama, lupa, coração) no lugar de `CAT_COM.emoji` (removido) no Mural (tipos, filtros, etiquetas, foto sem imagem, Perto de
  você, vazio) e nos cartões `.cm-mini` do Início/Explorar.
- **Sugestões no Diário, Online agora e Em alta/Hall mais inteligentes (10/11/2026, PR depois do #182, sem regra nova):**
  pedido dele (prints). `montarSugestoes(alvo, {max, aoEsvaziar})` exportado do explorar.js (`listaSugestoes`: 5 min, rede +
  seguidores + `pessoasRecentes`; motivos Segue você > Seguido por X (foto da ponte) > Online · cidade > Em cidade > Online agora
  > Novo por aqui; X = `hf-sug-dispensados`). Cartão novo `.sug-cartao` (capa `fotoCapa` ou degradê, foto com bolinha verde,
  selo, @, motivo em pílula, Seguir); com 1–2 sugestões vira linha larga `.sug-linha` (`.sug-poucas`), com 3+ trilho `.sug-trilho`.
  Diário (feed.js `blocoSugestoes`, `.feed-sug` com "Ver tudo" → Explorar): depois da 4ª publicação de verdade (o cartão "em dia"
  não conta), uma vez por lista, só em Principais/Seguindo sem filtro; a cópia rápida e as 4 primeiras não sugerem
  (`sugNaLista = true`). Explorar: "Ativos recentemente" SAIU (`#titPessoas`/`#listaPessoas` só com busca). **Em alta** só com as
  publicações (# e lugares dos flashes NÃO contam; só aparecem no Flash e em "Nos flashes agora" da página do assunto): nota por
  recência (2 dias) × região × estrelas (log), 2 melhores por pessoa cheias e o resto ¼, mais pessoas = mais nota (1 pessoa ×0,6),
  # iguais sem acento e lugares a ≤800 m juntos, "Novo" (<24 h, 2+ pessoas) e "↑ Subindo" (hoje > ontem ×1,5), miniatura da
  melhor foto do assunto; repinta quando as estrelas chegam. **Hall da fama**: abas Semana | Hoje | Melhor média (≥5 notas, média
  puxada para 3,5 com peso 8), 5 melhores publicações por pessoa, miniatura da melhor ao lado, "faltam N estrelas para o Nº";
  títulos com ícones SVG (sem emoji). **Mensagens → Online agora** (`lerOnline`/`pintarOnline` em mensagens-app.js): 1 consulta
  `perfis_publicos` ultimoAcesso ≥ agora−10 min (limit 80, relida a cada 2 min com a página à vista). **A fileira `#onlineAgora`
  fica no "+" (Nova conversa, pedido dele: NÃO na lista de conversas)**: todos os online, contatos (conversas + quem você segue,
  cache `seguindo-<uid>`) primeiro; a lista embaixo vira "Pessoas no Help Floripa" sem repetir. Na lista de conversas só a
  bolinha verde `.conv-item.on`. Quem esconde o próprio online não
  vê o dos outros. Testes `t-sugestoes-online.mjs` (16), `t-explorar-alta` (flash não conta).
- **"+" como no X, marca nova e deslize sem emenda (10/11/2026, PR depois do #183, sem regra nova):** prints dele (X).
  Diário/Explorar: o lápis do topo saiu (`.topo-espaco` no lugar) e o `#btnComporFeed` virou `.fab-criar` (redondo, azul,
  embaixo à direita, acima da barra; translúcido `.rolando` enquanto a página rola). **Marca** `.marca` em Saira Black
  itálico (`fonte-marca.woff2`, SIL OFL em `fonte-marca-OFL.txt`, `@font-face "HF Marca"` no fim do rede.css e do
  categoria.css e no rede.html), apertada, cores de sempre. **Deslize:** Diário ↔ Explorar (mesmo quadro) mostra a outra aba
  DE VERDADE ao lado (`window.__hfPreviaAba(k)` em feed.js: seção `position: fixed` na rolagem em que estava; `scrollDaAba`
  guarda a rolagem de cada aba) — antes era o painel com ícone e nome (`.df-painel`, ainda usado fora disso); entre as
  outras abas o topo fica PARADO (rede-app.js `copiaDoTopo`: cópia do `header.topo` dos dois quadros na casca, com os
  `<use>` trocados pelo desenho, a da aba que entra aparece por cima; Diário, Comunidade e Perfil têm o mesmo topo).
  Sem barra de rolagem nas abas da rede (quadro-rede.js; o "tracinho" cinza na beirada). **Explorar sem cores sobrando**
  (pedido dele): classes de negócio em grade 3 × 2 (antes fileira cortada), ícones em vidro escuro, só o nome no celular;
  Em alta sem ouro/prata/bronze, "Subindo" em texto cinza, "Novo" em azul; Hall da fama com coroa dourada só no 1º.
  Teste `t-x-transicoes.mjs` (14). `saida/fotos-pub/*.jpg` dos testes podem ser geradas com PIL (qualquer JPEG serve).
- **Em alta/Hall com LED, abas pretas, Comunidade neutra e tema do Mensagens (10/11/2026, PR depois do #184, sem regra
  nova):** prints dele. Classes do Explorar com "luz de LED" na cor da classe (`strong::after` + ícone com brilho, `--c`).
  **Em alta** (explorar.js): `ALTA_MAX = 100`, `altaVer` 5 → 20 → 100 ("Ver o Top N"); filtro compacto `seletorEscopo()`
  Brasil · UF · cidade (`escopoAlta`, `hf-alta-escopo`; `regiaoNome`/`doEscopo` pela `autorUf/autorIbge` da publicação; vale
  também no Hall); tipo em ícones (`.alta-tipos`: Tudo/#/lugar); posição com luz (1º dourado, 2º prata, 3º bronze), `.alta-mov`
  ▲N verde / ▼N vermelho / – / "novo" comparando com o ranking de 24 h atrás (`contarAssuntos(lista, agora)` só com as
  publicações até ontem), filete verde/vermelho na linha (`.sobe`/`.cai`), "Subindo"/"Caindo", estrelas douradas.
  **Hall da fama** refeito: `.hall-lider` (faixa com coroa, "1º", foto com anel dourado, @, melhor publicação e 4 números) +
  2º–10º em linhas `.hall-linha` com barra proporcional ao líder. **Fundo preto** nas abas no tema escuro
  (`:root[data-theme=dark]:has(#barraRede)` em rede.css: bg #000, panel #111; mensagens.css e rede.html também).
  **Comunidade (mural.css) neutra:** fim dos degradês; cor do tipo só em ícones/pontos; botões principais claros sobre escuro.
  **Tema:** o Mensagens não escutava a troca de tema feita em outra aba/quadro (`storage` em mensagens-app.js; menu.js
  também). Testes `t-explorar-alta` (atualizado, 22), `t-tema-rede.mjs` (5).
- **Cabeçalho da publicação, marca Ponte com a ponte e filtros (17/11/2026, PR depois do #234, sem regra nova):** prints dele.
  Cabeçalho (`cartaoPost` em feed.js): linha 1 = nome (`.pc-nome`) + selo de verificado (`.pc-selo`, `perfis_publicos.verificado`)
  + "· 3 h" (`.pc-tempo`); linha 2 (`.pc-l2`) = "@nick" (`.pc-nick`) e, com local, "· alfinete Local" (o local encurta, o @ fica).
  `.sub-linha` saiu. Topo do Diário (`#marcaTopo`): `.mp-arte` = ponte do logo COM a água, preta no claro e branca no escuro, NUNCA azul (pedido dele; `logo-ponte-marca.webp` =
  estrutura + ondas engrossadas numa máscara só, na cor do texto) + "Ponte" em cursiva + fio fino embaixo (`::after`; cópia do topo
  no rede.html). Filtros: Textos, enquetes e perguntas numa classe só (`TIPOS_FEED` tudo/reels/textos "Textos e enquetes").
  Chamadas: duração em cronômetro "1:05" (`cronometro` em mensagens-app.js; "1 min 05 s" era cortado pelo botão de ligar).
  Rosinha do duo na bolinha da foto das publicações (`.pc-av .pc-rosa`, `temDuo` em feed.js: 1 consulta de `vinculos` aceitos por
  autor, 30 min em sessionStorage; não aparece com `duoCapa: "ocultar"`). Teste `t-cabecalho-post.mjs` (16). `t-auditoria-diario` para na linha 113 (# dentro do texto, foram para o rodapé no #226).
- **Varredura das regras, item 8: Diário, o último (23/12/2026, PR depois do #371, MUDA REGRAS e as funções horaCerta, perfil, planos, roubos e suporte — não publicadas;
  9 partes, 1474 testes; sem app novo):** `diario.criadoEm` é a hora do servidor; nome e foto de publicação, comentário e republicação são vazios ou os do **perfil público**
  (`soDoMeuPerfil` na regra; no site, `autorAgora()` do rede.js: **gravação nova que leva o nome da pessoa = usar ele, nunca `dados.nome`**). "Publicar agora" (`agendadoPara`) só na agendada antiga que ainda
  não saiu; id que já teve estrelas não se reaproveita. Todo link do Storage nas regras e nessas funções agora exige o bucket do site (escrito nelas: trocou de bucket =
  mudar lá). `publicarAgendada` lê o perfil público sozinha. A enquete com tudo junto passou do limite de 1.000: a criação virou `publicacaoNovaOk(d, postId)` com `d` numa variável
  (`request.resource.data` repetido gasta muito). O nome guardado no Flash continua sem conferência (o visor mostra o do perfil). Teste `t-diario-nome.mjs`.
- **Rede social primeiro (pedido dele, 26/12/2026; a área 3, Meus negócios e planos, fica para depois).** Ordem, um PR por área: Diário → Explorar → Comunidade → perfil e Meu diário de outra
  pessoa → Notificações → Flash e Vídeos. **Diário compacto (sem regra, função nem app novo; bloco no fim do rede.css):** publicação de ponta a ponta no celular (cartão com moldura só no computador); 5 ações numa linha
  só com ícone e número ao lado (nome só para o leitor de tela, `.rot`; não vale para os Vídeos, `.reel-lado`); sem nota = só as estrelas; menus ⋯, Compartilhar e filtro sem explicação; comentário num campo só
  (`.cf-campo`: foto, áudio, figurinha dentro; o enviar redondo aparece quando há o que publicar); "Enviar para" lê os perfis em lote; Nova publicação sem o selo "Publicando no Diário", sem dica e sem moldura.
  Teste `t-diario-enxuto.mjs [360|390|pc] [claro]`.
  **Publicar (pedido dele com prints, 26/12/2026): o "+" abre SEMPRE o formulário; a galeria só ao tocar em "Escolher as fotos/o vídeo" ou Imagem** (o começo nativo do `criar-nativo.js` ficou só no Flash).
  Tipos em pílula clara (preta no tema claro), a foto/vídeo/enquete/pergunta antes do texto (`#folhaPublicar[data-tipo]`, `order` no rede.css), cores neutras, Ajustes com o detalhe fechado, Agendar com dia e hora do site,
  modelos de texto só no tipo Texto. Teste `STORAGE=1 t-publicar.mjs [claro]` (os 5 tipos e as 8 ferramentas até a gravação).
  **Marca da rede social = "Uni" (26/12/2026, ele propôs: "Uni com o U da Uni-lux com a estrela"; no lugar da ponte):** SVG dentro do feed.html (`.marca-uni`: U laranja com a estrela, "ni" na cor do texto; o desenho é o da foto da Uni-lux
  no GitHub). **Abas do Diário em texto, embaixo da marca (print dele do TikTok):** Para você · Seguindo · Amigos · Vídeos · Textos (`ABAS_DIARIO`, `#abasDiario [data-dia]` no feed.js); saíram "Principais ▾" e os ícones, NÃO voltar. A faixa some e volta com o
  topo. A bolinha do seu flash tem sempre o mesmo tamanho (a fileira baixinha `so-meu` saiu). Teste `t-marca-uni.mjs`.
  **Coração no lugar das estrelas na rede social ("Faça", 26/12/2026); estrelas SÓ nos negócios.** Um toque curte, outro tira; toque duplo na foto curte (coração grande, nunca tira). `botaoCurtir`/`barra.curtir` no rede.js, `coracaoNaFoto`, `abrirQuemCurtiu` (só o
  autor: tocar no número ou ⋯ → Quem curtiu). Sem regra nova: curtir grava nota 5 em `curtidas`, descurtir apaga, e as notas antigas de 1 a 5 contam todas como 1 curtida (vale o `total` do `diario_notas`). No Flash a curtida continua em `reacoes.curtiu` (o cartão "⭐" antigo aparece como "Curtiu o
  seu flash"). O texto da notificação do celular depende do deploy de `functions:pushEstrelas`. Hall da fama sem "Melhor média". Testes `t-diario`, `t-feed`, `t-coment`.
  **Barra da publicação (print dele, 26/12/2026: "organize essa parte de baixo"):** curtir · comentar · republicar · enviar juntos à esquerda, compartilhar · salvar à direita; cada
  ícone sempre no mesmo lugar, com ou sem número (não voltar ao `space-between`).
- **Comentários, Flash com um começo só, zoom, janela por cima no app, barra fixa e publicação com um desenho só (26/12/2026, prints dele; PR depois do #398; sem regra nem função nova; APK novo):** (1) Comentários no estilo da rede: coração à
  direita com o número, um toque = curte/tira, segurar o coração = escolher emoji, segurar o comentário = opções; o teclado não abre sozinho. (2) **Flash:** "Seu flash", gesto, configurações e ⋯ passam TODOS por `novoFlash()` (câmera do app). O editor
  ainda é o da página: ele pediu nativo (PR próprio). (3) Configurações da conta com Celular, E-mail e Nascimento (só preenche uma vez). (4) **"Vidro" (`v: 3` do TelasPlugin):** janela da página (duo, comentários, publicar) abre com a tela do app parada atrás
  (`html.app-vidro`; precisa de `color-scheme: normal !important` no quadro e na casca); era a troca das duas telas que fazia o duo piscar e a letra mudar. (5) Abas do Diário embaixo do flash: testado e DESFEITO ("deixa como antes"): ficam embaixo da marca, em cima do flash. NÃO mover de novo. (6) **Zoom** em toda foto (`zoom-foto.js`; no app `ZoomFoto.java`); `data-sem-zoom`
  tira. (7) **Barra de baixo sem sumir:** `#barraCasca` já vem no HTML do rede.html e o avatar fica no aparelho (`hf-barra-av`). (8) **`corpo-post.js` `corpoDaPublicacao` = o ÚNICO desenho do corpo da publicação** (Diário, tela da publicação, lista do perfil, prévia ao segurar): mudar só lá.
  Texto com imagem: foto inteira de ponta a ponta e o texto embaixo (sem aspas, barra azul nem corte: NÃO voltar). A folha antiga `#folhaPost` saiu. (9) **Números juntos:** `adiantarNumeros(posts)` lê curtidas, comentários e republicações da lista de uma vez, e o último número conhecido (3 dias) entra no
  primeiro desenho. Lista nova de publicações = chamar antes de desenhar as barras. Testes `t-pub-igual [claro]`, `t-zoom`, `t-barra-fixa`, `PerfilNoAparelhoTest#vidro`, `DiarioNoAparelhoTest#zoom`. O WebView do Android virtual cai: a janela por cima foi testada com uma janela comum.
  **Formulário coberto pelo Diário e "Confirmar navegação" (26/12/2026, prints dele; PR depois do #402; só site, e o voltar melhor com APK novo):** com uma janela da página por cima (vidro), o teclado mudava o tamanho e `P.mostrar` trazia a tela do app para a frente: **nunca chamar
  `mostrar` com `vidro` ligado**. Janela que PERGUNTA em vez de fechar mantém o passo dela (`history.go(1)`) e a pergunta fica sem passo (`perguntas` em voltar.js): passo criado sem toque na página é pulado pelo Android e o voltar saía dela. No app, publicar não usa mais o `beforeunload` (já fica guardada). Teste `t-publicar-teclado.mjs`.
  **Editor de fotos novo e até 20 fotos por publicação (26/12/2026, pedidos dele; PR depois do #403; MUDA REGRAS — não publicadas; 1494 testes; sem função nova; APK novo):** `editor-imagem.js` refeito, UM para tudo (publicação, perfil, capa, negócio, pet, chat): Cortar (formatos, Inteira, girar, espelhar, endireitar), Filtros (com força) e Ajustar
  (Auto + 9), várias fotos no mesmo editor (`editarFotos`), segurar mostra a original, "Em todas". A original e o que foi feito nela ficam em `edicoes` (rede.js): tocar na miniatura do formulário reabre; segurar e arrastar muda a ordem. Cor e luz em `combinar` (filtros-foto.js; GPU e reserva). Preto nos dois temas, sem texto de explicação. `MAX_FOTOS = 20`: com
  as regras antigas, mais de 4 avisa e não publica. Pizza até 6; grade mostra 9 e mosaico 5 com "+N"; no app só as fotos de perto ficam abertas (`naFaixa` em MsgCartao). Fotos do rascunho automático no banco do aparelho (`fotos-guardadas.js`); rascunho que não cabe sobe as fotos. Testes `t-editor-fotos.mjs` (editor | STORAGE=1 muitas), `DiarioNoAparelhoTest#vinte`.
  **Abas do Diário sem engasgo, baralho no dedo e "voltar" de vez (27/12/2026, prints dele; PR depois do #404; sem regra nem função nova; APK novo):** (1) Trocar de aba jogava fora os cartões e lia tudo de novo. Agora cada aba já vista fica guardada inteira (`prontas`, `guardarAba`/`voltarAba` em feed.js), volta na mesma rolagem e é
  relida por trás depois de 4 min; cartão igual não é montado duas vezes (`cartaoDe`). Mexeu numa publicação = `mexeuNaPub(id)` (rede.js). **No app quem anda no gesto é a lista dele** (`lados`, `TelaRetrato.sair/vir`, plugin `v: 4`); a página só faz o do Flash. (2) Baralho: a carta segue o dedo, 0,6 s no toque (`pub-modelos.js` e `MsgBaralho.java`, mesmas contas:
  mudar nos dois); em baralho e fileira de fotos o dedo nunca troca de aba. (3) **Página que não é aba (loja, presente, Help, notificações, perfil...) abre POR CIMA** (`S.abrirPagina` no rede-app.js): a de baixo fica como estava. Link comum já faz isso sozinho; no código usar `irPagina(url)`/`abrirPorCima(url)` (quadro-rede.js), **nunca `location.href`**.
  Testes `t-abas-diario` (`medir`), `t-baralho`, `t-voltar-direto`, `DiarioNoAparelhoTest#baralhoDedo` e `#abas`.
  **Explorar refeito, também no app (27/12/2026, PR depois do #407; sem regra nem função nova; só site):** abas em texto em cima (Para você · Em alta · Negócios · Enquetes · Comunidade; o dedo para o lado troca; cada uma só lê o que é dela ao abrir). Para você = 6 categorias em ícones
  redondos neutros + grade de ponta a ponta sem fim (de 9 em 9 uma grande; segurar = a mesma prévia do Perfil, `previa-pub.js`). Em alta = linhas (posição, foto do assunto), pílulas Tudo · Hashtags · Lugares · Pessoas (o antigo Hall da fama) e "Brasil ▾" com a explicação dentro do menu. Enquetes = o cartão do Diário, vota ali.
  A busca é uma tela por cima (`#expBusca`, botão `#btnBuscaExp`). Saíram, NÃO voltar: cartões coloridos das categorias, textos de explicação, filtros da grade (Vídeos e Textos são abas do Diário), categorias repetidas na lateral do computador. **Duas telas do app na mesma página:** `nome` do `ligarTelaNativa` pode ser função
  (diario | explorar); cada uma guarda o que já mandou (`outras`). Testes `t-explorar`, `t-explorar-alta`, `t-explorar-nativo` (dados: `dados-explorar.mjs`; limpar depois, os outros contam publicações) e `DiarioNoAparelhoTest#explorar`.
- **Diário e Explorar reabrindo (02/01/2027):** a cópia do aparelho só era gravada com a lista completa (mais de 6 s na 1ª vez): quem saía antes perdia a abertura rápida; agora grava já com as 4 primeiras. Publicação sem curtida era perguntada de novo a cada abertura e segurava a lista (`rn:` em `lerResumosEstrelas`). Explorar abre com a cópia e troca por trás só se a pessoa não rolou. 1,2–3 s → 0,2–0,4 s. Teste `t-paginas-rapidas.mjs diario`.
