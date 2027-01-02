// =====================================================
// Meus negócios (negocios.html)
// - Uma linha por negócio e uma página para cada um (27/12/2026), no estilo das Configurações;
//   no app, a tela é desenhada por ele (tela-nativa.js).
// - Formulário completo de cada tipo (serviços, delivery, lojinha, imóveis)
//   e os anúncios de imóveis.
// Links: negocios.html?tipo=servicos (abre o formulário) · ?novo=1
// =====================================================
import { LIMITE_NOME, arrumarNome } from "./nome-padrao.js?v=1";
import { nomeImovel, nomeMontado } from "./nome-imovel.js?v=1";
import { confirmarHF } from "./confirmar.js?v=33";
import {
  $, el, icone, pintarAvatar, urlSegura, nomeCidade, toast, erroAmigavel, abrirFolha, fecharFolha,
  fb, eu, dados, salvarImagem, editarImagem, iniciarRede, montarBarraRede, pintarBarraRede, ouvirAvisos, criarFolha, abrirOpcoes
} from "./rede.js?v=291";
import { lerResumos, media, notaTexto, abrirDetalhamento } from "./avaliacoes.js?v=36";
import { camposEndereco, textoCidade, semAcento } from "./endereco.js?v=1";
import { lerStats, listaDias, somarPeriodo } from "./estat-negocio.js?v=2";
import { geocodificar, geoOk } from "./perto.js?v=3";
import { LIMITES_GRATIS, perfisDoPlano } from "./planos-base.js?v=18";
import { compartilharPerfil, baixarArte, desenharQr } from "./qr.js?v=2";
import { abrirPlanos, lerPlano, esquecerPlano, nivelPlano, emTolerancia, pedidoAberto, lerNegociacao, testeDisponivel, seloPlano, nomePlano, diasRestantes, textoFalta, PRECO_MIN, DIAS_TESTE, reais } from "./planos.js?v=74";
import { termosBusca } from "./busca.js?v=1";
import { acaoRoubos, acaoNegocios } from "./funcoes.js?v=9";
import { MARCAS, CORES_VEICULO, placaOk, placaMercosul, formasPlaca, formatarPlaca, hashPlaca, idVenda, pareceVeiculo } from "./veiculos-base.js?v=1";
import { PROFISSOES_SAUDE, CATEGORIAS_SAUDE, MODALIDADES_SAUDE, PUBLICO_SAUDE, PUBLICO_VET, CONVENIOS, IDIOMAS, UFS, conselhoDe, ehVet, textoRegistro } from "./saude-dados.js?v=1";
import { completarGuardados, ehEsqueleto, motivoTexto } from "./guardar.js?v=1";
import { ligarTelaNativa } from "./tela-nativa.js?v=25";
import { irPagina } from "./quadro-rede.js?v=7";
import { buscarAnuncios, PAGAMENTOS, UNIDADES_SERV, DIFERENCIAIS_SERV, CONDICAO, SECOES_CARDAPIO, CARACT_IMOVEL, CONDICOES_IMOVEL, PAGINA_TIPO, CATEGORIAS, GRUPOS_SERV, PALAVRAS_SERV, CATEGORIAS_AUTO, PALAVRAS_AUTO, MODOS_AUTO, DIFERENCIAIS_AUTO, prazoPromo } from "./vitrine.js?v=190";

const NEGOCIOS = {
  servicos: { rotulo: "Freelances", desc: "Ofereça seus serviços", phNome: "Ex.: Marido de Aluguel do João", phDesc: "Que serviços você faz, sua experiência e a região que atende..." },
  delivery: { rotulo: "Delivery", desc: "Cardápio e pedidos", phNome: "Ex.: Burger da Ilha", phDesc: "Sua especialidade, o que deixa a comida de vocês especial, bairros onde entregam..." },
  lojinha: { rotulo: "Lojinha", desc: "Venda produtos no Shopping", phNome: "Ex.: Ateliê da Maria", phDesc: "O que você vende, marcas, como funciona a entrega e as trocas..." },
  imoveis: { rotulo: "Imóveis", desc: "Aluguel, venda ou temporada", phNome: "Ex.: João Imóveis", phDesc: "Quem você é, a região onde atua e como prefere ser procurado..." },
  saude: { rotulo: "Saúde", desc: "Consultas e agendamentos", phNome: "Ex.: Dra. Ana Souza · Psicóloga", phDesc: "Sua formação, como é o seu atendimento, o que você trata e para quem..." },
  automotivo: { rotulo: "Automotivo", desc: "Oficina, peças, guincho", phNome: "Ex.: Oficina do Zé · Mecânica e elétrica", phDesc: "O que vocês fazem, marcas que atendem, garantia, há quanto tempo estão no mercado..." }
};
let meusNegocios = [];
// Comunidade (doações, trocas, quartos...): não é perfil de negócio, mas aparece aqui com os anúncios da pessoa.
let meusComunidade = null;
async function carregarComunidade() {
  try {
    const s = await fb.getDocs(fb.query(fb.collection(fb.db, "comunidade"), fb.where("donoId", "==", eu.uid), fb.limit(50)));
    meusComunidade = (await completarGuardados(fb, "comunidade", s.docs.map((d) => ({ id: d.id, ...d.data() })))).filter((a) => a.status !== "concluido");
  } catch { meusComunidade = []; }
  pintarPainel();
}

