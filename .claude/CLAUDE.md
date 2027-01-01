# Help Floripa — notas para o Claude (lidas automaticamente em cada sessão)

Site estático (HTML/JS puro, sem build) publicado em helpfloripa.com.br pelo GitHub Pages
(Jekyll: pastas com `_` ou `.` não são publicadas). Firebase Auth/Firestore 10.12.2 carregado do gstatic.

## Regras fixas do dono do projeto
- Falar em **português**. Visual profissional e caprichado.
- Trabalhar na branch indicada pela sessão, commit + push e **um PR por etapa**. **O Claude faz o merge do próprio PR** (pedido dele em 23 e 25/12/2026,
  vale para todos os chats): só depois de os testes e a conferência do GitHub passarem (PR só de notas não roda teste nenhum: mesclar direto), sem perguntar. Continuam só com ELE: publicar regras, publicar
  funções, abrir o site ao público e PRs que outros chats abriram.
- **Sempre terminar a resposta com o link do PR** (abrir o PR assim que o trabalho estiver pronto e mandar o link no final).
- **NUNCA** publicar, compartilhar ou commitar chave de conta de serviço do Firebase.
- Não mudar o bloqueio/liberação do site sem ele pedir.
- `.js` importados com `?v=N`: ao mudar um arquivo, aumentar o `?v=` em todos que o importam
  (cascata). Use `python3 _testes/versoes.py` antes do commit. `firebase.js` é carregado sem `?v` (sempre foi).
- **Regras do Firestore: ele publica À MÃO e UMA VEZ, na Etapa 5.** Até lá, acumular em
  `firestore.rules` e avisar quando uma etapa depender delas. Entrega: dividir o arquivo em partes de
  ~12.800 bytes, cortando em fim de linha, cada parte terminando com `// ===== FIM DA PARTE X DE N =====`;
  conferir que as partes juntas dão exatamente o arquivo e rodar os testes de regras no arquivo remontado.
  **Limite de 256 KB do console** (25/11/2026: com 298 KB deu "Erro ao salvar regras - Ocorreu um erro desconhecido"):
  as partes saem da versão COMPACTA (sem comentários/linhas vazias/recuo): `python3 _testes/compactar-regras.py` →
  `python3 _testes/dividir-regras.py saida/firestore-compacto.rules ../_regras` (rodar de dentro de `_testes`) →
  `node testes-regras.mjs saida/remontado-com-marcas.rules`. O `firestore.rules` com comentários continua sendo a fonte.
  Copiar também para `_regras/firestore-publicar.rules` (`compactar-regras.py ../firestore.rules ../_regras/firestore-publicar.rules`):
  é o que o `firebase.json` publica pelo Cloud Shell (`deploy --only firestore:rules`, que mostra o erro de verdade).
  **Limite de 256.000 bytes COMPILADOS** (25/11/2026: 353.213; o console só diz "erro desconhecido"): agora a versão para
  publicar sai de `_testes/preparar-publicacao.sh` (compactar → `minificar-regras.py` nomes curtos → `encurtar-regras.py`
  atalhos N/R/U/T/D + let, protegendo stories e negocios do limite de 1.000 expressões → partes + `_regras/firestore-publicar.rules`).
  Medir sem mexer no ar: `_regras/medir-regras.py` (Cloud Shell, arquivos em `_regras/medir/`); se o deploy der 409,
  `_regras/ligar-regras.py`. Medido: nomes curtos ~1 byte compilado por letra, expressão ~2 por letra, chamada de função ~36.
  **Nada guardado desde 25/11/2026:** corridas/entregas, roubos/veículos e desaparecidos voltaram pelo servidor (funções
  `corrida` e `roubos`, regras só de leitura); `_regras/proxima-atualizacao.rules` está vazio e `EM_BREVE` todo false.
  Para caber no limite, função nova com validação grande vai para uma Cloud Function "por ação" (`funcoes.js` `chamarFuncao`).
- Testar de verdade antes de cada push: emulador (firestore 8085, auth 9099, projeto demo-hf) + Playwright.
  Tudo pronto em `_testes/` (leia `_testes/README.md`). `clearFirestore()` no demo-hf apaga os dados do navegador:
  os testes de regras usam o projeto `demo-regras`.
- **Padrão de qualidade e segurança (pedido dele em 18/12/2026, depois de 4 revisões seguidas dos e-mails da conta):**
  vale para TODO código novo ou mudado, sobretudo o que mexe com conta, senha, dinheiro, dados pessoais, limites ou
  serviços de fora.
  1. **Antes de escrever:** listar os jeitos de abusar e de quebrar: robô repetindo, falsificar cabeçalho/IP/nome,
     descobrir se uma conta existe (pela mensagem OU pelo tempo de resposta), gastar a cota de outra pessoa ou do site,
     link/código reaberto ou vencido, duas abas ou dois aparelhos ao mesmo tempo, sem internet no meio, serviço de fora
     recusando (429/5xx), texto ou arquivo com conteúdo estranho, app/versão antiga em cache. Só depois programar.
  2. **Testar os erros tanto quanto os acertos:** cada caso da lista vira verificação no teste (serviço falso que
     recusa, link usado de novo, limite estourado, conta sem permissão), não só o caminho feliz.
  3. **Revisão completa ANTES de entregar, sem esperar ele pedir:** reler o que mudou E o código que conversa com ele
     (página que chama a função, tela que mostra o erro, código antigo do mesmo fluxo), procurando bug e brecha.
     Corrigir o que achar e dizer no fim o que ficou de fora de propósito e por quê.
  4. Erro de propósito do servidor é marcado (`details.hf`) e mostrado com o texto certo; erro inesperado nunca
     trava a pessoa (cai na reserva ou num aviso claro).
- Excel precisa abrir no **Microsoft Excel**: validar com o Open XML SDK (`_testes/checar-todos.py`).

## História e visão do projeto (documento do dono, 22/10/2026 — base de contexto)
- Help Floripa é uma **iniciativa empresarial** (não "só um site"): plataforma que conecta quem precisa (clientes) e quem
  oferece (autônomos e pequenos negócios), com identidade própria, categorias, cadastros, perfis, comunicação e monetização.
  Há um amigo como possível cofundador (divisão de responsabilidades/participação ainda em definição). Começar como MEI e
  evoluir para LTDA. CNPJ do rodapé 61.935.934/0001-00 é informação dada por ele (situação cadastral a verificar).
- Frase da marca: **"Tudo que você precisa em um só lugar."** Frentes: serviços, lanches/delivery, shopping/produtos,
  aluguéis/imóveis e cadastro de clientes/profissionais/negócios (hoje o site também tem Saúde e Comunidade).
- Modelo: marketplace/intermediadora; prestadores são **autônomos, sem vínculo empregatício**. Receitas *consideradas*
  (não tratar como já implantadas): **comissão de 10–15%** sobre o valor acordado, **planos Premium**, publicidade/patrocínio.
  Comissão exige regras claras (quando é devida, confirmação, pagamento, cancelamento, reembolso).
- **Identidade visual — NÃO mudar sem autorização dele:** escura e tecnológica; fundo #000000, painéis #111111, ciano
  #00ADEE, ciano de hover #0087C2, textos brancos/neutros. Não trocar cores, conceito ou reconstruir a interface em outro estilo.
  Funcionar bem no computador e no celular (sem cortes, sobreposição, texto ilegível ou botão difícil de tocar).
- Princípios: não inventar preço (valor analisado/acordado; cliente pode informar orçamento máximo); números como avaliações e
  pedidos só com dados reais; tela de pagamento ≠ integração financeira (confirmar backend/provedor antes de dizer que funciona);
  segurança nunca "concluída" só por pôr um cabeçalho ou regra; confirmar no código antes de afirmar que algo funciona.
- Navegação desejada: marca centralizada, menu à esquerda, notificação e perfil acessíveis (também no computador); menu
  lateral com o nome "Help Floripa" sem subtítulo; opções Cliente, Profissionais, Ajuda, Seja sócio-parceiro. **Não
  reintroduzir o "painel de parcerias" que ele descartou** nem outras funções removidas. Login só por e-mail e senha (sem
  Google/Facebook na interface). Serviços: categorias Limpeza e Cuidados, Obras e Reformas, Saúde e Beleza, Transporte e
  Logística, Pet, Tosa, Assistência, Tecnologias e **"Outros" sempre por último**. Início: título "Bem-vindo à Help Floripa",
  Ponte Hercílio Luz à noite, carrossel com 3 imagens, cartões das categorias.
- Área de atuação no documento: **"somente Florianópolis por enquanto"**; São José só com **cobrança adicional** (regras
  comerciais a definir). Prioridade: validar o mercado inicial antes de expandir.
- Rede de profissionais: 27 → 29 colaboradores é referência histórica, NÃO contagem atual. Captação de **R$ 50.000** foi
  estimativa de planejamento (não recebida); Finep como possível apoio, se atender aos critérios.
- **Princípios (seção 20 do documento):** 1) preservar a identidade visual; 2) melhorar sem destruir (ver estrutura, links e
  integrações antes); 3) mobile primeiro, sem esquecer o computador; 4) protótipo ≠ funcionalidade pronta; 5) nada inventado
  (avaliações, pedidos, profissionais, pagamentos, resultados, funções); 6) intermediação, sem vínculo empregatício;
  7) Florianópolis como prioridade inicial; 8) mudanças direcionadas, código completo quando ele pedir; 9) segurança desde o
  início; 10) pensar como negócio (cada função com finalidade clara).
- **Como trabalhar com ele (seção 22):** parceiro técnico e estratégico; analisar o código antes de propor; correção pontual não
  reescreve tudo; arquivo completo quando pedido; explicar a causa e dar solução prática; decisão não definida = perguntar, não
  inventar; separar o que está pronto, o que é possível, o que depende de serviço externo e o que precisa de validação jurídica
  ou financeira. Construir por etapas, com visão de longo prazo.
- **Diferenças entre o documento e o site atual: decididas por ele em 22/10/2026 — eram dados antigos, vale o site
  como está.** Não perguntar de novo nem mudar por causa do documento: atuação em todo o Brasil, textos atuais sobre
  comissão, tema escuro atual (#070b0e/#0f161b/#0093cc + claro e Automático), título atual do início, os 7 grupos de
  `GRUPOS_SERV`, menu atual e a página Sócios e parcerias. Documento completo (seções 1–23) recebido em 22/10/2026;
  versão juntada com a história técnica: documento "Help Floripa — História, evolução e diagnóstico"
  (https://claude.ai/artifact/QygAianAGKf94wMR7T99oW).

## Situação (13/10/2026)
- **Regras do Firestore publicadas por ele em 13/10/2026** (as do `firestore.rules` do main, Etapas 1 a 4).
  Daqui em diante, mudança de regra volta a precisar de publicação manual (combinar com ele).
- Etapa 1 (PR #27), Etapa 2 (PR #28) e Etapa 3 (PR #29): **mescladas**.
- Etapa 4 (PR #32): **mesclada**. Mudou regras: avaliação com vínculo, `denuncias.contexto`, equipe abre
  `suporte/{id}` para qualquer pessoa (`abertoPor`), `atendimento.semana/almoco/volta`.
- Etapa 5: `_regras/parte-1..8-de-8.txt` + `_regras/LEIA-ME.md` (passo a passo) gerados por
  `_testes/dividir-regras.py`; 91 testes de regras passando no arquivo remontado (com e sem as linhas de fim).
  PR #33 mesclado, **regras publicadas** e **conferência do site feita por ele: tudo funcionando** (13/10/2026).
- PR #35 (mesclado): chat da equipe em tela cheia no celular e no topo do menu, gráficos de colunas sem nomes
  sobrepostos (quebra em 2 linhas ou vira barras deitadas) e Estatísticas sem contas falsas do registro de ações.
- Chat da equipe no padrão da página de Mensagens (abas Individual | Equipe, mesmos ícones, balões, campo e
  botão com seta; no celular ocupa a tela toda; "Adicionar alguém" no ⓘ). Atendimento salva sozinho
  (`agendarSalvarAtend`, status "✓ Salvo"); com ausência ligada o horário aparece junto ("Horário: ...").
- `confirmar.js`: janela de confirmação única (`confirmarHF`), `sairDaConta()` usado pelos 3 botões de sair
  (menu, configurações, mensagens) e `guardarSaida()` (ligado no firebase.js): "voltar" que sairia do site ou do
  painel pergunta "Sair do Help Floripa?/do painel?" (marca hfBase + entrada hfGuarda; não usar
  `history.replaceState(null, ...)`, use `history.state`). Chat da equipe: minha foto com lápis e foto do grupo
  (`equipe_info/grupo`, regra publicada em 13/10/2026 junto com a de editar/apagar).
- **Editar e apagar mensagens** (Mensagens e chat da equipe; PR depois do #37), `msg-acoes.js` (janelas comuns):
  apagar para mim = `usuarios/{uid}.ocultasMsg` (`{conv: [ids]}`, equipe usa `"eq_"+conv`, sem regra nova);
  apagar para todos = a mensagem vira `{remetenteId, criadoEm, apagada:{por,em}}` (equipe: `autorId,nome,em,apagada`)
  e o conteúdo vai junto (writeBatch) para `conversas/{c}/apagadas/{id}` / `equipe_apagadas/{id}`; lê por 24 h a
  partir de `apagadaEm` (sem `expiraEm`: o cliente não grava request.time+24h), depois quem abrir a conversa apaga.
  Denunciar marca `denunciada`; e se existe `denuncias/mensagem_{id}_{quemRecebeu}` (mesmo feita antes de apagar) só a moderação apaga o conteúdo. Editar: `texto`, `editadaEm`, `edicoes` (lista de
  `{texto, em}`, `em` = `editadaEm` ou `criadoEm`/`em` anterior; regra usa `concat`, slice `[0:0]` dá erro).
  Editar e apagar para todos só até 10 min do envio (regra `noPrazoDeMexer`, cliente `podeMexer`; apagar de vez também). Cartões (pedido/avaliação) não se editam. Com as regras antigas: apagar p/ todos apaga de vez, editar avisa.
  PR #38 mesclado (sem o commit dos 10 min, que foi para o PR seguinte). **Regras publicadas por ele em 13/10/2026**
  (versão 4ª das 9 partes, com equipe_info, editar/apagar e 10 min; 137 testes). Menu do painel: trava só `html`.
- **Diário (PR depois do #39):** estrelas com reserva se a soma no servidor falhar (índice), prévia de foto alta com
  "Ver inteira", toque duplo = 5 estrelas (`darRapido`), "quem deu estrelas" (dono toca no resumo), Salvos
  (`usuarios.salvos`, filtro "Salvos" no feed, botão na publicação do perfil), carrossel `carrosselFotos`/`fotosDoPost`
  (`diario.midias` 2–4, `midias[0]==mediaUrl`; sem Storage as fotos encolhem para caber no doc). "Se curtir": estrelas
  na própria publicação (regra sem `postAutorId != uid`; não conta em `estrelasDoAutor` nem nos avisos).
  **Resumo das estrelas** `diario_notas/{postId}` {total,soma,n1..n5}: muda na MESMA gravação da nota (regra
  `contaCerta` confere antes/depois; `resumoJunto` obriga a nota a mexer no resumo); sem resumo (posts antigos) conta com
  5 `getCountFromServer`; painel → Publicações → "Recalcular estrelas" (moderação) remonta tudo. Folha
  `abrirResumoEstrelas` (média, barras 5→1, sua nota, quem deu com filtro só p/ dono). Estrela grande do toque duplo
  aparece também com "remover animações" (antes sumia na hora). Conta apagada: `conta.js` e `limpar-contas.mjs`
  tiram a nota do resumo.
  **Diário/comentários (PR depois do #41):** filtro "Principais ▾" (Principais = recentes por engajamento:
  `buscarPrincipais` lê 120 posts + `lerResumosEstrelas` + comentários dos 40 melhores, nota decai com a idade;
  Quem eu sigo; Amigos = vínculos aceitos + seguidores mútuos). Salvos foi para o Perfil (abas Publicações | Salvos).
  Foto sem "ver inteira" (proporção da publicação, entre 4:5 e 1,91:1). Toque duplo = `contadorEstrelas` (1→5,
  tocar para parar; na 5ª as estrelas se fundem). Comentários (`montarComentarios`): fixado (`diario.comentarioFixo`;
  sem escolha = o 1º; "" = nenhum), ordem por engajamento (reações + 2×respostas), reações `curtidas_comentarios.reacao`,
  `diario.quemComenta` (todos/seguidores/mutuos/ninguem; regra `podeComentar`), barra Salvar/Enviar/Compartilhar
  (`acoesPublicacao`; Enviar = cartão `tipo: publicacao` no Mensagens), link `usuarios.html?post=ID`. Quem deu estrelas:
  rolagem infinita, 1º quem você segue, 2º `minhaRede()` (seguidos por quem você segue/seus seguidores).
  **Diário parte 2:** avisos de reação (`curtidas_comentarios.comentarioAutorId`) e de marcação (`diario.marcados`)
  em rede.js/painel-avisos.js/categoria.js/notificacoes.js; `diario.tags` (de `tagsDoTexto`, busca `feed.html?tag=` e
  "#x" no Explorar), `diario.marcados` (≤10), `diario.agendadoPara` (até 60 dias; feeds escondem; perfil mostra
  "Agendada" + "Publicar agora"), rascunhos em `rascunhos/{uid}/itens`, alcance `diario/{id}/vistas/{uid}` (origem;
  `marcarVista` 1 s na tela), `salvamentos/{post_uid}` (o autor conta), `curtidas.origem`; `estatisticas-post.js`;
  silenciar `usuarios.silenciados`; `stories.js` (stories/{id} 24 h, vistos/{uid}; vídeo só com Storage); vídeo curto
  ≤60 s, toca sem som quando aparece.
  **Regras de `midias`, "se curtir", `diario_notas`, comentários e Diário parte 2 NÃO publicadas** (10 partes em `_regras/`, 191 testes; depois de publicar, apertar "Recalcular estrelas" no painel); com as regras do ar
  publica só a primeira foto e avisa; estrela na própria publicação avisa que falta publicar.
- **Diário parte 3 (PR depois do #43, sem regra nova):** toque duplo = estrelas SURGINDO espalhadas pela foto e
  crescendo (`contadorEstrelas`, `.est-voa` com SVG dourado em `data:`; 5 lugares em `LUGARES_ESTRELAS`), pílula
  "★★★ 3 · toque para parar". Barra da publicação estilo Instagram (`barraInteracao`): linha 1 = estrelas + comentar,
  enviar, compartilhar e salvar (à direita); linha 2 = média/notas e "Ver os N comentários". Os botões saíram da folha
  de comentários (`acoesPublicacao` foi apagada). Filtros: só **Principais** e **Amigos** ("Quem eu sigo" guardado vira
  Principais). Principais = 120 recentes + recentes de quem segue; nota = engajamento × (1 + `afinidade`) × 1,8 se
  segue × 0,35 se já vista ÷ idade^(1,35 ou 1,1 se segue), ±10% de mistura, `espalharAutores`. `gosto.js`: gosto no
  aparelho (`hf-gosto`, autores e hashtags, meia-vida 14 dias) por estrelas, comentar, salvar, enviar, compartilhar,
  abrir e 4 s olhando; `sincronizarGosto` lê `curtidas.uid` 1×/dia. **Stories viraram Flash ⚡** (coleção continua
  `stories`): anel segmentado por flash (`fundoAnel`), criador em tela cheia (Foto/vídeo com legenda ou Texto com
  8 fundos e 4 letras, desenhado em canvas 1080×1920 e salvo como foto), visor com selo "⚡ Flash", som, deslizar entre
  pessoas, segurar esconde tudo, "Visto por N" com rostos, responder e reações (vão como texto pela `mandarMensagem`
  do rede.js), anel na foto do perfil (`anelNoPerfil`). Visor e criador ficam em z-index 4900 (folhas por cima).
- **Diário parte 4 (PR depois do #44, sem regra nova):** barra da publicação em 2 faixas: estrelas + média em cima
  (`.int-topo`), embaixo 4 ações iguais com ícone e nome (`.acoes-post`: Comentar/N comentários, Enviar,
  Compartilhar, Salvar/Salvo). Editor de imagem (`editor-imagem.js`) estilo Instagram: tela preta, "Concluir" no topo
  (`.hfe-btn.pri`, `op.botao` troca o texto), moldura fina, grade dos terços e margem tracejada só ao mexer, linhas
  rosa que encaixam no meio, faixas "Nome e hora"/"Responder" quando é em pé, toque duplo volta ao início. Flash:
  criador com cartão 9:16 de bordas arredondadas; a foto é ajustada no próprio cartão (arrastar/pinça, guias e faixas
  de segurança), "Aa" escreve por cima (cor, letra, destaque, tamanho; arrastar até a lixeira apaga), Câmera/Galeria;
  `desenharFoto` grava o cartão em 1080×1920. Nome: ficou **Flash** (o dono perguntou "Registro"; recomendado Flash).
  Explorar: busca no topo, atalhos, "Em alta agora" (hashtags das 120 recentes), "Destaques para você" (mosaico, 1ª
  grande, `usuarios.html?post=`), "Sugestões para você" (cartões com Seguir) e "Ativos recentemente" (8).
- **Diário parte 5 (PR depois do #45, sem regra nova):** `confirm()` do navegador trocado pela janela do site
  (`confirmarHF`, ícones novos lixo/bloquear/pessoa/alerta/selo, `cor: "normal"` = azul) no Flash, Diário, perfil,
  bloquear/restringir/remover seguidor, comentário e rascunho. Publicação enviada no Mensagens vira cartão estilo
  Instagram (`cartaoPublicacao` em mensagens.html: lê `diario/{id}` do link, autor + foto 4:5 + legenda; apagada =
  "Publicação indisponível"). Flash: câmera do próprio app (`getUserMedia`, abre direto se a permissão já foi dada;
  sem permissão cai na câmera do celular), virar câmera, lanterna (se o aparelho deixa), temporizador 3 s, deslizar
  troca o filtro. `filtros-foto.js`: 8 filtros (Normal, Pele suave, Luz, Vívido, Quente, Frio, Retrô, P&B) iguais na
  prévia (CSS) e na foto (`ctx.filter` ou matriz pixel a pixel no Safari antigo); "Pele suave" = cópia desfocada por
  cima. Comentários: tocar nas reações abre "Reações" (quem reagiu, emoji de cada um, filtro por emoji). Testes:
  `navegador({ camera: true })` liga câmera de mentira com permissão.
- **Diário parte 6 (PR depois do #46, sem regra nova):** `filtros-foto.js` refeito: 10 filtros (Original, Beleza,
  Beleza+, Radiante, HD, Dourado, Brisa, Cinema, Retrô, P&B) processados pixel a pixel (`aplicarFiltro`/`imagemFiltrada`):
  pele lisa só onde é tom de pele (YCbCr) e sem contorno, nitidez, glow, temperatura, desbotado, tons de cinema,
  vinheta. Câmera com filtro desenha cada quadro num canvas (`ligarQuadros`, ~380 px); foto processada por filtro em
  cache (1100 px) e em tamanho cheio só ao publicar; bolinhas com a prévia real. Criador do Flash quase tela cheia com
  moldura em degradê (`.flash-moldura`); ícones `i-raio`/`i-raio-off`/`i-figurinha`/`i-local` no rede.js; figurinhas
  Horário/Data/Localização (`EST_FIG`, toque troca o estilo, localização do perfil editável). Menções: `uidsMencionados`
  (nicknames/{nick}) entram em `diario.marcados` ao publicar. Perfil: grade com filtros Tudo/Fotos/Vídeos/Textos/
  Marcações (`renderizarGrade` com `uid`; marcações = `marcados array-contains`, `_marcacao` abre sem editar/apagar),
  cartão de texto com aspas e tom fixo por id (`tomDoTexto`), grade 4:5. Diário: texto curto sem foto vira cartão.
  Estatísticas refeitas (cabeçalho, comparação com a média das últimas 12, engajamento, destaques, gráfico de alcance e
  de interações no tempo com dica ao tocar, horários, distribuição das estrelas, seguidores × não seguidores).
- **Diário parte 7 (PR depois do #47, MUDA REGRAS — não publicadas):** perfil novo (`.pf2`: nome, @, cidade e bio
  sobre a capa; cartão de números com seta → estatísticas; botão "Estatísticas do perfil" `.pf-painel`; abas com
  ícone e sublinhado `.abas-perfil`: Publicações | Reels | Textos | Salvos | Marcados, `ABAS_PERFIL`/`renderizarGrade`;
  Textos em lista estilo Threads/X `desenharTextos` `.texto-item`). Texto da publicação voltou ao simples
  (`post-texto so-texto`) com toque duplo = estrelas. **Toque duplo = 5 estrelas na hora** (`contadorEstrelas` não
  conta mais); arrastar o dedo pela fileira dá a nota onde soltar; estrelas são SVG (`icone("estrela")`,
  `estrelasEmLinha`), nada de ★ emoji. Filtros na GPU: `FiltroGL` (WebGL, mesmo efeito do `aplicarFiltro`, que fica de
  reserva). **Enquetes**: `diario.enquete`/`stories.enquete` {pergunta, opcoes 2–4, x, y}, votos em
  `enquete_votos/{d|f}_{itemId}_{uid}` {alvo,tipo,itemId,uid,opcao,criadoEm} (`blocoEnquete`, conta com count por
  opção). Flash: menções (`stories.mencoes`, manda DM), configurações `usuarios.flashConfig` (respostas, publico
  todos/amigos + `lista`, `ocultoPara`, salvarAparelho; `abrirConfigFlash`; filtro de quem vê é no cliente, `podeVer`),
  anel verde de amigos próximos. "Quem pode me marcar": `pref_publicas/{uid}.permiteMarcar` (`podeMarcar`; em
  `perfis_publicos` estourava 1.000 expressões). Configurações → "Diário e Flash". `insights.js`: estatísticas do
  perfil (7/30/90 dias, variação vs período anterior, gráficos, melhores publicações, público). Teste: `t-enquete.mjs`.
  Regras: 10 partes em `_regras/`, 208 testes.
- **Diário parte 8 (PR depois do #48, muda 1 regra — não publicada):** perfil no modelo que ele mandou: no tema
  escuro sem cartão (capa sangrando até as bordas e se fundindo no fundo, `--pf-fundo`), Editar perfil em azul,
  perfil dos outros com Seguir · Mensagem · ⋯ (Social e Compartilhar foram para o ⋯), negócios em grade de 5 sem
  rolar ("Criar / de negócio"), números sem fundo. **Fio vermelho e foto do duo na capa saíram**: rosinha ao lado do
  nome (`.pf-rosa`, `desenharDuoCapa`), configuração "Rosinha do duo no perfil" (Clicável / Só a rosinha / Ocultar,
  mesmo campo `duoCapa`); a rosinha fica no canto da foto de perfil (no seu perfil a câmera vai para a esquerda) e
  tocar nela mostra a fotinho do duo (`.pf-duo-bolha`, abre o perfil só se for clicável). Tocar e SEGURAR a foto de
  perfil (`segurarFoto`/`abrirFotoGrande`): foto grande estilo Instagram com lápis (sua) e 4 opções do Help Floripa. Toque duplo em texto/enquete: sem estrelas voando, só as da barra acendem
  (`seletor.pular()`, `toqueDuplo(..., simples)`). **Enquete: voto único** (regra `allow update, delete: if false`;
  `limpar-contas.mjs` apaga os votos da conta). Enquete aparece também na aba Textos. Teste: `t-perfil.mjs`.
  Regras: 10 partes em `_regras/`, 209 testes.
- **Diário parte 9 / Social etapa 1 (PR depois do #49, sem regra nova):** pedido dele dividido em 4 etapas:
  **1) perfil, seguidores e salvos** (PR #51, mesclado), **2) enquete profissional** (duração até 1 dia ou personalizada, resultado
  nas notificações de quem votou e do dono; MUDA REGRA), **3) Flash completo** (repostar quando mencionado, figurinha de
  link para perfil de negócio, reações/respostas/menções como cartão no Mensagens), **4) Explorar** (o que falta e
  sugestões da atualidade). Etapa 1: "+" azul na foto do seu perfil = novo flash (`novoFlash(aoPublicar)` em
  stories.js; trocar a foto ficou só no lápis da foto grande, que também tem "Novo flash"); anel do seu flash no seu
  perfil (`anelNoPerfil` serve para os dois e não liga o clique duas vezes). Seguidores/Seguindo numa folha só ("Sua
  rede"/"Conexões"): abas com número, busca sem acento por nome/@, filtros com contagem (seus seguidores: não segue de
  volta/mútuos; quem você segue: não seguem você de volta/mútuos; de outra pessoa: quem você segue/seguem você), selo
  "Segue você" (`meusSeguidores()` lê 1× por página). Salvos com **coleções** `usuarios.colecoes`
  [{id,nome,ids}] (≤30, só o dono; `listaColecoes/gravarColecoes/novaColecao/escolherColecao` no rede.js; folha
  "Salvar em"; toast depois de salvar abre a folha; feed ⋯ "Salvar em uma coleção"); capa em mosaico, filtros
  Tudo/Fotos/Vídeos/Textos, autor em cada item e marcador com opções. Atalhos do Explorar: ícone no fluxo (não cobre
  mais o nome). Teste: `t-salvos.mjs`.
- **Social etapa 2 – enquete profissional (PR depois do #51, MUDA REGRAS — não publicadas):** `enquetes.js` (sem
  dependência do rede.js): `enquete.fimEm` (publicação: 1 h/6 h/12 h/1 dia padrão ou personalizado até 7 dias a partir
  de quando aparece — agendada conta da data agendada; flash: até 24 h), `seletorDuracao`/`fimEscolhido`. Regras:
  `enqueteOk(e, inicio, maxMin)` (10090 min na publicação, 1450 no flash), voto só antes do fim e com `fimEm` igual ao
  da enquete (opcional, versão antiga não manda). `blocoEnquete` novo: selo do prazo ("Termina em 5 h"/"Encerrada"),
  bolinhas antes de votar, resultado final para todos depois do fim, troféu na mais votada, "Ver votos" do autor
  (`verVotosEnquete`, por opção). Resultado nas notificações (página com aba Enquetes + resultado na linha, sino,
  painel e número das páginas de categoria): dono = `usuarios.enquetes` [{a,p,o,f}] (`registrarEnquete`, ≤40);
  quem votou = `enquete_votos` uid==eu com `fimEm`; pergunta/opções do voto guardadas no aparelho (`hf-enq-info`,
  o flash some), resultado final guardado (`hf-enq-res`); `abrirResultadoEnquete` (folha) e
  `notificacoes.html?enquete=ALVO`. Teste `t-enquete2.mjs`; 11 partes em `_regras/`.
  Obs.: no teste, o painel do sino não carrega com duas abas do mesmo navegador (já era assim).
  **Enquete anônima e caixa de perguntas (mesmo PR):** `enquete.anonima` → voto em `enquete_anon/{alvo}_{uid}` (get só o
  próprio id, list só `uid == eu`) + contagem `enquete_contas/{alvo}` {n0..n3} que sobe +1 na MESMA gravação (writeBatch;
  regras conferem com getAfter); enquete_votos recusa enquete anônima; autor não tem "Ver votos". **Caixa de perguntas**
  (`diario.caixa`/`stories.caixa` = {pergunta, anonima, x?, y?}, `caixaOk`): `blocoCaixa` (quem vê escreve e envia; o autor
  vê "N respostas · ver" → `verRespostasCaixa`, apagar e Responder pelo Mensagens só se não for anônima);
  `caixa_respostas/{id}` {alvo,tipo,itemId,autorId,uid?,nome?,foto?,texto≤300,anonima,criadoEm}; anônima sem
  uid/nome/foto e com `caixa_autoria/{id}` {uid} (só a moderação lê). Compositor: botão Caixa de perguntas + chaves
  "Votação anônima"/"Respostas anônimas" (`linhaChave` em enquetes.js); Flash: figurinha "Perguntas" (`editarCaixa`,
  não vai desenhada; no visor `.story-cx`, digitar pausa). Notificações das respostas (tipo `caixa`, aba "Enquetes e
  perguntas", painel, sino). `limpar-contas.mjs` tira votos anônimos da contagem e apaga respostas/autorias.
  Teste `t-caixa.mjs`; 255 testes de regras.
- **Social etapa 3 – Flash completo (PR depois do #52, MUDA REGRAS — não publicadas):** respostas, reações, menções,
  enviar e repost vão como **cartão** no Mensagens (`msgFlash` em stories.js → `cartao: {tipo:"flash", acao:
  resposta|reacao|mencao|enviar|repost, flashId, autorId, nome, emoji?, texto?}`; `cartaoFlash` em mensagens.html lê
  `stories/{id}` e mostra a miniatura 9:16 enquanto o flash tem < 24 h, senão "Flash indisponível"; links com
  `target=_top` por causa da gaveta). Menção recebida: "Adicionar ao seu flash" (`feed.html?repostar=ID` →
  `repostarFlash` → `abrirCriador({ repost })` com a foto e o selo; grava `stories.repostDe {storyId, autorId, nome}`,
  regra `repostOk`: só quem foi mencionado e o original existe; autor recebe "Repostou o seu flash"; visor mostra
  "Flash de X"). Figurinha **Link do negócio** (`escolherNegocio`: seus negócios + busca em `negocios` limit 300;
  `stories.link {negocioId, nome, tipo, x, y}`, regra `linkFlashOk` com exists; no visor `.story-link` →
  `servicos.html?negocio=ID` etc.; não vai desenhada). Botão Enviar no topo do visor (`enviarFlash`). Abrir pelo link:
  `feed.html?flash=ID` (`abrirFlashPorId`). Regras do flash juntas em `extrasFlashOk` (estava perto do limite de 1.000:
  o emulador avisa o estouro só ao explicar recusas; teste "flash com TUDO junto" prova que a gravação máxima cabe).
  Teste `t-flash3.mjs`.
  **Flash nos perfis de negócio (mesmo PR):** no criador, "Publicar em" (só aparece se a pessoa tem negócio): Seu perfil
  e cada negócio dela (um, alguns ou todos; pelo menos um) → `stories.negocios` [uid_tipo] (≤4) e `perfil: false` quando
  é só nos negócios (regra `negociosFlashOk`: ids `^uid_(servicos|delivery|lojinha|imoveis)$` num regex só; perfil false
  exige negócios; o "Publicar em" fica num botão da barra de cima `.flash-onde` com o número de lugares e como 1º item
  das Figurinhas, e abre o painel `escolherDestinos` — embaixo empurrava o Compartilhar para fora da tela; a dica
  embaixo resume onde vai e também abre o painel). `perfil: false` não aparece no Diário nem no anel do perfil pessoal (só o dono vê). `flash-negocio.js`
  (sem rede.js): `flashesDoNegocio` (array-contains), `anelNegocio` (anel por box-shadow, cinza quando visto) e
  `abrirVisorNegocio` (visor leve com o nome do negócio, "por Fulano", Enviar mensagem, Ver quem postou, link). Ligado
  na foto do perfil do negócio (`abrirDetalhe` em vitrine.js) e nas bolinhas de negócio do perfil (usuarios.html).
  Visor normal mostra "Também no/Só no perfil de N negócios". **Configurações do Flash refeitas** (`abrirConfigFlash`,
  cartões `.cfg2-card`): Seus flashes agora (ver/novo), Quem vê (todos/amigos, Amigos próximos, Ocultar de), Onde publicar
  por padrão (`flashConfig.ondePerfil/ondeNegocios`, já vem marcado no "Publicar em"), Respostas, Câmera e vídeo
  (`cameraDireto`, `somVideo`), Salvar no aparelho e atalho de Menções (`configuracoes.html#diario`). "+" do Flash no
  perfil e no "Seu flash" do Diário: o mesmo degradê azul com brilho (pedido dele); foto do perfil e bolinhas de negócio com borda neutra sem flash
  (o anel azul/colorido parecia flash). Teste `t-flash-cfg.mjs`. Enquete: opções conferidas num regex só (`join('\n')`)
  para caber no limite. Teste `t-flash-neg.mjs`; 270 testes de regras.
- **Social etapa 4 – Explorar (PR depois do #54, sem regra nova):** `explorar.js` (saiu do feed.js; `abrirExplorar()`).
  Busca com abas Tudo | Pessoas | Negócios | Hashtags | Publicações (`#abasBusca`; negócios = 200 de `negocios` por
  `atualizadoEm` guardados 10 min e filtrados sem acento por nome/categoria/bairro/cidade/descrição; hashtags = prefixo
  nas 120 recentes + a exata contada no servidor, some se 0; publicações = legenda/tags/pergunta das 120 recentes),
  buscas recentes no aparelho (`hf-buscas`, ≤10, Enter ou abrir um resultado guarda). Em alta com "subindo" (metade+ do
  uso nas últimas 24 h), **Enquetes abertas** (`#secEnquetes`, as que terminam antes primeiro), **Negócios em {cidade}**
  (`chaveCidade`: "Florianópolis/SC" = "florianopolis"; < 3 na cidade = todos; selo Novo < 14 dias), sugestões com
  motivo (Segue você > Seguido por X via `minhaRede` exportada do rede.js > mesma cidade > ativo) e X para dispensar
  (`hf-sug-dispensados`), destaques com filtros Tudo/Fotos/Vídeos/Textos (`hf-explorar-filtro`) e "Ver mais". Teste
  `t-explorar.mjs`.
  **Tocar numa publicação do Explorar** (destaques e busca) abre a tela `.visor-exp` (estilo Instagram, z-index 4000,
  `history.pushState({hfVisorExp})`, voltar fecha): o cartão do Diário (`definirCartao(cartaoPost)` vindo do feed.js),
  a tocada em cima e as parecidas embaixo (`parecida`: hashtags, tipo, enquete, autor, gosto, engajamento, idade, já
  vista), 6 por vez com rolagem infinita; acabando as 120 recentes, busca as mais antigas (30 por vez, `startAfter`).
  Vistas dali gravam origem "principais" (as regras só aceitam a lista atual; "explorar" pediria regra nova).
  **Seu flash no Diário:** foto = abre os seus flashes direto; "+" = criador direto (o menu saiu).
- **Janelas do site (PR depois do #56, sem regra nova):** nenhum `confirm()`/`alert()` do navegador sobrou: tudo em
  `confirmarHF` / `avisoHF` (confirmar.js, `soOk`, ícones info/check/carrinho/recarregar/escudo/olhoOff), inclusive
  painel (`confirmarItem` agora é async). `campos.js` (ligado no firebase.js, todas as páginas): `<select>` e
  `<input type=time>` abrem painel do site (lista com busca se > 12 opções, sigla "(SC)" vira etiqueta; horário com
  rodas + atalhos) ouvindo pointerdown/touchend/click no documento; `data-nativo` mantém o nativo. "Baixar meus dados":
  escolher Relatório (HTML legível, `meus-dados.js` `relatorioHTML`: nomes no lugar dos uids, datas por extenso, fotos,
  conversas em balões, imprimir/PDF) ou JSON técnico. Teste `t-campos.mjs`.
- **Suporte refeito + reportes (mesmo PR #57, MUDA REGRAS — não publicadas; 12 partes, 289 testes):** suporte.html/js:
  atalhos (Novo chamado, Central, Denunciar pela busca → `abrirDenuncia` perfil, Contestar), abas Em andamento/Encerrados,
  protocolo `#` + 6 do id, assunto em cartões com dica (`CATS`), conversa com etapas Recebido→Em atendimento
  (`responsavel`)→Respondido→Encerrado, compositor embaixo, ⋯ Encerrar/Reabrir/Copiar protocolo/Reportar.
  `reportes/{atendimento|usuario}_{chamado}_{uid}` (motivo por regex; só `podeModerar` lê; quem reportou dá get);
  sem as regras novas o reporte do usuário vira chamado "denuncia". `suporte_notas/{chamado}` nota 1–5 uma vez, depois
  de encerrado. Painel: KPIs no Suporte (nota média), protocolo e nota no item, "Responder e encerrar", "Reportar à
  moderação"; Denúncias → botão "Reportes do suporte" (`filtroDen = "reportes"`, `reportesSuporte`), contador soma os
  reportes novos, Visão geral lista. Cartão de publicação no Mensagens refeito (`cartaoPublicacao`: autor + @ + tempo,
  selo Diário, proporção da foto, 1/N + bolinhas, play, texto/enquete com aspas, ★ média de `diario_notas`, legenda com
  nome em negrito, "Ver publicação →"; não pega a cor do balão). Teste `t-suporte2.mjs`.
- **Voltar + cartões + cobrança (PR depois do #57, sem regra nova):** `voltar.js` (ligado no firebase.js): cada camada
  aberta (`CAMADAS`: .folha.aberta, .hfc, .hf-confirma-fundo, .hf-den/.hf-aval/.ad-modal/.ad-gaveta-fundo, .story-visor,
  .fn-visor, .flash-criar, .hfe-fundo, .esc-lista, .vt-modal, .vt-local-fundo, .foto-grande) vira `history.state.hfCamadas`;
  voltar fecha a de cima ([data-fechar] ou Esc); fechar pela tela desfaz com `history.go`. `data-sem-voltar` fica de fora
  (o "Sair?" do confirmar.js usa `semVoltar`; a proteção só arma sem camada aberta). Abas viram passos: Diário/Explorar
  (`hfAbaFeed`), abas do perfil (`hfAbaPerfil`), seções do painel (hash, `porHistorico`). Cartões no Mensagens com
  `.bolha.cartao-msg.pub-msg/.flash-msg` (mais forte que `.minha .bolha`); flash refeito (miniatura 9:14 com borda em
  degradê, autor, horas restantes e barra, "Ver flash", emoji grande na reação, botão degradê na menção).
  "Cobrar resposta" (reclamações no painel) grava `admin_log` acao `cobrar_reclamacao` detalhe `queixa:ID` e mostra
  "Cobrado há X · Fulano" / "Cobrar de novo" (`lerCobrancas`). Teste `t-voltar.mjs`.
- **Avisos/comunicados, registro, suporte embutido, rosinha e capa (PR depois do #58, muda 1 regra — não publicada;
  12 partes, 291 testes):** `comunicados.js` (sem rede.js): `cartaoComunicado` (faixa do início e prévia no painel) e
  `janelaAvisos` (alerta/grave ao entrar, firebase.js; `data-sem-voltar`, bolinhas "1 de N", Responder/Entendi).
  Registro de ações: `alvoLegivel` ("suporte:ID" → "Chamado #ABC · assunto", denúncia, proposta, listas exportadas;
  no celular cada ação é um cartão `.ad-registro`). Suporte nas Mensagens (iframe): voltar.js vale em iframe do mesmo
  site; ajuda.html pode ser embutida (`html.embutido`, botão "Voltar ao suporte") e o link da Central abre dentro.
  Rosinha do duo: `duoCapa` clicavel (foto e nome) | foto (só a foto, `.sem-nome`) | **rosa** (só a rosinha, regra nova;
  sem ela o público grava "foto" e a conta guarda "rosa") | ocultar; nome menor (9,5 px). Editor da capa
  (`opcoesCapa` em usuarios.html): proporção medida da `.pf-capa` real e `op.marcas` (Sua foto / Nome e bio) +
  `escurecerBaixo` no editor-imagem.js. Testes `t-avisos.mjs`, `t-capa.mjs`.
- **Voltar no suporte embutido (PR depois do #59):** reserva no mensagens.html: no popstate, se o painel de suporte está
  aberto e o iframe tem janela aberta, chama `contentWindow.__hfFecharTopo()` (voltar.js) e põe o passo do painel de
  volta. suporte.js liga o voltar.js direto (não depende do firebase.js, que fica em cache no celular por não ter `?v`);
  `window.__hfVoltarLigado` evita duas cópias ligadas.
- **Registro de ações (mesmo PR #60):** `registrar(acao, alvo, detalhe, ref)` grava `ref` ("suporte:ID", "denuncias:ID")
  — a regra do admin_log não limita campos. `refDe` acha o item (ref, alvo "col:ID", ID da denúncia no detalhe ou, nos
  antigos, o chamado da pessoa com o mesmo assunto); `detalheLegivel` troca o ID da denúncia por "Denúncia de X" e a ação
  ("aviso enviado"...). Tocar na ação abre `detalheAcao` (quando, quem, alvo, detalhe + Abrir o chamado / Ver o conteúdo
  denunciado / Ver ficha). Textos longos quebram (`overflow-wrap: anywhere`).
- **Verificação do perfil (PR #61 mesclado; trava do selo no PR #62, MUDA REGRAS — não publicadas; 12 partes, 307 testes):** `verificacao.js`
  (`abrirVerificacao({aoMudar})` em Configurações e no perfil, `explicarSelo(nome)` ao tocar no selo): requisitos
  conferidos (e-mail, foto, nome e sobrenome, bio, conta ≥7 dias, sem sanção, "Resolver"), benefícios, pedido em 4 passos
  (tipo: pessoa/profissional/negócio/pública/organização; nome legal; documento RG/CNH/passaporte/RNE/CNPJ com foto JPEG
  ≤600 KB; até 3 links + motivo; declaração). `verificacoes/{uid}` {uid,categoria,nomeLegal,conhecidoComo,documentoTipo,
  documento,links,motivo,status pendente|em_analise|aprovada|recusada|cancelada,...}: só o dono e a moderação leem;
  o dono cancela (apaga a foto) e pede de novo se recusada/cancelada (cliente: 30 dias depois da recusa); a moderação
  decide e a foto do documento TEM que sair (deleteField) ao aprovar/recusar. Sem as regras novas: vai para
  `usuarios.verificacaoPedido` sem a foto. Telas: em análise (protocolo `#V`+5, etapas), verificado, não aprovado com
  motivo. Painel → Verificações refeito: KPIs, abas Esperando/Aprovadas/Não aprovadas, documento ampliável, conferências
  (nome do documento × perfil, idade da conta, denúncias, sanções, negócios, foto), motivos prontos de recusa, aviso
  automático, "Tirar o selo". **Só maiores de 18** (`dia18()` pela `usuarios.dataNascimento`; contas a partir de 16):
  requisito "Ter 18 anos ou mais" com a data em que poderá pedir + cartão `.vf-idade`; no painel, pedido de menor tem
  alerta `.ad-vf-alerta`, idade em vermelho, Aprovar travado e motivo "idade" pré-escolhido (aviso sem "30 dias"). A data
  do cadastro o dono pode mudar: a equipe confere a idade no documento (sem regra para isso).
  **Trava do selo (MUDA REGRAS; 321 testes):** `seloLiberado(uid)` em usuarios: moderação só põe `verificado: true` com
  `verificacoes/{uid}.status == 'aprovada'` (tirar é livre; `papel() == 'dono'` dá direto); perfis_publicos só aceita
  `verificado: true` se `usuarios/{uid}.verificado` já é true (função completa ali estourava 1.000 nas recusas — o
  emulador avisa 14× "1000 expressions" ao EXPLICAR recusas de perfis_publicos, inofensivo: teste "perfil público com
  TUDO junto" prova que a gravação máxima cabe). Moderação só decide pedido `pendente|em_analise`. Painel: `decidir`
  ANTES de `definirSelo` (que agora recebe detalhe para o registro); ficha: "Tirar selo" (moderação), "Dar selo direto"
  só para o dono (`darSeloDireto`: motivo `MOTIVOS_SELO` + como confirmou, obrigatório; bloqueia < 18), moderação vê
  "Ver pedido de verificação"; pedido antigo sem documento só o dono aprova. Teste `t-verif.mjs`.
- **Para o próximo chat (20/10/2026):** PRs #61 e #62 (verificação e trava do selo) mesclados. Regras com tudo desde
  13/10 (Diário, Flash, enquetes, suporte, verificação e trava do selo) **ainda não publicadas**: 12 partes em `_regras/`
  (321 testes). Depois de publicar: "Recalcular estrelas" no painel.
- **Aviso de manutenção (PR depois do #63, sem regra nova):** `manutencao.js` (importado pelo firebase.js, todas as
  páginas, também sem login): cartão fixo embaixo com X; fechado só volta em nova sessão ou com texto novo. Liga/desliga
  e texto em `ATIVO`/`TITULO`/`TEXTO`/`PREVISAO` no topo do arquivo (aumentar o `?v=` no firebase.js). Não bloqueia nada.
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
- **Para o próximo chat (20/10/2026, fim do dia):** PRs #64 (manutenção), #65 (Meus negócios), #66 (campos novos +
  estatísticas dos negócios) e #67 (testes atualizados) **mesclados**. Os 43 testes `_testes/t-*.mjs` passam com as regras
  do main (`t-flash3`/`t-voltar` às vezes falham com o emulador lento: rodar de novo). `nav.mjs` tem `garantirImagem()`.
  Regras com tudo desde 13/10 **ainda não publicadas**: 12 partes em `_regras/` (358 testes). Depois de publicar:
  "Recalcular estrelas" no painel. O aviso de manutenção (`manutencao.js`) está LIGADO (`ATIVO = true`).
  Dica: não usar `pkill -f` com nome de teste (mata o próprio shell); reiniciar o emulador se as regras parecerem velhas.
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
- **Mesmo PR (#69), parte 3 (sem regra nova):** cartão de pedido novo no chat (`cartaoPedido` em mensagens.html:
  número `#`+6 do id da mensagem, negócio, situação + etapas com nome `pd-passos`, itens com "ver todos", subtotal/entrega/
  cupom/total, entrega, pagamento, obs; negócio tem "Confirmar pedido"/"Marcar: próxima" + ⋯; cliente cancela só antes
  de confirmar; `mudarStatusPedido` publica o cartão de status de sempre); `pedido.prazo` ("30–45 min") gravado pela
  vitrine. Vitrines: botão **Filtros** (`FILTROS[TIPO]`, gaveta com contagem ao vivo "Ver N resultados", quartos e preço
  nos imóveis, `hf-filtros-{tipo}` no aparelho, etiquetas `#vtAtivos` com ×); Local + Filtros em cima e categorias
  embaixo. Início: filtro por tipo nos carrosséis (`filtroTipos`, `.hm-filtro`; revezar tem `_geracao`). Teste
  `t-pedido.mjs`, `t-filtros.mjs`. Hashtag hoje abre o Diário filtrado (`feed.html?tag=`); sugerido: página da tag no Explorar.
- **Mesmo PR (#69), parte 4:** prévia do perfil no chat com média das estrelas (`lerResumos` dos `neg_`), estrelas em
  cada negócio, selo "Perfil verificado" e @/cidade em chips; gaveta não seleciona texto. Clipe do chat = gaveta
  **Anexar** (`abrirAnexar`: Galeria, Câmera `#inputCamera capture`, Localização e Endereço vão para o campo de texto,
  Fazer pedido = prévia do perfil, cartão de cada negócio meu via `cartaoDeNegocio`). Teste `t-anexar.mjs`.
- **Anexos no suporte (PR #70, MUDA REGRA — não publicada; 12 partes, 368 testes):** `anexos-suporte.js` (sem rede.js,
  usado por suporte.js e admin-secoes.js): `suporte/{id}/mensagens.anexo` {tipo imagem|video|arquivo, url, nome}; foto
  reduzida para JPEG ≤700 KB no doc (ou Storage), vídeo só com Storage, PDF ≤500 KB no doc (20 MB com Storage); regra
  `anexoOk` (data:image/jpeg|application/pdf ou firebasestorage, ≤750000) e texto vazio só com anexo. Novo chamado: até 3
  anexos (mensagens depois do `inicio`); conversa: clipe `#chAnexar`; painel: "Anexar foto ou PDF" na resposta. Sem as
  regras: texto vai e o anexo avisa. Cabeçalhos (chat, equipe `.eq-topo`, suporte) com `user-select: none` (sem as
  "pinças" ao segurar). Teste `t-suporte-anexo.mjs`.
- **Localização no chat + teclado (PR depois do #70, sem regra nova):** Localização e Endereço do Anexar viram **cartão**
  (`cartao {tipo:"local", lat, lng, precisao, endereco}` / `{tipo:"endereco", endereco, linha2, lat?, lng?}`; `cartaoLocal`
  com mapa de azulejos do OpenStreetMap `mapaEstatico` (z16, sem chave, crédito "© OpenStreetMap"), "Como chegar" e
  "Copiar"; antes de enviar abre a gaveta com a prévia). Nome da rua (reverse) e ponto do endereço (search) pelo Nominatim
  só na hora de enviar. CSP do mensagens.html: img-src `tile.openstreetmap.org`, connect-src `nominatim.openstreetmap.org`.
  Localização antiga em texto ("📍 Minha localização: https://maps.google.com/?q=...") é desenhada como cartão.
  **Teclado escondia o campo:** todos os .html com `interactive-widget=resizes-content` no viewport; no mensagens.html a
  `.app` usa `var(--vv)` (altura do visualViewport quando o teclado abre, reserva p/ Safari). No teste os azulejos e o
  Nominatim são simulados (`ctx.route`), a rede daqui bloqueia o OpenStreetMap. Teste `t-anexar.mjs`.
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
- **Suporte em nível nacional (PR depois do #77, MUDA REGRAS — não publicadas; 14 partes, 527 testes):** `suporte-fila.js`
  (sem dependências): `FILAS` (setores pela categoria: Segurança golpe/denuncia, Moderação contestacao, Pagamentos, Negócios,
  Conta, Geral), `PRIORIDADES` urgente 2 h (golpe) / alta 8 h (pagamento, contestação ou plano nível ≥2) / normal 24 h,
  `prazoDe` (SLA da 1ª resposta a partir de `criadoEm`), `situacaoPrazo`, `ordemFila` (atrasados → prioridade → prazo),
  `textoPrevisao`, `MAX_ABERTOS = 3`. Usuário (suporte.js): selo "Prioridade X · responde em até N h" antes de enviar
  (`#supPrevisao`), **respostas da Central** pelo que escreve (`#supSugestoes`: lê `ajuda.html`, raízes de 5 letras, ≥2 iguais,
  top 3; "Resolveu, não preciso do chamado" fecha e conta em `hf-sup-resolvidos`), máximo 3 chamados em andamento, chamado
  grava `prioridade` (sem as regras: grava sem), previsão na conversa. Painel (admin-secoes.js `suporte`): KPIs Na fila/Prazo
  estourado/Urgentes/1ª resposta média/Comigo/Nota, **"Pegar o próximo da fila"** (`pegarProximo`: lê os abertos do servidor e
  trava com `runTransaction`, pula o que já tem responsável), chips das filas, filtros Sem responsável/Prazo estourado/Escalados
  para mim, "Atendimento da equipe hoje" (`.ad-sup-ritmo`), selos de prioridade/fila/prazo. No chamado: **notas internas**
  (`suporte/{id}/notas`, só a equipe), **Transferir / prioridade** e **Escalar** (`escalonadoPara` moderacao|donos; registro
  `suporte_fila`), `primeiraRespostaEm` na 1ª resposta (`atualizarChamado`, com reserva sem as regras), **respostas prontas da
  equipe** (`suporte_respostas`, grupo "Da equipe" no seletor; "Salvar como resposta pronta"). admin.js carrega também todos os
  abertos (até 2000). Import do suporte-fila no admin-secoes: `PRIORIDADES as PRIO_SUP` (já existe `PRIORIDADES` das tarefas).
  Teste `t-suporte-nacional.mjs` (fecha os chamados abertos de outros testes durante o teste e reabre no fim; `t-etapa4` precisa
  do `seed.mjs` antes, sempre foi assim).
- **Chat da equipe por canais + logo + busca do celular (PR depois do #78, MUDA REGRAS — não publicadas; 14 partes, 550 testes):**
  `equipe-canais.js` (sem deps): `CANAIS` avisos (só donos escrevem) · seguranca · moderacao · pagamentos · negocios · conta ·
  comercial (cor, desc, `fila` do suporte-fila, `papeis` padrão); Geral = o grupo antigo (`equipe_chat`, conv "equipe"). Conversa
  de canal = `"canal-<id>"` (sem "_"); mensagens em `equipe_canais/{id}/mensagens` + resumo `equipe_canais/{id}` {ultimaEm,
  ultimaTexto, ultimoAutor, ultimoNome, mencoes} (regra `canalEquipeOk`; anexos/apagadas aceitam `canal-`). Quem é de cada canal:
  `meusCanais(papel, usuarios.equipeCanais {entrou, saiu, silenciados})` (dono = todos); "Outros canais" na lista com "Entrar";
  ⋯ Silenciar/Sair; não lidas por canal no aparelho (`hf-canais-visto-<uid>`, admin.js escuta só os 7 resumos). Abas Individual |
  Canais. **Situação** `equipe_presenca.status` disponivel|pausa|fora (`C.meuStatus`, `C.mudarStatus`, `C.statusDe`; sem a regra a
  presença vai sem o campo): bolinha amarela/vazada, "Passar para…" desativa quem está fora, Suporte mostra quantos estão
  disponíveis e "Pegar o próximo" volta para Disponível. **Encerrar meu turno** (`encerrarTurno` em admin-chat.js): devolve os
  chamados (opcional), resumo no Geral com os protocolos, fica Fora. **#PROTOCOLO** no texto vira cartão (`cartoesChamado`, abre
  por `C.abrirChamado`). Transferir/escalar postam no canal do setor (`postarNaConversa`; escalar para donos = Geral com @);
  "Enviar para a equipe" no chamado (canal ou pessoa). Logo do painel = `logo-app-96.webp` (imagem que ele mandou, recortada;
  `logo-app.png` 192 px é o apple-touch-icon do painel; `logo-icone.png` saiu). Busca do topo no celular (≤900 px): só a lupa
  `#btBuscaCel`, abre o campo por cima da barra (`.ad-topo.buscando`, × fecha). Teste `t-equipe-canais.mjs`.
- **Para o próximo chat (22/10/2026):** PRs #76 a #79 **mesclados** (otimização nacional, busca/região, suporte nacional,
  canais da equipe + logo WebP + lupa do celular). Regras com tudo desde 13/10 **ainda não publicadas**: 14 partes em
  `_regras/` (550 testes). Depois de publicar: "Recalcular estrelas" no painel e criar os 5 índices (`_regras/INDICES-LEIA-ME.md`).
  Etapas que ainda faltam da lista nacional: 2) otimização do Diário, perfil e Mensagens; 3) mapa/endereços com mais capacidade
  que o Nominatim; 4) Pix automático (Mercado Pago, precisa do Blaze); 5) material do que não é programação (advogado, regras de
  publicidade dos conselhos de saúde, roteiro de teste no celular). Storage: lembrete em 26/10 (trig_0125yEkm2exoQLsnzU4hmT8s).
  Respondido por ele (22/10): os 30 dias grátis são só para quem ASSINA (primeira assinatura: dias do período pago + 30 de
  bônus; depois segue normal, renovando pelo preço do plano). É o que já está feito (`primeiraAssinatura`/`DIAS_BONUS`). Emulador: depois que o contêiner reinicia, subir de novo
  (`setsid nohup ./emulador.sh` e `setsid nohup node servidor-csp.mjs`) e rodar `node seed.mjs`.
- **Menu lateral nacional (PR depois do #80, sem regra nova):** `menu.js` com seções Explorar (+ "Perto de você" →
  `index.html#secPerto`, inicio.js rola até a seção depois de carregar), Minha conta ("Feed" virou "Diário"), Para quem
  anuncia (Meus negócios, Planos `negocios.html?planos=1`, Como anunciar), Ajuda e suporte (Central, Meus chamados,
  Reclamações, Contato), Help Floripa; itens aceitam texto pequeno (6º campo); faixa "Em todo o Brasil" + ano automático.
  Contato: chamado em destaque, horário de Brasília, prazos da 1ª resposta, formulário com Cidade/UF e "Enviar como
  chamado" → `suporte.html?categoria=&assunto=&texto=` (suporte.js preenche). Ajuda: grupo "Em todo o Brasil".
  Textos nacionais em Clientes, Profissionais, Sócios (proposta pelo formulário `#sproposta`) e Sobre. Teste `t-menu-nacional.mjs`.
  **Mesmo PR, parte 2 (estilo das grandes redes):** páginas novas `seguranca.html` (Central de Segurança: temas, sinais de
  golpe, ferramentas, dicas, "fui vítima" com MED do Pix/B.O./SaferNet, telefones 190/192/193/180/100/188) e `diretrizes.html`
  (Diretrizes da Comunidade no layout dos Termos, 9 seções). NÃO estão em `PAGINAS_LIVRES` (firebase.js): perguntar ao dono.
  `.nav-inst` (barra fixa com as 10 páginas institucionais, gerada igual em todas) e componentes no info.css (v=6):
  `.faixa-numeros`, `.topicos`, `.populares`, `.linha-tempo`, `.casos`, `.emergencia`, `.planos-mini`, `.mais-recursos`.
  Ajuda: "Navegue por tema", "Mais procuradas" (`#p-...` abre a pergunta), grupos novos Diário/Flash e Planos. Sobre: números +
  "Nossa história". Contato: "Qual é o seu caso?" (9 casos, imprensa/LGPD/jurídico pelo e-mail). Para negócios: planos + perguntas.
  Rodapés com Central de Segurança e Diretrizes. Teste `t-paginas-inst.mjs`.
  **Parte 3 (canais como as grandes redes):** atendimento só pelo chamado. WhatsApp (87 98135-2848 desde 07/12/2026; o antigo 48 99684-9431 foi perdido) só no cartão
  `contato.html#acesso` "Não consegue entrar na conta?" (mensagem pronta; link "Não consigo entrar" no rodapé do login e na
  pergunta de senha da Ajuda). Formulário do Contato só "Enviar como chamado" (sem nome; Parcerias vai para Sócios). E-mail só
  para imprensa, LGPD e jurídico (mesmo endereço, assuntos diferentes). Instagram no rodapé das páginas e do menu, "sem
  atendimento por mensagem direta". WhatsApp saiu da Ajuda, Sócios e Termos.
  Menu: abre na rolagem em que estava (`hf-gaveta-rolagem` no sessionStorage) e garante a página atual à vista; o foco no X
  usa `preventScroll` (era ele que puxava o menu para o topo). Segurança e Diretrizes entraram em `PAGINAS_LIVRES` (contas
  suspensas/desativadas leem); as páginas institucionais não usam auth-guard, já abriam sem login.
- **Início nacional (PR depois do #83, sem regra nova):** `local-escolhido.js` (sem rede.js): "Você está em ..." no lugar
  da legenda da ponte (`#localBtn`, estilo "Entregar em"), folha `escolherLocal` (GPS, cidade do perfil, Todo o Brasil,
  Estado/Cidade; `.vt-local-fundo` para o voltar.js). Grava em `hf-busca-local` (MESMA chave do "Onde procurar" das vitrines)
  e recarrega a página; escolha manual chama `esquecerPosicao()`. `perto.js` `minhaPosicao`: GPS → cidade escolhida → perfil
  (`escolhida: true`). Início: buscas populares por área (`POPULARES`), destaques/novos/imóveis com a cidade escolhida
  primeiro e títulos "em Florianópolis/SC", "Cidades em destaque" (`#secCidades`, ≥2 cidades), faixa "Negocie com
  segurança", título da página e textos nacionais. Teste `t-inicio-nacional.mjs`.
- **Sino atualizado (mesmo PR do início nacional, sem regra nova):** `avisos-agrupar.js` (sem deps): estrelas na mesma
  publicação e seguidores viram uma linha ("Ana, Bruno e mais 3 deram estrelas · média 4,7"), seções Novas/Hoje/Ontem/
  Últimos 7 dias/Últimos 30 dias/Anteriores — no painel do sino e em notificacoes.html. Tipos novos: `avaliacao` (nota 3–5 no
  negócio ou "avaliou você como cliente", vem da mesma leitura de `buscarReclamacoes`/`ouvirReclamacoes`) e `plano`
  (`avisoPlano` em planos-base.js: 7, 3 e 1 dia(s) antes e até 15 dias depois de vencer). Aba "Reclamações" virou "Negócios".
  Painel: miniatura da publicação, "Seguir de volta" (cache `seguindo-<uid>` do leituras.js), estrelas/comentários/marcações
  abrem `usuarios.html?post=`. Número do sino (categoria.js e rede.js) conta plano e avaliações. Teste `t-sino.mjs`
  (`FIRESTORE_EMULATOR_HOST=127.0.0.1:8085`). `t-enquete2.mjs` falha também sem estas mudanças (ambiente).
- **Notificações profissionais (mesmo PR #84, sem regra nova):** `avisos-lista.js` (sem rede.js) desenha a lista no painel do
  sino E em notificacoes.html (`criarLista({raiz, uid, ganchos})`; ganchos: abrir, botaoSeguir, responderVinculo, salvarPrefs,
  marcarTodasVistas, miniatura, extra). Barra "Todas | Não lidas" + ✓✓ + ⚙, filtros por categoria (`CATEGORIAS`: mensagens,
  publicacoes, seguidores, enquetes, social, negocios, suporte), "Pedidos do social · N" no topo, linha com etiqueta do tipo,
  prévia, botões de ação, miniatura e menu ⋯ (lida/não lida, remover, desativar a categoria). Lidas/removidas no aparelho
  (`hf-notif-<uid>`; ids iguais no painel e na página: s_, c_, m_, r_, e_, k_, x_). Preferências `usuarios.prefNotif`
  ({categoria:false}; suporte sempre ligado), evento `hf:prefs-notif`; categoria.js e rede.js (`contarNovos`) não contam o que
  foi desligado. painel-avisos.js só carrega os dados e cuida da gaveta. Testes `t-sino.mjs` (24 verificações), `t-etapa4.mjs`
  atualizado (`.nt2-item`).
- **Ajustes do sino e das abas (PR depois do #84, sem regra nova):** reclamação já respondida (`respondida` em
  avisos-reclamacoes.js: resposta em `reclamacoes/{id}.texto` ou `queixas.resposta`) mostra "Respondida" e "Ver sua resposta"
  (sem o botão azul); suporte/aviso só ficam com botão azul enquanto não lidos ("Ler aviso" → "Ver aviso"); prévia corta em
  3 linhas no `span` de dentro (antes a 3ª linha aparecia pela metade). Abas `.nav-inst` no estilo das centrais de ajuda: só
  texto, sublinhado na atual, nomes curtos (Ajuda, Clientes, Negócios), categoria.js põe as abas num `.nav-inst-trilho` (barra
  sólida, esmaece só as abas nas bordas: `.tem-esq/.tem-dir`) e centraliza a aba atual; no computador ficam centralizadas.
- **Sobre com a história (mesmo PR #85):** sobre.html ganhou "Por que a Help Floripa existe" (os dois lados), "Como funciona"
  (intermediadora, sem vínculo, preço combinado), "Nossa história" detalhada (2025 ideia/ecossistema/marca; 2026 plataforma,
  rede social, Saúde e Comunidade; Hoje "Pronta para crescer"), "Como a Help Floripa se sustenta" (grátis para quem procura,
  planos para negócios, Comunidade grátis, dados não vendidos) e "Nada inventado". Hero manteve "para todo o Brasil" (área de
  atuação ainda em aberto). Nada privado na página (R$ 50 mil, Finep, cofundador, comissão). Foto do menu lateral com borda
  neutra (`.gaveta-avatar`; anel colorido só para quem tem flash).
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
- **Enquetes para muita gente (PR depois do #87, MUDA REGRAS — não publicadas; 15 partes, 561 testes):** contagem em 10
  pedaços `enquete_contas/{alvo}_{fatia}` {n0..n3} para enquete pública E anônima: o voto leva `fatia` (0–9, `sortearFatia`)
  e o pedaço sobe +1 na MESMA gravação (writeBatch; regra `fatiaSobe(d)` nos dois votos; `enquete_contas/{cid}` só aceita id
  `^[df]_id_[0-9]$` com o voto da pessoa sendo criado agora, na fatia dele). Documento único antigo (`enquete_contas/{alvo}`)
  e voto sem fatia são recusados (nada disso estava no ar). `enquetes.js`: `FATIAS`, `lerContasEnquete` (consulta
  `documentId in` os 10 ids, soma; guardado 90 s em `hf-enq-contas`; o autor sempre lê na hora), `contarVotos` usa os pedaços.
  `blocoEnquete` (pedido dele, 22/10): as % só aparecem para o AUTOR (sempre, lido na hora) e para os outros quando a
  enquete ACABA (`precisaContas` = autor || encerrada || votou numa enquete antiga sem fim); quem votou vê a escolha marcada
  e "Voto registrado · resultado em <data>". Encerrada lê `resultadoFinal` (guardado de vez em `hf-enq-res`).
  Votar ou passar pela enquete não lê a contagem. "Ver votos": números pela contagem + "Mostrando as N pessoas mais recentes"
  (lista até 300). `limpar-contas.mjs` desconta o pedaço do voto (público e anônimo). Teste `t-enquete-escala.mjs`
  (FS_PORTA=8086, medidor conta `contagensPor` coleção). `t-caixa` (para em `.notif`) e `t-enquete2` (notificação do Bruno)
  falham igual no código de antes.
- **Enquete no Flash (PR depois do #88, sem regra nova):** "Adicionar ao seu flash" de publicação com enquete:
  `imagemDaPublicacao` (stories.js) desenha o cartão com selo ENQUETE, prazo ("Termina em"/"Encerrada"), pergunta e opções;
  com resultado (barras, %, 🏆 na mais votada, "Resultado final · N votos") quando a enquete acabou, ou "Parcial" quando quem
  compartilha é o autor (`resultadoParaCartao`); senão "Toque em “Ver publicação” para votar". Layout cabe entre y=250 e
  1690 (`TOPO`/`MAXH`): com enquete a foto vai até 3:4 e a legenda encolhe para 1 linha se faltar espaço; texto sem foto em
  letra grande. Imagens com limite de 4 s (`carregarImg(url, limite)`; antes uma foto lenta travava o "Preparando...") e
  carregadas junto com o resultado (`Promise.all`); desfoque do fundo por miniatura 54×96 esticada (sem `ctx.filter`).
  Selo do criador "Enquete de X". Teste `t-enquete-flash.mjs` (CPU 6× mais lenta: 0,9–1,8 s).
- **Publicações no Flash + compositor (PR depois do #89, sem regra nova):** pedido dele: os outros tipos no Flash no mesmo
  modelo da enquete (o Diário NÃO muda). `imagemDaPublicacao` em blocos: cabeçalho (foto, nome, "local ou Diário · data",
  marca HELP FLORIPA), foto com "1/N" + bolinhas quando tem várias, só texto = cartão de citação (aspas, letra 56→40 até
  caber), legenda, bloco ENQUETE ou CAIXA DE PERGUNTAS (`caixaBloco`, campo "Escreva sua resposta…", pílula "Anônima"),
  estrelas embaixo quando há notas (`lerResumosEstrelas`), rodapé em 1 linha (letra encolhe). Selo do criador por tipo.
  **Nova publicação:** a barra de 8 ícones + contador passava da largura no celular (a folha escorregava para o lado);
  agora `.pub-campo` (contador dentro, campo cresce até 45% da tela), selo "Publicando no Diário" e grade 4 colunas
  "Adicionar à publicação" (`.pub-ferr` com ícone + nome; `.ativo` em Enquete, Perguntas, Marcar, Local, Agendar).
  Testes `t-enquete-flash.mjs` (6 tipos), `t-compositor.mjs` (360/390 px e computador, sem passar da largura).
  **Diário no mesmo modelo (pedido dele depois):** só texto ≤500 sem foto/enquete/caixa = `.post-texto.citacao` (feed.js; caixa
  com aspas, letra 18 px, "ver mais" com 7 linhas); enquete e caixa de perguntas no Diário com o MESMO bloco (fundo
  accent 7% sobre `--panel-2`, borda accent 20%, opções/campo em pílula com borda); a caixa perdeu o degradê laranja/roxo
  (o visor do Flash `.escura` continua branco). Cores pelas variáveis do tema: no escuro ficam os tons escuros do site.
- **Salvos no mesmo modelo (PR depois do #90, sem regra nova):** `miniModelo(post, autor)` em usuarios.html (só quando
  `desenharGrade(..., { salvo: true })`; a grade do perfil não mudou): enquete = selo ENQUETE + pergunta (2 linhas) + até 2
  opções em pílula com bolinha ("+N opções"); caixa = selo PERGUNTAS + pergunta + campo "Escreva sua resposta…"; texto =
  citação (aspas azuis à direita, abaixo do marcador). Fundo accent 7% sobre `--panel-2` (cores do tema). Foto com
  enquete/caixa ganha o selo `.sv-tipo`. Capas das coleções: texto em `.col-cel.txt.mm-capa` (sem as cores sortidas do
  `tomDoTexto`). CSS `.mm*` no fim do rede.css.
- **Regras publicadas por ele em 26/10/2026** (tudo desde 13/10: as 15 partes de `_regras/`, 561 testes). Os "não
  publicadas" acima valem só como histórico. Conferir com ele: "Recalcular estrelas" no painel e os 5 índices
  (`_regras/INDICES-LEIA-ME.md`). Daqui em diante, regra nova volta a precisar de publicação manual.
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
- **App (PWA) + ligações no chat da equipe (27/10/2026, mesmo PR das ligações):** `manifest.webmanifest` (nome, start_url
  `index.html?origem=app`, standalone, fundo #000, atalhos Mensagens/Diário/Meus negócios/Notificações), ícones novos sem os
  cantos brancos `icone-192/512.png` e `icone-maskable-192/512.png` (feitos do android-chrome-512, fundo #011a38 com brilho
  ciano), `<link rel="manifest">` em todas as páginas, `sw.js` (páginas sempre da rede, `offline.html` estilizada sem
  internet; só guarda ícones/offline — nunca JS, para não prender versão velha; registrado no firebase.js só em https).
  Chat da equipe: Vídeo e Ligar nas conversas individuais (`equipe_dm`; regra aceita conversas OU equipe_dm), registro
  "📞 Ligação de voz · N s" como mensagem. Música livre: a rede daqui bloqueia FreePD/Incompetech, não deu para baixar e
  conferir licenças — deixado de lado (combinado com ele).
  **Imagens novas dele (27/10):** ícone só da ponte com neon azul → `icone-192/512`, `icone-maskable-*` (arte em ~72%),
  `apple-touch-icon.png`, `android-chrome-*`, `favicon*` (fundo preto); ícone com o nome → `icone-nome-512.png` (reserva);
  logo deitada com a frase → `logo-horizontal.png` (tela offline, `mix-blend-mode: lighten` some com o retângulo preto).
  Bolinha do Google (busca): `favicon-48x48`/`favicon-96x96`/`favicon-192x192.png` feitos do maskable (cabem no círculo),
  `<link rel="icon" sizes="96x96">` em todas as páginas; o Google só troca quando passar de novo pelo site.
- **Saúde e Comunidade no Início e no Explorar (27/10/2026, PR depois do #102, sem regra nova):** `comunidade-cartao.js`
  (sem deps: `CAT_COM`, `comunidadeNoAr` = disponível + não oculto + ≤60 dias, `lerComunidade` 40 por `atualizadoEm` com cache
  "inicio-comunidade" 10 min, `cartaoComunidade` `.cm-mini` com foto ou emoji na cor do tipo + selo De graça/rateio/Perdido/
  Encontrado, `filtrosComunidade`). Início: `#secSaude` (consulta própria `tipo == saude`, cache "inicio-saude", sem pausados,
  cidade escolhida primeiro) e `#secComunidade` (filtro por tipo, aviso amarelo "Proibido vender ou cobrar", "Ver tudo").
  Explorar: `#secComunidade` (cidade da pessoa primeiro) e aba "Comunidade" na busca (recentes + `buscarNoServidor`).
  Teste `t-comunidade-inicio.mjs`.
- **Saúde e Comunidade nacionais e otimizadas (27/10/2026, PR depois do #103, sem regra nova; 2 índices novos):**
  `por-local.js` (sem deps): `lerPorLocal(fb, docsComValidade, {colecao, filtros, loc, limite, minimo, noAr, chave})` lê a
  cidade (`cidadeIbge` número), depois o estado e só então o Brasil, parando com `minimo` itens; cada nível no cache 10 min;
  com índice (filtros + `atualizadoEm` desc) e, sem ele, lê sem ordem e ordena na tela. `quandoVisivel` (IntersectionObserver,
  600 px): Início só lê Saúde/Comunidade quando a seção chega perto (seções sem `hidden`, `preencher` esconde se vier vazio).
  Local: "Você está em" ou, sem escolha, a cidade do perfil (`localSecoes`). Títulos "em {cidade}"/"em {estado}"/"no Brasil".
  Cartão da Comunidade mostra a distância (`a._dist`, `comDistancia`). Explorar: cidade do perfil (`dados.uf/cidadeIbge`).
  Índices novos: `comunidade` uf+atualizadoEm e cidadeIbge+atualizadoEm (firestore.indexes.json + INDICES-LEIA-ME: agora 7).
  Teste `t-comunidade-inicio.mjs` (35 anúncios mais novos em SP não escondem os 7 de Florianópolis; só carrega ao rolar).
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
- **Aba Chamadas em Mensagens (28/10/2026, mesmo PR #106, sem regra nova; 2 índices novos `chamadas` de/para + criadoEm):**
  terceira aba em `.modos` (Pessoal | Negócios | Chamadas), `renderizarChamadas`/`lerChamadas` em mensagens.html (50 de cada
  lado; sem índice lê 150 sem ordem), feitas/recebidas/perdidas por dia, filtro Perdidas, ligar de volta, "Limpar registro"
  no aparelho (`hf-chamadas-<uid>`). Teste `t-registro-chamadas.mjs`.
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
  **Parte 3 – Diário + página (PR depois do #113, sem regra nova):** feed.js `ordenarPrincipais`: mistura fixa
  (`sorteioFixo(uid:janela:id)` no lugar do `Math.random`) e `comDescoberta` (relevancia.js): 1 a cada 5 a partir da 3ª =
  publicação de quem a pessoa não segue, não vista, com ≤3 notas e ≤1 comentário; no máximo 2 do mesmo autor nas 10
  primeiras; depois `espalharAutores`. O que já foi visto continua descendo (×0,35). Página `como-ordenamos.html` (modelo das
  Diretrizes, 8 seções), link no rodapé das 13 páginas institucionais, no menu (seção Help Floripa), Termos seção 6, Ajuda,
  Profissionais (FAQ) e na nota da gaveta dos planos. Teste `t-diario-justo.mjs` (Diário mostra 10 por vez: clicar `#maisFeed`).
  Em aberto: com perfis iguais, o bônus pode pôr 4 pagantes nos 5 primeiros (sugerido a ele: no máximo 1 pagante nos 4
  depois de cada espaço pago; ainda sem resposta). As 3 partes estão feitas.
- **Abas e listas das páginas institucionais (PR depois do #114, sem regra nova):** `.nav-inst` em ordem alfabética nas 11
  páginas (Ajuda, Clientes, Contato, Diretrizes, Negócios, Parcerias, Privacidade, Segurança, Sobre, Termos). Listas com ícone
  (`.lista-check`, `.plano-mini`, `.confianca`, `.dicas`) deixaram de ser `display: flex`: o ícone fica `position: absolute` e o
  texto corre (com flex, `<strong>`/`<a>` no meio da frase viravam colunas, ex.: Diretrizes seções 1 e 4, Segurança).
- **Barra de baixo + Diário | Registros (PR depois do #115, sem regra nova):** pedido dele: Explorar e Comunidade na barra de
  baixo; no topo, no lugar do Explorar, **Registros** (textos e enquetes). `barra-rede.js` (sem deps): 5 itens Diário ·
  Explorar (`feed.html?aba=explorar`) · Comunidade · Mensagens · Perfil, `montarBarra/marcarBarra/pintarAvatarBarra`, CSS
  próprio só sem o rede.css; `rede.js` `montarBarraRede` usa ele; mensagens.html tem a barra fixa no HTML (5 itens) e a
  comunidade.html monta a barra (Comunidade marcada). feed.js: `ABAS` diario|registros|explorar, `urlAba`, `abaDaUrl`;
  **Diário = com foto/vídeo (`temMidia`), Registros = sem mídia (texto, enquete, caixa)**, `daAba` (com #hashtag ou local
  mostra tudo); Registros sem a fileira do Flash e com outro texto no campo de publicar; publicar leva à aba certa; Explorar
  sem as abas do topo; na barra, Diário/Explorar trocam sem recarregar (clique interceptado). Testes: os que criam texto/
  enquete abrem `feed.html?aba=registros`; Explorar = `#barraRede [data-barra=explorar]`; duas abas no mesmo navegador
  travam o Firestore do teste (t-salvos usa a mesma aba). Teste `t-barra-registros.mjs`. Etapa B (com Blaze): exibições somadas no servidor e ranking pré-calculado por cidade/categoria.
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
- **Diário único + Republicar + nome atual (29/10/2026, PR depois do #117, MUDA 1 REGRA — não publicada; 16 partes, 640
  testes):** pedido dele: Diário e Registros viram UM Diário (fotos, vídeos, textos, enquetes). feed.js: `ABAS` diario|explorar
  (`?aba=registros` antigo abre o Diário), sem `#abasFeed`, filtro de tipo `#tiposFeed` (`TIPOS_FEED` Tudo/Fotos e vídeos/Textos/
  Enquetes e perguntas, `doTipo`, filtra o já lido: `todosPosts` → `posts`, `mostrarFiltrados`), atalhos Foto/Enquete/Flash/Local;
  formulário sem o seletor `#pubModo` ("Publicando no Diário"). **Republicar** (rede.js): `republicacoes/{postId}_{uid}` {postId,
  uid, postAutorId, nome, criadoEm} (regra: não a própria, autor confere, sem bloqueio; delete quem republicou/moderação);
  `carregarMeusRepublicados` (cache "repub-uid" 10 min), `contarRepublicacoes` (count 5 min), `alternarRepublicar`,
  `verQuemRepublicou` (no próprio post o botão abre a lista). Barra: Comentar · Salvar · **Republicar (meio)** · Compartilhar ·
  **Enviar (último)**, números num selo no ícone (`b.contar`), nomes com `clamp` para caber em 360 px. Diário: `buscarRepublicados`
  (de quem você segue, 7 dias, índice `republicacoes` uid+criadoEm — agora 11 índices) → "Fulano republicou" (`.post-repost`),
  idade conta da republicação, empurrão social. Aviso para o autor (tipo `republicacao`, id `p_`) em rede.js/notificacoes/
  painel-avisos/avisos-lista/categoria.js. `gosto.js` PESO.republicar. Conta apagada: conta.js e limpar-contas apagam.
  **Nome antigo no Flash:** cada `diario` guarda o nome/foto de quando foi publicado; `compartilharNoFlash` usa o perfil de
  agora, `atualizarMinhasPublicacoes()` (rede.js, roda ao entrar se nome/foto mudaram — marca `hf-pub-perfil-<uid>` — e ao
  salvar o perfil/foto) grava o nome/foto atuais nas até 300 publicações da pessoa (uma por uma); sino/notificações trocam
  nome/foto pelos do perfil (`ganchos.perfis` em avisos-lista.js, `docsPorIds`). **Entrega revisada (ordenarPrincipais):** as
  suas publicações só sobem nas 3 primeiras horas (antes ficavam sempre em cima com o empurrão de "sigo"), agendada conta a
  idade de quando apareceu, região = lugar escolhido (`regiaoLeitor`, antes só o perfil), já vista ×0,3, filtro por tipo depois
  da ordem (antes o Diário de fotos filtrava as 60 lidas e quebrava o 1 a cada 5 da descoberta). Teste `t-republicar.mjs`;
  `t-sino` espera os nomes atuais do perfil.
- **Diário compacto + link da publicação (29/10/2026, PR depois do #118, sem regra nova):** pedido dele: tirar do topo o
  cartão "Diário", a caixa de publicar (com os atalhos Foto/Enquete/Flash/Local) e a fileira de filtros. Agora: "+" no topo
  (`#btnComporFeed.topo-criar`, no lugar do `.topo-espaco`, abre o formulário direto), flash pelo "Seu flash", e uma linha fina
  `.filtro-feed.compacto`: "Principais ▾" (texto, sem pílula) + `#tiposFeed` só com ícones (grade/imagem/registros/enquete,
  nome no title). **Link de uma publicação = `feed.html?post=ID`** (`abrirPublicacao` em explorar.js: a tela `.visor-exp` com
  topo "Publicação · Nome · @nick", a publicação e "Mais para você" embaixo; vistas com origem "link"); `ganchos.abrirPublicacao`
  no feed: o "Ver publicação" do Flash fecha o visor e abre a publicação ali (antes ia para `usuarios.html?post=`, que abria o
  perfil com uma folha por cima). Cartão do Mensagens, notificações, Explorar, estatísticas e "Copiar link" usam o link novo;
  `usuarios.html?post=` continua funcionando (links antigos). Flash: "Ver publicação" menor e no rodapé, logo acima do "Responder" (`.story-post-linha`; solto por cima cobria a
  legenda do cartão), reações rápidas (`.story-bandeja`) flutuando em cima do rodapé (escondidas ocupavam espaço), t-flash-cfg dá
  plano ao Bruno (flash no negócio só com plano),
  "Preparando..." some quando o criador abre, foto do criador medida com `offsetWidth` (durante a animação de abrir
  `getBoundingClientRect` pegava o cartão encolhido e sobrava uma faixa escura) + ResizeObserver. Teste `t-diario-compacto.mjs`.
  Testes do Flash/Diário falham com dados que sobraram de outros testes (flashes da Ana, 60 recentes cheios): rodar `seed.mjs` antes.
- **Estrela no Flash + Visualizações + resposta da caixa no flash (29/10/2026, mesmo PR #120, MUDA 1 REGRA — não publicada;
  16 partes, 650 testes):** pedido dele: trocar o raio por uma estrela para curtir o flash e deixar perguntas, visualizações
  e quem reagiu como no Instagram. Visor: `.story-estrela` (no lugar do `⚡`, `curtir()`; dourada quando dada, estrela grande
  `.story-estrela-voa`; com respostas desligadas fica sozinha `.story-so-estrela`). Grava `stories/{id}/reacoes/{uid}`
  {curtiu, emoji, em} (merge; regra: só o próprio uid, não no próprio flash, emoji da lista REACOES + ⭐, `em == request.time`;
  lê só ele e o autor); o que eu curti fica no aparelho (`hf-flash-curtidos`, sem leitura por flash). Reações rápidas
  continuam indo como cartão no Mensagens e também gravam `emoji`. Sem a regra: a estrela vai como reação "⭐" pelo Mensagens.
  Autor: "Visto por N" + estrela com o número (`.story-vistos-est`); `verQuemViu` = folha "Visualizações" (números de
  visualizações/estrelas/reações, filtros Todos · Estrelas · Reações, estrela e emoji na foto de cada pessoa, quem curtiu
  primeiro, botão de mensagem que escreve ali e manda pelo Mensagens). "Ver publicação" sem o nome (como no Instagram; o nome
  fica no aria-label). Caixa de perguntas: "No flash" em cada resposta (`compartilharRespostaNoFlash` em stories.js: cartão
  1080×1920 com a pergunta e a resposta, sem o nome de quem respondeu → `abrirCriador({ imagem, selo })`). Testes
  `t-social2` (estrela, reação gravada, Visualizações, mensagem) e `t-diario-compacto` (caixa → flash, estrela sozinha).
- **Reels + público da publicação + auditoria do Diário (29/10/2026, mesmo PR #120, MUDA 1 REGRA — não publicada; 16 partes,
  663 testes; 1 índice novo, agora 12):** pedido dele: "no lugar de fotos, os vídeos (tipo reels)" → no filtro do Diário o
  ícone de foto virou **Reels** (`TIPOS_FEED` tudo/reels/textos/enquetes; "reels" não filtra, abre `reels.js`
  `abrirReels({lista, oculto, comecarEm, aoNovo})`: tela cheia `.reels` z 4000, um vídeo por vez com scroll-snap, toca com 70%
  na tela, som 🔇/🔊, toque = pausa, toque duplo = 5 estrelas, `barraInteracao` na coluna da direita `.reel-lado` e as
  estrelas + autor + Seguir + legenda embaixo `.reel-info`; vídeos = já lidos + `diario mediaTipo == video` (índice
  mediaTipo + criadoEm; sem ele 60 sem ordem); `feed.html?reels=1|ID`; voltar fecha). **Vídeo novo só com Storage**
  (`USAR_STORAGE`): sem ele o botão Vídeo do formulário fica escondido e os Reels ficam vazios.
  **Público da publicação** (`publico-alvo.js` sem deps + `publico-tela.js`, que recebe as funções do rede.js por parâmetro):
  `diario.publico` {idadeMin/idadeMax 16–100, genero f|m, local brasil|estados(ufs ≤27)|cidades(códigos IBGE em texto, ≤10)|
  perto({lat,lng,km 5–300,nome}), seguidores todos|seguidores|novos}; regra `publicoOk` (create e update; "TUDO junto" cabe).
  Formulário: botão "Público: Todos ▾" (`#pubPublicoBtn`) ao lado de "Publicando no Diário" → folha (Quem vê, Idade com faixas
  e De/até, Gênero, Lugar com UFs/cidades por estado/perto da minha cidade ou localização + raio, resumo e nota). Sem a regra:
  não publica e avisa. ⋯ da sua publicação → "Público da publicação" (`editarPublicoDoPost`) e aviso `.post-publico` só para o
  autor. **Quem lê** (`leitorDe`/`combinaPublico`, tudo no aparelho): idade de `usuarios.dataNascimento`, `usuarios.genero`
  (novo, privado: Configurações → Gênero `#cfgGenero` e campo opcional no cadastro), lugar escolhido ou cidade do perfil,
  posição (`minhaPosicao`, espera 1,5 s), segue ou não. Vale no Diário (`postOculto` do feed.js), Explorar e Reels; no perfil
  e pelo link continua aparecendo (direcionamento, não privacidade — dito na tela e na Política de Privacidade). Sem idade/gênero
  informado = não vê publicação com esse filtro.
  **Auditoria** (`t-auditoria-diario.mjs`, 86 verificações celular+computador): achou e corrigiu o voto perdido na enquete
  (tocar antes de carregar não fazia nada: `votar` espera `carregar()`; `recarregar` zera o cache) e o Explorar usando o
  estado do perfil em vez do lugar escolhido (`regiaoEu`). Medido (carga): Diário 318 leituras/3,7 MB na 1ª visita (fotos em
  `data:`), 38 na 2ª; Explorar 444/36. Os ouvintes do sino (rede.js `ouvir`, até 100 docs cada) releem a cada página.
- **Promover, tipos de publicação, Reels e marcações (29/10/2026, PR depois do #121, MUDA REGRA — não publicada; 16 partes,
  692 testes):** Público virou PÁGINA em tela cheia no estilo "Promover" (`publico-tela.js` `escolherPublico(atual, ajuda)`,
  `.pa-pagina` z 5300, Esc/voltar fecham só ela): Automático | Personalizado, Quem vê, Localização em abas (Todo o Brasil,
  Estados com atalhos Sul/Sudeste, Cidades por UF, Raio 5–300 km), Idade (faixas + controle duplo), Gênero, **alcance estimado
  real** (`estimarAlcance`: `getCountFromServer` em `perfis_publicos` por `uf in`/`cidadeIbge in` em lotes de 30, raio = cidades
  do `geo-cidades.json` dentro do círculo, até 300; seguidores pela contagem de `relacoes`; barra = fração do Brasil; idade e
  gênero só dizem "até") e **públicos salvos** (`usuarios.publicosSalvos` ≤10). No formulário: tile "Público" na grade e no topo
  só o rótulo (`#pubPublicoBtn` é um span). **Tipos de publicação** (`TIPOS_PUB` em rede.js, seletor `#pubTipos`: Texto · Foto ·
  Vídeo (só com Storage) · Enquete (`#pubEnqueteBtn`) · Perguntas (`#pubCaixaBtn`), um por vez, `mudarTipo` tira o que não cabe
  e avisa): `diario.tipo` + regra `tipoOk` (ver `_regras/LEIA-ME.md`); **texto com UMA imagem = cartão casado**
  (`blocoCasado` em rede.js, `estilo: "casada"`, até 500 letras; Diário, tela da publicação, perfil → aba Textos, Explorar
  `.casada-tile`); no Texto, a 2ª imagem muda para Foto. Grade com 8 botões: Imagem/Fotos ou Vídeo, Marcar, Hashtag (põe "#"),
  Local, Agendar, Público, **Ajustes** (`abrirAjustesPub`: quem pode comentar desta publicação, ocultar o número de estrelas
  `diario.ocultarNotas` → `.sem-notas` para os outros, anônima da enquete/caixa e as regras do tipo), Rascunhos. **Marcações**
  `pessoasEmPilha(uids, opc)` em rede.js: até 3 fotinhas + "+N" e "com Ana e mais 2 pessoas", toque = lista; no Diário (todos
  os tipos), tela da publicação, perfil, Reels e menções do Flash (`.story-mencoes escuro`). **Reels:** ícone novo `i-reels`
  (filtro, aba do perfil, vazio), som com ícones `i-som`/`i-mudo` (sem emoji), legenda em 2 linhas com "mais", marcados, local,
  barra de progresso, no computador coluna 9:16 no centro; vídeo do Diário tem botão "Abrir nos Reels" (`.video-reels`) e o do
  Explorar abre direto nos Reels. **Links:** `usuarios.html?post=` redireciona para `feed.html?post=`; aberta de outra página
  do site, um "voltar" volta para ela (`daOrigem`); aberta de fora, a proteção "Sair?" (confirmar.js) só arma depois que a
  tela da publicação/Reels fecha. Testes `t-tipos-pub.mjs`, `t-video.mjs` (Storage ligado: vídeo sobe e toca no Diário/Reels,
  Flash e Mensagens), `t-publico-reels.mjs` (alcance nacional: SC+PR, Salvador+Manaus), `t-compositor.mjs`, `t-coment.mjs`.
- **Correções do celular (29/10/2026, PR depois do #122, sem regra nova):** prints dele. (1) **"Já vi" do Flash por conta**:
  `hf-stories-vistos-<uid>` e `hf-flash-curtidos-<uid>` (`conjuntoDaConta` em stories.js; flash-negocio.js idem) — antes uma
  chave só por aparelho: a outra conta via os flashes como vistos. (2) **Gaveta do chat fechada** (chat-gaveta.js, o iframe fica
  carregado escondido) marcava como lidas as mensagens da conversa aberta e não avisava: `avisarQuadro` põe
  `__hfGavetaAberta` no iframe + evento `hf:gaveta`; mensagens.html `escondida()` (aba escondida OU gaveta fechada) em
  marcarComoLida/notificar/som. (3) **Número das Mensagens conta mensagens** (não conversas): `mensagens-novas.js`
  (`contarNovas`: 1 contagem por conversa com novidade, `criadoEm > última leitura`, guardada por `atualizadoEm` em
  sessionStorage; `textoMensagens` → "enviou 26 mensagens") em rede.js (`avisos.mensagens[].n`), categoria.js, painel-avisos.js
  e notificacoes.js; menu até "99+". `mandarMensagem` (rede.js) grava `vistoEm` de quem envia. (4) **"Ver publicação" no Flash
  como no Instagram**: área de toque `.story-post-area` sobre o cartão → balão `.story-post.balao` onde tocou (pausa o flash);
  o balão abre a publicação POR CIMA do flash (`abrirPublicacao(id, {sobreFlash, aoFechar})`, `.visor-exp.sobre-flash` z 4950)
  e o "voltar" retorna ao flash, que continua. (5) **Enquetes antigas zeradas**: votos de antes da contagem em pedaços —
  `lerContasEnquete` cai para o documento único antigo + `enquete_votos` contados por opção quando os pedaços somam 0
  (`resultadoFinal` não guarda zero de vez); enquete sem `fimEm` termina 7 dias depois de publicada (`DIAS_ENQUETE_ANTIGA`
  em blocoEnquete, `comFimImplicito` no cartão do Flash). Quem votou vê "Voto registrado · o resultado sai em <data> e você
  recebe uma notificação"; autor sem votos vê "Nenhum voto ainda". (6) **Local no topo da publicação**: nome numa linha e
  `.sub-linha` "📍 Local · 3 h" numa linha só (o local encurta com "…"; sem local, "@nick · 3 h"). (7) **Marcados no cartão
  da publicação no Flash**: até 3 fotinhas + "+N" e "com Ana e mais 2 pessoas" (`imagemDaPublicacao`, `MARC_H`).
  O "com Douglas e Edilson" sem fotinhas do print era a versão antiga em cache (não era por causa das regras).
  Teste `t-correcoes-social.mjs`; `t-diario-compacto` (balão e voltar ao flash).
- **Flash: teclado, Aa, visor e Visualizações (30/10/2026, PR depois do #123, sem regra nova):** prints dele comparando com o
  Instagram ("não faça igual, seja original"). (1) **Teclado espremia o criador** (`resizes-content` + `.flash-caixa 100dvh`):
  `medirCartao` em stories.js prende a altura do `.flash-palco` em px no celular (`pointer: coarse`) enquanto um campo do
  criador está focado; `--tecl` (quanto o teclado cobre) e `.flash-criar.teclado` fazem `.flash-figs`/`.flash-edtxt` terminarem
  acima do teclado, o modo Texto centralizar na parte à vista e a legenda subir; `.flash-criar { overflow: clip }`.
  (2) **Aa refeito:** alinhamento (`t.alinha` center/left/right, `ALINHAS`, `iconeAlinha`; vale no DOM e no canvas), fundo atrás
  do texto, régua em cunha na lateral (`.fe-regua`), letras em pílulas com o nome (`.fe-letra`; LETRAS + "Forte" e
  "Manuscrita"), cores numa fileira; tocar fora conclui. (3) **Visor:** `.story-post-area` só no miolo (22% de cada lado
  ficam para voltar/passar) e o balão só com toque rápido e parado (≤10 px, ≤350 ms); deslizar acompanha o dedo
  (`translateX` + `rotateY`, `perspective` no `.story-visor`), toque rápido para o lado também troca, gesto curto volta.
  (4) **Visualizações** (`verQuemViu(s, aoFechar, flashes)`): fita dos seus flashes no ar com a contagem (`getCountFromServer`
  em `vistos`), "Publicado há X · some em N h" (`restaTexto`), estrela e emoji como selos na foto, ⋯ de cada pessoa abre
  `.vv-acoes` (Mensagem, Ver perfil, Ocultar/Mostrar flashes → `flashConfig.ocultarDe`). Ícones novos `i-olho-off`, `i-pessoa`.
  (5) Configurações do Flash: `.cfg2-ic` sem cor (pedido dele). Teste `t-flash-teclado.mjs` (teclado simulado encolhendo a
  tela com o campo focado; toques/arrastos pelo CDP).
- **Flash igual ao que foi feito (30/10/2026, PR depois do #124, sem regra nova):** 20 prints dele comparando com o Instagram.
  **Visor:** `.story-quadro` 9:16 (palco, sombra, legenda e as figurinhas interativas dentro; `object-fit: contain`) — antes no
  celular a foto era `cover` em 100vw×100dvh, cortava as laterais e as figurinhas não ficavam onde foram postas. Celular
  comprido (`max-aspect-ratio: 9/17.4`): `--reserva` 68 px e o campo de responder fica embaixo do quadro. Enquete/perguntas:
  `encaixar(w, fx, fy)` desenha em 300 px e escala (`--k`) para 74% do quadro (= criador), centro preso entre 11% e o rodapé;
  `.story-quadro` tem `pointer-events: none` (só figurinhas/links/área da publicação recebem toque). Tempo ao lado do nome;
  `tempoDoFlash`: 5 s por foto, +2,5 s com enquete/perguntas/publicação/link, +1,5 s com legenda > 80. ⋯ do seu flash:
  Visualizações, Salvar foto (`salvarFotoFlash`), Compartilhar (`compartilharLinkFlash`, feed.html?flash=ID), Configurações
  do Flash. Fita das Visualizações troca o flash de trás (`irPara`, 4º parâmetro de `verQuemViu`). Estrela sem as regras: a
  reação "⭐" pelo Mensagens vai uma vez por flash (`estrelaAvisada`); o cartão diz "Deu uma estrela no seu flash".
  **Criador:** ferramentas em coluna à direita (`.flash-ferr` column); "Amigos próximos" virou a estrela `.flash-amigos` por
  flash (`paraAmigos`, `_publico` em `camposDestino`, o `gravar` tira o "_"; botão verde "Amigos próximos"; sem lista abre
  `escolherPessoas`); texto na foto `width: max-content` (perto da borda quebrava letra a letra) e o canvas quebra igual
  (`quebrarLinhas`, 88% da largura); `.flash-palco { overflow: clip }` (com texto passando da borda o cartão rolava para o lado
  e cortava os painéis); figurinhas em pílulas `.fig-pilula` (ícone colorido, `i-calendario` novo). **Mensagens:** cartão do
  flash `.fc-mini > img` (a foto do perfil no topo ficava esticada como faixa), emoji da reação no canto. Respostas da caixa:
  `.cx-acoes` quebra linha. **Bug antigo:** o X da `#folhaPerfil` FECHADA continuava tocável no canto de cima (só com
  `.aberta` agora). Teste `t-flash-visor.mjs`; `t-caixa` e `t-enquete2` passam de novo.
- **Flash parte 2 – Arquivo, Destaques, pincel e sino (30/10/2026, mesmo PR #125, MUDA REGRAS — não publicadas; 16 partes,
  718 testes; 2 índices novos, agora 14):** pedido dele "completo como no Instagram, com o estilo da Help Floripa".
  **Arquivo:** o site APAGAVA os flashes vencidos (`limparVencidos`); agora ficam guardados (`flashConfig.arquivo`, padrão
  ligado; desligado apaga os vencidos menos os destacados). Regra de `stories` nova: lê o autor, o que tem < 26 h
  (`request.time - duration.value(26,'h')`) ou `destacado == true` (e moderação); o autor só atualiza `destacado`. Por isso
  consultas de flashes de OUTRA pessoa precisam do prazo: `flashesNoArDe(uid)` (autorId + criadoEm >= 24 h, índice novo;
  sem ele, as últimas 24 h de todos filtradas; com as regras antigas, a consulta antiga) em anelNoPerfil, abrirFlashPorId e
  config; `flash-negocio.js` `noAr` igual (índice negocios array-contains + criadoEm). Mensagens: cartão de flash com
  permission-denied = "Flash indisponível". `abrirArquivo({selecionar, marcados, titulo, botao})` (12 por vez, índice
  autorId + criadoEm desc; sem ele 60 de uma vez; abrir um flash fecha a folha e volta para ela ao fechar o visor).
  **Destaques:** `destaques/{id}` {uid, nome ≤30, ids 1–100, capa (∈ ids), capaMini JPEG 132 px ≤30000, criadoEm,
  atualizadoEm} (regra `destaqueOk`); `destaquesNoPerfil(corpo, uid)` (usuarios.html, no fim do `.pf-corpo`: Novo · destaques ·
  Arquivo no seu; só os destaques nos outros; segurar = `editarDestaque`), `abrirDestaque` (visor com `lista` + `destaque`:
  nome no topo, data do flash), `adicionarAoDestaque` (botão "Destacar" no rodapé do seu flash e no ⋯), `novoDestaque`
  (arquivo → nome), `gravarDestaque`/`tirarDoDestaque`/`marcarDestacados` (põe/tira `stories.destacado`). `abrirVisor`
  usa `mapa` (lista própria) no lugar de `porAutor`. Sem as regras: criar destaque avisa que falta publicar.
  **Criador:** pincel `abrirPincel` (caneta, marca-texto, neon, borracha, espessura, desfazer; traços 0–1 em `tracos`,
  `pintarTracos` no canvas `.flash-desenho` e na foto final), figurinhas Emoji (`EMOJIS_FIG`, `t.emoji`, toque troca o
  tamanho) e Hashtag (`fig-hashtag`), fundo do texto em 3 estilos (sem → cor cheia → escuro transparente `t.vidro`,
  `FUNDO_VIDRO`). **Sino:** `flash-avisos.js` (`lerReacoesFlash`: seus flashes de 48 h + reacoes; tipo `flash`, id
  `f_<flash>_<uid>`, "deu uma estrela e reagiu com 🔥 ao seu flash", abre `feed.html?flash=`) em rede.js/painel-avisos/
  notificacoes/avisos-lista. Conta apagada: conta.js e limpar-contas.mjs apagam `stories` (com vistos/reacoes) e `destaques`.
  `vitrine.js?tipo=X&v=53` aumentado à mão. Teste `t-flash-destaques.mjs` (23).
- **Flash: @, figurinhas tocáveis, cores e respostas (02/11/2026, PR depois do #125, MUDA REGRAS — não publicadas; 16 partes,
  732 testes):** prints dele. (1) **Modo Texto espremido ao trocar a letra:** o `pintar()` tirava e recolocava o campo (perdia o
  foco → `medirCartao` media de novo com o teclado aberto). Agora o campo fica, `bLetra/bFundo` com `pointerdown`
  preventDefault e `medirCartao` também considera teclado aberto quando a tela está 120 px menor que a maior vista (`vhMax`).
  (2) **Menções (@):** botão `.flash-arroba` com o número (foto, vídeo e texto) → lista "Menções" (`abrirMencoes`: figurinhas
  com mostrar/ocultar/tirar, escritos no texto, ocultas); sugestões ao digitar "@" no texto, na legenda e no Aa (`ligarArroba`,
  `.fe-arroba`; ordem: @ que começa > nome > contém, recentes `hf-mencoes-rec-<uid>` sobem; com 2+ letras busca em
  `nicknames` por prefixo de documentId); olho cortado = **menção oculta** (só o aviso; figurinha oculta fica tracejada e não vai
  desenhada). Grava `stories.mencoes` (todas) + `stories.mencoesOcultas` (`mencoesParaGravar`); visor esconde as ocultas.
  (3) **Figurinhas tocáveis** `stories.toques` (até 8 textos): `l|nome|lat|lng|x|y|w|h` (Localização agora usa a busca de lugar
  `escolherLocal(aoEscolher)` exportada do rede.js), `h|tag|...`, `m|uid|...`; posições medidas no `desenharFoto` (`t._area`);
  visor `figurinhasTocaveis` → `.story-fig-toque` + balão (feed.html?local= / ?tag= / perfil). Legenda do visor com `comMencoes`.
  (4) **Enquete/caixa com cor** (`cor` escuro|azul|rosa|laranja|verde|roxo, `CORES_FIG`/`temaFig` no rede.js, `seletorCor` no
  criador, classes `tema-*`) e opções com borda à vista. (5) **Publicação apagada:** `apagarFlashesDaPublicacao` (feed.js e
  usuarios.html) apaga os seus flashes com `postDe.postId`; o visor confere (`publicacaoExiste`) e pula/apaga (`pularFlash`).
  (6) **Respostas da caixa** (`verRespostasCaixa`): topo com a pergunta e números, Todas | Novas (`hf-cx-visto-<uid>`), busca
  (8+), por dia, balão e ações. Regras: criação do flash virou `flashNovoOk(d)` (o "TUDO junto" estava no limite de 1.000;
  `local` como mapa separado estourava, por isso foi para dentro de `toques`); sem as regras grava sem os campos novos
  (`semCamposNovos`). Galeria: o site abre o seletor do sistema (Android "Fotos"); grade própria só como app instalado.
  Teste `t-flash-mencoes.mjs`.
- **Flash parte 2 dos prints de 02/11 (mesmo PR #126, sem regra nova):** celular: cartão do criador de ponta a ponta (sem a
  moldura em degradê, `@media (max-width: 699px)`). **Todo flash começa para todos** (`paraAmigos = false`; a escolha "Quem vê"
  saiu das Configurações do Flash — ele reclamou que sempre abria em Amigos próximos; a estrela verde vale só para aquele flash).
  **Pinça e giro** com dois dedos em textos, figurinhas, emojis e fotos por cima (`gesto` + `baseGesto/moverGesto/soltarGesto`;
  o 2º dedo pode cair fora da figurinha: `pointerdown` em captura no palco; `t.rot` em graus, desenhado com `g.rotate`;
  `LIMITE_TAM`); enquete/perguntas/link só arrastam. **Figurinhas no modo Texto** (camada à mostra, `desenharCamada` usada por
  `desenharFoto` e pelo `extra` do `desenharTexto`; publicar texto e foto pelo mesmo caminho, com enquete/caixa/toques).
  **Fotos** (`bImagens`, `abrirImagens`): trocar o fundo, **foto por cima** (`t.ft`, `lerImagem` reduz, até 4; toque troca a
  moldura sem/branca/redonda e traz para a frente; lixeira tira) e **modelos com várias fotos** (`MODELOS` 2/2/1+2/3/4/6,
  `montarModelo` monta 1080×1920 e vira o fundo). **@:** a mesma pessoa não entra duas vezes; cada figurinha de menção tem
  Na tela | Só na lista (`t.soLista`: não é desenhada, aparece em "Mencionados") | Oculta. Cor da enquete/caixa com **prévia ao
  vivo** (`previaFig`) e as 7 cores numa fileira. Painel aberto esconde a coluna de botões. Segurar o flash não abre o menu
  "baixar imagem" (`contextmenu` + `-webkit-touch-callout`). **Visor com teclado** (responder/caixa): o `.story-quadro` fica
  com o tamanho preso em px enquanto um campo está em uso (`teclado-preso`). Uma enquete e uma caixa por flash (como o
  Instagram). Teste `t-flash-gestos.mjs` (pinça via CDP com dois toques).
- **Flash parte 3 dos prints de 02/11 (PR depois do #127, sem regra nova):** os prints dele mostravam localização, # e @ sem
  abrir nada porque as **regras não estão publicadas** (sem elas o `semCamposNovos` grava sem `toques`) — avisado a ele.
  **Atividade do flash** (`verQuemViu`, opções `{aoApagar, aba}`): barra `.vv-barra` com o número de quem viu + Destacar +
  lixeira (apaga e tira da lista do visor, `tirarDaLista`), abas Visualizações | Enquete (opções com %, barra e quem votou;
  anônima só números) | Respostas (cartões `.vv-resp` na cor da caixa, tocar = Pôr no flash/Ver perfil/Apagar); no seu flash,
  "Ver votos" e "N respostas · ver" abrem a atividade na aba certa (`paraAtividade`). Segurar miniatura/imagem não abre o menu
  do navegador (`contextmenu`). **Lugar e # como no Instagram:** o balão abre folha (`abrirLugarFlash`: mapa de azulejos do
  OSM `mapaDoLugar` — CSP img-src `tile.openstreetmap.org` em feed.html/usuarios.html —, Como chegar, Ver no Diário e grade
  das publicações ≤3 km entre as 80 recentes; `abrirHashtagFlash`: contagem + grade `tags array-contains`). **@ escrito no
  Aa** vira área tocável (`t._arrobas` medidos no canvas, girados junto; entram em `toques` como `m|uid`). **"Também em N
  negócios"** numa linha, tocável → lista com o link de cada negócio. Temporizador: desligado → 3 s → 10 s. Aviso (toast) no
  criador/visor: pílula escura embaixo (não cobre a coluna). Menções: "N de 10" e botão "Tirar os @ da foto e mostrar só em
  Mencionados" (3+ figurinhas). Teste `t-flash-atividade.mjs`.
- **Flash etapa 1 "profissional" (PR #129, sem regra nova):** enquete/caixa no visor e na prévia do criador no padrão do
  Instagram (cartão branco, faixa `--band` na cor com a pergunta em branco, pílulas, barra animada na cor; Escuro = cartão
  escuro; Diário não muda); lugar/#/@ no 1º estilo com texto em degradê (`GRAD_FIG`, DOM `.fig-grad` e canvas). **Mesmo PR,
  lista nova dele:** resposta da caixa vira FIGURINHA (`compartilharRespostaNoFlash` → cartão PNG transparente como `t.ft`
  estilo 3 = pronto, fundo em degradê; "Trocar o fundo" não apaga); ⋯ das Visualizações = `abrirOpcoes` (Enviar mensagem,
  Ver perfil, Ocultar); **barra do tempo por requestAnimationFrame** (`animarBarra`; o categoria.css desliga transições com
  "remover animações"); tempos: foto 5 s, com enquete/caixa/publicação/link 10 s, legenda longa +3 s, máx. 15 s, vídeo o
  tempo dele; **voltar/Esc/X no criador**: painel aberto fecha só o painel (`fecharPainel`), com conteúdo abre "Sair do
  flash?" (Salvar como rascunho / Descartar / Continuar editando; com essa folha aberta, voltar = continuar); **rascunhos**
  no aparelho (IndexedDB `hf-flash-<uid>`, até 10: `guardarRascunho/lerRascunhos/apagarRascunho/abrirRascunhos`, pílula
  "Rascunhos · N" no cartão vazio, reabre foto/posição/filtro/figurinhas/pincel/menções ocultas; publicar apaga o rascunho);
  **desfazer** (↶ `.flash-desfazer`, `marcar()` antes de cada mudança, até 40 passos; lixeira mostra "toque para desfazer").
  Testes `t-flash-figurinhas.mjs`, `t-flash-rascunho.mjs`.
- **Flash: responder no chat, voltar ao flash e fotos sem menu (02/11/2026, PR depois do #129, sem regra nova):**
  Responder uma resposta da caixa de perguntas (atividade do flash e `verRespostasCaixa`) = `responderNoChat(uid, cartao)`
  (rede.js): garante a conversa, guarda o cartão em `hf-cartao-pendente` e abre a GAVETA do chat (`chat-gaveta.js`) por cima,
  com o cartão `{tipo:"caixa", pergunta, resposta, cor, itemTipo f|d, itemId, autorId}` (`cartaoRespostaCaixa`) pronto; a
  pessoa escreve e envia lá (cartão + texto). mensagens.html: `cartaoCaixa` (faixa da cor + resposta + "Ver flash/publicação"),
  barra pendente "Respondendo: …", resumo "💬 Caixa de perguntas: …"; na gaveta, `?conversa=` abre sem passo no histórico
  (um voltar fecha e volta ao flash). **voltar.js:** `.hfc` virou `div.hfc` (a gaveta do chat também é `.hfc` e ficava
  como camada sempre aberta: 2 voltar para fechar). chat-gaveta tira o foco do iframe ao fechar. **Voltar ao flash:** ao
  sair da página com um flash aberto (`pagehide`, `_flashAtual`) ou por `irParaPerfil`, guarda `hf-flash-volta` {id, pagina};
  `voltarAoFlash()` (feed.js e usuarios.html; também no `pageshow` da memória do navegador) reabre o mesmo flash se a
  navegação é "voltar". Atalho **Salvar rascunho** no criador (`.flash-salvar-rasc`, aparece com algo feito). Bolinhas
  de cor com espaço para o anel. **`sem-menu-imagem.js`** (firebase.js, rede.js, categoria.js, mensagens.html): segurar
  foto/vídeo/canvas não abre "Copiar/Baixar/Compartilhar imagem" em nenhuma página (pedido dele; campos de texto normais).
  **Barra de flashes nacional:** `carregar()` lia os 400 MAIS ANTIGOS do país (24 h); agora só de quem você segue
  (`autorId in` 30 por consulta + criadoEm, índice existente autorId + criadoEm desc; sem ele, os 300 mais novos).
  Teste `t-flash-respostas.mjs`.
- **Flash: editor na figurinha, rascunho e voltar dos perfis (02/11/2026, PR depois do #130, sem regra nova):** prints
  dele (Instagram). Enquete e caixa de perguntas editadas NA PRÓPRIA FIGURINHA (`editorVivo(tipo, t)` em stories.js,
  `.flash-fig-viva`): cartão no meio da parte que o teclado deixa à vista, pergunta escrita na faixa colorida (`.fv-perg`),
  opções nas pílulas e a tracejada "Adicionar outra opção..." vira opção ao digitar (`.fv-nova`; Backspace na vazia tira a
  partir da 3ª), botão colorido em cima troca a cor a cada toque (`.fv-cor`, ordem de `CORES_FIG`), pílulas embaixo:
  Anônima e "Termina em 24 h ▾" (1/6/12/24 h). `seletorCor`/`previaFig` saíram. Atalho de rascunho pergunta antes
  ("Quer salvar como rascunho?": Salvar e continuar / Salvar e sair / Cancelar); "Rascunhos · N" acompanha quando apaga
  (`abrirRascunhos(aoAbrir, aoMudar)`). **Voltar ao flash depois de abrir um perfil:** `irParaPerfil` não fecha mais o
  visor antes de trocar de página (o passo do histórico era desfeito junto); vindo de uma lista (Mencionados,
  Visualizações) espera o passo dela sair antes de navegar; `window.__hfNavegando` (rede.js `abrirPerfil`) faz o
  voltar.js não desfazer passo durante a troca; usuarios.html: perfil aberto por `?perfil=` vindo de outra página do site
  fica sem passo próprio (`data-sem-voltar`), então UM voltar volta ao flash; na página de perfis, fechar o perfil reabre o
  mesmo flash (`vaiReabrir`). @ da legenda e lista Mencionados passam pelo visor (`comMencoes(alvo, texto, abrir)`,
  `pessoasEmPilha` `opc.abrirPerfil`, `perfilDoFlash`). **Bug achado:** o flash aberto de dentro de uma folha (foto de
  outra pessoa no perfil) abria POR BAIXO dela; folhas agora sobem de 2 em 2 (`5000 + pilha.length * 2`) e o visor fica
  em cima da folha aberta. Teste `t-flash-editor-vivo.mjs` (22). `t-caixa` (linha 81), `t-diario-compacto` (104) e
  `t-social2` (102) já falhavam antes, iguais.
- **Flash: limitador, desfazer/refazer, respostas no chat e Responder direto no Mensagens (02/11/2026, PR depois do #131,
  sem regra nova):** prints dele. **Limitador de fotos:** o seletor do celular não limita quantas a pessoa marca; se vierem
  mais do que cabe, `escolherDentre(arqs, max)` abre "Escolha até N fotos" (`.fe-escolha`, as primeiras já marcadas com o
  número da ordem, "N de N", a 5ª não entra, "Usar N"); "Foto por cima" conta as que já estão (`vagas`, botão "mais 2"/
  "4 de 4"). **Desfazer/refazer** (`.flash-hist` no alto do cartão: ↶ · "Desfeito: Mover texto" · ↷; `marcar(rotulo)`,
  `nomeFig(t)`, `renomearUltimo`, `avisarHist`, pilhas `historico`/`refeitos` até 40, Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y; some
  ao arrastar e com painel aberto; apagar na lixeira avisa "Foto apagada · toque em ↶ para desfazer"). **Chat no modelo
  único (como o Instagram):** `cartaoFlash`/`cartaoCaixa` em mensagens.html = `.rsp`: linha pequena ("Você respondeu ao
  flash de Ana"), miniatura compacta 132 px 9:16 (`.rsp-mini`, toque abre; "Flash indisponível" cinza) ou cartão da caixa
  compacto (`a.rsp-cx`), emoji da reação no canto (`.rsp-emoji`) e o texto num balão igual aos outros (`.rsp-txt`, cores
  `--bubble-me/other`); a bolha não tem mais fundo/borda. **Responder (caixa) abre a página de Mensagens de vez**:
  `responderNoChat` → `irParaPagina(url)` (rede.js: fecha as folhas, espera o passo sair do histórico e navega) com
  `mensagens.html?conversa=ID&volta=1` (abre a conversa sem passo próprio: um voltar volta ao flash, que reabre). Teste
  `t-flash-limite-desfazer.mjs` (18); `t-flash-respostas`, `t-flash3`, `t-voltar` atualizados.
- **Flash: topo, caixa em foco, câmera direto e voltar mais rápido (02/11/2026, PR depois do #132, sem regra nova):**
  prints dele. Topo do visor: foto e nome abrem o perfil (`.story-vai-perfil` → `irParaPerfil`), texto do topo em
  `.story-quem-tx` (min-width 0: o "Também em 1 negócio" passava por baixo do avião). **Caixa de perguntas em foco:**
  tocar no campo leva o `.story-cx` para `.story-cx-foco` (fixo, do tamanho do `visualViewport`, cartão no meio acima do
  teclado, `focarCaixa`/`soltarCaixa`/`medirFoco`); topo/rodapé somem (`.cx-foco`); tocar fora devolve. **Criador:** com
  "Abrir a câmera direto", o cartão fica escuro com "Abrindo a câmera…" (`.abrindo-cam`, `hf-cam-ok` no aparelho) em vez de
  mostrar por 1 s a tela Câmera/Galeria. **Voltar de um @/link do flash:** feed.html/usuarios.html têm um script no `<head>`
  que, se `hf-flash-volta` bate e a navegação é "voltar", põe `html.hf-volta-flash` (tela preta, z 4890) até o visor
  abrir (`tirarCapa` em stories.js, 7 s no máximo); feed.js chama `voltarAoFlash()` logo depois do `iniciarRede`
  (antes esperava o Diário carregar). Teste `t-flash-topo-volta.mjs` (11).
- **Flash: Teste (quiz), nome fixo e configurações (02/11/2026, PR depois do #133, MUDA 1 REGRA — não publicada; 16
  partes, 741 testes):** figurinha **Teste** (como o "Teste" do Instagram) = enquete com `enquete.certa` (índice da opção,
  sem `fimEm`; regra `enqueteOk`: `certa` int < opções; x/y agora num regex só para caber no limite de 1.000). Criador:
  pílula "Teste" (verde), `editorVivo("teste")` com letras A–D (tocar marca a certa, `.fv-letra`), uma enquete OU um teste
  por flash; prévia `.fe-teste`. Visor (`blocoEnquete` em rede.js, `teste`): letras, a certa só aparece depois de
  responder (verde ✓, a errada vermelha ✗), % na hora, "Você acertou!"/"a certa era a C", animação `acertou`/`errou`; o
  autor vê "N respostas · X% acertaram"; sem notificação de resultado (`registrarEnquete` pula). Sem as regras:
  `semCamposNovos` tira `certa` e grava como enquete de 24 h (avisa). Topo do visor: linhas extras em `.story-quem-sub`
  (absolutas) — o nome fica na altura da foto. **Configurações do Flash:** cartão "Criar flash" (`flashConfig.modoInicial`
  foto|texto, `perguntarRascunho`, Rascunhos N + "Apagar todos") e textos de Respostas/Atividade atualizados. Teste
  `t-flash-quiz.mjs` (14). Pergunta aberta: o que falha no teclado do app instalado (PWA).
- **Flash: Contagem regressiva + Público do flash (02/11/2026, PR depois do #134, MUDA REGRAS — não publicadas; 16 partes,
  758 testes):** pedido dele "completo e profissional". **Contagem** `stories.contagem {titulo ≤40, fim (5 min a 1 ano),
  cor?, x, y}`: `cartaoContagem(c)` (module-level em stories.js: faixa com o título, "CONTAGEM REGRESSIVA", casas dias/h/min/s
  andando a cada 1 s, "Termina seg. 9 de nov., 14:50", "Terminou! 🎉"), pílula "Contagem" nas figurinhas, `editarContagem(t)`
  (nome na faixa, Dia/Hora com o calendário e relógio do campos.js, atalhos Em 1 hora/Hoje 20h/Amanhã 20h/Em 7 dias, cor),
  `t.ct` no criador (não vai desenhada, não gira). Visor: `.story-enq.story-ct` (encaixar), quem vê toca "Lembrar-me" →
  `contagem_lembretes/{flash}_{uid}` {flashId, autorId, uid, titulo, fim, criadoEm} (regra: confere título/fim/autor no
  flash com get; lê a pessoa e o autor; apaga a pessoa); o autor vê "N pessoas pediram lembrete" (count + lista). Aviso no
  sino: `lerReacoesFlash` (flash-avisos.js) junta os lembretes que acabaram (até 7 dias) como tipo `flash` com `contagem`
  (`textoFlash` → "· a contagem “X” terminou ⏰"). Conta apagada: conta.js e limpar-contas apagam os lembretes.
  **Público do flash** `stories.alvo` (mesmo formato de `diario.publico`): botão `.flash-alvo` (ícone alvo) na barra de cima
  do criador abre `escolherPublico` (publico-tela.js, `ajuda.sub` "Quem vê este flash"; `ajudaPublico` exportado do rede.js),
  dica embaixo mostra o público, rascunho guarda. Quem vê: `podeVer` → `noPublico` (`combinaPublico` com `leitorAgora()`:
  dados da conta + lugar escolhido + posição). Regras: `flashNovos2Ok` dentro de `extrasFlashOk` (contagem: chaves, título,
  fim; alvo: só as chaves) — para caber no limite de 1.000, x/y da enquete e da caixa viraram um regex só e saíram
  conferências repetidas (tamanho das opções, tipo da pergunta). Sem as regras: `semCamposNovos` tira contagem/alvo e avisa.
  Teste `t-flash-contagem.mjs` (16); `t-flash-cfg` atualizado ("Criar flash").
- **Deslizar para o Flash, avisos e regiões (02/11/2026, PR depois do #134, sem regra nova):** `deslizar-flash.js` (sem deps):
  deslizar o dedo para a direita abre o criador do Flash (indicador "Novo flash" com anel que enche; abre ao passar de
  ~110 px). Só no toque, com a conta entrada, começando a 28 px da borda (a borda é do "voltar" do celular) e até 70% da
  tela, ignorando campos/vídeo/canvas, listas que rolam para o lado (`overflow-x` auto/scroll), `[data-sem-deslizar]`,
  qualquer janela aberta (`CAMADAS`) e conversa aberta (`body.chat-aberto`). Ligado pelo `montarBarra` (barra-rede.js: Diário,
  Explorar, Mural, Mensagens, Perfil, Notificações), mensagens.html e inicio.js. Abre na hora com `window.__hfAbrirFlash`
  (feed.js e usuarios.html); nas outras vai para `feed.html?novoFlash=1`. **Avisos (toasts)** iguais em todas as páginas
  (`.toast`, `.vt-toast`, `.cm-toast`, `.ad-toast`, mensagens/social): `width: max-content`, até 440 px, centralizados,
  `text-wrap: balance`, entrada suave; número fica junto da palavra seguinte (`(R\$|\d)\s+` → espaço fixo); no Flash
  ficam embaixo, acima do rodapé (`bottom: 92px`). Contagem: dia e hora com `minmax(0, …)` (cortava a hora). Público →
  Estados: atalhos das 5 regiões (`REGIOES`, toque põe/tira, acesa quando completa). Teste `t-deslizar-flash.mjs`.
- **Deslizar entre abas, app mais rápido e campo do chat no app (02/11/2026, PR depois do #135, sem regra nova):** pedido
  dele: o Flash pelo gesto só no Diário; nas outras abas da barra, deslizar troca de aba. `deslizar-flash.js`: dedo para a
  ESQUERDA = próxima aba, para a DIREITA = anterior; no Diário (1ª aba) para a direita = Flash (`window.__hfAbrirFlash`,
  feed.js). Aba atual = link `aria-current="page"` da `#barraRede`, troca clicando nele. Carrossel só bloqueia se ainda rola
  para o lado do gesto (`examinar`/`podeRolar`, folga 8 px: o trilho do Explorar para em 2 px). Início e Notificações sem gesto.
  Selos "⚡ Flash" e "⚡ Flash de X" (repost) saíram do topo do visor. **Service worker** (sw.js `hf-app-3`/`hf-arq-1`): `?v=` e o SDK do gstatic vêm do
  aparelho (cache-first; versão nova apaga a velha, até 500), imagens/json do site stale-while-revalidate, páginas da rede com
  navigation preload; registrado também em 127.0.0.1 (testes: `navegador({ sw: true })` +
  `PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS=1`). Medido com 4G lento simulado: perfil 9,7 s → 0,9 s, mural 5,1 → 0,4,
  Diário 8,6 → 0,4 (páginas já visitadas). **Campo de mensagem sumido no app instalado:** mensagens.html `--vv` agora é
  sempre a altura visível (`min(innerHeight, vv.height)`) e, se o rodapé ainda sair da tela, encolhe o que falta
  (`__hfMedirTela`, também ao abrir a conversa) — causa no aparelho dele não reproduzida aqui (provável 100dvh errado no app).
  `nav.mjs` acha sozinho o Chromium 1243. Testes `t-deslizar-flash.mjs`, `t-sw-rapido.mjs`.
- **Gestos estilo Instagram, prerender, envio duplo e enquete (02/11/2026, PR depois do #136, sem regra nova):**
  `deslizar-flash.js` refeito: a página (`main.pagina` ou `.app`) acompanha o dedo e a aba vizinha aparece ao lado
  (`.df-painel` com ícone e nome; no Diário para a direita = painel azul "Novo flash"); solta depois de 1/3 da tela ou com
  deslize rápido (> 0,45 px/ms e > 30 px); sem aba para o lado, "estica" 44 px e volta; Diário ↔ Explorar entra pelo outro
  lado (mesma página). **Prerender** (`preparar`, speculation rules `immediate`, só Chrome; até 4 por página): a página de
  destino é preparada quando o gesto trava e no toque num item da barra. No teste o prerender não liga (o roteamento do
  Playwright desativa), então não foi medido. `marcarVista` espera `prerenderingchange` (página preparada não conta vista).
  Barra: `:active` com escala e `touch-action: manipulation`. **Chat:** o teclado Android devolvia a palavra para o campo
  depois de enviar e o 2º toque mandava duas vezes: `ultimoEnviado` (2 s), `limparEco` em input/compositionend/keyup e
  depois de 0/120/400 ms; mesmo texto na mesma conversa em 2 s não sai de novo. Enquete do autor: "1 voto · só você vê até
  acabar" numa linha com "Ver votos"; "Visto por N | ★ N" com divisória e rostos 24 px. Testes `t-deslizar-flash.mjs` (deslize
  rápido com toques sintéticos: o CDP manda devagar demais), `t-chat-eco.mjs`.
- **Páginas mais rápidas: cópia do aparelho primeiro + código fora do HTML (02/11/2026, PR depois do #137, sem regra nova):**
  medido com `_testes/medir-rapido.mjs` (2ª visita, 4G simulado 150 ms/1,6 Mbit/s, service worker ligado): Mensagens
  3,4 → 0,9 s, Perfil 1,75 → 0,7 s, Diário 1,5 → 1,0 s. Causas: (1) o HTML do Mensagens tinha 388 KB (código e estilo
  dentro da página, e página sempre vem da rede) → `mensagens-app.js` + `mensagens.css` e `usuarios-app.js` (saíram do
  HTML; o service worker guarda pelo `?v=`; páginas agora 40 KB e 14 KB); (2) leituras em fila no servidor antes de
  mostrar algo → `rapido.js` (sem deps): `docRapido(fb, ref, aoAtualizar)` = `getDocFromCache` na hora + servidor por trás;
  `docsRapido(fb, consulta, chave, aoAtualizar)` só usa a cópia se a consulta já trouxe algo antes (marca `hf-rapido-*`).
  `iniciarRede` (rede.js): conta e perfil público em paralelo pela cópia; as gravações (sincronizar o público, busca,
  e-mail novo) só com a versão do servidor; quando ela chega, `dados` é atualizado no mesmo objeto e dispara `hf:dados-conta`.
  Mensagens: perfil, conta e bloqueios juntos pela cópia (antes 3 esperas seguidas). **Ao mexer no código do Mensagens ou
  do perfil: os arquivos agora são `mensagens-app.js`/`mensagens.css`/`usuarios-app.js`** (o HTML só tem a marcação).
- **Rede social numa página só (02/11/2026, PR depois do #138, sem regra nova):** decidido com ele: página única SÓ na parte
  social; vitrines/institucionais continuam páginas separadas (Google, links). `rede.html` + `rede-app.js` (casca): 4 quadros
  (iframes) que carregam UMA vez — feed (Diário + Explorar, trocam por dentro com `window.__hfTrocarAba`), mural, mensagens,
  usuarios; trocar de aba = mostrar outro quadro (rolagem e estado ficam), os que faltam carregam sozinhos com a tela parada
  (`carregarOutros`, 1 a cada 2,5 s). API `window.__hfShell` (definido no `<head>` do rede.html): `ir(k)`, `atual` (getter
  com defineProperty), `marcou(k, w)` (barra-rede `marcarBarra`), `destinoDe(href, w)` ("aqui" | aba | null), `vizinho`,
  `comecar/mover/terminar` (deslize: as DUAS abas andam juntas, a vizinha aparece de verdade; no quadro o gesto usa `screenX`).
  Histórico: sair da aba inicial = 1 passo (`hfPasso`), entre as outras só troca; dentro da rede o feed não cria passo ao
  trocar Diário/Explorar. Quadro escondido recebe `__hfGavetaAberta = false` + `hf:gaveta` (o Mensagens não marca lido).
  `quadro-rede.js` (sem deps): `casca()` (parent === top com `__hfShell`), `ligarQuadro()` (barra-rede `montarBarra` e
  mensagens-app.js): na rede, link para outra aba troca de aba, o resto (vitrine, perfil de outra pessoa, notificações)
  abre no próprio quadro (`_top` das gavetas vira o quadro); fora da rede, os itens da barra levam a `rede.html?aba=`.
  feed/mural/mensagens/usuarios.html abertos SOZINHOS e SEM parâmetros vão para a rede (script no `<head>`; com parâmetros
  — post, perfil, conversa, flash — ficam sozinhos). Proteção anti-embutir das 31 páginas aceita a casca (`hfRede`);
  mensagens/ajuda/suporte: na rede = `na-rede`, não `embutido`. Login/conta dentro do quadro → a página inteira. **Testes:**
  `nav.mjs` grava `hf-sem-rede` (páginas sozinhas, como antes); `navegador({ rede: true })` liga a rede. Teste `t-rede.mjs`.
- **Sino enxuto (02/11/2026, PR depois do #140, sem regra nova; 6 índices novos, agora 20 na tabela do LEIA-ME):**
  decidido com ele: FICA no sino = seguidores, estrelas, comentários/respostas, marcações, republicações, resultado de
  enquete, contagem regressiva que terminou, Social, reclamações, avaliação de você como cliente, plano e suporte/avisos.
  SAIU (fica só na página de origem) = mensagens (número no ícone do Mensagens continua; categoria "Mensagens" saiu de
  `CATEGORIAS`), pedidos/orçamentos (cartões no Mensagens), estrelas/reações do Flash (Atividade do flash; `lerReacoesFlash`
  agora só lê os lembretes de contagem), respostas da caixa (aba "Novas" da caixa), reações em comentários e avaliação boa do
  negócio (bolinha "N novas" no cartão do Meus negócios: `novasBoas`, `hf-aval-visto-<uid>`, marcado no `pagehide`).
  `sino-fontes.js` (sem deps): `fontesDoSino`, `lerFonte`/`ouvirFonte` = só as 30 mais novas por fonte (`orderBy criadoEm desc`),
  e sem o índice (`failed-precondition`) cai na consulta antiga (60 sem ordem); usado em rede.js (ao vivo), painel-avisos.js e
  categoria.js. **Na rede (rede.html) só UMA aba ouve o sino:** `S.sino` em rede-app.js (`virarDono`, `assinar`, `publicar`,
  `marcarVistos`, `largar`; a dona sai no `pagehide` e outra assume); rede.js `ouvirAvisos` → dona (`ligarAvisos`,
  `window.__hfSinoDono`) ou assinante (`__hfSinoRecebido`). Antes: até ~860 documentos por página × 4 abas; agora até ~240 uma
  vez. Emulador é HTTP/1.1 (6 conexões por endereço, cada aba do Firebase segura 2): a 4ª aba da rede às vezes não conecta no
  teste — no Firebase de verdade é HTTP/2. Testes `t-sino-enxuto.mjs`, `t-sino` (atualizado), `t-flash-destaques`,
  `t-correcoes-social` e `t-caixa` (este já parava antes na linha 81, no "Responder" antigo).
- **Vistas em lote + "já vi" na conta (03/11/2026, PR #141 mesclado, sem regra nova):** `marcarVista` (rede.js) põe a
  vista numa fila (`filaVistas`) que sai numa gravação só (writeBatch) a cada 6 s, com 20 na fila ou quando a página some
  (`visibilitychange` hidden, `pagehide`, aba escondida na rede = `hf:gaveta`). Mesmo documento `diario/{id}/vistas/{uid}`.
  Lote recusado (vista que já existia) é dividido ao meio até isolar a recusada. "Já vi" agora é da CONTA:
  `usuarios.vistos` (últimas 400, gravada ao esconder a página e no máximo 1×/min junto com os lotes) + `hf-vistas-<uid>`
  no aparelho (a chave antiga `hf-vistas`, por aparelho, passa para a 1ª conta que abrir); `juntarVistosDaConta` no
  `montar` do iniciarRede. Outro aparelho não tenta gravar de novo e o Diário desce o já visto nos dois. Obs.: o Firestore
  cobra cada documento do lote; o ganho é menos envios/bateria e nenhuma gravação repetida entre aparelhos. Teste
  `t-vistas-lote.mjs`. `t-social2` para no `.flash-ferr-btn.letra` (antes da conferência da vista), igual sem a mudança.
- **Anti-spam do Diário e do Flash (03/11/2026, PR depois do #141, MUDA REGRAS — não publicadas; 16 partes,
  762 testes):** Diário (feed.js): `POR_AUTOR = 3`; `buscarSeguindo` corta em 3 por pessoa (`limitarPorAutor`) e, se 1–2
  pessoas encheram as 20 do lote de quem você segue, lê o lote de novo SEM elas (só nesse caso); `ordenarPrincipais`:
  cada publicação a mais da mesma pessoa ×0,55 e só as 3 melhores de cada pessoa por leitura (as suas não contam).
  Publicar no Diário já tinha limite de 20/dia (`ritmo.js` + `ritmoOk('pub')`). **Flash:** tipo `flash` no `ritmo`
  (50/dia; `LIMITES.flash`, chave `flash` só vai quando é flash — com as regras do ar as outras ações continuam), regra
  `ritmoOk('flash')` no create de `stories`; `gravar` (stories.js) usa `comRitmo` e, com as regras de antes
  (permission-denied), grava sozinho como antes. Para caber no limite de 1.000 do "flash com TUDO junto", x/y do
  `linkFlashOk` viraram um regex só. Teste `t-antispam.mjs`; `t-vistas-lote` agora espalha os autores.
  **Mesmo PR: novas não ficam embaixo das antigas** (ele via as que acabou de postar abaixo de outras velhas; reproduzido:
  publicação de 40 h com 12 estrelas e 6 comentários em 2º, acima das novas). `ordenarPrincipais`: engajamento com
  retorno decrescente (`Math.log1p(eng + 2×comentários)`, antes contava cheio), **frescor** até 24 h para o que não foi
  visto (até ×3,5, cai ao quadrado), idade ÷ (h+2)^1,3 (quem você segue 1,2; antes 1,1), segue ×1,6, as suas ×12 nas 3
  primeiras horas. Já vista continua ×0,3 (por isso, depois de aparecer na tela, a nova desce). Outras pessoas: a lista
  dos recentes fica 3 min no aparelho (`DIARIO_VALIDADE`), então uma publicação nova dos outros pode levar até 3 min para
  aparecer. Teste `t-diario-recentes.mjs`. `t-auditoria-diario` para na linha 150 (`Reforma completa`), igual antes.
- **Seguindo + "Você está em dia" (03/11/2026, PR depois do #142, sem regra nova):** pedido dele (comparação com o
  Instagram). Filtro **Seguindo** (`FILTROS.seguindo`, `buscarSeguindoCrono`): só quem você segue (sem você), em ordem de
  data, sem nota e sem limite por pessoa; 20 por grupo de 30 pessoas (índice autorId + criadoEm, o mesmo de sempre); a página
  para no ponto em que todos os grupos cheios estão completos (`cursorSeguindo` = o mais recente dos "mais antigos" dos grupos
  cheios) e "Ver mais" continua com `criadoEm <` (nada pulado nem repetido). **Você está em dia** (Principais, `comEmDia` +
  `cartaoEmDia`): novidades = de quem você segue, não vistas, até 3 dias (e as suas das últimas 3 h) vêm primeiro, com a
  descoberta nos lugares 3, 8, 13 e no máximo 2 da mesma pessoa nas 10 primeiras (se só sobrar novidade da mesma pessoa, entra
  assim mesmo); depois o item `{_emDia}` (`.feed-em-dia`: check, "Você está em dia", "Ver as anteriores de quem você segue" →
  Seguindo, título "Sugestões para você") e o resto na ordem de sempre. Só aparece se você segue alguém e há sugestões depois;
  não entra no "Ver mais" nem nos filtros de tipo. Teste `t-seguindo.mjs`; `t-diario-justo` carrega até 20 cartões.
- **Sino rápido (03/11/2026, PR depois do #143, sem regra nova):** print dele com o painel do sino em "Carregando..." por
  muito tempo. Causa: `carregar()` do painel-avisos.js fazia ~10 esperas em fila (conta → fontes → enquetes → plano → flash →
  miniaturas → quem eu sigo → perfis). Agora: tudo num `Promise.all` (a conta é uma promessa compartilhada por suporte e
  enquetes), miniaturas sob demanda pelo `ganchos.miniatura` e nomes/fotos pelo `ganchos.perfis` (docsPorIds), "Seguir de
  volta" chega depois (`lista.redesenhar`). **Cópia da lista no aparelho** `hf-sino-lista-<uid>` (até 120 itens, fotos `data:`
  grandes ficam fora, 7 dias): o sino abre com ela na hora ("· atualizando…") e a do servidor redesenha; a página
  notificacoes.html também pinta a cópia antes dos ouvintes. A busca começa no `pointerdown` do sino. sino-fontes.js lembra
  6 h o índice que falta (`hf-sino-sem-indice`, vai direto à reserva). enquetes.js: as 2 listas de votos em paralelo.
  Medido (`t-sino-rapido.mjs`, emulador + 4G simulado): 1,85 s → 0,84 s na 1ª abertura e 0,08 s com a cópia.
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
- **Etapa B do servidor – notificações com o app fechado (03/11/2026, PR depois do #145, sem regra nova):** FCM.
  Site: `push.js` (`pushDisponivel` = `PUSH_VAPID` em servidor.js + PushManager; `estadoPush` ligado|desligado|bloqueado|
  instalar (iPhone sem app instalado)|indisponivel; `ativarPush` pede a permissão, `getToken` do firebase-messaging com a
  registration do NOSSO sw.js, grava `usuarios.pushTokens` [{t, em, app}] ≤5 + `pushPref.ligado`; `desativarPush` só este
  aparelho; `salvarPrefPush` (categorias mensagens/chamadas/seguidores/publicacoes/social/avisos, false desliga);
  `renovarPush` 1×/dia pelo firebase.js; `enviarTeste` → callable `pushTeste`). `usuarios` é livre para o dono: sem regra.
  Configurações: item "Notificações no celular" → `#folhaPush` (CSP do configuracoes.html libera a URL das Functions).
  sw.js: `push` (só `data` {titulo, texto, url, tag, categoria, urgente}; url fora do site vira notificacoes.html; com a
  mesma página à vista e focada fica silenciosa) e `notificationclick` (foca a janela ou abre). Servidor (functions/push.js
  conta + index.js): `avisarPush(uid, tipo, dados)` (pref, bloqueios nos 2 sentidos, limite `push_estado/{uid}` para
  estrelas 10 min/seguidores 5 min por tag, `sendEachForMulticast`, tira tokens mortos; no emulador grava `push_teste`).
  Gatilhos: mensagem (dentro do `conferirMensagem`), `pushChamada`/`pushChamadaPerdida`, `pushSeguidor`, `pushEstrelas`,
  `pushComentario` (resposta e comentário), `pushMarcacao` (diario create), `pushSocial` (vinculos), `pushAvisoEquipe`
  (avisos), `pushSuporte` (suporte/{id}/mensagens com `equipe: true`). Falta ele: gerar a chave Web Push (pública) e
  mandar; deploy (`_regras/PUSH-LEIA-ME.md`). Teste `t-push.mjs` (24). FCM real não deu para testar daqui (rede bloqueada).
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
- **Figurinhas do Flash no negócio e no repost (03/11/2026, PR depois do #148, sem regra nova):** relato dele: as figurinhas
  só funcionavam no flash de quem criou. Causas: o perfil do negócio usava um visor leve à parte (`abrirVisorNegocio` em
  flash-negocio.js: só a foto e o link) e o repost só levava a foto do original. Agora: `abrirFlashesDoNegocio(n, {comecarEm,
  aoFechar, lista})` em stories.js abre o visor COMPLETO com `negocio` {id, nome, foto, tipo} (topo com o negócio, `.story-por`
  "por Fulano", foto/nome levam ao perfil do negócio); `window.__hfVisorNegocio` = ela onde o stories.js está carregado
  (Diário, perfis); nas vitrines o anel (`anelNegocio`) vai para `feed.html?flash=ID&negocio=UID_tipo` (feed.js lê o negócio
  e, vindo de outra página do site, fechar faz `history.back()`); o visor leve ficou só de reserva. **Repost:** o visor lê o
  original 1× (`s._orig`, como o postDe) e `figurinhasDe(s)` junta as figurinhas que o repost não tem (enquete/teste, caixa,
  contagem, link, toques de lugar/#/@) com o id do ORIGINAL (voto, resposta e lembrete contam lá; a contagem usa o `meu` do
  original); "Ver votos"/atividade só nas do próprio flash. Criador do repost: foto do original parada (`fotoFixa`) e aviso de
  quais figurinhas vão junto. Teste `t-flash-figurinhas-negocio.mjs` (17); `t-flash-neg` atualizado (visor completo e texto
  "Também em 2 negócios", que já falhava antes).
- **E-mail confirmado obrigatório + logo no login + apagar conta (03/11/2026, PR depois do #149, MUDA 1 REGRA — não publicada;
  16 partes, 775 testes):** pedido dele (alguém entrou sem confirmar o e-mail). firebase.js `barrarSemEmail`: conta de
  e-mail e senha sem confirmar vai para `verificar-email.html?continuar=` de QUALQUER página (recarrega o login antes; a
  página fica invisível enquanto confere; na rede troca a página de cima), menos `LIVRES_SEM_EMAIL` (verificar, login,
  cadastro, termos, privacidade, ajuda, contato, diretrizes, segurança, sobre, como-ordenamos, 404/link/offline). login.js já
  manda para lá. verificar-email.html sem "Continuar sem confirmar", com aviso, 3 passos e "Sair e entrar com outra conta";
  verificar.js: espera no botão (`hf-reenvio-ate`, 60 s; "muitos envios" = 5 min). `anotarEmail`: 1 gravação por sessão de
  `usuarios.emailConfirmado` (valor do token) + `emailConferidoEm`; regra `emailConfirmadoOk` (só o valor verdadeiro do login).
  Painel: selo `seloEmail` na lista (coluna E-mail) e na ficha, filtro "E-mail não confirmado" (`usuarios where
  emailConfirmado == false`), linha "Confirmação do e-mail", Excel com a coluna, botão **Apagar conta** (só dono, não a
  própria nem da equipe; 2 confirmações, digitar APAGAR) → callable `apagarConta` (functions/index.js; limpeza em
  `scripts/limpeza/limpeza-conta.mjs` `criarLimpeza`, a MESMA do limpar-contas.mjs, copiada para functions/ no predeploy e no
  emulador.sh; registro `apagar_conta`). Sem o Blaze o botão explica que falta o servidor. **Logo nova** (imagem dele) recortada
  com fundo transparente: `logo-login.webp`/`logo-login-360.webp`/`logo-login.png`; `.logo-acesso` no topo do cartão no celular
  (tema claro = versão clara `logo-login-claro-preto*.webp`/`.png` (escolhida por ele em 03/11: letras "HELP" e frase azul-marinho #0b1b2a, quadrado da ponte com fundo PRETO #0a0f14→#000 e a ponte branca; antes era azul #0b4fc8→#05184e, arquivos `logo-login-claro*` apagados), sem cartão; as duas imagens no HTML com `loading="lazy"`, `.logo-escura`/`.logo-clara`, só a visível baixa) e na coluna da marca no computador, em login, cadastre-se, verificar-email e conta;
  acesso.css v=3. Teste `t-email-confirmado.mjs` (26).
- **Revisão do Painel › Usuários (03/11/2026, PR depois do #151, MUDA 1 REGRA — não publicada; 16 partes, 780 testes):**
  pedido dele ("procure bugs e brechas"). (1) A correção das linhas desalinhadas (`display: flex` no `td` da coluna E-mail)
  NÃO tinha entrado: o #151 foi mesclado antes do último commit; reaplicada (bloco `.ad-email-cel` dentro do `td`).
  (2) "Todos" e "Último acesso" (`orderBy` em criadoEm/ultimoAcesso) deixavam de fora quem não tem o campo ("9 de 10"):
  no fim da lista `pagina()` completa com `perfis_publicos` sem ordem (limit 2000, `completou`). (3) E-mail "—": contas
  antigas sem `usuarios.email`; `anotarEmail` (firebase.js) grava o e-mail do login junto. (4) **Brecha:** `usuarios.email`
  era livre para o dono (dava para pôr o e-mail de outra pessoa e o painel mostrava/buscava por ele): regra `emailDaContaOk`
  (= `request.auth.token.email`, sem diferenciar maiúsculas). Conferidos sem problema: planilha (texto vai como texto,
  nunca fórmula), e-mails só para moderação (regras + `pode("moderar")`), fotos só de origens do site, sem `innerHTML` com
  dados das pessoas, ações destrutivas conferidas nas regras/servidor. Teste `t-painel-usuarios.mjs` (8).
- **Acesso sem login fechado ao máximo (03/11/2026, PR depois do #153, MUDA REGRAS — não publicadas; 16 partes, 783 testes;
  Storage 48):** pedido dele ("sem conta dá para ver o menu lateral: é brecha?"). Conferido: todas as páginas da plataforma já
  levavam ao login e as regras já recusavam ler sem login (exceto `nicknames`). Abertas sem login ficam SÓ as de ler: termos,
  privacidade (obrigatórias antes do cadastro), ajuda, contato (quem não consegue entrar), segurança, diretrizes, sobre,
  clientes, profissionais, sócios, como-ordenamos, login/cadastro, 404/link/offline. Feito: `auth-guard.js` (página escondida
  até confirmar o login) também em admin, configuracoes, conta, feed, mensagens, mural, negocios, notificacoes, social, suporte,
  usuarios e verificar-email (antes mostravam o esqueleto da tela); limite de 8 s (nunca fica escondida para sempre) e
  `window.__hfIrLogin` = UMA navegação só (a página e a proteção mandando para endereços diferentes ao mesmo tempo TRAVAVAM a
  aba: mensagens-app.js, verificar.js, social.html, rede.js, admin.js, conta-pagina.js usam ela); `sairDaConta` marca
  `window.__hfSaindo` para a proteção não redirecionar junto. Menu sem conta (`PUBLICAS_MENU`, `data-so-conta`, `ehVisitante`
  em menu.js): só as páginas públicas, "Criar conta grátis", ícone de pessoa; sino escondido no topo (categoria.js). Regras:
  `nicknames` get livre (cadastro confere o @, link.html) e list só com login; storage.rules: leitura só com login (os links com
  token continuam abrindo). Teste `t-sem-login.mjs`. `t-voltar` já falhava antes (janela "complete sua cidade" na frente).
- **Arrastar figurinhas do Flash (03/11/2026, PR depois do #154, sem regra nova):** prints dele ("mal consigo mover").
  Causa: cada movimento chamava `pintarTexto`, que remontava a figurinha (enquete/caixa/contagem) embaixo do dedo; a enquete
  podia ir para fora do cartão (só o centro era limitado) e ficar pela metade; ouvintes no `window` em fase de bolha
  (um `stopPropagation` de pointerup deixava a figurinha "presa"). Agora (stories.js): `moverFig` (só left/top/transform) e
  `ajustarTam` (só tamanho) num quadro por vez (`requestAnimationFrame`), `limitar` (enquete/teste/caixa/contagem inteiras e
  entre as faixas, igual ao `encaixar` do visor; as outras com o meio no cartão), `afastarDosBotoes` (soltou embaixo da
  coluna da direita ou da barra de cima = vai para o lado), guias vertical e horizontal com vibração, lixeira pelo dedo
  (`.no-lixo` encolhe a figurinha com `scale`), `.segurando`, área de toque 14 px maior (`.flash-txt::after`), ouvintes em
  captura e `zerarGesto` no 1º dedo de um toque novo (`isPrimary`). Enquete/caixa/contagem continuam só arrastando (tamanho
  fixo no visor; mudar exigiria campo novo nas regras). firebase.js: "complete sua cidade" abria para quem tem cidade
  (a leitura da conta vinha com a gravação do e-mail pendente, só com esses campos): agora relê do servidor
  (`getDocFromServer`) quando `fromCache`/`hasPendingWrites`. Teste `t-flash-arrastar.mjs` (15). `t-flash-contagem` (linha 60),
  `t-flash-mencoes` (73) e `t-flash-limite-desfazer` ("Você respondeu") falham igual sem a mudança.
- **Flash: 2ª leva dos prints de 03/11 + varredura geral (PR depois do #155, sem regra nova):** (1) zoom da página travado
  com o criador aberto (`travarZoom` em stories.js: viewport `maximum-scale=1, user-scalable=no` no documento E na página de
  cima da rede.html; `.flash-criar { touch-action: pan-x pan-y }`), volta ao fechar; (2) toque parado numa figurinha engole o
  `click` seguinte (o painel abria embaixo do dedo e o mesmo toque escolhia um negócio: o link "trocava sozinho"); painel do
  link: "Fechar" só fecha, `.lk-atual` com "No flash agora" + "Tirar o link" (desfazível), dica "o seu ou o de outra pessoa";
  (3) feed.js abre `?flash=`/`?repostar=`/`?novoFlash=1` logo depois do `iniciarRede` (antes esperava o Diário) e o feed.html
  cobre de preto (`hf-volta-flash`) até o criador/visor abrir; (4) repost mostra no criador as figurinhas interativas do
  original (`doOriginal`, `pintarOriginal`, `.flash-orig` sem toque); menção OCULTA com as regras do ar não fica em `mencoes`
  (`semCamposNovos`) → repostar explica que precisa das regras novas; (5) visor: `empilhar`/`separar` (módulo + visor) tira
  enquete/caixa/contagem/link de cima uma da outra (ResizeObserver refaz quando a enquete cresce); criador faz o mesmo nas
  prévias do original. **Conta incompleta ao entrar (bug de verdade):** o `anotarEmail` gravava (merge) sem a conta na cópia
  do aparelho e as leituras de logo depois (firebase.js e rede.js, até `getDocFromServer`) vinham só com 3 campos: a janela
  "complete sua cidade" abria para quem tem cidade, a cidade não convertia ("Sua cidade" sumia do Local, público por estado
  falhava) e a conferência de conta desativada olhava um doc incompleto. Agora o `anotarEmail` lê a conta antes de gravar e a
  conferência lê do servidor (espera a gravação se ainda vier incompleta); local-conta não pergunta se a lista de cidades não
  baixou (`cidadesDe`). Diário: Publicar espera a foto terminar de comprimir (`preparandoFoto`, prazo 60 s; antes saía o texto
  sem a foto). Testes atualizados (estavam velhos): t-caixa e t-diario-compacto (Responder abre o Mensagens com cartão + texto
  em 2 mensagens; respostas do flash na Atividade `.vv-resp`), t-publico-reels e t-auditoria-diario (máx. 3 por autor),
  t-social2 (botão de letra), t-tipos-pub (aviso usa espaço fixo `\u00a0` entre número e palavra), t-flash-figurinhas-negocio
  e t-caixa (responder a caixa tocando e digitando: `fill` direto foca sem o toque e a caixa muda de lugar), t-flash-respostas
  (seed.mjs cria mensagem no futuro; espera até 10 s). Teste novo `t-flash-correcoes3.mjs` (21). Varredura: 51 testes, 937
  verificações; só `t-email-confirmado` falha no "apagar conta" (precisa de `FUNCOES=1`) e `t-enquete-escala` precisa de
  `FS_PORTA=8086` (medidor).
- **Deslizar da rede + Diário/Flash rápidos + criar (04/11/2026, PR depois do #156, sem regra nova):** o Perfil NÃO
  deslizava: `deslizar-flash.js` contava qualquer `[aria-modal='true']` como janela aberta e as folhas do usuarios.html
  ficam no HTML com aria-modal mesmo fechadas → `camadaAberta()` (ignora folha fechada/invisível). rede-app.js: durante o
  deslize a barra de baixo fica parada (`copiaDaBarra`: cópia com o estilo calculado por cima dos quadros, a de dentro
  some; o item acende na metade, `acenderNaCopia`), sombra na aba que entra (`.hf-quadro.entra`) e a animação termina na
  velocidade do dedo (`terminar(vai, v)`, 140–320 ms). Diário: não espera mais a posição (`prepararLeitor` síncrono;
  `esperarPosicaoSePrecisa` só com público "perto"), Flash começa junto com a lista de quem segue, cópia da última lista
  (`hf-diario-ultimos-<uid>`, 8 ids lidos do cache do Firebase) aparece na hora e a do servidor entra por trás (se a
  pessoa já rolou, mantém e põe o resto embaixo), voltar do Explorar não recarrega (`feedAtual`, 4 min; `carregarFeed({forcar})`).
  Fileira do Flash na hora (`hf-flash-barra-<uid>`, ids e horários; anel `_leve` espera a leitura ao tocar, `.carregando`).
  Botão do topo do Diário: lápis com brilho num quadradinho em degradê (`i-criar`, `.tc-ic`), não o "+" das outras redes.
  Nova publicação: trocar o tipo NÃO abre a galeria nem o teclado (`mudarTipo(t, {abrir:false})`); Foto/Vídeo sem arquivo
  mostram o quadro `#pubEscolher`. Testes `t-deslizar-rede.mjs`, `t-diario-rapido.mjs`.
- **Rede rápida, cubo e ajustes (04/11/2026, PR depois do #157, sem regra nova):** **causa da lentidão do Diário/Explorar/
  Flash dentro da rede:** `firebase.js` usava só cache na MEMÓRIA em qualquer iframe (`embutidaNoSite`), e na rede.html cada
  aba é um iframe → tudo vinha do servidor a cada abertura (e a cópia do aparelho do PR #157 não funcionava lá). Agora
  `naCascaDaRede` (pai = topo com `__hfShell`) usa o cache do aparelho; gaveta do chat continua só memória. Medido no teste
  (servidor atrasado 4 s): publicações 0,45 s e fileira do Flash 0,5 s (antes: só depois do servidor). Diário sem cópia no
  aparelho: as 5 mais novas (`limit(5)`) aparecem antes da lista completa. Flash: anéis guardados com nome/foto (só https)
  (`perfisBarra`, `pessoas` em `hf-flash-barra-<uid>`); tocar num anel ainda sem fotos lê só os flashes dele
  (`flashesNoArDe`) e abre só ele. **Cubo:** troca de aba na rede (`pintarCubo` em rede-app.js, perspective + rotateY,
  quadro a quadro com rAF) e troca de pessoa no Flash (`.story-face` com a 1ª foto da próxima pessoa, `pintarFaces`/
  `girarAte`; toque para a próxima = `entrarCubo` com Web Animations) — funcionam com as animações do celular desligadas
  (prefers-reduced-motion só desliga CSS). "Reels" virou **Vídeos** (textos; ícone `i-reels` trocado por um celular com play;
  nomes internos `reels` continuam). Ícones sem azul: lápis do topo (`.tc-ic`) e `#pubEscolher .ic` nas cores do tema. Trocar
  o tipo da publicação só avisa se sair algo escrito (enquete/caixa vazias saem caladas). Barra de baixo: `:hover` só no
  mouse (`@media (hover: hover)`, ficava preso depois do toque) e item atual sempre azul com fundinho (rede.css,
  mensagens.css, barra-rede.js). Teste `t-rede-cubo.mjs` (16).
- **Diário rápido de verdade (04/11/2026, PR depois do #158, sem regra nova):** o cache do aparelho nos quadros da rede
  (PR #158, `naCascaDaRede`) foi DESFEITO: com as 4 abas disputando o cache (multi-tab) e as fotos dentro dos documentos, o
  Diário levou 158 s (`Failed to obtain primary lease` sem parar). Quadros da rede = só memória, NÃO religar. Medido com
  fotos reais (`carga-seed.mjs` + `carga-fotos.mjs doc`) e 4G simulado (`_testes/medir-rede.mjs`: 4 Mbit/s, 120 ms;
  `BYTES=1` mostra quem baixa o quê por quadro): antes 48–56 s até a 1ª publicação. Causa: tudo baixando junto (60
  publicações com foto, o sino com as marcações em publicações com foto, o Flash e as outras 3 abas da rede). Agora:
  1º só as 4 mais novas (`limit(4)`, sozinha, até 9 s) e elas aparecem; depois a lista completa por trás; o sino
  (`ouvirAvisos`) e a leitura do Flash (`montarStories(alvo, {esperar})`) esperam `primeirasPublicacoes` (ou 5 s); a rede só
  carrega as outras abas depois de `__hfShell.conteudoPronto()` (feed) ou 10 s. Resultado: 3 s até a 1ª publicação, mural
  5,6 s. A solução definitiva é o Storage (fotos fora dos documentos).
- **Flash como o Instagram (04/11/2026, mesmo PR):** tocar num anel guardado (`_leve`, só id) abre o visor NA HORA
  (antes esperava a fileira inteira com todas as fotos); `carregarFlash(s)` lê só aquele `stories/{id}` quando vai
  aparecer (rodinha `.story-lendo`; sumiu/venceu = pula), `adiantar` lê o próximo (desta pessoa ou o 1º não visto da
  próxima) e decodifica a foto por trás (`prepararFoto`); encostar o dedo no anel (`pointerdown`) já começa a baixar.
  **Campo da foto do flash é `midia` (+ `tipo` video), não `mediaUrl`** — a face do cubo do PR #158 usava `mediaUrl` e
  aparecia vazia (o teste também usava o nome errado). Medido (fotos reais, 4G): fileira 1 s, visor 0,16 s, 1ª foto 3,8 s,
  próximo flash 0,02 s. Teste `t-flash-rapido.mjs`.
- **Abas da rede sem cubo, ícone dos Vídeos e chip de mencionados (04/11/2026, PR depois do #159, sem regra nova):**
  pedido dele: trocar de aba na rede (rede-app.js `pintarDeslize`) é um deslize reto, as duas abas andam juntas, sem giro;
  o cubo ficou SÓ no Flash (trocar de pessoa) e o Diário → Flash continua igual. Ícone `i-reels` (Vídeos) refeito: tela
  vertical com furinhos de filme e play (o claquete ficava igual ao do Instagram). Chip "Mencionados" do visor com 40 px
  e o mesmo recuo do "Visualizações"; em celular comprido ficava metade em cima da foto e metade fora: `encaixarLinha`
  (stories.js) sobe a linha para dentro da foto; mede por offsetTop/offsetHeight (o getBoundingClientRect errava na
  animação de abrir/cubo) e refaz com ResizeObserver. Testes `t-rede-cubo.mjs` (atualizado) e `t-chip-mencao.mjs` (4 tamanhos).
- **Flash nos negócios organizado (04/11/2026, PR depois do #161, sem regra nova):** prints dele. (1) **Anel do negócio
  sem recarregar:** `flash-negocio.js` guardava a lista de cada negócio para sempre na página (na rede o Perfil fica aberto):
  agora 60 s (`VALIDADE`), `ligados` (fotos com anel) e `avisarFlashNegocio(ids)` (stories.js chama ao publicar e ao apagar)
  pinta de novo na hora e avisa as outras páginas/quadros por `localStorage` `hf-flash-negocio-mudou` (evento storage, 1,2 s);
  ao voltar a aparecer (`visibilitychange`/`hf:gaveta`) confere o que venceu. Sem flash no ar, o anel sai e o toque na foto
  volta a abrir o perfil do negócio (`alvo._fnLista`). (2) **Botão da vitrine no flash do negócio** (`.story-vitrine`: Ver
  serviços/cardápio/produtos/imóveis, Ver perfil e agendar): `abrirFlashesDoNegocio(n, {aoVitrine})` → no perfil
  (usuarios-app.js) fecha o flash e abre `abrirPerfilNegocio` ali; vindo da vitrine (feed.js `daVitrine`) só fecha (volta);
  sem `aoVitrine` vai para `linkNegocio`. (3) "Também em N negócios": o `font: inherit` deixava 16 px e cortava; agora 12 px;
  no flash visto pelo negócio só o dono vê, com "Também em mais N lugares". `.story-por` menor. (4) Figurinhas de @/lugar/#/
  hora saem INTEIRAS na foto (o canvas mede a letra mais larga que o DOM e a ponta ficava cortada): `desenharCamada` prende o
  centro dentro e o `limitar` do criador faz igual. `vitrine.js?tipo=X&v=60` à mão. Teste `t-flash-negocio-anel.mjs` (11).
- **Puxar para atualizar + barra de baixo (04/11/2026, PR depois do #162, sem regra nova):** pedido dele (prints do
  Instagram). `puxar-atualizar.js` (`ligarPuxar({aoAtualizar, area, rolagem, conteudo, escuro, ativo, topo, campos})`): só
  no toque, no topo da rolagem, sem janela aberta (`camadaAberta` agora exportada do deslizar-flash.js) nem `body.travado`;
  decide o sentido nos primeiros 10 px (para o lado = troca de aba, não puxa); círculo `.pa-ind` que se completa até 72 px
  e gira por rAF; a página (`main`) desce junto; `overscroll-behavior-y: contain` tira o puxar do navegador. Ao soltar,
  `buscarDeNovo()` (leituras.js: por 12 s `docsComValidade`/`docComValidade`/`docsPorIds` vão ao servidor). Ligado em:
  Diário (`carregarFeed({forcar})` + `atualizarBarraFlash` do stories.js) e Explorar (`recarregarExplorar`) no feed.js,
  Vídeos (reels.js `encher(true)`, área = `.reels`, círculo claro), Comunidade (mural.js `carregar` + `pintarTudo`) e Perfil
  (usuarios-app.js: `esquecerFlashesNegocio` + negócios, números e publicações). **Barra de baixo:** o cartão
  "Estatísticas do perfil" colado nela parecia uma 2ª barra: fundo 97% + desfoque e esmaecido `body.com-barra::after`
  (128 px, rede.css e barra-rede.js), padding-bottom 92 px. Teste `t-puxar-atualizar.mjs` (17).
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
- **Novidades em toda a parte social + fotos suaves (04/11/2026, PR depois do #165, sem regra nova):** pedido dele (1, 2 e 3
  + "no sino e nas mensagens também"). `novidades.js` (sem deps): `maisNovo(lista, campo)` (Timestamp com nanossegundos),
  `marcoOu(marco, desdeMs)` (lista vazia = hora da leitura), `haNovidade(fs, db, col, filtros, campo, marco, n)` (`campo >
  marco`, orderBy desc, limit n; n=1 → boolean, n>1 → lista; erro = true/[] e a página relê como antes), `pilulaNovidades
  ({aoTocar, topo, sumirNoTopo})` (`.hf-novas`: seta, até 3 rostos, texto; tocar sobe e chama aoTocar) e `conferirDeTempos
  (fn, ms)` (só com a página à vista; `window.__hfTesteNovidades` encurta nos testes). **Puxar esperto:** Diário
  (`atualizarDiario`: com menos de 10 min só relê se `haNovidade` em `diario`; `marcoFeed` gravado no carregarFeed), Explorar
  (`recarregarExplorar`: diario + negocios), Mural (comunidade por `atualizadoEm`), painel do sino (`temNovidade`: as 6
  fontes do sino-fontes desde `carregadoEm - 60 s`; com mais de 5 min relê tudo; puxar dentro de `.pa-corpo`, `indicadorEm:
  painel`), Notificações (o resto já é ao vivo: `atualizarAvisos()` do rede.js relê só plano, enquetes e contagens do Flash
  — `recarregarSoltos` dentro do `ligarAvisos`) e Mensagens (`ligarPuxarConversas`: conversas já são ao vivo; de 10 em 10 min
  relê nome/foto das 30 primeiras com `docsPorIds(..., 0)`; não puxa com conversa ou painel aberto). **Pílula:** Diário "Novas
  publicações" (de 2 em 2 min: quem você segue, 30 primeiros, `autorId in`; sem seguir ninguém, todas; 1 leitura), Mural
  "Novas na Comunidade", Notificações "N novas notificações" (do que chega ao vivo com a lista rolada > 200 px). Tocar na
  pílula chama `buscarDeNovo()` antes de recarregar (senão a cópia de 3–10 min voltava). **Fotos suaves** (`fotos-suaves.js`,
  ligado no firebase.js, rede.js, categoria.js e mensagens-app.js): toda `<img>` que ainda não chegou ganha `.hf-suave`
  (brilho + desfoque 14 px) e fica nítida em 0,45 s; já pronta, ícone ≤ 40 px, logos, topo, criador/visor do Flash, Vídeos,
  canvas e `[data-sem-suave]` ficam de fora; 15 s no máximo. `fundoSuave(div, url)` para fundos (inicio.js `fundo` e as 15
  capas/fotos de fundo do vitrine.js). Teste `t-novidades.mjs` (FS_PORTA=8086, 20 verificações).
- **Help Floripa no Google (04/11/2026, PR depois do #166, sem regra nova):** prints dele (resultado "Help Floripa: Entrar" com
  "Grátis e sem comissão"; queria como o Facebook). Com o site fechado, o Google entra pelo `/`, é mandado ao `login.html` e
  mostra ele. Feito: títulos/descrições revistos nas 15 páginas públicas (login = "Help Floripa · Entrar ou criar conta",
  índice = "Help Floripa | Tudo que você precisa em um só lugar"), bloco `<!-- SEO: início ... SEO: fim -->` em cada uma
  (canonical, og:*, twitter, imagem `compartilhar.png` 1200×630 gerada do logo-login.png), JSON-LD WebSite + Organization
  (nome "Help Floripa", logo icone-512, Instagram em sameAs) no index.html e login.html, `noindex` nas 17 páginas da conta
  (não bloquear no robots, senão o Google não vê o noindex), `sitemap.xml` só com as 15 públicas (vitrines entram quando o
  site abrir), página nova **recuperar-senha.html/.js** ("Esqueceu a senha?": `sendPasswordResetEmail`, mesma resposta com ou
  sem conta, espera 60 s/5 min `hf-senha-ate`, `?email=`; em PAGINAS_LIVRES e LIVRES_SEM_EMAIL; o login aponta para ela).
  "Grátis e sem comissão" virou "Grátis para quem procura e contrata"; cadastro "Grátis para criar e usar a conta".
  Teste `t-seo.mjs` (31); `t-sem-login` lista a página nova. Falta ele: Search Console (enviar sitemap, pedir nova
  indexação do `/` e do login.html) e Perfil da Empresa no Google. Atalhos (sitelinks) o Google escolhe sozinho.
- **Revisão das páginas de acesso + link dos e-mails (04/11/2026, PR depois do #167, sem regra nova):** pedido dele ("estão
  profissionais? bugs, brechas?"). Varredura das 16 páginas públicas (celular/computador × claro/escuro): sem erro de JS, link
  quebrado, rolagem lateral ou toque pequeno. Corrigido: lado da marca do recuperar-senha ainda dizia "Grátis e sem comissão"
  (agora 4 itens de segurança da recuperação), "© 2025" → `<span data-ano>` (acesso.js põe o ano atual). **Página própria do
  link dos e-mails** `conta-acao.html/.js` (no lugar da página branca do Firebase): `mode=resetPassword` (verifyPasswordResetCode,
  mostra a conta, senha nova + repetir + força, não aceita o e-mail como senha, confirmPasswordReset → "Entrar com a senha
  nova" `login.html?email=`), `verifyEmail` (applyActionCode + reload/getIdToken; link já usado e conta já confirmada = sucesso),
  `recoverEmail` (checkActionCode + applyActionCode + oferta de senha nova). Código sai do endereço na hora (`replaceState`),
  `continueUrl` só para página do site, `noindex` e `referrer no-referrer`. login.js preenche `?email=`. Só passa a valer depois
  que ELE puser `https://helpfloripa.com.br/conta-acao.html` em Authentication → Templates → Personalizar URL de ação
  (`_regras/EMAILS-LEIA-ME.md`: idioma PT, remetente "Help Floripa", domínio autorizado). Teste `t-conta-acao.mjs` (18,
  usa `/emulator/v1/projects/demo-hf/oobCodes`; roda o seed no fim porque troca a senha da Ana).
- **Senha forte (04/11/2026, PR depois do #168, sem regra nova):** pedido dele (print do Mercado Pago). `senha-forte.js`
  (sem deps): `conferirSenha(senha, {nome, nick, email, telefone, nascimento})` → 7 requisitos {id, texto, ok}: tamanho (8+,
  maiúscula e minúscula), numero (número + símbolo), sequencia (abc/cba/123/111), nome (partes do nome ≥3 letras e @, sem
  acento), contato (e-mail/parte antes do @, celular sem DDD e 4 últimos), data (ano, dia+mês, ddmmaaaa...), comum
  (helpfloripa, senha, 123456, qwerty, times...). `senhaForte`, `primeiroProblema` (texto do aviso) e `ligarSenhaForte({campo,
  lista, dados})` (barra + lista que fica verde ao digitar, vermelha no que falta depois de sair do campo; CSS próprio `.sf-`).
  Ligado no cadastro (`#senhaRegras`, refaz quando nome/@/e-mail/telefone/nascimento mudam), na senha nova do link do
  e-mail (conta-acao) e em Configurações → Alterar senha. Só vale para senha NOVA (contas antigas entram como antes). O
  servidor só exige 6 (exigir lá = política de senha do Firebase Authentication, console). Teste `t-senha-forte.mjs` (19).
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
- **Balões "vidro e neon" (09/11/2026, PR depois do #171, sem regra nova):** pedido dele ("feios, quero profissional e
  futurista"). Bloco no fim do mensagens.css (v=7) substituiu o "preto e azul" do #171: seus balões em degradê ciano com
  brilho de vidro e halo azul, os da outra pessoa em vidro escuro com borda luminosa (branco no claro), cantos de 20 px,
  hora com números alinhados. Player de áudio (audio-ondas.js v=2, vale também no chat da equipe e nas denúncias): anel de
  progresso em volta do play (`--p` gravado no `progresso`, conic-gradient com máscara), botão com brilho e pulso tocando,
  ondas arredondadas que acendem com brilho, velocidade em pílula com borda.
  2ª versão (mesmo PR, prints dele: "o play branco ficou estranho"): no SEU balão o play é vidro escuro com ícone branco
  (sem disco branco) e os cartões que você manda (Pix, localização, avaliação, pedido...) ficam neutros com borda ciano
  (`.minha .bolha.cartao-msg:not(...)`), em vez de pintados de ciano pelo balão. mensagens.css v=8.
  **Deslizar para responder (mesmo PR):** `ligarDeslizarResponder(bolha, msgAtual)` em mensagens-app.js: só toque, para a
  direita (decide nos primeiros 10 px; mais para o lado que para cima ×1,4), balão com resistência depois de `LIMITE_RESP`
  58 px, ícone `.desliza-resp` atrás (fica ciano `.pronto` e vibra), soltar depois do ponto chama `responder(m)`; apagada e
  pendente não deslizam; `.bolha { touch-action: pan-y }`. **Lista de conversas reorganizada:** cabeçalho com título 26 px e
  botões redondos (Nova conversa em degradê), abas em controle segmentado, busca 44 px, filtros com contorno e número de não
  lidas da aba (`.pill-n`), conversas em linhas arredondadas sem divisória (não lida com fundo ciano leve), avatar 52 px,
  títulos `.conv-secao` "Fixadas"/"Conversas" e alfinete (`pin`) no nome da fixada. Teste `t-deslizar-responder.mjs` (12).
- **Mensagens no jeito do WhatsApp (09/11/2026, PR depois do #172, sem regra nova):** prints dele. **Papel de parede Ponte
  SAIU** (ele não tem autorização da imagem `ponte-help.webp`; quem tinha vai para o Pontilhado; a imagem continua em outras
  páginas — perguntar se também deve sair de lá). Topo só com Suporte e Configurações (Início, Selecionar e Nova conversa
  saíram); **"+" flutuante** `.fab-nova` (`#btnNovaConversa`, embaixo à direita acima da barra; na aba Chamadas vira Nova
  chamada, `pintarFab`). **Segurar a conversa = seleção** (`ligarToqueLongo(el, (x, y, porToque))`: toque → `entrarSelecao`;
  clique direito do mouse → menu antigo; o `contextmenu` do Android conta como toque): barra `#barraSelecao` com voltar, número,
  Fixar, Silenciar (`marcarLote`), Arquivar, Apagar e ⋯ (`#selMais`: Selecionar/Desmarcar todas, Classificar e Abrir quando 1);
  caixinha ✓ na foto (`.sel-marca`); sem nenhuma marcada sai; voltar.js trata `body.selecionando #barraSelecao` como camada
  (voltar do celular sai da seleção; Esc no `#barraSelecao`). **Nada de selecionar texto ao segurar** (`user-select: none` em
  `.app`/menus/balões; campos continuam). **Prévias** `previaLista`: ícone no lugar de 📍🏠🎥📞⚡💬 e para Foto, Vídeo,
  Mensagem de voz, Pix, Pedido, Orçamento..., perdida em vermelho, "Nova conversa" em itálico. **Balões 3ª versão** (ele não
  gostou do ciano/brilho): seus = azul profundo `#0b7cb3→#096896` no escuro / `#d2effc` no claro, da outra pessoa `#1b252c` /
  branco, sem halo. **Áudio no modelo do WhatsApp** (`criarPlayerAudio({ foto, lado })` em audio-ondas.js v=3, classe `.wa`):
  foto de quem gravou com microfone (sua à direita, da outra pessoa à esquerda), play sem disco, onda com ponto `.hf-audio-ponto`
  (`--p`), velocidade no lugar da foto enquanto toca; chat da equipe e denúncias continuam com o player sem foto. Enviar com
  **avião de papel** (`i-enviar`). Teste `t-mensagens-whats.mjs` (17); `t-papel-parede` e `t-deslizar-responder` atualizados.
- **Topo do Mensagens + faixa do atendimento + citação (09/11/2026, PR depois do #173, sem regra nova):** prints dele. Topo da
  lista: logo `icone-192.png` (`.side-logo`) + "Mensagens" + `#sideResumo` "Help Floripa · N não lidas" (preenchido no
  `renderizarLista`), Suporte e Configurações em botões redondos; busca ANTES das abas; abas Pessoal | Negócios | Chamadas
  sublinhadas (`.modos` sem o bloco). Faixa do atendimento (`pintarAtendimento`) virou PÍLULA de uma linha no alto da conversa
  (só a situação de agora: "Atendendo agora · até 18h" / "Ausente · volta..." / "Costuma responder em ~X"); horário, recado e
  tempo de resposta ficam na gaveta (tocar). Foto do topo da conversa SEM anel (parecia flash não visto). Citação no seu balão
  `rgba(0,18,32,.55)` (estava quase da cor do balão), na da outra pessoa clara. Teste `t-mensagens-topo.mjs` (9).
- **Ajustes do Mensagens (09/11/2026, PR depois do #174, sem regra nova):** prints dele. Citação no seu balão agora OPACA
  `#0c1f2b` com barra/nome `#4fd2ff` (a semitransparente ainda ficava parecida com o balão). Ponto do áudio quadro a quadro
  (`seguir`/`comecarSeguir` com requestAnimationFrame em audio-ondas.js v=4; o `timeupdate` só chega ~4×/s e a bolinha pulava).
  Prévia do perfil (`.pv-perfil .avatar`) sem anel azul. Aba Chamadas usa a MESMA lupa do topo (`#buscaConversas`, placeholder
  "Pesquisar chamadas" no `trocarModo`; a `.rc-busca` de dentro saiu). Menu ⋮/segurar mensagem (`#menuMsg`) ganha a classe
  `aberto` (MutationObserver no `hidden`) e entrou nas CAMADAS do voltar.js (v=11): o voltar do celular fecha só o menu;
  `fecharConversa` fecha o menu (antes ele ficava aberto por cima da lista). Teste `t-mensagens-ajustes.mjs` (11);
  `t-registro-chamadas` e `t-mensagens-topo` atualizados.
  **Mesmo PR: áudio no jeito do WhatsApp** (pedido dele: rolando a conversa com o dedo em cima da onda o áudio pulava):
  `.hf-audio-onda { touch-action: pan-y }` e nada de pular no `pointerdown` da onda. No modelo com foto (`.wa`) só a
  BOLINHA arrasta (`.hf-audio-ponto` com área de toque maior `::before`, `.arrastando` aumenta; `pintarArr` mostra o ponto e o
  tempo; ao soltar muda `currentTime`, ou guarda `posPendente` e o áudio começa dali quando tocar); tocar na onda não faz nada.
  Sem a bolinha (chat da equipe/denúncias) pula só no `click` (não acontece quando o dedo rola). audio-ondas.js v=5.
  Teste `t-audio-arrastar.mjs` (7).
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
- **Emojis e figurinhas no chat (09/11/2026, PR depois do #176, sem regra nova):** pedido dele (prints do WhatsApp).
  Composer: botão de emoji à esquerda (`#btnEmoji`), clipe foi para a direita. Painel no lugar do teclado (`#painelEmoji`,
  classe `aberto`, nas CAMADAS do voltar.js com `.pe-menu` e `.fg-ed`): abas Emojis | Figurinhas, busca, ⌫ (apaga o emoji
  inteiro com Intl.Segmenter). `emojis.js` (sem deps): `EMOJI_CATS` (8 categorias, ~1.400, desenho do próprio celular),
  `buscarEmojis` (palavras em português), recentes por conta `hf-emojis-<uid>`, `soEmojis` (até 3 = balão sem fundo e grande,
  `.so-emoji e1..e3`). `figurinhas.js` (sem deps): figurinha = imagem com `nomeArquivo: "figurinha.webp"` (`ehFigurinha`,
  `NOME_FIG`; SEM regra nova — versão antiga mostra como foto), WebP 512×512 até 100 KB dentro da mensagem (data:);
  guardadas NO APARELHO (IndexedDB `hf-figurinhas`, por conta: suas, favoritas, recentes), pacote **Help Floripa**
  (16 figurinhas do mascote, `figurinhas/hf-XX.webp` + `pacote.json` + `capa.png`, gerados por
  `scripts/arte/gerar-figurinhas.py`), "Criar ou importar" (`#inputFigurinha`: WebP 512×512 do WhatsApp entra direto, inclusive
  animada ≤500 KB; foto abre o editor `criarFigurinha`: Quadrada/Redonda/Inteira, contorno branco, texto com 5 cores em
  cima/embaixo, arrastar/pinça/tamanho; Safari grava PNG). Segurar uma figurinha = Enviar/Favoritar/Apagar. No chat
  `.figurinha-msg` (150 px, sem balão); tocar numa recebida = "Adicionar às suas figurinhas"/favoritas. Prévia "Figurinha".
  Teste `t-emojis-figurinhas.mjs` (25).
- **Mensagens: nome curto, seleção, chamadas, figurinhas e sem copiar (09/11/2026, PR depois do #177, sem regra nova):**
  prints dele. `nomeCurto` (mensagens-app.js: 1ª + última palavra, pula da/de/dos; "Bianca suelane da Silva Dantas" →
  "Bianca Dantas") na lista (`.conv-nm` + `.conv-nick` "@nick" que encolhe primeiro), Chamadas, histórico e topo da conversa
  (nome completo no `title`). Seleção: Fixar e Silenciar NÃO saem mais (`avisarLote(..., sair=false)`, muda na hora na lista),
  botões mostram o desfazer (`#i-sino`/`#i-pin-off`), `#i-sino-off` redesenhado, marcada só com fundo leve (sem barra
  lateral). Chamadas: linha = seta + ícone + situação (`.rc-sit`, vermelho só "Perdida") · hora + pílula da duração
  (`.rc-dur`); várias ligações = etiquetas "4 chamadas" e "2 perdidas" (`.rc-etq`). Painel de emojis/figurinhas: alça
  `#peAlca` + topo + a lista arrastam (cresce até a tela quase toda `.expandido`, `--pe-h`; para baixo volta/fecha; tocar na
  alça alterna), humores nas figurinhas (`HUMORES`: Oi, Haha, Amor, Valeu, Ok, Uau, Triste, pelo `texto`), grade 4/5/6
  colunas, "+" na barra de baixo e tile Criar → menu Nova figurinha (foto, câmera `#inputFigCamera`, importar), "Editar (salva
  uma nova)" no segurar. **Editor novo** (`criarFigurinha(img, {forma, contorno, titulo})` resolve `{url, texto}`):
  Recortar (quadrada, redonda, coração, estrela, balão, inteira, girar, espelhar, centralizar, tamanho), Fundo (remover fundo
  liso pelas bordas, varinha mágica com sensibilidade, borracha e restaurar com pincel), Contorno (cor/nenhum, espessura,
  sombra), Texto (até 4, 5 fontes, 3 estilos, 9 cores, tamanho, arrastar/pinça/girar), Emoji (até 10), Desenhar (cores,
  pincel, neon), Ajustes (brilho, contraste, saturação), desfazer/refazer (Ctrl+Z), fundo da prévia claro/escuro e
  "Descartar a figurinha?". **Celular sem "Copiar / Selecionar tudo"** em todo o site (`sem-menu-imagem.js`, `pointer:
  coarse`): user-select none fora de campos/`[data-selecionavel]`, contextmenu bloqueado e seleção fora de campo desfeita.
  Testes `t-figurinhas-pro.mjs` (25), `t-emojis-figurinhas`, `t-mensagens-whats`, `t-registro-chamadas` atualizados.
- **Selo no lugar do @, Negócios, visto e mensagens no aparelho (09/11/2026, PR depois do #178, sem regra nova):** prints
  dele. Lista: o @ saiu, entra o selo de verificado (`perfis_publicos.verificado` → `c.verificado`, `.selo-v` com `#i-selo`);
  Negócios sem o anel na foto e sem a faixa do lado: selinho do tipo no canto da foto (`.conv-tipo-ic`, `ICONE_ASSUNTO`,
  ícone novo `i-saude`) e linha `.conv-meta` "● Freelances · título do contexto · etiquetas" (a pílula da prévia saiu).
  Topo da conversa em 2 linhas: `strong.quem-nome` (`#topNome` + `#topSelo`, use `toggleAttribute("hidden")` — `.hidden` não
  funciona em SVG) e `#topSub` (tipo `.assunto-topo` + `#topStatus`). Visto (`vistoPorUltimo` + `statusTopo(el, texto, cls,
  simbolo)`): olho `i-olho-visto` + "agora" / "há N min" (1–59 min) / "18:16" / "ontem 18:16" / "seg. 18:16" / data; online =
  bolinha verde; atualiza a cada 30 s. Botões do topo 38 px no celular. **Mensagens guardadas no aparelho** (`cache-msgs.js`,
  sem deps): IndexedDB `hf-msgs` (por conta|conversa, últimas 200, até 80 conversas, datas `{__ts}`); `ouvirMensagens` (async)
  desenha a cópia na hora e escuta só `criadoEm > última guardada − 15 min` (editar/apagar só valem até 10 min), juntando com
  `juntar`; leitura completa (limitToLast 150) 1×/dia (`CHEIO_MS`) e ao "carregar anteriores"; 1ª resposta do servidor sem som;
  sem conexão mantém as guardadas. Medido: conversa aparece em ~0,1 s com o servidor atrasado 3,5 s. Teste
  `t-mensagens-cache.mjs` (14); `t-figurinhas-pro` atualizado.
- **Figurinha segurada, Chamadas sem atraso e Negócios em 2 linhas (10/11/2026, PR depois do #179, sem regra nova):** prints
  dele. Segurar figurinha: o tile ganha `.segurada` e abre a folha `.pe-folha-fundo.pe-menu` (position fixed no `body`, tela
  toda): figurinha grande + "Nome · Pacote/Suas figurinhas" + Enviar/Favoritas/Editar/Remover; tocar fora, X, Esc ou voltar
  fecham só a folha. Chamadas: `renderizarChamadas(ler)` desenha na hora com `chamadasLidas` (ou esqueleto `.rc-esqueleto`) e
  relê por trás (`geracaoCham`); antes a lista de conversas ficava alguns segundos. Negócios: o tipo foi para a linha do nome
  (`.conv-tipo-nm` "· Freelances", título do contexto no `title`), `.conv-meta` só com etiquetas do cliente. `statusTopo` vazio
  limpa o campo (sumia o "·" sozinho). Teste `t-mensagens-ajustes2.mjs` (11); `t-mensagens-cache` e `t-emojis-figurinhas`
  atualizados.
- **Publicações formatadas, modelos, comentários ricos e reações no chat (10/11/2026, PR depois do #180, MUDA REGRAS — não
  publicadas; 17 partes, 817 testes):** pedido dele (prints). `texto-pub.js` (sem deps): `formatarTexto` (espaços, linhas em
  branco, maiúscula no começo das frases, espaço depois da pontuação, "- item" → "• Item", "!!!!!!" → "!!!"; não mexe em links,
  @, # e números), `organizarHashtags` (as #hashtags SEMPRE no fim, numa linha; as do meio da frase viram palavra), `partesDoTexto`
  {corpo, tags}, `limparTitulo`. `diario.titulo` (≤90) e `diario.layout` (regra em `publicacaoOk`, criar e editar). `pub-modelos.js`
  (sem deps): `MODELOS` por grupo (texto citação/simples/destaque · texto+imagem em cima/ao lado/no fundo · 1 foto normal/polaroid ·
  2–4 fotos carrossel/grade/mosaico/baralho/pizza · enquete lista/cartões/duelo (só 2 opções) · vídeo normal/cinema/vertical),
  `grupoModelo`, `layoutDe`, `modelosDe`, `blocoFotos` (grade/mosaico/baralho = tocar passa a carta/pizza = fatias com clip-path,
  tocar abre a foto/polaroid), `abrirVisorFotos` (`.md-visor`), `tomDestaque`, `desenhoModelo` (SVG dos botões). Cartão do Diário
  (feed.js `cartaoPost`): título `.post-titulo` em cima, mídia, enquete/caixa, descrição embaixo (`descricaoPost`: "ver mais / ver
  menos" medido depois de desenhar; o recorte é no `span.pt-c` — antes o padding mostrava meia linha), etiquetas `.post-tags`; a
  classe do invólucro é `mod-<layout>` (com `md-` colidia com o bloco de dentro). Formulário: `#pubTitulo`, "Formatar texto" com
  Desfazer, `#pubTagsPrev` ("Vão para o fim"), `#pubModelos` + "Ver como vai ficar" (`ganchos.cartaoPrevia` = cartaoPost; `_previa`
  não conta vista), **rascunho automático** no aparelho (`hf-pub-auto-<uid>`, a cada digitação e ao esconder a página; volta ao abrir
  com `#pubRecuperado`; o Diário mostra `.pub-guardada` "Publicação não terminada"), fechar com conteúdo pergunta "Sair da
  publicação?" (Salvar rascunho · Descartar · Continuar editando; `fecharFolha` aceita `f.antesDeFechar`). Publicar tenta com tudo →
  sem os campos novos (`NOVOS_PUB`, título junto no texto) → básico. Editar publicação: título + Formatar texto, tags atualizadas.
  **Comentários** (rede.js `montarComentarios`): emojis rápidos, Foto (`reduzirFoto` JPEG ≤650 KB), Áudio (MediaRecorder 16 kbps,
  ≤60 s, player do audio-ondas.js), Figurinha (pacote + suas, figurinhas.js), Enquete só do autor → `comentarios.midia`
  {tipo imagem|audio|figurinha, url, dur} / `comentarios.enquete` {pergunta, opcoes}; votos `comentario_votos/{com}_{uid}`
  (limpeza de conta apaga). **Reações no chat** (mensagens-app.js): `reacoes.{uid}` (8 emojis `REACOES_MSG`), fileira em cima do
  menu ao segurar, pílula `.msg-reacoes` no pé do balão (tocar = quem reagiu / tirar a sua), toque duplo = ❤️, entra na
  `assinaturaMsg`. Testes `t-pub-formatada.mjs` (36), `t-coment-ricos.mjs` (12), `t-reacoes-msg.mjs` (7); fotos de teste em
  `saida/fotos-pub/`. `t-tipos-pub` atualizado (hashtag vira etiqueta).
- **Explorar: Em alta (Top 20), Hall da fama e página da #hashtag/lugar + Mural refeito (10/11/2026, mesmo PR do item
  acima, sem regra nova):** pedido dele (prints). Como no Instagram, **#hashtag e lugar abrem uma página no EXPLORAR**, não um
  filtro do Diário: `abrirTopico({tag|local}, {daUrl})` em explorar.js (`.topico`, z 3950, `history.pushState({hfTopico})`,
  voltar fecha; mapa `mapaDoLugar` exportado do stories.js; "N publicações" por `getCountFromServer`, selo "Nº em alta",
  Publicar com a # / Publicar aqui (`abrirCompositor({texto, local})` novo), Como chegar, Compartilhar, "Nos flashes agora",
  Relacionados e grade Principais | Recentes com `tilePost`). feed.js: `feed.html?tag=`/`?local=` viram `topicoDaUrl` (abre o
  Explorar com a página por cima; `tagAtual/localAtual` ficam vazios), clique em qualquer `a[href*="feed.html?tag="|"?local="]`
  abre a página sem recarregar, `abrirLocal` idem; `ganchos.abrirTopico`; folhas do Flash dizem "Ver no Explorar".
  **Em alta** (`contarAssuntos`): hashtags e lugares das publicações recentes (as que o Explorar já leu) + figurinhas `toques`
  (`h|tag`, `l|nome|lat|lng`) dos flashes JÁ carregados na página (`flashesCarregados()` exportado do stories.js; só de quem a
  pessoa segue — ler os flashes do país custaria as fotos inteiras sem Storage); peso por região, recência e nº de pessoas;
  lista 1–20 (top 5 + "Ver o Top 20"), abas Tudo/Hashtags/Lugares, ouro/prata/bronze, "↑ Subindo"; `vigiarFlashes` repinta quando
  a fileira do Flash termina de carregar; `atualizarAlta` exportado. **Hall da fama** (`pintarHall`): soma das estrelas
  (`diario_notas`) das publicações dos últimos 7 dias entre as lidas, pódio 2-1-3 (coroa no 1º, medalhas), 4º–10º em lista,
  "Você está em Nº lugar". Busca do Explorar com aba **Lugares**. Ordem do Explorar: atalhos numa fileira deslizante (celular),
  Em alta, Hall da fama, Enquetes, Destaques, Negócios, Comunidade, Perto, Sugestões. "Top 20 da internet" NÃO foi feito:
  não há fonte de dados (seria inventar) — explicado a ele. **Mural da Comunidade refeito** (mural.html/js/css): topo com
  local, "Tudo de graça", busca (`#muBusca`: filtra na hora + `buscarNoServidor` com 3+ letras) e números reais; publicar em
  cartões que deslizam; regra amarela vira `<details>` "Como funciona"; "Perto de você" (`.mu-mini`, com posição); filtros com
  os 5 tipos sempre (zero esmaecido) + Ordenar Recentes | Mais perto (`#muOrdem`) numa barra fixa; cartão com "Novo" (<24 h) e
  distância na foto; vazio com Doar/Pedir/Trocar, "Ver em todo o Brasil" e "Convidar alguém". perto.js: "1000 m" virou "1 km".
  Testes `t-explorar-alta.mjs` (19), `t-mural-novo.mjs` (14).
  **Sem emojis na Comunidade (pedido dele, mesmo PR):** `iconeCom(k)` em comunidade-cartao.js (SVG de traço: presente, setas,
  mão, cama, lupa, coração) no lugar de `CAT_COM.emoji` (removido) no Mural (tipos, filtros, etiquetas, foto sem imagem, Perto de
  você, vazio) e nos cartões `.cm-mini` do Início/Explorar.
- **Sugestões no Diário, Online agora e Em alta/Hall mais inteligentes (10/11/2026, PR depois do #182, sem regra nova):**
  pedido dele (prints). `montarSugestoes(alvo, {max, aoEsvaziar})` exportado do explorar.js (`listaSugestoes`: 5 min, rede +
  seguidores + `pessoasRecentes`; motivos Segue você > Seguido por X (foto da ponte) > Online · cidade > Em cidade > Online agora
  > Novo por aqui; X = `hf-sug-dispensados`). Cartão novo `.sug-cartao` (capa `fotoCapa` ou degradê, foto com bolinha verde,
  selo, @, motivo em pílula, Seguir); com 1–2 sugestões vira linha larga `.sug-linha` (`.sug-poucas`), com 3+ trilho `.sug-trilho`.
  Diário (feed.js `blocoSugestoes`, `.feed-sug` com "Ver tudo" → Explorar): depois da 4ª publicação de verdade (o cartão "em dia"
  não conta), uma vez por lista, só em Principais/Seguindo sem filtro; a cópia rápida e as 4 primeiras não sugerem
  (`sugNaLista = true`). Explorar: "Ativos recentemente" SAIU (`#titPessoas`/`#listaPessoas` só com busca). **Em alta** só com as
  publicações (# e lugares dos flashes NÃO contam; só aparecem no Flash e em "Nos flashes agora" da página do assunto): nota por
  recência (2 dias) × região × estrelas (log), 2 melhores por pessoa cheias e o resto ¼, mais pessoas = mais nota (1 pessoa ×0,6),
  # iguais sem acento e lugares a ≤800 m juntos, "Novo" (<24 h, 2+ pessoas) e "↑ Subindo" (hoje > ontem ×1,5), miniatura da
  melhor foto do assunto; repinta quando as estrelas chegam. **Hall da fama**: abas Semana | Hoje | Melhor média (≥5 notas, média
  puxada para 3,5 com peso 8), 5 melhores publicações por pessoa, miniatura da melhor ao lado, "faltam N estrelas para o Nº";
  títulos com ícones SVG (sem emoji). **Mensagens → Online agora** (`lerOnline`/`pintarOnline` em mensagens-app.js): 1 consulta
  `perfis_publicos` ultimoAcesso ≥ agora−10 min (limit 80, relida a cada 2 min com a página à vista). **A fileira `#onlineAgora`
  fica no "+" (Nova conversa, pedido dele: NÃO na lista de conversas)**: todos os online, contatos (conversas + quem você segue,
  cache `seguindo-<uid>`) primeiro; a lista embaixo vira "Pessoas no Help Floripa" sem repetir. Na lista de conversas só a
  bolinha verde `.conv-item.on`. Quem esconde o próprio online não
  vê o dos outros. Testes `t-sugestoes-online.mjs` (16), `t-explorar-alta` (flash não conta).
- **"+" como no X, marca nova e deslize sem emenda (10/11/2026, PR depois do #183, sem regra nova):** prints dele (X).
  Diário/Explorar: o lápis do topo saiu (`.topo-espaco` no lugar) e o `#btnComporFeed` virou `.fab-criar` (redondo, azul,
  embaixo à direita, acima da barra; translúcido `.rolando` enquanto a página rola). **Marca** `.marca` em Saira Black
  itálico (`fonte-marca.woff2`, SIL OFL em `fonte-marca-OFL.txt`, `@font-face "HF Marca"` no fim do rede.css e do
  categoria.css e no rede.html), apertada, cores de sempre. **Deslize:** Diário ↔ Explorar (mesmo quadro) mostra a outra aba
  DE VERDADE ao lado (`window.__hfPreviaAba(k)` em feed.js: seção `position: fixed` na rolagem em que estava; `scrollDaAba`
  guarda a rolagem de cada aba) — antes era o painel com ícone e nome (`.df-painel`, ainda usado fora disso); entre as
  outras abas o topo fica PARADO (rede-app.js `copiaDoTopo`: cópia do `header.topo` dos dois quadros na casca, com os
  `<use>` trocados pelo desenho, a da aba que entra aparece por cima; Diário, Comunidade e Perfil têm o mesmo topo).
  Sem barra de rolagem nas abas da rede (quadro-rede.js; o "tracinho" cinza na beirada). **Explorar sem cores sobrando**
  (pedido dele): classes de negócio em grade 3 × 2 (antes fileira cortada), ícones em vidro escuro, só o nome no celular;
  Em alta sem ouro/prata/bronze, "Subindo" em texto cinza, "Novo" em azul; Hall da fama com coroa dourada só no 1º.
  Teste `t-x-transicoes.mjs` (14). `saida/fotos-pub/*.jpg` dos testes podem ser geradas com PIL (qualquer JPEG serve).
- **Em alta/Hall com LED, abas pretas, Comunidade neutra e tema do Mensagens (10/11/2026, PR depois do #184, sem regra
  nova):** prints dele. Classes do Explorar com "luz de LED" na cor da classe (`strong::after` + ícone com brilho, `--c`).
  **Em alta** (explorar.js): `ALTA_MAX = 100`, `altaVer` 5 → 20 → 100 ("Ver o Top N"); filtro compacto `seletorEscopo()`
  Brasil · UF · cidade (`escopoAlta`, `hf-alta-escopo`; `regiaoNome`/`doEscopo` pela `autorUf/autorIbge` da publicação; vale
  também no Hall); tipo em ícones (`.alta-tipos`: Tudo/#/lugar); posição com luz (1º dourado, 2º prata, 3º bronze), `.alta-mov`
  ▲N verde / ▼N vermelho / – / "novo" comparando com o ranking de 24 h atrás (`contarAssuntos(lista, agora)` só com as
  publicações até ontem), filete verde/vermelho na linha (`.sobe`/`.cai`), "Subindo"/"Caindo", estrelas douradas.
  **Hall da fama** refeito: `.hall-lider` (faixa com coroa, "1º", foto com anel dourado, @, melhor publicação e 4 números) +
  2º–10º em linhas `.hall-linha` com barra proporcional ao líder. **Fundo preto** nas abas no tema escuro
  (`:root[data-theme=dark]:has(#barraRede)` em rede.css: bg #000, panel #111; mensagens.css e rede.html também).
  **Comunidade (mural.css) neutra:** fim dos degradês; cor do tipo só em ícones/pontos; botões principais claros sobre escuro.
  **Tema:** o Mensagens não escutava a troca de tema feita em outra aba/quadro (`storage` em mensagens-app.js; menu.js
  também). Testes `t-explorar-alta` (atualizado, 22), `t-tema-rede.mjs` (5).
- **Fundo de volta, marca metálica, "+" só o sinal e sem barra de rolagem (10/11/2026, PR depois do #185, sem regra
  nova):** o PRETO PURO das abas foi DESFEITO a pedido dele ("esse fundo tava melhor"): voltou #070b0e/#0f161b (rede.css,
  mensagens.css, rede.html). Marca `.marca` (rede.css e categoria.css, mesmo bloco): HELP em prata metálica e FLORIPA em
  ciano metálico (texto com degradê `background-clip: text`, contorno e brilho), slogan numa faixa inclinada escura com
  filete ciano (`small::before`) e "riscos" dos lados (`small::after`); a cópia do topo da casca leva essas regras no
  rede.html. "+" (`.fab-criar`) agora é SÓ o sinal (sem círculo), ciano com sombra; também na Comunidade (`#muFab` em
  mural.html → `link(filtro || "doacao")`). Celular sem barrinha de rolagem em todas as páginas (sem-menu-imagem.js,
  `pointer: coarse`). Testes `t-marca-fab.mjs` (8), `t-tema-rede` atualizado.
- **Menu ⋮ da conversa e "ver mais" do texto com imagem (10/11/2026, PR depois do #186, sem regra nova):** relato dele.
  "Configurações do chat" (e as outras ações do menu ⋮ da conversa) abria e sumia: fechar o menu tira o passo dele do histórico
  (voltar.js `history.go(-1)`, que chega depois) e esse "voltar" fechava o painel recém-aberto. `depoisDoMenu(fn)` em
  mensagens-app.js espera o popstate (máx. 450 ms) antes da ação. Cartão de texto com imagem (`blocoCasado`, opção `verMais`
  no Diário e na tela da publicação do perfil) ganhou "ver mais / ver menos" (`.casada-texto.recolhido`, 7 linhas);
  `descricaoPost` (feed.js) só mede com o texto à vista (ResizeObserver; escondido a altura 0 tirava o "ver mais").
  Teste `t-menu-vermais.mjs` (7; precisa de `saida/seed-ids.json` = última linha do seed.mjs).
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
- **Flash: menções e negócios em lote, ocultos, limites e público (11/11/2026, PR depois do #191, MUDA REGRA — não
  publicada; 20 partes, 995 testes; sem campo novo):** prints dele. **Menções:** "Mencionar pessoas" marca várias de uma vez
  (`escolherMencao`: caixinhas, olho cortado por pessoa = oculta, rodapé "Mencionar N pessoas · N de 10"); elas vão para a
  lista "Mencionados" (`listaM`, sem @ na foto); o @ só aparece na tela quando é escrito pelo teclado e sai **sublinhado**
  (`sublinharArrobas` no canvas do Aa e do texto de fundo — que agora também vira área tocável —, `.fe-arroba-u` no criador).
  Lista "Menções": Na tela (figurinha) | Na lista | Oculta (`mudarModo`; figurinhas antigas soLista/oculta viram lista/oculta;
  `arrumarMencoes` deixa cada pessoa num lugar só; desfazer/rascunho guardam `avisos`, `listaM` e `negLista`). **Negócios:**
  até 10 por flash (`abrirLinks` "Links de negócios" com Na tela | Na lista | Oculto, `escolherNegocios` em lote; pílula
  "Negócios"); gravados DENTRO de `stories.toques` (`n|uid_tipo|t|nome|x|y|k|0`, `n|uid_tipo|l|nome|0|0|0|0`, `…|o|…`; regra
  `toquesOk` aceita até 18 itens num regex só — um campo `links` novo estourava o limite de 1.000 do "flash com TUDO junto");
  o 1º na tela continua em `link` (versões antigas). Visor: `linksDoFlash`, várias `.story-link`, chip `.story-negs` "N
  negócios" → `abrirNegociosDoFlash` (nome/foto de agora; o que não existe some). Dono do negócio de outra pessoa recebe o
  cartão `acao: "negocio"` (`avisarDonosNegocios`, 1 por dono, só se `podeMarcar`). **Ocultos para quem criou:**
  `pessoasEmPilha(..., { ocultos })` (rede.js) põe olho cortado + "Oculta · só você vê"; negócios ocultos idem.
  **Anti-spam** (`passaDoLimite`, `limparSpam`): até 5 hashtags (figurinhas + textos + legenda), 10 textos Aa, 12 emojis,
  1 localização, 2 horários/datas, 30 figurinhas; 5 letras iguais seguidas no máximo; Aa até 6 linhas, texto 10, legenda 1;
  publicar recusa > 10 menções / > 5 hashtags. **Público:** `escolherPublico(..., { flash: true })` sem números de alcance
  (decidido por ele: "não é para impulsionar"), sem "só quem ainda não segue", resumo do que vale e onde; Configurações do
  Flash → "Público padrão" (`flashConfig.alvo`, o criador começa com ele); público "perto" espera a posição de quem vê
  (`posicaoDoLeitor`, 1,5 s). Teste `t-flash-lote.mjs` (35); `t-flash-mencoes`, `t-flash-gestos`, `t-flash3`,
  `t-flash-correcoes3` atualizados (seleção em lote; pílula "Negócios").
- **Solicitações de mensagem, Negócios só para quem tem e atalhos no perfil (12/11/2026, PR depois do #192, MUDA REGRAS —
  não publicadas; 21 partes, 1024 testes):** prints dele. `conversa-acesso.js` (sem deps): `MSG_PESSOAL` todos|seguindo
  (padrão)|fechado e `MSG_NEGOCIOS` todos (padrão)|pedidos em `pref_publicas.msgPessoal/msgNegocios`; `acessoMensagem` (segue
  quem escreve = `relacoes/{outro}_{eu}`, vínculo aceito = `vinculos/{idConversa}`, negócio = contexto do tipo + `negocios/
  {outro}_{tipo}`) → direto | pedido | fechado; `garantirConversa(fb, eu, outro, {contexto, servico})` cria com
  `pedido {de, status: pendente, em}` quando precisa (regras de antes recusam o campo → cria direto) e lança
  `ConversaFechada` ("Essa pessoa só recebe mensagens de quem ela segue."); `servico {tipo: corrida|sos|pet|achado, id}` vai
  direto (corrida/SOS/pet perdido/animal achado entre desconhecidos; regra `servicoOk` confere no documento do serviço);
  `decidirSolicitacao` (aceito | recusado + `ocultaPara`). Todos os lugares que criavam conversa usam ele (rede.js
  `mandarMensagem(uid, msg, resumo, {servico})` e `responderNoChat`, mensagens-app `iniciarConversaCom`, vitrine
  `prepararConversa`, entregas-comum `garantirConversa(fb, meu, outro, servico)`, alertas, entregas, entregador). Regras:
  `acessoNova()` no create de `conversas` (keys + `pedido`, `servico`), `pedidoMudaOk()` (só quem recebeu decide),
  `pedidoLibera()` nas mensagens (pendente: só quem pediu escreve; recusado: ninguém), chamadas só com pedido aceito,
  `pref_publicas` aceita msgPessoal/msgNegocios/negociosNoPerfil. Mensagens: solicitação recebida não entra em Todas, não
  conta como não lida (mensagens-novas `temNovas`, rede.js, categoria.js), não avisa e não marca lida/vista; faixa
  `.sol-faixa` "Solicitações de mensagem" + pílula `#pillSolicitacoes` (filtro "solicitacoes"); aberta: `#barraPedido`
  Bloquear · Recusar · Aceitar no lugar do campo; quem pediu vê `#avisoPedido` e, recusada, a barra de bloqueio com o texto;
  Vídeo/Ligar escondidos até aceitar. Configurações → "Quem pode mandar mensagem" (`#cfgQuemManda`, `pintarQuemManda`; a parte
  dos negócios só para quem tem). **Aba Negócios só para quem tem negócio** (`temNegocio`, `conferirTemNegocio`, guardado em
  `hf-tem-negocio-<uid>`; sem negócio tudo fica em Pessoal). Chamadas: "Nova chamada" saiu do topo (o botão flutuante faz isso),
  "Limpar registro de chamadas" no fim da lista. Lista: `.conv-item` margem 4 px (fotos, busca e filtros alinhados em 14 px).
  **Perfil:** sem negócio não aparece a fileira (nem o "Novo negócio"); o dono vê `.neg-visib` (Visível · Esconder / Escondido ·
  Mostrar) → `pref_publicas.negociosNoPerfil` (`atalhosNoPerfil`), visitantes só veem se não for false. Ajuda: pergunta
  "Quem pode me mandar mensagem?". Teste `t-solicitacoes.mjs` (27). **Conta privada (pedido dele no mesmo print) NÃO feita:**
  perguntado o que deve ficar só para seguidores aprovados (é uma etapa à parte: pedidos para seguir + filtro em Diário,
  Flash, perfil, listas e regras).
- **Ligação, corretor, Notas, SOS em etapas e vale-presente (12/11/2026, PR depois do #193, MUDA REGRAS — não publicadas;
  21 partes, 1037 testes):** prints dele. (1) **Arrastar para atender** (chamadas.js `montarEntrada`): o dedo começa em
  qualquer ponto do trilho (antes só na bola), movimento ouvido na janela (captura), reserva com toque, soltar depois de 55%
  vale; volta com mola, conclusão e setas animadas por requestAnimationFrame (funcionam com "remover animações", que zera as
  transições do CSS); `.hfl` com `data-sem-deslizar`/`data-sem-puxar` e nas CAMADAS do deslizar-flash.js. Teste
  `t-ligacao-arrastar.mjs` (toque real pelo CDP + reduced motion; o código antigo falhava começando fora da bola).
  (2) **Corretor** `corretor.js` (sem deps, por regras, no aparelho): acentos (dicionário + terminações -ção/-ções/-ência/
  -ância/-ável/-ível/-óvel/-zão), abreviações (vc, tbm, pq, hj, vlw...), erros comuns (concerteza, derrepente, seje, menas,
  mecher...), concordância frequente (a gente vamos, nós vai, fazem 3 anos, houveram, para mim fazer, entre eu e), "e/é",
  "esta/está", "ai/aí", "nos/nós", "tem/têm" com contexto, pontuação (espaços, "!!!!!!", vírgula antes de "mas", "?" nas
  perguntas, ponto final só em publicação), maiúsculas e nomes (Brasil, Florianópolis), letras/palavras repetidas; links,
  @, #, e-mails, domínios e números protegidos. `corrigirTexto(texto, {modo, pular, abreviacoes})` → mudanças com chave
  "de→para"; `corretor-tela.js` `revisarTexto` = folha "Revisar texto" (prévia com riscado/destacado, correções por tipo com
  chave liga/desliga, no chat "Escrever por inteiro | Manter abreviações"). Diário: "Formatar texto" virou **Corrigir e
  formatar** (corretor → formatarTexto) também na edição. Mensagens: chip `#chipCorretor` "Corrigir · N" acima do campo
  (450 ms depois de digitar, × dispensa; Configurações do chat "Sugerir correções ao escrever" = `config.corretor`).
  (3) **Notas** `notas.html/js/css` (menu → Minha conta): pastas (Pessoal, Ideias, Estratégias, Trabalho + novas), fixar,
  7 cores, arquivo, lixeira 30 dias com Desfazer, texto com "[ ] tarefa" (marca no cartão e no modo Ver), "• lista",
  "# título", "**negrito**", "---", #etiquetas, Enter continua a lista, prazo (Hoje/Amanhã/Sexta/escolher) com sugestão pelo
  texto (`prazoNoTexto`: amanhã, sexta, 14/11, dia 20), resumo (tarefas abertas, atrasadas, hoje, semana), 6 modelos
  (Estratégia, Plano da semana, Reunião, Metas, Ideia de negócio, Compras), busca sem acento, ordenar, duplicar, copiar,
  compartilhar, baixar .txt, corretor. Guarda no aparelho (`hf-notas-<uid>`) e na conta `notas/{uid}/itens/{id}` (regra
  nova, só o dono; sem ela avisa "guardadas neste aparelho"). Limpeza de conta apaga notas e rascunhos. Teste `t-notas.mjs`.
  (4) **SOS em etapas** (alertas.js): 1) Social na hora; 2) quem está perto "Se ninguém do Social aceitar em 3 min"
  (padrão com Social) | Na hora (padrão sem Social) | Não avisar; 3) equipe de segurança (`sos.equipe`, padrão ligado) =
  chamado `suporte` categoria `sos` prioridade urgente (fila Segurança, prazo 10 min em `prazoDe`) com mapa e link. A
  escalada é feita pelo aparelho de quem pediu (tela do SOS ou a lista "Seus pedidos", `precisaEscalar`/`escalarSos`;
  botão "Avisar quem está perto agora"); etapas ao vivo `etapasSos` com contagem. Regras: `sos` create com `equipe`/
  `escalarMin` (0–15), dono grava `publico: true`/`escaladoEm`/`suporteId`; `suporte` aceita `sos`. Sem servidor: se quem
  pediu fechar o app antes dos 3 min, a escalada só acontece quando ele abrir de novo (Cloud Function resolveria; Blaze).
  (5) **Ícones no lugar dos emojis** (`icones-hf.js`, sem deps: `iconeHtml/iconeEl`, `iconeSos`, `iconeMimo`,
  `iconePresente`, `iconeEspecie`) em SOS, pets, presentes (tipos, 12 mimos, cartão, lista, "quem pode mandar") e nos
  cartões do Mensagens; resumos das mensagens sem emoji. (6) **Vale-presente** (`presentes.tipo: "vale"`): valor para usar em
  qualquer negócio (serviço, saúde, oficina, imóveis...), dono conferido na regra; "Dar de presente" aparece em todos os perfis
  de negócio da vitrine (delivery/loja com itens = produto; os outros = `presentes.html?negocio=ID&tipo=vale`); quem recebe
  toca "Usar o vale" → cartão `acao: "usar"` para o negócio no Mensagens (contexto do negócio: `mandarMensagem` aceita
  `contexto`) e marca usado. Teste `t-sos-etapas.mjs` (21).
- **Corretor profissional (12/11/2026, PR depois do #194, sem regra nova):** pedido dele ("não identificou todos os erros").
  **Vocabulário** `corretor/lexico.txt` (205 mil palavras do português do Brasil, da mais usada para a menos; 2,1 MB, ~900 KB
  comprimido, baixa só quando o corretor é usado e o service worker guarda pelo `?v=1` — sw.js agora trata `.txt?v=`), gerado por
  `scripts/corretor/gerar-lexico.py` (hunspell + hunspell-pt-br = VERO 24.2 confere cada palavra da lista FrequencyWords pt_br_full;
  licenças em `corretor/LEIA-ME.txt`: VERO LGPL/MPL, lista CC-BY-SA 4.0, então o lexico.txt é CC-BY-SA). O pacote npm
  dictionary-pt-br vem SEM `FLAG UTF-8` (recusa palavras certas) e o nspell é lentíssimo com pt: usar o hunspell do sistema.
  `corretor.js`: `carregarLexico()`/`definirLexico(texto)`/`lexicoPronto`, `sugerirPalavra(w)` = acento (`ACC`: sem acento →
  com acento) > som (`chaveSom`: ç/ss/sc/xc, ch/x, s entre vogais = z, g/j, lh = i, l no fim da sílaba = u, ei/ai antes de x, ou = o,
  n/m antes de consoante, e/o finais; `FON` = melhor palavra por chave; som ganha bônus) > digitação (`umaLetra`: trocada/faltando/
  sobrando/invertida, tecla vizinha `VIZ` e letra dobrada custam menos), escolhida por frequência; `conf` alta (aplica) ou media
  (sugestão desligada, a pessoa liga); `acentoProvavel` (palavra sem acento que existe mas é rara: "ate" → "até"; `AMBIGUAS` fora);
  `gemeaComum` (rara que soa igual a uma muito usada: "pexe" → "peixe", sugestão); palavras sem sugestão → `desconhecidas`
  ("Não encontradas no dicionário" + "+ dicionário" = `adicionarAoDicionario`, `hf-dicionario` no aparelho); `ESTRANGEIRAS`
  (pet, cookies, e-mail, Google, delivery...) não são erro; nome próprio no meio da frase, siglas e palavras com número ficam de fora.
  Regras novas: crase (às vezes, à vontade, ir à praia, à direita, ontem à noite, "as 10h" → "às 10h"), mal/mau, traz/trás, pôr,
  vêm/têm, aí/dá/tô com contexto, concordância "eu vai/vocês vai/eles foi", plural "as coisa" (sugestão), futuro "se eu ver/quando
  puder" (sugestão), "há 5 anos atrás" (sugestão), "a fim de", "o porquê", "com eu" → "comigo", oque/denovo/encima/atoa..., vírgula
  do cumprimento ("Oi, tudo bem?", "Bom dia, Ana,"), "por favor" entre vírgulas (sugestão), "?" só em pergunta de verdade (não com
  "me avise/por favor"; frase longa = sugestão), horas e valores ("10hrs" → "10h", "R$50" → "R$ 50"), sem ponto final em linha de
  tarefa/título das Notas. Tela (`corretor-tela.js`): carrega o dicionário com rodinha, grupos por tipo (inclui Crase), "Sugestões
  para conferir" (etiqueta Sugestão, desligadas), "Não encontradas no dicionário". Mensagens: o dicionário baixa ao focar o campo e o
  "Corrigir · N" conta correções + sugestões + não encontradas. Medido: 63/63 frases (`t-corretor.mjs`, sem emulador), 108 de 112
  erros comuns e ZERO mudança nos textos certos das páginas Termos/Ajuda/Sobre/Privacidade/Diretrizes/Segurança; ~8 ms num texto de
  1.600 letras. Teste de tela `t-corretor-tela.mjs` (14).
- **Corretor 2ª etapa + Notas no Mensagens (12/11/2026, PR depois do #195, sem regra nova):** texto do dono que o corretor
  não pegava. `corretor.js`: `concordarSujeito` (passo 3b depois das REGRAS): quem faz a ação (nós/nois, eu, eles/vocês, artigo
  no plural + palavra, menos depois de preposição) → 1º verbo (pula não/já/me...) conjugado por `conjugar(w, pessoa, tempo)`
  (`VERBOS_IRR` + `TERMINACOES` ava/ia/ou/eu/iu/asse/esse/isse/ará/presente; a forma nova PRECISA existir no léxico) e o verbo
  ligado por "e" sem outro sujeito ("fomos ao mercado e compra" → "compramos"; depois de passado, presente -ar vira passado:
  "fui ... e compra" → "comprei"); oração sem sujeito depois de "quando/assim que" = sugestão. REGRAS novas: "foi umas X" →
  "uma", plural com `pluralizar` (ão/el/ol/l/m/r/z; alta, sugestão só com os/as/nos/nas + cara de verbo), "sem compra nada" →
  "sem comprar", "ninguém não" → "ninguém", ", mais quando" → ", mas", "agente" + verbo, "ir no mercado" → "ao", "na praia" →
  "à", "vamos ... ontem" → "fomos", gênero `generoAdj` ("uma situação muito complicado", "a casa é muito bonito"; sem
  intensificador só com cara de adjetivo; não depois de infinitivo). Sub das REGRAS pode devolver `{para, conf}`. "Como se" não é
  pergunta. Falsos alarmes: ZERO nas páginas Termos/Ajuda/Sobre/Privacidade/Diretrizes/Segurança/Como ordenamos/Clientes/
  Profissionais. `t-corretor.mjs` 95/95. **Notas como conversa:** linha fixa `#convNotas` no alto da aba Pessoal (`itemNotas`,
  `resumoNotas` lê `hf-notas-<uid>`: última nota, tarefas abertas, atrasadas; evento storage atualiza), abre `#notasPane`
  (iframe `notas.html`, `html.embutido` sem topo/barra) no lugar da conversa, `mensagens.html?notas=1`, voltar/seta fecham
  (`abrirMinhasNotas`/`fecharMinhasNotas`; `abrirNotas` antigo = notas do CLIENTE). Teste `t-notas-chat.mjs` (16).
- **Corretor que aprende (12/11/2026, PR depois do #196, sem regra nova):** `corretor/contexto.json` (~770 KB, ~250 KB
  comprimido; carrega junto com o léxico em `carregarLexico`, service worker guarda `.json?v=`) gerado por
  `scripts/corretor/gerar-contexto.py` do Machado de Assis (domínio público, corpus "machado" do NLTK baixado do
  raw.githubusercontent.com — a rede daqui só alcança GitHub e registros de pacotes; Mac-Morpho/Floresta NÃO usados: licença
  "distributed with permission"). 26 grupos que se confundem (e/é, a/à/há, as/às, mas/mais, mal/mau, esta/está, nos/nós,
  pais/país, da/dá, ai/aí, traz/trás, por/pôr, ate/até...); traços = palavra antes/depois e os pares (sem acento); Bayes
  ingênuo com mistura na frequência geral do traço; `lim[grupo] = [alta, media]` = margem medida em 10% das frases fora do
  treino (≥99% acerto liga sozinho, ≥93% vira sugestão; 99 = nunca), no aparelho com piso 4/3 (`corrigirPeloContexto`, passo
  1b, só em palavra escrita SEM acento, não em nome próprio). **Aprende com a pessoa** (`aprenderEscolhas` chamado pelo
  "Aplicar" da corretor-tela, `hf-corretor-gosto` no aparelho): desligou 2+ vezes → vem desligada; 4+ e nunca aceitou → some;
  sugestão ligada 2+ vezes → vem ligada (`confAprendida` dentro do `anotar`). Regras novas: "Dá pra", "me da atenção" → dá,
  "o carro e azul" → é, "ontem ... pode vir" → pôde, "mau educado" → mal-educado. REGRA com lookahead precisa de sub função
  (a troca por texto re-aplica a regex só no trecho casado). Falsos alarmes nas 9 páginas: só 3 sugestões desligadas.
  `t-corretor` 110/110; `t-corretor-tela` confere o contexto.json e o aprendizado.
- **Corretor com textos atuais + regressão logística (12/11/2026, PR depois do #197, sem regra nova):** pedido dele ("treinar
  com textos atuais"). `gerar-contexto.py` agora: `python3 gerar-contexto.py ../../corretor/contexto.json machado.txt:1
  modernos.txt:6` (fonte:peso; `HF_C` = regularização, padrão 1.0; usa scikit-learn: `pip install scikit-learn`).
  modernos.txt = frases "# text =" dos .conllu das Universal Dependencies (GSD, Bosque só ids "CF", PUD, PetroGold, Porttinari,
  DANTEStocks; CC BY/CC BY-SA; baixar de raw.githubusercontent.com/UniversalDependencies/UD_Portuguese-X/master/pt_x-ud-
  {train,dev,test}.conllu; os .conllu ficam na MESMA pasta do 1º arquivo, o script lê as classes deles). Modelo v3: regressão
  logística por grupo (`m[grupo] = {c, b, w}`), traços l/r/ll/rr (palavras), lp/rp/pp/rq/lq (classes: `pos` = "palavra=N,..."
  12 mil palavras, reserva pela terminação em `classeCtx`, igual ao `classe` do python) e rs/ls (3 últimas letras);
  `lim[grupo] = [alta, media]` = probabilidade mínima medida fora do treino (99,7% de acerto com 30+ casos / 95%; 1 = nunca),
  no aparelho com piso 0,9/0,7 (`probCtx`). Grupos só se as formas sem acento são palavras do lexico.txt. contexto.json ~230 KB
  comprimido (`?v=2`). **Padrões com classe** em `corrigirPeloContexto`: artigo + substantivo + "e" + adjetivo/advérbio no fim
  da frase → "é" (`fecha`), "já e tarde" → "já é", "esta" + adjetivo depois de pronome ou artigo+substantivo → "está".
  **Falsos alarmes medidos** (`_testes/corretor-falsos.mjs PASTA`: 6 mil frases certas de cada fonte, mudanças automáticas):
  128 → 23 (vários são erros de verdade nos tweets). Correções nas regras antigas: plural só com substantivo/adjetivo
  (`classeSegura`), "fazem" só com tempo, haver/desde/ora/presente não conjugam, "eu é que"/"X é que" não mexe, pronome depois
  de preposição não é sujeito (lookbehind nas regras de eles/nós/eu), "nos" sem acento só com vai/está/foi/precisa/ficou,
  artigo+palavra depois de "e/ou" vira sugestão, expressões de tempo ("alguns minutos") e "outros/alguns" no meio da frase
  não são sujeito, gênero não depois de preposição nem com "mais/menos" + palavra que não é adjetivo, "como esta" só no fim.
  `t-corretor` 129/129.
- **Topo da rede só com a ponte (12/11/2026, PR depois do #198, sem regra nova):** pedido dele ("como o X, mas uma ponte").
  Diário (feed.html): `.marca` trocada pelo botão `#marcaTopo.marca-ponte` (o logo dele sem o nome: `logo-ponte.webp` = ponte branca + ondas azuis no escuro, `logo-ponte-claro.webp` = ponte #0b1b2a no
  claro; 168×108, recortados da imagem que ele mandou, `.mp-escuro`/`.mp-claro`; ele recusou o desenho em SVG);
  tocar sobe para o começo do Diário.
  No Explorar some (`body.aba-explorar`, posto pelo `trocarAba`). Comunidade (mural.html) e Perfil (usuarios.html): marca
  saiu (`.topo-meio`, espaço vazio). As outras páginas (Início, vitrines, institucionais) continuam com a marca escrita.
  Teste `t-marca-ponte.mjs` (9); `t-comunidade-rede` e `t-auditoria-diario` atualizados.
- **Topo da rede, Explorar, Mensagens e Notas (12/11/2026, PR depois do #199, sem regra nova):** prints dele. Ponte do
  Diário maior (72×46) e nas cores do tema: 2 máscaras `logo-ponte-estrutura.webp` (pintada com `--text`) e
  `logo-ponte-ondas.webp` (degradê azul) em `.marca-ponte .mp i` (os webp de antes saíram). "+" saiu do topo e virou
  `.fab-hf` (quadradinho escuro do lado, como no X; `#btnComporFeed` no feed.html e `#btnPublicarMural` no mural.html; some
  no Explorar e no modo lugar). Engrenagem SÓ no Perfil; Diário/Comunidade: casinha | meio | sino. Explorar sem "Sugestões
  para você" e sem "Perto de você"/"Publicações perto" (`pintarSugestoes`/`pintarPostsPerto` não são chamadas; negócios =
  da cidade ou destaques; sugestões continuam no meio do Diário, sem "Ver tudo"). Mensagens: sem as pílulas Todas/Não lidas
  (`.pills.vazia` some; "Voltar a todas" só aparece com outro filtro ativo); Notas com a foto no jeito das conversas,
  alfinete `.notas-pin` tira o atalho (`config.atalhoNotas`) e Configurações → "Atalho para as Notas" põe de volta;
  etiqueta do dia abaixo da faixa do atendimento. Notas: caixa de digitação `#ntComp` (como o campo do chat: "+" = lista/
  modelos (`#ntNova`), campo que cresce, botão de lista de tarefas, enviar = nota nova na pasta aberta; Enter salva no
  computador), sem o botão "Nova nota" no topo, aviso de uma linha, números das tarefas numa fileira. Testes
  `t-marca-ponte` (16), `t-notas-rapida.mjs` (13); `t-comunidade-rede`, `t-x-transicoes`, `t-auditoria-diario`,
  `t-solicitacoes`, `t-deslizar-responder` atualizados. Desatualizados (testam o que saiu): sugestões/perto em `t-explorar`,
  `t-sugestoes-online`, `t-perto`, `t-principais`; `t-deslizar-responder` já parava antes (aba Negócios escondida para a Ana).
- **Perfil enxuto (12/11/2026, PR depois do #200, MUDA 1 REGRA — não publicada; 21 partes, 1040 testes):** pedido dele
  ("moderno, completo, compacto, só o necessário e o resto se a pessoa ativar"). Ordem do cabeçalho (`tplPerfil`): capa mais
  baixa (trocar capa = só o ícone `.so-icone`), foto 96 px, nome, @ · cidade, bio (2 linhas) → números numa linha sem cartão
  (`.pf-stats` flex) + ícone das estatísticas (`data-stat="insights"`, `i-graf`) → ações (seu: Editar perfil · Compartilhar ·
  ⋯ `#meuPerfilMais`; dos outros: Seguir · Mensagem · ⋯) → negócios em pílulas (sem o "Novo" tracejado e sem a pílula de
  visibilidade) → destaques só quando existem (stories.js: "Novo" só depois de ter 1; `novoDestaque`/`abrirArquivo`
  exportados). Saíram do corpo: cartão "Estatísticas do perfil", chip do selo e o botão Social — tudo no ⋯ (`menuMeuPerfil`:
  O que aparece no perfil, Estatísticas, Social, Novo destaque, Arquivo do Flash, Meus negócios/Criar, Pedir o selo,
  Configurações). **O que aparece** (`personalizarPerfil`): Cidade, Avaliação, Atalhos dos negócios e Destaques do Flash →
  `pref_publicas.negociosNoPerfil` + `pref_publicas.perfil {cidade, nota, destaques}` (regra nova; `prefPublicas`/`salvarPref`/
  `aplicarPref` em usuarios-app.js; vale para quem visita e no seu perfil também). Sem as regras: avisa que vale depois da
  publicação. Teste `t-perfil-enxuto.mjs` (13).
- **Topo que some, perfil com o nome fora da capa e preto do X (12/11/2026, mesmo PR #200, sem regra nova):** prints dele.
  `ligarTopoQueSome` (barra-rede.js, chamado pelo `montarBarra`): depois de 90 px, 28 px descendo = `body.topo-some` (o
  `header.topo` sobe com `translateY(-100%)`), 28 px subindo volta; trocar Diário/Explorar mostra de novo; `.abas`/`.mu-barra`
  sobem junto. Perfil: sem o sino (casinha | meio | engrenagem); ⋯ sem "Configurações"; foto metade sobre a capa e nome, @ ·
  cidade e bio EMBAIXO da capa na cor do tema (`.pf2 .pf-topo` relativo com margem negativa; capa 140–220 px). **Preto do X**
  (pedido dele, de novo; no #185 tinha voltado o azulado): no tema escuro das páginas com a barra de baixo (rede.css, fim) e
  no mensagens.css: --bg/--panel #000, --panel-2 #0e0f10, --line rgba(255,255,255,.16); barra de baixo preta com borda branca
  fina e item ativo branco com contorno branco (`box-shadow inset 0 0 0 1px rgba(255,255,255,.78)`); topo preto com linha
  branca; "+" (`.fab-hf` e `.fab-nova`) escuros com borda branca; rede.html/rede-app.js theme-color #000. Testes
  `t-x-preto.mjs` (11); `t-tema-rede`, `t-comunidade-rede`, `t-mural-enxuto` esperam #000.
- **Barra e topo no jeito do X, Explorar/Comunidade com a busca no topo (12/11/2026, PR depois do #201, sem regra nova):**
  prints dele (X). Barra de baixo de ponta a ponta (`left/right 0`, sem cantos), só ícones 26 px (o nome fica `clip`, para o
  leitor de tela), linha fina em cima e linha curta (24×2 px) sobre o item ativo (branco no escuro, `--text` no claro); preta
  no escuro. Mesmo CSS no fim do rede.css, no `CSS` do barra-rede.js e no mensagens.css (lá a barra fica no fluxo).
  `body.com-barra` padding 64 px, sem o esmaecido `::after`; "+" (`.fab-hf`/`.fab-nova`) a 72 px. **Topo e barra acompanham o
  dedo** (`ligarTopoQueSome` refeito em barra-rede.js): `desl` 0…altura do topo somado a cada rolagem; topo `translate3d(0,-desl)`,
  barra e "+" descem na mesma proporção, `--topo-desl` puxa `.abas`/`.mu-barra`; parou no meio = termina por
  requestAnimationFrame em 200 ms (vale com "remover animações"); `window.__hfMostrarTopo()` (feed.js ao trocar Diário/Explorar
  e `hf:gaveta` quando a aba da rede aparece). Cor do app: `manifest.theme_color` e `meta theme-color` de feed/mural/usuarios/
  mensagens = #000 (mensagens-app.js também); topo escuro opaco #000. **Perfil:** topo = casinha · `#topoNick` (@nome em Sora
  com degradê prata, "@" azul) · engrenagem. **Explorar:** `#buscaPessoas` foi para o `header.topo` (`.topo-exp-busca`,
  "Pesquisar"); com `body.aba-explorar` só ela aparece no topo. **Comunidade:** `.mu-linha` (busca + lugar) no `header.topo
  .topo-com` (sem casinha e sino), alertas em pílulas pequenas (número só com `.tem`), aviso menor e vazio compacto
  (tipos em pílulas). Teste `t-x-preto.mjs` (17, com `reducedMotion: reduce`).
- **Tela inteira e barras translúcidas como no X (12/11/2026, PR depois do #202, sem regra nova):** prints dele (faixa de
  gestos do Android preta no tema claro e de outra cor no escuro). Topo e barra de baixo das páginas com a barra ficam
  translúcidos com desfoque (escuro rgba(0,0,0,.62), claro rgba(255,255,255,.78); bloco "Barras translúcidas" no fim do
  rede.css, no CSS do barra-rede.js e no mensagens.css); no Mensagens a barra fica `position: absolute` por cima da lista.
  A barra vai até o fim da tela (viewport-fit=cover, por baixo da faixa de gestos): dentro de iframe o
  `env(safe-area-inset-*)` vale 0, então a casca (rede-app.js `pintarInsets`, `__hfShell.insets`, chamado também pelo
  `ligarQuadro`) mede com uma sonda e passa `--sab`/`--sat`; rede.css, mensagens.css, mural.css e barra-rede.js usam
  `var(--sab, env(safe-area-inset-bottom, 0px))`. theme-color: rede.js/menu.js/barra-rede.js põem #000 no escuro com a
  barra (antes #0f161b). Não conferido num Android de verdade: depende do Chrome desenhar por baixo da faixa (versões novas).
  Teste `t-x-preto.mjs` (22). `t-x-transicoes` falha em "topo parado/Explorar → Comunidade" também antes (teste velho).
- **Preto do celular em tudo (12/11/2026, PR depois do #204, sem regra nova):** prints dele. No tema escuro o fundo
  (`--bg`) e o topo de TODAS as páginas são #000 (categoria.css e acesso.css; bloco "Preto do celular" no fim do categoria.css)
  e a barra do celular (`theme-color`) é #000 em todas as páginas (meta e scripts do `<head>`, rede.js, menu.js). Na rede, o
  topo e a barra de baixo voltaram a ser PRETOS SÓLIDOS no escuro (translúcidos ficavam cinza em cima de foto clara; ele quer
  igual às faixas do celular); no claro, branco 94%. Painéis/cartões continuam #0f161b. Testes `t-inicio-preto.mjs` (3),
  `t-x-preto.mjs` (22).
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
- **As 5 etapas estão concluídas.** Próximos passos são as pendências abaixo (só ele pode fazer) e o que ficou
  para depois.

## Etapa 4 – Moderação, suporte e avaliações (muda regras)
1. Avaliações: liberar também para quem tem vínculo aceito no Social (hoje `!vinculados` bloqueia, em
   `match /avaliacoes` → `doCliente()`); manter uma por pessoa em cada negócio, conta com 3 dias e os dois terem
   conversado. O negócio avaliando um cliente mostrou "Não foi possível avaliar. Confirme seu e-mail", mas a
   causa pode ser outra: investigar e mostrar o motivo real (avaliacoes.js).
2. Denúncia no painel mostrando o conteúdo completo como apareceu (texto, foto, áudio, cartão de avaliação) e
   algumas mensagens antes e depois. Hoje aparece só "Mensagem (...): (avaliacao)". O aviso tem "Cancelar" e
   "Fechar" fazendo a mesma coisa.
3. Avisos da equipe hoje só aparecem como janela ao abrir o site (`avisosDaEquipe` em firebase.js) e a resposta do
   suporte não gera notificação. Fazer: avisos e respostas do suporte na página de Notificações e no número do
   sino e do ícone de mensagens; tocar leva ao chamado; a equipe pode abrir uma conversa de suporte com qualquer
   usuário, que aparece como "Suporte Help Floripa" com selo oficial.
4. Tela de atendimento do negócio profissional: horário por dia, pausa de almoço, ausência com data de volta.
   O aviso de ausente e o horário precisam aparecer para todos que conversam com o negócio, inclusive quem tem
   vínculo com ele (hoje não aparecem para essas pessoas). Atendimento hoje: `perfis_publicos.atendimento`
   (`atendimentoOk()` nas regras), configurado em mensagens.html (`pintarConfigAtendimento`).

## Etapa 5 – Regras e conferência final
Rodar todos os testes de regras, entregar o firestore.rules final dividido em partes (formato acima) e,
depois que ele publicar, verificar o site inteiro (incluindo conversa individual, anexos, citar e reações do
chat da equipe).

## Como as coisas funcionam (para não redescobrir)
- **Campos novos em documentos públicos antes da Etapa 5**: as regras do ar recusam. Padrão usado:
  `gravarComLocal(gravar, dados, NOVOS.x)` em `endereco.js` grava com os campos novos e, se vier
  `permission-denied`, grava de novo sem eles (o dado completo fica em `usuarios/{uid}`, que é livre para o dono).
  `local-conta.js` completa o público sozinho depois da publicação. Siga o mesmo padrão na Etapa 4.
- **Regras**: limite de 1.000 expressões por gravação. Tabelas/mapas grandes estouram; use regex.
  Sempre conferir nos testes que não aparece "maximum of 1000 expressions".
- `endereco.js`: Estado, Cidade do IBGE (`municipios/{UF}.json`, com população para ordenar sugestões), CEP
  (ViaCEP), `resolverCidade()` para textos antigos, `camposEndereco()` (componente), `textoCidade()`.
- `audio-ondas.js`: player com ondas (onda calculada do áudio e guardada no aparelho, sem campo novo).
- `planilha.js`: Excel em OOXML à mão (capa Resumo, gráfico, tabela com total, A4). Qualquer mudança: validar.
- `mensagens.html`: conversa desenhada aos poucos (`nosConversa`), cartão de avaliação com cache
  (`situacaoAval`). Não voltar a usar `replaceChildren` na lista inteira.
- `admin-chat.js` + `admin.css` (classes `eq-`): chat da equipe estilo mensageiro.
- `admin-secoes.js`: Estatísticas (filtro Estado→Cidade→Bairro via `localDe`), Relatórios, Excel com capa.
- CSP: cada página tem a sua em `<meta>`; `fetch` de `data:` é bloqueado (connect-src).
- **Etapa 4** — `avisos-equipe.js`: avisos (`avisos/`) e respostas do suporte (`suporte/`, `ultimaDe: equipe`)
  como "Suporte Help Floripa" (selo oficial) em notificações, sino, Mensagens e faixa nas mensagens; leitura do
  chamado em `usuarios/{uid}.suporteLido` (sem regra nova); `suporte.html?chamado=` / `?aviso=`. Janela ao abrir o
  site (firebase.js) só para avisos alerta/grave. `admin-denuncia.js`: conteúdo denunciado com contexto (ids em
  `denuncias.contexto`, lidos um a um). `avaliacoes.js`: `podeAvaliarCliente` + `gravarComMotivo` (motivo real,
  renova token). Atendimento (`mensagens.html`): `semana` = lista de 7 textos "HH:MM-HH:MM" ou "" validada com UM
  regex (`join(';')`) — por dia estourava 1.000 expressões; com regras antigas grava compatível no público e
  completo em `usuarios/{uid}.atendimento`, `completarAtendimento()` completa depois.
- `versoes.py` agora falha se o mesmo módulo for importado com `?v=` diferentes (arquivo novo fica fora da troca).
- `scripts/limpeza/converter-cidades.mjs` + workflow manual "Converter cidades" (simula por padrão).

- **Flash privado + votos só do autor (13/11/2026, mesmo PR #205, MUDA REGRAS — não publicadas; 21 partes, 1074 testes;
  5 índices novos, agora 32):** decidido por ele. `stories.restrito` (= Amigos próximos ou com `ocultoPara`); Amigos próximos
  leva só `lista` (sem os ocultados, sem `ocultoPara`), para todos não leva `lista`. Regra de `stories` separada: **get**
  confere lista/ocultoPara; **list** só com `restrito == false` ou `lista array-contains eu` (ATENÇÃO: numa consulta, campo
  não filtrado vale o padrão do `.get(campo, padrão)` — por isso a conferência de ocultoPara não pode ficar no list; o emulador
  devolvia o flash ocultado). "Para todos menos os ocultados" ganha `stories_restritos/{id}` {autorId, criadoEm, negocios?,
  perfil?} (sem foto/texto) e a fileira abre cada um (`flash-privado.js` sem deps: `lerFlashesVisiveis(fb, uid, {autores |
  negocio})` tenta a consulta antiga e, recusada, marca `hf-flash-privado` e usa públicos + amigos (1 consulta/60 s) +
  restritos; `privacidadeDoFlash(d)` monta o doc e o índice). Usado na fileira (`carregar`), `flashesNoArDe` e flash-negocio
  `noAr`. `apagarFlashDoc` apaga o índice junto; conta.js/limpeza-conta apagam `stories_restritos`. Flash antigo sem o campo:
  o autor completa (`completarPrivacidade`, regra deixa só o valor certo). Votos: `enquete_votos.autorId` (opcional, conferido;
  `gravarVoto` cai sem ele com as regras de antes), leitura só de quem votou/autor/moderação; `votosDaEnquete` (rede.js) lista
  com `autorId == eu`. Votos de antes, sem autorId, só quem votou vê. Teste `t-flash-privado.mjs` (7).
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
- **Achados dos prints de 12/11 (13/11/2026, PR depois do #207, sem regra nova):** Mensagens: "+" (`.fab-nova`) no mesmo
  quadrado do Diário/Comunidade (`.tc-ic` + `#i-mais-novo`; nas Chamadas continua o telefone), lista com espaço no fim
  (`.sidebar > .conv-list` 150 px), conversa sem `ultimaMensagem` some da lista (menos a aberta e solicitação). Perfil: no seu
  perfil o @ fica só no topo (`preencherCabecalho` pula o @ quando `h === meuCab`). Explorar › Em alta: `contarAssuntos` só
  com 2+ publicações (a seção some se não houver). `automotivo.svg` sem a estrela solta. Diário: só o "Seu flash" (sem flash e
  ninguém que você segue com flash) = fileira baixinha `.stories.so-meu` ("Criar um flash" + "Ninguém que você segue tem flash
  agora"). Comunidade: `lerPorLocal` devolve `erro` (nenhuma leitura funcionou) e `foraDoAr` (vencidos/reservados); o Mural
  mostra "Não deu para carregar" + Tentar de novo ou explica que os anúncios passaram de 60 dias/estão reservados.
  Testes: `t-comunidade-inicio` precisa de `saida/fotos-previa.json` (fotos lisas servem); se um teste falhar com
  permission-denied estranho, `node trocar-regras.mjs main` (algum teste deixou outras regras no emulador).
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
- **Mensagens: tamanho e topo (13/11/2026, PR depois do #210, sem regra nova):** print dele ("parece que encurta"). Causa:
  `--vv` era sempre `min(innerHeight, visualViewport.height)`; no Android de ponta a ponta a parte visível deixa de fora a
  faixa de gestos e a página ficava mais curta que as outras abas. Agora (mensagens-app.js `acompanhar`): sem teclado =
  `innerHeight`, com teclado = `vv.height` (o rodapé da conversa confere contra o mesmo limite). Barra de baixo no escuro
  só com a linha de cima (a regra antiga `border: 1px solid` deixava uma caixa em volta). Topo: sem a logo e sem "Help
  Floripa"; "Mensagens" 22 px + número de não lidas numa bolinha (`#sideResumo.side-nl`, some sem não lidas), Suporte e
  Configurações só ícones, busca em pílula 40 px. Teste `t-mensagens-topo.mjs` (14).
- **Barra de baixo igual em todas as abas (13/11/2026, PR depois do #211, sem regra nova):** print dele (no Mensagens a
  barra "diminuía"). Causas: no Mensagens a barra ficava `position: absolute` dentro da `.sidebar` (1 px de borda à direita,
  barra 1 px mais estreita) e as barras tinham 4 px de recuo dos lados; o Perfil no escuro vazava 6 px para o lado
  (`#meuPerfil > .pf2` com margem −16 px numa página de 10 px). Agora: bloco "Barra igual em todas as abas" no fim do
  rede.css, do CSS do barra-rede.js e do mensagens.css (5 colunas `minmax(0, 1fr)`, sem recuo, `overflow-x: clip` no
  html/body com barra); no celular (≤820 px) a barra do Mensagens é `position: fixed` e a `.sidebar` sem borda; Perfil
  com margem −10 px até 640 px. Teste `t-barra-igual.mjs` (24: 4 abas × 360/390 px); `t-x-preto` aceita fixed.
- **Abas da rede iguais e deslize igual (13/11/2026, PR depois do #212, sem regra nova):** relato dele (o Mensagens ainda
  "encolhia" e a passagem Mensagens → Perfil era diferente). Causa de verdade: na rede.html os quadros do Diário/Comunidade/
  Perfil são 6 px mais largos que a tela (truque da barrinha de rolagem do Android, `html.hf-corte` em sem-menu-imagem.js) e
  as peças FIXAS usavam essa largura toda (barra de −3 a 396 px, ícones até 5 px fora do lugar, "+" 6 px mais para a
  direita); o Mensagens fica de fora do truque. Agora `html.hf-corte` também faz a barra terminar 6 px antes (`right`),
  o `.fab-hf` ganha `margin-right` e `.toast/.hf-novas/.pa-ind` andam meio corte (`translate`). Deslize (rede-app.js):
  `topoDe` aceita a `.sidebar > .side-top` do Mensagens (antes o topo dele ia junto com a página), a cópia do topo sem
  fundo próprio leva o fundo da página, `trazerDesenhos` vale também para a cópia da barra (a do Mensagens usa `<use>` e
  ficava sem os ícones) e os topos trocam um de cada vez (o de quem sai some até 45%, o de quem entra fica embaixo com o
  fundo e o conteúdo aparece de 45% a 85%). Teste `t-rede-igual.mjs` (25, dentro da casca); `t-x-preto` desconta o corte.
  `t-rede` (toque na barra escondida pela rolagem) e `t-rede-cubo` (fundinho do item) já falhavam no main.
- **Topo e barra que somem no Mensagens (13/11/2026, PR depois do #213, sem regra nova):** pedido dele. mensagens-app.js
  `topoQueSomeNaLista` (fim do arquivo): no celular (≤820 px, fora da gaveta `embutido`) o título, a busca, as abas e os
  filtros vão para `.side-cabeca` (absoluta por cima da lista; a lista ganha `padding-top` da altura dela, ResizeObserver);
  ao rolar `#listaConversas` (conversas e chamadas) a cabeça sobe e a barra de baixo e o "+" descem acompanhando o dedo, como
  o `ligarTopoQueSome` do barra-rede.js; volta ao subir, ao trocar de aba (`__hfMostrarTopoLista` no `trocarModo`), ao focar a
  busca, na seleção e quando a aba aparece na rede. No computador a cabeça é `display: contents` (nada muda). Seletores
  `.sidebar > .side-top` viraram `.sidebar .side-top` (rede-app.js `topoDe`, t-rede-igual). Teste `t-mensagens-topo-some.mjs` (8).
- **Abas do Mensagens sem negócio (13/11/2026, PR depois do #214, sem regra nova):** pedido dele. Com só Pessoal e Chamadas
  (`.modos.sem-negocios`), uma aba em cada ponta, alinhadas com as fotos e a hora das conversas (14 px; sublinhado do largo da
  aba). Fim do mensagens.css. Conferido no `t-mensagens-topo-some.mjs`.
- **Perfil organizado + links do perfil (13/11/2026, PR depois do #215, MUDA REGRAS — não publicadas; 23 partes, 1174
  testes):** prints dele. Sem o "+" na foto de perfil (novo flash fica no Diário e na foto grande), bio inteira (sem corte),
  **sem a média de estrelas no perfil pessoal** (só nos perfis de negócio; `data-stat="nota"`, `pintarNotaPerfil` e
  `abrirAvaliacoes` saíram; "Avaliação" saiu do "O que aparece"), botões de 34 px (Editar perfil em ciano suave, sem
  ícones), estatísticas num quadradinho com borda, @ do topo limpo (Sora 600, "@" cinza, selo se verificado).
  **Links** `links-perfil.js` (sem deps): Instagram e WhatsApp em ícones redondos monocromáticos embaixo da bio
  (`.pf-links`, `data-el="links"`; cor da marca só no hover), cada um com quem pode ver → `contatos_perfil/{uid}_{tipo}`
  {uid, tipo instagram|whatsapp, valor, ver todos|seguidores|ninguem, em} (regra: get só se pode ver — seguidores =
  `relacoes/{eu}_{uid}` existe —, bloqueio esconde, list proibido) + cópia em `usuarios.linksPerfil`. Editor: seção "Links no
  perfil" no Editar perfil (`#edInsta`/`#edWhats` + `#edInstaVer`/`#edWhatsVer`; `limparInstagram` aceita link/@,
  `limparWhatsapp` põe o 55); no seu perfil "+ Links" (sem links) ou "+" (com links) e cadeado no ícone que não é para
  todos; ⋯ "Links: Instagram e WhatsApp". Sem as regras: grava só na conta e só o dono vê (avisa). Conta apagada: conta.js e
  limpeza-conta apagam. Teste `t-perfil-organizado.mjs` (15).
- **Perfil como nas redes (13/11/2026, mesmo PR #216, MUDA REGRAS — não publicadas; 23 partes, 1180 testes):** prints dele
  (Instagram/TikTok). Números (publicações · seguidores · seguindo, minúsculos) AO LADO da foto (`.pf-linha-av` no `tplPerfil`;
  o ícone de estatísticas saiu, fica no ⋯). Sem bio ou sem redes o perfil fica limpo (sem "+ Adicionar uma bio" nem "+ Links";
  edita-se em Editar perfil). **Pronomes** (select + "Outro…", ≤24) ao lado do nome e **profissão/ramo** (≤40, sugestões em
  `#edProfissoes`) em cinza embaixo → `pref_publicas.pronomes/profissao` + cópia em `usuarios` (sem as regras só você vê;
  `aplicarPref` pinta `data-el="pron"`/`"prof"`). **Redes:** `links-perfil.js` com instagram, whatsapp, tiktok, x, youtube
  (`montarEditorLinks` gera as linhas `#edLink-<tipo>`/`#edLinkVer-<tipo>` em `#edLinksLista`; `limparTiktok/X/Youtube`
  aceitam link ou @). **Abas:** Publicações (fotos, textos e enquetes juntos; enquete/caixa sem foto = `miniModelo`) ·
  Vídeos · **Republicados** (`buscarRepublicados`: `republicacoes` uid + criadoEm → diario; tile com o selo de quem publicou,
  abre como `_marcacao`) · Salvos; Textos e Marcados saíram (`desenharTextos`/`buscarMarcacoes` apagados). Perfil de outra
  pessoa: topo de app `.pp-topo` (voltar · @nome + selo · compartilhar `#ppCompartilhar`), o @ não repete embaixo do nome.
  Teste `t-perfil-organizado.mjs` (17); `t-perfil`, `t-voltar`, `t-social2`, `t-tipos-pub`, `t-perfil-enxuto` atualizados
  (`t-perfil` "toque duplo no texto" e `t-social2` "gravou agendada" já falhavam antes).
- **Faixa de baixo do app no tema (13/11/2026, PR depois do #217, sem regra nova):** print dele (barra de gestos do Android
  PRETA no tema claro, no app instalado). Causa: o Chrome pinta a barra de baixo do app instalado (WebAPK) com a cor FIXA do
  manifest (`background_color` nas versões antigas, `theme_color` nas novas), que era #000 desde o #201. Os dois saíram do
  `manifest.webmanifest`: a barra segue o tema claro/escuro do celular e o status bar continua pelo `<meta theme-color>` de
  cada página. Vale depois que o Android atualizar o app (alguns dias) ou reinstalando. Tela de abertura do app ficou branca.
- **Redes do perfil organizadas (14/11/2026, PR depois do #218, MUDA REGRAS — não publicadas; 23 partes, 1188 testes):** prints
  dele. Números ao lado da foto sem corte ("publicações" inteiro: `flex: 1 1 auto`, 12 px, nowrap). `links-perfil.js` (v=3): 9 redes
  `TIPOS_LINK` instagram, whatsapp, telegram, tiktok, kwai, youtube, facebook, x, linkedin (`limparTelegram/Kwai/Facebook/Linkedin`;
  Facebook por número = `profile.php?id=`; LinkedIn guardado codificado). Quem vê: **Todos · Seguidores · Amigos** (= vocês se
  seguem; `ninguem` antigo vira Amigos no editor). **LinkedIn na profissão** (`pintarProfissao`: ícone + profissão + seta, abre o
  LinkedIn; sem profissão mostra "LinkedIn"); fica fora da fileira. Fileira: até 5 ícones, com mais vira 4 + "+N" → lista
  `abrirRedes` (`.plr-fundo`, nas CAMADAS do voltar.js). Editor: cada rede num cartão `.ed-rede` (ícone · nome + campo · pílula
  de quem vê, grade que cabe em 360 px — antes passava da tela), Instagram/WhatsApp/TikTok sempre e as outras pelos botões
  `.ed-rede-add`; LinkedIn em `#edLinkedin` embaixo da profissão. `pref_publicas.redes` (lista dos tipos, regra nova) faz o
  visitante ler só as redes que existem (`lerLinks({redes})`; sem o campo lê as 9). Regras: tipo + valor num regex só;
  get de `amigos` exige as duas `relacoes`. Teste `t-perfil-organizado.mjs` (23).
- **Perfil e Social elegantes (14/11/2026, PR depois do #219, MUDA REGRA — não publicada; 23 partes, 1190 testes):** prints
  dele. Capa **3:1** igual no seu perfil e no de quem visita (`.pf2 .pf-capa` aspect-ratio, sem o escurecido embaixo no
  escuro), perfil sem cartão também no claro. **Rosinha: bolinha branca com a flor vermelha (ele disse que está perfeita,
  NÃO mudar)**; a fotinho do duo virou cartão de vidro ao lado (`.pf-duo-bolha`, "Duo · Akai Ito" + nome em `.nm small/b`).
  Negócios no perfil em cartões de 2 linhas (nome · tipo na cor da classe). **E-mail de contato** nas redes (`email`,
  `limparEmail`, mailto, padrão Seguidores; regra no regex de `contatos_perfil`). Publicações da grade: **segurar** =
  prévia grande (`abrirPreviaPub`, `.pp-previa` nas CAMADAS do voltar.js: Abrir, Salvar, Compartilhar, Copiar link);
  **tocar** = lista rolando (`abrirFeedPerfil`/`itemFeed` na folha `#folhaFeed`, abre na tocada, barra de estrelas e vista só
  quando aparece, ⋯ com Editar/Estatísticas/Comentários/Apagar ou Denunciar; `apagarPublicacao`/`denunciarPublicacao`
  servem a folha antiga também). Social refeito (topo de app voltar · "Meu social"/@ · "+", cabeçalho sem cartão, números em
  pílula, duo em vidro rosado, grupos com etiqueta; preto no escuro). Configurações e Notificações com topo de app
  (`.topo.topo-app`, `a[data-voltar]` volta pela história no rede.js) e subtítulo `.sub-pagina`; slogan da marca sem quebrar
  (`.marca small` nowrap). Brecha anotada em `_regras/REGRAS-PENDENTES.md`: a visibilidade do Social só vale no app.
  Testes `t-perfil-social.mjs` (19, precisa de `dados-perfil.mjs`), `t-perfil-organizado` e `t-perfil` atualizados.
- **Perfil e Social, 2ª versão (14/11/2026, mesmo PR #220, sem regra nova):** pedido dele. Negócios do perfil voltaram a
  ser **bolinhas** (54 px, anel fino na cor da classe, nome e tipo embaixo; NÃO usar pílula/cartão) e a fotinho do duo virou
  bolinha pequena (42 px, anel rosa fino, nome numa etiqueta escura discreta) acima e à direita da rosinha. **Página Social
  refeita do zero — "Constelação"** (social.html): céu escuro (também no tema claro) com a pessoa no centro e as conexões em
  órbita (`desenharCeu`: duo no alto, os outros espalhados pela ordem dos grupos, raios na cor do grupo, pendentes
  tracejados), nome + "N conexões" (abre a lista), filtros fixos com contagem (`desenharFiltros`, apagam o resto no céu),
  cartão **Akai Ito** com o fio vermelho animado e o coração (`desenharDuo`), grupos em **cartões-retrato** que deslizam
  (`desenharGrupos`, "Adicionar · N vagas" para o dono) e o painel de privacidade. Mapa antigo (`desenharMapa`, vagas) saiu.
  `t-perfil-social.mjs` (21). **3ª volta (pedido dele):** o FORMATO do painel e a capa voltaram ao de antes (no claro o perfil
  fica no cartão arredondado com margem; capa `clamp(140px, 36vw, 220px)`, sem o 3:1) — só a organização de dentro é nova.
  Lista de publicações: fotos/vídeos no `.post-midia` do Diário e texto com imagem em `.pfd-casada` (antes o cartão casado
  ficava com a foto encolhida e faixas pretas); `.post-midia:has(> .casada)` sem fundo preto na folha da publicação.
- **Painel igual em tudo, cidade no mapa, telefone e fio do duo (14/11/2026, PR depois do #221, sem regra nova):** prints dele.
  O cartão arredondado do perfil vale também no tema escuro (#101214 com borda fina, `--pf-fundo` igual) e no perfil de quem
  visita (`#ppCabecalho` com recuo de 10 px). A cidade embaixo do nome é link para a CIDADE no Google Maps (nunca o endereço).
  Telefone do Editar perfil no padrão `(48) 99999-9999` (`formatarTel` em usuarios-app.js; tira o +55 do cadastro antigo; avisa
  se faltar DDD). Para que serve (explicado a ele): privado, a equipe usa para falar com a pessoa (botão WhatsApp na ficha do
  painel), achar contas ligadas (mesmo telefone) e a senha forte recusa senha com o telefone. Fotinho do duo: logo acima e à
  colada na rosinha (logo ao lado e acima, nome em cima; o fio pontilhado foi tirado a pedido dele). Borda do painel no escuro
  continua a suave (a branco gelo foi desfeita). Prévia ao segurar a publicação sem faixas pretas (`.ppv-midia` na cor do cartão).
  **Social = sistema solar** (social.html `desenharCeu`/`girar`): a pessoa é o Sol (coroa dourada `.sol .coroa`), cada grupo
  numa órbita elíptica inclinada (Amor mais perto → Trabalho), pessoas girando por requestAnimationFrame (vale com animações
  desligadas), atrás do Sol ficam menores/apagadas (`--longe`, z-index), encostar o dedo segura o giro (1,5 s depois volta);
  filtros não grudam mais no topo e `#conteudo` com `minmax(0, 1fr)` (o cartão Akai Ito passava da tela).
  **2ª versão (mesmo PR #223):** Sol menor (62 px) com raios girando (`.sol .raios`), órbitas com a mesma inclinação (`INCL` 0,36,
  `TILT` −9°) desenhadas em 2 SVGs (metade de trás tracejada atrás do Sol `#orbitaSvg`, metade da frente com brilho
  `#orbitaFrente`), todos giram juntos e espaçados (`VEL`, ângulo inicial por posição na lista: nunca um em cima do outro),
  canvas `#ceuEstrelas` com estrelas piscando e estrela cadente (`prepararEstrelas`/`pintarEstrelas`), fundo de espaço com
  nebulosas. Cartões dos grupos pequenos (`.retrato` 100 px: foto redonda com anel da cor, 1º nome, papel em pílula;
  "Adicionar · N vagas" em 2 linhas). Prévia ao segurar: foto com cantos de 18 px e respiro dos lados.
  **#hashtags no rodapé (pedido dele):** pequenas (12 px), sem pílula, num tom discreto, no fim da publicação (`.post-tags`
  no Diário; no perfil `rodapeTags` em usuarios-app.js usa `partesDoTexto`: o texto com imagem e o texto da lista ficam sem as #).
  Opções da enquete na grade do perfil sumiam no tema claro (`.mm-op` com `color: var(--text)`).
- **Hashtags no rodapé, duo no lugar da rosinha e Social em coração (14/11/2026, PR depois do #224, sem regra nova):**
  pedido dele. `texto-pub.js`: `MAX_TAGS = 5` e `MAX_TAG_LEN = 24` (a hashtag mais longa é cortada; o formulário avisa) e
  `rodapeHashtags(tags, {classe})` = rodapé único (`.hf-tags n1..n5`: "#" num quadradinho + etiquetas pequenas com pontinho;
  até 3 numa linha, 4 = 2+2, 5 = 3+2, "…" se não couber) usado no Diário (`etiquetasTags`), no perfil (`rodapeTags`) e na
  prévia ao segurar (texto e legenda sem as # misturadas). `tagsDoTexto` (rede.js) usa `hashtagsDe`. Bolinha do duo abre
  EXATAMENTE no lugar da rosinha (a rosinha some por baixo), nome numa etiqueta pequena embaixo. **Social: o sistema solar
  saiu ("brega")** → painel romântico: a pessoa no centro de um coração pontilhado, conexões no contorno (duo na curvinha de
  cima, fio vermelho), fios finos na cor do grupo com uma gotinha de luz correndo, todos flutuando de leve (rAF), halo do
  centro batendo como coração, estrelas + coraçõezinhos subindo no fundo. Cartões dos grupos 4 por linha (`.retrato`
  `calc((100% - 24px)/4)`, máx. 140 px). Teste `t-perfil-social` (21).
- **Social em radar futurista + duo em gaveta (14/11/2026, PR depois do #225, MUDA 1 REGRA — não publicada; 23 partes, 1191
  testes):** pedido dele ("tira o romântico, algo futurista que impressione"; NÃO voltar ao coração/sistema solar). social.html:
  radar escuro (também no claro): núcleo com a foto e 3 anéis de HUD girando (`giro.hud`), varredura de radar `#radar`
  (conic-gradient, uma volta a cada 5 s) que dá "ping" (`animate`) em quem ela alcança, conexões em 3 órbitas (`ANEL`: amor
  por dentro, família/amizades no meio, colegas por fora; `VEL` giram em sentidos opostos; a de dentro fica a ≥58 px dos
  anéis da foto), linhas de dados com degradê e pacote de luz, régua em volta, grade em perspectiva `.ceu-chao`, poeira de
  dados no canvas, cantoneiras, relógio real `#hudHora` e leituras por grupo `#leituras`; Akai Ito como feixe de energia
  vermelho com a rosinha no meio; cartões dos grupos com canto cortado e fonte de máquina (`--mono`). Fundo sem a ponte
  (sem autorização). **Duo no perfil** `duo-modo.js` (sem deps): `duoCapa` gaveta (padrão, sem o campo) | gaveta-fixa |
  clicavel (bolinha que abre) | foto (bolinha só para ver) | rosa | ocultar; `lerModoDuo` → {estilo, clique},
  `montarModoDuo`, `salvarModoDuo` (público com reserva gaveta→clicavel, gaveta-fixa/rosa→foto se as regras recusarem;
  rede.js `RESERVA_DUO` não deixa a reserva apagar o valor da conta), `duoDaConta`. Gaveta (`desenharDuoCapa` em
  usuarios-app.js, `.pf-duo-gaveta` no fim do rede.css): sai da rosinha (`--dg-x`, clip-path) por cima dos números, com foto,
  nome + selo, @ · cidade, bio (1 linha) e "Ver perfil"; X, tocar fora ou Esc fecham. Escolha: Social → "Seu duo no perfil"
  (`#duoModos`, 4 cartões com prévia animada `previaDuo` + chave "Tocar abre o perfil do duo"; `social.html#duoModos`) e
  Configurações (`#cfgDuoCapa` gaveta/bolinha/rosa/ocultar + `#cfgDuoClique`). Teste `t-duo-gaveta.mjs` (23); `t-perfil`,
  `t-avisos` atualizados.
- **Hashtags num símbolo, gaveta do duo com fotos e Social gótico (14/11/2026, PR depois do #226, sem regra nova):** prints dele.
  `rodapeHashtags` (texto-pub.js v=3): as # ficam guardadas num botão só `.hf-tags-btn` ("#" + número); tocar abre `.hf-tags-pop`
  com as hashtags em pílulas (links `feed.html?tag=`), tocar de novo/fora fecha. Gaveta do duo (`desenharDuoCapa`): agora desce
  da altura da capa (`top: -88px`) e mostra até 4 fotos recentes do duo (`fotosDoDuo`: 12 últimas do `diario` por autorId +
  criadoEm, sem `publico`/guardadas/escondidas/agendadas, 1ª foto de cada; lidas só na 1ª abertura; `.dg-fotos q1..q4`; tocar
  abre a publicação se o toque estiver ligado). Cor da gaveta: ele aprovou, NÃO mudar. **Social: tema gótico/vampiro elegante**
  (o radar saiu; NÃO voltar a radar/coração/sistema solar): veludo vinho com treliça dourada, arco ogival dourado duplo, rosácea
  de catedral girando devagar atrás da pessoa, medalhão com moldura dupla e 8 joias, conexões em medalhões com gema da cor do
  grupo e faixa com o nome (Cinzel), correntinhas douradas com brasa, luz de vela tremulando (`#vela`), brasas subindo e pétalas
  de rosa caindo (canvas), arabescos nos cantos, data em algarismos romanos (`#hudData`), nome em dourado e @ em Cormorant
  itálico, divisor com a rosinha. Fontes Cinzel + Cormorant Garamond pelo Google Fonts (Georgia de reserva). **O cartão Akai
  Ito, os filtros e os cartões dos grupos ficaram como estavam (ele aprovou: "não mexa").** Teste `t-duo-gaveta.mjs` (27).
- **Social no modelo dele (16/11/2026, PR depois do #227, sem regra nova):** ele não gostou do gótico e mandou um HTML de
  referência ("usa algo assim"). social.html refeito (NÃO voltar a gótico/radar/coração/sistema solar): cartão do perfil
  `#hero` (foto 72 px arredondada, nome + selo, @ · cidade, bio, Configurar/Compartilhar ou Ver perfil, números Conexões ·
  Seguidores · Seguindo — contagens reais por `getCountFromServer` em `relacoes`), cartão do duo Akai Ito (INTACTO, ele
  aprovou), "Conexões em destaque" (fileira `#destaques`, duo primeiro, "Adicionar" no seu), filtros com contagem `#filtros` +
  ordenar `#ordem` (Recentes | Nome A–Z | Ativos agora, online = `ultimoAcesso` < 10 min) e cartões `#rede .pessoa` (foto, nome
  + selo, relação · cidade, bio ou "Conectados desde...", etiqueta do grupo, Ver perfil · Mensagem — `garantirConversa` +
  `chat-gaveta.js`, ⋯ no canto só no seu social). Títulos em Manrope (Google Fonts), cores do tema do site (claro e escuro).
  Saíram o mapa em órbita, as vagas por grupo e as fontes Cinzel/Cormorant. Testes `t-duo-gaveta.mjs` (31) e `t-perfil-social.mjs`.
- **Social organizado (16/11/2026, PR depois do #228, MUDA REGRAS — não publicadas; 23 partes, 1210 testes):** prints dele.
  "+" do topo e "Adicionar" abrem a gaveta **Adicionar ao seu social** na própria página (busca `pessoas.js`, tipos por grupo,
  duo bloqueado se já tem um; antes ia para `usuarios.html?acao=social`). **Configurar** abre a gaveta "Configurações do Social"
  (`abrirConfig`: quem abre os perfis, os 4 modelos do duo `#duoModos`/`#dmGrade` com cartões novos e rádio, quem pode mandar
  presentes `pref_publicas.presentes`, SOS e pets com links); `social.html#duoModos` abre a gaveta no duo. **Cartão do duo
  refeito** (sem "Conectados pelo fio vermelho" e sem letra de máquina): Akai Ito + Editar, retrato dos dois, fotos com o fio,
  frase de vocês (ou uma da lenda `FRASES`, fixa por duo), dados Conheceram · Juntos há · No social. **Memória de cada vínculo**
  (`abrirMemoria`, também no ⋯ de cada cartão): `vinculos.conheceram/frase/retrato/memoriaEm/memoriaPor` (regra nova: um dos
  dois, vínculo aceito) + `vinculos_retrato/{id}` {foto JPEG ≤240 mil, por, em}; sem as regras guarda data/frase em
  `usuarios.socialMemorias` (só o dono vê). Cartão com retrato ganha a foto em cima. **Pets** (`pets` visíveis, `donoId in` +
  `visivel == true`; os seus todos) em bolinha pequena ao lado de cada dono (hero, duo, destaques, cartões) → lista e RG do pet.
  **Cuidado e proteção** (só no seu): SOS (quantos do social são avisados), Pets, Presentes. Cartões: Mensagem + perfil + presente
  (ícones; "Mensagem" só ícone em cartão estreito, container query); pedido recebido com Recusar/Aceitar. Visitante: Ver perfil ·
  Presente · compartilhar. Gavetas `.folha.aberta` + `[data-fechar]` (voltar do celular fecha), z 5000. Desfazer vínculo apaga o
  retrato; conta.js e limpeza-conta apagam `vinculos_retrato`. Teste `t-social-completo.mjs` (28); `t-duo-gaveta` atualizado.
  Interpretado "o restrito deles" como **retrato** (foto dos dois) — confirmar com ele.
- **Salão (16/11/2026, PR depois do #229, MUDA REGRAS — não publicadas; 23 partes, 1238 testes):** ideia dele: o Social vira
  também a galeria onde a pessoa apresenta a vida. social.html com abas **Salão | Conexões** (`#abasSocial`, `irAba`,
  `?aba=conexoes`; números do topo Momentos · Conexões · Seguidores tocáveis). Salão (`desenharSalao`): barra do dono (Momento com
  foto · Lembrança · Destaque do Flash), **Destaques do Flash** (`#dqf`, saíram do perfil; tocar = `feed.html?destaque=ID` →
  `abrirDestaquePorId` em stories.js, fechar volta; segurar = `usuarios.html?acao=editarDestaque&id=` → `editarDestaquePorId`;
  "Novo"/Arquivo = `usuarios.html?acao=destaque|arquivo`), **Em exposição** (fixados com foto, até 8, cartões grandes), o duo
  (Akai Ito), **Galeria** (fotos em grade, 1ª grande, filtro por categoria, cadeado no que não é para todos, "Ver todas") e
  **Linha da vida** (lembranças + fotos com data, por ano). Visor em tela cheia `.mv.foto-grande` (desliza, Expor/Editar/Apagar
  do dono). Editor `abrirEditorMomento` (tipo, foto ≤170 mil letras, título, história, quando, onde, 12 categorias com ícone,
  quem vê, com quem do social ≤10, pôr em exposição). "+" do topo no Salão = `abrirCriar` (4 opções), nas Conexões = Adicionar.
  `salao-base.js` (sem deps: `CATEGORIAS`, `VER_MOMENTO`, `relacaoCom`, `lerMomentos` uma consulta por "ver" permitido,
  `contarMomentos`, `lerDestaquesFlash`, `reduzirFotoSalao`, `salaoNoPerfil` = cartão "Seu salão"/"Salão de X" com 4 miniaturas
  no lugar da fileira de destaques do perfil; "O que aparece" → "Salão"). `salao.css`. Regra `momentos/{id}` (`podeVerMomento`,
  `momentoOk`). "Ninguém" no Social esconde só as conexões (o Salão segue o "ver" de cada momento). Ícones novos no icones-hf.js
  (aviao, livro, maleta, casa, bola, vela, foto, linhaTempo). Conta apagada: conta.js e limpeza-conta apagam `momentos`. Também:
  faltava o estilo base `.btn` no social.html (o Salvar da memória do PR #229 aparecia como botão do navegador). Testes
  `t-salao.mjs` (27); `t-social-completo`, `t-perfil-social`, `t-flash-destaques` atualizados.
- **Cartão do duo, Salão enxuto, Social compacto e Nova conversa (16/11/2026, PR depois do #230, MUDA 1 REGRA — não publicada):**
  pedido dele (protótipo HTML + prints marcados). `duo-cartao.js` (sem rede.js): `abrirCartaoDuo({fb, eu, dono, vinculo, perfil,
  podeAbrir, retrato, abrirPerfil, abrirPost, fotosDoPost})` = gaveta de baixo `.dc-fundo` (voltar.js fecha): topo escuro com o
  retrato dos dois de fundo (se tiver), as duas fotos ligadas pelo fio (SEM a rosinha no meio, pedido dele), "Ana & Bruno", desde
  quando + dias/meses de fio, frase, quem é (nome, selo, @, cidade, bio), fotos (Salão primeiro, depois Diário; até 5), números
  Momentos · Conexões · Seguidores e Ver perfil · Mensagem · Presente. Abre pela rosinha do perfil (estilo "gaveta" agora se chama
  **Cartão**; a gaveta apertada por cima dos números saiu, `fotosDoDuo` apagada) e pelo Akai Ito do Social. **Social:** topo numa
  linha (foto, nome, @, Configurar/Compartilhar em ícones; sem bio), números numa faixa fina, abas NÃO grudam por cima das fotos,
  Akai Ito numa linha (`.akai.compacto`, `#akAbrir` abre o cartão; lembretes "Data"/"Retrato" em pílulas), conexões em lista
  compacta (`.pessoa` em linha: anel do grupo, bolinha verde, papel + "visto há"/online, mensagem, ⋯; ordem: pedidos, online,
  último acesso; o seletor de ordem SAIU, pedido dele), Cuidado e proteção em 3 atalhos baixos. **Salão:** a Linha da vida SAIU
  (pedido dele) e criar lembrança também (antiga ainda se edita); `LIMITES_SALAO` {fotos 24, exposicao 8} (salao-base.js,
  conferidos no aparelho; as regras não contam documentos), barra do dono com Fotos 24 e Exposição 8 + "Adicionar";
  `MODELOS_GALERIA` mosaico | grade | revista | polaroid | filme (`.galeria.mg-*`, botão "Modelo" `#galModelo` → `abrirModelos`),
  guardado em `usuarios.salaoModelo` + `pref_publicas.salaoModelo` (regra nova; sem ela só o dono vê o modelo). **Nova conversa**
  (mensagens-app.js): a fileira "Online agora" saiu; lista única com online primeiro (bolinha verde, "N online"), depois por último
  acesso com "visto há X" (`vistoHa`), sem repetir pessoa. Teste `t-duo-salao.mjs` (fotos JPEG de verdade via PIL);
  `t-salao`, `t-social-completo`, `t-perfil-social`, `t-duo-gaveta`, `t-perfil` atualizados.
- **Gavetinha do duo, Social sem cores, Configurações em lista, pet no Social, Help e presentes (17/11/2026, PR depois do
  #231, sem regra nova):** prints dele. **Rosinha (modo `gaveta`, agora chamado "Prévia")** abre `abrirPreviaDuo` (duo-cartao.js):
  gavetinha `.dp` ao lado da foto, por cima da capa e dos números (foto com anel rosa, nome + selo, @ · cidade, "N dias de
  fio", grade 2×2 Desde/Momentos/Conexões/Seguidores, Ver perfil + seta para o cartão completo `abrirCartaoDuo`). Fundo
  transparente `.dc-fundo.dp-fundo` que ENGOLE o toque de fora (bug dele: o 2º toque caía na cidade/Mensagens/foto), ignora
  350 ms depois de abrir, fecha ao rolar; a rosinha para `pointerdown/touchstart` (não vale como segurar a foto).
  **Configurações do Social** = lista de ajustes (`.cfg-grupo/.cfg-row` com o valor à direita): Privacidade, Duo (Rosinha no
  perfil → folha própria com os 4 modelos, `abrirModosDuo`), Presentes, Proteção (Rede de Help, Seus pets, Alertas);
  `escolherOpcao` abre as opções curtas por cima. **Social sem cores sobrando:** anéis, etiquetas, filtros e ícones neutros
  (rosa só no duo); "Cuidado" = cartão **Help** (Pedir ajuda vermelho + Rede; segurar 1,2 s = Help rápido) + Pets + Presentes.
  **Pets:** `pet-cadastro.js` (`abrirCadastroPet`, `.pc-*`): foto, nome, idade (campo `idade` já existia na regra), espécie,
  sexo/porte, raça com sugestões, cores com amostra, sinais, microchip, aparecer nas buscas → mesmo `pets/{id}`; Social →
  Pets = lista com RG + cadastrar/editar ali. **Help (antigo SOS; coleção continua `sos`):** `help-rede.js` (sem deps):
  `usuarios.help` {social [uids]|null, contatos [{nome,tel}] ≤5, whats, sms, ligar ""|190|192|193|c0, perto, equipe, rapido,
  tipoRapido, msg ≤200}, `abrirConfigHelp` (folha `.hp-fundo`, nas CAMADAS do voltar.js e deslizar-flash.js),
  `blocoAvisarFora` (1 toque por contato: wa.me / sms: com o mapa + tel:), `textoHelp`, `textoTudoBem`. alertas.js:
  `enviarHelp` (id gerado antes + confere se chegou: o SDK repete e dá ALREADY_EXISTS quando a conexão cai), `helpRapido`
  (`?sos=rapido`, 5 s para cancelar, lê o GPS na contagem), `?sos=rede`, depois de enviar o dono vê o bloco de contatos de
  fora; resolvido = "Avisar que está tudo bem". Textos SOS → Help (página, menu, Mensagens, Mural, Configurações, Ajuda).
  **Presentes:** `abrirPresentes` no Social (Datas para lembrar = aniversário de quando se conheceram e marcos de dias, Esperando
  você, Enviar para), presentes.js com Ocasião (`OCASIOES`, `?ocasiao=`) e `?aba=enviar`. Teste `t-help-pets.mjs` (28).
- **Marca do site com a ponte + rede social "Ponte" + "Meu diário" (16/11/2026, PR depois do #232, sem regra nova):**
  pedido dele. Site (marketplace): a `.marca` testou só o ícone da ponte e **VOLTOU** (17/11, pedido dele) ao original: HELP
  FLORIPA (Sora) + "TUDO EM UM SÓ LUGAR" entre filetes ciano, sem a ponte. **A rede social se chama Ponte** (decidido por ele, 16/11; antes "The Diare"/"O Diário"): topo do Diário (`#marcaTopo`) =
  "Ponte" em letra cursiva como o nome do Instagram (Grand Hotel, SIL OFL, `fonte-diare.woff2` + `fonte-diare-OFL.txt`, família
  "HF Cursiva", `.marca-diare`; @font-face também no rede.html para a cópia do topo); a aba do feed continua **Diário**; títulos:
  feed.html "Diário | Ponte", rede.html "Ponte", social.html "Meu diário | Ponte". **Social/Salão virou "Meu diário"** (pedido dele):
  título da página social.html, aba Salão → "Diário", textos "salão" → "diário", cartão do perfil "Meu diário"/"Diário de X", botão
  "Diário" no perfil de quem visita, menu/Configurações/rodapé/404. Nomes internos (social.html, `momentos`, `salao-base.js`, classes
  `pf-salao`) não mudaram. "Social" nos textos do Help/SOS ("pessoas do seu Social"), presentes e notificações ficou — perguntado a ele.
  Testes `t-marca-ponte` (16), `t-comunidade-rede`; `t-salao` e `t-perfil-social` falham igual no código de antes (ambiente).
- **Cabeçalho da publicação, marca Ponte com a ponte e filtros (17/11/2026, PR depois do #234, sem regra nova):** prints dele.
  Cabeçalho (`cartaoPost` em feed.js): linha 1 = nome (`.pc-nome`) + selo de verificado (`.pc-selo`, `perfis_publicos.verificado`)
  + "· 3 h" (`.pc-tempo`); linha 2 (`.pc-l2`) = "@nick" (`.pc-nick`) e, com local, "· alfinete Local" (o local encurta, o @ fica).
  `.sub-linha` saiu. Topo do Diário (`#marcaTopo`): `.mp-arte` = ponte do logo COM a água, preta no claro e branca no escuro, NUNCA azul (pedido dele; `logo-ponte-marca.webp` =
  estrutura + ondas engrossadas numa máscara só, na cor do texto) + "Ponte" em cursiva + fio fino embaixo (`::after`; cópia do topo
  no rede.html). Filtros: Textos, enquetes e perguntas numa classe só (`TIPOS_FEED` tudo/reels/textos "Textos e enquetes").
  Chamadas: duração em cronômetro "1:05" (`cronometro` em mensagens-app.js; "1 min 05 s" era cortado pelo botão de ligar).
  Rosinha do duo na bolinha da foto das publicações (`.pc-av .pc-rosa`, `temDuo` em feed.js: 1 consulta de `vinculos` aceitos por
  autor, 30 min em sessionStorage; não aparece com `duoCapa: "ocultar"`). Teste `t-cabecalho-post.mjs` (16). `t-auditoria-diario` para na linha 113 (# dentro do texto, foram para o rodapé no #226).
- **Chamada, ✓✓ entregue, áudio ouvido, fotos do chat e RG do pet (17/11/2026, PR depois do #235, MUDA REGRA — não publicada;
  23 partes, 1246 testes):** prints dele. Chamada (chamadas.js): câmera desligada na chamada de vídeo mostra a MINHA foto no
  quadradinho (`.hfl-eu`, "Câmera off"); minimizar chamada de vídeo = janelinha do vídeo (chamada-mini.js v=3 `.hfm.janela`
  112×150, arrasta e gruda no canto mais perto acima da barra/abaixo do topo, `canto` em `hf-lig-mini`; sem vídeo mostra a foto;
  voz continua pílula/bolha); nome curto no topo (`nomeCurto`). Volume baixo de quem atende (não reproduzido aqui): quem atende
  espera a campainha (AudioContext) fechar antes de pedir o microfone (`pararCampainha` devolve a promessa) e o `<audio>` vai com
  volume 1. **✓✓ entregue:** `conversas.entregueEm.{uid}` gravado pelo app de quem recebe ao ver a conversa com mensagem nova
  (`marcarEntregue`), e reserva pela presença (`perfis_publicos.ultimoAcesso` depois do envio); status Enviada ✓ / Entregue ✓✓
  cinza / Lida ✓✓ azul. **Áudio ouvido:** `conversas.ouvidos.{uid}` = últimos 50 ids (`marcarOuvido` no 1º play, `aoTocar` do
  criarPlayerAudio; não manda com confirmação de leitura desligada/restrito) + `hf-ouvidos-<uid>` no aparelho; `pintarOuvidos`:
  meu áudio ouvido = microfone azul (`.audio-ouvido`), recebido não ouvido = azul (`.audio-novo`). Regra: `entregueEm`/`ouvidos`
  no hasOnly + `soMinhaChave`, lista ≤50. Áudio: play na altura da onda e bolinha sem encostar (audio-ondas.js). Foto do chat:
  largura fixa, hora em pílula no canto da foto; o visor (`#visualizador`) está nas CAMADAS do voltar.js (voltar fecha só a foto).
  **RG do pet** (pet-cadastro.js v=2): cartão do RG no topo (foto com RECORTE quadrado pelo editor-imagem.js, "Ajustar foto"/"Tirar",
  nome, resumo e barra de completo), seções Identificação · Características (sexo/porte em cartões com ✓ azul, porte com kg, cores
  em grade "N de 4") · Para achar se ele sumir; página de trás travada (`html.pc-travado`). Social: gaveta aberta trava a rolagem
  da página de trás (`html:has(.folha-fundo...)`). Testes `t-chat-ouvido.mjs` (11), `t-ligacao5.mjs` (13), `t-pet-cadastro.mjs` (7).
  `t-help-pets`, `t-social-completo` e `t-mensagens-cache` já falhavam antes (dados/abas que mudaram).
- **Duo com fotos, Rede de Help e Help e alertas profissionais, presentes sem cores, porte por espécie, sair sem salvar e
  nome curto (17/11/2026, PR depois do #236, sem regra nova):** prints dele. Prévia do duo (rosinha): "Juntos há N dias" e os 4
  quadrados = fotos do duo (Diário/Salão; sem fotos = "Nenhuma foto ainda", como no Instagram); números numa linha com
  singular/plural. **Nada de lista do celular** (`data-nativo`) no Help: Rede de Help (`abrirConfigHelp` em help-rede.js v=2)
  refeita em cartões: situação da rede (anel N/4 + o que falta), Quem recebe (Social com Marcar todos + contatos de fora com
  parentesco `contatos[].rel` — `PARENTESCOS`), Como avisar (WhatsApp/SMS, "Depois de enviar, ligar para" em cartões
  `#hpLigar [data-v]`), Se ninguém responder (`#hpPerto`), Help rápido (`#hpTipoRapido`), **ficha de emergência**
  `usuarios.help.ficha {sangue, alergias, condicoes, remedios, incluir}` (`SANGUE`, `textoFicha`; vai no `textoHelp`),
  recado com contador, prévia em balão; fechar mexido pergunta. alertas.js: porte/sexo do pet em cartões (`#alPetPorte
  [data-v]`), porte por espécie (`PORTES_ESPECIE`/`nomePorte` em alertas-base.js: cão/gato em kg, ave/outros por exemplo;
  valores continuam P/M/G), dia + hora da ocorrência (`#alOcDia`/`#alOcHora` com o calendário/relógio do site), aviso ÚNICO
  `.al-liberando` quando a leitura é recusada (antes "Esta função ainda está sendo liberada" repetido), página sóbria (ícones na
  cor do texto, vermelho só no HELP), aba "Roubos". CNH do entregador sem `data-nativo`. **`abrirTela` (entregas-comum.js
  v=6) pergunta "Sair sem salvar?"** se a pessoa digitou algo (X, Esc, voltar do celular); `fechar()` de quem salvou não
  pergunta; `folha.marcarMexido()` para escolhas sem campo. Presentes: passos numerados `.pr-passo`, resumo `#prResumo`, "R$
  Outro", ícones numa cor só, X redondo em `.ent-quem .x` (era o quadrado branco do navegador). Nome: `nomeCurto` (rede.js e
  duo-cartao.js) = 1ª + última palavra nas publicações, comentários, listas, Vídeos e sugestões (nome inteiro no `title`);
  cadastro e Editar perfil exigem nome e sobrenome ("Nome completo"). Prévia do duo SEM números e SEM botões (pedido dele): tocar na foto ou no nome abre o perfil; tocar no "Juntos há" abre o cartão completo. Testes `t-help-presentes2.mjs` (15), `t-help-pets`
  (Rede de Help nova), `t-sos-pets` (cartões).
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
- **Dicionários do corretor compactos (19/11/2026, PR depois do #239, sem regra nova):** pedido dele ("converta, vê se vale
  a pena"). O site agora baixa `corretor/lexico2.txt` (palavras em ordem alfabética só com o que muda da anterior + faixa de
  uso q = 1,02) e `corretor/contexto2.json` (v4: 1 peso por pista em centésimos inteiros, pistas juntas por tipo; SEM perda).
  Os legíveis foram para `scripts/corretor/fonte/` (não publicados); `scripts/corretor/compactar.py` gera os compactos
  (rodar depois do gerar-lexico/gerar-contexto). `definirLexico`/`definirContexto` aceitam os dois formatos. Medido:
  1.180 → 709 KB comprimidos (−40%); abrir +36 ms (1× por sessão). Comparado com o antigo: 10 de 8.448 textos e 89 de
  48.519 palavras erradas (0,2%) com outra sugestão, todos quase empate. Testados: faixa 1,05 (−49%, 0,5% muda) e as mais
  usadas na ordem exata (pouco ganho).
- **Corretor v5: hashing + grupos novos (19/11/2026, PR depois do #240, sem regra nova):** pedido dele ("converter em
  sequência de números"). `gerar-contexto.py` (v5, padrão; `HF_HASH=0` = v3 antigo): cada pista vira FNV-1a 32 bits & máscara
  = posição numa tabela do grupo (potência de 2 ≥ 4× as pistas, `HF_FATOR`), treino já feito no espaço do hash (`Hasher`),
  pesos < 0,05 zerados, 1 byte com escala por grupo (`m[g] = {c, b, bits, off, s}`); fonte em base64 (`tabela`), `compactar.py`
  separa em `corretor/contexto3.json` + `corretor/pesos3.bin` (contexto2.json saiu). corretor.js: `definirContexto(dados,
  pesos)` (v5 lê Int8Array; também aceita base64), `fnv`, `carregarContexto` baixa os dois; sw.js guarda `.bin?v=`. Grupos
  novos (só entram os que o treino acerta): onde/aonde, conserto/concerto, senso/censo, sexta/cesta (vêm como sugestão);
  haja/aja, cumprimento/comprimento, assento/acento, cela/sela não passaram. `HF_AVALIAR=1` = treino 80%/calibração 10%/
  avaliação 10% com erros simulados (antigo: 5.549 corrigidos, 10 certos estragados; v5: 5.773 e 16, em ~15,9 mil certos).
  Pesos 201 → 115 KB comprimidos (−43%), abrir 20 → 3 ms; corretor real igual (1.728 × 1.733 textos consertados).
  Textos: baixar machado.zip do nltk_data e os .conllu das UD pelo raw.githubusercontent.com (Tatoeba/HuggingFace bloqueados
  daqui; ele mandou o `por_sentences.tsv.bz2`). **Tatoeba (mesmo PR #241):** `preparar-tatoeba.py` tira as frases com cara
  de Portugal (439 mil ficam) e entra como `tatoeba.txt:1:x` (peso 1; 10% fora do treino). A calibração usa teste + essas
  frases (com só o teste o "e/é" perdia a correção automática) e a sugestão exige 97% (era 95%). Resultado no corretor:
  textos consertados 1.690 → 1.810 (atuais), 1.658 → 1.711 (Machado), 2.295 → 2.617 (dia a dia), 0 textos certos
  estragados; 42 grupos (novos: tem/têm, de/dê, dúvida, séria, mágoa, fábrica, haja/aja; conserto/concerto quase não
  sugere mais). Nas páginas do site: 0 mudanças automáticas, sugestões erradas 6 → 23 em 1.408 frases (quase todas
  "X e" → "X é" em listas; piso da sugestão 0,8/0,9 testado e não compensou). Pesos 115 → 161 KB comprimidos.
  `contexto3.json`/`pesos3.bin` agora `?v=2`. t-corretor 135/135.
- **Regras senão/demais/sessão/mas + Tatoeba no main (19/11/2026, PR depois do #241, sem regra do Firestore):** o #241 foi
  mesclado ANTES do commit do Tatoeba (e531065), que veio neste PR (cherry-pick). corretor.js REGRAS (depois do "a onde"):
  "senão" + chover/der/for/puder... → "se não" (alta); ", se não (você) vai/perde/fica..." → "senão" (sugestão); "nada demais"
  → "nada de mais", "demais ou de menos", "os/as/dos... de mais" + verbo/fim → "demais", adjetivo/verbo + "de mais" no fim →
  "demais"; sessão (cinema, terapia, fotos...) × seção (frios, jornal, eleitoral...) × cessão (direitos, uso, crédito,
  imóvel) — "cessão" escrito nunca é trocado por sessão/seção ("cessão de livros" é certo); "pessoas/coisas/notícias... mas"
  no fim → "más", "boas ou mas" → "más", ", más eu/não..." e "Más" no começo → "mas". Conferido: 0 mudanças nas páginas do
  site; em 10 mil frases certas que têm essas palavras, 1 automática ("Nada demais", erro de verdade no texto) e 2 sugestões.
  t-corretor 153/153.
- **Prova independente do corretor + listas sem "e/é" (19/11/2026, PR depois do #242, sem regra nova):** pedido dele (itens 1 e 2
  da avaliação do corretor). `_testes/corretor-prova.mjs` + `_testes/corretor-prova/nilc-ugc.json` (corpus NILC de erros reais,
  CC0: 1.699 frases de avaliações de produtos, 4.083 erros marcados por linguistas; frases ÍMPARES = ajuste, PARES = prova — não
  olhar caso a caso). Nota = F0,5 (precisão pesa o dobro). `_testes/corretor-paginas.mjs` = falsos alarmes nas 960 frases das
  páginas do site. Achados e correções (corretor.js): palavra colada em número/código não é corrigida (mp4, 80cm, n8, v=abc),
  palavra sem vogal é sigla (hd, pc, lg), palavra de 2–3 letras só vira sugestão (al→ao, of→o, the→te eram automáticas),
  termos de eletrônicos/marcas em ESTRANGEIRAS, risadas "hahaa", "ou silencio uma conversa" (verbo antes do objeto não ganha
  acento), "para que eu possa" (subjuntivo não vira "posso"), `naoSugerir` (e/é em listas: "você e a pessoa", "o plano e o
  período", "X, Y e Z", "agora e edite"; "não publica" verbo; "mais corridas"). Resultado: prova 81,5 → 89,2 (precisão 82,7% →
  93,1%; palavras certas estragadas 1,7% → 0,4%; corrigidos sozinhos 76,4%); páginas do site 23 sugestões erradas → 0;
  frases certas atuais (UD) automáticas 1.265 → 1.046 e e→é sugeridas 78 → 58. Regras novas de "não e"/"isso e" testadas e
  tiradas (5 acertos a mais, 5 alarmes falsos a mais). t-corretor 153/153.
- **Corretor: regência, verbo antes do sujeito e vírgula (19/11/2026, mesmo PR #244, sem regra nova):** itens 3 e 4 dele. Tipo
  novo `regencia` (TIPOS_CORRECAO, grupo e ícone no corretor-tela.js). REGRAS: "assistir o filme/a novela/os jogos" → ao/à/aos
  (só com o que se VÊ: lista fechada; "assistiu o paciente" fica; "a" + plural já é preposição), "obedecer as regras" → às
  (sugestão), "prefiro mais X" → "prefiro X" (sugestão; "mais tarde/cedo" ficam), "namorar com" → "namorar" (sugestão; "meu
  namoro com" fica). Sujeito depois do verbo: "existe/falta/sobra/acontece + os/as/muitos/dois... + plural" → plural (alta);
  "chegou/começou/terminou/acabou/saiu/apareceu/surgiu" → sugestão; só no começo da frase ou depois de que/quando/ainda/já/não...
  (com sujeito antes não mexe); vezes/horas/dias/anos só contam com faltar/sobrar ("aparece duas vezes" fica). "devem/podem/vão
  haver" → singular. Vírgula: conectivo no começo (Porém, Contudo, No entanto, Além disso, Ou seja, Por exemplo, Por outro lado,
  Sendo assim, Dessa forma...; Aliás/De fato/Na verdade/Infelizmente/Felizmente/Resumindo só sugestão; "Isto é" e "Em seguida"
  NÃO: "Isto é feito"), ", pois" (não "pois é/pois não", nem depois de e/ou/mas/que) e "Sim, eu vou" / "Não, eu..." (sugestão).
  `vocativo "Obrigado, Ana"` e ", mas" já existiam. Conferido em 37,5 mil frases certas (UD, baixadas para o scratchpad):
  66 automáticas + 21 sugestões, quase todas vírgulas que faltavam de verdade ("Porém o uso..."). Prova NILC 89,1 (só ortografia:
  os 2 "estragos" novos são "assistir aos jogos"/"à tv", corretos). Páginas do site: 0. t-corretor 177/177; t-corretor-tela ok.
- **Corretor profissional (19/11/2026, mesmo PR #244, sem regra nova):** pedido dele ("mais profissional e completo").
  `_testes/corretor-banco.mjs` (190 erros em 11 categorias + 41 certas) e `_testes/corretor-banco-prova.mjs` (65 erros + 15 certas
  escritos ANTES das regras, nunca usados para ajustar). Antes → depois (com sugestões): banco 44,7% → 98,4%; prova do banco 38,5% →
  98,5%, 0 frases certas mexidas. Regras novas (bloco "regras profissionais" nas REGRAS): por que/porque/por quê (pergunta direta,
  fim, indireta), crase que não existe (à pé/prazo/ela/você/partir, à + verbo) e que falta (à disposição, à vista no pagamento,
  à noite/tarde depois de verbo, à procura, à espera, à mão, à milanesa, à uma hora), nada a ver/tem a ver, a meu ver, haja vista,
  sob medida/ponto de vista, iminente, infringir, vultoso, despercebido, em vez de (sugestão), acerca de, há cerca de (sugestão),
  preferir X a Y (sugestão), senão, menor de idade, mal-humorado, consertar (o carro), futuro do subjuntivo com pronome (se eu vir,
  se eles tiverem, quando nós pudermos), eu dei/eu caibo, tinha chegado/trazido, gerundismo (sugestão), vendem-se casas, meio
  cansada, é proibida a entrada (sugestão), elas mesmas, conosco, para eu + verbo, hífen (ex-, pós-/pré-/pró-, vice-, recém-,
  sem-terra, boas-vindas, mal-entendido; prefixo + hífen que o acordo juntou só com a lista `PREF`: autoestima, antirrugas,
  minissérie, coautor, infraestrutura; não junta pronome "vende-se" nem "Mega-Sena"/"nova-iorquino"), repetição de ideia (tipo novo
  `estilo`, sugestão: subir pra cima, repetir de novo, há anos atrás, elo de ligação, ganhe grátis...), "e etc"/"etc...", "10:00h"
  → "10h" (em `unidades`: números são protegidos nas REGRAS), "....", dia/mês com minúscula no meio da frase ("Sete de Setembro"
  fica). ORTOGRAFIA: fazerei/trazerei/dizerei, fazido, ponhei, trusse, manteu/deteu/interviu, requiz, microondas, dia-a-dia,
  fim-de-semana, mão-de-obra. Bugs: "Quando eu puder, vou" ganhava "?" (`subordinada`), "Nos vemos" virava "Nós vemos"
  (`naoSugerir`), "fazerei" virava "fazerem", "requiz" virava "cheques". Atenção nas REGRAS: regra com texto fixo e lookahead
  POSITIVO não funciona (a troca reaplica a regex só no trecho casado) → use função; e P() termina com `(?![L])`, então padrão
  que acaba em espaço precisa de `new RegExp` sem o P. Maiúscula não passa pelo `comoOriginal`. Conferido: páginas do site 0;
  NILC 88,9 (os "estragos" novos são acertos: pós-venda, micro-ondas, pra eu descrever); UD +44 automáticas, quase todas ortografia
  antiga (fim-de-semana, auto-estrada, co-autor) e passiva ("fez-se modificações"). t-corretor 177/177, t-corretor-tela ok.
- **Corretor: verbo na forma errada (19/11/2026, PRs #246 e seguinte, sem regra nova):** frase do dono ("não conseguir toma café,
  depois sair correndo... mais esqueci... tive que volta"). REGRAS novas: depois de tive que/vou/quero/posso/preciso/consegui/
  comecei a... o verbo vai com R ("volta" → "voltar"; substantivo fica depois de verbo transitivo: "conseguiu tutela"; pronome
  colado "espalhá-la" fica); "pra/para + verbo" (só verbo de verdade: "para casa" fica); infinitivo -ir no lugar do passado
  ("eu não conseguir" → "consegui", "depois sair" → "saí", acento quando a raiz acaba em vogal, menos gu/qu) só quando a frase
  conta o que aconteceu (tem "eu" ou outro verbo -ei/-i), não depois de de/pra/vou/quero..., não com se/quando/caso (futuro do
  subjuntivo) nem coordenado a infinitivo/gerúndio ("reagir e impedir"); "mais" + verbo no passado/estava/não → "mas" (não em
  "cada vez mais", "nada mais", "mais nada/ninguém" sem verbo no passado depois, "mais X do que"). Também (#246): "à noite"
  depois de verbo de ação, "prefiro mais ... do que" numa sugestão só, "se eu vir" sozinho. Banco: categoria "Verbo na forma
  errada" (11); prova do banco +8 casos e +8 certas escritos antes das regras (98,6%). UD (38 mil frases certas): só 2 mudanças
  novas, ambas erros reais ("pode causa", "podemos encontra"). t-corretor 191/191.
- **Rede neural do corretor testada e NÃO adotada (19/11/2026, PR depois do #242, site não muda):** pedido dele ("entender a
  frase toda"). `scripts/corretor/treinar-neural.py` (PyTorch, `pip install torch`, só CPU): GRU bidirecional sobre até 20
  palavras de cada lado, palavras por hashing FNV (V=2^14, 24 números por palavra, 48 de memória; 425 mil parâmetros ≈ 400 KB a
  mais para baixar), a palavra em dúvida vira marcador do grupo; mesma divisão do `HF_AVALIAR`. Resultado (frases nunca vistas,
  60 mil/200 mil exemplos por grupo, 3/5 passadas, ~13 min): sozinha corrige MENOS que o modelo atual (5.223 × 6.475; dia a dia
  19.071 × 22.987); média das duas +4% de correções (6.730; 23.922) mas estraga o dobro de palavras certas (15 × 6; 19 × 13).
  Não compensa o download nem o risco. Caminhos se ele quiser de novo: rede "por cima" do modelo atual (empilhada), muito mais
  texto, ou revisão por IA no servidor (Claude API numa Cloud Function, precisa do Blaze).
- **REGRAS PUBLICADAS por ele em 25/11/2026 às 01:55** pelo Cloud Shell (`deploy --only firestore:rules`, "Deploy complete!"):
  a versão de `_regras/firestore-publicar.rules` (11 partes, 133.633 de texto, "CABE" no medidor), com tudo desde 26/10 MENOS
  corridas/entregas, roubos/veículos e desaparecidos (guardados em `_regras/proxima-atualizacao.rules`, site em "Em breve").
  Aviso do deploy "Unused function: d3" = `pontoAproxOk`, que só as regras guardadas usavam (inofensivo; sai quando
  elas voltarem ou na próxima limpeza). Faltava ele: "Recalcular estrelas" e "Guardar o que já está escondido" no painel.
  Ele está pensando em SEPARAR a rede social (Ponte) da plataforma: opções explicadas (1 só o banco, 2 marca/entrada própria
  com a mesma conta — recomendada, Mensagens fica na plataforma —, 3 tudo separado).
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
- **Funções da Etapa A publicadas (25/11/2026, por ele, Cloud Shell):** `montarRankingDiario`, `conferirMensagem` e
  `apagarConta` no ar (junto com a `migrarFotos`; 4 funções). Na 1ª vez o Eventarc deu "Permission denied" na
  `conferirMensagem` (normal): esperar uns minutos e rodar o deploy de novo. A pasta `~/hf` do Cloud Shell divergiu do GitHub
  (o `git pull` falhou): usar `git fetch origin && git reset --hard origin/main` (é só pasta de deploy). PR seguinte ao #261:
  `FUNCOES_LIGADAS = true` (o "Responde rápido" só com `perfis_publicos.respostaServ`; some para todos até o servidor contar 3
  respostas de cada negócio). `t-perfil-negocio` grava `respostaServ`. Próximo combinado: corridas/entregas, roubos/veículos e
  desaparecidos pelo servidor (Cloud Functions) para caberem nas regras sem separar a Ponte (ele ainda não confirmou se isso
  substitui o "lançar só a Help agora").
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
- **Social "Ninguém" nas regras (09/12/2026, PR depois do #269, MUDA REGRAS — não publicadas; 12 partes, 1340 testes):**
  `vinculos.publico` (bool): quem é de fora só lê vínculo aceito com `publico == true` (get e lista; as buscas de terceiros
  filtram `where("publico", "==", true)`: social.html, usuarios-app.js `buscarVinculos`, duo-cartao.js, feed.js `temDuo` —
  no próprio uid sem o filtro). Regra `publicoOk`: true só se nenhum dos dois tem `perfis_publicos.socialVisibilidade ==
  'ocultar'`; no duo, quem oculta o social mas deixa a rosinha (`duoCapa != 'ocultar'`) continua mostrando o duo. Update só
  de `publico` por um dos dois; aceitar pode levar `publico`. `vinculos_retrato` segue o mesmo. `social-vis.js`:
  `sincronizarSocial(db, uid, meuPerfil)` (lê os aceitos + perfis em lote e acerta; para no permission-denied),
  `acertarVinculo` (depois de aceitar, 4 lugares), `sincronizarNaSessao` (rede.js, 1× por sessão); chamado também ao mudar a
  privacidade (configuracoes.js, social.html) e a rosinha (`salvarModoDuo`). Vínculos antigos sem o campo ficam escondidos
  de quem é de fora até um dos dois abrir o site. "Seguidores"/"Amigos" continuam só no app. Teste `t-social-regra.mjs` (8).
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
- **Suporte pelo servidor (09/12/2026, mesmo PR #269, MUDA REGRAS — não publicadas; 10 partes, 1240 testes; texto
  117.739 → 115.140):** função `suporte` (functions/suporte.js; `suporte-fila.js` copiado no predeploy/emulador.sh):
  `abrir` {assunto ≥3, categoria, texto ≥10 (SOS ≥1), anexos ≤3} numa transação conta os em andamento direto na coleção
  (sem fechado/SOS/abertoPor; máx. 3) e os do dia (`servidor_limites.sup`, máx. 5), prioridade por `prioridadeDe` (plano
  pelo `nivelPlano`), e-mail do token, nome da conta, mensagens `inicio` + `inicio_1..3`; `mensagem` {id, texto, anexo}
  (encerrado reabre e conta no limite); `status` {id, aberto|fechado}. Anexo: JPEG/PDF em data: ou Storage só da pasta
  `suporte/<uid>/`. Não exige e-mail confirmado nem conta sem sanção (quem foi suspenso precisa contestar). Site:
  suporte.js (`acaoSuporte`; `arrumarAbertos`/`suporte_abertos` saíram, o limite na tela conta a lista local) e alertas.js
  (`chamadoSos` pela função). Regras: `suporte_abertos`, `prioridadeOk`, `abertosOk` e o create/update da pessoa saíram;
  mensagens do suporte só a equipe grava. Testes `t-suporte-servidor.mjs` (32), `t-suporte-limite` refeito; t-suporte2,
  t-suporte-anexo, t-suporte-nacional e t-sos-etapas ok (`t-sos-pets` "quem está ajudando" é instável, falha também no
  main às vezes; `t-help-pets` para na rosinha, antigo).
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
- **Verificação do perfil pelo servidor (09/12/2026, item 7, mesmo PR #269, MUDA REGRAS — não publicadas; 9 partes, 1192
  testes; texto 109.308 → 107.100):** função `verificacao` (functions/verificacao.js; usa `equipe/registrar/avisar/devolver/
  idade/MARCA_SEM_VERIF` exportados do moderacao.js): pessoa `pedir` {categoria, nomeLegal ≥5, conhecidoComo, documentoTipo,
  documento JPEG ≤700 mil (começa com "/9j/"), selfie JPEG ≤450 mil, links ≤3 só de sites (sem esquemas estranhos; põe
  https), motivo} (e-mail confirmado, sem suspensão, ≥18 anos se tem data, conta ≥7 dias se tem criadoEm, já verificado não
  pede, pendente/em análise não pede de novo, recusada só 30 dias depois de `analisadaEm`, 5 por dia em
  `servidor_limites.verif`; grava o pedido inteiro de novo e marca `usuarios.solicitacaoVerificacao`) e `cancelar` (apaga as
  fotos); moderação `analisar` {uid} (pendente → em_analise) e `decidir` {uid, aprovar, motivo, idade?} (ninguém decide o
  próprio pedido, só dono; menor de 18 não aprova; fotos saem na mesma transação; selo na conta e no perfil público,
  registro "verificar"/"tirar_selo", aviso; aprovar devolve os guardados `sem_verif` e os escondidos só com a marca de
  2999-11-30; pedido antigo `usuarios.verificacaoPedido` sem documento só dono aprova). Site: verificacao.js e admin-secoes.js
  (`decidir` pela função; `voltarNegociosVerificados` saiu); "Tirar o selo" e "Dar selo direto" continuam na `moderacao`.
  Regra de `verificacoes`: só leitura. Testes `t-verif-servidor.mjs` (38), `t-verif` (34) e `t-moderacao-servidor` ok.
- **Perfil público pelo servidor (09/12/2026, item 8, mesmo PR #269, MUDA REGRAS — não publicadas; 9 partes, 1196
  testes; texto 107.100 → 103.714):** função `perfil` (functions/perfil.js): `salvar` {nome?, bio?, cidade?, uf?, cidadeIbge?,
  fotoPerfil?, fotoCapa?, nickname?, socialVisibilidade?, duoCapa?, atendimento?} (só o que vem muda; cria o perfil se não
  existe — nome ≥2 e @ obrigatórios —; @ `^[a-z0-9._]{3,20}$` reservado e o antigo liberado na mesma transação, ocupado =
  `already-exists`; `busca` calculada no servidor (igual ao `palavrasBusca`); bio com até 2 quebras de linha, ≤400; UF +
  código do IBGE do mesmo estado; foto nova só data:image ≤900 mil, a própria pasta do Storage (`fotosPerfil|fotosCapa%2F<uid>`)
  ou lh3 — foto que não mudou não é conferida; atendimento validado, `volta` em ms vira data, `resposta` antigo fica e o do
  site é ignorado) e `desativar` {ate ms|null} (suspenso/banido não mexe; `ultimoAcesso: null`). Site: `salvarPerfil` em
  funcoes.js (v=2; erro do servidor tem `.servidor` e o `erroAmigavel` mostra o texto) no cadastro (cria a conta, grava
  `usuarios` e chama a função; falhou = apaga a conta e o login), Editar perfil e fotos (usuarios-app.js), sincronizar do
  rede.js (só os campos diferentes da conta; busca velha = manda o nome), Configurações (privacidade, endereço), Social,
  duo (`salvarModoDuo` sem a reserva), cidade (local-conta.js), conta.js (desativar), Mensagens (foto e atendimento;
  `registrarTempoResposta` vazio) e foto do chat da equipe. Regras: perfis_publicos create false, update do dono só
  `ultimoAcesso` (agora ou null), delete com o @ liberado; moderação não grava mais (selo/suspensão pelo servidor);
  nicknames create/update false (get livre, delete do dono). Testes `t-perfil-servidor.mjs` (41), `t-perfil-tela.mjs`
  (13: cadastro pela página, @ ocupado desfaz o login, troca do @/nome/bio/cidade/foto); t-forms (cadastro com senha
  antiga, desatualizado), t-atend, t-duo-gaveta, t-perfil-organizado, t-social-regra (seed + dados-perfil antes), t-avisos ok.
  `vitrine.js?tipo=X&v=79` à mão.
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
  **App do Android (mesmo PR #279, pedido dele: "vou colocar na Play"):** `app-android/` (Capacitor 9.2, fora do Jekyll):
  WebView que abre `https://helpfloripa.com.br/index.html?origem=app` (`capacitor.config.json`, id `br.com.helpfloripa.app`),
  `MainActivity.java` com a ponte `HFNativo.telaSegura(bool)` = FLAG_SECURE (print e gravação saem pretos), permissões de
  câmera/microfone/localização, ícones e tela de abertura com a ponte em neon. protecao.js: cada bloco `.hf-prot` é observado
  (IntersectionObserver); conteúdo protegido À VISTA = pede o bloqueio à janela de cima (`top.__hfTelaSegura`, junta os
  quadros da rede.html; quadro escondido `hf:gaveta` não conta), sai da tela = desliga em 350 ms; também aceita o plugin
  `Capacitor.Plugins.PrivacyScreen`; `ehAppNativo()`. NÃO usar PWABuilder/TWA (não bloqueia print). Não compilado aqui
  (dl.google.com bloqueado): ele compila no Android Studio (`_regras/APP-ANDROID-LEIA-ME.md`). Push no app = etapa à parte
  (`@capacitor/push-notifications` + google-services.json). Teste `t-protecao-app.mjs` (12, ponte de mentira).
  **Notificações no app (mesmo PR #279):** push.js: dentro do app (`top.Capacitor.isNativePlatform()` + plugin
  `PushNotifications`) não precisa da `PUSH_VAPID`: pede a permissão do Android, cria os canais mensagens/chamadas/geral,
  token com `tipo: "android"` (`ehApp`, `tokenDoApp`, `ligarToqueApp` = tocar abre a página, só `algo.html?...` do site;
  ligado pelo firebase.js em toda página do app). functions/push.js: `separarTokens` + `corpoAndroid` (notification +
  android.channelId/priority/ttl, ícone `ic_stat_hf`); avisarPush manda os 2 envios separados (emulador grava `alvo`).
  App: `@capacitor/push-notifications` 9.0.2, POST_NOTIFICATIONS, meta-data do ícone/cor/canal. Falta ele:
  `google-services.json` (Adicionar app Android no Firebase) e deploy das funções push (`_regras/APP-ANDROID-LEIA-ME.md`).
  Teste `t-push-app.mjs` (15; zera `push_estado` da Ana, senão o limite de 5 min de seguidor falha o `t-push`).
  **Ícone novo (14/12, pedido dele: "tira as bordas"):** sem a moldura azul de dentro: fundo preto, brilho ciano suave e a
  ponte maior (any 84%, maskable 70%), em icone-*, apple-touch, android-chrome-*, favicon-* e no app; links com `?v=2`
  nas 45 páginas e no manifest (o app instalado troca o ícone sozinho em alguns dias).
  **Revisão (mesmo PR):** quadro da rede carregando ESCONDIDO ligava o bloqueio (`estaAMostra()` agora lê
  `__hfGavetaAberta` e a visibilidade dos iframes na hora, confere de 1,5 em 1,5 s enquanto ligado); Explorar (`tilePost`)
  e Meu diário (social.html: galeria, exposição e visor; `proteger` importado no 2º módulo da página) ganharam a proteção;
  fechar a conversa desliga; o toque na notificação só é ouvido na janela de cima (rede-app.js na rede); o bloqueio no app
  vai pelo plugin `TelaSegura` (`TelaSeguraPlugin.java`, `registerPlugin` antes do super.onCreate: o
  `addJavascriptInterface` só vale na próxima página). `t-salao` "aba Conexões" já falhava antes.
  **2ª revisão (depois do #279 mesclado):** o estado do bloqueio fica num objeto simples na janela de cima (`__hfTela
  {pedidos, ligado}`) e quem fala com o Android é o código da janela que pede (antes o "juntador" morava no código de
  quem pediu primeiro); firebase.js/rede-app.js desligam um bloqueio que ficou da página anterior; a marca d'água só
  decide a posição com o elemento já na página (`ajustarPosicao`); fechar a foto no chat tira a proteção dela; trocar
  rápido de perfil não deixa a proteção de um no outro (`h._protUid`); `TelaSegura.pushPronto` (app sem
  google-services.json fecharia ao pedir notificação: o site avisa "Atualize o app").
  **PUBLICADO por ele em 14/12/2026 ~13:49:** PRs #279 e #280 mesclados, `functions:perfil` e as 11 funções de
  notificação (conferirMensagem + push*) no ar ("Deploy complete!"). No Cloud Shell o deploy deu "User code failed to
  load ... Timeout after 10000": resolvido com `npm install` em functions/ e `FUNCTIONS_DISCOVERY_TIMEOUT=120` na frente
  do deploy (usar sempre). Falta ele: registrar o app Android no Firebase (google-services.json) e compilar.
- **App do Android "todo bugado" (14/12/2026, prints dele; PR depois do #281, sem regra nova):** causas achadas: (1) a
  página ficava POR BAIXO das barras do Android (edge-to-edge; o SystemBars do Capacitor passa os recuos ao WebView e o
  `env(safe-area-inset-*)` às vezes vinha 0: topo do Início embaixo do relógio) e os ícones da barra de status seguiam o
  tema do CELULAR (brancos no site claro = invisíveis); (2) o Capacitor NÃO trata o voltar sem o plugin App: o 1º voltar
  FECHAVA o app; (3) quadro laranja de foco (`-webkit-focus-ring-color` do Android) no item tocado; (4) WebView não baixa
  arquivos nem tem `navigator.share`; (5) letra crescia com o "Tamanho da fonte" do Android. Feito: `MainActivity`
  `recuarDasBarras` (decor recuado pelas barras e pelo teclado, recuos zerados para a página, SystemBars desligado no
  capacitor.config.json `plugins.SystemBars.disabled`), `ligarVoltar` (canGoBack → goBack, senão `moveTaskToBack`; a
  pergunta "Sair do Help Floripa?" do confirmar.js não arma no app), `ajustarWebView` (textZoom até 110%, sem overscroll);
  `BarrasPlugin` (`Barras.cor({cima, baixo, claroCima, claroBaixo})`, fundo de duas cores atrás das barras) + `app-barras.js`
  (só janela de cima; cor do `meta theme-color`, embaixo o fundo da página sem barra da rede; app antigo: `SystemBars.setStyle`);
  `HFAppPlugin` (`baixar` → Downloads/Galeria pasta "Help Floripa" pelo MediaStore, Android 8–9 abre "Salvar em";
  `compartilhar` com arquivos pelo FileProvider) + `app-nativo.js` (em todas as janelas: guarda os blobs do
  `URL.createObjectURL`, intercepta `a[download]` e `a.click()`, `navigator.share/canShare`); CSS sem contorno de foco no
  toque (sem-menu-imagem.js, que importa os dois). sw.js: `.js/.css` do site SEM `?v` (firebase.js) com `cache: "no-cache"`.
  "Configurações não abre": no navegador abre normal (era o voltar fechando o app). Teste `t-app-barras.mjs` (12).
  O APK é compilado pelo GitHub Actions em cada push em `claude/**` que mexe em app-android/ (confere o Java).
  **Mesmo PR #282, auditoria completa (pedido dele):** app: vídeo em tela cheia (`ligarTelaCheia`; o Capacitor cancelava),
  renderizador morto = `recreate()` (antes fechava o app), sem internet = tela própria (`semInternet`, assets/public/index.html),
  `allowBackup=false` (+ `res/xml/sem_backup.xml`), toque da ligação sem gesto (`setMediaPlaybackRequiresUserGesture(false)`).
  Perfil: "Publicar agora" da publicação agendada na lista nova (`publicarAgoraPost` em usuarios-app.js; só existia na folha
  antiga). Diário: toque duplo no texto de enquete/caixa sem foto dá as 5 estrelas (antes só no texto puro). **Ordem das
  vitrines (decidido por ele, 14/12): no máximo 1 pagante nos 4 cartões depois de cada espaço pago** (`ordenarJusto` em
  relevancia.js e `revezar` do inicio.js; sem perfis sem plano suficientes os pagantes completam); textos em Como ordenamos,
  Termos e gaveta dos planos. Toques maiores: "Voltar ao início" das páginas de acesso, `.link-btn`, números do Meu diário.
  Varredura `_testes/t-varredura.mjs` (40 páginas × celular claro/escuro e computador: erros de JS, links, imagens, largura,
  toques < 24 px): 0 erros de JS e 0 páginas vazando; mapas do OSM aparecem quebrados só aqui (rede bloqueada). ~110 testes
  rodados; os que falhavam eram desatualizados (atualizados: t-mensagens-cache, t-flash3, t-caixa, t-enquete2, t-flash-neg,
  t-flash-cfg, t-republicar, t-diario-compacto, t-duo-salao, t-perfil, t-pausado, t-relevancia, t-menu-nacional). Rodar os
  testes UM POR VEZ (seed no meio atrapalha os outros); t-reclamacoes-nacional precisa de `carga-seed.mjs`, os de perfil de
  `dados-perfil.mjs`, t-comunidade-inicio de `saida/fotos-previa.json` (fotos lisas servem).
- **Vídeo no celular, câmera do app, topo/Flash cortados, menu e OFFLINE (15/12/2026, PR depois do #282, sem regra nova):**
  prints dele. **Vídeo** (`video-arquivo.js`, sem deps: `ehVideo`, `tipoVideo` pelo nome quando o celular manda sem tipo,
  `naMemoria` = cópia na hora da escolha (no Android a permissão de ler acaba antes de publicar), `duracaoVideo` com limite
  de 6 s, `subirVideo` = `uploadBytesResumable` com "Enviando N%", `erroVideo` com códigos V1–V5) no Flash, Diário (antes ficava
  calado se não lesse a duração) e Mensagens. Flash: vídeos começam COM som (`somVideo` padrão ligado; sem permissão do
  navegador toca mudo), prévia do criador com som e pausada ao fechar. **Câmera direto no app:** o `permissions.query` do
  WebView diz "prompt" mesmo liberado → no app (Capacitor) ou com `hf-cam-ok` abre direto (`abrirCamera(true)`: falhou =
  fica a escolha, sem abrir nada sozinho). Barra do criador encolhe (`.flash-linha` no fim do rede.css). Topo do Início: botões
  não encolhem, a marca sim (fim do categoria.css). App: `setTextZoom(100)` (com 110% cortava). **Menu lateral** reorganizado:
  Explorar (6 vitrines), Rede social (Diário, Explorar, Comunidade, Mensagens, Meu diário), Segurança e mobilidade (Help, Pessoas
  desaparecidas, Roubos e consulta, Meus veículos, Entregas e corridas), Minha conta, Para quem anuncia, Ajuda, Help Floripa.
  **Offline como o Instagram:** sw.js `hf-app-4`: páginas = rede até 2,5 s senão a cópia (`hf-pag-1`, 80 páginas, sem internet
  na hora), firebase.js e outros .js sem ?v com cópia, versões antigas: fica a ANTERIOR (página guardada ainda a pede), fotos
  do Storage cache-first em `hf-fotos-1` (600, busca CORS), offline.html com o logo (antes quebrava), mensagem
  `hf-guardar-paginas` guarda as principais (`sem-internet.js`: pílula "Sem internet · mostrando o que já foi baixado",
  `hf:online`, `textoOffline`). firebase.js: `disableNetwork` com o aparelho offline (o Firebase esperava ~10 s antes de usar a
  cópia) e `enableNetwork` ao voltar; **os quadros da rede voltaram ao cache do aparelho** (medido com fotos no Storage: Diário
  0,35 s igual, nenhum "primary lease"; offline Diário e Perfil abrem). `docsPorIds` não anota "não existe" com resposta da
  cópia; contagem de seguidores guardada no aparelho. Testes: `nav.mjs` liga `--disable-features=LocalNetworkAccessChecks`
  (página vinda do service worker bloqueava o emulador em 127.0.0.1), `t-sw-rapido.mjs` (offline), `_testes/_medir-rede2.mjs`.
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
- **Envio em segundo plano, capa dos vídeos e vários flashes (16/12/2026, PR depois do #285, sem regra nova):** prints dele.
  `envio-fundo.js` (sem deps, `enviarEmSegundoPlano(trabalho, {titulo, miniatura, numero, sucesso, aoTerminar})`): Publicar
  com foto/vídeo no Diário e Compartilhar no Flash FECHAM na hora e a barrinha `.hf-envio` (fixa no alto, z 3990) mostra o %;
  erro = "Tentar de novo" (continua de onde parou: `feito` no Diário, `t.feito/_url/_link` no Flash) e "Descartar";
  `beforeunload` pergunta. rede.js: `publicarDiario(ctx, feito, andar)` (o corpo do antigo Publicar; texto puro continua na
  hora), mesmo doc no tentar de novo (`feito.id`); `minhasRecentes()` (30 min) entra no topo do Diário em QUALQUER filtro
  (antes, no "Seguindo", a própria publicação não aparecia); terminou rolando = a publicação entra no topo sem recarregar
  (`ganchos.aoPublicar`, `.post-card[data-id]`). **Capa dos vídeos sem regra nova:** vai no fim do link, como as partes:
  `#capa=<link do JPEG>` (`comCapa`/`capaDe`/`capaValida` em video-arquivo.js; só Storage do site, `window.__hfCapaTeste`
  nos testes); Diário: botão "Capa" na prévia (`capa-video.js` `escolherCapa`: faixa de quadros, `.vc-fundo` no voltar.js);
  Flash: capa de cada parte = quadro do começo dela. `capas-videos.js` (firebase.js, todas as páginas) põe a capa em todo
  `<video>` (poster); vídeos antigos sem capa: quadro tirado no aparelho perto da tela (`miniaturaVideo`, CORS do bucket,
  sessionStorage), nunca o ▶ cinza do celular; vídeo autoplay sem capa não tira quadro. **Flash vários de uma vez:** galeria
  com `multiple` → até `MAX_LOTE` 10 fotos, cada uma um flash com a própria edição (`lote`, `estadoAtual`/`irPara`, fileira
  `.flash-lote` embaixo do cartão, "+" e "×"); vídeo: partes de 15 s · 30 s · 1 min ou Personalizar (`abrirCorte`: começa/
  termina/cada parte 5–60 s; `partesDoVideo(dur, parte, max, corte)`, até `MAX_PARTES_FLASH` 20), legenda por parte, prévia
  toca só a parte; o cartão encolhe com a fileira (`--fl-lote`). Publicar: `prepararAtual()` (antigo corpo da foto) monta cada
  flash e `enviarFlashes` sobe (vídeo 1 vez) e grava. Diário: escolher várias fotos de uma vez (entram até 4, avisa).
  Própria publicação: botão "Republicações" (não dá para republicar a própria). Testes `t-envio-fundo.mjs` (29),
  `t-video-partes` atualizado; testes do Flash esperam `.hf-envio.ok` depois de fechar o criador.
- **Visor do Flash, câmera, offline, telas largas e notificações no começo (16/12/2026, mesmo PR do envio em segundo plano,
  sem regra nova):** prints dele. Visor: som com ícone (`story-som`, `mudo`/`som`, sem emoji), Enviar saiu do topo (vai no
  rodapé ao lado do campo/estrela; no seu flash, `story-meu-acoes` Destacar + Enviar), parte do vídeo " · 1/3"; vídeo sem capa
  com autoplay ganha poster transparente (sem o ▶ cinza). Deslizar para o Flash: painel preto/branco com câmera ("Solte para
  abrir a câmera"). **Câmera presa em "Abrindo a câmera…":** `abrirCamera` com prazo de 7 s (`vezCamera`; respondeu depois =
  desliga) e, sem quadro em 7 s, volta para Câmera/Galeria. **Offline:** sw.js `hf-app-5` `semCopia`: mesma página com outro
  endereço (ignoreSearch); endereço de entrada (`/`, index, rede, `?origem=app`) sem cópia = redireciona para a guardada
  (index → rede); página nunca aberta = offline.html com "Voltar" e atalhos para as guardadas (`#guardadas`, lê `hf-pag-1`) e
  recarrega sozinha quando a internet volta. Pílula "Sem internet" foi para BAIXO (acima da barra). **Tablet/computador:**
  Mensagens (>820 px) com a barra de ponta a ponta, sem o limite de 1600 px, lista 420/460 px, logo novo (`icone-192.png?v=2`)
  na tela vazia; Perfil `.pagina.pg-perfil` até 1080 px (≥900 px), capa maior, grade de 4 (≥1100 px). **Notificações no
  começo** (`convidarPush` em push.js, chamado pelo firebase.js 4 s depois de entrar): no app pede direto a permissão do
  Android; no navegador cartão `#hfPushConvite` (Agora não = 3 dias, no máximo 3 vezes; permissão já dada = liga sozinho;
  bloqueado/desligado nas Configurações = não insiste). No navegador só funciona com a `PUSH_VAPID` (ainda vazia) e no app com o
  google-services.json. **Capa padrão sem a foto da ponte** (pedido dele, sem autorização da imagem): `--capa-padrao` (degradê do tema com brilho ciano) no `.pf-capa` e `.ed-capa`; a ponte-help.webp ainda está no Início, no login e na 404 (perguntar). Mensagens: logo da tela vazia = a ponte SEM quadrado (`.cv-ponte`, máscaras logo-ponte-estrutura/ondas: cor do texto + ondas azuis). Testes `t-push-convite.mjs` (5), `t-camera-presa.mjs` (4), `t-sw-rapido` (offline: atalhos e entrada sem cópia).
- **Logo nova, login e abertura do app (15/12/2026, PR depois do #285, sem regra nova):** prints dele. **Ponte oficial =
  a versão que ele mandou em 15/12** (pontas completas e em bico, sem o quadrado): `scripts/arte/fonte/ponte-estrutura.png`/
  `ponte-ondas.png` (1150×603) e `scripts/arte/gerar-ponte.py` gera tudo dela: máscaras `logo-ponte-estrutura/ondas/marca.webp`,
  ícones/favicons/apple-touch/android-chrome (`?v=3` em todas as páginas), `logo-app.png`/`-96.webp` (painel), `logo-horizontal.png`
  (offline e app), `compartilhar.png` e os ícones/abertura do app. **Páginas de acesso** (login, cadastre-se, recuperar-senha,
  verificar-email, conta, conta-acao): logo `.marca-hf` (ponte por máscara + HELP FLORIPA em Sora + frase; `.no-cartao` no celular,
  `.na-coluna` no computador; a `logo-login*.webp` com o quadrado não é mais usada), coluna do computador sem a foto da ponte
  (sem autorização), "Voltar" só a seta redonda (no login saiu), fundo preto puro/branco puro. Login: título "Entrar na sua conta",
  campos com ícone, Entrar em degradê, "Criar conta grátis" como botão de contorno, links embaixo, sem o aviso "Entre na sua conta
  para continuar" (redirect). **Abertura do app** (`Abertura.java`): a do sistema só com o fundo (`styles.xml`: ícone vazio,
  `abertura_fundo` branco/preto por `values-night`, `installSplashScreen`); depois a ponte desenhada quadro a quadro pelo
  Choreographer com o relógio (funciona com animações desligadas): ponte sobe, ondas entram da esquerda, "HELP FLORIPA" embaixo e um
  brilho passando; sai quando o site carrega (`onPageFinished`, mínimo 1,1 s, máximo 8 s). Enquanto aparece, o plugin Barras guarda
  a cor pedida pelo site (`Abertura.ativa`, `aplicarGuardado`). `t-email-confirmado` confere a logo nova e os temas.
- **Cadastro em 3 passos e abertura mais calma (15/12/2026, PR depois do #287, sem regra nova):** prints dele. cadastre-se.html
  no estilo do login: "Criar sua conta", barra de progresso `.cad-progresso` + "Passo N de 3 · …" (`#passoNome`), fieldsets
  `.cad-passo[data-passo]` 1 Sobre você (nome, @, nascimento, gênero em botões `[data-genero]` com `#genero` hidden) · 2 Contato e
  cidade (e-mail, telefone, `#cadLocal`) · 3 Senha (senha, confirmar com `#confirmarStatus`, regras num cartão, aceite, nota LGPD);
  `#continuar`/`#voltarPasso`/`#criar`; cada passo é um passo do histórico (`hfCadPasso`: voltar do celular volta um passo; a seta
  do topo `#cancelar` também), Enter = Continuar, `problemaNoPasso(n)` confere antes de avançar, o aviso vermelho some ao corrigir,
  "Já tem uma conta? Entrar" em botão de contorno. Testes que preenchem o cadastro precisam andar pelos passos (`t-perfil-tela`;
  `t-senha-forte` mostra os 3 de uma vez). Abertura do app: ponte em 1,3 s, ondas 0,6–2 s com borda esfumaçada, nome com as letras se
  aproximando + a frase, brilho a cada 3,2 s, mínimo 2,7 s e saída em 0,6 s (ele achou a 1ª rápida demais). Teste `t-cadastro-passos.mjs` (29).
- **Entrada profissional, parte 2 (15/12/2026, PR depois do #288, sem regra nova):** prints dele. Slogan saiu da marca
  das páginas de acesso (só ponte + HELP FLORIPA). Cadastro: termos + LGPD num bloco só (`.cad-termos`, caixinha própria
  `.ct-caixa`), telefone com "+55" do preenchimento automático tira o 55 (o 55 virava DDD), "Criando sua conta…" só no botão
  (`.botao.carregando` = rodinha; sem o aviso repetido), autofill sem o fundo azul-claro. **Termos/Privacidade isolados:**
  em qualquer página de acesso (acesso.js `ligarDocumentos`) o link abre `termos.html?leitura=1` numa janela por cima
  (`.doc-folha` com iframe; voltar/X/Esc fecham, o formulário fica como estava); `html.leitura` (info.css) esconde topo,
  abas, menu e rodapé e mostra `.leitura-topo` (X manda `postMessage({hfDoc:"fechar"})`); a proteção anti-embutir dos
  dois aceita `leitura=1` vindo do próprio site. **Esqueceu a senha** em 2 telas (pedir → "Verifique seu e-mail" com o
  e-mail, "Abrir o Gmail/Outlook…" `provedorEmail` em acesso.js, passos, Reenviar com espera, Usar outro e-mail),
  continueUrl = login com o e-mail. **Confirmar e-mail** no mesmo modelo (ícone, chip do e-mail, Abrir o Gmail, "Esperando a
  confirmação…", Já confirmei, Reenviar, "Sair e usar outra conta"). E-mails do Firebase feios/página branca: só o console
  resolve — `_regras/EMAILS-LEIA-ME.md` ganhou Nome público "Help Floripa", textos prontos (assunto + HTML) e o porquê do
  "expirou" (cada pedido novo cancela o anterior). **Aviso de manutenção** (manutencao.js v=2) virou faixa discreta de uma
  linha (bolinha âmbar, "Melhorias em andamento.", Detalhes/X). **Abertura do app** 2ª versão: "HELP FLORIPA" em Sora
  (`res/font/marca_sora.ttf`) EM CIMA da ponte com as letras subindo uma a uma, ponte e ondas surgindo da esquerda para a
  direita com borda ondulada e esfumaçada (`revelarEmOnda`), brilho no nome e na ponte, mínimo 3 s. Login com Google/Facebook:
  NÃO feito (documento dele diz só e-mail e senha) — perguntado.
- **Topo limpo, Contato só pelo Suporte e rodapé do login (16/12/2026, PR depois do #289, sem regra nova):** prints dele.
  As 11 páginas institucionais (ajuda, clientes, como-ordenamos, contato, diretrizes, profissionais, seguranca, sobre,
  socios-parcerias, termos, privacidade) têm `<html class="limpo">`: topo (menu, casinha, marca, perfil) e abas `.nav-inst`
  escondidos; só a barra fina `.leitura-topo` com voltar (seta; no modo leitura vira X) e o título, sem a ponte no canto
  (info.css bloco "Topo limpo"). O rodapé `.rodape-home` continua (é a navegação entre as páginas). **Contato refeito:** só
  Suporte (Abrir um chamado → `suporte.html?novo=1`, Meus chamados), "Escolha o assunto" em lista `.ct-lista` com
  `?categoria=&assunto=`, "Não consegue entrar?" (`#acesso`: recuperar senha, confirmação, conta suspensa, perdi o e-mail →
  `ajuda.html#p-email-perdido`), prazos e aviso "único canal". WhatsApp, e-mail e Instagram SAÍRAM do Contato; e-mail saiu
  também da Privacidade, Termos e Parcerias (vai pelo Suporte). Instagram ficou só no rodapé/menu (divulgação) e no JSON-LD.
  Login/cadastro/recuperar: "Não consegue entrar? Ver opções" + `.acesso-rodape` (Ajuda · Termos · Privacidade e ©).
- **App guardado no aparelho e tela sem internet única (16/12/2026, PR depois do #290, sem regra nova):** prints dele.
  sw.js `hf-app-6`: página guardada abre NA HORA (cópia com mais de 7 dias espera a rede até 2,5 s; data no cabeçalho
  `x-hf-em`); a rede atualiza por trás e, se o HTML mudou, `baixarArquivos` desce só os arquivos com ?v= novo e manda
  `hf-nova-versao` → sem-internet.js mostra "Nova versão do Help Floripa · Atualizar" (1× por sessão; sem tocar, a próxima
  abertura já vem nova). "Guardar as páginas principais" (20 páginas) guarda o HTML e TODO o código (segue os imports
  `?v=`, menos corretor/), até 450 arquivos; MAX_ARQ 900. Bug corrigido: os arquivos da instalação (`GUARDAR`) nunca
  casavam (comparava só o caminho, sem o ?v=) e o logo do offline.html quebrava sem internet. **Tela sem internet** gerada
  por `scripts/arte/gerar-offline.py` (NÃO editar offline.html/app-android/www/index.html à mão): a mesma no site e no app,
  ponte/ondas/Sora em data: (nada da rede), animação da abertura por requestAnimationFrame (anda com as animações
  desligadas), tema do celular, páginas guardadas em 2 colunas, volta sozinha quando a internet volta. Sem internet, o
  aviso de manutenção some (`html.hf-sem-net`). rede-app.js liga o sem-internet.js (a casca da rede não mostrava nada).
  Teste `t-app-guardado.mjs` (16). Relatório estratégico (custos, receitas, equilíbrio, 90 dias) entregue em PDF por fora
  do repositório (repositório público).
- **Para depois (pedido dele em 10/12/2026: "anotar pra depois"):** sugestão 6 = medir o desempenho depois de publicar
  (tempo das funções no console, leituras/gravações por dia, custo da 1ª semana, % "Verificado" do App Check); sugestão 7 =
  ligar pagamento automático (Mercado Pago), notificações com o app fechado (push) e TURN das ligações quando ele tiver os
  segredos de verdade (hoje os 4 segredos estão como "pendente"). Lembrar quando ele voltar ao assunto.
  **PUBLICADO por ele em 10/12/2026 ~01:09:** 19 funções (as 13 novas + corrida, roubos, migrarFotos, apagarConta,
  conferirMensagem, montarRankingDiario, por causa do App Check "anotar"), PR #269 mesclado, regras publicadas (97.152 de texto; o medidor
  mostrou 137.550 porque media uma cópia velha em `_regras/medir/` — corrigido, agora mede o firestore-publicar.rules) ("Deploy complete!"; aviso "Unused function: A" = `par()`, já tirada do firestore.rules: 97.089, publicar na próxima vez).
  Help SEM cópia sempre ligada (ele recusou os US$ 8,39/mês no deploy).
- **Social "Seguidores"/"Amigos" de verdade (13/12/2026, PR depois do #271, MUDA REGRAS — não publicadas; 8 partes, 1213
  testes):** decidido por ele: Seguidores/Amigos passam a esconder a LISTA de conexões de quem não passa (antes só travavam o
  toque para abrir os perfis) e a escolha vale só na lista da própria pessoa ("Ninguém" continua escondendo dos dois lados
  pelo `publico`). Regras: `socialAberto(u, d)` (perfis_publicos.socialVisibilidade todos | seguidores = relacoes/{eu}_{u} |
  amigos = as duas | duo/namoro/casamento com `duoCapa != 'ocultar'`) e `vinculoVisivel(d)` = aceito + publico + aberto por
  UM dos dois lados (`de` ou `para`); vale para vinculos (get e lista) e vinculos_retrato. **Quem é de fora NÃO pode buscar
  vínculos por `participantes array-contains`** (a regra não sabe de quem é a lista e recusa): usar `social-vis.js`
  `vinculosVisiveis(db, uid)` (de == uid e para == uid; lista fechada = `{fechado: true}`), `duoVisivel` (uma busca por tipo e
  lado: a regra só abre o duo pela rosinha com `tipoDe ==` na busca) e `contarVisiveis`. Usados em social.html (aviso
  "Só quem segue X vê as conexões", número "–"), usuarios-app `buscarVinculos`, feed.js `temDuo`, duo-cartao.js. Textos:
  "Quem vê as conexões". Testes `t-social-seguidores.mjs` (12; precisa de `FUNCOES=1 ./emulador.sh`), `t-social-regra`.
  `t-duo-salao` "de fio" está desatualizado (o texto virou "dias juntos").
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
- **Cartões do chat conferidos (13/12/2026, mesmo PR #274, MUDA REGRAS — não publicadas; 9 partes, 1242 testes; texto
  97.955 → 103.636):** item 4 da `REGRAS-PENDENTES.md`. `cartaoOk(ct)` no `mensagemOk` (cartão sem `pedido`): andamento do
  pedido (`statusPedidoOk`: refMsg é um pedido desta conversa, mesmo tipo, status da lista; quem fez o pedido só cancela),
  `pixOk` (campos fixos, chave ≤80, valor 0–1 mi, nada de "help floripa" no nome/descrição nem o CNPJ 61935934000100 na
  chave), chamada (modo/resultado/duração), local/endereço (números e textos curtos), `local_vivo` (locais_vivos meu e desta
  conversa), `sosCartaoOk` (quem pediu → quem está em `avisados`; "ajudando" só de `ajudanteId` → quem pediu; sosTipo igual),
  `petCartaoOk` (vi/achado → tutor; dono → quem achou; nome igual ao do pet; nota 0–100), `presenteCartaoOk` (de → para;
  vale "usar" de quem recebeu → `donoId`; ptipo igual), `entregaCartaoOk` (cliente → destinatário/pagador/paraId conforme o
  papel), flash (stories/{flashId}.autorId == autorId), caixa (autorId = eu), publicação (link `feed.html?post=`, foto só do
  Storage) e cartões de negócio (tipo conhecido, link só das páginas do site). Tipo desconhecido é recusado. Tela: o nome do
  Help e o resumo do presente vêm do documento (o do cartão só enquanto carrega). Testes no bloco "cartões:" do testes-regras.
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
- **Etapa 1 do roteiro + e-mails próprios (18/12/2026, PR #292, sem regra nova; função `emailConta` precisa de deploy):**
  painel "Guardar o que já está escondido" feito por ele; segredo `FIREBASE_SERVICE_ACCOUNT` configurado (execuções #76/#77
  do "Tarefas diárias" rodaram relatório e limpeza); provedor **E-mail/senha DESATIVADO de propósito** (site fechado; ligar
  no lançamento, Etapa 7). Testes velhos atualizados (t-explorar, t-sugestoes-online, t-perto, t-principais,
  t-busca-regiao, t-deslizar-responder, t-forms) e `local-conta.js` corrigido: convertia a cidade de negócios/anúncios
  gravando direto (recusado) → agora `acaoNegocios` parcial/anuncioParcial (`t-local-conversor.mjs`). **Modelos de e-mail
  bloqueados pelo Firebase** ("As atualizações de modelos de e-mail não estão disponíveis para este projeto"): ele escolheu
  e-mails próprios. `functions/emails-conta.js` + função `emailConta` (senha | confirmar | trocar): Admin SDK
  `generatePasswordResetLink`/`generateEmailVerificationLink`/`generateVerifyAndChangeEmailLink`, `linkDoSite` troca para
  `conta-acao.html` com o mesmo oobCode, texto/HTML do Help Floripa, envio pelo Resend (segredo `RESEND_API_KEY`,
  remetente `EMAIL_REMETENTE` em functions/.env — sem ele no .env o emulador/deploy PERGUNTA e trava), limites em
  `email_limites` (60 s/6 por dia por e-mail, 30 por dia por IP), senha sem conta = mesma resposta sem enviar; na troca, aviso `trocaPedida` também para o e-mail ATUAL (novo mascarado `mascararEmail`, botão de senha nova; o "desfazer" continua do Firebase). Revisão de brechas (4 rodadas; na 4ª: conta-acao "Tentar de novo" guarda o link, troca vencida não diz "trocado" e depois da troca sai e manda entrar com o e-mail novo, Resend 429/5xx tenta de novo 2×, telas mostram o "Espere N" do servidor): só e-mail no formato comum (o resto vai para o Firebase), avisos de propósito com `details.hf` (outro erro = e-mail do Firebase), `TEMPO_MIN_SENHA` (com/sem conta no mesmo tempo, também quando o envio falha), `ipDe` (lê o X-Forwarded-For da direita pulando endereços internos e do balanceador do Google 35.191/16 e 130.211/22), por endereço 3 a cada minuto e depois o site usa o e-mail do Firebase (`firebase: true`, sem `hf`: o endereço pode ser de outra pessoa, ninguém trava o e-mail de ninguém; achado pelo `t-emails-abuso.mjs`, o 1º teste no padrão de qualidade), troca confere o limite ANTES de dizer "já é de outra conta", teto do dia `EMAIL_TETO_DIA` 90 em functions/.env (passou = "unavailable" e o site usa o do Firebase), 3 trocas por conta/dia, `primeiroNome` só letras. Site:
  `emailDaConta(acao, dados, reserva)` em funcoes.js (chave `EMAILS_PROPRIOS = false` em servidor.js ou
  `window.__hfEmailsProprios` nos testes; erro de servidor cai no do Firebase; erros viram códigos `auth/...`) em
  recuperar-senha, verificar, cadastro, seguranca e configuracoes. Testes: `email-falso.mjs` (porta 5097; emulador.sh põe
  RESEND_API/SITE_TESTE no .env.local) e `t-emails-conta.mjs` (19). **No ar desde 18/12/2026:** conta no Resend, domínio verificado (DNS na Locaweb:
  TXT `resend._domainkey`, CNAME `rsend`/`send`, TXT `_dmarc` p=none), segredo, `emailConta` publicada e `EMAILS_PROPRIOS = true`
  (funcoes.js: `window.__hfEmailsProprios ?? EMAILS_PROPRIOS`; nav.mjs desliga nos testes, t-emails-conta liga).
  **conta-acao.html contra embutir (18/12/2026):** começa escondida (`<style id="hfSoSozinha">html{display:none}`) e só
  aparece com `top === self`; embutida com os scripts desligados (iframe sandbox) ficava visível no código antigo. Sem exceção
  para a rede (não é aberta lá). Teste `t-conta-acao-protecao.mjs` (13: iframe normal/sandbox, injeção por mode/oobCode/lang/
  continueUrl, 7 "continuar" de golpe, referrer, noindex, CSP, campos sem `name`). **login.html também** (mesma
  proteção, mantendo a exceção da rede.html do próprio site; teste `t-login-protecao.mjs`, 14: quadro, 10 truques de
  redirect/continuar, injeção no `?email=`, mesma mensagem para senha errada e e-mail sem conta, 3 cliques = 1 login).
  **cadastre-se.html também** (19/12/2026; teste `t-cadastro-protecao.mjs`, 22: quadro, 8 redirects de golpe, nome/@ com
  código, 3 cliques = 1 conta, @ roubado no meio, servidor 500/sem resposta/recusando, sem internet, e-mail repetido; nenhuma
  conta pela metade sobra). Junto: erro inesperado do cadastro nunca mostra texto cru em inglês (sem internet mostrava
  "Failed to get document because the client is offline."); `funcoes.js` trata "internal"/"Failed to fetch" como
  "Sem conexão com o servidor" (antes passava o "internal"); nome com < > { } recusado na tela e em functions/perfil.js
  (`emailConta` e `perfil` publicadas por ele em 19/12/2026, e o TTL de `email_limites.expiraEm` ligado).
  As outras 39 páginas ainda têm o script antigo (`window.top !== window.self`): **decidido por ele em 19/12/2026,
  fazer NO FINAL DO PROJETO** (etapa 7 da `_regras/LISTA-DO-QUE-FAZER.md`, com a lista, o jeito e a ordem). Não começar antes. GitHub Pages não manda cabeçalho frame-ancestors.
- **Domínio fora da lista do Firebase (20/12/2026, PR depois do #294, sem regra nova; `emailConta` precisa de deploy):**
  print dele: o "Esqueceu a senha?" mandou o e-mail PADRÃO do Firebase. Registro da função: "emailConta senha Domain not
  allowlisted by project" = `helpfloripa.com.br` fora de Authentication → Configurações → Domínios autorizados (o link
  leva `url` de volta para o site). `gerarLink` em functions/emails-conta.js: domínio recusado = gera sem o `url` e o
  `linkDoSite(link, base, continuar)` põe o continueUrl na página do site. Teste `t-emails-dominio.mjs` (sem emulador).
- **Abrir o e-mail no aplicativo (20/12/2026, PR depois do #295, sem regra nova; `emailConta` precisa de deploy):** print
  dele ("Abrir o Gmail" abria o site). acesso.js `ligarAbrirEmail(a, email)` (no lugar de pintar o `provedorEmail` em
  recuperar-senha.js/verificar.js): Android = `intent:#Intent;...;package=<app>;S.browser_fallback_url=<página>;end`
  (Gmail, Outlook, Yahoo), outro provedor = app de e-mail padrão (`category APP_EMAIL`, "Abrir meu e-mail"); iPhone =
  googlegmail:// / ms-outlook:// / ymail:// com a página em 1,5 s, outro provedor = message:// ("Abrir o Mail");
  computador = página, outro provedor escondido. Qualquer e-mail funciona no cadastro (nunca foi só Gmail).
  `barrar` (emails-conta.js) agora registra quando o limite manda o e-mail do Firebase. Teste `t-abrir-email.mjs` (11).
  Foto do remetente no Gmail (a bolinha "H"): só com BIMI (DMARC quarantine/reject + logo SVG + certificado VMC/CMC pago)
  ou conta Google em noreply@ com foto (precisa receber e-mail nesse endereço) — explicado a ele, nada feito.
- **E-mails e página da senha nova reorganizados (19/12/2026, PR depois do #296, sem regra nova; `emailConta` precisa de deploy):**
  prints dele. Domínio do Resend estava "Não iniciado" (a nota de 18/12 dizia verificado, não estava): ele acertou o DNS e ficou
  **Verificado em 19/12/2026 01:26**; o 1º e-mail próprio chegou. E-mail (`moldura` em functions/emails-conta.js, vale para os 4
  modelos): dados do pedido empilhados (rótulo em cima, valor embaixo, `[rótulo, valor, complemento]`, "Pedido em" = `curto` +
  "horário de Brasília"), e-mail sem virar link azul (`semLink`: &#8203; antes do @ e dos pontos — testes usam `limpo()`), botão
  largo, nota centralizada, rodapé "Ajuda · Segurança · Privacidade · Termos" numa linha só + divisória + motivo + ©.
  **conta-acao.html = UMA TELA SÓ** (pedido dele: "por que tela dupla?"; `.acesso.uma-tela`, sem a coluna da marca, no
  computador cartão centralizado `.cartao-acesso` com borda), no padrão do "Esqueceu a senha?": ícone da chave, `.conta-chip`
  (inicial + e-mail), campos `.caixa-ic` com cadeado, regras no `.cad-regras`, "As senhas são iguais" ao vivo (`#senha2Status`),
  `.botao.principal` com rodinha, resultado com ícone centralizado, `.acesso-rodape`. Rodapé da coluna da marca das outras páginas
  de acesso com pontos e © embaixo. Ele viu a página em 2 colunas no celular: provável "Site para computador" na aba do Gmail.
  Foto do remetente no Gmail: só com BIMI ou conta Google no noreply@ (explicado, nada feito). **Ícone AO LADO do título**
  (`.titulo-ic`, pedido dele) e uma tela só também em recuperar-senha.html e verificar-email.html (mesmo modelo). Login,
  cadastro e conta.html ainda têm as 2 colunas no computador — perguntar se ficam com uma tela só também.
  `t-seo` já falhava 16 itens antes (igual com e sem a mudança).
- **Mensagens "Enviada" com a pessoa online, notificações e ligações (19/12/2026, PR depois do #298, MUDA 1 REGRA —
  não publicada; 9 partes, 1259 testes):** pedido dele. (1) **✓✓ entregue** só era gravado pela página de Mensagens:
  quem estava no Diário/Início/vitrine aparecia como "Enviada" (✓) até a presença (4 min). Agora `marcarEntregue(fs, db, uid,
  c)` em mensagens-novas.js roda também nos ouvintes de conversas do rede.js e do categoria.js (1 gravação por mensagem,
  guardada em `hf-entregue` no sessionStorage). (2) **Notificação com a aba escondida** usava `new Notification`, que o
  Chrome do Android recusa ("Illegal constructor") → caía num aviso dentro da página. `aviso-local.js` (sem deps,
  `avisoLocal(titulo, corpo, {url})`) usa `registration.showNotification` (o sw.js abre a `data.url`); a mesma conversa
  avisada pelo sino e pelas Mensagens vira uma notificação só (tag `msg-<conversa>`). `notificar` (rede.js e
  mensagens-app.js) ganhou o parâmetro `url`. (3) **Ligação que cai ao trocar de rede:** antes só esperava 15 s a rede voltar
  sozinha (quase nunca volta quando o endereço muda); agora quem ligou faz reconexão ICE (`createOffer({iceRestart:true})`)
  combinada pelo banco: `chamadas.reoferta` (quem ligou) / `reresposta` (quem recebeu), regra nova só com status `aceita`;
  2,5 s depois de cair e de novo a cada 7 s, espera até 25 s (`QUEDA_MS`). Sem a regra publicada fica como antes.
  Testes `t-entregue-notif.mjs` (7), `t-ligacao-reconectar.mjs` (12). **Com o app/site FECHADO nada disso avisa:** precisa
  do push — falta ele: a chave Web Push (Firebase → Configurações do projeto → Cloud Messaging → Configuração da Web →
  Gerar par de chaves; a chave PÚBLICA pode vir no chat e vai em `PUSH_VAPID` no servidor.js). O app Android JÁ tem o
  `google-services.json` (segredo GOOGLE_SERVICES_JSON no GitHub desde 14/12/2026; o workflow app-android.yml compila
  "com notificações", conferido no log de 16/12): no app o push já funciona. **Chave Web Push posta no site em 19/12/2026**
  (`PUSH_VAPID` em servidor.js, mandada por ele; conferida como ponto válido da P-256): o navegador passa a oferecer as
  notificações depois do merge. FCM de verdade não dá para testar daqui (rede bloqueada): conferir com ele no celular. Ligação no 4G/5G continua precisando do TURN (Cloudflare, segredos `CF_TURN_*`).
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
- **Entrar com @usuário ou celular (19/12/2026, PR depois do #304, sem regra nova; função `entrar` precisa de deploy):**
  pedido dele. login.html: campo "E-mail, usuário ou celular" (`type=text`, `autocomplete=username`, ícone de pessoa).
  login.js: com "@" no meio e ponto depois = e-mail (Firebase direto, como antes); o resto vai para a função `entrar`
  (functions/entrar.js `acaoEntrar`): acha a conta pelo `nicknames/{nick}` ou por `usuarios.telefone in formasDoFone(d)`
  (até 10 formas: "(48) 99999-9999", só números, +55...; até 3 contas com o mesmo celular), confere a senha no próprio
  Firebase (REST `accounts:signInWithPassword` com a chave web pública e Referer do site; no emulador o Auth emulator) e
  devolve `createCustomToken` → `signInWithCustomToken`. Nunca devolve o e-mail. Mesma mensagem e tempo mínimo de 1,2 s para
  "não existe" e "senha errada" ("Usuário, celular ou senha incorretos."); limites em `email_limites` (TTL já ativo):
  `lg_ip_*` 20 tentativas/10 min por endereço, `lg_id_*` 8 erros/15 min por @/celular; conta desativada, bloqueio do Firebase
  e login fechado têm aviso próprio (`details.hf`). "Esqueceu a senha?" só leva o e-mail. Riscos anotados: todos os logins
  por @/celular saem dos endereços das funções (se o Google limitar por endereço, aparece "Muitas tentativas"); se um dia o
  App Check for EXIGIDO no Authentication, a conferência pelo servidor (e a horaCerta) param. Teste `t-entrar.mjs` (22).
  Logo para foto de perfil do Instagram/WhatsApp: `_divulgacao/perfil-ponte-1080.png` e `perfil-ponte-nome-1080.png`
  (1080×1080, da ponte oficial pelo gerar-ponte.py).
- **Índice de versões do app (19/12/2026, etapa 1 do pedido "app com cópia de tudo e baixa só o que mudou", sem regra
  nova):** `scripts/gerar-versoes-app.py` (roda sozinho no fim do `_testes/versoes.py`: **commitar o `app-versoes.json`
  junto**) gera o índice com o resumo SHA-256 (12 letras) de cada página (40; fora 404, offline, admin, link, conta-acao,
  cadastrar_usuarios, google*), do código sem ?v= (firebase.js, auth-guard.js) e das imagens usadas (≤300 KB). sw.js
  `hf-app-7`: META `hf-meta-1` guarda o índice JÁ CONFERIDO (item só entra se o arquivo guardado tem o mesmo resumo do
  servidor); `sincronizar(agora, economia)` no máximo de 10 em 10 min (`CONFERIR_MS`): sem mudança só o índice (304) e
  nada mais; com mudança desce só a página/arquivo/imagem de resumo novo e, da página, só os ?v= novos. Página conferida
  abre do aparelho sem ir à rede (navigation preload desligado); firebase.js conferido vem do aparelho (até 24 h).
  Economia de dados/2G = só as 13 principais, sem imagens. Mensagens ao SW: `hf-sincronizar`, `hf-guardar-fotos` (só
  links do Storage), `hf-estado-guardado` e `hf-apagar-copias` (MessageChannel). sem-internet.js `guardarApp` (pede a
  conferência 4 s depois de carregar + `navigator.storage.persist()`). **Bug antigo corrigido:** as 7 versões do
  vitrine.js (`?tipo=X&v=N`) apagavam umas às outras (`semV` em `guardar`). servidor-csp.mjs refaz o índice com o HTML
  que ele serve (CSP trocado) e responde 304 com ETag; `nav.mjs` exporta `firebasePatch`. Teste `t-indice-app.mjs` (28);
  `t-app-guardado`/`t-sw-rapido` atualizados. Próximas etapas: 2) mensagens baixadas em segundo plano (rascunho do
  cache-msgs.js guardado), 3) menu/sino/Configurações sem internet + "Armazenamento e dados".
- **Mensagens baixadas em segundo plano (19/12/2026, etapa 2 do mesmo pedido, sem regra nova):** `sincronia-msgs.js`
  (`sincronizarMensagens(fs, db, uid, [{id, quando}], {exceto})`, chamado pelos ouvintes de conversas do rede.js,
  categoria.js e mensagens-app.js `ouvirConversas`): 2,5 s depois do último aviso, com a tela à vista e internet, até 15
  conversas (5 com economia de dados) com atividade depois da última mensagem guardada; incremental desde a última − 15
  min (`FOLGA_MS`, até 300; mais que isso = as últimas 60), conversa nunca guardada = últimas 60 (só se teve atividade
  nos últimos 6 meses, `RECENTE_MS`); `navigator.locks` (uma aba por vez); `sessionStorage hf-sinc-msgs-tentadas` não
  relê conversa que mudou sem mensagem nova; permission-denied pula, sem conexão para. Fotos/áudios do Storage vão para o
  SW (`hf-guardar-fotos`); sw.js serve o áudio do Storage guardado (`destination audio`). cache-msgs.js: 600 mensagens
  por conversa, 400 conversas, teto `MAX_BYTES` 20 MB por conversa (saem as mais antigas, `temMais`), índice no
  localStorage `hf-msgs-ultima-<uid>` (`ultimasGuardadas`), `guardarAgora`, `resumoGuardado`, `apagarTudo`.
  Teste `t-msgs-sinc.mjs` (12).
- **Sem internet: menu, sino, Configurações + "Armazenamento e dados" (19/12/2026, etapa 3 do mesmo pedido, sem regra
  nova):** medido offline com SW: menu lateral, Configurações, perfil, notificações, Mensagens (lista e conversa), Notas,
  Meus negócios, Suporte e Help já abriam pelo cache do Firebase. Corrigido: "Painel da equipe" do menu (menu.js) guarda
  em `localStorage hf-equipe-<uid>` {eh, ehEm, cont, texto} (equipe conferida a cada 10 min, vale 7 dias sem internet);
  mostra a última contagem na hora (não fica em "Conferindo pendências...") e, sem internet, "· sem internet".
  `dados-aparelho.js` (`montarArmazenamento`, `resumoLinha`, `estadoAparelho`, `tamanho`, `haQuanto`, `CSS_ARMAZENAMENTO`):
  Configurações → Aplicativo e dados → "Armazenamento e dados" (`#folhaArmazenamento`): situação (tudo guardado /
  guardando / desligado), páginas N de 40, mensagens e conversas baixadas, fotos e áudios, espaço usado
  (`storage.estimate`), proteção contra limpeza (`storage.persisted`), "Conferir atualizações agora" (o SW agora sempre
  responde `hf-guardado` a um pedido com agora=true, também "nada mudou"/"sem rede") e "Apagar as cópias deste aparelho"
  (pergunta; SW `hf-apagar-copias` + `apagarTudo` das mensagens). Teste `t-armazenamento.mjs` (16). `t-menu-nacional` e
  `t-sino` já falhavam no main (testes antigos: botão do menu e sino mudaram de lugar).
- **Sem internet como os apps grandes (19/12/2026, PR depois do #309, sem regra nova):** prints dele. O aviso virou SÓ
  um ícone suspenso no alto, no meio (`#hfSemInternet`, 40 px, wi-fi cortado laranja), que some sozinho em 2,6 s; volta a
  internet = ícone verde por 1,6 s (só se a página ficou sem internet). Sem cartão e sem X. sw.js `hf-app-8` `semCopia(u, r)`:
  link DENTRO do site para uma tela que não foi baixada = resposta 204 (a pessoa continua na tela) + mensagem
  `hf-sem-copia` → ícone com "Precisa de internet". A tela "Você está sem internet" só sobra quando não há saída (link de
  fora, 1ª abertura sem nada guardado). `t-sw-rapido` atualizado.
- **Abas abrindo na hora, como o WhatsApp (19/12/2026, PR depois do #310, sem regra nova):** prints dele (esqueleto no
  Diário "Seguindo", Comunidade, "Carregando o perfil...", Mensagens "Nenhuma conversa ainda"). Causa: depois de 10–15 min
  as leituras com validade iam ao servidor ANTES de desenhar (bloqueios e quem você segue em fila no iniciarRede/feed,
  perfis, níveis da Comunidade) e a cópia do Diário só existia no Principais. leituras.js: `docsComValidade(..., {velho,
  aoAtualizar, aoFalhar})`, `docComValidade(..., {velho})`, `docsPorIds(..., {velho})` = passou da validade mas a cópia tem
  menos que `velho` → devolve a cópia e busca o servidor por trás; `leitorRapido()` {ler, pronto, terminar} (a página relê
  normal quando as buscas de trás terminam). Marcas agora duram 3 dias. Usado: bloqueios e quem você segue (rede.js, com
  `mexeuRede` para a resposta atrasada não desfazer seguir/bloquear; evento `hf:seguindo`), perfis (rede.js e Mensagens),
  Comunidade (mural.js; "Combina com você" não segura a lista). Diário: cópia por filtro (`hf-diario-ultimos-<uid>` no
  Principais, `-seguindo`/`-amigos`), também ao trocar de filtro. Perfil: grade e negócios da cópia primeiro. Mensagens:
  esqueleto até a 1ª lista (`conversasCarregadas`). Teste `t-abre-na-hora.mjs` (servidor atrasado 4 s: tudo < 1 s;
  no código antigo o Seguindo e a Comunidade falham).
- **Notas sem internet, aba atual sem recarregar e ícone de internet embaixo (19/12/2026, PR depois do #311, sem regra
  nova):** prints dele. (1) Notas dentro do Mensagens (iframe aninhado = cache só na memória) mostrava "Failed to get document
  because the client is offline": `iniciarRede` (rede.js) agora segue sem a conta quando a leitura falha por falta de rede
  (lê de novo no evento `online`) e notas.js abre do aparelho (`hf-notas-<uid>`) se `eu` já é conhecido; `sincronizar` roda
  ao voltar a internet (envia o que foi feito sem rede). (2) Foto própria das Notas `notas-avatar.webp` (bloquinho com tarefas
  e lápis, `scripts/arte/gerar-notas-avatar.py`) em `.notas-av` (lista, topo da conversa) e no título da notas.html.
  (3) Tocar na aba em que a pessoa já está (barra de baixo) não segue o link: `subirAoTopo()` em quadro-rede.js (evento
  `hf:aba-de-novo`, sobe a página e `#listaConversas`), dentro e fora da rede. (4) sem-internet.js: ícone 34 px EMBAIXO,
  acima da barra (`--hf-si-baixo` 76 px; 16 px sem barra), fica enquanto não há internet e some quando volta (verde 1,6 s).
  Teste `t-notas-offline.mjs` (13); `t-sw-rapido` e `t-notas-rapida` atualizados.
- **Páginas lentas no 4G, notificações profissionais e entregue com o app fechado (20/12/2026, PR depois do #312, sem regra
  nova; funções `notifAcao`, `conferirMensagem`, `pushChamada`, `pushChamadaPerdida` e as push* precisam de deploy; app
  Android precisa de versão nova):** relatos dele. (1) **Lentidão desde os PRs #306–#309:** no emulador as abas abrem
  rápido (Explorar 0,1–0,3 s, outras < 0,01 s, Início 0,4–1,5 s com 4G simulado); a causa provável no celular é o trabalho por
  trás disputando a internet com a página: sw.js `hf-app-9` `sincronizarDepois` (só confere/baixa o índice depois de 20 s sem
  trocar de página, no máximo 3 min; `QUIETA_MS` 1,5 s em 127.0.0.1), sem-internet.js pede a cópia só da janela de cima e
  15 s depois de carregar (antes cada quadro da rede, 4 s), sincronia-msgs.js espera a página ter 12 s. (2) Chat: "Nova
  versão disponível" espera enquanto alguém digita (`digitando()` desce nos quadros); o rodapé confere o tamanho também
  quando o campo cresce (ResizeObserver no `#rodapeConversa`). (3) **✓✓ entregue na lista de conversas** (antes só dentro da
  conversa): `entregueEm`/`vistoEm` da outra pessoa ≥ `atualizadoEm`, title Enviada/Entregue/Lida. (4) **Notificações com
  ações** (`functions/notif-acao.js`): o aviso leva `tipo, nome, foto (só https do Storage), de, conversa, msg, chamada, modo,
  u, tk, acaoUrl` (`completarAviso` em index.js; `tk` = validade base36 + HMAC-SHA256 com a chave de
  `servidor_config/notif`, criada sozinha; mensagem 30 dias, ligação 3 min). Função `notifAcao` (onRequest, POST JSON
  {acao, u, c, m, tk, texto}; CORS só do site): entregue (`conversas.entregueEm.{u}`), lida (`vistoEm`, nunca `lidoEm`: o
  servidor não sabe se a pessoa desligou a confirmação), curtir (`reacoes.{u}` = ❤️), responder (mensagem `viaNotificacao:
  true` + resumo da conversa; `limparTexto`; 200/dia em `servidor_limites.notifResp`; bloqueio e solicitação não aceita
  recusam), recusar (ligação chamando → recusada). sw.js: foto como ícone, botões Responder (resposta escrita no computador)/
  Curtir/Marcar como lida e Atender/Recusar, avisa "entregue" ao chegar; Atender abre `?atender=ID` ou manda `hf-atender`
  (chamadas.js atende sozinha). **App Android:** `HFMensageiro` (no lugar do serviço do plugin, `tools:node="remove"`),
  `Notificador` (canais `hf_mensagens` som de mensagem, `hf_ligacoes` toque de chamada com `FLAG_INSISTENT`, `hf_avisos`;
  MessagingStyle com a foto redonda ou iniciais em degradê, histórico das últimas 7 em SharedPreferences, Responder com
  RemoteInput, Curtir, Marcar como lida; ligação com CallStyle + tela cheia (`USE_FULL_SCREEN_INTENT`), some com
  `chamada_fim`, vira "Chamada perdida" com Retornar `&ligar=` e Mensagem), `AcaoNotif` (botões), `HFNotifPlugin`
  (limpar/estado/ajusteTelaCheia; o site grava o aparelho com `nativo: 2` e o servidor manda só data com prioridade alta
  `corpoAndroidNativo`; app antigo continua com `corpoAndroid`), MainActivity `naFrente`/`EXTRA_URL`/`EXTRA_CHAMADA`
  (aparece por cima da tela de bloqueio na ligação). Com o app na frente o site cuida (não duplica). Não compilado aqui:
  conferir o GitHub Actions. Teste `t-notif-acao.mjs` (35, FUNCOES=1; `functions` precisa de `npm install` depois que o
  contêiner reinicia).
- **Ligação em tela cheia pedida ao entrar (20/12/2026, PR depois do #313, sem regra nova):** pedido dele. No Android 14+
  nenhum app liga "Notificações em tela cheia" sozinho; o máximo é abrir o ajuste certo. push.js `convidarTelaCheia(uid)`
  (chamado pelo `convidarPush` quando as notificações ficam ligadas no app): se `HFNotif.estado().telaCheia` é false, cartão
  "Ligações em tela cheia" → "Permitir" = `abrirAjusteTelaCheia` (HFNotif.ajusteTelaCheia); o cartão fica até a pessoa voltar
  com a permissão (`visibilitychange`); "Agora não" = 3 dias, no máximo 3 vezes (`hf-telacheia-convite-<uid>`). `cartaoConvite`
  aceita `op` {titulo, texto, botao, rotulo, icone, fica, conferir}. Configurações › Notificações no celular: `#pushTelaCheia`
  só no app e sem a permissão. Navegador, app antigo e Android < 14 não veem nada. Teste `t-tela-cheia.mjs` (17).
- **Conversa grudada no fim (20/12/2026, mesmo PR da tela cheia, sem regra nova):** prints dele (teclado abrindo deixava a
  conversa no meio com o ⌄ por cima). mensagens-app.js `grudadoFim`: fica true enquanto a pessoa está na última mensagem
  (distância < 40) e só vira false quando ELA rola para cima (scrollTop diminui) ou num ponto guardado (anteriores, busca);
  `ResizeObserver` na `#msgs` e em cada linha desenhada (teclado, campo crescendo, áudio/foto/cartão que cresce) leva ao fim
  e atualiza o botão. Etiqueta do dia mede pela caixa (getBoundingClientRect; offsetTop contava o cabeçalho). Teste
  `t-chat-fim.mjs` (9; o código antigo falha em 3).
- **Teclado, "lida" verde e gravação de áudio (20/12/2026, mesmo PR #314, sem regra nova):** prints dele. `#texto` com
  spellcheck/autocorrect/autocapitalize/lang explícitos (Gboard sem sugestões; simulação de composição pelo CDP não achou nada
  que interrompa a palavra). `--read` = verde-menta (#3ee89e escuro / #0a9461 claro) para ✓✓ lida e microfone do áudio ouvido
  (o azul sumia no balão azul). Gravação (mensagens-app.js `grav`, `iniciarGravacao(modo)`, `terminarGravacao`, `pausarOuContinuar`,
  `ouvirPrevia`; variáveis no topo perto do `storageFns`): campo vazio = `#btnEnviar.mic` (ícone #i-mic; `#btnAudio` escondido),
  segurar grava e soltar envia, ← 110 px cancela, ↑ 70 px trava (`#gravTrava`), toque < 280 ms começa travado (`grav.engolir`
  segura o click seguinte), travado = lixeira/pausa/onda (`#gravOnda`, AnalyserNode)/enviar, pausado = prévia
  (`requestData` + Blob), < 0,7 s não envia, áudio vai para `grav.conv`, abrir/fechar outra conversa descarta. `touch-action: none`
  no botão (senão o navegador tomava o deslize). Teste `t-gravar-audio.mjs` (23). **Próximo (pedido dele, uma coisa de cada vez):**
  aba Chamadas: perdidas de semanas atrás contadas como novas e o "visto" virando ao tocar no filtro Perdidas (`renderizarChamadas`
  grava `visto: Date.now()` em cada desenho; visto só no aparelho `hf-chamadas-<uid>`).
- **Google com atalhos embaixo (20/12/2026, PR depois do #315, sem regra nova):** prints dele (queria como o Facebook:
  "Help Floripa" + atalhos). Os atalhos (sitelinks) e o bloco do app o Google escolhe sozinho; o que dá para fazer: título do
  login só "Help Floripa" (era "· Entrar ou criar conta"), títulos curtos em Criar conta e Anuncie seu negócio, e links internos
  no rodapé do login (Criar conta, Esqueceu a senha?, Anunciar, Ajuda, Contato, Segurança, Sobre, Termos, Privacidade). O bloco
  "Instalar" aparece quando o app estiver na Google Play. Falta ele: Search Console → pedir nova indexação do login.html e do `/`.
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
- **APK de teste com a chave fixa (22/12/2026, PR depois do #328, sem regra nova):** relato dele ("pede para desinstalar
  o outro"). O APK de teste (`tipo=teste`) era debug assinado com a chave provisória do computador da nuvem, diferente a cada
  compilação. Agora o workflow `app-android.yml` decifra a chave da Play Store (`ANDROID_CHAVE_CIFRADA` + `KEYSTORE_SENHA`,
  criada em 15/12 pelo "App Android: criar chave") também no teste e o `build.gradle` assina o debug com ela; sem os segredos
  o teste sai com aviso (e o play falha, como antes). Desinstalar UMA última vez; depois atualiza por cima. O app baixado da
  Play Store é reassinado pelo Google (Play App Signing): APK de teste e app da loja não atualizam um ao outro.
- **Aba Chamadas: perdidas novas de verdade (22/12/2026, PR depois do #326, sem regra nova):** "já vi" = o mais recente entre o
  aparelho (`hf-chamadas-<uid>`.visto) e a conta (`usuarios.chamadasVisto`), guardando a hora da ligação (servidor); perdida com mais de 3
  dias não é nova (`NOVA_MAX_MS`). `vistoVisita` congelado ao entrar na aba: filtro e busca não apagam os números, somem na próxima
  visita; só marca visto com a tela à mostra. O número da aba agora aparece sem abri-la (`conferirPerdidas`: recebidas depois do
  "já vi", índice para + criadoEm; 1 leitura sem novidade; ao carregar, ao voltar à tela e no fim de uma ligação, máx. 1×/min).
  Teste `t-chamadas-novas.mjs` (13).
- **Varredura do chat (22/12/2026, PR depois do #327, sem regra nova):** reproduzidos no emulador e corrigidos (mensagens-app.js):
  (1) mensagem enviada só aparecia DEPOIS da resposta do servidor nas conversas guardadas no aparelho: `where("criadoEm", ">", data)`
  não casa com a hora pendente do servidor (outro tipo no SDK) → `orderBy + startAfter`. **Não usar where de data num ouvinte que
  precisa mostrar o que a própria pessoa acabou de gravar.** (2) Texto escrito passava para a conversa de outra pessoa: rascunho por
  conversa (`hf-rascunhos-<uid>`, `salvarRascunho` no `ajustarAltura`, "Rascunho:" na lista, sai ao sair da conta). (3) Foto/vídeo/áudio
  com a conversa fechada ou trocada no meio se perdia: `enviarMidia` (envio-fundo.js, opções `dica/noAr/falha`; mesmo id nas
  tentativas), conversa capturada antes de qualquer espera em tudo o que envia; áudio recusado pelo Storage vai na mensagem se couber.
  (4) Sem internet/na gaveta as últimas guardadas sumiam: `somar` (cache-msgs.js) até a 1ª resposta do servidor. (5) "Carregar
  anteriores" mostrava menos do que já estava (cópia de até 600): `brutas`. (6) Citada/fixada antiga: `carregarAte`. (7) "digitando..."
  eterno com o relógio atrasado: `estaDigitando` conta da chegada. (8) No limite do dia a outra pessoa via "mensagem nova" que não
  existia: resumo da conversa só dentro do `comRitmo`; `prepararRitmo` e espera máxima de 2,5 s. (9) Cartão + texto sem internet;
  2º toque em enviar gravava áudio; 2 toques no microfone abriam 2 microfones; lista antiga por cima da nova; lista refeita a cada 3 s.
  Teste `t-chat-bugs.mjs` (partes `1`, `2,10`, `3`, `4,6`, `5` juntas; `7,8` sozinha; rodar `seed.mjs` antes dos outros testes de chat). Fica de fora: lista até 300 conversas.
- **Varredura do chat, 2ª rodada (22/12/2026, PR #329, sem regra nova):** (1) leitura completa (`limitToLast`): com 150+ mensagens a nova
  empurrava a antiga (mesmo tamanho = sem som/contagem e a tela andava): as já carregadas ficam em `brutas`. (2) Dois toques em
  "Confirmar pedido" marcavam "Preparando" (`mudouPedido`, 1,5 s). (3) Bloqueio feito em outra tela: `relerBloqueios` ao voltar (5 s) e
  no permission-denied. (4) Áudio: `pararAudio()` ao sair da conversa; reação/edição reaproveita o player. (5) Busca na conversa: sem
  acento, só no texto (antes achava pela hora) e `buscarNasAntigas` (até 1.000 por toque); busca da lista sem acento (`semAcento`).
  (6) Menu da mensagem não some quando o teclado sobe/desce. (7) Conversa apagada só para mim não conta como não lida. (8)
  `garantirConversa` avisa quando a internet falha; "Nova conversa" com quem já está na lista abre sem servidor. (9) "Hoje" das Notas pela
  data daqui. Teste `t-chat-bugs2.mjs` (6 · 2 · 3,4 · 5,7 · 8,9 juntas; 1 sozinha). **Não usar `sed s///e`** (executa a linha como comando).
- **Varredura do chat, 3ª rodada (22/12/2026, PR #329, sem regra nova):** (1) reação em mensagem com mais de 15 min não aparecia (a escuta só
  lia o que era novo): agora relê também as últimas 30 ao abrir, e a minha reação antiga vai para a cópia do aparelho. (2) Abrir a página
  virava um aviso por conversa com o que chegou fechado (cópia do aparelho → servidor): `semAviso` até a 1ª resposta do servidor
  (`includeMetadataChanges`, mensagens-app.js e rede.js; número das Mensagens lê 300 conversas, eram 60). (3) Foto terminando de subir com a conversa
  fechada marcava como lido o que ninguém viu. (4) Sem internet: lista diz "Enviando"; `semEsperar` (1,5 s) para arquivar/apagar/fixar.
  (5) `hf-previa-oculta-<uid>`: última mensagem apagada só para mim some da lista. (6) Contagem do botão de descer quando chegam várias. (7) `.hf-ma-fundo`
  no voltar.js. (8) Lista refeita com o dedo na tela ligava a seleção escondida (`ligarToqueLongo` ouve o soltar no documento). (9) Título sem as
  arquivadas; pílula Arquivadas com número. **Equipe (admin-chat.js):** texto, foto e áudio iam para a conversa errada ao trocar (`daConv`, `rascunhosEquipe`);
  `C.chatNaTela`/`marcarVisto`: não marca lida com a aba escondida ou, no celular, com a lista na frente. Teste `t-chat-bugs3.mjs`.
- **App Check (print dele, 21/12/2026, ainda NÃO exigir):** Firestore 100%, Authentication 99%, Storage 75% verificados. Sem a prova
  hoje: ligação nativa do app (falta Play Integrity), horaCerta (SDK do navegador no servidor) e função `entrar` (REST do Auth). Resolver isso e achar
  a origem dos 25% do Storage antes de exigir; combinado fazer junto da etapa do app.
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
- **Lista de conversas nativa (22/12/2026, PR depois do #335, sem regra nova; só APK novo + site):** pedido dele ("comece
  pelas mensagens nativas, a aba de conversas"). `ConversasActivity.java` (lista desenhada pelo app, abre na hora com a cópia
  do Firestore do celular e acompanha ao vivo): `conversas` participantes array-contains (300), perfis `perfis_publicos`
  (cópia primeiro, servidor 1×/10 min por pessoa), `usuarios.restritos/privacidade.confirmacaoLeitura`, número de não lidas
  por contagem no servidor (como o site), fixadas primeiro, ✓/✓✓/✓✓ verde, digitando, selo, tipo do negócio, busca sem
  acento, abas Pessoal | Negócios (`negocios` donoId, guardado em prefs), filtros Não lidas · Solicitações · Arquivadas ·
  Restritas, segurar = Fixar/Silenciar/Arquivar/Apagar só para mim (mesmas gravações do site), "+" = Nova conversa do site.
  `FotosLista.java` (fotos redondas, memória + cache do app, só Storage/Google/data:), `IconeDesenhado.java` (ícones de traço).
  `ConversasNativasPlugin` ("ConversasNativas": `abrir({uid, escuro, temNegocio, volta})` recusa "conta" se o Firebase do app
  não é a mesma conta e "fundo" com volta e o app atrás; evento "fechou"). Tocar numa conversa: `MainActivity.abrirNoMensagens`
  → `window.__hfMensagensNativa({conversa})` (rede-app.js troca para a aba Mensagens e passa ao quadro; mensagens-app.js abre;
  reserva = `mensagens.html?conversa=ID&nativa=1`). Fechar essa conversa reabre a lista (`daNativa`/`reabrirListaNativa`);
  sair da lista pelo voltar devolve a aba de antes (`abaAntesNativa`). Só o TOQUE na aba Mensagens abre a lista nativa
  (deslizar mostra a do site). Chave `MENSAGENS_NATIVAS` no rede-app.js; precisa da ligação nativa pronta
  (`window.__hfNativaPronta` agora exposto pelo chamadas.js; a rede aquece 3 s depois de abrir). Sair da conta: o app apaga
  a cópia do Firestore nativo (terminate + clearPersistence) e as fotos da lista. Fica no site: Notas, rascunhos, "Online
  agora", aba Chamadas. Teste `t-conversas-nativas.mjs` (22, app de mentira). Não testado num celular.
- **TURN e App Check no app (22/12/2026, mesmo PR da lista nativa, sem regra nova; só APK novo + site):** `Turn.java`:
  o motor das ligações nativas usa os servidores TURN do site (função `credenciaisTurn`, POST com o token da conta) quando a
  chave `TURN_LIGADO` do servidor.js chega pelo `ChamadaNativa.config({turn})`; credencial guardada no celular até vencer
  (~4 h, da mesma conta), buscada por trás ao abrir o site e quando uma ligação chega (`Notificador.chamada`); falhou = 10 min
  sem tentar e a ligação segue só com STUN; `criarConexao` nunca espera. `AppCheckNativo.java` + dependência
  `firebase-appcheck-playintegrity`: instala o Play Integrity antes do 1º uso do banco (`LigacaoNativa.disponivel`) só com a
  chave `APP_CHECK_APP` do chamadas.js (false até ele registrar o app — passos em `_regras/APP-ANDROID-LEIA-ME.md`; APK fora
  da Play não passa). Sair da conta apaga a credencial do TURN. `t-ligacao-nativa` confere `turn: false` (19).
- **Atalhos do ícone do app (22/12/2026, mesmo PR #336, só APK novo):** segurar o ícone → Mensagens · Publicar · Flash ·
  Negócios (`res/xml/atalhos.xml`, ícones `drawable/atalho_*.xml` círculo escuro + desenho ciano, textos em strings.xml).
  Todos vão pela `AtalhoActivity` (sem tela, tarefa própria, `taskAffinity=""`, só os 4 destinos fixos): o Android abre
  atalho limpando a tarefa, e assim o site aberto no app não é fechado. Mensagens = lista nativa direto se ela já abriu antes
  nesta conta (`ConversasActivity.podeAbrirSozinha`, prefs `ok_uid`, apagado ao sair) senão `rede.html?aba=mensagens`;
  Publicar = `feed.html?publicar=1`; Flash = `feed.html?novoFlash=1`; Negócios = `negocios.html`.
- **6ª varredura da lista nativa (22/12/2026, mesmo PR #336, só APK novo):** cada ConversasActivity com o seu Handler (com
  um só, estático, o onDestroy da lista antiga apagava os passos da nova — voltar da conversa reabre a lista antes de a
  antiga terminar — e ela parava de atualizar fotos/números); conta do app diferente na abertura = "falhou" (a aba do site
  abre; antes ficava sem nada); finish uma vez só; sem internet, perfil e contagem esperam 1 min para tentar de novo (antes
  a cada linha desenhada); FotosLista: arquivo pelo SHA-256 do endereço (hashCode podia trocar a foto) e foto baixando
  durante o "sair da conta" não volta para o celular (`geracao`); TURN manda a prova do App Check (`AppCheckNativo.prova`)
  quando ele estiver ligado (com "Exigir" a função recusaria).
- **7ª varredura (22/12/2026, mesmo PR #336, só site):** "+" da lista nativa → Nova conversa do site: fechar sem escolher
  ninguém deixava a lista do SITE à mostra; agora reabre a nativa, e escolher alguém faz a conversa contar como vinda da
  lista (fechar ela volta para a nativa). `novaDaNativa`/`aberturas`/`ultimaPedida` em mensagens-app.js (MutationObserver no
  `#painelNova`; iniciarConversaCom fecha o painel e chama abrirConversa na mesma hora). `t-conversas-nativas` 27.
  `t-mensagens-whats` ("avião de papel") e `t-solicitacoes` (3) falham igual no código de antes (testes velhos).
- **8ª varredura da lista nativa (22/12/2026, PR depois do #336, sem regra nova; site + APK novo):** com uma conversa já aberta no
  quadro (ex.: atalho "Mensagens" do ícone), a escolhida na lista só abria depois de 8 s e recarregando: `emCasa("mensagens")`
  é false com `?conversa=` → `noMensagens()` e `ir(k, { manter })` em rede-app.js. A nova toma o lugar da anterior no histórico
  (voltar = lista, não a conversa de antes); `reabrirListaNativa` desiste se outra conversa abriu enquanto conferia a conta
  (`aberturas`); ConversasActivity religa a escuta 10 s depois de um erro (o Firestore encerra a escuta no erro).
  `t-conversas-nativas` 31 (usa firebase-admin para criar a 2ª conversa).
- **9ª varredura do app nativo (22/12/2026, PR depois do #337, sem regra nova; APK novo + site):** (1) **brecha:** ligação atendida
  pelo SITE dentro do app (`EXTRA_CHAMADA`) ligava `setShowWhenLocked` e nunca desligava: o app inteiro (conversas) ficava por cima
  da tela de bloqueio sem senha → `porCimaDoBloqueio(false)` no fim da ligação (`LigacaoServico.desligar` → `ligacaoAcabou`) e
  conferência 45 s depois se a ligação nem começou. (2) Voltar pelos "recentes" com o processo morto repetia a notificação antiga
  (abria a conversa/ligação de horas atrás): `abrirDaNotificacao` no onCreate só sem `savedInstanceState` e sem
  `FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY`. (3) Lista nativa: abas/filtros só refeitos quando mudam (toque se perdia); o toque vale para a
  conversa onde o dedo encostou (`tocada`/`aTocada`), mesmo se a lista mudar de ordem; foto que falha espera 1 min (`FALHOU`).
  (4) rede-app.js: `ir` para outra aba zera `abaAntesNativa`. `t-conversas-nativas` 32 (com banco recém-criado a Nova conversa vem
  vazia: a busca ordena por `ultimoAcesso`, que o seed não põe; rodar outro teste de login antes). (1)–(3) sem teste automático.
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
- **Seletor de fotos do Android no app (22/12/2026, PR depois do #341, sem regra nem função nova; APK novo + site):** 1º item nativo da
  lista. `EscolhaMidia.java` (MainActivity `onShowFileChooser`): campo do site que aceita SÓ foto e/ou vídeo abre o seletor de fotos do
  Android (PickVisualMedia, sem permissão nenhuma; várias = com o número da ordem), com o limite certo; o que aceita PDF/documento, os
  marcados com `data-arquivos` (importar figurinha: os .webp do WhatsApp não aparecem na galeria) e a câmera seguem como antes. O campo
  não diz ao app quantas cabem: a página avisa ANTES por `HFNativo.escolha(quantas, arquivos)` (app-nativo.js, no clique do campo; vale
  para uma escolha só) lendo **`data-max`**: campo novo com `multiple` deve pôr `dataset.max` antes do `click()` (Diário `vagasFotoPub`,
  Flash, Comunidade já põem). Celular antigo: módulo do Google Play (manifest ModuleDependencies) ou os arquivos. As fotos tiradas pela
  câmera do sistema saem da pasta do app depois de 1 dia. Junto: desistir de "Trocar imagem" no Texto fazia a próxima foto trocar a
  anterior (evento `cancel`). `androidx.activity` declarada no build.gradle (sem isso compila contra uma versão velha). Testes
  `t-escolha-midia.mjs` (partes diario | flash | chat | antigo | navegador, dá para rodar juntas) e `EscolhaMidiaTest.java`
  (`./gradlew testDebugUnitTest`). Não testado num celular.
- **Áudio, emojis, localização e perfil pelo chat; Notas como ferramenta (22/12/2026, prints do dono, PR depois do #351, sem regra nem função nova; APK
  novo + site):** **Áudio:** travado/pausado = gavetinha de 2 linhas (`.composer.gaveta`); arrastar para baixo ou para a esquerda e soltar descarta; voltar do
  celular pergunta. No app grava pelo celular (`GravadorPlugin.java` + `gravador-nativo.js`, mesma "cara" do MediaRecorder; .m4a; cada pausa fecha um pedaço
  e no fim junta; `GravacaoServico` segura o microfone com a tela apagada); falhou = grava pela página. **Localização ao vivo:** no app quem manda é o
  `LocalVivoServico.java` (plugin `LocalVivo`; continua com a tela apagada, notificação com "Parar"; item com `nativo: true` em `hf-local-vivo-<uid>`, a
  página volta a mandar se o serviço caiu); cartão diz "Encerrado às", "Sem sinal há N min" (3 min sem posição) e não oferece "Ver ao vivo" depois do fim.
  **Perfil pelo chat** (`usuarios.html?perfil=`): `html.hf-outro-perfil` esconde o seu até o da outra pessoa abrir; vindo do site, fechar = `history.back()`.
  **Painel de emojis:** altura do teclado (`hf-altura-teclado`), grande = 62% da tela, rolar não aumenta; categorias em cima, `.pe-base` embaixo (lupa, abas,
  apagar/`#peNovo`); segurar = tom de pele (`hf-emoji-tom`). **Notas:** visões Notas | Tarefas | Agenda (`.nt-visoes`, `?ver=tarefas|agenda`), assistente do
  dia (`pintarPainel`), tarefa com dia próprio ("14/11", `diaDaLinha`), selecionar várias (segurar), menu `#ntMenu` (ordem, lista/grade, pastas, arquivo,
  lixeira, baixar tudo), editor com desfazer/refazer, Organizar (`ORGANIZAR`, regras no aparelho, não é IA) e versões anteriores (`-versoes`, só neste
  aparelho). Painel de emojis e Notas em NATIVO não foram feitos (duas telas para a mesma coisa; nada a ganhar em velocidade). Testes `t-chat-gaveta.mjs`
  (audio | nativo | painel | perfil | vivo) e `t-notas-pro.mjs`. Nada testado num celular.
- **Notas, Suporte e cartão da ligação (22/12/2026, prints do dono, PR depois do #347, sem regra nem função nova; só site):** cartão da ligação SEM
  ✓/✓✓ (na conversa e na lista): o "entregue" só chega com notificação de mensagem e a ligação não manda essa. Suporte com a ponte
  (`icone-192.png`; `logo.png` antiga saiu do site, fica só `email-logo.png` nos e-mails). **Notas:** campo cortado (altura medida fora da
  tela dava 0); preto dentro do Mensagens (`:root.embutido`); marcar tarefa no cartão marcava a LINHA ERRADA quando a nota não tinha título
  (`desenharTexto(..., desloc)`); tocar no texto da tarefa abria a nota e desfazia a marca; nota apagada de vez em outro aparelho voltava
  (`n.nuvem` + só com resposta do servidor); abrir e fechar não muda mais a data (`retrato`). Abrem do aparelho sem esperar a conta
  (`uidPai`, 1,8 → 0,9 s num celular simples; `_testes/_medir-paineis.mjs`). **Suporte:** cada chamado guarda a sua resposta (ia para o
  errado); sem conexão avisa e oferece "Tentar de novo". Notas/Suporte em nativo NÃO: a 2ª abertura já leva ~0,1 s ou menos. `versoes.py` 14 s
  (guarda o HEAD). Teste `t-notas-suporte.mjs` (notas | suporte | ligacao).
- **15ª varredura, a ponte entre o site e o app (22/12/2026, PR depois do #345, sem regra nem função nova; APK novo + site):** (1) **ligação
  muda com o app no fundo:** `receber()` (chamadas.js) apagava a notificação que tocava logo na 1ª linha, e o app achava que já estava
  tocando. Agora a página só tira a notificação quando a tela dela aparece (`tirarNotif`) ou ao atender; na nativa quem cuida é o app.
  **Não chamar `limparNotifNativa` com a página escondida.** (2) App aberto e a página sem tocar (carregando, travada, sem conexão): em 4 s
  o app toca sozinho (`Telefonia.conferirPagina`; a página dá sinal por `recebida` ou `limpar("chamada-ID")` = `paginaCuida`). (3)
  Internet lenta: ligar e receber não esperam mais o app ficar pronto (`nativaLogo`, 4 s e 2,5 s; antes ~8–10 s). (4) Dois toques em
  "Ligar" apagavam a marca da ligação que saía (`saindoApp`, `ligarPeloApp`). (5) Navegador com a rede aberta: "Atender" na notificação não
  fazia nada e tocar numa mensagem trocava um quadro (sw.js: só janelas `frameType !== "nested"`, `hf-atender` para todas com
  `navigator.locks`). (6) `usuarios.pushTokens` era regravada da cópia lida pela página e tirava outro aparelho da lista: agora em
  transação (`mudarAparelhos` em push.js) — **nunca gravar pushTokens a partir de `dados`**. Teste `t-ligacao-fundo.mjs` (partes fundo |
  toque | lenta | navegador | aparelhos). O item 2 não tem teste automático; nada testado num celular.
- **14ª varredura do app nativo (22/12/2026, PR depois do #343, sem regra nem função nova; só APK novo):** (1) **app fechando sozinho ao
  desligar** no instante em que a ligação conecta: `stopService` com um `startForegroundService` ainda no caminho derruba o app;
  `LigacaoServico.noCaminho` conta os pedidos e, havendo um, ele mesmo encerra ao chegar. Ligar o serviço SEMPRE por `pedir`. (2)
  **Atender com o app no fundo** (fone/carro): o Android 14+ recusa o microfone ao serviço e ele parava sem aparecer = app fechado; agora
  fica com o tipo "ligação" e `completar` (EmLigacaoActivity.onResume) pede o que faltou. (3) **Foto de perfil gigante** fechava o app de
  quem recebia a notificação: `Notificador.reducao` mede antes de abrir. (4) A página no fundo e o aviso do servidor vendo a mesma
  ligação recomeçavam o toque (`Telefonia.jaTocando`). (5) Foto que demorava voltava a notificação "Em ligação" para "Chamando…".
  Teste `NotificadorTest.java`. Não testado num celular.
- **13ª varredura do app nativo (22/12/2026, PR depois do #342, sem regra nem função nova; APK novo + site):** (1) **"Câmera" abria o
  gerenciador de arquivos** (chat, selfie da verificação, figurinha): do Android 11 em diante o app só enxerga a câmera do celular se o
  manifest declarar `IMAGE_CAPTURE`/`VIDEO_CAPTURE` em `<queries>` (o Capacitor usa `resolveActivity`). Abrir outro app por
  `resolveActivity` = declarar em `<queries>`. (2) **Foto HEIC** (alta eficiência da Samsung/Xiaomi, iPhone): a página do app não abre;
  `EscolhaMidia.emJpeg` converte para JPEG (até 4096 px, Android 9+) antes de entregar, em qualquer campo de arquivo (`comJpeg` embrulha
  os que seguem pelo Capacitor). (3) `data-arquivos` agora pede `OPEN_DOCUMENT` (o pedido comum de imagem abre a galeria nos Androids
  novos, sem a pasta de figurinhas do WhatsApp). (4) Notificação da conversa aberta que chegou com uma janela do Android por cima
  (galeria, permissão) sai no `onResume`. (5) Ligação cruzada: a chamada de que desisti enquanto ainda gravava saía "cancelada"
  (avisava "chamada perdida"); agora "encerrada". (6) Fotos tiradas/convertidas saem do celular ao sair da conta
  (`EscolhaMidia.limpar`). (7) Diário copia as fotos para a memória na escolha. Não testado num celular.
- **Mensagens com UM modelo só + Configurações em páginas (22/12/2026, PR #344, sem regra nem função nova; site + APK novo):**
  print dele: tocar na aba abria a lista nativa (ConversasActivity), deslizar mostrava a do site. **A lista nativa foi APAGADA (NÃO
  refazer):** não tinha Notas, Chamadas, Suporte, Configurações, barra de baixo nem o gesto, e a do site já fica carregada na rede. As
  notas acima sobre lista de conversas nativa/`MENSAGENS_NATIVAS` valem só como história; o atalho "Mensagens" do ícone abre a aba do
  site. **Configurações do Mensagens:** `#cfgInicio` (menu com o valor de agora, `pintarResumosConfig`) e `.cfg-pag[data-pag]`
  (`PAGS_CONFIG`: notificacoes, quem, privacidade, aparencia, conversas, atendimento, dicas); `abrirPagConfig(k)` = 1 passo no histórico
  (`state.cfgPag`). Notificações: chave do push (push.js) e, só no app, ajustes do Android (`HFNotif.ajusteNotif({canal})`, tela cheia,
  janelinha; app antigo mostra só o que sabe). "Mostrar o texto na notificação" agora vale com o app/site fechado (`HFNotif.texto`,
  sw.js cache `hf-pref-1`). `configuracoes.html#notificacoes` abre a folha das categorias. Teste `t-config-mensagens.mjs` (partes 1–4).
- **Varredura dos envios do chat e das Configurações do Mensagens (22/12/2026, PR depois do #345, sem regra nem função nova; só site):**
  (1) **Pix "50.00" virava R$ 5.000,00** (o teclado de números de muitos Androids só tem ponto): `valor-br.js` `valorBR(texto)` (NaN = não é
  valor; quem chama avisa) é o ÚNICO jeito de ler dinheiro digitado; usado no Pix, presentes, troco, rateio da Comunidade e no painel (texto
  ilegível virava 0 = plano de graça na hora). (2) `pix.js`: CPF e CNPJ com dígitos conferidos; CPF com 9 no 3º número era lido como celular.
  (3) **Cartão de localização no polo (lat −90) travava o chat e o Flash de quem recebia** (laço sem fim no mapa): latitude presa em ±85;
  `linhaSegura` = mensagem que não dá para desenhar vira aviso, sem derrubar a conversa. (4) Cartões (Pix, local, endereço) vão para a conversa
  em que foram abertos e, sem internet, a janela fecha e eles esperam na conversa (`semPrender`). (5) Localização: fechar antes de o mapa
  carregar deixava o GPS ligado; ao vivo cujo cartão não foi = para de compartilhar. (6) Avaliação pelo menu ⋮: uma por negócio a cada 24 h; só
  com negócio no ar. (7) Anexar: só meus negócios no ar e não pausados; "Fazer pedido" só se a pessoa tem negócio. (8) Vídeo do chat com
  andamento de verdade e motivo do erro (`subirVideo`/`erroVideo`). (9) `copiar.js` `copiarTexto` (com reserva sem a área de transferência).
  (10) Configurações: Arquivadas/Restritas/Solicitações vindo da aba Chamadas não mostravam nada; voltar do Suporte cai nas Configurações;
  "Restaurar padrões" ligava de novo o "digitando" e o texto da notificação; respostas rápidas por conta (`hf-chat-respostas-<uid>`).
  Não existe envio de PDF/documento no chat (pede regra nova no Firestore e no Storage). Teste `t-chat-envios.mjs` (partes 1 a 4).
- **2ª varredura dos envios e das Configurações do Mensagens (22/12/2026, PR depois do #346, sem regra nem função nova; só site):** Notas do
  cliente (⋮ da conversa) abriam pela lista do começo (300 primeiras, sem o que mudou em outro aparelho): podiam vir em branco e salvar
  APAGAVA a anotação antiga → `abrirNotas` lê o documento na hora e não abre se não der para ler. Mapa com longitude absurda (link
  `feed.html?local=` montado de propósito) travava a página: `mapaEstatico`/`mapaDoLugar` prendem lat ±85 e lng ±180. Atendimento não
  relê enquanto está salvando. Arquivadas/Restritas/Solicitações esperam o "voltar" do painel acabar. Chave Pix salva sem travar offline;
  `pix.js` aceita o CNPJ novo com letras (só na chave Pix: o CNPJ do perfil de negócio continua 14 números, regra). Teste: parte 5 do
  `t-chat-envios.mjs`. `t-flash-atividade` (lugar) e `t-explorar-alta` (2) falham igual no main (telas que mudaram).
- **Anexar, menu ⋮ e Pix do chat em gavetas (22/12/2026, PR depois do #348, sem regra nem função nova; só site):** prints dele. **Pix abria vazio:**
  a janela esperava o servidor para desenhar; agora `abrirPix(conv)` (uma janela só; sem `conv` = Configurações → Chave Pix) usa a chave já lida com a
  conta (`pixConta`/`pixCerto`, `guardarPixLido`) e relê por trás: sem chave = convite "Criar meu cartão de Pix" → formulário → valor e enviar; com chave
  = a chave + Alterar, valor, enviar; não leu = "Tentar de novo". Remover fica em Alterar. **Menu ⋮** (`opcoesConversa`): no celular (≤820 px) gaveta com 4
  atalhos (Perfil, Pesquisar, Silenciar, Arquivar) e cartões; no computador, o menu ao lado do botão. Pix é um item só (eram dois). **Anexar**: Enviar ·
  Pagar e pedir · Negócios (linhas) · Help. `abrirOpcoes(titulo, ops)`/`linhaOpcao` = escolhas em gaveta (classificar, avaliação, respostas rápidas):
  usar isto, não o `#menuMsg`. Toda gaveta (`abrirGaveta`) acompanha o dedo (`arrastarParaFechar`; `data-sem-arrastar` tira). Ação que abre outra
  janela passa por `depoisDoMenu`. Localização encerrada: "Ver o último lugar". Sem endereço salvo: botão que abre `configuracoes.html#endereco`. NÃO refazer
  em Java (seriam dois modelos de novo). Testes `t-gavetas-chat.mjs`, `t-config-pix.mjs`.
- **Mensagens de quem tem negócio (22/12/2026, PR depois do #350, sem regra nem função nova; só site):** **Classificar conversa agora é só de quem classifica**
  (`usuarios.classConversas {conversa: {t, de, em}}`, até 300; `assuntoDe(dados)` usa ela enquanto `chaveContexto` for o mesmo: pedido novo de outro assunto
  manda de novo); antes gravava em `conversas.contexto` e mudava a aba da outra pessoa. `contexto` só muda quando o cartão do negócio é ENVIADO
  (`contextoPendente` → `publicarMensagem(..., contexto)`; `mandarMensagem` do rede.js também grava em conversa que já existe): antes, abrir e desistir
  mudava a conversa, e pedido feito pela prévia dentro do chat caía em Pessoal. Título do assunto = `tituloAssunto(dados, tipo)` (a avaliação saía com o
  título do negócio da outra pessoa). Busca da lista vale nas duas abas. Aba Negócios aparece/some na hora (`hf-tem-negocio-<uid>` gravado pelo
  negocios.js, evento storage). Atendimento: ausência com data vencida aparece desligada (bloqueava salvar) e horário que passa da meia-noite
  (`viraNoite`, 18:00-02:00). Notas do cliente salvam ao voltar (`salvarNotasCliente`). Teste `t-negocio-chat.mjs` (partes 1, 2, 3; a 1 e a 2 não rodam juntas).
- **"Trocar foto" com opções (22/12/2026, PR depois do #351, sem regra nem função nova; só site):** print dele da galeria do Android. A galeria que
  abre JÁ é a nativa e o app não consegue desenhar por cima dela (galeria própria exigiria a permissão ampla de fotos, que a Google Play
  restringe: não fazer). Antes dela agora vem a gaveta "Foto de perfil": Ver · Tirar foto (só no toque) · Escolher da galeria · Remover, em
  Configurações do Mensagens (`abrirOpcoesFoto`, `#cfgCameraFoto`) e no Perfil (Editar e lápis da foto grande, `#edCameraFoto`). O perfil público
  grava antes da conta (recusado = nada muda pela metade). Teste `t-foto-opcoes.mjs`.
- **5 varreduras do Mensagens (22/12/2026, mesmo PR #352, sem regra nem função nova; só site):** (1) `voltar.js` (todas as páginas): fecharam duas
  janelas de uma vez e abriu outra (seleção + menu → Classificar) = o 1º voltar do celular não fazia nada; `abriu` agora desfaz os passos que sobram.
  (2) **Sem internet o Firestore não dá erro: a busca vem VAZIA da cópia do aparelho.** A aba Negócios sumia e o Pix dizia "você ainda não tem";
  `semResposta(snap)` (vazio + fromCache = não sei). Usar isso sempre que "vazio" mudar algo na tela ou for guardado. (3) Dois toques na mesma
  opção de gaveta faziam a ação duas vezes (`umaVez`). (4) Bloquear/Restringir sem internet não respondiam (`semEsperar`; o bloqueio vale já no
  aparelho). (5) Bloqueada ou solicitação não aceita: o ⋮ não oferece Pix, respostas rápidas nem avaliação (`semEscrever`). (6) Classificação feita
  em outro aparelho aparece ao voltar para a tela (`relerClassificacao`, com a conferência de 10 min do negócio). Teste `t-varredura-chat.mjs` (1 a 4).
- **Varredura depois do #352 (22/12/2026, sem regra nem função nova; só site):** sem internet e sem a cópia no aparelho, **Meus negócios dizia "Crie seu
  primeiro perfil" a quem já tem**, e criar de novo gravava por cima do antigo. Agora mostra "Não deu para carregar" (`pintarFalha`) e, ao criar, confere
  se o perfil já existe (outro aparelho/aba) antes de gravar. O mesmo aviso no Perfil (publicações, `postsSemResposta`; negócios e números ficam os de
  antes) e na lista do Mensagens (`conversasSemResposta`). Teste: parte 5 do `t-varredura-chat.mjs`.
- **Segurança sem internet (22/12/2026, PR depois do #355, sem regra nem função nova; só site):** (1) **Consultar IMEI/placa sem internet respondia em verde "Nenhuma
  ocorrência"** (e guardava "sem alerta"): agora "a consulta NÃO foi feita"; o mesmo na busca de anúncios do veículo roubado. (2) **Help sem internet ficava preso em
  "Enviando..."** (a gravação esperava numa fila): `enviarHelp` lança `sem-rede` com o id e `helpSemRede` (alertas.js) diz que NÃO saiu, põe à mão os telefones e o SMS com o mapa e
  tenta sozinho até sair (mesmo id, não duplica). (3) `socialDaRede`: sem resposta em 6 s vale a última lista do aparelho (`hf-help-social-<uid>`; o servidor confere). (4) **Rede de
  Help salva sem ninguém no Social gravava `social: []` e quem entrasse depois nunca recebia o Help** (mesmo com internet): lista vazia agora só vale com `help.semSocial` (a pessoa
  desmarcou todos). (5) Mudar a Rede dentro da tela do Help vale para o pedido aberto. Listas (pets, veículos, ocorrências, presentes, pedidos, rascunhos, conexões) dizem "não deu
  para carregar". Lista nova: usar `semResposta(snap)`/`vazioRede` (entregas-comum.js). Teste `t-sem-rede.mjs` (consulta | help | rede | listas).
- **Mensagens e Chamadas abrindo na hora (22/12/2026, PR depois do #353, sem regra nem função nova; só site):** relato dele ("demorando pra carregar"). Medido
  (`_testes/_medir-msgs.mjs`, celular 4x mais lento + 4G, 40 conversas): Mensagens 2,2 → 1 s, vindo do Diário 4,8 → 1,8 s, Chamadas 2,1 → 0,2 s. Causas: o
  nome de cada pessoa era UMA leitura e a lista esperava todas (agora `perfisDaLista`, em lote pelo `docsPorIds`, que ganhou `aoAtualizar`; **não voltar a
  chamar `obterPerfil` em laço**); Chamadas lia até 100 documentos a cada visita. Agora a última lista de cada uma fica no aparelho (`hf-lista-msgs-<uid>`,
  `hf-lista-cham-<uid>`, em cache-msgs.js: `lerLista/guardarLista/apagarListas`) e aparece antes de o Firebase abrir; as chamadas pedem só o que é novo
  (`chamadasDesde`; tudo de novo 1×/dia) e guardam sem oferta/resposta. As listas somem ao sair da conta e em "Apagar as cópias". Lista desenha 60 conversas
  por vez (as outras entram ao rolar), número de não lidas só das 40 mais recentes, redesenho juntado (`pedirLista`). Na rede o Mensagens carrega logo depois do
  Diário (antes vinha a Comunidade). Também: "Nenhuma conversa ainda" aparecia antes de o servidor responder em aparelho sem cópia; Chamadas sem resposta
  diz "Não deu para carregar". Teste `t-abrir-rapido.mjs`. Emulador muito usado fica lento e dá falha falsa (t-chat-bugs3 8): reiniciar.
- **Varredura das regras, item 1 (22/12/2026, PR #359, regras PUBLICADAS por ele em 22/12/2026; 9 partes, 1299 testes):** pedido dele: "um de cada,
  com análise bem detalhada" → um item por PR, na ordem de `_regras/REGRAS-PENDENTES.md` (8 itens provados no emulador; **não escrever os furos abertos em
  arquivo do repositório, que é público**). Conversa: resumo, `atualizadoEm`, `contexto`, `mensagemFixada` e `falaram` só por quem pode mandar mensagem agora
  (`podeEscrever`: e-mail, sem sanção, solicitação aceita ou pendente sua); hora sempre a do servidor; conversa nova nasce com resumo vazio; marcas só
  data/sim-não/nada (`minhaMarca`); fixada tem que existir e bater com o texto (`fixadaOk`); editar e reagir não valem com bloqueio ou suspensão.
  **Atenção: a versão minificada gasta MAIS expressões que o `firestore.rules`**: passou no arquivo e estourou 1.000 na publicada. Rodar SEMPRE o testes-regras nas
  duas (`node testes-regras.mjs ../_regras/firestore-publicar.rules`) e passar `mudou()` pronto por parâmetro (`conversaMudaOk(m, d, a)`).
- **Salvar sem internet, vitrines e Reclamações (22/12/2026, PR depois do #356, sem regra nem função nova; só site):** gravação direta no banco sem internet nunca responde: o botão
  ficava em "Salvando..." para sempre e quem fechava e repetia mandava duas vezes. `gravar-rede.js` `gravarNaRede(() => fb.setDoc(...), toast)`: sem internet nem começa (erro com
  `.semRede` e a mensagem pronta; o formulário continua como estava); lenta = avisa aos 8 s. **Usar em toda gravação direta nova que prende um botão.** Ligado em pet, pet perdido/achado,
  Rede de Help, denúncia, endereço, Comunidade, comentário, caixa de perguntas, editar/publicar texto, rascunho, responder flash, destaques, memória, pedido do Social e Meu diário.
  **Reclamações** diziam "Fulano não tem reclamações"/"Ótimo sinal" sem conexão (é o que se consulta antes de contratar): agora "Não deu para carregar" (`incertas`). Vitrines idem
  (`semServidor`, carrega sozinha quando a internet volta). Teste `t-sem-rede.mjs` partes vitrine e gravar.
- **Solicitação de mensagem só com mensagem (22/12/2026, PR depois do #355, MUDA 1 REGRA — não publicada; 9 partes, 1267 testes):** relato dele: abrir o chat e
  sair já mandava a solicitação. A conversa era gravada ao ABRIR; pior, quem abria o perfil pessoal e depois pedia pelo negócio da mesma pessoa caía como solicitação,
  sem aviso ao dono. Agora `garantirConversa(..., { soAbrir: true })` não grava nada quando seria solicitação (`nova`); ela nasce com a 1ª mensagem (`porCriar`/
  `criarSeNova` em mensagens-app.js: chamar ANTES de subir arquivo ou gravar algo da conversa). **Botão novo que só abre o chat = usar `soAbrir`.** As vazias antigas não
  aparecem para quem recebe (`semMensagem`); escrever nela vale como aceitar (`aceitaAoEscrever`). Quem recusou via o campo e nada saía: agora "Você recusou esta
  solicitação · Aceitar" (só isto depende da regra nova `pedidoMudaOk`: recusado → aceito por quem recebeu). Teste `t-solic-abrir.mjs`.
- **Varredura das regras, item 2: Help e pets (22/12/2026, PR #360, MUDA REGRAS e as funções help e horaCerta — não publicadas: ele disse "publiquei" com o PR ainda aberto, ou seja, publicou o main sem isto; 9 partes, 1322 testes):**
  conversa de serviço (`servicoOk(sv, p, outro)`): fala-se com o DONO do pedido, do pet perdido ou do aviso; no Help, quem pediu também fala com quem ajuda e com os
  avisados. Help "perto" só para e-mail confirmado e conta sem suspensão; quem foi bloqueado não abre o pedido (na lista por região a regra não consegue conferir:
  o site esconde com `escondido`). Conta suspensa pede ajuda, mas não aceita ajudar (help.js `aceitar`). **Status novo `expirado`**: a horaCerta encerra o Help aberto há mais de 3 h
  (`expirarSos`, 10 min de folga); antes o nome e o lugar ficavam abertos. Pet: `perdidoLocal`/`perdidoEm`/`criadoEm` conferidos. Animal encontrado que a moderação removeu
  não volta nem abre para os outros. "É o meu!" agora chega direto a quem encontrou (ia como solicitação).
- **Varredura das regras, item 3: limite diário (22/12/2026, mesmo PR #360, MUDA REGRAS — não publicadas; 9 partes, 1345 testes com os arquivos do #362):** `ritmo/{uid}` ganhou `ultimoItem` (mensagem =
  "conversa/id", o resto = id) + `itemEm` (agora): a regra `ritmoOk(tipo, item)` só aceita o item escrito ali. Quem grava é o `comRitmo` (o 1º item do lote na coleção do tipo; com as
  regras de antes cai sozinho no contador antigo). **Gravação nova que conta no limite = UM item por `comRitmo`.** O resumo da conversa (`ultimaMensagem`, remetente, `atualizadoEm`) vai no
  MESMO envio da mensagem (`resumoComMensagem`; editar a última só corrige o texto). O site antigo vale até **06/01/2027** (`ritmoAntigoVale`), depois fecha sozinho; `horaCerta` precisa
  estar publicada com o ritmo.js novo antes disso. Testes: `HF_ESTRITO=1 node testes-regras.mjs` = depois da data (rodar os dois modos, nas duas versões); `t-limite-diario.mjs`.
  **Próximos:** item 4 (ligações) e, pedido dele, a lista do Help "perto de você" pelo servidor (item 9 da `REGRAS-PENDENTES.md`).
- **Receber o "Compartilhar" de outros apps (22/12/2026, PR depois do #359, sem regra nem função nova; APK novo + site):** último item nativo da lista.
  Galeria, navegador, YouTube → Compartilhar → Help Floripa. `CompartilharActivity.java` (cartão "Preparando…" com Cancelar) copia tudo antes de fechar (a
  permissão do outro app acaba com a tela) para `cacheDir/recebido/<id>` (`Recebido.java`: até 10 itens, vídeo 200 MB, texto 4.000; HEIC/RAW → JPEG;
  miniaturas) e abre `compartilhar.html?id=`: Conversas recentes (lista guardada no aparelho, sem leitura) · Enviar em uma conversa · Publicar no Diário ·
  Novo flash. A página escolhida recebe `?recebido=ID` e lê em pedaços pelo plugin `Recebido` (`recebido.js`; apaga a cópia depois de ler). **Nada sai sem a
  pessoa enviar.** Só `content://` de OUTRO app (`Recebido.aceita`: um app mal-intencionado poderia apontar para um arquivo nosso). Mensagens: `anexo.lista`
  (vários arquivos numa barrinha só, na ordem, "Tentar de novo" sem repetir), `faixaRecebido` "Enviar 3 fotos para quem?"; voltou da conversa sem enviar =
  continua esperando a escolha e não vira rascunho. Diário: `abrirCompositorCom` (publicação não terminada → pergunta; a de antes vai para os Rascunhos).
  Sem estar entrado: passa pelo login e volta (as cópias só saem numa saída de conta de verdade, `HFNotifPlugin.sessao`). Em ligação feita pela página: avisa e
  não abre (encerraria a ligação). PDF não entra (o chat não envia documento). Fora: sugerir pessoas direto na folha do Android. Testes `t-compartilhar.mjs`
  (partes; as de vídeo com STORAGE=1) e `RecebidoTest.java`. Não testado num celular.
  Compilar aqui: o repo.maven.apache.org responde 429; usar o espelho do Google em `~/.gradle/init.d` (`maven-central.storage-download.googleapis.com/maven2/`).
- **Arquivos no chat e anexos/comentários nas Notas (22/12/2026, PR depois do #361, MUDA REGRAS — não publicadas; 9 partes, 1313 testes; deploy JUNTO de
  `arquivos,conferirArquivoEnviado,suporte,planos`; APK novo):** pedido dele ("todo cuidado com malware"). O arquivo vai direto para a função **`arquivos`**
  (documentos.js `enviarArquivo`, base64 por XHR com andamento) e **só ganha link depois do exame** (`functions/exame-arquivo.js`, sem dependências): lista fechada
  pdf/docx/xlsx/pptx/txt até 20 MB; recusa JavaScript, abrir programa, arquivo embutido, formulário que manda para fora, macro, ActiveX/OLE, DDE, modelo/imagem buscados
  em outro site, entidade XML, ZIP adulterado, bomba e o que não dá para abrir (inclusive disfarçado em código ou em partes comprimidas). **NÃO é antivírus**: não
  reconhece vírus conhecido nem golpe no texto (antivírus de verdade = serviço pago, decisão dele). Guardado em `documentos/{uid}/{id}` (só o servidor grava; a versão
  ANTIGA da `conferirArquivoEnviado` apagaria os Word/Excel: publicar juntas), sempre baixa como anexo. Coleções `documentos/{id}` (id = o da MENSAGEM; regra
  `documentoOk` compara dono, conversa, link e nome), `documentos_uso`, `documentos_bloqueados/{sha256}`. Limites: 100 arquivos e 500 MB por dia, 3 perigosos
  = envio pausado no dia (registro no painel), 1 GB nas Notas. Solicitação não aceita ou bloqueio = não manda. Moderação: "Bloquear este arquivo" na denúncia apaga todas
  as cópias. PDF do suporte e comprovante passam pelo mesmo exame (`pdfPerigoso`). **Notas:** `anexos` (até 20: foto, áudio até 10 min, arquivo; sem vídeo) e
  `comentarios` (até 100, com data) na nota; `notas-anexos.js` guarda no aparelho (IndexedDB `hf-notas-anexos`) e sobe quando há internet; sem as regras novas a nota sobe sem
  eles (`faltou`) e completa depois. O arquivo só é apagado quando nenhuma nota usa (`soltarAnexos`). Conversa → segurar a mensagem → "Guardar nas Notas" (cópia própria).
  "Compartilhar" do Android aceita os documentos e tem "Guardar nas Notas". Corrigidos junto: nota aberta mostrava a lista por trás (fundo 9% transparente); voltar/Esc
  numa janela por cima fechava a nota toda. Nada testado num celular. Testes `t-exame-arquivo`, `t-arquivos-servidor`, `t-arquivos-tela`.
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
- **Galeria e câmera do app, Como chegar no chat, localização e endereço (23/12/2026, prints do dono, PR depois do #363, sem regra nem função nova; APK
  novo + site):** ele pediu DE NOVO a galeria própria: feita (substitui a decisão de 22/12 de não fazer). `GaleriaActivity.java` e `CameraActivity.java`
  (CameraX 1.7) abertas pelo `EscolhaMidia` em TODO campo de foto/vídeo do site; permissão negada, câmera que não abre ou app compilado com
  `HF_SEM_GALERIA=1` = seletor/câmera do Android. A permissão de fotos está em `src/galeria/AndroidManifest.xml` e exige declaração na Play (pode ser recusada).
  Campo de câmera novo: `capture="user"` abre a da frente; `data-max-mb` limita o vídeo. **Prévia da câmera em `ImplementationMode.PERFORMANCE`** (no outro
  modo os botões paravam de se redesenhar). Chat: Galeria até 10 de uma vez. **Como chegar** (`percurso.js` `abrirPercurso`, `.pcr-`): caminho, tempo, passo a
  passo e Acompanhar dentro do app; rotas grátis com uso limitado (OSRM/FOSSGIS; Mapbox quando houver token); sem rota diz "linha reta", nunca inventa tempo.
  Página nova que usar: liberar os 2 servidores na CSP (hoje só mensagens.html). **Localização ao vivo:** o cartão nascia ativo (e a cópia do aparelho dizia "Ao vivo" de algo
  encerrado): `ouvirLocalVivo` passa `{certo}` e só é ativo depois do servidor. "Ver ao vivo" não fechava com o voltar (tela em CAMADAS precisa tratar o Esc).
  **Endereço:** esperava o servidor calado e mandava para Configurações quem não tem; agora abre na hora, busca ali e guarda o ponto (`usuarios.endereco.ponto`).
  **Botão aceso depois do toque:** celular com caneta diz ter hover: `:hover` SEMPRE dentro de `@media (hover: hover) and (pointer: fine)`.
  **Dá para testar o app AQUI:** `sdkmanager "emulator" "system-images;android-33;aosp_atd;x86_64"`, `ANDROID_I_WANT_MY_TCG=yes emulator -accel off -no-window`, `adb root` e
  `setprop debug.hwui.drawing_enabled 1` (sem isso a tela sai preta); lento, e a página (WebView) cai: serve para as telas nativas. Testes `t-percurso.mjs`,
  `t-escolha-midia.mjs fotos`, `medir-chat.mjs`. Com regras ANTIGAS no emulador, rodar o seed antes (o contador gravado pelas novas faz tudo ser recusado).
- **"Como chegar" nas Vitrines/Explorar e começo nativo do Flash e do Publicar (23/12/2026, PR depois do #364, sem regra nem função nova; APK novo + site):**
  `como-chegar.js` `comoChegar(link, {lat, lng} | {endereco, geo, perto})` liga o percurso.js no perfil do negócio, na página de lugar do Explorar, no Flash e
  no Help; endereço sem ponto é procurado e só vale a até 3 km do `geo` (60 km da cidade); não achou = pergunta se abre o Google Maps. Página nova que usar:
  liberar rotas e mapa na CSP (`t-como-chegar.mjs csp`). `.pcr-tela` z 9050 (o perfil do negócio é 9000); tela da ligação 9600 e pílula 9610 (ficavam atrás do
  perfil). **Começo nativo:** `criar-nativo.js` + `CriarPlugin.java`/`Criar.java`: "+" (`novaPublicacao`), "Seu flash" (`novoFlash`), atalhos e gesto abrem a
  GaleriaActivity/CameraActivity com a barra Publicação · Flash · Texto · Enquete (extra `criar`; no Flash, "Aa Só texto" e "Rascunhos"); limites em
  `Criar.porQueNao` (4 fotos / 10 fotos / vídeo sozinho); os arquivos vêm pelo `Recebido` (`copiarNossos`). Sem permissão ou app antigo = caminho do site.
  Publicação não terminada = o "+" vai direto ao formulário. Câmera com temporizador 3/10 s; no Flash fotografa em 9:16. **O editor do Flash (figurinhas, texto,
  filtros) e o formulário de publicar continuam os do site, de propósito:** refazer em Java daria dois modelos. Com o app, a câmera de dentro do criador também
  é a nativa (os filtros entram depois da foto). Testes `t-como-chegar`, `t-criar-nativo`, `CriarTest.java` e, num Android, `CriarNoAparelhoTest.java`.
- **Lista do Help "perto de você" pelo servidor (23/12/2026, PR depois do #365, MUDA 1 REGRA e a função `help` — não publicadas; 9 partes, 1345 testes):** ação
  **`perto`** {lat, lng, raio 2|5|10|25} (functions/help.js): confere e-mail, suspensão e bloqueio nos 2 sentidos e devolve só {id, tipo, texto, 1º nome, situação, km, em} (sem uid nem o ponto
  exato; o pedido aberto continua pelo `get` da regra). Limites: 40 regiões por dia (`servidor_limites.helpCel`) e 30 por minuto (na memória de cada cópia). Raio de 25 km agora pega também a célula de
  cima/baixo (faltavam pedidos a mais de ~19 km ao norte/sul). Site: `sos-perto.js` `sosPerto(pos, raio)`, relê a cada 20 s com a tela à mostra; a faixa do Mural usa (guardado 3 min na aba). A leitura direta por
  região vale só até 06/01/2027 (`ritmoAntigoVale`), também como reserva se o servidor cair. Teste `t-help-perto.mjs` (servidor | tela).
- **Varredura das regras, item 4: Ligações (23/12/2026, PR depois do #366, MUDA REGRAS — não publicadas; 9 partes, 1368 testes; deploy de `ligacao`, `pushChamada`,
  `pushChamadaPerdida` e `apagarConta`; sem app novo):** só liga quem tem e-mail confirmado e não está suspenso; pelo chat da equipe, só quem ainda é da equipe. **Limite de
  ligações SEM RESPOSTA** (`functions/limite-ligacoes.js`, documento `servidor_ligacoes/{quemLiga}`: 12 para a mesma pessoa em 15 min, 40 no total em 1 h; atendida zera): o
  servidor conta, a regra `podeLigarAgora` recusa e o site diz quanto falta (`motivoRecusa`); passou por app modificado = o servidor grava "perdida" sem tocar nem avisar.
  Números escolhidos por mim. Quem ligou não grava recusada/ocupada, quem recebe não grava cancelada; atender só até 3 min; oferta/resposta com o tipo certo. No fim da ligação o
  servidor apaga oferta, resposta e `candidatos` (tinham o IP dos dois): **não ler esses campos numa chamada terminada**. Ligações de antes de publicar continuam com eles. No app nativo a recusa
  aparece como "Não foi possível ligar agora". Testes: vários seguidos ligando de Bruno para Ana batem no limite; rodar o seed entre eles. `t-ligacao-limite.mjs`.
- **Varredura das regras, item 5: Comunidade (23/12/2026, PR depois do #368, MUDA REGRAS — não publicadas; 9 partes, 1410 testes; sem função nem app novo):**
  `atualizadoEm` é SEMPRE a hora do servidor (criar e editar: toda gravação do dono em `comunidade` precisa mandar `serverTimestamp()`); `fotosOk`: até 4, `data:` JPEG/PNG/WebP ou o
  Storage deste site em `comunidade/{dono}/` (o nome do bucket está escrito na regra: trocou de bucket = mudar lá). Editar logo depois de publicar dava erro (mandava de volta o
  `criadoEm` da tela): agora é `updateDoc`. Teste `t-comunidade-editar.mjs`; `t-mural.mjs` está velho.
- **Limites da Comunidade e item 6: Caixa de perguntas (23/12/2026, PR depois do #369, MUDA REGRAS — não publicadas; 9 partes, 1435 testes; sem função nem app novo):** aprovado por
  ele: **10 anúncios novos por dia** e **volta ao topo no máximo 1x a cada 24 h** (`dataDoTopoOk`; `salvarAnuncio` só manda `atualizadoEm` quando pode subir; editar ou reservar não
  mexe na data). Caixa: só responde quem pode ver a publicação/flash agora, sem bloqueio e que não é o autor; **50 respostas por dia** (número meu); a resposta guarda só o `uid` (nome e foto
  vêm do perfil público, `comPerfilDeQuemRespondeu`); `caixa_autoria` só nasce junto com a resposta anônima. Contadores novos `anu` e `cx` no `ritmo` (`comRitmoNovo`). O site antigo sem
  contador vale até 06/01/2027. Nos testes com `HF_ESTRITO=1`, o `setDoc` do testes-regras põe o contador sozinho. `t-flash-atividade` (lugar) já falhava antes.
- **Varredura das regras, item 7: item escondido pela equipe (23/12/2026, PR depois do #370, MUDA REGRAS e as funções negocios e moderacao — não publicadas; 9 partes, 1454
  testes; sem app novo):** perfil de negócio escondido pela equipe não se apaga (o id é fixo, `uid_tipo`, e a pessoa criava outro no lugar); o guardado da equipe fica mesmo sem o
  perfil e a função `negocios` recusa criar por cima. `gravarSe` (functions/negocios.js): grava em transação, senão uma edição no mesmo instante devolvia o conteúdo para dentro do
  esqueleto. **Gravação nova do servidor num item que pode ser escondido = conferir `guardado` DENTRO da transação.** Publicação fora do ar não recebe comentário, estrela, salvar
  nem republicar (`pubNoAr`); perfil de negócio fora do ar não abre conversa direta (vira solicitação). Suspensão renovada: o prazo antigo do guardado não vale. A suspensão agora
  esconde também os anúncios da Comunidade; sanção tirada com a conta desativada pela pessoa passa os guardados para o motivo "conta" (ficavam presos). O dono continua podendo
  apagar publicação, anúncio de imóvel e da Comunidade escondidos (decisão antiga).
- **Varredura das regras, item 8: Diário, o último (23/12/2026, PR depois do #371, MUDA REGRAS e as funções horaCerta, perfil, planos, roubos e suporte — não publicadas;
  9 partes, 1474 testes; sem app novo):** `diario.criadoEm` é a hora do servidor; nome e foto de publicação, comentário e republicação são vazios ou os do **perfil público**
  (`soDoMeuPerfil` na regra; no site, `autorAgora()` do rede.js: **gravação nova que leva o nome da pessoa = usar ele, nunca `dados.nome`**). "Publicar agora" (`agendadoPara`) só na agendada antiga que ainda
  não saiu; id que já teve estrelas não se reaproveita. Todo link do Storage nas regras e nessas funções agora exige o bucket do site (escrito nelas: trocou de bucket =
  mudar lá). `publicarAgendada` lê o perfil público sozinha. A enquete com tudo junto passou do limite de 1.000: a criação virou `publicacaoNovaOk(d, postId)` com `d` numa variável
  (`request.resource.data` repetido gasta muito). O nome guardado no Flash continua sem conferência (o visor mostra o do perfil). Teste `t-diario-nome.mjs`.
- **Galeria, câmera de ponta a ponta com filtros, áudio e Anexar (23/12/2026, prints do dono, PR depois do #372, sem regra do Firestore nem função; MUDA storage.rules — não
  publicado; APK novo):** galeria: tocar na última coluna fazia a lista pular (era o `setFastScrollEnabled` do Android: não religar). Chat: vídeo até **200 MB** (era 50; foto até 100, reduzida
  antes de ir); em memória só até 200 MB somados. **Câmera** (`CameraActivity`): imagem de ponta a ponta com os botões por cima (`medidas`), 9:16 ou 3:4 (Diário começa em 3:4; vídeo sempre 9:16),
  zoom, grade, luz (focar e arrastar na vertical), última foto no botão da galeria e os 10 filtros do Flash: `Filtro.java` (**mudou filtros-foto.js, mudar lá também**) e `FiltroAoVivo.java`
  (SurfaceProcessor da CameraX, prévia e vídeo; só entra depois que a pessoa abre os filtros). A foto sai sem filtro e ele é posto no "Usar", então dá para trocar na prévia; falhou ao vivo = só
  depois da foto. **Áudio:** o microfone acompanha o dedo; a barra aparece antes de o microfone abrir; na gavetinha dá para arrastar a partir de qualquer ponto, também do Enviar e da pausa.
  **Anexar sem cores** (ele aprovou: "muito melhor"); Help continua vermelho. Android virtual: `ANDROID_I_WANT_MY_TCG=yes`, `cmd media.camera set-watchdog 0` (senão a câmera cai) e só um uso por vez
  (`--ei tipo 1` foto, `2` vídeo): foto + vídeo juntos não respondem aqui, nem sem filtro. Testes `CameraTest.java`, `t-gravar-audio`.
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
- **Pedido grande dele (23/12/2026): Mensagens, Perfil e Configurações NATIVOS no app, uma de cada vez, "sem pressa", "sem quebrar nada". Isto SUBSTITUI o "não refazer a
  lista nativa" das notas acima.** Autorizou também: **"faça os merge automático"** = o Claude mescla os PRs depois do CI passar (ele continua publicando regras e funções).
  A lista nativa de antes foi apagada porque tocar na aba abria uma e deslizar mostrava a outra, e faltavam Notas, Chamadas, Suporte e Configurações: a nativa só entra quando
  estiver COMPLETA, igual em todo caminho (toque, gesto, notificação, atalho), com chave para voltar à do site. O código antigo está no git (`git show 23997b98^:app-android/.../ConversasActivity.java`).
  **Etapa 1 (PR #377, mesclado; 2 funções para publicar: `ligacao`, `conferirMensagem`; APK novo):** foto da pessoa na notificação (`Pessoas.java`: do Android 11 em diante só aparece se a
  notificação aponta para um atalho de conversa; conferido no Android virtual); arquivar com a conversa aberta fecha, dá para desfazer e o voltar não reabre; **arquivada volta quando chega
  mensagem** (`arquivadaPara` em mensagens-novas.js: usar sempre ela, nunca só a marca; silenciada continua guardada); quem manda pede o aviso na hora (função `ligacao` ação `mensagem`; sai uma
  vez só, `servidor_eventos/msg_*`; teste que reaproveita o id de uma mensagem precisa apagar a marca); notificação que chega antes da mensagem religa a conexão (`__hfChegouMsg`). Teste `t-arquivar.mjs`.
  **Etapa 2 (PR seguinte, só site):** Configurações da conta em menu + páginas (`.cfgv*` no rede.css, `irPag` em configuracoes.js; link direto `configuracoes.html#conta|seguranca|privacidade|
  publicacoes|editar|endereco|notificacoes`), escolhas em lista com bolinha (`data-escolha` + `abrirOpcoes({marcado})`); "Editar perfil" é um módulo só (`editar-perfil.js`), aberto no
  Perfil e nas Configurações; no Mensagens tudo abre num painel daqui (`abrirConta("editar"|"endereco"|"avisos"|"")`, iframe `#quadroConta`). Teste `t-conta-mensagens.mjs` (pagina | mensagens | rede).
  **Padrão das listas de configuração (pedido dele, 23/12/2026, com print riscado): "detalhe fica dentro da opção, informações compactadas".** Linha = nome curto + estado à direita (`.val`), SEM
  explicação embaixo; a explicação vai ao abrir (`data-nota` em `data-escolha`/`data-chave`, `abrirOpcoes(titulo, ops, nota)`) ou na Ajuda. Vale também para as telas nativas (etapas 3 e 4).
  **Etapa 3, parte 1 (23/12/2026): a LISTA nativa** (conversas, Negócios, Chamadas, seleção), DENTRO da MainActivity e por cima da página, acima da barra de baixo, que continua a da página:
  toque, gesto e voltar mostram a mesma (era o defeito da de 22/12). `MensagensPlugin` (ponte), `MsgLista` (tela), `MsgDados` (Firestore do app), `MsgTextos` (contas, testadas), `MsgVisual`,
  `MsgGaveta`, `IconesMsg` (GERADO do mensagens.html: `scripts/arte/gerar-icones-app.py`). Página: `msgs-nativa.js` (na casca) decide quando aparece; o quadro responde `__hfMsgLivre`, `__hfEstadoNativa`
  (rascunhos, Notas, suporte, etiquetas) e `__hfDaNativa`. **`MSGS_NATIVA = "teste"`** (msgs-nativa.js): só a equipe, com a chave em Configurações do Mensagens → Escrita e atalhos; `true` = todos. Só virar `true`
  com a conversa pronta. Janela nova no quadro do Mensagens que não esteja em CAMADAS (deslizar-flash.js) ficaria atrás da lista. **Mudou a lista do site, mudar a do app.** Testes: `t-msgs-nativa.mjs` e, no Android
  virtual com o emulador do Firebase, `MensagensNoAparelhoTest` (`dados-msgs.mjs` depois do seed).
  **Etapa 3, parte 2 (24/12/2026): a CONVERSA nativa.** A página continua o cérebro: abre a mesma conversa por baixo (lê, envia, marca lida, limites, solicitação) e `conversa-nativa.js` manda ao app só o retrato
  do que mudou; o app desenha (`MsgConversa`, `MsgLinha`, `MsgAudio`, `MsgFoto`, `MsgGravacao`, `MsgMenu`, `MsgAvisos`) e devolve toques (`__hfConversaApp`). **Cartão novo no site não precisa de código no app:**
  `retratar()` copia o DOM do cartão e `MsgCartao` desenha; o toque aperta o botão de verdade. Menu, pergunta e aviso do Mensagens: usar as funções de sempre (`abrirOpcoes`, `confirmarHF`, `toast`), que já vão para o app;
  gaveta própria nova (Pix, localização, prévia...) precisa estar em CAMADAS: a tela do app sai da frente enquanto ela está aberta. A mesma chave liga lista e conversa ("Mensagens do app (em teste)"). Testes:
  `t-conversa-nativa.mjs [claro]` (grava `saida/conversa-modelo*.json`) e, no Android virtual com esses arquivos em files/ do app, `ConversaNoAparelhoTest`. Não testado num celular.
  **Balões no tema claro (pedido dele, 24/12/2026):** os seus em azul da marca com letra branca, igual ao escuro, no app e no site; NÃO voltar ao azul clarinho ("parecia os avisos do WhatsApp").
  **Etapa 3, parte 3 (24/12/2026, 23 prints do dono testando o app: "ficou perfeito", com estes acertos; PR seguinte ao #381; deploy de `ligacao` e `conferirMensagem`; APK novo):** `chat-midia.js` (contas puras: álbum, "há 5 min",
  hora em que cada uma foi vista, tentativas juntas). (1) **Sem ✓ nos balões e sem "entregue" (NÃO voltar):** uma linha só, embaixo da última minha: Enviando… / Enviada / olhinho "Visto há 5 min" (`marcasDeLeitura`); na lista, relógio ou
  olho. "Dados da mensagem" no menu (hora em que foi vista: o banco só guarda a última leitura, por isso cada aparelho anota em `hf-leituras-<uid>`; "Até 10:00" = não viu acontecer). (2) **Envio dentro da conversa** (`mandarMidias`, `saindo`,
  `midiaLocal`): a mensagem aparece na hora com o andamento, um de cada vez, cancelar e tentar de novo; a barrinha do alto só no Diário e no Flash. **Teste que esperava `.hf-envio` no chat: usar `.msg-visto`.** No app, notificação com o andamento
  (`HFNotif.envio` → `EnvioServico`, tipo dataSync: declarar na Play). (3) Fotos/vídeos seguidos (5 min, mesma pessoa) = álbum desenhado na tela, sem mudar o banco; arquivos seguidos = um balão; até 10 arquivos por vez. (4) Áudio: não ouvido ciano, ouvido apagado, o meu
  ouvido verde. (5) Emojis e figurinhas nativos no lugar do teclado (`MsgEmojis`; lista, busca e recentes vêm da página). (6) **Número que não zerava:** o app também grava a leitura (`MsgDados.lendo`) e acorda a página parada. (7) Localização ao vivo não diz mais
  "Conferindo". (8) Cartão de ligação que entra atrasado diz a hora dela (a de 21:47 era a ligação das 21:42). (9) **Registro:** uma linha por pessoa por dia; histórico com um bloco por dia (quantas, tempo) e cada ligação com tipo, lado, hora e duração. (10) No app não há marca
  d'água: a conversa protegida inteira sai preta no print (`TelaSeguraPlugin.pedir`); a marca fica só no navegador. (11) Foto da notificação redonda em todos (ícone do atalho não "adaptável"). (12) Mensagem na ligação e toque na notificação vão direto à conversa, sem recarregar
  (`MensagensPlugin.abrirDireto`). (13) A tela da ligação aparece antes de o motor começar (`abrirTela(depois)`). **Número no ícone:** o app já manda; depende do launcher do celular (nos Tecno/Infinix não há jeito documentado). Recusa esporádica de gravação no emulador sob carga é do emulador
  (`t-limite-expressoes.mjs` prova a folga). Testes `t-envio-chat.mjs` (album | doc | leitura | ligacao | gps), `ConversaNoAparelhoTest`.
  **Uma tela só e entrada sem travar (25/12/2026, relato dele no app 83, PR #383; só site + APK novo):** "carrega um e depois o outro por cima": a lista do app esperava a página do Mensagens carregar. Agora entra com a conta da
  última vez (`hf-msgs-uid`; o app recusa se for outra), o que a pessoa toca antes fica em `pendente` e a página não se desenha enquanto o app está por cima (`html.app-cobre`, por opacidade: com visibility o retrato dos cartões sai vazio).
  "Travando" ao entrar: a página mandava a conversa vazia no meio (`carregando()`) e desenhava até 600 mensagens; agora mostra 80 (`naTela`, `desdeMs`, `maisDoAparelho`) e as outras entram ao rolar, sem ir ao servidor (`maisNoServidor` ≠
  `temMaisMsgs`). No app: últimas conversas prontas na memória (`COPIAS`), arquivo fora da linha da tela, lista só refeita se algo mudou, papel de parede em um desenho repetido. Mensagem enviada antes de a página abrir a conversa espera (`esperando`) em vez de
  se perder. Testes `t-abrir-conversa.mjs`, `ConversaNoAparelhoTest#entrarNaConversa`.
  **Etapa 4 (25/12/2026): seu PERFIL e as CONFIGURAÇÕES da conta no app, sem segundo modelo.** A página continua montando tudo; `retrato.js` (saiu do conversa-nativa.js; `retratar(el, {rico: true})`) vira cada bloco dela numa lista
  de desenho e o app desenha com rolagem, puxar, segurar, deslizar e menus dele (`TelaRetrato`, `TelasPlugin`, peça comum `MsgCartao`). **O que mudar na página muda no app sem APK novo.** Página nova no app = `ligarTelaNativa({nome, topo, blocos, pronta})`
  (tela-nativa.js) + o nome em `TELAS` (telas-nativas.js) + `window.__hfTelaPronta = true` no fim da carga; elemento que se segura: `el._hfSegurar = fn`; botão que abre a galeria: `_hfGesto`/`gesto: true` (o app dá um toque sem efeito na página, senão o
  navegador não abre). `abrirOpcoes`, `confirmarHF` e `toast` já vão para o app; folhas e formulários abrem na página, com a tela do app saindo da frente. Só `::before/::after` com `position: absolute` são desenhados; sombra com borrão não é. O Perfil abre pela última cópia
  guardada no celular (apagada ao sair da conta). Mesma chave de teste do Mensagens, agora "Telas do app (em teste)"; `PERFIL_NATIVO = false` desliga. Continuam na página: perfil de OUTRA pessoa, Editar perfil, listas e as Configurações do Mensagens. Testes: `t-perfil-nativo.mjs [360] [claro]`,
  `t-perfil-copia.mjs` e, no Android virtual, `PerfilNoAparelhoTest` (com os modelos de `360`). Não testado num celular.
  **Meu diário no perfil = só um ícone (livro) ao lado do ⋯ (pedido dele, 25/12/2026: "compactado"; NÃO voltar ao cartão com fotos)**: `salaoNoPerfil` em salao-base.js; no perfil dos outros só aparece se há momento ou destaque para ver.
  **Meu diário e Conexões compactos, também no app (25/12/2026, pedido dele com 4 prints: "compactada e profissional, siga o exemplo das grandes plataformas"; sem regra, função nem app novo):** social.html com foto + números numa linha (nome e @ na barra de cima), +
  e ⋯ no topo (⋯ = Configurações, Modelo da galeria, Arquivo do Flash, Compartilhar; menu com `abrirMenu`, que no app é o dele). Saíram, NÃO voltar: cartão azul do topo, "Conexões em destaque", "Em exposição" (virou **Fixar no topo** da galeria), barra dos limites, lembretes do duo, etiquetas em
  cima das fotos e filtros de grupo vazio. Help · Rede de Help · Pets · Presentes = 4 atalhos redondos; gavetas Presentes e Seus pets em listas, sem botões grandes. No app só o SEU (`"social.html": "social"` em telas-nativas.js); o de outra pessoa fica na página. **Tela nova no app não pede APK** (o app aceita qualquer nome).
  Testes `t-social-nativo.mjs [360] [claro]` (precisa de `dados-diario.mjs`) e `PerfilNoAparelhoTest#diario`. O Firebase de teste trava com 4 abas abertas: soltar as outras.
  **Configurações das mensagens + etapa 2 do roteiro (25/12/2026, print do dono; MUDA REGRAS — não publicadas; 9 partes, 1483 testes; APK novo só pela lista de solicitações):** título "Configurações das mensagens", selo de verificado ao lado do nome (só
  aparece em quem é verificado) e **Quem pode me ligar** (`pref_publicas.ligacoes` todos | seguindo | ninguem; `aceitaLigacao` em conversa-acesso.js; `ligar()` avisa na hora "não recebe ligações suas"; entre colegas pelo chat da equipe não vale: `equipe: true`). **A criação de
  `chamadas` usa 10 consultas no pior caso, o máximo do Firestore (exists + get do mesmo documento contam 2): não acrescentar outra.** Por isso "Quem eu sigo" vale só para quem ela segue, sem as conexões. Etapa 2 conferida com duas contas no emulador: tudo passou; achados: a lista do app
  mostrava como solicitação um chat só aberto, e enviar no instante em que a tela do app ainda carregava aceitava a solicitação sem perguntar. Testes `t-quem-liga.mjs`, `t-solic-nativa.mjs`.
  **Telas do app ligadas para TODOS + 4 prints dele (25/12/2026, PR depois do #387; MUDA REGRAS — não publicadas; 9 partes, 1491 testes; deploy de `functions:apagarConta`; APK novo):** `MSGS_NATIVA = true` (com o sim dele: "pode ligar tudo"); para
  voltar atrás, `false`. Num aparelho só: `localStorage hf-msgs-nativa = "0"`. (1) **Sem gaveta do chat no celular e na rede** ("MENSAGENS" aparecia duas vezes): `abrirChat` (chat-gaveta.js) abre a aba Mensagens já na conversa (`__hfShell.abrirConversa(id)`) ou, fora da
  rede, `mensagens.html?conversa=ID&volta=1`; a gaveta ficou só no computador (> 820 px). **`garantirConversa` do conversa-acesso.js devolve um OBJETO (`{ id }`)**; a do entregas-comum.js devolve o id: usar a errada dava "Conversa não encontrada". (2) Tocar numa conexão abre
  sempre o PERFIL (o duo abria o cartão sozinho); o cartão do duo fica na linha Akai Ito e no ⋯. (3) **Curtidas das fotos do Meu diário** no lugar dos seguidores: `momentos_curtidas/{foto}_{uid}` {momentoId, uid, autorId, em} (só quem pode ver a foto, uma vez, nunca a própria; número para todos que
  veem, nomes só para o dono: `quemCurtiu`); estrela, como no Flash. Não avisa no sino. (4) Lista de conversas diz quem mandou a última: "Você: …" (`previaMinha` em mensagens-app.js = `MsgTextos.minha` no app; sem ✓, que continua fora). (5) "Sair do Help Floripa?" não arma mais no meio de outra aba da
  rede. Teste `t-curtidas-conversa.mjs` (precisa de `dados-perfil.mjs` e `dados-diario.mjs`).
- **Etapa 4, área 1: páginas de acesso e institucionais (25/12/2026, PR depois do #388, sem regra nem função nova; só site):** ele publicou as regras do #388 e a
  `apagarConta` em 25/12. Textos conferidos com o código: Ajuda, Termos e Privacidade diziam coisas que não existem mais (login pelo Google, aviso amarelo, nota pelas publicações, quem é do
  Social não avalia, prazo de 30/11). Privacidade agora cita verificação, ligações (IP), Resend e mapas (advogado precisa ler). "Mais escolhido" no Pro virou "Recomendado" (não há assinantes).
  Automotivo em todos os textos, rodapés, 404 e filtro das Reclamações. Celular: cartões das institucionais com o ícone ao lado e o cartão inteiro tocável (fim do info.css). **Mudou função no site =
  conferir a Ajuda.** Teste `t-area1.mjs`. `t-seo` falha itens antigos.
  **Foto da ponte SÓ no topo do Início, "por enquanto" (dono, 25/12/2026: não tem os direitos; não usar em outro lugar).** **Entrar, criar conta, senha, confirmar e-mail, link do
  e-mail e 404 no estilo do app:** barra com voltar + marca pequena (`.marca-topo`), título numa linha só, sem ícone ao lado, segundo caminho como link (não botão), campos de 48 px. Telas do site ainda não nativas: Início e vitrines,
  Diário/Explorar/Comunidade/Flash, perfil dos outros, sino, negócios, Notas, Suporte, corridas/Help/presentes.
  **Data de nascimento:** listas Dia · Mês · Ano em qualquer ordem + calendário (`#nascimento` escondido); o calendário do site perdia a troca de mês/ano feita depois do dia (`levarDia` em campos.js). Teste `t-nascimento.mjs`. **Idade mínima: fica
  16 (decidido por ele em 25/12/2026)**; menores exigiriam conta ligada à de um responsável (ECA Digital, Lei 15.211/2025).
- **Área 2: Início e as 6 vitrines refeitos no estilo do app (25/12/2026, pedido dele com referência nas grandes plataformas; PR depois do #390, sem regra nem função nova; APK novo só pela abertura):** isto SUBSTITUI o "não
  mexer no topo das vitrines" de 28/10. `vitrines-app.css` entra por último nas 7 páginas (`body.vt-app`): busca no topo, classes em abas, lugar e filtros numa linha, categorias em ícones redondos (`.chip`), linhas `.lin` no fim ("Como funciona" recolhido)
  e barra de baixo `#barraRede.barra-inicio` (Início · Diário · Anunciar · Mensagens · Perfil, HTML fixo na página; leva direto para a rede.html). **Ele mandou voltar no Início: cartões das classes COM FOTO e, no computador, o painel com
  o texto ao lado da foto: não tirar.** O lugar fica na linha da saudação ("Boa noite, Ana · Todo o Brasil"), não em cima da foto. CNPJ na última linha do rodapé, pequeno: precisa ficar (Decreto 7.962/2013, art. 2º; pede também o ENDEREÇO, que não mostramos: advogado).
  Corrigido: "Perto de você" ia até 2.600 km (agora 100; distância no cartão só até 300), nota 4,8 de exemplo tirada, "Mais bem avaliados" só com nota de verdade, "Nada encontrado com esse filtro" sem filtro no Shopping.
  **Página lenta para abrir (tela preta, "Carregando o perfil"): `conta-na-hora.js`.** Toda página e cada aba da rede esperava o Google responder se a conta existe (accounts:lookup) e, no celular, baixar a parte de login com Google; agora abre com a conta do aparelho e confere 2,5 s depois
  (conta bloqueada sai). Com o servidor 4 s atrasado, Perfil 4,9 → 0,95 s. **Não voltar ao `getAuth`.** Abertura do app já entrado: `Abertura` parada (ponte + nome) até a página estar à vista (`esperarPagina`), e `Abertura.prepararSistema` põe a ponte na
  abertura do Android 12+. Teste `t-area2.mjs`.
- **Navegar no app sem piscar (25/12/2026, 6 prints do dono, sem regra, função nem app novo):** (1) "Conexões" abria o perfil de alguém: a cada toque o app dá um toque de verdade no meio da página
  (`TelasPlugin.gesto`) e o Meu diário (`main.pg`) não tinha a proteção. Agora ela vai junto do `cobrir` (telas-nativas.js) para qualquer página e a tela-nativa.js engole esse toque. (2) A barra de baixo mora em cada página e sumia na
  troca: `segurarBarra` (rede-app.js) deixa uma cópia até a nova aparecer; **página nova com barra = pôr o nome em `COM_BARRA`**. (3) Selo ao lado do nome nas Configurações. (4) Capa dos vídeos antigos fica no aparelho
  (IndexedDB `hf-capas`, 200; some ao sair da conta) e a grade do perfil não baixa mais o vídeo inteiro (`preload="none"`). (5) Fotos da prévia do duo: anotadas em `hf-duo-fotos-<uid>` e pedidas antes do toque (`adiantarFotosDuo`).
  (6) Perfil de outra pessoa: Seguir e Mensagem aparecem antes das publicações. "O Perfil aparece por um instante nas Configurações" NÃO foi reproduzido; causa provável = o item 1 com a página ainda carregando: perguntar a ele. Teste
  `t-app-navegacao.mjs` (diario | config | duo com STORAGE=1). `t-rede` falha 2 itens também no código de antes.
- **Rede social primeiro (pedido dele, 26/12/2026; a área 3, Meus negócios e planos, fica para depois).** Ordem, um PR por área: Diário → Explorar → Comunidade → perfil e Meu diário de outra
  pessoa → Notificações → Flash e Vídeos. **Diário compacto (sem regra, função nem app novo; bloco no fim do rede.css):** publicação de ponta a ponta no celular (cartão com moldura só no computador); 5 ações numa linha
  só com ícone e número ao lado (nome só para o leitor de tela, `.rot`; não vale para os Vídeos, `.reel-lado`); sem nota = só as estrelas; menus ⋯, Compartilhar e filtro sem explicação; comentário num campo só
  (`.cf-campo`: foto, áudio, figurinha dentro; o enviar redondo aparece quando há o que publicar); "Enviar para" lê os perfis em lote; Nova publicação sem o selo "Publicando no Diário", sem dica e sem moldura.
  Teste `t-diario-enxuto.mjs [360|390|pc] [claro]`.
  **Publicar (pedido dele com prints, 26/12/2026): o "+" abre SEMPRE o formulário; a galeria só ao tocar em "Escolher as fotos/o vídeo" ou Imagem** (o começo nativo do `criar-nativo.js` ficou só no Flash).
  Tipos em pílula clara (preta no tema claro), a foto/vídeo/enquete/pergunta antes do texto (`#folhaPublicar[data-tipo]`, `order` no rede.css), cores neutras, Ajustes com o detalhe fechado, Agendar com dia e hora do site,
  modelos de texto só no tipo Texto. Teste `STORAGE=1 t-publicar.mjs [claro]` (os 5 tipos e as 8 ferramentas até a gravação).
  **Marca da rede social = "Uni" (26/12/2026, ele propôs: "Uni com o U da Uni-lux com a estrela"; no lugar da ponte):** SVG dentro do feed.html (`.marca-uni`: U laranja com a estrela, "ni" na cor do texto; o desenho é o da foto da Uni-lux
  no GitHub). **Abas do Diário em texto, embaixo da marca (print dele do TikTok):** Para você · Seguindo · Amigos · Vídeos · Textos (`ABAS_DIARIO`, `#abasDiario [data-dia]` no feed.js); saíram "Principais ▾" e os ícones, NÃO voltar. A faixa some e volta com o
  topo. A bolinha do seu flash tem sempre o mesmo tamanho (a fileira baixinha `so-meu` saiu). Teste `t-marca-uni.mjs`.
  **Coração no lugar das estrelas na rede social ("Faça", 26/12/2026); estrelas SÓ nos negócios.** Um toque curte, outro tira; toque duplo na foto curte (coração grande, nunca tira). `botaoCurtir`/`barra.curtir` no rede.js, `coracaoNaFoto`, `abrirQuemCurtiu` (só o
  autor: tocar no número ou ⋯ → Quem curtiu). Sem regra nova: curtir grava nota 5 em `curtidas`, descurtir apaga, e as notas antigas de 1 a 5 contam todas como 1 curtida (vale o `total` do `diario_notas`). No Flash a curtida continua em `reacoes.curtiu` (o cartão "⭐" antigo aparece como "Curtiu o
  seu flash"). O texto da notificação do celular depende do deploy de `functions:pushEstrelas`. Hall da fama sem "Melhor média". Testes `t-diario`, `t-feed`, `t-coment`.
  **Barra da publicação (print dele, 26/12/2026: "organize essa parte de baixo"):** curtir · comentar · republicar · enviar juntos à esquerda, compartilhar · salvar à direita; cada
  ícone sempre no mesmo lugar, com ou sem número (não voltar ao `space-between`).
- **Diário no app, gestos nas abas de cima e ícones da barra (26/12/2026, pedidos dele; PR depois do #397; sem regra nem função nova; APK novo):** (1) **Diário desenhado pelo app** a partir do
  feed.html (`ligarDiarioNoApp`; `QUADROS.feed` em telas-nativas.js, que exige `v: 2` do app: com APK antigo continua a página). Peças novas da tela do app: a página acompanha a rolagem (`segue`), o de cima some ao
  descer (`some`), "+" e pílulas soltos (`flut`), dois toques (`el._hfDuplo`), uma foto por vez (`el._hfPagina`), vídeo tocando na tela (`el._hfToca` → `VideoDiario.java`). Explorar e tudo que abre por cima continuam sendo
  a página. (2) **O dedo para o lado troca as abas DE CIMA** (Diário: Para você · Seguindo · Amigos · Textos · Vídeos; Perfil; Mensagens), nunca mais a barra de baixo (pedido dele: fica perto do dedo e é fácil tocar sem
  querer; NÃO voltar). Na 1ª aba do Diário, para a direita continua abrindo o Flash. Página com abas em cima = acrescentar em `DE_CIMA` (deslizar-flash.js). (3) Ícones novos: publicação, lupa e pessoas; o da aba aberta fica cheio
  (`--cheio/--miolo/--grosso`). (4) **Trocar entre tela do app e página sem piscar:** a página só se apaga depois que a tela do app aparece, e vice-versa (`doisQuadros`); a letra do app usa a linha de base e a largura do
  WebView (o duo "dava um leve aumento"). (5) Sair das Configurações por outra aba já deixa o Perfil pronto por trás (`voltarParaCasa`). (6) "Painel da equipe" vem no primeiro desenho (cópia `hf-equipe-<uid>`). Testes
  `t-diario-nativo` [360|claro|antigo], `t-troca-config`, `t-deslizar-flash`, `DiarioNoAparelhoTest`. O Firebase de teste trava com 4 abas abertas: os testes da rede soltam as que não usam.
- **Comentários, Flash com um começo só, zoom, janela por cima no app, barra fixa e publicação com um desenho só (26/12/2026, prints dele; PR depois do #398; sem regra nem função nova; APK novo):** (1) Comentários no estilo da rede: coração à
  direita com o número, um toque = curte/tira, segurar o coração = escolher emoji, segurar o comentário = opções; o teclado não abre sozinho. (2) **Flash:** "Seu flash", gesto, configurações e ⋯ passam TODOS por `novoFlash()` (câmera do app). O editor
  ainda é o da página: ele pediu nativo (PR próprio). (3) Configurações da conta com Celular, E-mail e Nascimento (só preenche uma vez). (4) **"Vidro" (`v: 3` do TelasPlugin):** janela da página (duo, comentários, publicar) abre com a tela do app parada atrás
  (`html.app-vidro`; precisa de `color-scheme: normal !important` no quadro e na casca); era a troca das duas telas que fazia o duo piscar e a letra mudar. (5) Abas do Diário embaixo do flash: testado e DESFEITO ("deixa como antes"): ficam embaixo da marca, em cima do flash. NÃO mover de novo. (6) **Zoom** em toda foto (`zoom-foto.js`; no app `ZoomFoto.java`); `data-sem-zoom`
  tira. (7) **Barra de baixo sem sumir:** `#barraCasca` já vem no HTML do rede.html e o avatar fica no aparelho (`hf-barra-av`). (8) **`corpo-post.js` `corpoDaPublicacao` = o ÚNICO desenho do corpo da publicação** (Diário, tela da publicação, lista do perfil, prévia ao segurar): mudar só lá.
  Texto com imagem: foto inteira de ponta a ponta e o texto embaixo (sem aspas, barra azul nem corte: NÃO voltar). A folha antiga `#folhaPost` saiu. (9) **Números juntos:** `adiantarNumeros(posts)` lê curtidas, comentários e republicações da lista de uma vez, e o último número conhecido (3 dias) entra no
  primeiro desenho. Lista nova de publicações = chamar antes de desenhar as barras. Testes `t-pub-igual [claro]`, `t-zoom`, `t-barra-fixa`, `PerfilNoAparelhoTest#vidro`, `DiarioNoAparelhoTest#zoom`. O WebView do Android virtual cai: a janela por cima foi testada com uma janela comum.
  **Capa do perfil e perfil de outra pessoa rápido (26/12/2026, PR depois do #399; sem regra, função nem APK novo):** capa vazia = ícone de foto no meio; trocar a capa abre opções: Uma foto · De 2 a 4 fotos (`montarCapa` em capa-perfil.js: modelos `MODELOS_CAPA`, vira UMA imagem) · Vídeo curto (60 MB; escolhe onde
  começa; toca 15 s sem som, com a capa à vista) · Remover. O vídeo vai no fim do link da capa (`#video=pasta~token~segundo`, até 600 letras; o servidor já aceita) e sobe em `diario/{uid}/capa_*`. No app o vídeo toca do começo. `abrirPerfilPublico`: tudo é pedido junto com o nome; publicações em três tempos (`postsDePerfil`:
  cópia do aparelho, 12 mais novas, todas); nunca "0" antes da resposta. Testes `STORAGE=1 t-capa-modelos`, `t-perfil-rapido`.
  **Editor do Flash no app, estilo novo (26/12/2026, pedido dele: "deixe o flash nativo também"; PR depois do #400; sem regra nem função nova; APK novo). SUBSTITUI o "o editor do Flash fica na página de propósito" das notas acima:** o app desenha o cartão, as figurinhas,
  o texto, o pincel, os filtros e cuida dos dedos e do teclado (`EditorFlash.java` tela, `EditorPalco.java` cartão e gestos, `EditorContas.java` contas testadas, `FlashPlugin.java`); a página (stories.js) continua com as regras, os painéis e a imagem final, e manda cada figurinha já desenhada (`recorteDaFig`: o
  MESMO desenho da foto publicada; enquete, perguntas e contagem vão pelo retrato.js). `flash-nativo.js` liga os dois: página → app `receber({m})`, app → página `top.__hfFlashDoApp({acao})`; painel aberto = página transparente por cima do editor parado (`vidro`). App antigo ou erro ao abrir = o editor da página, como antes.
  **Mudou letra, cor, filtro ou limite de figurinha no stories.js: conferir `EditorFlash.letra`, `Filtro.java` e `EditorContas.limitar`** (se a quantidade ou o nome dos filtros não bater, o app recusa e fica a página). Vídeo toca na página, por um buraco no editor. No navegador e no app: os 4 botões do alto viraram a pílula "Quem vê"
  (Todos, Amigos próximos, Público, Publicar em, Configurações), Figurinhas/Fotos em folha de baixo com ícones neutros, Compartilhar branco. Testes `t-flash-nativo.mjs` (foto | texto | painel | falha | lote | video com STORAGE=1; uma por vez) e `FlashNoAparelhoTest` (compilar com `-PnoAparelho`). Não testado num celular.
  Bug achado: desde 16/12 os filtros do criador no navegador estavam vazios (duas funções `pintarTira` no mesmo lugar: a de baixo valia; a dos filtros agora é `pintarFiltros`).
  **Baralho piscando, perfil por cima dos comentários, sugestões e câmera do Flash (26/12/2026, vídeo e prints dele; PR depois do #401; sem regra nem função nova; APK novo):** (1) **Pisca:** no app cada foto abria até 4x maior que o necessário e uma publicação com 4 fotos
  estourava a memória comum (48 MB): uma expulsava a outra e o cartão se redesenhava sem parar. `MsgMidia.abrir` abre no tamanho pedido e o `MsgCartao` guarda as fotos dele enquanto está na tela. (2) O desenho do app não conhecia z-index, inclinação, recorte em polígono nem brilho (no baralho
  a carta de cima nunca mudava; na pizza só aparecia uma foto): retrato.js ganhou "q" (inclinado), "k" (forma), "z" (fim), "a" (carta que voa: `el._hfMonte`) e a ordem do z-index; o toque leva o ponto do dedo (`fx/fy`). **Modelo novo de publicação = conferir com `t-modelos-app.mjs`** (gera
  saida/modelos-app.json para `DiarioNoAparelhoTest#modelos`; fotos em `saida/modelos-fotos/*.jpg`). (3) **Perfil de outra pessoa abre POR CIMA** (`S.abrirPerfil` no rede-app.js, `window.__hfPerfilCima` no usuarios-app.js): usa o quadro do Perfil, já carregado; voltar cai nos comentários, na mesma rolagem, sem
  recarregar. Dentro do perfil, comentário → outra pessoa → voltar também volta (`outroPerfil`). Abrir alguém = SEMPRE `ganchos.abrirPerfil(uid)` ou link `usuarios.html?perfil=`. (4) Profissão, LinkedIn e redes ficam no aparelho (`hf-pf-extra-<uid>`) e saem junto com o nome. (5) Sugestões do Diário sem
  caixa, capa maior e "Ver todos" (`abrirSugestoes`). (6) Câmera do Flash sem a barra "Publicação · Flash · Texto · Enquete" nem "Só texto": uma fileira Texto · Foto · Vídeo e os rascunhos no alto. A câmera é o 1º passo; o editor novo vem depois da foto. Testes `t-perfil-cima`, `t-sugestoes-novo [claro]`.
  **Formulário coberto pelo Diário e "Confirmar navegação" (26/12/2026, prints dele; PR depois do #402; só site, e o voltar melhor com APK novo):** com uma janela da página por cima (vidro), o teclado mudava o tamanho e `P.mostrar` trazia a tela do app para a frente: **nunca chamar
  `mostrar` com `vidro` ligado**. Janela que PERGUNTA em vez de fechar mantém o passo dela (`history.go(1)`) e a pergunta fica sem passo (`perguntas` em voltar.js): passo criado sem toque na página é pulado pelo Android e o voltar saía dela. No app, publicar não usa mais o `beforeunload` (já fica guardada). Teste `t-publicar-teclado.mjs`.
  **Editor de fotos novo e até 20 fotos por publicação (26/12/2026, pedidos dele; PR depois do #403; MUDA REGRAS — não publicadas; 1494 testes; sem função nova; APK novo):** `editor-imagem.js` refeito, UM para tudo (publicação, perfil, capa, negócio, pet, chat): Cortar (formatos, Inteira, girar, espelhar, endireitar), Filtros (com força) e Ajustar
  (Auto + 9), várias fotos no mesmo editor (`editarFotos`), segurar mostra a original, "Em todas". A original e o que foi feito nela ficam em `edicoes` (rede.js): tocar na miniatura do formulário reabre; segurar e arrastar muda a ordem. Cor e luz em `combinar` (filtros-foto.js; GPU e reserva). Preto nos dois temas, sem texto de explicação. `MAX_FOTOS = 20`: com
  as regras antigas, mais de 4 avisa e não publica. Pizza até 6; grade mostra 9 e mosaico 5 com "+N"; no app só as fotos de perto ficam abertas (`naFaixa` em MsgCartao). Fotos do rascunho automático no banco do aparelho (`fotos-guardadas.js`); rascunho que não cabe sobe as fotos. Testes `t-editor-fotos.mjs` (editor | STORAGE=1 muitas), `DiarioNoAparelhoTest#vinte`.
  **Abas do Diário sem engasgo, baralho no dedo e "voltar" de vez (27/12/2026, prints dele; PR depois do #404; sem regra nem função nova; APK novo):** (1) Trocar de aba jogava fora os cartões e lia tudo de novo. Agora cada aba já vista fica guardada inteira (`prontas`, `guardarAba`/`voltarAba` em feed.js), volta na mesma rolagem e é
  relida por trás depois de 4 min; cartão igual não é montado duas vezes (`cartaoDe`). Mexeu numa publicação = `mexeuNaPub(id)` (rede.js). **No app quem anda no gesto é a lista dele** (`lados`, `TelaRetrato.sair/vir`, plugin `v: 4`); a página só faz o do Flash. (2) Baralho: a carta segue o dedo, 0,6 s no toque (`pub-modelos.js` e `MsgBaralho.java`, mesmas contas:
  mudar nos dois); em baralho e fileira de fotos o dedo nunca troca de aba. (3) **Página que não é aba (loja, presente, Help, notificações, perfil...) abre POR CIMA** (`S.abrirPagina` no rede-app.js): a de baixo fica como estava. Link comum já faz isso sozinho; no código usar `irPagina(url)`/`abrirPorCima(url)` (quadro-rede.js), **nunca `location.href`**.
  Testes `t-abas-diario` (`medir`), `t-baralho`, `t-voltar-direto`, `DiarioNoAparelhoTest#baralhoDedo` e `#abas`.
  **Flash como nos stories, "+" do Seu flash e mensagem respondida (26/12/2026, print e vídeo dele; PR depois do #405; sem regra nem função nova; APK novo):** (1) O "+" do "Seu flash" abria o flash já publicado: o app só diz QUAL botão foi tocado. Pedaço de um
  botão que faz outra coisa = `data-ponto="folga em px"` (tela-nativa.js `apertar` acha pelo ponto do dedo). Conserta também no APK antigo. (2) **Tirou a foto, já cai no editor** (sem "Tirar outra / Avançar", só no Flash); a foto fica na tela desde a câmera até o editor do app estar com ela (`EsperaFlash.java`; antes aparecia o Diário por
  1,2 s e o editor vazio por 0,5 s). Quem tira: `EditorFlash` ao mostrar a foto, a página (`esperaPronta()` em criar-nativo.js: **caminho novo que não chega ao editor do app precisa chamar**), o voltar ou o prazo. Foto sem nada feito: o X e o voltar devolvem para a câmera (`outraFoto`). A câmera entra pela esquerda. (3) **Mensagem respondida fica EM CIMA do balão, neutra,
  com "Você respondeu a Bianca"** (`.linha-msg > .citacao`, `frasePessoa`; no app `MsgLinha`), sem azul e só com o primeiro nome: não voltar para dentro do balão. (4) **Chat de negócio** (4 prints): faixa do horário encostada no topo, uma linha da largura da tela (solta, tapava a mensagem); gavetas Atendimento e Perfil em linhas,
  sem caixas, etiquetas nem cores por tipo (`.pv-simples`). Desenho simples do retrato.js agora leva círculos e linhas dos ícones (o relógio do "Flash indisponível" saía pela metade no app). (5) **Respostas rápidas** numa página delas (Escrita e atalhos → Respostas rápidas): campo grande, tocar na resposta edita. (6) Contorno laranja do Android nos campos: agora na cor do site (sem-menu-imagem.js). Testes `t-respostas-rapidas.mjs`, `t-gavetas-negocio.mjs`, `t-flash-direto.mjs` (mais | volta | citacao) e `FlashNoAparelhoTest#espera`.
  **Um toque só, Suporte e Notas no app, configurações do Flash (27/12/2026, prints dele; PR depois do #406; sem regra nem função nova; só site, APK novo só pelo ícone das Notas na lista):** (1) **"Dois toques":** Configurações e Meu diário trocavam a página dentro do quadro do Perfil, que
  recarregava inteiro na volta: até chegar, tudo que a pessoa segurava se perdia. Agora abrem POR CIMA (`abrirPagina`; o Perfil fica vivo e se atualiza com `__hfRelerPerfil`); **`location.href` para elas a partir do Perfil, nunca: `irPagina`.** O app guarda o último desenho de cada página de cima (`lembra`) e mostra na hora;
  o toque dado antes de a página chegar vale (também o segurar), pelo nome do botão. Meu diário abre pela cópia do aparelho (`hf-diario-visto-<uid>`) e atualiza por trás. (2) **Suporte e Notas desenhados pelo app** (`QUADROS.pagina`), em linhas: suporte com assunto por `abrirOpcoes`; Notas em lista (grade é opção), "+" no lugar
  da caixa de digitação, pesquisa no topo, só pastas com notas. (3) **Configurações do Flash** em linhas `cfgv` (`.cfgf`), valor à direita, sem textos: os cartões `cfg2` saíram, NÃO voltar. Testes `t-um-toque.mjs` (paginas), `t-notas-suporte-app.mjs` (notas | suporte | claro), `PerfilNoAparelhoTest#notasSuporte`.
  **Explorar refeito, também no app (27/12/2026, PR depois do #407; sem regra nem função nova; só site):** abas em texto em cima (Para você · Em alta · Negócios · Enquetes · Comunidade; o dedo para o lado troca; cada uma só lê o que é dela ao abrir). Para você = 6 categorias em ícones
  redondos neutros + grade de ponta a ponta sem fim (de 9 em 9 uma grande; segurar = a mesma prévia do Perfil, `previa-pub.js`). Em alta = linhas (posição, foto do assunto), pílulas Tudo · Hashtags · Lugares · Pessoas (o antigo Hall da fama) e "Brasil ▾" com a explicação dentro do menu. Enquetes = o cartão do Diário, vota ali.
  A busca é uma tela por cima (`#expBusca`, botão `#btnBuscaExp`). Saíram, NÃO voltar: cartões coloridos das categorias, textos de explicação, filtros da grade (Vídeos e Textos são abas do Diário), categorias repetidas na lateral do computador. **Duas telas do app na mesma página:** `nome` do `ligarTelaNativa` pode ser função
  (diario | explorar); cada uma guarda o que já mandou (`outras`). Testes `t-explorar`, `t-explorar-alta`, `t-explorar-nativo` (dados: `dados-explorar.mjs`; limpar depois, os outros contam publicações) e `DiarioNoAparelhoTest#explorar`.
  **Notas e Suporte organizados (27/12/2026, 8 prints dele; PR depois do #408; sem regra, função nem app novo):** Notas = barra de escrever sempre embaixo, como no Mensagens (`#ntComp`, `ligarEscrita`): enviar já salva e o campo fica pronto; nas Tarefas vira tarefa, na Agenda vale para o dia escolhido;
  campo vazio = microfone; o "+" guarda nota completa, lista, foto, câmera, arquivo e modelos (NÃO voltar os modelos para a tela). No app o campo é desenhado e o toque traz a barra de verdade por cima (`.nt-comp.digitando`, nas CAMADAS). Suporte = três abas (Em andamento · Encerrados · Avisos) e o resto no "+" (`#supMais`); abre com a última
  lista guardada (`hf-sup-lista-<uid>`, some ao sair da conta). As duas não têm mais a barra de baixo da rede (`body.sem-barra` mantém o preto; `semBarra` em telas-nativas.js). Campo em folha com `display: grid` precisa de `grid-auto-rows: max-content`, senão o teclado espreme o texto. Teste `t-notas-suporte-app.mjs [claro]`.
  **Vídeo dele de 27/12/2026 (PR depois do #409; sem regra nem função nova; APK novo só pela câmera):** (1) Escrever nas Notas mostrava a lista do Mensagens por trás: no vidro só o quadro da janela se desenha (`.fora-vidro`). Valia para toda página aberta por cima da aba.
  (2) De uma vitrine para outra a nova carrega por trás e só então aparece (`trocarPagina` em rede-app.js); um voltar sai da vitrine de vez. (3) As vitrines abrem com a última lista guardada no aparelho (`copia-lista.js`, até 3 dias, some ao sair da conta) e a do servidor entra por trás; igual = nada é redesenhado.
  (4) **Tirar a tela do app da frente só depois de a página estar desenhada (`doisQuadros`)**: gesto do Flash e fechar página de cima. (5) X no editor com a foto sem nada feito: a câmera abre por cima, sem passar pelo Diário. (6) Explorar: esqueleto no lugar da rodinha (a tela do app não desenha círculo com uma borda só),
  as 5 abas cabem em 360 px, Em alta e Enquetes prontas antes do toque. (7) Câmera nasce com os botões no lugar (`recuosAgora`). Teste `t-video-app.mjs` (notas | vitrine | copia | gesto | abas).
  **Comunidade refeita, também no app (27/12/2026, PR depois do #410; sem regra, função nem app novo):** no estilo do Explorar: busca que abre uma tela (`#muBuscaTela`), lugar ao lado, abas em texto por tipo (`#abasCom`: Tudo · Doações · Trocas · Pedidos · Quartos · Achados; o dedo para o
  lado troca), 4 atalhos redondos (Help · Perdidos · Roubos · Meus) e anúncios em LINHAS com foto pequena. Saíram, NÃO voltar: cartões grandes com botão, cores por tipo, bolinhas "Perto de você" (virou a ordem "Mais perto"), folha de publicar com explicações. "Meus" (`#folhaMeus`) = os seus com a situação
  (antes `comunidade.html?meus=1` não mostrava nada). Janela do anúncio (comunidade.js): dados em linhas, uma ação principal embaixo e o resto no ⋯; o formulário pergunta antes de descartar. **Link de anúncio visto de outra página da rede passa por `abrirComunidade` (rede-app.js)**: antes o quadro do Diário virava a
  Comunidade. "Ver perfil" de quem publicou abria o seu (`?uid=` não existe: é `?perfil=`). comunidade.html só redireciona. Teste `t-comunidade-app.mjs` (pagina | links | app [360|claro]; dados: `dados-comunidade.mjs`) e `DiarioNoAparelhoTest#comunidade`.
  **Perfil de outra pessoa e cabeçalho do perfil (27/12/2026, PR depois do #411; sem regra, função nem app novo):** o perfil de outra pessoa virou uma PÁGINA no lugar do seu (`#folhaPerfil.eh-pagina`, `html.hf-outro-perfil`), com a barra de baixo; antes era janela por cima. Continua `.folha` só para o "voltar" fechar: quem
  pergunta "há janela aberta?" usa `.folha.aberta:not(.eh-pagina)`. No app são telas próprias: "outro" e "socialOutra" (Meu diário dela), que o app nunca reaproveita de uma pessoa para outra (`recomecar`/`esquecer`). ⋯ sem explicações; tocar em "Seguindo" pergunta (Silenciar · Restringir · Deixar de seguir); "Seguido por
  Fulano e mais N"; sem a etiqueta "Segue você" (o dono riscou: NÃO voltar). Sem internet diz "Não deu para carregar" (dizia que a pessoa nunca publicou). **Cabeçalho (desenho do dono): redes | negócios na mesma linha** (`.pf-contato`; negócios de 34 px com "Negócios" em cima, o que não cabe vira "+N"; com negócios, até 3 redes e "+N"). No seu, "Editar perfil" e "Compartilhar"
  viraram três ícones na linha do nome (editar · Meu diário · ⋯; compartilhar está no ⋯): NÃO voltar os botões grandes nem as bolinhas grandes coloridas. **Duo no Meu diário:** uma linha neutra, as fotos ligadas pelo fio vermelho com a rosinha (saiu o cartão vinho). Teste `t-outro-perfil.mjs` (pagina | app [360] [claro]).
  **Notificações refeitas, também no app (27/12/2026, PR depois do #412; sem regra, função nem app novo):** linhas de ponta a ponta (foto, frase com a hora, prévia curta, miniatura) e abas em texto (Tudo · Não lidas · Publicações · Seguidores · Social · Negócios · Enquetes · Suporte; só as que têm algo; o dedo para o
  lado troca). No máximo UM botão por linha, só quando falta a pessoa fazer algo (Seguir, Responder, Renovar; Aceitar/Recusar nos pedidos, em cima); tocar na linha abre, segurar mostra as opções. Saíram, NÃO voltar: etiquetas coloridas por tipo, "Ver publicação/Ver perfil", contadores, engrenagem e ✓✓ na tela (estão no ⋯). Na rede, no
  celular, o sino abre a página por cima (tela "avisos" do app); o painel lateral ficou nas outras páginas e no computador, com a mesma lista (`avisos-lista.js`; o que é comum em `avisos-copia.js`). Publicação e flash abrem por cima, no Diário já carregado (`S.abrirPublicacao`, `window.__hfAbrirPub`), e o voltar cai na lista como estava. A lista
  só troca a cópia do aparelho quando todas as fontes responderam (`avisos.chegou`, 10: **fonte nova no sino = pôr o nome lá e subir `FONTES`**). Corrigidos: segunda resposta do suporte no mesmo chamado e o aviso do plano (3 e 1 dia) não apareciam como novos; pessoa bloqueada aparecia no painel; no app, o perfil de alguém tocado numa página de cima ficava escondido
  atrás dela (valia também no Meu diário, `perfilSobrePagina`). Quem segura e abre menu embaixo do dedo precisa engolir o clique de soltar (`engolirClique`). Teste `t-notificacoes.mjs` (pagina | app [claro]; dados: `dados-notif.mjs`).
  **Flash e Vídeos no estilo da casa (27/12/2026, PR depois do #413; sem regra nem função nova; APK novo só pela câmera):** visor com menus sem explicação (apagar por último; de outra pessoa: Ver perfil · Compartilhar link · Silenciar ·
  Denunciar — a denúncia vai como "perfil" com "Flash ID" no trecho, as regras não têm o tipo flash), "Repostar", rodapé só com ícones; enquete/perguntas/contagem em cor lisa, faixa quase preta quando ninguém escolheu a cor. **Atividade** (antes Visualizações):
  fita pequena, UMA linha "5 visualizações · some em 18 h", filtros e abas em texto, respostas em linhas (tocar abre o menu). NÃO voltar os cartões de números nem as notas. Arquivo e Editar destaque sem textos. **Vídeos:** coluna só com ícone e número (curtir, comentar, republicar,
  enviar, salvar, ⋯; Compartilhar e Denunciar no ⋯), legenda em 1 linha com "mais", hashtags separadas, vídeo deitado aparece inteiro. **Vídeo do dono (14:38):** (1) câmera abria com os botões empilhados até ser medida (`arrumar` agora vale antes do 1º desenho);
  (2) a prévia ao segurar uma foto ficava até 4 s atrás da tela do app: janela que nasce transparente não conta como aberta → `.pp-previa` nas duas listas CAMADAS e nova conferência no fim da animação (tela-nativa.js). **Janela nova = pôr nas duas CAMADAS.** Teste `t-flash-videos.mjs [360] [claro]`
  (dados: `dados-flash.mjs`, apaga os flashes do emulador: não rodar junto com outro teste do Flash).
  **Duo com álbum do casal e "Em alta" sem texto (27/12/2026, prints do dono; PR depois do #414; sem regra, função nem app novo):** no cartão do duo saíram o fio entre as fotos, a pessoa com bio, os números e as fotos dela; entrou o **Álbum**: fotos do Meu diário de um dos dois que marcam o outro
  (`momentos.com`), quem pode ver cada uma continua valendo. Os dois põem até 6 por vez ali mesmo (`#dcAdicionar`, entram como "todos"), veem grande e tiram do álbum sem apagar do diário; "Editar" (data, frase, retrato) fica dentro do cartão. A prévia da rosinha mostra o mesmo álbum (não as fotos da pessoa). No Meu diário o duo é
  uma linha sem caixa, fio nem lápis: **fundo com vários degradês pequenos vira retângulo cheio na tela do app, não usar.** Explorar › Em alta: "Brasil ▾" na mesma linha dos tipos (em texto), menu só com as opções (estado por extenso). Teste `t-duo-album.mjs [claro]`.
- **Área 3 pronta: Meus negócios e planos, também no app (27/12/2026, PR depois do #416; sem regra, função nem app novo):** `negocios.html` = topo de app e linhas `cfgv`: uma por negócio (foto, "No ar · Freelances"), Criar outro perfil (menu com os
  tipos que faltam; sem nenhum, os 6 à vista), Plano (`#planoBox`), Estatísticas, Pedidos, Reclamações, Comunidade, Guia. Tocar no negócio abre a página dele (`#ngPag`, 1 passo no histórico, `state.ngPag`): Editar (diz o que falta), itens, Promoção, Estatísticas, Avaliações, Reclamações, Ver como o cliente vê, Link e QR;
  pausado ou fora do ar = uma frase e um botão. Formulário em assuntos que abrem (`.ng-sec`, valor à direita, `pintarVals`); editar começa tudo fechado, novo abre no obrigatório, e o erro ao salvar abre o assunto certo (`irSec`, `erroSec`). **Campo novo = pôr num assunto e no `pintarVals`.** Planos: linhas com bolinha (`opcao`),
  a escolhida mostra o que libera, tabela dentro de "Comparar os planos", pagamento sempre à vista embaixo (`.pl-pe`), "Não dá para pagar agora?" em duas linhas. Estatísticas sem caixas; dicas e "Como contamos" abrem. **Cor em duas partes, a pedido dele (27/12/2026: "desse jeito tá feio, pode ter uma corzinha"; PR depois do #417): os tipos para criar (`cartaoTipo`, um cartão na cor de cada classe) e o cartão do plano (`cartaoPlano`, na cor do plano, com a barra do tempo). NÃO voltar para linhas cinzas.** O resto segue neutro. Fotos: `_ver-cor.mjs [claro]`. Saíram, NÃO voltar: painel dos 7 lugares, topo em degradê, dicas
  soltas. Preços, limites e regras dos planos não mudaram. Tela "negocios" no app (telas-nativas.js, e a lista de páginas do `S.telaAppDe` em rede-app.js: **página nova de cima = pôr nos três: QUADROS, DO_APP e telaAppDe**). Formulário e planos abrem na página, por cima. Testes: `t-negocios.mjs` (pagina | app [claro] [360]); nos outros o
  formulário já vem aberto (`window.__hfSecoesAbertas`, nav.mjs; `{ secoes: true }` = como a pessoa vê) e `abrirNegocio(p, tipo, "#ngEditar")`. Toque do app numa lista que acabou de ser refeita se perdia: agora desenha de novo e acha pelo começo do nome (tela-nativa.js).
- **Entregas e corridas no estilo do app (27/12/2026, PR depois do #418; sem regra, função nem app novo):** `entregas.html` (quem pede) e `entregador.html` (quem leva) = só o mapa e o painel. É a PÁGINA também no app (o mapa ao vivo não dá para copiar por
  `ligarTelaNativa`). Pedir: Entrega | Corrida em texto, veículos em linhas, Tamanho · Quem recebe · Quem leva · Pagamento em linhas (`linha`/`grupo` em entregas-comum.js) e a oferta com o botão sempre à vista (`.ent-pe`). Acompanhar: tempo, barra das etapas, quem leva com a placa, PIN com "Enviar", 3 atalhos. Quem leva: endereço de agora,
  Navegar (Google Maps ou Waze), botão da etapa fixo; cadastro com 4 veículos lado a lado; "Meu cadastro" abre por cima e pergunta antes de descartar. Saíram, NÃO voltar: título repetido no alto do mapa, caixas, explicações. Tarifas e regras não mudaram. **O estilo novo vale só em `body.ent`** (fim do entregas.css): Presentes e Help ainda usam as
  peças de cima do arquivo. `#i-bussola` virou uma lupa: para localização usar `icExtra("mira")`. Fotos: `_ver-entregas.mjs [claro] [360|1280]`.
- **"Mensagem" no perfil não fazia nada (27/12/2026, vídeo do dono; PR depois do #419; sem regra, função nem app novo):** (1) **O Firebase deixa leitura presa:** as abas da rede dividem a cópia do aparelho e, quando duas pedem o MESMO documento quase juntas, a principal às vezes nunca
  avisa a outra: o `getDoc` espera para sempre, sem erro (provado no registro do SDK). `leitura-segura.js` `comReserva(firestore)`: passou de 1 s, lê também direto do servidor (leitura de transação) e vale a primeira. Ligado no `fb` de rede.js, mensagens-app.js e social.html; **página nova da rede que monta o próprio `fb` = usar.**
  Não cobre `getDocs` nem `onSnapshot`. (2) Abrir conversa na rede = SEMPRE `casca().abrirConversa(id)` (`prepararConversa` em vitrine.js), que abre já com "abrindo"; antes o quadro do Perfil virava a página do Mensagens, escondida atrás da tela do app. Sem resposta em 12 s, avisa. (3) "Seguir" aparecia para quem já se segue: `seguindoCerto` (rede.js); seguir
  num quadro acerta os outros (`hf-seguiu`). Aviso da vitrine.js também aparece com a tela do app por cima. Quem não segue você recebe como solicitação: é a regra que ele escolheu. Teste `t-mensagem-perfil.mjs`.
- **Presentes no estilo do app, também nele (27/12/2026, PR depois do #420; sem regra, função nem app novo):** `presentes.html` = topo com "+", Recebidos | Enviados em texto, um presente por linha (só o que espera a pessoa tem botão, "Ver") e "Quem pode me enviar" no fim (`abrirOpcoes`). Enviar numa tela só: Para (nome de quem segue ou @), os 6 presentes lado a lado
  (já começa no mimo), o detalhe, o recado com as ocasiões numa fileira e o botão sempre à vista (`.ent-pe`). Ver: ícone, valor, recado e a ação embaixo; "Desistir" agora pergunta. Saíram, NÃO voltar: cartão "Mande um presente", abas em cartões, passos numerados, resumo em caixa, explicações por tipo. Preços, limites e regras não mudaram. Tela "presentes" no app
  (telas-nativas.js + `telaAppDe`); as folhas abrem na página, por cima. Lista vazia espera o servidor antes de dizer que não carregou (`includeMetadataChanges`). Corridas: o botão só libera depois da rota (mostrava R$ 0,00). Testes: `t-presentes-app.mjs [claro]`; fotos `_ver-presentes.mjs [claro] [360|1280]`.
- **Help e pets no estilo do app, também nele (27/12/2026, PR depois do #421; sem regra, função nem app novo):** `alertas.html` = título "Help", abas em texto Help · Perdidos · Roubos · Veículos. Help: o botão vermelho grande (toque = pedir, segurar = Help rápido), os 5 telefones, Rede de Help com o valor à direita e os pedidos em linhas. **Cada seção só aparece se tem algo; embaixo, UMA linha
  diz o resto** (`secao`/`por`/`fimDaLista` em alertas.js: carregando, sem conexão, ativar a localização ou nada por perto; lista nova = `ouvir`, que espera o servidor antes de dizer que não carregou). Pedir Help numa tela: 7 motivos em ícones, recado, quem é avisado em linhas e "Enviar Help" fixo. Formulários com o nome em cima do campo, escolhas em pílulas ou ícones, botão fixo
  (`pe`). RG do pet (`pet-cadastro.js`) e Rede de Help (`help-rede.js`) refeitos do mesmo jeito, valem também no Meu diário. Vermelho só em emergência, perdido e roubado. Saíram, NÃO voltar: cartões com explicação, passos numerados, etapas com ícones coloridos, anel "4/4", "Como funciona" dos veículos (foi para a Ajuda). Cancelar o Help agora pergunta. Etapas, prazos e regras não mudaram.
  Tela "help" no app. Fundo claro de Help e Presentes estava cinza (regra com `#barraRede` do rede.css ganha: pôr o id no seletor). Corrigido: vitrine.js carregada em outra página dava erro quando o lugar mudava. Testes: `t-help-app.mjs [claro]`; fotos `_ver-help.mjs [claro] [360|1280] [so=help,pets]`.
- **Segurar a foto de perfil (27/12/2026, "o 2 não abre..." + print do Instagram: "tipo assim, mas com estilo próprio nosso"; PR depois do #416; sem regra, função nem app novo):** quem tem flash no ar tem DOIS botões na foto (o de fora se segura, o de dentro abre o flash) e no app o de dentro
  ganha o dedo: segurar não fazia nada. Agora `quemSegura(el)` (retrato.js) sobe até quem tem `_hfSegurar`: vale para qualquer botão dentro de algo que se segura; rosinha, lápis e marcador de salvo ficam de fora. Tela nova: a própria foto desfocada no fundo, nome e @, ações numa peça só (igual à prévia das publicações);
  **QR Code vira a foto**. Copiar link e QR usam o link curto `/@nick`. **Teste de segurar no app = usar o botão que está embaixo do dedo (`noDedo` em `t-foto-perfil.mjs [claro]`), não o primeiro que tem `segura`.** Junto: o toque sem efeito que o app dá no meio da página pode chegar deslocado (o navegador puxa para o botão mais perto): abria um negócio por trás do Meu diário e o voltar precisava de duas vezes; `noMeio` agora com folga de 40 px (t-um-toque paginas).
- **Painel da equipe no estilo do app (28/12/2026, última área da revisão, PR depois do #423; sem regra, função nem app novo):** as 18 seções em preto/branco, linhas em vez de caixas (bloco "Estilo da casa" no fim do admin.css, vale por cima do resto). No celular: nome da seção na barra de cima, números numa faixa de 3 colunas, filtros longos num botão "Todos ▾" (`chips(..., "nome do menu")`),
  tabelas em linhas (`.em-linhas`), itens com no máximo 2 ações + ⋯ (`enxugar`/`botaoMais` em admin-base.js: o ⋯ aperta o botão de verdade, que continua na página; botão novo num item não precisa de nada). Gráficos, números repetidos e manutenção ficam em `dobra()`. Visão geral começa pelo que espera a equipe (só o que tem algo). Chamado aberto: conversa, notas, resposta e Responder; o resto no ⋯. NÃO voltar: textos
  de explicação embaixo dos títulos, caixas de números, etiquetas em pílula, `opcoes()` abre folha e espera o "voltar" antes da ação. É a página também no app (gráficos e tabelas não vão por `ligarTelaNativa`). Papéis, regras e servidor não mudaram. Nos testes os botões e filtros aparecem todos (`html.ad-tudo`, pelo `__hfSecoesAbertas`). Testes: `t-painel-app.mjs [claro]`; fotos `_ver-painel.mjs [claro] [360|1280] [so=...]`.
- **Contas apagadas pela metade + "site" (28/12/2026, prints dele; PR depois do #424; sem regra nem app novo; deploy de `functions:apagarConta`):** apagar uma conta direto no banco (ou só o login) deixava o perfil no ar e o @ ocupado, e até o "Apagar conta" do painel não achava o @ (procurava pelo `usuarios/{uid}`). Agora a limpeza tira todo `nicknames` com aquele uid (e pets, verificação, `pref_publicas`, todas as redes) e Painel → Usuários → **Contas apagadas** (só donos) acha as sobras: sem login (já marcadas), sem cadastro mas com login (desmarcadas) e @ antigo preso. O servidor confere cada uma de novo antes de apagar (`functions/sobras.js`); conta da equipe, inteira ou criada há menos de 1 dia não é tocada. **Nunca escrever "site" para a pessoa: ela pode estar no app ("Estamos no app"). Usar "Help Floripa"** (site do conselho e "seu site" continuam). Sobraram "site" em mensagens de outras funções: trocar quando forem publicadas. Teste `t-sobras-conta.mjs`.
- **Relatórios e chat da equipe refeitos (28/12/2026, prints dele; PR depois do #425; sem regra, função nem app novo):** Relatórios: a folha branca só existe no papel/PDF; na tela é o **Comparativo** em grupos (Agora · Antes · variação, verde/vermelho conforme é bom ou ruim) e o **Dia a dia** (`historicoDiario`, tocar abre tudo do dia; o "NaN" era a data passada por `num()`). Eixo dos gráficos só com números inteiros. **Chat da equipe = o de Mensagens** (bloco no fim do admin.css: mudou lá, mudar aqui): balões, emojis (`emojis.js`), clipe (Foto ou arquivo · Chamado · Mencionar), microfone no botão redondo (tocar grava; segurar e soltar envia; arrastar para a esquerda descarta), resposta em cima do balão, deslizar para responder, "Visto há", sua foto e situação numa linha. **Canais:** ícone de cada setor, "N esperando" na lista e faixa no alto com o que espera (`C.pendenciasCanal`; `suporte:aberto@fila` abre a fila), e o que a equipe faz em cada um (`faz` e `COMO_USAR` em equipe-canais.js, escritos por mim: ele pode mudar). Sozinho no canal só entra aviso de chamado transferido ou escalado. Teste `t-relatorio-chat.mjs [claro]`.
- **Painel que cresce, Membros e Guia da equipe (28/12/2026, prints dele; PR depois do #426; sem regra nem app novo; deploy de `functions:moderacao`):** (1) Usuários e Publicações em páginas lidas do servidor (`paginar` em admin-base.js; 25 e 12); denúncias, reportes e chamados de 15 em 15 na tela. Lista comprida nova = `paginar`. (2) **As leituras do painel tinham um teto SEM ordem: passando dele, o que era novo podia não aparecer.** Agora `crescente()` (admin.js): acima do teto, as mais novas + todas as que ainda esperam; `D.parcial` busca punição e plano só de quem está na tela. Coleção nova no painel = usar ela, nunca `limit()` sem ordem. (3) Ficha em abas (Resumo · Conta · Negócios · Histórico) com o plano, prazo, origem e quanto pagou (só dono). (4) **Membros** (`admin-membros.js`): desempenho de 30 dias, notas e reclamações; dono vê tudo, moderação menos o que é dela ou de um dono, suporte e comercial só os próprios números. (5) **Guia da equipe** (`admin-guia.js`): "?" na barra de cima explica a página aberta e a página Guia junta tudo, com busca. **Mudou uma página do painel = mudar o texto lá; página nova = pôr em `GUIA`** (o `t-guia` confere). Prazos e orientações dos casos foram escritos por mim: ele pode mudar. Testes `t-membros.mjs`, `t-guia.mjs` [claro].
- **Painel sem teto e documentos autenticados (28/12/2026, pedidos dele: "pq só 5 mil?", "relatório profissional com marca autenticada da Help Floripa e de quem baixar", "Uni-lux a dona da marca"; PR depois do #427; sem regra nem app novo; deploy de
  `functions:montarResumoPainel,functions:resumoPainel,functions:documentos`):** (1) Estatísticas, Relatórios e Receita NÃO baixam mais contas: o servidor soma tudo (`resumo-base.js`, o mesmo código nos dois lados; `functions/resumo-painel.js`) e guarda em `painel_resumo/{br|uf_SC|cid_Cidade/UF}` como texto; de hora em hora até 2 mil documentos,
  de 6 em 6 h até 20 mil, 1 vez por dia depois; "Atualizar" conta de novo (10 em 10 min). Sem a função publicada, o painel conta no aparelho, em páginas (acima de 20 mil contas pergunta antes). **Número novo nos gráficos = somar em `montarResumo`, nunca ler a coleção no painel; `garantirTodasPessoas/garantirNegocios` saíram.** Lista ou planilha inteira = `percorrer` (admin-resumo.js)
  e `montar` (admin-exportar.js; mais de 50 mil linhas sai em partes). Ao abrir, o painel só lê as pessoas do que espera a equipe; as listas (`emPaginas`) buscam as outras. (2) **Todo arquivo do painel sai por `baixarDocumento` (admin-documentos.js), em PDF ou Excel:** marca Help Floripa + Uni-lux (`doc-marca.jpg`, `doc-unilux.jpg`, geradas por
  `scripts/arte/gerar-marcas-documento.py`), quem baixou, quando, código HF-XXXX-XXXX e marca d'água. O código e o SHA-256 do arquivo ficam em `documentos_emitidos` (função `documentos`; 200 por dia por pessoa); Relatórios → Conferir documento (ou o QR Code, `admin.html?conferir=`) diz quem emitiu e se o arquivo foi alterado. PDF feito em `pdf.js`/`relatorio-pdf.js`, sem biblioteca: `window.print`
  não funciona no app. Planilhas em preto e branco (vale também para as dos negócios, que saem sem código). Testes `t-escala-painel.mjs [aqui]` (6.200 contas; reiniciar o emulador depois) e `t-documentos.mjs [cel]`.
- **Início com busca única, capas por profissão, menu enxuto e barra de 6 ícones (28/12/2026, pedidos do dono; PR depois do #427; sem regra, função nem app novo):** (1) **Busca:** um campo só ("O que você procura?"), sem escolher a área; tela por cima (`busca-inicio.js`,
  `#buscaInicio.exp-busca`) que junta o que o Início já leu com uma consulta pequena por área (12 cada, `busca` array-contains), separa por tipo com "Ver todos" e diz "Não deu para procurar" quando falta resposta (nunca "não existe"). Voltando de um perfil ela reabre como estava. `index.html?q=` abre a busca (a 404 usa).
  O seletor antigo saiu (`escolha.js` ficou sem uso: o dono pode apagar). (2) **Capa de quem não tem foto = cor da área + ícone da profissão** (`capa-tipo.js` `porCapa`/`capaDaArea`; Início, vitrines, Explorar, Perfil e busca). NÃO voltar a emprestar foto (o aperto de mãos repetido). Categoria nova = pôr em `ICONE`. (3) "Perto de..."
  vem antes do banner. (4) **Menu lateral: 20 linhas** sem texto embaixo nem cor (`SECOES_MENU`); o que está na barra de baixo ou dentro de outra página não entra. NÃO voltar a encher. (5) **Barra da rede com 6 ícones** (Início · Diário · Explorar · Comunidade · Mensagens · Perfil): APROVADA por ele (28/12), a MESMA no Início e nas vitrines; o Início
  abre por cima, não é aba (`irInicio` em rede-app.js). Saíram o "+" de Anunciar (fica no menu › Anunciar no Help Floripa e no fim do Início e das vitrines) e a casinha do topo do Diário e do Perfil: NÃO voltar. Mudou um ícone = mudar em barra-rede.js, mensagens.html, rede.html e nas 7 páginas (HTML fixo). (6) **Marca do topo = ponte + HELP FLORIPA, sem a frase** (`.mk-ponte` em categoria.css), igual ao login: pedido dele com print; substitui a nota de 17/11. (7) Reclamações refeita em linhas e as 11 institucionais no
  estilo da casa (fim do info.css, `html.limpo`; "Nesta página" abre no toque). Testes `t-inicio-novo.mjs` (busca | pagina | rede), `t-menu-nacional.mjs`. `t-explorar` (4) e `t-perfil-organizado` (1) já falhavam antes.
- **Uni-lux = a empresa dona e desenvolvedora das duas marcas (28/12/2026): Help Floripa é o MARKETPLACE, Uni é a rede social.** Assinatura junto do copyright (`.da-unilux`: logo + "© Help Floripa, uma marca da Uni-lux") no login, cadastro, senha, rodapé das páginas e fim das Configurações; Sobre → "A empresa" (`#unilux`).
  A logo é o quadradinho escuro com o U e a estrela + "Uni-lux" ("-lux" laranja): `unilux-claro.webp`/`unilux-escuro.webp` (tema) e `doc-unilux.jpg` (documentos), por `scripts/arte/gerar-marcas-documento.py`. NÃO voltar a logo solta embaixo com "uma marca da" em cima. Página nova com rodapé = copiar o fecho.
- **Aviso de download e painel (28/12/2026, 3 prints dele: "baixei um relatório e fiquei sem saber se tinha baixado"; sem regra nem função nova; APK novo):** `baixando.js` (sem deps): cartão embaixo "Preparando…/Baixando…" → "Baixado em Downloads" com **Abrir** (só no app) ou o erro; com a tela do app por cima o aviso vai para ela (`__hfTelaApp`/`__hfChatApp`). **Arquivo novo para baixar = `salvarArquivo(blob, nome, aviso)`, nunca um `<a download>` solto** (demorado: `comecarDownload` antes; erro explicado por quem chamou: `aviso.sair()`). No app também sai na barra de notificações (`HFAppPlugin` `andamento`/`abrir`, canal "Downloads"; tocar abre). App antigo: só o cartão, sem Abrir. Painel: Histórico de punições em blocos (`.ad-hs`, motivo em 2 linhas com "ver mais"), Negócios com "Tipo · Categoria" numa linha, topo de Estatísticas e Relatórios = lugar · Baixar · ⋯ (Comparar e Atualizar os números) e o período em abas. Teste `t-baixando.mjs [painel|app] [claro] [360]`.
- **Início como aba, barra parada, menu lateral e botões diretos (28/12/2026, 10 prints do dono; PR depois do #432; sem regra, função nem app novo):** (1) **O Início é a 1ª aba da rede** (`ABAS`/`QUADRO_DE` em rede-app.js): fica vivo, abre com a última lista guardada no aparelho (`copia-lista.js`, chave "inicio") e o servidor entra por trás; `index.html` sozinho só leva à rede quem já entrou neste aparelho (`hf-barra-av`; o Google continua vendo o index). inicio.js separa ler (`lerServidor`) de desenhar (`pintarTudo`); trocar o lugar refaz as listas, **nunca `location.reload()`**. Leitura presa = religa e tenta de novo, e sem nada diz "Não deu para carregar". (2) **A barra de baixo e o "+" NUNCA somem ao rolar, em nenhuma tela** (só o topo some): substitui as notas antigas. (3) Menu: nome e Painel da equipe no 1º desenho (`hf-menu-perfil`, `hf-equipe-<uid>`), o menu continua aberto por trás da página que ele abre (o voltar cai nele, no mesmo lugar) e virou camada do voltar.js; o painel da equipe abre por cima. Painel da equipe só com o número, sem texto embaixo; rodapé = 4 links, logo da Uni-lux e duas linhas (©, CNPJ). (4) **Botão vai direto ao destino:** `trocar()`/`cortina()` em rede-app.js põem a aba nova por baixo ANTES de a página de cima sair; página que nasce com algo aberto (`NASCE`) só aparece já com isso na tela (**endereço novo que abre janela = pôr em `NASCE`**); `feed.html?post=` e `?flash=` abrem no Diário já carregado; `usuarios.html?acao=destaque|arquivo` não mostra o Perfil (`html.hf-nasce`). (5) O 1º "voltar" no navegador não fazia nada depois de trocar de aba (a proteção "Sair?" não guardava `hfAba`). Teste `t-inicio-aba.mjs [aba|barra|menu|direto|preso] [claro]`. `t-app-navegacao` (config), `t-mensagem-perfil` (solicitação), `t-um-toque` (Meu diário) e `t-perto` (fim) já falhavam antes, iguais.
- **Reclamações de volta ao amarelo, com cartões e perfil completo (01/01/2027, prints dele: "tá feia, o modelo de antes tá mais bonita"; PR depois do #434; sem regra, função nem app novo):** SUBSTITUI a versão em linhas cinzas de 28/12: **NÃO voltar a ela.** Estilo próprio em `reclamacoes.css` (amarelo = a página; risco e bolinha na cor da área; situação em verde/azul/âmbar/vermelho), o que
  era dela saiu do info.css. Lista: capa, seu painel, números, 4 abas com o número em cima (cabem em 360 px) e um cartão por reclamação com o trecho da resposta. **Perfil da pessoa** (`?pessoa=`): foto, selo, desde quando, Recebidas | Enviadas, anel com % respondidas, tempo de resposta (o do meio), do que reclamam e os negócios com a nota (tocar mostra só as dele; `?negocio=` abre assim). A frase ("Responde todas",
  "Responde algumas"...) sai só dos números (`situacaoDe`): nunca inventar nota de reputação. Conta apagada = "Ex-usuário". **Lugar e área ficam numa gaveta, no botão ao lado da busca (print dele riscando as duas fileiras, 01/01/2027: "compactada, que não pegue muito espaço"): NÃO voltar as fileiras.** Corrigidos: o voltar do celular fecha a reclamação aberta (`.rec-modal` no voltar.js) e "aguardando" não conta mais a resolvida sem resposta. Dados e fotos: `dados-reclamacoes.mjs`, `_ver-reclamacoes.mjs`; teste `t-reclamacoes-perfil.mjs [claro] [360]`.
- **Reclamações rápida, desenhada pelo app e com cartões novos (01/01/2027, 2 prints dele: "demorando demais", "essa página tá nativa?", "os cards tão muito amadores"; PR depois do #436; sem regra, função nem app novo):** não era nativa; agora é tela do app ("reclamacoes" e "reclOutra", a de uma pessoa). Demora: lia 100 + 100 e só desenhava no fim, e
  **cada nota antiga guarda a foto de quem deu dentro dela (`autorFoto`, até 200 KB)**: nunca ler `avaliacoes` em lista grande. Agora 10 primeiras, depois de 30 em 30; abre com a última lista guardada (`copia-lista.js`, chave "reclamacoes"); leitura presa = `insistir`. 1ª visita com 90 notas pesadas no 4G simulado: 30 s → 5,5 s; 2ª: 0,3 s. Cartão: quem recebeu (foto com o selo da área), situação em texto com bolinha,
  motivo em destaque, relato, quem reclamou e a resposta com um risco do lado. NÃO voltar: faixa colorida no alto, etiquetas em pílula, caixa da resposta, "Ver tudo", faixa de números repetida. Busca numa tela por cima (`#buscaModal`). Número nas abas só quando conta todas. Teste `t-reclamacoes-app.mjs` (rapido | app [claro]).
- **Reclamações em nível nacional (02/01/2027, "pode começar a preparar"; PR depois do #437; sem regra nem app novo; deploy dos ÍNDICES e de `functions:avaliacoes,functions:horaCerta,functions:negocios,functions:perfil,functions:apagarConta`):** antes a busca e os filtros só olhavam o que o celular tinha carregado e o perfil parava em 200. Agora cada reclamação leva `rec` (só o servidor grava; `reclamacoes-indice.js`, copiado para functions/): `rec.f` = combinações prontas de lugar, área, situação, negócio e pessoa (UM índice serve para todos os filtros) e `rec.busca` = palavras. Os números de cada pessoa ficam somados em `notas/rec_{uid}`; as abas contam no servidor. Busca também mostra os NEGÓCIOS com o nome, com ou sem reclamação. Foto da reclamação vai para o Storage; `autorFoto` só guarda link. Depois do deploy a `horaCerta` preenche as antigas sozinha (`notas/rec_estado.pronto`); até lá, ou sem os índices, a página usa o jeito antigo. **Filtro novo = pôr a combinação em `montarRec` e subir `VERSAO` (refaz todas). Quem gravar em `avaliacoes`, `queixas` ou `reclamacoes` no servidor chama `indexarJa`; nome ou cidade mudou = `avisarMudanca`.** Teste `t-reclamacoes-escala.mjs [360]`.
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
