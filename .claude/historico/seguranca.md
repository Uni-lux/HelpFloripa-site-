# Histórico: Regras, servidor, Storage, App Check e escala
<!-- Não ler inteiro: python3 .claude/skills/economia/economia.py buscar "palavra" --area seguranca -->

- **Regras do Firestore publicadas por ele em 13/10/2026** (as do `firestore.rules` do main, Etapas 1 a 4).
  Daqui em diante, mudança de regra volta a precisar de publicação manual (combinar com ele).
- Etapa 5: `_regras/parte-1..8-de-8.txt` + `_regras/LEIA-ME.md` (passo a passo) gerados por
  `_testes/dividir-regras.py`; 91 testes de regras passando no arquivo remontado (com e sem as linhas de fim).
  PR #33 mesclado, **regras publicadas** e **conferência do site feita por ele: tudo funcionando** (13/10/2026).
- **Verificação geral, otimização nacional e Storage engatilhado (PR depois do #76, sem regra do Firestore nova):**
  57 testes `t-*.mjs` rodados (falhas eram testes desatualizados: Registro abre em "Por pessoa", 6 atalhos, Saúde no
  perfil; `t-negocio-sem-regras` precisa de `saida/antigas.rules` = `git show ebf49e8:firestore.rules`).
  **Storage pronto para ligar:** `const USAR_STORAGE = false` no `firebase.js` (ligado: carrega o SDK do Storage com
  top-level await ANTES de `window.firebaseAuth`, as páginas já conferem `window.firebaseStorage`); `storage.rules` (pastas
  fotosPerfil, fotosCapa, negocios, anuncios, diario, stories, comunidade, mensagens [participantes via firestore.get],
  suporte, negociacoes [só donos]); nomes únicos `_<ts36>` + `cacheControl` 1 ano (`salvarImagem` no rede.js);
  `armazenamento.js` (`subirFoto`, usado pela Comunidade); foto do chat reduzida a 1600 px JPEG antes de subir;
  `limpar-contas.mjs` apaga os arquivos da conta. Passo a passo: `_regras/STORAGE-LEIA-ME.md`. Testes: `testes-storage.mjs`
  (47, emulador Storage 9199; o `emulador.sh` agora sobe firestore+auth+storage) e `STORAGE=1 node t-storage.mjs` (nav.mjs
  liga a chave, aponta o emulador e, só no teste, aceita `http://127.0.0.1:9199` nos filtros de foto; regras do Firestore
  trocadas por uma cópia que aceita o link do emulador e voltam no fim). Lembrete agendado para 26/10 (trig_0125yEkm2exoQLsnzU4hmT8s).
  **Nacional:** textos sem "de Florianópolis" (marca continua Help Floripa, "Nasceu em Floripa"; Termos citam todo o
  Brasil — avisar o dono); `fuso.js` (`relogioDe(uf)`, `ufDe`): "Aberto agora" e atendimento no relógio do estado do
  negócio (AC/AM/RR/RO/MT/MS); vitrines com Estado/Cidade buscam no servidor (`filtroServidor`, índices tipo+uf/cidadeIbge+
  atualizadoEm em `firestore.indexes.json` e `_regras/INDICES-LEIA-ME.md`; sem índice cai na busca geral) + a busca geral na
  1ª página (perfis antigos sem uf), sem repetidos. Teste `t-nacional.mjs`.
  **Leveza:** `planos-base.js` (preços/nível/selo/lerPlano) separado do `planos.js` (gaveta): vitrines e início não baixam a
  gaveta (~45 KB); cartões das classes com `*-480.webp`; ponte e propagandas do início com `srcset` `*-800.webp`.
- **Análise de capacidade (22/10/2026, pedida por ele — ainda NÃO pronto para fluxo grande):** plano Spark (50 mil
  leituras e 20 mil gravações/dia para o site todo); por abertura: Início ~175 leituras, Diário ~250–400 (120 posts + seguidos +
  estado + resumos + comentários), Explorar ~560 → algumas centenas de pessoas ativas/dia esgotam a cota. Fotos em `data:`
  dentro dos docs (até 900 KB; `USAR_STORAGE = false`) pesam em cada leitura. Cada post visto = 1 gravação (`marcarVista`) e
  cada visita a negócio = 2 (`neg_visitas` + `neg_stats`). Contadores num doc só (`diario_notas`, `enquete_contas`, `neg_stats`)
  aguentam ~1 gravação/s cada. `RECAPTCHA_V3_SITE_KEY` vazio (sem App Check), regras e 5 índices não publicados (sem índice a
  vitrine cai em `limit(300)`), Nominatim/azulejos do OSM não aceitam uso pesado, GitHub Pages ~100 GB/mês. Ordem sugerida:
  publicar regras+índices → Blaze com alerta de orçamento → Storage → App Check → enxugar leituras (Diário/Explorar/Início,
  vistas em lote, contadores divididos) → mapa/endereços com provedor pago → Cloudflare Pages → teste de carga.
- **Leituras enxutas (passo 5 da análise, PR depois do #86, sem regra nova):** medidor `_testes/proxy-contador.mjs` +
  `carga-seed.mjs` + `t-leituras.mjs`. `RECENTES_PAIS = 60` (regiao.js; eram 120) na MESMA consulta/chave do Diário e do
  Explorar; `postsDoEstado` 30; seguidos 20 por lote; comentários contados nas 20 melhores; Principais com "Ver mais"
  (`buscarPrincipais(true)`: próximas 60 mais antigas com `startAfter`, `ordenarPrincipais`). `lerResumosEstrelas` usa o
  cache "r:" de 5 min (só `comResumo`). Explorar lê os negócios do início (`inicio-negocios`, 60; eram 200). `minhaRede`
  guardada 6 h em `hf-rede-<uid>` (ponte 150 por consulta; não guarda se falhar). Resultado com a carga: sessão de 8
  páginas 1.342 → 699 leituras, 7,65 → 4,21 MB; Diário 500 → 320 (2ª visita 178 → 39); Explorar 710 → 414 (198 → 36).
  Contadores num doc só NÃO foram divididos: o SDK já repete gravação recusada por disputa; dividir exige reescrever
  `contaCerta`/`resumoJunto` nas regras (perto do limite de 1.000) — só se uma publicação/negócio passar de ~1 gravação/s.
  `t-busca-regiao` já falhava no main (2 itens), igual antes e depois.
- **Estimativa de gasto (22/10/2026, dada a ele):** base 700 leituras + 30 gravações por pessoa ativa/dia (medido no
  t-leituras), Firestore US$ 0,03–0,06/100 mil leituras (região simples × multirregião; região do projeto NÃO conferida),
  Storage 100 GB/mês de download grátis e depois ~US$ 0,12/GB, App Check (reCAPTCHA) 10 mil avaliações grátis/mês, US$ 8 até
  100 mil, depois US$ 1/mil — recomendar validade do token de 3–7 dias no console. Mapas: uso leve (geocodificar ao salvar/
  marcar local, azulejos nos cartões do chat); Mapbox ou LocationIQ cabem no grátis até ~5 mil ativos/dia. Totais: 500
  ativos/dia ≈ US$ 3–15/mês; 5 mil ≈ US$ 95–130; 50 mil ≈ US$ 1.200–2.500. Ele vai ligar Storage + App Check na semana de
  26/10 e escolher o serviço de mapas.
- **Regras publicadas por ele em 26/10/2026** (tudo desde 13/10: as 15 partes de `_regras/`, 561 testes). Os "não
  publicadas" acima valem só como histórico. Conferir com ele: "Recalcular estrelas" no painel e os 5 índices
  (`_regras/INDICES-LEIA-ME.md`). Daqui em diante, regra nova volta a precisar de publicação manual.
- **Etapa A do servidor (03/11/2026, PR depois do #144, MUDA 1 REGRA — não publicada; 16 partes, 769 testes):** pedido dele
  ("deixa pronto para o Blaze"). Cloud Functions novas (functions/index.js): `montarRankingDiario` (onSchedule a cada 15 min:
  lê as publicações de 48 h, `diario_notas`, conta vistas e comentários das 400 mais promissoras e grava `ranking_diario/br` e
  `ranking_diario/uf_XX` {itens, cidades: {ibge: [...]}, atualizadoEm}; cada item é TEXTO "id|autor|nota×1e6|estrelas|soma|
  comentários|vistas|criadoEm|ibge" — o Firestore não aceita lista dentro de lista; conta em functions/diario-ranking.js
  `notaServidor`: log do engajamento × fator da TAXA interações÷vistas (prior de 30 vistas) ÷ idade^1,3, 3 por pessoa) e
  `conferirMensagem` (onDocumentCreated conversas/{c}/mensagens/{m}: tempo de resposta em `servidor_atendimento/{conv}`
  {de, desde} → `perfis_publicos.respostaServ` {media, n, em}, que as regras já não deixam o dono gravar; pedido conferido com
  o negócio → `mensagem.conferencia {ok, avisos, total, em}`; functions/seguranca-chat.js). `montarRankingAgora` só no emulador.
  Site: `ranking-diario.js` (`lerRanking` lê br + uf, 5 min no sessionStorage `hf-rk-*`, lista > 90 min ou sem permissão =
  null e `hf-ranking-sem` 30 min/6 h; `juntarRanking` cidade 20 + estado 25 + Brasil 45, o resto vai para o "Ver mais";
  `fatorTaxa`). feed.js `buscarPrincipais`: com o ranking lê as publicações dele (docsPorIds, `_srv` com os números) + 20
  recentes do país + quem segue + republicações; `ordenarPrincipais` não lê estrelas nem conta comentários das `_srv` e
  multiplica por `fatorTaxa`. `servidor.js`: `FUNCOES_LIGADAS = false` (virar true depois do deploy: "Responde rápido" só
  com `respostaServ` e o Mensagens para de gravar o tempo) e `respostaDoPerfil` (vitrine e Mensagens). Chat: `.pd-conferido`
  "Valores conferidos" / alerta com os avisos do servidor (assinatura da mensagem inclui a conferência). Passo a passo dele:
  `_regras/SERVIDOR-LEIA-ME.md` (deploy só das 2 funções: as do pagamento pedem os segredos). Teste `t-servidor.mjs` (36).
  Próximas etapas combinadas: B) notificações com o app fechado (FCM), C) TURN das ligações, D) Storage + migrar fotos.
