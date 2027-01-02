# Área: Comunidade, Help, pets, roubos, veículos, desaparecidos, corridas e presentes

Arquivos: mural.* comunidade*.* alertas*.* help-rede.js sos-perto.js pet-cadastro.js veiculos-base.js entregas*.* entregador.* corridas-base.js mapa-vivo.js mapa-config.js gps.js gps-rota.js percurso.js presentes*.* icones-hf.js functions/help.js functions/roubos.js functions/corridas.js functions/presentes.js
Testes: t-comunidade-app t-comunidade-editar t-help-app t-help-servidor t-help-perto t-sos-pets t-roubos-servidor t-perdidos t-corridas-servidor t-entregas t-presentes-app t-abre-na-hora t-mapbox t-gps t-corrida-viva t-espera-app t-pedido-fluxo t-percurso t-paginas-rapidas

## Onde estamos (01/01/2027)
- Tudo no estilo do app; Comunidade, Help e Presentes são desenhados pelo app. Entregas e corridas são página nos dois, por causa do mapa.
- Ações pelo servidor: funções `help`, `roubos`, `corrida` e `presentes`.
- Mapa e rotas no Mapbox (chave pública ligada em 02/01/2027), com volta automática para OSM/OSRM. Busca de endereço fica no Nominatim. Cartão ou chave nova: `_regras/MAPBOX-LEIA-ME.md`.

- GPS (02/01/2027): toda leitura passa por `gps.js` (`vigiarGps`) e quem anda no mapa por `gps-rota.js`. No app, o Android manda a posição da corrida com a tela apagada (APK novo); falta testar no aparelho.
- Online com a tela apagada (02/01/2027): no app, `LocalVivoServico` mantém a presença, escuta e avisa; a página só mostra. Contas iguais em `EsperaCorridas.java` e `corridas-base.js`/`pedidosValidos`: mudou uma, mudar a outra.

## Decidido pelo dono (não desfazer)
- Comunidade: linhas com foto pequena, sem cores por tipo. Proibido vender ou cobrar; 10 anúncios por dia.
- Help: vermelho só em emergência, perdido e roubado. Ninguém vê o endereço exato antes de aceitar.
- Desaparecido só vai ao ar depois que a moderação confere o boletim.
- Motorista online no app fica offline sozinho depois de 12 horas (02/01/2027).
- Tarifas das corridas são sugestão escolhida pelo Claude: o dono ainda precisa confirmar.

## Armadilhas
- Consulta sem internet NUNCA pode dizer "nenhuma ocorrência" (`semResposta`/`vazioRede`).
- Lista nova no Help: usar `ouvir`, que espera o servidor; com nome e prazo, abre pela última resposta vazia (pedidos de Help: no máximo 10 min). O estilo novo das corridas vale só em `body.ent`.
- GPS: não usar `watchPosition` direto, e sim `vigiarGps` (filtra salto, antena e tremido, e avisa sinal). Regra igual no Java (`LocalVivoServico.melhor`): mudou uma, mudar a outra. A tela da corrida não se redesenha quando só `pos` muda (comia o toque).
- Nunca comparar a hora da leitura do GPS com `Date.now()`: o relógio do celular pode estar errado (o filtro aprende o desvio).
- Corridas: ouvir com `ouvirSempre` (o `onSnapshot` morre depois de um erro) e comparar horários com `agoraCerta()`, nunca `Date.now()`.
- No teste, um pulo grande de GPS precisa de 3 leituras seguidas no lugar novo (`irAte` no t-percurso): uma só é recusada como salto.
- Link de anúncio visto de outra página da rede passa por `abrirComunidade`.
- `t-sos-pets`: seed antes; é instável às vezes.
