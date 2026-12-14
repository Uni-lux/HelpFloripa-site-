# App do Help Floripa para Android (Play Store)

O projeto está em `app-android/`. Ele foi feito com **Capacitor**: o app abre o site `https://helpfloripa.com.br` dentro
dele mesmo. Uma mudança no site chega ao app na hora, sem mandar versão nova para a loja. Só é preciso mandar versão
nova quando muda algo do próprio app, como o ícone, as permissões ou a ponte de proteção.

## Por que Capacitor e não PWABuilder/TWA
Com o PWABuilder (TWA), o app é só uma janela do Chrome, e o app não consegue ligar o **bloqueio de print**. Com o
Capacitor, o app tem a ponte `HFNativo.telaSegura`, que o site chama:

- quando aparece na tela uma foto, um vídeo, um flash ou uma conversa de alguém que ligou "Proteger minhas fotos e
  publicações", o app liga o `FLAG_SECURE`. O print e a gravação da tela saem **pretos**, e na lista de apps abertos a
  tela fica escura;
- quando esse conteúdo sai da tela, o bloqueio desliga sozinho, e o resto do app permite print normalmente.

No navegador e no iPhone continua só a marca d'água com o @ de quem vê, porque nesses casos não existe como bloquear.

## O que precisa (no seu computador)
1. **Android Studio** (grátis): https://developer.android.com/studio
2. **Node.js 24 ou mais novo**: https://nodejs.org
3. Uma conta de desenvolvedor na **Google Play Console** (taxa única de US$ 25).

## Passo a passo
1. Baixe o repositório: no GitHub, botão verde "Code" → "Download ZIP". Depois descompacte.
2. Abra o terminal na pasta `app-android` e rode:
   ```
   npm install
   npx cap sync android
   npx cap open android
   ```
3. O Android Studio abre o projeto. Espere terminar o "Gradle sync": na 1ª vez demora alguns minutos.
4. Para testar no celular:
   1. Ligue o "modo desenvolvedor" no celular e conecte o cabo USB.
   2. Aperte o ▶ (Run).
   3. Abra uma publicação de alguém com a proteção ligada e tente tirar print. A tela tem que sair preta.
5. Para a loja: menu **Build → Generate Signed App Bundle / APK → Android App Bundle**.
   - Crie a chave de assinatura (keystore) e **guarde o arquivo e a senha em lugar seguro**. Sem eles você não consegue
     atualizar o app depois.
   - **Nunca** mande a keystore no chat nem para o GitHub.
6. Na Play Console:
   1. Crie o app "Help Floripa" e envie o arquivo `.aab`.
   2. Preencha a ficha da loja (ícone 512, capturas de tela, descrição).
   3. Em "Política de privacidade", use https://helpfloripa.com.br/privacidade.html.
   4. Preencha a "Segurança dos dados": câmera, microfone, localização, fotos, mensagens e conta.

## Dados do app
- Nome: Help Floripa · id: `br.com.helpfloripa.app` (não dá para mudar depois de publicar).
- Abre em `index.html?origem=app`. A navegação fica só em `helpfloripa.com.br`; os outros links abrem fora do app.
- Permissões: internet, câmera, microfone, localização e vibração. O Android pergunta à pessoa na hora em que o site
  pedir.
- Ícone e tela de abertura: a ponte com neon, em fundo preto, tirados de `icone-maskable-512.png` e `icone-512.png`.

## O que muda no app em relação ao site
- **Notificações com o app fechado**: dentro do app, as notificações do navegador não funcionam. Para elas funcionarem
  no app, é preciso o plugin `@capacitor/push-notifications` e o `google-services.json` do Firebase. Essa é uma etapa
  própria: avisar o Claude quando quiser.
- Login, Mensagens, ligações, Flash, câmera, localização, pagamentos com Pix e todo o resto funcionam como no site.

## Atenção
- O Claude não conseguiu compilar o app no ambiente dele, porque o kit do Android fica bloqueado lá. O código do
  Android é pequeno: `MainActivity.java` com a ponte e o `AndroidManifest.xml` com as permissões. Se o Android Studio
  acusar algum erro, mande o print.
- A proteção do site (`protecao.js`) já chama a ponte. No navegador comum a ponte não existe, e nada acontece.
