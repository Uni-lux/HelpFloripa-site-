# Histórico: Perfil, Meu diário, duo e Configurações da conta
<!-- Não ler inteiro: python3 .claude/skills/economia/economia.py buscar "palavra" --area perfil -->

- **Perfil enxuto (12/11/2026, PR depois do #200, MUDA 1 REGRA — não publicada; 21 partes, 1040 testes):** pedido dele
  ("moderno, completo, compacto, só o necessário e o resto se a pessoa ativar"). Ordem do cabeçalho (`tplPerfil`): capa mais
  baixa (trocar capa = só o ícone `.so-icone`), foto 96 px, nome, @ · cidade, bio (2 linhas) → números numa linha sem cartão
  (`.pf-stats` flex) + ícone das estatísticas (`data-stat="insights"`, `i-graf`) → ações (seu: Editar perfil · Compartilhar ·
  ⋯ `#meuPerfilMais`; dos outros: Seguir · Mensagem · ⋯) → negócios em pílulas (sem o "Novo" tracejado e sem a pílula de
  visibilidade) → destaques só quando existem (stories.js: "Novo" só depois de ter 1; `novoDestaque`/`abrirArquivo`
  exportados). Saíram do corpo: cartão "Estatísticas do perfil", chip do selo e o botão Social — tudo no ⋯ (`menuMeuPerfil`:
  O que aparece no perfil, Estatísticas, Social, Novo destaque, Arquivo do Flash, Meus negócios/Criar, Pedir o selo,
  Configurações). **O que aparece** (`personalizarPerfil`): Cidade, Avaliação, Atalhos dos negócios e Destaques do Flash →
  `pref_publicas.negociosNoPerfil` + `pref_publicas.perfil {cidade, nota, destaques}` (regra nova; `prefPublicas`/`salvarPref`/
  `aplicarPref` em usuarios-app.js; vale para quem visita e no seu perfil também). Sem as regras: avisa que vale depois da
  publicação. Teste `t-perfil-enxuto.mjs` (13).
- **Perfil organizado + links do perfil (13/11/2026, PR depois do #215, MUDA REGRAS — não publicadas; 23 partes, 1174
  testes):** prints dele. Sem o "+" na foto de perfil (novo flash fica no Diário e na foto grande), bio inteira (sem corte),
  **sem a média de estrelas no perfil pessoal** (só nos perfis de negócio; `data-stat="nota"`, `pintarNotaPerfil` e
  `abrirAvaliacoes` saíram; "Avaliação" saiu do "O que aparece"), botões de 34 px (Editar perfil em ciano suave, sem
  ícones), estatísticas num quadradinho com borda, @ do topo limpo (Sora 600, "@" cinza, selo se verificado).
  **Links** `links-perfil.js` (sem deps): Instagram e WhatsApp em ícones redondos monocromáticos embaixo da bio
  (`.pf-links`, `data-el="links"`; cor da marca só no hover), cada um com quem pode ver → `contatos_perfil/{uid}_{tipo}`
  {uid, tipo instagram|whatsapp, valor, ver todos|seguidores|ninguem, em} (regra: get só se pode ver — seguidores =
  `relacoes/{eu}_{uid}` existe —, bloqueio esconde, list proibido) + cópia em `usuarios.linksPerfil`. Editor: seção "Links no
  perfil" no Editar perfil (`#edInsta`/`#edWhats` + `#edInstaVer`/`#edWhatsVer`; `limparInstagram` aceita link/@,
  `limparWhatsapp` põe o 55); no seu perfil "+ Links" (sem links) ou "+" (com links) e cadeado no ícone que não é para
  todos; ⋯ "Links: Instagram e WhatsApp". Sem as regras: grava só na conta e só o dono vê (avisa). Conta apagada: conta.js e
  limpeza-conta apagam. Teste `t-perfil-organizado.mjs` (15).