- **Etapa D do servidor – Storage e fotos antigas (03/11/2026, PR depois do #147, sem regra nova):** callable `migrarFotos`
  (só `admins/{uid}.papel` dono; {colecao, depois, simular, lote ≤60}; lê por `__name__`, sobe cada data:image com token
  `firebaseStorageDownloadTokens` e cacheControl 1 ano na pasta do storage.rules, link no formato do getDownloadURL;
  `update` com `lastUpdateTime` (editado no meio = fica para a próxima); em `usuarios` troca junto o `perfis_publicos` com o
  mesmo link). `functions/migrar-fotos.js`: `COLECOES` usuarios, perfis_publicos, negocios (foto, capa, fotos, itens[].foto),
  anuncios, diario (mediaUrl + midias, a repetida é uma só), stories, comunidade; `fotosDoDoc`, `documentoNovo`, `lerData`.
  Painel → Publicações → "Passar fotos para o Storage" (`migrarFotosStorage` em admin-secoes.js: simula tudo, confirma com
  o total por lugar, passa com andamento, `registrar("migrar_fotos")`). `firebase.json` ganhou `storage.rules` (deploy
  --only storage), `cors.json` (GET/HEAD para helpfloripa.com.br, www e uni-lux.github.io; obrigatório porque o Flash desenha
  fotos com crossOrigin) e STORAGE-LEIA-ME com os passos 4b (CORS) e 6 (migração). Mensagens do chat NÃO são migradas.
  `USAR_STORAGE` continua false até ele ativar. Teste `t-migrar-fotos.mjs` (19); `t-storage` e `testes-storage` (47) passam.
  **As 4 etapas do servidor (A–D) estão prontas, todas desligadas até o Blaze.**
- **Storage ativado (23/11/2026, Blaze ligado; bucket `helpfloripa-61e0d.firebasestorage.app` em US-EAST1, modo produção):**
  revisão das regras antes de publicar: "read" = get + list, então `storage.rules` agora usa `allow get` (abrir pelo nome) e
  `list` só do dono da pasta (Diário/Flash/Comunidade/negociacoes), da equipe (suporte) ou fechado (perfil, capa, negócios,
  anúncios, chat) — antes qualquer conta listava `stories/<uid>/` (flashes de Amigos próximos/vencidos) e `suporte/equipe_*`.
  Apagar arquivo dos outros: `modera()` (dono|moderacao; antes qualquer papel da equipe). `get` pelo SDK só o dono
  (`meuArquivo`/`dono(uid)`) e a equipe: quem vê usa o link com token (nomes `_<Date.now base36>` são adivinháveis). Enviar
  exige `envia()` = e-mail confirmado + sem `sancoes` (menos suporte e comprovantes). `testes-storage.mjs` 68, `t-storage` ok.
  Regras do Storage publicadas por ele em 23/11/2026; `USAR_STORAGE = true` (PR depois do #248; rede.html img-src com
  firebasestorage para a cópia da barra). CORS aplicado por ele em 23/11/2026; pasta `diario/` já com foto. Falta: deploy de
  `migrarFotos` e o botão do painel. **Foto do chat "Não foi possível ler a imagem"** (print dele, Android): a permissão de
  ler a foto da galeria acabava antes do envio → mensagens-app.js copia o arquivo para a memória na escolha
  (`arrayBuffer` → `new File`) e `comprimirImagem` usa link blob: (sem FileReader; PNG transparente com fundo branco);
  firebase.js `maxUploadRetryTime` 45 s (antes 10 min sem internet). **Testes:** nav.mjs agora DESLIGA o Storage sem
  `STORAGE=1` (no repositório ele está ligado). Teste `t-chat-foto.mjs`. 2ª rodada (ainda falhava no celular dele, PR depois do
  #250): `decodificar` = createImageBitmap → <img> blob:; com Storage, se não der para desenhar, sobe o arquivo como veio
  (JPEG/PNG/WebP < 10 MB); avisos com código (C1 cópia, L1/D1/D2 leitura) para achar onde falha.
- **Deploy pelo Cloud Shell (23/11/2026):** `migrarFotos` publicada por ele. Cloud Shell veio com Node 26: usar
  `npx firebase-tools@latest` (a @13 falha com "error retrieving the Firestore database"); foi preciso
  `gcloud services enable secretmanager.googleapis.com`; os 4 segredos (MP_ACCESS_TOKEN, MP_WEBHOOK_SECRET, CF_TURN_KEY_ID,
  CF_TURN_TOKEN) foram criados com o valor **`pendente`** (o deploy pede todos): trocar pelos de verdade antes de ligar
  pagamento/TURN. Cleanup policy das imagens: 1 dia. Migração rodada por ele no mesmo dia: 46 fotos (2,9 MB) passaram para o Storage, 20 documentos mais leves (fotos do chat não migram). Os 32 índices do `firestore.indexes.json` foram criados por ele no mesmo dia pelo Cloud Shell (`deploy --only firestore:indexes`). LEIA-MEs de `_regras/` atualizados com isso.
- **Papel da equipe explícito (23/11/2026, auditoria do Storage feita por ele com outra ferramenta, MUDA REGRAS):** sem o
  campo `admins/{uid}.papel` a pessoa NÃO é mais dono: regras `data.get('papel', 'nenhum')` (storage.rules — publicar no
  console na hora — e firestore.rules, que vai com as 23 partes; 1286 testes, Storage 69), painel `C.papel || "suporte"`,
  `equipe-canais.js`, `functions/index.js` (`ehDono`, vale no próximo deploy). Os 3 admins (Douglas, Edilson e Bianca) são
  donos: ele precisa pôr `papel: "dono"` nos 3 ANTES de publicar o storage.rules. Seed e testes-regras dão `papel: "dono"`.
  Os outros achados da auditoria foram conferidos e não eram brecha (apagar anexo = só o próprio arquivo; sanções
  protegidas no Firestore; links com token = esperado).
- **3ª auditoria do Storage (24/11/2026, .docx dele, 10 pontos; PR depois do #255, MUDA storage.rules — publicar no console):**
  abrir arquivo dos outros pelo SDK (perfil, negócios, Diário, Flash, Comunidade, chat) só `modera()` (`leEquipe`; igual ao
  Firestore, onde as mensagens são só `podeModerar`); suporte continua para toda a equipe ler; apagar anexo de chamado só
  moderação/donos ou quem da equipe enviou (`equipe_UID`); comprovante (`negociacoes`) exige `envia()` (o Firestore já pedia
  emailOk); `sancionado()` fecha no erro (só suspensão com `ate` timestamp no passado libera); `meuArquivo` compara
  `arq.split('[_.]')[0] == eu()` (sem regex com o uid). Não eram brecha / ficam para depois: links com token (por desenho;
  revogar = apagar o arquivo ou o token no console), participantes imutáveis no Firestore, conferir o conteúdo real do arquivo
  (magic bytes) precisaria de Cloud Function no upload. O site não apaga arquivos pelo navegador (só scripts/Admin).
  `testes-storage.mjs` 81 (8 deles falham nas regras antigas).
- **4ª auditoria – partes 1 a 5 das regras (24/11/2026, .docx dele; PR depois do #256, MUDA REGRAS — não publicadas;
  25 partes, 1321 testes):** corrigido: cadastro recusa `plano`/`valorPlanoMensal` e `tipoUsuario` ≠ "usuario"
  (`naoTocaCamposProtegidosNoCreate`; nenhuma regra dava poder por eles, o plano de verdade é `planos/{uid}`); anúncio de
  imóvel `numerosImovelOk` (preço ≤ 1 bi, condomínio/IPTU ≤ 10 mi, quartos/suítes/banheiros/vagas ≤ 100, área ≤ 10 mi,
  hóspedes ≤ 999, nunca negativos; ativo/mobiliado bool; finalidade e categoria das listas) e `numeroBR` (negocios.js) não
  aceita mais "-"; `promocaoOk` exige `ate` no futuro; Comunidade: o texto conferido inclui tipoItem, quarto.regras e
  achado.local, e recusa "R $", número + reais/real/conto/pila, vendido/vendida, "negócio por", "aceito proposta" (mesma
  lista no comunidade.js). Explicado como por desenho: `list` aberto de negocios/anuncios/comunidade (esconder = esqueleto
  via guardados; contato/endereço do negócio são públicos de propósito), `usuarios` sem lista fechada de campos (só
  verificado/criadoEm/email/emailConfirmado/uid importam e estão travados; lista fechada quebraria os muitos campos do
  dono), `gravou()` sem removidos (os campos que importam são conferidos com `affectedKeys`/igualdade), horário noturno
  (22:00-02:00 é válido), CNPJ (dígitos conferidos no site).
  **Partes 6 a 10 (mesmo PR #257; 25 partes, 1336 testes):** corrigido: `apagadas` compara nomeArquivo/cartao/avaliacao/
  resposta/edicoes com a mensagem original; `pedidoMudaOk` só de "pendente" e `decididoEm == request.time`; `agendadas`
  criadoEm/atualizadoEm do servidor; `notas_clientes.etiquetas` textos ≤24 (join+regex); `comunicados` link só do site
  (mesmo regex do comunicados.js), `em` = request.time, `ate` data; `queixas` nasce/reabre com respondidaEm/resolvidaEm
  nulos (primeiros testes de queixas); `denuncias.contexto` só ids alfanuméricos; `sancoes.historico` só cresce no fim
  (`historicoSoCresce`, com 50 a mais antiga sai) e apagar sanção só dono. Explicado como por desenho: `queixas` lidas por
  qualquer conta (página Reclamações pública, como o Reclame Aqui — perguntado se ele quer mudar), limite de 3 chamados já
  conferido no create de `suporte` (`abertosOk`), chamada: o id da conversa já é o par ordenado dos participantes.
  **Partes 11 a 15 (mesmo PR #257; 25 partes, 1352 testes):** corrigido: `prioridadeOk` golpe/sos SEMPRE urgente;
  `anexoOk` do suporte só `.../o/suporte%2F(uid|equipe_X)%2F` (t-storage troca o prefixo para o emulador); verificação
  links só http(s) ≤200 (join+regex) e decisão com `analisadaEm`/`atualizadoEm == request.time`; `reportes` só andam
  novo → em_analise → resolvido/descartado com analisadaEm do servidor; `suporte_notas.atendidoPor` = o do chamado;
  menções do chat da equipe só ids; `equipe_dm`: lidoEm só a própria chave, resumo (ultimaEm/Texto/Autor) só de quem grava
  com ultimaEm do servidor; `equipe_apagadas` compara todos os campos (`equipeCopiaIgual`); `equipe_tarefas.concluidaEm`
  do servidor ao virar feito, igual enquanto feito, nulo ao reabrir; `admin_log` hasOnly(acao, alvo, detalhe, ref, por,
  porNome, em); `stories/{id}/vistos` e `reacoes` exigem `podeVerFlash()` (autor, ou no ar/destacado e na lista/não
  ocultado). Explicado como por desenho: list de stories com ocultoPara (já é `restrito` e só sai pela lista; teste novo
  prova), Help sem limite (emergência não se bloqueia), `planos` legível (selo nas vitrines; só metadados de cobrança),
  curtidas/republicações legíveis (quem deu estrelas/quem republicou aparece no Diário), citação no chat da equipe
  (equipe de confiança). Testes antigos acertados: verificação grava atualizadoEm, vídeo do suporte na pasta certa.
  **Partes 21 a 24 (25/11/2026, mesmo PR #257; 25 partes, 1366 testes; ele pulou as partes 16 a 20 por enquanto):**
  corrigido: `presentes.itens` = {nome ≤60, preco 0–100 mil, qtd 1–99} (`itensPresenteOk`, 10 posições) e produto/vale só com
  negócio `abertoAgora`; `locais_vivos`: com bloqueio a outra pessoa não lê e só dá para PARAR; `sos.avisados` só ids (join +
  regex) e sem a própria pessoa, `suporteId` tem que ser chamado da própria pessoa (get), devolver o pedido exige
  ajudanteNome '' e aceitoEm null; `pistas_autoria` id em 2 partes e pista nova; ocorrências e desaparecidos com
  `pontoAproxOk` (até 3 casas, `tresCasas` com math.round); publicar desaparecido = regra própria que exige tirar o `bo`
  (painel admin-seguranca.js manda `bo: deleteField()`, o boletim fica no admin_log); `petOk` cores só da lista; `veiculos`
  confere `placaHash == hashDaPlaca(placa)` (rules `hashing.sha256('hf-veiculo:' + placa Mercosul).toHexString().lower()`,
  testado com a placa antiga e a Mercosul). Explicado: `veiculos_venda` só tem o hash (a placa fica na conta do dono do
  negócio, a regra não tem como conferir; Cloud Function resolveria), avisados do Help só leem o próprio pedido de quem
  pediu (não dá para conferir 30 vínculos: limite de 10–20 leituras por gravação), itens do presente não são conferidos com
  o cardápio (o pedido vai para a loja, que confere — `conferirCardapio`), pets_achados com 4 casas (~11 m, lugar onde o
  bicho foi achado, ajuda o dono). Testes `testes-regras` com `createHash` (node:crypto) para o código da placa.
  **Partes 16 a 20 (25/11/2026, mesmo PR; 25 partes, 1375 testes):** corrigido: `destaques` ids por regex, sem
  repetidos (`toSet`) e capa (quando muda) = flash da própria pessoa (`capaMinha`, get); `notas/{uid}/itens` não muda
  `criadoEm` (notas.js grava o `criadoEm` uma vez no `salvar`); `comentario_votos` recusa comentário oculto e bloqueio com o
  autor; `publicoOk` idadeMin ≤ idadeMax (com `get` padrão 16/100, numa conta só: o "enquete com TUDO junto" estava no
  limite de 1.000); foto/vídeo do Storage no Diário só de `diario%2F<autorId>%2F` (`FOTO_PUB`, midias num regex só com
  `join`). Explicado como por desenho: list do Diário (escondidas viram esqueleto, agendadas em outra coleção, público é
  direcionamento), `pref_publicas` (lista fechada, só campos públicos), `stories_restritos` (só metadados), `neg_stats`
  (sobe +1 na mesma gravação da visita única por pessoa/dia), corridas (já conferidas nas partes 21–24). As 4 auditorias das
  regras (1 a 24) estão feitas.
- **2ª auditoria (23/11/2026, "23 partes" das regras, feita por ele com outra ferramenta):** conferido no arquivo real.
  Corrigido: `entregadores` list só moderação (get pelo id continua: quem pede vê a placa de quem leva; o site só usa getDoc)
  e `pets_achados.local` dentro do Brasil. Comentário "oculto" (era só escondido pelo app) CORRIGIDO no PR seguinte:
  vira esqueleto {postId, postAutorId, autorId, respostaA?, respostaAutorId?, criadoEm, oculto: true} e o conteúdo vai, na
  mesma gravação, para `comentarios_ocultos/{id}` {dados (o comentário inteiro, conferido igual), autorId, postAutorId, por,
  em}; só quem escreveu, o dono da publicação e a moderação leem; mostrar = volta igual + apaga a cópia; oculto não se edita;
  oculto antigo (com conteúdo) só pode voltar ou o dono passa sozinho para o jeito novo (`completarOcultos` em rede.js);
  com as regras do ar cai no jeito antigo. Conta apagada leva as cópias. 24 partes, 1302 testes. `t-coment` confere. Não eram brecha (por desenho): `corridas/privado` do destinatário (PIN,
  rota e contato são dele), `stories_restritos` (só autorId/criadoEm/negocios), `entregadores_online` (~100 m, só online),
  ocorrências ativas (o objetivo é consultar IMEI/placa), `planos` (selo nas vitrines), `diario` list (escondidas viram
  esqueleto; agendadas em coleção própria).
- **Comparação sem × com Storage (26/10/2026, pedida por ele):** `_testes/gerar-fotos.py` (JPEGs reais: post 176 KB,
  perfil/logo 34 KB, foto 89 KB) + `carga-fotos.mjs doc|storage` (por cima do carga-seed; lotes de 8, o emulador recusa
  envio > 4 MB) + `t-storage-compara.mjs` (4G simulado 10 Mbit/s, 70 ms; leituras, MB do Firestore, MB de fotos, LCP, memória).
  Resultado: Início 32,5 MB do Firestore (≈26 s no 4G, memória 336 MB) → 0,18 MB + 2,5 MB de fotos (27 MB de memória);
  Explorar 745 → 26 MB de memória; sessão de 8 páginas 164 MB → 13,4 MB (Firestore 1,1 MB). Sem Storage o cache do
  aparelho não funciona (as listas não cabem no localStorage) e a 2ª visita baixa tudo de novo. No teste a 2ª visita
  baixou as fotos de novo (o cache do navegador não segurou), mesmo com `Cache-Control: immutable` vindo do emulador.
- **Campos novos em documentos públicos antes da Etapa 5**: as regras do ar recusam. Padrão usado:
  `gravarComLocal(gravar, dados, NOVOS.x)` em `endereco.js` grava com os campos novos e, se vier
  `permission-denied`, grava de novo sem eles (o dado completo fica em `usuarios/{uid}`, que é livre para o dono).
  `local-conta.js` completa o público sozinho depois da publicação. Siga o mesmo padrão na Etapa 4.
- **Regras**: limite de 1.000 expressões por gravação. Tabelas/mapas grandes estouram; use regex.
  Sempre conferir nos testes que não aparece "maximum of 1000 expressions".
- **Escondido por link + destinatário da corrida (13/11/2026, PR depois do #205, MUDA REGRAS — não publicadas; 21 partes,
  1092 testes):** itens B e D da `REGRAS-PENDENTES.md`. Regras: `abertoAgora(d)` (sem `ocultoAte` nem `agendadoPara` no
  futuro) e `podeAbrir(campoDono)` = `resource == null` (não existe continua "não existe") || aberto || dono || `admin()`;
  `diario`, `negocios`, `anuncios` e `comunidade` com `allow get` assim e `allow list: if logado()` (LISTA continua aberta:
  as buscas não filtram por ocultoAte; um app modificado ainda vê pela lista). `corridas` create: `destinatarioOk` = '' ou
  conversa `par(eu, dest)` existe, `pedido` nulo/aceito e sem bloqueio (antes qualquer pessoa: via a corrida e o PIN e a
  conversa de serviço furava o "quem pode me mandar mensagem"). Site: leitura recusada = "não está disponível"
  (explorar.js `abrirPublicacao`, usuarios-app.js link, cartão do Mensagens "Publicação indisponível"); entregas.js confere a
  conversa antes de pôr o destinatário e explica a recusa. Abrir RECLAMAÇÃO nova contra negócio escondido dá "Negócio não
  encontrado" (vai pelo suporte). Teste `t-escondido-link.mjs` (8). `t-solicitacoes` falha no "botão para esconder os atalhos"
  também antes (o botão foi para o ⋯ no #201). Fotos de teste: `saida/fotos-pub/*.jpg` (qualquer JPEG); `t-comunidade-rede`
  precisa de `saida/seed-ids.json` e os testes com firebase-admin de `FIRESTORE_EMULATOR_HOST=127.0.0.1:8085`.
- **Escondido de verdade + agendadas fora do Diário (13/11/2026, PR depois do #206, MUDA REGRAS — não publicadas; 22 partes,
  1127 testes):** completa o item B da `REGRAS-PENDENTES.md` (o #206 só fechou o link direto). `guardar.js` (sem deps):
  esconder = `guardarItem(fb, col, id, {motivo, ate, por})` grava `guardados/{col}_{id}` {colecao, docId, dono, dados (o doc
  sem ocultoAte/ocultoPelaEquipe/guardado), motivo conta|sancao|moderacao|sem_verif, porEquipe, ate, por, em} e troca o item
  por um ESQUELETO {dono, tipo?, ocultoAte (SEMPRE 2999-12-31; sem_verif = 2999-11-30), ocultoPelaEquipe, guardado: true} na
  mesma gravação; `devolverItem` põe o doc de volta igual e apaga o guardado; `completarGuardados`/`lerComGuardado` (dono e
  equipe veem o conteúdo, `_guardado` com o motivo), `devolverDe(uid, motivos)`, `devolverVencidos` (sanção vencida),
  `apagarComGuardado`, `motivoTexto`; motivo da equipe "manda mais" que o da conta (`FORCA`). Regras: `viraEsqueleto`/
  `voltaDoGuardado` em negocios/anuncios/diario/comunidade (quem pode é conferido no `match /guardados`: conta = o dono ou a
  moderação; os outros só `podeModerar`; dono devolve conta sempre e sanção só depois de `ate`); o dono NÃO edita esqueleto
  (`!ehEsqueleto()` no update dele). Esqueleto sem criadoEm/atualizadoEm não aparece em consulta ordenada; no Diário o painel
  e o perfil leem `where guardado == true` à parte. Usado por: conta.js (desativar/reativar, motivo conta), painel (sanção =
  `marcarConteudo` motivo sancao até o fim; `esconderItem`/`mostrarItem` em admin-base.js para negócio/publicação/denúncia/
  banir programa/má-fé; sem verificação = sem_verif; `mostrarItem` cai no jeito antigo se não houver guardado), Meus negócios
  (`avisarGuardado`: não edita), perfil (apagar escondida = esqueleto + guardado), Comunidade. Botão do painel (Publicações,
  só donos) "Guardar o que já está escondido" passa os itens antigos (`ocultoAte` no futuro sem guardado). **Agendadas:**
  `agendadas.js` (`agendar`, `minhasAgendadas`, `publicarAgendada` = cria `diario/{mesmo id}` com comRitmo + apaga a
  agendada, enquete com a mesma duração a partir de agora, reserva sem `NOVOS_PUB`; `publicarVencidas`; `moverAntiga` para a
  agendada antiga que estava no Diário). `agendadas/{id}` {autorId, quando (até 60 dias), dados, criadoEm}: só o autor. O
  Diário RECUSA `agendadoPara` na criação e no update só aceita `= request.time` (publicar agora a antiga). firebase.js, uma
  vez por sessão: `publicarVencidas` + `devolverVencidos`. **Sem servidor:** a agendada sai quando o autor abre o site depois
  da hora; desativação com data e suspensão voltam quando a pessoa entra depois da data (textos de conta-pagina/configuracoes
  trocados). Conta apagada: conta.js e limpeza-conta apagam `agendadas` e `guardados` (guardados por último). Teste
  `t-guardados.mjs` (21).
- **Regras de risco baixo (13/11/2026, PR depois do #208, MUDA REGRAS — não publicadas; 22 partes, 1139 testes):** seção D
  da `REGRAS-PENDENTES.md`. Avaliação: `autorConfere` (nome/foto = `perfis_publicos/{uid}` ou vazios; avaliacoes.js lê o perfil
  público antes). Perfil público só se apaga junto com o @ (`nicknames/{nick}` some na mesma gravação). Mensagem apagada de vez
  (10 min) exige a cópia em `conversas/{c}/apagadas/{id}` na mesma gravação (o create da cópia aceita a mensagem apagada).
  Suporte: e-mail do chamado = `request.auth.token.email` (sem diferenciar maiúsculas) e `ritmoOk('sup')` (até 5 novos por dia,
  `ritmo.sup`, SOS fora; suporte.js `comRitmo(..., "sup")` com reserva sem o contador). Verificação recusada: pedir de novo só
  30 dias depois de `analisadaEm`. Ficaram de fora (explicado): texto das figurinhas do Flash (limite de 1.000) e endereço de
  busca da corrida (é como os entregadores acham). Testes de regras: `comRitmoSup` abre a janela do ritmo e apaga depois.
- **Corrida só com a região, figurinhas seguras e 3 chamados nas regras (13/11/2026, PR depois do #209, MUDA REGRAS — não
  publicadas; 22 partes, 1157 testes):** (1) `corridas.origem/destino` = só a região (`aproximar` em entregas-comum.js: lat/lng
  com 2 casas, nome "Região de X"; regra `pontoAprox`) e o endereço exato em `corridas/{id}/privado/rota` {origem, destino}
  (`pontoExato`, gravado no mesmo lote; regra exige existsAfter). Lê: quem pede/recebe (já liam `privado`), quem paga e o
  entregador só depois de aceitar. Site: `lerEnderecos`/`comEnderecos` (entregas.js acompanhar e pedir de novo; entregador.js
  ao pegar o trabalho). (2) Figurinhas do Flash: `enqueteLimpa`/`caixaLimpa`/`contagemLimpa` (stories.js, `LIMPA_FIG`) só
  desenham texto; o que não é texto some; atividade avisa "não pôde ser lida". Teste `t-flash-figurinha-segura.mjs`.
  (3) `suporte_abertos/{uid}` {ids, ultimo, acao entrou|saiu, atualizadoEm}: entra um chamado da pessoa não encerrado; sai só
  encerrado ou que não existe (`get` de doc inexistente dá erro na regra: usar `existsAfter`); criar chamado (não SOS) e reabrir
  exigem `abertosOk()` (lista ≤3 com ele, na mesma gravação). suporte.js: `arrumarAbertos` (ao carregar: tira encerrados/
  inexistentes, põe os em andamento que faltam, 1 gravação cada), `gravarAbertos`, `emAndamento`, reserva sem a lista com as
  regras de antes. Conta apagada: limpeza-conta apaga a lista. Teste `t-suporte-limite.mjs`.
- **REGRAS PUBLICADAS por ele em 25/11/2026 às 01:55** pelo Cloud Shell (`deploy --only firestore:rules`, "Deploy complete!"):
  a versão de `_regras/firestore-publicar.rules` (11 partes, 133.633 de texto, "CABE" no medidor), com tudo desde 26/10 MENOS
  corridas/entregas, roubos/veículos e desaparecidos (guardados em `_regras/proxima-atualizacao.rules`, site em "Em breve").
  Aviso do deploy "Unused function: d3" = `pontoAproxOk`, que só as regras guardadas usavam (inofensivo; sai quando
  elas voltarem ou na próxima limpeza). Faltava ele: "Recalcular estrelas" e "Guardar o que já está escondido" no painel.
  Ele está pensando em SEPARAR a rede social (Ponte) da plataforma: opções explicadas (1 só o banco, 2 marca/entrada própria
  com a mesma conta — recomendada, Mensagens fica na plataforma —, 3 tudo separado).
- **Funções da Etapa A publicadas (25/11/2026, por ele, Cloud Shell):** `montarRankingDiario`, `conferirMensagem` e
  `apagarConta` no ar (junto com a `migrarFotos`; 4 funções). Na 1ª vez o Eventarc deu "Permission denied" na
  `conferirMensagem` (normal): esperar uns minutos e rodar o deploy de novo. A pasta `~/hf` do Cloud Shell divergiu do GitHub
  (o `git pull` falhou): usar `git fetch origin && git reset --hard origin/main` (é só pasta de deploy). PR seguinte ao #261:
  `FUNCOES_LIGADAS = true` (o "Responde rápido" só com `perfis_publicos.respostaServ`; some para todos até o servidor contar 3
  respostas de cada negócio). `t-perfil-negocio` grava `respostaServ`. Próximo combinado: corridas/entregas, roubos/veículos e
  desaparecidos pelo servidor (Cloud Functions) para caberem nas regras sem separar a Ponte (ele ainda não confirmou se isso
  substitui o "lançar só a Help agora").
- **Contadores pelo servidor (09/12/2026, mesmo PR #269, MUDA REGRAS — não publicadas; 11 partes, 1258 testes; texto
  129.686 → 125.828):** gatilhos `onDocumentWritten` em functions/index.js + `functions/contadores.js`: `contarEstrelas`
  (curtidas → diario_notas), `contarVotoEnquete`/`contarVotoAnonimo` (enquete_votos/enquete_anon → enquete_contas/{alvo}_{fatia},
  fatia do voto ou `fatiaDo` fixa pelo uid) e `contarVisitaNegocio` (neg_visitas → neg_stats; cria o dia com o donoId do
  negócio; dono não conta). Só conta o que tem `srv: true` (antes ou depois): o site antigo conta sozinho e não conta de novo.
  Cada evento uma vez: `servidor_eventos/{ev.id}` na mesma transação (TTL `expiraEm`, 7 dias; política de TTL opcional).
  Nota apagada de publicação que não existe não recria o resumo (a limpeza de contas agora apaga a publicação ANTES das notas).
  Site: `darEstrelas` (rede.js) grava só a nota com srv (nota de antes sem srv: update com srv e depois delete; recusado =
  jeito antigo com o resumo), `comEsperado`/`ajustarResumoLocal` mostram a nota nova por 20 s até o servidor contar; voto
  (`setDoc` com srv, reserva no lote antigo) e a tela soma o próprio voto se a contagem ainda não subiu (relê em 3 s);
  estat-negocio.js visita/ação com srv (reserva no lote antigo). conta.js e limpeza-conta não descontam o que tem srv.
  "Recalcular estrelas" = `moderacao` ação `recalcularEstrelas`. Regras: diario_notas, enquete_contas e neg_stats
  `write: false`; curtidas/votos/visitas exigem `srv == true` (resumoJunto, contaCerta, fatiaSobe e as contas do neg_stats
  saíram). Teste `t-contadores-servidor.mjs` (28). `t-diario` (2, perfil abre a lista) e `t-principais` (5) falham por
  telas que mudaram antes.
- **Região conferida (09/12/2026, print dele do Cloud Shell):** Firestore `(default)` em **southamerica-east1**, a mesma
  região das funções (`REGIAO`): nada a mudar. Storage continua em US-EAST1. **Help sempre pronto: RECUSADO por ele no deploy
  (10/12/2026, US$ 8,39/mês)** — `minInstances` saiu da função `help`; não religar sem ele pedir.
- **App Check preparado (09/12/2026, item 3, mesmo PR #269, sem regra nova):** functions/index.js `chamavel(nome, opcoes, fn)`
  no lugar de `onCall` em todas as 15 funções chamadas pelo site + `conferirApp` (exportada): `APP_CHECK` (`defineString`,
  `functions/.env` commitado = `anotar` desde 10/12/2026, a pedido dele: a 1ª publicação já anota) nao | anotar (log "app-check: chamada sem a prova do site") | exigir (failed-precondition
  "Recarregue a página"); `help` nunca é recusado. Site: firebase.js liga com `CHAVE_APP_CHECK` + `ReCaptchaEnterpriseProvider` (Fraud Defense, o
  reCAPTCHA clássico v3 foi descontinuado; chave Web "Help Floripa" `6Lf45kMuAAAAANkd9brN8OmQUIO49vJjvTMqj7Dk`, domínio
  helpfloripa.com.br, sem chave secreta; no Firebase: App Check → Registrar → Fraud Defense com o mesmo ID — REGISTRADO por ele em 09/12/2026; nada
  exigido ainda: falta mesclar o PR, olhar 1 semana em App Check → APIs e só então Exigir). nav.mjs zera a chave nos testes. Passo a passo em etapas (olhar 1 semana,
  depois exigir Firestore/Storage e funções): `_regras/APPCHECK-LEIA-ME.md`. Teste `t-appcheck.mjs` (7).
- **TTL conferido (10/12/2026):** política de TTL em `servidor_eventos.expiraEm` criada por ele pelo Cloud Shell (state ACTIVE).
- **Vigia do App Check (13/12/2026, PR depois do #277, sem regra nova):** App Check em "Monitorando" (13/12: Firestore 38%,
  Auth 49% verificados, subindo conforme as pessoas abrem a versão nova; NÃO exigir ainda). `app-check-vigia.js` (ligado pelo
  firebase.js, `appCheck = initializeAppCheck(...)`): pede a prova (`getToken`, 20 s); falhou = avisa a função **`appCheckFalha`**
  (onCall SEM conferir a prova; functions/appcheck-falhas.js: `servidor_appcheck/{dia de Brasília}` {total, comConta, semConta,
  app, motivos, paginas ≤40 chaves}, 1 vez por sessão e motivo; ação `ver` só dono/moderação, 14 dias) e, só com o Exigir ligado
  (`APP_CHECK_EXIGIDO` no firebase.js ou o banco recusa um `getDocFromServer` de `nicknames/__teste_app_check`), recarrega 1 vez
  (`hf-ac-recarregou` no sessionStorage, a página de cima na rede) e depois mostra `#hfAcAviso` "Atualize o app". Painel →
  Visão geral → bloco "App Check" (`blocoAppCheck`). Testes: `window.__hfTesteAppCheck = {falhar, exigido}`; `t-appcheck-vigia.mjs`
  (16, FUNCOES=1). `functions:appCheckFalha` publicada por ele em 14/12/2026 ("Deploy complete!").
- **Proteção de conteúdo "anti-print" (14/12/2026, PR depois do #278, sem regra nova; função `perfil` precisa de deploy):**
  pedido dele: opções 1 e 4, só para quem ativar, no site e no app. Configurações → Privacidade → "Proteger minhas fotos e
  publicações" (`#cfgProtegido`) → `perfis_publicos.protegido` (bool) pela função `perfil` (`salvar {protegido}`) + `dados.protegido`
  no rede.js. `protecao.js` (sem deps): `definirLeitor({nick, nome})` (o @ de quem VÊ, rede.js no `montar` e mensagens-app),
  `proteger(bloco, {midias, ativo})` (classe `.hf-prot` = some na impressão `@media print`, aviso no `body::before`; Ctrl/Cmd+P e
  Ctrl/Cmd+S avisam `.hf-prot-aviso`) e `marcar(el)` (span `.hf-marca` com SVG repetido "@nick · dd/mm" + "Help Floripa ·
  protegido", `pointer-events: none`). rede.js `protegerSe(uid, bloco, midias)` (lê o perfil, nunca no próprio). Ligado em: Diário/
  Explorar (`cartaoPost`: foto, vídeo, texto com imagem), perfil de outra pessoa (capa com marca, foto fora da impressão; grade;
  prévia ao segurar; lista de publicações; foto grande), Flash (visor: `quadro` + marca no `palco`), Vídeos (reels) e Mensagens
  (`protecaoConversa`: `#msgs` fora da impressão, fotos/vídeos da outra pessoa com marca, visualizador sem "Baixar" e com marca;
  vídeos com `controlslist=nodownload`). Print da tela não dá para bloquear no navegador (dito na tela). Teste `t-protecao.mjs` (19).
- **Vídeo em partes, Diário até 5 min, anti-trava e limite de arquivos (15/12/2026, PR depois do #283, sem regra do
  Firestore nova; MUDA storage.rules — publicar no console; funções conferirArquivoEnviado, conferirMensagem e perfil
  precisam de deploy):** pedido dele. **Flash:** vídeo de mais de 1 min vira vários flashes de até 1 min (até 10 = 10 min,
  200 MB): o arquivo sobe UMA vez e cada flash grava `midia` = link + `#t=início,fim&parte=N-T` (fragmento de mídia do W3C;
  não vai ao servidor, a regra do `midia` e `duracao ≤ 60` não mudam). `video-arquivo.js`: `partesDoVideo`, `comTrecho`,
  `trechoDe`, `ligarTrecho(v, url, aoFim)` (começa no início, para no fim e chama `aoFim`, fração da barra) usado no visor
  (stories.js) e no flash-negocio.js; "· parte 2 de 3" junto do horário; criador mostra `.flash-partes` "Vai em N flashes";
  menções só na 1ª parte; `gravar(..., { aviso })`. **Diário:** vídeo até **5 min** e 200 MB (`MAX_VIDEO_DIARIO`); mais
  que isso pergunta e abre o criador do Flash com o vídeo (`window.__hfFlashComVideo` → `novoFlashComVideo`). storage.rules:
  `diario` e `stories` com `video(200)`. **Anti-trava** (`anti-trava.js`, sem deps, copiado para functions/ no predeploy e
  no emulador.sh): `limparTexto` (tira controles de direção e invisíveis, no máx. 3 sinais por letra, ZWJ repetido, tags
  longas, quebras de linha > 200), `ehTrava` (quem envia: mensagem recusada com `AVISO_TRAVA`), `dimensoesImagem`/
  `imagemPerigosa` (> 20000 px de lado ou > 210 MP) e `arquivoPerigoso`. Ligado: Mensagens (enviar, editar não, mostrar
  `criarLinhaMensagem`, `nomeCurto`, `previaLista`, anexo de imagem), chat da equipe, Diário (publicar/editar, comentários,
  `comMencoes`, `nomeCurto`, título). Servidor: `conferirMensagem` limpa o texto (`limpaServ: true`), `perfil` limpa nome/bio,
  `conferirArquivoEnviado` apaga imagem-bomba (lê 256 KB das imagens) e **limite do dia por conta: 300 arquivos e 2 GB**
  (`servidor_arquivos/{uid}` {dia, n, mb}; equipe fora; registro no painel só no 1º recusado do dia; limpeza de conta apaga).
  Teste `t-video-partes.mjs` (19; precisa de `FUNCOES=1 ./emulador.sh` e ffmpeg; bucket `helpfloripa-61e0d.firebasestorage.app`).
  **PUBLICADO por ele em 15/12/2026:** PR #284 mesclado, `storage.rules` (`deploy --only storage`) e as funções
  conferirArquivoEnviado, conferirMensagem e perfil no ar.
- **Para depois (pedido dele em 10/12/2026: "anotar pra depois"):** sugestão 6 = medir o desempenho depois de publicar
  (tempo das funções no console, leituras/gravações por dia, custo da 1ª semana, % "Verificado" do App Check); sugestão 7 =
  ligar pagamento automático (Mercado Pago), notificações com o app fechado (push) e TURN das ligações quando ele tiver os
  segredos de verdade (hoje os 4 segredos estão como "pendente"). Lembrar quando ele voltar ao assunto.
  **PUBLICADO por ele em 10/12/2026 ~01:09:** 19 funções (as 13 novas + corrida, roubos, migrarFotos, apagarConta,
  conferirMensagem, montarRankingDiario, por causa do App Check "anotar"), PR #269 mesclado, regras publicadas (97.152 de texto; o medidor
  mostrou 137.550 porque media uma cópia velha em `_regras/medir/` — corrigido, agora mede o firestore-publicar.rules) ("Deploy complete!"; aviso "Unused function: A" = `par()`, já tirada do firestore.rules: 97.089, publicar na próxima vez).
  Help SEM cópia sempre ligada (ele recusou os US$ 8,39/mês no deploy).
- **Agendadas e escondidos na hora certa (13/12/2026, mesmo PR #274, sem regra nova; 1 índice novo, agora 33):** item 3 da
  `REGRAS-PENDENTES.md`. Função agendada **`horaCerta`** (a cada 5 min; `horaCertaAgora` só no emulador) em
  functions/hora-certa.js: (1) `agendadas` com `quando` vencido → entra COMO O AUTOR (`createCustomToken` + SDK do navegador
  `firebase@10.12.2` em functions, `signInWithCustomToken`, fetch com Referer do site) e chama o MESMO `publicarAgendada`
  (agendadas.js e ritmo.js copiados no predeploy/emulador.sh) → passa pelas regras do Diário e pelo limite diário; autor
  suspenso/banido/desativado/exclusão = espera; recusa = `servidor_agendadas/{id}.n` (máx. 5, depois fica para o aparelho);
  limite diário = próxima rodada. Motivo: o `dados` das agendadas NÃO é conferido pelas regras ao guardar, então publicar
  como administrador deixaria passar agendada adulterada. (2) `guardados` motivo sancao|conta com `ate` vencido (índice
  motivo + ate) → `devolver` do moderacao.js; sanção renovada = atualiza o `ate`; conta desativada = vira motivo conta;
  exclusão pedida = ate null; conta livre = tira `usuarios.desativacao` e `perfis_publicos.desativadaAte`. Precisa, uma vez,
  da permissão Service Account Token Creator na conta de serviço das funções (passos em `_regras/LEIA-ME.md`).
  Teste `t-hora-certa.mjs` (13). `t-guardados` "Publicar agora" falha também antes.
- **PR #274 mesclado por ele em 13/12/2026** (pedido do chat, horaCerta, cartões do chat). Falta ele publicar funções
  `pedidos`/`horaCerta` + índices, a permissão do token (gcloud) e as regras (9 partes).
- **Medir desempenho (sugestão 6, 13/12/2026, PR depois do #274, sem regra nova):** `_regras/medir-desempenho.py [dias]`
  (Cloud Shell; Cloud Monitoring + Logging pelo token do gcloud, só leitura): Firestore read/write/delete_ops_count por dia
  (reserva read_count) com % da cota grátis, `run.googleapis.com/request_count` por função (2xx × 4xx/5xx),
  request_latencies p50/p95, billable_instance_time, Storage sent_bytes_count, registros "app-check: chamada sem a prova" e
  custo aproximado (preços nas constantes do topo). `--demo` = dados de mentira. NÃO testado contra o projeto de verdade
  (daqui não há acesso): se alguma parte disser "Não deu para ler", ajustar o nome da métrica.
- **Revisão depois do deploy de 13/12/2026 (PR #275, MUDA 1 REGRA — não publicada; 9 partes, 1243 testes):** funções `pedidos` e
  `horaCerta` + índices publicadas por ele em 13/12 (precisou `cd functions && npm install` no Cloud Shell: o pacote `firebase` é
  novo) e a permissão do token dada. Achados: (1) `guardaOk` não conferia `ocultoPelaEquipe`: o dono "guardava pela conta" um item
  que a equipe escondeu no jeito antigo (só ocultoAte) e devolvia sem a marca (e a horaCerta devolveria sozinha) → regra exige
  `antes.ocultoPelaEquipe != true`; (2) um presente de produto virava vários pedidos (a função só confere `aceito`) → `pedidos`
  grava `presentes.pedidoChat` na mesma transação e pedir de novo devolve o mesmo cartão. TTL de `servidor_eventos.expiraEm` no
  `firestore.indexes.json` (o deploy não pergunta mais se apaga).
  **PR #275 mesclado e PUBLICADO por ele em 13/12/2026 ~14:50:** `functions:pedidos` + regras (9 partes, 103.681 de texto,
  "Deploy complete!"). Tudo do item 1 ao 4 da `REGRAS-PENDENTES.md` está no ar (Social Seguidores/Amigos, pedido do chat, horaCerta
  com a permissão do token, cartões do chat).
- **Votos dos comentários e arquivos do Storage conferidos (13/12/2026, PR depois do #276, MUDA REGRAS — não publicadas;
  9 partes, 104.004 de texto, 1252 testes):** pedido dele (os 2 itens que sobravam na `REGRAS-PENDENTES.md`).
  `comentario_votos` ganhou `autorId` (autor do comentário, conferido) e `srv: true`; leitura só de quem votou, do autor e
  da moderação (consulta do autor: `where autorId == eu`). Contagem em `comentario_contas/{comentarioId}` {n0..n3}
  (qualquer conta lê, ninguém grava) pelo gatilho `contarVotoComentarioEnq` (contadores.js `contarVotoComentario`); rede.js
  `enqueteComentario` lê o próprio voto (get) + a contagem. "Recalcular estrelas" também reconta (`recalcularVotosComentarios`)
  e completa votos antigos com autorId/srv. **Storage:** `functions/conferir-arquivo.js` + `conferirArquivoEnviado`
  (onObjectFinalized, bucket `helpfloripa-61e0d.firebasestorage.app` fixo, região us-east1): lê 1024 bytes, image/* = JPEG/
  PNG/WebP, video/* = MP4/MOV/WebM/Ogg/AVI/MPEG, audio/* = MP4/WebM/Ogg/WAV/MP3/AAC/FLAC/AMR, PDF = "%PDF-"; senão apaga e
  grava admin_log `arquivo_recusado` (por "servidor"). Teste `t-coment-votos-arquivos.mjs` (31); t-storage, t-video,
  t-coment-ricos e testes-storage passam (fotos/vídeos/áudios do site não são apagados).
  **PUBLICADO por ele em 13/12/2026 ~18:40:** funções contarVotoComentarioEnq, conferirArquivoEnviado e moderacao, PR #276
  mesclado, regras publicadas e "Recalcular estrelas" apertado. A função do Storage precisou, uma vez, de
  `gcloud projects add-iam-policy-binding helpfloripa-61e0d --member=serviceAccount:service-1011152435942@gs-project-accounts.iam.gserviceaccount.com --role=roles/pubsub.publisher`
  (o Firebase não conseguiu dar sozinho); limpeza das imagens em us-east1: 1 dia. Nada mais aberto na REGRAS-PENDENTES.md.
- **Auditoria técnica de 8 partes (22/12/2026, PDFs dele; commit auditado b8a877a0; PR depois do #324, sem regra nova;
  deploy de planos, pagarPlano, webhookMercadoPago, corrida e appCheckFalha):** cada achado conferido no código.
  **Corrigido:** (1) pagamentos.js: só pedido `pendente` liga plano; dinheiro fora de hora = `planos_pedidos.ocorrencias.{pagamento}`
  {motivo encerrado|duplicado|manual|valor|negociacao|estorno, valor, meio, em, situacao aberta|devolvida|conferida} (painel → Planos
  → "A resolver", `planos` ação `resolverOcorrencia`, só donos; aviso à pessoa 1×); cancelar/recusar/ativar à mão cancela o Pix no
  Mercado Pago (`cancelarPixMp`). (2) `pagar()` em pagamentos.js: chave de idempotência do servidor guardada antes de cobrar
  (`mpTentPix`, `mpCartao` trava 90 s; cobrança sem resposta é procurada em `/v1/payments/search` antes de cobrar de novo; cartão em
  análise bloqueia outra cobrança); `planos.pedido` em transação. (3) `segredoServe`: segredo do webhook vazio/curto/"pendente"
  = recusa tudo (503). (4) corridas: conta dos 3 abertos dentro da transação. (5) `appCheckFalha`: 20 por endereço/10 min (memória, por
  cópia) e 3000 por dia. (6) firebase.js: Auth e banco na hora; Storage por fora em **`window.firebaseStoragePronto`** (quem usa o
  Storage espera por ela; `ligarStorage`/`salvarImagem` no rede.js). (7) Avaliação por pedido: ids fixos `av_{id da mensagem}` em `pedidos`
  e na mensagem, `avaliacaoJaPedida(m, titulo)`, botão "Pedir avaliação ao cliente" no pedido entregue que ficou sem. (8) Sair da
  conta apaga as cópias do aparelho (`limparAparelho` em confirmar.js: mensagens, fotos e, pela marca `hf-limpar-banco` lida no
  firebase.js, o banco; notas ficam). (9) `rodar-tudo.sh` refeito (falha de verdade, `prova`, logs em saida/logs) e
  `.github/workflows/testes.yml` em cada PR. Também: cartão/Pix reserva da condição especial cobravam o preço da tabela na tela; texto
  do painel dizia que sem `papel` a pessoa era dona. **Não era brecha:** lista de negocios/anuncios/comunidade (escondido = esqueleto,
  `guardados`; teste novo para as 4 coleções); links com token do Storage. **Fica para depois:** cabeçalhos HTTP/frame-ancestors (GitHub
  Pages não deixa; Cloudflare Pages), App Check "exigir", estorno pela API. Comissão: já decidido, vale o site (sem comissão).
  Atenção: aspas dentro de texto com aspas quebram o módulo e o `node --check` não pega (conferir com acorn). Testes
  `t-pagamento-dobro` (32), `t-pagamento-painel`, `t-aval-pedidos`, `t-storage-lento`, `t-sair-limpa`, `t-appcheck-limite`.
- **App Check (print dele, 21/12/2026, ainda NÃO exigir):** Firestore 100%, Authentication 99%, Storage 75% verificados. Sem a prova
  hoje: ligação nativa do app (falta Play Integrity), horaCerta (SDK do navegador no servidor) e função `entrar` (REST do Auth). Resolver isso e achar
  a origem dos 25% do Storage antes de exigir; combinado fazer junto da etapa do app.
- **Varredura das regras, item 1 (22/12/2026, PR #359, regras PUBLICADAS por ele em 22/12/2026; 9 partes, 1299 testes):** pedido dele: "um de cada,
  com análise bem detalhada" → um item por PR, na ordem de `_regras/REGRAS-PENDENTES.md` (8 itens provados no emulador; **não escrever os furos abertos em
  arquivo do repositório, que é público**). Conversa: resumo, `atualizadoEm`, `contexto`, `mensagemFixada` e `falaram` só por quem pode mandar mensagem agora
  (`podeEscrever`: e-mail, sem sanção, solicitação aceita ou pendente sua); hora sempre a do servidor; conversa nova nasce com resumo vazio; marcas só
  data/sim-não/nada (`minhaMarca`); fixada tem que existir e bater com o texto (`fixadaOk`); editar e reagir não valem com bloqueio ou suspensão.
  **Atenção: a versão minificada gasta MAIS expressões que o `firestore.rules`**: passou no arquivo e estourou 1.000 na publicada. Rodar SEMPRE o testes-regras nas
  duas (`node testes-regras.mjs ../_regras/firestore-publicar.rules`) e passar `mudou()` pronto por parâmetro (`conversaMudaOk(m, d, a)`).
- **Varredura das regras, item 3: limite diário (22/12/2026, mesmo PR #360, MUDA REGRAS — não publicadas; 9 partes, 1345 testes com os arquivos do #362):** `ritmo/{uid}` ganhou `ultimoItem` (mensagem =
  "conversa/id", o resto = id) + `itemEm` (agora): a regra `ritmoOk(tipo, item)` só aceita o item escrito ali. Quem grava é o `comRitmo` (o 1º item do lote na coleção do tipo; com as
  regras de antes cai sozinho no contador antigo). **Gravação nova que conta no limite = UM item por `comRitmo`.** O resumo da conversa (`ultimaMensagem`, remetente, `atualizadoEm`) vai no
  MESMO envio da mensagem (`resumoComMensagem`; editar a última só corrige o texto). O site antigo vale até **06/01/2027** (`ritmoAntigoVale`), depois fecha sozinho; `horaCerta` precisa
  estar publicada com o ritmo.js novo antes disso. Testes: `HF_ESTRITO=1 node testes-regras.mjs` = depois da data (rodar os dois modos, nas duas versões); `t-limite-diario.mjs`.
  **Próximos:** item 4 (ligações) e, pedido dele, a lista do Help "perto de você" pelo servidor (item 9 da `REGRAS-PENDENTES.md`).
- **Varredura das regras, item 7: item escondido pela equipe (23/12/2026, PR depois do #370, MUDA REGRAS e as funções negocios e moderacao — não publicadas; 9 partes, 1454
  testes; sem app novo):** perfil de negócio escondido pela equipe não se apaga (o id é fixo, `uid_tipo`, e a pessoa criava outro no lugar); o guardado da equipe fica mesmo sem o
  perfil e a função `negocios` recusa criar por cima. `gravarSe` (functions/negocios.js): grava em transação, senão uma edição no mesmo instante devolvia o conteúdo para dentro do
  esqueleto. **Gravação nova do servidor num item que pode ser escondido = conferir `guardado` DENTRO da transação.** Publicação fora do ar não recebe comentário, estrela, salvar
  nem republicar (`pubNoAr`); perfil de negócio fora do ar não abre conversa direta (vira solicitação). Suspensão renovada: o prazo antigo do guardado não vale. A suspensão agora
  esconde também os anúncios da Comunidade; sanção tirada com a conta desativada pela pessoa passa os guardados para o motivo "conta" (ficavam presos). O dono continua podendo
  apagar publicação, anúncio de imóvel e da Comunidade escondidos (decisão antiga).
- **Limites por dia no servidor (01/01/2027, pedido dele: "limites anti-spam onde der"):** `functions/limite-dia.js`, contador em `servidor_limites/{uid}`: criar e mudar negócios e imóveis, avaliações e respostas, perfil, corridas e cadastro, veículos, mensagens do suporte, pedidos de plano; seguir (200) e vínculo (30) são desfeitos pelos gatilhos `pushSeguidor` e `pushSocial`. Sem regra nova. Teste `t-limites-dia.mjs`.
- **Limite por dia de curtidas, salvar, republicar e denúncias (01/01/2027, pedido dele):** contador à parte do das mensagens (`ritmo_rede`), cada ação soma 1 na mesma gravação e diz qual item foi; trocar a nota ou a reação também conta, tirar nunca é barrado. Salvar confere antes (`cabeNoDia`), porque a lista de salvos fica na conta. Com as regras de antes a página grava como antes e lembra por 1 hora. A limpeza de conta apaga `ritmo` e `ritmo_rede`. Testes `t-limite-rede` e `testes-regras` (41 novos).

- **Regras recusadas: "too complex to compile" (01/01/2027, print do dono):** ao publicar os limites da rede (#450), o Firebase reclamou de funções demais no mesmo nível (74; a versão de antes tinha 71). Não é o limite de 256.000 bytes. `_testes/descer-funcoes.py` (último passo do `preparar-publicacao.sh`) leva cada função usada por até 3 partes para dentro delas: 30 no nível geral, mesma lógica; o passo falha se passar de 40. O emulador NÃO acusa esse limite, só a publicação. O número exato do Google não é documentado.

- **Conferência antes de publicar (01/01/2027):** as 380 permissões da versão nova e da recusada são iguais, comparadas uma a uma; fora os limites da rede, iguais às que estão no ar. 32 testes de tela e de funções com a versão publicada no emulador. `t-republicar` procurava a frase antiga do aviso. Link com `#%` não trava mais as institucionais no app.

- **Biblioteca do Firebase nas funções: 10.12.2 → 13.5.1 (01/01/2027):** só a `horaCerta` usa (entra como o autor para publicar agendadas). Zerou a falha crítica e as 6 altas do `npm audit`; sobram 8 moderadas do pacote `uuid`, dentro do `firebase-admin` 13 (o conserto pede o 14, mudança grande para as 48 funções; o uso com defeito não existe no nosso código). De quebra: a versão antiga ignorava o endereço que a `horaCerta` manda ao entrar (Referer); a nova manda. Funções no ar conferidas uma a uma: 26 com endereço, mais 20 automáticas (só `firebase functions:list` mostra) e 2 que só existem para teste (`horaCertaAgora`, `montarRankingAgora` respondem 404 de propósito). Nenhuma função foi retirada do código desde 27/10/2026.

- **Proteção contra embutir em todas as páginas (01/01/2027, sim do dono; só HTML, sem regra nem função):** a antiga escondia a página por script, então num quadro com os scripts desligados ela aparecia; `rede.html` e `link.html` não tinham nenhuma. Agora a página nasce escondida (`<style id="hfSoSozinha">`) e o script só tira o estilo sozinha na janela, na rede (`__hfShell`) ou, em Mensagens, Notas, Suporte, Ajuda, Configurações e leitura dos termos, num quadro do próprio Help Floripa. Sem JavaScript as páginas ficam em branco (já não funcionavam). Teste: `t-sem-embutir.mjs`, 46 páginas × 4 quadros (43 falhavam antes).
