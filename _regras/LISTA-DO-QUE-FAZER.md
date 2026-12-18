# Help Floripa — roteiro do que fazer (atualizado em 18/12/2026)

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
- [ ] **(você)** Link dos e-mails em Authentication → Templates → Personalizar URL de ação
      (`https://helpfloripa.com.br/conta-acao.html`), nome público "Help Floripa" e textos (`EMAILS-LEIA-ME.md`).
      **18/12/2026: BLOQUEADO pelo Firebase** — ao salvar o modelo aparece "As atualizações de modelos de e-mail não
      estão disponíveis para este projeto" (restrição do Google contra spam). Idioma já está em Português (Brasil).
      Caminhos: (a) pedir ao suporte do Firebase (link no aviso) para liberar; (b) e-mails próprios: Cloud Function
      gera o link com o Admin SDK (`generatePasswordResetLink`/`generateEmailVerificationLink`), troca para
      `conta-acao.html` com o mesmo `oobCode` e envia por um provedor (ex.: Resend) saindo de @helpfloripa.com.br —
      fazer junto com os e-mails do domínio (Etapa 7). Até lá os e-mails padrão do Firebase continuam funcionando.
- [x] **(eu)** Atualizar os testes que ainda estão velhos: `t-explorar`, `t-sugestoes-online`, `t-perto`,
      `t-principais`, `t-busca-regiao`, `t-deslizar-responder`, `t-forms` (18/12/2026, todos passando).
      Achado junto: o conversor de cidades antigas (`local-conta.js`) ainda gravava negócios/anúncios direto e as regras
      recusavam; agora vai pela função `negocios` (teste `t-local-conversor.mjs`).

## Etapa 2 — Conferir o que está no ar (juntos, com duas contas)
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
- [ ] Foto da ponte (`ponte-help.webp`, sem autorização) ainda no Início, no login e na 404: tirar também?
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
1. [ ] Páginas de acesso e institucionais (login, cadastro, ajuda, termos...)
2. [ ] Início e as 6 vitrines (Freelances, Delivery, Shopping, Imóveis, Saúde, Automotivo)
3. [ ] Meus negócios e planos
4. [ ] Mensagens (conversas, chamadas, notas, figurinhas)
5. [ ] Perfil e Meu diário (Social)
6. [ ] Notificações e sino
7. [ ] Corridas/entregas, presentes, Help e pets
8. [ ] Comunidade (Mural)
9. [ ] Diário e Flash
10. [ ] Explorar
11. [ ] Painel da equipe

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
- [ ] **(você)** Adicionar o app Android no Firebase (`br.com.helpfloripa.app`) e baixar o `google-services.json`.
- [ ] **(você)** Compilar no Android Studio e testar no celular (`APP-ANDROID-LEIA-ME.md`).
- [ ] **(juntos)** Corrigir o que aparecer no app e preparar a Play Store.

## Etapa 7 — Abrir e divulgar
- [ ] **(você)** Liberar o site (tirar o bloqueio de login) — só quando você disser que está pronto.
      Inclui ligar o provedor **E-mail/senha** em Authentication → Método de login (está DESATIVADO de propósito
      desde antes de 18/12/2026: quem já estava conectado continua, ninguém novo entra nem se cadastra) e então fazer
      o teste do link dos e-mails (recuperar senha → página "Criar senha nova" do site).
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
