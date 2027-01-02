# Área: Mensagens (conversas, configurações do chat, figurinhas, arquivos) e Notas

Arquivos: mensagens-app.js mensagens-novas.js mensagens.html mensagens.css cache-msgs.js sincronia-msgs.js chat-gaveta.js chat-midia.js conversa-*.js msg-acoes.js msgs-nativa.js emojis.js figurinhas.js audio-ondas.js gravador-nativo.js documentos.js local-vivo.js percurso.js notas.js notas.html notas.css notas-anexos.js aviso-local.js functions/seguranca-chat.js functions/arquivos.js functions/exame-arquivo.js functions/pedidos.js app-android/android/app/src/main/java/*/Msg*.java app-android/android/app/src/main/java/*/MensagensPlugin.java
Testes: t-chat2 t-envio-chat t-abrir-conversa t-solicitacoes t-gavetas-chat t-conversa-nativa t-msgs-nativa t-notas-pro t-notas-suporte-app t-paginas-rapidas

## Onde estamos (01/01/2027)
- Lista e conversa são nativas no app para todos (`MSGS_NATIVA = true`; `false` volta à página). A página continua o cérebro: lê, envia e marca lida.
- Solicitação de mensagem: quem não é seguido cai em pedido. Arquivos passam pelo exame do servidor antes de ganhar link.
- Notas: Notas | Tarefas | Agenda, anexos, comentários, versões; funcionam sem internet.

## Decidido pelo dono (não desfazer)
- Sem ✓ e sem "entregue" nos balões: uma linha só embaixo da última minha (Enviada / Visto há X).
- Um modelo só de Mensagens. Seus balões em azul da marca com letra branca, nos dois temas.
- Não voltar: modelos de nota na tela, caixas coloridas nas gavetas, gaveta do chat no celular.
- "Classificar conversa" vale só para quem classifica.

## Armadilhas
- Mudou a lista ou os balões no site: mudar `MsgLista`/`MsgConversa` no app. Cartão novo não precisa de código no app.
- Sem internet o Firestore devolve vazio, não erro: usar `semResposta(snap)` antes de dizer "não tem nada".
- Não usar `where` de data num ouvinte que precisa mostrar o que a própria pessoa acabou de enviar.
- Perfis da lista em lote (`docsPorIds`), nunca `obterPerfil` em laço. Dinheiro digitado: só `valorBR`.
- Botão novo que só abre o chat: `garantirConversa(..., { soAbrir: true })`.
- Em conversa-acesso.js `garantirConversa` devolve objeto `{ id }`; em entregas-comum.js devolve o id.
