# App do Help Floripa para Android (Play Store)

O projeto está em `app-android/`. Ele foi feito com **Capacitor**: o app abre o site `https://helpfloripa.com.br` dentro
dele mesmo. Uma mudança no site chega ao app na hora, sem mandar versão nova para a loja. Só é preciso mandar versão
nova quando muda algo do próprio app, como o ícone, as permissões ou a ponte de proteção.

## Por que Capacitor e não PWABuilder/TWA
Com o PWABuilder (TWA), o app é só uma janela do Chrome, e o app não consegue ligar o **bloqueio de print**. Com o
Capacitor, o app tem o plugin próprio `TelaSegura` (com a ponte `HFNativo.telaSegura` de reserva), que o site chama:

- quando aparece na tela uma foto, um vídeo, um flash ou uma conversa de alguém que ligou "Proteger minhas fotos e
  publicações", o app liga o `FLAG_SECURE`. O print e a gravação da tela saem **pretos**, e na lista de apps abertos a
  tela fica escura;
- quando esse conteúdo sai da tela, o bloqueio desliga sozinho, e o resto do app permite print normalmente.

No navegador e no iPhone continua só a marca d'água com o @ de quem vê, porque nesses casos não existe como bloquear.

## Compilar PELO CELULAR (sem computador) — GitHub Actions
O GitHub compila o app na nuvem. Tudo pelo navegador do celular, em github.com (use "Versão para computador" se algum
botão não aparecer).

**1. Segredos (uma vez):** repositório → Settings → Secrets and variables → Actions → **New repository secret**:
- `GOOGLE_SERVICES_JSON`: abra o `google-services.json` baixado (Arquivos → Downloads → abrir com um editor de texto),
  copie TUDO e cole como valor. Sem ele o app sai sem notificações.
- `KEYSTORE_SENHA`: invente uma senha longa (16 letras ou mais, ex. 4 palavras soltas com números) e **guarde num lugar
  seguro** (gerenciador de senhas ou papel). Sem ela não dá para atualizar o app na Play Store.

**2. Testar no celular (APK):** Actions → **App Android** → Run workflow → tipo `teste` → Run. Em ~10 min aparece o
artefato `help-floripa-teste-N` no fim da página da execução: baixe, abra o .zip e instale o .apk (o Android pede para
permitir "instalar apps desconhecidos" do navegador/Arquivos). Esse APK é só para testar, não vai para a Play Store.

**3. Criar a chave da Play Store (UMA VEZ SÓ):** Actions → **App Android: criar chave** → Run workflow → escreva
`CRIAR`. Baixe o artefato `chave-cifrada`, abra o `chave-cifrada.txt`, copie o texto todo e crie o segredo
`ANDROID_CHAVE_CIFRADA` com ele. Guarde também o arquivo (Google Drive, por exemplo) junto da senha. O texto é inútil sem a
senha; a senha é inútil sem o texto. **Nunca rode esse passo de novo** (a Play Store só aceita a mesma chave).

**4. Versão para a Play Store (AAB):** Actions → **App Android** → Run workflow → tipo `play`. Baixe o artefato
`help-floripa-play-N` e envie o `.aab` no Play Console. Cada execução ganha um número de versão novo sozinha.
Na Play Console, deixe ligado o **"Assinatura de apps do Google Play"** (padrão): se um dia perder a chave, o Google troca.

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
   5. Em "Conteúdo do app" → "Serviços em primeiro plano", declare os tipos **Microfone**, **Câmera** e **Chamada
      telefônica** (phoneCall): todos são da ligação de voz/vídeo entre pessoas do Help Floripa, que continua com o app
      no fundo e aparece no sistema do celular (atender pelo fone Bluetooth ou pelo carro). Grave um vídeo curto de uma
      ligação com o app indo para o fundo, se a Play pedir. O **Microfone** vale também para a mensagem de voz travada
      (continua gravando com a tela apagada) e, desde 22/12/2026, declare também **Localização** (location): é a
      localização em tempo real que a pessoa liga numa conversa, por 15 min, 1 h ou 8 h, com notificação e botão "Parar".

## Dados do app
- Nome: Help Floripa · id: `br.com.helpfloripa.app` (não dá para mudar depois de publicar).
- Abre em `index.html?origem=app`. A navegação fica só em `helpfloripa.com.br`; os outros links abrem fora do app.
- Permissões: internet, câmera, microfone, localização e vibração. O Android pergunta à pessoa na hora em que o site
  pedir.
- Ícone e tela de abertura: a ponte com as ondas, em fundo preto, sem moldura (o celular põe o formato dele). É o
  mesmo ícone do site, refeito em 14/12/2026.

