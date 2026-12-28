// =====================================================
// Painel — Guia da equipe (28/12/2026). UM texto só, usado em dois lugares: o "?" da barra de cima (explica a página aberta)
// e a página "Guia da equipe" (tudo, com busca). Página nova no painel = pôr aqui também (o teste t-guia confere).
// Mudou um botão ou uma regra do painel? Mude o texto aqui. Trechos só de uma função levam { so: "dono" | "moderar" }.
// =====================================================
import { C, h, pode, PAPEIS } from "./admin-base.js?v=71";
import { COMO_USAR } from "./equipe-canais.js?v=3";

const D = "dono", M = "moderar";
// para: para que serve · quem: quem usa · passos: como fazer · partes: o que é cada coisa · cuidado: o que não fazer
export const GUIA = {
  visao: { nome: "Visão geral", para: "Mostra o que está esperando a equipe e como o Help Floripa está hoje. É a primeira página do dia.", quem: "Toda a equipe.",
    passos: ["Comece por \"Esperando a equipe\": cada linha é um trabalho parado. Toque nela para ir direto para lá.", "Depois veja a sua fila: o que está com o seu nome.", "Se aparecer \"Tudo em dia\", não há nada esperando."],
    partes: [["Os números", "Usuários, novos, ativos, negócios e publicações. A porcentagem compara com o período anterior do mesmo tamanho."], ["Ativos", "Quem abriu o Help Floripa no período. Quem escolheu não mostrar que está online não entra na conta."], ["Atualizar (seta na barra de cima)", "O painel não relê tudo sozinho. Toque para ver os dados de agora."]] },
  equipe: { nome: "Equipe e chat", para: "A conversa interna da equipe: individual, no grupo Geral e nos canais de cada setor. Usuários nunca veem.", quem: "Toda a equipe. No canal Avisos só os donos escrevem.",
    passos: COMO_USAR,
    partes: [["Individual", "Conversa só entre você e outra pessoa da equipe."], ["Canais", "Um por setor. Cada canal mostra quantos chamados esperam naquela fila; tocar na faixa do alto abre a fila."], ["Sua situação", "Disponível, Em pausa ou Fora do turno. Toda a equipe vê; quem está fora não recebe chamado passado por outra pessoa."], ["Encerrar meu turno", "Pode devolver os seus chamados para a fila e deixa um resumo no Geral para quem chega."]],
    cuidado: ["Não cole senha, código nem documento de ninguém no chat.", "Decisão sobre uma pessoa vai no chamado ou na ficha dela, não só no chat: assim todo mundo encontra depois."] },
  estatisticas: { nome: "Estatísticas", para: "Gráficos de quem usa o Help Floripa: crescimento, cidades, idade, negócios, notas e publicações.", quem: "Toda a equipe pode ver.",
    passos: ["Escolha o período (7, 30, 90 dias, 12 meses ou as datas que quiser).", "Filtre por estado, cidade e bairro para olhar uma região só.", "O horário ao lado do título diz de quando são os números. Atualizar conta de novo (donos e moderação, no máximo de 10 em 10 minutos).", "Toque em um gráfico para ver o valor de cada ponto."],
    partes: [["Baixar", "PDF pronto para mostrar ou Excel para fazer contas. Sai com o seu nome e um código."]], cuidado: ["Os dados vêm do que as pessoas preencheram. Quem não informou aparece como \"não informado\"."] },
  relatorios: { nome: "Relatórios", para: "O resumo do período pronto para mostrar ou guardar.", quem: "Toda a equipe pode ver.",
    passos: ["Escolha o período.", "Leia o Comparativo: Agora, Antes e a variação. Verde é melhora, vermelho é piora.", "No Dia a dia, toque em um dia para abrir tudo dele.", "Em Baixar: PDF para mostrar a alguém, Excel para fazer contas."],
    partes: [["Antes", "O período anterior do mesmo tamanho. Ex.: 7 dias comparam com os 7 dias de antes."], ["Outras planilhas", "Listas separadas: negócios, reclamações e denúncias."], ["Conferir documento", "Todo arquivo baixado tem um código (HF-XXXX-XXXX). Digite o código para ver quem baixou, quando e o quê; escolhendo o arquivo, mostra se é o original ou se foi alterado."]], cuidado: ["As planilhas têm dados pessoais. Não mande para fora da equipe."] },
  usuarios: { nome: "Usuários", para: "Achar qualquer pessoa e abrir a ficha dela.", quem: "Toda a equipe vê a lista. E-mail, telefone e punições são só da moderação e dos donos.",
    passos: ["Busque por nome, @, e-mail, telefone ou ID. A lupa da barra de cima faz a mesma busca de qualquer página.", "Ou use o filtro: novos, sumidos, com negócio, com plano, verificados, suspensos.", "Toque na pessoa para abrir a ficha.", "As setas embaixo passam as páginas (25 por vez)."],
    partes: [["Ficha › Resumo", "O que pede atenção, o plano, os números principais e as notas da equipe."], ["Ficha › Conta", "Identidade, contato, acesso e contas parecidas. Tocar em um dado copia."], ["Ficha › Negócios", "Perfis no ar, pausados ou escondidos e as reclamações que recebeu."], ["Ficha › Histórico", "Punições, denúncias, avisos e chamados, do mais novo para o mais antigo."], ["Abrir conversa de suporte", "Fala com a pessoa como \"Suporte Help Floripa\"."], ["Enviar aviso", "Uma mensagem oficial. Ela aparece nas notificações da pessoa."], ["Suspender", "A pessoa fica sem publicar e sem conversar até a data. Volta sozinha.", M], ["Banir", "Sem data para voltar. Use só em caso grave.", M], ["Punir má-fé (anunciar)", "Para quem engana ao anunciar. O painel sugere o nível pelo histórico.", M], ["Apagar conta", "Apaga tudo e não tem volta.", D], ["Contas apagadas", "Acha sobras de contas que já saíram e solta o @ preso.", D]],
    cuidado: ["Antes de punir, leia o Histórico inteiro.", "Contas parecidas não são prova: pode ser família ou sócio.", "Anote na ficha o que foi combinado com a pessoa."] },
  verificacoes: { nome: "Verificações", para: "Decidir quem recebe o selo de verificado.", quem: "Moderação e donos.",
    passos: ["Abra o pedido mais antigo em Esperando.", "Compare a selfie com a foto do documento: é a mesma pessoa?", "Confira o nome do documento com o nome do perfil e a idade (18 anos ou mais).", "Veja os alertas: denúncias, punições e o mesmo nome em outra conta.", "Aprove, ou não aprove escolhendo o motivo. A pessoa é avisada."],
    partes: [["Depois da decisão", "As fotos do documento e da selfie são apagadas na hora."], ["Não aprovado", "A pessoa só pode pedir de novo 30 dias depois."], ["Anunciantes sem verificação", "Quem anuncia e ainda não verificou a conta."]], cuidado: ["Nunca salve, fotografe ou mande para alguém a foto de um documento.", "Ninguém decide o próprio pedido.", "Na dúvida, não aprove e explique o que faltou."] },
  suporte: { nome: "Suporte", para: "Responder os chamados que as pessoas abrem.", quem: "Toda a equipe. Cada chamado cai na fila do setor certo.",
    passos: ["Toque em \"Pegar o próximo da fila\": o painel escolhe o mais urgente e coloca no seu nome.", "Leia a conversa inteira e, se precisar, abra a ficha da pessoa.", "Responda. As respostas prontas ajudam; troque o que for preciso.", "Resolveu? \"Responder e encerrar\". Falta algo? Só \"Responder\".", "Não é do seu setor: Transferir. Precisa de decisão: Escalar para a moderação ou para um dono."],
    partes: [["Prazo da 1ª resposta", "Help (pessoa em perigo) 10 minutos · Urgente 2 horas (golpe) · Alta 8 horas (pagamento, contestação, planos Pro e Premium) · Normal 24 horas."], ["Notas internas", "Só a equipe lê. Escreva o que já foi feito, para o próximo não recomeçar."], ["Nota da pessoa", "De 1 a 5, dada depois que o chamado é encerrado. Aparece em Membros."], ["Reportar à moderação", "Quando a pessoa ofende, ameaça ou tenta golpe no chamado."]],
    cuidado: ["Nunca peça senha, código do celular ou foto do cartão.", "Não prometa prazo, valor ou devolução que você não pode decidir.", "Pessoa irritada: responda com calma, uma coisa de cada vez."] },
  denuncias: { nome: "Denúncias", para: "Decidir o que fazer com o que as pessoas denunciaram.", quem: "Toda a equipe vê; moderação e donos decidem.",
    passos: ["Assuma a denúncia, para ninguém fazer o mesmo.", "Abra \"Ver conteúdo\": mostra o que foi denunciado e o que veio antes e depois.", "Abra a ficha: é a primeira vez ou já aconteceu?", "\"Resolver com ação\" para avisar, esconder, suspender ou banir. \"Descartar\" se não houve problema."],
    partes: [["Reportes do suporte", "Pessoas que se comportaram mal em um chamado, ou reclamações do atendimento."], ["Qual ação escolher", "Leve e primeira vez: aviso. Conteúdo contra as Diretrizes: esconder. Repetiu: suspender. Golpe, ameaça ou menor em risco: banir e avisar um dono."]],
    cuidado: ["Ninguém decide denúncia sobre si mesmo; a que é sobre um dono, só outro dono.", "Quem denunciou não é revelado para quem foi denunciado.", "Risco de vida ou criança em perigo: avise um dono na hora e oriente a ligar 190."] },
  publicacoes: { nome: "Publicações", para: "Ver e cuidar do que é publicado no Diário.", quem: "Todos podem ver. Esconder e remover: moderação e donos.",
    passos: ["Comece por Denunciadas.", "Para achar uma publicação, busque pelo autor, @ ou #hashtag.", "As setas embaixo trazem mais 12 por vez."],
    partes: [["Avisar autor", "Pede para a pessoa corrigir, sem mexer na publicação."], ["Esconder", "Ninguém mais vê, e dá para mostrar de novo.", M], ["Remover", "Apaga de vez. Prefira esconder.", M], ["Manutenção", "Recontar curtidas e outras arrumações. Use só se um número estiver errado.", M]] },
  reclamacoes: { nome: "Reclamações", para: "Acompanhar as reclamações de clientes sobre negócios.", quem: "Toda a equipe acompanha.",
    passos: ["Olhe primeiro as que estão sem resposta há mais de 7 dias.", "Toque em \"Cobrar resposta\": o negócio recebe um aviso e o painel guarda quem cobrou e quando.", "Continua sem resposta? Leve para o canal Negócios."],
    partes: [["Aberta, respondida e resolvida", "O negócio responde; o cliente diz se resolveu."]], cuidado: ["A equipe não toma lado nem negocia valor. O combinado é entre o cliente e o negócio.", "Indício de golpe não é reclamação: trate como denúncia."] },
  seguranca: { nome: "Segurança e alertas", para: "Pedidos de Help, roubos, veículos à venda, desaparecidos e pets perdidos.", quem: "Toda a equipe vê; publicar, esconder e avisar é da moderação e dos donos.",
    passos: ["Help em aberto vem antes de tudo.", "Em Cruzamentos o painel já comparou: mesma placa, veículo parecido, pet perdido com animal encontrado. Confira as fotos.", "Desaparecidos: só publique depois de conferir o boletim de ocorrência."],
    partes: [["Avisar a vítima", "Manda uma pista oficial para quem registrou o roubo.", M], ["Esconder o negócio", "Tira o vendedor das vitrines enquanto a equipe confere.", M], ["Boletim conferido: publicar", "Mostra a pessoa desaparecida para quem está perto.", M]],
    cuidado: ["Nunca diga à vítima para ir ao encontro do vendedor: isso é com a polícia.", "Boletim que não confere não se publica. Pode ser alguém procurando quem fugiu de violência.", "Não conte quem registrou uma ocorrência anônima."] },
  sancoes: { nome: "Suspensões e banimentos", para: "Quem está suspenso ou banido, até quando e por quê.", quem: "Toda a equipe vê. Suspender e tirar a punição: moderação e donos.",
    passos: ["Toque na pessoa para ver a ficha e o motivo.", "Contestação chegou pelo suporte? Leia o motivo e o histórico antes de decidir.", "Punição errada: \"Remover sanção\". O conteúdo que foi escondido volta."],
    partes: [["Suspensão", "Tem data para acabar e a conta volta sozinha."], ["Banimento", "Não tem data. Só a equipe tira."]], cuidado: ["Quem puniu não deve ser quem julga a contestação. Peça outra pessoa.", "Punir alguém da equipe: só um dono."] },
  negocios: { nome: "Negócios e anúncios", para: "Os perfis de negócio de todos os tipos e o que está no ar.", quem: "Toda a equipe vê. Esconder: moderação e donos.",
    passos: ["Busque pelo nome do negócio ou do dono, ou filtre pelo tipo.", "\"Nota abaixo de 3\" mostra quem precisa de atenção.", "Abra a ficha do dono para ver reclamações e plano."],
    partes: [["Pausado", "Sem plano, a pessoa mantém um perfil no ar; os outros ficam pausados. Não é punição."], ["Escondido", "A equipe tirou do ar. Só a equipe mostra de novo."]] },
  parcerias: { nome: "Sócios e parcerias", para: "As propostas de quem quer ser parceiro.", quem: "Comercial e donos.",
    passos: ["Abra as Novas e leia a proposta.", "Converse com a pessoa e marque \"em conversa\".", "Em \"Mudar etapa / notas\" escreva o que foi combinado.", "Terminou: Fechar, com o resultado."], partes: [["Etapas", "Nova, Em conversa, Proposta enviada, Fechada ou Recusada."]], cuidado: ["Valor, porcentagem e desconto só um dono aprova."] },
  planos: { nome: "Planos e receita", so: D, para: "Pagamentos, condições especiais, planos ativos e quanto entrou.", quem: "Só os donos.",
    passos: ["Em Esperando, confira o Pix no banco: valor, nome e data.", "Entrou? \"Confirmar pagamento e ativar\". A pessoa é avisada.", "Em Negociações, confira o comprovante, escolha tempo, perfis e valor e aprove ou recuse.", "\"A resolver\" junta pagamento fora de hora, repetido ou devolvido."],
    partes: [["Ativos", "Quem tem plano, até quando, e o ajuste de tempo, perfis e selo."], ["Receita", "O que já entrou e quanto os planos ativos somam."]], cuidado: ["Nunca ative sem ver o dinheiro no banco: comprovante pode ser falso.", "O comprovante de renda é apagado depois da decisão."] },
  comunicados: { nome: "Comunicados", para: "Uma mensagem para todo mundo que usa o Help Floripa.", quem: "Moderação e donos publicam; o resto da equipe só vê.",
    passos: ["Escolha o tipo: Informativo, Novidade ou Alerta.", "Escreva curto: o que mudou e o que a pessoa precisa fazer.", "Veja a prévia, escolha por quanto tempo fica e publique."], partes: [["Alerta", "Só para manutenção ou golpe circulando. Abre uma janela na tela da pessoa."]], cuidado: ["Todos vão ler. Peça para outra pessoa revisar antes.", "Um comunicado por vez: muitos juntos ninguém lê."] },
  membros: { nome: "Membros", para: "Quem é da equipe, como cada um está indo e as reclamações sobre o atendimento.", quem: "Os donos veem tudo. A moderação vê tudo, menos o que é dos donos ou sobre ela mesma. Suporte e comercial veem os próprios números e a função dos outros.",
    passos: ["Toque em uma pessoa para ver a ficha dela.", "Desempenho: últimos 30 dias.", "Em Reclamações, leia a conversa do chamado antes de decidir e ouça a pessoa da equipe."],
    partes: [["Nota do atendimento", "A média das notas que as pessoas deram nos chamados dela."], ["1ª resposta em média", "Quanto tempo as pessoas esperaram pela primeira resposta."], ["Atividade", "As últimas ações no painel.", D]], cuidado: ["Número baixo não é preguiça: veja o turno e o tipo de caso.", "Ninguém decide reclamação sobre si mesmo."] },
  tarefas: { nome: "Tarefas", para: "O que a equipe combinou de fazer, com dono e prazo.", quem: "Toda a equipe.",
    passos: ["\"Nova tarefa\": escreva o que é, quem faz e até quando.", "Começou? Passe para Fazendo. Terminou? Feito.", "Sem responsável? Quem puder, assume."], partes: [["Tarefa ou chamado?", "Chamado é com uma pessoa que usa o Help Floripa. Tarefa é só da equipe."]] },
  registro: { nome: "Registro e histórico", so: D, para: "Tudo o que cada pessoa da equipe fez no painel.", quem: "Só os donos.",
    passos: ["Em \"Por pessoa (dia)\", escolha o dia e toque em alguém para ver a linha do tempo.", "Em \"Todas as ações\", filtre pela pessoa.", "Tocar em uma ação abre o caso."], partes: [["O que fica guardado", "Quem fez, o quê, com quem e quando. Ninguém consegue apagar."]] }
};

