# Histórico: Situação geral, decisões, pendências e ideias guardadas
<!-- Não ler inteiro: python3 .claude/skills/economia/economia.py buscar "palavra" --area geral -->

## Situação (13/10/2026)
- Etapa 1 (PR #27), Etapa 2 (PR #28) e Etapa 3 (PR #29): **mescladas**.
- **Para o próximo chat (20/10/2026):** PRs #61 e #62 (verificação e trava do selo) mesclados. Regras com tudo desde
  13/10 (Diário, Flash, enquetes, suporte, verificação e trava do selo) **ainda não publicadas**: 12 partes em `_regras/`
  (321 testes). Depois de publicar: "Recalcular estrelas" no painel.
- **Para o próximo chat (20/10/2026, fim do dia):** PRs #64 (manutenção), #65 (Meus negócios), #66 (campos novos +
  estatísticas dos negócios) e #67 (testes atualizados) **mesclados**. Os 43 testes `_testes/t-*.mjs` passam com as regras
  do main (`t-flash3`/`t-voltar` às vezes falham com o emulador lento: rodar de novo). `nav.mjs` tem `garantirImagem()`.
  Regras com tudo desde 13/10 **ainda não publicadas**: 12 partes em `_regras/` (358 testes). Depois de publicar:
  "Recalcular estrelas" no painel. O aviso de manutenção (`manutencao.js`) está LIGADO (`ATIVO = true`).
  Dica: não usar `pkill -f` com nome de teste (mata o próprio shell); reiniciar o emulador se as regras parecerem velhas.
- **Para o próximo chat (22/10/2026):** PRs #76 a #79 **mesclados** (otimização nacional, busca/região, suporte nacional,
  canais da equipe + logo WebP + lupa do celular). Regras com tudo desde 13/10 **ainda não publicadas**: 14 partes em
  `_regras/` (550 testes). Depois de publicar: "Recalcular estrelas" no painel e criar os 5 índices (`_regras/INDICES-LEIA-ME.md`).
  Etapas que ainda faltam da lista nacional: 2) otimização do Diário, perfil e Mensagens; 3) mapa/endereços com mais capacidade
  que o Nominatim; 4) Pix automático (Mercado Pago, precisa do Blaze); 5) material do que não é programação (advogado, regras de
  publicidade dos conselhos de saúde, roteiro de teste no celular). Storage: lembrete em 26/10 (trig_0125yEkm2exoQLsnzU4hmT8s).
  Respondido por ele (22/10): os 30 dias grátis são só para quem ASSINA (primeira assinatura: dias do período pago + 30 de
  bônus; depois segue normal, renovando pelo preço do plano). É o que já está feito (`primeiraAssinatura`/`DIAS_BONUS`). Emulador: depois que o contêiner reinicia, subir de novo
  (`setsid nohup ./emulador.sh` e `setsid nohup node servidor-csp.mjs`) e rodar `node seed.mjs`.
- **As 5 etapas estão concluídas.** Próximos passos são as pendências abaixo (só ele pode fazer) e o que ficou
  para depois.
## Como as coisas funcionam (para não redescobrir)
- `endereco.js`: Estado, Cidade do IBGE (`municipios/{UF}.json`, com população para ordenar sugestões), CEP
  (ViaCEP), `resolverCidade()` para textos antigos, `camposEndereco()` (componente), `textoCidade()`.
