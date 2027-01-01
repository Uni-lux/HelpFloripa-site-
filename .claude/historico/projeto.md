# Histórico: Regras fixas e visão do projeto (texto original completo)
<!-- Não ler inteiro: python3 .claude/skills/economia/economia.py buscar "palavra" --area projeto -->

# Help Floripa — notas para o Claude (lidas automaticamente em cada sessão)

Site estático (HTML/JS puro, sem build) publicado em helpfloripa.com.br pelo GitHub Pages
(Jekyll: pastas com `_` ou `.` não são publicadas). Firebase Auth/Firestore 10.12.2 carregado do gstatic.
## Regras fixas do dono do projeto
- Falar em **português**. Visual profissional e caprichado.
- Trabalhar na branch indicada pela sessão, commit + push e **um PR por etapa**. **O Claude faz o merge do próprio PR** (pedido dele em 23 e 25/12/2026,
  vale para todos os chats): só depois de os testes e a conferência do GitHub passarem (PR só de notas não roda teste nenhum: mesclar direto), sem perguntar. Continuam só com ELE: publicar regras, publicar
  funções, abrir o site ao público e PRs que outros chats abriram.
- **Sempre terminar a resposta com o link do PR** (abrir o PR assim que o trabalho estiver pronto e mandar o link no final).
- **NUNCA** publicar, compartilhar ou commitar chave de conta de serviço do Firebase.
- Não mudar o bloqueio/liberação do site sem ele pedir.
- `.js` importados com `?v=N`: ao mudar um arquivo, aumentar o `?v=` em todos que o importam
  (cascata). Use `python3 _testes/versoes.py` antes do commit. `firebase.js` é carregado sem `?v` (sempre foi).
- **Regras do Firestore: ele publica À MÃO e UMA VEZ, na Etapa 5.** Até lá, acumular em
  `firestore.rules` e avisar quando uma etapa depender delas. Entrega: dividir o arquivo em partes de
  ~12.800 bytes, cortando em fim de linha, cada parte terminando com `// ===== FIM DA PARTE X DE N =====`;
  conferir que as partes juntas dão exatamente o arquivo e rodar os testes de regras no arquivo remontado.
  **Limite de 256 KB do console** (25/11/2026: com 298 KB deu "Erro ao salvar regras - Ocorreu um erro desconhecido"):
  as partes saem da versão COMPACTA (sem comentários/linhas vazias/recuo): `python3 _testes/compactar-regras.py` →
  `python3 _testes/dividir-regras.py saida/firestore-compacto.rules ../_regras` (rodar de dentro de `_testes`) →
  `node testes-regras.mjs saida/remontado-com-marcas.rules`. O `firestore.rules` com comentários continua sendo a fonte.
  Copiar também para `_regras/firestore-publicar.rules` (`compactar-regras.py ../firestore.rules ../_regras/firestore-publicar.rules`):
  é o que o `firebase.json` publica pelo Cloud Shell (`deploy --only firestore:rules`, que mostra o erro de verdade).
  **Limite de 256.000 bytes COMPILADOS** (25/11/2026: 353.213; o console só diz "erro desconhecido"): agora a versão para
  publicar sai de `_testes/preparar-publicacao.sh` (compactar → `minificar-regras.py` nomes curtos → `encurtar-regras.py`
  atalhos N/R/U/T/D + let, protegendo stories e negocios do limite de 1.000 expressões → partes + `_regras/firestore-publicar.rules`).
  Medir sem mexer no ar: `_regras/medir-regras.py` (Cloud Shell, arquivos em `_regras/medir/`); se o deploy der 409,
  `_regras/ligar-regras.py`. Medido: nomes curtos ~1 byte compilado por letra, expressão ~2 por letra, chamada de função ~36.
  **Nada guardado desde 25/11/2026:** corridas/entregas, roubos/veículos e desaparecidos voltaram pelo servidor (funções
  `corrida` e `roubos`, regras só de leitura); `_regras/proxima-atualizacao.rules` está vazio e `EM_BREVE` todo false.
  Para caber no limite, função nova com validação grande vai para uma Cloud Function "por ação" (`funcoes.js` `chamarFuncao`).
- Testar de verdade antes de cada push: emulador (firestore 8085, auth 9099, projeto demo-hf) + Playwright.
  Tudo pronto em `_testes/` (leia `_testes/README.md`). `clearFirestore()` no demo-hf apaga os dados do navegador:
  os testes de regras usam o projeto `demo-regras`.
- **Padrão de qualidade e segurança (pedido dele em 18/12/2026, depois de 4 revisões seguidas dos e-mails da conta):**
  vale para TODO código novo ou mudado, sobretudo o que mexe com conta, senha, dinheiro, dados pessoais, limites ou
  serviços de fora.
  1. **Antes de escrever:** listar os jeitos de abusar e de quebrar: robô repetindo, falsificar cabeçalho/IP/nome,
     descobrir se uma conta existe (pela mensagem OU pelo tempo de resposta), gastar a cota de outra pessoa ou do site,
     link/código reaberto ou vencido, duas abas ou dois aparelhos ao mesmo tempo, sem internet no meio, serviço de fora
     recusando (429/5xx), texto ou arquivo com conteúdo estranho, app/versão antiga em cache. Só depois programar.
  2. **Testar os erros tanto quanto os acertos:** cada caso da lista vira verificação no teste (serviço falso que
     recusa, link usado de novo, limite estourado, conta sem permissão), não só o caminho feliz.
  3. **Revisão completa ANTES de entregar, sem esperar ele pedir:** reler o que mudou E o código que conversa com ele
     (página que chama a função, tela que mostra o erro, código antigo do mesmo fluxo), procurando bug e brecha.
     Corrigir o que achar e dizer no fim o que ficou de fora de propósito e por quê.
  4. Erro de propósito do servidor é marcado (`details.hf`) e mostrado com o texto certo; erro inesperado nunca
     trava a pessoa (cai na reserva ou num aviso claro).
