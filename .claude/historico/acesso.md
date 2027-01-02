# Histórico: Login, cadastro, e-mails, páginas institucionais e Google
<!-- Não ler inteiro: python3 .claude/skills/economia/economia.py buscar "palavra" --area acesso -->

- **Aviso de manutenção (PR depois do #63, sem regra nova):** `manutencao.js` (importado pelo firebase.js, todas as
  páginas, também sem login): cartão fixo embaixo com X; fechado só volta em nova sessão ou com texto novo. Liga/desliga
  e texto em `ATIVO`/`TITULO`/`TEXTO`/`PREVISAO` no topo do arquivo (aumentar o `?v=` no firebase.js). Não bloqueia nada.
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
- **Sobre com a história (mesmo PR #85):** sobre.html ganhou "Por que a Help Floripa existe" (os dois lados), "Como funciona"
  (intermediadora, sem vínculo, preço combinado), "Nossa história" detalhada (2025 ideia/ecossistema/marca; 2026 plataforma,
  rede social, Saúde e Comunidade; Hoje "Pronta para crescer"), "Como a Help Floripa se sustenta" (grátis para quem procura,
  planos para negócios, Comunidade grátis, dados não vendidos) e "Nada inventado". Hero manteve "para todo o Brasil" (área de
  atuação ainda em aberto). Nada privado na página (R$ 50 mil, Finep, cofundador, comissão). Foto do menu lateral com borda
  neutra (`.gaveta-avatar`; anel colorido só para quem tem flash).
- **Abas e listas das páginas institucionais (PR depois do #114, sem regra nova):** `.nav-inst` em ordem alfabética nas 11
  páginas (Ajuda, Clientes, Contato, Diretrizes, Negócios, Parcerias, Privacidade, Segurança, Sobre, Termos). Listas com ícone
  (`.lista-check`, `.plano-mini`, `.confianca`, `.dicas`) deixaram de ser `display: flex`: o ícone fica `position: absolute` e o
  texto corre (com flex, `<strong>`/`<a>` no meio da frase viravam colunas, ex.: Diretrizes seções 1 e 4, Segurança).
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
- **Google com atalhos embaixo (20/12/2026, PR depois do #315, sem regra nova):** prints dele (queria como o Facebook:
  "Help Floripa" + atalhos). Os atalhos (sitelinks) e o bloco do app o Google escolhe sozinho; o que dá para fazer: título do
  login só "Help Floripa" (era "· Entrar ou criar conta"), títulos curtos em Criar conta e Anuncie seu negócio, e links internos
  no rodapé do login (Criar conta, Esqueceu a senha?, Anunciar, Ajuda, Contato, Segurança, Sobre, Termos, Privacidade). O bloco
  "Instalar" aparece quando o app estiver na Google Play. Falta ele: Search Console → pedir nova indexação do login.html e do `/`.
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
- **Uni-lux = a empresa dona e desenvolvedora das duas marcas (28/12/2026): Help Floripa é o MARKETPLACE, Uni é a rede social.** Assinatura junto do copyright (`.da-unilux`: logo + "© Help Floripa, uma marca da Uni-lux") no login, cadastro, senha, rodapé das páginas e fim das Configurações; Sobre → "A empresa" (`#unilux`).
  A logo é o quadradinho escuro com o U e a estrela + "Uni-lux" ("-lux" laranja): `unilux-claro.webp`/`unilux-escuro.webp` (tema) e `doc-unilux.jpg` (documentos), por `scripts/arte/gerar-marcas-documento.py`. NÃO voltar a logo solta embaixo com "uma marca da" em cima. Página nova com rodapé = copiar o fecho.
- **Páginas públicas sem ".html" (02/01/2027, print do Google que ele mandou; "só nas páginas públicas"):** as 11 institucionais aparecem como `/ajuda`, `/termos`... O arquivo continua `ajuda.html` (o GitHub Pages abre os dois) e os links de dentro também: a página troca o próprio endereço ao abrir na aba do navegador. Dentro da rede e do app nada muda. Canonical, prévia e sitemap com o endereço limpo; `sw.js` usa a mesma cópia para os dois. Não melhora velocidade: é aparência. Login, cadastro e o resto ficam com ".html" (muitas conferências pelo nome). Teste `t-endereco-limpo.mjs`.
