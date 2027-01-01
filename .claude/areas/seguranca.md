# Área: Regras do Firestore e Storage, Cloud Functions, App Check, limites, custo e escala

Arquivos: firestore.rules storage.rules firestore.indexes.json firebase.json firebase.js funcoes.js servidor.js app-check-vigia.js anti-trava.js nome-padrao.js gravar-rede.js functions/* _regras/* _testes/testes-*.mjs .github/workflows/*
Testes: t-servidor t-hora-certa t-limite-diario t-limite-rede t-limite-expressoes t-contadores-servidor t-arquivos-servidor t-appcheck-limite

## Onde estamos (01/01/2027)
- Tudo publicado até 01/01/2027: regras do Firestore e do Storage, índices e funções (segundo o dono). A validação pesada fica nas funções; regras das coleções sensíveis são só de leitura.
- Banco em southamerica-east1, Storage em us-east1, plano Blaze. Desligados até os segredos: Mercado Pago e TURN.
- App Check só anota (`APP_CHECK=anotar`): não exigir ainda.
- 06/01/2027: o jeito antigo do limite diário fecha sozinho (`ritmoAntigoVale`). Relato de "não publica/não envia" depois disso: ver a versão aberta no aparelho.

## Decidido pelo dono (não desfazer)
- Publicar regras, índices e funções é só com o dono, pelo Cloud Shell. Help sem cópia sempre ligada (recusou o custo).
- A rede e a plataforma ficam no mesmo banco, num projeto só.

## Armadilhas
- Função nova nas regras: declarar dentro do `match` que usa. Muitas no nível geral e o Firebase recusa ("too complex to compile"); o emulador não avisa, `descer-funcoes.py` cuida e trava em 40.
- Curtidas (e reações em comentários), salvar, republicar e denúncias: `ritmo_rede/{uid}` nas regras (`redeOk`), 1.000/300/100/30 por dia, por `comRitmoNovo` em ritmo.js. Sem o contador vale até 15/01/2027; depois a regra fecha sozinha.
- Limites por dia das funções ficam em `functions/limite-dia.js` (`contarDia` nas chamadas, `cabeHoje` nos gatilhos); ação nova que grava deve contar ali.
- Limite de 1.000 expressões por gravação, e a versão publicada gasta MAIS que a fonte: testar as duas.
- Mudou regra: `_testes/preparar-publicacao.sh`, depois `node testes-regras.mjs` e `node testes-regras.mjs ../_regras/firestore-publicar.rules` (e com `HF_ESTRITO=1`).
- Função nova com validação grande entra como ação numa função que já existe; chamada pelo site com `chamarFuncao`.
- Arquivo da raiz usado em functions/: pôr no predeploy (firebase.json), no emulador.sh e no .gitignore de functions.
- Gravação do servidor em item que pode ser escondido: conferir `guardado` DENTRO da transação.
- O nome do bucket está escrito nas regras. `clearFirestore` só no projeto `demo-regras`.
- Furo ainda aberto nunca vai para arquivo do repositório, que é público.
