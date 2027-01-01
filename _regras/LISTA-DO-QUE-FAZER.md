# Help Floripa — roteiro do que fazer (atualizado em 01/01/2027)

Regra para não ficar corrigindo para sempre: **uma etapa por vez, um PR por área, e só passa para a próxima quando a
anterior estiver marcada como pronta.** Marcar [x] quando o dono confirmar.

Legenda: **(você)** = só o dono faz · **(eu)** = o Claude faz · **(juntos)** = você manda prints/testa, eu corrijo.

## Feito (para não perguntar de novo)
- [x] Plano Blaze, Storage (regras, CORS, fotos migradas) e índices (33).
- [x] Regras publicadas (última vez em 13/12/2026: 9 partes, 1243 testes) e as funções no ar; nada aberto em
      `REGRAS-PENDENTES.md`.
- [x] "Responde rápido" pelo servidor (`FUNCOES_LIGADAS = true`) e `USAR_STORAGE = true`.
- [x] App Check registrado (Fraud Defense) e as funções em "anotar".
- [x] TTL de `servidor_eventos` e permissão do token da `horaCerta`.
- [x] Visibilidade justa: no máximo 1 pagante nos 4 cartões depois de cada espaço pago (decidido em 14/12).
- [x] App Android criado (Capacitor, `app-android/`) — falta só compilar (etapa 6).
- [x] Votos das enquetes dos comentários e conferência dos arquivos do Storage (publicados em 13/12).
- [x] Testes atualizados em 14/12: `t-pausado`, `t-flash3`, `t-guardados`, `t-duo-salao`, `t-x-transicoes` e outros.

---

## Etapa 1 — Arrumar a casa (rápido, antes de tudo)
- [x] **(você)** No painel, uma vez: Publicações → "Guardar o que já está escondido". (feito em 18/12/2026)
- [x] **(você)** Segredo `FIREBASE_SERVICE_ACCOUNT` no GitHub (Settings → Secrets → Actions): liga a limpeza automática
      das contas apagadas. Obrigatório antes de abrir ao público. NUNCA mandar a chave no chat.
      Feito em 18/12/2026: execuções #76/#77 rodaram o relatório e a limpeza (0 contas vencidas).
- [x] **(você)** E-mails da conta com a cara do Help Floripa. O Firebase BLOQUEOU a edição dos modelos (18/12/2026);
      decidido por você: **caminho 2, e-mails próprios**. Feito em 18/12/2026: conta no Resend, domínio verificado
      (DNS na Locaweb), segredo `RESEND_API_KEY`, função `emailConta` publicada e `EMAILS_PROPRIOS = true`.
      Conferir de verdade no lançamento (etapa 7), quando o login por e-mail/senha for ligado.
- [x] **(eu)** Atualizar os testes que ainda estão velhos: `t-explorar`, `t-sugestoes-online`, `t-perto`,
      `t-principais`, `t-busca-regiao`, `t-deslizar-responder`, `t-forms` (18/12/2026, todos passando).
      Achado junto: o conversor de cidades antigas (`local-conta.js`) ainda gravava negócios/anúncios direto e as regras
      recusavam; agora vai pela função `negocios` (teste `t-local-conversor.mjs`).

- [x] **(eu)** Padrão de qualidade e segurança aplicado (18–19/12/2026, PR #293): e-mails da conta (`t-emails-abuso`,
      20 verificações; ninguém trava o e-mail de outra pessoa), `conta-acao.html`, `login.html` e `cadastre-se.html`
      protegidos contra embutir/desvio/injeção, com teste de cada um (`t-conta-acao-protecao`, `t-login-protecao`,
      `t-cadastro-protecao`). As outras 39 páginas ficaram para o fim (etapa 7).
- [x] **(você)** Depois de mesclar o PR #293, no Cloud Shell (publicadas por ele em 19/12/2026, "Deploy complete!"):
      `cd ~/hf && git fetch origin && git reset --hard origin/main` e
      `FUNCTIONS_DISCOVERY_TIMEOUT=120 npx firebase-tools@latest deploy --only functions:emailConta,functions:perfil`
      (limites novos dos e-mails e nome com < > { } recusado).
- [x] **(você, opcional)** Apagar sozinho os limites velhos dos e-mails (TTL ligado por ele em 19/12/2026):
      `gcloud firestore fields ttls update expiraEm --collection-group=email_limites --enable-ttl --project=helpfloripa-61e0d`
- [x] **(juntos)** E-mails próprios conferidos de verdade (19/12/2026): domínio do Resend só ficou **Verificado** em
      19/12 01:26 (antes estava "Não iniciado"); domínio `helpfloripa.com.br` em Domínios autorizados do Firebase; PRs
      #295, #296 e #297 mesclados (e-mail reorganizado, abrir o e-mail no aplicativo, páginas de senha numa tela só).