async function buscarNegocios(uid) {
  const snap = await fb.getDocs(fb.query(fb.collection(fb.db, "negocios"), fb.where("donoId", "==", uid), fb.limit(8)));
  // Sem internet a busca não dá erro: vem vazia da cópia do aparelho. Isso não é "não tem negócio".
  if (snap.empty && snap.metadata.fromCache) throw new Error("sem resposta do servidor");
  // Escondidos de verdade (esqueletos): o dono lê o conteúdo guardado (guardar.js).
  const lista = await completarGuardados(fb, "negocios", snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  return lista.sort((a, b) => Object.keys(NEGOCIOS).indexOf(a.tipo) - Object.keys(NEGOCIOS).indexOf(b.tipo));
}
// A lista da última visita (cópia do próprio banco no aparelho) aparece na hora; a do servidor troca por trás. Vazia ou com perfil escondido: espera o servidor.
let doServidor = false;
async function abrirCopia() {
  try {
    const s = await fb.getDocsFromCache(fb.query(fb.collection(fb.db, "negocios"), fb.where("donoId", "==", eu.uid), fb.limit(8))), l = s.docs.map((d) => ({ id: d.id, ...d.data() }));
    if (doServidor || !l.length || l.some((n) => ehEsqueleto(n) || !NEGOCIOS[n.tipo])) return;
    meusNegocios = l.sort((a, b) => Object.keys(NEGOCIOS).indexOf(a.tipo) - Object.keys(NEGOCIOS).indexOf(b.tipo)); await planoGuardado(); numerosGuardados(); if (!doServidor) pintarPainel();
  } catch {}
}
async function carregarMeusNegocios() {
  // Não leu: antes a página dizia "Crie seu primeiro perfil" a quem já tem, e criar de novo gravava por cima do perfil antigo.
  try { meusNegocios = await buscarNegocios(eu.uid); doServidor = true; } catch (e) { console.warn("Negócios indisponíveis:", e); if (!meusNegocios.length) { pintarFalha(); return false; } }
  pintarPainel();
  sincronizarExtras();
  completarBusca();
  sincronizarPrincipal();
  pintarPlano();
  if (meusComunidade === null) carregarComunidade();
  return true;
}
function pintarFalha() {
  $("ngConta").hidden = true; $("criarNegocios").replaceChildren(); $("ngAvisos").replaceChildren();
  const v = el("div", "lista-vazia ng-falha"), b = el("button", "btn", "Tentar de novo"); b.type = "button";
  b.addEventListener("click", () => location.reload()); addEventListener("online", () => location.reload(), { once: true });
  v.append(el("strong", null, "Não deu para carregar os seus negócios"), el("p", null, `Seus perfis continuam guardados e no ar. ${navigator.onLine === false ? "Você está sem internet." : "Confira a internet e tente de novo."}`), b);
  $("painelNegocios").replaceChildren(v); carregou = true;
}
let planoCedo = null; // pedido junto com a lista ao abrir, não depois dela
const lerTudoDoPlano = () => { esquecerPlano(eu.uid); return Promise.all([lerPlano(fb, eu.uid), pedidoAberto(fb, eu.uid), lerNegociacao(fb, eu.uid), testeDisponivel(fb, eu.uid)]); };
// Linha do plano (primeira assinatura com +30 dias grátis / plano ou teste com os dias que faltam / pedido esperando o Pix /
// pedido de condição especial / sem plano). Link direto: negocios.html?planos=1
// A linha de hoje mesmo (os dias mudam à meia-noite) já aparece ao abrir; a de agora troca por trás.
const chavePlano = () => "hf-ng-plano-" + eu.uid, hojeTxt = () => new Date().toDateString();
async function planoGuardado() {
  const c = lerCopia(chavePlano(), 864e5); if (planoLinha || c?.dia !== hojeTxt() || !Array.isArray(c.x)) return;
  const p = c.sem ? null : await fb.getDocFromCache(fb.doc(fb.db, "planos", eu.uid)).then((s) => (s.exists() ? s.data() : undefined)).catch(() => undefined);
  if (p === undefined || planoLinha || planoEu !== undefined) return;
  planoEu = p; planoLinha = { x: c.x, chave: c.chave, falta: c.falta, fn: () => abrirPlanos({ fb, eu, dados, toast, aoMudar: () => pintarPlano() }) };
}
async function pintarPlano() {
  const [plano, pedido, neg, teste] = await (planoCedo || lerTudoDoPlano()); planoCedo = null;
  const pago = nivelPlano(plano) > 0, nome = nomePlano(plano?.plano), dias = pago ? diasRestantes(plano) : 0;
  const mudou = planoEu === undefined || !!nivelPlano(planoEu) !== pago || String(perfisDoPlano(planoEu)) !== String(perfisDoPlano(plano));
  planoEu = plano || null;
  if (mudou) pintarPainel();
  const negAberta = neg && (neg.status === "novo" || neg.status === "em_conversa");
  // Condição aprovada com valor: falta pagar para o plano ligar (vem antes de tudo, menos de um Pix já gerado).
  const pagarNeg = !pedido && neg?.status === "aguardando_pagamento" && Number(neg.valorAcordado) > 0;
  const ate = pago ? new Date(plano.ate.toMillis()).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" }) : "";
  // [nome, detalhe, valor à direita, cor]
  const x = pagarNeg ? [`Condição aprovada: plano ${nomePlano(neg.planoConcedido)}`, `Falta pagar ${reais(neg.valorAcordado)} para ativar`, "Pagar", "acao"]
    : pago && emTolerancia(plano) ? [`Plano ${nome}`, "Venceu. Renove em até 3 dias para não perder nada", "Renovar", "aviso"]
    : pago ? [plano.teste ? `Teste grátis do ${nome}` : `Plano ${nome}`, `${plano.teste ? "Termina" : "Vence"} em ${ate}`, textoFalta(dias), dias <= 7 ? "aviso" : ""]
    : pedido ? [`Plano ${nomePlano(pedido.plano)}`, `${reais(pedido.valor)} · aguardando o Pix`, "Ver Pix", "acao"]
    : negAberta ? ["Planos", "Condição especial em análise", "Ver pedido", ""]
    : [plano?.teste ? "Seu teste terminou" : "Sem plano", teste ? `+${DIAS_TESTE} dias grátis ao assinar` : `A partir de ${reais(PRECO_MIN)} por mês`, "Ver planos", ""];
  // Cor do cartão (a do plano; sem plano, a do convite), quanto do tempo ainda falta e se é um pedido de ação.
  const chave = pago ? plano.plano : pagarNeg ? neg.planoConcedido : pedido?.plano;
  const falta = pago && !emTolerancia(plano) ? Math.max(3, Math.min(100, Math.round((dias / Math.max(dias, (Number(plano.meses) || 1) * 30)) * 100))) : pago ? 0 : null;
  planoLinha = { x, chave: ["plus", "pro", "premium"].includes(chave) ? chave : "", falta, fn: () => abrirPlanos({ fb, eu, dados, toast, aoMudar: () => pintarPlano(), negociar: pagarNeg || (!pago && !pedido && negAberta) ? neg.tipo : undefined }) };
  if (navigator.onLine !== false) guardarCopia(chavePlano(), { dia: hojeTxt(), sem: !plano, x, chave: planoLinha.chave, falta });
  pintarConta();
}
let planoLinha = null;
// ---------- um perfil no ar sem plano ----------
// Sem plano ativo, só o perfil "principal" aparece para os clientes (os outros ficam pausados, nada é apagado).
// O dono escolhe qual (usuarios.negocioPrincipal); sem escolha vale o mais antigo. Cada perfil guarda o tipo escolhido
// em negocios.principal, que as vitrines leem: assim o plano pode vencer sem o dono abrir o site.
let planoEu; // undefined = ainda não leu; null = sem plano
const msN = (t) => t?.toMillis?.() ?? (t?.seconds || 0) * 1000;
function principalEscolhido(lista = meusNegocios) {
  const tipos = lista.map((n) => n.tipo);
  if (tipos.includes(dados.negocioPrincipal)) return dados.negocioPrincipal;
  const marcado = lista.find((n) => tipos.includes(n.principal))?.principal;
  if (marcado) return marcado;
  return [...lista].sort((a, b) => (msN(a.criadoEm) || Infinity) - (msN(b.criadoEm) || Infinity))[0]?.tipo || null;
}
const semPlano = () => planoEu !== undefined && !nivelPlano(planoEu);
// Plano combinado com a equipe pode liberar só alguns perfis (planos.tipos): os outros ficam pausados como sem plano.
const foraDoPlano = (n) => { const t = perfisDoPlano(planoEu); return !!t && !t.includes(n.tipo); };
const pausadoAqui = (n) => meusNegocios.length > 1 && n.tipo !== principalEscolhido() && (semPlano() || foraDoPlano(n));
// Leva a escolha para todos os perfis (pelo servidor; se falhar, tenta de novo na próxima visita).
function sincronizarPrincipal() {
  const p = principalEscolhido();
  if (!p || !meusNegocios.some((n) => n.principal !== p && !n.guardado)) return;
  acaoNegocios("principal", { tipo: p }).then(() => { meusNegocios.forEach((n) => { if (!n.guardado) n.principal = p; }); }).catch(() => {});
}
// Datas vão ao servidor em milissegundos (o Timestamp do navegador não atravessa a chamada como data).
const paraServidor = (d) => (d?.promocao?.ate?.toMillis ? { ...d, promocao: { ...d.promocao, ate: d.promocao.ate.toMillis() } } : d);
async function deixarNoAr(n) {
  const atual = meusNegocios.find((x) => x.tipo === principalEscolhido());
  const ok = await confirmarHF({
    titulo: `Deixar "${n.nome || NEGOCIOS[n.tipo].rotulo}" no ar?`,
    texto: `Sem plano, só um perfil de negócio fica no ar.${atual ? ` "${atual.nome || NEGOCIOS[atual.tipo].rotulo}" fica pausado: sai das vitrines e da busca, mas nada é apagado.` : ""} Com um plano, todos voltam ao ar.`,
    ok: "Deixar no ar", icone: "check", cor: "normal"
  });
  if (!ok) return;
  try {
    await fb.setDoc(fb.doc(fb.db, "usuarios", eu.uid), { negocioPrincipal: n.tipo }, { merge: true });
    dados.negocioPrincipal = n.tipo;
    sincronizarPrincipal();
    pintarPainel();
    toast(`"${n.nome || NEGOCIOS[n.tipo].rotulo}" está no ar`);
  } catch (e) { toast("Não foi possível trocar: " + erroAmigavel(e)); }
}
const verPlanos = (plano) => abrirPlanos({ fb, eu, dados, toast, plano: typeof plano === "string" ? plano : undefined, aoMudar: () => pintarPlano() });
// Aviso "isso é do Plus" com o atalho para assinar (perfil grátis: o que passa do limite fica guardado e não aparece).
function notaPlus(texto, classe = "") {
  const d = el("div", "ng-plus-nota" + (classe ? " " + classe : ""));
  const b = el("button", "ng-plus-bt"); b.type = "button"; b.append(el("b", null, "PLUS"), document.createTextNode("Ver o Plus"));
  b.addEventListener("click", () => verPlanos("plus"));
  d.append(icone("estrela", "i xs"), el("span", null, texto), b);
  return d;
}
// Para anunciar é preciso ter a conta verificada (selo azul): documento conferido pela equipe.
async function exigirVerificacao() {
  if (dados.verificado) return true;
  const ok = await confirmarHF({
    titulo: "Verifique sua conta para anunciar",
    texto: "Para criar perfis de negócio e anúncios, a conta precisa ser verificada: a equipe confere seu documento e você ganha o selo azul. Isso protege os clientes contra golpes e perfis falsos.",
    ok: "Verificar agora", icone: "selo", cor: "normal"
  });
  if (ok) import("./verificacao.js?v=248").then((m) => m.abrirVerificacao({ aoMudar: () => { pintarPainel(); } })).catch((e) => toast(erroAmigavel(e)));
  return false;
}

// Campos guardados na conta enquanto as regras antigas recusavam (instagram, site, capa...): leva para o perfil.
async function sincronizarExtras() {
  for (const n of meusNegocios) {
    const p = extrasPendentes(n.id);
    if (!p || n.guardado) continue;
    try {
      const campos = Object.fromEntries(Object.entries(p).filter(([k]) => NOVOS_NEG.includes(k)));
      // Promoção que já venceu enquanto esperava não vai.
      if (campos.promocao && !((campos.promocao.ate?.toMillis?.() || 0) > Date.now())) delete campos.promocao;
      await acaoNegocios("parcial", { tipo: n.tipo, campos: paraServidor(campos) });
      Object.assign(n, campos);
      await fb.setDoc(fb.doc(fb.db, "usuarios", eu.uid), { negociosExtras: { [n.id]: fb.deleteField() } }, { merge: true });
      delete dados.negociosExtras[n.id];
    } catch { return; } // ainda sem as regras novas
  }
}

// ---------- painel ----------
// A última leitura fica no aparelho (sem as visitas): "Nenhuma pendente" e as notas já abrem na tela e as de agora entram por trás.
const chaveNum = () => "hf-ng-numeros-" + eu.uid, lerCopia = (k, prazo) => { try { const x = JSON.parse(localStorage.getItem(k) || "null"); return x && Date.now() - x.em < prazo ? x.v : null; } catch { return null; } }, guardarCopia = (k, v) => { try { localStorage.setItem(k, JSON.stringify({ em: Date.now(), v })); } catch {} };
let numeros = { resumos: {}, reclamacoes: {}, anuncios: 0, stats: null, novasBoas: {}, leu: false };
// Avaliações boas (3 a 5 estrelas) novas desde a última visita: saíram do sino (02/11/2026) e aparecem aqui, no cartão.
const chaveAvalVisto = () => "hf-aval-visto-" + eu.uid;
const avalVisto = () => { try { return Number(localStorage.getItem(chaveAvalVisto()) || 0); } catch { return 0; } };
addEventListener("pagehide", () => { try { if (eu) localStorage.setItem(chaveAvalVisto(), String(Date.now())); } catch {} });
function numerosGuardados() {
  const c = numeros.leu ? null : lerCopia(chaveNum(), 3 * 864e5); if (!c?.reclamacoes || !c?.resumos) return false;
  numeros = { ...c, stats: null, novasBoas: {}, leu: true, daCopia: true }; return true;
}
async function carregarNumeros() {
  if (numerosGuardados()) pintarPainel();
  const pedidoStats = lerStats(fb, eu.uid).catch(() => null);
  try {
    const [resumos, avs, ans] = await Promise.all([
      lerResumos(fb, meusNegocios.map((n) => "neg_" + n.id), { recarregar: true }),
      fb.getDocs(fb.query(fb.collection(fb.db, "avaliacoes"), fb.where("alvoId", "==", eu.uid), fb.limit(300))).then((s) => { if (s.empty && s.metadata?.fromCache) throw new Error("sem resposta do servidor"); return s; }),
      meusNegocios.some((n) => n.tipo === "imoveis") ? buscarAnuncios(fb, eu.uid).then((l) => completarGuardados(fb, "anuncios", l)).catch(() => []) : Promise.resolve([])
    ]);
    const todas = avs.docs.map((d) => ({ id: d.id, ...d.data() }));
    const recl = todas.filter((a) => a.tipo === "negocio" && a.nota <= 2);
    const visto = avalVisto(), novasBoas = {};
    todas.filter((a) => a.tipo === "negocio" && a.nota >= 3 && (a.criadoEm?.toMillis?.() ?? 0) > visto).forEach((a) => { novasBoas[a.negocioId] = (novasBoas[a.negocioId] || 0) + 1; });
    if (!visto) Object.keys(novasBoas).forEach((k) => delete novasBoas[k]); // primeira vez neste aparelho: nada é "novo"
    const respondidas = new Set();
    await Promise.all(recl.map(async (r) => { try { if ((await fb.getDoc(fb.doc(fb.db, "reclamacoes", r.id))).exists()) respondidas.add(r.id); } catch {} }));
    const porNeg = {};
    recl.forEach((r) => { porNeg[r.negocioId] = porNeg[r.negocioId] || { total: 0, pendentes: 0 }; porNeg[r.negocioId].total++; if (!respondidas.has(r.id)) porNeg[r.negocioId].pendentes++; });
    const stats = await pedidoStats;
    numeros = { resumos, reclamacoes: porNeg, anuncios: ans.length, stats, novasBoas, leu: true };
    guardarCopia(chaveNum(), { resumos, reclamacoes: porNeg, anuncios: ans.length });
    if (!visto) try { localStorage.setItem(chaveAvalVisto(), String(Date.now())); } catch {}
  } catch (e) { console.warn("Números dos negócios:", e); if (numeros.daCopia) { numeros.leu = false; numeros.reclamacoes = {}; } } // não leu: sem "Nenhuma pendente" 
  pintarPainel();
}
// O que falta para o perfil ficar completo (o que mais pesa para o cliente escolher).
function completude(n) {
  const itens = n.itens || [], fotos = n.fotos || [];
  const temSemana = Array.isArray(n.semana) && n.semana.some(Boolean);
  const lista = [
    ["Foto ou logo", !!urlSegura(n.foto)],
    ["Descrição", String(n.descricao || "").trim().length >= 40],
    ["WhatsApp", !!String(n.whatsapp || "").trim()],
    ["Bairro", !!n.bairro]
  ];
  if (n.tipo === "servicos" || n.tipo === "automotivo") lista.push(["Serviços com preço", itens.some((i) => Number(i.preco) > 0)], ["Fotos de trabalhos", fotos.length > 0], ["Horário", temSemana || !!n.horario]);
  if (n.tipo === "delivery") lista.push(["3 itens no cardápio", itens.length >= 3], ["Fotos dos pratos", itens.some((i) => urlSegura(i.foto))], ["Foto de capa", fotos.length > 0], ["Horário", temSemana || !!(n.horaAbre && n.horaFecha)]);
  if (n.tipo === "lojinha") lista.push(["3 produtos", itens.length >= 3], ["Fotos dos produtos", itens.length > 0 && itens.every((i) => urlSegura(i.foto))], ["Formas de pagamento", (n.pagamentos || []).length > 0], ["Horário", temSemana]);
  if (n.tipo === "imoveis") lista.push(["Um imóvel anunciado", numeros.anuncios > 0], ["CRECI", n.tipoAnunciante === "proprietario" || !!n.creci]);
  if (n.tipo === "saude") {
    const sd = n.saude || {};
    lista.push(["Registro no conselho", !conselhoDe(sd) || !!textoRegistro(sd)], ["Especialidades", (sd.especialidades || []).length > 0], ["Valor ou convênios", Number(sd.valorConsulta) > 0 || (sd.convenios || []).length > 0], ["Consultas e procedimentos", itens.length > 0], ["Horário", temSemana]);
  }
  const feitos = lista.filter((x) => x[1]).length;
  return { pct: Math.round((feitos / lista.length) * 100), faltam: lista.filter((x) => !x[1]).map((x) => x[0]) };
}
const linkNegocio = (n) => new URL(`${PAGINA_TIPO[n.tipo]}?negocio=${encodeURIComponent(n.id)}`, location.href).href;
// Link curto: helpfloripa.com.br/@seunome/tipo (404.html → link.html descobre de quem é o @). Sem @, o link longo.
const SLUG_TIPO = { servicos: "servicos", delivery: "delivery", lojinha: "loja", imoveis: "imoveis", saude: "saude", automotivo: "automotivo" };
const meuNick = () => String(dados.nickname || "").toLowerCase();
const linkCurto = (n) => (/^[a-z0-9._]{3,30}$/.test(meuNick()) ? `${location.origin}/@${meuNick()}/${SLUG_TIPO[n.tipo]}` : linkNegocio(n));
// Compartilhar manda a arte (foto, nome, QR e link) junto com o texto: no WhatsApp chega a imagem com o link.
const COR_TIPO = { servicos: "#00adee", delivery: "#ff7a1a", lojinha: "#b066ff", imoveis: "#2fbf71", saude: "#0fb5a6", automotivo: "#f5b301" };
const dadosArte = (n) => ({ nome: n.nome || NEGOCIOS[n.tipo].rotulo, rotulo: NEGOCIOS[n.tipo].rotulo, cor: COR_TIPO[n.tipo] || "#00adee", url: linkCurto(n), foto: urlSegura(n.foto) });
async function compartilharNegocio(n) {
  try {
    const r = await compartilharPerfil({ ...dadosArte(n), arquivo: `${SLUG_TIPO[n.tipo]}-${meuNick() || "perfil"}.png` });
    if (r === "copiado") toast("Link do perfil copiado");
  } catch { toast("Não foi possível compartilhar agora."); }
}
// Folha "Link e QR Code": link curto para copiar/compartilhar e o QR Code (para cartão de visita, adesivo, cardápio...)
// com uma arte pronta para baixar e imprimir (PNG 1080×1350 nas cores do site).
async function abrirLinkQr(n) {
  const url = linkCurto(n), curto = url !== linkNegocio(n), t = NEGOCIOS[n.tipo];
  criarFolha("folhaLinkQr", { titulo: "Link e QR Code do perfil", corpoClasse: "folha-corpo pad" });
  const corpo = $("c_folhaLinkQr");
  corpo.replaceChildren();
  const caixa = el("div", "lq-caixa"); caixa.dataset.tipo = n.tipo;
  const lk = el("div", "lq-link"); lk.append(el("small", null, curto ? "Seu link curto" : "Link do perfil"), el("strong", null, url.replace(/^https?:\/\//, "")));
  const acoes = el("div", "lq-acoes");
  const bCop = btnIc("btn pri mini", "link", "Copiar link");
  bCop.addEventListener("click", async () => { try { await navigator.clipboard.writeText(url); toast("Link copiado"); } catch { toast(url); } });
  const bComp = btnIc("btn sec mini", "compartilhar", "Enviar com o QR");
  bComp.addEventListener("click", () => compartilharNegocio(n));
  acoes.append(bCop, bComp);
  const qrBox = el("div", "lq-qr"); qrBox.setAttribute("aria-label", "QR Code do perfil");
  const bBaixar = btnIc("btn sec mini", "imagem", "Baixar para imprimir");
  caixa.append(lk, acoes, qrBox, el("p", "lq-dica", "Use no cartão de visita, no balcão, no cardápio ou no Instagram: quem aponta a câmera do celular abre o seu perfil."), bBaixar);
  if (!curto) caixa.appendChild(el("p", "lq-aviso", "Crie o seu @ em Editar perfil para ter um link curto, como helpfloripa.com.br/@seunome."));
  corpo.appendChild(caixa);
  abrirFolha("folhaLinkQr");
  try {
    const cv = document.createElement("canvas"); cv.width = cv.height = 600;
    await desenharQr(cv.getContext("2d"), 0, 0, 600, url);
    qrBox.appendChild(cv);
    bBaixar.addEventListener("click", async () => {
      try { await baixarArte(dadosArte(n), `qr-${SLUG_TIPO[n.tipo]}-${meuNick() || "perfil"}.png`); }
      catch { toast("Não foi possível baixar agora."); }
    });
  } catch (e) { qrBox.replaceChildren(el("p", "lq-aviso", "Não foi possível gerar o QR Code agora.")); console.warn(e); }
}
function btnIc(classe, ic, texto, tag = "button") {
  const b = el(tag, classe);
  if (tag === "button") b.type = "button";
  b.append(icone(ic, "i xs"));
  if (texto) b.append(document.createTextNode(texto));
  return b;
}
// ---------- as linhas ----------
const quantos = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
function linha({ ic, avatar, nome, sub = "", val = "", cor = "", ponto = "", id = "", cls = "", href, fn }) {
  const l = el(href ? "a" : "button", "cfgv-ir" + (cls ? " " + cls : ""));
  if (href) l.href = href; else { l.type = "button"; l.addEventListener("click", fn); }
  l.setAttribute("aria-label", [nome, sub, val].filter(Boolean).join(", "));
  if (id) l.id = id;
  if (avatar) { const a = el("span", "avatar"); pintarAvatar(a, avatar.foto, avatar.nome); l.appendChild(a); }
  else if (ic) { const i = el("span", "ic"); i.appendChild(icone(ic, "i")); l.appendChild(i); }
  const tx = el("span", "txt"), sm = el("small", ponto ? "ng-st " + ponto : null);
  if (ponto) sm.appendChild(el("i"));
  sm.appendChild(document.createTextNode(sub)); if (!sub) sm.textContent = "";
  tx.append(el("b", null, nome), sm);
  l.append(tx, el("span", "val" + (cor ? " " + cor : ""), val), icone("avancar", "i xs seta"));
  return l;
}
// Tipo de perfil para criar: um cartão na cor da classe (as mesmas do Início).
function cartaoTipo(k) {
  const b = el("button", `ng-tipo-novo ng-criar ${k}`), ic = el("span", "ic"), tx = el("span", "txt"); b.type = "button";
  b.setAttribute("aria-label", `${NEGOCIOS[k].rotulo}, ${NEGOCIOS[k].desc}`);
  ic.appendChild(icone(k, "i")); tx.append(el("b", null, NEGOCIOS[k].rotulo), el("small", null, NEGOCIOS[k].desc));
  b.append(ic, tx); b.addEventListener("click", () => novoNegocio(k));
  return b;
}
// Cartão do plano, na cor dele: situação, e a barra do tempo que ainda falta.
function cartaoPlano({ x: [nome, sub, val, cor], chave, falta, fn }) {
  const b = el("button", "ng-plano" + (chave ? " " + chave : "")); b.type = "button"; b.id = "planoBox"; b.addEventListener("click", fn);
  b.setAttribute("aria-label", [nome, sub, val].filter(Boolean).join(", "));
  const ic = el("span", "ic"), tx = el("span", "txt"), topo = el("span", "np-l"); ic.appendChild(icone("estrela", "i"));
  tx.append(el("b", null, nome), el("small", null, sub)); topo.append(ic, tx);
  const comTempo = falta !== null && !(cor === "aviso" && falta === 0);
  if (!comTempo) topo.append(el("span", "acao", val));
  topo.append(icone("avancar", "i xs seta")); b.append(topo);
  if (comTempo) { const t = el("span", "tempo"), barra = el("span", "barra"), i = el("i"); i.style.width = falta + "%"; barra.appendChild(i); t.append(barra, el("span", "falta val", val)); b.append(t); }
  return b;
}
const grupo = (...ls) => { const g = el("div", "cfgv-grupo"); g.append(...ls.filter(Boolean)); return g; };
// No ar, pausado (sem plano, só um aparece) ou fora do ar (equipe, conta desativada ou sem verificação).
function situacao(n) {
  if ((n.ocultoAte?.toMillis?.() ?? 0) > Date.now()) return { txt: "Fora do ar", cls: "off" };
  return pausadoAqui(n) ? { txt: "Pausado", cls: "pausa" } : { txt: "No ar", cls: "on" };
}
const abrirVerif = () => import("./verificacao.js?v=248").then((m) => m.abrirVerificacao({ aoMudar: () => pintarPainel() })).catch((e) => toast(erroAmigavel(e)));

let carregou = false, telaApp = null, pagAtual = "", rolagemInicio = 0;
function pintarPainel() {
  carregou = true;
  const total = meusNegocios.length, livres = tiposLivres();
  // Quem anuncia sem a conta verificada: aviso em cima de tudo.
  $("ngAvisos").replaceChildren(...(!dados.verificado && total ? [grupo(linha({ ic: "selo", nome: "Verifique sua conta", sub: "Sem isso, seus perfis podem sair do ar", val: "Verificar", cor: "acao", id: "ngVerif", fn: abrirVerif }))] : []));
  $("painelNegocios").replaceChildren(...(total ? [grupo(...meusNegocios.map((n) => {
    const st = situacao(n), pend = numeros.reclamacoes[n.id]?.pendentes || 0, novas = numeros.novasBoas?.[n.id] || 0;
    return linha({
      avatar: n, nome: n.nome || NEGOCIOS[n.tipo].rotulo, sub: `${st.txt} · ${NEGOCIOS[n.tipo].rotulo}`, ponto: st.cls, id: "neg-" + n.tipo, cls: "ng-neg",
      val: pend ? quantos(pend, "reclamação", "reclamações") : novas ? quantos(novas, "avaliação nova", "avaliações novas") : "", cor: pend ? "aviso" : "acao", fn: () => irPag(n.tipo)
    });
  }))] : []));
  // Sem nenhum perfil: os tipos já à vista. Com algum, uma linha só.
  const criar = [];
  if (!total) criar.push(el("h3", null, "O que você quer anunciar?"), (() => { const g = el("div", "ng-tipos-novos"); g.append(...livres.map(cartaoTipo)); return g; })());
  else if (livres.length) criar.push(grupo(linha({ ic: "mais", nome: "Criar outro perfil", id: "ngCriar", fn: menuCriar })));
  $("criarNegocios").replaceChildren(...criar);
  pintarConta();
  if (pagAtual) { if (meusNegocios.some((n) => n.tipo === pagAtual)) pintarPag(); else sairDaPag(); }
}
// Plano, números e o que vale para todos os negócios.
function pintarConta() {
  const box = $("ngConta"), total = meusNegocios.length;
  if (!planoLinha) return;
  const pend = Object.values(numeros.reclamacoes).reduce((t, r) => t + r.pendentes, 0), com = (meusComunidade || []).length;
  const soma = numeros.stats ? meusNegocios.reduce((t, n) => { const r = somarPeriodo(numeros.stats, n.id, listaDias(30)); return { v: t.v + r.v, c: t.c + r.contatos }; }, { v: 0, c: 0 }) : null;
  box.replaceChildren(
    cartaoPlano(planoLinha),
    ...(total ? [grupo(
      linha({ ic: "graf", nome: "Estatísticas", sub: soma && !semPlano() ? `${quantos(soma.c, "contato", "contatos")} em 30 dias` : "", val: semPlano() ? "Com plano" : soma ? quantos(soma.v, "visita", "visitas") : "", id: "atalhoEstat", fn: () => escolherEstatisticas() }),
      linha({ ic: "chat", nome: "Pedidos e conversas", href: "mensagens.html" }),
      linha({ ic: "alerta", nome: "Reclamações", val: pend ? `${pend} para responder` : numeros.leu ? "Nenhuma pendente" : "", cor: pend ? "aviso" : "", href: "reclamacoes.html?aba=recebidas" })
    )] : []),
    grupo(
      linha({ ic: "comunidade", nome: "Anúncios na Comunidade", val: com ? String(com) : "", id: "ngComunidade", href: com ? "comunidade.html?meus=1" : "comunidade.html?novo=doacao" }),
      linha({ ic: "ajuda", nome: "Guia para anunciantes", href: "profissionais.html" })
    )
  );
  box.hidden = false;
}

// ---------- a página de um negócio (um passo no histórico, como nas Configurações) ----------
function mostrarPag(k) {
  k = meusNegocios.some((n) => n.tipo === k) ? k : "";
  if (!pagAtual && k) rolagemInicio = scrollY;
  const voltou = pagAtual && !k;
  pagAtual = k;
  $("ngTitulo").textContent = k ? NEGOCIOS[k].rotulo : "Meus negócios";
  $("ngInicio").hidden = !!k; $("ngPag").hidden = !k;
  if (k) pintarPag();
  scrollTo(0, voltou ? rolagemInicio : 0);
  telaApp?.ir(voltou ? rolagemInicio : 0);
}
function irPag(k) { if (k === pagAtual) return; mostrarPag(k); history.pushState({ ...(history.state || {}), hfCamadas: undefined, ngPag: k }, "", location.pathname + location.search); }
const sairDaPag = () => { if (history.state?.ngPag) history.back(); mostrarPag(""); };
addEventListener("popstate", (e) => { if ((e.state?.ngPag || "") !== pagAtual) mostrarPag(e.state?.ngPag || ""); });
document.querySelector(".topo [data-voltar]").addEventListener("click", (e) => { if (!pagAtual) return; e.preventDefault(); e.stopImmediatePropagation(); if (history.state?.ngPag) history.back(); else mostrarPag(""); });

function pintarPag() {
  const n = meusNegocios.find((x) => x.tipo === pagAtual), box = $("ngPag"); if (!n) return;
  const st = situacao(n), comp = completude(n), rec = numeros.reclamacoes[n.id] || { total: 0, pendentes: 0 }, r = numeros.resumos["neg_" + n.id], novas = numeros.novasBoas?.[n.id] || 0;
  const cab = el("div", "ng-cab"), av = el("div", "avatar"), tx = el("div", "txt"), s = el("small", "ng-st " + st.cls);
  pintarAvatar(av, n.foto, n.nome); s.append(el("i"), document.createTextNode([st.txt, (n.tipo === "saude" && textoRegistro(n.saude)) || [n.bairro, n.cidade].filter(Boolean).join(", ")].filter(Boolean).join(" · ")));
  tx.append(el("b", null, n.nome || NEGOCIOS[n.tipo].rotulo), s); cab.append(av, tx);
  const partes = [cab];
  // Uma coisa a resolver por vez: fora do ar ou pausado.
  if (st.cls !== "on") {
    const semVerif = msN(n.ocultoAte) === new Date("2999-11-30T00:00:00Z").getTime(); // data-marca do painel (Verificações): volta sozinho na aprovação
    const [texto, rot, fn] = st.cls === "pausa"
      ? [foraDoPlano(n) ? "Este perfil não está entre os do plano combinado. Nada foi apagado." : "Sem plano, só um perfil fica no ar. Nada foi apagado.", "Deixar este no ar", () => deixarNoAr(n)]
      : semVerif ? ["Verifique sua conta: na aprovação, o perfil volta sozinho.", "Verificar minha conta", abrirVerif]
      : [n.ocultoPelaEquipe ? "Escondido pela equipe por violar os Termos de Uso." : "Este perfil não aparece enquanto a conta estiver desativada.", "Falar com o suporte", () => irPagina("suporte.html")];
    const d = el("div", "ng-resolver"), b = el("button", "btn pri", rot); b.type = "button"; b.addEventListener("click", fn);
    d.append(el("p", null, texto), b);
    if (st.cls === "pausa") { const v = el("button", "btn sec", "Ver planos"); v.type = "button"; v.addEventListener("click", verPlanos); d.appendChild(v); }
    partes.push(d);
  }
  const at = numeros.stats ? somarPeriodo(numeros.stats, n.id, listaDias(30)) : null, promo = situacaoPromo(n), itens = (n.itens || []).length;
  const nomeItens = { servicos: "Serviços e preços", delivery: "Cardápio", lojinha: "Produtos", saude: "Consultas e procedimentos", automotivo: "Serviços e preços" }[n.tipo];
  partes.push(grupo(
    linha({ ic: "lapis", nome: "Editar perfil", sub: comp.faltam.length ? "Falta: " + comp.faltam.join(", ") : "", val: comp.pct === 100 ? "Completo" : `${comp.pct}%`, id: "ngEditar", fn: () => abrirFormNegocio(n) }),
    n.tipo === "imoveis" ? linha({ ic: "imoveis", nome: "Meus imóveis", val: numeros.leu ? String(numeros.anuncios) : "", id: "ngItens", fn: () => abrirFormNegocio(n, { secao: "imoveis" }) })
      : linha({ ic: "registros", nome: nomeItens, val: itens ? String(itens) : "Nenhum", id: "ngItens", fn: () => abrirFormNegocio(n, { secao: "itens" }) }),
    n.tipo !== "saude" && linha({ ic: "selo", nome: "Promoção", sub: promo.sub, val: promo.val, cor: promo.cls, id: "ngPromo", fn: () => abrirFormNegocio(n, { secao: "promo" }) })
  ), grupo(
    linha({ ic: "graf", nome: "Estatísticas", sub: at && !semPlano() ? `${quantos(at.contatos, "contato", "contatos")} em 30 dias` : "", val: semPlano() ? "Com plano" : at ? quantos(at.v, "visita", "visitas") : "", id: "ngEstat", fn: () => (semPlano() ? verPlanos("plus") : abrirEstatisticas(n)) }),
    linha({ ic: "estrela", nome: "Avaliações", sub: novas ? quantos(novas, "nova", "novas") : "", val: r?.total ? `${notaTexto(media(r))} · ${r.total}` : numeros.leu ? "Nenhuma ainda" : "", id: "ngAval", fn: () => abrirDetalhamento({ fbx: fb, sub: n.nome, geral: r, negocioId: n.id }) }),
    linha({ ic: "alerta", nome: "Reclamações", val: rec.pendentes ? `${rec.pendentes} para responder` : numeros.leu ? (rec.total ? "Respondidas" : "Nenhuma") : "", cor: rec.pendentes ? "aviso" : "", href: `reclamacoes.html?negocio=${encodeURIComponent(n.id)}` })
  ), grupo(
    linha({ ic: "olho", nome: "Ver como o cliente vê", href: `${PAGINA_TIPO[n.tipo]}?negocio=${encodeURIComponent(n.id)}`, id: "ngVitrine" }),
    linha({ ic: "link", nome: "Link e QR Code", id: "ngLink", fn: () => abrirLinkQr(n) })
  ));
  box.replaceChildren(...partes);
}
// Anunciar é permitido a partir de 18 anos (a data vem do cadastro).
function maiorDeIdade() {
  const d = dados.dataNascimento;
  if (!d) return true;
  const n = new Date(d + "T00:00:00"), h = new Date();
  if (isNaN(n.getTime())) return true;
  let i = h.getFullYear() - n.getFullYear();
  if (h.getMonth() < n.getMonth() || (h.getMonth() === n.getMonth() && h.getDate() < n.getDate())) i--;
  return i >= 18;
}
// Estatísticas do negócio (insights-negocio.js, carregado só quando abre).
// Quem chega pelo link (negocios.html?insights=ID) pode chegar antes do plano ser lido: lê antes de decidir.
async function garantirPlano() { if (planoEu === undefined) planoEu = (await lerPlano(fb, eu.uid).catch(() => null)) || null; }
async function abrirEstatisticas(n) {
  await garantirPlano();
  if (semPlano()) { verPlanos("plus"); return; } // estatísticas fazem parte dos planos
  try {
    const { abrirInsightsNegocio } = await import("./insights-negocio.js?v=265");
    abrirInsightsNegocio(n, { aoEditar: (neg) => abrirFormNegocio(meusNegocios.find((x) => x.id === neg.id) || neg) });
  } catch (e) { toast("Não foi possível abrir as estatísticas: " + erroAmigavel(e)); }
}
async function escolherEstatisticas() {
  await garantirPlano();
  if (semPlano()) { verPlanos("plus"); return; }
  if (!meusNegocios.length) { toast("Crie um perfil de negócio para ver as estatísticas."); return; }
  if (meusNegocios.length === 1) { abrirEstatisticas(meusNegocios[0]); return; }
  abrirOpcoes("Estatísticas de qual negócio?", meusNegocios.map((n) => ({
    rotulo: n.nome || NEGOCIOS[n.tipo].rotulo, icone: n.tipo, fn: () => abrirEstatisticas(n),
    sub: numeros.stats ? `${quantos(somarPeriodo(numeros.stats, n.id, listaDias(30)).v, "visita", "visitas")} em 30 dias` : NEGOCIOS[n.tipo].rotulo
  })));
}
// "Criar outro perfil": os tipos que a pessoa ainda não tem.
const tiposLivres = () => Object.keys(NEGOCIOS).filter((k) => !meusNegocios.some((n) => n.tipo === k));
function menuCriar() {
  abrirOpcoes("Criar um perfil", tiposLivres().map((k) => ({ rotulo: NEGOCIOS[k].rotulo, sub: NEGOCIOS[k].desc, icone: k, fn: () => novoNegocio(k) })),
    semPlano() && meusNegocios.length ? "Um perfil de cada tipo. Sem plano, só um fica no ar." : "Um perfil de cada tipo.");
}
async function novoNegocio(tipo) {
  if (!NEGOCIOS[tipo]) { menuCriar(); return; }
  if (!maiorDeIdade()) { toast("Para criar um perfil de negócio é preciso ter 18 anos ou mais."); return; }
  if (!(await exigirVerificacao())) return;
  if (semPlano() && meusNegocios.length) {
    const atual = meusNegocios.find((x) => x.tipo === principalEscolhido());
    const ok = await confirmarHF({
      titulo: "Sem plano, só um perfil fica no ar",
      texto: `"${atual?.nome || "Seu perfil atual"}" continua no ar. O novo perfil fica pausado (fora das vitrines e da busca) até você assinar um plano ou escolher deixá-lo no ar no lugar do outro. Nada é apagado.`,
      ok: "Criar pausado", icone: "info", cor: "normal"
    });
    if (!ok) return;
  }
  abrirFormNegocio(null, { tipo });
}

// =====================================================
// Formulário (o mesmo que ficava no perfil)
// =====================================================
let negEditando = null, negTipo = "servicos", negFoto = "", negCapa = "", negSemana = ["", "", "", "", "", "", ""], negPromo = null;
// Campos novos (Instagram, site, CNPJ, capa, horário por dia e promoção): sem as regras novas publicadas,
// ficam guardados na conta (usuarios.negociosExtras) e vão para o perfil sozinhos depois (sincronizarExtras).
const NOVOS_NEG = ["instagram", "site", "cnpj", "capa", "semana", "promocao", "geo", "busca", "principal"];
// Palavras da busca nacional (busca.js): nome, áreas/categorias, profissão de saúde, tipo, cidade, bairro e descrição.
function buscaDoNegocio(d) {
  const ks = Array.isArray(d.categorias) && d.categorias.length ? d.categorias : d.categoria ? [d.categoria] : [];
  const cats = ks.map((k) => (k === "outros" ? d.categoriaPersonalizada : CATS_NEGOCIO[d.tipo]?.[k] || ""));
  const sd = d.saude || {};
  const saude = d.tipo === "saude" ? [sd.profissao === "outros" ? sd.profissaoOutra : PROFISSOES_SAUDE[sd.profissao]?.nome, ...(sd.especialidades || [])] : [];
  const sinonimos = d.tipo === "servicos" ? ks.map((k) => PALAVRAS_SERV[k] || "") : d.tipo === "automotivo" ? ks.map((k) => PALAVRAS_AUTO[k] || "") : [];
  return termosBusca([d.nome, cats, saude, NEGOCIOS[d.tipo]?.rotulo, d.cidade, d.bairro, sinonimos, d.descricao]);
}
const buscaDoAnuncio = (a) => termosBusca([nomeImovel(a), a.categoriaPersonalizada || CATS_NEGOCIO.imoveis[a.categoria], FINALIDADES[a.finalidade], "imóvel", a.bairro, a.cidade, a.descricao]);
// Perfis e anúncios criados antes da busca nacional ganham as palavras sozinhos quando o dono abre Meus negócios.
// Sem as regras novas publicadas a gravação é recusada em silêncio e tenta de novo na próxima visita.
async function completarBusca() {
  for (const n of meusNegocios) if (!Array.isArray(n.busca) && n.nome && !n.guardado) acaoNegocios("parcial", { tipo: n.tipo, campos: { busca: buscaDoNegocio(n) } }).then(() => { n.busca = true; }).catch(() => {});
  if (!meusNegocios.some((n) => n.tipo === "imoveis")) return;
  for (const a of await buscarAnuncios(fb, eu.uid).catch(() => [])) if (!Array.isArray(a.busca) && !a.guardado) acaoNegocios("anuncioParcial", { id: a.id, campos: { busca: buscaDoAnuncio(a) } }).catch(() => {});
}
// Ponto do endereço para o "Perto de você": reaproveita o anterior se o endereço não mudou; senão procura
// (OpenStreetMap). Sem rua nem CEP, fica sem ponto e vale o centro da cidade.
const MESMO_END = ["rua", "numero", "bairro", "cidadeIbge", "cep"];
async function pontoDoEndereco(loc, antigo) {
  if (antigo && geoOk(antigo.geo) && MESMO_END.every((k) => String(antigo[k] ?? "") === String(loc[k] ?? ""))) return antigo.geo;
  return (await geocodificar(loc).catch(() => null)) || null;
}
const extrasPendentes = (id) => (dados.negociosExtras && typeof dados.negociosExtras === "object" ? dados.negociosExtras[id] : null) || null;
// Escondido (pela equipe, suspensão, conta desativada ou sem verificação): o conteúdo está guardado e não dá para editar.
function avisarGuardado(x) {
  if (!x?.guardado) return false;
  toast(`${motivoTexto(x)}: enquanto isso não dá para editar.${x._guardado?.porEquipe ? " Se achar que foi um engano, fale com a gente pelo Suporte." : ""}`);
  return true;
}
// Cada assunto do formulário é uma linha que abre: `abertas` guarda quais (o formulário se refaz ao trocar a categoria).
let abertas = new Set(), negVals = 0;
const secAbrir = (k) => { abertas.add(k); const d = document.querySelector(`#folhaNegocio .ng-sec[data-sec="${k}"]`); if (d) d.open = true; return d; };
const irSec = (k) => setTimeout(() => secAbrir(k)?.scrollIntoView({ block: "start", behavior: "smooth" }), 60);
const focar = (id) => { const e = $(id), d = e?.closest(".ng-sec"); if (d) secAbrir(d.dataset.sec); e?.focus(); };
const erroSec = (msg, sec) => Object.assign(new Error(msg), { sec });
function secaoDobra(titulo, chave, dica) {
  const d = document.createElement("details"); d.className = "ng-sec"; d.dataset.sec = chave; d.open = window.__hfSecoesAbertas === true || abertas.has(chave);
  const sm = document.createElement("summary"); sm.append(el("b", null, titulo), el("span", "val"));
  const c = el("div", "ng-sec-corpo"); c._sec = d;
  if (dica) c.appendChild(el("p", "ng-dica", dica));
  d.append(sm, c);
  return c;
}
$("folhaNegocio").addEventListener("toggle", (e) => { const d = e.target; if (!d.classList?.contains("ng-sec")) return; d.open ? abertas.add(d.dataset.sec) : abertas.delete(d.dataset.sec); }, true);
// O valor de agora de cada assunto, à direita da linha.
function pintarVals() {
  clearTimeout(negVals); negVals = setTimeout(() => {
    const x = negExtra, itens = (x.itens || []).filter((i) => i.nome).length, dias = negSemana.filter(Boolean).length, local = negLocal?.ler?.() || {};
    const cat = negTipo === "servicos" ? (x.categorias || []).map((k) => (k === "outros" ? x.categoriaPersonalizada || "Outra" : CATS_NEGOCIO.servicos[k])).filter(Boolean).join(", ")
      : negTipo === "saude" ? (x.saude?.profissao === "outros" ? x.saude.profissaoOutra : PROFISSOES_SAUDE[x.saude?.profissao]?.nome) : negTipo === "imoveis" ? { proprietario: "Proprietário(a)", corretor: "Corretor(a)", imobiliaria: "Imobiliária" }[x.tipoAnunciante]
      : x.categoria === "outros" ? x.categoriaPersonalizada : CATS_NEGOCIO[negTipo]?.[x.categoria];
    const v = {
      foto: [negFoto && negCapa ? "Foto e capa" : negFoto ? "Foto" : negCapa ? "Capa" : "Sem foto", !negFoto], nome: [$("negNome").value.trim() || "Obrigatório", !$("negNome").value.trim()],
      local: [[local.bairro, local.cidade].filter(Boolean).join(", ") || "Obrigatório", !local.cidade], contato: [$("negWhats").value.trim() || ($("negInsta").value.trim() ? "@" + nomeInstagram($("negInsta").value) : "Sem WhatsApp"), !$("negWhats").value.trim()],
      horario: [dias ? `${dias} ${dias === 1 ? "dia" : "dias"} por semana` : "Não informado", !dias], promo: [negPromo?.ativa ? negPromo.titulo || "Ligada" : "Desligada"],
      detalhes: [cat || "Obrigatório", !cat], fotos: [`${(x.fotos || []).length} de ${CONFIG_EXTRAS[negTipo].fotos?.max}`, !(x.fotos || []).length], itens: [itens ? String(itens) : "Nenhum", !itens],
      imoveis: [meusAnuncios.length ? String(meusAnuncios.length) : "Nenhum", !meusAnuncios.length]
    };
    document.querySelectorAll("#folhaNegocio .ng-sec").forEach((d) => { const [t, falta] = v[d.dataset.sec] || [""], s = d.querySelector("summary .val"); s.textContent = t; s.classList.toggle("falta", !!falta); });
  }, 30);
}
["input", "change", "click"].forEach((ev) => $("folhaNegocio").addEventListener(ev, pintarVals));
function abrirFormNegocio(n, { secao = "", tipo = "" } = {}) {
  if (avisarGuardado(n)) return;
  if (n) { const p = extrasPendentes(n.id); if (p) n = { ...n, ...Object.fromEntries(Object.entries(p).filter(([k]) => NOVOS_NEG.includes(k) && !n[k])) }; }
  negEditando = n;
  areasBusca = ""; areasAbertos = null;
  negTipo = n ? n.tipo : tipo || tiposLivres()[0] || "servicos";
  negFoto = n?.foto || "";
  $("tNegocio").textContent = n ? n.nome || NEGOCIOS[negTipo].rotulo : `Novo perfil · ${NEGOCIOS[negTipo].rotulo}`;
  // Perfil novo: abre no que é obrigatório; editar: tudo em linhas, com o valor à direita.
  abertas = new Set(n ? [] : ["nome", "detalhes"]); if (secao) abertas.add(secao);
  document.querySelectorAll("#folhaNegocio .ng-sec").forEach((d) => { d.open = window.__hfSecoesAbertas === true || abertas.has(d.dataset.sec); });
  $("negNome").value = n?.nome || ""; $("negNome").onblur = () => { const c = $("negNome"); if (c.value !== (n?.nome || "")) c.value = arrumarNome(c.value); }; // arruma na hora: a pessoa vê como vai ficar
  aplicarTipoNoForm();
  $("negDesc").value = n?.descricao || "";
  $("negDescCont").textContent = `${$("negDesc").value.length}/500`;
  // Local do negócio: começa pelo do próprio negócio ou, num perfil novo, pela cidade da conta.
  $("negLocal").replaceChildren();
  negLocal = camposEndereco($("negLocal"), {
    campos: ["cep", "uf", "cidade", "bairro", "rua", "numero", "complemento"],
    valor: n ? { cep: n.cep, uf: n.uf, cidade: n.cidade, cidadeIbge: n.cidadeIbge, bairro: n.bairro, rua: n.rua, numero: n.numero, complemento: n.complemento } : { uf: dados.uf, cidade: nomeCidade(dados.cidade), cidadeIbge: dados.cidadeIbge },
    dicaCep: "Opcional: o CEP preenche estado, cidade, bairro e rua"
  });
  $("negWhats").value = n?.whatsapp || "";
  $("negInsta").value = n?.instagram || "";
  $("negSite").value = n?.site || "";
  $("negCnpj").value = mascaraCnpj(n?.cnpj || "");
  conferirCnpj();
  negCapa = n?.capa || "";
  pintarCapaNegocio();
  negSemana = semanaInicial(n);
  montarHorario();
  const pr = n?.promocao;
  // Promoção vencida: fica desligada, com a data de fim anterior à vista; ao religar, começa com um prazo novo.
  const fimPr = msPromo(pr?.ate), prNoAr = fimPr > Date.now();
  negPromo = pr?.titulo ? { titulo: pr.titulo, texto: pr.texto || "", codigo: pr.codigo || "", ate: prNoAr ? dataInput(new Date(fimPr)) : dataInput(null), ativa: prNoAr, terminou: prNoAr ? 0 : fimPr } : null;
  montarPromo();
  $("negExcluir").hidden = !n;
  negExtra = JSON.parse(JSON.stringify({ ...(n || {}), criadoEm: null, atualizadoEm: null }));
  negExtra.fotos = Array.isArray(negExtra.fotos) ? negExtra.fotos : [];
  negExtra.itens = Array.isArray(negExtra.itens) ? negExtra.itens : [];
  pintarFotoNegocio();
  montarExtras();
  abrirFolha("folhaNegocio");
  pintarVals();
  if (secao) setTimeout(() => irSec(secao), 260); else document.querySelector("#folhaNegocio .folha-corpo").scrollTop = 0;
}

// ---------- campos próprios de cada tipo ----------
const CATS_NEGOCIO = {
  servicos: { ...CATEGORIAS.servicos, outros: "Outra (escrever)" },
  delivery: { hamburguer: "Hambúrguer", pizza: "Pizza", sushi: "Sushi", doces: "Doces", bebidas: "Bebidas", outros: "Outra (escrever)" },
  lojinha: { roupas: "Moda e roupas", calcados: "Calçados", acessorios: "Acessórios", beleza: "Beleza", eletronicos: "Eletrônicos", casa: "Casa e decoração", mercado: "Mercado", artesanato: "Artesanato", infantil: "Infantil", esportes: "Esportes", outros: "Outra (escrever)" },
  imoveis: { apartamento: "Apartamento", casa: "Casa", kitnet: "Kitnet", terreno: "Terreno", comercial: "Comercial", outros: "Outro (escrever)" },
  saude: CATEGORIAS_SAUDE,
  automotivo: { ...CATEGORIAS_AUTO, outros: "Outra (escrever)" }
};
// "Outra (escrever)": o que a pessoa escreve vira um filtro próprio na página (até 30 letras).
const CAT_PROPRIA = {
  servicos: ["Qual é a sua área?", "Ex.: Pianista, Fotógrafo, Aulas de inglês", "Aparece no seu perfil e vira um filtro próprio em Freelances."],
  delivery: ["Qual é a sua comida?", "Ex.: Açaí, Marmitas, Comida árabe", "Aparece no seu perfil e vira um filtro próprio no Delivery."],
  lojinha: ["Sua categoria", "Ex.: Papelaria, Plantas, Suplementos", "Vira um filtro próprio na página do Shopping."],
  automotivo: ["Qual é a sua área?", "Ex.: Retífica, Tapeçaria, Blindagem", "Aparece no seu perfil e vira um filtro próprio no Automotivo."],
  imoveis: ["Qual é o tipo do imóvel?", "Ex.: Chácara, Galpão, Sítio, Cobertura", "Aparece no anúncio e vira um filtro próprio em Imóveis."]
};
const textoCatPropria = (v) => String(v || "").replace(/\s+/g, " ").trim().slice(0, 30);
const CONFIG_EXTRAS = {
  servicos: { itens: { titulo: "Serviços e preços", dica: "", max: 12, foto: false, rotulo: "Nome do serviço" }, fotos: { titulo: "Fotos de trabalhos", max: 3, proporcao: 4 / 3 } },
  delivery: { itens: { titulo: "Cardápio", dica: "", max: 12, foto: true, proporcao: 1, rotulo: "Nome do prato" }, fotos: { titulo: "Foto de capa", max: 1, proporcao: 2 } },
  lojinha: { itens: { titulo: "Produtos", dica: "", max: 12, foto: true, proporcao: 3 / 4, rotulo: "Nome do produto" }, fotos: null },
  imoveis: { itens: null, fotos: null },
  automotivo: { itens: { titulo: "Serviços e preços", dica: "", max: 12, foto: false, rotulo: "Ex.: Troca de óleo, Alinhamento" }, fotos: { titulo: "Fotos do espaço e dos trabalhos", max: 3, proporcao: 4 / 3 } },
  saude: { itens: { titulo: "Consultas e procedimentos", dica: "", max: 12, foto: false, rotulo: "Ex.: Consulta, Retorno, Curativo" }, fotos: { titulo: "Fotos do local de atendimento", max: 3, proporcao: 4 / 3 } }
};
let negExtra = {};
let negMaisAberto = false;
const numeroBR = (v) => { const t = String(v ?? "").replace(/[^\d,.]/g, ""); if (!t) return null; const milhar = !t.includes(",") && /^-?\d{1,3}(\.\d{3})+$/.test(t); const n = Number(t.includes(",") || milhar ? t.replace(/\./g, "").replace(",", ".") : t); return Number.isFinite(n) ? n : null; };
const mostrarNumero = (v) => (v === null || v === undefined || v === "" ? "" : String(v).replace(".", ","));

function campo(rotulo, input, ajuda) {
  const c = document.createElement("div");
  c.className = "campo";
  const l = document.createElement("label");
  l.textContent = rotulo;
  if (input.id) l.htmlFor = input.id;
  c.append(l, input);
  if (ajuda) { const a = document.createElement("div"); a.className = "ajuda"; a.appendChild(document.createElement("span")).textContent = ajuda; c.appendChild(a); }
  return c;
}
function entrada(chave, { tipo = "text", placeholder = "", numero = false, max = 60 } = {}) {
  const i = document.createElement("input");
  i.type = tipo; i.id = "negX_" + chave; i.placeholder = placeholder; i.maxLength = max;
  if (numero) i.inputMode = "decimal";
  i.value = numero ? mostrarNumero(negExtra[chave]) : (negExtra[chave] ?? "");
  i.addEventListener("input", () => { negExtra[chave] = numero ? numeroBR(i.value) : i.value.trim(); });
  return i;
}
function seletor(chave, opcoes, aoMudar) {
  const s = document.createElement("select");
  s.id = "negX_" + chave;
  Object.entries(opcoes).forEach(([v, t]) => { const o = document.createElement("option"); o.value = v; o.textContent = t; s.appendChild(o); });
  if (!negExtra[chave] || !opcoes[negExtra[chave]]) negExtra[chave] = Object.keys(opcoes)[0];
  s.value = negExtra[chave];
  s.addEventListener("change", () => { negExtra[chave] = s.value; aoMudar?.(); });
  return s;
}
function marcas(chave, opcoes, aoMudar, alvo = negExtra) {
  const box = document.createElement("div");
  box.className = "marcas";
  const atual = new Set(Array.isArray(alvo[chave]) ? alvo[chave] : []);
  Object.entries(opcoes).forEach(([v, t]) => {
    const l = document.createElement("label");
    l.className = "marca-op";
    const c = document.createElement("input");
    c.type = "checkbox"; c.checked = atual.has(v);
    l.classList.toggle("on", c.checked);
    c.addEventListener("change", () => { c.checked ? atual.add(v) : atual.delete(v); l.classList.toggle("on", c.checked); alvo[chave] = Object.keys(opcoes).filter((k) => atual.has(k)); aoMudar?.(); });
    l.append(c, document.createTextNode(t));
    box.appendChild(l);
  });
  return box;
}
// Áreas de atuação dos Freelances: escolhidas em cima (a 1ª é a principal), busca e grupos que abrem e fecham.
const MAX_AREAS = 6;
let areasBusca = "", areasAbertos = null;
function seletorAreas() {
  const box = el("div", "campo areas");
  const cats = negExtra.categorias;
  const nomeArea = (k) => (k === "outros" ? (negExtra.categoriaPersonalizada || "").trim() || "Outra" : CATS_NEGOCIO.servicos[k] || k);
  if (!areasAbertos) areasAbertos = new Set(GRUPOS_SERV.filter((g) => cats.some((k) => k in g.areas)).map((g) => g.nome));
  const mudar = (k) => {
    const i = cats.indexOf(k);
    if (i >= 0) cats.splice(i, 1);
    else if (cats.length >= MAX_AREAS) { toast(`Escolha até ${MAX_AREAS} áreas. Tire uma para marcar outra.`); return; }
    else cats.push(k);
    montarExtras();
  };
  const cab = el("div", "areas-cab");
  cab.append(el("label", null, "Áreas de atuação"), el("span", "areas-conta" + (cats.length ? " on" : ""), `${cats.length} de ${MAX_AREAS}`));
  box.appendChild(cab);

  // Escolhidas: a primeira é a principal (aparece no cartão); tocar numa a torna principal.
  const esc = el("div", "areas-escolhidas");
  if (!cats.length) esc.appendChild(el("p", "areas-vazio", "Nenhuma área ainda. Escolha abaixo o que você faz."));
  cats.forEach((k, i) => {
    const c = el("div", "area-esc" + (i === 0 ? " principal" : ""));
    const b = el("button", "area-esc-nome"); b.type = "button";
    b.append(el("span", null, nomeArea(k)));
    if (i === 0) b.appendChild(el("small", null, "Principal"));
    else b.setAttribute("aria-label", `Tornar ${nomeArea(k)} a área principal`);
    b.addEventListener("click", () => { if (i) { cats.splice(i, 1); cats.unshift(k); montarExtras(); } });
    const x = el("button", "area-esc-x"); x.type = "button"; x.setAttribute("aria-label", `Tirar ${nomeArea(k)}`);
    x.appendChild(icone("fechar", "i xs"));
    x.addEventListener("click", () => mudar(k));
    c.append(b, x);
    esc.appendChild(c);
  });
  box.appendChild(esc);
  if (cats.length > 1) box.appendChild(el("div", "ajuda", "A principal aparece no seu cartão. Toque em outra para torná-la principal."));

  const busca = document.createElement("input");
  busca.type = "search"; busca.className = "areas-busca"; busca.id = "negAreasBusca";
  busca.placeholder = "Buscar: eletricista, aulas, fotógrafo..."; busca.value = areasBusca; busca.autocomplete = "off";
  const lista = el("div", "areas-grupos");
  const op = (k, nome) => {
    const l = el("label", "marca-op" + (cats.includes(k) ? " on" : ""));
    const c = document.createElement("input"); c.type = "checkbox"; c.checked = cats.includes(k);
    c.addEventListener("change", () => mudar(k));
    l.append(c, document.createTextNode(nome));
    return l;
  };
  const pintarLista = () => {
    lista.replaceChildren();
    const q = semAcento(areasBusca);
    if (q) {
      const achou = Object.keys(PALAVRAS_SERV).filter((k) => semAcento(CATS_NEGOCIO.servicos[k] + " " + PALAVRAS_SERV[k]).includes(q));
      const m = el("div", "marcas");
      achou.forEach((k) => m.appendChild(op(k, CATS_NEGOCIO.servicos[k])));
      m.appendChild(op("outros", achou.length ? "Outra (escrever)" : `Não achou? Escrever "${areasBusca.trim().slice(0, 30)}"`));
      if (!achou.length && !cats.includes("outros")) m.lastChild.querySelector("input").addEventListener("change", () => { negExtra.categoriaPersonalizada = areasBusca.trim().slice(0, 30); areasBusca = ""; }, { capture: true });
      lista.appendChild(m);
      return;
    }
    GRUPOS_SERV.forEach((g) => {
      const n = cats.filter((k) => k in g.areas).length;
      const d = document.createElement("details");
      d.className = "area-grupo"; d.open = areasAbertos.has(g.nome);
      d.addEventListener("toggle", () => { d.open ? areasAbertos.add(g.nome) : areasAbertos.delete(g.nome); });
      const sm = document.createElement("summary");
      sm.append(el("span", null, g.nome), el("small", n ? "on" : "", n ? `${n} ${n === 1 ? "escolhida" : "escolhidas"}` : `${Object.keys(g.areas).length} áreas`));
      const m = el("div", "marcas");
      Object.entries(g.areas).forEach(([k, [nome]]) => m.appendChild(op(k, nome)));
      d.append(sm, m);
      lista.appendChild(d);
    });
    const outra = el("div", "marcas area-outra");
    outra.appendChild(op("outros", "Outra (escrever)"));
    lista.appendChild(outra);
  };
  busca.addEventListener("input", () => { areasBusca = busca.value; pintarLista(); });
  pintarLista();
  box.append(busca, lista);
  if (cats.includes("outros")) box.appendChild(campo(CAT_PROPRIA.servicos[0], entrada("categoriaPersonalizada", { placeholder: CAT_PROPRIA.servicos[1], max: 30 }), CAT_PROPRIA.servicos[2]));
  box.appendChild(el("div", "ajuda", "Você aparece no filtro de cada área escolhida."));
  return box;
}
function secao(titulo, dica) {
  const s = document.createElement("div");
  s.className = "neg-secao";
  const h = document.createElement("h3"); h.textContent = titulo; s.appendChild(h);
  if (dica) { const p = document.createElement("p"); p.textContent = dica; s.appendChild(p); }
  return s;
}
function grade(classe, ...filhos) { const g = document.createElement("div"); g.className = "grade-campos " + (classe || ""); g.append(...filhos); return g; }

let escolhaFoto = null; // callback do seletor de arquivo compartilhado
function pedirFoto(opcoes, aoEscolher) { escolhaFoto = { opcoes, aoEscolher }; $("negArquivoExtra").click(); }
$("negArquivoExtra").addEventListener("change", async () => {
  const arquivo = $("negArquivoExtra").files?.[0];
  $("negArquivoExtra").value = "";
  if (!arquivo || !escolhaFoto) return;
  try {
    const d = await editarImagem(arquivo, escolhaFoto.opcoes);
    if (d) escolhaFoto.aoEscolher(d);
  } catch (e) { toast(erroAmigavel(e)); }
});

function montarExtras() {
  const box = $("negExtras");
  box.replaceChildren();
  const t = negTipo;
  const cfg = CONFIG_EXTRAS[t];
  const info = secaoDobra({ servicos: "Áreas e atendimento", imoveis: "Você como anunciante", saude: "Profissão e atendimento", delivery: "Categoria e entrega" }[t] || "Categoria e atendimento", "detalhes");
  // Campos opcionais ficam recolhidos: o formulário continua simples.
  const mais = document.createElement("details");
  mais.className = "neg-mais";
  mais.open = negMaisAberto;
  mais.addEventListener("toggle", () => { negMaisAberto = mais.open; });
  const sumMais = document.createElement("summary");
  sumMais.append(document.createTextNode("Mais detalhes (opcional)"), Object.assign(document.createElement("small"), { textContent: { servicos: "região, experiência, diferenciais e pagamento", delivery: "formas de pagamento", lojinha: "formas de pagamento", saude: "público, idiomas, formação e acessibilidade", automotivo: "região, experiência, diferenciais e pagamento" }[t] || "" }));
  mais.appendChild(sumMais);
  if (t === "servicos") {
    // Várias profissões: cada área de atuação aparece no filtro da página.
    if (!Array.isArray(negExtra.categorias) || !negExtra.categorias.length) negExtra.categorias = negExtra.categoria ? [negExtra.categoria] : [];
    negExtra.categorias = negExtra.categorias.filter((k) => k in CATS_NEGOCIO.servicos).slice(0, MAX_AREAS);
    info.appendChild(seletorAreas());
    if (negExtra.categorias.includes("transporte")) {
      const mot = document.createElement("div");
      mot.className = "neg-bloco";
      const t2 = document.createElement("strong"); t2.textContent = "Motorista";
      mot.append(t2,
        campo("Categorias da CNH", marcas("cnh", { A: "A · moto", B: "B · carro", C: "C · caminhão", D: "D · ônibus", E: "E · carreta" })),
        campo("Veículo (opcional)", entrada("veiculo", { placeholder: "Ex.: Fiorino, van 15 lugares, moto", max: 60 })));
      info.appendChild(mot);
    }
    info.appendChild(campo("A partir de (R$)", entrada("precoDesde", { numero: true, placeholder: "80" }), "O menor preço que você cobra."));
    info.appendChild(campo("Como você atende", marcas("atendimento", { domicilio: "Vou até o cliente", local: "No meu local", online: "Online" })));
    mais.appendChild(grade("", campo("Região que atende", entrada("regiao", { placeholder: "Ex.: Ilha toda, Continente", max: 80 })), campo("Anos de experiência", entrada("experiencia", { numero: true, placeholder: "5", max: 3 }))));
    mais.appendChild(campo("Diferenciais", marcas("diferenciais", DIFERENCIAIS_SERV), "Aparecem em destaque no seu perfil."));
    mais.appendChild(campo("Formas de pagamento", marcas("pagamentos", { pix: "Pix", credito: "Crédito", debito: "Débito", dinheiro: "Dinheiro" })));
  } else if (t === "automotivo") {
    info.appendChild(campo("Categoria", seletor("categoria", CATS_NEGOCIO.automotivo, () => montarExtras()), "Define em qual filtro do Automotivo você aparece"));
    if (negExtra.categoria === "outros") info.appendChild(campo(CAT_PROPRIA.automotivo[0], entrada("categoriaPersonalizada", { placeholder: CAT_PROPRIA.automotivo[1], max: 30 }), CAT_PROPRIA.automotivo[2]));
    info.appendChild(campo("A partir de (R$)", entrada("precoDesde", { numero: true, placeholder: "80" }), "O menor preço que você cobra."));
    info.appendChild(campo("Como você atende", marcas("atendimento", MODOS_AUTO)));
    mais.appendChild(grade("", campo("Região que atende", entrada("regiao", { placeholder: "Ex.: Grande Florianópolis", max: 80 })), campo("Anos de experiência", entrada("experiencia", { numero: true, placeholder: "10", max: 3 }))));
    mais.appendChild(campo("Diferenciais", marcas("diferenciais", DIFERENCIAIS_AUTO), "Aparecem em destaque no seu perfil."));
    mais.appendChild(campo("Formas de pagamento", marcas("pagamentos", { pix: "Pix", credito: "Crédito", debito: "Débito", dinheiro: "Dinheiro" })));
  } else if (t === "saude") {
    montarSaude(info, mais);
  } else if (t === "imoveis") {
    info.appendChild(grade("", campo("Você é", seletor("tipoAnunciante", { proprietario: "Proprietário(a)", corretor: "Corretor(a)", imobiliaria: "Imobiliária" })), campo("CRECI (se tiver)", entrada("creci", { placeholder: "Ex.: 12345-J", max: 20 }))));
  } else {
    info.appendChild(campo("Categoria", seletor("categoria", CATS_NEGOCIO[t], () => montarExtras()), "Define em qual filtro da página você aparece"));
    if (negExtra.categoria === "outros") info.appendChild(campo(CAT_PROPRIA[t][0], entrada("categoriaPersonalizada", { placeholder: CAT_PROPRIA[t][1], max: 30 }), CAT_PROPRIA[t][2]));
  }
  if (t === "delivery") {
    info.appendChild(grade("quatro",
      campo("Entrega mín. (min)", entrada("tempoMin", { numero: true, placeholder: "30", max: 4 })),
      campo("Entrega máx. (min)", entrada("tempoMax", { numero: true, placeholder: "50", max: 4 })),
      campo("Taxa (R$)", entrada("taxaEntrega", { numero: true, placeholder: "0 = grátis" })),
      campo("Pedido mín. (R$)", entrada("pedidoMinimo", { numero: true, placeholder: "20" }))));
    if (!Array.isArray(negExtra.opcoesEntrega)) negExtra.opcoesEntrega = ["entrega"];
    info.appendChild(campo("Como o cliente recebe", marcas("opcoesEntrega", { entrega: "Entrega", retirada: "Retirada no local" })));
    mais.appendChild(campo("Formas de pagamento", marcas("pagamentos", PAGAMENTOS)));
  }
  if (t === "lojinha") {
    info.appendChild(campo("Formas de receber", marcas("entrega", { entrega: "Entrega", retirada: "Retirada" })));
    mais.appendChild(campo("Formas de pagamento", marcas("pagamentos", { pix: "Pix", credito: "Crédito", debito: "Débito", dinheiro: "Dinheiro" })));
  }
  if (mais.children.length > 1) info.appendChild(mais);
  box.appendChild(info._sec);

  if (t === "imoveis") {
    // Vários imóveis: cada um é um anúncio com fotos e dados próprios.
    const sec = secaoDobra("Meus imóveis", "imoveis");
    const lista = document.createElement("div");
    lista.className = "neg-anuncios";
    lista.textContent = "Carregando...";
    const add = document.createElement("button");
    add.type = "button"; add.className = "btn pri mini neg-add";
    add.append(icone("mais", "i xs"), document.createTextNode("Anunciar imóvel"));
    add.addEventListener("click", async () => { if (await exigirVerificacao()) abrirFormAnuncio(null); });
    sec.append(lista, add);
    if (semPlano()) sec.appendChild(notaPlus(`No perfil grátis, aparece ${LIMITES_GRATIS.anuncios} anúncio (o mais antigo). Com o Plus, todos.`));
    box.appendChild(sec._sec);
    pintarMeusAnuncios(lista);
  }

  if (cfg.fotos) {
    const sec = secaoDobra(cfg.fotos.titulo, "fotos", cfg.fotos.max > 1 ? "A primeira é a principal." : "");
    const fotos = document.createElement("div");
    fotos.className = "neg-fotos";
    const pintar = () => {
      fotos.replaceChildren();
      negExtra.fotos.forEach((f, i) => {
        const d = document.createElement("div");
        d.className = "neg-foto";
        d.style.backgroundImage = `url("${urlSegura(f)}")`;
        const x = document.createElement("button");
        x.type = "button"; x.className = "x"; x.setAttribute("aria-label", "Remover foto");
        x.appendChild(icone("fechar", "i xs"));
        x.addEventListener("click", () => { negExtra.fotos.splice(i, 1); pintar(); });
        d.appendChild(x);
        if (semPlano() && i >= LIMITES_GRATIS.fotos) { d.classList.add("so-plano"); d.appendChild(el("span", "ng-so-plus", "PLUS")); }
        fotos.appendChild(d);
      });
      if (semPlano()) fotos.appendChild(notaPlus(`No perfil grátis, os clientes veem ${LIMITES_GRATIS.fotos} foto. Com o Plus, até ${cfg.fotos.max}.`));
      if (negExtra.fotos.length < cfg.fotos.max) {
        const add = document.createElement("button");
        add.type = "button"; add.className = "neg-foto add"; add.setAttribute("aria-label", "Adicionar foto");
        add.appendChild(icone("mais", "i"));
        add.addEventListener("click", () => pedirFoto({ titulo: cfg.fotos.titulo, proporcao: cfg.fotos.proporcao, larguraSaida: 1080, qualidade: 0.72, limiteBytes: 170000 }, (d) => { negExtra.fotos.push(d); pintar(); }));
        fotos.appendChild(add);
      }
    };
    pintar();
    sec.appendChild(fotos);
    box.appendChild(sec._sec);
  }

  if (cfg.itens) {
    const c = cfg.itens;
    const sec = secaoDobra(c.titulo, "itens", c.dica);
    const lista = document.createElement("div");
    lista.className = "neg-itens";
    const addBtn = document.createElement("button");
    addBtn.type = "button"; addBtn.className = "btn sec mini neg-add";
    addBtn.append(icone("mais", "i xs"), document.createTextNode("Adicionar"));
    const pintar = () => {
      lista.replaceChildren();
      negExtra.itens.forEach((it, i) => {
        const linha = document.createElement("div");
        linha.className = "neg-item" + (c.foto ? "" : " sem-foto");
        if (c.foto) {
          const ft = document.createElement("button");
          ft.type = "button"; ft.className = "ft"; ft.setAttribute("aria-label", "Foto do item");
          if (urlSegura(it.foto)) ft.style.backgroundImage = `url("${it.foto}")`; else ft.appendChild(icone("camera", "i s"));
          ft.addEventListener("click", () => pedirFoto({ titulo: c.titulo, proporcao: c.proporcao, larguraSaida: 480, qualidade: 0.72, limiteBytes: 60000 }, (d) => { it.foto = d; pintar(); }));
          linha.appendChild(ft);
        }
        const nome = document.createElement("input");
        nome.placeholder = c.rotulo; nome.maxLength = LIMITE_NOME.item; nome.value = it.nome || ""; const antes = nome.value; nome.addEventListener("blur", () => { const a = arrumarNome(nome.value); if (a !== nome.value && nome.value !== antes) { nome.value = a; it.nome = a; } });
        nome.addEventListener("input", () => { it.nome = nome.value.trim(); });
        // Serviços com mais de uma área: cada serviço diz a qual área pertence.
        if (t === "servicos" && (negExtra.categorias || []).length > 1) {
          const sel = document.createElement("select");
          sel.className = "area-item"; sel.setAttribute("aria-label", "Área do serviço");
          negExtra.categorias.forEach((k) => { const o = document.createElement("option"); o.value = k; o.textContent = k === "outros" ? negExtra.categoriaPersonalizada || "Outra" : CATS_NEGOCIO.servicos[k]; sel.appendChild(o); });
          if (!negExtra.categorias.includes(it.categoria)) it.categoria = negExtra.categorias[0];
          sel.value = it.categoria;
          sel.addEventListener("change", () => { it.categoria = sel.value; });
          linha.classList.add("com-area");
          linha.appendChild(sel);
        }
        const preco = document.createElement("input");
        preco.className = "preco"; preco.placeholder = "R$"; preco.inputMode = "decimal"; preco.maxLength = 12; preco.value = mostrarNumero(it.preco);
        preco.addEventListener("input", () => { it.preco = numeroBR(preco.value); });
        const rm = document.createElement("button");
        rm.type = "button"; rm.className = "rm"; rm.setAttribute("aria-label", "Remover");
        rm.appendChild(icone("lixo", "i s"));
        rm.addEventListener("click", () => { negExtra.itens.splice(i, 1); pintar(); });
        linha.append(nome, preco, rm);
        linha.appendChild(detalhesItem(t, it));
        // Lojinha: quantas unidades tem. Com 1 unidade, ao vender o produto sai da loja.
        if (t === "lojinha") {
          const est = document.createElement("label");
          est.className = "estoque-item";
          const inp = document.createElement("input");
          inp.type = "number"; inp.min = "0"; inp.max = "9999"; inp.inputMode = "numeric"; inp.placeholder = "sem limite";
          inp.value = Number.isInteger(it.estoque) ? String(it.estoque) : "";
          inp.addEventListener("input", () => { const v = parseInt(inp.value, 10); it.estoque = Number.isInteger(v) && v >= 0 ? Math.min(v, 9999) : null; });
          const um = document.createElement("button");
          um.type = "button"; um.className = "chip-um"; um.textContent = "Peça única";
          um.addEventListener("click", () => { it.estoque = 1; inp.value = "1"; });
          est.append(document.createTextNode("Estoque"), inp, document.createTextNode("unid."), um);
          linha.appendChild(est);
        }
        if (semPlano() && i >= LIMITES_GRATIS.itens) { linha.classList.add("so-plano"); linha.appendChild(el("span", "ng-so-plus", "PLUS")); }
        lista.appendChild(linha);
      });
      addBtn.hidden = negExtra.itens.length >= c.max;
      if (semPlano() && negExtra.itens.length >= LIMITES_GRATIS.itens) lista.appendChild(notaPlus(`No perfil grátis, os clientes veem os ${LIMITES_GRATIS.itens} primeiros e pedem pelo chat ou WhatsApp. Com o Plus, até ${c.max}, com pedidos pelo Help Floripa.`));
    };
    addBtn.addEventListener("click", () => { negExtra.itens.push({ nome: "", preco: null, foto: "" }); pintar(); lista.lastChild?.querySelector("input")?.focus(); });
    pintar();
    sec.append(lista, addBtn);
    box.appendChild(sec._sec);
  }
  pintarVals();
}
// ---------- Saúde: profissão, registro no conselho, especialidades, como atende, convênios e valor ----------
// Tudo fica em negExtra.saude (vai inteiro para negocios.saude); a profissão também vira a `categoria` (filtros).
function montarSaude(info, mais) {
  const sd = negExtra.saude = (negExtra.saude && typeof negExtra.saude === "object") ? negExtra.saude : {};
  if (!PROFISSOES_SAUDE[sd.profissao]) sd.profissao = "medico";
  ["especialidades", "modalidades", "convenios", "publico", "idiomas"].forEach((k) => { if (!Array.isArray(sd[k])) sd[k] = []; });
  if (sd.particular === undefined) sd.particular = true;
  const prof = PROFISSOES_SAUDE[sd.profissao];
  const opsProf = Object.fromEntries(Object.entries(PROFISSOES_SAUDE).map(([k, p]) => [k, p.nome]));
  const sel = document.createElement("select"); sel.id = "negX_profissao";
  Object.entries(opsProf).forEach(([v, t]) => { const o = document.createElement("option"); o.value = v; o.textContent = t; sel.appendChild(o); });
  sel.value = sd.profissao;
  sel.addEventListener("change", () => { sd.profissao = sel.value; sd.especialidades = []; sd.publico = []; montarExtras(); });
  info.appendChild(campo("Profissão", sel, "Define em qual filtro da página de Saúde você aparece."));
  if (sd.profissao === "outros") {
    const o = document.createElement("input"); o.id = "negX_profissaoOutra"; o.maxLength = 40; o.placeholder = "Ex.: Acupunturista, Doula, Podólogo"; o.value = sd.profissaoOutra || "";
    o.addEventListener("input", () => { sd.profissaoOutra = o.value.replace(/\s+/g, " ").trim(); });
    info.appendChild(campo("Qual é a sua profissão?", o, "Aparece no seu perfil e vira um filtro próprio em Saúde."));
  }
  // Registro no conselho: número + estado (e RQE para médico especialista).
  const cons = conselhoDe(sd);
  const bloco = el("div", "neg-bloco neg-registro");
  const t2 = el("strong", null, cons ? `Registro no ${cons}` : "Registro profissional (se tiver)");
  const reg = document.createElement("input"); reg.id = "negX_registro"; reg.maxLength = 20; reg.inputMode = "text"; reg.placeholder = cons === "COREN" ? "Ex.: 123456-TE" : "Ex.: 12345"; reg.value = sd.registro || "";
  reg.addEventListener("input", () => { sd.registro = reg.value.replace(/[^0-9A-Za-z./ -]/g, "").trim(); });
  const uf = document.createElement("select"); uf.id = "negX_registroUf";
  ["", ...UFS].forEach((u) => { const o = document.createElement("option"); o.value = u; o.textContent = u || "UF"; uf.appendChild(o); });
  uf.value = sd.registroUf || "SC";
  if (!sd.registroUf) sd.registroUf = "SC";
  uf.addEventListener("change", () => { sd.registroUf = uf.value; });
  const g = grade("", campo("Número", reg), campo("Estado", uf));
  bloco.append(t2, g);
  if (prof.rqe) {
    const rqe = document.createElement("input"); rqe.id = "negX_rqe"; rqe.maxLength = 12; rqe.placeholder = "Ex.: 6789"; rqe.value = sd.rqe || "";
    rqe.addEventListener("input", () => { sd.rqe = rqe.value.replace(/[^0-9A-Za-z./-]/g, "").trim(); });
    bloco.appendChild(campo("RQE (especialista, opcional)", rqe));
  }
  const avReg = el("p", "neg-aviso-saude");
  avReg.textContent = cons ? `O número aparece no seu perfil com o link para o site do ${cons === "CRM" ? "CFM" : "conselho"}. Informar registro que não é seu é crime e leva ao banimento da conta.` : "Se a sua profissão não tem conselho, deixe em branco e conte sua formação em \"Mais detalhes\".";
  bloco.appendChild(avReg);
  info.appendChild(bloco);
  // Especialidades: sugestões da profissão (toque para marcar) + escrever outra. Até 6.
  const esp = el("div", "campo");
  const lE = document.createElement("label"); lE.textContent = "Especialidades e áreas de atuação"; esp.appendChild(lE);
  const chips = el("div", "marcas");
  const pintarEsp = () => {
    chips.replaceChildren();
    [...new Set([...prof.esp, ...sd.especialidades])].forEach((e) => {
      const l = document.createElement("label"); l.className = "marca-op";
      const c = document.createElement("input"); c.type = "checkbox"; c.checked = sd.especialidades.includes(e);
      l.classList.toggle("on", c.checked);
      c.addEventListener("change", () => {
        if (c.checked && sd.especialidades.length >= 6) { c.checked = false; toast("Escolha até 6 especialidades."); return; }
        sd.especialidades = c.checked ? [...sd.especialidades, e] : sd.especialidades.filter((x) => x !== e);
        l.classList.toggle("on", c.checked);
      });
      l.append(c, document.createTextNode(e));
      chips.appendChild(l);
    });
  };
  pintarEsp();
  const outra = document.createElement("input"); outra.id = "negX_espOutra"; outra.maxLength = 40; outra.placeholder = "Escrever outra e tocar em Adicionar";
  const add = el("button", "btn sec mini", "Adicionar"); add.type = "button";
  add.addEventListener("click", () => {
    const v = outra.value.replace(/\s+/g, " ").trim().slice(0, 40);
    if (v.length < 2) return;
    if (sd.especialidades.length >= 6) { toast("Escolha até 6 especialidades."); return; }
    if (!sd.especialidades.includes(v)) sd.especialidades.push(v);
    outra.value = ""; pintarEsp();
  });
  const linhaOutra = el("div", "neg-esp-outra"); linhaOutra.append(outra, add);
  esp.append(chips, linhaOutra);
  info.appendChild(esp);
  // Como atende, valor e convênios.
  info.appendChild(campo("Como você atende", marcas("modalidades", MODALIDADES_SAUDE, null, sd)));
  const valor = document.createElement("input"); valor.id = "negX_valorConsulta"; valor.inputMode = "decimal"; valor.maxLength = 10; valor.placeholder = "250"; valor.value = mostrarNumero(sd.valorConsulta);
  valor.addEventListener("input", () => { sd.valorConsulta = numeroBR(valor.value); });
  const dur = document.createElement("input"); dur.id = "negX_duracao"; dur.inputMode = "numeric"; dur.maxLength = 3; dur.placeholder = "50"; dur.value = sd.duracao ?? "";
  dur.addEventListener("input", () => { const v = parseInt(dur.value, 10); sd.duracao = Number.isInteger(v) && v > 0 ? Math.min(v, 600) : null; });
  info.appendChild(grade("", campo(ehVet(sd) ? "Consulta veterinária (R$)" : "Valor da consulta (R$)", valor), campo("Duração (min)", dur)));
  const part = el("label", "marca-op linha"); const pc = document.createElement("input"); pc.type = "checkbox"; pc.checked = !!sd.particular;
  part.classList.toggle("on", pc.checked);
  pc.addEventListener("change", () => { sd.particular = pc.checked; part.classList.toggle("on", pc.checked); });
  part.append(pc, document.createTextNode("Atendo particular"));
  const conv = el("div", "campo");
  const lC = document.createElement("label"); lC.textContent = "Convênios que aceita"; conv.appendChild(lC);
  conv.append(part, marcas("convenios", Object.fromEntries(CONVENIOS.map((c) => [c, c])), null, sd));
  info.appendChild(conv);
  // Mais detalhes: público, idiomas, formação e acessibilidade.
  const pub = ehVet(sd) ? PUBLICO_VET : PUBLICO_SAUDE;
  mais.appendChild(campo(ehVet(sd) ? "Animais que atende" : "Público que atende", marcas("publico", pub, null, sd)));
  mais.appendChild(campo("Idiomas", marcas("idiomas", Object.fromEntries(IDIOMAS.map((c) => [c, c])), null, sd)));
  const form = document.createElement("input"); form.id = "negX_formacao"; form.maxLength = 200; form.placeholder = "Ex.: Medicina UFSC · Residência em Pediatria HU"; form.value = sd.formacao || "";
  form.addEventListener("input", () => { sd.formacao = form.value.replace(/\s+/g, " ").trim(); });
  mais.appendChild(campo("Formação", form));
  const ac = el("label", "marca-op linha"); const acc = document.createElement("input"); acc.type = "checkbox"; acc.checked = !!sd.acessivel;
  ac.classList.toggle("on", acc.checked);
  acc.addEventListener("change", () => { sd.acessivel = acc.checked; ac.classList.toggle("on", acc.checked); });
  ac.append(acc, document.createTextNode("Local de atendimento com acessibilidade"));
  mais.appendChild(ac);
  mais.appendChild(el("p", "neg-aviso-saude", "Siga o código de ética da sua profissão na divulgação: nada de \"antes e depois\", promessa de resultado ou preço como chamariz."));
}
// O mapa `saude` que vai para o perfil (só o que as regras aceitam, já limpo).
function saudeParaSalvar(sd) {
  const txt = (v, m) => String(v || "").replace(/[\n\r]+/g, " ").trim().slice(0, m);
  const lista = (v, m, max) => (Array.isArray(v) ? v : []).map((x) => txt(x, m)).filter(Boolean).slice(0, max);
  const pub = ehVet(sd) ? PUBLICO_VET : PUBLICO_SAUDE;
  return {
    profissao: sd.profissao, profissaoOutra: sd.profissao === "outros" ? txt(sd.profissaoOutra, 40) : "",
    especialidades: lista(sd.especialidades, 40, 6),
    registro: txt(sd.registro, 20).replace(/[^0-9A-Za-z./ -]/g, ""), registroUf: UFS.includes(sd.registroUf) ? sd.registroUf : "",
    rqe: PROFISSOES_SAUDE[sd.profissao]?.rqe ? txt(sd.rqe, 12).replace(/[^0-9A-Za-z./-]/g, "") : "",
    modalidades: (sd.modalidades || []).filter((k) => MODALIDADES_SAUDE[k]),
    convenios: lista(sd.convenios, 30, 15), particular: !!sd.particular,
    valorConsulta: Number(sd.valorConsulta) > 0 ? Math.min(Math.round(Number(sd.valorConsulta) * 100) / 100, 100000) : null,
    duracao: Number.isInteger(sd.duracao) && sd.duracao > 0 ? Math.min(sd.duracao, 600) : null,
    publico: (sd.publico || []).filter((k) => pub[k]), idiomas: lista(sd.idiomas, 20, 7),
    acessivel: !!sd.acessivel, formacao: txt(sd.formacao, 200)
  };
}
// Detalhes de cada item (abre e fecha): muda conforme o tipo do negócio.
function detalhesItem(t, it) {
  const det = document.createElement("details");
  det.className = "item-det";
  const sum = document.createElement("summary");
  sum.textContent = { servicos: "Detalhes do serviço", automotivo: "Detalhes do serviço", delivery: "Seção e descrição", lojinha: "Detalhes do produto", saude: "Duração e o que inclui" }[t] || "Detalhes";
  det.appendChild(sum);
  const corpo = document.createElement("div");
  corpo.className = "item-det-corpo";
  const txt = (chave, rotulo, { placeholder = "", max = 60, area = false, lista = null } = {}) => {
    const i = document.createElement(area ? "textarea" : "input");
    i.maxLength = max; i.placeholder = placeholder;
    const v = it[chave];
    i.value = Array.isArray(v) ? v.join(", ") : (v ?? "");
    if (lista) { i.setAttribute("list", lista); }
    i.addEventListener("input", () => { it[chave] = i.value; });
    const c = document.createElement("label"); c.className = "mini-campo";
    c.append(document.createTextNode(rotulo), i);
    return c;
  };
  const sel = (chave, rotulo, opcoes) => {
    const s = document.createElement("select");
    Object.entries(opcoes).forEach(([v, tx]) => { const o = document.createElement("option"); o.value = v; o.textContent = tx; s.appendChild(o); });
    if (!(it[chave] in opcoes)) it[chave] = Object.keys(opcoes)[0];
    s.value = it[chave];
    s.addEventListener("change", () => { it[chave] = s.value; });
    const c = document.createElement("label"); c.className = "mini-campo";
    c.append(document.createTextNode(rotulo), s);
    return c;
  };
  const num = (chave, rotulo, placeholder) => {
    const i = document.createElement("input");
    i.inputMode = "decimal"; i.placeholder = placeholder; i.maxLength = 12; i.value = mostrarNumero(it[chave]);
    i.addEventListener("input", () => { it[chave] = numeroBR(i.value); });
    const c = document.createElement("label"); c.className = "mini-campo";
    c.append(document.createTextNode(rotulo), i);
    return c;
  };
  if (t === "servicos" || t === "automotivo") {
    corpo.append(
      sel("unidade", "Como cobra", UNIDADES_SERV),
      txt("duracao", "Duração média", { placeholder: "Ex.: 2 horas", max: 30 }),
      txt("descricao", "O que está incluso", { placeholder: "Ex.: até 3 cômodos, material incluso", max: 160, area: true }));
    corpo.classList.add("dois");
  } else if (t === "saude") {
    corpo.append(
      txt("duracao", "Duração", { placeholder: "Ex.: 50 min", max: 30 }),
      txt("descricao", "O que inclui", { placeholder: "Ex.: avaliação, pedido de exames e retorno em 30 dias", max: 160, area: true }));
    corpo.classList.add("dois");
  } else if (t === "delivery") {
    if (!document.getElementById("secoesCardapio")) {
      const dl = document.createElement("datalist"); dl.id = "secoesCardapio";
      SECOES_CARDAPIO.forEach((x) => { const o = document.createElement("option"); o.value = x; dl.appendChild(o); });
      document.body.appendChild(dl);
    }
    corpo.append(
      txt("secao", "Seção do cardápio", { placeholder: "Ex.: Lanches", max: 24, lista: "secoesCardapio" }),
      num("precoAntigo", "Preço antes (promoção)", "R$"),
      txt("descricao", "Descrição / ingredientes", { placeholder: "Ex.: pão brioche, 180 g de carne, cheddar, bacon", max: 160, area: true }));
    corpo.classList.add("dois");
  } else if (t === "lojinha") {
    corpo.append(
      sel("condicao", "Estado", CONDICAO),
      txt("marca", "Marca", { placeholder: "Ex.: Nike", max: 30 }),
      num("precoAntigo", "Preço antes (promoção)", "R$"),
      txt("tamanhos", "Tamanhos (separe por vírgula)", { placeholder: "P, M, G  ou  37, 38, 39", max: 80 }),
      txt("cores", "Cores (separe por vírgula)", { placeholder: "Preto, Branco", max: 80 }),
      txt("descricao", "Descrição", { placeholder: "Conte como é o produto", max: 300, area: true }),
      txt("ficha", "Ficha técnica (uma por linha)", { placeholder: "Material: Algodão\nMedidas: 70 x 50 cm\nPeso: 200 g", max: 500, area: true }));
    corpo.classList.add("dois");
  }
  det.appendChild(corpo);
  if (t === "lojinha" || t === "automotivo") det.insertBefore(blocoVeiculoItem(it, det), corpo);
  return det;
}
// Carro ou moto à venda (18/11/2026, pedido do dono): a placa é obrigatória e fica OCULTA (só o hash vai para o índice
// veiculos_venda, que cruza com as ocorrências de roubo/furto). No anúncio aparecem marca, modelo, ano e cor.
function blocoVeiculoItem(it, det) {
  if (it.veiculo && it.veiculoTipo === undefined) {
    const v = it.veiculo;
    Object.assign(it, { veiculoTipo: v.tipo || "", veiculoMarca: v.marca || "", veiculoModelo: v.modelo || "", veiculoAno: v.ano || "", veiculoCor: v.cor || "", veiculoPlaca: (dados.veiculosVenda || {})[v.ref] || "" });
  }
  const box = document.createElement("div"); box.className = "item-vei";
  const topo = document.createElement("div"); topo.className = "item-vei-topo"; topo.setAttribute("role", "radiogroup"); topo.setAttribute("aria-label", "É um carro ou moto?");
  const tit = document.createElement("span"); tit.textContent = "É um carro ou moto?";
  topo.appendChild(tit);
  const campos = document.createElement("div"); campos.className = "item-det-corpo dois item-vei-campos";
  const ops = [["", "Não"], ["carro", "Carro"], ["moto", "Moto"]].map(([v, txt]) => {
    const b = document.createElement("button"); b.type = "button"; b.className = "item-vei-op"; b.textContent = txt; b.dataset.veiculoTipo = v;
    b.addEventListener("click", () => { it.veiculoTipo = v; pintar(); });
    topo.appendChild(b); return b;
  });
  const campo = (chave, rotulo, { ph = "", max = 40, lista = "", modo = "text" } = {}) => {
    const i = document.createElement("input"); i.maxLength = max; i.placeholder = ph; i.inputMode = modo; i.value = it[chave] || ""; if (lista) i.setAttribute("list", lista);
    i.addEventListener("input", () => { it[chave] = i.value; if (chave === "veiculoPlaca") conf(); });
    const c = document.createElement("label"); c.className = "mini-campo"; c.append(document.createTextNode(rotulo), i); campos.appendChild(c); return i;
  };
  const dl = (id, itens) => { if (document.getElementById(id)) return; const d = document.createElement("datalist"); d.id = id; itens.forEach((x) => { const o = document.createElement("option"); o.value = x; d.appendChild(o); }); document.body.appendChild(d); };
  dl("negMarcasVei", [...new Set([...MARCAS.carro, ...MARCAS.moto])]); dl("negCoresVei", CORES_VEICULO);
  const placa = campo("veiculoPlaca", "Placa (obrigatória, fica oculta)", { ph: "ABC1D23", max: 8 }); placa.style.textTransform = "uppercase"; placa.autocomplete = "off";
  const dica = document.createElement("small"); dica.className = "item-vei-dica"; campos.appendChild(dica);
  campo("veiculoMarca", "Marca", { ph: "Ex.: Fiat", max: 30, lista: "negMarcasVei" });
  campo("veiculoModelo", "Modelo", { ph: "Ex.: Uno Way", max: 40 });
  campo("veiculoAno", "Ano", { ph: "2018", max: 4, modo: "numeric" });
  campo("veiculoCor", "Cor", { ph: "Ex.: Prata", max: 20, lista: "negCoresVei" });
  const conf = () => {
    const v = String(it.veiculoPlaca || "").trim();
    dica.textContent = !v ? "Ninguém vê a placa. O Help Floripa só confere se ela tem alerta de roubo ou furto." : placaOk(v) ? `Placa ${formatarPlaca(v)}: conferida na hora de salvar.` : "Confira a placa: ABC-1234 ou ABC1D23.";
    dica.className = "item-vei-dica" + (v && !placaOk(v) ? " erro" : "");
  };
  const pintar = () => {
    const v = it.veiculoTipo || "";
    ops.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.veiculoTipo === v)));
    campos.hidden = !v;
    if (v) det.open = true;
    conf();
  };
  box.append(topo, campos);
  pintar();
  return box;
}
// Índice veiculos_venda do negócio: o servidor grava os carros/motos à venda (só o hash da placa), confere as placas de
// novo e tira os que saíram (função "roubos", ação "vendas").
async function sincronizarVendas(negocioId, tipoNegocio, itensVei) {
  await acaoRoubos("vendas", { negocioId, itens: itensVei.map(({ it, placa }) => ({ placa, item: String(it.nome || "").slice(0, 60), tipo: it.veiculoTipo,
    marca: it.veiculoMarca || "", modelo: it.veiculoModelo || "", ano: it.veiculoAno || "", cor: it.veiculoCor || "" })) });
  // A placa fica só na conta do dono (para editar depois sem digitar de novo).
  if (itensVei.length) {
    const mapa = Object.fromEntries(itensVei.map(({ hash, placa }) => [hash.slice(0, 16), placa]));
    dados.veiculosVenda = { ...(dados.veiculosVenda || {}), ...mapa };
    fb.setDoc(fb.doc(fb.db, "usuarios", eu.uid), { veiculosVenda: mapa }, { merge: true }).catch(() => {});
  }
}
// Confere as placas dos carros/motos antes de salvar. Placa com alerta ativo: não deixa anunciar e o servidor avisa quem
// registrou (pista automática anônima; a autoria fica com a moderação, que vê quem tentou).
async function conferirVeiculosDoNegocio(itens, nomeNegocio) {
  const out = [];
  for (const it of itens || []) {
    if (!it.nome) continue;
    const vt = it.veiculoTipo || "";
    if (!vt && pareceVeiculo(it.nome, it.preco)) throw new Error(`“${it.nome}” parece um carro ou moto. Toque em “Detalhes”, marque Carro ou Moto e informe a placa (ela fica oculta).`);
    if (!vt) continue;
    if (!placaOk(it.veiculoPlaca)) throw new Error(`Informe a placa de “${it.nome}” (ABC-1234 ou ABC1D23). Ela não aparece no anúncio.`);
    if (!String(it.veiculoMarca || "").trim() || !String(it.veiculoModelo || "").trim()) throw new Error(`Informe a marca e o modelo de “${it.nome}”.`);
    const placa = placaMercosul(it.veiculoPlaca);
    out.push({ it, placa, hash: await hashPlaca(placa) });
  }
  if (out.length) {
    const r = await acaoRoubos("conferirPlacas", { nomeNegocio, itens: out.map(({ it, placa }) => ({ nome: String(it.nome || "").slice(0, 60), placa })) });
    if (r.bloqueados?.length) throw Object.assign(new Error(`A placa de “${r.bloqueados[0]}” tem um alerta de roubo ou furto ativo no Help Floripa, então o anúncio não pode ser publicado. Se o veículo foi recuperado, quem registrou precisa encerrar o alerta. Se você comprou este veículo, procure a polícia com o documento de compra.`), { veiculoBloqueado: true });
  }
  return out;
}
const listaTexto = (v, max = 12) => (Array.isArray(v) ? v : String(v || "").split(",")).map((x) => String(x).trim().slice(0, 20)).filter(Boolean).slice(0, max);

// ---------- anúncios de imóveis (vários por pessoa) ----------
let meusAnuncios = [], anEdit = null, anEditandoId = null;
const FINALIDADES = { aluguel: "Aluguel", venda: "Venda", temporada: "Temporada" };

async function pintarMeusAnuncios(lista) {
  try { meusAnuncios = await completarGuardados(fb, "anuncios", await buscarAnuncios(fb, eu.uid)); } catch { meusAnuncios = []; }
  lista.replaceChildren(); pintarVals();
  if (!meusAnuncios.length) {
    const p = document.createElement("p");
    p.className = "social-vazio";
    p.textContent = "Nenhum imóvel anunciado ainda.";
    lista.appendChild(p);
    return;
  }
  meusAnuncios.forEach((a) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "neg-anuncio";
    const ft = document.createElement("div");
    ft.className = "ft";
    if (urlSegura((a.fotos || [])[0])) ft.style.backgroundImage = `url("${a.fotos[0]}")`;
    const tx = document.createElement("div");
    tx.className = "tx";
    const t1 = document.createElement("strong");
    t1.textContent = nomeImovel(a);
    const t2 = document.createElement("small");
    t2.textContent = [FINALIDADES[a.finalidade], moedaBR(a.preco), a.bairro].filter(Boolean).join(" · ");
    tx.append(t1, t2);
    b.append(ft, tx, icone("lapis", "i s"));
    b.addEventListener("click", () => abrirFormAnuncio(a));
    // Um toque para tirar do ar quando fechar negócio.
    const fim = document.createElement("button");
    fim.type = "button"; fim.className = "fechado";
    const rotuloFim = a.finalidade === "venda" ? "Vendido" : "Alugado";
    fim.append(icone("check", "i s"), document.createTextNode(rotuloFim));
    fim.title = `${rotuloFim}: apagar o anúncio`;
    fim.addEventListener("click", () => concluirAnuncio(a, () => pintarMeusAnuncios(lista)));
    const linha = document.createElement("div");
    linha.className = "neg-anuncio-linha";
    linha.append(b, fim);
    lista.appendChild(linha);
  });
}
async function concluirAnuncio(a, depois) {
  const rotulo = a.finalidade === "venda" ? "vendido" : "alugado";
  if (!(await confirmarHF({ titulo: `Imóvel ${rotulo}?`, texto: `O anúncio "${nomeImovel(a)}" será apagado e sai da vitrine.`, ok: "Apagar anúncio", icone: "check" }))) return;
  try {
    await fb.deleteDoc(fb.doc(fb.db, "anuncios", a.id));
    toast(`Parabéns! Imóvel marcado como ${rotulo} e removido.`);
    depois?.();
  } catch (e) { toast("Não foi possível apagar: " + erroAmigavel(e)); }
}
const moedaBR = (v) => (Number(v) > 0 ? Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }) : "");