## Notificações no app (com o app fechado)
O app já está preparado. Ele usa o plugin `@capacitor/push-notifications`, tem 3 canais (Mensagens, Ligações e Avisos) e
o ícone branco da ponte na barra do celular. Tocar na notificação abre a página certa. Para funcionar, faça uma vez:
1. **Ligue o app no Firebase:** Console do Firebase → ⚙ Configurações do projeto → Seus apps → **Adicionar app → Android**.
   - Pacote: `br.com.helpfloripa.app`. Apelido: Help Floripa.
   - Baixe o **`google-services.json`** e ponha em `app-android/android/app/`.
   - **Ponha o arquivo ANTES de publicar o app na Play Store.** Sem ele, o Android fecha o app quando a pessoa liga as
     notificações. O site já confere isso (plugin `TelaSegura.pushPronto`) e mostra "Atualize o app" em vez de pedir, mas
     só a partir desta versão do app.
   - Esse arquivo não é a chave secreta da conta de serviço (aquela NUNCA vai para o GitHub). Ele é a configuração
     pública do app.
2. **Publique as funções de notificação** pelo Cloud Shell, com um comando por vez:
   ```
   cd ~/hf
   git fetch origin && git reset --hard origin/main
   cd functions && npm install && cd ..
   npx firebase-tools@latest deploy --only functions:conferirMensagem,functions:pushChamada,functions:pushChamadaPerdida,functions:pushSeguidor,functions:pushEstrelas,functions:pushComentario,functions:pushMarcacao,functions:pushSocial,functions:pushAvisoEquipe,functions:pushSuporte,functions:pushTeste --project helpfloripa-61e0d
   ```
3. Compile o app de novo: `npx cap sync android` e depois ▶ no Android Studio.
4. No app: Configurações → **Notificações no celular** → ligar → **Enviar um teste**.

As notificações do navegador (site no computador ou no Chrome) continuam esperando a chave Web Push (`PUSH_VAPID`).
As do app não precisam dela.

## O que muda no app em relação ao site
- Login, Mensagens, ligações, Flash, câmera, localização, pagamentos com Pix e todo o resto funcionam como no site.
- Notificações: pelo Android (veja acima), não pelo navegador.
- **Publicar e Flash começam pelo app (23/12/2026, precisa do app NOVO instalado):** o "+" do Diário abre a galeria do app e o "Seu
  flash" abre a câmera, com a barra Publicação · Flash · Texto · Enquete. Conferir no celular: 3 fotos numa publicação, 2 fotos num
  flash, um vídeo segurando o botão, "Só texto", "Rascunhos" e desistir (voltar).
- **Galeria e câmera do Help Floripa (23/12/2026, precisa do app NOVO instalado):** os campos de foto e vídeo do site abrem a
  galeria do app (`GaleriaActivity`: álbuns, fotos/vídeos, ordem dos toques, prévia ao segurar) e a câmera do app
  (`CameraActivity`: foto, vídeo segurando o botão, virar, flash, zoom, foco). Na 1ª vez o Android pergunta se o app pode ver as
  fotos. Quem disser não continua escolhendo pelo seletor do Android; "só algumas" mostra as escolhidas e "Escolher outras".
  Conferir no celular: escolher 3 fotos, um vídeo, foto e selfie, vídeo segurando o botão, e dizer "não" para a permissão.
