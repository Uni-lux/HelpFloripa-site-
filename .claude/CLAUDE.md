# Help Floripa — notas para o Claude (lidas em toda conversa: manter abaixo de 20 KB)

Site estático (HTML/JS puro, sem build) em helpfloripa.com.br pelo GitHub Pages (Jekyll: pastas com `_` ou `.` não são
publicadas), com Firebase 10.12.2, Cloud Functions em `functions/` e app Android (Capacitor) em `app-android/`.
**Help Floripa** é o marketplace; **Uni** é a rede social dentro dele; **Uni-lux** é a empresa dona das duas marcas.

## Como achar as coisas sem gastar à toa
1. Veja a área na tabela e leia só o cartão `.claude/areas/<área>.md` **antes de mexer nela**: onde estamos, arquivos, testes, o que o
   dono já decidiu e as armadilhas.
2. Falta detalhe antigo? `python3 .claude/skills/economia/economia.py buscar "palavra" --area X` mostra só os trechos certos. **Nunca** ler
   inteiro um arquivo de `.claude/historico/` (são 660 KB).
3. Não sabe a área ou os testes: `economia.py onde arquivo.js`. Antes de commitar: `economia.py varrer`.
4. O jeito completo de trabalhar está na skill `economia`.

| Área | O que tem |
|---|---|
| `diario` | Diário, Explorar, publicações, enquetes, comentários, Vídeos |
| `flash` | Flash (stories): câmera, editor, visor, destaques |
| `mensagens` | Conversas, figurinhas, arquivos, configurações do chat, Notas |
| `corretor` | Corretor de português |
| `ligacoes` | Ligações de voz e vídeo, aba Chamadas |
| `perfil` | Perfil, Meu diário (Social), duo, Configurações da conta |
| `negocios` | Início, vitrines, Meus negócios, planos, pagamento, avaliações, Reclamações |
| `comunidade-help` | Comunidade, Help, pets, roubos, corridas, presentes |
| `acesso` | Login, cadastro, e-mails da conta, páginas institucionais, Google |
| `painel` | Painel da equipe, suporte, moderação, verificação, relatórios |
| `app` | App Android, rede numa página só, navegação, menu, offline, notificações |
| `seguranca` | Regras, funções, Storage, App Check, limites, custo |

Cada área tem um agente com o mesmo nome, e o `conferente` revisa um trabalho pronto. O dono pediu os agentes por área (01/01/2027).
Eles começam do zero e custam: usar quando o pedido pega 2 ou mais áreas ou exige procurar muito. Pedido pequeno, fazer direto.

## Regras fixas do dono
- Falar em **português**, simples e direto. Visual profissional e caprichado.
- Trabalhar na branch da sessão, commit + push e **um PR por etapa**. **O Claude mescla o próprio PR**, sem perguntar, depois de os
  testes e a conferência do GitHub passarem (PR só de notas: mesclar direto).
- **Sempre terminar a resposta com o link do PR.**
- Continuam só com ELE: publicar regras, índices e funções (Cloud Shell), abrir o site ao público e PRs abertos por outros chats.
- **NUNCA** publicar, compartilhar ou commitar chave de conta de serviço do Firebase. Segredos só no Cloud Shell, nunca no chat.
- O repositório é **público**: não escrever furo de segurança ainda aberto em arquivo, commit ou PR.
- Não mudar o bloqueio/liberação do site sem ele pedir.
- Decisão não definida: perguntar, não inventar. Nada inventado na tela (números, avaliações, pagamentos, funções).
- Não dizer "site" nos textos para a pessoa, que pode estar no app: usar "Help Floripa".
- Correção pontual não reescreve tudo. Bug achado na área em que se está mexendo: corrigir junto e contar no fim.

