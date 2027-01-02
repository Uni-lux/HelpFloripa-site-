# Histórico: Início, vitrines, negócios, planos, pagamento, avaliações e reclamações
<!-- Não ler inteiro: python3 .claude/skills/economia/economia.py buscar "palavra" --area negocios -->

- **Meus negócios refeito (PR depois do #64, sem regra nova):** `negocios.css` (só nessa página) com as cores das
  classes da página inicial (servicos #00adee, delivery #ff7a1a, lojinha #b066ff, imoveis #2fbf71). Topo "Painel do
  anunciante" com 4 lugares (`ng-slot`, aceso quando criado); cartão do perfil com capa colorida, "No ar/Fora do ar",
  números (nota/avaliações/itens), **completude** (`completude(n)`: foto, descrição ≥40, WhatsApp, bairro + itens do
  tipo) com "Falta: ..." que abre o editor, Editar na cor do tipo, Vitrine e Compartilhar (`navigator.share`/copiar).
  Cartões de criar diferentes por tipo (`ng-novo`: foto da classe, chamada, 3 pontos, botão "Oferecer serviços"/"Abrir
  delivery"/"Montar lojinha"/"Anunciar imóveis"). Formulário: tipos em cartões (`pintarTipos`/`escolherTipo`),
  `#folhaNegocio[data-tipo]` pinta topo/Salvar/campos, placeholders por tipo (`phNome`/`phDesc`), avatar vazio com o
  ícone do tipo, WhatsApp formatado. Perfil: bolinha "Novo / negócio". Testes: `nav.mjs` desliga o manutencao.js.
- **Negócios: campos novos + estatísticas (PR depois do #65, MUDA REGRAS — não publicadas; 12 partes, 358 testes):**
  `negocios`: `instagram` (só o nome), `site`, `cnpj` (14 números, dígitos conferidos no cliente), `capa` (não no delivery,
  que usa fotos[0]), `semana` (7 textos "HH:MM-HH:MM" ou "", dom→sáb; ao salvar também preenche `dias`, `horaAbre/horaFecha`
  e `horario`) e `promocao` {titulo, texto, codigo A-Z0-9, ate ≤ 62 dias}. Regra `extrasNegocioOk` só confere o que mudou e
  Instagram+site+CNPJ num regex só (a gravação de vazio→completo estourava 1.000). Sem as regras: grava sem eles e guarda em
  `usuarios.negociosExtras[id]`; `sincronizarExtras` leva depois. Vitrine (`abrirDetalhe`): capa (`capaDe`), selo
  "Responsável verificado" + CNPJ, cartão da promoção com "copiar cupom", atalhos Instagram/Site/Como chegar (Google Maps,
  só com rua)/Compartilhar, horário por dia com "Aberto agora · fecha às" (`situacaoHorario`, vale p/ todos os tipos).
  **Estatísticas** (`estat-negocio.js`, sem rede.js): `neg_visitas/{neg}_{uid}_{dia}` (só a pessoa lê, inclusive inexistente)
  + `neg_stats/{neg}_{dia}` {negocioId, donoId, dia, v, o, h, a, it} que só o dono lê (lista por `donoId`); cada número sobe
  +1 na MESMA gravação da visita/ação (regras com getAfter; dia/hora de Brasília calculados na regra: `diaBR`/`horaBR`).
  Origem pelo `&de=` (explorar, inicio, flash, mensagens; sem = link), vitrine/busca, perfil. Ações: whats, mensagem,
  orcamento, pedido, rota, site, instagram, compartilhar, cupom, avaliar; itens `p_`+nome sem acento / `an_`+id.
  `insights-negocio.js` (`abrirInsightsNegocio`, `negocios.html?insights=ID`): KPIs com variação, gráfico dia a dia
  (anterior pontilhado), funil, ações, origens, mapa de calor dia×3 h, itens mais vistos, avaliações, dicas e Excel
  (`baixarPlanilhaMulti`, validado). Meus negócios: resumo de 30 dias no topo, faixa "Últimos 30 dias" em cada cartão e
  atalho; estatísticas do perfil (`insights.js`): seção "Seus negócios". `limpar-contas.mjs` apaga `neg_visitas`/`neg_stats`;
  "Baixar meus dados" lista as visitas. Testes `t-insights-neg.mjs`, `t-negocio-sem-regras.mjs`. Obs.: `t-enquete.mjs`
  já travava no main em `.cfgf-op` (config. antiga do Flash). O emulador às vezes não recarrega as regras: reinicie.
- **"Outra (escrever)" em cada tipo de negócio (PR depois do #67, muda 1 regra — não publicada; 12 partes, 360 testes):**
  Freelances (área "Outra", vale junto com as outras), Delivery e Shopping (categoria) gravam `negocios.categoriaPersonalizada`
  (já aceito nas regras do ar, ≤30); Imóveis grava `anuncios.categoriaPersonalizada` (regra nova; com as regras do ar grava
  sem ela e, sem título, usa "Chácara para aluguel" no título). `nomeCat(n, k)`/`chaveCat` em vitrine.js: tag, título e
  filtro próprio `c:Nome` (`chipsDinamicos` agora em todas as vitrines). Páginas da vitrine carregam
  `vitrine.js?tipo=X&v=N`: o `versoes.py` NÃO aumenta esse `v` (fazer à mão). Teste `t-outra-cat.mjs`.
- **Mesmo PR (#69): áreas, cupom, calendário e gavetas do chat (sem regra nova):** áreas dos Freelances em
  `GRUPOS_SERV` (vitrine.js: 7 grupos, ~27 áreas com palavras de busca `PALAVRAS_SERV`; chaves antigas valem; `beleza` =
  "Beleza e estética"); formulário `seletorAreas` (escolhidas em cima, a 1ª é a principal = `categoria`, até 6, busca sem
  acento, grupos `<details>`); vitrine cria filtro para cada área que tem alguém (`chipsDinamicos`); busca da vitrine sem
  acento. Cupom: `blocoCupom` no pedido (delivery/lojinha) e no orçamento (aplicado sozinho se a pessoa tocou em "Copiar",
  `hf-cupom-{neg}` no sessionStorage; promoção sem código entra sozinha); vai em `cartao.pedido.cupom` /
  `cartao.solicitacao.cupom` {codigo,titulo} (cartão é mapa livre nas regras) e no texto do WhatsApp; linha "Cupom" no
  cartão do chat; `prazoPromo` ("Faltam 3 dias"); selo `.vt-promo-tag` nos cartões; faixa `situacaoPromo` em Meus
  negócios (no ar / salva aguardando regras / encerrada). **Com as regras do ar a promoção fica guardada na conta e só
  aparece depois da publicação** (campo `promocao` é das regras não publicadas). `campos.js` agora troca também o
  `input[type=date]` (calendário `abrirData`: min/max, atalhos, ano → mês). Mensagens: faixa do atendimento abre a
  gaveta `abrirGavetaAtendimento`; segurar o nome do topo (`btnQuem`, 450 ms) abre `abrirPreviaPerfil` (negócios →
  `abrirDetalhe` do vitrine.js carregado sob demanda; pedido/orçamento vira o cartão pendente da conversa
  `usarCartaoNaConversa`); `.pv-fundo` está nas camadas do voltar.js. Testes `t-areas-cupom.mjs`, `t-previa.mjs`.
- **Perto de você (mesmo PR da localização no chat, MUDA REGRA — não publicada; 12 partes, 373 testes):** `perto.js` (sem
  rede.js): posição da pessoa = GPS só no aparelho (`hf-perto`, arredondado 3 casas, vale 12 h, `pedirLocalizacao`) ou o centro
  da cidade do perfil (`minhaPosicao(perfil)`); posição das coisas = `geo {lat,lng}` (ponto do endereço) ou o centro da
  cidade pelo `cidadeIbge`/nome (`geo-cidades.json`, 5.571 municípios, gerado por `scripts/geo/gerar-geo-cidades.py` da base
  kelvins/municipios-brasileiros, MIT); `comDistancia` põe `_km`/`_aprox`; `textoDistancia` ("3,4 km", "Na sua cidade").
  `negocios.geo`/`anuncios.geo` (regra `geoOk`: só lat/lng no Brasil) gravados ao salvar (`pontoDoEndereco` → `geocodificar`
  no Nominatim, reaproveita se o endereço não mudou); sem as regras: negócio guarda em `negociosExtras` (`NOVOS_NEG`), anúncio
  grava sem (lista do `gravarComLocal`). Vitrines: `seloDist` nos cartões, ordem "Mais perto" (pede o GPS se não tem
  posição), Filtros → Distância (2–50 km, "Usar minha localização"). Início: seção `#secPerto` (até 60 km, filtro por tipo,
  botão `#pertoLoc`). Explorar: "Perto de você" no lugar de "Negócios em {cidade}" quando há posição + "Publicações perto de
  você" (`#secPostsPerto`, autores até 50 km pela cidade do perfil). CSP do negocios.html: connect-src Nominatim. Teste `t-perto.mjs`.
- **Local nas publicações, publicação no Flash e planos dos negócios (PR depois do #71, MUDA REGRAS — não publicadas;
  13 partes, 402 testes):** compositor do Diário com "Adicionar local" (`escolherLocal` no rede.js: busca no Nominatim
  `countrycodes=br`, "Usar minha localização atual" arredondada 2 casas, cidade do perfil, recentes `hf-locais`) →
  `diario.local {nome, lat, lng}` (regra `localPubOk`: no Brasil); no cartão `.local-post` abre `feed.html?local=lat,lng&n=`
  (`buscarLocal`: 200 recentes, mesmo nome ou ≤3 km); Explorar "Publicações perto" usa o local (≤30 km) antes da cidade do
  autor. CSP do feed/usuarios: connect-src Nominatim. **Publicação no Flash** (como o Instagram, recurso próprio):
  Compartilhar → "Adicionar ao seu flash" (`compartilharNoFlash` em stories.js: `imagemDaPublicacao` desenha o cartão
  com autor, local, foto e legenda em 1080×1920; vídeo não) → `stories.postDe {postId, autorId, nome}` (regra `postFlashOk`
  dentro de `extrasFlashOk`: post existe, autor confere, e `pref_publicas.permiteFlash != false`); visor com "Ver publicação
  de X" (`.story-post` → `usuarios.html?post=`). Configurações: "Permitir compartilhar no Flash" (`permiteFlash`).
  **Planos** (`planos.js`, sem rede.js): Grátis e **Pro R$ 39,90/mês** (`PRECO_PRO`, `PERIODOS` 1/3/6/12, `BENEFICIOS`),
  pagamento por **Pix manual**: `planos_pedidos/{id}` {uid,nome,email,plano:"pro",meses,valor,txid,status pendente} (a
  pessoa cria/cancela; `podeComercial()` = dono/comercial marca pago/recusado) e `planos/{uid}` {plano, ate, meses, pedidoId,
  ativadoEm, ativadoPor} (todos leem; só comercial/dono grava). **`PIX.chave` está VAZIA**: sem ela o pedido é criado e a
  tela diz que a equipe manda a chave pelo Suporte; com ela sai o copia e cola (BR Code com CRC16, `codigoPix`) e o QR
  (`qrcode-gerador.js`, qrcode-generator 1.4.4 MIT). Meus negócios: `#planoBox` (Grátis / aguardando o Pix / Pro até...),
  `negocios.html?planos=1`. Pro: selo `seloPro()` nos cartões (`nomeComSelo`) e no detalhe (`.vd-selo-pro`), primeiro na
  ordem padrão das vitrines (`proPrimeiro`, `planosDonos` lido em `carregarDonos`), no Perto de você do início conta 40% mais
  perto (`_pro`), 90 dias e Excel nas estatísticas do negócio (no Grátis aparecem com "PRO" e abrem os planos), chamados
  do suporte sobem na fila do painel (`proSup`, selo "PRO · prioridade"). Painel → **Planos** (`S.planos`): KPIs, Esperando/
  Ativos/Histórico, "Confirmar pagamento e ativar" (writeBatch pedido pago + planos; soma a partir do `ate` atual; aviso
  para a pessoa; registro `plano_ativar`), "Recusar" (motivo + aviso), "Encerrar o Pro agora". `.pl-fundo` no voltar.js.
  Testes `t-local-flash.mjs`, `t-planos.mjs`.
- **3 planos pagos, negociação e permissões de dono (PR depois do #72, MUDA REGRAS — não publicadas; 13 partes, 437 testes):**
  `planos.js`: `PLANOS` plus R$ 29,90 (nível 1: selo + 90 dias/Excel) · pro R$ 39,90 (nível 2: + destaque nas vitrines/Perto,
  suporte prioritário) · premium R$ 59,90 (nível 3: topo de tudo, Perto ×0,5) — preços do Pro/Premium escolhidos por mim,
  ele só disse "plano 1 = 29,90, 3 planos"; Grátis ele vai repensar. `nivelPlano`, `ehPago` (≥1), `ehPro` (≥2), `seloPlano`
  (PLUS/PRO/PREMIUM com cor), `diasRestantes`/`textoFalta`, `creditoDias` (troca de plano: dias que sobram viram dias do
  novo na proporção do preço), `cartaoStatus` ("faltam N dias" + barra, laranja ≤7 dias, vencido até 30 dias). Gaveta:
  cartões dos 3 planos, tabela Grátis|Plus|Pro|Premium com a coluna escolhida, bloco "Não dá para pagar agora?" →
  **condição especial (baixa renda) ou parceria** em `planos_negociacoes/{uid}` {uid,nome,email,tipo apoio|parceria,plano,
  valorProposto,contato,mensagem,status novo} (pessoa cancela; pede de novo só depois de decidido). Meus negócios: "Faltam N
  dias" + barra. **Só donos** (`donoDoSite()` nas regras, `pode("dono")` no painel, `SO_DONO` em admin.js, botões
  `data-so-dono`): Planos e receita (abas Esperando | Negociações | Ativos | Histórico | Receita; aprovar negociação =
  writeBatch negociação + planos com `negociacaoId`; receita = Pix pagos + `valorAcordado`) e **Registro e histórico**
  (aba "Por pessoa (dia)": cartão de cada membro com nº de ações, horário e tipos; linha do tempo do dia, dia anterior/
  calendário, Excel; lê `admin_log` por intervalo de `em`). `admin_log` só o dono lê (resto da equipe: só
  `acao == cobrar_reclamacao`). Painel grava "entrou" 1×/dia por pessoa (`marcarEntrada`). Comercial perdeu os planos.
  Teste `t-planos.mjs` (duas abas no mesmo navegador travam o Firestore do teste: usar outro `navegador()`).
- **Sem plano Grátis + 30 dias grátis (PR depois do #73, MUDA 1 REGRA — não publicada; 13 partes, 446 testes):** pedido dele:
  "tire o grátis, 30 dias grátis para cada plano no primeiro acesso" → interpretado como UM teste por conta, no plano que a
  pessoa escolher. `planos.js`: `DIAS_TESTE`, `testeDisponivel` (planos/{uid} não existe), `comecarTeste` (a pessoa grava
  `{plano, teste: true, meses: 1, ate: agora+30d}`; regra: só create, ate entre +29 e +31 dias), `emTeste`; tabela sem a
  coluna Grátis (`c3`); botão verde `.pl-teste` "Começar 30 dias grátis no X"; no teste, assinar soma depois do fim do
  teste (`creditoDias` devolve os dias restantes). Meus negócios: "Comece com 30 dias grátis" / "Teste grátis do X" /
  "Sem plano ativo". Painel: selo TESTE GRÁTIS nos ativos, teste fora da receita recorrente. Textos de divulgação
  ("Anunciar grátis") viraram "30 dias grátis". **Ainda não feito:** o que acontece com o negócio sem plano depois do
  teste (hoje continua aparecendo, só sem selo/destaque) — perguntar a ele.
  **Mesmo PR (#74): descontos e prova de baixa renda (MUDA REGRA; 454 testes):** `PERIODOS` [meses, nome, desconto]
  3 meses 10%, 6 meses 15%, 12 meses 20% (escolhidos por mim), `valorPeriodo(k, m)`/`descontoDe(m)`; cartões dos períodos
  com selo "-10%", preço riscado e "R$ X por mês", `.pl-economia`; painel mostra "(10% de desconto)". Condição especial:
  `DOCS_RENDA` (CadÚnico, Bolsa Família, BPC/LOAS, CTPS/CNIS, comprovante de renda até 2 SM, seguro-desemprego, Tarifa
  Social, DASN-SIMEI, isento do IR, "mando depois") → `comprovanteTipo`, `declaracao: true` e `comprovante` {tipo imagem|
  arquivo, url data:/Storage ≤750000, nome} via `prepararAnexo` (anexos-suporte.js). Regra: apoio exige declaração e tipo;
  parceria não leva comprovante; dono só decide (aprovado/recusado) APAGANDO o `comprovante` (deleteField); cancelar também
  apaga. Painel: `.ad-neg-prova` com o documento.
  Segunda opção virou **"Parceria ou negociação"** (tipo continua `parceria`; aberta a qualquer pessoa: outro valor, prazo,
  troca ou parceria; "A gente aceita negociar"), sem comprovante de renda. Registro: "Aprovou negociação de plano".
- **Saúde e Comunidade (PR depois do #74, MUDA REGRAS — não publicadas; 14 partes, 500 testes):** 2 tipos novos.
  **Saúde** (`tipo: "saude"`, cor #0fb5a6, `saude.html`, `vitrine.js?tipo=saude`): `saude-dados.js` (profissões com
  conselho CRM/COREN/CRP/CRMV/CRO/CREFITO/CRN/CRFa/CRF/CREF, especialidades, modalidades, convênios, `textoRegistro`,
  `AVISO_EMERGENCIA`); `negocios.saude` {profissao, profissaoOutra, registro, registroUf, rqe, especialidades,
  modalidades, valorConsulta, duracao, particular, convenios, publico, idiomas, formacao, acessivel} (regra `saudeOk`
  num regex só com `string()` para bool/número — o "TUDO junto" estava no limite de 1.000; `textoAte`/`listaAte` agora
  leem o campo 1× com `get`). Detalhe com registro + "Conferir no CRP" e aviso 192/193; `abrirAgendamento` vira cartão
  `solicitacao.saude` no chat ("Pedido de agendamento"). **Comunidade** (`comunidade.html/js/css`, cor #e5487f, coleção
  `comunidade`: doacao/troca/pedido/quarto/achados, 60 dias e renovar): aviso fixo "proibido vender ou cobrar", regra
  recusa "vend*"/"R$" (fora do rateio do quarto), denúncia com motivo `venda`. **Banimento de programa**
  `programa_banidos/{uid}_{tipo}` (`banidoDoPrograma` na regra; painel: ficha e denúncia → `banirPrograma` em
  admin-base.js, esconde o conteúdo e manda aviso grave). Classes do topo agora 6 (3 por linha no celular). Telefone
  da negociação formatado (`formatarTelefone` em planos.js). Capas `saude.svg`/`comunidade.svg` são ilustrações
  (dá para trocar por foto). Teste `t-saude-comunidade.mjs`.
  Pergunta em aberto para ele: criar negócio sem plano e o que acontece depois do teste grátis.
- **Saúde e Comunidade em todas as páginas (PR depois do #75, sem regra nova):** rodapés "Explorar", atalhos do
  Diário/Explorar (`feed.html`, 3 colunas a partir de 700 px), cartões em Sobre/Clientes/Profissionais (`info.css`
  `--c-saude/--c-comunidade`), Ajuda (FAQ de Saúde, Comunidade e "Quanto custa anunciar?" com os planos), filtro Saúde
  em Reclamações, `acesso.js` (login volta para saude/comunidade), link "Ver" do painel para Saúde e textos que listavam
  só os 4 tipos. #75 (Saúde e Comunidade) mesclado e no ar; as regras ainda não publicadas (14 partes).
- **Nacional etapa 1 – busca nacional, Diário por região e _config.yml (PR depois do #76, MUDA REGRAS — não publicadas;
  14 partes, 509 testes):** pedido dele: fazer a lista "o que falta para o nível nacional" (etapas: 1 busca+região+_config,
  2 otimização Diário/perfil/Mensagens, 3 mapa/endereços com mais capacidade que o Nominatim, 4 Pix automático, 5 material
  para o que não é programação). `_config.yml` (Jekyll exclui firestore.rules, storage.rules, indexes, README, LICENSE,
  scripts/; conferido com `jekyll build` 3.10: mesmas páginas, byte a byte). `busca.js` (sem deps): `termosBusca` (palavras
  sem acento + começos a partir de 3 letras, ≤15 letras, ≤100 termos), `buscarNoServidor` (array-contains da palavra mais
  longa + filtros, confere o resto na tela), `combina`. Campo `busca` em negocios/anuncios/comunidade (regras `listaAte('busca',
  100)`; "negócio com TUDO junto" + busca cabe); gravado ao salvar (`buscaDoNegocio`/`buscaDoAnuncio` em negocios.js;
  NOVOS_NEG inclui busca), preenchido sozinho quando o dono abre Meus negócios (`completarBusca`) e em lote pelo workflow
  manual "Preencher busca" (`scripts/limpeza/preencher-busca.mjs`, simula por padrão). Explorar junta os 200 recentes + a
  busca no servidor (+ publicações com a #palavra); vitrines `buscarNaVitrine` (debounce 400 ms, ?q= também) e `incorporar`;
  Comunidade idem. **Região:** `diario.autorUf/autorIbge` gravados ao publicar (sem as regras: publica sem, sem aviso);
  `regiao.js` (`postsDoEstado` = autorUf + criadoEm, índice novo; `pesoRegiao` cidade ×1,6, estado ×1,25) em Principais,
  Em alta e Destaques. 5 índices em `_regras/INDICES-LEIA-ME.md`. Teste `t-busca-regiao.mjs`.
  **Mesmo PR: primeira assinatura +30 dias grátis (pedido dele, substitui o teste sem pagar):** `primeiraAssinatura` (planos/{uid} sem
  pedidoId/negociacaoId; erro de leitura = mostra a oferta), `DIAS_BONUS`; gaveta com `.pl-bonus` no topo, "+30 dias grátis" em cada
  período, resumo "3 meses + 30 dias grátis, até ...", lembrete na tela do Pix; painel `primeiraPaga` soma 30 dias ao "Confirmar
  pagamento" (aviso e registro dizem); regra de a pessoa criar o próprio plano (teste) REMOVIDA. Textos "Começar/Anunciar grátis"
  viraram "Criar perfil"/"Anunciar no Help Floripa"; Termos seção 6 reescrita (planos, preços, bônus, Pix sem renovação automática,
  arrependimento de 7 dias do CDC — pedir revisão do advogado) e FAQ. Registro: fileira de pessoas em "Todas as ações" (foto, nome,
  número; filtra), foto+nome em cada ação, "Ver tudo de Fulano" na linha do tempo do dia (`quemRegistro`).
  Painel: `logo-icone.png` (ícone da ponte recortado do logo.png) no lugar do "HF". Topos de Profissionais, Clientes, Sócios e
  Sobre no padrão da Ajuda (`hero-info sem-foto`, sem foto); "Sua vitrine profissional, de graça" virou "para todo o Brasil".
- **Início nacional (PR depois do #83, sem regra nova):** `local-escolhido.js` (sem rede.js): "Você está em ..." no lugar
  da legenda da ponte (`#localBtn`, estilo "Entregar em"), folha `escolherLocal` (GPS, cidade do perfil, Todo o Brasil,
  Estado/Cidade; `.vt-local-fundo` para o voltar.js). Grava em `hf-busca-local` (MESMA chave do "Onde procurar" das vitrines)
  e recarrega a página; escolha manual chama `esquecerPosicao()`. `perto.js` `minhaPosicao`: GPS → cidade escolhida → perfil
  (`escolhida: true`). Início: buscas populares por área (`POPULARES`), destaques/novos/imóveis com a cidade escolhida
  primeiro e títulos "em Florianópolis/SC", "Cidades em destaque" (`#secCidades`, ≥2 cidades), faixa "Negocie com
  segurança", título da página e textos nacionais. Teste `t-inicio-nacional.mjs`.
- **Sem plano = 1 perfil no ar + Comunidade no "Tipo de perfil" (PR depois do #92, MUDA 1 REGRA — não publicada; 15 partes,
  565 testes):** decidido por ele (26/10): sem plano ativo o negócio "aparece com tudo, menos extras" e só UM perfil fica no
  ar; quando o plano vence, faz "como as outras plataformas" (3 dias de tolerância, depois perde os extras; nada é apagado).
  `planos-base.js`: `TOLERANCIA_DIAS = 3` (`nivelPlano` vale até `ate` + 3 dias; `emTolerancia`, `fimComTolerancia`),
  `negocioPausado(n, plano)` (= `n.principal` ≠ tipo do perfil e sem plano; anúncio `imovel` conta como `imoveis`),
  `semPausados(fb, lista)` (lê o plano só de quem tem outro principal). Campo novo `negocios.principal` (tipo escolhido,
  gravado em TODOS os perfis do dono; regra em `extrasNegocioOk`; sem a regra grava sem ele = nada pausa). Meus negócios:
  `principalEscolhido()` (`usuarios.negocioPrincipal` → o marcado → o mais antigo), `sincronizarPrincipal()` ao abrir,
  selo "Pausado" (laranja) + aviso "Deixar este no ar"/"Ver planos" (`deixarNoAr`), criar outro sem plano pergunta antes,
  promoção sem plano = "Promoção salva" (não aparece). Extras só com plano: promoção/cupom (`promoAtiva` em vitrine.js
  confere `planosDonos`; detalhe pinta a promoção depois de ler o plano, `.vd-promo-lugar`), flash nos negócios
  (`flashesDoNegocio` e o "Publicar em" do stories.js), selo/destaque/90 dias (já eram). Pausado some de: vitrines (+ link
  direto avisa "pausado no momento"), início, Explorar (recentes e busca), bolinhas de negócio do perfil, prévia do chat
  (mensagens.html, que também tira a promoção sem plano). Cache de 10 min das listas: a troca demora até 10 min para quem visita.
  "Tipo de perfil": cartão Comunidade (link `comunidade.html?novo=doacao`, tracejado, não é perfil). Textos: tabela de
  benefícios, Ajuda ("Quanto custa anunciar?"), Termos seção 6, aviso do sino do plano. Teste `t-pausado.mjs`; `t-areas-cupom`,
  `t-pedido`, `t-previa` dão plano ao Bruno; `t-negocios` aceita o aviso. Chromium aqui: `CHROMIUM=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome`.
- **Grátis "Forte", Plus atraente, verificação para anunciar e punição por má-fé (26/10/2026, mesmo PR #92, MUDA 1 REGRA a
  mais — não publicada; 15 partes, 570 testes):** decidido por ele: perfil grátis (sem plano) = 1 perfil no ar, até 3 itens
  (`LIMITES_GRATIS` em planos-base.js), 1 foto, 1 anúncio de imóvel (o mais antigo), sem capa, sem Instagram/site, sem pedidos/
  orçamentos/agendamentos pelo site (só chat e WhatsApp), sem estatísticas, sem promoção, sem flash. Nada é apagado: a vitrine
  mostra `versaoGratis(n)` (vitrine.js `comLimites`, lê o plano antes de abrir o detalhe) e o editor marca o excedente com "PLUS"
  (`notaPlus`, `.so-plano`). Promoção só nos planos e NUNCA em Saúde (`promoAtiva`, editor esconde `#negPromo`). Ordem padrão:
  Premium > Pro > Plus > grátis (`destaqueDe = nível`; Perto do início: Plus ×0,85). Gaveta dos planos: coluna Grátis
  (`BENEFICIOS` = [nome, grátis, plus, pro, premium], valores true/false/texto, `.pl-tabela.c4`) e topo que muda com o plano
  tocado (`pintarHero`: `PLANOS[k].titulo/pitch`, `DESTAQUES_PLANO`, preço do mês e "≈ R$ X por dia", cor do plano).
  **Para anunciar a conta precisa ser verificada** (regra `contaVerificada()` no create de negocios e anuncios; `exigirVerificacao`
  em negocios.js; aviso `#ngVerif` com prazo **30/11/2026** para quem já anuncia). Painel → Verificações: "Anunciantes sem
  verificação" (tira do ar com `ocultoAte` = 2999-11-30, data-marca; `voltarNegociosVerificados` devolve ao aprovar) e
  conferência "mesmo nome no documento em outra conta". Ficha: "Contas ligadas" (`contasLigadas`: mesmo WhatsApp/CNPJ nos
  negócios, telefone, nomeLegal) e **"Punir má-fé (anunciar)"** (`punirMaFe`, `NIVEIS_MA_FE`: 1ª vez = 5 programas banidos
  30 dias + negócios/anúncios escondidos + tira o selo + aviso grave; reincidência = banidos sem prazo + suspensão 30 dias;
  documento falso/golpe/3ª vez = banimento; motivo começa com "Má-fé ao anunciar", que o nível sugerido procura; pode aplicar
  às contas ligadas). Termos (seção 6), Diretrizes (seções 4 e 8) e Ajuda atualizados. Seed: Bruno verificado (o `t-verif`
  tira no começo). Teste `t-gratis-plus.mjs`.
- **Capa no cartão, avaliação automática, tempo de resposta e link curto + QR (26/10/2026, PRs #94 e seguinte, sem regra
  nova):** Meus negócios: o cartão usa `n.capa` (antes ignorava; sem plano, etiqueta "PLUS · Capa visível com plano").
  **Avaliação automática** (mensagens.html): pedido marcado "Entregue" pelo negócio manda o cartão de avaliação sozinho
  (`avaliacaoAoConcluir` → `pedirAvaliacao(n, titulo, aviso)`); orçamento/agendamento recebido tem o botão "Serviço/Atendimento
  concluído · pedir avaliação" (`.orc-concluir`, só para quem recebeu; uma vez: `avaliacaoJaPedida(desde)`). **Tempo de
  resposta** (já calculado em `perfis_publicos.atendimento.resposta {media (min), n}` pelo `registrarTempoResposta`): vitrine
  `respostaDe`/`tempoResposta`, selo `.vt-rapido` "Responde rápido" nos cartões (≤60 min, n≥3) e `.vd-selo-resp` no perfil.
  **Link curto**: `helpfloripa.com.br/@nick` (perfil) e `/@nick/servicos|delivery|loja|imoveis|saude` → 404.html (script no
  `<head>`) → `link.html` (lê `nicknames/{nick}`, que é público, e redireciona). Meus negócios: botão do cartão abre
  "Link e QR Code" (`abrirLinkQr`: copiar, compartilhar, QR com qrcode-gerador.js e arte 1080×1350 para imprimir; sem @ usa o
  link longo e avisa). `servidor-csp.mjs` agora devolve o 404.html (status 404) como o GitHub Pages. Teste
  `t-perfil-negocio.mjs`; `t-pedido` confere a avaliação ao entregar.
- **QR no WhatsApp, cartão de Pix no chat, avaliações sem comentários (26/10/2026, PR depois do #94, sem regra nova):**
  `qr.js` (sem deps): `qrSvg`, `desenharQr`, `artePerfil` (PNG 1080×1350 preto/#111, brilho e anel na cor do tipo, foto ou
  iniciais, nome, etiqueta, QR em cartão branco, link) e `compartilharPerfil` (manda a ARTE como arquivo + texto com o link
  via `navigator.share({files})`, assim o WhatsApp recebe a imagem; sem suporte a arquivo manda só o texto; sem share copia).
  Usado no Compartilhar do Meus negócios ("Enviar com o QR") e do detalhe da vitrine (link curto `/@nick/tipo`).
  `pix.js` (sem deps): `codigoPix` (BR Code, `descricao` no campo 02) e `tipoChavePix` (e-mail/aleatória/celular +55/CPF/CNPJ);
  planos.js usa ele. **Cartão de Pix no chat** (Anexar → Pix, `abrirCartaoPix`): `cartao {tipo:"pix", chave, tipoChave, nome,
  cidade, valor|null, descricao}` (cartão é mapa livre nas regras); `cartaoPix`: valor ou "Valor a combinar", Copiar código
  Pix / Copiar chave / QR Code e o aviso de conferir o nome no banco (o site não intermedia). Chave guardada em
  `usuarios.pix`. Folha das avaliações (`abrirDetalhamento`) sem "Comentários recentes" (pedido dele: o que o cliente diz
  fica só nas Reclamações). Cartão Comunidade do "Tipo de perfil" sem a setinha. Teste `t-pix-qr.mjs`.
- **Chave Pix do Help Floripa (27/10/2026):** conta PJ no Mercado Pago no CNPJ (atividade "marketing e publicidade", CNAE do
  MEI = promotor de vendas). `PIX.chave = "61935934000100"` (planos-base.js): o pedido do plano mostra QR + copia e cola;
  a confirmação continua MANUAL no painel. Próximo: Pix automático + cartão (Mercado Pago Checkout Bricks + Cloud Functions
  com webhook) — espera o Blaze; Access Token só como segredo do Firebase, nunca no site/repositório.
  27/10: aplicação "Help Floripa" criada no Mercado Pago Developers (Pagamentos online, desenvolvimento próprio, URL
  https://helpfloripa.com.br, **Checkout Bricks**). **Public Key de TESTE: `TEST-1855e5db-1f54-4020-a318-98f3f6187f73`**
  (pública, pode ir no site). Credenciais de produção ainda NÃO ativadas (ativar só depois dos testes). Combinado: fazer o
  pagamento automático em 28/10 (Pix + cartão crédito/débito pelo Payment Brick, Cloud Functions criar pagamento + webhook
  que ativa `planos/{uid}`). Falta ele: ligar o Blaze com alerta de orçamento. Guardado no stash: texto do passo 2 do Pix
  ("Como o Help Floripa é MEI, o banco mostra o nome do responsável") — ele não respondeu se quer.
- **Pagamento automático (27/10/2026, mesmo PR #96, sem regra nova):** `functions/` (Cloud Functions v2, Node 22, região
  southamerica-east1; `firebase.json`/`.firebaserc` na raiz, excluídos do Jekyll no `_config.yml`; o predeploy copia o
  `planos-base.js` para `functions/` — preço vem SEMPRE dele). `pagamentos.js`: `criarApi`, `corpoPix` (QR do MP, 24 h,
  guardado em `planos_pedidos.mpPix`), `corpoCartao` (token do Card Payment Brick, à vista, `statement_descriptor`
  HELPFLORIPA), `confirmarPagamento` (transação: só "approved" + BRL + valor certo; pedido pago `decididoPor:"mercadopago"`,
  `metodo` pix|cartao, `mp` {id,status,detalhe}; `planos/{uid}` igual ao painel com `fimDoPlano` + bônus da 1ª assinatura;
  aviso; `admin_log` plano_ativar `porNome` "Mercado Pago (automático)"), `assinaturaOk` (x-signature HMAC). `index.js`:
  `pagarPlano` (onCall; dono do pedido, pendente) e `webhookMercadoPago` (onRequest; confere a assinatura e SEMPRE consulta
  `/v1/payments/{id}` com o token). Segredos `MP_ACCESS_TOKEN`/`MP_WEBHOOK_SECRET` (Secret Manager). Site: `PAGAMENTO`
  {automatico:false, publicKey, regiao} em planos-base.js; `automatico:true` → `mostrarPix` vira abas Pix | Cartão
  (`chamarPagamento`, `carregarSdkMp` sdk.mercadopago.com/js/v2, `bricks().create("cardPayment")`, `ouvirPedido` onSnapshot
  → "Pagamento aprovado!"); se a função não responde, cai no Pix manual (`mostrarPixManual`). CSP do negocios.html libera
  *.mercadopago.com/*.mlstatic.com/*.mercadolibre/livre e a URL das funções. Painel: `nomeEquipe("mercadopago")`, "· Pix/cartão".
  Testes: `FUNCOES=1 ./emulador.sh` (sobe as Functions, `funcoes` → ../functions, escreve `.secret.local`/`.env.local`) +
  `node mp-falso.mjs` (Mercado Pago de mentira, porta 5099) → `t-pagamento.mjs` (24). Passo a passo dele:
  `_regras/PAGAMENTO-LEIA-ME.md` (Blaze, webhook no MP, Cloud Shell: secrets + deploy). Depois do deploy: virar `automatico: true`;
  na produção trocar `publicKey` pela APP_USR-.
- **Negociação depois do grátis (27/10/2026, PR #98, MUDA REGRAS — não publicadas; 15 partes, 586 testes):** Pix: passo 2
  explica que o banco mostra o nome do responsável (MEI). Formulário da condição especial/parceria: aviso "já pode ficar no ar
  de graça" (`.pl-neg-gratis`), "Quantos perfis no ar?" e "Por quanto tempo?" (`planos_negociacoes.perfisPedidos` 1–5,
  `mesesPedidos` 1–12; sem as regras vai sem eles), documentos de renda recolhidos no celular (4 + "mando depois" +
  "Ver outros documentos"), "Fulano, da equipe, está cuidando do seu pedido" (`responsavelNome`, só o 1º nome).
  Painel → Negociações: `seloResp`/`controlesResp` (só donos, `membros`), "Precisa de N perfis · Por N meses · Tem: ...".
  Aprovar: tempo em dias (7/15 dias, 1–12 meses ou "Até uma data", `seCampo` no `modal`), **perfis no ar** (`tipo: "multi"`
  no `modal`; todos = sem lista), **esconder o selo** e **responsável**. Grava `planos.{dias, tipos, semSelo}` e
  `planos_negociacoes.{dias, tipos, semSelo, responsavel, responsavelNome}` (sem as regras grava sem eles e avisa).
  `planos-base.js`: `perfisDoPlano`, `mostraSelo`, `NOMES_PERFIL`/`TIPOS_PERFIL`; `negocioPausado` também pausa perfil fora de
  `planos.tipos` (principal nunca pausa); vitrine/início escondem o selo com `semSelo`. Ativos: "Ajustar tempo, perfis e selo"
  (`ajustarPlano`, registro `plano_ajustar`, aviso se mudou prazo/perfis). Teste `t-negociacao.mjs`.
- **Baixa renda R$ 15 fixo + comprovante obrigatório + pagamento no chat (27/10/2026, PR depois do #98, MUDA REGRA — não
  publicada; 15 partes, 588 testes):** pedido dele: condição especial = valor fixo `BAIXA_RENDA` {plano "plus", preco 15}
  (planos.js; escolhido por mim o Plus — confirmar com ele). Formulário de baixa renda sem escolher plano/valor (`.pl-fixo`).
  "Mando o documento depois" SAIU: regra exige `comprovante` na baixa renda e tira "depois" do regex (`nomeDocRenda("depois")`
  = "Ia mandar depois (pedido antigo)"). Painel: "Baixa renda · Plus por R$ 15/mês", valor sugerido 15 × meses. Meus negócios:
  "Criar mesmo assim" virou "Criar pausado". Mensagens: ⋯ → "Configurações de pagamento" (`abrirConfigPagamento`: chave Pix
  em `usuarios.pix`, tipo da chave na hora, remover). Testes `t-config-pix.mjs`, `t-negociacao.mjs`, `t-planos.mjs`.
- **Baixa renda 50% + formulário refeito + selfie na verificação (27/10/2026, PR depois do #99, MUDA REGRAS — não
  publicadas; 15 partes, 594 testes):** decidido por ele: baixa renda = **50% em qualquer plano** (`BAIXA_RENDA {desconto: 0.5}`,
  `precoBaixaRenda(k)`: Plus 14,95 · Pro 19,95 · Premium 29,95), com tudo o que o plano oferece; perguntas de perfis/meses
  SAÍRAM do formulário (painel ainda escolhe tempo/perfis/selo ao aprovar). Formulário refeito "mais vivo": caminhos em
  cartões com degradê (`.pl-tipo` verde/roxo), passos numerados (`.pl-passo`), cartões dos planos na cor de cada um
  (`.pl-pn`, `--cor`, preço cheio riscado + -50%), botão no degradê do caminho; o "R$ 15 fixo" anterior foi trocado.
  **Selfie segurando o documento** na verificação (`verificacoes.selfie`, JPEG ≤450000, obrigatória; documento reduzido
  para ~470 KB e selfie ~360 KB para caber no limite de 1 MB do doc; `capture="user"`; dicas; apagada junto com o documento
  ao cancelar/aprovar/recusar). Painel mostra a selfie ao lado do documento. Ajuda e Termos citam a selfie. Testes
  `t-negociacao`, `t-planos`, `t-verif`.
- **Painel do anunciante e atalhos da negociação (27/10/2026, PR depois do #100, sem regra nova):** 6 lugares sempre 3 + 3
  (também no computador): cada um com ícone em degradê da cor da classe e pílula "+ Criar"/"No ar"/"Pausado" (laranja);
  criado = cartão aceso no degradê. Cartão do plano no celular: ícone + texto em cima e botão inteiro embaixo.
  "Não dá para pagar agora?": os 2 botões viraram os cartões coloridos `.pl-tipo.on.pl-atalho` com seta. Baixa renda ganhou
  "Por quanto tempo" (1/3/6/12 meses, sempre 50%, sem somar o desconto do período; `mesesPedidos`; painel sugere preço × meses
  e a duração). Aviso "Proibido vender" da Comunidade em amarelo (sumia no tema claro). **Estatísticas sem plano:**
  `negocios.html?insights=ID` abria antes de ler o plano (`garantirPlano()` agora); estatísticas do perfil (`insights.js`)
  mostram "Seus negócios" sem números e com PLUS (levam aos planos). Testes `t-estat-gratis.mjs`, `t-negociacao`.
- **Saúde e Comunidade no Início e no Explorar (27/10/2026, PR depois do #102, sem regra nova):** `comunidade-cartao.js`
  (sem deps: `CAT_COM`, `comunidadeNoAr` = disponível + não oculto + ≤60 dias, `lerComunidade` 40 por `atualizadoEm` com cache
  "inicio-comunidade" 10 min, `cartaoComunidade` `.cm-mini` com foto ou emoji na cor do tipo + selo De graça/rateio/Perdido/
  Encontrado, `filtrosComunidade`). Início: `#secSaude` (consulta própria `tipo == saude`, cache "inicio-saude", sem pausados,
  cidade escolhida primeiro) e `#secComunidade` (filtro por tipo, aviso amarelo "Proibido vender ou cobrar", "Ver tudo").
  Explorar: `#secComunidade` (cidade da pessoa primeiro) e aba "Comunidade" na busca (recentes + `buscarNoServidor`).
  Teste `t-comunidade-inicio.mjs`.
- **Cobrança da condição especial + varredura de falhas (28/10/2026, PR depois do #105, MUDA REGRAS — não publicadas;
  16 partes, 632 testes):** baixa renda: trocar o documento com arquivo anexado pergunta e TIRA o arquivo (`anexo.doc`
  guarda o tipo; enviar exige `anexo.doc === docEscolhido`). Aprovar negociação com valor > 0 = `planos_negociacoes.status
  "aguardando_pagamento"` SEM `planos/{uid}` (valor 0 continua ligando na hora); aviso "Pedido aprovado: pague R$ X";
  Meus negócios mostra "Condição aprovada · Pagar" e a gaveta abre nela (`negPagar`); "Pagar" cria `planos_pedidos` com
  `negociacaoId: uid` (regra `negociacaoPagavel`: plano/meses/valor iguais aos da negociação esperando o pagamento) e a
  tela do Pix usa o valor combinado (`valorDoPedido`, sem bônus). Painel: Esperando mostra "Condição especial aprovada",
  `ativarNegociada` (writeBatch pedido pago + planos com dias/tipos/semSelo a partir do pagamento + negociação "aprovado"
  com `pedidoId`/`pagoEm`), "Cancelar a cobrança"; receita não conta duas vezes (negociação com `pedidoId` sai);
  `valorErrado` alerta pedido normal com valor fora da tabela. Sem as regras novas o painel pergunta e libera na hora.
  Functions: `valorDoPedido`, `conferirPedido` aceita negociação (1–24 meses), `confirmarPagamento` confere a negociação
  ("negociacao-mudou") e liga o combinado. Também: `primeiraAssinatura` olha pedidos pagos e negociação aprovada (antes
  um plano encerrado voltava a prometer o bônus) e "Encerrar o plano" guarda `pedidoId/negociacaoId`; verificação: trocar
  o tipo de documento com fotos pergunta e tira documento + selfie; categoria Negócio não troca para CNPJ se já tem foto;
  cartão de pedido no chat: alerta `.pd-alerta` se total ≠ itens + entrega, e para o dono do negócio se preço/cupom ≠
  cardápio/promoção de agora (`conferirCardapio`); cartão de Pix "em nome do Help Floripa" (nome/descrição ou a chave CNPJ)
  não envia e mostra `.px-golpe`. Testes `t-cobranca.mjs`, `t-pagamento-neg.mjs` (usa o firebase-admin de functions/:
  `cd functions && npm install && cp ../planos-base.js .`), `t-pedido`, `t-pix-qr`, `t-verif`, `t-planos` atualizados.
  Ficou anotado (precisa de servidor/Blaze): "Responde rápido" vem de `perfis_publicos.atendimento.resposta`, que o dono
  grava (dá para forjar); pedidos do chat são montados no aparelho do cliente (o alerta ajuda, a correção de verdade é
  gravar o pedido por Cloud Function).
  **Painel das vitrines (topo com foto, classes, busca): o dono testou 2 versões novas e mandou voltar e ESQUECER (28/10).**
  Não propor de novo redesenho do topo das vitrines sem ele pedir.
  **Depois (pedido dele, 28/10): melhorias SÓ na página de Freelances** (`body.pg-freelances`; a index também usa
  data-classe servicos): arte `servicos-arte.svg` no lugar da foto (`.hero.hero-arte`; se não gostar, volta `obras.webp`),
  azul escuro vivo (#2563ff; `.vitrine[data-tipo=servicos] --vc #2f6bff`), topo mais compacto (lead em 2 linhas, classes
  baixas com ícone ao lado). Cartões `cartaoPro` (`.vt-fl`): borda e anel do avatar pela cor do plano (Plus #0ea5e9, Pro
  degradê violeta→azul, Premium dourado com brilho), etiquetas de atendimento, rodapé preço + seta. **Online agora:**
  `presenca.js` (ligado no firebase.js) grava `perfis_publicos.ultimoAcesso` a cada 4 min com a página à vista (respeita
  `ultimoAcesso: null` = escondeu); bolinha verde `.fl-online` quando < 10 min (`estaOnline`); donos lidos com cache de 5 min.
  **Mesmo PR #107, parte 2:** Plus = azul escuro vivo (#2563ff, degradê #3b82f6→#1d4ed8 nos selos/gaveta/negocios.css) e grátis =
  azul claro #00adee (anel e seta); `--c-servicos` do Início = #2563ff. Cartões estreitos (3 por linha) por container query
  (`.vt-fl` ≤190 px: sem etiquetas, avatar menor, preço sem corte). Freelances: bolinhas `bolhasProfissionais` (abas Online
  agora · Destaques · Novos · Perto de você; anel pela cor do plano, bolinha verde). `corDoPlano(fb, cartao, donoId)` em
  planos-base.js (classes `hf-pl-plus/pro/premium/gratis`, 1 leitura de `planos/{dono}` por dono, cache 10 min) nos cartões do
  Início (`.mini`, selo do plano foi para o canto de cima) e do Explorar (`.exp-neg`).
  **Topos das 6 classes no modelo de Freelances (pedido dele, 28/10):** `body.pg-compacta` (topo compacto, classes 3 por linha
  com ícone ao lado) em servicos/delivery/shopping/imoveis/saude/comunidade; `.hero.hero-arte` com a arte `{tipo}-arte.svg`
  (delivery, shopping, imoveis, saude, comunidade geradas por `scripts/arte/gerar-artes.py`; sombra por `--arte-sombra`).
  As fotos antigas (lanchonetes/shopping/imoveis.webp) continuam no Início/Explorar. Link Freelances agora #2563ff em todo lugar.
  **Cartão de visita dos Freelances (`.vt-cv`, `cartaoPro`, 28/10):** capa curta 16:7 (sem capa = degradê azul), UMA
  etiqueta na capa (destaque > urgência > cupom; só ícone em cartão estreito) e selo do plano no canto oposto, foto no centro
  com anel da cor do plano + bolinha de online, nome (2 linhas), área, nota, onde ("~3 km · Cidade" ou só a cidade), extras
  (responde rápido/modos) e rodapé "a partir de R$ X"/"Preço a combinar" + seta. Container queries ≤210 px e ≤140 px.
  **Mesmo modelo em todas as vitrines (28/10):** `cartaoVisita({...})` em vitrine.js monta o cartão base (`.vt-cv`; `tagCartao`,
  `linhaCv`, `ondeCv`); Saúde (`cartaoSaude`, classe `vt-saude`, linha do registro `.cv-reg`, rodapé Consulta/Convênios),
  Delivery (`tileDelivery`: Aberto/Fechado na capa, tempo de entrega, rodapé Entrega Grátis/R$), Imóveis (`cartaoImovelMini`,
  `cv-item`: foto 4:3, quartos/vagas/m², rodapé finalidade + preço) e produtos (`cartaoProduto`, `cv-prod` 1:1, preço riscado,
  loja). Comunidade (comunidade.js/css) ganhou o rodapé `.cm-rod` (tipo · há X + "De graça"/"Divisão R$"/"Ajude a devolver" + seta).
  Testes usam `.vt-cv`, `.cv-tag.promo` (antes `.vt-free`, `.vt-del`, `.vt-promo-tag`).
  **Local único, filtros e destaques (28/10, pedido dele):** o botão de local das vitrines (`#vtLocalBtn`) abre a MESMA folha
  do Início (`escolherLocal` de local-escolhido.js, `.hm-local-pop`); "Onde procurar" (e o bairro nele) saiu — bairro virou
  opção nos Filtros dos Imóveis. `atualizarPeloGps` (início e vitrines): sem escolha manual (`hf-local-manual`), lê o GPS
  (pede a permissão 1× por aparelho, `hf-gps-perguntado`) e grava a cidade em `hf-busca-local`; `aoMudarLocal` (evento
  storage) refaz as outras páginas abertas. Gaveta de Filtros nova (`.vf`, `abrirFiltros`): Onde você está (Mudar), Distância,
  Ordenar por (`ordemDaPagina`), opções em grupos (`GRUPOS_FILTRO`) com contagem, preço (`PRECOS_FILTRO`: Freelances, Saúde,
  Imóveis), quartos e bairro (Imóveis); `filtrosX.bairro`, `FILTROS_VAZIO()`. Bolinhas com abas (`bolhasProfissionais`) também
  em Delivery, Saúde, Shopping (no lugar de "Lojas") e Imóveis (anunciantes, `anunciantesDe`); carrossel de destaques
  (`secaoDestaques`) em Delivery e Saúde e "Destaques das lojas" no Shopping. Testes: `.vf-chip`, `.vf-aplicar`, `.hm-local-*`.
  **Ajustes pedidos por ele (28/10, PR depois do #109):** os cartões de Saúde, Delivery, Imóveis, Shopping e Comunidade
  VOLTARAM ao modelo de cada página (não mexer na organização dos cartões sem ele pedir); só Freelances ficou com o cartão de
  visita (`.vt-cv`). **Cor do plano só no selo** (PLUS/PRO/PREMIUM): bordas, anéis da foto, bolinhas e seta na cor da página
  (`--vc`); os estilos `hf-pl-*` de borda saíram do planos-base.js, inicio.css e rede.css. **Freelances voltou ao azul da
  Help Floripa #00adee** (vitrine, topo `servicos-arte.svg` recolorida, `--c-servicos` do Início, `.classe-link.servicos`).
  **Local dentro dos Filtros** (`.vf-local`, sem abrir outra janela): onde você está, Usar minha localização (preenche
  Estado/Cidade), Minha cidade, Todo o Brasil e os campos Estado/Cidade; cada mudança salva na hora (`salvarLocal` +
  `marcarManual`) e vale no botão do topo, no início e nas outras vitrines. A folha do botão do topo (`escolherLocal`) abre
  na cor da página (`cores` → `--accent`; `coresDaPagina()` em vitrine.js).
  **Organização das vitrines (28/10, PR depois do #110, pedido dele com prints do Spotify "adaptado à Help Floripa"):**
  bordas/anéis na COR DO PLANO de volta (vt-cv pl-*, hf-pl-*, bolinhas, Início/Explorar como antes do #110; grátis = cor da
  página). **O lugar escolhido NÃO conta como filtro** (`filtrando` sem `filtroLocal.uf`): antes, com a localização lida
  sozinha, as vitrines escondiam destaques e fileiras por categoria. Fileiras no estilo dos apps de música: `carrossel(titulo,
  itens, classe, {sub, mais, foto, pre})` (título 20 px, frase, "›" `.vt-car-mais`, cabeçalho "Parecido com" + foto; setas só
  no computador). `fileirasDaPagina` (Vistos por você — `lembrarVisto`/`hf-vistos-{tipo}` gravado em abrirDetalhe/abrirAnuncio
  ("anuncios") —, Parecido com o último visto, Em promoção, Perto de você (› ordena por "Mais perto", `mudarOrdemPagina`),
  Chegaram agora) em Freelances, Saúde, Delivery e Imóveis; Shopping: Em promoção (preço riscado) e Perto de você.
  Categorias: cada uma uma fileira com "N profissionais/imóveis..." e "›" (abre o filtro). Distância do cartão de imóvel acima
  do preço (`.vt-imo .vt-dist` bottom 34px).
  **Leitura em lote (28/10, PR depois do #111):** `docsPorIds(fbx, colecao, ids, validade)` em leituras.js (de 30 em 30 com
  `documentId in`, guarda no aparelho com a validade e anota os que não existem `{nada:1}`; falhou = um por um). Usado em
  `carregarDonos` (planos + perfis_publicos; `guardarPlano` enche o cache do lerPlano) e em `lerResumos` (notas). Saúde com 50
  perfis: 11,2 s → 1,5 s no emulador, ~150 leituras → 6. **Comunidade organizada (mesmo PR):** botão do lugar `#cmLocalBtn` (o MESMO do início/vitrines,
  `escolherLocal` em rosa, `aoMudarLocal`, `atualizarPeloGps`); carrega por `lerPorLocal` (cidade → estado → Brasil, 60 por
  nível, mínimo 30, cache 10 min, chave "cm") + "Ver mais anúncios" (`verMais`: próximos 60 do Brasil com `startAfter`);
  o lugar escolhido vem primeiro (`doLugar`). Sem filtro/busca: fileiras `.cm-fila` (Perto de você — › ordena por perto —,
  Chegaram agora (7 dias) e uma por tipo com a cor dele e "›" que liga o filtro); com filtro: a grade `.cm-grade` de antes.
  Cartões da Comunidade NÃO mudaram.
- **Verificação nacional das 10 páginas (28/10/2026, mesmo PR #112, sem regra nova; 1 índice novo):** medido com
  `t-leituras.mjs` (carga agora tem 300 da Comunidade e 300 reclamações; `SO="Saúde,..."` mede só algumas). Vitrines 52–55
  leituras (2ª visita 4), Início 118, Comunidade 64, Diário 320, Explorar 444. **Reclamações** refeita: 100 mais recentes do
  Brasil (`nota in [1,2]` + `criadoEm` desc, índice `avaliacoes` tipo+nota+criadoEm; sem ele lê como antes) com "Carregar
  mais" no servidor (`startAfter`), as suas e as da pessoa do painel por consulta própria (`daPessoa`: alvoId/autorId), total
  do Brasil por contagem (`hf-recl-total` 10 min), "Onde" (Todo o Brasil · UF · cidade do lugar escolhido, pelo negócio) e
  negócios/perfis/respostas em lote (`docsPorIds`). 565 → 364 leituras (2ª visita 65 → 4). **Bug corrigido no `docsPorIds`:**
  guardava o objeto das marcas do começo e outra gravação no meio trocava o objeto (as marcas sumiam, a 2ª visita relia
  tudo). Teste `t-reclamacoes-nacional.mjs`. `saida/fotos-previa.json` (t-comunidade-inicio) pode ser gerado com fotos lisas.
- **Visibilidade justa — Parte 1: vitrines (28/10/2026, mesmo PR #112, sem regra nova):** decidido por ele: 1 espaço pago a
  cada 5, bônus do plano Plus +10% · Pro +20% · Premium +30% na lista orgânica, e os topos de categoria seguem a mesma regra.
  `relevancia.js` (sem deps): `relevancia(d)` = média ajustada (3,8 com peso 3) × responde rápido/devagar × completude ×
  atualizado × novidade (até 14 dias, +25%) × perto (km ou mesma cidade) × verificado × `fator` × `BONUS_PLANO` ÷ exposição
  (`hf-expo` no aparelho, meia-vida 3 dias; a vez da janela atual NÃO conta, senão a recarga mudaria a ordem) × giro fixo
  (`sorteioFixo(uid:janela de 3 h:id)`). `ordenarJusto(itens, dados, {dono, semente, marcar})`: posições 1, 6, 11... = melhor
  pagante ainda não usado; resto pela nota; mesmo dono não seguido; `marcar` = quantos do começo contam como vistos no topo.
  vitrine.js: `dadosRel`/`completoDe`/`justo`/`justoProd`/`pesoJusto`, ordem padrão "Relevância" (3º item da ordem =
  `ordenarPor`) + "Mais bem avaliados"; Imóveis padrão `relevancia`. Vale na lista, em cada fileira de categoria
  (`mostrarItens` `reordenar`), destaques (`secaoDestaques` sem sorteio, `secaoDestaquesServ`/`girar` com `pesoJusto`, imóveis),
  bolinhas (Online/Destaques), lojas em destaque, promoções, "Parecido com", Atendem online. Delivery fechado ×0,75.
  **Promessas dos planos trocadas (decidido por ele, opção B; ainda sem assinantes, só bots de teste):** espaços pagos na ordem
  Premium → Pro → Plus (`ordenarJusto` ordena `pagos` por nível; o 1º cartão de cada lista/fileira é de um Premium). Plus =
  "espaços de destaque (1 a cada 5) e +10%", Pro = "à frente do Plus nos destaques, +20% e mais perto no Perto de você",
  Premium = "1º lugar de cada vitrine e categoria (revezando entre os Premium), +30%". Textos em planos-base.js (PLANOS,
  DESTAQUES_PLANO, BENEFICIOS com linha "Bônus na ordem das vitrines" +10/20/30%), profissionais.html, ajuda.html e Termos
  seção 6 ("Ordem das vitrines"; nenhum plano garante vendas ou posição fixa além do descrito).
  Também: Profissionais (cartão "Destaque na vitrine", listas dos 3 planos e FAQ "Como apareço primeiro?"), nota "Como
  funciona a ordem das vitrines" embaixo da tabela da gaveta (planos.js) e comentários do Perto de você (inicio.js).
  Teste `t-relevancia.mjs`.
  **Parte 2 – Início e Explorar (PR #113, mesclado; o #112 tinha sido mesclado sem os 2 commits dos textos dos planos, que
  foram no #113):** `relevancia.js` `dadosNegocio(n, {nota, nivel, km, mesmaCidade, fator})`; `planos-base.js`
  `planosDosDonos(fb, ids, docsPorIds)` (lote, 10 min, enche o cache do lerPlano). Início: `revezar(..., {ordem, nivel})`
  começa na ordem justa e, no revezamento, os lugares 1, 6, 11 só trocam entre pagantes (o 1º, entre os do maior plano);
  Mais bem avaliados, Chegaram agora (`fatorNovo`) e Imóveis (`fatorIm`) com `justoLocal` (cidade escolhida primeiro); Saúde
  do início com `ordenarJusto`; Perto de você: Plus ×0,9 (era 0,85), Pro ×0,6, Premium ×0,5 sobre km+0,5. Explorar:
  "Negócios em…/em destaque" com `ordenarJusto` (Perto = distância × bônus) e busca de negócios com `ordenarJusto` + quanto o
  nome bate (`fator`). Teste `t-relevancia-inicio.mjs`.
- **Anel do flash por classe, sem o retângulo do toque e puxar no Início/vitrines (04/11/2026, PR depois do #163, sem regra
  nova):** prints dele. `flash-negocio.js`: anel na cor da classe (`COR_TIPO`, `--fn-cor` no avatar; visto continua cinza).
  Toque: `-webkit-tap-highlight-color: transparent` em `html` (sem-menu-imagem.js + categoria/rede/info/acesso/mensagens.css).
  **Puxar para atualizar** também no Início (inicio.js: `buscarDeNovo`, tira `hf-totais-inicio`, `localSecoesP = null`, chama
  `carregar` de novo; o botão do Perto de você liga uma vez só, `bt._ligado`) e nas vitrines (vitrine.js `atualizarVitrine`:
  zera listas/donos/planos/notas, `esquecerFlashesNegocio`, `carregarLote(true)`; o que está na tela fica até a lista nova
  chegar). Esqueletos no formato do cartão (capa, foto, linhas: `.mini.esqueleto i.sk-*` e `.vt-esqueleto i.sk-*`, 6 na
  vitrine). Teste `t-anel-puxar-inicio.mjs` (dedo fora do campo de busca: dentro de campo o puxar não liga).
  `t-puxar-atualizar` às vezes falha no "Perfil: ainda não está na tela" (tempo; passa rodando de novo, igual no main).
- **Puxar esperto + vitrine preparada ao tocar (04/11/2026, PR depois do #164, sem regra nova):** pedido dele (itens 2 e 3
  da resposta "é inteligente?"). Vitrine (`atualizarVitrine`): só `tipo == X && atualizadoEm > o mais recente da tela`
  (`novidades`, limite 48; comparar pelo Timestamp com nanossegundos — em milissegundos o último voltava sempre), o que mudou
  troca no lugar (sai de `todos` e entra pelo `incorporar`), esquece a 1ª página guardada (`esquecer("q:vitrine-...")`).
  Início (`temNovidade`): 1 consulta `limit(1)` por lista (negócios, imóveis, comunidade) depois de `marcos.neg/im/com`; sem
  novidade não faz nada, com novidade recarrega tudo como antes. Medido (proxy-contador): sem novidade 0–1 leitura (antes
  ~50 na vitrine e ~120 no Início); 1 novidade na vitrine = 2. **Preparar:** `prepararAoTocar(escolher)` e `escolherVitrine` em
  deslizar-flash.js (Início e vitrines): dedo parado 70 ms num link de vitrine (mouse: 120 ms) → `preparar(href, modo)`
  (speculation rules; até 6 por página); vitrine sozinha = prerender, com ?negocio/?anuncio/?item/?novo = só prefetch do HTML
  (prerender abriria o perfil e contaria visita nas estatísticas). Rolar em cima não prepara. Só Chrome/Android (Safari
  ignora). No teste o prerender em si não roda (roteamento do Playwright); confere só as regras inseridas.
  Teste `t-puxar-esperto.mjs` (FS_PORTA=8086 + proxy-contador).
- **Automotivo (10/11/2026, PR depois do #187, MUDA REGRAS — não publicadas; 17 partes, 827 testes):** decidido por ele:
  o 6º cartão das classes vira **Automotivo** (no lugar da Comunidade, que continua na barra de baixo, no menu e na seção do
  Início). Tipo novo `automotivo` em `negocios` (cor #f5b301 "amarelo de sinalização", `automotivo.html`,
  `vitrine.js?tipo=automotivo`, arte `automotivo-arte.svg` gerada por `scripts/arte/gerar-artes.py`, ilustração
  `automotivo.svg`, ícone `i-automotivo` = carro). Funciona como os Freelances (`comOrcamento(t)` em vitrine.js: serviços com
  preço/unidade, "a partir de", pedido de orçamento com o veículo no texto, cartão de visita `cartaoPro`), mas com UMA
  categoria (`CATEGORIAS_AUTO`/`AREAS_AUTO` com palavras de busca `PALAVRAS_AUTO`: mecânica, elétrica, funilaria, pneus,
  lava-jato, guincho, peças, ar-condicionado, vidros/chaves, som, motos, compra e venda, aluguel, despachante, autoescola,
  Outra (escrever)), `MODOS_AUTO` (local/domicilio/leva = "Busca e leva o carro") e `DIFERENCIAIS_AUTO` (emergência,
  orçamento grátis, garantia, nota fiscal, parcela no cartão, hora marcada). Vitrine: bolinhas, destaques, fileiras,
  "Socorro e emergência", filtros/preço próprios. Regras: `automotivo` em todas as listas de tipo (negocios, principal,
  banimento, contexto da conversa, vínculos, avaliações, reclamações, link e "Publicar em" do Flash) e `planos.tipos` até 6.
  Sem as regras publicadas, criar o perfil avisa que falta publicar. Classes das 6 vitrines, Explorar (atalhos), menu,
  Início (cartão, "Anunciar", busca, populares, contagem), Meus negócios (7 lugares: Comunidade na linha de baixo inteira),
  link curto `/@nick/automotivo`, painel, sino, estatísticas e Mensagens conhecem o tipo. Teste `t-automotivo.mjs` (14).
- **Planos e moderação pelo servidor (09/12/2026, mesmo PR #269, MUDA REGRAS — não publicadas; 11 partes, 1263 testes;
  texto 138.265 → 129.686):** pedido dele ("tirar das regras e pôr em funções", começar por planos e moderação). Função
  **`planos`** (functions/planos.js): pessoa `pedido` (plano+meses com preço da tabela, ou `{negociacao:true}` com o valor
  combinado; pedido igual pendente é reaproveitado, máx. 5 pendentes), `cancelarPedido`, `negociacao` (baixa renda: preço
  `precoBaixaRenda` do servidor, comprovante data: ou Storage na pasta `negociacoes/<uid>/`), `cancelarNegociacao`; donos:
  `ativar` (usa `ligarPlanoTx` de pagamentos.js, a MESMA conta do Mercado Pago: bônus da 1ª assinatura, crédito da troca,
  negociação), `recusarPedido`, `encerrar`, `ajustar`, `negConversa`, `aprovarNeg` (dias ou ate; valor > 0 = espera o
  pagamento), `recusarNeg` (também cancela a cobrança), `responsavel`. `BAIXA_RENDA`/`precoBaixaRenda` foram para
  planos-base.js (planos.js reexporta). Função **`moderacao`** (functions/moderacao.js; dono ou moderação; ninguém age em si
  mesmo; moderação não age em alguém da equipe): `sancao` (histórico, guarda negócios/anúncios/Diário com motivo sancao,
  `perfis_publicos.desativadaAte`, aviso grave), `tirarSancao`, `selo` (moderação só com `verificacoes.status ==
  aprovada`; dono também `direto` com detalhe ≥ 10; < 18 anos recusado), `esconder`/`mostrar` (mesma lógica do guardar.js:
  guardado + esqueleto), `banirPrograma`, `maFe`, `denuncia` (o campo vai como **`acaoTomada`**: `acao` é o nome da ação da
  função e sobrescrevia), `responsavelDenuncia`, `reporte`. O servidor grava admin_log (porNome = admins.nome) e o aviso.
  Site: `chamarFuncao` (funcoes.js); painel `fnPlanos`/`fnMod` marcam `e.hf` e os botões mostram a mensagem do servidor;
  `controlesResp(..., { gravar })` grava o responsável pelo servidor. Regras: planos_pedidos/planos/planos_negociacoes/
  sancoes/programa_banidos `write: false`; denúncias e reportes sem update; usuarios sem o update do selo (`seloLiberado`
  saiu); guardados só a própria pessoa (motivo conta e devolver sanção vencida). Testes `t-planos-servidor.mjs` (43),
  `t-moderacao-servidor.mjs` (31), t-guardados chama a função; `nav.mjs` sempre põe `__hfFuncoesEmulador = 5001`.
  Publicar: funções ANTES de mesclar (passo a passo em `_regras/LEIA-ME.md`). Se o emulador disser "Function not found"
  nas regras: `node trocar-regras.mjs main`. `t-guardados` "Publicar agora" falha (agendadas no perfil, sem relação).
- **Avaliações e reclamações pelo servidor (09/12/2026, mesmo PR #269, MUDA REGRAS — não publicadas; 10 partes, 1260
  testes; texto 125.828 → 117.739):** função `avaliacoes` (functions/avaliacoes.js; pedido dele: "um de cada vez, bem
  feito"): `avaliar` {tipo negocio|cliente, negocioId, alvoId, nota, comentario, pedidoId?} (confere e-mail, sanção, conta
  com 3 dias — cadastro sem data começa a contar —, conversas.falaram dos dois, bloqueio, dono, avaliação antiga p_, pedido
  real entre os dois; nome/foto do perfil público; avaliação + notas/{chave} numa transação; já existe = edição sem contar de
  novo), `responderReclamacao`/`resolverReclamacao` (reclamacoes/{id da avaliação}, nota ≤ 2), `queixa` (abre ou reabre, cota
  3 em 30 dias em cotas/{uid}), `responderQueixa`, `resolverQueixa`. Erros vêm com o motivo em português (a janela mostra).
  Site: `avaliar` (avaliacoes.js; `gravarComMotivo` saiu), queixas.js `gravar`/`responderQueixa`/`resolverQueixa`,
  reclamacoes.js respostas. Regras: avaliacoes, notas, reclamacoes, queixas e cotas `write: false` (contaAntiga, falou e
  donoDoNegocio saíram das regras). Avaliação entre pessoas ligadas no Social agora funciona (antes a regra recusava).
  Testes `t-avaliacoes-servidor.mjs` (35), `t-queixa-tela.mjs` (7: vitrine → reclamar, responder e resolver pela página
  Reclamações; um navegador por pessoa, a página guarda a lista no aparelho), `t-aval` ok.
- **Negócios e anúncios pelo servidor (10/12/2026, sugestão 5, mesmo PR #269, MUDA REGRAS — não publicadas; 8 partes, 1196
  testes; texto 103.714 → 97.152):** função `negocios` (functions/negocios.js): `salvar` {tipo, dados} (id = uid_tipo; criar
  exige `usuarios.verificado` e sem `programa_banidos/{uid}_{tipo}` vigente; todos os campos com conferência própria em
  `CAMPOS_NEG`: tamanhos, números, fotos só do site (a que já estava passa; nova = data:image ou `negocios%2F<uid>_` do
  Storage), local UF+IBGE, CEP, horário 7 dias, promoção ≤60 dias com `ate` em ms (cupom vira maiúsculas, nunca em Saúde),
  Instagram/site/CNPJ com dígitos, `saude` (14 profissões), itens ≤12 com os campos de cada tipo — campo de outro tipo fica de
  fora —, veículo à venda só com `ref` de 16 hex, busca `^[a-z0-9]{1,15}$` ≤100, principal; dono, tipo, datas, ocultoAte,
  ocultoPelaEquipe e guardado NÃO vêm do site; perfil guardado não se edita; documento ≤ ~980 KB), `parcial` {tipo, campos}
  (itens da vitrine "Vendi 1", busca, extras guardados em `usuarios.negociosExtras`), `principal` {tipo} (todos os perfis),
  `anuncio` {id?, dados} e `anuncioParcial` {id, campos} (números do imóvel, finalidade/categoria das listas, Outro exige o tipo
  escrito, fotos `anuncios%2F<uid>_`). Site: `acaoNegocios` em funcoes.js; negocios.js e vitrine.js sem gravação direta (os
  jeitos antigos "sem as regras" saíram: `gravarComLocal`/NOVOS e o `pendente`). Regras de negocios/anuncios: get/list, delete do
  dono, esconder/devolver (guardar.js) e moderação; `contaVerificada`/`enderecoOk` e os validadores saíram. Teste
  `t-negocios-servidor.mjs` (70); `t-negocio-sem-regras.mjs` apagado (testava o jeito antigo). Testes de tela ok (t-negocios,
  t-gratis-plus, t-saude-comunidade, t-automotivo, t-outra-cat, t-areas-cupom, t-veiculos-presentes, t-insights-neg);
  `t-pausado` (conta 6 cartões, são 7 com o Automotivo) e `t-perto` (Explorar sem Perto) já falhavam antes.
  `vitrine.js?tipo=X&v=80` à mão.
- **Pedido do chat pelo servidor (13/12/2026, PR depois do #273, MUDA REGRAS — não publicadas; 8 partes, 1223 testes):**
  item 2 da `REGRAS-PENDENTES.md`. Função **`pedidos`** (functions/pedidos.js, ação `criar`): o aparelho manda
  `{negocioId, linhas: [{i, qtd, tam?, cor?}] ≤30, modo, endereco, pagamento, troco, obs, cupom}` (só delivery/lojinha no ar,
  item no cardápio e à venda, estoque somando as variações, tamanho/cor da lista, endereço na entrega, pedido mínimo, cupom só
  com plano e o código certo, sem bloqueio, não o próprio negócio, 60 por dia em `servidor_limites.ped`) ou `{presenteId,
  endereco}` (presente de produto ACEITO, só quem recebeu; itens do presente). Monta o cartão igual ao antigo
  `cartaoDePedido` (apagado do vitrine.js) com `pedidoChat` = id e grava `pedidos_chat/{id}` {clienteId, donoId, negocioId,
  conversaId, cartao, presenteId, criadoEm} (coleção NOVA: `pedidos` já é dos atendimentos das avaliações). Regras:
  `pedidoChatOk` no `mensagemOk` = cartão com `pedido` só se igual ao de `pedidos_chat/{cartao.pedidoChat}`, da própria
  pessoa e da conversa; `pedidos_chat` get de quem pediu/do negócio, write false. Site: vitrine.js "Enviar pedido" e
  presentes.js `pedirNaLoja` chamam a função. Limpeza de conta apaga `pedidos_chat`. Testes `t-pedidos-servidor.mjs` (24),
  `t-pedido`, `t-presentes-vivo`, `t-areas-cupom`, `t-previa`. Publicar `functions:pedidos` ANTES de mesclar.
- **Salvar sem internet, vitrines e Reclamações (22/12/2026, PR depois do #356, sem regra nem função nova; só site):** gravação direta no banco sem internet nunca responde: o botão
  ficava em "Salvando..." para sempre e quem fechava e repetia mandava duas vezes. `gravar-rede.js` `gravarNaRede(() => fb.setDoc(...), toast)`: sem internet nem começa (erro com
  `.semRede` e a mensagem pronta; o formulário continua como estava); lenta = avisa aos 8 s. **Usar em toda gravação direta nova que prende um botão.** Ligado em pet, pet perdido/achado,
  Rede de Help, denúncia, endereço, Comunidade, comentário, caixa de perguntas, editar/publicar texto, rascunho, responder flash, destaques, memória, pedido do Social e Meu diário.
  **Reclamações** diziam "Fulano não tem reclamações"/"Ótimo sinal" sem conexão (é o que se consulta antes de contratar): agora "Não deu para carregar" (`incertas`). Vitrines idem
  (`semServidor`, carrega sozinha quando a internet volta). Teste `t-sem-rede.mjs` partes vitrine e gravar.
- **Área 2: Início e as 6 vitrines refeitos no estilo do app (25/12/2026, pedido dele com referência nas grandes plataformas; PR depois do #390, sem regra nem função nova; APK novo só pela abertura):** isto SUBSTITUI o "não
  mexer no topo das vitrines" de 28/10. `vitrines-app.css` entra por último nas 7 páginas (`body.vt-app`): busca no topo, classes em abas, lugar e filtros numa linha, categorias em ícones redondos (`.chip`), linhas `.lin` no fim ("Como funciona" recolhido)
  e barra de baixo `#barraRede.barra-inicio` (Início · Diário · Anunciar · Mensagens · Perfil, HTML fixo na página; leva direto para a rede.html). **Ele mandou voltar no Início: cartões das classes COM FOTO e, no computador, o painel com
  o texto ao lado da foto: não tirar.** O lugar fica na linha da saudação ("Boa noite, Ana · Todo o Brasil"), não em cima da foto. CNPJ na última linha do rodapé, pequeno: precisa ficar (Decreto 7.962/2013, art. 2º; pede também o ENDEREÇO, que não mostramos: advogado).
  Corrigido: "Perto de você" ia até 2.600 km (agora 100; distância no cartão só até 300), nota 4,8 de exemplo tirada, "Mais bem avaliados" só com nota de verdade, "Nada encontrado com esse filtro" sem filtro no Shopping.
  **Página lenta para abrir (tela preta, "Carregando o perfil"): `conta-na-hora.js`.** Toda página e cada aba da rede esperava o Google responder se a conta existe (accounts:lookup) e, no celular, baixar a parte de login com Google; agora abre com a conta do aparelho e confere 2,5 s depois
  (conta bloqueada sai). Com o servidor 4 s atrasado, Perfil 4,9 → 0,95 s. **Não voltar ao `getAuth`.** Abertura do app já entrado: `Abertura` parada (ponte + nome) até a página estar à vista (`esperarPagina`), e `Abertura.prepararSistema` põe a ponte na
  abertura do Android 12+. Teste `t-area2.mjs`.
  **Vídeo dele de 27/12/2026 (PR depois do #409; sem regra nem função nova; APK novo só pela câmera):** (1) Escrever nas Notas mostrava a lista do Mensagens por trás: no vidro só o quadro da janela se desenha (`.fora-vidro`). Valia para toda página aberta por cima da aba.
  (2) De uma vitrine para outra a nova carrega por trás e só então aparece (`trocarPagina` em rede-app.js); um voltar sai da vitrine de vez. (3) As vitrines abrem com a última lista guardada no aparelho (`copia-lista.js`, até 3 dias, some ao sair da conta) e a do servidor entra por trás; igual = nada é redesenhado.
  (4) **Tirar a tela do app da frente só depois de a página estar desenhada (`doisQuadros`)**: gesto do Flash e fechar página de cima. (5) X no editor com a foto sem nada feito: a câmera abre por cima, sem passar pelo Diário. (6) Explorar: esqueleto no lugar da rodinha (a tela do app não desenha círculo com uma borda só),
  as 5 abas cabem em 360 px, Em alta e Enquetes prontas antes do toque. (7) Câmera nasce com os botões no lugar (`recuosAgora`). Teste `t-video-app.mjs` (notas | vitrine | copia | gesto | abas).
- **Área 3 pronta: Meus negócios e planos, também no app (27/12/2026, PR depois do #416; sem regra, função nem app novo):** `negocios.html` = topo de app e linhas `cfgv`: uma por negócio (foto, "No ar · Freelances"), Criar outro perfil (menu com os
  tipos que faltam; sem nenhum, os 6 à vista), Plano (`#planoBox`), Estatísticas, Pedidos, Reclamações, Comunidade, Guia. Tocar no negócio abre a página dele (`#ngPag`, 1 passo no histórico, `state.ngPag`): Editar (diz o que falta), itens, Promoção, Estatísticas, Avaliações, Reclamações, Ver como o cliente vê, Link e QR;
  pausado ou fora do ar = uma frase e um botão. Formulário em assuntos que abrem (`.ng-sec`, valor à direita, `pintarVals`); editar começa tudo fechado, novo abre no obrigatório, e o erro ao salvar abre o assunto certo (`irSec`, `erroSec`). **Campo novo = pôr num assunto e no `pintarVals`.** Planos: linhas com bolinha (`opcao`),
  a escolhida mostra o que libera, tabela dentro de "Comparar os planos", pagamento sempre à vista embaixo (`.pl-pe`), "Não dá para pagar agora?" em duas linhas. Estatísticas sem caixas; dicas e "Como contamos" abrem. **Cor em duas partes, a pedido dele (27/12/2026: "desse jeito tá feio, pode ter uma corzinha"; PR depois do #417): os tipos para criar (`cartaoTipo`, um cartão na cor de cada classe) e o cartão do plano (`cartaoPlano`, na cor do plano, com a barra do tempo). NÃO voltar para linhas cinzas.** O resto segue neutro. Fotos: `_ver-cor.mjs [claro]`. Saíram, NÃO voltar: painel dos 7 lugares, topo em degradê, dicas
  soltas. Preços, limites e regras dos planos não mudaram. Tela "negocios" no app (telas-nativas.js, e a lista de páginas do `S.telaAppDe` em rede-app.js: **página nova de cima = pôr nos três: QUADROS, DO_APP e telaAppDe**). Formulário e planos abrem na página, por cima. Testes: `t-negocios.mjs` (pagina | app [claro] [360]); nos outros o
  formulário já vem aberto (`window.__hfSecoesAbertas`, nav.mjs; `{ secoes: true }` = como a pessoa vê) e `abrirNegocio(p, tipo, "#ngEditar")`. Toque do app numa lista que acabou de ser refeita se perdia: agora desenha de novo e acha pelo começo do nome (tela-nativa.js).
- **Início com busca única, capas por profissão, menu enxuto e barra de 6 ícones (28/12/2026, pedidos do dono; PR depois do #427; sem regra, função nem app novo):** (1) **Busca:** um campo só ("O que você procura?"), sem escolher a área; tela por cima (`busca-inicio.js`,
  `#buscaInicio.exp-busca`) que junta o que o Início já leu com uma consulta pequena por área (12 cada, `busca` array-contains), separa por tipo com "Ver todos" e diz "Não deu para procurar" quando falta resposta (nunca "não existe"). Voltando de um perfil ela reabre como estava. `index.html?q=` abre a busca (a 404 usa).
  O seletor antigo saiu (`escolha.js` ficou sem uso: o dono pode apagar). (2) **Capa de quem não tem foto = cor da área + ícone da profissão** (`capa-tipo.js` `porCapa`/`capaDaArea`; Início, vitrines, Explorar, Perfil e busca). NÃO voltar a emprestar foto (o aperto de mãos repetido). Categoria nova = pôr em `ICONE`. (3) "Perto de..."
  vem antes do banner. (4) **Menu lateral: 20 linhas** sem texto embaixo nem cor (`SECOES_MENU`); o que está na barra de baixo ou dentro de outra página não entra. NÃO voltar a encher. (5) **Barra da rede com 6 ícones** (Início · Diário · Explorar · Comunidade · Mensagens · Perfil): APROVADA por ele (28/12), a MESMA no Início e nas vitrines; o Início
  abre por cima, não é aba (`irInicio` em rede-app.js). Saíram o "+" de Anunciar (fica no menu › Anunciar no Help Floripa e no fim do Início e das vitrines) e a casinha do topo do Diário e do Perfil: NÃO voltar. Mudou um ícone = mudar em barra-rede.js, mensagens.html, rede.html e nas 7 páginas (HTML fixo). (6) **Marca do topo = ponte + HELP FLORIPA, sem a frase** (`.mk-ponte` em categoria.css), igual ao login: pedido dele com print; substitui a nota de 17/11. (7) Reclamações refeita em linhas e as 11 institucionais no
  estilo da casa (fim do info.css, `html.limpo`; "Nesta página" abre no toque). Testes `t-inicio-novo.mjs` (busca | pagina | rede), `t-menu-nacional.mjs`. `t-explorar` (4) e `t-perfil-organizado` (1) já falhavam antes.
- **Reclamações de volta ao amarelo, com cartões e perfil completo (01/01/2027, prints dele: "tá feia, o modelo de antes tá mais bonita"; PR depois do #434; sem regra, função nem app novo):** SUBSTITUI a versão em linhas cinzas de 28/12: **NÃO voltar a ela.** Estilo próprio em `reclamacoes.css` (amarelo = a página; risco e bolinha na cor da área; situação em verde/azul/âmbar/vermelho), o que
  era dela saiu do info.css. Lista: capa, seu painel, números, 4 abas com o número em cima (cabem em 360 px) e um cartão por reclamação com o trecho da resposta. **Perfil da pessoa** (`?pessoa=`): foto, selo, desde quando, Recebidas | Enviadas, anel com % respondidas, tempo de resposta (o do meio), do que reclamam e os negócios com a nota (tocar mostra só as dele; `?negocio=` abre assim). A frase ("Responde todas",
  "Responde algumas"...) sai só dos números (`situacaoDe`): nunca inventar nota de reputação. Conta apagada = "Ex-usuário". **Lugar e área ficam numa gaveta, no botão ao lado da busca (print dele riscando as duas fileiras, 01/01/2027: "compactada, que não pegue muito espaço"): NÃO voltar as fileiras.** Corrigidos: o voltar do celular fecha a reclamação aberta (`.rec-modal` no voltar.js) e "aguardando" não conta mais a resolvida sem resposta. Dados e fotos: `dados-reclamacoes.mjs`, `_ver-reclamacoes.mjs`; teste `t-reclamacoes-perfil.mjs [claro] [360]`.
- **Reclamações rápida, desenhada pelo app e com cartões novos (01/01/2027, 2 prints dele: "demorando demais", "essa página tá nativa?", "os cards tão muito amadores"; PR depois do #436; sem regra, função nem app novo):** não era nativa; agora é tela do app ("reclamacoes" e "reclOutra", a de uma pessoa). Demora: lia 100 + 100 e só desenhava no fim, e
  **cada nota antiga guarda a foto de quem deu dentro dela (`autorFoto`, até 200 KB)**: nunca ler `avaliacoes` em lista grande. Agora 10 primeiras, depois de 30 em 30; abre com a última lista guardada (`copia-lista.js`, chave "reclamacoes"); leitura presa = `insistir`. 1ª visita com 90 notas pesadas no 4G simulado: 30 s → 5,5 s; 2ª: 0,3 s. Cartão: quem recebeu (foto com o selo da área), situação em texto com bolinha,
  motivo em destaque, relato, quem reclamou e a resposta com um risco do lado. NÃO voltar: faixa colorida no alto, etiquetas em pílula, caixa da resposta, "Ver tudo", faixa de números repetida. Busca numa tela por cima (`#buscaModal`). Número nas abas só quando conta todas. Teste `t-reclamacoes-app.mjs` (rapido | app [claro]).
- **Reclamações em nível nacional (02/01/2027, "pode começar a preparar"; PR depois do #437; sem regra nem app novo; deploy dos ÍNDICES e de `functions:avaliacoes,functions:horaCerta,functions:negocios,functions:perfil,functions:apagarConta`):** antes a busca e os filtros só olhavam o que o celular tinha carregado e o perfil parava em 200. Agora cada reclamação leva `rec` (só o servidor grava; `reclamacoes-indice.js`, copiado para functions/): `rec.f` = combinações prontas de lugar, área, situação, negócio e pessoa (UM índice serve para todos os filtros) e `rec.busca` = palavras. Os números de cada pessoa ficam somados em `notas/rec_{uid}`; as abas contam no servidor. Busca também mostra os NEGÓCIOS com o nome, com ou sem reclamação. Foto da reclamação vai para o Storage; `autorFoto` só guarda link. Depois do deploy a `horaCerta` preenche as antigas sozinha (`notas/rec_estado.pronto`); até lá, ou sem os índices, a página usa o jeito antigo. **Filtro novo = pôr a combinação em `montarRec` e subir `VERSAO` (refaz todas). Quem gravar em `avaliacoes`, `queixas` ou `reclamacoes` no servidor chama `indexarJa`; nome ou cidade mudou = `avisarMudanca`.** Teste `t-reclamacoes-escala.mjs [360]`.
- **Início com cartões de verdade e sem retângulos fantasmas (01/01/2027, 7 prints dele: "os cards tão feio, no tema branco parece que não tem bordas", "coisas fantasmas"; "como nas demais"; sem regra, índice, função nem app novo):** cartão igual ao das vitrines (caixa arredondada, borda nos dois temas; plano muda só a cor da borda; antes a borda do plano era um quadrado reto
  porque o `.vt-app .mini` estava sem canto). Distância foi da foto para o texto (ficava por cima do selo do plano). Notas, Saúde, Imóveis e Comunidade nascem `hidden` no HTML e só aparecem com conteúdo; quem avisa a hora de ler é a seção vizinha (escondida nunca "chega perto da tela") e cada leitura tenta 2 vezes. **Nacional:** além dos 60 mais recentes do Brasil, `lerDoLugar` lê os da
  cidade e, se forem menos de 10, os do estado (índices das vitrines); ordem cidade, estado, Brasil (`porLugar`); trocar de cidade lê de novo. Os prints de Reclamações eram da versão cinza, de antes do PR #435. Teste `t-inicio-cartoes.mjs`; fotos `_ver-inicio.mjs nome [claro] [pc] [360]`.
- **Início no app, nacional e computador cheio (01/01/2027, print dele do computador com os vazios riscados: "Transforme a Index em nativa e em nível nacional... preencher toda tela"; sem regra, índice nem APK novo; deploy de `functions:avaliacoes,functions:horaCerta`):** (1) tela do app: `ligarTelaNativa` em
  inicio.js + instância `casaApp` em rede-app.js. Desenhar o modelo em imagem mostrou o que o teste não via: `<details>` fechado saía por cima do resto, ponte da marca (máscara) virava quadrado, preço apagado pelo `::after`, bolinha dos filtros sumia, SVG de Saúde e Automotivo não abre (agora `-480.webp`). (2) Computador
  (≥1000 px): página até 1800 px, 6 classes numa linha, 3 anúncios lado a lado, seções curtas em pares e a que sobra ao lado de "Anuncie aqui". (3) "Mais bem avaliados" lê os 40 maiores `topo` (média ajustada, 3 notas de 3,8) do país; antes só via os 60 negócios mais recentes. Sem a função nova fica como antes.
- **Início: painel sem branco e cartões num padrão só (01/01/2027, print dele: "cor branca no painel... vazio branco", "todos eles tem que ter o mesmo padrão"; só página):** computador ≥900 px com a foto da ponte no painel inteiro e texto branco por cima, nos dois temas. Todo cartão com a mesma largura, altura e foto
  4:3 (celular também); antes esticavam para encher a fileira. O que falta para 3 ou 6 vira "Seu negócio aqui"/"Ver mais" do mesmo tamanho. Menu e sino alinhados aos cartões. Teste `t-inicio-melhores.mjs`; `_ver-inicio.mjs nome claro pc 1920 fotos` mostra com fotos em pé, deitadas e quadradas.
- **Cartões das 6 classes refeitos (01/01/2027, print dele: "uns tá com SVG e outro com webp", "os ícones tão um pouco amador"; só página):** Saúde, Automotivo e Shopping com foto nova (`saude-foto.webp` Pexels 5215016, `automotivo-foto.webp` Unsplash photo-1619642751034, `shopping-foto.webp` Unsplash photo-1567401893414;
  uso comercial livre, sem crédito obrigatório). Ícones da família Lucide (ISC) em quadrado branco, mesmo escuro embaixo nos seis, sem bolinha, halo nem brilho. Estilo no fim de vitrines-app.css.
- **Vitrines com um cartão só e painel com foto livre (01/01/2027, pedido dele: "arrume também os cards das vitrines no mesmo padrão" e a foto da ponte sem autorização; só página):** os 5 moldes (`.vt-cv`, `.vt-del`, `.vt-saude`, `.vt-imo`, `.vt-prod`) viraram `cartaoPadrao`/`.vt-pd`; 18 KB de estilo velho fora do vitrine.css.
  Produto sem foto usa a capa da área. O carregando tem a forma do cartão. "Responde rápido" e "Atende online" viraram etiqueta quando não há outra mais importante. Painel: `painel-floripa.webp` e `-800` (Pexels 6676186). `_ver-vitrines.mjs nome [claro] [pc]` fotografa as seis. Teste `t-vitrines-padrao.mjs`.
- **Vitrines compactas e nativas (01/01/2027, print dele com X nas seis: "organize melhor", "informações compactadas", "veja se elas tão nativas"; só página):** topo em duas linhas (lugar + Filtros; categorias em pílulas com ícone), fim das abas com bolinhas (repetiam as fileiras), `ineditos()` para ninguém aparecer duas vezes nas fileiras, "Online agora" virou fileira,
  "Abertos agora" com o cartão padrão, categoria pequena em "Outras categorias", "Outros" por último, avisos de emergência numa linha, Corrida/Entrega/Motorista em botões. No app: `ligarNoApp`, QUADROS.pagina, DO_APP e telaAppDe. Testes `t-vitrines-app.mjs` e `t-vitrines-padrao.mjs`; `_ver-vitrines.mjs nome muitos`.
- **Cartões inteiros, siglas, nomes no padrão (01/01/2027, pedidos dele: "não aparecer quebrados", "novo ao lado da localização", "sistema de sigla", "limite nos nomes"):** o pedaço que não cabe desce para uma linha escondida (flex-wrap + altura de 1 linha), o preço novo vem antes do antigo e do "desde", a etiqueta desce para a direita quando há selo do plano. `siglas.js` mede com canvas
  num ResizeObserver por cartão ("São José V. R. P." → "SJVRP") e mostra o nome num balão (no app, pelo aviso do Android). `nome-padrao.js` no formulário, no cartão e na função `negocios`. Testes `t-cartoes-inteiros`, `t-limites-dia`.
- **Ícone de cada profissão e painel sem contagem (01/01/2027, pedidos dele):** 62 categorias com desenho próprio na área, na linha da profissão (cartões, categorias e Início) e na capa sem foto. Saíram do painel do Início "1 profissional" e "Seja o primeiro" (e as consultas de contagem). `:hover` que levanta cartão só com mouse: no toque ficava preso e desalinhava a fileira.

- **Imóvel sem título (01/01/2027, pedido do dono):** cada tela inventava um nome. Agora `nome-imovel.js` monta um só com tipo, quartos ou área e finalidade, na vitrine, Início, busca, Meus negócios, estatísticas e Baixar meus dados; no formulário, o campo vazio mostra como vai ficar. Nada é gravado no título. Teste: `t-nome-imovel.mjs`.

- **Meus negócios abre com a lista da última vez (02/01/2027):** `abrirCopia()` lê o cache do banco e pinta; o servidor troca por trás. Vazia ou com perfil escondido: espera o servidor. Teste `t-painel-rapido`.
- **1ª abertura do Início (02/01/2027):** plano e nota dos negócios são pedidos assim que eles chegam, e cidade e estado vão juntos (só na 1ª vez, para não gastar leitura). Sem nada guardado, banco a 350 ms: 2,8 s → 2,0 s. Reabrindo já era ~0,2 s pela cópia. Teste `t-abre-na-hora inicio`.
- **Aviso falso e Meus negócios (02/01/2027, "veja se ainda tem outras páginas demorando"):** vitrine ou Reclamações SEM nada, reaberta em menos de 10 min, dizia "Não deu para carregar. Confira sua internet" com a internet boa e ficava assim: `docsComValidade` devolvia a cópia vazia como se faltasse servidor. Agora, se o servidor respondeu vazio dentro da validade (marca `n = 0`), a cópia vale como resposta (`confirmada` em leituras.js); sem internet continua sem dizer "nenhum". Meus negócios: plano, pausado e "Nenhuma pendente" guardados no aparelho e lidos juntos: 2,9 s → 0,3 s. Sem perfil nenhum, continua esperando o servidor DE PROPÓSITO (criar de novo gravava por cima do antigo). Teste `t-paginas-rapidas.mjs vazias|negocios`; medição `medir-paginas.mjs`.
