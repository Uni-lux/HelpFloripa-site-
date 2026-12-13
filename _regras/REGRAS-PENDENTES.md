# Regras do Firestore: o que ainda falta (atualizado em 13/12/2026)

**Situação:** tudo o que saiu das revisões de 12–13/11, 23–25/11 e 09–13/12 está corrigido e **publicado**. A última
publicação foi em 13/12/2026: 9 partes, 103.681 bytes de texto e 1243 testes.

Hoje a maior parte da validação pesada fica nas Cloud Functions, e as regras dessas coleções ficaram só de leitura. As
funções são `perfil`, `negocios`, `pedidos`, `planos`, `moderacao`, `avaliacoes`, `suporte`, `presentes`, `help`,
`verificacao`, `corrida`, `roubos` e `horaCerta`. Assim o arquivo cabe com folga no limite de 256.000 bytes compilados.

## Ainda aberto
- [ ] **Votos das enquetes dentro dos comentários** (`comentario_votos`): qualquer conta logada lê em quem cada pessoa
      votou. O risco é baixo, porque é uma enquete curta no comentário. Para fechar, a leitura passa a ser só de quem
      votou e do autor do comentário, e a contagem vai para o servidor (como nas enquetes do Diário).
- [ ] **Conferir o conteúdo real dos arquivos do Storage** (se o arquivo é mesmo uma imagem): precisaria de uma Cloud
      Function no upload. Hoje a conferência é pelo tipo e pelo tamanho.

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
