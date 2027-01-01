# Área: Corretor de português (regras, dicionário e modelo no aparelho)

Arquivos: corretor.js corretor-tela.js corretor/* scripts/corretor/*
Testes: t-corretor t-corretor-tela

## Onde estamos (01/01/2027)
- No ar no Diário, no chat e nas Notas: dicionário compacto, regras e regressão logística, tudo no aparelho.
- Medidas: t-corretor 191/191, prova NILC perto de 89, zero falso alarme nas páginas do site.

## Decidido pelo dono (não desfazer)
- Rede neural testada e NÃO adotada. Revisão por IA no servidor é ideia guardada.
- Tatoeba, UD e Machado são as fontes de treino aceitas pela licença.

## Armadilhas
- Regra nova: medir com `corretor-banco.mjs`, `corretor-prova.mjs`, `corretor-paginas.mjs` e `corretor-falsos.mjs`. Na prova NILC, não ajustar caso a caso.
- Regra com texto fixo e lookahead positivo não funciona: usar função. Depois de gerar o dicionário, rodar `scripts/corretor/compactar.py`.