## Visual e produto
- Tema escuro em preto (#000) com ciano, e claro em branco; estilo de app: linhas, valor à direita, sem textos de explicação embaixo,
  poucos botões, pouca cor. Não trocar cores ou conceito sem ele pedir. Mobile primeiro (360 px), sem esquecer o computador.
- O que ele recusou está em "Decidido pelo dono" de cada cartão: **ler antes de propor visual**.
- Atuação em todo o Brasil. Intermediação: autônomos sem vínculo empregatício, sem comissão. Categoria "Outros" sempre por último.
- Visão completa do projeto: `.claude/historico/projeto.md` (10 KB).

## Qualidade e segurança (vale para todo código novo ou mudado)
1. **Antes de escrever:** listar como abusar e como quebrar (robô repetindo, IP/nome falso, descobrir se a conta existe, gastar cota, link
   vencido, duas abas, sem internet no meio, serviço de fora recusando, conteúdo estranho, versão antiga em cache).
2. **Testar os erros tanto quanto os acertos.**
3. **Revisar antes de entregar, sem ele pedir:** o que mudou E quem conversa com isso (página, app, função). Corrigir e dizer o que ficou de fora.
4. Erro de propósito do servidor leva `details.hf` e aparece com o texto certo; erro inesperado nunca trava a pessoa.

## Comandos e cuidados de todo dia
- Mudou `.js`/`.css`: `python3 _testes/versoes.py` antes do commit (aumenta os `?v=` e o `app-versoes.json`; commitar junto). Exceções:
  `firebase.js` não tem `?v`; `vitrine.js?tipo=X&v=N` é à mão.
- Testes (`_testes/README.md`): `cd _testes && npm install`, `FUNCOES=1 ./emulador.sh` e `node servidor-csp.mjs` em segundo plano, depois
  `./rodar-tudo.sh t-nome` (seed antes de cada um). Um por vez: dividem o mesmo banco. Emulador lento dá falha falsa: reiniciar.
- Publicação (ele roda no Cloud Shell, uma linha por vez): `cd ~/hf && git fetch origin && git reset --hard origin/main && (cd functions && npm install)`;
  depois `npx firebase-tools@latest deploy --only firestore:rules` (ou `firestore:indexes`, apagar? **N**; ou `storage`) `--project helpfloripa-61e0d`;
  funções com `FUNCTIONS_DISCOVERY_TIMEOUT=120` na frente e `--only functions:a,functions:b`. Publicar a função **antes** de mesclar o que depende dela.
- Gravação direta que prende um botão: `gravarNaRede`. Aviso de download: `salvarArquivo`. Janelas: `confirmarHF`/`avisoHF`, nunca `alert`.
- CSP: cada página tem a sua em `<meta>`; endereço novo de fora precisa entrar nela.

## Onde estamos (01/01/2027)
- Revisão por área (etapa 4) pronta. No ar: tudo até o PR do Início no app, nacional e com o computador cheio (depois do #442), os limites por dia da rede (#450)
  e as páginas que não saem do lugar ao abrir, com as institucionais desenhadas pelo app.
  02/01/2027: seta de voltar, tela preta das Reclamações no app, painel e Meus negócios abrindo pela cópia do aparelho; Help, Presentes, Meu diário, Suporte e 1ª abertura do Início mais rápidos. Também Diário, Explorar, perfis, Meus negócios, Mensagens e Entregas, e sem o aviso falso de internet nas listas vazias (`medir-paginas.mjs` mede todas). Painel na 1ª visita: aparece por partes.
  As 11 funções dos limites por dia, dos nomes no padrão e da biblioteca do Firebase 13.5.1 foram **publicadas em 01/01/2027** (print dele).
  As regras com os limites da rede também foram **publicadas em 01/01/2027**, segundo ele ("Deploy complete"). A função `corrida` foi **publicada em 02/01/2027**, segundo ele. Nada espera publicação.
- Mapa e rotas no **Mapbox** (02/01/2027): chave ligada, liberada por ele na trava do GitHub. Conta sem cartão. Antes de abrir, ou se ele cadastrar cartão: trocar a chave (`_regras/MAPBOX-LEIA-ME.md`).
- GPS das corridas, "Como chegar", localização ao vivo e Help refeito (02/01/2027); com a tela apagada precisa do APK novo, que também deixa o motorista online esperando pedido.
- Proteção contra embutir em todas as páginas (01/01/2027): página nova precisa do bloco `hfSoSozinha`; conferir com `t-sem-embutir`.
- **Contas que existem hoje (8, da equipe e de teste): o dono precisa delas. NÃO apagar** contas, negócios, imóveis nem publicações sem ele
  pedir de novo, com as palavras dele (01/01/2027).
- **Com o dono:** (1) conferir a busca das Reclamações; (2) testar o APK 115, com o GPS das corridas e o online de tela apagada
  (https://github.com/Uni-lux/HelpFloripa-site-/actions/runs/53250347804) e mandar os prints de uma vez; (3) apagar as reclamações de teste antes de abrir.
- **06/01/2027:** o jeito antigo do limite diário fecha sozinho. Relato de "não publica" ou "não envia" depois disso: ver a versão aberta no
  aparelho e a função `horaCerta`.
- **Depois:** etapa 5 (TURN e Mercado Pago, com os segredos dele) e o que falta para abrir: advogado, preços e
  tarifas, Play Console.
- Roteiro em ordem: `_regras/LISTA-DO-QUE-FAZER.md`. Ideias e pendências antigas: `.claude/historico/geral.md`. Regras abertas:
  `_regras/REGRAS-PENDENTES.md` (nenhuma esperando publicação).

## Ao terminar um trabalho
Anotar sem engordar este arquivo: **(a)** detalhe no fim de `.claude/historico/<área>.md` (um item curto: o que mudou, por quê, teste);
**(b)** no cartão da área, só se mudou "onde estamos", uma decisão ou uma armadilha, trocando o que ficou velho; **(c)** aqui, só em
"Onde estamos". `economia.py varrer` avisa se este arquivo passar de 20 KB.
