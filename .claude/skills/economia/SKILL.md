---
name: economia
description: "Trabalhar gastando poucos tokens sem perder qualidade: achar só o necessário, agentes por área, testar, corrigir bugs da área mexida e conferir se nada quebrou. Use no começo de qualquer tarefa de código, ao pedir varredura, revisão ou economia de tokens, e para montar esta organização num projeto novo."
---
# Economia

Gastar menos é ler menos, não conferir menos. Ferramenta: `python3 <pasta desta skill>/economia.py` (abaixo, só `economia.py`).

## Três camadas
| Camada | Onde | Quando se lê |
|---|---|---|
| Notas principais | `CLAUDE.md` (até 20 KB) | sempre, sozinho |
| Cartão da área | `.claude/areas/<área>.md` (até 6 KB) | ao mexer na área |
| Histórico | `.claude/historico/<área>.md` | nunca inteiro: `economia.py buscar "palavra" --area X` |

Projeto sem isso: seção "Projeto novo", no fim.

## Passo a passo de um pedido
1. **Entender.** Qual área? Na dúvida, `economia.py onde arquivo`. Leia o cartão, principalmente o que o dono já decidiu.
2. **Achar.** Busque o nome exato (Grep) e leia só o trecho em volta. Arquivo com mais de 400 linhas não se lê inteiro. Não releia o que já
   está na conversa. Peça ao mesmo tempo as leituras que não dependem uma da outra.
3. **Planejar curto.** Diga em uma ou duas frases o que vai fazer. Pergunte só o que muda o resultado e ninguém além da pessoa pode decidir.
4. **Fazer.** Mude o mínimo que resolve a causa. Nada de reescrever arquivo para trocar um trecho.
5. **Corrigir o que achar na área** (abaixo).
6. **Testar e varrer** (abaixo).
7. **Anotar** em poucas linhas: detalhe no histórico; cartão só se mudou situação, decisão ou armadilha.
8. **Responder:** resultado primeiro, o que foi conferido, o que falta e quem faz.

## Bugs da área mexida: corrigir sem esperar pedido
- Ao mexer num arquivo, olhe também quem o chama e quem ele chama. Bug que você consegue **provar** ali: corrija junto e conte no fim.
- Corrija a causa. Antes do conserto, veja a falha acontecer (teste ou reprodução); depois, veja passar.
- **Não** corrija sozinho, só avise: o que muda visual, regra de negócio, preço, segurança publicada ou dados guardados; o que fica em outra
  área e é grande; o que é suspeita sem prova.
- Nunca pule, apague ou afrouxe um teste para ele passar.

## Testar na medida
| Mudou | Rodar |
|---|---|
| Só texto ou notas | `economia.py varrer` |
| Um arquivo | varrer + os testes da área que tocam nele |
| Dinheiro, senha, permissão, dados pessoais | varrer + todos da área + casos de erro e de abuso |
| Algo usado em várias áreas | varrer + os testes principais de cada área (`economia.py onde`) |
| Antes de lançar | varrer `--tudo` + a bateria completa, uma vez |

Comece pelo teste mais rápido. Guarde a saída num arquivo e leia só as falhas. Falhou? Confira se já falhava antes da mudança. Não rode de
novo o que passou e não mudou.

## Varredura
`economia.py varrer` confere o que mudou; `--tudo`, o projeto inteiro: sintaxe (JS, JSON, Python, shell), arquivo citado que não existe, arquivo
apagado ainda em uso, sobra de conflito do git, chave secreta exposta, e se notas, áreas e agentes batem com o projeto. Ela **não** acha erro de
lógica nem de visual: isso é teste e releitura. Código de terceiros: `.claude/varredura-ignorar.txt`.

Varredura de bugs pedida pela pessoa: uma área por vez, do que mais machuca para o que menos (perder dados, dinheiro, segurança, travar,
visual). Leia o caminho do usuário de ponta a ponta, prove cada bug, corrija, teste e siga. Pare quando uma rodada não achar nada sério.

## Agentes por área
Cada área pode ter um agente em `.claude/agents/<área>.md`, que lê o cartão e devolve só a conclusão. O `conferente` revisa sem alterar nada.
Um agente começa do zero, então **custa**: vale quando ele lê muito para devolver pouco.

- **Use:** pedido em 2 ou mais áreas independentes, procura longa, revisão de um trabalho grande antes de entregar.
- **Não use:** pergunta simples, mudança pequena, algo que já está na conversa.
- Mande o pedido completo (o que, onde, o que não mexer, o que devolver). Dois agentes nunca editam os mesmos arquivos nem usam o mesmo banco
  de teste ao mesmo tempo. Confira o que voltou (`git diff`) antes de dizer que está pronto. Commit e publicação ficam na conversa principal.

"Onde estamos?" se responde com as notas e o cartão, sem agente e sem abrir código.

## O que mais gasta
- Notas enormes lidas em toda conversa. Meça com `economia.py medir`.
- Conversa longa com vários assuntos: sugira um chat novo quando o assunto mudar.
- Imprimir arquivo, log ou JSON inteiro; esperar olhando de minuto em minuto; capturas de tela repetidas.
- Repetir na resposta o que a pessoa já sabe, ou explicar caminho que não foi seguido.

## Projeto novo
1. `economia.py iniciar` cria os modelos sem escrever por cima de nada.
2. Preencha o `CLAUDE.md` com o que vale sempre: o que é, regras da pessoa, comandos, áreas, onde estamos.
3. Faça um cartão e um agente por área de verdade do projeto (de 3 a 12) e troque os exemplos. As linhas `Arquivos:` e `Testes:` do cartão são
   lidas pela ferramenta.
4. Já existe um `CLAUDE.md` grande: copie tudo para o histórico **sem perder linha** (compare as linhas antes e depois) e só então encolha.
5. Termine com `economia.py medir` e `economia.py varrer --tudo`.

Sem terminal (chat comum)? Vale o mesmo jeito de trabalhar: ler só o trecho, responder curto, um assunto por chat, e pedir que a pessoa guarde
um resumo de "onde estamos" para colar no próximo.
