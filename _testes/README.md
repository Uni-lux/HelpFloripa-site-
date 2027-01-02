# Testes do Help Floripa (só local, não vão para o site)

A pasta começa com `_`, então o GitHub Pages (Jekyll) não publica nada daqui.
Tudo roda no **emulador do Firebase** (projeto `demo-hf`): nenhuma chave de conta de serviço,
nada toca o Firebase de verdade.

## Preparar (uma vez por máquina)
```bash
cd _testes
npm install          # firebase-tools, rules-unit-testing, firebase-admin, playwright-core, validador do Excel
```
Precisa de Java (para o emulador do Firestore) e de um Chromium. O caminho padrão é o do
ambiente do Claude Code (`/opt/pw-browsers/chromium-1194/chrome-linux/chrome`); em outra máquina,
use `CHROMIUM=/caminho/do/chrome`.

## Subir (dois terminais, ou em segundo plano)
```bash
./emulador.sh            # firestore 8085, auth 9099 (usa ../firestore.rules)
node servidor-csp.mjs    # site em http://127.0.0.1:5057 com a CSP real, liberando só o emulador
```
O `nav.mjs` abre o Chromium apontando o `firebase.js` do site para o emulador (projeto demo-hf).

## Rodar
```bash
./rodar-tudo.sh              # essencial: regras (fonte e publicada) + entrada, chat, pedidos, avaliações e painel
./rodar-tudo.sh servidor     # funções do servidor (FUNCOES=1 ./emulador.sh + node mp-falso.mjs)
./rodar-tudo.sh completo     # tudo (demora)
./rodar-tudo.sh t-pedido     # só o(s) teste(s) escolhido(s)
./rodar-tudo.sh prova        # confere que o corredor pega falha, travamento e falha escondida
node testes-regras.mjs       # só os testes de regras (projeto separado demo-regras)
npm run xlsx             # Excel com casos extremos + validação
```
O corredor termina com código diferente de zero se QUALQUER teste falhar (código, tempo esgotado ou "✘" na saída) e guarda
a saída inteira em `saida/logs/`. O GitHub roda as regras e as funções do servidor em cada PR (`.github/workflows/testes.yml`).
Capturas de tela, Excel baixados e logs ficam em `saida/` (fora do git).

