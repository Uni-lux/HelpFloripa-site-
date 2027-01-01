# Histórico: Ligações de voz e vídeo
<!-- Não ler inteiro: python3 .claude/skills/economia/economia.py buscar "palavra" --area ligacoes -->

- **Ligações de voz e vídeo (27/10/2026, PR depois do #101, MUDA REGRAS — não publicadas; 15 partes, 614 testes):**
  `chamadas.js` (sem rede.js; WebRTC 1 a 1): sinalização em `chamadas/{id}` {de, para, conv, tipo audio|video, status
  chamando|aceita|recusada|cancelada|perdida|encerrada, oferta, resposta, criadoEm, aceitaEm, fimEm, encerradaPor} +
  `candidatos/{auto}` {de, c, em}. Regras: só entre os 2 de uma conversa que existe (`conv` = ids em ordem), sem bloqueio;
  quem recebe atende com a resposta; qualquer um encerra; nada se apaga. `ICE.stun` Google/Cloudflare (grátis);
  **`ICE.turn` vazio**: sem TURN, parte das ligações em 4G/rede de empresa não conecta ("A rede não deixou conectar") —
  contratar Cloudflare TURN (credencial gerada por Cloud Function, precisa do Blaze). `ouvirChamadas(uid)` ligado no
  firebase.js (tela de chamada em qualquer página, campainha WebAudio + vibração, 45 s = perdida, ocupado = recusa).
  Chat: botões Vídeo e Ligar no topo (no celular a lupa sai do topo, fica no ⋯), cartão `cartao {tipo:"chamada", modo,
  resultado, duracao}` (NÃO usar `status` no cartão: colide com o cartão de status de pedido) com "Ligar de novo/Retornar".
  Tocar com o site fechado (notificação) ainda NÃO: precisa de push (FCM + Cloud Function, Blaze). Teste `t-ligacao.mjs`.
  Site ainda sem `manifest.webmanifest`/service worker (para virar app: PWABuilder/TWA ou Capacitor — perguntar a ele).
- **Aba Chamadas em Mensagens (28/10/2026, mesmo PR #106, sem regra nova; 2 índices novos `chamadas` de/para + criadoEm):**
  terceira aba em `.modos` (Pessoal | Negócios | Chamadas), `renderizarChamadas`/`lerChamadas` em mensagens.html (50 de cada
  lado; sem índice lê 150 sem ordem), feitas/recebidas/perdidas por dia, filtro Perdidas, ligar de volta, "Limpar registro"
  no aparelho (`hf-chamadas-<uid>`). Teste `t-registro-chamadas.mjs`.
- **Etapa C do servidor – TURN das ligações (03/11/2026, PR depois do #146, sem regra nova):** Cloudflare Realtime TURN.
  `functions/turn.js` (`lerServidores` tira portas 53 e o que não é stun/turn, aceita os 2 formatos; `limiteDia` 60/dia;
  `urlCloudflare` .../v1/turn/keys/{id}/credentials/generate-ice-servers) + callable `credenciaisTurn` (segredos
  CF_TURN_KEY_ID/CF_TURN_TOKEN, ttl 4 h, `turn_uso/{uid}` {dia, n}; no emulador `TURN_API` no .env.local). Site:
  `servidor.js` `TURN_LIGADO = false`; `chamadas.js` `servidoresIce()` (callable com 8 s, nunca segura mais de 3,5 s,
  sessionStorage `hf-turn` {iceServers, ate} ou {falhou: +10 min}; quem liga pede junto com o microfone, quem recebe pede
  enquanto toca) e `iniciarConexao(..., turn)`. CSP de TODAS as páginas com connect-src libera a URL das Functions
  (chamadas.js roda em todas pelo firebase.js). Corrigido: a campainha fechava o AudioContext duas vezes (erro na página).
  Falta ele: criar o TURN no Cloudflare, segredos e deploy (`_regras/TURN-LEIA-ME.md`) e avisar para virar true.
  Teste `t-turn.mjs` (19). `t-registro-chamadas` falha no "separado por dia" também sem a mudança (depende da data).
- **Ligações revisadas + flash direto do Mensagens (09/11/2026, PR depois do #168, sem regra nova):** pedido dele
  ("ajeite a ligação, procure bugs" e "o flash pela mensagem demora demais, faça ligação direta como o Instagram").
  **chamadas.js (v=3):** na rede (rede.html) os 4 quadros carregam o firebase.js e cada um ouvia: a ligação tocava 4 vezes
  (3 em quadros escondidos, tocando 45 s depois de atender). Agora `comum()` = `top.__hfLig {dono, emChamada}`: só UMA
  janela ouve (a de cima sempre assume; um quadro assume se ninguém ouve e confere de 4 em 4 s), "ocupado" vale para todas
  (`ocupado()`/`marcarOcupado`, `window.__hfEmChamada`), e o quadro que recebe sobe por cima da aba atual
  (`__hfShell.porCima(w, sim)` em rede-app.js, classe `.hf-quadro.por-cima`, conta por quadro). Bugs corrigidos: foto de
  quem liga (lia `foto`, o campo é `fotoPerfil`; `fotoSegura`), nome com limite de 2,5 s (`nomeDe` troca depois),
  cancelar durante a criação deixava "chamando" 45 s (`ctx.criada`/`fimPendente`), microfone ficava ligado se quem ligou
  desistiu enquanto o outro atendia, atendida/recusada em OUTRO aparelho da mesma conta continuava tocando ("Atendida em
  outro aparelho"), `ouvirChamadas` não parava o ouvinte antigo ao trocar de conta, "Conectando…" para sempre (`vigiar`:
  30 s para conectar, queda = "Reconectando…" e 15 s para voltar, `iceConnectionState` no Safari antigo), trilha sem stream
  (`ev.track`) e `play()` explícito (iPhone), virar câmera para a câmera atual ANTES de pedir a outra (só vídeo), campainha
  `resume()` em quadro sem toque e vibração só com `userActivation`, `pagehide` encerra a ligação (avisa o outro lado),
  tela acesa na chamada de vídeo (`wakeLock`). Sem regra nova (os campos gravados são os de sempre).
  **Flash direto:** antes, tocar num flash do chat trocava o quadro do Mensagens pela página do Diário inteira e o visor
  ainda esperava baixar TODOS os flashes da pessoa (com as fotos). Agora `flash-direto.js` (sem deps: `textoDoFlash`/
  `lerFlashTexto` com as datas marcadas `{__ts}`, `guardarParaAbrir`/`pegarGuardado` na aba por 2 min) e
  `ligarFlashDireto` (mensagens-app.js: miniatura, cartão da caixa `f` e "Adicionar ao seu flash"): na rede,
  `__hfShell.abrirFlash(id, texto, {repostar})` abre no quadro do Diário (`window.__hfAbrirFlashId`/`__hfRepostarFlash`
  do feed.js) por cima do chat — fechar/voltar volta para a conversa como estava (medido: 180 ms); fora da rede troca de
  página com o flash guardado e fechar volta ao chat (`history.back` quando veio do site). `abrirFlashPorId(id, {texto,
  aoAbrir, aoFechar, aviso})` abre NA HORA com o flash tocado (ou a lista que o Diário já tem) e os outros entram por trás
  (`completarLista` → `_trocarLista` do visor, que mantém o flash e o tempo da barra). Teste `t-ligacao2.mjs` (35).
- **Registro de chamadas e cartão da ligação refeitos (09/11/2026, PR depois do #169, sem regra nova):** prints dele.
  chamadas.js: `descreverChamada({modo, resultado, duracao, saiu})` = um texto só para o cartão do chat, a prévia da
  conversa e a aba Chamadas (antes o cartão dizia "cancelada" e o registro "Não atendida" para a mesma ligação): quem ligou
  vê Cancelada / Sem resposta / Não atendida; quem recebeu e não atendeu vê "Chamada de voz perdida" (vermelho); atendida =
  duração `duracaoTexto` ("2 min 05 s", "1 h 03 min"); "Ligação de voz" virou **"Chamada de voz"** em todo lugar.
  `textoChamada(c, saiu)`. Cartão (`cartaoChamada`, `.chamada-msg`): neutro dos dois lados (fundo do painel), ícone na cor
  da situação, "Você ligou · 2 min 05 s" / "Ligou para você" / "Você não atendeu" e botão largo (perdida = "Retornar a
  chamada" em azul). Aba Chamadas: "Nova chamada" (`abrirNovaChamada`: suas conversas com busca, voz/vídeo), "Limpar",
  filtros Todas · Perdidas (com número) · Recebidas · Feitas (grade de 4, cabem em 360 px), busca com 7+ ligações,
  ligações seguidas da mesma pessoa/dia/jeito numa linha "(2)", bolinha vermelha nas perdidas novas, duração pela
  sinalização (aceitaEm→fimEm), tocar na linha = histórico com a pessoa (`abrirDetalheChamadas`: Mensagem · Voz · Vídeo,
  N chamadas + tempo total, cada ligação, "Tirar do registro" = `tirados[uid]` no aparelho). `t-registro-chamadas.mjs`
  refeito (25, fuso de Brasília no Node); `t-ligacao` com os textos novos.
- **Ligação presa em "Conectando…" (09/11/2026, mesmo PR #170, sem regra nova):** relato dele (com a irmã, no 4G).
  **Bug de verdade:** quem ligava começava a ouvir `chamadas/{id}/candidatos` ANTES de gravar a chamada; a regra (que lê a
  chamada com get) recusava, a escuta morria calada e quem ligou NUNCA recebia os caminhos (ICE) de quem atendeu — no Wi-Fi
  às vezes conectava por peer-reflexive, no 4G não. Agora `iniciarConexao` devolve `ouvirCandidatos()` (quem liga chama
  depois do setDoc, quem atende logo) e escuta recusada tenta de novo até 5 vezes. Também: o "tuu… tuu…" de quem ligou para
  quando a outra pessoa atende (antes só ao conectar), quem atende perde a animação `.tocando`, aviso de demora aos 9 s e,
  aos 30 s, "Não foi possível conectar" com o motivo (`motivoFalha` pelo `diag` {tipos, remotos}). Sem TURN, redes móveis
  muito fechadas continuam podendo falhar (TURN pronto, espera o Blaze). Teste `t-ligacao-falha.mjs` (bloqueia o ICE).
- **Ligação profissional, chat "preto e azul", Chamadas e figurinhas (09/11/2026, PR depois do #170, MUDA 1 REGRA — não
  publicada; 17 partes, 785 testes):** prints dele. **Ligação** (chamadas.js): tela nova (topo com Minimizar, nome, situação e
  "Criptografada de aparelho a aparelho"; cartão embaixo Câmera · Silenciar · Virar · Encerrar). **Minimizar**
  (`minimizar`/`expandir`): pílula `chamada-mini.js` (sem deps, `criarMini(doc, {nome, foto, mudo, aoAbrir, aoMic,
  aoEncerrar})`, arrastável na vertical, `hf-lig-mini-y`); na rede a casca desenha a pílula na página de cima
  (`__hfShell.chamadaMini`) e o quadro desce (`porCima`), em qualquer aba; tocar volta. Sair da página com ligação
  conectada pergunta (`beforeunload`). **Canal direto** (DataChannel `negotiated` id 0): estado `{t:"estado", mic, cam}` →
  `pintarOutro` ("Fulano silenciou o microfone"/"desligou a câmera", vídeo do outro só com a câmera ligada).
  **Câmera numa ligação de voz:** quem liga cria `addTransceiver("video", sendrecv)` e quem atende muda o recvonly para
  sendrecv antes da resposta → ligar/desligar a câmera = `replaceTrack` sem renegociar. O som do outro vai SEMPRE pelo
  `<audio>` (o `<video>` é mudo). Câmera 720p/30 com foco/exposição/balanço contínuos (`ajustarCamera`). Alto-falante NÃO
  (o navegador do celular não deixa escolher a saída). **Bug do #170:** a classe `.lg` do cartão da ligação colidia com
  `.avatar.lg` (foto das Configurações do Mensagens encolhida) → cartão agora é `.lig`. **Chat** (fim do mensagens.css):
  seus balões em degradê ciano (#10b6f2→#0082bd) com letra branca, os da outra pessoa quase pretos (#121a20) no escuro e
  brancos no claro, cantos de 18 px com "rabinho" na 1ª do grupo, "lida" em branco, áudio com botão branco, botão de enviar
  em degradê, foto do topo com anel. **"Visto por último"** como no WhatsApp ("visto por último hoje às 23:29"; dia da semana
  até 6 dias; `statusTopo` desliza o texto quando não cabe). **Chamadas:** número da pílula Perdidas = só as NOVAS (some
  depois de abrir). **Figurinhas do Flash:** hora/data/lugar/#/@ em pílula com o ícone numa bolinha (`ICONE_FIG` = traço SVG,
  o canvas desenha com `Path2D`, `MED_FIG`), 5 estilos (`EST_FIG`: Clássico, Vidro, Noite, Help Floripa, Vibrante), texto sem
  o símbolo (`rotuloFig`). **Pinça em todas:** enquete/teste/caixa/contagem/link aumentam e diminuem (sem girar) → `k` 0,6–1,3
  no próprio mapa (`kDe`; regra só aceita a chave, o visor prende ao desenhar — conferir o valor estourava o limite de 1.000);
  escala no MESMO `transform` depois do translate (a propriedade `scale` escorregava a figurinha); visor `encaixar(w, fx, fy,
  k)`; sem as regras `semCamposNovos` tira o `k`. **Diário de um lugar/#** (`feed.html?local=`/`?tag=`): cabeçalho
  `#feedLugar` (ícone, nome inteiro, nº de publicações, Como chegar, Publicar aqui, voltar) e sem a fileira do Flash e a linha de
  filtros (`body.modo-lugar`). Testes `t-ligacao3.mjs` (21), `t-flash-figurinhas2.mjs` (14); `t-ligacao`, `t-ligacao2`,
  `t-ligacao-falha`, `t-registro-chamadas` usam `.lig`.
  **Papel de parede do Mensagens (mesmo PR):** padrão = Pontilhado (`CONFIG_PADRAO.fundo: "padrao"`, primeiro da lista); a
  Ponte virou só uma opção. Quem tinha "ponte" salvo sem `fundoEscolhido` (era só o padrão antigo) passa para o Pontilhado;
  escolher um fundo grava `fundoEscolhido: true`. Teste `t-papel-parede.mjs` (5).
- **Ligação parte 4 + seleção (09/11/2026, PR depois do #175, sem regra nova):** prints dele. **Receber ligação**
  (`montarEntrada` em chamadas.js): atalhos Mensagem (recusa e manda uma resposta pronta `RESPOSTAS` pela conversa,
  `mandarResposta` com `comRitmo`) e Silenciar (só o toque) + trilho `.hfl-desliza`: arrastar a bola para a direita atende,
  para a esquerda recusa (≥62% do caminho; menos volta), as pontas (`.hfl-bt.atender`/`.hfl-bt.fim`) também são botões.
  **Topo espremido:** com o Minimizar `hidden` em página com `[hidden]{display:none!important}` o nome caía na coluna de
  48 px → `grid-column` fixo. **"Conectando…" quando a outra pessoa liga:** oferta e resposta agora levam os caminhos (ICE)
  dentro do SDP (`esperarCaminhos` 1,5 s na oferta / 2,5 s na resposta, `sdpDe`), assim funciona mesmo se o aparelho de quem
  liga tem a versão antiga (app aberto há horas) que não recebia os candidatos. **Pílula** (chamada-mini.js v=2) mais
  compacta + botão Recolher → **bolha** no canto (foto + tempo, arrasta e gruda no lado mais perto; `hf-lig-mini` na aba).
  **Chamadas:** UMA linha por pessoa (na posição da mais recente, "(N)", "2 perdidas · 2 outras", número vermelho das novas)
  e histórico (`abrirDetalheChamadas`) com foto grande, "Última: hoje às", Mensagem/Voz/Vídeo, números Chamadas · Feitas ·
  Recebidas · Perdidas, tempo total e as ligações por dia em cartões (`.rcd`, `grid-auto-rows: max-content`: com
  overflow hidden a linha encolhia). **Seleção marcava 2:** ao segurar, a seleção mudava a lista (o topo e as abas sumiam)
  e o `contextmenu`/`click` do celular caía na conversa de baixo → `travarToque` ignora os dois até o dedo sair (+350 ms) e a
  barra de seleção fica POR CIMA do topo (a lista não se mexe); "1 selecionada", sino cortado no Silenciar.
  Testes `t-ligacao4.mjs` (27); `t-ligacao` (Silenciar), `t-ligacao-falha` (tira os caminhos do SDP também) e
  `t-registro-chamadas` (uma linha por pessoa) atualizados. PR #176 mesclado.
- **Revisão das ligações (19/12/2026, PR #302, MUDA 1 REGRA — não publicada; 9 partes, 1261 testes):** pedido dele
  ("procure bugs"). (1) Reconexão: tentativa sem resposta deixava o `pc` em "have-local-offer" e as seguintes não mandavam
  nada → `rollback` e pedido novo a cada tentativa (`t-ligacao-reconectar` +5). (2) A escuta passando para outra janela
  enquanto tocava (rede: quadro → página de cima) recusava a PRÓPRIA ligação como "ocupado" → `comum().chamadaId` e
  `receber` ignora a mesma id (`t-ligacao-escuta.mjs`). (3) Trava da tela da chamada de vídeo pedida de novo ao voltar para
  o app (`pedirTelaAcesa` no visibilitychange). (4) **"Ocupado"**: status `ocupada` (regra nova no encerrar; sem ela cai em
  "recusada"); quem liga vê "Ocupado · em outra ligação", cartão/registro "Ocupado", para quem estava ocupado vira perdida e
  `pushChamadaPerdida` avisa (deploy da função). Fica de fora: resposta de reconexão atrasada aplicada a um pedido mais novo
  (janela pequena; resolver exigiria um número no pedido = regra nova).
- **2ª revisão das ligações (19/12/2026, mesmo PR #302, sem regra nova):** relógio do aparelho adiantado (≥45 s = a
  ligação NUNCA tocava; menos = tocava 3 s): a escuta (`includeMetadataChanges`, `primeira` até a 1ª resposta do servidor)
  só usa a hora de criação para as chamadas que já estavam no banco, a que chega ao vivo toca 45 s (`receber(id, d, restante)`);
  quem recebe grava "perdida" ao fim do toque (chamada "fantasma" de quem caiu não fica "chamando") e não corta quem está
  atendendo; quem liga trata "perdida" do outro lado; fim avisado pelo canal direto (`avisarFim`, `{t:"fim"}` →
  `ctx.aoFimRemoto`) e a tela fecha sem esperar o banco; câmera parada depois de virar com falha saía na frente (removida);
  microfone que para (`ended`) é pedido de novo e trocado (`vigiarMic`, `AUDIO`); resposta rápida confere a conversa e diz se
  não deu; sem internet avisa na hora e banco sem resposta desiste em 15 s com a gravação da fila cancelada logo atrás.
  Teste `t-ligacao-revisao2.mjs` (30; 9 itens falham no código antigo).
- **Alto-falante no app + última vistoria (19/12/2026, mesmo PR #302, sem regra nova; deploy de functions:conferirMensagem,
  montarRankingDiario e presentes):** `AudioLigacaoPlugin.java` (plugin "AudioLigacao": iniciar {alto} = MODE_IN_COMMUNICATION,
  botões de volume no volume da ligação, saída padrão = fone Bluetooth/com fio se houver, senão alto-falante no vídeo e telefone na
  voz; rota {alto|fone|bluetooth|fio} (Android 12+ setCommunicationDevice, antes speakerphone/SCO); reaplicar (o WebView mexe na
  saída quando o som começa); proximidade {ligar} = PROXIMITY_SCREEN_OFF_WAKE_LOCK (permissão WAKE_LOCK); parar; evento "mudou"
  quando fone entra/sai). chamadas.js `saidaDoSom(ctx, camLigada)` (só com `top.Capacitor.Plugins.AudioLigacao`): botão
  "Alto-falante" entre Silenciar e Virar; sem fone alterna alto/telefone, com fone abre a lista "Saída do som" (nome do aparelho,
  ✓); ligar a câmera na voz vai para o alto-falante; sensor só no telefone, câmera desligada e tela não minimizada; plugin que
  falha = botão escondido (`iniciado`); tablet sem telefone = sem botão; `finalizarLocal` chama `audioParar`; página nova sem
  ligação chama `parar()` se ficou ativo. Não dá para ouvir aqui: conferir no celular (Chromium do WebView usa o fluxo de voz
  quando o microfone está aberto, então a troca deve valer). Teste `t-alto-falante.mjs` (40, plugin de mentira).
  **Vistoria:** um comentário `//` engoliu código no meio da linha e quebrou o chamadas.js no navegador — o `node --check` NÃO
  pegou (passa arquivos com import como se fossem outra coisa): conferir sintaxe com acorn
  (`npm i acorn` no scratchpad; `acorn.parse(src, {ecmaVersion: "latest", sourceType: "module"})`). Funções: notificação de
  mensagem respeita conversa silenciada, solicitação não aceita, mensagem apagada e bloqueio (passava sem `uid`); ranking do
  Diário sem publicação escondida (`ocultoAte` no futuro/guardada); presente aceito que não é Pix/mimo só se conclui depois de
  usado. 21 testes do servidor + t-push + t-servidor passando; regras 1261 nas duas versões (104.281 bytes para publicar).
- **Gavetinha da ligação + número no ícone do app (19/12/2026, mesmo PR #302, sem regra nova; deploy das funções de
  notificação):** pedido dele (print do WhatsApp: "original, elegante, compacta, puxa e aparece a gavetinha").
  `montarGaveta(ctx, botoes, pintarControles)` em chamadas.js: `.hfl-bts.gav` = alça `.hfl-alca` + `.hfl-linha` (ícones;
  Encerrar em pílula vermelha) + `.hfl-gav-mais` (conexão medida por `getStats` a cada 3 s só aberta: "Conexão ótima ·
  direta · 40 ms" com barrinhas `data-n`, e extras `.hfl-extra` "Usar o site" (minimiza) e "Minha imagem" (`ctx.semPrevia`,
  só com câmera)). Fechada: nomes só para leitor de tela. Abre puxando a alça/espaço vazio para cima (>28 px ou rápido),
  fecha para baixo, toque parado na alça alterna (com pointer capture o click não chega na alça: tratado no pointerup;
  teclado = click com detail 0), Esc fecha; escolha em `hf-lig-gaveta` (sessionStorage). Teste `t-ligacao-gaveta.mjs` (31).
  **Número no ícone** (pedido dele, print do Instagram): `avisarPush` soma +1 em `usuarios.pushBadge` (menos "chamada"
  tocando e "teste", `NAO_CONTA`) e manda `android.notification.notificationCount` + `data.badge`; sw.js
  `navigator.setAppBadge` (app instalado pelo navegador); `ligarContador` (push.js, janela de cima, firebase.js em toda
  página): ao abrir/voltar, `clearAppBadge`, no app `removeAllDeliveredNotifications` e `pushBadge: 0` (1 gravação, só se
  havia algo). Launcher sem número mostra só a bolinha (depende do celular). t-push-app (23) confere.
  Também: `seed.mjs` grava `saida/seed-ids.json` junto (testes que liam o antigo falhavam com permission-denied).
  **PUBLICADO por ele em 19/12/2026:** PRs #302 e #303 mesclados (o #302 entrou sem os 2 últimos commits, que foram no
  #303), funções conferirMensagem, montarRankingDiario, presentes e as push* no ar, regras publicadas (9 partes) e o APK
  com o alto-falante compilado no Actions (a 1ª tentativa falhou por queda do Maven Central; rodar de novo resolveu).
  Falta ele: conferir no celular o alto-falante, o fone Bluetooth, a gavetinha e o número no ícone.
- **Ligação em tela cheia pedida ao entrar (20/12/2026, PR depois do #313, sem regra nova):** pedido dele. No Android 14+
  nenhum app liga "Notificações em tela cheia" sozinho; o máximo é abrir o ajuste certo. push.js `convidarTelaCheia(uid)`
  (chamado pelo `convidarPush` quando as notificações ficam ligadas no app): se `HFNotif.estado().telaCheia` é false, cartão
  "Ligações em tela cheia" → "Permitir" = `abrirAjusteTelaCheia` (HFNotif.ajusteTelaCheia); o cartão fica até a pessoa voltar
  com a permissão (`visibilitychange`); "Agora não" = 3 dias, no máximo 3 vezes (`hf-telacheia-convite-<uid>`). `cartaoConvite`
  aceita `op` {titulo, texto, botao, rotulo, icone, fica, conferir}. Configurações › Notificações no celular: `#pushTelaCheia`
  só no app e sem a permissão. Navegador, app antigo e Android < 14 não veem nada. Teste `t-tela-cheia.mjs` (17).
- **Notificações e ligações no estilo WhatsApp (20/12/2026, PR #318, sem regra nova; `notifAcao` precisa de deploy; APK novo):**
  prints dele. App: `ChamadaActivity` (ligação recebida nativa: deslizar para cima/dois toques atende, Recusar, Mensagem =
  recusa e abre a conversa; fullScreenIntent e o toque na notificação abrem ela; `fechar(id)` no chamada_fim). Abertura
  animada só sem login (`HFNotif.sessao({logado})` do firebase.js → prefs `hf_sessao`; com login ou vindo de notificação/
  ligação, só o fundo do sistema até a página carregar). Notificação de mensagem em QUALQUER aba do app (antes só com o app
  fechado), menos a conversa aberta e à vista (`HFNotif.conversa({id})` do mensagens-app.js `avisarConversaAberta`); no app
  o site não toca o som (o app toca). `captureInput: false` (com true o Capacitor tirava as sugestões do teclado — era a
  causa). Servidor: "lida" e "responder" pela notificação gravam `lidoEm` (`campoLeituraServ`: confirmação de leitura da
  conta e restritos). Wi-Fi com escuta presa: `window.__hfReconectar` (firebase.js: troca de rede, volta ao app depois de
  45 s) e vigia da conversa aberta (`conferirConversa`, 30 s, 1 leitura; servidor mais novo que a escuta ou sem resposta =
  religa). Teste `t-conexao-presa.mjs`.
- **Ligação rápida, sem bipe trocado, e o fim dos "lags" (21/12/2026, PR depois do #318, sem regra nova; deploy de
  `functions:ligacao,functions:pushChamada` + APK novo):** vídeos dele (Help Floripa × WhatsApp). (1) Aviso da ligação:
  `avisarPush` faz as leituras ao mesmo tempo (conta, bloqueios, perfil, chave; `perfilDe` guarda a promessa) e quem liga
  chama a função **`ligacao`** (chamavel: `aquecer` ao tocar em ligar e ao abrir uma conversa, no máximo 1×/4 min
  `aquecerLigacao`; `avisar {id}` logo depois de criar a chamada, só quem ligou). O aviso sai UMA vez:
  `servidor_eventos/ligacao_{id}` (create; o gatilho `pushChamada` fica de reserva). (2) **`ligacao.html` + `ligacao.js`**:
  página leve que o "Atender" do app abre (`Notificador.urlAtender`: `ligacao.html?atender=ID&conversa=C`), atende sozinha
  (`atenderPorId` em chamadas.js, sem esperar a escuta) e, no fim (`hf:chamada-fim` do `finalizarLocal`), vai para a conversa;
  chamada já terminada = aviso + conversa. firebase.js nessa página só liga as chamadas (sem avisos/convites/cidade).
  MainActivity carrega o endereço da notificação NA HORA (`stopLoading` + `loadUrl`, antes ia para a fila e a página inicial
  aparecia antes). (3) Toque de quem recebe (`toqueRecebendo`): atendendo pela notificação nada toca; no app o toque do
  celular (`HFNotif.toque({tocar})`, RingtoneManager em repetição + vibração, só com a tela à vista; `pararToque` ao atender e
  no `chamada_fim`); no navegador o bipe de sempre. (4) **Notificação de mensagem abria a lista:** o resumo do grupo
  (`hf-resumo`, abre `mensagens.html`) saía mesmo com UMA conversa e vários celulares mandavam o toque para ele; agora só com
  2+ conversas na tela (`conversasNaTela`), refeito no `tirar`. (5) **"Lags":** o vigia da conversa (PR #318) religava a
  internet do Firebase a cada 30 s na rede (a leitura do servidor fica pendurada na aba de Mensagens, que divide a cópia do
  aparelho com as outras abas) — agora sem resposta não religa; "troca de rede" só quando muda o TIPO (Wi-Fi ↔ dados; o evento
  vinha a cada mudança de velocidade) e "voltou ao app" só depois de 3 min no fundo. Teste `t-ligacao-rapida.mjs` (19);
  `t-push` apaga a marca da ligação reaproveitada. Medido no emulador: recebido na rede ~120 ms, sozinho ~80 ms.
- **Ligação em andamento e chamada sem fim (21/12/2026, PR depois do #319, sem regra nova; deploy de
  `functions:ligacao,functions:pushChamada` + APK novo):** relato dele. (1) **`LigacaoServico.java`** (serviço em 1º plano
  tipo microfone|câmera, canal `hf_em_ligacao`): notificação fixa CallStyle.forOngoingCall com foto, nome, tempo correndo
  (`setUsesChronometer` com `desde`) e Encerrar; tocar volta ao app; também mantém o microfone vivo com o app no fundo.
  `HFNotif.emLigacao({ativo, nome, foto, video, desde, situacao})` e evento "ligacao" {acao: encerrar} (`avisarLigacao`;
  tirar o app dos recentes também encerra). chamadas.js `servicoLigacao(ctx, ativo)`: liga depois do microfone (quem liga e
  quem atende), atualiza ao conectar, desliga no `finalizarLocal`. Manifest: FOREGROUND_SERVICE(_MICROPHONE/_CAMERA) — **na
  Play Store o tipo microfone pede declaração no Console**. (2) **Chamada "chamando" para sempre:** com o app de quem ligou no
  fundo o relógio de 45 s congelava; agora `expirarLigacao` (functions/index.js) grava `perdida` com `encerradaPor:
  "servidor"` 46 s depois do aviso (quem enviou o aviso espera; `timeoutSeconds: 120`; no emulador roda por fora porque lá os
  gatilhos são em fila). (3) **Atender pela notificação com a página antiga aberta no fundo RECUSAVA:** o `pagehide` chamava
  `encerrarJa` da ligação que ainda tocava; agora `ctx.tocandoAqui` → `soltar()` (só fecha a tela). Teste
  `t-ligacao-rapida.mjs` (29).
- **Ligações nativas no app, etapa 1 do "app de verdade" (21/12/2026, caminho 2 escolhido por ele: nativo por etapas,
  começando pelas ligações; PR depois do #320, sem regra nova; deploy de `functions:ligacao` + APK novo):**
  `LigacaoNativa.java` = motor (WebRTC nativo `io.getstream:stream-webrtc-android:1.3.10` + Firestore/Auth nativos pela
  `firebase-bom:35.3.0`) no MESMO formato do site (chamadas/{id}, candidatos, canal "hf" id 0, reoferta/reresposta), então
  app ↔ navegador conversam. `EmLigacaoActivity` = tela em andamento (foto ou vídeo em tela cheia + o seu arrastável,
  Silenciar · Alto-falante · Câmera · Virar · Encerrar; voltar não encerra). `ChamadaNativaPlugin` ("ChamadaNativa"):
  estado, entrar({token}), sair, ligar (responde no FIM com {status, duracaoSeg}; o site escreve o cartão), recebida (com o
  app aberto a escuta do site manda a ChamadaActivity tocar, `tocar: "1"` = `HFNotifPlugin.tocarToque`). Login nativo: função
  `ligacao` ação **`token`** (`createCustomToken` da própria conta). chamadas.js: `nativaPronta(uid)` (sessionStorage
  `hf-nativa-falhou` 10 min), `ligar()` delega, `receber()` delega, `sairNativa()` (firebase.js ao sair da conta).
  ChamadaActivity atende/recusa pelo motor quando `LigacaoNativa.pronto`; sem microfone/câmera liberados ou se o motor falha
  antes de aceitar → o site atende (ligacao.html). **Chave `LIGACAO_NATIVA` em servidor.js** (false = tudo pelo site e o app
  sai do Firebase nativo). Compilado AQUI (Android SDK em /opt/android-sdk, Node 24 em /opt/node24, ambiente
  "HelpFloripa-site-" com dl.google.com liberado); NÃO testado num celular (sem KVM aqui). Teste `t-ligacao-nativa.mjs` (14,
  app de mentira). Falta (próximas etapas): Telecom/ConnectionService (ligação no sistema do celular), câmera no meio de uma
  ligação de voz, TURN no motor, o cartão no chat quando a página fechou no meio, App Check (Play Integrity) no Firebase do app.
- **Ligação nativa, 1º teste dele (22/12/2026, PR depois do #320, sem regra nova; só APK novo + site):** prints dele.
  (1) "Conectando a chamada…" ao atender = o botão **Atender da notificação** abria o site (ligacao.html): agora abre a
  ChamadaActivity com `atenderJa: "1"` (Notificador), que atende pelo motor nativo na hora (sem ele, o site, como antes).
  (2) Espera dos caminhos (ICE) termina 250 ms depois do 1º caminho pela internet (srflx) — no motor (`srflxEm`) e no site
  (`esperarCaminhos`); antes quem atendia via "Conectando…" 2,5 s. (3) EmLigacaoActivity: minha imagem embaixo à direita,
  acima dos botões (gruda no canto mais perto ao soltar, `posicionarLocal`), recuos das barras do sistema, botões do tamanho
  que cabe (`tamBotao`), tocar no vídeo esconde nome/botões, **janelinha flutuante** (PiP 9:16 com Encerrar; voltar ou sair do
  app na chamada de vídeo; `setAutoEnterEnabled` no Android 12+; manifest `supportsPictureInPicture`). (4) Site: a gavetinha
  crescia para cima e o click do mesmo toque caía no botão que ia parar embaixo do dedo (Alto-falante ligando sozinho):
  `engolirAte` ignora esse click; telas baixas (`minmax(0, 1fr)`, foto `min(156px, 24vh)`, `@media max-height` 600/460) e a
  minha imagem acima da gavetinha (`--hfl-rod`). "Suelane silenciou o microfone" nos dois prints: o código manda o estado
  certo; provável que ela tenha tocado em Silenciar (perguntar). Teste `t-ligacao-telas.mjs` (17; o toque da alça no
  Playwright não reproduz o bug do Android). PiP e a tela nativa não dá para testar aqui (sem Android).
- **Revisão das ligações nativas (22/12/2026, PR depois do #321, sem regra nova; só APK novo + site):** (1) cartão da
  ligação no chat quando a página que ligou fechou no meio: ChamadaNativaPlugin guarda o resultado (`pendentes`, prefs
  `hf_lig_nativa`, 7 dias, ≤20) e a página do Mensagens escreve depois de 15 s (`cartoesPendentesNativa`/`nativaCartaoFeito`
  em chamadas.js, `cartoesDeLigacoesNativas` em mensagens-app.js); o `Fim` do motor agora leva o id (antes `atual` já era
  null). (2) Toque duplo: com a tela da ligação já aberta pela escuta do site, a notificação não toca de novo
  (`ChamadaActivity.mostrando`) e a notificação que já tocava sai quando a tela abre. (3) Som: foco do áudio (música de
  outros apps para), fone conectado/tirado no meio troca a saída sozinho (`AudioDeviceCallback`), Bluetooth no Android ≤ 11
  pelo SCO. `t-ligacao-nativa` 17.
- **2ª varredura das ligações nativas (22/12/2026, PR depois do #322, sem regra nova; só APK novo):** notificação
  "Em ligação" podia ficar presa depois do fim (a foto que baixava recolocava; `LigacaoServico.ativo` + cancel no
  `desligar`); ChamadaActivity e EmLigacaoActivity com os recuos das barras (Android 15+ desenha por baixo delas;
  targetSdk 37); a tela de chamada recebida acompanha `chamadas/{id}` pelo banco e fecha quando deixa de "chamando"
  (antes só pelo push chamada_fim); voltar na tela que veio da escuta do site põe a notificação tocando (antes a ligação
  sumia sem como atender); Recusar da notificação recusa pelo motor nativo; ACTION_CANCEL no arrasto não atende.
- **3ª varredura das ligações nativas (22/12/2026, PR depois do #323, só APK novo):** ligar de novo logo depois de desligar
  (a EmLigacaoActivity é singleTask e ainda estava fechando): `onNewIntent`/`recreate` com a ligação nova e o fim só fecha
  a tela se a ligação é a dela (`fechando` evita fechar várias vezes); o toque da tela de chamada (`tocarToque`) respeita o
  "Não perturbe" (só alarmes/silêncio = sem som nem vibração).
- **4ª varredura das ligações (22/12/2026, PR depois do #324, só APK novo + site):** a notificação de ligação baixava a
  foto ANTES de aparecer (até 8 s com internet ruim): agora aparece na hora com a foto guardada ou as iniciais e a foto entra
  depois sem recomeçar o toque (`fotoGuardada`, cache em memória + `cacheDir/fotos-notif`, `_atualizar` →
  `setOnlyAlertOnce`, `ativa(ctx, tag)` não recoloca ligação que acabou). Com o app aberto, o site esperava o nome de quem
  liga até 2,5 s antes de mandar a tela tocar: agora no máximo 0,6 s e a ChamadaActivity lê o nome/foto pelo Firebase do
  app se veio sem.
- **Janelinha da chamada de vídeo e o "voltar" do Android 16 (22/12/2026, PR depois do #326, sem regra nova; só APK novo
  + site):** relato dele (saindo do app a janelinha não aparecia e o vídeo parava). Causas: (1) o app é targetSdk 37 e no
  Android 16+ o "voltar" NÃO chama o `onBackPressed`: EmLigacaoActivity e ChamadaActivity fechavam a tela → agora
  `registerOnBackInvokedCallback` (API 33+) chama o mesmo `voltar()`; (2) ligação que foi pelo SITE dentro do app não tinha
  janelinha nenhuma → MainActivity `supportsPictureInPicture`, `HFNotif.emLigacao({video})` → `MainActivity.ligacaoVideo`
  (autoEnter API 31+, `onUserLeaveHint` antes), `onPictureInPictureModeChanged` põe `html.hf-pip` + evento `hf:pip`
  (chamadas.js `aoPip`: minimizada abre de novo e volta minimizada; CSS só o vídeo), fim da ligação na janelinha =
  `moveTaskToBack`; (3) janelinha desligada nas configurações (Xiaomi/Samsung): `JanelaPip.java` (`existe`, `permitida`
  pelo AppOps, `abrirAjuste`, `params` 9:16 + Encerrar) e atalho "Janelinha flutuante desligada · Ativar" na tela nativa e
  no site (`HFNotif.pip()`/`ajustePip()`, `.hfl-pipav`); (4) sem janelinha, o Android corta a câmera de quem não está à vista
  (imagem congelada do outro lado) → câmera pausa e o estado leva `fundo: true` ("Fulano saiu do app · a imagem volta quando
  voltar"), volta sozinha: nativo `LigacaoNativa.fundo()` no onStop/onStart, site `irParaFundo/voltarDoFundo` (só celular:
  app ou `pointer: coarse`; computador trocando de aba não pausa). Sair do app NÃO desliga a ligação (nativa e site: serviço
  em 1º plano; tirar dos recentes só encerra a do site). Teste `t-ligacao-pip.mjs` (20).
- **Aba Chamadas: perdidas novas de verdade (22/12/2026, PR depois do #326, sem regra nova):** "já vi" = o mais recente entre o
  aparelho (`hf-chamadas-<uid>`.visto) e a conta (`usuarios.chamadasVisto`), guardando a hora da ligação (servidor); perdida com mais de 3
  dias não é nova (`NOVA_MAX_MS`). `vistoVisita` congelado ao entrar na aba: filtro e busca não apagam os números, somem na próxima
  visita; só marca visto com a tela à mostra. O número da aba agora aparece sem abri-la (`conferirPerdidas`: recebidas depois do
  "já vi", índice para + criadoEm; 1 leitura sem novidade; ao carregar, ao voltar à tela e no fim de uma ligação, máx. 1×/min).
  Teste `t-chamadas-novas.mjs` (13).
- **Ligação no sistema do celular (22/12/2026, PR depois do #328, sem regra nova; só APK novo + site):** pedido dele.
  As ligações NATIVAS entram no Telecom do Android como ligações próprias do app (self-managed, como WhatsApp):
  `Telefonia.java` (conta `PhoneAccount` "Help Floripa" com CAPABILITY_SELF_MANAGED + vídeo, esquema `hf:<id>`;
  `recebida(ctx, d)` = addNewIncomingCall (devolve false = como antes), `saindo(ctx, l)` = placeCall, `ativa(id)`,
  `fim(id, status)` (status → DisconnectCause), `fimSeTocando`, `rota(id, alto)`; mapas `esperando`/`conexoes`/`acabadas`)
  e `ConexaoServico.java` (ConnectionService + `Conexao`: onShowIncomingCallUi = a notificação de sempre ou a ChamadaActivity
  se `tocar`; onAnswer/onReject/onDisconnect do fone Bluetooth/carro/relógio; onHold/onUnhold = `LigacaoNativa.emEspera`
  (ligação do chip no meio: microfone, som e câmera parados, aviso "Em espera", o outro lado vê microfone desligado);
  onSilence = notificação sem som; saída do som pelo sistema com a conexão ativa: `requestCallEndpointChange` (API 34+)
  ou `setAudioRoute`, senão o AudioManager de antes). Nada fica preso: toda saída chama `Telefonia.fim` (LigacaoNativa.acabar,
  ChamadaActivity atender pelo site/recusar/escuta, AcaoNotif recusar, Notificador.fimDaChamada), a que toca vira perdida
  em 50 s e, se o sistema não responder em 3 s, toca do jeito antigo. Ligação que vai pelo SITE não fica no Telecom.
  Manifest: MANAGE_OWN_CALLS, FOREGROUND_SERVICE_PHONE_CALL, serviço com BIND_TELECOM_CONNECTION_SERVICE, LigacaoServico
  `microphone|camera|phoneCall` (phoneCall só quando há conexão; falhou = sem ele). Chave para desligar sem app novo:
  `const LIGACAO_SISTEMA` no chamadas.js → `ChamadaNativa.config({sistema})` (prefs `hf_telefonia`). Compilado aqui, NÃO
  testado num celular (sem Android aqui). Play Console: declarar o serviço em 1º plano "phoneCall" junto com o microfone.
  `t-ligacao-nativa` (18) confere a chave.
- **Revisão da ligação no sistema do celular (22/12/2026, PR depois do #330, sem regra nova; só APK novo + site):**
  (1) em espera sem o sistema tirar sozinho depois da ligação do chip, o microfone ficava desligado para sempre: o aviso
  da EmLigacaoActivity vira "Em espera · toque para voltar à ligação" (`Telefonia.retomar`); sair da espera devolve o
  aviso do outro lado (`avisoDoOutro`). (2) Alto-falante do vídeo desfeito pelo sistema: logo depois do nosso pedido o
  sistema passa um instante pelo telefone do ouvido; `saidaDoSistema(s, certeza)` ignora "fone" por 2 s depois de
  `somPedidoEm` (recusa do pedido = certeza); as saídas que chegam depois da ligação ativa reaplicam a escolha.
  (3) Atendida pelo app antes de o sistema criar a conexão: nasce em andamento (antes ficava "tocando" e virava perdida
  em 50 s no meio da ligação). (4) Saída já conectada: `ativar` depois de entregar a conexão ao sistema. (5) A chave
  `LIGACAO_SISTEMA` agora vale também com `LIGACAO_NATIVA` desligada (o toque pelo sistema vale quando o site atende).
  (6) Lint: `getEndpointType` só no Android 14+. Lint do app: `./gradlew :app:lintDebug` (relatório em
  app/build/reports/lint-results-debug.xml; GestureBackNavigation/MissingPermission do placeCall são esperados).
- **3ª varredura da ligação no sistema do celular (22/12/2026, PR depois do #331, só APK novo):** (1) app no FUNDO com a
  página viva: a escuta do site chamava `ChamadaNativa.recebida`, que TIRAVA a notificação que tocava e tentava abrir a
  tela (o Android não deixa com o app no fundo) → ligação muda e sem como atender; agora, fora da frente, só garante que
  algo toque (conexão do sistema ou notificação) e não abre nada. (2) Fone/carro atendendo com a tela de chamada aberta
  abria outra tela por cima (singleTop ignorava o "atenderJa"): `ChamadaActivity.atenderAgora(id)`; sem a ligação nativa a
  notificação continua tocando até a tela abrir (se o Android barrar a tela no fundo, ainda dá para atender por ela).
  (3) Aviso repetido/atrasado de uma ligação que já acabou neste aparelho (`Telefonia.acabadas`, 2 min) não toca de novo.
- **4ª varredura da ligação no sistema do celular (22/12/2026, PR depois do #332, só APK novo):** com a nossa ligação EM
  ESPERA por causa de uma ligação do chip: a reconexão (troca de rede) não põe mais a nossa como ativa no sistema (tomava a
  vez da ligação do chip; `Conexao.ativar` ignora STATE_HOLDING), alto-falante/fone conectado não mexem no som (`rotaDoSom`
  sai com `espera`; vale ao voltar), ligar a câmera não liga a captura e acabar a ligação em espera não desfaz o modo/saída
  do som da ligação do chip (`audioLigacao(false)`).
- **5ª varredura (22/12/2026, mesmo PR #333):** tela de chamada recebida que veio da escuta do site (`tocar=1`, sem
  notificação): botão de início/trocar de app (`onUserLeaveHint`) e fechada pelo sistema (`onDestroy` sem o `sair`) agora
  põem a notificação tocando e param o toque da tela (antes tocava sem tela nem como atender); ChamadaActivity com
  `configChanges` (girar o celular recriava a tela e começava o toque de novo).
- **Última varredura das ligações (22/12/2026, mesmo PR #334):** pedido de "ligar" a notificação "Em ligação" que chega
  DEPOIS do desligar (ligar e desligar quase juntos, ex.: conectou e caiu) recolocava a notificação presa: `LigacaoServico`
  leva `geracao` (muda a cada desligar) e o pedido velho faz o startForeground exigido e sai na hora.
- **Câmera no meio da ligação de voz no app (22/12/2026, PR depois do #334, só APK novo):** próximo item nativo pedido
  por ele. `LigacaoNativa.transVideo` = lugar do vídeo (quem liga cria `addTransceiver(video, SEND_RECV)`, quem atende muda o
  da oferta para SEND_RECV antes da resposta, como o site); `alternarCamera()` devolve 0 feito / 1 falta permissão / 2 sem lugar
  para o vídeo e, sem trilha, abre a câmera (`prepararCamera`) e põe com `getSender().setTrack` (sem renegociar), vai para o
  alto-falante se estava no telefone do ouvido e atualiza o serviço "Em ligação" com o tipo câmera. EmLigacaoActivity: botão
  Câmera em toda ligação (Virar aparece com ela ligada), pede a permissão da câmera na hora; janelinha e aviso da janelinha
  valem com vídeo de qualquer lado (`comVideo()`). Ligação de voz com alguém num site antigo sem o lugar do vídeo: avisa.
  Varredura: câmera ligada antes de conectar = o serviço "Em ligação" já sobe com o tipo câmera (senão a janelinha perdia a
  câmera no fundo).
  Falta dos nativos: TURN (segredos CF_TURN_* do Cloudflare) e App Check com Play Integrity.
- **10ª varredura do app nativo, a mais funda (22/12/2026, PR depois do #338, sem regra nem função nova; APK novo + site):** todo o Java
  relido. **Ligação (LigacaoNativa):** respostas do WebRTC passam pela linha principal e só valem com a ligação viva (`Sdp`; desligar no
  instante de ligar podia fechar o app); sem internet "Chamando…" desiste em 15 s e "Conectando…" em 45 s (antes sem fim); cair logo
  depois de conectar não encerra pelo prazo de conexão (`inicio == 0`); uma fila só de reconexão (`tentar`); desligar antes do "aceita" =
  recusada (`aceitei`); aviso à função leva a prova do App Check; `ligar` roda na linha principal; LigacaoServico para com o `startId`.
  ChamadaActivity ganhou `onNewIntent`. "Acabou" que chega antes de "está ligando" não toca (`Telefonia.marcarAcabada`).
  **Notificações:** abrir o app tirava TODAS, inclusive a ligação tocando → `HFNotif.limparVistas`; a mensagem aparece na hora (foto e
  "entregue" vão depois); aviso de outra conta ou sem ninguém entrado não aparece (`sessao({logado, uid})`, `daContaDaqui`).
  **Sair da conta:** o aparelho sai de `usuarios.pushTokens` (`largarAparelho` em push.js, chamado pelo confirmar.js), o app apaga
  notificações, últimas mensagens e fotos (`Notificador.esquecerTudo`) e sai mesmo com ligação em andamento (o atalho "Mensagens" abria a
  conta antiga). Desligar as notificações só neste aparelho voltava a ligar sozinho → `hf-push-desligado-<uid>`.
  **Segurança:** a MainActivity é pública; página pedida por outro app (ex.: `&ligar=video`) é ignorada: usar SEMPRE
  `MainActivity.abrirPagina(ctx, url)` (leva a chave sorteada no celular), nunca `putExtra(EXTRA_URL)` direto. **Outros:** "Abrir o Gmail"
  não fazia nada no app (`HFAppPlugin.shouldOverrideLoad`, só 3 apps de e-mail + o padrão); arquivos compartilhados saem depois de 1 dia
  e não se sobrepõem. De fora, de propósito: `pc.close()` sem `dispose()` (pequena sobra de memória por ligação; trocar só testando num
  celular). Nada disso foi testado num celular; só push/sair têm teste automático (`t-push-app`).
  Testes: o `seed.mjs` apaga `servidor_config/notif` e as funções já ligadas ficam com a chave antiga (o `t-notif-acao` falha): reiniciar o
  emulador antes dele. Conferir `/pulls/N .merged` antes de recriar a branch.
- **11ª varredura do app nativo (22/12/2026, PR depois do #339, sem regra nem função nova; só APK novo):** (1) **vídeo preto ao
  ATENDER** a 1ª chamada de vídeo depois de abrir o app: a EmLigacaoActivity nascia antes do motor e `contextoEgl()` devolvia null
  (as telas ficavam com um contexto gráfico separado do da câmera e do vídeo recebido) → `contextoEgl()` cria o contexto único para
  quem pedir primeiro. (2) "Encerrar" sem página ouvindo ficava guardado (`notifyListeners(..., true)`) e derrubava a próxima ligação
  do site → não guarda mais. (3) Recusar pela notificação com o app fechado espera a gravação (6 s) e, sem gravar, vai pela
  `notifAcao`. (4) Página que cai no meio de uma ligação do site encerra a notificação "em ligação". (5) Outra pessoa ligando durante
  uma ligação do site não toca mais (a página responde "Ocupado"). (6) A minha imagem não volta para o canto durante o arrasto.
  Não testado num celular.
- **Ligação cruzada (12ª varredura, 22/12/2026, PR depois do #340, sem regra nem função nova; site + APK novo):** os dois tocando em
  "Ligar" ao mesmo tempo (comum quando a ligação cai e cada um tenta de novo) viam "Ocupado" e as duas caíam. Agora vale a ligação de
  quem tem o uid MENOR (mesma conta nos dois lados: `receber`/`comum().saindo` em chamadas.js e `LigacaoNativa.chegouOutra`): esse
  ignora a que chega; o outro desiste da sua (status local "cruzada", gravada como "encerrada" para não virar chamada perdida, sem
  cartão no chat: quem chama `ligar()` precisa ignorar "cruzada") e atende sozinho a que vale. Liguei por voz e a que vale é de vídeo =
  toca, sem ligar a câmera sozinha. Outro lado com a versão antiga (responde "ocupada") = a dele toca aqui depois. Teste
  `t-ligacao-cruzada.mjs`. A parte do app não foi testada num celular.
- **Configurações travando, alto-falante sozinho, toque e reações (23/12/2026, prints do dono, PR depois do #362, sem regra nova; deploy de
  `functions:notifAcao,functions:pushReacao`; APK novo):** (1) **Configurações do Mensagens:** "Editar perfil" abria o Perfil DENTRO da aba Mensagens e o passo do
  painel ficava no histórico com ele fechado. Agora `usuarios.html?acao=editar&volta=1` volta sozinho, `retomarPainel()` reabre as Configurações onde estavam e o
  painel fecha NA HORA (`voltarDoPainel`; o `history.back()` vem depois). Na rede, um "voltar" que cai no passo da casca não troca de aba com painel aberto
  (`S.segurarAba`, `__hfFecharPainelRede`). **Painel novo: fechar primeiro, mexer no histórico depois.** (2) **Alto-falante:** `alto` é a ESCOLHA da pessoa; os avisos
  do sistema (que passam pela saída de antes) esperam 0,9 s para assentar (`assentar`, `SaidaDoSom.java`); o pedido do app (`setCommunicationDevice`) ganhava do pedido
  do sistema e o botão mudava sem o som mudar: `clearCommunicationDevice` quando o Telecom assume. No site, 2,5 s de prioridade para a escolha. (3) **Toque**
  (`Toque.java`): celular sem toque que o app consiga tocar (dois chips, "Nenhum") recebia o bipe de reserva do Android (= "despertador"): canal `hf_ligacoes_hf` com
  `res/raw/toque_help.ogg` (feito aqui); no navegador os bipes viraram uma melodia. `Toque.garantir` confere 1,8 s depois se algo está tocando e toca; `acenderTela`.
  "Não perturbe" (lua) ligado = o celular não toca: aviso `#cfgNaoPerturbe` em Notificações e ligações. `LigacaoServico.onDestroy` solta a marca de "em ligação" (presa,
  impedia as próximas de tocar). (4) **"Mensagem" na chamada NÃO recusa mais:** abre a conversa e a ligação fica muda na notificação (`Telefonia.silenciar`,
  `&silenciar=ID`); no site a resposta pronta vai e a ligação continua. (5) **Reação avisa** quem escreveu (`pushReacao`, tipo `reacao`) e **Curtir pela notificação =
  leu**. A causa de a chamada de VÍDEO não tocar com o celular bloqueado não foi reproduzida (sem Android aqui): os itens de (3) são as hipóteses corrigidas; conferir
  com ele. Testes `t-config-travada.mjs` (editar | aba | silenciar), `t-notif-acao`, `t-alto-falante`, `SaidaDoSomTest.java`.
- **Varredura das regras, item 4: Ligações (23/12/2026, PR depois do #366, MUDA REGRAS — não publicadas; 9 partes, 1368 testes; deploy de `ligacao`, `pushChamada`,
  `pushChamadaPerdida` e `apagarConta`; sem app novo):** só liga quem tem e-mail confirmado e não está suspenso; pelo chat da equipe, só quem ainda é da equipe. **Limite de
  ligações SEM RESPOSTA** (`functions/limite-ligacoes.js`, documento `servidor_ligacoes/{quemLiga}`: 12 para a mesma pessoa em 15 min, 40 no total em 1 h; atendida zera): o
  servidor conta, a regra `podeLigarAgora` recusa e o site diz quanto falta (`motivoRecusa`); passou por app modificado = o servidor grava "perdida" sem tocar nem avisar.
  Números escolhidos por mim. Quem ligou não grava recusada/ocupada, quem recebe não grava cancelada; atender só até 3 min; oferta/resposta com o tipo certo. No fim da ligação o
  servidor apaga oferta, resposta e `candidatos` (tinham o IP dos dois): **não ler esses campos numa chamada terminada**. Ligações de antes de publicar continuam com eles. No app nativo a recusa
  aparece como "Não foi possível ligar agora". Testes: vários seguidos ligando de Bruno para Ana batem no limite; rodar o seed entre eles. `t-ligacao-limite.mjs`.
- **Chamadas refeitas, voz e vídeo (23/12/2026, prints do dono, PR depois do #373, sem regra nova; deploy de `functions:ligacao`; APK novo):** (1) **As ligações SAÍRAM do Telecom do Android
  ("Ligação no sistema do celular" acima vale só como história; NÃO voltar):** o sistema avisa TODOS os apps que o telefone toca e um app de propaganda ("Despertador · Número privado") abria por cima.
  Perdeu-se atender pelo botão do fone/carro. `Telefonia.java`/`ConexaoServico.java` apagados; `LIGACAO_SISTEMA = false` conserta também o APK antigo. (2) **Quem toca é UM só:** `TocandoServico.java`
  (serviço em 1º plano: toque, vibração, notificação e tela; 46 s). Não tocar em outro lugar: passar por `TocandoServico.tocar/parar/silenciar` e `Chamadas.resolvida`. `Toque.java` toca pelo app no volume do
  toque. (3) Telas novas `ChamadaActivity` (bloqueado = deslizar, desbloqueado = tocar, "Atender sem câmera") e `EmLigacaoActivity` (peças em `EstiloLigacao`, vídeo em `TelaVideo`: quadro arrasta e troca de
  lugar, lista de saídas do som, Ligar de novo); ícones `ic_lig_*`, também nas notificações. (4) **Ligação que saía sozinha:** a chamada nasce em TRANSAÇÃO (gravação comum fica na fila sem internet e sai
  depois), não liga com a página escondida e `&ligar=` só vale 25 s (`&em=` = hora do toque). (5) Cartão da ligação com id fixo `cham_<id>` (saía repetido). (6) **Online falso:** só o `presenca.js` manda o sinal
  (a cada 2 min, com a tela à vista e a pessoa mexendo há menos de 5 min); online = 4 min em todo lugar. (7) 1ª ligação mais rápida: `aquecer` prepara função, banco e motor ao abrir a conversa. (8) **Aba Chamadas
  simples, desenho aprovado por ele riscando o resto: NÃO recolocar fileira de rostos nem filtros.** Uma linha por pessoa em cada dia; "Ver só as perdidas" e "Limpar" no ⋯; o número das
  perdidas novas fica SÓ no canto do telefone da aba e some ao tocar nela. Testes `t-ligacao-fantasma.mjs`
  (ligar | cartao | online), `t-registro-chamadas`, `SaidaDoSomTest`, `LigacaoNoAparelhoTest` (Android virtual: `setprop ro.hw_timeout_multiplier 20` e `stop; start`, senão o sistema reinicia sozinho).
- **Som, ligação minimizada e segurar a barra de baixo (23/12/2026, prints do dono, PR depois do #374, sem regra nem função nova; APK novo + site):** (1) **Viva-voz
  que "começa com som e diminui" e não funciona no "Chamando…": causa provada no Android virtual.** Do Android 12 em diante o sistema desfaz o modo de ligação ~6 s depois se o app
  não tem um som DE LIGAÇÃO (`USAGE_VOICE_COMMUNICATION` por AudioTrack) tocando nem o microfone aberto; o ToneGenerator não conta. `SomChamando.java` toca o "tuu" (425 Hz) e
  fica mudo segurando a saída até 3 s depois de conectar; `verChip` confere o modo e a saída a cada segundo. **Não voltar ao ToneGenerator antes de a ligação conectar.** (2) **"Só tocou na segunda
  chamada":** o celular dele estava com a LUA ("Não perturbe") em todos os prints; o Android só deixa tocar quem liga 2 vezes seguidas. Agora a tela da chamada e a "chamada perdida" dizem o motivo
  ("não tocou: Não perturbe ligado"), com "Deixar tocar" (ajuste do canal → ignorar o Não perturbe). `Toque.caladoPelaLua`. (3) **Minimizar:** o app abria junto com a janelinha do Android e a
  tapava; agora só abre depois que ela existe (`mostrarApp`). `JanelaNoApp.java` = ligação minimizada dentro do app: voz = pílula (foto, tempo, Encerrar), vídeo = janelinha própria quando a do Android não existe,
  está desligada ou foi fechada. Fora do app, a voz fica só na notificação. (4) Recusar balança e Mensagem pulsa, pelo relógio (valem com as animações desligadas). (5) Segurar um link no celular
  arrastava o endereço (quadro cinza): `sem-menu-imagem.js`. (6) Ligação que começa e acaba no mesmo instante fechava o app: em serviço de 1º
  plano, contar o pedido como entregue (`noCaminho`) só DEPOIS do startForeground. Testes `t-segurar-link.mjs`, `LigacaoNoAparelhoTest` (vivaVozChamando, minimizar). Android virtual COM a janelinha: imagem
  `system-images;android-33;default` (a "atd" não tem SystemUI), bem mais lenta.
- **Ligação minimizada com botões, arrastar para desligar e "Ligar de volta" direto (23/12/2026, prints do dono: "tudo passou" no #375; PR depois
  do #375, sem regra nem função nova; só APK novo):** janelinha do vídeo (a do Android, `JanelaPip`, e a do app, `JanelaNoApp`) com Microfone · Encerrar ·
  Câmera. Pílula da voz = foto · tempo · Microfone · Encerrar (sem setinha, "simples e profissional", pedido dele): o Encerrar só desliga ARRASTANDO para a esquerda (`EstiloLigacao.desliga`, 55% do caminho); um toque mostra a dica; o leitor de tela
  desliga com o toque. **Ligar de volta** na notificação de chamada perdida = `RetornoActivity` (sem tela) → tela da ligação, sem passar pelo Mensagens; sem
  permissão, outra conta ou ligação nativa desligada = pela página, como antes. Ligar sem a página: `LigacaoNativa.ligarSemPagina`.
