# Área: Ligações de voz e vídeo (site e app)

Arquivos: chamadas.js chamada-mini.js ligacao.js ligacao.html functions/turn.js functions/limite-ligacoes.js app-android/android/app/src/main/java/*/LigacaoNativa.java app-android/android/app/src/main/java/*/Chamada*.java app-android/android/app/src/main/java/*/Chamadas.java app-android/android/app/src/main/java/*/EmLigacaoActivity.java app-android/android/app/src/main/java/*/EstiloLigacao.java app-android/android/app/src/main/java/*/TelaVideo.java app-android/android/app/src/main/java/*/TocandoServico.java app-android/android/app/src/main/java/*/Toque.java app-android/android/app/src/main/java/*/SaidaDoSom.java app-android/android/app/src/main/java/*/SomChamando.java app-android/android/app/src/main/java/*/Janela*.java app-android/android/app/src/main/java/*/Ligacao*.java app-android/android/app/src/main/java/*/RetornoActivity.java app-android/android/app/src/main/java/*/Turn.java app-android/android/app/src/main/java/*/AudioLigacaoPlugin.java
Testes: t-ligacao t-ligacao2 t-ligacao-nativa t-ligacao-fantasma t-ligacao-limite t-ligacao-fundo t-quem-liga t-registro-chamadas

## Onde estamos (01/01/2027)
- No app a ligação é nativa (WebRTC), com telas próprias, janelinha, minimizar e "Ligar de volta"; no navegador é chamadas.js. Os dois se falam.
- O dono testou em 23/12/2026 e "tudo passou". O TURN está pronto e desligado (`TURN_LIGADO = false`): sem ele, parte das ligações no 4G não conecta.

## Decidido pelo dono (não desfazer)
- As ligações SAÍRAM do Telecom do Android: não voltar (outros apps abriam propaganda por cima).
- Aba Chamadas simples: não recolocar fileira de rostos nem filtros.
- Encerrar na pílula da voz só arrastando.

## Armadilhas
- Quem toca é só o `TocandoServico`: passar por `tocar/parar/silenciar`. Serviço "Em ligação" sempre por `pedir`.
- Não voltar ao ToneGenerator antes de conectar: o Android desfaz o modo de ligação (`SomChamando`).
- "Não perturbe" ligado no celular = não toca; já foi a causa de um relato.
- Criar `chamadas` já usa as 10 consultas que a regra permite: não acrescentar outra.
- Chamada terminada não tem mais oferta, resposta nem candidatos. Testes seguidos batem no limite sem resposta: `seed.mjs` entre eles.
