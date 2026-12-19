# E-mails da conta com a cara do Help Floripa

> **18/12/2026: o Firebase BLOQUEOU a edição dos modelos neste projeto** ("As atualizações de modelos de e-mail não
> estão disponíveis para este projeto"). Por isso os e-mails agora saem pelo **próprio Help Floripa** (caminho abaixo).
> As seções antigas (modelos do console) ficaram no fim só como histórico. O idioma já está em Português (Brasil).

## Como funciona agora
A função **`emailConta`** (functions/emails-conta.js) gera o link pelo Firebase, troca a página branca do Firebase pela
página do site (`conta-acao.html`, com o mesmo código) e manda o e-mail pelo **Resend**, saindo de
`Help Floripa <noreply@helpfloripa.com.br>`, com a marca e o texto do site. Vale para: senha nova, confirmação do
e-mail e troca de e-mail. Limites: por endereço 1 a cada 60 s até o 3º do dia (depois vai o e-mail padrão do Firebase, para ninguém travar o e-mail de outra pessoa), 30 por dia por internet, 3 trocas de e-mail por conta por dia.
Enquanto a chave `EMAILS_PROPRIOS` (servidor.js) estiver `false`, ou se o servidor não responder, o site usa os e-mails
padrão do Firebase (como hoje). Nada quebra.

## Passo a passo (você) — uns 20 minutos, melhor no computador
### 1. Conta no Resend
1. Entre em **resend.com** → **Get started** e crie a conta (pode ser com o Google do Help Floripa).
   Plano grátis: 3.000 e-mails por mês, 100 por dia (sobra para começar).

### 2. Ligar o domínio
1. No Resend: **Domains** → **Add Domain** → `helpfloripa.com.br`. Se pedir região, escolha **São Paulo (sa-east-1)**.
2. Ele mostra 4 registros de DNS. **Feito em 18/12/2026 na Locaweb** (o DNS do domínio é da Locaweb: ns1/ns2/ns3.locaweb.com.br;
   Central do Cliente → Domínios → Administrar → Zona DNS → Adicionar Entrada; no Nome só o começo):
   TXT `resend._domainkey` (`p=MIGf…IDAQAB`), CNAME `rsend` → `rsend-sae1.forge.rmta.net`, CNAME `send` → `send.forge.rmta.net`,
   TXT `_dmarc` → `v=DMARC1; p=none;`. Domínio **Verified** no Resend no mesmo dia. Os registros A (GitHub Pages), `www`,
   NS, SOA e o TXT do Google continuam como estavam. Daqui a algumas semanas: `_dmarc` com `p=quarantine`.
3. Abra onde o DNS do domínio é administrado (Cloudflare, Registro.br ou onde você comprou) e crie cada registro
   **exatamente** como o Resend mostra (no Cloudflare: proxy **desligado**, nuvem cinza).
   Esses registros ficam no subdomínio `send`: não mexem no site nem em outros e-mails.
4. Recomendado: um TXT no nome `_dmarc` com o valor `v=DMARC1; p=none;` (ajuda a não cair no spam).
5. Volte ao Resend e toque em **Verify DNS Records**. Pode levar de minutos a algumas horas até ficar **Verified**.

### 3. Chave da API (segredo: NUNCA mandar no chat)
1. No Resend: **API Keys** → **Create API Key** → nome `help-floripa`, permissão **Sending access**, domínio
   `helpfloripa.com.br` → **Add**. Copie a chave (começa com `re_`; só aparece uma vez).

### 4. Guardar o segredo e publicar a função (Cloud Shell)
```
cd ~/hf && git fetch origin && git reset --hard origin/main
npx firebase-tools@latest functions:secrets:set RESEND_API_KEY
```
(cole a chave `re_...` quando ele pedir; não aparece na tela)
```
cd functions && npm install && cd ..
FUNCTIONS_DISCOVERY_TIMEOUT=120 npx firebase-tools@latest deploy --only functions:emailConta
```
O remetente fica em `functions/.env` (`EMAIL_REMETENTE`); não precisa mexer.

### 5. Avisar o Claude
Ele muda `EMAILS_PROPRIOS = true` no `servidor.js`. Opcional: política de TTL em `email_limites.expiraEm` (apaga
os contadores velhos sozinha), igual à de `servidor_eventos`.

### 6. Testar (quando o login estiver aberto)
`recuperar-senha.html` → seu e-mail → o e-mail chega de **Help Floripa**, com o botão "Criar senha nova", e abre a
página do site. Teste automático: `_testes/t-emails-conta.mjs` (com `email-falso.mjs`).

Na troca de e-mail, o e-mail ATUAL recebe na hora do pedido um aviso do Help Floripa ("Pediram para trocar o e-mail",
com o novo escondido, ex. b***o@gmail.com, e o botão para trocar a senha). O aviso de "desfazer a troca" (com o link de
desfazer) continua sendo o do Firebase: ele é enviado pelo próprio Firebase quando a troca acontece.

---
# Histórico: modelos pelo console do Firebase (bloqueado desde 18/12/2026)

Hoje, quando alguém pede uma senha nova ou confirma o e-mail, o link do e-mail abre a página padrão do Firebase
(branca, sem a marca). O site já tem a página própria pronta: **`conta-acao.html`** (criar senha nova com força e
confirmação, confirmar e-mail e desfazer uma troca de e-mail que a pessoa não pediu). Ela só passa a ser usada depois
dos passos abaixo. Nada quebra enquanto isso: os links continuam abrindo a página do Firebase.

Faça no computador (o console do Firebase é ruim no celular). Leva uns 10 minutos.

## 0. Nome que aparece no e-mail (tira o "app helpfloripa-61e0d")
O e-mail hoje diz "Redefinir a senha do app **helpfloripa-61e0d**" porque o projeto não tem nome público.
1. No console, clique na **engrenagem** (ao lado de "Visão geral do projeto") → **Configurações do projeto**.
2. Na aba **Geral**, em **Nome público** (Public-facing name), toque no lápis e escreva `Help Floripa`. Salve.
Isso troca o nome em todos os e-mails e também na tela de login do Google.

## 1. Abrir os modelos de e-mail
1. Entre em **console.firebase.google.com** e abra o projeto **helpfloripa-61e0d**.
2. No menu da esquerda: **Criação → Authentication** (ou "Autenticação").
3. Abra a aba **Templates** (ou "Modelos").

## 2. Idioma e remetente
1. Embaixo da lista de modelos, em **Idioma do modelo**, escolha **Português (Brasil)** e salve.
2. Toque no lápis do modelo **Verificação de endereço de e-mail**:
   - **Nome do remetente:** `Help Floripa`
   - **Responder para:** o e-mail do Help Floripa (hoje `helpfloripa7@gmail.com`).
   - Salve.
3. Faça o mesmo no modelo **Redefinição de senha** e no **Alteração do endereço de e-mail**.

## 3. Ligar a página própria (o passo principal)
1. Em qualquer um dos modelos, toque no lápis e depois em **Personalizar URL de ação** (link pequeno embaixo).
2. Cole exatamente: `https://helpfloripa.com.br/conta-acao.html`
3. Salve. Vale para todos os modelos de uma vez.

## 3b. Texto dos e-mails (copiar e colar)
O Firebase deixa mudar o **assunto** de todos os modelos e a **mensagem** da redefinição de senha e da troca de
e-mail (a mensagem da confirmação de e-mail ele não deixa mudar, só o assunto e o remetente).

**Verificação de endereço de e-mail** · Assunto: `Confirme seu e-mail no Help Floripa`

**Redefinição de senha** · Assunto: `Crie uma senha nova no Help Floripa` · Mensagem (cole tudo):
```html
<div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:0 auto;color:#14202a">
  <p style="font-size:20px;font-weight:bold;letter-spacing:2px;margin:0 0 24px">HELP <span style="color:#00adee">FLORIPA</span></p>
  <p style="font-size:16px;margin:0 0 12px">Olá, %DISPLAY_NAME%</p>
  <p style="font-size:15px;line-height:1.5;margin:0 0 24px">Recebemos um pedido para criar uma senha nova para a conta <b>%EMAIL%</b>. Toque no botão abaixo. O link vale por 1 hora.</p>
  <p style="margin:0 0 24px"><a href="%LINK%" style="display:inline-block;background:#0093cc;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;padding:14px 28px;border-radius:12px">Criar senha nova</a></p>
  <p style="font-size:13px;line-height:1.5;color:#5b6b76;margin:0 0 8px">Se você não pediu, ignore este e-mail: sua senha continua a mesma e ninguém entra na sua conta sem ela.</p>
  <p style="font-size:13px;line-height:1.5;color:#5b6b76;margin:0">A equipe do Help Floripa nunca pede a sua senha por mensagem, e-mail ou telefone.</p>
  <hr style="border:0;border-top:1px solid #e3e8ec;margin:28px 0 12px">
  <p style="font-size:12px;color:#8c9ca7;margin:0">Help Floripa · helpfloripa.com.br</p>
</div>
```

**Alteração do endereço de e-mail** · Assunto: `O e-mail da sua conta Help Floripa foi alterado` · Mensagem:
```html
<div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:0 auto;color:#14202a">
  <p style="font-size:20px;font-weight:bold;letter-spacing:2px;margin:0 0 24px">HELP <span style="color:#00adee">FLORIPA</span></p>
  <p style="font-size:16px;margin:0 0 12px">Olá, %DISPLAY_NAME%</p>
  <p style="font-size:15px;line-height:1.5;margin:0 0 24px">O e-mail da sua conta foi trocado para <b>%NEW_EMAIL%</b>. Se foi você, não precisa fazer nada.</p>
  <p style="font-size:15px;line-height:1.5;margin:0 0 24px">Se <b>não</b> foi você, toque no botão para voltar ao e-mail anterior e proteger a conta:</p>
  <p style="margin:0 0 24px"><a href="%LINK%" style="display:inline-block;background:#0093cc;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;padding:14px 28px;border-radius:12px">Não fui eu</a></p>
  <hr style="border:0;border-top:1px solid #e3e8ec;margin:28px 0 12px">
  <p style="font-size:12px;color:#8c9ca7;margin:0">Help Floripa · helpfloripa.com.br</p>
</div>
```

## 4. Conferir o domínio autorizado
1. Ainda em Authentication, abra **Configurações → Domínios autorizados**.
2. Confira se **helpfloripa.com.br** está na lista. Se não estiver, toque em **Adicionar domínio** e coloque
   `helpfloripa.com.br` (e também `www.helpfloripa.com.br`).
3. Em 19/12/2026 ele estava fora da lista: a função `emailConta` dava "Domain not allowlisted by project" e TODOS
   os e-mails caíam no e-mail padrão do Firebase (página branca). Desde então o servidor gera o link sem o "voltar
   para" quando isso acontece (`gerarLink` em functions/emails-conta.js), mas deixe o domínio na lista mesmo assim.
   Para ver o motivo de um e-mail que caiu no padrão, no Cloud Shell:
   `gcloud logging read 'resource.labels.service_name="emailconta" AND severity>=WARNING' --project=helpfloripa-61e0d --limit=10 --freshness=1d`

## 5. Testar
1. Abra `https://helpfloripa.com.br/recuperar-senha.html`, digite o seu e-mail e toque em **Enviar link**.
2. No e-mail que chegar, toque no link. Deve abrir a página **"Criar senha nova"** do Help Floripa, com o seu e-mail.
3. Crie a senha nova e entre com ela.

Se o link abrir a página branca do Firebase, o e-mail que chegou é o padrão do Firebase: veja o motivo com o comando do passo 4.

## Opcional: e-mail saindo de `@helpfloripa.com.br`
Em Templates → lápis → **Personalizar domínio** dá para mandar de `noreply@helpfloripa.com.br`. O Firebase mostra
alguns registros DNS para pôr no lugar onde o domínio está registrado. Ajuda o e-mail a não cair no spam. Pode ficar
para depois, junto com os e-mails do domínio (imprensa@, privacidade@...).

## Por que o link deu "expirou ou já foi usado"?
Cada pedido novo de senha **cancela o link anterior**: só o último e-mail funciona. Também acontece quando o link já foi
aberto uma vez (alguns aplicativos de e-mail abrem o link sozinhos para conferir). Com a página própria (passo 3), quem
cair nesse caso vê um aviso claro com o botão para pedir um link novo.