- [x] **(você)** Publicar de novo o e-mail reorganizado do PR #297: `cd ~/hf && git fetch origin && git reset --hard
      origin/main` e `FUNCTIONS_DISCOVERY_TIMEOUT=120 npx firebase-tools@latest deploy --only functions:emailConta`.
- [x] **(você)** Páginas de acesso no computador: decidido manter as DUAS colunas (19/12/2026); as 3 do e-mail voltaram.
- [ ] **(você responde)** Foto do remetente no Gmail (BIMI) fica para depois?
- [x] **(você)** Publicar as regras (9 partes em `_regras/`, 1259 testes): reconexão das ligações (`chamadas.reoferta/reresposta`).
- [x] **(você)** Notificações com o app/site fechado (chave mandada e posta no site em 19/12/2026): gerar a chave Web Push (Firebase → Configurações do projeto → Cloud
      Messaging → Configuração da Web → Gerar par de chaves) e mandar a chave PÚBLICA. (O app Android já tem: segredo
      GOOGLE_SERVICES_JSON no GitHub desde 14/12, o APK compilado sai "com notificações".)
- [ ] **(você, depois de umas semanas de e-mails sem problema)** DMARC na Locaweb de `p=none` para `p=quarantine`.

- [ ] **(você)** Auditoria de 21/12/2026 (8 partes), depois de mesclar o PR das correções: publicar as funções (planos,
      pagamento, corrida e App Check). Não há regra nova do Firestore.
- [x] **(eu)** Aba Chamadas: perdidas antigas contando como novas (22/12/2026).
- [x] **(você)** 12 funções publicadas em 01/01/2027, segundo o dono: apagarConta, moderacao, montarResumoPainel,
      resumoPainel, documentos, horaCerta, perfil, planos, roubos, suporte, entrar e emailConta.

## Etapa 2 — Conferir o que está no ar (juntos, com duas contas)
**Conferida pelo Claude com duas contas no ambiente de teste em 25/12/2026: tudo passou.** Falta só a vida real, no celular.
Antes da publicação só dava erro ou "falta publicar". Agora dá para conferir de verdade. Mandar o que falhar.

| Sistema | Como conferir |
|---|---|
| Solicitações de mensagem | Uma conta nova manda mensagem para você: deve cair em "Solicitações". Testar aceitar e recusar. |
| Notas | Criar uma nota no celular e abrir no computador. |
| Help, pets (RG + achados), roubos e veículos | Help de teste com outra conta do Social. Pet perdido × achado parecido. |
| Presentes e localização em tempo real | Mandar mimo, vale, produto e localização ao vivo para outra conta. |
| Entregas e corridas | A conta A pede, a conta B (entregador) aceita. Testar PIN e avaliação. |
| Pedido do chat | Pedir no Delivery/Shopping: o cartão deve chegar com os preços do cardápio. |
| Agendadas | Agendar uma publicação para daqui a 10 min e fechar o app: deve sair sozinha. |
| Social Seguidores/Amigos | Mudar "Quem vê as conexões" e abrir com outra conta. |
| Ligações | No 4G pode falhar até ligar o TURN (etapa 5). |

## Etapa 3 — Decisões (você responde, eu aplico)
- [ ] Confirmar o que eu escolhi: preços do **Pro R$ 39,90** e **Premium R$ 59,90**; descontos **10/15/20%** em
      3/6/12 meses; "retrato" como nome da foto dos dois no Social.
- [ ] Foto da ponte sem autorização: ficou só no Início, por enquanto (25/12/2026). Trocar antes de abrir ao público.
- [x] Idade mínima: fica 16 (25/12/2026).
- [ ] Endereço da empresa no site: a lei do comércio eletrônico (Decreto 7.962/2013) pede CNPJ e endereço. Perguntar ao advogado qual pode aparecer, sem mostrar o da sua casa.
- [ ] "Social" nos textos do Help, presentes e notificações: trocar por "Meu diário"?
- [ ] Login com Google/Facebook: continua só e-mail e senha (como no documento)?
- [ ] Área de atuação: todo o Brasil ou começar por Florianópolis?
- [ ] Conta privada: o que fica só para seguidores aprovados?
- [ ] Corridas e entregas: tarifas sugeridas, comissão (sim/não, quanto), seguro e regras municipais de passageiro.
- [ ] A Ponte (rede social): fica neste site ou vai para o repositório `Ponte-`?
- [ ] Advogado: Termos (planos, arrependimento de 7 dias), corridas de passageiro, publicidade de saúde, Comunidade.

## Etapa 4 — Revisão por área (juntos; uma rodada só, celular 360 px, claro e escuro)
Para cada área: você manda os prints do que incomoda **de uma vez**, eu corrijo num PR, você confere e marca.
Ordem sugerida (do que o público vê primeiro para o interno):
1. [ ] Páginas de acesso e institucionais — revisadas pelo Claude em 25/12/2026 (`t-area1.mjs`); falta você olhar
2. [x] (25/12/2026) Início e as 6 vitrines (Freelances, Delivery, Shopping, Imóveis, Saúde, Automotivo)
3. [x] Meus negócios e planos (27/12/2026, também no app)
4. [ ] Mensagens (conversas, chamadas, notas, figurinhas)
5. [ ] Perfil e Meu diário (Social)
6. [ ] Notificações e sino
7. [ ] Corridas/entregas, presentes, Help e pets — refeitos em 27/12/2026; falta você olhar
8. [ ] Comunidade (Mural)
9. [ ] **(PRÓXIMA: rede social primeiro)** Diário (compacto em 26/12/2026, falta você olhar) e Flash
10. [ ] Explorar
11. [ ] Painel da equipe — refeito em 28/12/2026 (`t-painel-app.mjs`); falta você olhar

## Etapa 5 — Ligar o que depende de segredo (você cria, eu ligo no site)
Me avise depois de cada um. Os segredos vão só pelo Cloud Shell, nunca no chat.
- [ ] **App Check em "Exigir"**: só quando App Check → APIs mostrar quase tudo "Verificado" (em 13/12: 38–49%)
      (`APPCHECK-LEIA-ME.md`).
- [ ] **Mercado Pago** (pagamento automático Pix + cartão): `PAGAMENTO-LEIA-ME.md`; testar com cartões de teste e
      depois trocar para as credenciais de produção.
- [ ] **TURN das ligações** (Cloudflare): `TURN-LEIA-ME.md`.
- [ ] **Notificações com o app fechado**: chave Web Push (`PUSH-LEIA-ME.md`).
- [ ] **Medir o desempenho** alguns dias depois: `python3 _regras/medir-desempenho.py` no Cloud Shell.

## Etapa 6 — App Android
- [x] **(você)** Adicionar o app Android no Firebase e pôr o `google-services.json` no segredo GOOGLE_SERVICES_JSON (feito em 14/12/2026; o GitHub Actions compila "com notificações").
- [ ] **(você)** Compilar no Android Studio e testar no celular (`APP-ANDROID-LEIA-ME.md`).
- [ ] **(juntos)** Corrigir o que aparecer no app e preparar a Play Store.

## Etapa 7 — Abrir e divulgar
- [ ] **(você)** Liberar o site (tirar o bloqueio de login) — só quando você disser que está pronto.
      Inclui ligar o provedor **E-mail/senha** em Authentication → Método de login (está DESATIVADO de propósito
      desde antes de 18/12/2026: quem já estava conectado continua, ninguém novo entra nem se cadastra) e então fazer
      o teste do link dos e-mails (recuperar senha → página "Criar senha nova" do site).
- [ ] **(eu, decidido por você em 19/12/2026: "no final do projeto")** Proteção e correções nas **39 páginas** que
      ainda têm a proteção antiga contra embutir (`window.top !== window.self`, que deixa a página À MOSTRA num quadro
      com os scripts desligados): 404, admin, ajuda, alertas, automotivo, clientes, como-ordenamos, comunidade,
      configuracoes, conta, contato, delivery, diretrizes, entregador, entregas, feed, imoveis, index, mensagens, mural,
      negocios, notas, notificacoes, presentes, privacidade, profissionais, reclamacoes, recuperar-senha, saude, seguranca,
      servicos, shopping, sobre, social, socios-parcerias, suporte, termos, usuarios, verificar-email.
      Como fazer (igual ao login/cadastro): trocar o script por `<style id="hfSoSozinha">html{display:none!important}</style>`
      + script que só tira o estilo quando `top === self` (ou a rede.html do próprio site, nas páginas que abrem dentro
      dela; as páginas em modo leitura `?leitura=1` — termos/privacidade — e a ajuda/suporte embutidas no Mensagens
      precisam continuar abrindo no próprio site). Para cada página, no padrão de qualidade: revisar o código que ela usa
      (endereço com ?redirect=/?continuar=/ids, textos de quem usa, erros que aparecem em inglês, clique duplo, sem
      internet, servidor recusando), corrigir, escrever o teste com os casos de erro e fazer a contraprova (o teste tem
      que falhar com a página antiga). Modelo: `_testes/t-login-protecao.mjs` e `t-cadastro-protecao.mjs`.
      Começar por recuperar-senha e verificar-email (acesso), depois as que mexem com conta e dinheiro
      (configuracoes, conta, negocios, mensagens, admin), depois o resto. Um PR por grupo.
- [ ] **(você)** Search Console: enviar o `sitemap.xml` e pedir nova indexação do `/` e do `login.html`.
- [ ] **(você)** Perfil da Empresa no Google.
- [ ] **(você)** E-mails do domínio (imprensa@, privacidade@, juridico@, contato@) → depois eu troco no site.
- [ ] **(você)** Mapbox: criar a chave pública e me mandar (`MAPBOX-LEIA-ME.md`).

## Manutenção (eu faço quando sobrar tempo, sem mexer no visual)
- [ ] Conta apagada: tirar também as vistas e reações que a pessoa deixou nos flashes dos outros.
- [ ] Pedir data de nascimento e gênero a quem não tem (sem isso a conta fica fora das publicações com público por
      idade/gênero).

## Guardado para depois (não mexer agora)
- Música no Flash.
- Cartão "Ofertas" no Início.
- Motoristas e entregadores da Freelances enquanto as corridas não saem.
- Parcelamento no cartão e renovação automática dos planos.
- Cloudflare Pages e repositório privado.
- Futuro: SLU/LTDA para o Pix mostrar "Help Floripa".
