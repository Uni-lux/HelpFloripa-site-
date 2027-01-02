# Histórico: App Android, rede, navegação, offline, sino e notificações
<!-- Não ler inteiro: python3 .claude/skills/economia/economia.py buscar "palavra" --area app -->

- `confirmar.js`: janela de confirmação única (`confirmarHF`), `sairDaConta()` usado pelos 3 botões de sair
  (menu, configurações, mensagens) e `guardarSaida()` (ligado no firebase.js): "voltar" que sairia do site ou do
  painel pergunta "Sair do Help Floripa?/do painel?" (marca hfBase + entrada hfGuarda; não usar
  `history.replaceState(null, ...)`, use `history.state`). Chat da equipe: minha foto com lápis e foto do grupo
  (`equipe_info/grupo`, regra publicada em 13/10/2026 junto com a de editar/apagar).
- **Janelas do site (PR depois do #56, sem regra nova):** nenhum `confirm()`/`alert()` do navegador sobrou: tudo em
  `confirmarHF` / `avisoHF` (confirmar.js, `soOk`, ícones info/check/carrinho/recarregar/escudo/olhoOff), inclusive
  painel (`confirmarItem` agora é async). `campos.js` (ligado no firebase.js, todas as páginas): `<select>` e
  `<input type=time>` abrem painel do site (lista com busca se > 12 opções, sigla "(SC)" vira etiqueta; horário com
  rodas + atalhos) ouvindo pointerdown/touchend/click no documento; `data-nativo` mantém o nativo. "Baixar meus dados":
  escolher Relatório (HTML legível, `meus-dados.js` `relatorioHTML`: nomes no lugar dos uids, datas por extenso, fotos,
  conversas em balões, imprimir/PDF) ou JSON técnico. Teste `t-campos.mjs`.
- **Voltar + cartões + cobrança (PR depois do #57, sem regra nova):** `voltar.js` (ligado no firebase.js): cada camada
  aberta (`CAMADAS`: .folha.aberta, .hfc, .hf-confirma-fundo, .hf-den/.hf-aval/.ad-modal/.ad-gaveta-fundo, .story-visor,
  .fn-visor, .flash-criar, .hfe-fundo, .esc-lista, .vt-modal, .vt-local-fundo, .foto-grande) vira `history.state.hfCamadas`;
  voltar fecha a de cima ([data-fechar] ou Esc); fechar pela tela desfaz com `history.go`. `data-sem-voltar` fica de fora
  (o "Sair?" do confirmar.js usa `semVoltar`; a proteção só arma sem camada aberta). Abas viram passos: Diário/Explorar
  (`hfAbaFeed`), abas do perfil (`hfAbaPerfil`), seções do painel (hash, `porHistorico`). Cartões no Mensagens com
  `.bolha.cartao-msg.pub-msg/.flash-msg` (mais forte que `.minha .bolha`); flash refeito (miniatura 9:14 com borda em
  degradê, autor, horas restantes e barra, "Ver flash", emoji grande na reação, botão degradê na menção).
  "Cobrar resposta" (reclamações no painel) grava `admin_log` acao `cobrar_reclamacao` detalhe `queixa:ID` e mostra
  "Cobrado há X · Fulano" / "Cobrar de novo" (`lerCobrancas`). Teste `t-voltar.mjs`.
- **Voltar no suporte embutido (PR depois do #59):** reserva no mensagens.html: no popstate, se o painel de suporte está
  aberto e o iframe tem janela aberta, chama `contentWindow.__hfFecharTopo()` (voltar.js) e põe o passo do painel de
  volta. suporte.js liga o voltar.js direto (não depende do firebase.js, que fica em cache no celular por não ter `?v`);
  `window.__hfVoltarLigado` evita duas cópias ligadas.
- **Sino atualizado (mesmo PR do início nacional, sem regra nova):** `avisos-agrupar.js` (sem deps): estrelas na mesma
  publicação e seguidores viram uma linha ("Ana, Bruno e mais 3 deram estrelas · média 4,7"), seções Novas/Hoje/Ontem/
  Últimos 7 dias/Últimos 30 dias/Anteriores — no painel do sino e em notificacoes.html. Tipos novos: `avaliacao` (nota 3–5 no
  negócio ou "avaliou você como cliente", vem da mesma leitura de `buscarReclamacoes`/`ouvirReclamacoes`) e `plano`
  (`avisoPlano` em planos-base.js: 7, 3 e 1 dia(s) antes e até 15 dias depois de vencer). Aba "Reclamações" virou "Negócios".
  Painel: miniatura da publicação, "Seguir de volta" (cache `seguindo-<uid>` do leituras.js), estrelas/comentários/marcações
  abrem `usuarios.html?post=`. Número do sino (categoria.js e rede.js) conta plano e avaliações. Teste `t-sino.mjs`
  (`FIRESTORE_EMULATOR_HOST=127.0.0.1:8085`). `t-enquete2.mjs` falha também sem estas mudanças (ambiente).
- **Notificações profissionais (mesmo PR #84, sem regra nova):** `avisos-lista.js` (sem rede.js) desenha a lista no painel do
  sino E em notificacoes.html (`criarLista({raiz, uid, ganchos})`; ganchos: abrir, botaoSeguir, responderVinculo, salvarPrefs,
  marcarTodasVistas, miniatura, extra). Barra "Todas | Não lidas" + ✓✓ + ⚙, filtros por categoria (`CATEGORIAS`: mensagens,
  publicacoes, seguidores, enquetes, social, negocios, suporte), "Pedidos do social · N" no topo, linha com etiqueta do tipo,
  prévia, botões de ação, miniatura e menu ⋯ (lida/não lida, remover, desativar a categoria). Lidas/removidas no aparelho
  (`hf-notif-<uid>`; ids iguais no painel e na página: s_, c_, m_, r_, e_, k_, x_). Preferências `usuarios.prefNotif`
  ({categoria:false}; suporte sempre ligado), evento `hf:prefs-notif`; categoria.js e rede.js (`contarNovos`) não contam o que
  foi desligado. painel-avisos.js só carrega os dados e cuida da gaveta. Testes `t-sino.mjs` (24 verificações), `t-etapa4.mjs`
  atualizado (`.nt2-item`).
- **Ajustes do sino e das abas (PR depois do #84, sem regra nova):** reclamação já respondida (`respondida` em
  avisos-reclamacoes.js: resposta em `reclamacoes/{id}.texto` ou `queixas.resposta`) mostra "Respondida" e "Ver sua resposta"
  (sem o botão azul); suporte/aviso só ficam com botão azul enquanto não lidos ("Ler aviso" → "Ver aviso"); prévia corta em
  3 linhas no `span` de dentro (antes a 3ª linha aparecia pela metade). Abas `.nav-inst` no estilo das centrais de ajuda: só
  texto, sublinhado na atual, nomes curtos (Ajuda, Clientes, Negócios), categoria.js põe as abas num `.nav-inst-trilho` (barra
  sólida, esmaece só as abas nas bordas: `.tem-esq/.tem-dir`) e centraliza a aba atual; no computador ficam centralizadas.
- **App (PWA) + ligações no chat da equipe (27/10/2026, mesmo PR das ligações):** `manifest.webmanifest` (nome, start_url
  `index.html?origem=app`, standalone, fundo #000, atalhos Mensagens/Diário/Meus negócios/Notificações), ícones novos sem os
  cantos brancos `icone-192/512.png` e `icone-maskable-192/512.png` (feitos do android-chrome-512, fundo #011a38 com brilho
  ciano), `<link rel="manifest">` em todas as páginas, `sw.js` (páginas sempre da rede, `offline.html` estilizada sem
  internet; só guarda ícones/offline — nunca JS, para não prender versão velha; registrado no firebase.js só em https).
  Chat da equipe: Vídeo e Ligar nas conversas individuais (`equipe_dm`; regra aceita conversas OU equipe_dm), registro
  "📞 Ligação de voz · N s" como mensagem. Música livre: a rede daqui bloqueia FreePD/Incompetech, não deu para baixar e
  conferir licenças — deixado de lado (combinado com ele).
  **Imagens novas dele (27/10):** ícone só da ponte com neon azul → `icone-192/512`, `icone-maskable-*` (arte em ~72%),
  `apple-touch-icon.png`, `android-chrome-*`, `favicon*` (fundo preto); ícone com o nome → `icone-nome-512.png` (reserva);
  logo deitada com a frase → `logo-horizontal.png` (tela offline, `mix-blend-mode: lighten` some com o retângulo preto).
  Bolinha do Google (busca): `favicon-48x48`/`favicon-96x96`/`favicon-192x192.png` feitos do maskable (cabem no círculo),
  `<link rel="icon" sizes="96x96">` em todas as páginas; o Google só troca quando passar de novo pelo site.
- **Deslizar entre abas, app mais rápido e campo do chat no app (02/11/2026, PR depois do #135, sem regra nova):** pedido
  dele: o Flash pelo gesto só no Diário; nas outras abas da barra, deslizar troca de aba. `deslizar-flash.js`: dedo para a
  ESQUERDA = próxima aba, para a DIREITA = anterior; no Diário (1ª aba) para a direita = Flash (`window.__hfAbrirFlash`,
  feed.js). Aba atual = link `aria-current="page"` da `#barraRede`, troca clicando nele. Carrossel só bloqueia se ainda rola
  para o lado do gesto (`examinar`/`podeRolar`, folga 8 px: o trilho do Explorar para em 2 px). Início e Notificações sem gesto.
  Selos "⚡ Flash" e "⚡ Flash de X" (repost) saíram do topo do visor. **Service worker** (sw.js `hf-app-3`/`hf-arq-1`): `?v=` e o SDK do gstatic vêm do
  aparelho (cache-first; versão nova apaga a velha, até 500), imagens/json do site stale-while-revalidate, páginas da rede com
  navigation preload; registrado também em 127.0.0.1 (testes: `navegador({ sw: true })` +
  `PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS=1`). Medido com 4G lento simulado: perfil 9,7 s → 0,9 s, mural 5,1 → 0,4,
  Diário 8,6 → 0,4 (páginas já visitadas). **Campo de mensagem sumido no app instalado:** mensagens.html `--vv` agora é
  sempre a altura visível (`min(innerHeight, vv.height)`) e, se o rodapé ainda sair da tela, encolhe o que falta
  (`__hfMedirTela`, também ao abrir a conversa) — causa no aparelho dele não reproduzida aqui (provável 100dvh errado no app).
  `nav.mjs` acha sozinho o Chromium 1243. Testes `t-deslizar-flash.mjs`, `t-sw-rapido.mjs`.
- **Páginas mais rápidas: cópia do aparelho primeiro + código fora do HTML (02/11/2026, PR depois do #137, sem regra nova):**
  medido com `_testes/medir-rapido.mjs` (2ª visita, 4G simulado 150 ms/1,6 Mbit/s, service worker ligado): Mensagens
  3,4 → 0,9 s, Perfil 1,75 → 0,7 s, Diário 1,5 → 1,0 s. Causas: (1) o HTML do Mensagens tinha 388 KB (código e estilo
  dentro da página, e página sempre vem da rede) → `mensagens-app.js` + `mensagens.css` e `usuarios-app.js` (saíram do
  HTML; o service worker guarda pelo `?v=`; páginas agora 40 KB e 14 KB); (2) leituras em fila no servidor antes de
  mostrar algo → `rapido.js` (sem deps): `docRapido(fb, ref, aoAtualizar)` = `getDocFromCache` na hora + servidor por trás;
  `docsRapido(fb, consulta, chave, aoAtualizar)` só usa a cópia se a consulta já trouxe algo antes (marca `hf-rapido-*`).
  `iniciarRede` (rede.js): conta e perfil público em paralelo pela cópia; as gravações (sincronizar o público, busca,
  e-mail novo) só com a versão do servidor; quando ela chega, `dados` é atualizado no mesmo objeto e dispara `hf:dados-conta`.
  Mensagens: perfil, conta e bloqueios juntos pela cópia (antes 3 esperas seguidas). **Ao mexer no código do Mensagens ou
  do perfil: os arquivos agora são `mensagens-app.js`/`mensagens.css`/`usuarios-app.js`** (o HTML só tem a marcação).
- **Rede social numa página só (02/11/2026, PR depois do #138, sem regra nova):** decidido com ele: página única SÓ na parte
  social; vitrines/institucionais continuam páginas separadas (Google, links). `rede.html` + `rede-app.js` (casca): 4 quadros
  (iframes) que carregam UMA vez — feed (Diário + Explorar, trocam por dentro com `window.__hfTrocarAba`), mural, mensagens,
  usuarios; trocar de aba = mostrar outro quadro (rolagem e estado ficam), os que faltam carregam sozinhos com a tela parada
  (`carregarOutros`, 1 a cada 2,5 s). API `window.__hfShell` (definido no `<head>` do rede.html): `ir(k)`, `atual` (getter
  com defineProperty), `marcou(k, w)` (barra-rede `marcarBarra`), `destinoDe(href, w)` ("aqui" | aba | null), `vizinho`,
  `comecar/mover/terminar` (deslize: as DUAS abas andam juntas, a vizinha aparece de verdade; no quadro o gesto usa `screenX`).
  Histórico: sair da aba inicial = 1 passo (`hfPasso`), entre as outras só troca; dentro da rede o feed não cria passo ao
  trocar Diário/Explorar. Quadro escondido recebe `__hfGavetaAberta = false` + `hf:gaveta` (o Mensagens não marca lido).
  `quadro-rede.js` (sem deps): `casca()` (parent === top com `__hfShell`), `ligarQuadro()` (barra-rede `montarBarra` e
  mensagens-app.js): na rede, link para outra aba troca de aba, o resto (vitrine, perfil de outra pessoa, notificações)
  abre no próprio quadro (`_top` das gavetas vira o quadro); fora da rede, os itens da barra levam a `rede.html?aba=`.
  feed/mural/mensagens/usuarios.html abertos SOZINHOS e SEM parâmetros vão para a rede (script no `<head>`; com parâmetros
  — post, perfil, conversa, flash — ficam sozinhos). Proteção anti-embutir das 31 páginas aceita a casca (`hfRede`);
  mensagens/ajuda/suporte: na rede = `na-rede`, não `embutido`. Login/conta dentro do quadro → a página inteira. **Testes:**
  `nav.mjs` grava `hf-sem-rede` (páginas sozinhas, como antes); `navegador({ rede: true })` liga a rede. Teste `t-rede.mjs`.
- **Sino enxuto (02/11/2026, PR depois do #140, sem regra nova; 6 índices novos, agora 20 na tabela do LEIA-ME):**
  decidido com ele: FICA no sino = seguidores, estrelas, comentários/respostas, marcações, republicações, resultado de
  enquete, contagem regressiva que terminou, Social, reclamações, avaliação de você como cliente, plano e suporte/avisos.
  SAIU (fica só na página de origem) = mensagens (número no ícone do Mensagens continua; categoria "Mensagens" saiu de
  `CATEGORIAS`), pedidos/orçamentos (cartões no Mensagens), estrelas/reações do Flash (Atividade do flash; `lerReacoesFlash`
  agora só lê os lembretes de contagem), respostas da caixa (aba "Novas" da caixa), reações em comentários e avaliação boa do
  negócio (bolinha "N novas" no cartão do Meus negócios: `novasBoas`, `hf-aval-visto-<uid>`, marcado no `pagehide`).
  `sino-fontes.js` (sem deps): `fontesDoSino`, `lerFonte`/`ouvirFonte` = só as 30 mais novas por fonte (`orderBy criadoEm desc`),
  e sem o índice (`failed-precondition`) cai na consulta antiga (60 sem ordem); usado em rede.js (ao vivo), painel-avisos.js e
  categoria.js. **Na rede (rede.html) só UMA aba ouve o sino:** `S.sino` em rede-app.js (`virarDono`, `assinar`, `publicar`,
  `marcarVistos`, `largar`; a dona sai no `pagehide` e outra assume); rede.js `ouvirAvisos` → dona (`ligarAvisos`,
  `window.__hfSinoDono`) ou assinante (`__hfSinoRecebido`). Antes: até ~860 documentos por página × 4 abas; agora até ~240 uma
  vez. Emulador é HTTP/1.1 (6 conexões por endereço, cada aba do Firebase segura 2): a 4ª aba da rede às vezes não conecta no
  teste — no Firebase de verdade é HTTP/2. Testes `t-sino-enxuto.mjs`, `t-sino` (atualizado), `t-flash-destaques`,
  `t-correcoes-social` e `t-caixa` (este já parava antes na linha 81, no "Responder" antigo).
- **Sino rápido (03/11/2026, PR depois do #143, sem regra nova):** print dele com o painel do sino em "Carregando..." por
  muito tempo. Causa: `carregar()` do painel-avisos.js fazia ~10 esperas em fila (conta → fontes → enquetes → plano → flash →
  miniaturas → quem eu sigo → perfis). Agora: tudo num `Promise.all` (a conta é uma promessa compartilhada por suporte e
  enquetes), miniaturas sob demanda pelo `ganchos.miniatura` e nomes/fotos pelo `ganchos.perfis` (docsPorIds), "Seguir de
  volta" chega depois (`lista.redesenhar`). **Cópia da lista no aparelho** `hf-sino-lista-<uid>` (até 120 itens, fotos `data:`
  grandes ficam fora, 7 dias): o sino abre com ela na hora ("· atualizando…") e a do servidor redesenha; a página
  notificacoes.html também pinta a cópia antes dos ouvintes. A busca começa no `pointerdown` do sino. sino-fontes.js lembra
  6 h o índice que falta (`hf-sino-sem-indice`, vai direto à reserva). enquetes.js: as 2 listas de votos em paralelo.
  Medido (`t-sino-rapido.mjs`, emulador + 4G simulado): 1,85 s → 0,84 s na 1ª abertura e 0,08 s com a cópia.
- **Etapa B do servidor – notificações com o app fechado (03/11/2026, PR depois do #145, sem regra nova):** FCM.
  Site: `push.js` (`pushDisponivel` = `PUSH_VAPID` em servidor.js + PushManager; `estadoPush` ligado|desligado|bloqueado|
  instalar (iPhone sem app instalado)|indisponivel; `ativarPush` pede a permissão, `getToken` do firebase-messaging com a
  registration do NOSSO sw.js, grava `usuarios.pushTokens` [{t, em, app}] ≤5 + `pushPref.ligado`; `desativarPush` só este
  aparelho; `salvarPrefPush` (categorias mensagens/chamadas/seguidores/publicacoes/social/avisos, false desliga);
  `renovarPush` 1×/dia pelo firebase.js; `enviarTeste` → callable `pushTeste`). `usuarios` é livre para o dono: sem regra.
  Configurações: item "Notificações no celular" → `#folhaPush` (CSP do configuracoes.html libera a URL das Functions).
  sw.js: `push` (só `data` {titulo, texto, url, tag, categoria, urgente}; url fora do site vira notificacoes.html; com a
  mesma página à vista e focada fica silenciosa) e `notificationclick` (foca a janela ou abre). Servidor (functions/push.js
  conta + index.js): `avisarPush(uid, tipo, dados)` (pref, bloqueios nos 2 sentidos, limite `push_estado/{uid}` para
  estrelas 10 min/seguidores 5 min por tag, `sendEachForMulticast`, tira tokens mortos; no emulador grava `push_teste`).
  Gatilhos: mensagem (dentro do `conferirMensagem`), `pushChamada`/`pushChamadaPerdida`, `pushSeguidor`, `pushEstrelas`,
  `pushComentario` (resposta e comentário), `pushMarcacao` (diario create), `pushSocial` (vinculos), `pushAvisoEquipe`
  (avisos), `pushSuporte` (suporte/{id}/mensagens com `equipe: true`). Falta ele: gerar a chave Web Push (pública) e
  mandar; deploy (`_regras/PUSH-LEIA-ME.md`). Teste `t-push.mjs` (24). FCM real não deu para testar daqui (rede bloqueada).
- **Rede rápida, cubo e ajustes (04/11/2026, PR depois do #157, sem regra nova):** **causa da lentidão do Diário/Explorar/
  Flash dentro da rede:** `firebase.js` usava só cache na MEMÓRIA em qualquer iframe (`embutidaNoSite`), e na rede.html cada
  aba é um iframe → tudo vinha do servidor a cada abertura (e a cópia do aparelho do PR #157 não funcionava lá). Agora
  `naCascaDaRede` (pai = topo com `__hfShell`) usa o cache do aparelho; gaveta do chat continua só memória. Medido no teste
  (servidor atrasado 4 s): publicações 0,45 s e fileira do Flash 0,5 s (antes: só depois do servidor). Diário sem cópia no
  aparelho: as 5 mais novas (`limit(5)`) aparecem antes da lista completa. Flash: anéis guardados com nome/foto (só https)
  (`perfisBarra`, `pessoas` em `hf-flash-barra-<uid>`); tocar num anel ainda sem fotos lê só os flashes dele
  (`flashesNoArDe`) e abre só ele. **Cubo:** troca de aba na rede (`pintarCubo` em rede-app.js, perspective + rotateY,
  quadro a quadro com rAF) e troca de pessoa no Flash (`.story-face` com a 1ª foto da próxima pessoa, `pintarFaces`/
  `girarAte`; toque para a próxima = `entrarCubo` com Web Animations) — funcionam com as animações do celular desligadas
  (prefers-reduced-motion só desliga CSS). "Reels" virou **Vídeos** (textos; ícone `i-reels` trocado por um celular com play;
  nomes internos `reels` continuam). Ícones sem azul: lápis do topo (`.tc-ic`) e `#pubEscolher .ic` nas cores do tema. Trocar
  o tipo da publicação só avisa se sair algo escrito (enquete/caixa vazias saem caladas). Barra de baixo: `:hover` só no
  mouse (`@media (hover: hover)`, ficava preso depois do toque) e item atual sempre azul com fundinho (rede.css,
  mensagens.css, barra-rede.js). Teste `t-rede-cubo.mjs` (16).
- **Abas da rede sem cubo, ícone dos Vídeos e chip de mencionados (04/11/2026, PR depois do #159, sem regra nova):**
  pedido dele: trocar de aba na rede (rede-app.js `pintarDeslize`) é um deslize reto, as duas abas andam juntas, sem giro;
  o cubo ficou SÓ no Flash (trocar de pessoa) e o Diário → Flash continua igual. Ícone `i-reels` (Vídeos) refeito: tela
  vertical com furinhos de filme e play (o claquete ficava igual ao do Instagram). Chip "Mencionados" do visor com 40 px
  e o mesmo recuo do "Visualizações"; em celular comprido ficava metade em cima da foto e metade fora: `encaixarLinha`
  (stories.js) sobe a linha para dentro da foto; mede por offsetTop/offsetHeight (o getBoundingClientRect errava na
  animação de abrir/cubo) e refaz com ResizeObserver. Testes `t-rede-cubo.mjs` (atualizado) e `t-chip-mencao.mjs` (4 tamanhos).
- **Puxar para atualizar + barra de baixo (04/11/2026, PR depois do #162, sem regra nova):** pedido dele (prints do
  Instagram). `puxar-atualizar.js` (`ligarPuxar({aoAtualizar, area, rolagem, conteudo, escuro, ativo, topo, campos})`): só
  no toque, no topo da rolagem, sem janela aberta (`camadaAberta` agora exportada do deslizar-flash.js) nem `body.travado`;
  decide o sentido nos primeiros 10 px (para o lado = troca de aba, não puxa); círculo `.pa-ind` que se completa até 72 px
  e gira por rAF; a página (`main`) desce junto; `overscroll-behavior-y: contain` tira o puxar do navegador. Ao soltar,
  `buscarDeNovo()` (leituras.js: por 12 s `docsComValidade`/`docComValidade`/`docsPorIds` vão ao servidor). Ligado em:
  Diário (`carregarFeed({forcar})` + `atualizarBarraFlash` do stories.js) e Explorar (`recarregarExplorar`) no feed.js,
  Vídeos (reels.js `encher(true)`, área = `.reels`, círculo claro), Comunidade (mural.js `carregar` + `pintarTudo`) e Perfil
  (usuarios-app.js: `esquecerFlashesNegocio` + negócios, números e publicações). **Barra de baixo:** o cartão
  "Estatísticas do perfil" colado nela parecia uma 2ª barra: fundo 97% + desfoque e esmaecido `body.com-barra::after`
  (128 px, rede.css e barra-rede.js), padding-bottom 92 px. Teste `t-puxar-atualizar.mjs` (17).
- **Fundo de volta, marca metálica, "+" só o sinal e sem barra de rolagem (10/11/2026, PR depois do #185, sem regra
  nova):** o PRETO PURO das abas foi DESFEITO a pedido dele ("esse fundo tava melhor"): voltou #070b0e/#0f161b (rede.css,
  mensagens.css, rede.html). Marca `.marca` (rede.css e categoria.css, mesmo bloco): HELP em prata metálica e FLORIPA em
  ciano metálico (texto com degradê `background-clip: text`, contorno e brilho), slogan numa faixa inclinada escura com
  filete ciano (`small::before`) e "riscos" dos lados (`small::after`); a cópia do topo da casca leva essas regras no
  rede.html. "+" (`.fab-criar`) agora é SÓ o sinal (sem círculo), ciano com sombra; também na Comunidade (`#muFab` em
  mural.html → `link(filtro || "doacao")`). Celular sem barrinha de rolagem em todas as páginas (sem-menu-imagem.js,
  `pointer: coarse`). Testes `t-marca-fab.mjs` (8), `t-tema-rede` atualizado.
- **Topo da rede só com a ponte (12/11/2026, PR depois do #198, sem regra nova):** pedido dele ("como o X, mas uma ponte").
  Diário (feed.html): `.marca` trocada pelo botão `#marcaTopo.marca-ponte` (o logo dele sem o nome: `logo-ponte.webp` = ponte branca + ondas azuis no escuro, `logo-ponte-claro.webp` = ponte #0b1b2a no
  claro; 168×108, recortados da imagem que ele mandou, `.mp-escuro`/`.mp-claro`; ele recusou o desenho em SVG);
  tocar sobe para o começo do Diário.
  No Explorar some (`body.aba-explorar`, posto pelo `trocarAba`). Comunidade (mural.html) e Perfil (usuarios.html): marca
  saiu (`.topo-meio`, espaço vazio). As outras páginas (Início, vitrines, institucionais) continuam com a marca escrita.
  Teste `t-marca-ponte.mjs` (9); `t-comunidade-rede` e `t-auditoria-diario` atualizados.
- **Topo que some, perfil com o nome fora da capa e preto do X (12/11/2026, mesmo PR #200, sem regra nova):** prints dele.
  `ligarTopoQueSome` (barra-rede.js, chamado pelo `montarBarra`): depois de 90 px, 28 px descendo = `body.topo-some` (o
  `header.topo` sobe com `translateY(-100%)`), 28 px subindo volta; trocar Diário/Explorar mostra de novo; `.abas`/`.mu-barra`
  sobem junto. Perfil: sem o sino (casinha | meio | engrenagem); ⋯ sem "Configurações"; foto metade sobre a capa e nome, @ ·
  cidade e bio EMBAIXO da capa na cor do tema (`.pf2 .pf-topo` relativo com margem negativa; capa 140–220 px). **Preto do X**
  (pedido dele, de novo; no #185 tinha voltado o azulado): no tema escuro das páginas com a barra de baixo (rede.css, fim) e
  no mensagens.css: --bg/--panel #000, --panel-2 #0e0f10, --line rgba(255,255,255,.16); barra de baixo preta com borda branca
  fina e item ativo branco com contorno branco (`box-shadow inset 0 0 0 1px rgba(255,255,255,.78)`); topo preto com linha
  branca; "+" (`.fab-hf` e `.fab-nova`) escuros com borda branca; rede.html/rede-app.js theme-color #000. Testes
  `t-x-preto.mjs` (11); `t-tema-rede`, `t-comunidade-rede`, `t-mural-enxuto` esperam #000.
- **Barra e topo no jeito do X, Explorar/Comunidade com a busca no topo (12/11/2026, PR depois do #201, sem regra nova):**
  prints dele (X). Barra de baixo de ponta a ponta (`left/right 0`, sem cantos), só ícones 26 px (o nome fica `clip`, para o
  leitor de tela), linha fina em cima e linha curta (24×2 px) sobre o item ativo (branco no escuro, `--text` no claro); preta
  no escuro. Mesmo CSS no fim do rede.css, no `CSS` do barra-rede.js e no mensagens.css (lá a barra fica no fluxo).
  `body.com-barra` padding 64 px, sem o esmaecido `::after`; "+" (`.fab-hf`/`.fab-nova`) a 72 px. **Topo e barra acompanham o
  dedo** (`ligarTopoQueSome` refeito em barra-rede.js): `desl` 0…altura do topo somado a cada rolagem; topo `translate3d(0,-desl)`,
  barra e "+" descem na mesma proporção, `--topo-desl` puxa `.abas`/`.mu-barra`; parou no meio = termina por
  requestAnimationFrame em 200 ms (vale com "remover animações"); `window.__hfMostrarTopo()` (feed.js ao trocar Diário/Explorar
  e `hf:gaveta` quando a aba da rede aparece). Cor do app: `manifest.theme_color` e `meta theme-color` de feed/mural/usuarios/
  mensagens = #000 (mensagens-app.js também); topo escuro opaco #000. **Perfil:** topo = casinha · `#topoNick` (@nome em Sora
  com degradê prata, "@" azul) · engrenagem. **Explorar:** `#buscaPessoas` foi para o `header.topo` (`.topo-exp-busca`,
  "Pesquisar"); com `body.aba-explorar` só ela aparece no topo. **Comunidade:** `.mu-linha` (busca + lugar) no `header.topo
  .topo-com` (sem casinha e sino), alertas em pílulas pequenas (número só com `.tem`), aviso menor e vazio compacto
  (tipos em pílulas). Teste `t-x-preto.mjs` (17, com `reducedMotion: reduce`).
- **Tela inteira e barras translúcidas como no X (12/11/2026, PR depois do #202, sem regra nova):** prints dele (faixa de
  gestos do Android preta no tema claro e de outra cor no escuro). Topo e barra de baixo das páginas com a barra ficam
  translúcidos com desfoque (escuro rgba(0,0,0,.62), claro rgba(255,255,255,.78); bloco "Barras translúcidas" no fim do
  rede.css, no CSS do barra-rede.js e no mensagens.css); no Mensagens a barra fica `position: absolute` por cima da lista.
  A barra vai até o fim da tela (viewport-fit=cover, por baixo da faixa de gestos): dentro de iframe o
  `env(safe-area-inset-*)` vale 0, então a casca (rede-app.js `pintarInsets`, `__hfShell.insets`, chamado também pelo
  `ligarQuadro`) mede com uma sonda e passa `--sab`/`--sat`; rede.css, mensagens.css, mural.css e barra-rede.js usam
  `var(--sab, env(safe-area-inset-bottom, 0px))`. theme-color: rede.js/menu.js/barra-rede.js põem #000 no escuro com a
  barra (antes #0f161b). Não conferido num Android de verdade: depende do Chrome desenhar por baixo da faixa (versões novas).
  Teste `t-x-preto.mjs` (22). `t-x-transicoes` falha em "topo parado/Explorar → Comunidade" também antes (teste velho).
- **Preto do celular em tudo (12/11/2026, PR depois do #204, sem regra nova):** prints dele. No tema escuro o fundo
  (`--bg`) e o topo de TODAS as páginas são #000 (categoria.css e acesso.css; bloco "Preto do celular" no fim do categoria.css)
  e a barra do celular (`theme-color`) é #000 em todas as páginas (meta e scripts do `<head>`, rede.js, menu.js). Na rede, o
  topo e a barra de baixo voltaram a ser PRETOS SÓLIDOS no escuro (translúcidos ficavam cinza em cima de foto clara; ele quer
  igual às faixas do celular); no claro, branco 94%. Painéis/cartões continuam #0f161b. Testes `t-inicio-preto.mjs` (3),
  `t-x-preto.mjs` (22).
- **Barra de baixo igual em todas as abas (13/11/2026, PR depois do #211, sem regra nova):** print dele (no Mensagens a
  barra "diminuía"). Causas: no Mensagens a barra ficava `position: absolute` dentro da `.sidebar` (1 px de borda à direita,
  barra 1 px mais estreita) e as barras tinham 4 px de recuo dos lados; o Perfil no escuro vazava 6 px para o lado
  (`#meuPerfil > .pf2` com margem −16 px numa página de 10 px). Agora: bloco "Barra igual em todas as abas" no fim do
  rede.css, do CSS do barra-rede.js e do mensagens.css (5 colunas `minmax(0, 1fr)`, sem recuo, `overflow-x: clip` no
  html/body com barra); no celular (≤820 px) a barra do Mensagens é `position: fixed` e a `.sidebar` sem borda; Perfil
  com margem −10 px até 640 px. Teste `t-barra-igual.mjs` (24: 4 abas × 360/390 px); `t-x-preto` aceita fixed.
- **Abas da rede iguais e deslize igual (13/11/2026, PR depois do #212, sem regra nova):** relato dele (o Mensagens ainda
  "encolhia" e a passagem Mensagens → Perfil era diferente). Causa de verdade: na rede.html os quadros do Diário/Comunidade/
  Perfil são 6 px mais largos que a tela (truque da barrinha de rolagem do Android, `html.hf-corte` em sem-menu-imagem.js) e
  as peças FIXAS usavam essa largura toda (barra de −3 a 396 px, ícones até 5 px fora do lugar, "+" 6 px mais para a
  direita); o Mensagens fica de fora do truque. Agora `html.hf-corte` também faz a barra terminar 6 px antes (`right`),
  o `.fab-hf` ganha `margin-right` e `.toast/.hf-novas/.pa-ind` andam meio corte (`translate`). Deslize (rede-app.js):
  `topoDe` aceita a `.sidebar > .side-top` do Mensagens (antes o topo dele ia junto com a página), a cópia do topo sem
  fundo próprio leva o fundo da página, `trazerDesenhos` vale também para a cópia da barra (a do Mensagens usa `<use>` e
  ficava sem os ícones) e os topos trocam um de cada vez (o de quem sai some até 45%, o de quem entra fica embaixo com o
  fundo e o conteúdo aparece de 45% a 85%). Teste `t-rede-igual.mjs` (25, dentro da casca); `t-x-preto` desconta o corte.
  `t-rede` (toque na barra escondida pela rolagem) e `t-rede-cubo` (fundinho do item) já falhavam no main.
- **Topo e barra que somem no Mensagens (13/11/2026, PR depois do #213, sem regra nova):** pedido dele. mensagens-app.js
  `topoQueSomeNaLista` (fim do arquivo): no celular (≤820 px, fora da gaveta `embutido`) o título, a busca, as abas e os
  filtros vão para `.side-cabeca` (absoluta por cima da lista; a lista ganha `padding-top` da altura dela, ResizeObserver);
  ao rolar `#listaConversas` (conversas e chamadas) a cabeça sobe e a barra de baixo e o "+" descem acompanhando o dedo, como
  o `ligarTopoQueSome` do barra-rede.js; volta ao subir, ao trocar de aba (`__hfMostrarTopoLista` no `trocarModo`), ao focar a
  busca, na seleção e quando a aba aparece na rede. No computador a cabeça é `display: contents` (nada muda). Seletores
  `.sidebar > .side-top` viraram `.sidebar .side-top` (rede-app.js `topoDe`, t-rede-igual). Teste `t-mensagens-topo-some.mjs` (8).
- **Faixa de baixo do app no tema (13/11/2026, PR depois do #217, sem regra nova):** print dele (barra de gestos do Android
  PRETA no tema claro, no app instalado). Causa: o Chrome pinta a barra de baixo do app instalado (WebAPK) com a cor FIXA do
  manifest (`background_color` nas versões antigas, `theme_color` nas novas), que era #000 desde o #201. Os dois saíram do
  `manifest.webmanifest`: a barra segue o tema claro/escuro do celular e o status bar continua pelo `<meta theme-color>` de
  cada página. Vale depois que o Android atualizar o app (alguns dias) ou reinstalando. Tela de abertura do app ficou branca.
  **App do Android (mesmo PR #279, pedido dele: "vou colocar na Play"):** `app-android/` (Capacitor 9.2, fora do Jekyll):
  WebView que abre `https://helpfloripa.com.br/index.html?origem=app` (`capacitor.config.json`, id `br.com.helpfloripa.app`),
  `MainActivity.java` com a ponte `HFNativo.telaSegura(bool)` = FLAG_SECURE (print e gravação saem pretos), permissões de
  câmera/microfone/localização, ícones e tela de abertura com a ponte em neon. protecao.js: cada bloco `.hf-prot` é observado
  (IntersectionObserver); conteúdo protegido À VISTA = pede o bloqueio à janela de cima (`top.__hfTelaSegura`, junta os
  quadros da rede.html; quadro escondido `hf:gaveta` não conta), sai da tela = desliga em 350 ms; também aceita o plugin
  `Capacitor.Plugins.PrivacyScreen`; `ehAppNativo()`. NÃO usar PWABuilder/TWA (não bloqueia print). Não compilado aqui
  (dl.google.com bloqueado): ele compila no Android Studio (`_regras/APP-ANDROID-LEIA-ME.md`). Push no app = etapa à parte
  (`@capacitor/push-notifications` + google-services.json). Teste `t-protecao-app.mjs` (12, ponte de mentira).
  **Notificações no app (mesmo PR #279):** push.js: dentro do app (`top.Capacitor.isNativePlatform()` + plugin
  `PushNotifications`) não precisa da `PUSH_VAPID`: pede a permissão do Android, cria os canais mensagens/chamadas/geral,
  token com `tipo: "android"` (`ehApp`, `tokenDoApp`, `ligarToqueApp` = tocar abre a página, só `algo.html?...` do site;
  ligado pelo firebase.js em toda página do app). functions/push.js: `separarTokens` + `corpoAndroid` (notification +
  android.channelId/priority/ttl, ícone `ic_stat_hf`); avisarPush manda os 2 envios separados (emulador grava `alvo`).
  App: `@capacitor/push-notifications` 9.0.2, POST_NOTIFICATIONS, meta-data do ícone/cor/canal. Falta ele:
  `google-services.json` (Adicionar app Android no Firebase) e deploy das funções push (`_regras/APP-ANDROID-LEIA-ME.md`).
  Teste `t-push-app.mjs` (15; zera `push_estado` da Ana, senão o limite de 5 min de seguidor falha o `t-push`).
  **Ícone novo (14/12, pedido dele: "tira as bordas"):** sem a moldura azul de dentro: fundo preto, brilho ciano suave e a
  ponte maior (any 84%, maskable 70%), em icone-*, apple-touch, android-chrome-*, favicon-* e no app; links com `?v=2`
  nas 45 páginas e no manifest (o app instalado troca o ícone sozinho em alguns dias).
  **Revisão (mesmo PR):** quadro da rede carregando ESCONDIDO ligava o bloqueio (`estaAMostra()` agora lê
  `__hfGavetaAberta` e a visibilidade dos iframes na hora, confere de 1,5 em 1,5 s enquanto ligado); Explorar (`tilePost`)
  e Meu diário (social.html: galeria, exposição e visor; `proteger` importado no 2º módulo da página) ganharam a proteção;
  fechar a conversa desliga; o toque na notificação só é ouvido na janela de cima (rede-app.js na rede); o bloqueio no app
  vai pelo plugin `TelaSegura` (`TelaSeguraPlugin.java`, `registerPlugin` antes do super.onCreate: o
  `addJavascriptInterface` só vale na próxima página). `t-salao` "aba Conexões" já falhava antes.
  **2ª revisão (depois do #279 mesclado):** o estado do bloqueio fica num objeto simples na janela de cima (`__hfTela
  {pedidos, ligado}`) e quem fala com o Android é o código da janela que pede (antes o "juntador" morava no código de
  quem pediu primeiro); firebase.js/rede-app.js desligam um bloqueio que ficou da página anterior; a marca d'água só
  decide a posição com o elemento já na página (`ajustarPosicao`); fechar a foto no chat tira a proteção dela; trocar
  rápido de perfil não deixa a proteção de um no outro (`h._protUid`); `TelaSegura.pushPronto` (app sem
  google-services.json fecharia ao pedir notificação: o site avisa "Atualize o app").
  **PUBLICADO por ele em 14/12/2026 ~13:49:** PRs #279 e #280 mesclados, `functions:perfil` e as 11 funções de
  notificação (conferirMensagem + push*) no ar ("Deploy complete!"). No Cloud Shell o deploy deu "User code failed to
  load ... Timeout after 10000": resolvido com `npm install` em functions/ e `FUNCTIONS_DISCOVERY_TIMEOUT=120` na frente
  do deploy (usar sempre). Falta ele: registrar o app Android no Firebase (google-services.json) e compilar.
- **App do Android "todo bugado" (14/12/2026, prints dele; PR depois do #281, sem regra nova):** causas achadas: (1) a
  página ficava POR BAIXO das barras do Android (edge-to-edge; o SystemBars do Capacitor passa os recuos ao WebView e o
  `env(safe-area-inset-*)` às vezes vinha 0: topo do Início embaixo do relógio) e os ícones da barra de status seguiam o
  tema do CELULAR (brancos no site claro = invisíveis); (2) o Capacitor NÃO trata o voltar sem o plugin App: o 1º voltar
  FECHAVA o app; (3) quadro laranja de foco (`-webkit-focus-ring-color` do Android) no item tocado; (4) WebView não baixa
  arquivos nem tem `navigator.share`; (5) letra crescia com o "Tamanho da fonte" do Android. Feito: `MainActivity`
  `recuarDasBarras` (decor recuado pelas barras e pelo teclado, recuos zerados para a página, SystemBars desligado no
  capacitor.config.json `plugins.SystemBars.disabled`), `ligarVoltar` (canGoBack → goBack, senão `moveTaskToBack`; a
  pergunta "Sair do Help Floripa?" do confirmar.js não arma no app), `ajustarWebView` (textZoom até 110%, sem overscroll);
  `BarrasPlugin` (`Barras.cor({cima, baixo, claroCima, claroBaixo})`, fundo de duas cores atrás das barras) + `app-barras.js`
  (só janela de cima; cor do `meta theme-color`, embaixo o fundo da página sem barra da rede; app antigo: `SystemBars.setStyle`);
  `HFAppPlugin` (`baixar` → Downloads/Galeria pasta "Help Floripa" pelo MediaStore, Android 8–9 abre "Salvar em";
  `compartilhar` com arquivos pelo FileProvider) + `app-nativo.js` (em todas as janelas: guarda os blobs do
  `URL.createObjectURL`, intercepta `a[download]` e `a.click()`, `navigator.share/canShare`); CSS sem contorno de foco no
  toque (sem-menu-imagem.js, que importa os dois). sw.js: `.js/.css` do site SEM `?v` (firebase.js) com `cache: "no-cache"`.
  "Configurações não abre": no navegador abre normal (era o voltar fechando o app). Teste `t-app-barras.mjs` (12).
  O APK é compilado pelo GitHub Actions em cada push em `claude/**` que mexe em app-android/ (confere o Java).
  **Mesmo PR #282, auditoria completa (pedido dele):** app: vídeo em tela cheia (`ligarTelaCheia`; o Capacitor cancelava),
  renderizador morto = `recreate()` (antes fechava o app), sem internet = tela própria (`semInternet`, assets/public/index.html),
  `allowBackup=false` (+ `res/xml/sem_backup.xml`), toque da ligação sem gesto (`setMediaPlaybackRequiresUserGesture(false)`).
  Perfil: "Publicar agora" da publicação agendada na lista nova (`publicarAgoraPost` em usuarios-app.js; só existia na folha
  antiga). Diário: toque duplo no texto de enquete/caixa sem foto dá as 5 estrelas (antes só no texto puro). **Ordem das
  vitrines (decidido por ele, 14/12): no máximo 1 pagante nos 4 cartões depois de cada espaço pago** (`ordenarJusto` em
  relevancia.js e `revezar` do inicio.js; sem perfis sem plano suficientes os pagantes completam); textos em Como ordenamos,
  Termos e gaveta dos planos. Toques maiores: "Voltar ao início" das páginas de acesso, `.link-btn`, números do Meu diário.
  Varredura `_testes/t-varredura.mjs` (40 páginas × celular claro/escuro e computador: erros de JS, links, imagens, largura,
  toques < 24 px): 0 erros de JS e 0 páginas vazando; mapas do OSM aparecem quebrados só aqui (rede bloqueada). ~110 testes
  rodados; os que falhavam eram desatualizados (atualizados: t-mensagens-cache, t-flash3, t-caixa, t-enquete2, t-flash-neg,
  t-flash-cfg, t-republicar, t-diario-compacto, t-duo-salao, t-perfil, t-pausado, t-relevancia, t-menu-nacional). Rodar os
  testes UM POR VEZ (seed no meio atrapalha os outros); t-reclamacoes-nacional precisa de `carga-seed.mjs`, os de perfil de
  `dados-perfil.mjs`, t-comunidade-inicio de `saida/fotos-previa.json` (fotos lisas servem).
- **Vídeo no celular, câmera do app, topo/Flash cortados, menu e OFFLINE (15/12/2026, PR depois do #282, sem regra nova):**
  prints dele. **Vídeo** (`video-arquivo.js`, sem deps: `ehVideo`, `tipoVideo` pelo nome quando o celular manda sem tipo,
  `naMemoria` = cópia na hora da escolha (no Android a permissão de ler acaba antes de publicar), `duracaoVideo` com limite
  de 6 s, `subirVideo` = `uploadBytesResumable` com "Enviando N%", `erroVideo` com códigos V1–V5) no Flash, Diário (antes ficava
  calado se não lesse a duração) e Mensagens. Flash: vídeos começam COM som (`somVideo` padrão ligado; sem permissão do
  navegador toca mudo), prévia do criador com som e pausada ao fechar. **Câmera direto no app:** o `permissions.query` do
  WebView diz "prompt" mesmo liberado → no app (Capacitor) ou com `hf-cam-ok` abre direto (`abrirCamera(true)`: falhou =
  fica a escolha, sem abrir nada sozinho). Barra do criador encolhe (`.flash-linha` no fim do rede.css). Topo do Início: botões
  não encolhem, a marca sim (fim do categoria.css). App: `setTextZoom(100)` (com 110% cortava). **Menu lateral** reorganizado:
  Explorar (6 vitrines), Rede social (Diário, Explorar, Comunidade, Mensagens, Meu diário), Segurança e mobilidade (Help, Pessoas
  desaparecidas, Roubos e consulta, Meus veículos, Entregas e corridas), Minha conta, Para quem anuncia, Ajuda, Help Floripa.
  **Offline como o Instagram:** sw.js `hf-app-4`: páginas = rede até 2,5 s senão a cópia (`hf-pag-1`, 80 páginas, sem internet
  na hora), firebase.js e outros .js sem ?v com cópia, versões antigas: fica a ANTERIOR (página guardada ainda a pede), fotos
  do Storage cache-first em `hf-fotos-1` (600, busca CORS), offline.html com o logo (antes quebrava), mensagem
  `hf-guardar-paginas` guarda as principais (`sem-internet.js`: pílula "Sem internet · mostrando o que já foi baixado",
  `hf:online`, `textoOffline`). firebase.js: `disableNetwork` com o aparelho offline (o Firebase esperava ~10 s antes de usar a
  cópia) e `enableNetwork` ao voltar; **os quadros da rede voltaram ao cache do aparelho** (medido com fotos no Storage: Diário
  0,35 s igual, nenhum "primary lease"; offline Diário e Perfil abrem). `docsPorIds` não anota "não existe" com resposta da
  cópia; contagem de seguidores guardada no aparelho. Testes: `nav.mjs` liga `--disable-features=LocalNetworkAccessChecks`
  (página vinda do service worker bloqueava o emulador em 127.0.0.1), `t-sw-rapido.mjs` (offline), `_testes/_medir-rede2.mjs`.
- **Visor do Flash, câmera, offline, telas largas e notificações no começo (16/12/2026, mesmo PR do envio em segundo plano,
  sem regra nova):** prints dele. Visor: som com ícone (`story-som`, `mudo`/`som`, sem emoji), Enviar saiu do topo (vai no
  rodapé ao lado do campo/estrela; no seu flash, `story-meu-acoes` Destacar + Enviar), parte do vídeo " · 1/3"; vídeo sem capa
  com autoplay ganha poster transparente (sem o ▶ cinza). Deslizar para o Flash: painel preto/branco com câmera ("Solte para
  abrir a câmera"). **Câmera presa em "Abrindo a câmera…":** `abrirCamera` com prazo de 7 s (`vezCamera`; respondeu depois =
  desliga) e, sem quadro em 7 s, volta para Câmera/Galeria. **Offline:** sw.js `hf-app-5` `semCopia`: mesma página com outro
  endereço (ignoreSearch); endereço de entrada (`/`, index, rede, `?origem=app`) sem cópia = redireciona para a guardada
  (index → rede); página nunca aberta = offline.html com "Voltar" e atalhos para as guardadas (`#guardadas`, lê `hf-pag-1`) e
  recarrega sozinha quando a internet volta. Pílula "Sem internet" foi para BAIXO (acima da barra). **Tablet/computador:**
  Mensagens (>820 px) com a barra de ponta a ponta, sem o limite de 1600 px, lista 420/460 px, logo novo (`icone-192.png?v=2`)
  na tela vazia; Perfil `.pagina.pg-perfil` até 1080 px (≥900 px), capa maior, grade de 4 (≥1100 px). **Notificações no
  começo** (`convidarPush` em push.js, chamado pelo firebase.js 4 s depois de entrar): no app pede direto a permissão do
  Android; no navegador cartão `#hfPushConvite` (Agora não = 3 dias, no máximo 3 vezes; permissão já dada = liga sozinho;
  bloqueado/desligado nas Configurações = não insiste). No navegador só funciona com a `PUSH_VAPID` (ainda vazia) e no app com o
  google-services.json. **Capa padrão sem a foto da ponte** (pedido dele, sem autorização da imagem): `--capa-padrao` (degradê do tema com brilho ciano) no `.pf-capa` e `.ed-capa`; a ponte-help.webp ainda está no Início, no login e na 404 (perguntar). Mensagens: logo da tela vazia = a ponte SEM quadrado (`.cv-ponte`, máscaras logo-ponte-estrutura/ondas: cor do texto + ondas azuis). Testes `t-push-convite.mjs` (5), `t-camera-presa.mjs` (4), `t-sw-rapido` (offline: atalhos e entrada sem cópia).
- **Logo nova, login e abertura do app (15/12/2026, PR depois do #285, sem regra nova):** prints dele. **Ponte oficial =
  a versão que ele mandou em 15/12** (pontas completas e em bico, sem o quadrado): `scripts/arte/fonte/ponte-estrutura.png`/
  `ponte-ondas.png` (1150×603) e `scripts/arte/gerar-ponte.py` gera tudo dela: máscaras `logo-ponte-estrutura/ondas/marca.webp`,
  ícones/favicons/apple-touch/android-chrome (`?v=3` em todas as páginas), `logo-app.png`/`-96.webp` (painel), `logo-horizontal.png`
  (offline e app), `compartilhar.png` e os ícones/abertura do app. **Páginas de acesso** (login, cadastre-se, recuperar-senha,
  verificar-email, conta, conta-acao): logo `.marca-hf` (ponte por máscara + HELP FLORIPA em Sora + frase; `.no-cartao` no celular,
  `.na-coluna` no computador; a `logo-login*.webp` com o quadrado não é mais usada), coluna do computador sem a foto da ponte
  (sem autorização), "Voltar" só a seta redonda (no login saiu), fundo preto puro/branco puro. Login: título "Entrar na sua conta",
  campos com ícone, Entrar em degradê, "Criar conta grátis" como botão de contorno, links embaixo, sem o aviso "Entre na sua conta
  para continuar" (redirect). **Abertura do app** (`Abertura.java`): a do sistema só com o fundo (`styles.xml`: ícone vazio,
  `abertura_fundo` branco/preto por `values-night`, `installSplashScreen`); depois a ponte desenhada quadro a quadro pelo
  Choreographer com o relógio (funciona com animações desligadas): ponte sobe, ondas entram da esquerda, "HELP FLORIPA" embaixo e um
  brilho passando; sai quando o site carrega (`onPageFinished`, mínimo 1,1 s, máximo 8 s). Enquanto aparece, o plugin Barras guarda
  a cor pedida pelo site (`Abertura.ativa`, `aplicarGuardado`). `t-email-confirmado` confere a logo nova e os temas.
- **App guardado no aparelho e tela sem internet única (16/12/2026, PR depois do #290, sem regra nova):** prints dele.
  sw.js `hf-app-6`: página guardada abre NA HORA (cópia com mais de 7 dias espera a rede até 2,5 s; data no cabeçalho
  `x-hf-em`); a rede atualiza por trás e, se o HTML mudou, `baixarArquivos` desce só os arquivos com ?v= novo e manda
  `hf-nova-versao` → sem-internet.js mostra "Nova versão do Help Floripa · Atualizar" (1× por sessão; sem tocar, a próxima
  abertura já vem nova). "Guardar as páginas principais" (20 páginas) guarda o HTML e TODO o código (segue os imports
  `?v=`, menos corretor/), até 450 arquivos; MAX_ARQ 900. Bug corrigido: os arquivos da instalação (`GUARDAR`) nunca
  casavam (comparava só o caminho, sem o ?v=) e o logo do offline.html quebrava sem internet. **Tela sem internet** gerada
  por `scripts/arte/gerar-offline.py` (NÃO editar offline.html/app-android/www/index.html à mão): a mesma no site e no app,
  ponte/ondas/Sora em data: (nada da rede), animação da abertura por requestAnimationFrame (anda com as animações
  desligadas), tema do celular, páginas guardadas em 2 colunas, volta sozinha quando a internet volta. Sem internet, o
  aviso de manutenção some (`html.hf-sem-net`). rede-app.js liga o sem-internet.js (a casca da rede não mostrava nada).
  Teste `t-app-guardado.mjs` (16). Relatório estratégico (custos, receitas, equilíbrio, 90 dias) entregue em PDF por fora
  do repositório (repositório público).
- **Índice de versões do app (19/12/2026, etapa 1 do pedido "app com cópia de tudo e baixa só o que mudou", sem regra
  nova):** `scripts/gerar-versoes-app.py` (roda sozinho no fim do `_testes/versoes.py`: **commitar o `app-versoes.json`
  junto**) gera o índice com o resumo SHA-256 (12 letras) de cada página (40; fora 404, offline, admin, link, conta-acao,
  cadastrar_usuarios, google*), do código sem ?v= (firebase.js, auth-guard.js) e das imagens usadas (≤300 KB). sw.js
  `hf-app-7`: META `hf-meta-1` guarda o índice JÁ CONFERIDO (item só entra se o arquivo guardado tem o mesmo resumo do
  servidor); `sincronizar(agora, economia)` no máximo de 10 em 10 min (`CONFERIR_MS`): sem mudança só o índice (304) e
  nada mais; com mudança desce só a página/arquivo/imagem de resumo novo e, da página, só os ?v= novos. Página conferida
  abre do aparelho sem ir à rede (navigation preload desligado); firebase.js conferido vem do aparelho (até 24 h).
  Economia de dados/2G = só as 13 principais, sem imagens. Mensagens ao SW: `hf-sincronizar`, `hf-guardar-fotos` (só
  links do Storage), `hf-estado-guardado` e `hf-apagar-copias` (MessageChannel). sem-internet.js `guardarApp` (pede a
  conferência 4 s depois de carregar + `navigator.storage.persist()`). **Bug antigo corrigido:** as 7 versões do
  vitrine.js (`?tipo=X&v=N`) apagavam umas às outras (`semV` em `guardar`). servidor-csp.mjs refaz o índice com o HTML
  que ele serve (CSP trocado) e responde 304 com ETag; `nav.mjs` exporta `firebasePatch`. Teste `t-indice-app.mjs` (28);
  `t-app-guardado`/`t-sw-rapido` atualizados. Próximas etapas: 2) mensagens baixadas em segundo plano (rascunho do
  cache-msgs.js guardado), 3) menu/sino/Configurações sem internet + "Armazenamento e dados".
- **Sem internet: menu, sino, Configurações + "Armazenamento e dados" (19/12/2026, etapa 3 do mesmo pedido, sem regra
  nova):** medido offline com SW: menu lateral, Configurações, perfil, notificações, Mensagens (lista e conversa), Notas,
  Meus negócios, Suporte e Help já abriam pelo cache do Firebase. Corrigido: "Painel da equipe" do menu (menu.js) guarda
  em `localStorage hf-equipe-<uid>` {eh, ehEm, cont, texto} (equipe conferida a cada 10 min, vale 7 dias sem internet);
  mostra a última contagem na hora (não fica em "Conferindo pendências...") e, sem internet, "· sem internet".
  `dados-aparelho.js` (`montarArmazenamento`, `resumoLinha`, `estadoAparelho`, `tamanho`, `haQuanto`, `CSS_ARMAZENAMENTO`):
  Configurações → Aplicativo e dados → "Armazenamento e dados" (`#folhaArmazenamento`): situação (tudo guardado /
  guardando / desligado), páginas N de 40, mensagens e conversas baixadas, fotos e áudios, espaço usado
  (`storage.estimate`), proteção contra limpeza (`storage.persisted`), "Conferir atualizações agora" (o SW agora sempre
  responde `hf-guardado` a um pedido com agora=true, também "nada mudou"/"sem rede") e "Apagar as cópias deste aparelho"
  (pergunta; SW `hf-apagar-copias` + `apagarTudo` das mensagens). Teste `t-armazenamento.mjs` (16). `t-menu-nacional` e
  `t-sino` já falhavam no main (testes antigos: botão do menu e sino mudaram de lugar).
- **Sem internet como os apps grandes (19/12/2026, PR depois do #309, sem regra nova):** prints dele. O aviso virou SÓ
  um ícone suspenso no alto, no meio (`#hfSemInternet`, 40 px, wi-fi cortado laranja), que some sozinho em 2,6 s; volta a
  internet = ícone verde por 1,6 s (só se a página ficou sem internet). Sem cartão e sem X. sw.js `hf-app-8` `semCopia(u, r)`:
  link DENTRO do site para uma tela que não foi baixada = resposta 204 (a pessoa continua na tela) + mensagem
  `hf-sem-copia` → ícone com "Precisa de internet". A tela "Você está sem internet" só sobra quando não há saída (link de
  fora, 1ª abertura sem nada guardado). `t-sw-rapido` atualizado.
- **Abas abrindo na hora, como o WhatsApp (19/12/2026, PR depois do #310, sem regra nova):** prints dele (esqueleto no
  Diário "Seguindo", Comunidade, "Carregando o perfil...", Mensagens "Nenhuma conversa ainda"). Causa: depois de 10–15 min
  as leituras com validade iam ao servidor ANTES de desenhar (bloqueios e quem você segue em fila no iniciarRede/feed,
  perfis, níveis da Comunidade) e a cópia do Diário só existia no Principais. leituras.js: `docsComValidade(..., {velho,
  aoAtualizar, aoFalhar})`, `docComValidade(..., {velho})`, `docsPorIds(..., {velho})` = passou da validade mas a cópia tem
  menos que `velho` → devolve a cópia e busca o servidor por trás; `leitorRapido()` {ler, pronto, terminar} (a página relê
  normal quando as buscas de trás terminam). Marcas agora duram 3 dias. Usado: bloqueios e quem você segue (rede.js, com
  `mexeuRede` para a resposta atrasada não desfazer seguir/bloquear; evento `hf:seguindo`), perfis (rede.js e Mensagens),
  Comunidade (mural.js; "Combina com você" não segura a lista). Diário: cópia por filtro (`hf-diario-ultimos-<uid>` no
  Principais, `-seguindo`/`-amigos`), também ao trocar de filtro. Perfil: grade e negócios da cópia primeiro. Mensagens:
  esqueleto até a 1ª lista (`conversasCarregadas`). Teste `t-abre-na-hora.mjs` (servidor atrasado 4 s: tudo < 1 s;
  no código antigo o Seguindo e a Comunidade falham).
- **Páginas lentas no 4G, notificações profissionais e entregue com o app fechado (20/12/2026, PR depois do #312, sem regra
  nova; funções `notifAcao`, `conferirMensagem`, `pushChamada`, `pushChamadaPerdida` e as push* precisam de deploy; app
  Android precisa de versão nova):** relatos dele. (1) **Lentidão desde os PRs #306–#309:** no emulador as abas abrem
  rápido (Explorar 0,1–0,3 s, outras < 0,01 s, Início 0,4–1,5 s com 4G simulado); a causa provável no celular é o trabalho por
  trás disputando a internet com a página: sw.js `hf-app-9` `sincronizarDepois` (só confere/baixa o índice depois de 20 s sem
  trocar de página, no máximo 3 min; `QUIETA_MS` 1,5 s em 127.0.0.1), sem-internet.js pede a cópia só da janela de cima e
  15 s depois de carregar (antes cada quadro da rede, 4 s), sincronia-msgs.js espera a página ter 12 s. (2) Chat: "Nova
  versão disponível" espera enquanto alguém digita (`digitando()` desce nos quadros); o rodapé confere o tamanho também
  quando o campo cresce (ResizeObserver no `#rodapeConversa`). (3) **✓✓ entregue na lista de conversas** (antes só dentro da
  conversa): `entregueEm`/`vistoEm` da outra pessoa ≥ `atualizadoEm`, title Enviada/Entregue/Lida. (4) **Notificações com
  ações** (`functions/notif-acao.js`): o aviso leva `tipo, nome, foto (só https do Storage), de, conversa, msg, chamada, modo,
  u, tk, acaoUrl` (`completarAviso` em index.js; `tk` = validade base36 + HMAC-SHA256 com a chave de
  `servidor_config/notif`, criada sozinha; mensagem 30 dias, ligação 3 min). Função `notifAcao` (onRequest, POST JSON
  {acao, u, c, m, tk, texto}; CORS só do site): entregue (`conversas.entregueEm.{u}`), lida (`vistoEm`, nunca `lidoEm`: o
  servidor não sabe se a pessoa desligou a confirmação), curtir (`reacoes.{u}` = ❤️), responder (mensagem `viaNotificacao:
  true` + resumo da conversa; `limparTexto`; 200/dia em `servidor_limites.notifResp`; bloqueio e solicitação não aceita
  recusam), recusar (ligação chamando → recusada). sw.js: foto como ícone, botões Responder (resposta escrita no computador)/
  Curtir/Marcar como lida e Atender/Recusar, avisa "entregue" ao chegar; Atender abre `?atender=ID` ou manda `hf-atender`
  (chamadas.js atende sozinha). **App Android:** `HFMensageiro` (no lugar do serviço do plugin, `tools:node="remove"`),
  `Notificador` (canais `hf_mensagens` som de mensagem, `hf_ligacoes` toque de chamada com `FLAG_INSISTENT`, `hf_avisos`;
  MessagingStyle com a foto redonda ou iniciais em degradê, histórico das últimas 7 em SharedPreferences, Responder com
  RemoteInput, Curtir, Marcar como lida; ligação com CallStyle + tela cheia (`USE_FULL_SCREEN_INTENT`), some com
  `chamada_fim`, vira "Chamada perdida" com Retornar `&ligar=` e Mensagem), `AcaoNotif` (botões), `HFNotifPlugin`
  (limpar/estado/ajusteTelaCheia; o site grava o aparelho com `nativo: 2` e o servidor manda só data com prioridade alta
  `corpoAndroidNativo`; app antigo continua com `corpoAndroid`), MainActivity `naFrente`/`EXTRA_URL`/`EXTRA_CHAMADA`
  (aparece por cima da tela de bloqueio na ligação). Com o app na frente o site cuida (não duplica). Não compilado aqui:
  conferir o GitHub Actions. Teste `t-notif-acao.mjs` (35, FUNCOES=1; `functions` precisa de `npm install` depois que o
  contêiner reinicia).
- **APK de teste com a chave fixa (22/12/2026, PR depois do #328, sem regra nova):** relato dele ("pede para desinstalar
  o outro"). O APK de teste (`tipo=teste`) era debug assinado com a chave provisória do computador da nuvem, diferente a cada
  compilação. Agora o workflow `app-android.yml` decifra a chave da Play Store (`ANDROID_CHAVE_CIFRADA` + `KEYSTORE_SENHA`,
  criada em 15/12 pelo "App Android: criar chave") também no teste e o `build.gradle` assina o debug com ela; sem os segredos
  o teste sai com aviso (e o play falha, como antes). Desinstalar UMA última vez; depois atualiza por cima. O app baixado da
  Play Store é reassinado pelo Google (Play App Signing): APK de teste e app da loja não atualizam um ao outro.
- **TURN e App Check no app (22/12/2026, mesmo PR da lista nativa, sem regra nova; só APK novo + site):** `Turn.java`:
  o motor das ligações nativas usa os servidores TURN do site (função `credenciaisTurn`, POST com o token da conta) quando a
  chave `TURN_LIGADO` do servidor.js chega pelo `ChamadaNativa.config({turn})`; credencial guardada no celular até vencer
  (~4 h, da mesma conta), buscada por trás ao abrir o site e quando uma ligação chega (`Notificador.chamada`); falhou = 10 min
  sem tentar e a ligação segue só com STUN; `criarConexao` nunca espera. `AppCheckNativo.java` + dependência
  `firebase-appcheck-playintegrity`: instala o Play Integrity antes do 1º uso do banco (`LigacaoNativa.disponivel`) só com a
  chave `APP_CHECK_APP` do chamadas.js (false até ele registrar o app — passos em `_regras/APP-ANDROID-LEIA-ME.md`; APK fora
  da Play não passa). Sair da conta apaga a credencial do TURN. `t-ligacao-nativa` confere `turn: false` (19).
- **Atalhos do ícone do app (22/12/2026, mesmo PR #336, só APK novo):** segurar o ícone → Mensagens · Publicar · Flash ·
  Negócios (`res/xml/atalhos.xml`, ícones `drawable/atalho_*.xml` círculo escuro + desenho ciano, textos em strings.xml).
  Todos vão pela `AtalhoActivity` (sem tela, tarefa própria, `taskAffinity=""`, só os 4 destinos fixos): o Android abre
  atalho limpando a tarefa, e assim o site aberto no app não é fechado. Mensagens = lista nativa direto se ela já abriu antes
  nesta conta (`ConversasActivity.podeAbrirSozinha`, prefs `ok_uid`, apagado ao sair) senão `rede.html?aba=mensagens`;
  Publicar = `feed.html?publicar=1`; Flash = `feed.html?novoFlash=1`; Negócios = `negocios.html`.
- **6ª varredura da lista nativa (22/12/2026, mesmo PR #336, só APK novo):** cada ConversasActivity com o seu Handler (com
  um só, estático, o onDestroy da lista antiga apagava os passos da nova — voltar da conversa reabre a lista antes de a
  antiga terminar — e ela parava de atualizar fotos/números); conta do app diferente na abertura = "falhou" (a aba do site
  abre; antes ficava sem nada); finish uma vez só; sem internet, perfil e contagem esperam 1 min para tentar de novo (antes
  a cada linha desenhada); FotosLista: arquivo pelo SHA-256 do endereço (hashCode podia trocar a foto) e foto baixando
  durante o "sair da conta" não volta para o celular (`geracao`); TURN manda a prova do App Check (`AppCheckNativo.prova`)
  quando ele estiver ligado (com "Exigir" a função recusaria).
- **9ª varredura do app nativo (22/12/2026, PR depois do #337, sem regra nova; APK novo + site):** (1) **brecha:** ligação atendida
  pelo SITE dentro do app (`EXTRA_CHAMADA`) ligava `setShowWhenLocked` e nunca desligava: o app inteiro (conversas) ficava por cima
  da tela de bloqueio sem senha → `porCimaDoBloqueio(false)` no fim da ligação (`LigacaoServico.desligar` → `ligacaoAcabou`) e
  conferência 45 s depois se a ligação nem começou. (2) Voltar pelos "recentes" com o processo morto repetia a notificação antiga
  (abria a conversa/ligação de horas atrás): `abrirDaNotificacao` no onCreate só sem `savedInstanceState` e sem
  `FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY`. (3) Lista nativa: abas/filtros só refeitos quando mudam (toque se perdia); o toque vale para a
  conversa onde o dedo encostou (`tocada`/`aTocada`), mesmo se a lista mudar de ordem; foto que falha espera 1 min (`FALHOU`).
  (4) rede-app.js: `ir` para outra aba zera `abaAntesNativa`. `t-conversas-nativas` 32 (com banco recém-criado a Nova conversa vem
  vazia: a busca ordena por `ultimoAcesso`, que o seed não põe; rodar outro teste de login antes). (1)–(3) sem teste automático.
- **Seletor de fotos do Android no app (22/12/2026, PR depois do #341, sem regra nem função nova; APK novo + site):** 1º item nativo da
  lista. `EscolhaMidia.java` (MainActivity `onShowFileChooser`): campo do site que aceita SÓ foto e/ou vídeo abre o seletor de fotos do
  Android (PickVisualMedia, sem permissão nenhuma; várias = com o número da ordem), com o limite certo; o que aceita PDF/documento, os
  marcados com `data-arquivos` (importar figurinha: os .webp do WhatsApp não aparecem na galeria) e a câmera seguem como antes. O campo
  não diz ao app quantas cabem: a página avisa ANTES por `HFNativo.escolha(quantas, arquivos)` (app-nativo.js, no clique do campo; vale
  para uma escolha só) lendo **`data-max`**: campo novo com `multiple` deve pôr `dataset.max` antes do `click()` (Diário `vagasFotoPub`,
  Flash, Comunidade já põem). Celular antigo: módulo do Google Play (manifest ModuleDependencies) ou os arquivos. As fotos tiradas pela
  câmera do sistema saem da pasta do app depois de 1 dia. Junto: desistir de "Trocar imagem" no Texto fazia a próxima foto trocar a
  anterior (evento `cancel`). `androidx.activity` declarada no build.gradle (sem isso compila contra uma versão velha). Testes
  `t-escolha-midia.mjs` (partes diario | flash | chat | antigo | navegador, dá para rodar juntas) e `EscolhaMidiaTest.java`
  (`./gradlew testDebugUnitTest`). Não testado num celular.
- **15ª varredura, a ponte entre o site e o app (22/12/2026, PR depois do #345, sem regra nem função nova; APK novo + site):** (1) **ligação
  muda com o app no fundo:** `receber()` (chamadas.js) apagava a notificação que tocava logo na 1ª linha, e o app achava que já estava
  tocando. Agora a página só tira a notificação quando a tela dela aparece (`tirarNotif`) ou ao atender; na nativa quem cuida é o app.
  **Não chamar `limparNotifNativa` com a página escondida.** (2) App aberto e a página sem tocar (carregando, travada, sem conexão): em 4 s
  o app toca sozinho (`Telefonia.conferirPagina`; a página dá sinal por `recebida` ou `limpar("chamada-ID")` = `paginaCuida`). (3)
  Internet lenta: ligar e receber não esperam mais o app ficar pronto (`nativaLogo`, 4 s e 2,5 s; antes ~8–10 s). (4) Dois toques em
  "Ligar" apagavam a marca da ligação que saía (`saindoApp`, `ligarPeloApp`). (5) Navegador com a rede aberta: "Atender" na notificação não
  fazia nada e tocar numa mensagem trocava um quadro (sw.js: só janelas `frameType !== "nested"`, `hf-atender` para todas com
  `navigator.locks`). (6) `usuarios.pushTokens` era regravada da cópia lida pela página e tirava outro aparelho da lista: agora em
  transação (`mudarAparelhos` em push.js) — **nunca gravar pushTokens a partir de `dados`**. Teste `t-ligacao-fundo.mjs` (partes fundo |
  toque | lenta | navegador | aparelhos). O item 2 não tem teste automático; nada testado num celular.
- **14ª varredura do app nativo (22/12/2026, PR depois do #343, sem regra nem função nova; só APK novo):** (1) **app fechando sozinho ao
  desligar** no instante em que a ligação conecta: `stopService` com um `startForegroundService` ainda no caminho derruba o app;
  `LigacaoServico.noCaminho` conta os pedidos e, havendo um, ele mesmo encerra ao chegar. Ligar o serviço SEMPRE por `pedir`. (2)
  **Atender com o app no fundo** (fone/carro): o Android 14+ recusa o microfone ao serviço e ele parava sem aparecer = app fechado; agora
  fica com o tipo "ligação" e `completar` (EmLigacaoActivity.onResume) pede o que faltou. (3) **Foto de perfil gigante** fechava o app de
  quem recebia a notificação: `Notificador.reducao` mede antes de abrir. (4) A página no fundo e o aviso do servidor vendo a mesma
  ligação recomeçavam o toque (`Telefonia.jaTocando`). (5) Foto que demorava voltava a notificação "Em ligação" para "Chamando…".
  Teste `NotificadorTest.java`. Não testado num celular.
- **13ª varredura do app nativo (22/12/2026, PR depois do #342, sem regra nem função nova; APK novo + site):** (1) **"Câmera" abria o
  gerenciador de arquivos** (chat, selfie da verificação, figurinha): do Android 11 em diante o app só enxerga a câmera do celular se o
  manifest declarar `IMAGE_CAPTURE`/`VIDEO_CAPTURE` em `<queries>` (o Capacitor usa `resolveActivity`). Abrir outro app por
  `resolveActivity` = declarar em `<queries>`. (2) **Foto HEIC** (alta eficiência da Samsung/Xiaomi, iPhone): a página do app não abre;
  `EscolhaMidia.emJpeg` converte para JPEG (até 4096 px, Android 9+) antes de entregar, em qualquer campo de arquivo (`comJpeg` embrulha
  os que seguem pelo Capacitor). (3) `data-arquivos` agora pede `OPEN_DOCUMENT` (o pedido comum de imagem abre a galeria nos Androids
  novos, sem a pasta de figurinhas do WhatsApp). (4) Notificação da conversa aberta que chegou com uma janela do Android por cima
  (galeria, permissão) sai no `onResume`. (5) Ligação cruzada: a chamada de que desisti enquanto ainda gravava saía "cancelada"
  (avisava "chamada perdida"); agora "encerrada". (6) Fotos tiradas/convertidas saem do celular ao sair da conta
  (`EscolhaMidia.limpar`). (7) Diário copia as fotos para a memória na escolha. Não testado num celular.
- **Receber o "Compartilhar" de outros apps (22/12/2026, PR depois do #359, sem regra nem função nova; APK novo + site):** último item nativo da lista.
  Galeria, navegador, YouTube → Compartilhar → Help Floripa. `CompartilharActivity.java` (cartão "Preparando…" com Cancelar) copia tudo antes de fechar (a
  permissão do outro app acaba com a tela) para `cacheDir/recebido/<id>` (`Recebido.java`: até 10 itens, vídeo 200 MB, texto 4.000; HEIC/RAW → JPEG;
  miniaturas) e abre `compartilhar.html?id=`: Conversas recentes (lista guardada no aparelho, sem leitura) · Enviar em uma conversa · Publicar no Diário ·
  Novo flash. A página escolhida recebe `?recebido=ID` e lê em pedaços pelo plugin `Recebido` (`recebido.js`; apaga a cópia depois de ler). **Nada sai sem a
  pessoa enviar.** Só `content://` de OUTRO app (`Recebido.aceita`: um app mal-intencionado poderia apontar para um arquivo nosso). Mensagens: `anexo.lista`
  (vários arquivos numa barrinha só, na ordem, "Tentar de novo" sem repetir), `faixaRecebido` "Enviar 3 fotos para quem?"; voltou da conversa sem enviar =
  continua esperando a escolha e não vira rascunho. Diário: `abrirCompositorCom` (publicação não terminada → pergunta; a de antes vai para os Rascunhos).
  Sem estar entrado: passa pelo login e volta (as cópias só saem numa saída de conta de verdade, `HFNotifPlugin.sessao`). Em ligação feita pela página: avisa e
  não abre (encerraria a ligação). PDF não entra (o chat não envia documento). Fora: sugerir pessoas direto na folha do Android. Testes `t-compartilhar.mjs`
  (partes; as de vídeo com STORAGE=1) e `RecebidoTest.java`. Não testado num celular.
  Compilar aqui: o repo.maven.apache.org responde 429; usar o espelho do Google em `~/.gradle/init.d` (`maven-central.storage-download.googleapis.com/maven2/`).
- **Galeria e câmera do app, Como chegar no chat, localização e endereço (23/12/2026, prints do dono, PR depois do #363, sem regra nem função nova; APK
  novo + site):** ele pediu DE NOVO a galeria própria: feita (substitui a decisão de 22/12 de não fazer). `GaleriaActivity.java` e `CameraActivity.java`
  (CameraX 1.7) abertas pelo `EscolhaMidia` em TODO campo de foto/vídeo do site; permissão negada, câmera que não abre ou app compilado com
  `HF_SEM_GALERIA=1` = seletor/câmera do Android. A permissão de fotos está em `src/galeria/AndroidManifest.xml` e exige declaração na Play (pode ser recusada).
  Campo de câmera novo: `capture="user"` abre a da frente; `data-max-mb` limita o vídeo. **Prévia da câmera em `ImplementationMode.PERFORMANCE`** (no outro
  modo os botões paravam de se redesenhar). Chat: Galeria até 10 de uma vez. **Como chegar** (`percurso.js` `abrirPercurso`, `.pcr-`): caminho, tempo, passo a
  passo e Acompanhar dentro do app; rotas grátis com uso limitado (OSRM/FOSSGIS; Mapbox quando houver token); sem rota diz "linha reta", nunca inventa tempo.
  Página nova que usar: liberar os 2 servidores na CSP (hoje só mensagens.html). **Localização ao vivo:** o cartão nascia ativo (e a cópia do aparelho dizia "Ao vivo" de algo
  encerrado): `ouvirLocalVivo` passa `{certo}` e só é ativo depois do servidor. "Ver ao vivo" não fechava com o voltar (tela em CAMADAS precisa tratar o Esc).
  **Endereço:** esperava o servidor calado e mandava para Configurações quem não tem; agora abre na hora, busca ali e guarda o ponto (`usuarios.endereco.ponto`).
  **Botão aceso depois do toque:** celular com caneta diz ter hover: `:hover` SEMPRE dentro de `@media (hover: hover) and (pointer: fine)`.
  **Dá para testar o app AQUI:** `sdkmanager "emulator" "system-images;android-33;aosp_atd;x86_64"`, `ANDROID_I_WANT_MY_TCG=yes emulator -accel off -no-window`, `adb root` e
  `setprop debug.hwui.drawing_enabled 1` (sem isso a tela sai preta); lento, e a página (WebView) cai: serve para as telas nativas. Testes `t-percurso.mjs`,
  `t-escolha-midia.mjs fotos`, `medir-chat.mjs`. Com regras ANTIGAS no emulador, rodar o seed antes (o contador gravado pelas novas faz tudo ser recusado).
- **Galeria, câmera de ponta a ponta com filtros, áudio e Anexar (23/12/2026, prints do dono, PR depois do #372, sem regra do Firestore nem função; MUDA storage.rules — não
  publicado; APK novo):** galeria: tocar na última coluna fazia a lista pular (era o `setFastScrollEnabled` do Android: não religar). Chat: vídeo até **200 MB** (era 50; foto até 100, reduzida
  antes de ir); em memória só até 200 MB somados. **Câmera** (`CameraActivity`): imagem de ponta a ponta com os botões por cima (`medidas`), 9:16 ou 3:4 (Diário começa em 3:4; vídeo sempre 9:16),
  zoom, grade, luz (focar e arrastar na vertical), última foto no botão da galeria e os 10 filtros do Flash: `Filtro.java` (**mudou filtros-foto.js, mudar lá também**) e `FiltroAoVivo.java`
  (SurfaceProcessor da CameraX, prévia e vídeo; só entra depois que a pessoa abre os filtros). A foto sai sem filtro e ele é posto no "Usar", então dá para trocar na prévia; falhou ao vivo = só
  depois da foto. **Áudio:** o microfone acompanha o dedo; a barra aparece antes de o microfone abrir; na gavetinha dá para arrastar a partir de qualquer ponto, também do Enviar e da pausa.
  **Anexar sem cores** (ele aprovou: "muito melhor"); Help continua vermelho. Android virtual: `ANDROID_I_WANT_MY_TCG=yes`, `cmd media.camera set-watchdog 0` (senão a câmera cai) e só um uso por vez
  (`--ei tipo 1` foto, `2` vídeo): foto + vídeo juntos não respondem aqui, nem sem filtro. Testes `CameraTest.java`, `t-gravar-audio`.
  **Uma tela só e entrada sem travar (25/12/2026, relato dele no app 83, PR #383; só site + APK novo):** "carrega um e depois o outro por cima": a lista do app esperava a página do Mensagens carregar. Agora entra com a conta da
  última vez (`hf-msgs-uid`; o app recusa se for outra), o que a pessoa toca antes fica em `pendente` e a página não se desenha enquanto o app está por cima (`html.app-cobre`, por opacidade: com visibility o retrato dos cartões sai vazio).
  "Travando" ao entrar: a página mandava a conversa vazia no meio (`carregando()`) e desenhava até 600 mensagens; agora mostra 80 (`naTela`, `desdeMs`, `maisDoAparelho`) e as outras entram ao rolar, sem ir ao servidor (`maisNoServidor` ≠
  `temMaisMsgs`). No app: últimas conversas prontas na memória (`COPIAS`), arquivo fora da linha da tela, lista só refeita se algo mudou, papel de parede em um desenho repetido. Mensagem enviada antes de a página abrir a conversa espera (`esperando`) em vez de
  se perder. Testes `t-abrir-conversa.mjs`, `ConversaNoAparelhoTest#entrarNaConversa`.
  **Etapa 4 (25/12/2026): seu PERFIL e as CONFIGURAÇÕES da conta no app, sem segundo modelo.** A página continua montando tudo; `retrato.js` (saiu do conversa-nativa.js; `retratar(el, {rico: true})`) vira cada bloco dela numa lista
  de desenho e o app desenha com rolagem, puxar, segurar, deslizar e menus dele (`TelaRetrato`, `TelasPlugin`, peça comum `MsgCartao`). **O que mudar na página muda no app sem APK novo.** Página nova no app = `ligarTelaNativa({nome, topo, blocos, pronta})`
  (tela-nativa.js) + o nome em `TELAS` (telas-nativas.js) + `window.__hfTelaPronta = true` no fim da carga; elemento que se segura: `el._hfSegurar = fn`; botão que abre a galeria: `_hfGesto`/`gesto: true` (o app dá um toque sem efeito na página, senão o
  navegador não abre). `abrirOpcoes`, `confirmarHF` e `toast` já vão para o app; folhas e formulários abrem na página, com a tela do app saindo da frente. Só `::before/::after` com `position: absolute` são desenhados; sombra com borrão não é. O Perfil abre pela última cópia
  guardada no celular (apagada ao sair da conta). Mesma chave de teste do Mensagens, agora "Telas do app (em teste)"; `PERFIL_NATIVO = false` desliga. Continuam na página: perfil de OUTRA pessoa, Editar perfil, listas e as Configurações do Mensagens. Testes: `t-perfil-nativo.mjs [360] [claro]`,
  `t-perfil-copia.mjs` e, no Android virtual, `PerfilNoAparelhoTest` (com os modelos de `360`). Não testado num celular.
  **Meu diário e Conexões compactos, também no app (25/12/2026, pedido dele com 4 prints: "compactada e profissional, siga o exemplo das grandes plataformas"; sem regra, função nem app novo):** social.html com foto + números numa linha (nome e @ na barra de cima), +
  e ⋯ no topo (⋯ = Configurações, Modelo da galeria, Arquivo do Flash, Compartilhar; menu com `abrirMenu`, que no app é o dele). Saíram, NÃO voltar: cartão azul do topo, "Conexões em destaque", "Em exposição" (virou **Fixar no topo** da galeria), barra dos limites, lembretes do duo, etiquetas em
  cima das fotos e filtros de grupo vazio. Help · Rede de Help · Pets · Presentes = 4 atalhos redondos; gavetas Presentes e Seus pets em listas, sem botões grandes. No app só o SEU (`"social.html": "social"` em telas-nativas.js); o de outra pessoa fica na página. **Tela nova no app não pede APK** (o app aceita qualquer nome).
  Testes `t-social-nativo.mjs [360] [claro]` (precisa de `dados-diario.mjs`) e `PerfilNoAparelhoTest#diario`. O Firebase de teste trava com 4 abas abertas: soltar as outras.
  **Telas do app ligadas para TODOS + 4 prints dele (25/12/2026, PR depois do #387; MUDA REGRAS — não publicadas; 9 partes, 1491 testes; deploy de `functions:apagarConta`; APK novo):** `MSGS_NATIVA = true` (com o sim dele: "pode ligar tudo"); para
  voltar atrás, `false`. Num aparelho só: `localStorage hf-msgs-nativa = "0"`. (1) **Sem gaveta do chat no celular e na rede** ("MENSAGENS" aparecia duas vezes): `abrirChat` (chat-gaveta.js) abre a aba Mensagens já na conversa (`__hfShell.abrirConversa(id)`) ou, fora da
  rede, `mensagens.html?conversa=ID&volta=1`; a gaveta ficou só no computador (> 820 px). **`garantirConversa` do conversa-acesso.js devolve um OBJETO (`{ id }`)**; a do entregas-comum.js devolve o id: usar a errada dava "Conversa não encontrada". (2) Tocar numa conexão abre
  sempre o PERFIL (o duo abria o cartão sozinho); o cartão do duo fica na linha Akai Ito e no ⋯. (3) **Curtidas das fotos do Meu diário** no lugar dos seguidores: `momentos_curtidas/{foto}_{uid}` {momentoId, uid, autorId, em} (só quem pode ver a foto, uma vez, nunca a própria; número para todos que
  veem, nomes só para o dono: `quemCurtiu`); estrela, como no Flash. Não avisa no sino. (4) Lista de conversas diz quem mandou a última: "Você: …" (`previaMinha` em mensagens-app.js = `MsgTextos.minha` no app; sem ✓, que continua fora). (5) "Sair do Help Floripa?" não arma mais no meio de outra aba da
  rede. Teste `t-curtidas-conversa.mjs` (precisa de `dados-perfil.mjs` e `dados-diario.mjs`).
- **Navegar no app sem piscar (25/12/2026, 6 prints do dono, sem regra, função nem app novo):** (1) "Conexões" abria o perfil de alguém: a cada toque o app dá um toque de verdade no meio da página
  (`TelasPlugin.gesto`) e o Meu diário (`main.pg`) não tinha a proteção. Agora ela vai junto do `cobrir` (telas-nativas.js) para qualquer página e a tela-nativa.js engole esse toque. (2) A barra de baixo mora em cada página e sumia na
  troca: `segurarBarra` (rede-app.js) deixa uma cópia até a nova aparecer; **página nova com barra = pôr o nome em `COM_BARRA`**. (3) Selo ao lado do nome nas Configurações. (4) Capa dos vídeos antigos fica no aparelho
  (IndexedDB `hf-capas`, 200; some ao sair da conta) e a grade do perfil não baixa mais o vídeo inteiro (`preload="none"`). (5) Fotos da prévia do duo: anotadas em `hf-duo-fotos-<uid>` e pedidas antes do toque (`adiantarFotosDuo`).
  (6) Perfil de outra pessoa: Seguir e Mensagem aparecem antes das publicações. "O Perfil aparece por um instante nas Configurações" NÃO foi reproduzido; causa provável = o item 1 com a página ainda carregando: perguntar a ele. Teste
  `t-app-navegacao.mjs` (diario | config | duo com STORAGE=1). `t-rede` falha 2 itens também no código de antes.
- **Diário no app, gestos nas abas de cima e ícones da barra (26/12/2026, pedidos dele; PR depois do #397; sem regra nem função nova; APK novo):** (1) **Diário desenhado pelo app** a partir do
  feed.html (`ligarDiarioNoApp`; `QUADROS.feed` em telas-nativas.js, que exige `v: 2` do app: com APK antigo continua a página). Peças novas da tela do app: a página acompanha a rolagem (`segue`), o de cima some ao
  descer (`some`), "+" e pílulas soltos (`flut`), dois toques (`el._hfDuplo`), uma foto por vez (`el._hfPagina`), vídeo tocando na tela (`el._hfToca` → `VideoDiario.java`). Explorar e tudo que abre por cima continuam sendo
  a página. (2) **O dedo para o lado troca as abas DE CIMA** (Diário: Para você · Seguindo · Amigos · Textos · Vídeos; Perfil; Mensagens), nunca mais a barra de baixo (pedido dele: fica perto do dedo e é fácil tocar sem
  querer; NÃO voltar). Na 1ª aba do Diário, para a direita continua abrindo o Flash. Página com abas em cima = acrescentar em `DE_CIMA` (deslizar-flash.js). (3) Ícones novos: publicação, lupa e pessoas; o da aba aberta fica cheio
  (`--cheio/--miolo/--grosso`). (4) **Trocar entre tela do app e página sem piscar:** a página só se apaga depois que a tela do app aparece, e vice-versa (`doisQuadros`); a letra do app usa a linha de base e a largura do
  WebView (o duo "dava um leve aumento"). (5) Sair das Configurações por outra aba já deixa o Perfil pronto por trás (`voltarParaCasa`). (6) "Painel da equipe" vem no primeiro desenho (cópia `hf-equipe-<uid>`). Testes
  `t-diario-nativo` [360|claro|antigo], `t-troca-config`, `t-deslizar-flash`, `DiarioNoAparelhoTest`. O Firebase de teste trava com 4 abas abertas: os testes da rede soltam as que não usam.
  **Notificações refeitas, também no app (27/12/2026, PR depois do #412; sem regra, função nem app novo):** linhas de ponta a ponta (foto, frase com a hora, prévia curta, miniatura) e abas em texto (Tudo · Não lidas · Publicações · Seguidores · Social · Negócios · Enquetes · Suporte; só as que têm algo; o dedo para o
  lado troca). No máximo UM botão por linha, só quando falta a pessoa fazer algo (Seguir, Responder, Renovar; Aceitar/Recusar nos pedidos, em cima); tocar na linha abre, segurar mostra as opções. Saíram, NÃO voltar: etiquetas coloridas por tipo, "Ver publicação/Ver perfil", contadores, engrenagem e ✓✓ na tela (estão no ⋯). Na rede, no
  celular, o sino abre a página por cima (tela "avisos" do app); o painel lateral ficou nas outras páginas e no computador, com a mesma lista (`avisos-lista.js`; o que é comum em `avisos-copia.js`). Publicação e flash abrem por cima, no Diário já carregado (`S.abrirPublicacao`, `window.__hfAbrirPub`), e o voltar cai na lista como estava. A lista
  só troca a cópia do aparelho quando todas as fontes responderam (`avisos.chegou`, 10: **fonte nova no sino = pôr o nome lá e subir `FONTES`**). Corrigidos: segunda resposta do suporte no mesmo chamado e o aviso do plano (3 e 1 dia) não apareciam como novos; pessoa bloqueada aparecia no painel; no app, o perfil de alguém tocado numa página de cima ficava escondido
  atrás dela (valia também no Meu diário, `perfilSobrePagina`). Quem segura e abre menu embaixo do dedo precisa engolir o clique de soltar (`engolirClique`). Teste `t-notificacoes.mjs` (pagina | app [claro]; dados: `dados-notif.mjs`).
- **Aviso de download e painel (28/12/2026, 3 prints dele: "baixei um relatório e fiquei sem saber se tinha baixado"; sem regra nem função nova; APK novo):** `baixando.js` (sem deps): cartão embaixo "Preparando…/Baixando…" → "Baixado em Downloads" com **Abrir** (só no app) ou o erro; com a tela do app por cima o aviso vai para ela (`__hfTelaApp`/`__hfChatApp`). **Arquivo novo para baixar = `salvarArquivo(blob, nome, aviso)`, nunca um `<a download>` solto** (demorado: `comecarDownload` antes; erro explicado por quem chamou: `aviso.sair()`). No app também sai na barra de notificações (`HFAppPlugin` `andamento`/`abrir`, canal "Downloads"; tocar abre). App antigo: só o cartão, sem Abrir. Painel: Histórico de punições em blocos (`.ad-hs`, motivo em 2 linhas com "ver mais"), Negócios com "Tipo · Categoria" numa linha, topo de Estatísticas e Relatórios = lugar · Baixar · ⋯ (Comparar e Atualizar os números) e o período em abas. Teste `t-baixando.mjs [painel|app] [claro] [360]`.
- **Início como aba, barra parada, menu lateral e botões diretos (28/12/2026, 10 prints do dono; PR depois do #432; sem regra, função nem app novo):** (1) **O Início é a 1ª aba da rede** (`ABAS`/`QUADRO_DE` em rede-app.js): fica vivo, abre com a última lista guardada no aparelho (`copia-lista.js`, chave "inicio") e o servidor entra por trás; `index.html` sozinho só leva à rede quem já entrou neste aparelho (`hf-barra-av`; o Google continua vendo o index). inicio.js separa ler (`lerServidor`) de desenhar (`pintarTudo`); trocar o lugar refaz as listas, **nunca `location.reload()`**. Leitura presa = religa e tenta de novo, e sem nada diz "Não deu para carregar". (2) **A barra de baixo e o "+" NUNCA somem ao rolar, em nenhuma tela** (só o topo some): substitui as notas antigas. (3) Menu: nome e Painel da equipe no 1º desenho (`hf-menu-perfil`, `hf-equipe-<uid>`), o menu continua aberto por trás da página que ele abre (o voltar cai nele, no mesmo lugar) e virou camada do voltar.js; o painel da equipe abre por cima. Painel da equipe só com o número, sem texto embaixo; rodapé = 4 links, logo da Uni-lux e duas linhas (©, CNPJ). (4) **Botão vai direto ao destino:** `trocar()`/`cortina()` em rede-app.js põem a aba nova por baixo ANTES de a página de cima sair; página que nasce com algo aberto (`NASCE`) só aparece já com isso na tela (**endereço novo que abre janela = pôr em `NASCE`**); `feed.html?post=` e `?flash=` abrem no Diário já carregado; `usuarios.html?acao=destaque|arquivo` não mostra o Perfil (`html.hf-nasce`). (5) O 1º "voltar" no navegador não fazia nada depois de trocar de aba (a proteção "Sair?" não guardava `hfAba`). Teste `t-inicio-aba.mjs [aba|barra|menu|direto|preso] [claro]`. `t-app-navegacao` (config), `t-mensagem-perfil` (solicitação), `t-um-toque` (Meu diário) e `t-perto` (fim) já falhavam antes, iguais.

- **Páginas que saíam do lugar ao entrar (01/01/2027, 2 vídeos do dono; sem regra, função nem app novo):** (1) o quadro é 6 px mais largo que a tela (barra de rolagem do Android) e só a página devolvia os 6 px, depois de desenhada: entrava larga e encolhia, trocando o texto de linha. Agora a casca aplica antes do 1º desenho (`corte-quadro.js`: `aoEntrarPagina`/`aplicarCorte`), junto com as faixas do sistema. (2) "Nesta página" (Termos, Privacidade, Diretrizes, Como ordenamos) vinha aberto e o JS fechava: já vem fechado no HTML. (3) Vitrines, Reclamações, Entregas e Entregador: o que fica embaixo espera a lista (`vt-pronta`, `:has(.rq-sk)`, `.ent-sub`). (4) O logo da Uni-lux entrava borrado. (5) As 11 institucionais são desenhadas pelo app (`info-app.js`, antes do firebase.js); os cartões `.topico` da Ajuda e da Segurança viraram `.tema-info` (contavam como janela aberta). Testes `t-sem-pulo`, `t-info-app`.

- **Faixa de baixo ao abrir pelo menu lateral (01/01/2027, 4 prints do dono; sem regra, função nem app novo):** (1) as 11 institucionais não têm barra, mas o app guardava o lugar dela: vazio preto; entraram em `semBarra`. (2) Configurações, vitrines e outras com cópia no app abriam na hora e, até a página chegar, a faixa mostrava o rodapé do menu aberto atrás; agora a barra da casca fica no lugar (`segurarFaixa`). Conferidos os 20 links do menu. Teste: `t-faixa-baixo.mjs` (falha no código antigo).

- **Seta de voltar, tela preta das Reclamações e nomes das telas (02/01/2027, 2 prints do dono; sem regra, função nem app novo):** (1) a casca numerava as páginas abertas por cima de 1 em 1; quando o navegador recarregava a aba, recomeçava do 1, batia com um passo antigo do
  histórico (`hfPagina`) e a seta não fechava. Agora o número nunca se repete e a marca sai ao recarregar. (2) Página aberta por link, passando pelo login: a seta caía no login, que devolvia para a mesma página. O login sai do histórico (`location.replace`) e a seta ignora login como
  "página anterior" (12 páginas com `#leituraFechar`, `data-voltar`, corridas). (3) Tela preta no app só com o título: o desenho saía com a página ainda escondida (`hf-auth-checking`) e os blocos iam vazios; `montar()` agora espera. (4) O APK só aceita nome de tela de a a z:
  `reclOutra`, `socialOutra`, `como-ordenamos` e `socios-parcerias` eram jogados fora. Testes `t-voltar-paginas` e `t-reclamacoes-app preta` (falham no código antigo); o app de mentira agora recusa o nome igual ao de verdade.
