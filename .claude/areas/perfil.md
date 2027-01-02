# Área: Perfil, Meu diário (Social), duo, editar perfil e Configurações da conta

Arquivos: endereco.js usuarios-app.js usuarios.html social.html salao*.* duo-cartao.js social-vis.js links-perfil.js capa-perfil.js editar-perfil.js configuracoes.js configuracoes.html dados-aparelho.js meus-dados.js protecao.js local-conta.js insights.js functions/perfil.js
Testes: t-perfil-nativo t-outro-perfil t-perfil-servidor t-foto-perfil t-social-nativo t-duo-album t-conta-mensagens t-um-toque t-diario-suporte-rapido t-paginas-rapidas

## Onde estamos (01/01/2027)
- O seu perfil, o dos outros, o Meu diário e as Configurações da conta estão prontos, desenhados também pelo app.
- Meu diário: fotos, destaques, conexões, curtidas e álbum do duo. Nome interno continua social/salão.

## Decidido pelo dono (não desfazer)
- Listas de configuração: linha curta com o valor à direita; explicação só ao abrir.
- Cabeçalho: redes | negócios na mesma linha; editar · Meu diário · ⋯ em ícones.
- Rosinha do duo: bolinha branca com a flor vermelha, aprovada, não mudar.
- Não voltar: gótico, radar, coração ou sistema solar no Social; botões grandes; "Segue você"; cartão com fotos do Meu diário no perfil.

## Armadilhas
- Perfil público só pelo servidor: `salvarPerfil` (função `perfil`).
- De `usuarios-app.js` para Configurações ou Meu diário: `irPagina`, nunca `location.href`.
- Quem é de fora não pode buscar vínculos por `participantes`: usar `vinculosVisiveis`/`duoVisivel`.
- O outro perfil é `.folha.aberta.eh-pagina`: para saber se há janela, usar `.folha.aberta:not(.eh-pagina)`.
- `t-social2`, `t-perfil` e `t-perfil-organizado` têm itens velhos que já falhavam.