- **Perfil como nas redes (13/11/2026, mesmo PR #216, MUDA REGRAS — não publicadas; 23 partes, 1180 testes):** prints dele
  (Instagram/TikTok). Números (publicações · seguidores · seguindo, minúsculos) AO LADO da foto (`.pf-linha-av` no `tplPerfil`;
  o ícone de estatísticas saiu, fica no ⋯). Sem bio ou sem redes o perfil fica limpo (sem "+ Adicionar uma bio" nem "+ Links";
  edita-se em Editar perfil). **Pronomes** (select + "Outro…", ≤24) ao lado do nome e **profissão/ramo** (≤40, sugestões em
  `#edProfissoes`) em cinza embaixo → `pref_publicas.pronomes/profissao` + cópia em `usuarios` (sem as regras só você vê;
  `aplicarPref` pinta `data-el="pron"`/`"prof"`). **Redes:** `links-perfil.js` com instagram, whatsapp, tiktok, x, youtube
  (`montarEditorLinks` gera as linhas `#edLink-<tipo>`/`#edLinkVer-<tipo>` em `#edLinksLista`; `limparTiktok/X/Youtube`
  aceitam link ou @). **Abas:** Publicações (fotos, textos e enquetes juntos; enquete/caixa sem foto = `miniModelo`) ·
  Vídeos · **Republicados** (`buscarRepublicados`: `republicacoes` uid + criadoEm → diario; tile com o selo de quem publicou,
  abre como `_marcacao`) · Salvos; Textos e Marcados saíram (`desenharTextos`/`buscarMarcacoes` apagados). Perfil de outra
  pessoa: topo de app `.pp-topo` (voltar · @nome + selo · compartilhar `#ppCompartilhar`), o @ não repete embaixo do nome.
  Teste `t-perfil-organizado.mjs` (17); `t-perfil`, `t-voltar`, `t-social2`, `t-tipos-pub`, `t-perfil-enxuto` atualizados
  (`t-perfil` "toque duplo no texto" e `t-social2` "gravou agendada" já falhavam antes).
- **Redes do perfil organizadas (14/11/2026, PR depois do #218, MUDA REGRAS — não publicadas; 23 partes, 1188 testes):** prints
  dele. Números ao lado da foto sem corte ("publicações" inteiro: `flex: 1 1 auto`, 12 px, nowrap). `links-perfil.js` (v=3): 9 redes
  `TIPOS_LINK` instagram, whatsapp, telegram, tiktok, kwai, youtube, facebook, x, linkedin (`limparTelegram/Kwai/Facebook/Linkedin`;
  Facebook por número = `profile.php?id=`; LinkedIn guardado codificado). Quem vê: **Todos · Seguidores · Amigos** (= vocês se
  seguem; `ninguem` antigo vira Amigos no editor). **LinkedIn na profissão** (`pintarProfissao`: ícone + profissão + seta, abre o
  LinkedIn; sem profissão mostra "LinkedIn"); fica fora da fileira. Fileira: até 5 ícones, com mais vira 4 + "+N" → lista
  `abrirRedes` (`.plr-fundo`, nas CAMADAS do voltar.js). Editor: cada rede num cartão `.ed-rede` (ícone · nome + campo · pílula
  de quem vê, grade que cabe em 360 px — antes passava da tela), Instagram/WhatsApp/TikTok sempre e as outras pelos botões
  `.ed-rede-add`; LinkedIn em `#edLinkedin` embaixo da profissão. `pref_publicas.redes` (lista dos tipos, regra nova) faz o
  visitante ler só as redes que existem (`lerLinks({redes})`; sem o campo lê as 9). Regras: tipo + valor num regex só;
  get de `amigos` exige as duas `relacoes`. Teste `t-perfil-organizado.mjs` (23).
- **Perfil e Social elegantes (14/11/2026, PR depois do #219, MUDA REGRA — não publicada; 23 partes, 1190 testes):** prints
  dele. Capa **3:1** igual no seu perfil e no de quem visita (`.pf2 .pf-capa` aspect-ratio, sem o escurecido embaixo no
  escuro), perfil sem cartão também no claro. **Rosinha: bolinha branca com a flor vermelha (ele disse que está perfeita,
  NÃO mudar)**; a fotinho do duo virou cartão de vidro ao lado (`.pf-duo-bolha`, "Duo · Akai Ito" + nome em `.nm small/b`).
  Negócios no perfil em cartões de 2 linhas (nome · tipo na cor da classe). **E-mail de contato** nas redes (`email`,
  `limparEmail`, mailto, padrão Seguidores; regra no regex de `contatos_perfil`). Publicações da grade: **segurar** =
  prévia grande (`abrirPreviaPub`, `.pp-previa` nas CAMADAS do voltar.js: Abrir, Salvar, Compartilhar, Copiar link);
  **tocar** = lista rolando (`abrirFeedPerfil`/`itemFeed` na folha `#folhaFeed`, abre na tocada, barra de estrelas e vista só
  quando aparece, ⋯ com Editar/Estatísticas/Comentários/Apagar ou Denunciar; `apagarPublicacao`/`denunciarPublicacao`
  servem a folha antiga também). Social refeito (topo de app voltar · "Meu social"/@ · "+", cabeçalho sem cartão, números em
  pílula, duo em vidro rosado, grupos com etiqueta; preto no escuro). Configurações e Notificações com topo de app
  (`.topo.topo-app`, `a[data-voltar]` volta pela história no rede.js) e subtítulo `.sub-pagina`; slogan da marca sem quebrar
  (`.marca small` nowrap). Brecha anotada em `_regras/REGRAS-PENDENTES.md`: a visibilidade do Social só vale no app.
  Testes `t-perfil-social.mjs` (19, precisa de `dados-perfil.mjs`), `t-perfil-organizado` e `t-perfil` atualizados.
- **Perfil e Social, 2ª versão (14/11/2026, mesmo PR #220, sem regra nova):** pedido dele. Negócios do perfil voltaram a
  ser **bolinhas** (54 px, anel fino na cor da classe, nome e tipo embaixo; NÃO usar pílula/cartão) e a fotinho do duo virou
  bolinha pequena (42 px, anel rosa fino, nome numa etiqueta escura discreta) acima e à direita da rosinha. **Página Social
  refeita do zero — "Constelação"** (social.html): céu escuro (também no tema claro) com a pessoa no centro e as conexões em
  órbita (`desenharCeu`: duo no alto, os outros espalhados pela ordem dos grupos, raios na cor do grupo, pendentes
  tracejados), nome + "N conexões" (abre a lista), filtros fixos com contagem (`desenharFiltros`, apagam o resto no céu),
  cartão **Akai Ito** com o fio vermelho animado e o coração (`desenharDuo`), grupos em **cartões-retrato** que deslizam
  (`desenharGrupos`, "Adicionar · N vagas" para o dono) e o painel de privacidade. Mapa antigo (`desenharMapa`, vagas) saiu.
  `t-perfil-social.mjs` (21). **3ª volta (pedido dele):** o FORMATO do painel e a capa voltaram ao de antes (no claro o perfil
  fica no cartão arredondado com margem; capa `clamp(140px, 36vw, 220px)`, sem o 3:1) — só a organização de dentro é nova.
  Lista de publicações: fotos/vídeos no `.post-midia` do Diário e texto com imagem em `.pfd-casada` (antes o cartão casado
  ficava com a foto encolhida e faixas pretas); `.post-midia:has(> .casada)` sem fundo preto na folha da publicação.
- **Painel igual em tudo, cidade no mapa, telefone e fio do duo (14/11/2026, PR depois do #221, sem regra nova):** prints dele.
  O cartão arredondado do perfil vale também no tema escuro (#101214 com borda fina, `--pf-fundo` igual) e no perfil de quem
  visita (`#ppCabecalho` com recuo de 10 px). A cidade embaixo do nome é link para a CIDADE no Google Maps (nunca o endereço).
  Telefone do Editar perfil no padrão `(48) 99999-9999` (`formatarTel` em usuarios-app.js; tira o +55 do cadastro antigo; avisa
  se faltar DDD). Para que serve (explicado a ele): privado, a equipe usa para falar com a pessoa (botão WhatsApp na ficha do
  painel), achar contas ligadas (mesmo telefone) e a senha forte recusa senha com o telefone. Fotinho do duo: logo acima e à
  colada na rosinha (logo ao lado e acima, nome em cima; o fio pontilhado foi tirado a pedido dele). Borda do painel no escuro
  continua a suave (a branco gelo foi desfeita). Prévia ao segurar a publicação sem faixas pretas (`.ppv-midia` na cor do cartão).
  **Social = sistema solar** (social.html `desenharCeu`/`girar`): a pessoa é o Sol (coroa dourada `.sol .coroa`), cada grupo
  numa órbita elíptica inclinada (Amor mais perto → Trabalho), pessoas girando por requestAnimationFrame (vale com animações
  desligadas), atrás do Sol ficam menores/apagadas (`--longe`, z-index), encostar o dedo segura o giro (1,5 s depois volta);
  filtros não grudam mais no topo e `#conteudo` com `minmax(0, 1fr)` (o cartão Akai Ito passava da tela).
  **2ª versão (mesmo PR #223):** Sol menor (62 px) com raios girando (`.sol .raios`), órbitas com a mesma inclinação (`INCL` 0,36,
  `TILT` −9°) desenhadas em 2 SVGs (metade de trás tracejada atrás do Sol `#orbitaSvg`, metade da frente com brilho
  `#orbitaFrente`), todos giram juntos e espaçados (`VEL`, ângulo inicial por posição na lista: nunca um em cima do outro),
  canvas `#ceuEstrelas` com estrelas piscando e estrela cadente (`prepararEstrelas`/`pintarEstrelas`), fundo de espaço com
  nebulosas. Cartões dos grupos pequenos (`.retrato` 100 px: foto redonda com anel da cor, 1º nome, papel em pílula;
  "Adicionar · N vagas" em 2 linhas). Prévia ao segurar: foto com cantos de 18 px e respiro dos lados.
  **#hashtags no rodapé (pedido dele):** pequenas (12 px), sem pílula, num tom discreto, no fim da publicação (`.post-tags`
  no Diário; no perfil `rodapeTags` em usuarios-app.js usa `partesDoTexto`: o texto com imagem e o texto da lista ficam sem as #).
  Opções da enquete na grade do perfil sumiam no tema claro (`.mm-op` com `color: var(--text)`).
- **Hashtags no rodapé, duo no lugar da rosinha e Social em coração (14/11/2026, PR depois do #224, sem regra nova):**
  pedido dele. `texto-pub.js`: `MAX_TAGS = 5` e `MAX_TAG_LEN = 24` (a hashtag mais longa é cortada; o formulário avisa) e
  `rodapeHashtags(tags, {classe})` = rodapé único (`.hf-tags n1..n5`: "#" num quadradinho + etiquetas pequenas com pontinho;
  até 3 numa linha, 4 = 2+2, 5 = 3+2, "…" se não couber) usado no Diário (`etiquetasTags`), no perfil (`rodapeTags`) e na
  prévia ao segurar (texto e legenda sem as # misturadas). `tagsDoTexto` (rede.js) usa `hashtagsDe`. Bolinha do duo abre
  EXATAMENTE no lugar da rosinha (a rosinha some por baixo), nome numa etiqueta pequena embaixo. **Social: o sistema solar
  saiu ("brega")** → painel romântico: a pessoa no centro de um coração pontilhado, conexões no contorno (duo na curvinha de
  cima, fio vermelho), fios finos na cor do grupo com uma gotinha de luz correndo, todos flutuando de leve (rAF), halo do
  centro batendo como coração, estrelas + coraçõezinhos subindo no fundo. Cartões dos grupos 4 por linha (`.retrato`
  `calc((100% - 24px)/4)`, máx. 140 px). Teste `t-perfil-social` (21).
- **Social em radar futurista + duo em gaveta (14/11/2026, PR depois do #225, MUDA 1 REGRA — não publicada; 23 partes, 1191
  testes):** pedido dele ("tira o romântico, algo futurista que impressione"; NÃO voltar ao coração/sistema solar). social.html:
  radar escuro (também no claro): núcleo com a foto e 3 anéis de HUD girando (`giro.hud`), varredura de radar `#radar`
  (conic-gradient, uma volta a cada 5 s) que dá "ping" (`animate`) em quem ela alcança, conexões em 3 órbitas (`ANEL`: amor
  por dentro, família/amizades no meio, colegas por fora; `VEL` giram em sentidos opostos; a de dentro fica a ≥58 px dos
  anéis da foto), linhas de dados com degradê e pacote de luz, régua em volta, grade em perspectiva `.ceu-chao`, poeira de
  dados no canvas, cantoneiras, relógio real `#hudHora` e leituras por grupo `#leituras`; Akai Ito como feixe de energia
  vermelho com a rosinha no meio; cartões dos grupos com canto cortado e fonte de máquina (`--mono`). Fundo sem a ponte
  (sem autorização). **Duo no perfil** `duo-modo.js` (sem deps): `duoCapa` gaveta (padrão, sem o campo) | gaveta-fixa |
  clicavel (bolinha que abre) | foto (bolinha só para ver) | rosa | ocultar; `lerModoDuo` → {estilo, clique},
  `montarModoDuo`, `salvarModoDuo` (público com reserva gaveta→clicavel, gaveta-fixa/rosa→foto se as regras recusarem;
  rede.js `RESERVA_DUO` não deixa a reserva apagar o valor da conta), `duoDaConta`. Gaveta (`desenharDuoCapa` em
  usuarios-app.js, `.pf-duo-gaveta` no fim do rede.css): sai da rosinha (`--dg-x`, clip-path) por cima dos números, com foto,
  nome + selo, @ · cidade, bio (1 linha) e "Ver perfil"; X, tocar fora ou Esc fecham. Escolha: Social → "Seu duo no perfil"
  (`#duoModos`, 4 cartões com prévia animada `previaDuo` + chave "Tocar abre o perfil do duo"; `social.html#duoModos`) e
  Configurações (`#cfgDuoCapa` gaveta/bolinha/rosa/ocultar + `#cfgDuoClique`). Teste `t-duo-gaveta.mjs` (23); `t-perfil`,
  `t-avisos` atualizados.
- **Hashtags num símbolo, gaveta do duo com fotos e Social gótico (14/11/2026, PR depois do #226, sem regra nova):** prints dele.
  `rodapeHashtags` (texto-pub.js v=3): as # ficam guardadas num botão só `.hf-tags-btn` ("#" + número); tocar abre `.hf-tags-pop`
  com as hashtags em pílulas (links `feed.html?tag=`), tocar de novo/fora fecha. Gaveta do duo (`desenharDuoCapa`): agora desce
  da altura da capa (`top: -88px`) e mostra até 4 fotos recentes do duo (`fotosDoDuo`: 12 últimas do `diario` por autorId +
  criadoEm, sem `publico`/guardadas/escondidas/agendadas, 1ª foto de cada; lidas só na 1ª abertura; `.dg-fotos q1..q4`; tocar
  abre a publicação se o toque estiver ligado). Cor da gaveta: ele aprovou, NÃO mudar. **Social: tema gótico/vampiro elegante**
  (o radar saiu; NÃO voltar a radar/coração/sistema solar): veludo vinho com treliça dourada, arco ogival dourado duplo, rosácea
  de catedral girando devagar atrás da pessoa, medalhão com moldura dupla e 8 joias, conexões em medalhões com gema da cor do
  grupo e faixa com o nome (Cinzel), correntinhas douradas com brasa, luz de vela tremulando (`#vela`), brasas subindo e pétalas
  de rosa caindo (canvas), arabescos nos cantos, data em algarismos romanos (`#hudData`), nome em dourado e @ em Cormorant
  itálico, divisor com a rosinha. Fontes Cinzel + Cormorant Garamond pelo Google Fonts (Georgia de reserva). **O cartão Akai
  Ito, os filtros e os cartões dos grupos ficaram como estavam (ele aprovou: "não mexa").** Teste `t-duo-gaveta.mjs` (27).
- **Social no modelo dele (16/11/2026, PR depois do #227, sem regra nova):** ele não gostou do gótico e mandou um HTML de
  referência ("usa algo assim"). social.html refeito (NÃO voltar a gótico/radar/coração/sistema solar): cartão do perfil
  `#hero` (foto 72 px arredondada, nome + selo, @ · cidade, bio, Configurar/Compartilhar ou Ver perfil, números Conexões ·
  Seguidores · Seguindo — contagens reais por `getCountFromServer` em `relacoes`), cartão do duo Akai Ito (INTACTO, ele
  aprovou), "Conexões em destaque" (fileira `#destaques`, duo primeiro, "Adicionar" no seu), filtros com contagem `#filtros` +
  ordenar `#ordem` (Recentes | Nome A–Z | Ativos agora, online = `ultimoAcesso` < 10 min) e cartões `#rede .pessoa` (foto, nome
  + selo, relação · cidade, bio ou "Conectados desde...", etiqueta do grupo, Ver perfil · Mensagem — `garantirConversa` +
  `chat-gaveta.js`, ⋯ no canto só no seu social). Títulos em Manrope (Google Fonts), cores do tema do site (claro e escuro).
  Saíram o mapa em órbita, as vagas por grupo e as fontes Cinzel/Cormorant. Testes `t-duo-gaveta.mjs` (31) e `t-perfil-social.mjs`.
- **Social organizado (16/11/2026, PR depois do #228, MUDA REGRAS — não publicadas; 23 partes, 1210 testes):** prints dele.
  "+" do topo e "Adicionar" abrem a gaveta **Adicionar ao seu social** na própria página (busca `pessoas.js`, tipos por grupo,
  duo bloqueado se já tem um; antes ia para `usuarios.html?acao=social`). **Configurar** abre a gaveta "Configurações do Social"
  (`abrirConfig`: quem abre os perfis, os 4 modelos do duo `#duoModos`/`#dmGrade` com cartões novos e rádio, quem pode mandar
  presentes `pref_publicas.presentes`, SOS e pets com links); `social.html#duoModos` abre a gaveta no duo. **Cartão do duo
  refeito** (sem "Conectados pelo fio vermelho" e sem letra de máquina): Akai Ito + Editar, retrato dos dois, fotos com o fio,
  frase de vocês (ou uma da lenda `FRASES`, fixa por duo), dados Conheceram · Juntos há · No social. **Memória de cada vínculo**
  (`abrirMemoria`, também no ⋯ de cada cartão): `vinculos.conheceram/frase/retrato/memoriaEm/memoriaPor` (regra nova: um dos
  dois, vínculo aceito) + `vinculos_retrato/{id}` {foto JPEG ≤240 mil, por, em}; sem as regras guarda data/frase em
  `usuarios.socialMemorias` (só o dono vê). Cartão com retrato ganha a foto em cima. **Pets** (`pets` visíveis, `donoId in` +
  `visivel == true`; os seus todos) em bolinha pequena ao lado de cada dono (hero, duo, destaques, cartões) → lista e RG do pet.
  **Cuidado e proteção** (só no seu): SOS (quantos do social são avisados), Pets, Presentes. Cartões: Mensagem + perfil + presente
  (ícones; "Mensagem" só ícone em cartão estreito, container query); pedido recebido com Recusar/Aceitar. Visitante: Ver perfil ·
  Presente · compartilhar. Gavetas `.folha.aberta` + `[data-fechar]` (voltar do celular fecha), z 5000. Desfazer vínculo apaga o
  retrato; conta.js e limpeza-conta apagam `vinculos_retrato`. Teste `t-social-completo.mjs` (28); `t-duo-gaveta` atualizado.
  Interpretado "o restrito deles" como **retrato** (foto dos dois) — confirmar com ele.
- **Salão (16/11/2026, PR depois do #229, MUDA REGRAS — não publicadas; 23 partes, 1238 testes):** ideia dele: o Social vira
  também a galeria onde a pessoa apresenta a vida. social.html com abas **Salão | Conexões** (`#abasSocial`, `irAba`,
  `?aba=conexoes`; números do topo Momentos · Conexões · Seguidores tocáveis). Salão (`desenharSalao`): barra do dono (Momento com
  foto · Lembrança · Destaque do Flash), **Destaques do Flash** (`#dqf`, saíram do perfil; tocar = `feed.html?destaque=ID` →
  `abrirDestaquePorId` em stories.js, fechar volta; segurar = `usuarios.html?acao=editarDestaque&id=` → `editarDestaquePorId`;
  "Novo"/Arquivo = `usuarios.html?acao=destaque|arquivo`), **Em exposição** (fixados com foto, até 8, cartões grandes), o duo
  (Akai Ito), **Galeria** (fotos em grade, 1ª grande, filtro por categoria, cadeado no que não é para todos, "Ver todas") e
  **Linha da vida** (lembranças + fotos com data, por ano). Visor em tela cheia `.mv.foto-grande` (desliza, Expor/Editar/Apagar
  do dono). Editor `abrirEditorMomento` (tipo, foto ≤170 mil letras, título, história, quando, onde, 12 categorias com ícone,
  quem vê, com quem do social ≤10, pôr em exposição). "+" do topo no Salão = `abrirCriar` (4 opções), nas Conexões = Adicionar.
  `salao-base.js` (sem deps: `CATEGORIAS`, `VER_MOMENTO`, `relacaoCom`, `lerMomentos` uma consulta por "ver" permitido,
  `contarMomentos`, `lerDestaquesFlash`, `reduzirFotoSalao`, `salaoNoPerfil` = cartão "Seu salão"/"Salão de X" com 4 miniaturas
  no lugar da fileira de destaques do perfil; "O que aparece" → "Salão"). `salao.css`. Regra `momentos/{id}` (`podeVerMomento`,
  `momentoOk`). "Ninguém" no Social esconde só as conexões (o Salão segue o "ver" de cada momento). Ícones novos no icones-hf.js
  (aviao, livro, maleta, casa, bola, vela, foto, linhaTempo). Conta apagada: conta.js e limpeza-conta apagam `momentos`. Também:
  faltava o estilo base `.btn` no social.html (o Salvar da memória do PR #229 aparecia como botão do navegador). Testes
  `t-salao.mjs` (27); `t-social-completo`, `t-perfil-social`, `t-flash-destaques` atualizados.
- **Cartão do duo, Salão enxuto, Social compacto e Nova conversa (16/11/2026, PR depois do #230, MUDA 1 REGRA — não publicada):**
  pedido dele (protótipo HTML + prints marcados). `duo-cartao.js` (sem rede.js): `abrirCartaoDuo({fb, eu, dono, vinculo, perfil,
  podeAbrir, retrato, abrirPerfil, abrirPost, fotosDoPost})` = gaveta de baixo `.dc-fundo` (voltar.js fecha): topo escuro com o
  retrato dos dois de fundo (se tiver), as duas fotos ligadas pelo fio (SEM a rosinha no meio, pedido dele), "Ana & Bruno", desde
  quando + dias/meses de fio, frase, quem é (nome, selo, @, cidade, bio), fotos (Salão primeiro, depois Diário; até 5), números
  Momentos · Conexões · Seguidores e Ver perfil · Mensagem · Presente. Abre pela rosinha do perfil (estilo "gaveta" agora se chama
  **Cartão**; a gaveta apertada por cima dos números saiu, `fotosDoDuo` apagada) e pelo Akai Ito do Social. **Social:** topo numa
  linha (foto, nome, @, Configurar/Compartilhar em ícones; sem bio), números numa faixa fina, abas NÃO grudam por cima das fotos,
  Akai Ito numa linha (`.akai.compacto`, `#akAbrir` abre o cartão; lembretes "Data"/"Retrato" em pílulas), conexões em lista
  compacta (`.pessoa` em linha: anel do grupo, bolinha verde, papel + "visto há"/online, mensagem, ⋯; ordem: pedidos, online,
  último acesso; o seletor de ordem SAIU, pedido dele), Cuidado e proteção em 3 atalhos baixos. **Salão:** a Linha da vida SAIU
  (pedido dele) e criar lembrança também (antiga ainda se edita); `LIMITES_SALAO` {fotos 24, exposicao 8} (salao-base.js,
  conferidos no aparelho; as regras não contam documentos), barra do dono com Fotos 24 e Exposição 8 + "Adicionar";
  `MODELOS_GALERIA` mosaico | grade | revista | polaroid | filme (`.galeria.mg-*`, botão "Modelo" `#galModelo` → `abrirModelos`),
  guardado em `usuarios.salaoModelo` + `pref_publicas.salaoModelo` (regra nova; sem ela só o dono vê o modelo). **Nova conversa**
  (mensagens-app.js): a fileira "Online agora" saiu; lista única com online primeiro (bolinha verde, "N online"), depois por último
  acesso com "visto há X" (`vistoHa`), sem repetir pessoa. Teste `t-duo-salao.mjs` (fotos JPEG de verdade via PIL);
  `t-salao`, `t-social-completo`, `t-perfil-social`, `t-duo-gaveta`, `t-perfil` atualizados.
- **Gavetinha do duo, Social sem cores, Configurações em lista, pet no Social, Help e presentes (17/11/2026, PR depois do
  #231, sem regra nova):** prints dele. **Rosinha (modo `gaveta`, agora chamado "Prévia")** abre `abrirPreviaDuo` (duo-cartao.js):
  gavetinha `.dp` ao lado da foto, por cima da capa e dos números (foto com anel rosa, nome + selo, @ · cidade, "N dias de
  fio", grade 2×2 Desde/Momentos/Conexões/Seguidores, Ver perfil + seta para o cartão completo `abrirCartaoDuo`). Fundo
  transparente `.dc-fundo.dp-fundo` que ENGOLE o toque de fora (bug dele: o 2º toque caía na cidade/Mensagens/foto), ignora
  350 ms depois de abrir, fecha ao rolar; a rosinha para `pointerdown/touchstart` (não vale como segurar a foto).
  **Configurações do Social** = lista de ajustes (`.cfg-grupo/.cfg-row` com o valor à direita): Privacidade, Duo (Rosinha no
  perfil → folha própria com os 4 modelos, `abrirModosDuo`), Presentes, Proteção (Rede de Help, Seus pets, Alertas);
  `escolherOpcao` abre as opções curtas por cima. **Social sem cores sobrando:** anéis, etiquetas, filtros e ícones neutros
  (rosa só no duo); "Cuidado" = cartão **Help** (Pedir ajuda vermelho + Rede; segurar 1,2 s = Help rápido) + Pets + Presentes.
  **Pets:** `pet-cadastro.js` (`abrirCadastroPet`, `.pc-*`): foto, nome, idade (campo `idade` já existia na regra), espécie,
  sexo/porte, raça com sugestões, cores com amostra, sinais, microchip, aparecer nas buscas → mesmo `pets/{id}`; Social →
  Pets = lista com RG + cadastrar/editar ali. **Help (antigo SOS; coleção continua `sos`):** `help-rede.js` (sem deps):
  `usuarios.help` {social [uids]|null, contatos [{nome,tel}] ≤5, whats, sms, ligar ""|190|192|193|c0, perto, equipe, rapido,
  tipoRapido, msg ≤200}, `abrirConfigHelp` (folha `.hp-fundo`, nas CAMADAS do voltar.js e deslizar-flash.js),
  `blocoAvisarFora` (1 toque por contato: wa.me / sms: com o mapa + tel:), `textoHelp`, `textoTudoBem`. alertas.js:
  `enviarHelp` (id gerado antes + confere se chegou: o SDK repete e dá ALREADY_EXISTS quando a conexão cai), `helpRapido`
  (`?sos=rapido`, 5 s para cancelar, lê o GPS na contagem), `?sos=rede`, depois de enviar o dono vê o bloco de contatos de
  fora; resolvido = "Avisar que está tudo bem". Textos SOS → Help (página, menu, Mensagens, Mural, Configurações, Ajuda).
  **Presentes:** `abrirPresentes` no Social (Datas para lembrar = aniversário de quando se conheceram e marcos de dias, Esperando
  você, Enviar para), presentes.js com Ocasião (`OCASIOES`, `?ocasiao=`) e `?aba=enviar`. Teste `t-help-pets.mjs` (28).
- **Marca do site com a ponte + rede social "Ponte" + "Meu diário" (16/11/2026, PR depois do #232, sem regra nova):**
  pedido dele. Site (marketplace): a `.marca` testou só o ícone da ponte e **VOLTOU** (17/11, pedido dele) ao original: HELP
  FLORIPA (Sora) + "TUDO EM UM SÓ LUGAR" entre filetes ciano, sem a ponte. **A rede social se chama Ponte** (decidido por ele, 16/11; antes "The Diare"/"O Diário"): topo do Diário (`#marcaTopo`) =
  "Ponte" em letra cursiva como o nome do Instagram (Grand Hotel, SIL OFL, `fonte-diare.woff2` + `fonte-diare-OFL.txt`, família
  "HF Cursiva", `.marca-diare`; @font-face também no rede.html para a cópia do topo); a aba do feed continua **Diário**; títulos:
  feed.html "Diário | Ponte", rede.html "Ponte", social.html "Meu diário | Ponte". **Social/Salão virou "Meu diário"** (pedido dele):
  título da página social.html, aba Salão → "Diário", textos "salão" → "diário", cartão do perfil "Meu diário"/"Diário de X", botão
  "Diário" no perfil de quem visita, menu/Configurações/rodapé/404. Nomes internos (social.html, `momentos`, `salao-base.js`, classes
  `pf-salao`) não mudaram. "Social" nos textos do Help/SOS ("pessoas do seu Social"), presentes e notificações ficou — perguntado a ele.
  Testes `t-marca-ponte` (16), `t-comunidade-rede`; `t-salao` e `t-perfil-social` falham igual no código de antes (ambiente).
- **Duo com fotos, Rede de Help e Help e alertas profissionais, presentes sem cores, porte por espécie, sair sem salvar e
  nome curto (17/11/2026, PR depois do #236, sem regra nova):** prints dele. Prévia do duo (rosinha): "Juntos há N dias" e os 4
  quadrados = fotos do duo (Diário/Salão; sem fotos = "Nenhuma foto ainda", como no Instagram); números numa linha com
  singular/plural. **Nada de lista do celular** (`data-nativo`) no Help: Rede de Help (`abrirConfigHelp` em help-rede.js v=2)
  refeita em cartões: situação da rede (anel N/4 + o que falta), Quem recebe (Social com Marcar todos + contatos de fora com
  parentesco `contatos[].rel` — `PARENTESCOS`), Como avisar (WhatsApp/SMS, "Depois de enviar, ligar para" em cartões
  `#hpLigar [data-v]`), Se ninguém responder (`#hpPerto`), Help rápido (`#hpTipoRapido`), **ficha de emergência**
  `usuarios.help.ficha {sangue, alergias, condicoes, remedios, incluir}` (`SANGUE`, `textoFicha`; vai no `textoHelp`),
  recado com contador, prévia em balão; fechar mexido pergunta. alertas.js: porte/sexo do pet em cartões (`#alPetPorte
  [data-v]`), porte por espécie (`PORTES_ESPECIE`/`nomePorte` em alertas-base.js: cão/gato em kg, ave/outros por exemplo;
  valores continuam P/M/G), dia + hora da ocorrência (`#alOcDia`/`#alOcHora` com o calendário/relógio do site), aviso ÚNICO
  `.al-liberando` quando a leitura é recusada (antes "Esta função ainda está sendo liberada" repetido), página sóbria (ícones na
  cor do texto, vermelho só no HELP), aba "Roubos". CNH do entregador sem `data-nativo`. **`abrirTela` (entregas-comum.js
  v=6) pergunta "Sair sem salvar?"** se a pessoa digitou algo (X, Esc, voltar do celular); `fechar()` de quem salvou não
  pergunta; `folha.marcarMexido()` para escolhas sem campo. Presentes: passos numerados `.pr-passo`, resumo `#prResumo`, "R$
  Outro", ícones numa cor só, X redondo em `.ent-quem .x` (era o quadrado branco do navegador). Nome: `nomeCurto` (rede.js e
  duo-cartao.js) = 1ª + última palavra nas publicações, comentários, listas, Vídeos e sugestões (nome inteiro no `title`);
  cadastro e Editar perfil exigem nome e sobrenome ("Nome completo"). Prévia do duo SEM números e SEM botões (pedido dele): tocar na foto ou no nome abre o perfil; tocar no "Juntos há" abre o cartão completo. Testes `t-help-presentes2.mjs` (15), `t-help-pets`
  (Rede de Help nova), `t-sos-pets` (cartões).
- **Social "Ninguém" nas regras (09/12/2026, PR depois do #269, MUDA REGRAS — não publicadas; 12 partes, 1340 testes):**
  `vinculos.publico` (bool): quem é de fora só lê vínculo aceito com `publico == true` (get e lista; as buscas de terceiros
  filtram `where("publico", "==", true)`: social.html, usuarios-app.js `buscarVinculos`, duo-cartao.js, feed.js `temDuo` —
  no próprio uid sem o filtro). Regra `publicoOk`: true só se nenhum dos dois tem `perfis_publicos.socialVisibilidade ==
  'ocultar'`; no duo, quem oculta o social mas deixa a rosinha (`duoCapa != 'ocultar'`) continua mostrando o duo. Update só
  de `publico` por um dos dois; aceitar pode levar `publico`. `vinculos_retrato` segue o mesmo. `social-vis.js`:
  `sincronizarSocial(db, uid, meuPerfil)` (lê os aceitos + perfis em lote e acerta; para no permission-denied),
  `acertarVinculo` (depois de aceitar, 4 lugares), `sincronizarNaSessao` (rede.js, 1× por sessão); chamado também ao mudar a
  privacidade (configuracoes.js, social.html) e a rosinha (`salvarModoDuo`). Vínculos antigos sem o campo ficam escondidos
  de quem é de fora até um dos dois abrir o site. "Seguidores"/"Amigos" continuam só no app. Teste `t-social-regra.mjs` (8).
- **Perfil público pelo servidor (09/12/2026, item 8, mesmo PR #269, MUDA REGRAS — não publicadas; 9 partes, 1196
  testes; texto 107.100 → 103.714):** função `perfil` (functions/perfil.js): `salvar` {nome?, bio?, cidade?, uf?, cidadeIbge?,
  fotoPerfil?, fotoCapa?, nickname?, socialVisibilidade?, duoCapa?, atendimento?} (só o que vem muda; cria o perfil se não
  existe — nome ≥2 e @ obrigatórios —; @ `^[a-z0-9._]{3,20}$` reservado e o antigo liberado na mesma transação, ocupado =
  `already-exists`; `busca` calculada no servidor (igual ao `palavrasBusca`); bio com até 2 quebras de linha, ≤400; UF +
  código do IBGE do mesmo estado; foto nova só data:image ≤900 mil, a própria pasta do Storage (`fotosPerfil|fotosCapa%2F<uid>`)
  ou lh3 — foto que não mudou não é conferida; atendimento validado, `volta` em ms vira data, `resposta` antigo fica e o do
  site é ignorado) e `desativar` {ate ms|null} (suspenso/banido não mexe; `ultimoAcesso: null`). Site: `salvarPerfil` em
  funcoes.js (v=2; erro do servidor tem `.servidor` e o `erroAmigavel` mostra o texto) no cadastro (cria a conta, grava
  `usuarios` e chama a função; falhou = apaga a conta e o login), Editar perfil e fotos (usuarios-app.js), sincronizar do
  rede.js (só os campos diferentes da conta; busca velha = manda o nome), Configurações (privacidade, endereço), Social,
  duo (`salvarModoDuo` sem a reserva), cidade (local-conta.js), conta.js (desativar), Mensagens (foto e atendimento;
  `registrarTempoResposta` vazio) e foto do chat da equipe. Regras: perfis_publicos create false, update do dono só
  `ultimoAcesso` (agora ou null), delete com o @ liberado; moderação não grava mais (selo/suspensão pelo servidor);
  nicknames create/update false (get livre, delete do dono). Testes `t-perfil-servidor.mjs` (41), `t-perfil-tela.mjs`
  (13: cadastro pela página, @ ocupado desfaz o login, troca do @/nome/bio/cidade/foto); t-forms (cadastro com senha
  antiga, desatualizado), t-atend, t-duo-gaveta, t-perfil-organizado, t-social-regra (seed + dados-perfil antes), t-avisos ok.
  `vitrine.js?tipo=X&v=79` à mão.
- **Social "Seguidores"/"Amigos" de verdade (13/12/2026, PR depois do #271, MUDA REGRAS — não publicadas; 8 partes, 1213
  testes):** decidido por ele: Seguidores/Amigos passam a esconder a LISTA de conexões de quem não passa (antes só travavam o
  toque para abrir os perfis) e a escolha vale só na lista da própria pessoa ("Ninguém" continua escondendo dos dois lados
  pelo `publico`). Regras: `socialAberto(u, d)` (perfis_publicos.socialVisibilidade todos | seguidores = relacoes/{eu}_{u} |
  amigos = as duas | duo/namoro/casamento com `duoCapa != 'ocultar'`) e `vinculoVisivel(d)` = aceito + publico + aberto por
  UM dos dois lados (`de` ou `para`); vale para vinculos (get e lista) e vinculos_retrato. **Quem é de fora NÃO pode buscar
  vínculos por `participantes array-contains`** (a regra não sabe de quem é a lista e recusa): usar `social-vis.js`
  `vinculosVisiveis(db, uid)` (de == uid e para == uid; lista fechada = `{fechado: true}`), `duoVisivel` (uma busca por tipo e
  lado: a regra só abre o duo pela rosinha com `tipoDe ==` na busca) e `contarVisiveis`. Usados em social.html (aviso
  "Só quem segue X vê as conexões", número "–"), usuarios-app `buscarVinculos`, feed.js `temDuo`, duo-cartao.js. Textos:
  "Quem vê as conexões". Testes `t-social-seguidores.mjs` (12; precisa de `FUNCOES=1 ./emulador.sh`), `t-social-regra`.
  `t-duo-salao` "de fio" está desatualizado (o texto virou "dias juntos").
- **"Trocar foto" com opções (22/12/2026, PR depois do #351, sem regra nem função nova; só site):** print dele da galeria do Android. A galeria que
  abre JÁ é a nativa e o app não consegue desenhar por cima dela (galeria própria exigiria a permissão ampla de fotos, que a Google Play
  restringe: não fazer). Antes dela agora vem a gaveta "Foto de perfil": Ver · Tirar foto (só no toque) · Escolher da galeria · Remover, em
  Configurações do Mensagens (`abrirOpcoesFoto`, `#cfgCameraFoto`) e no Perfil (Editar e lápis da foto grande, `#edCameraFoto`). O perfil público
  grava antes da conta (recusado = nada muda pela metade). Teste `t-foto-opcoes.mjs`.
  **Etapa 2 (PR seguinte, só site):** Configurações da conta em menu + páginas (`.cfgv*` no rede.css, `irPag` em configuracoes.js; link direto `configuracoes.html#conta|seguranca|privacidade|
  publicacoes|editar|endereco|notificacoes`), escolhas em lista com bolinha (`data-escolha` + `abrirOpcoes({marcado})`); "Editar perfil" é um módulo só (`editar-perfil.js`), aberto no
  Perfil e nas Configurações; no Mensagens tudo abre num painel daqui (`abrirConta("editar"|"endereco"|"avisos"|"")`, iframe `#quadroConta`). Teste `t-conta-mensagens.mjs` (pagina | mensagens | rede).
  **Padrão das listas de configuração (pedido dele, 23/12/2026, com print riscado): "detalhe fica dentro da opção, informações compactadas".** Linha = nome curto + estado à direita (`.val`), SEM
  explicação embaixo; a explicação vai ao abrir (`data-nota` em `data-escolha`/`data-chave`, `abrirOpcoes(titulo, ops, nota)`) ou na Ajuda. Vale também para as telas nativas (etapas 3 e 4).
  **Meu diário no perfil = só um ícone (livro) ao lado do ⋯ (pedido dele, 25/12/2026: "compactado"; NÃO voltar ao cartão com fotos)**: `salaoNoPerfil` em salao-base.js; no perfil dos outros só aparece se há momento ou destaque para ver.
  **Capa do perfil e perfil de outra pessoa rápido (26/12/2026, PR depois do #399; sem regra, função nem APK novo):** capa vazia = ícone de foto no meio; trocar a capa abre opções: Uma foto · De 2 a 4 fotos (`montarCapa` em capa-perfil.js: modelos `MODELOS_CAPA`, vira UMA imagem) · Vídeo curto (60 MB; escolhe onde
  começa; toca 15 s sem som, com a capa à vista) · Remover. O vídeo vai no fim do link da capa (`#video=pasta~token~segundo`, até 600 letras; o servidor já aceita) e sobe em `diario/{uid}/capa_*`. No app o vídeo toca do começo. `abrirPerfilPublico`: tudo é pedido junto com o nome; publicações em três tempos (`postsDePerfil`:
  cópia do aparelho, 12 mais novas, todas); nunca "0" antes da resposta. Testes `STORAGE=1 t-capa-modelos`, `t-perfil-rapido`.
  **Perfil de outra pessoa e cabeçalho do perfil (27/12/2026, PR depois do #411; sem regra, função nem app novo):** o perfil de outra pessoa virou uma PÁGINA no lugar do seu (`#folhaPerfil.eh-pagina`, `html.hf-outro-perfil`), com a barra de baixo; antes era janela por cima. Continua `.folha` só para o "voltar" fechar: quem
  pergunta "há janela aberta?" usa `.folha.aberta:not(.eh-pagina)`. No app são telas próprias: "outro" e "socialOutra" (Meu diário dela), que o app nunca reaproveita de uma pessoa para outra (`recomecar`/`esquecer`). ⋯ sem explicações; tocar em "Seguindo" pergunta (Silenciar · Restringir · Deixar de seguir); "Seguido por
  Fulano e mais N"; sem a etiqueta "Segue você" (o dono riscou: NÃO voltar). Sem internet diz "Não deu para carregar" (dizia que a pessoa nunca publicou). **Cabeçalho (desenho do dono): redes | negócios na mesma linha** (`.pf-contato`; negócios de 34 px com "Negócios" em cima, o que não cabe vira "+N"; com negócios, até 3 redes e "+N"). No seu, "Editar perfil" e "Compartilhar"
  viraram três ícones na linha do nome (editar · Meu diário · ⋯; compartilhar está no ⋯): NÃO voltar os botões grandes nem as bolinhas grandes coloridas. **Duo no Meu diário:** uma linha neutra, as fotos ligadas pelo fio vermelho com a rosinha (saiu o cartão vinho). Teste `t-outro-perfil.mjs` (pagina | app [360] [claro]).
  **Duo com álbum do casal e "Em alta" sem texto (27/12/2026, prints do dono; PR depois do #414; sem regra, função nem app novo):** no cartão do duo saíram o fio entre as fotos, a pessoa com bio, os números e as fotos dela; entrou o **Álbum**: fotos do Meu diário de um dos dois que marcam o outro
  (`momentos.com`), quem pode ver cada uma continua valendo. Os dois põem até 6 por vez ali mesmo (`#dcAdicionar`, entram como "todos"), veem grande e tiram do álbum sem apagar do diário; "Editar" (data, frase, retrato) fica dentro do cartão. A prévia da rosinha mostra o mesmo álbum (não as fotos da pessoa). No Meu diário o duo é
  uma linha sem caixa, fio nem lápis: **fundo com vários degradês pequenos vira retângulo cheio na tela do app, não usar.** Explorar › Em alta: "Brasil ▾" na mesma linha dos tipos (em texto), menu só com as opções (estado por extenso). Teste `t-duo-album.mjs [claro]`.
- **Segurar a foto de perfil (27/12/2026, "o 2 não abre..." + print do Instagram: "tipo assim, mas com estilo próprio nosso"; PR depois do #416; sem regra, função nem app novo):** quem tem flash no ar tem DOIS botões na foto (o de fora se segura, o de dentro abre o flash) e no app o de dentro
  ganha o dedo: segurar não fazia nada. Agora `quemSegura(el)` (retrato.js) sobe até quem tem `_hfSegurar`: vale para qualquer botão dentro de algo que se segura; rosinha, lápis e marcador de salvo ficam de fora. Tela nova: a própria foto desfocada no fundo, nome e @, ações numa peça só (igual à prévia das publicações);
  **QR Code vira a foto**. Copiar link e QR usam o link curto `/@nick`. **Teste de segurar no app = usar o botão que está embaixo do dedo (`noDedo` em `t-foto-perfil.mjs [claro]`), não o primeiro que tem `segura`.** Junto: o toque sem efeito que o app dá no meio da página pode chegar deslocado (o navegador puxa para o botão mais perto): abria um negócio por trás do Meu diário e o voltar precisava de duas vezes; `noMeio` agora com folga de 40 px (t-um-toque paginas).
- **Meu diário mais rápido (02/01/2027, pedido do dono):** o de outra pessoa fazia 7 leituras em fila; agora `dela` (social.html) pede tudo junto e só mostra depois de conferir bloqueio e quem pode ver. Banco a 350 ms: 4,5 s → 2,1 s. O seu, sem conexões, nunca abria pela cópia (`eraVazia("vinculos-…")`): 1,3 s → 0,2 s; o número de curtidas fica anotado no aparelho. Teste `t-diario-suporte-rapido`.
- **Perfil mais rápido (02/01/2027):** números e frase de vazio abrem com o último valor (`hf-conta-*`, `eraVazia("posts-…")`); sem valor guardado mostra "–", nunca 0; escondidas e agendadas lidas junto com a lista; perfil de outra pessoa com menos de 12 publicações não lê duas vezes. 2,1 s → 0,2 s. Teste `t-paginas-rapidas.mjs perfil`.
