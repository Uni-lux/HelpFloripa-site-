# Como eram o Início e as vitrines até 25/12/2026

Guardado a pedido do dono, para poder voltar se ele quiser. A versão nova entrou no PR #391; a antiga é o commit `abb793da`.
Esta pasta começa com `_`: não vai para o site.

- `fotos/` — celular (360 px) no tema escuro, as 7 páginas; tema claro e computador, só Início e Freelances.
- `paginas/` — o HTML antigo das 7 páginas (index, servicos, delivery, shopping, imoveis, saude, automotivo).
- `estilos-e-codigo/` — o CSS e o JS da época, só para consulta.
- `voltar.py` — põe o desenho antigo de volta na página pedida, com o código de hoje:
  `python3 _guardado/inicio-vitrines-antes-25-12-2026/voltar.py index` (ou `servicos delivery ...`).

## O que muda entre as duas
| | Antiga | Nova |
|---|---|---|
| Início, topo | foto da ponte com "Você está em" por cima, título grande, botões Anunciar/Mensagens, busca com tipo e "Populares" | foto + título, lugar pequeno na linha da saudação, busca |
| Início, classes | cartões com foto | **iguais** (ele pediu para manter) |
| Vitrines, topo | painel colorido com título, texto, busca e as 6 classes em 2 linhas | busca no topo e classes em abas |
| Vitrines, categorias | pílulas | ícones redondos |
| Vitrines, "Como funciona" | cartões grandes | uma linha que abre |
| Barra de baixo | não tinha | Início · Diário · Anunciar · Mensagens · Perfil |

## Ao voltar
- Conferido em 25/12/2026 numa cópia: Início, Freelances, Saúde e Shopping abriram sem erro. Não volta sozinho: o bloco "Profissionais da
  comunidade" com o botão "Criar meu perfil" (era a `vt-cabeca`, em `montarSecao` do `vitrine.js`; está em `estilos-e-codigo/`).
- **Não reverter o PR #391 inteiro:** ele trouxe também a abertura rápida das páginas (`conta-na-hora.js`), a ponte na abertura do app e
  correções ("Perto de você" chegava a 2.600 km). A nota 4,8 de exemplo era inventada e o `voltar.py` tira.
- Ele pode querer só uma parte (ex.: o topo antigo das vitrines). Mostrar as fotos e perguntar qual. O `t-area2.mjs` confere o desenho novo.