## Arquivos
| Arquivo | O que faz |
|---|---|
| `seed.mjs` | **Apaga e recria** os dados do demo-hf. Usuários (senha `teste123`): ana, bruno (negócio + imóveis), admin (equipe), dani (equipe, moderação), edu (SP), fabi (cidade antiga "florianopolis"), gui (sem cidade), hele (cidade que não existe). Grava os uids em `saida/seed.json`. |
| `trocar-regras.mjs` | Troca as regras do emulador **sem perder os dados**: `main`, `pr25` ou um arquivo. |
| `testes-regras.mjs` | `@firebase/rules-unit-testing` no projeto `demo-regras` (não apaga o demo-hf). Acrescente os testes de cada etapa aqui. |
| `nav.mjs` | Abre o Chromium (celular ou computador) e entra com um usuário: `entrar(ctx, "ana", "pagina.html")`. |
| `t-chat.mjs`, `t-chat2.mjs` | Chat dos usuários: foco ao enviar, cartão de avaliação (cache, Firebase fora do ar), etiqueta do dia. |
| `t-mapbox.mjs` | Mapbox de mentira: mapa, rotas, cota acabada, fora do ar, sem internet e app. `VERDADE=1 … fotos` usa o de verdade. |
| `t-audio.mjs` | Player de áudio: ondas, pular, 2x, onda guardada. |
| `t-escolha-midia.mjs` | Seletor de fotos do app: a página avisa quantas cabem (Diário, Flash) e quando precisa dos arquivos (importar figurinha); navegador e app antigo iguais. |
| `t-baixando.mjs` | Aviso de download (navegador e app de mentira) e o topo das páginas do painel (`painel`, `app`, `claro`, `360`; `FUNCOES=1`). |
| `t-exame-arquivo.mjs` | Exame de documentos (sem emulador): o que passa e o que é recusado. Aceita caminhos de arquivos de verdade para conferir. |
| `t-arquivos-servidor.mjs` | Função `arquivos`: envio, recusas, limites, Notas, bloqueio pela moderação e PDF do suporte (`FUNCOES=1`). |
| `t-arquivos-tela.mjs` | Arquivos nas conversas e nas Notas pela tela: `chat`, `notas`, `semrede`, `compartilhar`, `painel` e `antigas` (esta sozinha). Use `LC_ALL=C.UTF-8` (nome com acento no download). |
| `t-config-travada.mjs` | Configurações do Mensagens não travam: `editar`, `aba` (com `app` depois = dentro do app) e `silenciar` ("Mensagem" na chamada não recusa). |
| `t-percurso.mjs` | Chat: "Como chegar" dentro do app, cartão da localização ao vivo e "Enviar endereço" (partes `caminho`, `vivo`, `endereco`, juntas). |
| `medir-chat.mjs` | Cada tipo de mensagem no envio completo (mensagem + resumo + limite diário) contra as regras; `--folga` mede quanto falta para o limite de 1.000 expressões. |
| `t-como-chegar.mjs` | "Como chegar" dentro do site nas Vitrines, no Explorar e a CSP das páginas (partes `vitrine`, `achar`, `explorar`, `csp`, juntas). |
| `t-app-navegacao.mjs` | Navegar no Perfil dentro do app (app de mentira): o toque sem efeito não aperta nada, a barra não some, selo, capas e fotos do duo (partes `diario`, `config`, `duo`; a última com `STORAGE=1` e `saida/nav-video.webm`). |
| `t-inicio-novo.mjs` | Início: busca única, capas sem foto repetida, menu enxuto e a barra de 6 ícones (partes `busca`, `pagina`, `rede`, juntas) |
| `t-inicio-cartoes.mjs` | Início: cartões com borda nos dois temas, seção vazia sem retângulo cinza e cidade pequena com 65 negócios mais novos no Brasil. Fotos: `_ver-inicio.mjs` |
| `t-inicio-app.mjs` | Início desenhado pelo app (de mentira): partes, toques, busca/lugar/menu por cima e volta. `_desenhar-modelo.mjs saida/inicio-modelo.json` mostra em imagem o que o app recebe |
| `t-cartoes-inteiros.mjs` | Cartões das vitrines e do Início com textos difíceis em 320/360/390 px: nada cortado, sigla que abre no toque (`foto` salva as telas) |
| `t-limite-rede.mjs` | Limite por dia de curtidas, salvar, republicar e denúncias: regras de antes, novas e limite estourado (recado certo, nada gravado) |
| `t-limites-dia.mjs` | Limites por dia e nomes no padrão, no servidor (FUNCOES=1) |
| `t-vitrines-app.mjs` | As seis vitrines na tela do app: abrir, categoria, filtros, lugar, perfil, busca e voltar |
| `t-vitrines-padrao.mjs` | Cartão igual nas seis vitrines (foto 4:3, mesma largura e altura, preço embaixo), selo do plano, desconto e a foto livre do painel |
| `t-inicio-melhores.mjs` | "Mais bem avaliados" do Brasil inteiro, escondido fora, e computador (1000 a 1920 px) sem vazio à direita e com todos os cartões do mesmo tamanho |
| `t-inicio-aba.mjs` | Início como aba da rede (cópia na hora, servidor preso), barra de baixo parada, menu lateral e botões que vão direto ao destino (partes `aba`, `barra`, `menu`, `direto`, `preso`; `claro`) |
| `t-marca-uni.mjs` | Topo da rede: marca Uni no Diário, abas em texto, bolinha do flash do mesmo tamanho |
| `t-sem-pulo.mjs` | Nenhuma página sai do lugar ao entrar na rede: largura e pulos desde o 1º desenho, em 28 páginas. Aceita nomes de página, para dividir. |
| `t-info-app.mjs` | As 11 páginas institucionais desenhadas pelo app (de mentira): todo o texto, índice, âncora, busca e voltar. Aceita nomes e `claro`. |
| `t-reclamacoes-app.mjs` | Reclamações: abre com a cópia do aparelho com o servidor lento e a tela do app (de mentira). Rodar seed e dados-reclamacoes antes; partes `rapido`, `app`, `claro`. |
| `t-reclamacoes-perfil.mjs` | Reclamações: cartões, perfil da pessoa, voltar do celular e contas que batem (`claro`, `360`; antes, `dados-reclamacoes.mjs`). Fotos: `_ver-reclamacoes.mjs` |
| `t-reclamacoes-escala.mjs` | Reclamações nacionais: preenchimento das antigas, números somados, fila, conta apagada, foto no Storage, busca e filtros com 1.200 pelo país e volta ao jeito antigo sem os índices (`360`). |
| `t-negocios.mjs` | Meus negócios: lista, página do negócio, formulário em assuntos, planos (`pagina`, com `claro` e `360`) e a tela desenhada pelo app (`app`). |
| `t-publicar.mjs` | Nova publicação: cada tipo e cada ferramenta, até a gravação (`STORAGE=1`, `claro`) |
| `t-diario-enxuto.mjs` | Diário compacto: ponta a ponta, ações numa linha, comentários num campo só, menus curtos (`360`, `390 claro`, `pc`) |
| `t-criar-nativo.mjs` | Começo nativo da publicação e do flash com o app de mentira (partes `diario`, `flash`, `perfil`, `site`, juntas; `video` pede `STORAGE=1`). |
| `t-compartilhar.mjs` | "Compartilhar" de outros apps (app de mentira): página de escolha, conversa, Diário, Flash e login; as partes `video` e `videosRede` pedem `STORAGE=1`. |
| `t-atend.mjs` | Dias do atendimento (horário por dia): salvar, recarregar, mudar em outro aparelho. |
| `t-aval.mjs` | Negócio avalia o cliente pelo cartão do chat, motivo real quando não dá, e cliente com vínculo no Social avaliando o negócio. |
| `t-etapa4.mjs` | Etapa 4: suporte e avisos nas notificações/sino/Mensagens, conversa aberta pela equipe, denúncia com contexto no painel, atendimento com almoço e data de volta (e a faixa numa conversa pessoal). |
| `t-menu-sair.mjs` | Seção EQUIPE no menu (com pendências) e "Sair da conta". |
| `t-equipe.mjs` | Chat da equipe (precisa das regras do main). |
| `t-excel.mjs` | Baixa os Excel do painel; valide com `python3 checar-todos.py saida/excel`. |
| `t-forms.mjs` | Cadastro, editar perfil, endereço com CEP (ViaCEP simulado), negócio e anúncio. |
| `t-local.mjs`, `t-virada.mjs` | Conversão das cidades antigas, janela para completar e a virada regras antigas → novas. |
| `t-saida.mjs` | "Sair da conta?" igual nos três lugares, aviso ao "voltar" que sai do site e do painel (voltar entre páginas do site não pergunta), minha foto e foto da equipe no chat da equipe. |
| `t-painel2.mjs` | Painel no celular: Estatísticas sem contas falsas vindas do registro de ações, nomes do gráfico sem sobrepor e chat da equipe em tela cheia (campo à vista, conversa no fim). |
| `t-diario.mjs`, `t-coment.mjs`, `t-social2.mjs` | Diário: carrossel, estrelas surgindo no toque duplo, barra da publicação (comentar/enviar/compartilhar/salvar), comentários, hashtags, marcar, agendar, Flash ⚡ (criar foto e texto, ver, responder, reagir, quem viu). `t-diario` e `t-social2` usam `saida/foto1.png` (criada pelo `t-diario`). |
| `t-enquete.mjs` | Enquete na publicação (criar, votar, trocar, resultado da autora), Configurações → Diário e Flash (quem marca, quem comenta, Flash) e estatísticas do perfil (`insights.js`). |
| `t-perfil.mjs` | Perfil no tema escuro: rosinha do duo, botões que cabem na tela, negócios numa linha, enquete na aba Textos, toque duplo no texto (só a barra) e voto único. |
| `t-enquete2.mjs` | Enquete com duração (compositor e Flash), prazo, voto bloqueado depois do fim, resultado final com troféu, "Ver votos" e o resultado nas notificações (dono e quem votou), no painel do sino. |
| `t-ligacao3.mjs` | Ligação profissional: minimizar (pílula, por cima das abas na rede), aviso de microfone silenciado, câmera numa ligação de voz, criptografia e a foto das Configurações do Mensagens. |
| `t-ligacao-falha.mjs` | Ligação que não conecta (ICE bloqueado): o telefone para de chamar ao atender, aviso de demora, motivo da falha e "Não conectou". |
| `t-papel-parede.mjs` | Papel de parede padrão do Mensagens: Pontilhado (a Ponte só quando a pessoa escolhe). |
| `t-flash-figurinhas2.mjs` | Figurinhas de hora/data no cartão novo (5 estilos), enquete maior com dois dedos (k gravado e desenhado igual no visor) e a página do lugar no Diário. |
| `t-ligacao2.mjs` | Ligações na rede (toca uma vez, sobe por cima da aba, foto de quem liga), cancelar na hora, mesma conta em 2 aparelhos, e o flash do Mensagens abrindo direto (na rede por cima do chat e fora dela com volta ao chat). |
| `t-flash3.mjs` | Flash completo: menção como cartão no Mensagens com "Adicionar ao seu flash" (repost com crédito), figurinha de link para negócio, reação/resposta/enviar como cartão com a miniatura e `feed.html?flash=ID`. |
| `t-flash-neg.mjs` | Flash nos perfis de negócio: "Publicar em" (perfil e/ou negócios), só no negócio não aparece no Diário, anel e visor no perfil do negócio e nas bolinhas de negócio do perfil. |
| `t-flash-cfg.mjs` | Configurações do Flash em cartões (onde publicar por padrão, câmera direto, respostas), "+" com a cor do Flash e borda neutra sem flash. |
| `t-caixa.mjs` | Enquete anônima (voto em enquete_anon + contagem, sem "Ver votos") e caixa de perguntas com nome e anônima na publicação e no Flash: responder, ver respostas, Responder pelo Mensagens e notificações. |
| `t-flash-destaques.mjs` | Arquivo do Flash (flashes antigos guardados, só o autor), destaques no perfil (Novo, Destacar no visor, editar segurando, visitante abre), estrela no flash nas Notificações, pincel, emoji, hashtag e fundo do texto. |
| `t-flash-visor.mjs` | Visor 9:16 sem cortar a foto, responder embaixo no celular comprido, enquete/perguntas no lugar e tamanho do criador, tempo ao lado do nome, ⋯ do seu flash, fita das Visualizações trocando o flash de trás, ferramentas em coluna, Amigos próximos por flash, texto na borda e figurinhas em pílulas. |
| `t-flash-teclado.mjs` | Flash com o teclado aberto (cartão não encolhe, painéis acima do teclado), Aa com letras/alinhamento, visor fácil de passar (beiradas, balão só no miolo, deslizar acompanha o dedo), Visualizações com a fita dos flashes e as ações de cada pessoa, ícones sem cor nas Configurações do Flash. |
| `t-salvos.mjs` | "+" do Flash na foto do perfil, Seguidores/Seguindo com abas, busca e filtros (não segue de volta, mútuos), Salvos com coleções e ícone dos atalhos do Explorar. |
| `t-reclamacoes-perfil.mjs` | Reclamações: cartões, perfil da pessoa, voltar do celular e contas que batem (`claro`, `360`; antes, `dados-reclamacoes.mjs`). Fotos: `_ver-reclamacoes.mjs` |
| `t-negocios.mjs` | Meus negócios: topo com os 4 tipos, cartões dos perfis (completude, compartilhar), cartões de criar com a cor de cada classe e formulário que muda de cor/textos pelo tipo (`dark` ou `light`). |
| `t-insights-neg.mjs` | Perfil de negócio com Instagram, site, CNPJ (validado), horário por dia e promoção/cupom; visitas e ações dos clientes (WhatsApp, Instagram, cupom, imóvel visto) contadas em `neg_stats`; cartão, estatísticas do negócio (KPIs, funil, origens, mapa de calor, Excel) e "Seus negócios" nas estatísticas do perfil. Precisa das regras do main. |
| `t-outra-cat.mjs` | "Outra (escrever)" em Freelances (área), Delivery (categoria) e Imóveis (tipo do anúncio): campo aparece, salvar vazio avisa, o texto vira tag e filtro próprio na página. Com as regras antigas o anúncio salva sem o texto. |
| `t-areas-cupom.mjs` | Áreas de atuação em grupos (busca por palavra, principal, limite de 6), promoção com o calendário do site, selo de cupom nos cartões, filtros das áreas novas, cupom copiado/digitado indo junto no pedido de orçamento até o chat e data de nascimento por ano → mês → dia. |
| `t-previa.mjs` | Chat: segurar o nome do topo abre a prévia do perfil com os negócios, pedir orçamento ali (o cartão volta para a conversa), gaveta do atendimento e "voltar" fechando uma janela por vez. |
| `t-pedido.mjs` | Pedido de delivery de ponta a ponta: carrinho, cupom, endereço, troco e observação; cartão novo no chat (número, etapas, itens, valores); o negócio confirma e avança as etapas; o cliente vê o andamento com a previsão. |
| `t-filtros.mjs` | Botão Filtros das vitrines (gaveta com contagem ao vivo, quartos/preço nos imóveis, etiquetas com x, guardado no aparelho, voltar fecha) e filtro por tipo nos carrosséis do início. |
| `t-anexar.mjs` | Chat: clipe abre a gaveta Anexar (galeria, câmera, localização, endereço, fazer pedido, cartão do meu negócio), voltar fecha, localização vai para o campo e o cartão do negócio fica pronto para enviar. |
| `t-suporte-anexo.mjs` | Suporte com anexos: chamado novo com print, resposta só com PDF, a equipe vê no painel e responde com foto. Com as regras antigas, o chamado vai só com o texto. |
| `t-perto.mjs` | Perto de você: início (pela cidade do perfil e com GPS), vitrine (distância nos cartões, Mais perto, filtro de distância), Explorar (negócios perto e publicações da região) e o ponto do endereço gravado ao salvar o negócio (Nominatim simulado). |
| `t-diario-compacto.mjs` | Diário compacto ("+" no topo, linha fina com Principais ▾ e ícones de tipo), "Ver publicação" do Flash abrindo a própria publicação, `feed.html?post=ID` e o "Preparando..." sumindo no criador. |
| `t-correcoes-social.mjs` | "Já vi" do Flash por conta, número das Mensagens contando mensagens ("enviou 3 mensagens"), gaveta fechada não marca como lida, enquete antiga com os votos antigos, local numa linha só e marcados no cartão do Flash. |
| `t-tipos-pub.mjs` | Tipos de publicação (Texto com imagem casada, Foto, Enquete, Perguntas): regras de cada um no formulário, Ajustes (quem comenta, ocultar estrelas, anônima), Hashtag, marcados com fotinhas empilhadas, aba Textos do perfil. |
| `t-video.mjs` | Storage ligado: vídeo sobe e toca no Diário (tipo Vídeo e Reels), no Flash e no Mensagens. |
| `t-publico-reels.mjs` | Público da publicação (idade, gênero, estados, cidades, raio, seguidores): quem lê só vê no Diário se estiver no público, no link continua vendo; formulário, ⋯ → Público, Configurações → Gênero; Reels (vídeos em tela cheia, toca, pausa, desliza, voltar). |
| `t-auditoria-diario.mjs` | Passa por cada botão, link e interação do Diário no celular e no computador (topo, filtros, Reels, publicação, estrelas, comentar, salvar, republicar, compartilhar, enviar, ⋯, hashtag, enquete, caixa, barra de baixo) → `saida/auditoria-diario.json`. |
| `t-local-flash.mjs` | Local nas publicações (busca simulada do Nominatim, chip, nome no cartão, feed do lugar) e "Adicionar ao seu flash" (selo "Publicação de X", `postDe`, "Ver publicação" no visor, autor que desligou). |
| `t-negociacao.mjs` | Condição especial depois do grátis: aviso do grátis, perfis e tempo pedidos, documentos recolhidos no celular; painel: Assumir (responsável), aprovar com dias, perfis no ar e selo escondido; vitrine sem selo e perfil desmarcado pausado; "Ajustar" no plano ativo. |
| `t-config-pix.mjs` | ⋯ da conversa → Configurações de pagamento: chave Pix inválida avisa, salva em `usuarios.pix`, o cartão de Pix vem preenchido e remover apaga. |
| `t-estat-gratis.mjs` | Sem plano, `negocios.html?insights=ID` abre os planos (não as estatísticas); com plano, abre as estatísticas. |
| `t-ligacao.mjs` | Ligações (chamadas.js): vídeo do chat, a outra pessoa recebe em outra página, atende, os dois se veem (câmera de mentira), cronômetro, mudo, encerrar, cartão na conversa; voz recusada = "não atendida". `navegador({ camera: true })` libera câmera e microfone. |
| `t-comunidade-inicio.mjs` | Início: "Saúde perto de você" e "Na Comunidade" (filtro por tipo, aviso de não vender); Explorar: seção da Comunidade e aba Comunidade na busca. Cria e apaga os próprios dados (pv1..pv7, `{uid}_saude`). |
| `t-planos.mjs` | Planos (Grátis/Pro): cartão em Meus negócios, 90 dias/Excel travados no Grátis, gaveta, pedido + Pix (CRC16 e QR), painel → Planos (ativar com aviso, Ativos), selo e Pro primeiro na vitrine e no perfil do negócio. |
| `t-negocios-servidor.mjs` | Perfis de negócio e anúncios pelo servidor (função `negocios`): selo e banimento para criar, todos os campos conferidos, parcial, principal, anúncios e perfil escondido. Uso: `FUNCOES=1 ./emulador.sh` + `node seed.mjs`. |
| `t-campos.mjs` | Janelas do site no lugar das do navegador: lista de opções com busca (Estado), horário com rodas, confirmação (Remover endereço) e "Baixar meus dados" como relatório HTML legível. |
| `t-suporte2.mjs` | Suporte refeito (atalhos, assunto em cartões, conversa com etapas, reportar atendimento, nota, denunciar pela busca), painel (KPIs, reportar a pessoa, Reportes do suporte) e o cartão da publicação no chat. |
| `t-suporte-nacional.mjs` | Suporte nacional: prioridade e prazo antes de enviar, respostas da Central pelo texto ("Resolveu"), limite de 3 chamados; painel: KPIs, filas, Pegar o próximo (trava), nota interna, resposta pronta, 1ª resposta, transferir e escalar. |
| `t-equipe-canais.mjs` | Chat da equipe por canais: canais do papel, Outros canais, entrar/silenciar, Avisos só dos donos, #PROTOCOLO vira cartão, situação (Em pausa), transferir avisa o canal, enviar chamado, encerrar o turno; logo nova e lupa do celular. |
| `t-voltar.mjs` | "Voltar" fecha a janela de cima (comentários, confirmação, lista de Estados), volta para a aba anterior (Diário/Explorar, perfil, seções do painel); "Cobrar resposta" guardado depois de recarregar; cartões de publicação e flash no chat. |
| `t-avisos.mjs` | Janela de aviso nova, comunicado no início, voltar dentro de Ajuda e suporte nas Mensagens (Central de ajuda embutida), rosinha do duo (4 opções, nome menor), registro legível e prévia dos comunicados no painel. |
| `t-verif.mjs` | Verificação do perfil: requisitos (falta/ok), pedido em 4 passos com foto do documento, "em análise" com protocolo, painel (documento, conferências, aprovar/recusar apagando a foto, aviso com motivo, Tirar o selo), selo explicado no perfil e "não aprovado" com motivo; menor de 18 (requisito, explicação, Aprovar travado, motivo "idade"), selo direto só pelo dono (com motivo no registro) e moderação sem "Dar selo". |
| `proxy-contador.mjs`, `carga-seed.mjs`, `t-leituras.mjs` | **Medidor de custo.** O proxy (porta 8086 → 8085) conta o que o Firebase cobraria (documentos lidos por coleção, contagens, gravações, bytes). `carga-seed.mjs` põe volume de site grande por cima do seed (60 pessoas, 400 publicações com foto de 80 KB, 400 negócios, 120 imóveis). `FS_PORTA=8086 node t-leituras.mjs saida/x.json` mede cada página (1ª e 2ª visita), uma sessão inteira e o "Ver mais" do Diário (`SO_SESSAO=1` só a sessão, `CONFERIR_MAIS=1` falha se o Ver mais parar cedo). Rode o `seed.mjs` antes dos outros testes (a carga atrapalha). |
| `t-enquete-escala.mjs` | Enquete para muita gente (`FS_PORTA=8086`, com o medidor): quem não votou não lê a contagem, votar sobe 1 dos 10 pedaços, o resultado é a soma (≤10 leituras, nenhuma contagem no servidor), guardado 90 s, a autora vê os números e "Ver votos" usa a contagem. |
| `t-enquete-flash.mjs` | Publicação no Flash com o celular 6× mais lento: enquete (só texto, com foto, encerrada com resultado), citação, várias fotos com estrelas e caixa de perguntas abrem o criador em menos de 4 s com o selo certo; capturas `saida/ef-criador-*.png`. |
| `t-compositor.mjs` | "Nova publicação" em 360/390 px e no computador: nada passa da largura, botões com nome, contador dentro do campo, campo que cresce, Enquete/Perguntas marcadas. |
| `t-capa.mjs` | Editor da capa no formato real da capa do perfil, com a foto e o nome marcados. |
| `t-explorar.mjs` | Explorar (etapa 4): busca com abas (Pessoas, Negócios, Hashtags, Publicações) e buscas recentes, hashtag subindo, enquetes abertas, negócios da cidade, sugestões com motivo e dispensar, filtros dos destaques, e tocar numa publicação abre a tela com as parecidas embaixo (rolagem infinita, voltar fecha). |
| `t-principais.mjs` | Diário → Principais (gosto do aparelho + quem segue, sem dois seguidos do mesmo autor), filtros Principais/Amigos, Explorar (em alta, destaques, sugestões, busca) e anel do Flash no perfil. |
| `t-busca.mjs`, `t-estat-local.mjs`, `t-painel.mjs` | Filtro de local da busca, filtros Estado→Cidade→Bairro do painel, topo das Estatísticas no celular. |
| `gerar-xlsx.mjs`, `checar-xlsx.py`, `checar-todos.py` | Gera planilhas extremas e valida: Open XML SDK da Microsoft (Office 2007/2016/365) + consistência (referências, links, mesclas, nomes) + openpyxl. |
| `compactar-regras.py` | Versão sem comentários, linhas vazias e recuo do `firestore.rules` (`saida/firestore-compacto.rules`): o console recusa mais de 256 KB. É ela que vai para `dividir-regras.py saida/firestore-compacto.rules ../_regras`. |
| `dividir-regras.py` | Divide o `firestore.rules` em `_regras/parte-X-de-N.txt` (até 12.800 bytes, corte em fim de linha, linha `// ===== FIM DA PARTE X DE N =====`), confere byte a byte e grava os remontados em `saida/` para rodar `node testes-regras.mjs saida/remontado-com-marcas.rules`. |
| `t-sino-rapido.mjs` | Velocidade do painel do sino com 4G simulado (`LAT=150`): 1ª abertura e abertura em outra página com a cópia do aparelho (falha se passar de 1,5 s; `SEM_LIMITE=1` só mede). |
| `t-servidor.mjs` | **Etapa A (servidor):** conta do ranking (taxa por alcance, 3 por pessoa, listas por estado/cidade), função `montarRankingDiario` no emulador (`FUNCOES=1 ./emulador.sh`; o teste chama `montarRankingAgora`), Diário lendo o ranking (e voltando ao antigo com a lista velha), tempo de resposta e pedido conferidos no servidor e mostrados no chat. |
| `t-push.mjs` | **Etapa B (notificações com o app fechado):** conta (preferências, limite, textos), Configurações › Notificações no celular (liga com token de mentira `hf-push-teste`, categorias, "Enviar um teste" pela função), gatilhos no emulador (aviso em `push_teste`: seguidor, estrelas com limite, mensagem, ligação tocando/perdida, bloqueio) e o `sw.js` mostrando a notificação (CDP `deliverPushMessage`). Precisa de `FUNCOES=1 ./emulador.sh`. |
| `t-turn.mjs` | **Etapa C (TURN das ligações):** conta (portas 53 fora, formatos da resposta, limite por dia), função `credenciaisTurn` falando com um Cloudflare de mentira (porta 5098, sobe no próprio teste), as duas pontas da ligação usando a credencial (quem atende pede enquanto toca), credencial guardada na aba, segredo fora do site e, com o serviço fora do ar, ligação direta sem esperar. Precisa de `FUNCOES=1 ./emulador.sh`. |
| `t-migrar-fotos.mjs` | **Etapa D (fotos antigas → Storage):** conta (campos de cada coleção, mesma foto em dois campos = um envio, documento novo só troca as fotos), função `migrarFotos` (pessoa comum e moderação recusadas), botão do painel do dono (simula e mostra quantas fotos, passa, links do emulador do Storage com token, arquivo igual à foto, conta + perfil público com o mesmo link, registro de ações, 2ª vez sem nada). Precisa de `FUNCOES=1 ./emulador.sh` e `FIREBASE_STORAGE_EMULATOR_HOST=127.0.0.1:9199`. |
| `t-flash-figurinhas-negocio.mjs` | Figurinhas fora do flash de quem criou: flash no perfil de um negócio (vitrine e bolinha do perfil) abre o visor completo com o negócio no topo, enquete (voto conta), caixa, contagem e #, e fechar volta para a vitrine; repost de quem foi marcado mostra as figurinhas do original (voto e resposta da caixa contam no original) e a foto do original fica parada no criador. |
| `t-email-confirmado.mjs` | E-mail confirmado obrigatório: logo nova no login (escuro e claro), entrar sem confirmar leva para Confirmar e-mail, páginas da plataforma barradas (as de ler abertas), confirmou = entra e volta para onde ia, `usuarios.emailConfirmado` anotado; painel com filtro e selo "E-mail não confirmado", ficha com a confirmação e "Apagar conta" (função `apagarConta`; não apaga a própria). Precisa de `FUNCOES=1 ./emulador.sh`. |
| `t-painel-primeira.mjs`, `t-painel-guardado.mjs`, `med-painel.mjs` | Painel na 1ª visita: aparece por partes; arquivos guardados só para a equipe; quanto demora cada parte |
| `t-painel-usuarios.mjs` | Painel › Usuários: "Todos" e "Último acesso" com todas as contas (as sem data de cadastro ou sem acesso registrado sumiam), "Mostrando N de N", e-mail do login gravado de novo ao entrar e linhas alinhadas a 360 px. |
| `t-deslizar-rede.mjs` | Deslizar entre as 5 abas da rede (rede.html), inclusive saindo do Perfil, barra de baixo parada durante o deslize (cópia por cima dos quadros), arrasto curto volta, deslize rápido troca e janela aberta bloqueia. |
| `t-diario-rapido.mjs`, `medir-diario.mjs` | Diário e fileira do Flash aparecendo com a cópia do aparelho com o servidor atrasado 4 s, voltar do Explorar sem recarregar, botão de criar do topo e tipos da publicação que não abrem a galeria/teclado sozinhos. `medir-diario.mjs` mede o tempo do Flash e das publicações (4G simulado). |
| `t-endereco-limpo.mjs` | As 11 páginas públicas abrem com e sem ".html", voltar, rede e sem internet |
| `t-paginas-rapidas.mjs [parte]`, `medir-paginas.mjs <conta> <página>...` | Páginas que demoravam ao reabrir (banco a 350 ms) e o aviso falso de "Não deu para carregar"; o segundo mede qualquer página |
| `t-rede-cubo.mjs` | Rede (rede.html) com o cache do aparelho nos quadros (Diário e Flash antes do servidor atrasado), troca de aba e de pessoa no Flash em cubo com “reduzir movimento” ligado, avisos de troca de tipo e nome Vídeos. |
| `medir-rede.mjs` | Tempo até a 1ª publicação do Diário, o Flash e o mural dentro da rede (rede.html), 4G simulado (`LAT`, `MBPS`); rodar `seed`, `carga-seed` e `carga-fotos.mjs doc` antes. `BYTES=1` lista o que cada quadro baixa; `OUTRA=1` deixa outra aba do site congelada. |
| `t-flash-rapido.mjs` | Flash no esquema do Instagram com fotos reais e 4G: fileira da cópia do aparelho, tocar abre o visor na hora, um flash baixado por vez e o próximo já pronto. |
| `versoes.py` | Aumenta o `?v=` de cada .js/.css alterado (em relação ao HEAD) em todos que o importam, em cascata, uma vez só, e falha se dois arquivos importarem o mesmo módulo com `?v=` diferentes (arquivo novo fica fora da troca automática). Rode antes de cada commit. |

