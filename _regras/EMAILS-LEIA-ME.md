# E-mails da conta com a cara do Help Floripa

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
   `helpfloripa.com.br`.

## 5. Testar
1. Abra `https://helpfloripa.com.br/recuperar-senha.html`, digite o seu e-mail e toque em **Enviar link**.
2. No e-mail que chegar, toque no link. Deve abrir a página **"Criar senha nova"** do Help Floripa, com o seu e-mail.
3. Crie a senha nova e entre com ela.

Se o link abrir a página branca do Firebase, o passo 3 não foi salvo: repita.

## Opcional: e-mail saindo de `@helpfloripa.com.br`
Em Templates → lápis → **Personalizar domínio** dá para mandar de `noreply@helpfloripa.com.br`. O Firebase mostra
alguns registros DNS para pôr no lugar onde o domínio está registrado. Ajuda o e-mail a não cair no spam. Pode ficar
para depois, junto com os e-mails do domínio (imprensa@, privacidade@...).

## Por que o link deu "expirou ou já foi usado"?
Cada pedido novo de senha **cancela o link anterior**: só o último e-mail funciona. Também acontece quando o link já foi
aberto uma vez (alguns aplicativos de e-mail abrem o link sozinhos para conferir). Com a página própria (passo 3), quem
cair nesse caso vê um aviso claro com o botão para pedir um link novo.
