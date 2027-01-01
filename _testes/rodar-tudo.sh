#!/bin/bash
# Roda os testes e só termina com sucesso (código 0) se TODOS passarem. Antes: npm install, emulador e servidor no ar
# (veja o README). Uso: ./rodar-tudo.sh [grupo]
#   essencial (padrão)  regras (fonte e versão publicada) + entrada, chat, pedidos, avaliações, painel
#   servidor            Cloud Functions: pagamento, planos, corridas, moderação... (precisa de FUNCOES=1 ./emulador.sh e,
#                       para o pagamento, node mp-falso.mjs)
#   completo            essencial + servidor + todos os outros t-*.mjs (demora: rode à noite)
#   prova               confere o próprio corredor: um teste que falha, um que trava e um que esconde a falha
#   nome1 nome2 ...     só esses testes (ex.: ./rodar-tudo.sh t-pedido t-aval)
# Cada teste guarda a saída INTEIRA em saida/logs/<teste>.log. Falha = código diferente de zero, tempo esgotado ou um "✘"/
# "FALHOU"/"[pageerror" na saída (alguns testes antigos sempre terminam com 0).
# Os testes dividem o mesmo banco de teste (demo-hf): rodam UM POR VEZ, cada um com o seed.mjs antes.
set -Eeuo pipefail
cd "$(dirname "$0")"
LOGS=saida/logs; mkdir -p "$LOGS"
passou=(); falhou=(); atual=""
# Interrompido no meio (Ctrl+C, tempo do terminal): o teste que estava rodando para junto, senão ele se mistura ao próximo.
trap '[ -n "$atual" ] && kill "$atual" 2>/dev/null; echo "INTERROMPIDO"; exit 130' INT TERM

# rodar <nome> <segundos> <comando...>
rodar() {
  local nome=$1 seg=$2 log cod=0 ini=$SECONDS; shift 2
  log="$LOGS/${nome// /_}.log"
  timeout "$seg" "$@" > "$log" 2>&1 & atual=$!
  wait "$atual" || cod=$?
  atual=""
  local porque=""
  if [ "$cod" -eq 124 ]; then porque="passou de ${seg} s"
  elif [ "$cod" -ne 0 ]; then porque="código $cod"
  elif grep -aqE '✘|FALHOU|\[pageerror' "$log"; then porque="falha na saída"; fi
  if [ -z "$porque" ]; then passou+=("$nome"); echo "PASSOU  $nome ($((SECONDS - ini)) s)"
  else
    falhou+=("$nome: $porque"); echo "FALHOU  $nome ($porque) → $log"
    { grep -aE '✘|FALHOU|Error|\[pageerror' "$log" || tail -5 "$log"; } | head -8 | sed 's/^/        /' || true
  fi
}
tela() { local seg=${SEG:-240}; node seed.mjs > "$LOGS/seed.log" 2>&1 || { falhou+=("seed.mjs (antes de $1)"); echo "FALHOU  seed.mjs → $LOGS/seed.log"; return 0; }; rodar "$*" "$seg" node "$1.mjs" "${@:2}"; }

fim() {
  echo; echo "== ${#passou[@]} passaram, ${#falhou[@]} falharam"
  if [ "${#falhou[@]}" -gt 0 ]; then printf '   ✘ %s\n' "${falhou[@]}"; exit 1; fi
  if [ "${#passou[@]}" -eq 0 ]; then echo "   nenhum teste rodou"; exit 1; fi
}

regras() {
  rodar "regras do Firestore (fonte)" 400 node testes-regras.mjs
  # A versão que vai para o ar é gerada (compactada): prova que ela é a da fonte e passa nos mesmos testes.
  cp ../_regras/firestore-publicar.rules saida/publicada-antes.rules
  rodar "gerar versão publicada" 120 ./preparar-publicacao.sh
  rodar "versão publicada igual à do repositório" 10 cmp saida/publicada-antes.rules ../_regras/firestore-publicar.rules
  rodar "regras do Firestore (publicada)" 400 node testes-regras.mjs ../_regras/firestore-publicar.rules
  rodar "regras do Storage" 200 node testes-storage.mjs
}
SERVIDOR=(t-planos-servidor t-pagamento-dobro t-pagamento-neg t-corridas-servidor t-pedidos-servidor t-avaliacoes-servidor t-reclamacoes-escala
  t-moderacao-servidor t-suporte-servidor t-help-servidor t-help-perto t-verif-servidor t-perfil-servidor t-negocios-servidor t-roubos-servidor
  t-contadores-servidor t-exame-arquivo t-arquivos-servidor t-appcheck-limite t-pagamento-painel t-pagamento)
ESSENCIAL=(t-chat2 t-aval t-pedido t-aval-pedidos t-etapa4 t-painel2 t-saida t-menu-sair t-sem-login t-storage-lento t-sair-limpa)

if [ "${1:-}" = "prova" ]; then
  # O corredor tem que reprovar os três casos ruins e aprovar o bom.
  rodar "prova-bom" 5 node -e 'console.log("  ✔ certo")'
  rodar "prova-codigo" 5 node -e 'process.exit(3)'
  rodar "prova-escondido" 5 node -e 'console.log("  ✘ errado")'
  rodar "prova-trava" 2 node -e 'setTimeout(() => {}, 60000)'
  if [ "${#passou[@]}" -eq 1 ] && [ "${#falhou[@]}" -eq 3 ]; then echo "Corredor confiável: as 3 falhas foram pegas."; exit 0; fi
  echo "O CORREDOR NÃO PEGOU TODAS AS FALHAS"; exit 1
fi

curl -s -m 3 http://127.0.0.1:8085 > /dev/null || { echo "Emulador fora do ar: rode ./emulador.sh em outro terminal."; exit 1; }
precisa_site() { curl -s -m 3 http://127.0.0.1:5057/index.html > /dev/null || { echo "Servidor fora do ar: rode node servidor-csp.mjs em outro terminal."; exit 1; }; }
precisa_funcoes() { curl -s -m 3 http://127.0.0.1:5001 > /dev/null || { echo "Funções fora do ar: rode FUNCOES=1 ./emulador.sh em outro terminal."; exit 1; }; }

case "${1:-essencial}" in
  regras) regras ;;
  essencial) precisa_site; regras; for t in "${ESSENCIAL[@]}"; do tela "$t"; done ;;
  servidor) precisa_site; precisa_funcoes; for t in "${SERVIDOR[@]}"; do tela "$t"; done ;;
  completo)
    precisa_site; precisa_funcoes; regras
    for f in t-*.mjs; do tela "${f%.mjs}"; done
    rodar "Excel com casos extremos" 200 bash -c 'rm -rf saida/xlsx; mkdir -p saida/xlsx; node gerar-xlsx.mjs ../planilha.js saida/xlsx && python3 checar-todos.py saida/xlsx' ;;
  *) precisa_site; for t in "$@"; do tela "${t%.mjs}"; done ;;
esac
fim
