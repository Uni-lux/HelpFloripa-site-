# App Check — só o site de verdade conversa com o Firebase

**O que é:** o celular ou computador de quem usa o site ganha uma "prova" (do Fraud Defense do Google, invisível, sem caixinha de
"não sou um robô") de que o pedido veio do helpfloripa.com.br. Com o App Check ligado, robôs e programas que copiam a
chave pública do site não conseguem ler nem gravar no banco, nas fotos ou chamar as funções.

**O que já está pronto no código:**
- `firebase.js`: liga o App Check sozinho quando a chave do site for colada em `RECAPTCHA_V3_SITE_KEY`.
- As páginas já liberam o reCAPTCHA (CSP).
- Funções: `APP_CHECK` em `functions/.env` → `nao` | `anotar` (o que vai na publicação) (registra no log quem chega sem a prova) |
  `exigir` (recusa). O **Help nunca é recusado** (emergência), só anotado.

**Nada muda para ninguém até o passo 5.** Ligar em etapas evita trancar gente de verdade do lado de fora.

---

## 1. Criar a chave do Fraud Defense — FEITO (09/12/2026)

O reCAPTCHA "clássico" (v3) foi descontinuado pelo Google; usamos o **Fraud Defense** (antes "reCAPTCHA Enterprise").
Google Cloud → Segurança → Fraud Defense → Criar chave: nome `Help Floripa`, tipo **Web**, domínio `helpfloripa.com.br`
(o www vale junto), sem desafio de caixa de seleção. **ID da chave (público):** `6Lf45kMuAAAAANkd9brN8OmQUIO49vJjvTMqj7Dk`.
Não tem chave secreta. A chave clássica criada antes (`6LcXmEMu...`) não é usada: pode ser apagada no reCAPTCHA admin.

## 2. Registrar no Firebase (3 min) — FEITO (09/12/2026, "Helpfloripa web" registrado com Fraud Defense)

1. Console do Firebase → **App Check** → aba **Apps**.
2. No app da Web "Help Floripa" → **Registrar** → **Fraud Defense** → cole o **ID da chave** acima.
3. **Vida útil do token:** 3 dias (menos avaliações = menos custo; a cota grátis é de 10 mil por mês).
   **Risco do app:** pode ficar no padrão (0,5). **Salvar.**

## 3. O Claude cola a chave do site e você mescla o PR — FEITO (09/12/2026, chave do site no `firebase.js`)

O site passa a pedir a prova. **Ainda não recusa ninguém.**

## 4. Uma semana olhando (sem recusar nada)

- Console → **App Check → APIs**: em **Cloud Firestore**, **Cloud Storage** e **Authentication** aparece quanto chega
  com a prova ("Solicitações verificadas") e quanto chega sem.
- Funções: `functions/.env` já vai com `APP_CHECK=anotar` (desde 10/12/2026): a 1ª publicação já anota, sem 2º deploy.
  No Cloud Shell, para ver quem chegou sem a prova:
  `gcloud logging read 'jsonPayload.message="app-check: chamada sem a prova do site"' --project helpfloripa-61e0d --limit 50 --freshness 7d`

Quem pode chegar sem a prova: página aberta antes da troca (some sozinho), bloqueador de anúncios que bloqueia o
reCAPTCHA, navegador muito antigo e **robôs** (esses é que queremos barrar).

## 4b. Proteções para ninguém ficar travado (13/12/2026)

- **Painel → Visão geral → "App Check: aparelhos sem a prova do site"**: quantos aparelhos de verdade NÃO conseguiram a prova
  (cada um avisa 1 vez por sessão), por dia, por motivo (reCAPTCHA bloqueado, rede, tempo...) e por página. Só donos e
  moderação veem. Precisa da função `appCheckFalha` publicada:
  `npx firebase-tools@latest deploy --only functions:appCheckFalha --project helpfloripa-61e0d` (no Cloud Shell, pasta do repositório).
- **Com o Exigir ligado**, quem falhar: a página recarrega sozinha UMA vez e, se ainda falhar, aparece "Atualize o app para
  continuar" (com "Atualizar"), em vez de uma tela vazia. O site descobre sozinho que o **banco** está no Exigir. Se for ligar o
  Exigir **só no Storage** primeiro, me avise: eu troco `APP_CHECK_EXIGIDO` para `true` no `firebase.js` no mesmo dia.
- Com o Exigir desligado a pessoa não percebe nada.

## 5. Ligar de verdade (quando passar de ~98% verificadas)

1. Console → **App Check → APIs** → **Cloud Firestore** → **Exigir** (Enforce). Depois **Cloud Storage** → **Exigir**.
   (Authentication: só exigir depois de olhar mais uma semana; quem não passa não consegue nem entrar.)
2. Funções: `APP_CHECK=exigir` em `functions/.env` e publique as funções.

## Desfazer (se algo der errado)

- Console → App Check → APIs → **Não exigir** (vale em minutos).
- `APP_CHECK=nao` em `functions/.env` e publicar as funções.
- Tirar a chave do `firebase.js` (o Claude faz) desliga tudo no site.