function abrirFormAnuncio(a) {
  if (avisarGuardado(a)) return;
  anEditandoId = a?.id || null;
  anEdit = JSON.parse(JSON.stringify({ finalidade: "aluguel", categoria: "apartamento", cidade: nomeCidade(dados.cidade), fotos: [], ...(a || {}), criadoEm: null, atualizadoEm: null }));
  // Endereço do imóvel: estado, cidade (IBGE) e bairro obrigatórios; rua, número e CEP opcionais.
  const anLocalBox = document.createElement("div");
  anLocalBox.className = "neg-local";
  const anLocalTit = document.createElement("div"); anLocalTit.className = "neg-local-tit";
  anLocalTit.append(Object.assign(document.createElement("strong"), { textContent: "Endereço do imóvel" }), Object.assign(document.createElement("small"), { textContent: "Estado, cidade e bairro aparecem no anúncio e na busca. Rua e número são opcionais: só aparecem se você preencher." }));
  const anLocalCampos = document.createElement("div");
  anLocalBox.append(anLocalTit, anLocalCampos);
  anLocal = camposEndereco(anLocalCampos, {
    campos: ["cep", "uf", "cidade", "bairro", "rua", "numero", "complemento"],
    obrigatorios: ["uf", "cidade", "bairro"],
    valor: a ? { cep: a.cep, uf: a.uf, cidade: a.cidade, cidadeIbge: a.cidadeIbge, bairro: a.bairro, rua: a.rua, numero: a.numero, complemento: a.complemento } : { uf: dados.uf, cidade: nomeCidade(dados.cidade), cidadeIbge: dados.cidadeIbge },
    dicaCep: "Opcional: o CEP preenche estado, cidade, bairro e rua"
  });
  anEdit.mobiliadoLista = anEdit.mobiliado ? ["sim"] : [];
  anEdit.caracteristicas = Array.isArray(anEdit.caracteristicas) ? anEdit.caracteristicas : [];
  anEdit.condicoes = Array.isArray(anEdit.condicoes) ? anEdit.condicoes : [];
  $("tAnuncio").textContent = a ? "Editar imóvel" : "Anunciar imóvel";
  $("anExcluir").hidden = !a;
  const corpo = $("anCorpo");
  corpo.replaceChildren();
  const ent = (chave, { numero = false, placeholder = "", max = 60, tipo = "text" } = {}) => {
    const i = document.createElement("input");
    i.type = tipo; i.placeholder = placeholder; i.maxLength = max;
    if (numero) i.inputMode = "decimal";
    i.value = numero ? mostrarNumero(anEdit[chave]) : (anEdit[chave] ?? "");
    i.addEventListener("input", () => { anEdit[chave] = numero ? numeroBR(i.value) : i.value.trim(); });
    return i;
  };
  const sel = (chave, opcoes, aoMudar) => {
    const s = document.createElement("select");
    Object.entries(opcoes).forEach(([v, t]) => { const o = document.createElement("option"); o.value = v; o.textContent = t; s.appendChild(o); });
    s.value = anEdit[chave] in opcoes ? anEdit[chave] : Object.keys(opcoes)[0];
    anEdit[chave] = s.value;
    s.addEventListener("change", () => { anEdit[chave] = s.value; aoMudar?.(); });
    return s;
  };
  // "Outro (escrever)": campo para a pessoa dizer o tipo (Chácara, Galpão...).
  const tipoProprio = campo(CAT_PROPRIA.imoveis[0], ent("categoriaPersonalizada", { placeholder: CAT_PROPRIA.imoveis[1], max: 30 }), CAT_PROPRIA.imoveis[2]);
  const mostrarTipoProprio = () => { tipoProprio.hidden = anEdit.categoria !== "outros"; };
  const desc = document.createElement("textarea");
  desc.maxLength = 800; desc.placeholder = "Diferenciais, estado do imóvel, o que está incluso, regras..."; desc.value = anEdit.descricao || "";
  desc.addEventListener("input", () => { anEdit.descricao = desc.value.trim(); });

  // Sem título, o campo vazio já mostra o nome que vai aparecer (nome-imovel.js) e acompanha tipo, quartos, área e finalidade.
  const tituloCampo = ent("titulo", { max: LIMITE_NOME.anuncio });
  const mostrarNome = () => { tituloCampo.placeholder = nomeMontado(anEdit); };
  corpo.oninput = corpo.onchange = mostrarNome;

  const fotosSec = secao("Fotos do imóvel", "Até 5 fotos. A primeira é a capa do anúncio.");
  const fotos = document.createElement("div");
  fotos.className = "neg-fotos";
  const pintarFotos = () => {
    fotos.replaceChildren();
    anEdit.fotos.forEach((f, i) => {
      const d = document.createElement("div");
      d.className = "neg-foto";
      d.style.backgroundImage = `url("${urlSegura(f)}")`;
      const x = document.createElement("button");
      x.type = "button"; x.className = "x"; x.setAttribute("aria-label", "Remover foto");
      x.appendChild(icone("fechar", "i xs"));
      x.addEventListener("click", () => { anEdit.fotos.splice(i, 1); pintarFotos(); });
      d.appendChild(x);
      fotos.appendChild(d);
    });
    if (anEdit.fotos.length < 5) {
      const add = document.createElement("button");
      add.type = "button"; add.className = "neg-foto add"; add.setAttribute("aria-label", "Adicionar foto");
      add.appendChild(icone("mais", "i"));
      add.addEventListener("click", () => pedirFoto({ titulo: "Foto do imóvel", proporcao: 4 / 3, larguraSaida: 1080, qualidade: 0.7, limiteBytes: 150000 }, (d) => { anEdit.fotos.push(d); pintarFotos(); }));
      fotos.appendChild(add);
    }
  };
  pintarFotos();
  fotosSec.appendChild(fotos);

  corpo.append(
    fotosSec,
    campo("Título do anúncio", tituloCampo),
    grade("", campo("Finalidade", sel("finalidade", FINALIDADES)), campo("Tipo de imóvel", sel("categoria", CATS_NEGOCIO.imoveis, mostrarTipoProprio))),
    tipoProprio,
    grade("", campo("Preço (R$)", ent("preco", { numero: true, placeholder: "2500" }), "Aluguel: por mês · Temporada: por diária"), campo("Condomínio (R$)", ent("condominio", { numero: true }))),
    grade("quatro",
      campo("Quartos", ent("quartos", { numero: true, max: 3 })),
      campo("Banheiros", ent("banheiros", { numero: true, max: 3 })),
      campo("Vagas", ent("vagas", { numero: true, max: 3 })),
      campo("Área (m²)", ent("area", { numero: true, max: 7 }))),
    grade("tres",
      campo("Suítes", ent("suites", { numero: true, max: 3 })),
      campo("Andar", ent("andar", { placeholder: "Térreo, 5º", max: 12 })),
      campo("IPTU (R$/mês)", ent("iptu", { numero: true }))),
    anLocalBox,
    grade("", campo("Disponível a partir de", ent("disponivel", { placeholder: "Imediato ou 10/12", max: 20 })), campo("Hóspedes (temporada)", ent("hospedes", { numero: true, max: 3 }))),
    campo("", marcas("mobiliadoLista", { sim: "Mobiliado" }, null, anEdit)),
    campo("Características", marcas("caracteristicas", CARACT_IMOVEL, null, anEdit)),
    campo("Condições", marcas("condicoes", CONDICOES_IMOVEL, null, anEdit), "Garantias do aluguel, financiamento, pets..."),
    campo("Descrição", desc)
  );
  mostrarTipoProprio(); mostrarNome();
  abrirFolha("folhaAnuncio");
}

