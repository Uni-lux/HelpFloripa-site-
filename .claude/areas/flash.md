# Área: Flash (stories): criador, editor, visor, destaques e arquivo

Arquivos: stories.js flash-*.js criar-nativo.js duo-modo.js app-android/android/app/src/main/java/*/EditorFlash.java app-android/android/app/src/main/java/*/EditorPalco.java app-android/android/app/src/main/java/*/EditorContas.java app-android/android/app/src/main/java/*/FlashPlugin.java app-android/android/app/src/main/java/*/EsperaFlash.java app-android/android/app/src/main/java/*/Filtro*.java
Testes: t-flash-visor t-flash-gestos t-flash-nativo t-flash-videos t-flash-direto t-flash-privado t-flash-destaques

## Onde estamos (01/01/2027)
- Câmera e editor nativos no app; no navegador, o criador da página. O visor ainda é página nos dois.
- Tem menções, figurinhas tocáveis, enquete, teste, perguntas, contagem, vídeo em partes, vários de uma vez, rascunhos, público, destaques, arquivo e flash nos negócios.

## Decidido pelo dono (não desfazer)
- Tocar em "Seu flash" ou usar o gesto passa sempre por `novoFlash()`. Tirou a foto, cai direto no editor.
- Todo flash começa para todos; Amigos próximos vale só para aquele flash.
- Não voltar: barra "Publicação · Flash · Texto · Enquete" na câmera, cartões de números na Atividade, raio no lugar do coração, cubo fora do Flash.

## Armadilhas
- A foto fica em `midia` (não `mediaUrl`). Vídeo em partes e capa vão no fim do link (`#t=`, `#capa=`).
- "Flash com TUDO junto" está no limite de 1.000 expressões das regras: campo novo precisa caber em `toques` ou num regex só.
- Mudou letra, cor, filtro ou limite de figurinha: conferir `EditorFlash.letra`, `Filtro.java` e `EditorContas.limitar`.
- Caminho novo que não chega ao editor do app precisa chamar `esperaPronta()`.
- Rodar um teste do Flash por vez, com `seed.mjs` antes: flashes que sobram atrapalham.
