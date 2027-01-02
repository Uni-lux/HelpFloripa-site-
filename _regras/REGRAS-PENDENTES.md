# Regras do Firestore: o que ainda falta (atualizado em 01/01/2027)

**Situação:** tudo o que saiu das revisões de 12–13/11, 23–25/11 e 09–13/12 está corrigido e **publicado**. A última
publicação foi em 13/12/2026: 9 partes, 103.681 bytes de texto e 1243 testes.

Hoje a maior parte da validação pesada fica nas Cloud Functions, e as regras dessas coleções ficaram só de leitura. As
funções são `perfil`, `negocios`, `pedidos`, `planos`, `moderacao`, `avaliacoes`, `suporte`, `presentes`, `help`,
`verificacao`, `corrida`, `roubos` e `horaCerta`. Assim o arquivo cabe com folga no limite de 256.000 bytes compilados.

**Nada esperando publicação.** O limite por dia de curtidas, salvar, republicar e denúncias (`ritmo_rede`) foi **publicado em 01/01/2027**, segundo o dono. A 1ª tentativa tinha sido recusada ("too complex to compile": 74 funções no nível geral); `descer-funcoes.py` deixou 30, com a mesma lógica: conferir esse número antes de cada publicação.

## Ainda aberto (varredura de 22/12/2026: um item por vez, um PR por item)
- [x] 1. Conversa do chat: resumo, hora, assunto, mensagem fixada, edição e reações (**publicado em 22/12/2026**)
- [x] 2. Help e pets: conversas de serviço, quem vê e quem ajuda, dados do pet (**publicado em 23/12/2026**)
- [x] 3. Limite diário: cada item precisa da sua soma, e o resumo da conversa vai junto com a mensagem (**publicado em 23/12/2026**; as versões antigas do site valem até 06/01/2027, a regra fecha sozinha)
- [x] 4. Ligações: quem pode ligar, limite sem resposta, quem escreve cada resultado e dados da conexão (**publicado em 23/12/2026**)
- [x] 5. Comunidade: data sempre a do servidor e fotos só da própria pessoa; 10 anúncios novos por dia e volta ao topo a cada 24 h (**publicado em 23/12/2026**)
- [x] 6. Caixa de perguntas: quem pode responder, nome do perfil e 50 respostas por dia (**publicado em 23/12/2026**)
- [x] 7. Item escondido pela equipe: não se recria, não recebe interação e a suspensão vale para a Comunidade (**publicado em 23/12/2026**, segundo o dono)
- [x] 8. Diário: data, nome e foto da publicação, e arquivos só do Storage do site (**publicado**: regras até 27/12/2026 e funções em 01/01/2027, segundo o dono; é o último da varredura)
- [x] 9. Lista "perto de você" do Help pelo servidor (PR #367, **publicado em 23/12/2026**)

Os detalhes de cada um não ficam aqui antes de corrigidos: este repositório é público.

## Por desenho (explicado, não é brecha)
- Vitrines, perfis públicos, Diário, estrelas, comentários, republicações e `planos` podem ser lidos por qualquer conta
  logada: aparecem na tela de propósito. O que está escondido vira um esqueleto vazio (`guardados/`).
- Os links com token do Storage abrem para quem tiver o link. Para revogar, é preciso apagar o arquivo ou o token no
  console.
- `veiculos_venda` só tem o código da placa e só o servidor grava (função `roubos`, ação `vendas`).
- `queixas` (Reclamações) são públicas, como no Reclame Aqui.
- O Help não tem limite de quantas pessoas pode avisar: emergência não se bloqueia.

## Histórico (feito)
- **12–13/11/2026:** Flash privado ("Amigos próximos"/"Ocultar de"), votos só do autor, escondido de verdade
  (`guardados`), agendadas fora do Diário, destinatário da corrida e região aproximada, limites do suporte e mensagens
  apagadas.
- **23–25/11/2026 (4 auditorias):** Storage fechado, papel da equipe explícito, partes 1 a 24 revisadas e comentário
  oculto de verdade.
- **25/11 a 10/12/2026:** corridas, roubos, desaparecidos, planos, moderação, contadores, avaliações, suporte, presentes,
  Help, verificação, perfil e negócios pelo servidor.
- **13/12/2026:** Social "Seguidores/Amigos" de verdade, pedido do chat montado no servidor (`pedidos_chat`), agendadas e
  escondidos na hora certa (`horaCerta`), cartões do chat conferidos (`cartaoOk`), guardado da conta que não devolve o que
  a equipe escondeu e um presente que vira só um pedido.
- **13/12/2026 (depois):** votos das enquetes dos comentários só de quem votou, do autor e da moderação (contagem em
  `comentario_contas`, somada pelo servidor) e conteúdo real dos arquivos do Storage conferido depois do envio (arquivo
  que não é do tipo que disse ser é apagado e fica no registro do painel).
