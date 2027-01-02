# Área: Início, vitrines, negócios, planos, pagamento, avaliações e reclamações

Arquivos: inicio.js inicio.css index.html busca-inicio.js busca.js vitrine.js vitrine.css vitrines-app.css categoria.js categoria.css capa-tipo.js nome-imovel.js negocios.js negocios.css negocios.html insights-negocio.js estat-negocio.js planos.js planos-base.js pix.js qr.js valor-br.js relevancia.js por-local.js perto.js local-escolhido.js como-chegar.js copia-lista.js avaliacoes.js queixas.js reclamacoes*.* avisos-reclamacoes.js servicos.html delivery.html shopping.html imoveis.html saude.html automotivo.html saude-dados.js functions/negocios.js functions/planos.js functions/pagamentos.js functions/avaliacoes.js cartoes-op.js fuso.js qrcode-gerador.js
Testes: t-negocios t-negocios-servidor t-planos-servidor t-pagamento-dobro t-pedido t-aval t-inicio-novo t-inicio-aba t-inicio-cartoes t-inicio-app t-inicio-melhores t-vitrines-padrao t-vitrines-app t-cartoes-inteiros t-nome-imovel t-limites-dia t-reclamacoes-app t-reclamacoes-escala t-relevancia t-paginas-rapidas

## Onde estamos (01/01/2027)
- Início é a 1ª aba da rede, com busca única; lê o Brasil e também a cidade e o estado da pessoa. É tela do app (`ligarTelaNativa` em inicio.js; ajustes em `.ini-app`, vitrines-app.css). As 6 vitrines também são telas do app (`ligarNoApp` em vitrine.js; ajustes em `.vt-nat`): Freelances, Delivery, Shopping, Imóveis, Saúde e Automotivo.
- Planos Plus 29,90 · Pro 39,90 · Premium 59,90 por Pix conferido à mão. Mercado Pago pronto e desligado (`PAGAMENTO.automatico = false`).
- Reclamações em nível nacional publicadas em 01/01/2027 (índices e 5 funções); falta o dono conferir a busca.

## Decidido pelo dono (não desfazer)
- Reclamações: amarelo, com cartões; lugar e área numa gaveta. Não voltar à versão cinza nem às fileiras de filtros.
- Meus negócios: cor só nos tipos para criar e no cartão do plano. Início com cartões COM foto, em caixa arredondada com borda (como nas vitrines), nos dois temas.
- Ordem: 1 espaço pago a cada 5, no máximo 1 pagante nos 4 seguintes, Premium > Pro > Plus. Não mexer na organização dos cartões das vitrines sem ele pedir. "Mais bem avaliados" do Início segue essa mesma ordem justa, sem corte por nota ("Sistema justo", 01/01/2027).
- Para anunciar, a conta precisa do selo de verificada. Sem plano: 1 perfil no ar, 3 itens, 1 foto, 1 imóvel, só chat e WhatsApp; plano vencido tem 3 dias de tolerância.
- Primeira assinatura ganha 30 dias além do período pago; baixa renda, 50% em qualquer plano com comprovante. Promoção só com plano e nunca em Saúde.
- Sem comissão. Painel do Início: `painel-floripa.webp` (Pexels 6676186, uso livre). A antiga `ponte-help` não volta: sem autorização.
- Início e vitrines antigos guardados em `_guardado/`.

## Armadilhas
- Cartão das 6 vitrines: UM molde só, `cartaoPadrao` (`.vt-pd`) em vitrine.js, igual ao do Início: foto 4:3, uma etiqueta, nome numa linha, preço na última, largura única. Não criar cartão próprio por vitrine.
- Cartões inteiros (pedido do dono, 01/01/2027): nada cortado no meio. Linha em pedaços (`linhaCv` com lista, `.pd-t`; no Início `pedacos`): o que não cabe sai inteiro. Nome em 2 linhas; nome, lugar e área compridos viram sigla (`siglas.js`) e o toque mostra inteiro. "Novo" ou a nota fica à direita do lugar.
- Cada profissão ou categoria tem o seu desenho (`ICONE`/`D` em capa-tipo.js, sem repetir dentro da área), antes do nome dela no cartão (`iconeCategoria`) e na capa sem foto.
- Painel do Início SEM contagem nem "Seja o primeiro" (riscado por ele, 01/01/2027).
- Nomes no padrão (`nome-padrao.js`, site e servidor): negócio 45 letras, item 50, anúncio 60; sem telefone nem link, sem repetição, sem frase em MAIÚSCULAS. Nome antigo maior vale até a pessoa mudar.
- Nome do imóvel em QUALQUER tela: `nomeImovel` (`nome-imovel.js`). Sem título, sai dos dados ("Casa com 3 quartos para alugar"); nunca escrever outro "sem título".
- Vitrines compactas (pedido do dono, 01/01/2027): categorias em pílulas, sem as bolinhas em abas, sem frase embaixo dos títulos. Fileira nova passa por `ineditos()` (não repete quem já apareceu, mínimo 3) e só existe com 8 ou mais na lista; categoria com 1 ou 2 vai para "Outras categorias".
- Busca das vitrines no app: a tela nativa sai enquanto o campo está em uso (`escrevendo`). Elemento `.sr` com fundo aparece no desenho do app: esconder em `.vt-nat`.
- Início no computador: tela toda preenchida, sem vazio à direita (print do dono): duas seções com até 3 cartões dividem a linha (`emPares`, `.meia`). Cartão SEMPRE igual em todas as fileiras (foto 4:3, 1/6 da largura, nunca esticar); lugar que sobra vira convite (`.vaga`). Cartões das 6 classes: todos com foto de verdade (nunca SVG), sem tinta de cor nem brilho, ícone Lucide (`cl-*`) em quadrado branco. Painel: foto inteira com texto branco por cima, sem lado branco.
- Início no app: máscara, degradê em letra e `::after` sobre texto não saem no desenho. Mudou o visual: `t-inicio-app.mjs` e olhar com `_desenhar-modelo.mjs`.
- "Mais bem avaliados" do Brasil: `topo` em notas/neg_* (functions/avaliacoes.js; antigos pela `horaCerta`, estado em notas/topo_estado).
- Início: seção que pode estar vazia nasce `hidden` e sem esqueleto; quem dispara a leitura é a vizinha visível.
- `vitrine.js?tipo=X&v=N`: o `versoes.py` não aumenta esse número, fazer à mão.
- Negócios, anúncios, planos, pedidos e avaliações só gravam pelo servidor. Preço vem sempre de `planos-base.js`.
- Página de cima nova precisa estar em QUADROS, DO_APP e `telaAppDe`.
- Nunca ler `avaliacoes` em lista grande. Filtro novo: pôr a combinação em `montarRec` e subir `VERSAO`.
- Campo novo no formulário: pôr num assunto (`.ng-sec`) e no `pintarVals`. Categoria nova: `ICONE` em capa-tipo.js.
- `t-perto` (fim) já falhava antes.
