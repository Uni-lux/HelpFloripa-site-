# Área: Diário, Explorar, publicações, enquetes, comentários e Vídeos

Arquivos: feed.js feed.html explorar.js reels.js enquetes.js rede.js rede.css pub-modelos.js texto-pub.js corpo-post.js publico-alvo.js publico-tela.js editor-imagem.js filtros-foto.js gosto.js regiao.js ranking-diario.js agendadas.js estatisticas-post.js envio-fundo.js capa-video.js capas-videos.js fotos-guardadas.js fotos-suaves.js novidades.js previa-pub.js zoom-foto.js leituras.js rapido.js ritmo.js video-arquivo.js functions/diario-ranking.js
Testes: t-diario t-feed t-coment t-pub-igual t-publicar t-abas-diario t-diario-enxuto t-explorar t-caixa t-paginas-rapidas

## Onde estamos (01/01/2027)
- Pronto no site e desenhado também pelo app. A marca da rede é **Uni**, no topo. Abas: Para você · Seguindo · Amigos · Vídeos · Textos.
- Explorar: Para você · Em alta · Negócios · Enquetes · Comunidade, com a busca numa tela por cima.
- Até 20 fotos por publicação, modelos prontos, editor único de fotos, enquete, caixa de perguntas, público, agendar e rascunho.

## Decidido pelo dono (não desfazer)
- Coração no lugar das estrelas (estrelas só nos negócios). Curtir grava nota 5 em `curtidas`, sem regra nova.
- O "+" abre sempre o formulário; a galeria só abre ao tocar em escolher foto. Barra da publicação: curtir · comentar · republicar · enviar à esquerda, compartilhar · salvar à direita.
- Não voltar: "Principais ▾", cartão com moldura no celular, cartões coloridos no Explorar, textos de explicação, formulário de publicar em Java.
- % da enquete só para o autor, ou para todos quando acaba.

## Armadilhas
- `corpoDaPublicacao` (corpo-post.js) é o ÚNICO desenho do corpo da publicação: mudar só lá.
- Lista nova de publicações: chamar `adiantarNumeros(posts)` antes de desenhar. Mexeu numa publicação: `mexeuNaPub(id)`.
- Nome e foto de quem publica vêm de `autorAgora()`, nunca de `dados.nome` (a regra recusa).
- Modelo novo de publicação: conferir com `t-modelos-app.mjs`, porque o app redesenha.
- Gravação que conta no limite diário: UM item por `comRitmo`.
- Quase todo teste precisa do `seed.mjs` antes. `t-explorar` (4 itens) já falhava antes.