- CSP: cada página tem a sua em `<meta>`; `fetch` de `data:` é bloqueado (connect-src).
- `versoes.py` agora falha se o mesmo módulo for importado com `?v=` diferentes (arquivo novo fica fora da troca).
- `scripts/limpeza/converter-cidades.mjs` + workflow manual "Converter cidades" (simula por padrão).
- **DECIDIDO por ele (25/11/2026): OPÇÃO 2** — a Ponte vira marca/entrada própria, mesma conta, banco do Firestore
  separado (banco nomeado, ex. `ponte`, com regras próprias); Mensagens, negócios, planos, Help e painel ficam na
  plataforma; continuam ligados (perfil de negócio na Ponte, Flash leva ao negócio, respostas vão para o Mensagens).
  Conferido: só UM banco por projeto tem a cota grátis (o 2º paga desde a 1ª leitura; o Blaze já está ligado).
  Regras de um banco provavelmente não leem o outro (conferir no emulador): equipe, sanções, bloqueios, verificação,
  perfis_publicos, nicknames, pref_publicas e relacoes precisam de CÓPIA no banco da Ponte por Cloud Function.
  **Ajuste dele (25/11/2026): a PONTE fica no banco atual `(default)` (o que tem a cota grátis, porque gasta mais) e a
  PLATAFORMA (Help) vai para o banco novo** (ex. `help`): negócios, anúncios, planos/pedidos/negociações (+ functions de
  pagamento), conversas/mensagens/chamadas, suporte, painel/equipe, avaliações/reclamações/queixas, neg_stats/visitas,
  presentes, sos/pets, locais_vivos, verificações, denúncias. Ficam no (default): contas (usuarios, perfis_publicos,
  nicknames, pref_publicas, relacoes, bloqueios, admins, sancoes) e todo o social, inclusive Comunidade (está na barra da
  rede); as contas/equipe/sanções/bloqueios são COPIADOS para o banco da Help por Cloud Function.
  Etapas propostas (com os lados trocados): 1) regras separadas + cópias por Cloud Function (nada muda para as pessoas); 2) site lendo/gravando
  o social no banco novo (`getFirestore(app, "ponte")`) e Functions do social com `database: "ponte"`; 3) migração dos
  dados (botão no painel, como o migrarFotos) numa janela curta; 4) entrada/marca/app da Ponte; 5) corridas, roubos e
  desaparecidos voltam às regras da plataforma; 6) testes gerais. **Pendente dele:** onde fica a Ponte (pasta
  helpfloripa.com.br/ponte = mesma sessão; domínio próprio = outro site e login de novo, ou passagem automática por
  Cloud Function), nome final/ícone e se quer app nas lojas.
- **NOVA DECISÃO dele (25/11/2026, depois da opção 2): LANÇAR SÓ A PLATAFORMA HELP FLORIPA AGORA; a rede social (Ponte)
  fica para concluir depois.** Proposta minha (ainda SEM resposta dele, não começar antes):
  1) a Ponte fica guardada com "Em breve" (como as corridas: `em-breve.js`); 2) as regras sociais saem das regras publicadas
  e ficam guardadas (como `_regras/proxima-atualizacao.rules`) → sobra espaço e **corridas, roubos e desaparecidos voltam
  já**, SEM banco novo; 3) quando a Ponte for lançar, ela ganha um BANCO NOVO começando do zero (dados sociais de hoje são
  quase todos de teste: nada para migrar) — isso inverte o "Ponte no (default)" combinado antes; a cota grátis vale no
  máximo ~US$ 3/mês, não compensa mudar o banco da plataforma; 4) mesmo repositório (não precisa criar outro; só com
  domínio próprio da Ponte: Cloudflare Pages publica os dois sites do mesmo repositório).
  **Tabela que mandei para ele confirmar o que fica no ar:** FICA = Início, vitrines (Freelances, Delivery, Shopping,
  Imóveis, Saúde, Automotivo), Meus negócios, planos, Mensagens e ligações, Suporte/Ajuda/painel, avaliações/reclamações,
  Perfil simples (foto, nome, cidade, negócios; sem publicações/Flash/destaques), Help, pets, presentes. PONTE DEPOIS =
  Diário, Flash, Explorar, Vídeos, Meu diário (Social/duo), enquetes, seguidores. **Perguntas abertas:** Comunidade (fica na
  plataforma, sem o Mural?), seguidores/Social (o Help usa o Social para avisar; sem ele = contatos de fora, perto e equipe)
  e se a barra de baixo da rede sai (Mensagens e Perfil pelo menu/topo). Com as respostas: UM PR = esconder a Ponte,
  enxugar as regras e trazer corridas/roubos/desaparecidos de volta (medir com `_regras/medir-regras.py`).