- **PLAY STORE – declaração da galeria:** ver as fotos do celular exige, no Play Console → Conteúdo do app → **Permissões de
  fotos e vídeos**, declarar o motivo (sugestão: "Rede social e mensagens: a pessoa escolhe fotos e vídeos da galeria, com
  frequência, para publicar no Diário e no Flash, enviar nas conversas e montar os anúncios"). O Google analisa e **pode
  recusar**: aí é só compilar com `HF_SEM_GALERIA=1` (variável no `app-android.yml`), que a permissão sai do app e ele volta
  ao seletor do Android. O APK de teste não passa por isso.
- **Compartilhar de outros apps (22/12/2026, precisa do app NOVO instalado):** na Galeria, no navegador ou em outro app, toque
  em Compartilhar e escolha **Help Floripa**. Dá para mandar até 10 fotos ou vídeos, um texto ou um link para uma conversa,
  para o Diário ou para o Flash. Nada é enviado sozinho. Conferir no celular: 1 foto, várias fotos, um vídeo, um link do
  navegador e uma foto que está só na nuvem do Google Fotos.
- **Correções de 14/12/2026 (precisam do app NOVO instalado; algumas já valem no app antigo):**
  - Barras do celular na cor do site: a página não passa mais por baixo do relógio nem dos botões do Android
    (`MainActivity.recuarDasBarras` + plugin `Barras`, o site manda a cor pelo `app-barras.js`). No app antigo o site já
    acerta a cor dos ícones (escuros no tema claro).
  - Voltar do Android: volta no site (janela aberta, aba, página); na 1ª página o app vai para o fundo, sem fechar
    (`ligarVoltar`). Antes o 1º voltar FECHAVA o app.
  - Escolher fotos e vídeos: abre o seletor de fotos do próprio celular, sem pedir permissão, e já limita quantas cabem
    (campos que aceitam PDF continuam no gerenciador de arquivos).
  - Baixar arquivos (planilhas, "Baixar meus dados", QR, "Salvar foto", notas): vão para Downloads/Galeria, pasta
    "Help Floripa". Compartilhar abre o "Compartilhar" do Android (plugin `HFApp` + `app-nativo.js`).
  - Letra: acompanha o "Tamanho da fonte" do Android só até 110% (acima disso as telas quebravam).
  - Sem o quadro laranja de foco ao tocar (já vale no app antigo).
- **Alto-falante nas ligações (19/12/2026, precisa do app NOVO instalado):** botão "Alto-falante" na tela da ligação
  (plugin `AudioLigacao`, `AudioLigacaoPlugin.java`). Voz começa no telefone (no ouvido, a tela apaga encostada no rosto) e
  vídeo no alto-falante; fone Bluetooth ou com fio conectado vira a saída e o botão abre a lista para escolher. Os botões de
  volume mudam o volume da ligação. No app antigo e no navegador o botão não aparece. Conferir no celular: o som muda de
  verdade entre o ouvido e o alto-falante e com um fone Bluetooth.

## Atenção
- O Claude não conseguiu compilar o app no ambiente dele, porque o kit do Android fica bloqueado lá. O código do
  Android é pequeno: `MainActivity.java`, `TelaSeguraPlugin.java` (bloqueio de print), `BarrasPlugin.java` (cor das
  barras), `HFAppPlugin.java` (baixar e compartilhar) e o `AndroidManifest.xml` com as permissões. A compilação é
  conferida pelo GitHub Actions a cada envio. Se o Android Studio
  acusar algum erro, mande o print.
- A proteção do site (`protecao.js`) já chama a ponte. No navegador comum a ponte não existe, e nada acontece.

## App Check do app (Play Integrity) — 22/12/2026

As ligações e a lista de conversas nativas usam o Firebase do próprio celular. Para o Firebase saber que o pedido vem do
app de verdade (e um dia dar para **Exigir** o App Check), o app manda a prova do **Play Integrity**. Isso já está no app,
**desligado**. Para ligar, nesta ordem:

1. O app precisa estar na **Play Store** (pode ser o teste interno). APK instalado fora da Play não passa no Play
   Integrity (no modo "monitorar" continua funcionando, só aparece como "não verificado").
2. **Play Console** → o app → **Integridade do app** (App integrity) → **Play Integrity API** → ligar e vincular ao
   projeto do Google Cloud `helpfloripa-61e0d`.
3. **Play Console** → **Integridade do app** → **Assinatura do app**: copie o **SHA-256** da *chave de assinatura do app*
   (a do Google) e também o da *chave de upload*.
4. **Firebase** → **Configurações do projeto** → app Android `br.com.helpfloripa.app` → **Adicionar impressão digital**:
   cole os dois SHA-256.
5. **Firebase** → **App Check** → **Apps** → o app Android → **Play Integrity** → **Registrar** (deixe a validade
   padrão).
6. Avise o Claude: ele muda `APP_CHECK_APP = true` no `chamadas.js` (o app liga sozinho na próxima vez que abrir).
7. Espere uns dias olhando **App Check → APIs** (Firestore): os pedidos do app devem aparecer como "verificados". Só
   então pensar em **Exigir**.

## TURN no app — 22/12/2026

O motor das ligações nativas já sabe usar o TURN (o mesmo do site, função `credenciaisTurn`). Ele liga junto com o do
site: quando os segredos `CF_TURN_KEY_ID`/`CF_TURN_TOKEN` estiverem no lugar e a função publicada (`TURN-LEIA-ME.md`),
o Claude muda `TURN_LIGADO = true` no `servidor.js` e o app passa a usar também (guarda a credencial por ~4 h).
- **PLAY STORE – serviço "sincronização de dados" (24/12/2026):** a notificação "Enviando 3 fotos para Ana · 45%" usa o tipo `dataSync`. No
  Play Console → Conteúdo do app → **Serviços em primeiro plano**, marque "Sincronização de dados → Transferência de arquivos (envio)" e explique:
  "Envia as fotos, vídeos e arquivos que a pessoa mandou na conversa, com o andamento à vista e o app em segundo plano".