$("anSalvar").addEventListener("click", async () => {
  const a = anEdit;
  const erroLocal = anLocal?.validar();
  if (erroLocal) { toast(erroLocal); return; }
  const l = anLocal.ler();
  const localAn = { cidade: l.cidade, uf: l.uf, cidadeIbge: l.cidadeIbge, bairro: l.bairro, rua: l.rua, numero: l.numero, complemento: l.complemento, cep: l.cep };
  const tipoProprioTx = a.categoria === "outros" ? textoCatPropria(a.categoriaPersonalizada) : "";
  if (a.categoria === "outros" && !tipoProprioTx) { toast(`Escreva o tipo do imóvel (campo "${CAT_PROPRIA.imoveis[0]}").`); return; }
  if (!Number(a.preco) && !(await confirmarHF({ titulo: "Publicar sem preço?", texto: "O anúncio vai mostrar \"Consultar\" no lugar do preço.", ok: "Publicar", icone: "info", cor: "normal" }))) return;
  const btn = $("anSalvar");
  btn.disabled = true; btn.textContent = "Publicando...";
  try {
    const ref = anEditandoId ? fb.doc(fb.db, "anuncios", anEditandoId) : fb.doc(fb.collection(fb.db, "anuncios"));
    const fotos = [];
    for (const [i, f] of (a.fotos || []).entries()) fotos.push(f.startsWith("data:") ? await salvarImagem(f, `anuncios/${eu.uid}_${ref.id}_f${i}.jpg`) : f);
    const dadosAn = {
      ativo: true, titulo: a.titulo || "", finalidade: a.finalidade, categoria: a.categoria,
      preco: a.preco ?? null, condominio: a.condominio ?? null, quartos: a.quartos ?? null, banheiros: a.banheiros ?? null,
      vagas: a.vagas ?? null, area: a.area ?? null, ...localAn,
      mobiliado: (a.mobiliadoLista || []).includes("sim"), descricao: a.descricao || "", fotos,
      suites: a.suites ?? null, andar: String(a.andar || "").slice(0, 12), iptu: a.iptu ?? null, disponivel: String(a.disponivel || "").slice(0, 20),
      hospedes: a.hospedes ?? null, caracteristicas: (a.caracteristicas || []).filter((k) => CARACT_IMOVEL[k]), condicoes: (a.condicoes || []).filter((k) => CONDICOES_IMOVEL[k]),
    };
    dadosAn.categoriaPersonalizada = tipoProprioTx || "";
    dadosAn.geo = await pontoDoEndereco(localAn, anEditandoId ? a : null);
    if (JSON.stringify(dadosAn).length > 950000) throw new Error("Fotos pesadas demais. Remova uma foto e tente de novo.");
    dadosAn.busca = buscaDoAnuncio(dadosAn);
    // O servidor confere tudo, põe o dono e as datas (functions/negocios.js).
    await acaoNegocios("anuncio", { ...(anEditandoId ? { id: anEditandoId } : {}), dados: dadosAn });
    fecharFolha("folhaAnuncio");
    toast(anEditandoId ? "Imóvel atualizado" : "Imóvel anunciado");
    const lista = document.querySelector("#negExtras .neg-anuncios");
    if (lista) pintarMeusAnuncios(lista);
  } catch (e) { toast("Não foi possível publicar: " + erroAmigavel(e)); }
  finally { btn.disabled = false; btn.textContent = "Publicar anúncio"; }
});
$("anExcluir").addEventListener("click", async () => {
  if (!anEditandoId || !(await confirmarHF({ titulo: "Excluir este anúncio?", texto: "Ele sai da vitrine e não dá para desfazer.", ok: "Excluir", icone: "lixo" }))) return;
  try {
    await fb.deleteDoc(fb.doc(fb.db, "anuncios", anEditandoId));
    fecharFolha("folhaAnuncio");
    toast("Anúncio excluído");
    const lista = document.querySelector("#negExtras .neg-anuncios");
    if (lista) pintarMeusAnuncios(lista);
  } catch (e) { toast("Não foi possível excluir: " + erroAmigavel(e)); }
});

