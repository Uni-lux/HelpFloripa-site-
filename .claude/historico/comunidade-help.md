# Histórico: Comunidade, Help, pets, roubos, corridas e presentes
<!-- Não ler inteiro: python3 .claude/skills/economia/economia.py buscar "palavra" --area comunidade-help -->

- **Saúde e Comunidade nacionais e otimizadas (27/10/2026, PR depois do #103, sem regra nova; 2 índices novos):**
  `por-local.js` (sem deps): `lerPorLocal(fb, docsComValidade, {colecao, filtros, loc, limite, minimo, noAr, chave})` lê a
  cidade (`cidadeIbge` número), depois o estado e só então o Brasil, parando com `minimo` itens; cada nível no cache 10 min;
  com índice (filtros + `atualizadoEm` desc) e, sem ele, lê sem ordem e ordena na tela. `quandoVisivel` (IntersectionObserver,
  600 px): Início só lê Saúde/Comunidade quando a seção chega perto (seções sem `hidden`, `preencher` esconde se vier vazio).
  Local: "Você está em" ou, sem escolha, a cidade do perfil (`localSecoes`). Títulos "em {cidade}"/"em {estado}"/"no Brasil".
  Cartão da Comunidade mostra a distância (`a._dist`, `comDistancia`). Explorar: cidade do perfil (`dados.uf/cidadeIbge`).
  Índices novos: `comunidade` uf+atualizadoEm e cidadeIbge+atualizadoEm (firestore.indexes.json + INDICES-LEIA-ME: agora 7).
  Teste `t-comunidade-inicio.mjs` (35 anúncios mais novos em SP não escondem os 7 de Florianópolis; só carrega ao rolar).
- **Mural da Comunidade + Diário | Registros organizados (PR depois do #116, sem regra nova):** `mural.html/js/css` (item
  Comunidade da barra de baixo, `barra-rede.js` e mensagens.html apontam para ele): publicações da coleção `comunidade` no
  jeito de rede social (rosa #e5487f, cor de cada tipo em `--cc`): "Ana está doando/quer trocar/está precisando de/
  encontrou", bairro · cidade · há X, etiqueta do tipo, título, descrição (3 linhas), foto ou emoji, selo (De graça...),
  Disponível/Reservado, compartilhar e a ação do tipo → `comunidade.html?item=ID&de=mural`. Sem hero; topo com o botão do
  lugar (`escolherLocal`), campo "O que você quer doar, trocar ou pedir?" + 5 atalhos → `comunidade.html?novo=TIPO&volta=mural`
  (comunidade.js `voltarMural`: depois de publicar vai para `mural.html?publicado=1`), aviso amarelo "Proibido vender",
  números reais do carregado, filtros com contagem e "Ver mais" (12 por vez, depois 60 do servidor com `startAfter`).
  Leitura = `lerPorLocal` chave "cm" (mesmo cache da comunidade.html) + perfis em lote (`docsPorIds`). comunidade.html
  ganhou "Ver o mural". **Formulário de publicar:** seletor `#pubModo` Diário (fotos e vídeos) | Registros (textos, enquetes,
  perguntas) em `abrirCompositor({ modo, inicio })`; Registros esconde Foto/Vídeo; Diário sem foto avisa (`#pubDestino`) que
  vai para Registros; botão "Publicar no Diário/em Registros"; com mídia o modo vira Diário. Feed: topo de cada aba
  (`#feedIntro`), atalhos embaixo do campo (`#comporAtalhos`: Foto/Flash/Local ou Texto/Enquete/Perguntas), Registros em
  lista corrida estilo conversa (`#listaFeed.registros`, foto à esquerda e linha ligando, sem a caixa de citação) e sem a
  fileira do Flash (`body.aba-registros`; o stories.js mostrava a fileira ao terminar de carregar). **Mensagens da barra**
  abre a página inteira (chat-gaveta.js ignora links em `#barraRede`). Teste `t-mural.mjs`.
- **Comunidade numa página só, "+" no topo, marca em Sora e barras do celular no tema (10/11/2026, PR depois do #187, sem regra
  nova):** pedido dele. **Comunidade = só a aba da rede:** comunidade.js exporta `prepararEmbutido({fb, eu, perfil, aoMudar})`,
  `abrirItemPorId(id, conhecido)` e `novoAnuncio(cat)`; o Mural (mural.js `carregarCom`/`abrirNaComunidade`/`ligarComunidadeAqui`)
  abre o anúncio e o formulário como janela `cm-modal` por cima (mural.html carrega o comunidade.css; `--classe` rosa no
  mural.css); toques em links `comunidade.html?item=/?novo=` são tratados ali; `?item=`/`?novo=` na chegada abrem a janela.
  comunidade.html redireciona (script no `<head>`) para `rede.html?aba=comunidade&item=` (ou `mural.html?...` dentro de um quadro),
  menos com `hf-sem-rede` (testes antigos); rede-app.js passa `item`/`novo` para o quadro do Mural na 1ª carga (`paramsComunidade`).
  **"+"** voltou ao TOPO no lugar do lápis (`#btnComporFeed.topo-criar` com `.tc-ic` e um "+" em SVG) no Diário e na Comunidade
  (`#btnPublicarMural`); o botão flutuante saiu. **Marca** (3ª versão): Sora 700/600 (`fonte-marca-sora-700/600.woff2`, SIL OFL),
  HELP no branco do texto, FLORIPA no ciano, espaçamento largo, slogan fino entre dois filetes ciano; a Saira saiu.
  **Tema da casca:** rede.html/rede-app.js `pintarTemaCasca` (meta theme-color #0f161b/#ffffff, `data-theme`, `color-scheme`,
  fundo #070b0e/#f1f4f6) seguem `hf-chat-config` (evento storage) — antes a barra de status do celular ficava sempre escura na
  rede. Ramo novo no lugar do cartão Comunidade: **feito, Automotivo** (ver o item "Automotivo"). Teste `t-comunidade-rede.mjs` (10); `t-x-transicoes` atualizado; `t-marca-fab` saiu.
- **Entregas e corridas (10/11/2026, PR depois do #189, MUDA REGRAS — não publicadas; 19 partes, 904 testes; 4 índices novos,
  agora 24):** pedido dele ("pedir um carro" + entregadores no mapa real como a Uber; vai usar o Mapbox depois).
  `entregas.html/js` (quem pede: abas Entrega | Corrida, A → B com busca/GPS/"escolher no mapa", veículos `MODALIDADES` com
  "N perto · chega em ~X min" pelos `entregadores_online`, oferta com valor SUGERIDO (tarifas em corridas-base.js, escolhidas
  por mim — perguntar a ele; não é preço fixo), quem leva = qualquer pessoa perto ou um entregador pelo @/favoritos/quem já
  levou (`paraId`; quem não é entregador = convite por WhatsApp `entregador.html?convite=NICK`), pagamento direto (Pix,
  dinheiro, cartão do entregador; o site não cobra), procurando com raio que cresce 5→10→20→40 km e "+ R$ 2/5", acompanhar ao
  vivo (`pos` do pedido move o marcador; depois da coleta o pacote vai junto), etapas, PIN, cancelar com motivo, segurança,
  avaliar (+ `entregadores_notas` na mesma transação), favoritos `usuarios.entregadoresFavoritos`, histórico).
  `entregador.html/js` (cadastro: conta verificada + veículo/placa/CNH/3 declarações; online com GPS e wake lock, presença
  `entregadores_online` 30 s/150 m arredondada; pedidos por geohash `geo4` + vizinhas e raio do pedido, chamados diretos
  chegam mesmo offline; aceitar por transação; posição no pedido a cada 4 s/20 m; Google Maps/Waze; PIN no embarque (corrida)
  e na entrega; desistir volta a procurar; "não apareceu" só depois de 5 min; ganhos de hoje). `corridas-base.js` (sem deps),
  `mapa-vivo.js` (Leaflet 1.9.4 em `mapa/`, BSD-2; marcadores que deslizam, rota, busca e rota por OSM/Nominatim/OSRM ou
  Mapbox), `mapa-config.js` (`mapboxToken` vazio; com `pk.` troca tudo — `_regras/MAPBOX-LEIA-ME.md`), `entregas-comum.js`,
  `entregas.css`. Chat: Anexar → Entrega (para a pessoa, que acompanha e recebe o PIN), Corrida e "Chamar Fulano" se ela é
  entregador; cartão `{tipo:"entrega", id, servico, papel}` com o andamento. Menu: Entregas e corridas / Seja entregador.
  Regras: `corridas` com UMA `allow update` que escolhe o caso (várias estouravam 1.000 expressões). Teste `t-entregas.mjs`
  (42). Falta (Blaze): avisar o entregador com o app fechado (push) e o GPS com a tela apagada (só com app instalado).
  Pendente de decisão dele: tarifas sugeridas, comissão (não implantada), regras municipais/seguro para corridas de passageiro.
- **Presentes, localização em tempo real e mobilidade organizada (10/11/2026, PR depois do #190, MUDA REGRAS — não
  publicadas; 19 partes, 940 testes):** pedido dele (prints do WhatsApp). **Onde fica cada coisa:** corridas/entregas no
  Automotivo (bloco `.mob` com Pedir corrida · Enviar entrega · Seja motorista; lead do hero), no Início (`.mob-faixa` embaixo
  das classes: Pedir corrida · Enviar entrega · Enviar presente; cartão Automotivo "Oficinas, guincho, corridas e entregas"),
  no menu e no clipe do chat; CSS `.mob*` no fim do categoria.css. **Presentes** (`presentes-base.js` sem deps,
  `presentes.html/js/css`, usa os componentes `ent-*` do entregas.css): tipos mimo (12 mimos `MIMOS`), pix (quem recebe manda
  a chave no chat e quem deu paga), produto (loja delivery/lojinha com `itens`; ao aceitar, quem recebe escolhe o endereço e o
  cartão de pedido vai para a loja com `cartao.presente {id, deNome, deId}` — quem deu NÃO vê o endereço), corrida/entrega
  (`entregas.html?presente=ID`: oferta limitada ao valor, `corridas.presenteId/pagadorId`, pagamento "presente", o presente vira
  "usado" na MESMA gravação, quem deu acompanha e recebe o cartão `papel: "pagador"`); gorjeta `presentes.html?gorjeta=CORRIDA`
  (botão na corrida concluída; regra `gorjetaOk`). Status pendente → aceito/recusado/cancelado → usado → concluido. Quem pode
  mandar: `pref_publicas.presentes` todos|seguindo (padrão: quem eu sigo + vínculos)|vinculos|ninguem (regra
  `presentePermitido`). Entradas: menu "Presentes", ⋯ do perfil "Enviar um presente", Anexar "Presente", "Dar de presente"
  no detalhe de delivery/lojinha (vitrine.js), atalho do Início. Chat: cartão `{tipo:"presente", id, ptipo, resumo, emoji}`
  (`cartaoPresente` com Aceitar/Recusar). **Localização em tempo real** (`local-vivo.js` sem deps): Anexar → Localização abre
  a tela `.lv-tela` (mapa Leaflet, "Localização em tempo real" 15 min/1 h/8 h, "Localização atual · precisão", busca de lugares
  que vira cartão de endereço); `locais_vivos/{id}` {uid, conv, participantes, lat, lng, precisao, rumo, ate, parado}; cartão
  `{tipo:"local_vivo", id, minutos}` (`cartaoLocalVivo`: mapa que atualiza, "Ao vivo · termina em", Ver ao vivo `.lv-ao-vivo`,
  Parar). A posição sai de qualquer página aberta: firebase.js carrega o local-vivo.js só se `hf-local-vivo-<uid>` tem algo
  ativo; Web Locks (`navigator.locks`) garantem uma janela só atualizando (10 s andando/15 m, 60 s parado). Marcadores do mapa
  agora em `mapa/mapa-vivo.css` (o mapa-vivo.js carrega junto com o Leaflet). Ajuda (grupo "Corridas, entregas, localização e
  presentes"), Termos seção 5, Privacidade (tabela de dados) e Sobre (Automotivo e mobilidade + linha do tempo) atualizados.
  Teste `t-presentes-vivo.mjs` (31). `getCurrentPosition` falhava no teste com um `watchPosition` ativo: a tela passa a
  posição que já tem (`compartilharAoVivo(..., inicial)`).
- **SOS, roubos e RG do pet (11/11/2026, PR #191 (2º commit), MUDA REGRAS — não publicadas; 20 partes, 986 testes):** pedido
  dele. Hub `alertas.html/js/css` + `alertas-base.js` (sem deps), abas SOS | Pets | Roubos e furtos, telefones de emergência
  sempre à mostra (o botão SOS e os telefones respondem antes de a conta carregar: `pronto`). **SOS** `sos/{id}` {uid, nome,
  tipo `TIPOS_SOS`, texto, lat, lng, precisao, geo4, publico, avisados (Social: `vinculos` aceitos, ≤30), status aberto|
  atendido|resolvido|cancelado, ajudanteId/Nome, aceitoEm}: Social recebe cartão `{tipo:"sos", id, sosTipo, nome}` no
  Mensagens; quem está perto vê em "Perto de você" (publico + geo4 vizinhas, raio de `usuarios.alertas.raio`); "Vou ajudar" por
  transação (só um; os outros veem "Fulano já está ajudando"; regra só aceita de `aberto`); quem ajuda desiste ou marca
  resolvido; quem pediu atualiza a posição a cada 20 s com a tela aberta; some da área em 3 h (`sosVivo`). **Roubos**
  `ocorrencias/{id}` (anônima por padrão: `autorId: ""` + `ocorrencias_autoria/{id}`; ids próprios em
  `usuarios.minhasOcorrencias`), `identificador` normalizado (IMEI 15 números / placa / série) → "Consultar antes de comprar"
  (status ativo + identificador) e, se bate, pista anônima automática "alguém consultou" (1×/sessão); pistas
  `ocorrencias/{id}/pistas` (anônima com `pistas_autoria/{oc}_{p}` só p/ moderação); dicas por objeto (`DICAS_OCORRENCIA`).
  **RG do pet** `pets/{id}` (cartão `.al-rg` com `rgPet` HF-PET-XXXXXX e QR → `alertas.html?pet=ID`; foto JPEG ≤250 KB no doc;
  `visivel` entra nas buscas) e `pets_achados/{id}`; `semelhanca(pet, achado)` 0–100 (microchip igual = 100, espécie diferente =
  0, cores, porte, sexo, raça sem SRD, distância, tempo, sinais) → `AVISO_AUTOMATICO` 70 manda o cartão `{tipo:"pet", acao:
  achado|dono|vi, petId, achadoId, nota}` sozinho, a partir de 45 mostra com botão "Avisar". Marcar perdido cruza com os achados
  perto e avisa quem achou; publicar achado cruza com os perdidos perto e o mesmo microchip e avisa os tutores. **Onde fica:**
  menu (Explorar: SOS e alertas; Minha conta: Meus pets), Configurações (bloco "Segurança, presentes e mobilidade"), clipe do
  chat (SOS), Mural da Comunidade (`alertas-faixa.js`: SOS · Pets · Alertas com números perto, lê só com `hf-perto`), cartões
  `cartaoSos`/`cartaoPet` no Mensagens. Ajuda (grupo "SOS, pets e alertas"), Termos seção 5 e Privacidade atualizados.
  Sem push (Blaze) o aviso é pelo Mensagens e pelas listas ao vivo. Teste `t-sos-pets.mjs` (26).
- **Presentes, ocorrências, veículos, Comunidade e painel de segurança (18/11/2026, PR depois do #237, MUDA REGRAS — não
  publicadas; 23 partes, 1266 testes):** prints dele. Marca do Diário: **"ponte" em Sora 700 minúsculo** (a cursiva Grand
  Hotel parecia o Instagram; NÃO voltar a ela). `cartoes-op.js` (sem rede.js): `cartaoOp`/`grupoOps`/`secaoOp` = o "padrão do
  último print" (ícone num quadradinho, nome e explicação; `aria-pressed`) no lugar das pílulas. **Presentes:** topo de app
  (voltar · Presentes · sino), abas Recebidos/Enviados em cartões com resumo ("2 esperando você"), lista com "Esperando
  você/resposta" primeiro; enviar = Para quem → **A ocasião** (7 cartões com ícone) → O presente (grupos Na hora · De um
  negócio · Mobilidade, `GRUPOS_PRESENTE`) → detalhes → Recado + resumo. **Help e alertas:** topo de app e 4 abas (Help · Pets
  · Roubos · **Veículos**). Ocorrência em 5 passos com cartões (o que aconteceu, o que foi levado), `campoIdentificacao`
  (IMEI conferido pela soma de Luhn `imeiOk`, placa antiga ou Mercosul), carro/moto com marca/modelo/ano/cor
  (`ocorrencias.veiculo`, sem a regra grava sem), aviso de ocorrência repetida, resumo do que mais acontece perto.
  Consultar: cartões Celular/Carro ou moto/Bicicleta/Outro, placa nos 2 padrões (`formasPlaca`), "anunciado no Help Floripa",
  consultas recentes (`hf-consultas-<uid>`). **Veículos** (`veiculos-base.js` sem deps): `veiculos/{id}` com a placa (só o
  dono e a moderação; sem as regras guarda em `usuarios.veiculosGuardados` e passa depois); hash = SHA-256 de
  "hf-veiculo:" + placa Mercosul (antiga e Mercosul = mesmo carro); "Fui roubado" → ocorrência + veículo `roubado` +
  `procurarAnuncios` (mesma placa no `veiculos_venda` pelo hash + parecidos `semelhancaVeiculo` ≥ 60), monitorado de novo a
  cada abertura da aba. **Venda de carro/moto (Shopping e Automotivo):** item com "É um carro ou moto?" (`blocoVeiculoItem`),
  placa OBRIGATÓRIA e oculta; nome com cara de veículo (`pareceVeiculo`) sem marcar não salva; placa com ocorrência ativa
  não salva e manda pista automática anônima à vítima (a autoria = quem tentou, só a moderação vê); salvo = `item.veiculo`
  {tipo, marca, modelo, ano, cor, ref, conferido} + `veiculos_venda` (só o hash) e a placa em `usuarios.veiculosVenda`;
  vitrine mostra "Placa registrada e conferida". Limite sem servidor: um app modificado pode pular o índice (o painel cruza o
  que existe; Cloud Function no Blaze resolveria). **Comunidade:** Help · Pets · Alertas em cartões compactos, vazio com
  cartões (Doar/Pedir/Trocar, Ver em todo o Brasil, Convidar) e **"Combina com você"** (`pintarCombina`: os anúncios da
  pessoa × os de perto, pedido↔doação, troca↔troca, perdido↔encontrado, por palavras do título/descrição e distância).
  **Painel → Segurança e alertas** (`admin-seguranca.js`): KPIs e abas Cruzamentos (mesma placa, veículo parecido ≥ 75, pet
  perdido × encontrado, ocorrência repetida) · Help · Ocorrências (quem registrou, tirar do ar) · Veículos à venda · Pets;
  ações: ver anúncio, ficha, esconder o negócio, avisar a vítima (pista da equipe). Conta apagada leva `veiculos` e
  `veiculos_venda`. Teste `t-veiculos-presentes.mjs` (35). `t-sos-etapas` para no "1 pessoa recebe" também no código de antes.
  Atenção nos testes: `git stash` troca o `firestore.rules` e o emulador fica com as regras velhas — rodar `node trocar-regras.mjs main`.
- **Perdidos (pets e pessoas), formulário único do pet e Regras na Comunidade (18/11/2026, PR depois do #238, MUDA REGRAS —
  não publicadas; 23 partes, 1282 testes):** prints dele. Help e alertas: cadastro do pet e "Encontrei um animal" usam o
  MESMO formulário do Social (`abrirCadastroPet` em pet-cadastro.js; `op.modo: "achado"` sem nome/idade, com `#pcOnde`, e
  `op.aoEnviar(dados)` grava em `pets_achados`); `camposPet`/formulário antigo saíram. Ícones sem cores (espécies, foto
  vazia, títulos das seções; marcado = azul do site). Página compacta (hero de 1 linha, 5 telefones `tel:` numa linha, nomes
  curtos). Aba **Perdidos** (`data-aba="pets"`) com Pets | Pessoas (`.al-seg`, `?quem=pessoas`). **Desaparecidos**
  `desaparecidos/{id}` {autorId, autorNome, nome, idade?, condicao crianca|idoso|demencia|deficiencia|adulto|outro,
  parentesco, descricao, sinais, visto, quando, bo (OBRIGATÓRIO), foto?, lat/lng/geo4 (~100 m), cidade, uf, status}: nasce
  `analise` + chamado urgente (suporte categoria sos) e SÓ a moderação publica (`ativo`) depois de conferir o boletim
  (evita usar o site para achar quem fugiu de violência); autor marca encontrado; pistas `desaparecidos/{id}/pistas`
  (anônima = `pistas_desap_autoria/{id}_{p}` só para a moderação; com localização aproximada opcional); "Encontrei alguém
  perdido" = passos (190, não publicar foto) + desaparecidos perto para mandar pista. Painel → Segurança e alertas → aba
  Desaparecidos (publicar/recusar com aviso à pessoa, pistas, ficha). limpeza-conta apaga `desaparecidos`. Comunidade:
  "Regras" abre `#folhaRegras` na própria página (antes ia para diretrizes.html); cartões do vazio em 1 coluna.
  Teste `t-perdidos.mjs` (18); `t-sos-pets`, `t-help-presentes2`, `t-mural-novo` atualizados.
- **Corridas e entregas de volta, pelo servidor (25/11/2026, PR depois do #262, MUDA REGRAS — não publicadas; 12 partes,
  1280 testes):** decidido por ele: Cloud Functions no lugar das regras grandes, para o projeto continuar um só (substitui o
  "lançar só a Help agora"). Função **`corrida`** (onCall, `functions/corridas.js` + `corridas-base.js` copiado no predeploy/
  emulador.sh): ações criar (servidor gera o PIN, região × privado/rota/contato, valorSugerido, geohash, presente usado na
  mesma transação, máx. 3 pedidos abertos), oferta (só sobe), raio, cancelar (entregador só depois de 5 min no local), aceitar
  (transação; veículo/placa do cadastro; bloqueio; banido), desistir, etapa (PIN: 5 erros = 10 min, `privado/pin.erros/
  bloqueadoAte`), avaliar (+ `entregadores_notas`), avaliarCliente. Site: `acaoCorrida(acao, dados)` em entregas-comum.js
  (`__hfFuncoesEmulador` nos testes); entregas.js/entregador.js sem gravação direta (só `pos`). Regras: corridas get/list como
  antes, update só `pos`, create/delete false; privado só leitura; entregadores_notas só leitura; entregadores e
  entregadores_online voltaram iguais; servicoOk da corrida (`servicoCorrida`), gorjeta (`gorjetaOk`) e presente de
  corrida/entrega de volta. `EM_BREVE.corridas = false`; Início, Automotivo, menu, Configurações, Ajuda, Sobre, Termos,
  Privacidade e Presentes com as corridas de volta. Testes `t-corridas-servidor.mjs` (36), `t-entregas` (46), `t-presentes-vivo`,
  `t-em-breve` atualizados. Para publicar: deploy de `functions:corrida` + medir + regras (`_regras/LEIA-ME.md`). Próximo:
  roubos/veículos e desaparecidos pelo mesmo caminho.
  **PUBLICADO por ele em 25/11/2026 ~13:38:** PR #263 mesclado, `functions:corrida` no ar (5 funções) e as regras (12 partes,
  "Deploy complete!"; aviso "Unused function: ea" = `pontoAproxOk` encurtado, só das regras guardadas). O medidor deu 503 do
  Google (instável) e depois 409 (a release de teste `hf-medida-0` tinha sido criada mesmo com o 503): `medir-regras.py` agora
  apaga a release de teste antes de criar. Com 503 seguido, pode publicar direto: o deploy recusa se não couber.
- **Roubos e veículos de volta, pelo servidor (25/11/2026, etapa 2, PR depois do #263, MUDA REGRAS — não publicadas; 12 partes,
  1312 testes):** Cloud Function **`roubos`** (onCall, `functions/roubos.js`; `alertas-base.js` e `veiculos-base.js` copiados no
  predeploy/emulador.sh): ações `ocorrencia` (servidor arredonda o ponto, geohash, cidade/UF do perfil, placa em Mercosul, autoria
  anônima em `ocorrencias_autoria`, `minhasOcorrencias`, veículo da pessoa vira roubado; 5 por dia em `servidor_limites/{uid}`),
  `status` (autor: recuperado/removido e o veículo ligado sai do roubado; moderação: ativo/removido), `pista` (anônima com
  `pistas_autoria`, 30 por dia; `auto: "consulta"` uma por pessoa/ocorrência/dia com id `auto_<hash>`; `equipe: true` só moderação,
  nome "Equipe Help Floripa"), `veiculo` (hash SHA-256 no servidor, até 10, devolve `alerta` se a placa tem ocorrência de outra
  pessoa), `conferirPlacas` (placa com alerta bloqueia e manda pista automática; autoria = quem tentou) e `vendas` (índice
  `veiculos_venda` só com o hash, cidade/UF do negócio, confere de novo; lista vazia tira tudo). Site: `funcoes.js`
  (`chamarFuncao(nome, acao, dados)`, `acaoRoubos`; `acaoCorrida` do entregas-comum usa ele), alertas.js, negocios.js e
  admin-seguranca.js sem gravação direta (só apagar o próprio veículo/índice). Regras: só leitura (+ delete do dono em veiculos e
  veiculos_venda). `EM_BREVE.roubos = false`; textos de Ajuda, menu, Configurações, Privacidade e alertas.html voltaram.
  Limpeza de conta apaga `servidor_limites`. Testes `t-roubos-servidor.mjs` (34), `t-veiculos-presentes`, `t-sos-pets`, `t-em-breve`
  (com `__hfFuncoesEmulador`). PR #265 mesclado; `functions:roubos` publicada por ele (25/11 ~14:28), mas as regras deram
  257.025 compilados (limite 256.000). PR seguinte: cadastro de entregador pelo servidor (`corrida` ações `cadastro`/`situacao`,
  `montarCadastro`; entregador.js sem gravação direta; regra de `entregadores` só get/list moderação/delete do dono) e
  `tresCasas`/`pontoAproxOk` foram para `proxima-atualizacao.rules`; texto 137.232, 1305 testes; `t-corridas-servidor` 42.
  Publicar: `functions:roubos,functions:corrida` + regras. **Publicado por ele em 25/11 ~14:49** (CABE, Deploy complete).
- **Desaparecidos pelo servidor (25/11/2026, etapa 3, PR depois do #266, MUDA REGRAS — não publicadas; 12 partes, 1320 testes):**
  função `roubos` ganhou `desaparecido` (valida, ponto aproximado, foto data:/Storage, 3 por dia, abre chamado urgente com
  `desaparecidoId`), `statusDesap` (moderação publica de análise→ativo e TIRA o `bo`; autor encontrado/removido; moderação
  removido/encontrado) e `pistaDesap` (só ativo, anônima com `pistas_desap_autoria`, ponto 3 casas). `contar` no dia novo grava
  sem merge (sobrava contagem de outro tipo). Regras só de leitura; `EM_BREVE.desaparecidos = false`. Testes
  `t-roubos-servidor` (+16), `t-perdidos`, `t-em-breve` (tudo visível). Publicar: `functions:roubos` + regras.
  **Regras publicadas por ele em 09/12/2026** (print do console: 6 funções no ar — montarRankingDiario, conferirMensagem,
  migrarFotos, apagarConta, roubos, corrida; as de pagamento/push/TURN ainda não, esperam os segredos de verdade). `functions:roubos` publicada de novo no
  mesmo dia com os desaparecidos (Deploy complete). Avisos EBADENGINE do npm no Cloud Shell (Node 26) são inofensivos.
- **Presentes, Help e localização ao vivo pelo servidor (09/12/2026, item 6, mesmo PR #269, MUDA REGRAS — não publicadas;
  9 partes, 1209 testes; texto 115.140 → 109.308):** função `presentes` (functions/presentes.js; `presentes-base.js` copiado
  no predeploy/emulador.sh): `enviar` {para, tipo, mimo?, mensagem?, valor?, negocioId?, itens: [{i, qtd}], corridaId?}
  (e-mail confirmado, sem sanção, bloqueio, `presentePermitido`, gorjeta = corrida concluída sua com quem levou, negócio no ar
  e não guardado, produto só delivery/lojinha com NOME e PREÇO do cardápio pelo índice `i` — disponível, ≤10 itens, qtd 1–99,
  total ≤ R$ 2000 —, nomes das contas, 30 por dia em `servidor_limites.pres`; devolve {id, resumo, emoji}), `responder`
  {id, aceitar}, `cancelar`, `usar` (produto/vale aceito), `concluir`. Função `help` (functions/help.js): `enviar` {id do
  aparelho (repetido não duplica), tipo, texto, lat/lng/precisao, avisados, perto, equipe} (avisados = só vínculos aceitos,
  20 por dia `servidor_limites.sos`, chamado urgente pelo `acaoSuporte` quando é público ou "não avisar"; devolve os avisados
  aceitos, o site manda os cartões), `aceitar` (transação), `desistir`, `encerrar` {status resolvido|cancelado; quem ajuda só
  resolve}, `escalar` {id, manual} (público + chamado), `local` {conv, minutos 15|60|480, lat, lng, precisao, rumo} (conversa
  existe, pedido aceito, bloqueio). Site: presentes.js (`mudar(acao, dados, ok)`), mensagens-app.js (aceitar/recusar no
  cartão), alertas.js (`enviarHelp` cai no jeito antigo `enviarHelpDireto` só se o servidor não responder; `chamadoSos` só ali),
  local-vivo.js (idem). Regras: presentes só leitura; sos só leitura + a posição do dono (lat/lng/precisao/geo4, aberto ou
  atendido); locais_vivos sem create, update só posição/parar (parado não volta). Testes `t-help-servidor.mjs` (54),
  t-presentes-vivo, t-sos-etapas, t-sos-pets (com `seed.mjs` antes: sobras de outra rodada dão falso alarme),
  t-help-presentes2 (precisa de `dados-perfil.mjs`), t-veiculos-presentes ok.
- **Segurança sem internet (22/12/2026, PR depois do #355, sem regra nem função nova; só site):** (1) **Consultar IMEI/placa sem internet respondia em verde "Nenhuma
  ocorrência"** (e guardava "sem alerta"): agora "a consulta NÃO foi feita"; o mesmo na busca de anúncios do veículo roubado. (2) **Help sem internet ficava preso em
  "Enviando..."** (a gravação esperava numa fila): `enviarHelp` lança `sem-rede` com o id e `helpSemRede` (alertas.js) diz que NÃO saiu, põe à mão os telefones e o SMS com o mapa e
  tenta sozinho até sair (mesmo id, não duplica). (3) `socialDaRede`: sem resposta em 6 s vale a última lista do aparelho (`hf-help-social-<uid>`; o servidor confere). (4) **Rede de
  Help salva sem ninguém no Social gravava `social: []` e quem entrasse depois nunca recebia o Help** (mesmo com internet): lista vazia agora só vale com `help.semSocial` (a pessoa
  desmarcou todos). (5) Mudar a Rede dentro da tela do Help vale para o pedido aberto. Listas (pets, veículos, ocorrências, presentes, pedidos, rascunhos, conexões) dizem "não deu
  para carregar". Lista nova: usar `semResposta(snap)`/`vazioRede` (entregas-comum.js). Teste `t-sem-rede.mjs` (consulta | help | rede | listas).
- **Varredura das regras, item 2: Help e pets (22/12/2026, PR #360, MUDA REGRAS e as funções help e horaCerta — não publicadas: ele disse "publiquei" com o PR ainda aberto, ou seja, publicou o main sem isto; 9 partes, 1322 testes):**
  conversa de serviço (`servicoOk(sv, p, outro)`): fala-se com o DONO do pedido, do pet perdido ou do aviso; no Help, quem pediu também fala com quem ajuda e com os
  avisados. Help "perto" só para e-mail confirmado e conta sem suspensão; quem foi bloqueado não abre o pedido (na lista por região a regra não consegue conferir:
  o site esconde com `escondido`). Conta suspensa pede ajuda, mas não aceita ajudar (help.js `aceitar`). **Status novo `expirado`**: a horaCerta encerra o Help aberto há mais de 3 h
  (`expirarSos`, 10 min de folga); antes o nome e o lugar ficavam abertos. Pet: `perdidoLocal`/`perdidoEm`/`criadoEm` conferidos. Animal encontrado que a moderação removeu
  não volta nem abre para os outros. "É o meu!" agora chega direto a quem encontrou (ia como solicitação).
- **Lista do Help "perto de você" pelo servidor (23/12/2026, PR depois do #365, MUDA 1 REGRA e a função `help` — não publicadas; 9 partes, 1345 testes):** ação
  **`perto`** {lat, lng, raio 2|5|10|25} (functions/help.js): confere e-mail, suspensão e bloqueio nos 2 sentidos e devolve só {id, tipo, texto, 1º nome, situação, km, em} (sem uid nem o ponto
  exato; o pedido aberto continua pelo `get` da regra). Limites: 40 regiões por dia (`servidor_limites.helpCel`) e 30 por minuto (na memória de cada cópia). Raio de 25 km agora pega também a célula de
  cima/baixo (faltavam pedidos a mais de ~19 km ao norte/sul). Site: `sos-perto.js` `sosPerto(pos, raio)`, relê a cada 20 s com a tela à mostra; a faixa do Mural usa (guardado 3 min na aba). A leitura direta por
  região vale só até 06/01/2027 (`ritmoAntigoVale`), também como reserva se o servidor cair. Teste `t-help-perto.mjs` (servidor | tela).
- **Varredura das regras, item 5: Comunidade (23/12/2026, PR depois do #368, MUDA REGRAS — não publicadas; 9 partes, 1410 testes; sem função nem app novo):**
  `atualizadoEm` é SEMPRE a hora do servidor (criar e editar: toda gravação do dono em `comunidade` precisa mandar `serverTimestamp()`); `fotosOk`: até 4, `data:` JPEG/PNG/WebP ou o
  Storage deste site em `comunidade/{dono}/` (o nome do bucket está escrito na regra: trocou de bucket = mudar lá). Editar logo depois de publicar dava erro (mandava de volta o
  `criadoEm` da tela): agora é `updateDoc`. Teste `t-comunidade-editar.mjs`; `t-mural.mjs` está velho.
- **Limites da Comunidade e item 6: Caixa de perguntas (23/12/2026, PR depois do #369, MUDA REGRAS — não publicadas; 9 partes, 1435 testes; sem função nem app novo):** aprovado por
  ele: **10 anúncios novos por dia** e **volta ao topo no máximo 1x a cada 24 h** (`dataDoTopoOk`; `salvarAnuncio` só manda `atualizadoEm` quando pode subir; editar ou reservar não
  mexe na data). Caixa: só responde quem pode ver a publicação/flash agora, sem bloqueio e que não é o autor; **50 respostas por dia** (número meu); a resposta guarda só o `uid` (nome e foto
  vêm do perfil público, `comPerfilDeQuemRespondeu`); `caixa_autoria` só nasce junto com a resposta anônima. Contadores novos `anu` e `cx` no `ritmo` (`comRitmoNovo`). O site antigo sem
  contador vale até 06/01/2027. Nos testes com `HF_ESTRITO=1`, o `setDoc` do testes-regras põe o contador sozinho. `t-flash-atividade` (lugar) já falhava antes.
  **Comunidade refeita, também no app (27/12/2026, PR depois do #410; sem regra, função nem app novo):** no estilo do Explorar: busca que abre uma tela (`#muBuscaTela`), lugar ao lado, abas em texto por tipo (`#abasCom`: Tudo · Doações · Trocas · Pedidos · Quartos · Achados; o dedo para o
  lado troca), 4 atalhos redondos (Help · Perdidos · Roubos · Meus) e anúncios em LINHAS com foto pequena. Saíram, NÃO voltar: cartões grandes com botão, cores por tipo, bolinhas "Perto de você" (virou a ordem "Mais perto"), folha de publicar com explicações. "Meus" (`#folhaMeus`) = os seus com a situação
  (antes `comunidade.html?meus=1` não mostrava nada). Janela do anúncio (comunidade.js): dados em linhas, uma ação principal embaixo e o resto no ⋯; o formulário pergunta antes de descartar. **Link de anúncio visto de outra página da rede passa por `abrirComunidade` (rede-app.js)**: antes o quadro do Diário virava a
  Comunidade. "Ver perfil" de quem publicou abria o seu (`?uid=` não existe: é `?perfil=`). comunidade.html só redireciona. Teste `t-comunidade-app.mjs` (pagina | links | app [360|claro]; dados: `dados-comunidade.mjs`) e `DiarioNoAparelhoTest#comunidade`.
- **Entregas e corridas no estilo do app (27/12/2026, PR depois do #418; sem regra, função nem app novo):** `entregas.html` (quem pede) e `entregador.html` (quem leva) = só o mapa e o painel. É a PÁGINA também no app (o mapa ao vivo não dá para copiar por
  `ligarTelaNativa`). Pedir: Entrega | Corrida em texto, veículos em linhas, Tamanho · Quem recebe · Quem leva · Pagamento em linhas (`linha`/`grupo` em entregas-comum.js) e a oferta com o botão sempre à vista (`.ent-pe`). Acompanhar: tempo, barra das etapas, quem leva com a placa, PIN com "Enviar", 3 atalhos. Quem leva: endereço de agora,
  Navegar (Google Maps ou Waze), botão da etapa fixo; cadastro com 4 veículos lado a lado; "Meu cadastro" abre por cima e pergunta antes de descartar. Saíram, NÃO voltar: título repetido no alto do mapa, caixas, explicações. Tarifas e regras não mudaram. **O estilo novo vale só em `body.ent`** (fim do entregas.css): Presentes e Help ainda usam as
  peças de cima do arquivo. `#i-bussola` virou uma lupa: para localização usar `icExtra("mira")`. Fotos: `_ver-entregas.mjs [claro] [360|1280]`.
- **Presentes no estilo do app, também nele (27/12/2026, PR depois do #420; sem regra, função nem app novo):** `presentes.html` = topo com "+", Recebidos | Enviados em texto, um presente por linha (só o que espera a pessoa tem botão, "Ver") e "Quem pode me enviar" no fim (`abrirOpcoes`). Enviar numa tela só: Para (nome de quem segue ou @), os 6 presentes lado a lado
  (já começa no mimo), o detalhe, o recado com as ocasiões numa fileira e o botão sempre à vista (`.ent-pe`). Ver: ícone, valor, recado e a ação embaixo; "Desistir" agora pergunta. Saíram, NÃO voltar: cartão "Mande um presente", abas em cartões, passos numerados, resumo em caixa, explicações por tipo. Preços, limites e regras não mudaram. Tela "presentes" no app
  (telas-nativas.js + `telaAppDe`); as folhas abrem na página, por cima. Lista vazia espera o servidor antes de dizer que não carregou (`includeMetadataChanges`). Corridas: o botão só libera depois da rota (mostrava R$ 0,00). Testes: `t-presentes-app.mjs [claro]`; fotos `_ver-presentes.mjs [claro] [360|1280]`.
- **Help e pets no estilo do app, também nele (27/12/2026, PR depois do #421; sem regra, função nem app novo):** `alertas.html` = título "Help", abas em texto Help · Perdidos · Roubos · Veículos. Help: o botão vermelho grande (toque = pedir, segurar = Help rápido), os 5 telefones, Rede de Help com o valor à direita e os pedidos em linhas. **Cada seção só aparece se tem algo; embaixo, UMA linha
  diz o resto** (`secao`/`por`/`fimDaLista` em alertas.js: carregando, sem conexão, ativar a localização ou nada por perto; lista nova = `ouvir`, que espera o servidor antes de dizer que não carregou). Pedir Help numa tela: 7 motivos em ícones, recado, quem é avisado em linhas e "Enviar Help" fixo. Formulários com o nome em cima do campo, escolhas em pílulas ou ícones, botão fixo
  (`pe`). RG do pet (`pet-cadastro.js`) e Rede de Help (`help-rede.js`) refeitos do mesmo jeito, valem também no Meu diário. Vermelho só em emergência, perdido e roubado. Saíram, NÃO voltar: cartões com explicação, passos numerados, etapas com ícones coloridos, anel "4/4", "Como funciona" dos veículos (foi para a Ajuda). Cancelar o Help agora pergunta. Etapas, prazos e regras não mudaram.
  Tela "help" no app. Fundo claro de Help e Presentes estava cinza (regra com `#barraRede` do rede.css ganha: pôr o id no seletor). Corrigido: vitrine.js carregada em outra página dava erro quando o lugar mudava. Testes: `t-help-app.mjs [claro]`; fotos `_ver-help.mjs [claro] [360|1280] [so=help,pets]`.
- **Help e Presentes abrem na hora (02/01/2027, pedido do dono):** o "Carregando..." de toda abertura era a lista VAZIA (a cópia do Firebase não diz se é vazia de verdade). `rapido.js` anota quando o servidor respondeu vazio (`anotarVazia`/`eraVazia`) e a página já abre com a frase, confere por trás e troca se houver algo; sem resposta, diz que não carregou. Prazo: pedidos de Help 10 min, pets e pessoas 1 dia, presentes 3 dias. Help sem cidade e sem GPS: a aba aparece logo e o "por perto" entra depois (segurava até 9 s). Reabrir, banco a 350 ms: 1,2 s → 0,2 s. Teste `t-abre-na-hora`.
- **Mapbox no mapa e nas rotas (02/01/2027, sem regra, função nem app novo):** `mapa-config.js` decide o serviço (`usaMapbox("mapa"|"rotas")`, `pausarMapbox`: 30 min fora quando recusa) e desenha o mapa parado do chat e do Flash (`encherMapaParado`). Quadrados de 512 px (4 por cartão; eram 8 ou mais).
  Dono criou a conta sem cartão: token padrão, sem restrição de endereço (só com cartão). Busca de endereço NÃO foi para o Mapbox: a grátis proíbe guardar. No app o cartão do chat fica no OSM (o APK recusa outras imagens). Instruções em `pt-BR` (`pt` é de Portugal). Privacidade cita o Mapbox. Teste: `t-mapbox.mjs`.
- **GPS como na Uber (02/01/2027, pedido do dono; sem regra nem função nova, com APK novo):** `gps.js` = filtro (velha, repetida, antena, salto com 3 confirmações, parado segura o ponto, Kalman), vigia (silêncio, religa, permissão que volta, sinal bom/fraco/perdido) e trajeto (encaixa na rota com memória; "fora" = 3 leituras e 5 s). `gps-rota.js` = carrinho pelas ruas sem parar entre leituras, linha que encurta, previsão pelo que falta; rota nova só ao sair do caminho ou a cada 5 min pelo trânsito (era de minuto em minuto: poupa a cota do Mapbox).
  Motorista manda a cada 4 s ou 10 m (20 s parado), uma gravação por vez: sem internet, na volta vai só a de agora. Quem pediu vê "Sem sinal do GPS de Fulano há X min" e "Você está sem internet". Câmera não puxa de volta se a pessoa mexeu. Help: 8 s andando (era 20 s). `LocalVivoServico.corrida`: o Android manda com a tela apagada ou no Waze; se parar, a página assume em 25 s; encerra quando as regras recusam.
  Limite: ficar online ESPERANDO pedido com a tela apagada não entrou (só com pedido aceito). Testes: `t-gps` (contas, sem navegador) e `t-corrida-viva` (duas telas, 3 partes juntas: andar, erros, avisos).
- **Chave do Mapbox ligada (02/01/2027):** o dono liberou na trava do GitHub como "false positive" (é `pk.`, pública). Conferida no mapa escuro, no claro e nas rotas. Chave nova passa pela mesma trava: só ele libera.
- **Entregas e Entregador (02/01/2027):** pedido em andamento e cadastro lidos junto com o mapa; sem nada há pouco, a tela já abre (1,2 s → 0,2 s) e um pedido feito em outro aparelho ainda leva direto a ele. Corrigido: sem resposta do servidor, o Entregador oferecia o cadastro a quem já era entregador. Teste `t-paginas-rapidas.mjs corridas`.
- **Varredura do pedido e do aceite (02/01/2027, pedido do dono):** achados e corrigidos. Quem pede: sem o mapa carregado não dava para pedir; resposta perdida ao criar podia duplicar (agora procura o pedido que entrou, `pedidoRecente`); "Minha localização" ia como endereço; vencidos prendiam no limite de 3; quem ia levar desistia e o carrinho ficava; "Pedir de novo" e "Novo pedido" levavam dados errados do anterior; presente cancelado se perdia e mostrava "+ R$". Quem leva: aceitar sem conexão sumia com o pedido; dois aceites juntos; a lista se refazia a cada leitura do GPS; no meio da corrida tocava e punha pino de pedido novo; aceitar offline sem o GPS ligado; PIN aberto depois de cancelado; "Passageiro não apareceu" não liberava sozinho. Os dois: relógio do celular errado (`conferirRelogio`, `agoraCerta`), acompanhamento que morria depois de um erro (`ouvirSempre`).
  Servidor (`corrida`): um pedido por vez para quem leva, vencido não é aceito nem conta no limite, desistir recomeça o prazo (`procurandoEm`) e chamado direto encerra, presente volta a valer no cancelamento. A página funciona com a função antiga. Testes: `t-pedido-fluxo` (3 partes) e `t-corridas-servidor`.
- **Online com a tela apagada (02/01/2027, pedido do dono; APK novo, sem regra nem função nova):** `LocalVivoServico` ganhou a espera: presença em `entregadores_online` (100 m ou 1 min), escuta os pedidos da região e os chamados diretos e avisa com som (canal `hf_pedidos`, toque abre `entregador.html?pedido=`). Aviso some se outro aceitar, cancelar ou vencer; levando alguém, não toca; com a página à vista (`vista`), quem toca é ela. Acaba pelo botão "Ficar offline", em 12 h ou se as regras recusarem (`fimEspera`). Página: `ligarEsperaNoApp`, `retomarEspera`, `conferirEspera`; com a tela apagada ela para de ler a lista. Navegador e app antigo seguem iguais, com a tela acesa. As 12 h foram confirmadas pelo dono.
  Testes: `t-espera-app` (Java igual à página em 1500 pedidos; tela com app de mentira) e `android/rodar.sh` (o serviço de verdade no Robolectric, com as regras). Falta celular real: economia de bateria da marca pode fechar o serviço.