- Excel precisa abrir no **Microsoft Excel**: validar com o Open XML SDK (`_testes/checar-todos.py`).
## História e visão do projeto (documento do dono, 22/10/2026 — base de contexto)
- Help Floripa é uma **iniciativa empresarial** (não "só um site"): plataforma que conecta quem precisa (clientes) e quem
  oferece (autônomos e pequenos negócios), com identidade própria, categorias, cadastros, perfis, comunicação e monetização.
  Há um amigo como possível cofundador (divisão de responsabilidades/participação ainda em definição). Começar como MEI e
  evoluir para LTDA. CNPJ do rodapé 61.935.934/0001-00 é informação dada por ele (situação cadastral a verificar).
- Frase da marca: **"Tudo que você precisa em um só lugar."** Frentes: serviços, lanches/delivery, shopping/produtos,
  aluguéis/imóveis e cadastro de clientes/profissionais/negócios (hoje o site também tem Saúde e Comunidade).
- Modelo: marketplace/intermediadora; prestadores são **autônomos, sem vínculo empregatício**. Receitas *consideradas*
  (não tratar como já implantadas): **comissão de 10–15%** sobre o valor acordado, **planos Premium**, publicidade/patrocínio.
  Comissão exige regras claras (quando é devida, confirmação, pagamento, cancelamento, reembolso).
- **Identidade visual — NÃO mudar sem autorização dele:** escura e tecnológica; fundo #000000, painéis #111111, ciano
  #00ADEE, ciano de hover #0087C2, textos brancos/neutros. Não trocar cores, conceito ou reconstruir a interface em outro estilo.
  Funcionar bem no computador e no celular (sem cortes, sobreposição, texto ilegível ou botão difícil de tocar).
- Princípios: não inventar preço (valor analisado/acordado; cliente pode informar orçamento máximo); números como avaliações e
  pedidos só com dados reais; tela de pagamento ≠ integração financeira (confirmar backend/provedor antes de dizer que funciona);
  segurança nunca "concluída" só por pôr um cabeçalho ou regra; confirmar no código antes de afirmar que algo funciona.
- Navegação desejada: marca centralizada, menu à esquerda, notificação e perfil acessíveis (também no computador); menu
  lateral com o nome "Help Floripa" sem subtítulo; opções Cliente, Profissionais, Ajuda, Seja sócio-parceiro. **Não
  reintroduzir o "painel de parcerias" que ele descartou** nem outras funções removidas. Login só por e-mail e senha (sem
  Google/Facebook na interface). Serviços: categorias Limpeza e Cuidados, Obras e Reformas, Saúde e Beleza, Transporte e
  Logística, Pet, Tosa, Assistência, Tecnologias e **"Outros" sempre por último**. Início: título "Bem-vindo à Help Floripa",
  Ponte Hercílio Luz à noite, carrossel com 3 imagens, cartões das categorias.
- Área de atuação no documento: **"somente Florianópolis por enquanto"**; São José só com **cobrança adicional** (regras
  comerciais a definir). Prioridade: validar o mercado inicial antes de expandir.
- Rede de profissionais: 27 → 29 colaboradores é referência histórica, NÃO contagem atual. Captação de **R$ 50.000** foi
  estimativa de planejamento (não recebida); Finep como possível apoio, se atender aos critérios.
- **Princípios (seção 20 do documento):** 1) preservar a identidade visual; 2) melhorar sem destruir (ver estrutura, links e
  integrações antes); 3) mobile primeiro, sem esquecer o computador; 4) protótipo ≠ funcionalidade pronta; 5) nada inventado
  (avaliações, pedidos, profissionais, pagamentos, resultados, funções); 6) intermediação, sem vínculo empregatício;
  7) Florianópolis como prioridade inicial; 8) mudanças direcionadas, código completo quando ele pedir; 9) segurança desde o
  início; 10) pensar como negócio (cada função com finalidade clara).
- **Como trabalhar com ele (seção 22):** parceiro técnico e estratégico; analisar o código antes de propor; correção pontual não
  reescreve tudo; arquivo completo quando pedido; explicar a causa e dar solução prática; decisão não definida = perguntar, não
  inventar; separar o que está pronto, o que é possível, o que depende de serviço externo e o que precisa de validação jurídica
  ou financeira. Construir por etapas, com visão de longo prazo.
- **Diferenças entre o documento e o site atual: decididas por ele em 22/10/2026 — eram dados antigos, vale o site
  como está.** Não perguntar de novo nem mudar por causa do documento: atuação em todo o Brasil, textos atuais sobre
  comissão, tema escuro atual (#070b0e/#0f161b/#0093cc + claro e Automático), título atual do início, os 7 grupos de
  `GRUPOS_SERV`, menu atual e a página Sócios e parcerias. Documento completo (seções 1–23) recebido em 22/10/2026;
  versão juntada com a história técnica: documento "Help Floripa — História, evolução e diagnóstico"
  (https://claude.ai/artifact/QygAianAGKf94wMR7T99oW).