export const FUNCOES = {
  dono: { faz: ["Libera planos, confere pagamentos e aprova condições especiais.", "Coloca e tira gente da equipe.", "Decide o que é sobre a própria equipe e os casos mais graves.", "Vê a receita e o registro de ações."], nao: [] },
  moderacao: { faz: ["Decide denúncias, contestações e pedidos de selo.", "Esconde conteúdo, suspende e bane.", "Confere boletins de desaparecidos e alertas de roubo.", "Publica comunicados."], nao: ["Não vê pagamentos, receita nem o registro.", "Não pune alguém da equipe."] },
  suporte: { faz: ["Atende os chamados dentro do prazo.", "Orienta, transfere e escala.", "Manda avisos e cobra respostas de negócios."], nao: ["Não suspende, não bane e não dá selo.", "Não vê e-mail e telefone nas fichas."] },
  comercial: { faz: ["Cuida das propostas de sócios e parceiros.", "Ajuda quem quer anunciar.", "Registra o que foi combinado."], nao: ["Não aprova valor nem libera plano.", "Não decide denúncias."] }
};
const ROTINA = [["Ao entrar", ["Marque Disponível em Equipe e chat.", "Leia o canal Avisos.", "Abra a Visão geral e veja o que está esperando."]], ["Durante o turno", ["Pegue um chamado por vez e termine antes de pegar outro.", "Assuma o caso antes de mexer.", "Vai parar um pouco? Marque Em pausa."]], ["Ao sair", ["Deixe uma nota interna no que ficou pela metade.", "Toque em Encerrar meu turno: devolve os chamados e avisa a equipe."]]];
const CASOS = [
  ["Alguém pediu Help (perigo)", ["Responda em até 10 minutos.", "Pergunte se a pessoa está segura e oriente a ligar 190 (polícia), 192 (SAMU) ou 193 (bombeiros).", "Avise no canal Segurança. O Help Floripa não substitui a emergência."]],
  ["Caí em um golpe", ["Peça o nome do perfil, os prints, o valor e o dia.", "Oriente a pedir a devolução do Pix (MED) no próprio banco o quanto antes e a registrar boletim de ocorrência.", "Passe para Segurança. A moderação confere e suspende a conta do golpista."]],
  ["Não consigo entrar na conta", ["Oriente a usar \"Esqueceu a senha?\" e olhar o spam.", "Perdeu o e-mail: confirme que a pessoa é a dona antes de qualquer mudança.", "Ninguém da equipe vê ou troca senha."]],
  ["Paguei e o plano não ligou", ["Peça o dia, o valor e o nome de quem pagou.", "Passe para Pagamentos e chame um dono com @."]],
  ["Quero contestar uma punição", ["Agradeça o contato e não discuta.", "Passe para Moderação. Quem decide não deve ser quem puniu."]],
  ["Uma pessoa está ofendendo", ["Avise uma vez, com educação.", "Continuou? \"Reportar à moderação\" e encerre o chamado."]],
  ["Alguém pede dados de outra pessoa", ["Não passe nada: nem telefone, nem endereço, nem se a conta existe.", "Pedido da polícia ou da Justiça: avise um dono."]],
  ["Pessoa quer apagar a conta", ["Ela mesma faz em Configurações da conta. Tem 30 dias para desistir.", "Não consegue entrar? Confirme que é a dona e avise um dono."]]
];