// ---------- CNPJ ----------
const soNumeros = (v) => String(v || "").replace(/\D/g, "");
function mascaraCnpj(v) {
  const d = soNumeros(v).slice(0, 14);
  return d.replace(/^(\d{2})(\d)/, "$1.$2").replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3").replace(/\.(\d{3})(\d)/, ".$1/$2").replace(/(\d{4})(\d)/, "$1-$2");
}
// Dígitos verificadores do CNPJ (mesma conta da Receita Federal).
function cnpjValido(v) {
  const d = soNumeros(v);
  if (d.length !== 14 || /^(\d)\1+$/.test(d)) return false;
  const dv = (base) => { let soma = 0, peso = base.length - 7; for (const c of base) { soma += Number(c) * peso--; if (peso < 2) peso = 9; } const r = soma % 11; return r < 2 ? 0 : 11 - r; };
  return dv(d.slice(0, 12)) === Number(d[12]) && dv(d.slice(0, 13)) === Number(d[13]);
}
function conferirCnpj() {
  const v = $("negCnpj").value, d = soNumeros(v), aj = $("negCnpjAjuda");
  aj.classList.remove("ok", "erro");
  if (!d) aj.textContent = "";
  else if (d.length < 14) aj.textContent = `Faltam ${14 - d.length} números.`;
  else if (cnpjValido(d)) { aj.textContent = "✓ CNPJ válido"; aj.classList.add("ok"); }
  else { aj.textContent = "Este CNPJ não é válido. Confira os números."; aj.classList.add("erro"); }
}
$("negCnpj").addEventListener("input", () => { $("negCnpj").value = mascaraCnpj($("negCnpj").value); conferirCnpj(); });
// Instagram: aceita @nome ou o link do perfil.
const nomeInstagram = (v) => String(v || "").trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/[/?#].*$/, "");
const siteCompleto = (v) => { const t = String(v || "").trim(); return !t ? "" : /^https?:\/\//i.test(t) ? t : "https://" + t; };

// ---------- capa ----------
function pintarCapaNegocio() {
  const box = $("negCapa");
  box.querySelector(".ng-capa-foto")?.remove();
  $("negCapaEscolher").hidden = !!negCapa;
  if (!negCapa) return;
  const f = el("div", "ng-capa-foto");
  f.style.backgroundImage = `url("${urlSegura(negCapa)}")`;
  const trocar = el("button", "btn sec mini"); trocar.type = "button"; trocar.append(icone("camera", "i xs"), document.createTextNode("Trocar"));
  trocar.addEventListener("click", () => $("negArquivoCapa").click());
  const tirar = el("button", "btn sec mini"); tirar.type = "button"; tirar.append(icone("lixo", "i xs"), document.createTextNode("Remover"));
  tirar.addEventListener("click", () => { negCapa = ""; pintarCapaNegocio(); });
  const bts = el("div", "bts"); bts.append(trocar, tirar);
  f.appendChild(bts);
  box.appendChild(f);
}
$("negCapaEscolher").addEventListener("click", () => $("negArquivoCapa").click());
$("negArquivoCapa").addEventListener("change", async () => {
  const arquivo = $("negArquivoCapa").files?.[0];
  $("negArquivoCapa").value = "";
  if (!arquivo) return;
  try {
    const d = await editarImagem(arquivo, { titulo: "Capa do perfil", dica: "A capa aparece larga no topo do perfil. Deixe o principal no meio.", proporcao: 2, larguraSaida: 1200, qualidade: 0.74, limiteBytes: 190000 });
    if (d) { negCapa = d; pintarCapaNegocio(); }
  } catch (e) { toast(erroAmigavel(e)); }
});

// ---------- horário de cada dia (domingo = 0 ... sábado = 6) ----------
const NOMES_DIA = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const CHAVES_DIA = ["dom", "seg", "ter", "qua", "qui", "sex", "sab"];
const FAIXA = /^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/;
// Começa pelo horário por dia; sem ele, monta a partir do cadastro antigo (dias + abre/fecha ou "8h às 18h").
function semanaInicial(n) {
  if (Array.isArray(n?.semana) && n.semana.length === 7) return n.semana.map((x) => (FAIXA.test(x || "") ? x : ""));
  const p2 = (v) => String(v).padStart(2, "0");
  let faixa = "";
  if (n?.horaAbre && n?.horaFecha) faixa = `${n.horaAbre}-${n.horaFecha}`;
  else if (n?.horario) {
    const m = /(\d{1,2})(?:[:h](\d{2}))?\s*h?\s*(?:às|as|a|-|–|até)\s*(\d{1,2})(?:[:h](\d{2}))?/i.exec(n.horario);
    if (m) faixa = `${p2(m[1])}:${m[2] || "00"}-${p2(m[3])}:${m[4] || "00"}`;
  }
  if (!FAIXA.test(faixa)) return ["", "", "", "", "", "", ""];
  const dias = Array.isArray(n?.dias) && n.dias.length ? n.dias : null;
  return CHAVES_DIA.map((k) => (!dias || dias.includes(k) ? faixa : ""));
}
function montarHorario() {
  const box = $("negHorario");
  box.replaceChildren();
  const atalhos = el("div", "ng-hor-atalhos");
  const atalho = (rot, fn) => { const b = el("button", "ng-chip", rot); b.type = "button"; b.addEventListener("click", () => { fn(); montarHorario(); }); atalhos.appendChild(b); };
  atalho("Seg a sex, 8h às 18h", () => { negSemana = negSemana.map((_, i) => (i >= 1 && i <= 5 ? "08:00-18:00" : "")); });
  atalho("Todos os dias", () => { const base = negSemana.find(Boolean) || "08:00-18:00"; negSemana = negSemana.map(() => base); });
  atalho("Copiar o 1º dia para todos", () => { const base = [1, 2, 3, 4, 5, 6, 0].map((i) => negSemana[i]).find(Boolean); if (base) negSemana = negSemana.map((x) => (x ? base : "")); else toast("Abra pelo menos um dia primeiro."); });
  atalho("Limpar", () => { negSemana = ["", "", "", "", "", "", ""]; });
  const lista = el("div", "ng-hor-lista");
  [1, 2, 3, 4, 5, 6, 0].forEach((i) => {
    const l = el("div", "ng-hor-dia" + (negSemana[i] ? " aberto" : ""));
    const chave = el("label", "ng-chave");
    const cb = document.createElement("input"); cb.type = "checkbox"; cb.checked = !!negSemana[i];
    cb.setAttribute("aria-label", `${NOMES_DIA[i]} aberto`);
    chave.append(cb, el("i"));
    const nome = el("span", "nome", NOMES_DIA[i].slice(0, 3));
    nome.title = NOMES_DIA[i];
    const horas = el("div", "horas");
    if (negSemana[i]) {
      const [a, f] = negSemana[i].split("-");
      const ia = document.createElement("input"); ia.type = "time"; ia.step = "900"; ia.value = a; ia.setAttribute("aria-label", `${NOMES_DIA[i]}: abre às`);
      const ifc = document.createElement("input"); ifc.type = "time"; ifc.step = "900"; ifc.value = f; ifc.setAttribute("aria-label", `${NOMES_DIA[i]}: fecha às`);
      const mudar = () => { if (ia.value && ifc.value) negSemana[i] = `${ia.value.slice(0, 5)}-${ifc.value.slice(0, 5)}`; };
      ia.addEventListener("change", mudar); ifc.addEventListener("change", mudar);
      horas.append(ia, el("span", null, "às"), ifc);
    } else horas.appendChild(el("span", "fechado", "Fechado"));
    cb.addEventListener("change", () => {
      negSemana[i] = cb.checked ? ([1, 2, 3, 4, 5, 6, 0].map((k) => negSemana[k]).find(Boolean) || "08:00-18:00") : "";
      montarHorario();
    });
    l.append(chave, nome, horas);
    lista.appendChild(l);
  });
  box.append(atalhos, lista);
  pintarVals();
}

// ---------- promoção / cupom ----------
const msPromo = (ate) => ate?.toMillis?.() ?? (ate?.seconds || 0) * 1000;
// Situação da promoção (linha "Promoção" da página do negócio).
function situacaoPromo(n) {
  const pend = extrasPendentes(n.id);
  const pr = pend && "promocao" in pend ? pend.promocao : n.promocao;
  if (!pr?.titulo) return { val: "Nenhuma" };
  const fim = msPromo(pr.ate);
  if (fim <= Date.now()) return { val: "Encerrada", sub: `Terminou em ${new Date(fim).toLocaleDateString("pt-BR")}` };
  if (semPlano() || (pend && "promocao" in pend)) return { val: "Salva", sub: semPlano() ? "Aparece quando você tiver um plano" : "Aparece assim que o sistema atualizar", cls: "aviso" };
  return { val: "No ar", sub: [pr.titulo, prazoPromo(pr.ate)].join(" · ") };
}
const dataInput = (d) => { const x = d instanceof Date && !isNaN(d) ? d : new Date(Date.now() + 14 * 864e5); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
function montarPromo() {
  const box = $("negPromo");
  box.replaceChildren();
  const tit = el("div", "ng-bloco-tit"), tx = el("div");
  tx.append(el("strong", null, "Promoção ativa"), el("small", null, negPromo?.terminou && !negPromo.ativa ? `A última terminou em ${new Date(negPromo.terminou).toLocaleDateString("pt-BR")}`
    : semPlano() ? "Só aparece para os clientes com um plano" : "Aparece no topo do perfil, com prazo para acabar"));
  const chave = el("label", "ng-chave ng-chave-dir");
  const cb = document.createElement("input"); cb.type = "checkbox"; cb.checked = !!negPromo?.ativa; cb.setAttribute("aria-label", "Promoção ativa");
  chave.append(cb, el("i"));
  tit.append(tx, chave);
  box.appendChild(tit); pintarVals();
  cb.addEventListener("change", () => {
    if (cb.checked) negPromo = { titulo: "", texto: "", codigo: "", ate: dataInput(null), ...(negPromo || {}), ativa: true, terminou: 0 };
    else if (negPromo) negPromo.ativa = false;
    montarPromo();
  });
  if (!negPromo?.ativa) return;
  const p = negPromo;
  const ent = (chaveP, rot, { max = 60, area = false, ph = "", tipo = "text", ajuda = "" } = {}) => {
    const i = document.createElement(area ? "textarea" : "input");
    if (!area) i.type = tipo;
    i.maxLength = max; i.placeholder = ph; i.value = p[chaveP] || ""; i.id = "negPromo_" + chaveP;
    i.addEventListener("input", () => {
      if (chaveP === "codigo") { const pos = i.selectionStart; i.value = i.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20); try { i.setSelectionRange(pos, pos); } catch {} }
      p[chaveP] = i.value;
      pintarPrevia();
    });
    return campo(rot, i, ajuda);
  };
  const hoje = new Date(), max = new Date(Date.now() + 60 * 864e5);
  const ate = document.createElement("input"); ate.type = "date"; ate.id = "negPromo_ate"; ate.dataset.titulo = "Promoção válida até";
  ate.min = dataInput(hoje); ate.max = dataInput(max); ate.value = p.ate || dataInput(null);
  ate.addEventListener("change", () => { p.ate = ate.value; pintarPrevia(); });
  const previa = el("div", "ng-promo-previa");
  const pintarPrevia = () => {
    previa.replaceChildren();
    const ic = el("span", "ic"); ic.appendChild(icone("selo", "i s"));
    const t = el("div", "tx");
    t.append(el("small", null, "Prévia"), el("strong", null, p.titulo || "Título da promoção"));
    if (p.texto) t.appendChild(el("p", null, p.texto));
    if (p.ate) t.appendChild(el("span", "ate", "Válida até " + new Date(p.ate + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "long" })));
    previa.append(ic, t);
    if (p.codigo) previa.appendChild(el("span", "cupom", p.codigo));
  };
  pintarPrevia();
  box.append(
    ent("titulo", "Título", { max: 60, ph: "Ex.: 10% de desconto no primeiro pedido" }),
    ent("texto", "Detalhes (opcional)", { max: 200, area: true, ph: "Regras, o que está incluso, como usar..." }),
    grade("", ent("codigo", "Código do cupom (opcional)", { max: 20, ph: "BEMVINDO10", ajuda: "Letras e números. O cliente copia com um toque e ele já vai junto no pedido." }), campo("Válida até", ate, "Até o fim do dia. No máximo 60 dias.")),
    previa
  );
}

function pintarFotoNegocio() {
  const av = $("negAvatar");
  // Sem foto e sem nome: o ícone do tipo na cor dele (em vez de uma letra solta).
  if (!negFoto && !$("negNome").value.trim()) { av.replaceChildren(icone(negTipo, "i")); av.classList.add("vazio"); }
  else { av.classList.remove("vazio"); pintarAvatar(av, negFoto, $("negNome").value); }
  $("negRemoverFoto").hidden = !negFoto;
}
function aplicarTipoNoForm() {
  const t = NEGOCIOS[negTipo];
  $("folhaNegocio").dataset.tipo = negTipo;
  // Delivery já tem a "Foto de capa" no cardápio; nos outros, a capa é separada.
  $("negCapaCampo").hidden = negTipo === "delivery";
  $("negPromoSec").hidden = negTipo === "saude"; // Saúde não tem promoção nem cupom (como nas plataformas de saúde)
  document.querySelectorAll(".ng-plus-campo").forEach((x) => x.remove());
  if (semPlano()) {
    $("negCapaCampo").appendChild(notaPlus("A capa aparece com um plano.", "ng-plus-campo"));
    $("negSite").closest(".campo").appendChild(notaPlus("Instagram e site aparecem com um plano.", "ng-plus-campo"));
  }
  if ($("negHorario").children.length) montarHorario();
  $("negNome").placeholder = t.phNome;
  $("negDesc").placeholder = t.phDesc;
  pintarFotoNegocio();
}
$("negNome").addEventListener("input", () => { if (!negFoto) pintarFotoNegocio(); });
// WhatsApp no formato (48) 99999-9999 enquanto digita.
$("negWhats").addEventListener("input", () => {
  const i = $("negWhats"), d = i.value.replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "").slice(0, 11);
  if (!d) { i.value = ""; return; }
  i.value = d.length <= 2 ? `(${d}` : d.length <= 6 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : d.length <= 10 ? `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}` : `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
});
$("negDesc").addEventListener("input", () => { $("negDescCont").textContent = `${$("negDesc").value.length}/500`; });
$("negTrocarFoto").addEventListener("click", () => $("negArquivo").click());
$("negRemoverFoto").addEventListener("click", () => { negFoto = ""; pintarFotoNegocio(); });
$("negArquivo").addEventListener("change", async () => {
  const arquivo = $("negArquivo").files?.[0];
  $("negArquivo").value = "";
  if (!arquivo) return;
  try {
    const d = await editarImagem(arquivo, { titulo: "Foto do negócio", dica: "O círculo mostra como a foto ou logo aparece. Deixe o principal dentro da linha tracejada.", proporcao: 1, circulo: true, larguraSaida: 480, qualidade: 0.86, limiteBytes: 250000 });
    if (d) { negFoto = d; pintarFotoNegocio(); }
  } catch (e) { toast(erroAmigavel(e)); }
});
let negLocal = null, anLocal = null;
$("negSalvar").addEventListener("click", async () => {
  const nome = $("negNome").value.trim();
  if (nome.length < 2) { toast("Dê um nome ao seu negócio."); focar("negNome"); return; }
  const erroLocal = negLocal?.validar();
  if (erroLocal) { toast(erroLocal); irSec("local"); return; }
  // Campos novos: confere antes de gravar (as regras recusam o que estiver fora do padrão).
  const insta = nomeInstagram($("negInsta").value);
  if (insta && !/^[A-Za-z0-9._]{1,30}$/.test(insta)) { toast("Instagram: use só o nome do perfil (letras, números, ponto e _)."); focar("negInsta"); return; }
  const site = siteCompleto($("negSite").value);
  if (site && (!/^https?:\/\/[^\s]{3,}$/.test(site) || site.length > 120)) { toast("Confira o endereço do site."); focar("negSite"); return; }
  const cnpj = soNumeros($("negCnpj").value);
  if (cnpj && !cnpjValido(cnpj)) { toast("O CNPJ não é válido. Confira os números ou deixe em branco."); focar("negCnpj"); return; }
  for (const [i, f] of negSemana.entries()) {
    if (f && (!FAIXA.test(f) || f.split("-")[0] === f.split("-")[1])) { toast(`Confira o horário de ${NOMES_DIA[i].toLowerCase()}.`); irSec("horario"); return; }
  }
  let promocao = null;
  if (negPromo?.ativa) {
    const tt = String(negPromo.titulo || "").trim();
    if (tt.length < 3) { toast("Dê um título à promoção (ou desligue a promoção)."); focar("negPromo_titulo"); return; }
    const codigo = String(negPromo.codigo || "").trim();
    if (codigo && !/^[A-Z0-9]{3,20}$/.test(codigo)) { toast("O código do cupom precisa ter de 3 a 20 letras ou números."); irSec("promo"); return; }
    const fim = new Date((negPromo.ate || dataInput(null)) + "T23:59:00");
    if (isNaN(fim) || fim.getTime() < Date.now()) { toast("A data final da promoção já passou."); return; }
    if (fim.getTime() > Date.now() + 61 * 864e5) { toast("A promoção pode durar no máximo 60 dias."); return; }
    promocao = { titulo: tt.slice(0, 60), texto: String(negPromo.texto || "").trim().slice(0, 200), codigo, ate: fim.getTime() };
  }
  if (negTipo === "saude") promocao = null; // Saúde não tem promoção nem cupom
  const btn = $("negSalvar");
  btn.disabled = true; btn.textContent = "Salvando...";
  try {
    const id = `${eu.uid}_${negTipo}`;
    let foto = negFoto;
    if (foto.startsWith("data:")) foto = await salvarImagem(foto, `negocios/${id}.jpg`);
    let capa = negTipo === "delivery" ? "" : negCapa;
    if (capa.startsWith("data:")) capa = await salvarImagem(capa, `negocios/${id}_capa.jpg`);
    const x = negExtra;
    if (negTipo === "servicos" && !(x.categorias || []).length) { throw erroSec("Marque pelo menos uma área de atuação.", "detalhes"); }
    if (negTipo === "saude") {
      const sd = x.saude || {};
      if (sd.profissao === "outros" && String(sd.profissaoOutra || "").trim().length < 3) { focar("negX_profissaoOutra"); throw new Error("Escreva qual é a sua profissão."); }
      if (conselhoDe(sd) && !String(sd.registro || "").trim()) { focar("negX_registro"); throw new Error(`Informe o número do seu registro no ${conselhoDe(sd)}.`); }
      if (conselhoDe(sd) && !sd.registroUf) { focar("negX_registroUf"); throw new Error("Escolha o estado do registro."); }
      if (!(sd.modalidades || []).length) throw erroSec("Marque como você atende (consultório, online ou em casa).", "detalhes");
    }
    const temOutra = negTipo === "servicos" ? x.categorias.includes("outros") : negTipo === "saude" ? false : x.categoria === "outros";
    if (temOutra && negTipo !== "imoveis" && !textoCatPropria(x.categoriaPersonalizada)) { focar("negX_categoriaPersonalizada"); throw new Error(`Escreva ${negTipo === "servicos" ? "qual é a sua área" : "a sua categoria"} (campo "${CAT_PROPRIA[negTipo][0]}").`); }
    // Horário por dia: também preenche os campos antigos (dias, abre/fecha, resumo), que a vitrine e os filtros usam.
    const semana = negSemana.some(Boolean) ? [...negSemana] : null;
    if (semana) {
      x.dias = CHAVES_DIA.filter((_, i) => semana[i]);
      const cont = {}; semana.filter(Boolean).forEach((f) => { cont[f] = (cont[f] || 0) + 1; });
      const comum = Object.entries(cont).sort((a, b) => b[1] - a[1])[0][0].split("-");
      if (negTipo === "delivery") { x.horaAbre = comum[0]; x.horaFecha = comum[1]; }
      if (negTipo === "servicos" || negTipo === "saude" || negTipo === "automotivo") x.horario = `${comum[0]} às ${comum[1]}`;
    }
    const extras = { categoria: negTipo === "servicos" ? x.categorias[0] : negTipo === "saude" ? x.saude.profissao : (x.categoria || Object.keys(CATS_NEGOCIO[negTipo])[0]), fotos: [], itens: [] };
    const campos = {
      servicos: ["categorias", "precoDesde", "horario", "atendimento", "dias", "regiao", "experiencia", "diferenciais", "pagamentos", "categoriaPersonalizada"],
      delivery: ["horaAbre", "horaFecha", "tempoMin", "tempoMax", "taxaEntrega", "pedidoMinimo", "dias", "opcoesEntrega", "pagamentos", "categoriaPersonalizada"],
      lojinha: ["entrega", "pagamentos", "categoriaPersonalizada"],
      imoveis: ["tipoAnunciante", "creci"],
      saude: ["dias", "horario"],
      automotivo: ["precoDesde", "horario", "atendimento", "dias", "regiao", "experiencia", "diferenciais", "pagamentos", "categoriaPersonalizada"]
    }[negTipo];
    campos.forEach((k) => { extras[k] = x[k] ?? null; });
    if (negTipo !== "imoveis" && negTipo !== "saude") extras.categoriaPersonalizada = temOutra ? textoCatPropria(x.categoriaPersonalizada) : "";
    if (negTipo === "saude") {
      extras.saude = saudeParaSalvar(x.saude);
      extras.categoriaPersonalizada = extras.saude.profissao === "outros" ? textoCatPropria(extras.saude.profissaoOutra) : "";
    }
    if (negTipo === "servicos") {
      const motorista = x.categorias.includes("transporte");
      extras.cnh = motorista ? (x.cnh || []) : [];
      extras.veiculo = motorista ? (x.veiculo || "") : "";
    }
    // Cadastro antigo de imóveis (um imóvel dentro do perfil): vira um anúncio antes de regravar o perfil.
    if (negTipo === "imoveis" && negEditando && (negEditando.preco || negEditando.quartos)) {
      const n0 = negEditando;
      await acaoNegocios("anuncio", { dados: {
        ativo: true, titulo: "", finalidade: n0.finalidade || "aluguel", categoria: n0.categoria || "outros",
        preco: n0.preco ?? null, condominio: n0.condominio ?? null, quartos: n0.quartos ?? null, banheiros: n0.banheiros ?? null,
        vagas: n0.vagas ?? null, area: n0.area ?? null, bairro: n0.bairro || "", cidade: n0.cidade || "", mobiliado: !!n0.mobiliado,
        descricao: String(n0.descricao || "").slice(0, 1000), fotos: (n0.fotos || []).slice(0, 5), categoriaPersonalizada: n0.categoria === "outros" ? "Imóvel" : ""
      } });
    }
    // Carros e motos à venda: placa obrigatória e conferida (Shopping e Automotivo).
    const veiculosItens = (negTipo === "lojinha" || negTipo === "automotivo") ? await conferirVeiculosDoNegocio(x.itens, nome).catch((e) => { throw Object.assign(e, { sec: "itens" }); }) : [];
    const refVei = new Map(veiculosItens.map((v) => [v.it, v.hash]));
    for (const [i, f] of (x.fotos || []).entries()) extras.fotos.push(f.startsWith("data:") ? await salvarImagem(f, `negocios/${id}_f${i}.jpg`) : f);
    for (const [i, it] of (x.itens || []).entries()) {
      if (!it.nome) continue;
      const fotoItem = it.foto && it.foto.startsWith("data:") ? await salvarImagem(it.foto, `negocios/${id}_i${i}.jpg`) : (it.foto || "");
      const item = { nome: it.nome, preco: it.preco ?? null, foto: fotoItem };
      const curto = (v, m) => String(v || "").trim().slice(0, m);
      if (negTipo === "lojinha") {
        item.estoque = Number.isInteger(it.estoque) && it.estoque >= 0 ? it.estoque : null;
        Object.assign(item, {
          condicao: CONDICAO[it.condicao] ? it.condicao : "novo", marca: curto(it.marca, 30), precoAntigo: Number(it.precoAntigo) > 0 ? Number(it.precoAntigo) : null,
          tamanhos: listaTexto(it.tamanhos), cores: listaTexto(it.cores), descricao: curto(it.descricao, 300), ficha: curto(it.ficha, 500)
        });
      }
      if (negTipo === "delivery") Object.assign(item, { secao: curto(it.secao, 24), descricao: curto(it.descricao, 160), precoAntigo: Number(it.precoAntigo) > 0 ? Number(it.precoAntigo) : null });
      if (negTipo === "servicos" || negTipo === "automotivo") Object.assign(item, { unidade: UNIDADES_SERV[it.unidade] ? it.unidade : "fixo", duracao: curto(it.duracao, 30), descricao: curto(it.descricao, 160) });
      if (negTipo === "servicos") item.categoria = x.categorias.includes(it.categoria) ? it.categoria : x.categorias[0];
      if (negTipo === "saude") Object.assign(item, { duracao: curto(it.duracao, 30), descricao: curto(it.descricao, 160) });
      if (refVei.has(it)) item.veiculo = { tipo: it.veiculoTipo, marca: curto(it.veiculoMarca, 30), modelo: curto(it.veiculoModelo, 40), ano: /^\d{4}$/.test(String(it.veiculoAno || "").trim()) ? String(it.veiculoAno).trim() : "", cor: curto(it.veiculoCor, 20), ref: refVei.get(it).slice(0, 16), conferido: true };
      extras.itens.push(item);
    }
    const loc = negLocal.ler();
    const geo = await pontoDoEndereco(loc, negEditando);
    const dadosNeg = {
      donoId: eu.uid, tipo: negTipo, nome, descricao: $("negDesc").value.trim(),
      cidade: loc.cidade, uf: loc.uf, cidadeIbge: loc.cidadeIbge, bairro: loc.bairro, rua: loc.rua, numero: loc.numero, complemento: loc.complemento, cep: loc.cep,
      whatsapp: $("negWhats").value.trim(), foto, ...extras,
      instagram: insta, site, cnpj, capa, semana, promocao, geo
    };
    dadosNeg.busca = buscaDoNegocio(dadosNeg);
    if (JSON.stringify(dadosNeg).length > 950000) throw new Error("Fotos demais para um perfil. Remova algumas fotos e tente de novo.");
    // Já existe (criado agora em outro aparelho ou aba): salvar como novo apagaria o que está lá.
    if (!negEditando && (await fb.getDoc(fb.doc(fb.db, "negocios", id))).exists()) {
      toast(`Você já tem um perfil de ${NEGOCIOS[negTipo].rotulo}. Toque nele para mudar.`); fecharFolha("folhaNegocio"); carregarMeusNegocios().then(carregarNumeros); return;
    }
    dadosNeg.principal = principalEscolhido() || negTipo;
    // O servidor confere tudo, põe o dono e as datas (functions/negocios.js). Criar exige a conta verificada.
    await acaoNegocios("salvar", { tipo: negTipo, dados: dadosNeg });
    if (extrasPendentes(id)) {
      fb.setDoc(fb.doc(fb.db, "usuarios", eu.uid), { negociosExtras: { [id]: fb.deleteField() } }, { merge: true }).catch(() => {});
      if (dados.negociosExtras) delete dados.negociosExtras[id];
    }
    if (negTipo === "lojinha" || negTipo === "automotivo") sincronizarVendas(id, negTipo, veiculosItens).catch(() => {});
    fecharFolha("folhaNegocio");
    marcarTemNegocio(true);
    toast(negEditando ? "Perfil de negócio atualizado" : "Perfil de negócio criado");
    carregarMeusNegocios().then(carregarNumeros);
  } catch (e) { toast("Não foi possível salvar: " + erroAmigavel(e)); if (e.sec) irSec(e.sec); }
  finally { btn.disabled = false; btn.textContent = "Salvar"; }
});
// Avisa o Mensagens aberto em outra aba da rede: a aba Negócios aparece (ou some) na hora.
function marcarTemNegocio(tem) { try { localStorage.setItem("hf-tem-negocio-" + eu.uid, tem ? "1" : "0"); } catch {} }
$("negExcluir").addEventListener("click", async () => {
  const imoveis = negEditando?.tipo === "imoveis";
  if (!negEditando || !(await confirmarHF({ titulo: `Excluir o perfil "${negEditando.nome}"?`, texto: `Ele sai da vitrine e não dá para desfazer.${imoveis ? " Todos os seus anúncios de imóveis também serão excluídos." : ""}`, ok: "Excluir", icone: "lixo" }))) return;
  try {
    // Imóveis: os anúncios saem junto (senão ficavam no ar sem anunciante).
    if (imoveis) {
      const an = await fb.getDocs(fb.query(fb.collection(fb.db, "anuncios"), fb.where("donoId", "==", eu.uid)));
      await Promise.all(an.docs.map((d) => fb.deleteDoc(d.ref)));
    }
    await fb.deleteDoc(fb.doc(fb.db, "negocios", negEditando.id));
    // Carros/motos à venda: o índice da placa sai junto.
    if (negEditando.tipo === "lojinha" || negEditando.tipo === "automotivo") sincronizarVendas(negEditando.id, negEditando.tipo, []).catch(() => {});
    fecharFolha("folhaNegocio");
    if (pagAtual) sairDaPag();
    toast("Perfil de negócio excluído");
    fb.getDocs(fb.query(fb.collection(fb.db, "negocios"), fb.where("donoId", "==", eu.uid), fb.limit(1))).then((s) => { if (!s.metadata.fromCache) marcarTemNegocio(s.size > 0); }).catch(() => {});
    carregarMeusNegocios().then(carregarNumeros);
  } catch (e) { toast("Não foi possível excluir: " + erroAmigavel(e)); }
});

// ---------- início ----------
(async function iniciar() {
  try { await iniciarRede(); }
  catch (e) { $("painelNegocios").replaceChildren(el("div", "lista-vazia", e.message || "Não foi possível carregar.")); window.__hfTelaPronta = true; return; }
  montarBarraRede("");
  pintarBarraRede();
  ouvirAvisos({ notificarNovos: false });
  telaApp = ligarTelaNativa({
    nome: "negocios", topo: () => document.querySelector("header.topo"), pronta: () => carregou, menuDaPagina: (t, ops, nota) => abrirOpcoes(t, ops, nota),
    atualizar: async () => { if (await carregarMeusNegocios()) await carregarNumeros(); },
    blocos: () => (pagAtual ? [$("ngPag")] : [$("ngAvisos"), $("painelNegocios"), $("criarNegocios"), $("ngConta")]).flatMap((x) => [...x.children]).filter((x) => !x.hidden)
  });
  window.__hfTelaPronta = true;
  abrirCopia();
  planoCedo = lerTudoDoPlano();
  if (!(await carregarMeusNegocios())) return;
  carregarNumeros();
  if (history.state?.ngPag) mostrarPag(history.state.ngPag);
  const p = new URLSearchParams(location.search);
  const tipo = p.get("tipo");
  if (tipo && NEGOCIOS[tipo]) {
    const n = meusNegocios.find((x) => x.tipo === tipo);
    if (n) abrirFormNegocio(n); else novoNegocio(tipo);
  } else if (p.get("novo")) novoNegocio(null);
  else if (p.get("insights")) {
    const n = meusNegocios.find((x) => x.id === p.get("insights"));
    if (n) abrirEstatisticas(n); else if (p.get("insights") === "todos") escolherEstatisticas();
  } else if (p.get("planos")) abrirPlanos({ fb, eu, dados, toast, aoMudar: () => pintarPlano() });
  if (tipo || p.get("novo") || p.get("insights") || p.get("planos")) history.replaceState(history.state, "", "negocios.html");
})();
