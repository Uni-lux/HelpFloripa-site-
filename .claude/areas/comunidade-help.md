# Área: Comunidade, Help, pets, roubos, veículos, desaparecidos, corridas e presentes

Arquivos: mural.* comunidade*.* alertas*.* help-rede.js sos-perto.js pet-cadastro.js veiculos-base.js entregas*.* entregador.* corridas-base.js mapa-vivo.js mapa-config.js presentes*.* icones-hf.js functions/help.js functions/roubos.js functions/corridas.js functions/presentes.js
Testes: t-comunidade-app t-comunidade-editar t-help-app t-help-servidor t-help-perto t-sos-pets t-roubos-servidor t-perdidos t-corridas-servidor t-entregas t-presentes-app t-abre-na-hora t-mapbox

## Onde estamos (01/01/2027)
- Tudo no estilo do app; Comunidade, Help e Presentes são desenhados pelo app. Entregas e corridas são página nos dois, por causa do mapa.
- Ações pelo servidor: funções `help`, `roubos`, `corrida` e `presentes`.
- Mapa e rotas prontos para o Mapbox (falta a chave passar na trava do GitHub), com volta automática para OSM/OSRM. Busca de endereço fica no Nominatim. Cartão ou chave nova: `_regras/MAPBOX-LEIA-ME.md`.

## Decidido pelo dono (não desfazer)
- Comunidade: linhas com foto pequena, sem cores por tipo. Proibido vender ou cobrar; 10 anúncios por dia.
- Help: vermelho só em emergência, perdido e roubado. Ninguém vê o endereço exato antes de aceitar.
- Desaparecido só vai ao ar depois que a moderação confere o boletim.
- Tarifas das corridas são sugestão escolhida pelo Claude: o dono ainda precisa confirmar.

## Armadilhas
- Consulta sem internet NUNCA pode dizer "nenhuma ocorrência" (`semResposta`/`vazioRede`).
- Lista nova no Help: usar `ouvir`, que espera o servidor; com nome e prazo, abre pela última resposta vazia (pedidos de Help: no máximo 10 min). O estilo novo das corridas vale só em `body.ent`.
- Link de anúncio visto de outra página da rede passa por `abrirComunidade`.
- `t-sos-pets`: seed antes; é instável às vezes.
