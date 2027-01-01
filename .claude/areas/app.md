# Área: App Android, rede numa página só, navegação, menu, offline, sino e notificações

Arquivos: compartilhar.html copiar.js em-breve.js manutencao.js presenca.js pessoas.js rede-app.js rede.html quadro-rede.js barra-rede.js menu.js voltar.js deslizar-flash.js puxar-atualizar.js tela-nativa.js telas-nativas.js retrato.js sw.js sem-internet.js offline.html manifest.webmanifest app-*.js baixando.js compartilhar.js recebido.js push.js notificacoes.* painel-avisos.js avisos-lista.js avisos-agrupar.js avisos-copia.js sino-fontes.js sem-menu-imagem.js confirmar.js campos.js armazenamento.js leitura-segura.js functions/push.js functions/notif-acao.js app-android/*
Testes: t-rede t-inicio-aba t-voltar t-voltar-direto t-barra-fixa t-notificacoes t-push t-push-app t-notif-acao t-app-guardado t-sw-rapido t-escolha-midia

## Onde estamos (01/01/2027)
- App em Capacitor (`br.com.helpfloripa.app`), compilado pelo GitHub Actions. Último APK: 111, à espera dos testes do dono.
- Nativo: abertura, ligações, notificações, câmera, galeria, áudio, Mensagens, Diário, Explorar, Comunidade, Perfil, Meu diário, Configurações, Notas, Suporte, Notificações, Meus negócios, Presentes, Help, Reclamações, Início e as 6 vitrines.
- Ainda página: visor do Flash, Vídeos, login, institucionais, corridas e o painel.

## Decidido pelo dono (não desfazer)
- Barra de baixo com 6 ícones, fixa: nunca some ao rolar. O gesto para o lado troca as abas de CIMA, nunca a barra.
- Topo do site: ponte + HELP FLORIPA sem frase. Menu lateral com cerca de 20 linhas, sem textos embaixo.
- A galeria própria usa permissão de fotos: declarar na Play.

## Armadilhas
- Tela nova no app: `ligarTelaNativa` + `QUADROS` (telas-nativas.js) + `DO_APP` e `telaAppDe` (rede-app.js); não pede APK novo. Página nova com barra: pôr em `COM_BARRA`.
- Link interno: `irPagina(url)` ou `abrirPorCima(url)`. Janela nova: pôr nas DUAS listas CAMADAS (voltar.js e deslizar-flash.js).
- Fechar painel primeiro, mexer no histórico depois. Com `vidro` ligado, nunca chamar `mostrar`.
- Trocar de ícone da barra: barra-rede.js, mensagens.html, rede.html e as 7 páginas.
- `:hover` só dentro de `@media (hover: hover) and (pointer: fine)`.
- `app-versoes.json` muda junto com o código: commitar. `t-app-navegacao` (config) já falhava antes.
- Abrir página no Java: só `MainActivity.abrirPagina`. Fonte nova no sino: pôr em `avisos.chegou` e subir `FONTES`.
