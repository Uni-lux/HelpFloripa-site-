# Área: Painel da equipe, suporte, moderação, verificação, relatórios e documentos

Arquivos: admin*.* suporte*.* anexos-suporte.js equipe-canais.js denuncias.js verificacao.js comunicados.js avisos-equipe.js guardar.js resumo-base.js relatorio-pdf.js pdf.js planilha.js graficos.js functions/moderacao.js functions/suporte.js functions/verificacao.js functions/resumo-painel.js functions/documentos.js functions/sobras.js scripts/limpeza/*
Testes: t-painel-rapido t-painel-primeira t-painel-guardado t-painel-app t-painel2 t-moderacao-servidor t-suporte-servidor t-verif-servidor t-documentos t-membros t-guia t-relatorio-chat t-sobras-conta

## Onde estamos (01/01/2027)
- Refeito em 28/12/2026 no estilo do app: 18 seções, Membros, Guia, chat da equipe por canais, documentos autenticados em PDF e Excel.
- Papéis: dono, moderação, suporte e comercial. Sem o campo `papel`, a pessoa não é dona.

## Decidido pelo dono (não desfazer)
- Só donos: planos e receita, registro, apagar conta, selo direto.
- Não voltar: textos embaixo dos títulos, caixas de números, etiquetas em pílula.
- Prazos e textos do Guia foram escritos pelo Claude: o dono pode mudar.

## Armadilhas
- 1ª visita por partes: seção que usa dado de `D` só desenha depois de `C.espera.listas`; número da Visão geral sai por `numero()` (nunca "0" ou "Tudo em dia" antes de chegar). Arquivo novo importado pelo painel: pôr no `modulepreload` do admin.html.
- Testes que gravam pela função precisam do emulador com `FUNCOES=1`.
- Dado novo em `carregar()` (admin.js): entra na leva única, no objeto `N` e em `retrato()` (senão a cópia na tela não troca).
- Coleção nova no painel: `crescente()`, nunca `limit()` sem ordem. Lista comprida: `paginar`.
- Número novo nos gráficos: somar em `montarResumo`, não ler a coleção no aparelho.
- Todo arquivo sai por `baixarDocumento`. Excel: validar com `_testes/checar-todos.py`.
- Mudou uma página do painel: mudar o texto no `GUIA` (admin-guia.js).
- Esconder item = `guardarItem` e função `moderacao`, nunca só um campo.
