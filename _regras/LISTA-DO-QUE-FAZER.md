# Help Floripa — lista do que fazer (atualizada em 13/12/2026)

Regra para não ficar corrigindo para sempre: **uma área por vez, um PR por área, e só passa para a próxima quando a
anterior estiver marcada como pronta.**

## Feito (para não perguntar de novo)
- [x] Plano Blaze, Storage (regras, CORS, fotos migradas) e índices (33).
- [x] Regras publicadas (última vez em 13/12/2026: 9 partes, 1243 testes) e 21 funções no ar.
- [x] "Responde rápido" pelo servidor (`FUNCOES_LIGADAS = true`) e `USAR_STORAGE = true`.
- [x] App Check registrado (Fraud Defense) e as funções em "anotar".
- [x] TTL de `servidor_eventos` e permissão do token da `horaCerta`.

## 1. Só você pode fazer
- [ ] **App Check em "Exigir"**: depois de cerca de 1 semana, ver em App Check → APIs se quase tudo está "Verificado"
      (`APPCHECK-LEIA-ME.md`).
- [ ] **Segredos de verdade** (hoje os 4 estão como "pendente"):
      - Mercado Pago: `PAGAMENTO-LEIA-ME.md`.
      - TURN das ligações no 4G: `TURN-LEIA-ME.md`.
      - Chave Web Push das notificações com o app fechado: `PUSH-LEIA-ME.md`.
      Me avise depois de cada um para eu ligar a chave no site.
- [ ] **Medir o desempenho**: `python3 _regras/medir-desempenho.py` no Cloud Shell, alguns dias depois da publicação.
- [ ] **Segredo `FIREBASE_SERVICE_ACCOUNT` no GitHub** (limpeza automática de contas). Obrigatório antes de abrir ao
      público.
- [ ] **Link dos e-mails** em Authentication → Templates (`EMAILS-LEIA-ME.md`).
- [ ] **Search Console** (sitemap).
- [ ] **E-mails do domínio** (imprensa@, privacidade@, juridico@, contato@).
- [ ] **Mapbox**: criar a chave pública e me mandar (`MAPBOX-LEIA-ME.md`).
- [ ] No painel, uma vez: "Guardar o que já está escondido" (Publicações).

## 2. Decisões suas (eu não invento)
- [ ] Visibilidade justa: no máximo 1 pagante nos 4 cartões depois de cada espaço pago?
- [ ] Corridas e entregas: tarifas sugeridas, comissão (sim/não, quanto), seguro e regras municipais de passageiro.
- [ ] Conta privada: o que fica só para seguidores aprovados?
- [ ] App nativo (Capacitor) para tela inteira de verdade e GPS com a tela apagada: agora ou depois?
- [ ] Área de atuação: todo o Brasil ou começar por Florianópolis?
- [ ] Advogado: Termos (planos, arrependimento de 7 dias), corridas de passageiro, publicidade de saúde, Comunidade.
- [ ] A Ponte (rede social): fica no mesmo site ou vai para o repositório `Ponte-`?

## 3. Conferir agora que as regras estão no ar
Antes da publicação só dava erro ou "falta publicar". Agora dá para conferir de verdade:

| Sistema | Como conferir |
|---|---|
| Solicitações de mensagem | Uma conta nova manda mensagem para você: deve cair em "Solicitações". Testar aceitar e recusar. |
| Notas | Criar uma nota no celular e abrir no computador. |
| Help em etapas, pets (RG + achados), roubos e veículos | Help de teste com outra conta do Social. Pet perdido × achado parecido. |
| Presentes e localização em tempo real | Mandar mimo, vale, produto e localização ao vivo para outra conta. |
| Entregas e corridas | A conta A pede, a conta B (entregador) aceita. Testar PIN e avaliação. |
| Pedido do chat | Pedir no Delivery/Shopping: o cartão deve chegar com os preços do cardápio. |
| Agendadas | Agendar uma publicação para daqui a 10 min e fechar o app: deve sair sozinha. |
| Social Seguidores/Amigos | Mudar "Quem vê as conexões" e abrir com outra conta. |
| Ligações | No 4G pode falhar até ligar o TURN. |

## 4. Revisão por área (uma rodada só, celular 360 px, claro e escuro)
Para cada área: você manda os prints do que incomoda **de uma vez**, eu corrijo num PR, você confere e marca.
- [ ] Início e as 6 vitrines (Freelances, Delivery, Shopping, Imóveis, Saúde, Automotivo)
- [ ] Diário e Flash
- [ ] Explorar
- [ ] Comunidade (Mural)
- [ ] Mensagens (conversas, chamadas, notas, figurinhas)
- [ ] Perfil e Meu diário (Social)
- [ ] Meus negócios e planos
- [ ] Corridas/entregas, presentes, Help e pets
- [ ] Notificações e sino
- [ ] Painel da equipe
- [ ] Páginas de acesso e institucionais (login, cadastro, ajuda, termos...)

## 5. Programação de manutenção (eu faço, sem mexer no visual)
- [ ] Atualizar os testes velhos: `t-explorar`, `t-sugestoes-online`, `t-perto`, `t-principais`, `t-x-transicoes`,
      `t-busca-regiao`, `t-deslizar-responder`, `t-pausado`, `t-flash3`, `t-guardados` ("Publicar agora"),
      `t-duo-salao`, `t-forms`.
- [ ] Conta apagada: tirar também as vistas e reações que a pessoa deixou nos flashes dos outros.
- [x] Votos das enquetes dos comentários só para quem votou e o autor, e conteúdo dos arquivos do Storage conferido (13/12, falta publicar: `_regras/LEIA-ME.md`).
- [ ] Pedir data de nascimento e gênero a quem não tem (público das publicações).

## 6. Guardado para depois (não mexer agora)
- Música no Flash.
- Cartão "Ofertas".
- Motoristas da Freelances no lugar das corridas.
- Cloudflare Pages e repositório privado.
- Relatório da equipe por e-mail.
- Parcelamento e renovação automática dos planos.