const podeVer = (so) => !so || pode(so === D ? "dono" : "moderar");
const sa = (t) => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const lista = (itens, tag = "ul") => { const u = h(tag, "gu-l"); itens.forEach((t) => u.append(h("li", null, t))); return u; };
const parte = (titulo, ...x) => { const s = h("section", "gu-p"); s.append(h("h3", null, titulo), ...x); return s; };
// O texto de uma página do painel.
export function conteudo(k) {
  const g = GUIA[k], d = h("div", "gu"); if (!g) return d;
  d.append(h("p", "gu-para", g.para)); d.append(parte("Quem usa", h("p", null, g.quem)));
  if (g.passos) d.append(parte("Como fazer", lista(g.passos, "ol")));
  const pt = (g.partes || []).filter((x) => podeVer(x[2]));
  if (pt.length) { const l = h("dl", "gu-d"); pt.forEach(([a, b]) => l.append(h("dt", null, a), h("dd", null, b))); d.append(parte("O que é cada coisa", l)); }
  if (g.cuidado) d.append(parte("Cuidado", lista(g.cuidado))); return d;
}
// O "?" da barra de cima: a explicação da página aberta, por cima dela.
export function abrirAjuda(k) {
  const g = GUIA[k]; if (!g) return C.irPara("guia");
  document.querySelector(".ad-gaveta-fundo")?.click();
  const fundo = h("div", "ad-gaveta-fundo"), a = h("aside", "ad-gaveta"); a.setAttribute("role", "dialog"); a.setAttribute("aria-modal", "true"); a.setAttribute("aria-label", "Ajuda: " + g.nome);
  const topo = h("div", "ad-gaveta-topo"), x = h("button", "ad-icone"); x.type = "button"; x.setAttribute("aria-label", "Fechar"); x.innerHTML = '<svg class="i s"><use href="#i-fechar"/></svg>'; topo.append(h("h2", null, g.nome), x);
  const corpo = h("div", "ad-gaveta-corpo"), b = h("button", "ad-bt", "Abrir o guia completo"); b.type = "button"; corpo.append(conteudo(k), b); a.append(topo, corpo); document.body.append(fundo, a);
  const foco = document.activeElement, tecla = (e) => { if (e.key === "Escape") fechar(); }, fechar = () => { fundo.remove(); a.remove(); document.removeEventListener("keydown", tecla); foco?.focus?.({ preventScroll: true }); };
  x.addEventListener("click", fechar); fundo.addEventListener("click", fechar); b.addEventListener("click", () => { fechar(); C.irPara("guia"); }); document.addEventListener("keydown", tecla); x.focus({ preventScroll: true });
}