- **Repositório Uni-lux/Ponte- (25/11/2026, pedido dele):** cópia inteira deste repositório (histórico completo, até o
  merge do #260, commit 4b9e5f2) enviada para `Uni-lux/Ponte-` na branch `ccr-72f55b31-5i29m2` (virou a principal, o repo
  estava vazio). Por enquanto é idêntico: mesmo projeto do Firebase (`helpfloripa-61e0d`), vitrines, painel e tudo. Os dois
  andam separados daqui em diante (mudanças aqui NÃO vão sozinhas para lá). Antes de ligar o GitHub Pages no Ponte-: tirar ou
  trocar o `CNAME` (aponta para helpfloripa.com.br). Isso muda o item 4 da proposta acima ("mesmo repositório"): perguntar a
  ele se a Ponte passa a ser desenvolvida no Ponte- (e o que sai de cada lado). A proposta "lançar só a Help agora" continua
  sem resposta dele.
- **COMECE POR AQUI (01/01/2027):** a revisão por área (etapa 4) terminou e os PRs #432 (aviso de download) e #433 (Início como aba) estão no ar. **Ele disse que publicou em 01/01/2027, num comando só:** `apagarConta`, `moderacao`, `montarResumoPainel`, `resumoPainel`, `documentos`, `horaCerta`, `perfil`, `planos`, `roubos`, `suporte`, `entrar` e `emailConta` (sem print do resultado). **Reclamações nacionais publicadas por ele em 01/01/2027:** índices (print: "Deploy complete!") e as 5 funções (ele confirmou, sem print). Falta ele conferir a busca por nome de negócio. Nada mais esperando publicação.
  **06/01/2027:** o jeito antigo do limite diário e da lista do Help fecha sozinho nas regras (`ritmoAntigoVale`). Se depois disso alguém relatar "não publica", "não envia" ou agendada que não saiu: conferir a versão aberta no aparelho e a `horaCerta`.
  **Próximo, na ordem:** (1) ele testa o APK 111 (https://github.com/Uni-lux/HelpFloripa-site-/actions/runs/52295761340) e manda os prints de uma vez: Início, barra de baixo, menu, download, ligações, câmera, Flash, Help, presentes e corridas (o #433 só foi testado no navegador); (2) etapa 5: TURN do Cloudflare (`TURN_LIGADO`) e Mercado Pago (`PAGAMENTO.automatico`), com os segredos só no Cloud Shell; (3) antes de abrir: advogado (Termos, Privacidade, endereço com o CNPJ, corridas de passageiro), foto da ponte no Início, preços do Pro/Premium e tarifas das corridas, Play Console. Eu: proteção contra embutir nas 39 páginas (etapa 7; **perguntei em 01/01/2027 se já posso começar e ele ainda não respondeu**) e os testes velhos `t-app-navegacao` (config), `t-mensagem-perfil` (solicitação), `t-um-toque` (Meu diário) e `t-perto` (fim).
- **ONDE PARAMOS (25/12/2026):** etapa 4 do roteiro (revisão por área). Áreas 1 (acesso e institucionais) e 2 (Início e vitrines)
  prontas e no ar (PRs #389 a #391). **Tudo pronto em 28/12 (painel da equipe foi a última). O Diário, o Explorar, a Comunidade e o perfil e o Meu diário de outra pessoa e as Notificações estão prontos (também no app); tudo pronto. A área 3 (Meus negócios e planos) também, em 27/12.** Regras e `functions:apagarConta` publicadas em 25/12; as de 26/12 (PR #404) também, em 27/12.
  **O que já é NATIVO no app (desenhado pelo Android):** abertura com a ponte; ligações de voz e vídeo (tocando, em andamento, minimizada, janelinha) e todas as notificações;
  câmera e galeria; gravação de áudio; receber "Compartilhar" de outros apps; localização ao vivo com a tela apagada; atalhos do ícone; **Mensagens** (lista, aba Chamadas,
  conversa, emojis e figurinhas); **o Diário**, **o Explorar** e **a Comunidade**; **o Perfil** e **o Meu diário** (o seu e o dos outros); **Configurações da conta**; Notas, Suporte, Notificações, Meus negócios, Presentes e Help.
  **No estilo do app, mas ainda página:** Flash (visor) e Vídeos, entrar/criar conta/senha, institucionais, Início, as 6 vitrines, Configurações das mensagens e Editar perfil.
  O painel da equipe é página, já revisado. O formulário de publicar fica na página de propósito.
  Tela nova no app = `ligarTelaNativa` + `TELAS` (telas-nativas.js): não pede APK novo.
  **Início e vitrines ANTIGOS guardados (pedido dele, pode querer voltar):** `_guardado/inicio-vitrines-antes-25-12-2026/` (fotos, páginas, LEIA-ME e `voltar.py`, testado). Não reverter o PR #391.
  **1. Perguntar logo de cara:**
  (00000000000) No Perfil: um toque já basta (Configurações, diário, segurar a foto e as publicações, duo)? Suporte, Notas e Configurações do Flash ficaram bons?
  (0000000000) APK do PR depois do #405: da câmera para o editor ficou direto, sem o Diário no meio? O "+" do Seu flash abre a câmera? A resposta em cima do balão agradou?
  (000000000) APK do PR #405: as abas do Diário pararam de engasgar? O baralho no dedo ficou bom? O voltar cai direto na conversa?
  (00000000) Editor do Flash do app (PR depois do #400): arrastar, pinça, texto com o teclado, pincel e publicar ficaram bons no celular? A imagem publicada saiu igual à da tela?
  (0000000) APK do PR #398: o Diário no app ficou bom (rolar, vídeo, dois toques)? O duo ainda pisca? O gesto nas abas de cima agradou? E o gato com a lua ao lado de "Uni" (mandei só a prévia): quer?
  (000000) Toque em Conexões, barra de baixo, selo, vídeos e fotos do duo (PR depois do #392): ficou certo no celular? O Perfil ainda aparece rapidinho nas Configurações?
  (00000) APK do PR #391 (https://github.com/Uni-lux/HelpFloripa-site-/actions/runs/51853558356): a ponte aparece ao abrir, no lugar da tela preta? Do Início para o Diário e o Perfil ficou
  mais rápido? O Início e as vitrines ficaram bons?
  (0000) As telas do app estão ligadas para todos desde 25/12/2026: ficou bom em outros celulares?
  (000) No celular (APK do #377), a foto da pessoa aparece na notificação? As mensagens chegam mais rápido? Arquivar dentro da conversa ficou certo?
  (00) Chamadas: o dono testou o #375 em 23/12 e "tudo passou". Falta ele testar o PR seguinte (botões na janelinha, arrastar para desligar, Ligar de volta direto).
  (0) PR #373 (câmera). No celular: foto e vídeo com filtro, vídeo com som, e a câmera de frente ficaram bons?
  (b) **Como foi o APK do #365 no celular?** (https://github.com/Uni-lux/HelpFloripa-site-/actions/runs/51225276172). O mais importante: as fotos chegam na publicação
  (3 fotos) e no flash (2)? Também: vídeo segurando o botão, "Só texto", desistir no meio, "Como chegar" numa vitrine.
  **2. Sem resultado de teste num celular de verdade** (se ele relatar problema, começar por aqui): ligações (alto-falante, toque, "ativo" depois de desligar, vídeo com o
  celular bloqueado e sem "Não perturbe": causa NÃO reproduzida, só hipóteses corrigidas no #363), galeria e câmera do app, "Compartilhar" de outros apps, gravação de
  áudio e localização com a tela apagada. As telas nativas rodam no Android virtual daqui; a página dentro do app não.
  **3. Próximo trabalho:** etapa 5 do roteiro; as varreduras das regras e a etapa 2 do roteiro já foram feitas. Itens nativos combinados: todos programados. Ideias não combinadas: links do site abrindo no app, digital/rosto, widget, iPhone.
  **4. Depende dele:** segredos do TURN (`TURN_LIGADO`; sem ele parte das ligações no 4G falha), App Check do app quando estiver na Play (`APP_CHECK_APP`), declarações no
  Play Console (ligação, microfone, câmera, localização e acesso a fotos e vídeos), confirmar os deploys de `entrar` e `emailConta`, DMARC para quarantine.
  **5. Não refazer/não propor:** formulário de publicar em Java (dois modelos), páginas de acesso numa coluna só no
  computador (ele escolheu duas colunas). As outras 39 páginas recebem a proteção contra embutir só na etapa 7.
  **Limite conhecido:** o link da cidade no perfil ainda abre o Google Maps. PRs abertos de outros chats: #286 (tem código; conferir se ainda vale), #272, #270, #119 e
  #105 (só notas, podem ser fechados por ele).
**AO COMEÇAR O PRÓXIMO CHAT (pedido dele em 13/11/2026): trazer logo de cara a listinha do que falta corrigir nas
regras: `_regras/REGRAS-PENDENTES.md` (atualizada em 22/12/2026).**
**ROTEIRO EM ORDEM (18/12/2026, pedido dele): `_regras/LISTA-DO-QUE-FAZER.md`** — etapas 1 Arrumar a casa → 2 Conferir o
que está no ar → 3 Decisões → 4 Revisão por área (11 áreas, ordem do público para o interno) → 5 Ligar o que depende de
segredo → 6 App Android → 7 Abrir e divulgar, + manutenção e guardado para depois. Ao começar um chat, dizer em que
etapa estamos e seguir a ordem: uma etapa por vez, um PR por área. Marcar [x] quando ele confirmar.
## Lista de prioridades a fazer (pedida por ele em 29/10/2026 — lembrar e propor quando der)
Junta a lista do PR #119 (melhorias do Diário que ficaram de fora do PR #118) com o que faltou nos PRs #120 e seguinte.
**Só ele pode fazer:**
1. **Publicar as regras** (11 partes em `_regras/` pelo `preparar-publicacao.sh`, 1217 testes + 20 guardados; corridas, roubos/veículos e desaparecidos ficaram para a próxima atualização; inclui os desaparecidos (`desaparecidos`, `pistas_desap_autoria`); inclui os veículos (`veiculos`, `veiculos_venda`, `ocorrencias.veiculo`); inclui ✓✓ entregue e áudio ouvido (`conversas.entregueEm/ouvidos`); inclui o modelo da galeria do Salão (`pref_publicas.salaoModelo`); inclui o Salão (`momentos`); inclui a memória do vínculo (`vinculos_retrato`); inclui o duo em gaveta (`duoCapa` gaveta/gaveta-fixa); inclui os links do perfil (`contatos_perfil`, 9 redes, Todos/Seguidores/Amigos), pronomes e profissão; inclui o que aparece no perfil (`pref_publicas.perfil`); inclui Notas, SOS em etapas e vale-presente; inclui as solicitações de mensagem e os negócios marcados no Flash; inclui SOS, roubos, RG do pet, Presentes, localização em tempo real, Entregas e corridas e o tipo Automotivo; inclui `ranking_diario` da Etapa A): tudo desde 26/10, incluindo o limite diário do Flash, o Teste, a Contagem regressiva e o público do Flash, `republicacoes`, destaques e arquivo do Flash,
   `stories/{id}/reacoes` (estrela do Flash), `diario.publico` (público da publicação) e os tipos de publicação
   (`diario.tipo/estilo/quemComenta/ocultarNotas`). Depois: "Recalcular estrelas" no
   painel e criar os **14 índices** (`_regras/INDICES-LEIA-ME.md`; os novos: `republicacoes` uid + criadoEm e `diario`
   mediaTipo + criadoEm dos Reels). Sem as regras: publicar com público avisa e não publica; a estrela do Flash vai como "⭐"
   pelo Mensagens.
2. **Ligar o Storage** (Blaze): sem ele não há vídeo novo (os Reels ficam vazios e o botão Vídeo fica escondido) e o Diário
   pesa 3,7 MB na 1ª visita (fotos em `data:` dentro dos documentos).
3. **Responder (Parte 1 da visibilidade justa):** no máximo 1 pagante nos 4 cartões depois de cada espaço pago?
4. **Ideias que ele adiou ("depois eu vejo", 29/10):** o 6º cartão do Início no lugar da Comunidade (sugerido: **Ofertas** =
   promoções/cupons dos assinantes, sem regra nova; outras: Aulas e cursos, Eventos) e **Fretes e Entregas** com mapa em tempo
   real (etapas: pedido + propostas → acompanhar ao vivo com Realtime Database → distribuição automática com Cloud Functions →
   passageiros só depois do advogado e de app instalado; ele precisa escolher preço por proposta/estimativa e Mapbox/MapTiler).
4c. **Motoristas e entregadores da Freelances no lugar das corridas (ele adiou, 25/11/2026: "depois eu vejo"):** enquanto as
   corridas estão em "Em breve", usar o grupo Transporte da Freelances (áreas transporte, mudancas, entregas em `GRUPOS_SERV`):
   botão "Encontrar motoristas e entregadores" na tela Em breve e atalhos "Motoristas"/"Entregadores" no Início e Automotivo
   levando à vitrine filtrada (precisa de `?area=` na vitrine, que hoje não existe). Sem regra nova. Não substitui o pedido
   na hora (despacho, mapa do pedido, PIN, valor sugerido); parte jurídica de passageiro igual.
4b. **Música no Flash (ele adiou, 11/11/2026: "deixa pra depois"):** sugerido biblioteca livre (Pixabay Music/YouTube Audio
   Library, 30–50 faixas por clima) com figurinha da música e trecho de 15 s (campo novo + Storage/Blaze); músicas famosas só
   com licenciamento (ECAD/gravadoras ou Epidemic Sound/Soundstripe) e advogado; áudio enviado pela pessoa não recomendado.
   A rede daqui bloqueia os sites de música: ele baixaria as faixas.
**Programação (dá para fazer):**
5. **Quem posta muito toma o espaço dos outros que você segue:** `buscarSeguindo` lê 20 publicações por lote de 30 autores
   (no total). Limite por autor (ex.: até 3 de cada); o jeito certo é um "feed por pessoa" montado no servidor (Cloud Function,
   Blaze); sem Blaze, ler em lotes menores, com custo maior de leituras.
6. **"Já vi" só no aparelho (`jaVisto`):** no computador e no celular a mesma publicação reaparece. Guardar as vistas recentes
   na conta (resumo compacto) ou ler `diario/{id}/vistas/{uid}` em lote.
7. **Engajamento sem contar o alcance:** a nota usa estrelas e comentários absolutos; deveria pesar pela taxa (interações ÷ quem
   viu). Precisa das exibições somadas no servidor (Blaze). Junto: ranking pré-calculado por cidade/estado — hoje os Principais
   escolhem entre só 60 recentes do país + 30 do estado + quem você segue (com muito movimento, só os últimos minutos).
8. **Aba "Republicados" no perfil** (como o Instagram): lista das `republicacoes` da pessoa (`uid ==`) — perguntar se ele quer.
9. **Sino relê tudo a cada página:** os ouvintes do rede.js (`ouvir`, até 100 documentos cada: seguidores, curtidas, comentários...)
   releem em toda página aberta (medido: 30 `relacoes` na 2ª visita do Diário). Ordenar por data e baixar o limite, ou ler só o
   que é novo desde a última visita.
10. ~~Estrela do Flash no sino~~ (feito em 30/10, `flash-avisos.js`).
11. **Reels:** a aba Reels do perfil ainda abre na folha antiga (os vídeos do Explorar e do Diário já abrem nos Reels).
12. **Público da publicação:** (estimativa de alcance FEITA em 29/10; público no Flash FEITO em 02/11); pedir gênero/data de nascimento a quem não tem (contas antigas sem gênero não entram em público por gênero).
13. **Conta apagada:** os flashes e destaques da pessoa já saem (30/10); faltam os `vistos`/`reacoes` que ELA deixou nos flashes dos outros.
14. ~~Revisar a ferramenta "Aa"~~ (feita em 30/10: letras, alinhamento, régua, teclado).
15. **Testes que falham desde antes:** `t-busca-regiao` (2 itens; `t-enquete2` e `t-caixa` passaram em 30/10). Atualizar os testes. Os testes do Diário/Flash precisam do `seed.mjs` antes (dados que sobram atrapalham).
## Escala nacional da parte social (diagnóstico de 02/11/2026, pedido dele: "anote na listinha pra depois")
Hoje aguenta dezenas a poucas centenas de pessoas ativas/dia; NÃO está pronto para escala nacional.
**Só ele (console):** publicar regras (16 partes) + 14 índices; plano Blaze com alerta de orçamento (Spark = 50 mil
leituras/dia ≈ 70 ativos/dia a ~700 leituras por pessoa); Storage (fotos fora dos documentos, vídeo/Reels); App Check.
**Eu, sem Blaze (combinado para começar em 02/11/2026, nesta ordem):** 1) ~~sino lendo só o que é novo + o que fica no sino~~
(FEITO: "Sino enxuto"); 2) ~~vistas (`marcarVista`) gravadas em lote~~ (FEITO);
3) ~~limite de publicações por pessoa no Diário~~ (FEITO, + limite diário do Flash); 4) ~~"já vi" guardado na conta~~ (FEITO junto com o 2).
**Eu, depois do Blaze:** ranking do Diário no servidor (Cloud Function por cidade/estado, taxa de engajamento por alcance);
notificações com o app fechado (FCM); TURN para as ligações; contadores no servidor; mapas/endereços com provedor pago
(Mapbox/LocationIQ) e hospedagem com mais banda (Cloudflare Pages). Também pesa: a rede numa página só abre 4 conexões do
Firebase (uma por aba) e cada uma liga os ouvintes do sino.
## Pendências do dono e o que ficou para depois (vindas de sessões anteriores)
Coisas que só ELE pode fazer (lembrar no momento certo, sem fazer por ele):
- **Pagamento automático (Mercado Pago) — falta ele, na ordem** (passo a passo em `_regras/PAGAMENTO-LEIA-ME.md`; código
  pronto no PR #96, desligado com `PAGAMENTO.automatico = false`):
  1. Mesclar o PR #96 (já liga o Pix com QR na chave CNPJ, conferido à mão no painel).
  2. Ligar o **plano Blaze** no Firebase com **alerta de orçamento** (ex.: R$ 50/mês).
  3. **Webhook** no Mercado Pago (app Help Floripa → Webhooks → URL
     `https://southamerica-east1-helpfloripa-61e0d.cloudfunctions.net/webhookMercadoPago`, evento Pagamentos) e copiar a
     **assinatura secreta**.
  4. **Cloud Shell**: `functions:secrets:set MP_ACCESS_TOKEN` (Access Token de TESTE) e `MP_WEBHOOK_SECRET`, depois
     `deploy --only functions`. Nunca mandar os segredos no chat.
  5. Avisar o Claude → ele muda `automatico: true` e testam juntos com cartões de teste (titular APRO/OTHE/FUND).
  6. Produção: ativar credenciais no MP, trocar o segredo pelo token `APP_USR-` e publicar de novo, mandar a Public Key
     `APP_USR-` (o Claude troca no `planos-base.js`) e fazer um pagamento real com Pix para conferir.
  **Junto com o deploy das Functions (decidido por ele em 28/10/2026, "anota"):** 2 Cloud Functions de segurança —
  (a) "Responde rápido": trigger em mensagens calcula `perfis_publicos.atendimento.resposta` e a regra deixa de aceitar
  o dono gravando esse campo (hoje dá para forjar); (b) pedido do chat montado no servidor a partir de `negocios.itens`
  (o cliente manda só itens/quantidades/cupom; hoje o cartão vem pronto do aparelho, só com o alerta `.pd-alerta`).
  Não fazer paliativo nas regras nem esconder o selo antes disso (ele preferiu esperar o Blaze).
  Depois: a fazer quando ele quiser — parcelamento no cartão, renovação automática (assinaturas) e, no futuro, SLU/LTDA
  para o Pix mostrar "Help Floripa" (hoje mostra a razão social do MEI com o nome dele).
- **E-mails do domínio (lista da semana de 26/10, lembrete trig_01Skdj622NFsQ7wGqJrbK4HC):** imprensa@, privacidade@ (LGPD),
  juridico@ e contato@helpfloripa.com.br redirecionados para o Gmail (Cloudflare Email Routing recomendado, ou ImprovMX).
  Depois trocar no site onde hoje está helpfloripa7@gmail.com (privacidade, contato, sócios, termos).
- **Segredo `FIREBASE_SERVICE_ACCOUNT` no GitHub** (Settings → Secrets → Actions). Sem ele não rodam a limpeza
  automática de contas (`limpeza-contas.yml`), a conversão de cidades (`converter-cidades.yml`) nem relatório
  automático. **Configurar a limpeza automática ANTES de liberar o site ao público** (exclusões pedidas há 30 dias).
- Rodar o workflow manual "Converter cidades" (primeiro simulando, depois de verdade) depois da Etapa 5.
- Testar o Excel no Microsoft Excel do celular dele depois de cada mudança em `planilha.js` (já falhou uma vez).
- **Liberar o site** (tirar o bloqueio de login): só quando ele disser que está pronto.
- **Deixar o repositório privado (ele decidiu fazer DEPOIS, 13/10/2026).** Hoje o repositório é público: o
  `firestore.rules`, o histórico, as notas, os testes e os scripts ficam visíveis no GitHub. Sem `_config.yml`, o
  site provavelmente publica o `firestore.rules` e outros arquivos de trabalho na raiz do site. No plano grátis o
  GitHub Pages não publica repositório privado: antes de fechar, migrar a publicação. Opções explicadas a ele:
  GitHub Pro (US$ 4/mês, nada muda), **Cloudflare Pages (grátis, recomendado)**, Firebase Hosting (grátis, mas
  o deploy automático precisa da chave de conta de serviço como segredo). Ordem para não derrubar o site:
  montar e testar o novo host → apontar o domínio → só então ele torna o repositório privado.
  Também oferecido e ainda NÃO feito: `_config.yml` excluindo `firestore.rules`, `README.md` e arquivos de
  trabalho da publicação. O HTML/JS do site continua visível no navegador de qualquer jeito: a segurança está nas regras.

Ficou para depois da Etapa 5 (combinado com ele, ainda não feito):
- Plano Blaze + Firebase Storage para fotos/áudios/arquivos (hoje vão em `data:` dentro do Firestore, com limite
  de tamanho), App Check (reCAPTCHA) contra robôs, e os índices compostos que o console pedir.
- Planos pagos para negócios e revisar os textos que dizem "grátis" no site.
- Relatório da equipe enviado por e-mail automaticamente (depende do segredo acima).
- Existe um orçamento de custos/preços feito numa sessão anterior (doc no Claude); custos sobem com Blaze/Storage.
- **Notas encolhidas, skill "economia" e agentes por área (01/01/2027, pedido dele: "não consumir meus tokens de forma desnecessária"):** o CLAUDE.md tinha 659 KB lidos em toda conversa; agora é resumo + 12 cartões (`.claude/areas/`) + histórico separado por área, sem perder linha. Skill em `.claude/skills/economia/` (serve para outro projeto: `economia.py iniciar`), 12 agentes de área e o `conferente`. Teste: `python3 .claude/skills/economia/testar.py`.
