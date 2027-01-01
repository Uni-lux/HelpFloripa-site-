#!/bin/bash
# Sobe o emulador do Firebase (firestore 8085, auth 9099, storage 9199) com o firestore.rules e o storage.rules do repositório.
# O Firebase não aceita regras fora desta pasta: usa atalhos (regras-emulador.rules -> ../firestore.rules, regras-storage.rules -> ../storage.rules).
cd "$(dirname "$0")"
ln -sfn ../firestore.rules regras-emulador.rules
ln -sfn ../storage.rules regras-storage.rules
# FUNCOES=1 sobe também as Cloud Functions (pagamento automático) apontando para o Mercado Pago de mentira (mp-falso.mjs, porta 5099).
if [ "$FUNCOES" = "1" ]; then
  ln -sfn ../functions funcoes
  cp ../planos-base.js ../functions/planos-base.js
  cp ../scripts/limpeza/limpeza-conta.mjs ../functions/limpeza-conta.mjs
  cp ../corridas-base.js ../functions/corridas-base.js
  cp ../alertas-base.js ../functions/alertas-base.js
  cp ../veiculos-base.js ../functions/veiculos-base.js
  cp ../suporte-fila.js ../functions/suporte-fila.js
  cp ../presentes-base.js ../functions/presentes-base.js
  cp ../agendadas.js ../functions/agendadas.js
  cp ../ritmo.js ../functions/ritmo.js
  cp ../anti-trava.js ../functions/anti-trava.js
  cp ../nome-padrao.js ../functions/nome-padrao.js
  cp ../resumo-base.js ../functions/resumo-base.js
  cp ../busca.js ../functions/busca.js
  cp ../reclamacoes-indice.js ../functions/reclamacoes-indice.js
  printf 'MP_ACCESS_TOKEN=TEST-token-falso\nMP_WEBHOOK_SECRET=segredo-de-teste\nCF_TURN_KEY_ID=chave-teste\nCF_TURN_TOKEN=token-teste\nRESEND_API_KEY=re_teste\n' > ../functions/.secret.local
  printf 'MP_API=http://127.0.0.1:5099\nTURN_API=http://127.0.0.1:5098\nRESEND_API=http://127.0.0.1:5097\nSITE_TESTE=http://127.0.0.1:5057\n' > ../functions/.env.local
  exec npx firebase emulators:start --only firestore,auth,storage,functions --project demo-hf
fi
exec npx firebase emulators:start --only firestore,auth,storage --project demo-hf
