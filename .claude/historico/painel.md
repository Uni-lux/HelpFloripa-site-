# Histórico: Painel da equipe, suporte, moderação e verificação
<!-- Não ler inteiro: python3 .claude/skills/economia/economia.py buscar "palavra" --area painel -->

- Etapa 4 (PR #32): **mesclada**. Mudou regras: avaliação com vínculo, `denuncias.contexto`, equipe abre
  `suporte/{id}` para qualquer pessoa (`abertoPor`), `atendimento.semana/almoco/volta`.
- PR #35 (mesclado): chat da equipe em tela cheia no celular e no topo do menu, gráficos de colunas sem nomes
  sobrepostos (quebra em 2 linhas ou vira barras deitadas) e Estatísticas sem contas falsas do registro de ações.
- Chat da equipe no padrão da página de Mensagens (abas Individual | Equipe, mesmos ícones, balões, campo e
  botão com seta; no celular ocupa a tela toda; "Adicionar alguém" no ⓘ). Atendimento salva sozinho
  (`agendarSalvarAtend`, status "✓ Salvo"); com ausência ligada o horário aparece junto ("Horário: ...").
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
- **Anexos no suporte (PR #70, MUDA REGRA — não publicada; 12 partes, 368 testes):** `anexos-suporte.js` (sem rede.js,
  usado por suporte.js e admin-secoes.js): `suporte/{id}/mensagens.anexo` {tipo imagem|video|arquivo, url, nome}; foto
  reduzida para JPEG ≤700 KB no doc (ou Storage), vídeo só com Storage, PDF ≤500 KB no doc (20 MB com Storage); regra
  `anexoOk` (data:image/jpeg|application/pdf ou firebasestorage, ≤750000) e texto vazio só com anexo. Novo chamado: até 3
  anexos (mensagens depois do `inicio`); conversa: clipe `#chAnexar`; painel: "Anexar foto ou PDF" na resposta. Sem as
  regras: texto vai e o anexo avisa. Cabeçalhos (chat, equipe `.eq-topo`, suporte) com `user-select: none` (sem as
  "pinças" ao segurar). Teste `t-suporte-anexo.mjs`.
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
- `planilha.js`: Excel em OOXML à mão (capa Resumo, gráfico, tabela com total, A4). Qualquer mudança: validar.
- `admin-chat.js` + `admin.css` (classes `eq-`): chat da equipe estilo mensageiro.
- `admin-secoes.js`: Estatísticas (filtro Estado→Cidade→Bairro via `localDe`), Relatórios, Excel com capa.
- **Etapa 4** — `avisos-equipe.js`: avisos (`avisos/`) e respostas do suporte (`suporte/`, `ultimaDe: equipe`)
  como "Suporte Help Floripa" (selo oficial) em notificações, sino, Mensagens e faixa nas mensagens; leitura do
  chamado em `usuarios/{uid}.suporteLido` (sem regra nova); `suporte.html?chamado=` / `?aviso=`. Janela ao abrir o
  site (firebase.js) só para avisos alerta/grave. `admin-denuncia.js`: conteúdo denunciado com contexto (ids em
  `denuncias.contexto`, lidos um a um). `avaliacoes.js`: `podeAvaliarCliente` + `gravarComMotivo` (motivo real,
  renova token). Atendimento (`mensagens.html`): `semana` = lista de 7 textos "HH:MM-HH:MM" ou "" validada com UM
  regex (`join(';')`) — por dia estourava 1.000 expressões; com regras antigas grava compatível no público e
  completo em `usuarios/{uid}.atendimento`, `completarAtendimento()` completa depois.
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
- **Lista dos perfis para apagar os de teste (01/01/2027, pedido dele):** `scripts/limpeza/listar-perfis.mjs`, rodado por ele no Cloud Shell. Só lê: conta, última entrada e o que tem no ar (e-mail escondido, equipe marcada). Apagar é no painel, "Apagar conta". Não colar a lista no repositório, que é público.

- **Painel abre na hora (02/01/2027, "a página de ADM demora"; sem regra nem função nova):** ficava em "Carregando dados..." até a última de umas 70 consultas, em cinco levas, uma esperando a outra. Agora saem juntas, e a tela abre com a cópia do aparelho (listas do cache do próprio banco, totais na
  `copia-lista.js`, chave "painel", só números; some ao sair da conta; só depois de conferir que a pessoa é da equipe). O dado novo entra por trás, sem trocar a tela de quem está escrevendo ou com janela aberta. Banco com 350 ms de atraso: 6,4 s → 5,0 s na 1ª vez e 1,4 s nas outras. Teste `t-painel-rapido`.
- **Suporte sem chamados abre na hora (02/01/2027):** a cópia `hf-sup-lista-` guarda `em` (quando o servidor respondeu) e a lista vazia vale por 3 dias; sem resposta, diz que não carregou. 1,3 s → 0,2 s. Teste `t-diario-suporte-rapido suporte`.
- **1ª visita ao painel (02/01/2027, print do dono preso em "Carregando dados do Help Floripa..."; sem regra nem função nova):** sem cópia no aparelho, nada aparecia até a última de umas 70 consultas, e 69 arquivos vinham em fila. Agora `carregar()` vem por partes (`C.espera = { listas, totais }`): a tela na hora com linhas cinza, cada parte quando chega. Contagem recusada vira "—" (antes "0"). Arquivos juntos por `modulepreload` no admin.html (versões acertadas pelo `versoes.py`) e, para quem é da equipe, guardados antes pelo menu (`guardarPainel`, 3 por vez, fora de 2G/economia). Rede de celular simulada, aparelho zerado: 8,5 s → tela 3,1 s, listas 6,1 s, tudo 7,2 s. Medir com `med-painel.mjs`. Testes `t-painel-primeira` e `t-painel-guardado`. Nativo: o painel tem estilo de app, mas ainda é página dentro do app.