// ---------- página ----------
export function guia(el) {
  const cab = h("div", "ad-cab"), t = h("div"); t.append(h("h1", null, "Guia da equipe")); const busca = h("input", "gu-busca"); busca.type = "search"; busca.placeholder = "O que você quer saber?"; busca.setAttribute("aria-label", "Buscar no guia"); cab.append(t, busca); el.append(cab);
  const corpo = h("div", "gu-pag"); el.append(corpo);
  const item = (titulo, dentro, aberto) => { const d = h("details", "gu-i"), s = h("summary", null, titulo); d.append(s, dentro); d.open = !!aberto; d.dataset.t = sa(d.textContent); return d; };
  const grupo = (titulo, itens) => { const s = h("section", "gu-g"); s.append(h("h2", null, titulo), ...itens); corpo.append(s); };
  const jun = (...x) => { const d = h("div", "gu"); d.append(...x); return d; };
  grupo("Comece por aqui", [item("O seu dia", jun(...ROTINA.map(([a, l]) => parte(a, lista(l, "ol")))))]);
  const eu = PAPEIS[C.papel] ? C.papel : "suporte";
  grupo("O que cada função faz", [eu, ...Object.keys(FUNCOES).filter((k) => k !== eu)].map((k) => item(PAPEIS[k] + (k === eu ? " (você)" : ""), jun(parte("Faz", lista(FUNCOES[k].faz)), ...(FUNCOES[k].nao.length ? [parte("Não faz", lista(FUNCOES[k].nao))] : [])))));
  grupo("O que fazer quando…", CASOS.map(([a, l]) => item(a, jun(lista(l, "ol")))));
  grupo("Cada página do painel", Object.entries(GUIA).filter(([, g]) => podeVer(g.so)).map(([k, g]) => { const c = conteudo(k), b = h("button", "ad-bt", "Abrir esta página"); b.type = "button"; b.addEventListener("click", () => C.irPara(k)); c.append(b); const i = item(g.nome, c); i.dataset.k = k; return i; }));
  const nada = h("p", "ad-fnota", "Nada encontrado. Pergunte no canal Geral."); nada.hidden = true; corpo.append(nada);
  busca.addEventListener("input", () => {
    const p = sa(busca.value).split(/\s+/).filter((x) => x.length > 1); let n = 0;
    corpo.querySelectorAll(".gu-i").forEach((d) => { const ok = p.every((x) => d.dataset.t.includes(x)); d.hidden = !ok; if (ok) n++; if (!p.length) d.open = false; });
    corpo.querySelectorAll(".gu-g").forEach((g) => { g.hidden = !g.querySelector(".gu-i:not([hidden])"); }); nada.hidden = n > 0; if (p.length && n && n <= 2) corpo.querySelectorAll(".gu-i:not([hidden])").forEach((d) => { d.open = true; });
  });
}