## Cuidados que já custaram tempo
- Documentos "interceptados" pelo Playwright (`route.fulfill` na página) quebram a conexão com o emulador: por isso o `servidor-csp.mjs`.
- Não desligue a CSP nos testes (`bypassCSP`): ela já esconderia erro de verdade (ex.: `fetch` de `data:` é bloqueado no site).
- `usuarios/{uid}` precisa do campo `uid` para ser atualizado (as regras comparam): o seed já grava.
- Regras: o limite é de **1.000 expressões por gravação**; mapas grandes (ex.: tabela de 27 estados) estouram. Use expressão regular.
| `t-entregas.mjs` | Entregas e corridas: cadastro do entregador, online com GPS, pedido A → B com quem está perto e oferta, aceitar, placa/PIN/marcador andando, etapas, PIN errado, avaliação, favoritos, chamar pelo @, convite, chamado direto offline, Anexar do Mensagens e o painel no computador (tema escuro). |
| `t-gps.mjs` | Contas do GPS sem navegador: tremido, túnel, antena, salto, parado, ida e volta na mesma rua, rua errada. |
| `t-espera-app.mjs` | Online com a tela apagada (`contas`: Java igual à página, precisa de java; `tela`: painel com app de mentira). O serviço do Android de verdade: `android/rodar.sh`. |
| `t-pedido-fluxo.mjs` | Pedido e aceite nos casos difíceis (`pedir`, `levar`, `relogio`; juntas em ~70 s): sem mapa, resposta perdida, vencidos, presente, desistir, aceitar sem conexão, PIN, celular com a hora errada. |
| `t-corrida-viva.mjs` | Corrida ao vivo em duas telas (`andar`, `erros`, `avisos`; sem dizer qual, as três juntas em ~80 s): carrinho sem parar nem pular, rua errada, sem internet, app mandando e parando, sem permissão. |
| `t-presentes-vivo.mjs` | Presentes (mimo aceito pelo chat, dinheiro com a chave Pix no chat, produto de uma loja com o endereço só para a loja, corrida de presente limitada ao valor e acompanhada por quem deu, quem pode mandar), localização em tempo real no chat (criar, posição atualizando, ver ao vivo, parar) e os atalhos do Início/Automotivo. |
| `t-sos-pets.mjs` | SOS (Social avisado pelo Mensagens, quem está perto aceita, os outros veem quem está ajudando, resolvido), RG do pet (cadastro, QR, perdido, animal encontrado parecido e aviso automático ao tutor), ocorrência anônima com IMEI, consulta e pista anônima automática, faixa do Mural e SOS no clipe do chat. |
| `t-sos-etapas.mjs` | SOS em etapas: Social primeiro, escalada em 3 min para quem está perto + chamado urgente da equipe (categoria `sos`), sem Social na hora; vale-presente num negócio de serviços; ícones no lugar dos emojis. |
| `t-corretor.mjs` | Corretor sem navegador nem emulador: 177 verificações (frases com erros reais (acento, digitação, som, abreviação, concordância, crase, mal/mau, traz/trás, pontuação) e frases certas que não podem mudar; dicionário pessoal; tempo. |
| `corretor-prova.mjs` | **Prova independente** do corretor com erros REAIS (corpus NILC, CC0, 1.699 frases de avaliações, 4.083 erros marcados por linguistas): corrigidos sozinhos, com sugestões, palavras certas estragadas, nota F0,5. Frases ímpares = ajuste, pares = prova (só a nota). `VER=typo|phono|diac|other|estragos`, `MIN=nota`. |
| `corretor-banco.mjs` | Banco de 190 erros comuns, complexos e específicos por categoria (ortografia, acordo/hífen, por que, crase, concordância, verbos, pronomes, expressões, redundâncias, pontuação, maiúsculas) + 41 frases certas; `VER=1`, `MIN=90`. |
| `corretor-banco-prova.mjs` | 65 erros + 15 frases certas DIFERENTES do banco, escritos antes das regras (nunca usados para ajustar): mede se as regras valem para frases novas. |
| `corretor-paginas.mjs` | Falsos alarmes do corretor nas 960 frases certas das páginas do site (automáticas e sugestões); `VER=1`, `MAX_AUTO`, `MAX_SUG`. |
| `t-corretor-tela.mjs` | Corretor na tela: "Corrigir e formatar" do Diário com o dicionário (sugestões desligadas, não encontradas, + dicionário) e o "Corrigir · N" do Mensagens. |
| `t-notas.mjs` | Notas: modelo, tarefas no cartão e no modo Ver, prazo sugerido pelo texto, corretor, Enter continua a lista, pastas, fixar, busca, conta (outro aparelho), lixeira com Desfazer. |
| `t-ligacao-limite.mjs` | Limite de ligações sem resposta (conta, servidor e aviso na tela) e a limpeza dos dados da conexão no fim. Precisa de `FUNCOES=1`. |
| `t-comunidade-editar.mjs [storage]` | Comunidade: publicar com foto, editar logo depois, reservar; a data é a do servidor. `storage` = fotos no Storage. |
| `t-ligacao-arrastar.mjs` | Arrastar para atender/recusar com toque real (CDP), "remover animações" ligado e o dedo começando fora da bola. |
| `t-flash-lote.mjs` | Flash: mencionar várias pessoas de uma vez (na lista, sem @ na foto), oculta com olho cortado, @ escrito sublinhado, até 10 negócios (na tela / na lista / oculto) gravados em `toques`, aviso ao dono do negócio, ocultos só para quem criou, limite de 5 hashtags e Público padrão sem números de alcance. |
| `t-solicitacoes.mjs` | Solicitações de mensagem (desconhecido vira solicitação, aceitar/recusar, "Só quem eu sigo"), Quem pode mandar mensagem (pessoal e negócios), aba Negócios só para quem tem, Chamadas sem "Nova chamada" no topo, filtros alinhados e atalhos dos negócios no perfil. |
| `t-veiculos-presentes.mjs` | Marca "ponte", Presentes em cartões, ocorrência/consulta (IMEI, placa Mercosul), veículos (roubado → busca da mesma placa e parecidos), venda de carro/moto com placa obrigatória e bloqueio, "Combina com você" da Comunidade e o painel Segurança e alertas. |
| `t-perdidos.mjs` | Help e alertas compacto, telefones `tel:`, formulário único do pet (Social) sem cores, Perdidos com Pets e Pessoas (desaparecido com boletim, conferido no painel, pistas anônimas) e Regras da Comunidade na própria página. |

## Funções que voltaram pelo servidor (25/11/2026)
Corridas/entregas, roubos/veículos e desaparecidos passam pelas funções `corrida` e `roubos` (`t-corridas-servidor.mjs` e
`t-roubos-servidor.mjs`, com `FUNCOES=1 ./emulador.sh`; os testes de tela delas ligam `__hfFuncoesEmulador`). Nada fica em
"Em breve"; `t-em-breve.mjs` confere que tudo aparece. `testes-regras.mjs` pula sozinho os testes das regras que não estão no arquivo.
