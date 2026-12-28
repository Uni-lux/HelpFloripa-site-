// Código da página (saiu de dentro do HTML para ficar guardado no aparelho pelo service worker: a página abre mais rápido).
import { comReserva } from "./leitura-segura.js?v=1";
import { ehVideo as ehVideoArq, tipoVideo, subirVideo, erroVideo } from "./video-arquivo.js?v=7";
import { TIPOS_SOS, STATUS_SOS, sosVivo, ESPECIES as ESPECIES_PET, textoSemelhanca } from "./alertas-base.js?v=3";
import { gravarNativo, temGravadorNativo } from "./gravador-nativo.js?v=1";
import { DURACOES as DURACOES_VIVO, temLocalNativo, ativosDoAparelho, compartilharAoVivo, pararCompartilhar, ouvirLocalVivo, encerrado as vivoEncerrado, semSinalMin as vivoSemSinal, textoRestante as vivoRestante } from "./local-vivo.js?v=12";
import { resumoPresente, emojiPresente, STATUS_PRESENTE, TIPOS_PRESENTE, proximoPasso } from "./presentes-base.js?v=2";
import { textoStatus as statusEntrega, passo as passoEntrega, NOMES_ETAPA as ETAPAS_ENTREGA, expirada as entregaExpirada, reais as reaisEnt } from "./corridas-base.js?v=1";
import "./sem-menu-imagem.js?v=13";
import "./fotos-suaves.js?v=1";
import { definirLeitor, proteger, marcar } from "./protecao.js?v=5";
import { respostaDoPerfil } from "./servidor.js?v=8";
import { salvarPerfil } from "./funcoes.js?v=9";
import { docRapido, docsRapido } from "./rapido.js?v=1";
import { ligarDeslizarFlash, camadaAberta } from "./deslizar-flash.js?v=30";
import { ligarPuxar } from "./puxar-atualizar.js?v=29";
import { ligarQuadro, casca, abrirPorCima } from "./quadro-rede.js?v=6";
import { nativaLigada, podeTestarNativa, ligarNativa } from "./msgs-nativa.js?v=20";
import { ligarConversaNativa } from "./conversa-nativa.js?v=14";
import { textoDoFlash, guardarParaAbrir } from "./flash-direto.js?v=1";
ligarQuadro(); // dentro da rede (rede.html): os itens da barra trocam de aba sem recarregar
ligarDeslizarFlash(); // deslizar para o lado na lista de conversas troca de aba da barra de baixo
import { conferirEmail, emailPendente, MSG_EMAIL, midiaSegura, mostrarAvisoEmail } from "./seguranca.js?v=8";
import { confirmarHF as confirmarNaPagina } from "./confirmar.js?v=32";
import { relogioDe, ufDe } from "./fuso.js?v=1";
import { textoChamada, descreverChamada, duracaoTexto, aquecerLigacao, avisarMensagemJa } from "./chamadas.js?v=48";
import { arquivadaPara } from "./mensagens-novas.js?v=4";
import { avaliarNegocio, avaliarCliente, estrelas, whatsAvaliacao, TIPOS_NEGOCIO, lerResumos, media, notaTexto } from "./avaliacoes.js?v=34";
import { buscarPessoas } from "./pessoas.js?v=11";
import { docComValidade, docsComValidade, docsPorIds } from "./leituras.js?v=9";
import { codigoPix, tipoChavePix } from "./pix.js?v=3";
import { valorBR } from "./valor-br.js?v=1"; // "50,00" e "50.00" são cinquenta reais
import { copiarTexto } from "./copiar.js?v=1";
import { semPausados, lerPlano, nivelPlano } from "./planos-base.js?v=18";
import { acompanharEnvio } from "./envio-fundo.js?v=3";
import { agrupar, haQuanto, anotarLeitura, vistaEm, juntarTentativas } from "./chat-midia.js?v=1";
import { comRitmo, prepararRitmo } from "./ritmo.js?v=8";
import { criarPlayerAudio, pararAudio } from "./audio-ondas.js?v=8";
import { avisoLocal } from "./aviso-local.js?v=1";
import { pegarDaUrl, receberNaPagina, resumoRecebido } from "./recebido.js?v=3";
import { ACEITA_DOCS, TIPOS_TEXTO, cartaoDoc, comoDocumento, enviarArquivo, linkDocOk, problemaDoc } from "./documentos.js?v=2";
import { lerLista, guardarLista, apagarListas, lerConversa, guardarConversa, juntar, somar, maisRecente, FOLGA_MS, CHEIO_MS } from "./cache-msgs.js?v=6";
import { sincronizarMensagens } from "./sincronia-msgs.js?v=6"; // mensagens baixadas em segundo plano (WhatsApp)
import { EMOJI_CATS, buscarEmojis, listaDa, emojisRecentes, usarEmoji, soEmojis, tonsDe, comTom, guardarTom } from "./emojis.js?v=2";
import { NOME_FIG, ehFigurinha, minhasFigurinhas, guardarFigurinha, atualizarFigurinha, apagarFigurinha, usarFigurinha, jaGuardada, pacoteHelp, paraDataUrl, prepararArquivo, criarFigurinha } from "./figurinhas.js?v=2";
import { editarImagem, dataUrlParaBlob } from "./editor-imagem.js?v=12";
import { abrirQueixa } from "./queixas.js?v=56";
import { corrigirTexto, carregarLexico } from "./corretor.js?v=15";
import { iconeEl, iconeSos, iconePresente, iconeMimo } from "./icones-hf.js?v=4";
import { MIMOS } from "./presentes-base.js?v=2";
import { garantirConversa, semMensagem, aceitaAoEscrever, solicitacaoParaMim, decidirSolicitacao, MSG_PESSOAL, MSG_NEGOCIOS, LIGACOES, prefMensagens, esquecerPrefMensagens } from "./conversa-acesso.js?v=8";
import { ouvirItensEquipe, linkEquipe, seloOficial, TEXTO_EQUIPE } from "./avisos-equipe.js?v=3";
import { escolherApagar as escolherApagarNaPagina, editarTextoHF as editarNaPagina, verEdicoesHF, janelaHF, horaCurta, noPrazo, tempoRestante, podeMexer } from "./msg-acoes.js?v=2";
import { EM_BREVE } from "./em-breve.js?v=4";
import { limparTexto, ehTrava, arquivoPerigoso, AVISO_TRAVA, AVISO_ARQUIVO } from "./anti-trava.js?v=1";
// ======================================================
// Configurações (salvas no aparelho)
// ======================================================
const CHAVE_CONFIG = "hf-chat-config";
// Papel de parede padrão: Pontilhado (09/11/2026, pedido do dono: a Ponte saiu do padrão e virou só uma opção).
const CONFIG_PADRAO = { tema: "sistema", fundo: "padrao", fonte: "media", veu: 0.55, enterEnvia: true, corretor: true, atalhoNotas: true, sons: true, vibrar: true, previaNotificacao: true, mostrarOnline: true, mostrarDigitando: true, confirmacaoLeitura: true };
const CHAVE_FUNDO_FOTO = "hf-chat-fundo-foto";
let config = { ...CONFIG_PADRAO };
try { config = { ...CONFIG_PADRAO, ...JSON.parse(localStorage.getItem(CHAVE_CONFIG) || "{}") }; } catch {}
// Quem estava com a Ponte só porque era o padrão antigo (nunca escolheu um fundo) passa para o padrão novo; quem escolheu
// a Ponte de propósito (fundoEscolhido) continua com ela.
// A Ponte saiu da lista (09/11/2026: o dono não tem autorização da imagem): quem estava com ela vai para o Pontilhado.
if (config.fundo === "ponte") config.fundo = CONFIG_PADRAO.fundo;

// Conversa desenhada pelo app do Android (conversa-nativa.js): os mesmos menus, perguntas e avisos, mostrados por ele.
let app = null;
window.__hfChatApp = { cobre: () => !!app?.cobre(), aviso: (...a) => app.aviso(...a) }; // aviso de download (baixando.js)
const noApp = () => !!app?.noApp();
const confirmarHF = (o) => (noApp() ? app.perguntar(o) : confirmarNaPagina(o));
const editarTextoHF = (o) => (noApp() ? app.escrever(o) : editarNaPagina(o));
const escolherApagar = (o) => (!noApp() ? escolherApagarNaPagina(o) : new Promise((ok) => app.menu({ titulo: "Apagar mensagem?",
  nota: o.podeTodos ? "Para todos: fica o aviso de que você apagou, e os dois ainda abrem a mensagem por 24 horas." : o.prazoPassou ? "Já passaram 10 minutos do envio: agora só dá para apagar para você." : "Some só da sua tela.",
  secoes: [["", [o.podeTodos && { rotulo: "Apagar para todos", icone: "lixo", perigo: true, acao: () => ok("todos") }, { rotulo: "Apagar para mim", icone: "lixo", perigo: !o.podeTodos, acao: () => ok("mim") }].filter(Boolean)]] })));
const temaEscuroSistema = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : null;
function aplicarConfig() {
  const escuro = config.tema === "escuro" || (config.tema === "sistema" && !!temaEscuroSistema?.matches);
  const raiz = document.documentElement;
  raiz.dataset.theme = escuro ? "dark" : "light";
  raiz.dataset.fundo = config.fundo;
  raiz.dataset.fonte = config.fonte;
  raiz.style.setProperty("--veu", String(config.veu));
  let fotoFundo = null;
  try { fotoFundo = localStorage.getItem(CHAVE_FUNDO_FOTO); } catch {}
  if (fotoFundo) raiz.style.setProperty("--papel", `url("${fotoFundo}")`);
  const opFoto = document.getElementById("opFundoFoto");
  if (opFoto) opFoto.style.backgroundImage = fotoFundo ? `url("${fotoFundo}")` : "";
  const acoesFoto = document.getElementById("acoesFundoFoto");
  if (acoesFoto) acoesFoto.hidden = !(config.fundo === "foto" && fotoFundo);
  const veu = document.getElementById("cfgVeu");
  if (veu) veu.hidden = config.fundo !== "foto";
  const faixa = document.getElementById("veuFundo");
  if (faixa) faixa.value = String(config.veu);
  document.querySelector('meta[name="theme-color"]').content = escuro ? "#000000" : "#ffffff";
  document.querySelectorAll("[data-cfg]").forEach((grupo) => {
    grupo.querySelectorAll("[data-valor]").forEach((b) => {
      const on = b.dataset.valor === config[grupo.dataset.cfg];
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  });
  document.querySelectorAll("[data-cfg-bool]").forEach((inp) => { inp.checked = !!config[inp.dataset.cfgBool]; });
  document.querySelectorAll("#painelConfig [data-chave]").forEach((b) => { b.querySelector(".val").textContent = config[b.dataset.chave] ? "Ligado" : "Desligado"; });
}
function salvarConfig() {
  try { localStorage.setItem(CHAVE_CONFIG, JSON.stringify(config)); } catch {}
  aplicarConfig();
}
temaEscuroSistema?.addEventListener?.("change", aplicarConfig);
aplicarConfig();
// Tema trocado em outra página/aba (Configurações, menu, outra aba da rede): o Mensagens acompanha na hora. Antes ele só lia
// o tema ao abrir e, na rede (que deixa o Mensagens aberto), continuava escuro com o site claro (10/11/2026).
window.addEventListener("storage", (e) => {
  if (e.key !== CHAVE_CONFIG) return;
  try { config = { ...config, ...JSON.parse(e.newValue || "{}") }; } catch { return; }
  if (config.fundo === "ponte") config.fundo = CONFIG_PADRAO.fundo;
  aplicarConfig();
});

// ======================================================
// Utilitários
// ======================================================
const $ = (id) => document.getElementById(id);
const semAcento = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
// Nome e sobrenome (primeira e última palavra, sem "da/de/dos"): "Bianca suelane da Silva Dantas" → "Bianca Dantas".
// Usado na lista, nas Chamadas e no topo da conversa; o nome completo continua no perfil e na prévia.
const PARTICULAS = /^(d[aeo]s?|e|del|van|von|di)$/i;
function nomeCurto(nome) {
  const p = String(limparTexto(nome) || "").trim().split(/\s+/).filter(Boolean);
  if (p.length <= 2) return p.join(" ") || "Usuário";
  const cap = (w) => (w === w.toLowerCase() ? w.charAt(0).toUpperCase() + w.slice(1) : w);
  let ult = p[p.length - 1];
  if (PARTICULAS.test(ult)) ult = p[p.length - 2];
  return `${p[0]} ${cap(ult)}`;
}
const primeiroNome = () => nomeCurto(ativa?.nome || "Contato").split(" ")[0];
// Quem respondeu a quem (26/12/2026): o mesmo jeito das respostas ao Flash ("Você respondeu ao flash de Ana").
function frasePessoa(minha, citouAMinha) {
  if (minha) return citouAMinha ? "Você respondeu à sua mensagem" : `Você respondeu a ${primeiroNome()}`;
  return citouAMinha ? `${primeiroNome()} respondeu a você` : `${primeiroNome()} respondeu à própria mensagem`;
}
// Na gaveta de mensagens de outra página, ir para outra página troca a página inteira (não só a gaveta).
const embutido = document.documentElement.classList.contains("embutido");
function irPara(url) { if (!embutido && abrirPorCima(url)) return; (embutido ? window.top : window).location.href = url; }
if (embutido) document.addEventListener("click", (e) => {
  const a = e.target.closest?.("a[href]");
  if (a && !/^mensagens\.html/.test(a.getAttribute("href")) && !a.hasAttribute("download")) a.target = "_top";
}, true);
const ms = (ts) => ts?.toMillis?.() ?? 0;
const paraData = (ts) => ts?.toDate?.() ?? null;
const MINUTO = 60 * 1000;

function icone(nome, classe = "i s") {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("class", classe);
  const use = document.createElementNS(ns, "use");
  use.setAttribute("href", "#i-" + nome);
  svg.appendChild(use);
  return svg;
}

function iniciais(nome) {
  const partes = String(nome || "?").trim().split(/\s+/).filter(Boolean);
  return ((partes[0]?.[0] || "?") + (partes.length > 1 ? partes[partes.length - 1][0] : "")).toUpperCase();
}

// Fotos, áudios e vídeos só do próprio site (seguranca.js).
const urlSegura = (url) => midiaSegura(url);

function pintarAvatar(el, foto, nome) {
  el.replaceChildren();
  const url = urlSegura(foto);
  if (url) {
    const img = document.createElement("img");
    img.src = url;
    img.alt = "";
    img.loading = "lazy";
    img.onerror = () => { el.replaceChildren(document.createTextNode(iniciais(nome))); };
    el.appendChild(img);
  } else {
    el.textContent = iniciais(nome);
  }
}

function mesmoDia(a, b) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
const hora = (d) => d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

function rotuloDia(d) {
  const hoje = new Date();
  const ontem = new Date(); ontem.setDate(hoje.getDate() - 1);
  if (mesmoDia(d, hoje)) return "Hoje";
  if (mesmoDia(d, ontem)) return "Ontem";
  if (hoje - d < 6 * 24 * 60 * MINUTO) {
    const s = d.toLocaleDateString("pt-BR", { weekday: "long" });
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function dataLista(d) {
  if (!d) return "";
  const hoje = new Date();
  const ontem = new Date(); ontem.setDate(hoje.getDate() - 1);
  if (mesmoDia(d, hoje)) return hora(d);
  if (mesmoDia(d, ontem)) return "Ontem";
  if (hoje - d < 6 * 24 * 60 * MINUTO) return d.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "");
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" });
}

// "Visto": de 1 min a 1 h mostra quanto tempo faz ("há 5 min"); depois disso a hora ("18:16"), "ontem 18:16",
// o dia da semana ("seg. 18:16") ou a data. O olho na frente (statusTopo) diz que é a última vez que a pessoa esteve aqui.
function vistoPorUltimo(d) {
  if (!d) return "";
  const agora = new Date(), dif = agora - d;
  if (dif < MINUTO) return "agora";
  if (dif < 60 * MINUTO) return `há ${Math.floor(dif / MINUTO)} min`;
  const ontem = new Date(); ontem.setDate(agora.getDate() - 1);
  if (mesmoDia(d, agora)) return hora(d);
  if (mesmoDia(d, ontem)) return `ontem ${hora(d)}`;
  if (dif < 6 * 24 * 60 * MINUTO) return `${d.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "")}. ${hora(d)}`;
  return `${d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: agora.getFullYear() === d.getFullYear() ? undefined : "2-digit" })}`;
}
// Texto do topo da conversa (online, digitando, visto). Com um símbolo na frente: bolinha verde (online), três
// pontinhos (digitando) ou o olho (visto). Quando não cabe, desliza devagar; com "reduzir movimento", fica parado.
function statusTopo(el, texto, cls = "", simbolo = "") {
  el.className = cls;
  if (!texto) { el.replaceChildren(); el.dataset.texto = ""; el.removeAttribute("title"); return; }
  const chave = simbolo + "|" + texto;
  if (el.dataset.texto === chave && el.firstChild) return;
  el.dataset.texto = chave;
  const sp = document.createElement("span"); sp.className = "st-rola"; sp.textContent = texto;
  const nos = [];
  if (simbolo === "online") nos.push(Object.assign(document.createElement("i"), { className: "st-ponto" }));
  else if (simbolo === "visto") nos.push(icone("olho-visto", "i st-ic"));
  el.replaceChildren(...nos, sp);
  el.title = simbolo === "visto" ? `Visto por último: ${texto}` : texto;
  if (simbolo === "visto") sp.setAttribute("aria-label", `Visto por último ${texto}`); else sp.removeAttribute("aria-label");
  requestAnimationFrame(() => {
    if (!sp.isConnected) return;
    const falta = sp.scrollWidth - el.clientWidth + (nos.length ? 18 : 0);
    el.classList.toggle("rolando", falta > 4);
    if (falta > 4) { sp.style.setProperty("--falta", `-${falta + 6}px`); sp.style.setProperty("--dur", `${Math.max(5, falta / 18 + 4)}s`); }
  });
}

// Assunto da conversa: pessoal ou ligado a um perfil de negócio (mesmas cores dos perfis).
const ASSUNTOS = {
  pessoal: { nome: "Pessoais", cor: "#8b9ba6" },
  servicos: { nome: "Freelances", cor: "#00adee" },
  delivery: { nome: "Delivery", cor: "#ff7a1a" },
  lojinha: { nome: "Lojinha", cor: "#b066ff" },
  imoveis: { nome: "Imóveis", cor: "#2fbf71" },
  saude: { nome: "Saúde", cor: "#0fb5a6" },
  automotivo: { nome: "Automotivo", cor: "#f5b301" },
  comunidade: { nome: "Comunidade", cor: "#e5487f" },
  publicacao: { nome: "Publicação", cor: "#f5b301" }
};
// Ícone do selinho no canto da foto, por tipo de negócio
const ICONE_ASSUNTO = { servicos: "maleta", delivery: "pedido", lojinha: "loja", imoveis: "casa", saude: "saude", automotivo: "automotivo", comunidade: "comunidade", publicacao: "feed" };
const reais = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
// Lista do pedido (itens, unidades e total) dentro do cartão.
function blocoPedido(p) {
  const box = document.createElement("div");
  box.className = "cm-pedido";
  const linha = (a, b, cls) => {
    const d = document.createElement("div");
    if (cls) d.className = cls;
    const x = document.createElement("span"); x.textContent = a;
    const y = document.createElement("span"); y.textContent = b;
    d.append(x, y);
    box.appendChild(d);
  };
  p.itens.slice(0, 30).forEach((i) => {
    const qtd = Math.max(0, Math.min(999, parseInt(i?.qtd, 10) || 0));
    const preco = Number(i?.preco) > 0 ? Number(i.preco) : 0;
    linha(`${qtd}× ${String(i?.nome || "Item").slice(0, 60)}`, preco ? reais(qtd * preco) : "a combinar", "it");
  });
  if (Number(p.taxa) > 0) linha("Entrega", reais(p.taxa), "sub");
  linha("Total", reais(p.total), "tot");
  if (p.cupom && typeof p.cupom === "object") linha(p.cupom.codigo ? "Cupom" : "Promoção", [p.cupom.codigo, p.cupom.titulo].filter(Boolean).map((x) => String(x).slice(0, 60)).join(" · "), "cupom");
  const PAG = { pix: "Pix", credito: "Cartão de crédito", debito: "Cartão de débito", dinheiro: "Dinheiro", vale: "Vale-refeição" };
  if (p.modo) linha(p.modo === "retirada" ? "Recebimento" : "Entrega em", p.modo === "retirada" ? "Retirada no local" : String(p.endereco || "a combinar").slice(0, 200), "info");
  if (p.pagamento) linha("Pagamento", (PAG[p.pagamento] || String(p.pagamento).slice(0, 20)) + (Number(p.troco) > 0 ? ` · troco p/ ${reais(p.troco)}` : ""), "info");
  if (p.obs) {
    const o = document.createElement("p");
    o.className = "obs";
    o.textContent = "Obs.: " + String(p.obs).slice(0, 300);
    box.appendChild(o);
  }
  return box;
}
// Pedido de orçamento de serviço: tudo o que o cliente escolheu.
const PERIODOS_MSG = { manha: "Manhã", tarde: "Tarde", noite: "Noite" };
function textoQuandoMsg(q) {
  if (!q?.tipo) return "";
  if (q.tipo === "urgente") return "Urgente (hoje)";
  if (q.tipo === "flexivel") return "Flexível";
  let dia = "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(q.data || "")) { const [a, mm, d] = q.data.split("-").map(Number); dia = new Date(a, mm - 1, d).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" }); }
  return ["Agendado", dia, PERIODOS_MSG[q.periodo] || ""].filter(Boolean).join(" · ");
}
function blocoSolicitacao(so) {
  const box = document.createElement("div");
  box.className = "cm-pedido cm-orc";
  const linha = (a, b, cls) => {
    if (!b) return;
    const d = document.createElement("div");
    d.className = "info" + (cls ? " " + cls : "");
    const x = document.createElement("span"); x.textContent = a;
    const y = document.createElement("span"); y.textContent = b;
    d.append(x, y);
    box.appendChild(d);
  };
  const sd = so.saude && typeof so.saude === "object" ? so.saude : null;
  linha(sd ? "Atendimento" : "Serviço", (Array.isArray(so.servicos) ? so.servicos : []).slice(0, 12).map((x) => String(x).slice(0, 60)).join(", "));
  if (sd) { linha("Para", String(sd.quem || "").slice(0, 80)); linha("Como", String(sd.atendimento || "").slice(0, 40)); linha("Pagamento", String(sd.convenio || "").slice(0, 40)); }
  linha("Quando", sd?.primeiro ? "Primeiro horário livre" : textoQuandoMsg(so.quando), so.quando?.tipo === "urgente" ? "urgente" : "");
  if (!sd || so.local) linha("Local", String(so.local || "").slice(0, 80) || (so.modo === "online" ? "Online" : so.modo === "local" ? "No local do profissional" : ""));
  if (so.cupom && typeof so.cupom === "object") linha(so.cupom.codigo ? "Cupom" : "Promoção", [so.cupom.codigo, so.cupom.titulo].filter(Boolean).map((x) => String(x).slice(0, 60)).join(" · "), "cupom");
  if (so.descricao) {
    const o = document.createElement("p");
    o.className = "obs";
    o.textContent = String(so.descricao).slice(0, 600);
    box.appendChild(o);
  }
  return box;
}
// Player de áudio próprio: play/pausa, barra de progresso e tempo (sem o player branco do navegador).
// Só um áudio toca por vez. O arquivo só é carregado quando a pessoa aperta play.
// Áudio: player com ondas de voz e velocidade (audio-ondas.js). A onda sai do próprio áudio,
// calculada quando a mensagem aparece na tela, e fica guardada no aparelho.
function criarAudioMsg(m, url) {
  // Modelo do WhatsApp: foto de quem gravou com o microfone (a sua à direita, a da outra pessoa à esquerda).
  const minha = m.remetenteId === eu?.uid;
  const foto = document.createElement("div");
  if (minha) pintarAvatar(foto, meuPerfil.fotoPerfil, meuPerfil.nome || eu?.displayName || "");
  else pintarAvatar(foto, ativa?.foto, ativa?.nome || "");
  return criarPlayerAudio({ chave: "m:" + m.id, fonte: url, carregarJa: true, foto, lado: minha ? "dir" : "esq", aoErro: () => toast("Não foi possível tocar o áudio."),
    aoTocar: () => { if (!minha) marcarOuvido(m.id); } });
}
// Áudio ouvido (17/11/2026, como no WhatsApp): quem recebe toca o áudio → o id vai para conversas.ouvidos.{eu} (últimos
// 50; cada um só mexe na própria lista, regra soMinhaChave). Quem mandou vê o microfone azul. Com a confirmação de
// leitura desligada, o aviso não é mandado (fica só no aparelho, para o meu microfone deixar de ser "novo").
const OUVIDOS_LOCAL = () => "hf-ouvidos-" + (eu?.uid || "");
function ouvidosLocais() { try { return new Set(JSON.parse(localStorage.getItem(OUVIDOS_LOCAL()) || "[]")); } catch { return new Set(); } }
function marcarOuvido(id) {
  const loc = ouvidosLocais();
  if (!loc.has(id)) { loc.add(id); try { localStorage.setItem(OUVIDOS_LOCAL(), JSON.stringify([...loc].slice(-400))); } catch {} }
  pintarOuvidos();
  if (!ativa || config.confirmacaoLeitura === false || restritos.has(ativa.outroId)) return;
  const atual = ativa.dados?.ouvidos?.[eu.uid] || [];
  if (atual.includes(id)) return;
  const lista = [...atual, id].slice(-50);
  ativa.dados = { ...(ativa.dados || {}), ouvidos: { ...(ativa.dados?.ouvidos || {}), [eu.uid]: lista } };
  fb.setDoc(refConversa(ativa.id), { ouvidos: { [eu.uid]: lista } }, { merge: true }).catch(() => {}); // sem a regra nova: só não avisa
}
// Microfone de cada áudio: os que EU mandei ficam azuis quando a outra pessoa ouviu; os que eu recebi ficam azuis até eu ouvir.
function pintarOuvidos() {
  if (!ativa) return;
  const dele = new Set(ativa.dados?.ouvidos?.[ativa.outroId] || []), meus = new Set([...(ativa.dados?.ouvidos?.[eu.uid] || []), ...ouvidosLocais()]);
  document.querySelectorAll("#msgs .linha-msg").forEach((linha) => {
    const b = linha.querySelector(".bolha.so-audio, .bolha:has(> .hf-audio)"); if (!b) return;
    const id = linha.dataset.id, minha = linha.classList.contains("minha");
    const ouvido = minha ? dele.has(id) && verLeituraDosOutros() : meus.has(id);
    b.classList.toggle("audio-ouvido", minha && ouvido);
    b.classList.toggle("audio-novo", !minha && !ouvido);
    const mic = b.querySelector(".hf-audio-mic"); if (mic) mic.setAttribute("aria-label", minha ? (ouvido ? "Ouvido" : "Ainda não ouvido") : (ouvido ? "Você já ouviu" : "Áudio novo"));
  });
}

// ---------- status do pedido (delivery e lojinha) ----------
// Ícone SVG (mesmo traço do resto da página) em vez de emoji, para ficar igual em todo aparelho.
function iconeSvg(id, cls = "i") {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("class", cls); s.setAttribute("aria-hidden", "true");
  const u = document.createElementNS("http://www.w3.org/2000/svg", "use");
  u.setAttribute("href", "#i-" + id); s.appendChild(u);
  return s;
}
const ETAPAS = {
  delivery: [["recebido", "Pedido recebido", "st-recebido"], ["preparando", "Preparando", "st-preparando"], ["saiu", "Saiu para entrega", "st-saiu"], ["entregue", "Entregue", "st-entregue"]],
  lojinha: [["recebido", "Pedido recebido", "st-recebido"], ["separando", "Separando os produtos", "st-separando"], ["enviado", "Enviado ou pronto para retirar", "st-enviado"], ["entregue", "Entregue", "st-entregue"]]
};
const CANCELADO = ["cancelado", "Cancelado", "st-cancelado"];
const etapasDe = (tipo) => ETAPAS[tipo] || ETAPAS.delivery;
function infoStatus(tipo, k) { return k === "cancelado" ? CANCELADO : etapasDe(tipo).find((e) => e[0] === k) || null; }
const corStatus = (k) => (k === "cancelado" ? "#e5484d" : k === "entregue" ? "#2fbf71" : "#00adee");
function statusAtual(refId) {
  for (let i = mensagens.length - 1; i >= 0; i--) {
    const x = mensagens[i];
    if (x.tipoArquivo === "cartao" && x.cartao?.refMsg === refId && x.cartao?.status) return x.cartao.status;
  }
  return "";
}
function statusPedido(m, tipo) {
  const box = document.createElement("div");
  box.dataset.statusDe = m.id;
  pintarStatusPedido(box, m, tipo);
  return box;
}
// Andamento do pedido: situação em destaque, etapas com nome e, para o negócio, o botão da próxima etapa.
const ETAPA_CURTA = { recebido: "Recebido", preparando: "Preparando", saiu: "A caminho", separando: "Separando", enviado: "Enviado", entregue: "Entregue" };
function pintarStatusPedido(box, m, tipo) {
  const k = statusAtual(m.id);
  const etapas = etapasDe(tipo);
  const idx = etapas.findIndex((e) => e[0] === k);
  const souNegocio = m.remetenteId !== eu.uid;
  box.replaceChildren();
  box.className = "pd-status";
  box.style.setProperty("--cor-st", k ? corStatus(k) : "#f5a524");
  const st = infoStatus(tipo, k);
  const topo = document.createElement("div"); topo.className = "pd-st-topo";
  const ic = document.createElement("span"); ic.className = "pd-st-ic"; ic.appendChild(iconeSvg(st ? st[2] : "relogio"));
  const tx = document.createElement("div");
  const b = document.createElement("b"); b.textContent = st ? st[1] : souNegocio ? "Novo pedido" : "Aguardando confirmação";
  const sm = document.createElement("small");
  sm.textContent = k === "cancelado" ? "Este pedido foi cancelado."
    : k === "entregue" ? "Pedido concluído. Obrigado!"
    : !k ? (souNegocio ? "Confirme para o cliente saber que você recebeu." : "O negócio ainda vai confirmar o seu pedido.")
    : m.cartao?.pedido?.prazo && tipo === "delivery" && k !== "entregue" ? `Previsão: ${String(m.cartao.pedido.prazo).slice(0, 20)}` : "O andamento aparece aqui.";
  tx.append(b, sm);
  topo.append(ic, tx);
  box.appendChild(topo);
  if (k !== "cancelado") {
    const passos = document.createElement("ol"); passos.className = "pd-passos";
    etapas.forEach(([chave], i) => {
      const li = document.createElement("li");
      if (i < idx) li.className = "feito"; else if (i === idx) li.className = "atual";
      const bola = document.createElement("i"); if (i <= idx) bola.appendChild(iconeSvg("check"));
      const nome = document.createElement("span"); nome.textContent = ETAPA_CURTA[chave] || chave;
      li.append(bola, nome);
      passos.appendChild(li);
    });
    box.appendChild(passos);
  }
  const acoes = document.createElement("div"); acoes.className = "pd-acoes";
  if (souNegocio && k !== "entregue" && k !== "cancelado") {
    const prox = etapas[idx + 1];
    const pri = document.createElement("button"); pri.type = "button"; pri.className = "pri";
    pri.textContent = !k ? "Confirmar pedido" : `Marcar: ${ETAPA_CURTA[prox[0]] || prox[1]}`;
    pri.addEventListener("click", (e) => { e.stopPropagation(); mudarStatusPedido(m, tipo, prox[0]); });
    const mais = document.createElement("button"); mais.type = "button"; mais.className = "ic"; mais.setAttribute("aria-label", "Outras opções do pedido");
    mais.appendChild(iconeSvg("mais"));
    mais.addEventListener("click", (e) => { e.stopPropagation(); escolherStatus(m, tipo, e.clientX, e.clientY); });
    acoes.append(pri, mais);
  } else if (souNegocio && k === "entregue" && !avaliacaoJaPedida(m, tituloAvalPedido(m))) {
    // O pedido de avaliação vai sozinho ao entregar; se não foi (internet caiu, limite do dia), dá para pedir aqui.
    const av = document.createElement("button"); av.type = "button"; av.className = "sec pd-aval"; av.textContent = "Pedir avaliação ao cliente";
    av.addEventListener("click", async (e) => { e.stopPropagation(); av.disabled = true; avaliacaoAoConcluir(tipo, tituloAvalPedido(m), m); });
    acoes.appendChild(av);
  } else if (!souNegocio && !k) {
    // O cliente pode desistir enquanto o negócio não confirmou.
    const c = document.createElement("button"); c.type = "button"; c.className = "sec"; c.textContent = "Cancelar pedido";
    c.addEventListener("click", (e) => { e.stopPropagation(); mudarStatusPedido(m, tipo, "cancelado"); });
    acoes.appendChild(c);
  }
  if (acoes.children.length) box.appendChild(acoes);
}
const tituloAvalPedido = (m) => `Pedido #${String(m.id || "").slice(-6).toUpperCase()} · ${String(m.cartao?.titulo || "").replace(/^Pedido · /, "")}`.slice(0, 120);
const mudouPedido = new Map(); // id do pedido → hora do último toque
async function mudarStatusPedido(m, tipo, k) {
  if (!ativa) return;
  const conv = ativa.id;
  // O botão vira a próxima etapa embaixo do dedo: um 2º toque em "Confirmar pedido" marcava "Preparando".
  if (Date.now() - (mudouPedido.get(m.id) || 0) < 1500) return;
  mudouPedido.set(m.id, Date.now());
  if (navigator.onLine === false) { toast("Você está sem internet. O andamento do pedido não mudou."); return; }
  if (k === "cancelado" && !(await confirmarHF({ titulo: "Cancelar este pedido?", texto: m.remetenteId === eu.uid ? "O negócio vê na conversa que você desistiu." : "Ele fica marcado como cancelado e o cliente vê na conversa.", ok: "Cancelar pedido", cancelar: "Voltar", icone: "alerta" }))) return;
  const pedeAval = k === "entregue" && m.remetenteId !== eu.uid;
  if (pedeAval) avalVindo.add(m.id);
  try {
    await publicarMensagem(conv, { remetenteId: eu.uid, texto: "", criadoEm: fb.serverTimestamp(), tipoArquivo: "cartao",
      cartao: { tipo, status: k, refMsg: m.id, titulo: String(m.cartao?.titulo || "").slice(0, 80) } });
    // Entregue pelo negócio: o pedido de avaliação vai junto (uma vez por pedido).
    if (pedeAval && ativa?.id === conv) await avaliacaoAoConcluir(tipo, tituloAvalPedido(m), m);
    else if (pedeAval) avalVindo.delete(m.id); // saiu da conversa: o cartão oferece o botão quando voltar
  } catch (erro) { avalVindo.delete(m.id); console.error(erro); toast(erro?.code === "limite-diario" ? erro.message : "Não foi possível atualizar o pedido."); }
}
// Cartão do pedido (delivery e lojinha), como nos apps de pedido: número, negócio, andamento,
// itens, valores (com cupom), entrega, pagamento e observações.
const PAG_MSG = { pix: "Pix", credito: "Cartão de crédito", debito: "Cartão de débito", dinheiro: "Dinheiro", vale: "Vale-refeição" };
function cartaoPedido(m, c, tipo, href) {
  const p = c.pedido;
  const box = document.createElement("div"); box.className = "pd";
  const cab = document.createElement("div"); cab.className = "pd-cab";
  const logo = document.createElement("span"); logo.className = "pd-logo";
  const foto = urlSegura(c.foto);
  if (foto) logo.style.backgroundImage = `url("${foto}")`; else logo.appendChild(iconeSvg(tipo === "delivery" ? "st-preparando" : "st-separando"));
  const ct = document.createElement("div"); ct.className = "pd-cab-tx";
  const nomeNeg = String(c.titulo || "").replace(/^Pedido · /, "") || ASSUNTOS[tipo].nome;
  const sm = document.createElement("small"); sm.textContent = `${ASSUNTOS[tipo].nome} · Pedido #${String(m.id || "").slice(-6).toUpperCase()}`;
  const st = document.createElement("strong"); st.textContent = nomeNeg;
  ct.append(sm, st);
  cab.append(logo, ct);
  box.appendChild(cab);
  box.appendChild(statusPedido(m, tipo));

  // Itens: os 4 primeiros e "ver todos".
  const itens = p.itens.slice(0, 30);
  const lista = document.createElement("ul"); lista.className = "pd-itens";
  const unidades = itens.reduce((t, i) => t + (Math.max(0, parseInt(i?.qtd, 10) || 0)), 0);
  const pintarItens = (todos) => {
    lista.replaceChildren();
    (todos ? itens : itens.slice(0, 4)).forEach((i) => {
      const qtd = Math.max(0, Math.min(999, parseInt(i?.qtd, 10) || 0));
      const preco = Number(i?.preco) > 0 ? Number(i.preco) : 0;
      const li = document.createElement("li");
      const q = document.createElement("span"); q.className = "q"; q.textContent = `${qtd}×`;
      const n = document.createElement("span"); n.className = "n";
      n.append(document.createTextNode(String(i?.nome || "Item").slice(0, 60)));
      if (preco && qtd > 1) { const u = document.createElement("small"); u.textContent = `${reais(preco)} cada`; n.appendChild(u); }
      const v = document.createElement("span"); v.className = "v"; v.textContent = preco ? reais(qtd * preco) : "a combinar";
      li.append(q, n, v);
      lista.appendChild(li);
    });
    if (itens.length > 4) {
      const mais = document.createElement("button"); mais.type = "button"; mais.className = "pd-mais";
      mais.textContent = todos ? "Mostrar menos" : `Ver todos os ${itens.length} itens`;
      mais.addEventListener("click", (e) => { e.stopPropagation(); pintarItens(!todos); });
      lista.appendChild(mais);
    }
  };
  pintarItens(false);
  const titItens = document.createElement("div"); titItens.className = "pd-sec"; titItens.textContent = `${unidades} ${unidades === 1 ? "item" : "itens"}`;
  box.append(titItens, lista);

  // Valores
  const val = document.createElement("div"); val.className = "pd-valores";
  const linha = (a, b, cls) => { const d = document.createElement("div"); if (cls) d.className = cls; const x = document.createElement("span"); x.textContent = a; const y = document.createElement("span"); y.textContent = b; d.append(x, y); val.appendChild(d); };
  const subtotal = Number(p.subtotal) >= 0 && p.subtotal != null ? Number(p.subtotal) : itens.reduce((t, i) => t + (Number(i?.preco) || 0) * (parseInt(i?.qtd, 10) || 0), 0);
  linha("Subtotal", reais(subtotal));
  if (tipo === "delivery" || Number(p.taxa) > 0) linha(p.modo === "retirada" ? "Retirada" : "Entrega", p.modo === "retirada" ? "Sem taxa" : Number(p.taxa) > 0 ? reais(p.taxa) : "Grátis", Number(p.taxa) > 0 ? "" : "gratis");
  if (p.cupom && typeof p.cupom === "object") linha(p.cupom.codigo ? `Cupom ${String(p.cupom.codigo).slice(0, 20)}` : "Promoção", String(p.cupom.titulo || "a combinar").slice(0, 60), "cupom");
  linha("Total", reais(p.total) + (itens.some((i) => !(Number(i?.preco) > 0)) ? " + a combinar" : ""), "tot");
  box.appendChild(val);
  // Conferência: o cartão é montado no aparelho de quem pede. Total tem que ser itens + entrega e, para o negócio,
  // os preços e o cupom iguais aos de agora (alguém pode mandar um pedido com valores mexidos).
  const alerta = document.createElement("div"); alerta.className = "pd-alerta"; alerta.setAttribute("role", "status"); alerta.hidden = true;
  box.appendChild(alerta);
  const somaItens = Math.round(itens.reduce((t, i) => t + (Number(i?.preco) > 0 ? Number(i.preco) : 0) * Math.max(0, parseInt(i?.qtd, 10) || 0), 0) * 100) / 100;
  const totalCerto = Math.round((somaItens + (Number(p.taxa) > 0 ? Number(p.taxa) : 0)) * 100) / 100;
  // Conferido no servidor (Cloud Function conferirMensagem, com o Blaze): vale o resultado de lá, para os dois lados.
  const cf = m.conferencia && typeof m.conferencia === "object" ? m.conferencia : null;
  if (cf && cf.ok) {
    const ok = document.createElement("div"); ok.className = "pd-conferido"; ok.setAttribute("role", "status");
    ok.append(iconeSvg("check"), document.createTextNode("Valores conferidos com o cardápio pelo Help Floripa"));
    box.insertBefore(ok, alerta);
  } else if (cf) {
    alerta.textContent = `Atenção: ${(Array.isArray(cf.avisos) ? cf.avisos : []).map((x) => String(x).slice(0, 200)).slice(0, 5).join(" ") || "os valores deste pedido não conferem com o negócio."} Confira antes de confirmar.`;
    alerta.hidden = false;
  } else if (Math.abs(totalCerto - (Number(p.total) || 0)) > 0.009 || Math.abs(subtotal - somaItens) > 0.009) {
    alerta.textContent = `Atenção: os valores deste pedido não batem com os itens (itens + entrega = ${reais(totalCerto)}). Confira antes de confirmar.`;
    alerta.hidden = false;
  } else if (m.remetenteId !== eu.uid) {
    conferirCardapio(c, p, itens).then((avisos) => { if (avisos.length) { alerta.textContent = `Confira antes de confirmar. ${avisos.join(" ")}`; alerta.hidden = false; } }).catch(() => {});
  }

  // Entrega, pagamento e observação
  const info = document.createElement("div"); info.className = "pd-info";
  const item = (icone, rot, txt) => {
    if (!txt) return;
    const d = document.createElement("div");
    const i = document.createElement("span"); i.className = "pd-info-ic"; i.appendChild(iconeSvg(icone));
    const t = document.createElement("div"); const s1 = document.createElement("small"); s1.textContent = rot; const s2 = document.createElement("span"); s2.textContent = txt;
    t.append(s1, s2); d.append(i, t); info.appendChild(d);
  };
  if (p.modo) item(p.modo === "retirada" ? "st-recebido" : "local", p.modo === "retirada" ? "Recebimento" : "Entregar em", p.modo === "retirada" ? "Retirada no local" : String(p.endereco || "A combinar").slice(0, 200));
  if (p.pagamento) item("cartao", "Pagamento", (PAG_MSG[p.pagamento] || String(p.pagamento).slice(0, 20)) + (Number(p.troco) > 0 ? ` · troco para ${reais(p.troco)}` : "") + " · na entrega/retirada");
  if (c.presente?.deNome) item("presente", "Presente", `De ${String(c.presente.deNome).slice(0, 60)} · o pagamento é com quem enviou`);
  if (p.obs) item("chat", "Observação", String(p.obs).slice(0, 300));
  if (info.children.length) box.appendChild(info);

  const ver = document.createElement("a"); ver.className = "pd-ver"; ver.href = href;
  ver.textContent = tipo === "delivery" ? (m.remetenteId === eu.uid ? "Pedir mais · ver cardápio" : "Ver cardápio") : (m.remetenteId === eu.uid ? "Ver mais produtos" : "Ver loja");
  box.appendChild(ver);
  return box;
}
// Preços do pedido × cardápio de agora (só para o dono do negócio; um documento lido por negócio, guardado).
const cardapios = new Map();
async function conferirCardapio(c, p, itens) {
  const id = (String(c.link || "").match(/[?&]negocio=([^&]+)/) || [])[1];
  if (!id) return [];
  const neg = decodeURIComponent(id);
  if (!cardapios.has(neg)) cardapios.set(neg, fb.getDoc(fb.doc(fb.db, "negocios", neg)).then((d) => (d.exists() ? d.data() : null)).catch(() => null));
  const n = await cardapios.get(neg);
  if (!n || n.donoId !== eu.uid) return [];
  const lista = (n.itens || []).filter((i) => i?.nome);
  const diferentes = [];
  itens.forEach((it) => {
    const nome = String(it?.nome || ""), preco = Number(it?.preco) || 0;
    const x = lista.find((i) => nome === String(i.nome).slice(0, 60) || nome.startsWith(String(i.nome).slice(0, 60) + " ("));
    if (x && Number(x.preco) > 0 && Math.abs(Number(x.preco) - preco) > 0.009) diferentes.push(`${nome.slice(0, 40)} (${reais(preco)}, no cardápio ${reais(Number(x.preco))})`);
  });
  const avisos = [];
  if (diferentes.length) avisos.push(`Preço diferente do seu cardápio de agora: ${diferentes.slice(0, 3).join(", ")}${diferentes.length > 3 ? "…" : ""}.`);
  const cod = p.cupom && typeof p.cupom === "object" ? String(p.cupom.codigo || "") : "";
  if (cod && String(n.promocao?.codigo || "") !== cod) avisos.push(`O cupom ${cod.slice(0, 20)} não é o da sua promoção atual.`);
  return avisos;
}
function atualizarStatusNaTela(refId) {
  const m = mensagens.find((x) => x.id === refId);
  if (!m) return;
  const tipo = ASSUNTOS[m.cartao?.tipo] ? m.cartao.tipo : "delivery";
  document.querySelectorAll(`[data-status-de="${CSS.escape(refId)}"]`).forEach((b) => pintarStatusPedido(b, m, tipo));
}
function escolherStatus(m, tipo, x, y) {
  const atual = statusAtual(m.id), conv = ativa?.id;
  const menu = $("menuMsg");
  menu.replaceChildren();
  const cab = document.createElement("div"); cab.className = "menu-titulo"; cab.textContent = "Andamento do pedido";
  menu.appendChild(cab);
  [...etapasDe(tipo), CANCELADO].forEach(([k, rot, ic]) => {
    if (k === atual) return;
    const b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "menuitem");
    if (k === "cancelado") b.className = "perigo";
    b.append(iconeSvg(ic), document.createTextNode(rot));
    b.addEventListener("click", async (e) => {
      e.stopPropagation(); fecharMenu();
      if (k === "cancelado" && !(await confirmarHF({ titulo: "Cancelar este pedido?", texto: "Ele fica marcado como cancelado e o cliente vê na conversa.", ok: "Marcar cancelado", cancelar: "Voltar", icone: "alerta" }))) return;
      try {
        await publicarMensagem(conv, { remetenteId: eu.uid, texto: "", criadoEm: fb.serverTimestamp(), tipoArquivo: "cartao",
          cartao: { tipo, status: k, refMsg: m.id, titulo: String(m.cartao?.titulo || "").slice(0, 80) } });
      } catch (erro) { console.error(erro); toast(erro?.code === "limite-diario" ? erro.message : "Não foi possível atualizar o pedido."); }
    });
    menu.appendChild(b);
  });
  menu.hidden = false;
  const r = menu.getBoundingClientRect();
  menu.style.left = Math.max(8, Math.min(x, innerWidth - r.width - 8)) + "px";
  menu.style.top = Math.max(8, Math.min(y, innerHeight - r.height - 8)) + "px";
}

// ---------- pedido de avaliação ----------
// O que já se sabe de cada pedido de avaliação (quem avaliou). Fica guardado nesta aba do
// navegador: reabrir a conversa ou chegar mensagem nova mostra na hora, sem "Carregando...".
const AVAL_VALIDADE = 5 * 60000;
const CHAVE_AVAL = "hf-aval-situacao";
const situacaoAval = new Map();
try { for (const [k, v] of Object.entries(JSON.parse(sessionStorage.getItem(CHAVE_AVAL) || "{}"))) situacaoAval.set(k, v); } catch {}
function guardarSituacaoAval(chave, dados) {
  // Só o necessário para desenhar o cartão (a nota e se existe), não a avaliação inteira.
  const enxuto = (a) => (a ? { nota: Number(a.nota) || 0 } : null);
  situacaoAval.set(chave, { em: Date.now(), dados: { nC: enxuto(dados.nC), nV: enxuto(dados.nV), pC: enxuto(dados.pC), pV: enxuto(dados.pV) } });
  try { sessionStorage.setItem(CHAVE_AVAL, JSON.stringify(Object.fromEntries([...situacaoAval].slice(-60)))); } catch {}
}
// Promessa com prazo: se o Firebase não responder, desiste em vez de esperar para sempre.
const comPrazo = (promessa, ms) => Promise.race([promessa, new Promise((_, rej) => setTimeout(() => rej(new Error("tempo esgotado")), ms))]);

function cartaoAvaliacao(m) {
  const a = m.avaliacao;
  const souVendedor = m.remetenteId === eu.uid;
  const pid = String(a.pedidoId);
  const tipo = TIPOS_NEGOCIO[a.tipo] ? a.tipo : "servicos";
  const negocioId = `${m.remetenteId}_${tipo}`;
  const box = document.createElement("div");
  box.className = "cm-tx aval";
  const tp = document.createElement("span"); tp.className = "cm-tipo"; tp.textContent = "Avaliação";
  const ti = document.createElement("strong");
  ti.textContent = souVendedor ? "Você pediu uma avaliação" : `Como foi com ${a.negocioNome || "o atendimento"}?`;
  const sub = document.createElement("small");
  sub.textContent = [a.negocioNome, a.titulo].filter(Boolean).join(" · ");
  const status = document.createElement("div"); status.className = "aval-status"; status.textContent = "Carregando...";
  const acoes = document.createElement("div"); acoes.className = "aval-acoes";
  box.append(tp, ti, sub, status, acoes);
  // Botão com retorno: mostra "Abrindo..." enquanto confere se pode avaliar e avisa se algo falhar.
  const botao = (texto, cls, fn) => {
    const b = document.createElement("button"); b.type = "button"; b.className = cls; b.textContent = texto;
    b.addEventListener("click", async (e) => {
      e.stopPropagation();
      if (b.disabled) return;
      b.disabled = true; b.textContent = "Abrindo...";
      const demora = setTimeout(() => toast("Está demorando... confira sua internet e tente de novo."), 10000);
      try { await fn(); }
      catch (erro) { console.error(erro); toast("Não foi possível abrir agora. Tente de novo."); }
      finally { clearTimeout(demora); b.disabled = false; b.textContent = texto; }
    });
    return b;
  };
  const autor = () => ({ nome: meuPerfil.nome || eu.displayName || "", foto: meuPerfil.fotoPerfil || "" });
  // Uma nota por cliente em cada negócio (n_ / c_). O pedido só marca "Atendimento confirmado".
  const clienteId = souVendedor ? ativa?.outroId : eu.uid;
  const ler = (id) => fb.getDoc(fb.doc(fb.db, "avaliacoes", id)).then((s) => (s.exists() ? s.data() : null));
  const chaveSit = `${pid}|${negocioId}|${clienteId}`;
  // forcar: depois de avaliar. Sem forcar: usa o que já foi lido (abrir a conversa ou chegar
  // mensagem não busca de novo) e, passados alguns minutos, confere em segundo plano.
  const pintar = async (forcar = false) => {
    const guardada = situacaoAval.get(chaveSit);
    let sit = !forcar && guardada ? guardada.dados : null;
    const conferirDepois = !forcar && guardada && Date.now() - guardada.em > AVAL_VALIDADE;
    if (!sit || conferirDepois) {
      const busca = Promise.all([ler(`n_${negocioId}_${clienteId}`), ler(`c_${negocioId}_${clienteId}`), ler(`p_${pid}_c`), ler(`p_${pid}_v`)])
        .then(([nC, nV, pC, pV]) => ({ nC, nV, pC, pV }));
      if (sit) {
        // Já tem o que mostrar: atualiza calado se algo mudou.
        busca.then((nova) => { guardarSituacaoAval(chaveSit, nova); if (JSON.stringify(nova) !== JSON.stringify(sit) && box.isConnected) pintar(); }).catch(() => {});
      } else {
        sit = await comPrazo(busca, 12000).catch((e) => { console.warn("Avaliação não carregou:", e?.code || e?.message || e); return null; });
        if (!sit) {
          // Nunca fica em "Carregando..." para sempre: mostra o motivo e deixa tentar de novo.
          status.replaceChildren(document.createTextNode("Não foi possível carregar a avaliação agora."));
          acoes.replaceChildren(botao("Tentar de novo", "sec", () => pintar(true)));
          // Tenta sozinho mais algumas vezes (ex.: a internet voltou).
          if ((box._tentativas = (box._tentativas || 0) + 1) <= 4) setTimeout(() => { if (box.isConnected && !situacaoAval.has(chaveSit)) pintar(true); }, 15000);
          return;
        }
        guardarSituacaoAval(chaveSit, sit);
      }
    }
    const { nC, nV, pC, pV } = sit;
    acoes.replaceChildren();
    const doCliente = nC || pC, doVendedor = nV || pV;
    status.replaceChildren();
    if (souVendedor) {
      // A nota não aparece aqui: ela entra no perfil do negócio (o cliente avalia com liberdade).
      status.textContent = doCliente ? "O cliente respondeu ✓ A nota entra no seu perfil." : "Aguardando a resposta do cliente";
      const avaliarCli = () => avaliarCliente(fb, eu, negocioId, clienteId, { nomeCliente: ativa?.nome || "cliente", pedidoId: pid, autor: autor(), aoAvaliar: () => { toast("Avaliação do cliente salva"); pintar(true); } });
      if (!doVendedor) acoes.appendChild(botao("Avaliar cliente", "sec", avaliarCli));
      else {
        const d = document.createElement("span"); d.className = "aval-feito"; d.append("Você avaliou o cliente ", estrelas({ total: 1, soma: doVendedor.nota }, { soEstrelas: true }));
        acoes.appendChild(d);
        if (nV || !pV) acoes.appendChild(botao("Editar", "sec", avaliarCli));
      }
      const w = document.createElement("a");
      w.className = "sec"; w.textContent = "Enviar pelo WhatsApp"; w.target = "_blank"; w.rel = "noopener noreferrer";
      w.href = whatsAvaliacao(pid, a.negocioNome);
      w.addEventListener("click", (e) => e.stopPropagation());
      if (!doCliente) acoes.appendChild(w);
    } else {
      const abrir = () => avaliarNegocio(fb, eu, { id: negocioId, donoId: m.remetenteId, tipo, nome: a.negocioNome }, {
        pedidoId: pid, autor: autor(),
        // A nota não vira mensagem no chat: vai direto para o perfil do negócio.
        aoAvaliar: (nota, editou) => {
          toast(editou ? "Avaliação atualizada" : nota <= 2 ? "Avaliação enviada. Se quiser, você pode abrir uma reclamação." : "Obrigado pela avaliação!");
          pintar(true);
        }
      });
      if (doCliente) {
        status.append("Você avaliou: ", estrelas({ total: 1, soma: doCliente.nota }, { soEstrelas: true }));
        if (nC) acoes.appendChild(botao("Editar minha nota", "sec", abrir));
        // Nota ruim: a reclamação é opcional (só se o cliente quiser).
        if (Number(doCliente.nota) <= 2) {
          const dica = document.createElement("div"); dica.className = "aval-dica";
          dica.textContent = "Teve um problema? Se quiser, abra uma reclamação: o negócio é avisado e tem 7 dias para responder.";
          status.appendChild(dica);
          acoes.appendChild(botao("Abrir reclamação (opcional)", "sec", () => abrirQueixa(fb, eu, { id: negocioId, donoId: m.remetenteId, tipo, nome: a.negocioNome }, {
            autor: autor(), aoAbrir: () => toast("Reclamação enviada. Acompanhe em Reclamações.")
          })));
        }
      } else {
        status.textContent = "Leva 10 segundos e ajuda outros clientes. Cada cliente avalia uma vez cada negócio.";
        acoes.appendChild(botao("★ Avaliar agora", "pri", abrir));
      }
    }
  };
  pintar();
  return box;
}
let meusNegociosChat = null, meusNegociosEm = 0;
// Sem internet a busca não dá erro: vem vazia da cópia do aparelho. "Vazia" só vale quando o servidor respondeu.
const semResposta = (snap) => snap.empty && snap.metadata.fromCache;
async function negociosDoUsuario() {
  // 2 min: o Mensagens fica aberto o dia todo, e um negócio criado, apagado ou tirado do ar continuava como antes.
  if (meusNegociosChat && Date.now() - meusNegociosEm < 120000) return meusNegociosChat;
  try {
    const snap = await fb.getDocs(fb.query(fb.collection(fb.db, "negocios"), fb.where("donoId", "==", eu.uid)));
    if (semResposta(snap)) return meusNegociosChat || [];
    meusNegociosChat = snap.docs.map((d) => ({ id: d.id, ...d.data() })); meusNegociosEm = Date.now();
  } catch { return meusNegociosChat || []; } // sem conexão: tenta de novo na próxima vez (antes ficava "sem negócio" até recarregar)
  return meusNegociosChat;
}
const noAr = (n) => !n.guardado && !(ms(n.ocultoAte) > Date.now());
const pedindoAval = new Set();
// Cada pedido/orçamento concluído (origem = id da mensagem dele) tem UM pedido de avaliação, com ids fixos: av_{origem}
// no atendimento e na mensagem. Se a internet cair entre as duas gravações, tentar de novo completa a mesma, sem duplicar.
async function pedirAvaliacao(n, tituloPedido = "", aviso = "Pedido de avaliação enviado", origem = "") {
  if (!ativa) return;
  if (emailPendente(eu)) { mostrarAvisoEmail(eu); toast(MSG_EMAIL); return; }
  const conversaId = ativa.id, clienteId = ativa.outroId;
  if (navigator.onLine === false) { toast("Você está sem internet. Peça a avaliação quando a conexão voltar."); return false; }
  // Pelo menu (sem pedido de origem): uma por negócio a cada 24 h. Dois toques, ou pedir de novo à tarde, enchiam a
  // conversa de pedidos iguais.
  const chaveAval = `${conversaId}|${n.id}`;
  if (!origem) {
    if (pedindoAval.has(chaveAval)) return false;
    const dia = Date.now() - 864e5;
    if (mensagens.some((x) => x.tipoArquivo === "avaliacao" && !x.apagada && x.remetenteId === eu.uid && x.avaliacao?.tipo === n.tipo && (x.pendente || ms(x.criadoEm) > dia))) {
      toast("Você já pediu esta avaliação hoje: o pedido está na conversa."); return false;
    }
    pedindoAval.add(chaveAval); setTimeout(() => pedindoAval.delete(chaveAval), 15000);
  }
  const titulo = (tituloPedido || tituloAssunto(ativa.dados, n.tipo) || `Atendimento de ${new Date().toLocaleDateString("pt-BR")}`).slice(0, 120);
  try {
    const ref = origem ? fb.doc(fb.db, "pedidos", idAval(origem)) : fb.doc(fb.collection(fb.db, "pedidos"));
    const gravarPedido = () => fb.setDoc(ref, {
      vendedorId: eu.uid, clienteId, negocioId: n.id, tipo: n.tipo, titulo, conversaId, criadoEm: fb.serverTimestamp()
    });
    await gravarPedido().catch(async (e) => {
      // Já existe (a tentativa anterior parou no meio): segue para a mensagem.
      if (!origem || e?.code !== "permission-denied" || (await fb.getDoc(ref).catch(() => null))?.data()?.vendedorId !== eu.uid) throw e;
    });
    await publicarMensagem(conversaId, {
      remetenteId: eu.uid, texto: "", criadoEm: fb.serverTimestamp(), tipoArquivo: "avaliacao",
      avaliacao: { pedidoId: ref.id, titulo, tipo: n.tipo, negocioNome: String(n.nome || "").slice(0, 80) }
    }, origem ? idAval(origem) : "");
    toast(aviso);
    return true;
  } catch (e) { console.error(e); toast(e?.code === "limite-diario" ? e.message : "Não foi possível pedir a avaliação. Tente de novo."); pedindoAval.delete(chaveAval); return false; }
}
// Avaliação pedida sozinha quando o negócio conclui: pedido marcado como Entregue (Delivery e Lojinha) ou
// "Serviço/Atendimento concluído" no cartão do orçamento ou do agendamento (Freelances e Saúde).
const idAval = (origem) => `av_${origem}`;
// Já pedida para ESTE pedido (m = mensagem do pedido). Antes valia qualquer avaliação feita depois dele: com dois pedidos
// abertos na mesma conversa, a avaliação do primeiro impedia a do segundo. As antigas (sem av_) valem pelo título igual.
// avalVindo: pedidas agora por este aparelho, enquanto a mensagem não aparece na conversa (não mostra o botão à toa).
const avalVindo = new Set();
const avaliacaoJaPedida = (m, titulo) => avalVindo.has(m.id) || avaliacaoNaConversa(m, titulo);
const avaliacaoNaConversa = (m, titulo) => mensagens.some((x) => x.tipoArquivo === "avaliacao" && x.remetenteId === eu.uid
  && (x.avaliacao?.pedidoId === idAval(m.id) || (!String(x.avaliacao?.pedidoId || "").startsWith("av_") && x.avaliacao?.titulo === titulo && ms(x.criadoEm) >= ms(m.criadoEm))));
async function avaliacaoAoConcluir(tipo, titulo, m) {
  if (avaliacaoNaConversa(m, titulo)) return;
  const conv = ativa?.id;
  avalVindo.add(m.id);
  const n = (await negociosDoUsuario()).find((x) => x.tipo === tipo);
  if (!n) toast("Não deu para ler o seu negócio agora. Confira a internet e tente de novo.");
  const foi = n && ativa?.id === conv && await pedirAvaliacao(n, titulo, "Concluído. Pedimos ao cliente que avalie o atendimento.", m.id);
  if (!foi) avalVindo.delete(m.id); // não foi: o cartão volta a oferecer
  atualizarStatusNaTela(m.id);
}
async function escolherNegocioParaAvaliacao() {
  const conv = ativa?.id;
  const todos = await negociosDoUsuario(), lista = todos.filter(noAr);
  if (!conv || ativa?.id !== conv) return; // trocou de conversa enquanto lia: o pedido iria para outra pessoa
  if (!todos.length && temNegocio) { toast("Não deu para ler os seus negócios agora. Confira a internet e tente de novo."); return; }
  if (!lista.length) { toast(todos.length ? "Seu negócio está fora do ar agora. Veja em Meus negócios." : "Crie um perfil de negócio no seu perfil para receber avaliações."); return; }
  if (lista.length === 1) return pedirAvaliacao(lista[0]);
  abrirOpcoes("Avaliação de qual perfil?", lista.map((n) => ({
    rotulo: n.nome || TIPOS_NEGOCIO[n.tipo], sub: TIPOS_NEGOCIO[n.tipo] || "", icone: "loja", cor: (ASSUNTOS[n.tipo] || ASSUNTOS.servicos).cor,
    acao: () => { if (ativa?.id === conv) pedirAvaliacao(n); }
  })));
}

// Assunto da conversa: o que veio do pedido/negócio (contexto, igual para os dois) ou a classificação que EU escolhi
// (usuarios/{uid}.classConversas {idDaConversa: {t, de, em}}), que só vale para mim: antes "Classificar" mudava a conversa
// também para a outra pessoa. `de` = o contexto de quando classifiquei: chegou pedido novo de outro assunto, vale o pedido.
let classConversas = {};
const chaveContexto = (dados) => `${dados?.contexto?.tipo || ""}|${dados?.contexto?.titulo || ""}`;
const idDe = (dados) => [...(dados?.participantes || [])].sort().join("_");
function assuntoDe(dados) {
  const minha = classConversas[idDe(dados)];
  if (minha && ASSUNTOS[minha.t] && minha.de === chaveContexto(dados)) return minha.t;
  return dados?.contexto?.tipo && ASSUNTOS[dados.contexto.tipo] ? dados.contexto.tipo : "pessoal";
}
// O título (nome do anúncio, pedido...) só acompanha o assunto dele.
const tituloAssunto = (dados, k) => (dados?.contexto?.tipo === k ? String(dados.contexto.titulo || "").trim() : "");

// Texto com links clicáveis, sem usar innerHTML.
function textoComLinks(texto) {
  const frag = document.createDocumentFragment();
  const re = /\bhttps?:\/\/[^\s<>"']+/gi;
  let ultimo = 0, m;
  while ((m = re.exec(texto))) {
    if (m.index > ultimo) frag.appendChild(document.createTextNode(texto.slice(ultimo, m.index)));
    const a = document.createElement("a");
    a.href = m[0];
    a.textContent = m[0];
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    frag.appendChild(a);
    ultimo = m.index + m[0].length;
  }
  if (ultimo < texto.length) frag.appendChild(document.createTextNode(texto.slice(ultimo)));
  return frag;
}

function resumoMensagem(m) {
  if (!m) return "";
  if (m.apagada) return "Mensagem apagada";
  if (m.texto) return m.texto;
  if (ehFigurinha(m)) return "Figurinha";
  if (m.tipoArquivo === "imagem") return "Foto";
  if (m.tipoArquivo === "video") return "Vídeo";
  if (m.tipoArquivo === "audio") return "Mensagem de voz";
  if (m.tipoArquivo === "arquivo") return `Arquivo: ${nomeDoc(m).slice(0, 80)}`;
  if (m.tipoArquivo === "cartao" && Array.isArray(m.cartao?.pedido?.itens)) {
    const n = m.cartao.pedido.itens.reduce((s, i) => s + (Number(i?.qtd) || 0), 0);
    return `Pedido: ${n} ${n === 1 ? "item" : "itens"} · ${reais(m.cartao.pedido.total)}`;
  }
  if (m.tipoArquivo === "cartao" && m.cartao?.tipo === "local") return "📍 Localização";
  if (m.tipoArquivo === "cartao" && m.cartao?.tipo === "endereco") return "🏠 Endereço";
  if (m.tipoArquivo === "cartao" && m.cartao?.tipo === "chamada") return (m.cartao.modo === "video" ? "🎥 " : "📞 ") + textoChamada(m.cartao, m.remetenteId === eu?.uid);
  if (m.tipoArquivo === "cartao" && m.cartao?.tipo === "sos") return `Help: ${(TIPOS_SOS[m.cartao.sosTipo] || TIPOS_SOS.outro)[0]}`;
  if (m.tipoArquivo === "cartao" && m.cartao?.tipo === "pet") return `Pet: ${String(m.cartao.nome || "").slice(0, 40)}`;
  if (m.tipoArquivo === "cartao" && m.cartao?.tipo === "local_vivo") return "📍 Localização em tempo real";
  if (m.tipoArquivo === "cartao" && m.cartao?.tipo === "presente") return `Presente: ${String(m.cartao.resumo || "").slice(0, 60)}`;
  if (m.tipoArquivo === "cartao" && m.cartao?.tipo === "entrega") return (m.cartao.servico === "corrida" ? "Corrida: " : "Entrega: ") + String(m.cartao.titulo || "").replace(/^(Entrega|Corrida):?\s*/, "").slice(0, 60);
  if (m.tipoArquivo === "cartao" && m.cartao?.tipo === "pix") return `Pix${Number(m.cartao.valor) > 0 ? ": " + reais(m.cartao.valor) : ""}`;
  if (m.tipoArquivo === "avaliacao") return "Pedido de avaliação";
  if (m.tipoArquivo === "cartao" && m.cartao?.status) return `Pedido: ${(infoStatus(m.cartao.tipo, m.cartao.status) || [0, "status atualizado"])[1]}`;
  if (m.tipoArquivo === "cartao" && m.cartao?.solicitacao) {
    const so = m.cartao.solicitacao;
    return `${so.saude ? "Agendamento" : "Orçamento"}: ${(Array.isArray(so.servicos) && so.servicos.length ? so.servicos.join(", ") : so.saude ? "consulta" : "serviço")}${so.quando?.tipo === "urgente" ? " · Urgente" : ""}`;
  }
  if (m.tipoArquivo === "cartao" && m.cartao?.tipo === "flash") return `⚡ ${rotuloFlash(m.cartao, m.remetenteId === eu.uid)}${m.cartao.emoji ? " " + m.cartao.emoji : m.cartao.texto ? ": " + m.cartao.texto : ""}`;
  if (m.tipoArquivo === "cartao" && m.cartao?.tipo === "caixa") return `💬 Caixa de perguntas: ${m.cartao.resposta || ""}`.trim();
  if (m.tipoArquivo === "cartao" && m.cartao?.tipo === "publicacao") return `Publicação: ${m.cartao?.titulo || ""}`.trim();
  if (m.tipoArquivo === "cartao") return `Interesse: ${m.cartao?.titulo || "portfólio"}`;
  return m.arquivoUrl ? "Arquivo" : "";
}

// Prévia da última mensagem na lista, como no WhatsApp: ícone no lugar do emoji (📍, 📞, 🎥...) e nome do tipo
// ("Foto", "Mensagem de voz"...). O texto vem do resumoMensagem gravado em conversas.ultimaMensagem.
const PREVIAS = [
  [/^📍\s*/, "local"], [/^🏠\s*/, "casa"], [/^🎥\s*/, "videochamada"], [/^📞\s*/, "telefone"], [/^⚡\s*/, "feed"],
  [/^💬\s*/, "chat"], [/^📷\s*/, "camera"], [/^🎤\s*/, "mic"]
];
const PREVIAS_TIPO = [
  [/^Foto$/, "imagem"], [/^Figurinha$/, "figurinha"], [/^Vídeo$/, "videochamada"], [/^Mensagem de voz/, "mic"], [/^Arquivo\b/, "clipe"],
  [/^Pix\b/, "pix"], [/^Entrega:/, "pacote"], [/^Presente:/, "presente"], [/^(SOS|Help):/, "alerta"], [/^Pet:/, "estrela"], [/^Corrida:/, "carro"], [/^Pedido de avaliação$/, "estrela"], [/^Pedido\b/, "pedido"], [/^(Orçamento|Agendamento):/, "nota"],
  [/^Publicação:/, "imagem"], [/^Interesse:/, "loja"], [/^Mensagem apagada$/, "bloquear"]
];
// O nome vem da mensagem: limpo como os textos (letras que invertem a escrita escondiam a extensão de verdade).
const nomeDoc = (m) => limparTexto(String(m?.nomeArquivo || "")).replace(/[\p{C}]/gu, "").trim() || "Arquivo";
// Quem mandou a última (25/12/2026, pedido do dono): a sua começa com "Você:". Os resumos escritos para quem recebe ("Respondeu ao
// seu flash") mudam de lado. Igual no app: MsgTextos.minha.
function previaMinha(txt) {
  const t = String(txt || "");
  if (/^(Respondeu|Reagiu) ao seu flash/.test(t)) return ["", "Você " + t[0].toLowerCase() + t.slice(1).replace("ao seu flash", "ao flash")];
  if (/^Repostou (o )?seu flash/.test(t)) return ["", t.replace(/^Repostou (o )?seu flash/, "Você repostou o flash")];
  if (/^Mencionou você /.test(t)) return ["", t.replace(/^Mencionou você /, "Você mencionou ")];
  return ["Você:", t];
}
function previaLista(texto) {
  const t = String(limparTexto(texto) || "").trim();
  if (!t) return { ic: null, txt: "Nova conversa", cls: "pv-nova" };
  for (const [re, ic] of PREVIAS) if (re.test(t)) {
    const txt = t.replace(re, "");
    return { ic, txt, cls: /perdida|não atendeu/i.test(txt) ? "pv-perdida" : "" };
  }
  for (const [re, ic] of PREVIAS_TIPO) if (re.test(t)) return { ic, txt: t, cls: ic === "bloquear" ? "pv-apagada" : "" };
  return { ic: null, txt: t, cls: "" };
}

function toast(texto, aoClicar) {
  if (app?.cobre()) { app.aviso(texto, aoClicar); return; }
  document.querySelectorAll(".toast").forEach((t) => t.remove());
  const t = document.createElement("div");
  t.className = "toast";
  t.setAttribute("role", "status");
  t.textContent = String(texto ?? "").replace(/(R\$|\d)\s+(?=\S)/g, "$1\u00a0");
  t.addEventListener("click", () => { t.remove(); aoClicar?.(); });
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 4500);
}

let audioCtx = null;
function tocarSom() {
  if (!config.sons) return;
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; // o navegador só deixa tocar depois de um toque na página
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const t = audioCtx.currentTime;
    [[880, 0], [1320, 0.09]].forEach(([freq, atraso]) => {
      const osc = audioCtx.createOscillator();
      const ganho = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      ganho.gain.setValueAtTime(0.0001, t + atraso);
      ganho.gain.exponentialRampToValueAtTime(0.12, t + atraso + 0.02);
      ganho.gain.exponentialRampToValueAtTime(0.0001, t + atraso + 0.18);
      osc.connect(ganho).connect(audioCtx.destination);
      osc.start(t + atraso);
      osc.stop(t + atraso + 0.2);
    });
  } catch {}
}

// Em ligação (19/12/2026): o aviso de mensagem cobria os botões da tela da chamada (dava para tocar nele em vez de
// Encerrar) e o som tocava por cima da conversa. Com a tela da ligação aberta não aparece; minimizada, aparece sem som.
function emLigacao() {
  const aberta = () => !!document.querySelector(".hfl:not(.minimizada)");
  try { const R = window.top.__hfLig; return { emChamada: !!R?.emChamada || aberta(), telaAberta: aberta() || !!R?.emChamada?.document?.querySelector(".hfl:not(.minimizada)") }; }
  catch { return { emChamada: aberta(), telaAberta: aberta() }; }
}
function notificar(titulo, corpo, aoClicar, url) {
  // Gaveta fechada: quem avisa é a página de fora (sino e número das Mensagens).
  if (window.top !== window.self && window.__hfGavetaAberta === false) return;
  const lig = emLigacao();
  if (lig.telaAberta) return;
  // App do Android: a notificação do próprio app já toca o som do celular (HFMensageiro); aqui só o aviso na tela.
  let appNativo = false; try { appNativo = !!top.Capacitor?.Plugins?.HFNotif; } catch {}
  if (!lig.emChamada && !appNativo) {
    tocarSom();
    if (config.vibrar !== false) { try { navigator.vibrate?.([60, 40, 60]); } catch {} }
  }
  if (config.previaNotificacao === false) corpo = "Nova mensagem";
  if (document.hidden && "Notification" in window && Notification.permission === "granted") {
    avisoLocal(titulo, corpo, { url: url || "mensagens.html" }).then((saiu) => { if (!saiu) toast(`${titulo}: ${corpo}`, aoClicar); });
    return;
  }
  toast(`${titulo}: ${corpo}`, aoClicar);
}

// Desenha a foto reduzida. 1º createImageBitmap (lê o arquivo direto, sem <img>), 2º <img> com link blob:.
// Os códigos (L1/D1/D2) no aviso ajudam a saber onde falhou.
async function decodificar(arquivo) {
  if (typeof createImageBitmap === "function") {
    try { return await createImageBitmap(arquivo, { imageOrientation: "from-image" }); } catch {}
    try { return await createImageBitmap(arquivo); } catch {}
  }
  return await new Promise((resolve, reject) => {
    let url;
    try { url = URL.createObjectURL(arquivo); } catch { reject(new Error("Não foi possível ler a imagem (L1). Escolha a foto de novo.")); return; }
    const img = new Image();
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Não foi possível ler a imagem (D2). Escolha a foto de novo.")); };
    img.onload = () => { resolve(img); setTimeout(() => URL.revokeObjectURL(url), 1000); };
    img.src = url;
  });
}
async function comprimirImagem(arquivo, maxLado, qualidade) {
  const img = await decodificar(arquivo);
  const w = img.width || img.naturalWidth, h = img.height || img.naturalHeight;
  if (!w || !h) throw new Error("Não foi possível ler a imagem (D1). Escolha a foto de novo.");
  const escala = Math.min(maxLado / w, maxLado / h, 1);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w * escala));
  canvas.height = Math.max(1, Math.round(h * escala));
  const g = canvas.getContext("2d");
  g.fillStyle = "#fff"; // PNG com fundo transparente vira JPEG com fundo branco (não preto)
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.drawImage(img, 0, 0, canvas.width, canvas.height);
  try { img.close?.(); } catch {}
  return canvas.toDataURL("image/jpeg", qualidade);
}

// ======================================================
// Estado
// ======================================================
let fb = {};                 // funções do Firestore
let eu = null;               // usuário logado
let meuPerfil = {};
let gravador = null, partes = [], descartar = false, timerGravacao = null;
const grav = { modo: "", conv: null, stream: null, ctx: null, analisador: null, niveis: [], acumulado: 0, desde: 0,
  previa: null, previaUrl: "", toque: null, raf: 0, amostra: 0 };
let storageFns = null;       // funções do Storage (se ativo)
let authMod = null;          // funções do Firebase Auth (para sair da conta)
const perfis = new Map();
let conversas = [];
let conversasSemResposta = false, conversasCarregadas = false; // antes da 1ª lista: esqueleto (não "Nenhuma conversa ainda")
let filtro = "todas";
// Pessoal ou Negócios (conversas ligadas a um perfil de negócio). Lembra a última escolha.
let modo = "pessoal";
try { if (localStorage.getItem("hf-chat-modo") === "negocios") modo = "negocios"; } catch {}
// Aba Negócios só para quem tem pelo menos 1 negócio (12/11/2026). Sem negócio, tudo fica em Pessoal (inclusive as
// conversas em que você foi cliente de um negócio). Guardado no aparelho para a aba já nascer certa.
let temNegocio = null;
const modoDe = (c) => (temNegocio === false || assuntoDe(c.dados) === "pessoal" ? "pessoal" : "negocios");
function pintarAbaNegocios() {
  const b = document.querySelector('.modos [data-modo="negocios"]');
  if (b) b.hidden = temNegocio === false;
  document.querySelector(".modos")?.classList.toggle("sem-negocios", temNegocio === false);
  if (temNegocio === false && modo === "negocios") { modo = "pessoal"; try { localStorage.setItem("hf-chat-modo", "pessoal"); } catch {} }
}
async function conferirTemNegocio() {
  const chave = "hf-tem-negocio-" + eu.uid;
  try { const v = localStorage.getItem(chave); if (v != null) { temNegocio = v === "1"; pintarAbaNegocios(); } } catch {}
  let n;
  try {
    const s = await fb.getDocs(fb.query(fb.collection(fb.db, "negocios"), fb.where("donoId", "==", eu.uid), fb.limit(1)));
    if (semResposta(s)) { negocioConferidoEm = 1; return; } // sem conexão: fica como estava e confere de novo ao voltar para cá
    n = s.size;
  } catch { return; }
  negocioConferidoEm = Date.now();
  mudouTemNegocio(n > 0);
  try { localStorage.setItem(chave, temNegocio ? "1" : "0"); } catch {}
}
let negocioConferidoEm = 0;
function mudouTemNegocio(tem) {
  const novo = tem && temNegocio === false;
  temNegocio = tem;
  pintarAbaNegocios(); renderizarLista();
  if (novo) { meusNegociosChat = null; carregarNotasClientes(); }
}
// Criou o 1º negócio (ou excluiu o último) com o Mensagens aberto: a aba Negócios aparece ou some na hora. Na rede o
// Mensagens fica carregado o dia todo, e antes só mudava ao recarregar. negocios.js avisa pelo aparelho; feito em outro
// aparelho, confere ao voltar para cá (no máximo a cada 10 min).
addEventListener("storage", (e) => { if (eu && e.key === "hf-tem-negocio-" + eu.uid && e.newValue != null) { meusNegociosChat = null; mudouTemNegocio(e.newValue === "1"); } });
const reconferirNegocio = () => { if (eu && negocioConferidoEm && !escondida() && Date.now() - negocioConferidoEm > 10 * 60000) { conferirTemNegocio(); relerClassificacao(); } };
// Classificou em outro aparelho: aparece aqui também, sem recarregar.
async function relerClassificacao() {
  try {
    const cc = (await fb.getDoc(fb.doc(fb.db, "usuarios", eu.uid))).data()?.classConversas || {};
    if (JSON.stringify(cc) === JSON.stringify(classConversas)) return;
    classConversas = cc; renderizarLista(); if (ativa) pintarAssuntoTopo();
  } catch {}
}
addEventListener("hf:gaveta", reconferirNegocio);
document.addEventListener("visibilitychange", reconferirNegocio);
function trocarModo(novo) {
  if (novo === modo) return;
  modo = novo; vistoVisita = null; soPerdidas = false;
  window.__hfMostrarTopoLista?.(true);
  document.body.classList.toggle("modo-chamadas", modo === "chamadas");
  pintarFab();
  // A lupa do topo serve às duas listas: conversas ou chamadas.
  const bc = $("buscaConversas");
  bc.value = modo === "chamadas" ? buscaChamadas : "";
  bc.placeholder = modo === "chamadas" ? "Pesquisar chamadas" : "Pesquisar conversa";
  bc.setAttribute("aria-label", bc.placeholder);
  if (modo === "chamadas") { pintarModos(); renderizarChamadas(); return; }
  try { localStorage.setItem("hf-chat-modo", modo); } catch {}
  if (filtro.startsWith("assunto:")) filtro = "todas";
  document.querySelectorAll(".pill[data-filtro]").forEach((x) => { const sel = x.dataset.filtro === filtro; x.classList.toggle("on", sel); x.setAttribute("aria-selected", sel ? "true" : "false"); });
  renderizarLista();
}
const ultimaAtualizacaoVista = new Map();
const contagens = new Map();

let ativa = null;            // { id, outroId, nome, foto, dados }
let pararMensagens = null, pararConversa = null, pararPresenca = null;
let mensagens = [];
let perfilOutroAtual = {};
let respondendo = null;
let anexo = null;
let primeiraRender = true;
let novasAbaixo = 0;
let timerDigitando = null;
let restritos = new Set();
let ocultasMsg = {};         // "apagar para mim": { idDaConversa: [ids] } (usuarios/{uid}.ocultasMsg)
const bloqueios = { meus: new Set(), deles: new Set() };
const bloqueado = (uid) => bloqueios.meus.has(uid) || bloqueios.deles.has(uid);

function obterPerfil(uid) {
  if (!uid) return Promise.resolve({});
  if (!perfis.has(uid)) {
    // Nome e foto de quem está na lista: cópia do aparelho por 10 min (a conversa aberta acompanha ao vivo).
    perfis.set(uid, (uid === eu?.uid ? docRapido(fb, fb.doc(fb.db, "perfis_publicos", uid), (s) => { if (s.exists()) Object.assign(meuPerfil || {}, s.data()); }) : docComValidade(fb, ["perfis_publicos", uid], 10 * 60000, { velho: 3 * 864e5 }))
      .then((s) => (s.exists() ? s.data() : {}))
      .catch(() => ({})));
  }
  return perfis.get(uid);
}

// Nomes e fotos de várias pessoas de uma vez (22/12/2026): antes era UMA leitura por pessoa, e a lista de conversas só
// aparecia depois da última resposta (com 40 conversas, segundos no 4G). Agora vêm em lote (docsPorIds); o que já se
// conhece (cópia de até 3 dias, ou a última lista guardada) aparece na hora e o servidor confere por trás.
const nomesGuardados = new Map(); // uid -> { nome, nickname, verificado, fotoPerfil } da última lista
const VELHO_PERFIL = 3 * 86400000;
function chegaramPerfis(mapa) {
  mapa.forEach((d, u) => { if (d) perfis.set(u, Promise.resolve(d)); });
  let mudou = false;
  conversas.forEach((c) => {
    const d = mapa.get(c.outroId); if (!d) return;
    const n = { nome: d.nome || "Usuário", nick: d.nickname || "", verificado: !!d.verificado, foto: d.fotoPerfil || "" };
    if (Object.keys(n).some((k) => c[k] !== n[k])) { Object.assign(c, n); mudou = true; }
  });
  if (mudou) { renderizarLista(); guardarConversas(); }
}
async function perfisDaLista(uids) {
  const falta = [...new Set(uids)].filter((u) => u && u !== eu.uid && !perfis.has(u));
  if (!falta.length) return;
  const lendo = docsPorIds(fb, "perfis_publicos", falta, 10 * 60000, { velho: VELHO_PERFIL, aoAtualizar: chegaramPerfis });
  if (falta.every((u) => nomesGuardados.has(u))) { lendo.then(chegaramPerfis).catch(() => {}); return; }
  try { (await lendo).forEach((d, u) => { if (d) perfis.set(u, Promise.resolve(d)); }); } catch {}
}
// O que já se sabe da pessoa, sem outra leitura.
const perfilConhecido = async (uid) => (perfis.has(uid) || uid === eu.uid ? obterPerfil(uid) : nomesGuardados.get(uid) || {});

const refConversa = (id) => fb.doc(fb.db, "conversas", id);

// ---------- publicação enviada (cartão com a foto) ----------
// O cartão guarda só o link (feed.html?post=ID; os antigos, usuarios.html?post=ID); a foto, o autor e a legenda vêm da publicação
// (cópia do aparelho por 10 min). Publicação apagada: "Publicação indisponível".
const postsLidos = new Map();
function lerPublicacao(id) {
  if (!postsLidos.has(id)) postsLidos.set(id, docComValidade(fb, ["diario", id], 10 * 60000).then((s) => (s.exists() ? { id, ...s.data() } : null)).catch((e) => (e?.code === "permission-denied" ? null : undefined)));
  return postsLidos.get(id);
}
// Resumo das curtidas da publicação (diario_notas), lido uma vez por publicação.
const notasLidas = new Map();
function lerNotas(id) {
  if (!notasLidas.has(id)) notasLidas.set(id, docComValidade(fb, ["diario_notas", id], 10 * 60000).then((s) => (s.exists() ? s.data() : null)).catch(() => null));
  return notasLidas.get(id);
}
const SVG_PC = {
  diario: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="7" rx="2"/><rect x="4" y="13" width="16" height="7" rx="2"/></svg>',
  seta: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>',
  curtir: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.500S3.500 15.700 3.500 9.500A4.800 4.800 0 0 1 12 6.400a4.800 4.800 0 0 1 8.500 3.100c0 6.200-8.500 11-8.500 11z" fill="currentColor"/></svg>',
  estrela: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.7 5.5 6 .9-4.4 4.2 1 6-5.3-2.8-5.3 2.8 1-6-4.4-4.2 6-.9z"/></svg>',
  enquete: '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:12px;height:12px;fill:none;stroke:currentColor;stroke-width:2.4"><path d="M5 6h9M5 12h14M5 18h6"/></svg>',
  sumiu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 6.1A9.7 9.7 0 0112 6c5 0 8.5 4.2 9.5 6-.5.9-1.6 2.5-3.2 3.8M6.4 7.6C4.6 8.9 3.2 10.8 2.5 12c1 1.8 4.5 6 9.5 6 1.5 0 2.9-.4 4.1-1"/></svg>'
};
const tomDe = (id) => { let h = 0; for (const ch of String(id || "")) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h % 5; };
function cartaoPublicacao(c) {
  const id = (String(c.link || "").match(/[?&]post=([\w-]+)/) || [])[1] || "";
  const a = document.createElement("a"); a.className = "pc"; a.href = id ? `feed.html?post=${encodeURIComponent(id)}` : "#";
  a.setAttribute("aria-label", "Abrir a publicação");
  const cab = document.createElement("div"); cab.className = "pc-cab";
  const av = document.createElement("span"); av.className = "avatar pc-av";
  const nomeIni = String(c.sub || "").replace(/^Publicação de /, "") || "Publicação";
  pintarAvatar(av, "", nomeIni);
  const quemBox = document.createElement("span"); quemBox.className = "pc-quem";
  const quem = document.createElement("strong"); quem.textContent = nomeIni;
  const sub = document.createElement("small"); sub.textContent = "Publicação no Diário";
  quemBox.append(quem, sub);
  const selo = document.createElement("span"); selo.className = "pc-selo"; selo.innerHTML = SVG_PC.diario; selo.append("Diário");
  cab.append(av, quemBox, selo);
  const midia = document.createElement("div"); midia.className = "pc-midia carregando";
  const foto0 = urlSegura(c.foto);
  if (foto0) { const im = document.createElement("img"); im.src = foto0; im.alt = ""; im.loading = "lazy"; midia.appendChild(im); }
  const corpo = document.createElement("div"); corpo.className = "pc-corpo";
  const info = document.createElement("div"); info.className = "pc-info";
  const leg = document.createElement("div"); leg.className = "pc-leg";
  const titulo = String(c.titulo || "");
  leg.textContent = /^Publicação de /.test(titulo) ? "" : titulo;
  corpo.append(info, leg);
  const ver = document.createElement("span"); ver.className = "pc-ver"; ver.append("Ver publicação"); ver.insertAdjacentHTML("beforeend", SVG_PC.seta);
  a.append(cab, midia, corpo, ver);
  if (!id) { midia.classList.remove("carregando"); return a; }
  lerPublicacao(id).then((p) => {
    midia.classList.remove("carregando");
    if (p === null) {
      a.classList.add("sumiu"); midia.replaceChildren(); midia.insertAdjacentHTML("afterbegin", SVG_PC.sumiu); midia.append("Publicação indisponível");
      leg.textContent = "Ela foi apagada ou não está mais disponível."; ver.remove(); a.removeAttribute("href"); return;
    }
    if (!p) return; // sem internet: fica o que veio no cartão
    const fotos = (Array.isArray(p.midias) && p.midias.length ? p.midias : [p.mediaUrl]).map((u) => urlSegura(u)).filter(Boolean);
    if (p.mediaTipo === "video" && fotos[0]) {
      const v = document.createElement("video"); v.src = fotos[0]; v.muted = true; v.playsInline = true; v.preload = "metadata";
      const play = document.createElement("span"); play.className = "pc-play"; play.innerHTML = SVG_PC.play;
      midia.replaceChildren(v, play);
    } else if (fotos[0]) {
      const im = document.createElement("img"); im.src = fotos[0]; im.alt = p.texto ? String(p.texto).slice(0, 80) : "Foto da publicação"; im.loading = "lazy"; im.decoding = "async";
      // Mesma proporção da publicação (entre 4:5 e 1,91:1), sem cortar de novo.
      im.addEventListener("load", () => { const r = im.naturalWidth / Math.max(1, im.naturalHeight); midia.style.setProperty("--prop", String(Math.min(1.91, Math.max(0.8, r)))); }, { once: true });
      midia.replaceChildren(im);
      if (fotos.length > 1) {
        const n = document.createElement("span"); n.className = "pc-n"; n.textContent = `1/${fotos.length}`;
        const pts = document.createElement("span"); pts.className = "pc-pontos"; for (let i = 0; i < Math.min(fotos.length, 5); i++) pts.appendChild(document.createElement("i"));
        midia.append(n, pts);
      }
    } else {
      // Só texto (ou enquete): cartão com aspas, como no perfil.
      midia.classList.add("so-texto"); midia.dataset.tom = String(tomDe(id));
      const cit = document.createElement("div"); cit.className = "pc-citacao";
      if (p.enquete?.pergunta) {
        const e = document.createElement("span"); e.className = "pc-enq"; e.innerHTML = SVG_PC.enquete; e.append("Enquete");
        const t = document.createElement("p"); t.textContent = p.enquete.pergunta;
        const ops = document.createElement("div"); ops.className = "pc-ops";
        (p.enquete.opcoes || []).slice(0, 4).forEach((o) => { const x = document.createElement("span"); x.textContent = String(o?.texto ?? o ?? ""); ops.appendChild(x); });
        cit.append(e, t, ops);
      } else { const t = document.createElement("p"); t.textContent = String(p.texto || "").slice(0, 400); cit.appendChild(t); }
      midia.replaceChildren(cit);
    }
    // Legenda como no Instagram: nome em negrito e o texto ao lado (no cartão de texto, o texto já está em cima).
    const autor = p.nome || nomeIni;
    if (fotos[0] && p.texto) { const b = document.createElement("b"); b.textContent = autor; leg.replaceChildren(b, document.createTextNode(String(p.texto))); }
    else leg.textContent = "";
    const quando = ms(p.criadoEm) ? tempoRel(ms(p.criadoEm)) : "";
    obterPerfil(p.autorId).then((pf) => {
      quem.textContent = pf.nome || p.nome || "Usuário"; pintarAvatar(av, pf.fotoPerfil, pf.nome || p.nome);
      sub.textContent = [pf.nickname ? "@" + pf.nickname : "", quando].filter(Boolean).join(" · ") || "Publicação no Diário";
      if (leg.firstChild?.tagName === "B") leg.firstChild.textContent = pf.nome || autor;
    }).catch(() => {});
    lerNotas(id).then((r) => {
      if (!r?.total) return;
      const b = document.createElement("b"); b.innerHTML = SVG_PC.curtir; b.append(String(r.total));
      info.replaceChildren(b, document.createTextNode(r.total === 1 ? "curtida" : "curtidas"));
    });
  });
  return a;
}
// "há 3 h", "há 2 d" (curto, para o cartão).
function tempoRel(t) {
  const s = Math.max(0, (Date.now() - t) / 1000);
  if (s < 3600) return `há ${Math.max(1, Math.round(s / 60))} min`;
  if (s < 86400) return `há ${Math.round(s / 3600)} h`;
  if (s < 7 * 86400) return `há ${Math.round(s / 86400)} d`;
  return new Date(t).toLocaleDateString("pt-BR", { day: "numeric", month: "short" });
}
// ---------- flash (resposta, reação, menção, enviado ou repostado): cartão com a miniatura ----------
// O cartão guarda só o id do flash; a foto vem do flash enquanto ele existe (24 h). Depois: "Flash indisponível".
const flashesLidos = new Map();
function lerFlash(id) {
  if (!flashesLidos.has(id)) flashesLidos.set(id, fb.getDoc(fb.doc(fb.db, "stories", id)).then((s) => {
    if (!s.exists()) return null;
    const d = s.data({ serverTimestamps: "estimate" });
    return Date.now() - (ms(d.criadoEm) || Date.now()) < 864e5 ? { id, ...d } : null;
  }).catch((e) => (e?.code === "permission-denied" ? null : undefined))); // depois das 24 h o flash vai para o arquivo (só o autor lê)
  return flashesLidos.get(id);
}
// Tocar num flash do chat (resposta, reação, menção, enviado, resposta da caixa) abre o visor JÁ, como o Instagram:
// - na rede (rede.html): no quadro do Diário, que já está carregado, por cima do chat (rede-app.js abrirFlash);
//   fechar volta para a conversa como estava;
// - fora da rede: troca de página como antes, mas o flash que o chat já leu vai junto (não baixa de novo) e fechar
//   volta para cá.
// Antes: a página do Diário inteira carregava no lugar do chat e o visor ainda esperava baixar todos os flashes da pessoa.
function ligarFlashDireto(a, id, { repostar = false } = {}) {
  if (!a || !id) return;
  const tocar = (e) => {
    if (e.defaultPrevented || e.button > 0 || e.metaKey || e.ctrlKey || e.shiftKey || !a.getAttribute("href")) return;
    e.preventDefault(); e.stopPropagation();
    abrirFlashDireto(id, a.href, { repostar });
  };
  a.addEventListener("click", tocar);
  // O dedo encostou: já começa a ler (se ainda não leu) para o visor abrir com a foto pronta.
  a.addEventListener("pointerdown", () => { lerFlash(id); }, { passive: true });
}
let abrindoFlash = false;
async function abrirFlashDireto(id, href, { repostar = false } = {}) {
  if (abrindoFlash) return;
  abrindoFlash = true;
  try {
    const f = await Promise.race([lerFlash(id), new Promise((ok) => setTimeout(() => ok(undefined), 4000))]);
    if (f === null) { toast("Esse flash não está mais disponível (passou de 24 horas)."); return; }
    const texto = f ? textoDoFlash(f) : "";
    const S = casca();
    if (S?.abrirFlash && await S.abrirFlash(id, texto, { repostar })) return;
    if (!repostar) guardarParaAbrir(texto);
    // Na rede o link abre neste quadro; fora dela, na página de cima (a gaveta do chat fica dentro de outra página).
    if (S) location.href = href; else (window.top || window).location.href = href;
  } finally { setTimeout(() => { abrindoFlash = false; }, 600); }
}
function rotuloFlash(c, meu) {
  const quem = String(c.nome || "alguém").split(" ")[0];
  switch (c.acao) {
    case "resposta": return meu ? `Você respondeu ao flash de ${quem}` : "Respondeu ao seu flash";
    case "reacao":
      if (c.emoji === "⭐") return meu ? `Você curtiu o flash de ${quem}` : "Curtiu o seu flash";
      return meu ? `Você reagiu ao flash de ${quem}` : "Reagiu ao seu flash";
    case "mencao": return meu ? "Você mencionou no seu flash" : "Mencionou você no flash";
    case "repost": return meu ? "Você repostou o flash" : "Repostou o seu flash";
    case "negocio": { const n = String(c.negocioNome || "seu negócio").slice(0, 60); return meu ? `Você marcou ${n} no seu flash` : `Marcou ${n} no flash`; }
    default: return meu ? `Você enviou o flash de ${quem}` : `Enviou o flash de ${quem}`;
  }
}
const SVG_FC = {
  raio: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 2L4 14h7l-1.5 8L20 10h-7z"/></svg>',
  olho: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/></svg>',
  mais: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  sumiu: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>'
};
// Resposta da caixa de perguntas (o dono da caixa respondeu a quem escreveu, como no Instagram):
// cartao {tipo:"caixa", pergunta, resposta, cor, itemTipo f|d, itemId, autorId (dono da caixa)}.
const FAIXA_CX = { branco: "linear-gradient(135deg, #00c2ff, #0066d6)", escuro: "linear-gradient(135deg, #2a3540, #151b21)", azul: "linear-gradient(135deg, #19b8f2, #0052d4)",
  rosa: "linear-gradient(135deg, #ff5f95, #c2185b)", laranja: "linear-gradient(135deg, #ffb347, #ff6a00)", verde: "linear-gradient(135deg, #34d399, #0f8a5f)", roxo: "linear-gradient(135deg, #a855f7, #5b21b6)" };
const SVG_CX = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M9.6 9.6a2.4 2.4 0 1 1 3.4 2.2c-.6.3-1 .8-1 1.5M12 16h.01"/></svg>';
function cartaoCaixa(c, m) {
  const meu = m.remetenteId === eu.uid;
  const box = document.createElement("div"); box.className = "rsp";
  const rot = document.createElement("span"); rot.className = "rsp-rot";
  rot.textContent = meu ? "Você respondeu a uma resposta da sua caixa" : "Respondeu à sua resposta";
  const id = /^[A-Za-z0-9]{1,64}$/.test(String(c.itemId || "")) ? c.itemId : "";
  // O cartão inteiro abre o flash / a publicação (sem botão a mais embaixo).
  const card = document.createElement(id ? "a" : "div"); card.className = "rsp-cx" + (c.cor === "escuro" ? " escuro" : "");
  card.style.setProperty("--cxm", FAIXA_CX[c.cor] || FAIXA_CX.branco);
  if (id) { card.target = "_top"; card.href = c.itemTipo === "f" ? `feed.html?flash=${encodeURIComponent(id)}` : `feed.html?post=${encodeURIComponent(id)}`; card.setAttribute("aria-label", c.itemTipo === "f" ? "Ver o flash" : "Ver a publicação"); if (c.itemTipo === "f") ligarFlashDireto(card, id); }
  const perg = document.createElement("strong"); perg.className = "cxm-perg"; perg.textContent = String(c.pergunta || "Caixa de perguntas").slice(0, 120);
  const resp = document.createElement("span"); resp.className = "cxm-resp"; resp.textContent = String(c.resposta || "").slice(0, 300);
  card.append(perg, resp);
  box.append(rot, card);
  return box;
}
// Resposta, reação, menção, envio e repost de flash: linha pequena + miniatura compacta + texto num balão comum.
function cartaoFlash(c, m) {
  const meu = m.remetenteId === eu.uid;
  const id = /^[A-Za-z0-9]{1,64}$/.test(String(c.flashId || "")) ? c.flashId : "";
  const box = document.createElement("div"); box.className = "rsp";
  const rot = document.createElement("span"); rot.className = "rsp-rot";
  rot.innerHTML = SVG_FC.raio; rot.append(rotuloFlash(c, meu));
  const quadro = document.createElement("div"); quadro.className = "rsp-quadro";
  const mini = document.createElement("a"); mini.className = "rsp-mini carregando"; mini.target = "_top";
  if (id) { mini.href = `feed.html?flash=${encodeURIComponent(id)}`; ligarFlashDireto(mini, id); }
  mini.setAttribute("aria-label", "Ver o flash");
  const topo = document.createElement("div"); topo.className = "fc-topo";
  const av = document.createElement("span"); av.className = "avatar"; pintarAvatar(av, "", c.nome || "Flash");
  const quem = document.createElement("b"); quem.textContent = String(c.nome || "Flash").split(" ")[0];
  const tempo = document.createElement("span"); tempo.className = "fc-tempo";
  topo.append(av, quem, tempo);
  mini.appendChild(topo);
  quadro.appendChild(mini);
  if (c.acao === "reacao" && c.emoji) { const e = document.createElement("span"); e.className = "rsp-emoji"; e.textContent = String(c.emoji).slice(0, 8); quadro.appendChild(e); }
  box.append(rot, quadro);
  if (c.texto) { const t = document.createElement("div"); t.className = "rsp-txt"; t.textContent = String(c.texto).slice(0, 300); box.appendChild(t); }
  let botao = null;
  if (c.acao === "mencao" && !meu && id) {
    botao = document.createElement("a"); botao.className = "rsp-btn"; botao.target = "_top"; botao.href = `feed.html?repostar=${encodeURIComponent(id)}`;
    ligarFlashDireto(botao, id, { repostar: true });
    botao.innerHTML = SVG_FC.mais; botao.append("Adicionar ao seu flash"); box.appendChild(botao);
  }
  if (!id) { mini.classList.remove("carregando"); return box; }
  obterPerfil(c.autorId).then((p) => { if (p?.nome) quem.textContent = String(p.nome).split(" ")[0]; pintarAvatar(av, p?.fotoPerfil, p?.nome || c.nome); }).catch(() => {});
  lerFlash(id).then((f) => {
    mini.classList.remove("carregando");
    if (f === undefined) return; // sem internet
    if (!f || f.tipo === "video" && !/^https:/.test(String(f.midia || ""))) {
      mini.classList.add("sumiu"); mini.removeAttribute("href"); mini.replaceChildren(); mini.insertAdjacentHTML("afterbegin", SVG_FC.sumiu);
      const t = document.createElement("span"); t.textContent = "Flash indisponível";
      const n = document.createElement("small"); n.textContent = "Fica no ar por 24 horas";
      mini.append(t, n);
      botao?.remove();
      return;
    }
    if (f.tipo === "video") { const v = document.createElement("video"); v.src = f.midia; v.muted = true; v.playsInline = true; v.preload = "metadata"; mini.prepend(v); }
    else if (urlSegura(f.midia)) { const im = document.createElement("img"); im.src = urlSegura(f.midia); im.alt = "Miniatura do flash"; im.loading = "lazy"; im.decoding = "async"; mini.prepend(im); }
    const resta = 864e5 - (Date.now() - (ms(f.criadoEm) || Date.now()));
    tempo.textContent = resta > 3600e3 ? `${Math.floor(resta / 3600e3)} h` : `${Math.max(1, Math.round(resta / 60e3))} min`;
    tempo.title = "Tempo até o flash sair do ar";
  });
  return box;
}
// Conta 6 s a partir de quando o aviso CHEGOU neste aparelho (e não pela hora do servidor): com o relógio do celular
// atrasado o "digitando..." ficava para sempre, e adiantado nunca aparecia (22/12/2026).
const avisosDigitando = new Map(); // uid -> { v, em }
function estaDigitando(dados, uid) {
  const v = ms(dados?.digitando?.[uid]);
  const a = avisosDigitando.get(uid);
  if (!a) avisosDigitando.set(uid, { v, em: v && Math.abs(Date.now() - v) < 6000 ? Date.now() : 0 });
  else if (v !== a.v) { a.em = v > a.v ? Date.now() : 0; a.v = v; }
  return Date.now() - avisosDigitando.get(uid).em < 6000;
}

// "lidoEm" é visto pelo outro (confirmação de leitura); "vistoEm" é só para o contador.
// Página fora da vista: aba escondida OU a gaveta do chat fechada (o iframe continua carregado por trás).
const escondida = () => document.hidden || (window.top !== window.self && window.__hfGavetaAberta === false);
// Conversa apagada "só para mim" conta como vista até ali (antes o título continuava mostrando não lida).
const minhaLeitura = (dados) => Math.max(ms(dados?.lidoEm?.[eu.uid]), ms(dados?.vistoEm?.[eu.uid]), ms(dados?.ocultaPara?.[eu.uid]));
const campoLeitura = (outroId) => (config.confirmacaoLeitura !== false && !restritos.has(outroId) ? "lidoEm" : "vistoEm");
const verLeituraDosOutros = () => config.confirmacaoLeitura !== false;

function calcularNaoLida(dados) {
  return !!dados.ultimaMensagemRemetenteId
    && dados.ultimaMensagemRemetenteId !== eu.uid
    && ms(dados.atualizadoEm) > minhaLeitura(dados);
}

// ======================================================
// Lista de conversas
// ======================================================
// Filtros por assunto (Pessoais, Serviços, Delivery...), só dos que existem nas suas conversas.
function pintarPillsAssunto() {
  const box = $("pillsAssunto");
  // Só na aba Negócios: as categorias que existem nas suas conversas de negócio.
  const presentes = Object.keys(ASSUNTOS).filter((k) => k !== "pessoal" && conversas.some((c) => assuntoDe(c.dados) === k && !restritos.has(c.outroId)));
  const mostrar = modo === "negocios" && filtro !== "restritas" && filtro !== "arquivadas" ? presentes : [];
  const chave = mostrar.join(",") + "|" + filtro;
  if (box.dataset.chave === chave) return;
  box.dataset.chave = chave;
  box.replaceChildren();
  mostrar.forEach((k) => {
    const b = document.createElement("button");
    b.type = "button";
    const on = filtro === "assunto:" + k;
    b.className = "pill assunto" + (on ? " on" : "");
    b.setAttribute("role", "tab");
    b.setAttribute("aria-selected", on ? "true" : "false");
    b.style.setProperty("--assunto", ASSUNTOS[k].cor);
    const bola = document.createElement("i");
    b.append(bola, document.createTextNode(ASSUNTOS[k].nome));
    b.addEventListener("click", () => {
      filtro = on ? "todas" : "assunto:" + k;
      document.querySelectorAll(".pill").forEach((x) => { const sel = x.dataset.filtro === filtro; x.classList.toggle("on", sel); x.setAttribute("aria-selected", sel ? "true" : "false"); });
      renderizarLista();
    });
    box.appendChild(b);
  });
}

const conversaArquivada = (c) => arquivadaPara(c.dados, eu?.uid);
function conversaOculta(c) {
  const t = ms(c.dados?.ocultaPara?.[eu?.uid]);
  return !!t && ms(c.dados?.atualizadoEm) <= t;
}
// Segurar (celular) seleciona a conversa, como no WhatsApp; clique direito (computador) abre as opções.
// aoSegurar(x, y, porToque). No Android o segurar também dispara "contextmenu": conta como toque.
// Depois de um "segurar", o dedo ainda está na tela: a lista muda (entra a seleção) e o "contextmenu"/"click" que o
// celular manda em seguida caía na conversa de baixo (marcava 2). Até o dedo sair (+350 ms) esses eventos são ignorados.
let toqueTravadoAte = 0;
const toqueTravado = () => Date.now() < toqueTravadoAte;
function travarToque() {
  toqueTravadoAte = Date.now() + 5000;
  const soltar = () => { toqueTravadoAte = Date.now() + 350; ["pointerup", "pointercancel", "touchend", "touchcancel"].forEach((ev) => document.removeEventListener(ev, soltar, true)); };
  ["pointerup", "pointercancel", "touchend", "touchcancel"].forEach((ev) => document.addEventListener(ev, soltar, true));
}
function ligarToqueLongo(el, aoSegurar) {
  let timer = null, x0 = 0, y0 = 0, tipo = "mouse";
  const cancelar = () => { clearTimeout(timer); timer = null; };
  el.addEventListener("pointerdown", (e) => {
    if (e.button > 0) return;
    x0 = e.clientX; y0 = e.clientY; tipo = e.pointerType || "mouse";
    delete el.dataset.segurou;
    cancelar();
    // Se a lista for refeita com o dedo na tela (alguém digitando, mensagem chegando), o "soltar" não chega neste item: um
    // toque simples abria a conversa e ligava a seleção escondida atrás dela.
    ["pointerup", "pointercancel"].forEach((ev) => document.addEventListener(ev, cancelar, { capture: true, once: true }));
    timer = setTimeout(() => { timer = null; el.dataset.segurou = "1"; travarToque(); if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(15); aoSegurar(x0, y0, tipo !== "mouse"); }, 450);
  });
  el.addEventListener("pointermove", (e) => { if (timer && Math.hypot(e.clientX - x0, e.clientY - y0) > 10) cancelar(); });
  ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => el.addEventListener(ev, cancelar));
  el.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    if (toqueTravado()) return;
    const toque = (e.pointerType && e.pointerType !== "mouse") || (tipo !== "mouse" && !e.button);
    if (toque) { if (!el.dataset.segurou) { cancelar(); el.dataset.segurou = "1"; travarToque(); aoSegurar(e.clientX, e.clientY, true); } return; }
    cancelar(); aoSegurar(e.clientX, e.clientY, false);
  });
}

function abrirMenuItemConversa(c, x, y) {
  const menu = $("menuMsg");
  menu.replaceChildren();
  const arquivada = conversaArquivada(c);
  [
    { rotulo: "Selecionar", icone: "selecionar", acao: () => entrarSelecao(c.id) },
    { rotulo: assuntoDe(c.dados) === "pessoal" ? "Classificar: Pessoal" : `Classificar: ${ASSUNTOS[assuntoDe(c.dados)].nome}`, icone: "etiqueta", acao: () => setTimeout(() => abrirMenuAssunto(c), 0) },
    { rotulo: fixada(c) ? "Desafixar" : "Fixar no topo", icone: "pin", acao: () => marcarConversa(c, "fixadaPara", !fixada(c)) },
    { rotulo: silenciada(c) ? "Reativar avisos" : "Silenciar avisos", icone: "relogio", acao: () => marcarConversa(c, "silenciadaPara", !silenciada(c)) },
    { rotulo: arquivada ? "Desarquivar" : "Arquivar", icone: "arquivo", acao: () => arquivarConversa(c, !arquivada) },
    { rotulo: "Apagar conversa", icone: "lixo", perigo: true, acao: () => apagarConversaParaMim(c) }
  ].forEach((op) => {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("role", "menuitem");
    if (op.perigo) b.className = "perigo";
    b.append(icone(op.icone, "i"), document.createTextNode(op.rotulo));
    b.addEventListener("click", (e) => { e.stopPropagation(); fecharMenu(); op.acao(); });
    menu.appendChild(b);
  });
  menu.hidden = false;
  const r = menu.getBoundingClientRect();
  menu.style.left = Math.max(8, Math.min(x, innerWidth - r.width - 8)) + "px";
  menu.style.top = Math.max(8, Math.min(y, innerHeight - r.height - 8)) + "px";
  setTimeout(() => menu.querySelector("button")?.focus(), 0);
}
// Sem internet a gravação fica na fila do aparelho e só "termina" quando a conexão volta: não segura a tela (a barra de
// seleção ficava presa e "Apagar" parecia não funcionar).
const semEsperar = (p) => Promise.race([p, new Promise((r) => setTimeout(r, 1500))]);
// Fixar no topo / silenciar: cada pessoa marca só para si (regras: soMinhaChave).
const fixada = (c) => !!c.dados?.fixadaPara?.[eu.uid];
const silenciada = (c) => !!c.dados?.silenciadaPara?.[eu.uid];
async function marcarConversa(c, campo, ligar) {
  try {
    await semEsperar(fb.setDoc(refConversa(c.id), { [campo]: { [eu.uid]: ligar ? true : null } }, { merge: true }));
    toast(campo === "fixadaPara" ? (ligar ? "Conversa fixada no topo" : "Conversa desafixada") : (ligar ? "Avisos silenciados para esta conversa" : "Avisos reativados"));
  } catch (e) { console.error(e); toast("Não foi possível alterar agora."); }
}
// Fecha a conversa pelo mesmo caminho da seta: sem deixar um passo no histórico (o "voltar" do celular reabria a arquivada).
function voltarParaLista() { const passo = history.state?.conversa; fecharConversa({ historico: !passo }); if (passo) history.back(); }
const gravarArquivo = (id, arquivar) => semEsperar(fb.setDoc(refConversa(id), { arquivadaPara: { [eu.uid]: arquivar ? fb.serverTimestamp() : null } }, { merge: true }));
// Última arquivada tirada do filtro "Arquivadas": volta para a lista (ficava numa tela vazia).
function sairDasArquivadas() { if (filtro === "arquivadas" && !conversas.some((c) => conversaArquivada(c) && !conversaOculta(c))) document.querySelector('.pill[data-filtro="todas"]')?.click(); }
async function arquivarConversa(c, arquivar) {
  // Arquivar com a conversa aberta fecha e volta para a lista, como nos outros mensageiros (23/12/2026: ela continuava aberta e
  // parecia que nada tinha acontecido). No toque do aviso dá para desfazer.
  if (arquivar && ativa?.id === c.id) voltarParaLista();
  try {
    await gravarArquivo(c.id, arquivar);
    if (!arquivar) { sairDasArquivadas(); toast("Conversa desarquivada"); return; }
    toast("Conversa arquivada · toque para desfazer", () => gravarArquivo(c.id, false).then(() => toast("Conversa de volta à lista")).catch(() => toast("Não foi possível desfazer agora.")));
  } catch (e) { console.error(e); toast("Não foi possível arquivar agora."); }
}
async function apagarConversaParaMim(c) {
  if (!(await confirmarHF({ titulo: `Apagar a conversa com ${c.nome}?`, ok: "Apagar", icone: "lixo", texto: `Ela some da sua lista e as mensagens antigas ficam ocultas só para você. A outra pessoa continua vendo.` }))) return;
  try {
    await semEsperar(fb.setDoc(refConversa(c.id), { ocultaPara: { [eu.uid]: fb.serverTimestamp() }, arquivadaPara: { [eu.uid]: null } }, { merge: true }));
    if (ativa?.id === c.id) depoisDoMenu(voltarParaLista);
    toast("Conversa apagada");
  } catch (e) { console.error(e); toast("Não foi possível apagar agora."); }
}

// ---------- seleção de várias conversas ----------
let selecionando = false;
const selecionadas = new Set();
let visiveisNaLista = [];
function entrarSelecao(id) {
  selecionando = true;
  selecionadas.clear();
  if (id) selecionadas.add(id);
  document.body.classList.add("selecionando");
  $("barraSelecao").hidden = false;
  renderizarLista();
}
function sairSelecao() {
  selecionando = false;
  selecionadas.clear();
  document.body.classList.remove("selecionando");
  $("barraSelecao").hidden = true;
  renderizarLista();
}
function alternarSelecao(id) {
  if (selecionadas.has(id)) selecionadas.delete(id); else selecionadas.add(id);
  if (!selecionadas.size) { sairSelecao(); return; }
  renderizarLista();
}
function pintarSelecao() {
  const n = selecionadas.size;
  $("selConta").textContent = String(n);
  const rot = $("selRotulo"); if (rot) rot.textContent = n === 1 ? "selecionada" : "selecionadas";
  ["selArquivar", "selApagar", "selFixar", "selSilenciar"].forEach((id) => { $(id).disabled = !n; });
  const arq = filtro === "arquivadas";
  $("selArquivar").setAttribute("aria-label", arq ? "Desarquivar selecionadas" : "Arquivar selecionadas");
  $("selArquivar").title = arq ? "Desarquivar" : "Arquivar";
  const sel = conversas.filter((c) => selecionadas.has(c.id));
  const todasFix = sel.length && sel.every(fixada), todasSil = sel.length && sel.every(silenciada);
  $("selFixar").title = todasFix ? "Desafixar" : "Fixar"; $("selFixar").setAttribute("aria-label", $("selFixar").title);
  $("selFixar").classList.toggle("on", !!todasFix);
  $("selSilenciar").title = todasSil ? "Reativar avisos" : "Silenciar"; $("selSilenciar").setAttribute("aria-label", $("selSilenciar").title);
  $("selSilenciar").classList.toggle("on", !!todasSil);
  $("selSilenciar").querySelector("use")?.setAttribute("href", todasSil ? "#i-sino" : "#i-sino-off");
  $("selFixar").querySelector("use")?.setAttribute("href", todasFix ? "#i-pin-off" : "#i-pin");
}
// Uma conversa com bloqueio não pode ser alterada (regras): faz as outras e avisa.
function avisarLote(resultados, acao, sair = true) {
  const ok = resultados.filter((x) => x.status === "fulfilled").length;
  const falhou = resultados.length - ok;
  resultados.filter((x) => x.status === "rejected").forEach((x) => console.warn("Conversa não alterada:", x.reason?.code || x.reason));
  const plural = (n) => `${n} ${n === 1 ? "conversa" : "conversas"} ${acao}${n === 1 ? "" : "s"}`;
  if (!falhou) toast(plural(ok));
  else if (ok) toast(`${plural(ok)}. ${falhou} não ${falhou === 1 ? "pôde" : "puderam"} ser alterada${falhou === 1 ? "" : "s"} (conta bloqueada).`);
  else toast("Não foi possível alterar: conversas com contas bloqueadas não podem ser mexidas.");
  if (sair) sairSelecao(); else renderizarLista();
}
$("selSair").addEventListener("click", sairSelecao);
// "Voltar" do celular / Esc saem da seleção (voltar.js trata a barra como uma janela aberta).
$("barraSelecao").addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); sairSelecao(); } });
// Fixar / silenciar em lote: se todas já estão, desfaz; senão liga em todas.
async function marcarLote(campo, teste, acao) {
  const lista = conversas.filter((c) => selecionadas.has(c.id));
  if (!lista.length) return;
  const ligar = !lista.every(teste);
  // Fixar e silenciar NÃO saem da seleção (pedido do dono): dá para fixar, silenciar e arquivar as mesmas de uma vez.
  // Muda na hora na lista (sem esperar o servidor), o que falhar volta quando a conversa atualizar.
  lista.forEach((c) => { c.dados[campo] = { ...(c.dados[campo] || {}), [eu.uid]: ligar ? true : null }; });
  renderizarLista();
  const r = await Promise.allSettled(lista.map((c) => semEsperar(fb.setDoc(refConversa(c.id), { [campo]: { [eu.uid]: ligar ? true : null } }, { merge: true }))));
  avisarLote(r, ligar ? acao[0] : acao[1], false);
}
$("selFixar").addEventListener("click", () => marcarLote("fixadaPara", fixada, ["fixada", "desafixada"]));
$("selSilenciar").addEventListener("click", () => marcarLote("silenciadaPara", silenciada, ["silenciada", "reativada"]));
$("selMais").addEventListener("click", (e) => {
  e.stopPropagation();
  const r = $("selMais").getBoundingClientRect();
  const sel = conversas.filter((c) => selecionadas.has(c.id));
  const todas = visiveisNaLista.length && visiveisNaLista.every((c) => selecionadas.has(c.id));
  const ops = [{ rotulo: todas ? "Desmarcar todas" : "Selecionar todas", icone: "selecionar", acao: () => {
    visiveisNaLista.forEach((c) => (todas ? selecionadas.delete(c.id) : selecionadas.add(c.id)));
    if (!selecionadas.size) sairSelecao(); else renderizarLista();
  } }];
  if (sel.length === 1) {
    const c = sel[0];
    ops.push({ rotulo: assuntoDe(c.dados) === "pessoal" ? "Classificar: Pessoal" : `Classificar: ${ASSUNTOS[assuntoDe(c.dados)].nome}`, icone: "etiqueta", acao: () => { sairSelecao(); setTimeout(() => abrirMenuAssunto(c), 0); } });
    ops.push({ rotulo: "Abrir conversa", icone: "chat", acao: () => { sairSelecao(); abrirConversa(c.id); } });
  }
  const menu = $("menuMsg");
  menu.replaceChildren();
  ops.forEach((op) => {
    const b = document.createElement("button");
    b.type = "button"; b.setAttribute("role", "menuitem");
    b.append(icone(op.icone, "i"), document.createTextNode(op.rotulo));
    b.addEventListener("click", (ev) => { ev.stopPropagation(); fecharMenu(); op.acao(); });
    menu.appendChild(b);
  });
  menu.hidden = false;
  const m = menu.getBoundingClientRect();
  menu.style.left = Math.max(8, Math.min(r.right - m.width, innerWidth - m.width - 8)) + "px";
  menu.style.top = Math.max(8, Math.min(r.bottom + 4, innerHeight - m.height - 8)) + "px";
});
$("selArquivar").addEventListener("click", async () => {
  const lista = conversas.filter((c) => selecionadas.has(c.id));
  if (!lista.length) return;
  const arquivar = filtro !== "arquivadas";
  const r = await Promise.allSettled(lista.map((c) => semEsperar(fb.setDoc(refConversa(c.id), { arquivadaPara: { [eu.uid]: arquivar ? fb.serverTimestamp() : null } }, { merge: true }))));
  avisarLote(r, arquivar ? "arquivada" : "desarquivada");
  if (!arquivar) sairDasArquivadas();
});
$("selApagar").addEventListener("click", async () => {
  const lista = conversas.filter((c) => selecionadas.has(c.id));
  if (!lista.length) return;
  if (!(await confirmarHF({ titulo: `Apagar ${lista.length} ${lista.length === 1 ? "conversa" : "conversas"}?`, texto: "Elas somem da sua lista e as mensagens antigas ficam ocultas só para você. A outra pessoa continua vendo.", ok: "Apagar", icone: "lixo" }))) return;
  const r = await Promise.allSettled(lista.map((c) => semEsperar(fb.setDoc(refConversa(c.id), { ocultaPara: { [eu.uid]: fb.serverTimestamp() }, arquivadaPara: { [eu.uid]: null } }, { merge: true }))));
  if (ativa && r.some((x, i) => x.status === "fulfilled" && lista[i].id === ativa.id)) fecharConversa();
  avisarLote(r, "apagada");
});

function pintarModos() {
  const visiveis = conversas.filter((c) => !c.pedido && !conversaOculta(c) && !conversaArquivada(c) && !restritos.has(c.outroId));
  document.querySelectorAll(".modos [data-modo]").forEach((b) => {
    b.setAttribute("aria-selected", b.dataset.modo === modo ? "true" : "false");
    const n = b.dataset.modo === "chamadas" ? perdidasNovas() : visiveis.filter((c) => c.naoLida && modoDe(c) === b.dataset.modo).length;
    const bd = b.querySelector(".modo-n");
    bd.hidden = !n || b.dataset.modo === modo;
    bd.textContent = n > 99 ? "99+" : String(n);
    if (b.dataset.modo === "chamadas") b.setAttribute("aria-label", bd.hidden ? "Chamadas" : `Chamadas, ${n} ${n === 1 ? "perdida nova" : "perdidas novas"}`);
  });
}
document.querySelectorAll(".modos [data-modo]").forEach((b) => b.addEventListener("click", () => trocarModo(b.dataset.modo)));

// ---------- Online agora (como o chat do antigo Facebook, 10/11/2026) ----------
// Uma consulta só: perfis_publicos com ultimoAcesso nos últimos 10 min (até 80; presenca.js grava a cada 4 min com a página
// à vista), relida de 2 em 2 min enquanto a lista aparece. Na lista de conversas entram só os SEUS contatos (as pessoas das
// suas conversas e quem você segue); em "Nova conversa", todos os online (os contatos primeiro). Quem escondeu o online
// (ultimoAcesso null, Configurações) não aparece, e quem escondeu o próprio não vê o dos outros (como no WhatsApp).
const ONLINE_MS = 4 * 60000; // o mesmo do presenca.js
let onlineTodos = [], onlineEm = 0, onlineLendo = null, seguindoChat = null;
const onlineSet = () => new Set(onlineTodos.filter((p) => Date.now() - ms(p.ultimoAcesso) < ONLINE_MS).map((p) => p.uid));
function lerOnline(forcar = false) {
  if (!eu || config.mostrarOnline === false) { onlineTodos = []; return Promise.resolve(onlineTodos); }
  if (!forcar && Date.now() - onlineEm < 2 * 60000) return Promise.resolve(onlineTodos);
  if (onlineLendo) return onlineLendo;
  seguindoChat ||= docsComValidade(fb, "seguindo-" + eu.uid, fb.query(fb.collection(fb.db, "relacoes"), fb.where("tipo", "==", "seguir"), fb.where("seguidorId", "==", eu.uid), fb.limit(500)), 15 * 60000)
    .then((s) => new Set(s.docs.map((d) => d.data().alvoId))).catch(() => new Set());
  const desde = fb.Timestamp.fromMillis(Date.now() - ONLINE_MS);
  onlineLendo = Promise.all([
    fb.getDocs(fb.query(fb.collection(fb.db, "perfis_publicos"), fb.where("ultimoAcesso", ">=", desde), fb.orderBy("ultimoAcesso", "desc"), fb.limit(80))),
    seguindoChat
  ]).then(([s, seg]) => {
    const contatos = new Set([...conversas.map((c) => c.outroId), ...seg]);
    onlineTodos = s.docs.map((d) => ({ uid: d.id, ...d.data() }))
      .filter((p) => p.uid !== eu.uid && p.nome && !bloqueado(p.uid) && !restritos.has(p.uid))
      .map((p) => ({ ...p, contato: contatos.has(p.uid), conv: conversas.find((c) => c.outroId === p.uid && !conversaOculta(c)) }))
      .sort((a, b) => (b.conv ? 1 : 0) - (a.conv ? 1 : 0) || (b.contato ? 1 : 0) - (a.contato ? 1 : 0) || ms(b.conv?.dados.atualizadoEm) - ms(a.conv?.dados.atualizadoEm) || ms(b.ultimoAcesso) - ms(a.ultimoAcesso));
    onlineEm = Date.now();
    return onlineTodos;
  }).catch((e) => { console.warn("Online agora:", e); return onlineTodos; }).finally(() => { onlineLendo = null; });
  return onlineLendo;
}
// A fileira "Online agora" saiu (16/11/2026): quem está online aparece no começo da lista, só com a bolinha verde.
function pintarOnline() { $("onlineAgora")?.setAttribute("hidden", ""); }
// Relê de 2 em 2 min com a lista à vista (e na hora em que a página volta a aparecer).
setInterval(() => { if (eu && !document.hidden && !escondida()) lerOnline().then(() => { if ($("painelNova")?.classList.contains("aberto") && !$("buscaPessoas").value.trim()) carregarPessoas(); renderizarListaLeve(); }); }, 60000);
document.addEventListener("visibilitychange", () => { if (eu && !document.hidden) lerOnline().then(() => renderizarListaLeve()); });
// Só a bolinha verde nas fotos da lista (sem desenhar a lista de novo).
function renderizarListaLeve() {
  const vivos = onlineSet();
  document.querySelectorAll("#listaConversas .conv-item[data-outro]").forEach((it) => it.classList.toggle("on", vivos.has(it.dataset.outro) && config.mostrarOnline !== false));
}
// Desenha 60 conversas por vez (22/12/2026): com centenas, cada mudança refazia todas as linhas e o celular travava por
// instantes. As outras entram ao rolar, antes de a pessoa chegar no fim.
const LINHAS_POR_VEZ = 60;
let linhasAMostra = LINHAS_POR_VEZ, qualLista = "", fimDaLista = null;
function renderizarLista() {
  avisarNativa();
  if (modo === "chamadas") { pintarModos(); return; }
  const lista = $("listaConversas");
  const termo = semAcento($("buscaConversas").value.trim().replace(/^@/, ""));
  fimDaLista?.disconnect(); fimDaLista = null;
  if (qualLista !== `${modo}|${filtro}|${termo}`) { qualLista = `${modo}|${filtro}|${termo}`; linhasAMostra = LINHAS_POR_VEZ; }
  let itens = conversas.filter((c) => !termo || semAcento(c.nome).includes(termo) || semAcento(c.nick).includes(termo));
  // Apagada "só para mim": some até chegar mensagem nova. Arquivada: só no filtro Arquivadas.
  itens = itens.filter((c) => !conversaOculta(c));
  // Conversa criada e nunca usada ("Nova conversa", sem mensagem): só aparece quando tiver mensagem (ou se estiver aberta).
  itens = itens.filter((c) => String(c.dados?.ultimaMensagem || "").trim() || ativa?.id === c.id || c.pedido);
  // Solicitações de mensagem: só no filtro "Solicitações" (como nas grandes redes).
  const pedidos = conversas.filter((c) => c.pedido && !conversaOculta(c) && !bloqueado(c.outroId));
  itens = filtro === "solicitacoes" ? itens.filter((c) => c.pedido && !bloqueado(c.outroId)) : itens.filter((c) => !c.pedido);
  itens = filtro === "arquivadas" ? itens.filter(conversaArquivada) : itens.filter((c) => !conversaArquivada(c));
  itens = filtro === "restritas" ? itens.filter((c) => restritos.has(c.outroId)) : itens.filter((c) => !restritos.has(c.outroId));
  if (filtro === "naoLidas") itens = itens.filter((c) => c.naoLida);
  if (filtro.startsWith("assunto:")) itens = itens.filter((c) => assuntoDe(c.dados) === filtro.slice(8));
  // Restritas e arquivadas mostram tudo; o resto fica na aba escolhida.
  // Pesquisando, procura nas duas abas (quem tem negócio não achava um cliente estando em Pessoal).
  if (!termo && filtro !== "restritas" && filtro !== "arquivadas" && filtro !== "solicitacoes") itens = itens.filter((c) => modoDe(c) === modo);
  pintarModos();
  visiveisNaLista = itens;
  if (selecionando) { [...selecionadas].forEach((id) => { if (!itens.some((c) => c.id === id)) selecionadas.delete(id); }); pintarSelecao(); }
  $("pillRestritas").hidden = !conversas.some((c) => restritos.has(c.outroId)) && filtro !== "restritas";
  $("pillArquivadas").hidden = !conversas.some((c) => conversaArquivada(c) && !conversaOculta(c)) && filtro !== "arquivadas";
  const pSol = $("pillSolicitacoes");
  pSol.hidden = !pedidos.length && filtro !== "solicitacoes";
  { let q = pSol.querySelector(".pill-n"); if (!q) { q = document.createElement("b"); q.className = "pill-n"; pSol.appendChild(q); } q.textContent = String(pedidos.length); q.hidden = !pedidos.length; }
  { // não lidas dentro das arquivadas: o número das Mensagens no menu conta elas, aqui dá para saber onde estão
    const pA = $("pillArquivadas"), n = conversas.filter((c) => c.naoLida && conversaArquivada(c) && !conversaOculta(c)).length;
    let q = pA.querySelector(".pill-n"); if (!q) { q = document.createElement("b"); q.className = "pill-n"; pA.appendChild(q); }
    q.textContent = String(n); q.hidden = !n;
  }
  pintarPillsAssunto();
  // Número de não lidas na pílula (da aba atual)
  { const pT = document.querySelector('.pill[data-filtro="todas"]'); if (pT) { pT.hidden = filtro === "todas"; pT.textContent = "Voltar a todas"; } }
  { const box = document.querySelector(".pills"); if (box) box.classList.toggle("vazia", ![...box.querySelectorAll(".pill")].some((x) => !x.hidden) && !$("pillsAssunto")?.children.length); }
  const pNl = document.querySelector('.pill[data-filtro="naoLidas"]');
  if (pNl) {
    const n = conversas.filter((c) => c.naoLida && !conversaOculta(c) && !conversaArquivada(c) && !restritos.has(c.outroId) && modoDe(c) === modo).length;
    let q = pNl.querySelector(".pill-n");
    if (!q) { q = document.createElement("b"); q.className = "pill-n"; pNl.appendChild(q); }
    q.textContent = n > 99 ? "99+" : String(n); q.hidden = !n;
  }
  const resumo = $("sideResumo");
  if (resumo) {
    const nl = conversas.filter((c) => c.naoLida && !conversaOculta(c) && !conversaArquivada(c) && !restritos.has(c.outroId)).length;
    // Só o número de não lidas ao lado do título (sem a marca: o topo fica limpo).
    resumo.textContent = nl > 99 ? "99+" : String(nl);
    resumo.hidden = !nl;
    resumo.title = nl ? `${nl} ${nl === 1 ? "conversa não lida" : "conversas não lidas"}` : "";
  }
  lista.replaceChildren();
  const vivosLista = config.mostrarOnline === false ? new Set() : onlineSet();
  // Faixa "Solicitações de mensagem" no alto da lista (com as fotos de quem pediu).
  if (pedidos.length && filtro === "todas" && !termo) {
    const f = document.createElement("button"); f.type = "button"; f.className = "sol-faixa";
    const rostos = document.createElement("span"); rostos.className = "sol-rostos";
    pedidos.slice(0, 3).forEach((c) => { const a = document.createElement("span"); a.className = "avatar"; pintarAvatar(a, c.foto, c.nome); rostos.appendChild(a); });
    const tx = document.createElement("span"); tx.className = "sol-tx";
    const t1 = document.createElement("strong"); t1.textContent = "Solicitações de mensagem";
    const t2 = document.createElement("small"); t2.textContent = pedidos.length === 1 ? `${nomeCurto(pedidos[0].nome)} quer conversar com você` : `${nomeCurto(pedidos[0].nome)} e mais ${pedidos.length - 1} querem conversar`;
    tx.append(t1, t2);
    const n = document.createElement("b"); n.className = "pill-n"; n.textContent = String(pedidos.length);
    f.append(rostos, tx, n);
    f.addEventListener("click", () => $("pillSolicitacoes").click());
    lista.appendChild(f);
  }

  // Notas: conversa fixa só sua no alto da aba Pessoal (como as conversas fixadas)
  if (config.atalhoNotas !== false && modo === "pessoal" && filtro === "todas" && (!termo || "notas anotações anotacoes".includes(termo))) lista.appendChild(itemNotas());

  if (!itens.length && !conversasCarregadas && !termo) {
    const esq = document.createElement("div"); esq.className = "rc-esqueleto conv-esq";
    for (let i = 0; i < 6; i++) { const l = document.createElement("div"); l.className = "rc-sk"; ["sk-av", "sk-l1", "sk-l2"].forEach((c) => { const x = document.createElement("i"); x.className = c; l.appendChild(x); }); esq.appendChild(l); }
    lista.appendChild(esq);
    return;
  }
  if (!itens.length) {
    const vazio = document.createElement("div");
    vazio.className = "lista-vazia";
    const titulo = document.createElement("strong");
    if (conversasSemResposta) {
      // Sem internet e sem a cópia no aparelho: vazio não quer dizer que não há conversas.
      titulo.textContent = "Não deu para carregar as conversas";
      vazio.append(titulo, "Confira a internet. Elas aparecem sozinhas quando a conexão voltar.");
    } else if (termo) {
      titulo.textContent = "Nenhuma conversa encontrada";
      vazio.append(titulo, "Tente outro nome.");
    } else if (filtro === "restritas") {
      titulo.textContent = "Nenhuma conversa restrita";
      vazio.append(titulo, "Conversas de contas que você restringiu aparecem aqui, sem notificações.");
    } else if (filtro === "solicitacoes") {
      titulo.textContent = "Nenhuma solicitação";
      vazio.append(titulo, "Mensagens de quem você não segue chegam aqui. Você escolhe quem pode mandar em Configurações → Quem pode mandar mensagem.");
    } else if (filtro === "arquivadas") {
      titulo.textContent = "Nenhuma conversa arquivada";
      vazio.append(titulo, "Segure uma conversa na lista e toque em Arquivar.");
    } else if (filtro === "naoLidas") {
      titulo.textContent = "Tudo em dia";
      vazio.append(titulo, modo === "negocios" ? "Nenhuma mensagem de negócio sem ler." : "Nenhuma mensagem pessoal sem ler.");
    } else if (modo === "negocios") {
      titulo.textContent = "Nenhuma conversa de negócio";
      vazio.append(titulo, "Quando alguém falar com você por um perfil de negócio (Freelances, Delivery, Lojinha, Imóveis, Saúde ou Automotivo) ou por um anúncio da Comunidade, ou você falar com um, a conversa aparece aqui com a categoria.");
    } else {
      titulo.textContent = "Nenhuma conversa ainda";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn-primario";
      btn.textContent = "Começar uma conversa";
      btn.addEventListener("click", () => abrirPainel("painelNova"));
      vazio.append(titulo, "Converse com clientes e profissionais do Help Floripa.", document.createElement("br"), btn);
    }
    lista.appendChild(vazio);
    return;
  }

  // Com conversa fixada: títulos "Fixadas" e "Conversas" separando os dois grupos.
  const temFixada = filtro !== "arquivadas" && itens.some(fixada);
  const secao = (txt) => { const h = document.createElement("div"); h.className = "conv-secao"; h.textContent = txt; lista.appendChild(h); };
  const desenhar = (c, i) => {
    if (temFixada && i === 0) secao("Fixadas");
    if (temFixada && !fixada(c) && fixada(itens[i - 1] || c)) secao("Conversas");
    const item = document.createElement("button");
    item.type = "button";
    item.className = "conv-item" + (c.naoLida ? " nao-lida" : "") + (ativa?.id === c.id ? " ativa" : "");
    item.dataset.outro = c.outroId;
    if (vivosLista.has(c.outroId)) item.classList.add("on");
    const assunto = assuntoDe(c.dados);
    item.style.setProperty("--assunto", ASSUNTOS[assunto].cor);
    if (assunto !== "pessoal") item.classList.add("com-assunto");
    if (selecionadas.has(c.id)) item.classList.add("marcada");
    item.addEventListener("click", (e) => {
      if (item.dataset.segurou || toqueTravado()) { delete item.dataset.segurou; e.preventDefault(); return; }
      if (selecionando) { alternarSelecao(c.id); return; }
      abrirConversa(c.id);
    });
    ligarToqueLongo(item, (x, y, toque) => {
      if (selecionando) alternarSelecao(c.id);
      else if (toque) entrarSelecao(c.id);
      else abrirMenuItemConversa(c, x, y);
    });

    const av = document.createElement("div");
    av.className = "avatar";
    pintarAvatar(av, c.foto, c.nome);
    let avBox = av;
    if (assunto !== "pessoal") {
      // Negócio: o tipo vai num selinho no canto da foto (cor + ícone), sem anel e sem faixa do lado
      avBox = document.createElement("div"); avBox.className = "conv-av";
      const sl = document.createElement("span"); sl.className = "conv-tipo-ic"; sl.appendChild(icone(ICONE_ASSUNTO[assunto] || "maleta", "i"));
      sl.setAttribute("aria-hidden", "true");
      avBox.append(av, sl);
    }

    const main = document.createElement("div");
    main.className = "conv-main";
    const l1 = document.createElement("div");
    l1.className = "conv-linha";
    const nome = document.createElement("div");
    nome.className = "conv-nome";
    nome.title = c.nome;
    const nm = document.createElement("span"); nm.className = "conv-nm"; nm.textContent = nomeCurto(c.nome);
    nome.appendChild(nm);
    if (c.verificado) { const v = icone("selo", "i selo-v"); v.setAttribute("aria-label", "Perfil verificado"); nome.appendChild(v); }
    if (fixada(c)) { const f = icone("pin", "i xs"); f.setAttribute("aria-label", "Fixada"); f.style.cssText = "margin-left:4px;opacity:.7;vertical-align:-2px"; nome.appendChild(f); }
    if (silenciada(c)) { const m = icone("sino-off", "i xs"); m.setAttribute("aria-label", "Silenciada"); m.style.cssText = "margin-left:4px;opacity:.6;vertical-align:-2px"; nome.appendChild(m); }
    const quando = document.createElement("div");
    quando.className = "conv-hora";
    quando.textContent = dataLista(paraData(c.dados.atualizadoEm));
    l1.append(nome, quando);

    const l2 = document.createElement("div");
    l2.className = "conv-linha";
    const previa = document.createElement("div");
    previa.className = "conv-previa";
    if (config.mostrarDigitando && estaDigitando(c.dados, c.outroId)) {
      const d = document.createElement("span");
      d.className = "digitando";
      d.textContent = "digitando...";
      previa.appendChild(d);
    } else if (ativa?.id !== c.id && lerRascunho(c.id)) {
      const r = document.createElement("span"); r.className = "rascunho"; r.textContent = "Rascunho:";
      const t = document.createElement("span"); t.textContent = lerRascunho(c.id).replace(/\s+/g, " ").slice(0, 120);
      previa.append(r, t);
    } else {
      if (c.dados.ultimaMensagemRemetenteId === eu.uid && c.dados.ultimaMensagem && !/^(🎥|📞) /u.test(c.dados.ultimaMensagem)) { // ligação já diz o resultado
        // Só o que importa: saindo (relógio) ou já vista (olho).
        const lida = !c.saindo && verLeituraDosOutros() && ms(c.dados.lidoEm?.[c.outroId]) >= ms(c.dados.atualizadoEm);
        const chk = document.createElement("span");
        chk.className = "check"; chk.title = c.saindo ? "Enviando" : lida ? "Vista" : "";
        if (c.saindo || lida) chk.appendChild(icone(c.saindo ? "relogio" : "olho-visto")); else chk.hidden = true;
        previa.appendChild(chk);
      }
      const oculta = previaOculta(c), pv = oculta ? { txt: "Você apagou a última mensagem" } : previaLista(c.dados.ultimaMensagem);
      if (!oculta && c.dados.ultimaMensagemRemetenteId === eu.uid && c.dados.ultimaMensagem && !/^(🎥|📞) /u.test(c.dados.ultimaMensagem)) {
        const [antes, resto] = previaMinha(pv.txt); pv.txt = resto;
        if (antes) { const v = document.createElement("span"); v.className = "pv-voce"; v.textContent = antes; previa.appendChild(v); }
      }
      if (pv.ic) { const ic = icone(pv.ic, "i xs pv-ic"); if (pv.cls) ic.classList.add(pv.cls); previa.appendChild(ic); }
      const t = document.createElement("span");
      t.textContent = pv.txt;
      if (pv.cls) t.className = pv.cls;
      previa.appendChild(t);
    }
    l2.appendChild(previa);
    if (c.naoLida) {
      const b = document.createElement("span");
      b.className = "conv-badge";
      const n = contagens.get(c.id)?.n;
      b.textContent = n ? (n > 99 ? "99+" : String(n)) : "";
      if (!n) { b.style.minWidth = "12px"; b.style.height = "12px"; b.style.padding = "0"; }
      b.setAttribute("aria-label", "Mensagens não lidas");
      l2.appendChild(b);
    }
    main.append(l1, l2);
    const etq = modoDe(c) === "negocios" ? notasClientes.get(c.outroId)?.etiquetas : null;
    if (assunto !== "pessoal") {
      // Negócio em 2 linhas (pedido do dono): "Nome ✓ · Delivery" + hora / prévia. O nome do perfil/anúncio fica no title.
      const t = document.createElement("span"); t.className = "conv-tipo-nm"; t.textContent = ASSUNTOS[assunto].nome;
      const tit = tituloAssunto(c.dados, assunto);
      t.title = tit ? `${ASSUNTOS[assunto].nome} · ${tit}` : ASSUNTOS[assunto].nome;
      nome.appendChild(t);
    }
    if (etq?.length) {
      const meta = document.createElement("div"); meta.className = "conv-meta";
      etq.slice(0, 3).forEach((t) => { const e = document.createElement("span"); e.className = "conv-etq"; e.textContent = t; meta.appendChild(e); });
      main.appendChild(meta);
    }
    const marca = document.createElement("span");
    marca.className = "sel-marca";
    marca.appendChild(icone("check", "i"));
    item.append(marca, avBox, main);
    lista.appendChild(item);
  };
  itens.slice(0, linhasAMostra).forEach(desenhar);
  // Chegando perto do fim, só ACRESCENTA as próximas (refazer a lista com o dedo rolando perderia o toque).
  if (itens.length > linhasAMostra) {
    const fim = document.createElement("div"); fim.style.height = "1px"; fim.setAttribute("aria-hidden", "true"); lista.appendChild(fim);
    const obs = fimDaLista = new IntersectionObserver((v) => {
      if (!v.some((x) => x.isIntersecting)) return;
      const de = linhasAMostra; linhasAMostra += LINHAS_POR_VEZ;
      fim.remove(); itens.slice(de, linhasAMostra).forEach((c, k) => desenhar(c, de + k));
      if (itens.length > linhasAMostra) lista.appendChild(fim); else obs.disconnect();
      if (fim.isConnected) { obs.unobserve(fim); obs.observe(fim); } // ainda perto do fim: avisa de novo
    }, { root: lista, rootMargin: "900px 0px" });
    obs.observe(fim);
  }
}

function atualizarTitulo() {
  // O mesmo número do topo da lista (arquivadas e apagadas não contam).
  const total2 = conversas.filter((c) => c.naoLida && !conversaOculta(c) && !conversaArquivada(c) && !restritos.has(c.outroId)).length;
  document.title = (total2 ? `(${total2}) ` : "") + "Mensagens | Help Floripa";
}

// Vários números chegando quase juntos (um por conversa não lida) redesenham a lista UMA vez, não uma por número.
let listaPedida = 0;
function pedirLista() { if (!listaPedida) listaPedida = setTimeout(() => { listaPedida = 0; renderizarLista(); }, 60); }

// ---------- a última lista, guardada no aparelho ----------
const MAX_GUARDADAS = 60;
function guardarConversas() {
  if (!eu) return;
  guardarLista("msgs", eu.uid, () => (window.firebaseAuth?.currentUser?.uid !== eu.uid ? null : {
    itens: conversas.slice(0, MAX_GUARDADAS).map((c) => ({ ...c, saindo: false, foto: /^https:/.test(c.foto) ? c.foto : "", lidas: contagens.get(c.id) || null })),
    restritos: [...restritos], meus: [...bloqueios.meus], deles: [...bloqueios.deles], classe: classConversas
  }));
}
// Assim que a conta é conhecida: desenha a última lista, antes de abrir a cópia do Firebase e de falar com o servidor.
function pintarListaGuardada() {
  const g = lerLista("msgs", eu.uid, fb.Timestamp);
  if (!g?.itens?.length) return;
  try {
    restritos = new Set(g.restritos || []); bloqueios.meus = new Set(g.meus || []); bloqueios.deles = new Set(g.deles || []);
    if (g.classe && typeof g.classe === "object") classConversas = g.classe;
    g.itens.forEach((c) => {
      nomesGuardados.set(c.outroId, { nome: c.nome, nickname: c.nick, verificado: c.verificado, fotoPerfil: c.foto });
      if (c.lidas) contagens.set(c.id, c.lidas);
    });
    conversas = g.itens; conversasCarregadas = true;
    renderizarLista(); atualizarTitulo();
    $("carregandoApp").hidden = true;
  } catch (e) { console.warn("[Mensagens] lista guardada:", e?.message); conversas = []; conversasCarregadas = false; nomesGuardados.clear(); apagarListas(eu.uid); }
}

async function contarNaoLidas(c) {
  const chave = ms(c.dados.atualizadoEm);
  if (contagens.get(c.id)?.chave === chave) return;
  contagens.set(c.id, { chave, n: 0 });
  try {
    const col = fb.collection(fb.db, "conversas", c.id, "mensagens");
    const lido = [c.dados.lidoEm?.[eu.uid], c.dados.vistoEm?.[eu.uid], c.dados.ocultaPara?.[eu.uid]].filter(Boolean).sort((x, y) => ms(y) - ms(x))[0];
    const q = lido ? fb.query(col, fb.where("criadoEm", ">", lido)) : fb.query(col, fb.where("remetenteId", "==", c.outroId));
    const n = (await fb.getCountFromServer(q)).data().count;
    contagens.set(c.id, { chave, n });
    pedirLista(); guardarConversas();
  } catch { if (contagens.get(c.id)?.chave === chave) contagens.delete(c.id); } // falhou: tenta de novo na próxima atualização
}

function ouvirConversas() {
  let primeiraCarga = true, vez = 0, esperaVazia = 0;
  const guardadas = conversas.length; // quantas a última lista (pintarListaGuardada) já pôs na tela
  const q = fb.query(fb.collection(fb.db, "conversas"), fb.where("participantes", "array-contains", eu.uid), fb.limit(300));
  const chegou = async (snap, forcado = false) => {
    // Ao abrir, a cópia do aparelho chega primeiro e a resposta do servidor logo depois: as mensagens que chegaram com a
    // página fechada viravam um aviso (com som) cada uma. Só avisa o que chega depois da 1ª resposta do servidor.
    const semAviso = primeiraCarga;
    if (!snap.metadata.fromCache) primeiraCarga = false;
    clearTimeout(esperaVazia);
    const muda = conversasSemResposta !== semResposta(snap); conversasSemResposta = semResposta(snap);
    // Só mudou o estado da conexão. A 1ª resposta do servidor passa sempre: ela tira da tela o que só existia na lista guardada.
    if (vez && !snap.docChanges().length && !(semAviso && !snap.metadata.fromCache)) { if (muda) renderizarLista(); return; }
    // A cópia do Firebase pode vir vazia (aparelho novo, cópia limpa): não diz "Nenhuma conversa ainda" antes de saber.
    // Espera o servidor; sem resposta em 4 s, mostra o que há.
    if (!vez && !forcado && !snap.size && !guardadas && snap.metadata.fromCache && navigator.onLine !== false) {
      esperaVazia = setTimeout(() => chegou(snap, true), 4000);
      return;
    }
    const minhaVez = ++vez;
    await perfisDaLista(snap.docs.map((d) => (d.data().participantes || []).find((p) => p !== eu.uid)));
    const lista = await Promise.all(snap.docs.map(async (d) => {
      const dados = d.data({ serverTimestamps: "estimate" });
      const outroId = (dados.participantes || []).find((p) => p !== eu.uid) || eu.uid;
      const perfil = await perfilConhecido(outroId);
      // Solicitação de mensagem que eu recebi: fica em "Solicitações", sem contar como não lida nem avisar.
      const pedido = solicitacaoParaMim(dados, eu.uid);
      const naoLida = !pedido && calcularNaoLida(dados) && !(ativa?.id === d.id && !escondida());
      const saindo = d.metadata.hasPendingWrites && d.data().atualizadoEm === null; // a minha última ainda não chegou ao servidor
      return { id: d.id, saindo, dados, outroId, nome: perfil.nome || "Usuário", nick: perfil.nickname || "", verificado: !!perfil.verificado, foto: perfil.fotoPerfil || "", naoLida, pedido };
    }));
    // Um perfil demorou e já chegou uma lista mais nova: esta não pode voltar por cima dela.
    if (minhaVez !== vez) return;
    // Até o servidor responder, a cópia do Firebase pode estar pela metade: as da última lista guardada continuam na tela.
    if (semAviso && snap.metadata.fromCache && guardadas) { const ids = new Set(lista.map((c) => c.id)); lista.push(...conversas.filter((c) => !ids.has(c.id))); }
    // Fixadas primeiro; depois a mais recente.
    lista.sort((a, b) => (Number(!!b.dados.fixadaPara?.[eu.uid]) - Number(!!a.dados.fixadaPara?.[eu.uid])) || (ms(b.dados.atualizadoEm) - ms(a.dados.atualizadoEm)));

    let contadas = 0; // o número certo só das 40 não lidas mais recentes (é uma pergunta ao servidor por conversa); as outras ficam com a bolinha
    lista.forEach((c) => {
      const agora = ms(c.dados.atualizadoEm);
      const antes = ultimaAtualizacaoVista.get(c.id);
      const nova = !semAviso && !c.pedido && (antes === undefined || agora > antes) && calcularNaoLida(c.dados);
      if (nova && !restritos.has(c.outroId) && !bloqueado(c.outroId) && !c.dados.silenciadaPara?.[eu.uid] && (ativa?.id !== c.id || escondida())) {
        notificar(c.nome, c.dados.ultimaMensagem || "Nova mensagem", () => abrirConversa(c.id), `mensagens.html?conversa=${encodeURIComponent(c.id)}`);
      }
      if (agora !== antes) mudouEm.set(c.id, Date.now());
      ultimaAtualizacaoVista.set(c.id, agora);
      if (c.naoLida && contadas++ < 40) contarNaoLidas(c);
      marcarEntregue(c);
    });

    conversasCarregadas = true;
    sincronizarMensagens(fb, fb.db, eu.uid, lista.filter((c) => !bloqueado(c.outroId)).map((c) => ({ id: c.id, quando: ms(c.dados.atualizadoEm) })), { exceto: ativa?.id || "" });
    conversas = lista;
    renderizarLista();
    guardarConversas();
    if (!onlineEm) lerOnline().then(() => renderizarLista());
    atualizarTitulo();
  };
  fb.onSnapshot(q, { includeMetadataChanges: true }, (snap) => chegou(snap), (erro) => {
    clearTimeout(esperaVazia);
    console.error("Erro ao carregar conversas:", erro);
    $("listaConversas").innerHTML = "";
    const v = document.createElement("div");
    v.className = "lista-vazia";
    v.textContent = "Não foi possível carregar suas conversas. Verifique sua conexão e as regras do Firestore.";
    $("listaConversas").appendChild(v);
  });
}

// Puxar para atualizar na lista de conversas (como o Instagram): as conversas já chegam ao vivo, então o "puxar" só
// redesenha na hora; de 10 em 10 min ele também traz o nome e a foto de agora de quem está no topo da lista (30, numa
// leitura em lote). Dentro de uma conversa ou com um painel aberto não puxa.
let perfisRenovadosEm = Date.now();
function ligarPuxarConversas() {
  const lista = $("listaConversas");
  ligarPuxar({
    area: lista, rolagem: lista, conteudo: lista,
    topo: () => lista.getBoundingClientRect().top,
    ativo: () => !document.body.classList.contains("chat-aberto") && !document.querySelector(".painel.aberto") && !camadaAberta(),
    aoAtualizar: async () => {
      if (Date.now() - perfisRenovadosEm > 10 * 60000) {
        const ids = [...new Set(conversas.slice(0, 30).map((c) => c.outroId))].filter((u) => u && u !== eu.uid);
        const r = await docsPorIds(fb, "perfis_publicos", ids, 0).catch(() => null);
        if (r) {
          perfisRenovadosEm = Date.now();
          ids.forEach((u) => { const p = r.get(u); if (!p) return; perfis.set(u, Promise.resolve(p)); conversas.filter((c) => c.outroId === u).forEach((c) => { c.nome = p.nome || c.nome; c.nick = p.nickname || ""; c.verificado = !!p.verificado; c.foto = p.fotoPerfil || ""; }); });
        }
      }
      renderizarLista(); atualizarTitulo();
    },
  });
}

// ---------- rascunhos ----------
// O que a pessoa escreveu e não enviou fica na conversa em que escreveu (antes o texto continuava no campo ao trocar de
// conversa e podia ir para a pessoa errada). No aparelho, por conta; sai ao enviar, ao apagar e ao sair da conta.
const chaveRascunhos = () => "hf-rascunhos-" + eu?.uid;
let rascunhosMem = null;
function rascunhos() {
  if (rascunhosMem?.uid !== eu?.uid) { let m = {}; try { m = JSON.parse(localStorage.getItem(chaveRascunhos()) || "{}") || {}; } catch {} rascunhosMem = { uid: eu?.uid, m }; }
  return rascunhosMem.m;
}
const lerRascunho = (id) => String(rascunhos()[id] || "");
function gravarRascunho(id, texto) {
  const m = rascunhos(), t = String(texto || "").slice(0, 8000);
  if (!eu || (m[id] || "") === (t.trim() ? t : "")) return;
  delete m[id];
  if (t.trim()) m[id] = t; // os mais novos no fim
  const ids = Object.keys(m); while (ids.length > 40) delete m[ids.shift()];
  try { localStorage.setItem(chaveRascunhos(), JSON.stringify(m)); } catch {}
}
function salvarRascunho() { if (ativa) gravarRascunho(ativa.id, $("texto").value); }

// Atualiza "digitando..." na lista sem esperar nova escrita.
let haviaDigitando = false;
setInterval(() => {
  const ha = config.mostrarDigitando && conversas.some((c) => estaDigitando(c.dados, c.outroId));
  if (ha || haviaDigitando) renderizarLista(); // o aviso fica gravado na conversa: antes a lista era refeita a cada 3 s para sempre
  haviaDigitando = ha;
}, 3000);

// ======================================================
// Abrir / fechar conversa
// ======================================================
function pararOuvintes() {
  pararMensagens?.(); pararConversa?.(); pararPresenca?.();
  pararMensagens = pararConversa = pararPresenca = null;
  clearTimeout(timerDigitando);
}

let vezAbrir = 0;
// Conversa que seria uma SOLICITAÇÃO só nasce com a 1ª mensagem (22/12/2026, relato do dono): antes abrir o chat e sair já
// mandava a solicitação para a outra pessoa. id → contexto {tipo, titulo} do cartão que vai junto (ou null).
const porCriar = new Map(), criando = new Map();
async function conversaPorCriar(id) {
  const ids = String(id).split("_"), outro = ids.find((u) => u !== eu.uid);
  if (ids.length !== 2 || !ids.includes(eu.uid) || !outro || !(await obterPerfil(outro))?.nome) return null;
  let contexto = porCriar.get(id) || null;
  try { const g = JSON.parse(sessionStorage.getItem("hf-cartao-pendente") || "null"); if (g?.conversaId === id && g.contexto) contexto = g.contexto; } catch {}
  const r = await garantirConversa(fb, eu.uid, outro, { contexto, soAbrir: true, naoExiste: true });
  if (!r.nova) return r.dados;
  porCriar.set(id, contexto);
  return { participantes: ids, ultimaMensagem: "", ...(contexto ? { contexto } : {}) };
}
// Antes de mandar qualquer coisa (texto, cartão, foto que sobe para a pasta da conversa, localização ao vivo).
function criarSeNova(id) {
  if (!porCriar.has(id)) return Promise.resolve();
  if (!criando.has(id)) criando.set(id, garantirConversa(fb, eu.uid, id.split("_").find((u) => u !== eu.uid), { contexto: porCriar.get(id) })
    .then(() => conversaNasceu(id)).finally(() => criando.delete(id)));
  return criando.get(id);
}
function conversaNasceu(id) { if (porCriar.delete(id) && ativa?.id === id) { aplicarBloqueio(); ouvirMensagens(); } }
async function abrirConversa(id, { historico = true } = {}) {
  const minhaVez = ++vezAbrir;
  if (grav.modo && grav.conv !== id) pararGravacao(false);
  // Abriu a conversa: a notificação dela sai do celular (app do Android, Notificador.java).
  try { top.Capacitor?.Plugins?.HFNotif?.limpar?.({ tag: "conv-" + id }); } catch {}
  if (!id) return;
  if (ativa?.id === id) { document.body.classList.add("chat-aberto"); if (sessionStorage.getItem("hf-cartao-pendente")) carregarCartaoPendente(id); return; }
  soltarRecebido(); // antes de tirar o anexo e de guardar o rascunho
  pararOuvintes();
  fecharBuscaChat();
  cancelarResposta();
  removerAnexo();
  fecharPaineis();

  let c = conversas.find((x) => x.id === id);
  if (c) porCriar.delete(id); // já existe (a outra pessoa escreveu primeiro)
  if (!c) {
    try {
      // Internet parada: desiste em 12 s e avisa (o Firebase espera calado). O nome da pessoa já vem junto.
      const prazo = new Promise((_, nao) => setTimeout(() => nao(new Error("sem-resposta")), 12000));
      obterPerfil(id.split("_").find((u) => u !== eu.uid));
      const dados = await Promise.race([fb.getDoc(refConversa(id)).then((s) => (s.exists() ? s.data() : conversaPorCriar(id))), prazo]);
      if (minhaVez !== vezAbrir) return;
      if (!dados) { toast("Conversa não encontrada."); return; }
      if (!(dados.participantes || []).includes(eu.uid)) { toast("Você não participa desta conversa."); return; }
      const outroId = dados.participantes.find((p) => p !== eu.uid) || eu.uid;
      const perfil = await obterPerfil(outroId);
      if (minhaVez !== vezAbrir) return; // enquanto esta carregava, a pessoa abriu outra (ou voltou para a lista)
      c = { id, dados, outroId, nome: perfil.nome || "Usuário", foto: perfil.fotoPerfil || "", verificado: !!perfil.verificado };
    } catch (erro) {
      console.error(erro);
      if (minhaVez !== vezAbrir) return;
      toast(erro?.code === "conversa-fechada" ? erro.message : erro?.message === "sem-resposta" || erro?.code === "unavailable" ? "A internet não respondeu. Tente de novo." : "Não foi possível abrir esta conversa.");
      return;
    }
  }

  salvarRascunho(); // o que estava escrito fica na conversa de antes
  pararAudio();
  ativa = { id, outroId: c.outroId, nome: c.nome, foto: c.foto, dados: c.dados };
  $("texto").value = lerRascunho(id);
  // Ligar só numa conversa entre duas pessoas (não com você mesmo).
  $("btnLigar").hidden = $("btnVideo").hidden = !c.outroId || c.outroId === eu.uid;
  // Acorda a função que avisa a ligação (chamadas.js; no máximo 1 vez a cada 4 min): se a pessoa ligar, toca mais rápido.
  if (!$("btnLigar").hidden && !window.__hfSemAquecer) aquecerLigacao();
  // A lista acompanha a conversa aberta (ex.: link de uma conversa de negócio).
  if (!restritos.has(c.outroId) && !conversaArquivada(c)) trocarModo(modoDe(c));
  mensagens = [];
  limparNosConversa();
  limiteMsgs = MSGS_INICIAIS; temMaisMsgs = false; voltarAoPonto = null; brutas = []; aoCarregarMsgs = null; desdeMs = null; maisNoServidor = false;
  perfilOutroAtual = {}; // não herda o status da conversa anterior
  protecaoConversa();
  $("faixaAtend").classList.remove("aberta");
  primeiraRender = true;
  novasAbaixo = 0;
  $("topNome").textContent = nomeCurto(c.nome); $("topNome").title = c.nome;
  $("topSelo").toggleAttribute("hidden", !c.verificado);
  $("topStatus").textContent = "";
  $("topStatus").className = "";
  pintarAvatar($("topAvatar"), c.foto, c.nome);
  $("chatVazio").hidden = true;
  $("notasPane").hidden = true; document.body.classList.remove("notas-aberto");
  $("chatPane").hidden = false;
  document.body.classList.add("chat-aberto");
  window.__hfMedirTela?.(); // confere se o campo de mensagem cabe na tela (app instalado)
  const status = document.createElement("div");
  status.className = "msgs-status";
  status.textContent = "Carregando mensagens..."; status.dataset.carregando = "1"; abriuEm = Date.now();
  $("msgs").replaceChildren(status);
  renderizarLista();

  const url = `mensagens.html?conversa=${encodeURIComponent(id)}`;
  // Vindo de um painel (ex.: Nova conversa), a conversa toma o lugar dele no histórico.
  if (historico && !history.state?.painel) history.pushState({ conversa: id }, "", url);
  else history.replaceState({ conversa: id }, "", url);

  aplicarBloqueio();
  pintarAssuntoTopo();
  carregarCartaoPendente(id);
  porRecebido();
  ajustarAltura();
  app?.abriu();
  ouvirConversaAtiva();
  ouvirPresenca();
  if (porCriar.has(id)) renderizarMensagens(0); else ouvirMensagens(); // conversa que só nasce com a 1ª mensagem: nada para ler
  if (matchMedia("(min-width: 821px)").matches) $("texto").focus();
}

function fecharConversa({ historico = true } = {}) {
  if (grav.modo) pararGravacao(false);
  fecharMenu();
  fecharPainelEmoji();
  pararOuvintes();
  vezAbrir++;
  if (recebido?.conv) { soltarRecebido(); removerAnexo(); }
  salvarRascunho();
  pararAudio();
  $("texto").value = "";
  ativa = null;
  protecaoConversa(); // conversa fechada: sem proteção (e sem bloqueio de print no app)
  document.body.classList.remove("chat-aberto");
  $("chatPane").hidden = true;
  $("chatVazio").hidden = false;
  renderizarLista();
  // Conversa aberta por uma notificação (página sozinha): com a lista do app ligada, a lista é a da rede.
  if (window.top === window && nativaLigada()) { location.replace("rede.html?aba=mensagens"); return; }
  if (historico) history.pushState({}, "", "mensagens.html");
}

// Botão "voltar" do celular: fecha primeiro o painel aberto (configurações, nova conversa),
// depois a conversa, e só então sai das mensagens.
window.addEventListener("popstate", (e) => {
  // Ajuda e suporte: se há uma janela aberta lá dentro (Novo chamado, Denunciar...), o voltar fecha só ela.
  if (e.state?.painel !== "painelSuporte" && $("painelSuporte").classList.contains("aberto")) {
    let fechouDentro = false;
    try { fechouDentro = !!$("quadroSuporte").contentWindow?.__hfFecharTopo?.(); } catch {}
    if (fechouDentro) { history.pushState({ ...(history.state || {}), painel: "painelSuporte" }, "", location.href); return; }
  }
  if (!e.state?.painel && document.querySelector(".painel.aberto")) fecharPaineis();
  else if (e.state?.painel === "painelConfig" && ($("painelSuporte").classList.contains("aberto") || $("painelConta").classList.contains("aberto"))) { fecharPaineis(); $("painelConfig").classList.add("aberto"); mostrarPagConfig(e.state.cfgPag || ""); }
  else if (e.state?.painel === "painelConfig" && $("painelConfig").classList.contains("aberto") && (e.state.cfgPag || "") !== pagConfig) mostrarPagConfig(e.state.cfgPag);
  if (new URLSearchParams(location.search).has("notas")) { if (!minhasNotasAbertas()) abrirMinhasNotas({ historico: false }); return; }
  if (minhasNotasAbertas()) fecharMinhasNotas({ historico: false });
  const id = new URLSearchParams(location.search).get("conversa");
  if (id) { if (ativa?.id !== id) abrirConversa(id, { historico: false }); }
  else if (ativa) fecharConversa({ historico: false });
});

// ======================================================
// Bloquear e restringir
// ======================================================
async function carregarPrivacidade() {
  // Da cópia do aparelho na hora e do servidor por trás (rapido.js): a lista não espera a rede.
  const daConta = (u) => {
    restritos = new Set(Array.isArray(u.data()?.restritos) ? u.data().restritos : []);
    ocultasMsg = u.data()?.ocultasMsg && typeof u.data().ocultasMsg === "object" ? u.data().ocultasMsg : {};
    atendimentoPrivado = u.data()?.atendimento || null;
    guardarPixLido(u);
    const cc = u.data()?.classConversas; classConversas = cc && typeof cc === "object" ? cc : {};
    // Chamadas já vistas em outro aparelho não contam como novas neste.
    const cv = Number(u.data()?.chamadasVisto) || 0;
    if (cv > (Number(lerCfgCham().visto) || 0)) { gravarCfgCham({ visto: cv }); pintarModos(); }
    // Online e confirmação de leitura são da conta (valem em todos os aparelhos).
    const pv = u.data()?.privacidade;
    if (pv) { config.mostrarOnline = pv.mostrarOnline !== false; config.confirmacaoLeitura = pv.confirmacaoLeitura !== false; salvarConfig(); }
  };
  const col = fb.collection(fb.db, "bloqueios");
  const meusDe = (x) => { bloqueios.meus = new Set(x ? x.docs.map((d) => d.data().bloqueadoId) : []); };
  const delesDe = (x) => { bloqueios.deles = new Set(x ? x.docs.map((d) => d.data().bloqueadorId) : []); };
  const depois = () => { aplicarBloqueio(); if (conversas.length) renderizarLista(); };
  const [u, meus, deles] = await Promise.all([
    docRapido(fb, fb.doc(fb.db, "usuarios", eu.uid), (x) => { try { daConta(x); depois(); } catch {} }).catch(() => null),
    docsRapido(fb, fb.query(col, fb.where("bloqueadorId", "==", eu.uid)), "bloq-meus-" + eu.uid, (x) => { meusDe(x); depois(); }).catch(() => null),
    docsRapido(fb, fb.query(col, fb.where("bloqueadoId", "==", eu.uid)), "bloq-deles-" + eu.uid, (x) => { delesDe(x); depois(); }).catch(() => null)
  ]);
  try { if (u) daConta(u); } catch {}
  meusDe(meus); delesDe(deles);
  bloqueiosEm = Date.now();
}
// Bloqueou, desbloqueou ou foi bloqueado em outra tela (perfil, outro aparelho) com o Mensagens aberto: relê ao voltar para
// cá (no máximo a cada 5 s) e quando o servidor recusa uma mensagem. Antes o chat continuava como se nada tivesse mudado.
let bloqueiosEm = 0;
async function relerBloqueios(ja = false) {
  if (!eu || !fb || !bloqueiosEm || escondida() || (!ja && Date.now() - bloqueiosEm < 5000)) return;
  bloqueiosEm = Date.now();
  const col = fb.collection(fb.db, "bloqueios");
  try {
    const [m, d] = await Promise.all([fb.getDocs(fb.query(col, fb.where("bloqueadorId", "==", eu.uid))), fb.getDocs(fb.query(col, fb.where("bloqueadoId", "==", eu.uid)))]);
    if (m.metadata.fromCache || d.metadata.fromCache) return;
    const antes = [...bloqueios.meus, "|", ...bloqueios.deles].join();
    bloqueios.meus = new Set(m.docs.map((x) => x.data().bloqueadoId)); bloqueios.deles = new Set(d.docs.map((x) => x.data().bloqueadorId));
    if ([...bloqueios.meus, "|", ...bloqueios.deles].join() !== antes) { aplicarBloqueio(); renderizarLista(); }
  } catch {}
}
document.addEventListener("visibilitychange", () => relerBloqueios());
addEventListener("hf:gaveta", () => relerBloqueios());

let semEscrever = false; // bloqueio, conta desativada ou solicitação por decidir: nada de enviar por aqui
function aplicarBloqueio() {
  if (!ativa) return;
  const eu_bloqueei = bloqueios.meus.has(ativa.outroId);
  const fui_bloqueado = bloqueios.deles.has(ativa.outroId);
  // Conta desativada (conta.js): as regras também recusam a mensagem.
  const desativado = (perfilOutroAtual?.desativadaAte?.toMillis?.() ?? 0) > Date.now();
  // Solicitação de mensagem (conversa-acesso.js): quem recebeu decide antes de responder; quem pediu espera e, se
  // recusada, não escreve mais.
  const pd = ativa.dados?.pedido;
  const paraMim = !eu_bloqueei && !fui_bloqueado && solicitacaoParaMim(ativa.dados, eu.uid);
  const recusada = pd?.de === eu.uid && pd.status === "recusado";
  // Fui EU que recusei: o campo aparecia e nada saía. Agora oferece aceitar.
  const recusei = !eu_bloqueei && !fui_bloqueado && !!pd && pd.de !== eu.uid && pd.status === "recusado";
  const travado = eu_bloqueei || fui_bloqueado || desativado || recusada;
  semEscrever = travado || paraMim || recusei;
  $("barraPedido").hidden = !paraMim && !recusei;
  $("pedidoRecusar").hidden = recusei;
  if (paraMim) {
    const n = nomeCurto(ativa.nome || "Esta pessoa").split(" ")[0];
    $("barraPedidoTit").textContent = `${n} quer conversar com você`;
    $("barraPedidoSub").textContent = `Você não segue ${n}. ${n} só fica sabendo que você viu se você aceitar.`;
  }
  if (recusei) {
    $("barraPedidoTit").textContent = "Você recusou esta solicitação";
    $("barraPedidoSub").textContent = `Aceite para conversar com ${nomeCurto(ativa.nome || "esta pessoa").split(" ")[0]}.`;
  }
  $("barraBloqueio").hidden = !travado;
  $("rodapeConversa").hidden = travado || paraMim || recusei;
  $("barraBloqueioTxt").textContent = eu_bloqueei ? "Você bloqueou este contato."
    : desativado ? "Esta pessoa desativou a conta. Você poderá escrever quando ela reativar."
    : recusada ? `${nomeCurto(ativa.nome || "Esta pessoa").split(" ")[0]} não aceitou sua solicitação de mensagem.` : "Não é possível enviar mensagens para este contato.";
  $("barraBloqueioBtn").hidden = !eu_bloqueei;
  // Ligações só depois de aceita (as regras também recusam).
  const semLigar = porCriar.has(ativa.id) || (!!pd && pd.status !== "aceito");
  $("btnLigar").hidden = $("btnVideo").hidden = semLigar || !ativa.outroId || ativa.outroId === eu.uid;
  const minha = pd?.de === eu.uid && pd.status === "pendente";
  const aindaNao = porCriar.has(ativa.id) || (minha && semMensagem(ativa.dados));
  $("avisoPedido").hidden = !minha && !aindaNao;
  const quemPd = nomeCurto(ativa.nome || "A pessoa").split(" ")[0];
  if (aindaNao) $("avisoPedidoTx").textContent = `Sua primeira mensagem vai como solicitação. ${quemPd} escolhe se aceita.`;
  else if (minha) $("avisoPedidoTx").textContent = `Solicitação enviada. ${quemPd} vê suas mensagens quando aceitar.`;
}

async function alternarBloqueio() {
  if (!ativa) return;
  const uid = ativa.outroId, nome = ativa.nome || "este contato";
  const ref = fb.doc(fb.db, "bloqueios", `${eu.uid}_${uid}`);
  try {
    if (bloqueios.meus.has(uid)) {
      await semEsperar(fb.deleteDoc(ref));
      bloqueios.meus.delete(uid);
      toast(`${nome} desbloqueado`);
    } else {
      if (!(await confirmarHF({ titulo: `Bloquear ${nome}?`, texto: "Vocês deixam de se seguir e ninguém consegue enviar mensagens nesta conversa. A pessoa não é avisada.", ok: "Bloquear", icone: "bloquear" }))) return;
      // Solicitação pendente: recusa ANTES. Com o bloqueio feito, as regras não deixam mais mexer na conversa e ela ficava pendente.
      const c = ativa;
      if (c?.outroId === uid && solicitacaoParaMim(c.dados, eu.uid)) await semEsperar(decidirSolicitacao(fb, eu.uid, c.id, false)).catch((e) => console.warn("Solicitação:", e?.code || e));
      // Sem internet o bloqueio vale já neste aparelho e vai quando ela voltar (antes a tela não dizia nada).
      await semEsperar(fb.setDoc(ref, { bloqueadorId: eu.uid, bloqueadoId: uid, criadoEm: fb.serverTimestamp() }));
      bloqueios.meus.add(uid);
      Promise.all([
        fb.deleteDoc(fb.doc(fb.db, "relacoes", `${eu.uid}_${uid}`)).catch(() => {}),
        fb.deleteDoc(fb.doc(fb.db, "relacoes", `${uid}_${eu.uid}`)).catch(() => {})
      ]);
      toast(`${nome} bloqueado`);
    }
    aplicarBloqueio();
  } catch (e) {
    console.error(e);
    toast("Não foi possível alterar o bloqueio.");
  }
}
$("barraBloqueioBtn").addEventListener("click", () => alternarBloqueio());
// Solicitação de mensagem: Aceitar (vira conversa normal), Recusar (some da lista; quem pediu não escreve mais) e Bloquear.
async function decidirPedido(aceitar) {
  if (!ativa) return;
  const c = ativa;
  if (!aceitar && !(await confirmarHF({ titulo: "Recusar a solicitação?", texto: `A conversa sai da sua lista e ${nomeCurto(c.nome || "a pessoa").split(" ")[0]} não consegue mais mandar mensagem nela. Ela não é avisada.`, ok: "Recusar", icone: "lixo" }))) return;
  try {
    await decidirSolicitacao(fb, eu.uid, c.id, aceitar);
    if (aceitar) {
      toast("Solicitação aceita. Agora vocês conversam normalmente.");
      c.dados = { ...c.dados, pedido: { ...(c.dados.pedido || {}), status: "aceito" } };
      const item = conversas.find((x) => x.id === c.id); if (item) { item.pedido = false; item.dados = c.dados; }
      aplicarBloqueio(); renderizarLista(); marcarComoLida();
    } else {
      toast("Solicitação recusada");
      if (ativa?.id === c.id) fecharConversa();
    }
  } catch (e) { console.error(e); toast("Não foi possível " + (aceitar ? "aceitar" : "recusar") + " agora."); }
}
$("pedidoAceitar").addEventListener("click", () => decidirPedido(true));
$("pedidoRecusar").addEventListener("click", () => decidirPedido(false));
$("pedidoBloquear").addEventListener("click", async () => {
  const c = ativa; if (!c) return;
  await alternarBloqueio();
  if (ativa?.id === c.id && bloqueios.meus.has(c.outroId)) fecharConversa();
});

async function alternarRestricao() {
  if (!ativa) return;
  const uid = ativa.outroId, restringir = !restritos.has(uid);
  if (restringir && !(await confirmarHF({ titulo: `Restringir ${ativa.nome || "este contato"}?`, texto: "A conversa vai para \"Restritas\", sem notificações, e a pessoa não vê quando você leu. Ela não é avisada.", ok: "Restringir", icone: "escudo" }))) return;
  try {
    await semEsperar(fb.setDoc(fb.doc(fb.db, "usuarios", eu.uid), { restritos: restringir ? fb.arrayUnion(uid) : fb.arrayRemove(uid) }, { merge: true }));
    if (restringir) restritos.add(uid); else restritos.delete(uid);
    toast(restringir ? "Contato restrito" : "Restrição removida");
    renderizarLista();
    atualizarTitulo();
  } catch (e) {
    console.error(e);
    toast("Não foi possível alterar a restrição.");
  }
}

// ✓✓ entregue: a conversa chegou a este aparelho com uma mensagem nova da outra pessoa → conversas.entregueEm.{eu}.
// Uma gravação por mensagem nova (não a cada mudança da lista). Solicitação recebida não avisa (como a leitura).
const entregaGravada = new Map();
function marcarEntregue(c) {
  const d = c.dados || {};
  if (!d.ultimaMensagemRemetenteId || d.ultimaMensagemRemetenteId === eu.uid || c.pedido || bloqueado(c.outroId)) return;
  const quando = ms(d.atualizadoEm);
  if (!quando || ms(d.entregueEm?.[eu.uid]) >= quando || ms(d.lidoEm?.[eu.uid]) >= quando || (entregaGravada.get(c.id) || 0) >= quando) return;
  entregaGravada.set(c.id, quando);
  fb.setDoc(refConversa(c.id), { entregueEm: { [eu.uid]: fb.serverTimestamp() } }, { merge: true }).catch(() => {}); // sem a regra nova: fica pela presença
}

let lidaTentada = { k: "", em: 0 };
function marcarComoLida() {
  if (!ativa || escondida()) return;
  // Também quando a última é minha mas há uma da outra pessoa que eu ainda não tinha visto (foto enviada com a conversa fechada).
  const vistoAte = minhaLeitura(ativa.dados || {});
  if (!calcularNaoLida(ativa.dados || {}) && !mensagens.some((m) => m.remetenteId !== eu.uid && ms(m.criadoEm) > vistoAte)) return;
  if (solicitacaoParaMim(ativa.dados, eu.uid)) return; // solicitação: quem pediu não sabe que você viu até aceitar
  // Recusada (bloqueio) ou relógio atrasado: a mesma leitura não é gravada de novo a cada atualização (no máximo a cada 5 s).
  const k = ativa.id + ":" + ms(ativa.dados?.atualizadoEm) + ":" + (mensagens.at(-1)?.id || "");
  if (lidaTentada.k === k && Date.now() - lidaTentada.em < 5000) return;
  lidaTentada = { k, em: Date.now() };
  fb.setDoc(refConversa(ativa.id), { [campoLeitura(ativa.outroId)]: { [eu.uid]: fb.serverTimestamp() } }, { merge: true })
    .catch((e) => console.warn("Não foi possível marcar como lida:", e));
}
document.addEventListener("visibilitychange", () => { if (!escondida()) marcarComoLida(); });
// Dentro da gaveta: abrir a gaveta conta como "à vista"; fechada, nada é marcado como lido.
addEventListener("hf:gaveta", () => { if (!escondida()) marcarComoLida(); renderizarLista(); });

function ouvirConversaAtiva() {
  const id = ativa.id;
  pararConversa = fb.onSnapshot(refConversa(id), (s) => {
    if (!ativa || ativa.id !== id || !s.exists()) return;
    if (window.__hfTesteEscutaPresa) return; // testes (t-conexao-presa): finge a escuta pendurada
    ativa.dados = s.data({ serverTimestamps: "estimate" });
    anotarLeitura(eu.uid, id, ms(ativa.dados.lidoEm?.[ativa.outroId]));
    if (porCriar.has(id) && !criando.has(id) && !s.metadata.hasPendingWrites) conversaNasceu(id); // a outra pessoa escreveu primeiro
    pintarAssuntoTopo();
    aplicarBloqueio();
    if (!s.metadata.hasPendingWrites) marcarComoLida();
    atualizarStatusTopo();
    atualizarChecks();
  }, (e) => console.warn("Conversa indisponível:", e));
}

// Vigia da conversa aberta (20/12/2026, relato do dono: no Wi-Fi ruim a mensagem da outra pessoa e o "entregue/lida" não
// chegavam, mesmo já gravados no servidor). De 30 em 30 s, com a conversa aberta e à vista, lê a conversa direto do servidor
// (1 leitura) e compara com o que a escuta entregou. Se o servidor tem algo mais novo (mensagem, entregue, lida) e a escuta
// continua atrás, ou se o servidor nem responde, a conexão está presa: o Firebase é religado (firebase.js __hfReconectar)
// e tudo volta a chegar. Também confere logo ao voltar para o app e quando a internet volta.
async function conferirConversa() {
  if (!ativa || escondida() || navigator.onLine === false || typeof window.__hfReconectar !== "function") return;
  const id = ativa.id, outro = ativa.outroId;
  const marca = (d) => [ms(d?.atualizadoEm), ms(d?.entregueEm?.[outro]), ms(d?.lidoEm?.[outro]), ms(d?.vistoEm?.[outro])];
  let s;
  // Sem resposta NÃO religa (20/12/2026, achado depois do vídeo do dono "as mensagens tão com lags"): na rede
  // (rede.html) a aba de Mensagens divide a cópia do aparelho com as outras abas e essa leitura do servidor fica
  // pendurada sem erro; o vigia achava que a conexão tinha travado e derrubava/religava a internet do Firebase a cada
  // 30 s, travando as mensagens nesse meio tempo. Agora só religa quando o servidor RESPONDEU e a escuta ficou atrás.
  try { s = await comPrazo(fb.getDocFromServer(refConversa(id)), 8000); }
  catch { return; }
  if (!ativa || ativa.id !== id || !s.exists()) return;
  const srv = marca(s.data());
  const atras = () => { const l = marca(ativa?.dados); return srv.some((v, i) => v > l[i] + 1500); };
  if (!atras()) return;
  await new Promise((r) => setTimeout(r, 2500)); // a escuta pode estar só um instante atrás
  if (ativa?.id === id && atras()) window.__hfReconectar("conversa atrasada");
}
setInterval(conferirConversa, 30000);
// App do Android (23/12/2026): a notificação de uma mensagem chegou ao celular (push.js, na janela de cima) e a lista não
// mudou = a conexão do banco está presa (rede do celular trocou, app voltou do fundo). Religa na hora, em vez de esperar o
// Firebase perceber, o que leva minutos.
const mudouEm = new Map(); // conversa -> quando a lista recebeu a última novidade (relógio daqui)
let abertaEm = Date.now();
window.__hfChegouMsg = (conv) => {
  if (!eu || typeof window.__hfReconectar !== "function") return;
  const t = Date.now();
  setTimeout(() => {
    if ((mudouEm.get(conv) || 0) > t - 20000 || Date.now() - abertaEm < 15000) return;
    window.__hfReconectar("a notificação chegou antes da mensagem");
  }, 2000);
};
// App do Android (20/12/2026, relato do dono: em outra aba do app a notificação de mensagem não aparecia). O app agora
// mostra a notificação sempre, menos da conversa que está aberta e à vista aqui: avisamos qual é (HFNotif.conversa).
let conversaAvisada = null;
function avisarConversaAberta() {
  const id = ativa && !escondida() ? ativa.id : "";
  if (id === conversaAvisada) return;
  conversaAvisada = id;
  try { top.Capacitor?.Plugins?.HFNotif?.conversa?.({ id }); } catch {}
}
setInterval(avisarConversaAberta, 1500);
document.addEventListener("visibilitychange", avisarConversaAberta);
addEventListener("hf:gaveta", avisarConversaAberta);
addEventListener("pagehide", () => { try { top.Capacitor?.Plugins?.HFNotif?.conversa?.({ id: "" }); } catch {} });
document.addEventListener("visibilitychange", () => { if (!document.hidden) setTimeout(conferirConversa, 1500); });
addEventListener("online", () => setTimeout(conferirConversa, 2500));
window.__hfConferirConversa = conferirConversa; // testes

function ouvirPresenca() {
  const id = ativa.id;
  pararPresenca = fb.onSnapshot(fb.doc(fb.db, "perfis_publicos", ativa.outroId), (s) => {
    if (!ativa || ativa.id !== id) return;
    perfilOutroAtual = s.exists() ? s.data() : {};
    protecaoConversa();
    if (perfilOutroAtual.nome) {
      ativa.nome = perfilOutroAtual.nome;
      $("topNome").textContent = nomeCurto(perfilOutroAtual.nome); $("topNome").title = perfilOutroAtual.nome;
      $("topSelo").toggleAttribute("hidden", !perfilOutroAtual.verificado);
      pintarAvatar($("topAvatar"), perfilOutroAtual.fotoPerfil, perfilOutroAtual.nome);
    }
    aplicarBloqueio();
    atualizarStatusTopo();
    atualizarChecks();
    pintarAtendimento();
  }, () => {});
}

function atualizarStatusTopo() {
  if (!ativa) return;
  const el = $("topStatus");
  clearTimeout(timerDigitando);
  if (config.mostrarDigitando && estaDigitando(ativa.dados, ativa.outroId)) {
    statusTopo(el, "digitando...", "digitando");
    timerDigitando = setTimeout(atualizarStatusTopo, 2000);
    return;
  }
  if (!config.mostrarOnline) {
    statusTopo(el, "");
    return;
  }
  const ultimo = paraData(perfilOutroAtual.ultimoAcesso);
  if (ultimo && Date.now() - ultimo.getTime() < ONLINE_MS) {
    statusTopo(el, "online", "online", "online");
    timerDigitando = setTimeout(atualizarStatusTopo, 30000);
  } else {
    statusTopo(el, ultimo ? vistoPorUltimo(ultimo) : "", "", ultimo ? "visto" : "");
    timerDigitando = setTimeout(atualizarStatusTopo, 30000); // "há 4 min" → "há 5 min" e "hoje" → "ontem" sem reabrir
  }
}

// ======================================================
// Mensagens
// ======================================================
// Carrega as últimas mensagens; "Carregar mensagens anteriores" busca mais 200 de cada vez.
const MSGS_INICIAIS = 150;
let limiteMsgs = MSGS_INICIAIS, temMaisMsgs = false, voltarAoPonto = null;
let brutas = [];            // tudo o que foi lido da conversa aberta (também o que está oculto para mim)
// Conversa comprida (o aparelho guarda até 600): na tela só as últimas; as outras entram ao rolar para cima, sem ir ao servidor.
// Desenhar todas a cada abertura travava a entrada na conversa (25/12/2026). Vale pela hora da 1ª mostrada, para nada sair quando chega uma nova.
const NA_TELA = 80;
let desdeMs = null, maisNoServidor = false, abriuEm = 0;
function naTela(lista) {
  if (desdeMs === null && lista.length) desdeMs = lista.length > NA_TELA + 40 ? ms(lista[lista.length - NA_TELA].criadoEm) : 0;
  const r = desdeMs ? lista.filter((m) => m.pendente || m._envio || ms(m.criadoEm) >= desdeMs) : lista;
  temMaisMsgs = maisNoServidor || r.length < lista.length;
  return r;
}
const visiveis = (lista) => { const apagada = ms(ativa?.dados?.ocultaPara?.[eu.uid]), id = ativa?.id; return lista.filter((m) => (!apagada || ms(m.criadoEm) > apagada || m.pendente) && !ocultaParaMim(id, m.id)); };
// Mostra mais das que já estão no aparelho. false = não há mais aqui.
function maisDoAparelho(ate) {
  const antigas = desdeMs ? visiveis(brutas).filter((m) => !m.pendente && ms(m.criadoEm) < desdeMs) : [];
  if (!antigas.length) return false;
  desdeMs = ate !== undefined ? Math.min(desdeMs, ate) : antigas.length > 200 ? ms(antigas[antigas.length - 200].criadoEm) : 0;
  mensagens = comSaindo(naTela(visiveis(brutas)));
  renderizarMensagens(0); voltarAoPonto = null;
  aoCarregarMsgs?.(); aoCarregarMsgs = null;
  return true;
}
let aoCarregarMsgs = null;  // avisa quando a leitura pedida chegou do servidor (irParaMensagem)
function carregarAnteriores() {
  const caixa = $("msgs");
  voltarAoPonto = caixa.scrollHeight - caixa.scrollTop; // mantém a mesma mensagem na tela
  if (maisDoAparelho()) return;
  desdeMs = 0;
  // A cópia do aparelho guarda até 600: pedir só "150 + 200" mostrava MENOS do que já estava na tela.
  limiteMsgs = Math.max(limiteMsgs, brutas.length) + 200;
  pararMensagens?.();
  ouvirMensagens();
}
// Carrega a conversa até a mensagem (citada ou fixada) que ainda não está na tela.
async function carregarAte(id) {
  const conv = ativa?.id;
  if (!conv || !temMaisMsgs) return false;
  const aqui = brutas.find((m) => m.id === id);
  if (aqui && desdeMs) { voltarAoPonto = 0; if (maisDoAparelho(ms(aqui.criadoEm) - 1)) return true; }
  const s = await fb.getDoc(refMsg(id));
  const quando = s.exists() ? s.data().criadoEm : null;
  if (!quando || ocultaParaMim(conv, id) || ms(quando) <= ms(ativa?.dados?.ocultaPara?.[eu.uid])) return false;
  const n = (await fb.getCountFromServer(fb.query(fb.collection(fb.db, "conversas", conv, "mensagens"), fb.where("criadoEm", ">=", quando)))).data().count;
  if (ativa?.id !== conv || n > 3000) return false;
  const chegou = new Promise((r) => { aoCarregarMsgs = r; });
  voltarAoPonto = 0; desdeMs = 0;
  limiteMsgs = Math.max(limiteMsgs, brutas.length, n) + 20;
  pararMensagens?.();
  ouvirMensagens();
  await Promise.race([chegou, new Promise((r) => setTimeout(r, 10000))]);
  return ativa?.id === conv;
}
// Mensagens guardadas no aparelho (cache-msgs.js): aparecem na hora e o servidor só manda o que é novo desde a última
// guardada (com folga de 15 min). Uma vez por dia, ou ao carregar anteriores, a leitura é completa (como antes).
async function ouvirMensagens() {
  const id = ativa.id;
  const dono = eu.uid;
  const guardada = limiteMsgs === MSGS_INICIAIS ? await lerConversa(dono, id, fb.Timestamp) : null;
  if (!ativa || ativa.id !== id) return;
  const apagadaEm0 = ms(ativa.dados?.ocultaPara?.[eu.uid]);
  const filtrar = (lista, apagadaEm) => lista.filter((m) => (!apagadaEm || ms(m.criadoEm) > apagadaEm || m.pendente) && !ocultaParaMim(id, m.id));
  const antesDaLeitura = guardada ? guardada.msgs : limiteMsgs === MSGS_INICIAIS ? [] : brutas;
  if (guardada && primeiraRender && !mensagens.length) {
    brutas = guardada.msgs;
    maisNoServidor = guardada.temMais;
    mensagens = comSaindo(naTela(filtrar(guardada.msgs, apagadaEm0)));
    if (mensagens.length) renderizarMensagens(false);
  }
  const soNovas = !!guardada && Date.now() - guardada.cheioEm < CHEIO_MS;
  // Além do que é novo, relê as últimas 30: reação numa mensagem de mais de 15 min não mudava nada mais novo e nunca
  // aparecia para quem já tinha a conversa guardada no aparelho (22/12/2026).
  const corte = soNovas ? Math.min(maisRecente(guardada.msgs) - FOLGA_MS, (ms(guardada.msgs.slice(-30)[0]?.criadoEm) || Infinity) - 1) : 0;
  const col = fb.collection(fb.db, "conversas", id, "mensagens");
  const q = soNovas
    // startAfter e não where(">"): o Firebase não considera "maior que uma data" a mensagem que ainda não tem a hora do
    // servidor, e a que a pessoa acabou de mandar só aparecia depois da resposta (parecia travado no 4G, 22/12/2026).
    ? fb.query(col, fb.orderBy("criadoEm", "asc"), fb.startAfter(fb.Timestamp.fromMillis(corte)))
    : fb.query(col, fb.orderBy("criadoEm", "asc"), fb.limitToLast(limiteMsgs));
  let primeiroDoServidor = true;
  pararMensagens?.();
  pararMensagens = fb.onSnapshot(q, { includeMetadataChanges: true }, (snap) => {
    if (!ativa || ativa.id !== id) return;
    const doServidor = snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }), pendente: d.metadata.hasPendingWrites }));
    // Antes da 1ª resposta do servidor (sem internet, conexão lenta) a cópia do Firebase pode ter só uma parte: as
    // mensagens que já estavam na tela ficam (antes as últimas sumiam até a internet voltar).
    const incompleta = primeiroDoServidor && snap.metadata.fromCache;
    let todas = incompleta ? somar(antesDaLeitura, doServidor) : soNovas ? juntar(guardada.msgs, doServidor, corte) : doServidor;
    if (!soNovas && !incompleta) maisNoServidor = snap.size >= limiteMsgs;
    // Leitura completa (últimas N): cada mensagem nova empurrava a mais antiga para fora. A conversa ficava com o mesmo
    // tamanho (sem som nem contagem de novas) e a tela andava enquanto a pessoa lia mais acima. As já carregadas ficam.
    if (!soNovas && !incompleta && !primeiroDoServidor && doServidor.length >= limiteMsgs) {
      const inicio = ms(doServidor[0].criadoEm), ids = new Set(doServidor.map((m) => m.id));
      todas = brutas.filter((m) => !m.pendente && ms(m.criadoEm) < inicio && !ids.has(m.id)).concat(doServidor);
    }
    brutas = todas;
    const antes = voltarAoPonto != null ? Infinity : mensagens.length, tinha = new Set(mensagens.map((m) => m.id));
    mensagens = comSaindo(naTela(filtrar(todas, ms(ativa.dados?.ocultaPara?.[eu.uid]))));
    limparApagadasVencidas(id);
    // a 1ª resposta do servidor traz o que chegou enquanto a conversa estava fechada: sem som
    const chegouDoOutro = !primeiraRender && !primeiroDoServidor && mensagens.length > antes && mensagens.findLast((m) => !m._envio)?.remetenteId !== eu.uid;
    if (!snap.metadata.fromCache) primeiroDoServidor = false;
    renderizarMensagens(chegouDoOutro ? mensagens.filter((m) => m.remetenteId !== eu.uid && !tinha.has(m.id)).length || 1 : 0);
    if (!incompleta || navigator.onLine === false) voltarAoPonto = null;
    if (!incompleta) { aoCarregarMsgs?.(); aoCarregarMsgs = null; }
    if (chegouDoOutro && !escondida() && !restritos.has(ativa.outroId) && !ativa.dados?.silenciadaPara?.[eu.uid] && !emLigacao().emChamada) tocarSom();
    marcarComoLida();
    if (!snap.metadata.fromCache && limiteMsgs === MSGS_INICIAIS) guardarConversa(dono, id, todas, { cheio: !soNovas, temMais: maisNoServidor });
  }, (erro) => {
    console.error("Erro no chat:", erro);
    if (mensagens.length) { toast("Sem conexão: mostrando as mensagens guardadas no aparelho."); return; }
    const s = document.createElement("div");
    s.className = "msgs-status erro";
    s.textContent = "Não foi possível carregar as mensagens desta conversa.";
    limparNosConversa();
    $("msgs").replaceChildren(s);
  });
}

function pertoDoFim() {
  const el = $("msgs");
  return el.scrollHeight - el.scrollTop - el.clientHeight < 160;
}

// "Grudado no fim" (como no WhatsApp): enquanto a pessoa está na última mensagem, a conversa continua no fim quando a
// área muda de tamanho (teclado abrindo, faixa de sugestões, campo crescendo) e quando o conteúdo cresce depois de
// desenhar (áudio medindo a onda, foto carregando, cartão de ligação/pedido lendo os dados). Antes a conferência era
// "perto do fim" DEPOIS que o teclado já tinha encolhido a área (~300 px): falhava e a conversa ficava no meio, com o
// botão de descer por cima das mensagens. Só deixa de grudar quando a PESSOA rola para cima (20/12/2026).
let grudadoFim = true, topoAnteriorMsgs = 0;
const distanciaFim = () => { const el = $("msgs"); return el.scrollHeight - el.scrollTop - el.clientHeight; };
$("msgs").addEventListener("scroll", () => {
  const el = $("msgs"), d = distanciaFim();
  if (d < 40) grudadoFim = true;
  else if (el.scrollTop < topoAnteriorMsgs - 2) grudadoFim = false; // subiu de propósito (o que cresce embaixo não dispara rolagem)
  topoAnteriorMsgs = el.scrollTop;
}, { passive: true });
let tamanhoMsgs = null;
try {
  tamanhoMsgs = new ResizeObserver(() => {
    if (!document.body.classList.contains("chat-aberto") && !ativa) return;
    if (grudadoFim && distanciaFim() > 1) { const el = $("msgs"); el.scrollTop = el.scrollHeight; topoAnteriorMsgs = el.scrollTop; }
    atualizarBotaoFim();
  });
  tamanhoMsgs.observe($("msgs"));
} catch {}

function irParaFim(suave = false) {
  const el = $("msgs");
  grudadoFim = true;
  el.scrollTo({ top: el.scrollHeight, behavior: suave ? "smooth" : "auto" });
  novasAbaixo = 0;
  $("irFimQtd").textContent = "";
}

// Sem ✓ nos balões (24/12/2026, pedido do dono, no jeito do Instagram): uma linha só, embaixo da última que eu mandei: "Enviando…",
// "Enviada" ou "Visto há 5 min". A hora de cada uma fica em "Dados da mensagem". Se a outra pessoa já respondeu, não aparece nada.
const textoErroEnvio = (m) => (m._envio.tentar ? m._envio.erro.replace(/\.?\s*(Tente de novo|Tente novamente)[^.]*\.?$/i, "").replace(/\.$/, "") + " · Toque para tentar de novo" : m._envio.erro + " · Toque para descartar");
function marcasDeLeitura() {
  const r = new Map(), minhas = [];
  for (let i = mensagens.length - 1; i >= 0; i--) {
    const m = mensagens[i];
    if (m.remetenteId !== eu.uid) break;
    if (m._envio?.erro) r.set(cabecaDe(m.id), { t: textoErroEnvio(m), tom: "erro", id: m.id });
    else if (m.cartao?.tipo !== "chamada" && !m.apagada) minhas.push(m); // a ligação já diz o resultado nela
  }
  if (!minhas.length) return r;
  const por = (m, x) => { const k = cabecaDe(m.id); if (!r.has(k)) r.set(k, x); };
  const lido = verLeituraDosOutros() ? ms(ativa?.dados?.lidoEm?.[ativa.outroId]) : 0;
  const v = minhas.findIndex((m) => !m.pendente && ms(m.criadoEm) <= lido);
  if (v !== 0) {
    const saem = minhas.filter((m) => m._envio);
    if (saem.length) { const p = Math.round(saem.reduce((q, m) => q + m._envio.p, 0) / saem.length * 100); por(minhas[0], { t: `Enviando…${saem.length > 1 ? ` faltam ${saem.length}` : p ? ` ${p}%` : ""}`, tom: "indo" }); }
    else por(minhas[0], minhas[0].pendente ? { t: "Enviando…", tom: "indo" } : { t: "Enviada", tom: "" });
  }
  if (v >= 0) por(minhas[v], { t: "Visto " + haQuanto(lido), tom: "visto" });
  return r;
}

function atualizarChecks() {
  if (!ativa || !eu) return;
  pintarOuvidos();
  const marcas = marcasDeLeitura();
  document.querySelectorAll("#msgs > .linha-msg").forEach((linha) => {
    const x = marcas.get(linha.dataset.id); let v = linha.querySelector(":scope > .msg-visto");
    linha.classList.toggle("com-visto", !!x);
    if (!x) { v?.remove(); return; }
    if (!v) { v = document.createElement("button"); v.type = "button"; linha.appendChild(v); v.addEventListener("click", (e) => { e.stopPropagation(); const m = mensagens.find((q) => q.id === v.dataset.m); if (m?._envio?.erro) (m._envio.tentar || m._envio.cancelar)(); else abrirDados(mensagens.find((q) => q.id === linha.dataset.id)); }); }
    const cls = "msg-visto " + x.tom; if (v.className !== cls) { v.className = cls; }
    v.dataset.m = x.id || "";
    if (v.textContent !== x.t) { v.replaceChildren(...(x.tom === "visto" ? [icone("olho-visto", "i")] : []), document.createTextNode(x.t)); }
  });
}
setInterval(() => { if (ativa && !escondida()) { atualizarChecks(); app?.mudou(); } }, 30000); // "há 4 min" → "há 5 min"

// "Dados da mensagem": quando saiu e quando foi vista (com a confirmação de leitura ligada dos dois lados).
function abrirDados(m) {
  if (!m) return;
  const minha = m.remetenteId === eu.uid, t = ms(m.criadoEm), quando = (x) => `${rotuloDia(new Date(x))}, ${hora(new Date(x))}`;
  const ops = [{ rotulo: minha ? "Enviada" : "Recebida", sub: m.pendente ? "Ainda enviando" : quando(t), icone: "enviar", acao() {} }];
  if (minha && !m.pendente) {
    const v = verLeituraDosOutros() ? vistaEm(eu.uid, ativa.id, t, ms(ativa.dados?.lidoEm?.[ativa.outroId])) : null;
    ops.push({ rotulo: "Visualizada", icone: "olho-visto", acao() {}, sub: v ? (v.exata ? "" : "Até ") + quando(v.em) : verLeituraDosOutros() ? "Ainda não" : "Sua confirmação de leitura está desligada" });
    if (m.tipoArquivo === "audio") ops.push({ rotulo: "Ouvida", icone: "mic", acao() {}, sub: verLeituraDosOutros() && (ativa.dados?.ouvidos?.[ativa.outroId] || []).includes(m.id) ? "Sim" : "Ainda não" });
  }
  if (ms(m.editadaEm)) ops.push({ rotulo: "Editada", icone: "lapis", acao() {}, sub: quando(ms(m.editadaEm)) });
  abrirOpcoes("Dados da mensagem", ops);
}

// A conversa é desenhada aos poucos: cada mensagem guarda o seu elemento e só é refeita quando
// muda de verdade. Assim enviar ou receber não recria a tela inteira (o campo de texto não perde
// o foco, o teclado do celular não fecha e os cartões não voltam a "Carregando...").
const nosConversa = new Map(); // chave -> { assinatura, el }
function limparNosConversa() { nosConversa.clear(); }
// ---------- o que está saindo (24/12/2026, pedido do dono: "como no WhatsApp") ----------
// Foto, vídeo, áudio e arquivo aparecem na conversa na hora, com o andamento em cima deles. São mensagens só daqui (_envio) até o banco
// ter a de verdade, que entra no lugar pelo mesmo id.
const saindo = new Map();     // conversa → [mensagens]
const midiaLocal = new Map(); // id → { url (blob:), blob, mini } — continua depois de enviada: a foto não pisca nem baixa de novo
const comSaindo = (lista) => {
  const l = ativa && saindo.get(ativa.id);
  if (!l?.length) return lista;
  const ids = new Set(lista.map((m) => m.id));
  return lista.concat(l.filter((m) => !ids.has(m.id)));
};
const fonteDe = (m) => midiaLocal.get(m.id)?.url || urlSegura(m.arquivoUrl);
function pintarSaindo(conv) {
  if (ativa?.id !== conv) return;
  mensagens = comSaindo(mensagens.filter((m) => !m._envio));
  renderizarMensagens(0); app?.mudou();
}
let grupos = { cabeca: new Map(), de: new Map() };
const cabecaDe = (id) => grupos.de.get(id) || id;
function noFixo(chave, criar) {
  let n = nosConversa.get(chave);
  if (!n) { n = { el: criar() }; nosConversa.set(chave, n); }
  return n.el;
}
function assinaturaMsg(m, data, primeira) {
  const original = m.resposta?.id ? mensagens.find((x) => x.id === m.resposta.id) : null;
  return JSON.stringify([primeira, hora(data), m.texto || "", m.arquivoUrl || "", m.tipoArquivo || "", m.cartao || null, m.avaliacao || null,
    m.resposta || null, original ? resumoMensagem(original) : "", ativa?.nome || "", ms(m.apagada?.em) || (m.apagada ? 1 : 0), ms(m.editadaEm),
    m.apagada ? noPrazo(m.apagada.em) : 0, m.conferencia ? (m.conferencia.ok ? 1 : 2) : 0, m.cartao?.pedido ? statusAtual(m.id) : "", m.apagada ? "" : textoReacoes(m), m._envio ? m._envio.erro || 1 : 0,
    (grupos.cabeca.get(m.id) || []).slice(1).map((x) => [x.id, x.arquivoUrl, x._envio ? x._envio.erro || 1 : 0, textoReacoes(x)])]);
}
// ---------- reações nas mensagens (como no WhatsApp): reacoes.{uid} = emoji ----------
const REACOES_MSG = ["❤️", "👍", "😂", "😮", "😢", "🙏", "🔥", "👏"];
const reacoesDe = (m) => Object.entries(m?.reacoes && typeof m.reacoes === "object" ? m.reacoes : {}).filter(([, e]) => REACOES_MSG.includes(e));
const textoReacoes = (m) => reacoesDe(m).sort().map((x) => x.join(":")).join(",");
async function reagirMensagem(m, emoji) {
  if (!ativa || m.pendente || m.apagada) return;
  const atual = mensagens.find((x) => x.id === m.id) || m;
  const antes = atual.reacoes ? { ...atual.reacoes } : null;
  const tirar = antes?.[eu.uid] === emoji;
  const novo = { ...(antes || {}) };
  if (tirar) delete novo[eu.uid]; else novo[eu.uid] = emoji;
  atual.reacoes = novo; renderizarMensagens(false);
  if (!tirar) navigator.vibrate?.(10);
  const conv = ativa.id;
  try {
    await fb.updateDoc(refMsg(m.id), { ["reacoes." + eu.uid]: tirar ? fb.deleteField() : emoji });
    // Mensagem antiga fica fora da escuta: guarda na cópia do aparelho, senão a reação sumia ao reabrir a conversa.
    if (ativa?.id === conv && limiteMsgs === MSGS_INICIAIS && brutas.length) guardarConversa(eu.uid, conv, brutas, { temMais: maisNoServidor });
  }
  catch (e) {
    atual.reacoes = antes; renderizarMensagens(false);
    toast(e?.code === "permission-denied" ? "Reações nas mensagens começam a funcionar quando as regras novas forem publicadas." : "Não foi possível reagir agora.");
  }
}
// Pílula embaixo do balão: os emojis (até 3) e quantos; tocar mostra quem reagiu e tira a sua.
function pilulaReacoes(m) {
  const lista = reacoesDe(m);
  if (!lista.length) return null;
  const b = document.createElement("button");
  b.type = "button"; b.className = "msg-reacoes" + (lista.some(([u]) => u === eu.uid) ? " minha" : "");
  const unicos = [...new Set(lista.map(([, e]) => e))].slice(0, 3);
  b.append(...unicos.map((e) => { const s = document.createElement("span"); s.className = "mr-e"; s.textContent = e; return s; }));
  if (lista.length > 1) { const n = document.createElement("span"); n.className = "mr-n"; n.textContent = String(lista.length); b.appendChild(n); }
  b._ver = () => app.menu({ titulo: "Reações", secoes: [["", lista.map(([u, em]) => ({ rotulo: `${em}  ${u === eu.uid ? "Você" : (ativa?.nome || "Contato")}`, sub: u === eu.uid ? "Toque para tirar" : "", acao: () => { if (u === eu.uid) reagirMensagem(m, em); } }))]] });
  b.setAttribute("aria-label", "Reações: " + lista.map(([u, e]) => `${u === eu.uid ? "você" : (ativa?.nome || "contato")} ${e}`).join(", "));
  b.addEventListener("click", (e) => {
    e.stopPropagation();
    const menu = $("menuMsg"); menu.replaceChildren();
    const r = b.getBoundingClientRect();
    const ops = lista.map(([u, em]) => ({ rotulo: `${em}  ${u === eu.uid ? "Você · toque para tirar" : (ativa?.nome || "Contato")}`, icone: u === eu.uid ? "lixo" : "pessoa", acao: () => { if (u === eu.uid) reagirMensagem(m, em); } }));
    montarMenu(menu, ops, r.left, r.bottom + 4);
  });
  return b;
}

function renderizarMensagens(chegouDoOutro) {
  const caixa = $("msgs");
  const estavaPerto = grudadoFim || pertoDoFim();
  const topoAntes = caixa.scrollTop;
  if (voltarAoPonto != null) voltarAoPonto = caixa.scrollHeight - topoAntes; // a pessoa pode ter rolado desde o toque
  const desejados = [];
  const usados = new Set();
  const usar = (chave, el) => { usados.add(chave); desejados.push(el); return el; };

  usar("fixo:aviso", noFixo("fixo:aviso", () => {
    const aviso = document.createElement("div");
    aviso.className = "aviso-cripto";
    aviso.textContent = "Só você e a outra pessoa conseguem abrir esta conversa no Help Floripa. As mensagens não têm criptografia de ponta a ponta: não compartilhe senhas, códigos ou dados de cartão.";
    return aviso;
  }));

  if (temMaisMsgs) {
    // Refeito a cada carga de mensagens anteriores (o botão volta ao texto normal).
    const chaveMais = "fixo:mais:" + limiteMsgs + ":" + desdeMs;
    usar(chaveMais, noFixo(chaveMais, () => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "msgs-anteriores"; b.textContent = "Carregar mensagens anteriores";
      b.addEventListener("click", () => { b.disabled = true; b.textContent = "Carregando..."; carregarAnteriores(); });
      return b;
    }));
  }

  if (!mensagens.length) {
    usar("fixo:vazio", noFixo("fixo:vazio", () => {
      const s = document.createElement("div");
      s.className = "msgs-status";
      s.textContent = "Nenhuma mensagem ainda. Diga olá!";
      return s;
    }));
  }

  let diaAnterior = null;
  grupos = agrupar(mensagens, { ms, ehFigurinha, mostra: (m) => !!fonteDe(m) || !!m._envio });
  mensagens.forEach((m, i) => {
    if (cabecaDe(m.id) !== m.id) return; // está no álbum da primeira
    const data = paraData(m.criadoEm) || new Date();
    if (!diaAnterior || !mesmoDia(data, diaAnterior)) {
      const chaveDia = `dia:${data.getFullYear()}-${data.getMonth()}-${data.getDate()}`;
      const sep = usar(chaveDia, noFixo(chaveDia, () => { const d = document.createElement("div"); d.className = "dia"; return d; }));
      const rot = rotuloDia(data);
      if (sep.textContent !== rot) sep.textContent = rot;
    }
    const anterior = mensagens[i - 1];
    const agrupada = anterior && diaAnterior && mesmoDia(data, diaAnterior) && anterior.remetenteId === m.remetenteId
      && (data - (paraData(anterior.criadoEm) || data)) < 5 * MINUTO;
    diaAnterior = data;
    const chave = "msg:" + m.id;
    const ass = assinaturaMsg(m, data, !agrupada);
    let n = nosConversa.get(chave);
    if (!n || n.assinatura !== ass) {
      const antiga = n?.el;
      n = { assinatura: ass, el: linhaSegura(m, data, !agrupada), audio: m.tipoArquivo === "audio" ? m.id : "" };
      // Reação ou edição refaz a mensagem: o áudio que está tocando segue no mesmo player (antes ficava sem botão de pausar).
      if (n.audio && antiga && nosConversa.get(chave).audio === n.audio) {
        const a = antiga.querySelector(".hf-audio"), b = n.el.querySelector(".hf-audio");
        if (a && b) b.replaceWith(a);
      }
      nosConversa.set(chave, n);
    } else {
      // "Enviando" -> enviada: só troca a marca, sem refazer a mensagem.
      n.el.classList.toggle("pendente", !!m.pendente);
    }
    usar(chave, n.el);
  });

  // Põe cada elemento no lugar, mexendo só no que mudou.
  let atual = caixa.firstChild;
  for (const no of desejados) {
    if (no === atual) { atual = atual.nextSibling; continue; }
    caixa.insertBefore(no, atual);
  }
  while (atual) { const prox = atual.nextSibling; atual.remove(); atual = prox; }
  for (const chave of [...nosConversa.keys()]) if (!usados.has(chave)) nosConversa.delete(chave);
  if (tamanhoMsgs) for (const no of desejados) tamanhoMsgs.observe(no); // o que crescer depois mantém o fim à vista
  atualizarChecks();

  if (voltarAoPonto != null) {
    caixa.scrollTop = caixa.scrollHeight - voltarAoPonto;
    grudadoFim = false;
  } else if (primeiraRender || estavaPerto || mensagens[mensagens.length - 1]?.remetenteId === eu.uid && mensagens[mensagens.length - 1]?.pendente) {
    irParaFim(false);
  } else {
    caixa.scrollTop = topoAntes;
    grudadoFim = false;
    if (chegouDoOutro) {
      novasAbaixo += Number(chegouDoOutro); // quantas chegaram juntas (contava 1)
      $("irFimQtd").textContent = String(novasAbaixo);
    }
  }
  primeiraRender = false;
  atualizarBotaoFim();
  if (!$("buscaChat").hidden) executarBuscaChat(false);
}

// Um cartão com conteúdo estranho mostra um aviso no lugar dele, em vez de deixar a conversa inteira sem abrir.
function linhaSegura(m, data, primeira) {
  try { return criarLinhaMensagem(m, data, primeira); }
  catch (e) {
    console.error("Mensagem não desenhada:", m.id, e);
    return criarLinhaMensagem({ id: m.id, remetenteId: m.remetenteId, criadoEm: m.criadoEm, texto: "Não foi possível mostrar esta mensagem." }, data, primeira);
  }
}
// Arquivo na conversa: baixa ao tocar. Recebido de outra pessoa: na primeira vez de cada conversa, lembra o que a conferência não garante.
const docsAvisados = new Set();
function cartaoArquivo(m, minha) {
  if (!linkDocOk(m.arquivoUrl)) return elm("div", "doc-ruim", "Arquivo não conferido pelo Help Floripa. Por segurança, ele não pode ser aberto.");
  const conv = ativa?.id, quem = String(ativa?.nome || "esta pessoa").split(" ")[0];
  return cartaoDoc({ nome: nomeDoc(m), url: m.arquivoUrl, aviso: toast, antes: minha || docsAvisados.has(conv) ? null : async () => {
    if (docsAvisados.has(conv)) return true;
    const sim = await confirmarHF({ titulo: "Baixar este arquivo?", texto: `O Help Floripa conferiu o arquivo e não achou programas dentro dele, mas o conteúdo é de ${quem}. Boletos, chaves Pix e links podem ser golpe: confirme com a pessoa antes de pagar.`, ok: "Baixar", icone: "escudo", cor: "normal" });
    if (sim) docsAvisados.add(conv);
    return sim;
  } });
}
function criarLinhaMensagem(m, data, primeira) {
  // Anti-trava (anti-trava.js): o texto que chega é sempre limpo antes de aparecer (mesmo vindo de um app modificado).
  // O menu (editar, apagar, copiar) recebe a mensagem ORIGINAL: o servidor compara o texto guardado com o de verdade.
  const orig = m;
  if (m.texto || m.resposta?.texto) m = { ...m, texto: limparTexto(m.texto), ...(m.resposta?.texto ? { resposta: { ...m.resposta, texto: limparTexto(m.resposta.texto) } } : {}) };
  const minha = m.remetenteId === eu.uid;
  const linha = document.createElement("div");
  linha.className = `linha-msg ${minha ? "minha" : "outra"}${primeira ? " primeira" : ""}${m.pendente ? " pendente" : ""}`;
  linha.dataset.id = m.id;

  const bolha = document.createElement("div");
  bolha.className = "bolha";
  bolha.tabIndex = 0;

  if (m.apagada) {
    montarApagada(bolha, m, data);
    ligarMenuBolha(bolha, orig);
    linha.appendChild(bolha);
    return linha;
  }

  if (m.resposta && (m.resposta.texto || m.resposta.id)) {
    const cit = document.createElement("button");
    cit.type = "button";
    cit.className = "citacao";
    // Mostra a mensagem citada de verdade (quando está carregada), não o texto gravado junto.
    const original = mensagens.find((x) => x.id === m.resposta.id);
    const autorCitado = original ? original.remetenteId : m.resposta.remetenteId;
    const quem = document.createElement("strong");
    quem.textContent = frasePessoa(minha, autorCitado === eu.uid);
    const txt = document.createElement("span");
    txt.textContent = original ? resumoMensagem(original) : (m.resposta.texto || "Mensagem");
    cit.append(quem, txt);
    cit.addEventListener("click", (e) => { e.stopPropagation(); irParaMensagem(m.resposta.id); });
    linha.appendChild(cit); // em cima do balão, não dentro dele
  }

  // Cartão do portfólio (serviço, delivery, loja ou imóvel) que o cliente enviou junto.
  if (m.tipoArquivo === "avaliacao" && m.avaliacao?.pedidoId) {
    bolha.classList.add("cartao-msg", "aval-msg");
    bolha.style.setProperty("--assunto", (ASSUNTOS[m.avaliacao.tipo] || ASSUNTOS.servicos).cor);
    bolha.appendChild(cartaoAvaliacao(m));
  }
  if (m.tipoArquivo === "cartao" && m.cartao?.status) {
    // Atualização de status de um pedido (enviada pelo negócio).
    const c = m.cartao;
    const st = infoStatus(c.tipo, c.status) || ["", "Status atualizado", "relogio"];
    bolha.classList.add("status-msg");
    const l = document.createElement("div"); l.className = "status-linha";
    l.style.setProperty("--cor-st", corStatus(c.status));
    const ic = document.createElement("span"); ic.className = "ic"; ic.appendChild(iconeSvg(st[2]));
    const tx = document.createElement("div");
    const forte = document.createElement("strong"); forte.textContent = `Pedido: ${st[1]}`;
    const sub = document.createElement("small"); sub.textContent = c.titulo || "";
    tx.append(forte, sub);
    l.append(ic, tx);
    bolha.appendChild(l);
    queueMicrotask(() => atualizarStatusNaTela(c.refMsg));
  } else if (m.tipoArquivo === "cartao" && (m.cartao?.tipo === "local" || m.cartao?.tipo === "endereco")) {
    bolha.classList.add("cartao-msg", "local-msg");
    bolha.appendChild(cartaoLocal(m.cartao, m.remetenteId === eu.uid));
  } else if (m.tipoArquivo === "cartao" && m.cartao?.tipo === "chamada") {
    bolha.classList.add("cartao-msg", "chamada-msg");
    bolha.appendChild(cartaoChamada(m.cartao, m.remetenteId === eu.uid, m));
  } else if (m.tipoArquivo === "cartao" && m.cartao?.tipo === "sos") {
    bolha.classList.add("cartao-msg", "sos-msg");
    bolha.appendChild(cartaoSos(m.cartao, m.remetenteId === eu.uid));
  } else if (m.tipoArquivo === "cartao" && m.cartao?.tipo === "pet") {
    bolha.classList.add("cartao-msg", "pet-msg");
    bolha.appendChild(cartaoPet(m.cartao, m.remetenteId === eu.uid));
  } else if (m.tipoArquivo === "cartao" && m.cartao?.tipo === "local_vivo") {
    bolha.classList.add("cartao-msg", "local-msg", "vivo-msg");
    bolha.appendChild(cartaoLocalVivo(m.cartao, m.remetenteId === eu.uid, ms(m.criadoEm)));
  } else if (m.tipoArquivo === "cartao" && m.cartao?.tipo === "presente") {
    bolha.classList.add("cartao-msg", "presente-msg");
    bolha.appendChild(cartaoPresente(m.cartao, m.remetenteId === eu.uid));
  } else if (m.tipoArquivo === "cartao" && m.cartao?.tipo === "entrega") {
    bolha.classList.add("cartao-msg", "entrega-msg");
    bolha.appendChild(cartaoEntrega(m.cartao, m.remetenteId === eu.uid));
  } else if (m.tipoArquivo === "cartao" && m.cartao?.tipo === "pix") {
    bolha.classList.add("cartao-msg", "pix-msg");
    bolha.appendChild(cartaoPix(m.cartao, m.remetenteId === eu.uid));
  } else if (m.tipoArquivo === "cartao" && m.cartao?.tipo === "caixa") {
    bolha.classList.add("cartao-msg", "caixa-msg");
    bolha.appendChild(cartaoCaixa(m.cartao, m));
  } else if (m.tipoArquivo === "cartao" && m.cartao?.tipo === "flash") {
    bolha.classList.add("cartao-msg", "flash-msg");
    bolha.appendChild(cartaoFlash(m.cartao, m));
  } else if (m.tipoArquivo === "cartao" && m.cartao?.tipo === "publicacao") {
    // Publicação enviada do Diário: aparece como no Instagram (quem publicou, a foto e a legenda).
    bolha.classList.add("cartao-msg", "pub-msg");
    bolha.appendChild(cartaoPublicacao(m.cartao));
  } else if (m.tipoArquivo === "cartao" && Array.isArray(m.cartao?.pedido?.itens) && m.cartao.pedido.itens.length) {
    // Pedido de delivery ou lojinha: cartão completo, como nos apps de pedido.
    const c = m.cartao;
    const tipo = ASSUNTOS[c.tipo] ? c.tipo : "delivery";
    const href = /^((servicos|delivery|shopping|imoveis|saude|automotivo|comunidade)\.html|usuarios\.html)\?[\w=&%.-]+$/.test(String(c.link || "")) ? c.link : "#";
    bolha.classList.add("cartao-msg", "pedido", "pedido-pro");
    bolha.style.setProperty("--assunto", ASSUNTOS[tipo].cor);
    bolha.appendChild(cartaoPedido(m, c, tipo, href));
  } else if (m.tipoArquivo === "cartao" && m.cartao) {
    const c = m.cartao;
    const tipo = ASSUNTOS[c.tipo] ? c.tipo : "servicos";
    bolha.classList.add("cartao-msg");
    bolha.style.setProperty("--assunto", ASSUNTOS[tipo].cor);
    const ehPedido = Array.isArray(c.pedido?.itens) && c.pedido.itens.length;
    const ehOrc = !!(c.solicitacao && typeof c.solicitacao === "object");
    const href = /^((servicos|delivery|shopping|imoveis|saude|automotivo|comunidade)\.html|usuarios\.html)\?[\w=&%.-]+$/.test(String(c.link || "")) ? c.link : "#";
    // Pedido e orçamento mostram tudo na própria mensagem; só o rodapé leva ao perfil.
    const link = document.createElement(ehPedido || ehOrc ? "div" : "a");
    link.className = "cm-link";
    if (!(ehPedido || ehOrc)) link.href = href;
    const foto = urlSegura(c.foto);
    if (foto) { const ft = document.createElement("div"); ft.className = "cm-ft"; ft.style.backgroundImage = `url("${foto}")`; link.appendChild(ft); }
    const tx = document.createElement("div");
    tx.className = "cm-tx";
    const tp = document.createElement("span"); tp.className = "cm-tipo"; tp.textContent = ASSUNTOS[tipo].nome;
    const ti = document.createElement("strong"); ti.textContent = c.titulo || "";
    tx.append(tp, ti);
    if (c.sub) { const s = document.createElement("small"); s.textContent = c.sub; tx.appendChild(s); }
    if (c.preco && !ehPedido && !ehOrc) { const p = document.createElement("span"); p.className = "cm-preco"; p.textContent = c.preco; tx.appendChild(p); }

    if (ehOrc) { bolha.classList.add("pedido"); tp.textContent = tipo === "saude" ? "Pedido de agendamento" : "Pedido de orçamento"; tx.appendChild(blocoSolicitacao(c.solicitacao)); }
    const ver = document.createElement(ehPedido || ehOrc ? "a" : "span");
    ver.className = "cm-ver";
    if (ehPedido || ehOrc) ver.href = href;
    ver.textContent = ehPedido ? (tipo === "delivery" ? "Ver cardápio" : "Ver loja") : ehOrc ? (tipo === "saude" ? "Ver perfil de saúde" : "Ver perfil de serviços") : tipo === "publicacao" ? "Ver publicação" : tipo === "comunidade" ? "Ver anúncio" : "Ver detalhes";
    link.append(tx, ver);
    bolha.appendChild(link);
    // Quem recebeu o orçamento/agendamento (o negócio) marca como concluído: a conversa ganha o pedido de avaliação.
    if (ehOrc && m.remetenteId !== eu.uid && (tipo === "servicos" || tipo === "saude" || tipo === "automotivo")) {
      const concl = document.createElement("div"); concl.className = "orc-concluir";
      const pintarConcl = () => {
        concl.replaceChildren();
        if (avaliacaoJaPedida(m, String(c.titulo || "").slice(0, 120))) { const ok = document.createElement("span"); ok.className = "orc-ok"; ok.textContent = "✓ Concluído · avaliação pedida ao cliente"; concl.appendChild(ok); return; }
        const b = document.createElement("button"); b.type = "button"; b.className = "orc-bt";
        b.append(icone("estrela", "i s"), document.createTextNode(tipo === "saude" ? "Atendimento concluído · pedir avaliação" : "Serviço concluído · pedir avaliação"));
        b.addEventListener("click", async (e) => {
          e.stopPropagation();
          if (!(await confirmarHF({ titulo: tipo === "saude" ? "Atendimento concluído?" : "Serviço concluído?", texto: "O cliente recebe na conversa o pedido para avaliar. Avaliações reais ajudam o seu perfil a aparecer e a conquistar novos clientes.", ok: "Concluir e pedir avaliação", icone: "check", cor: "normal" }))) return;
          b.disabled = true;
          await avaliacaoAoConcluir(tipo, String(c.titulo || "").slice(0, 120), m);
          pintarConcl();
        });
        concl.appendChild(b);
      };
      pintarConcl();
      bolha.appendChild(concl);
    }
  }

  const url = m.tipoArquivo === "cartao" ? "" : fonteDe(m), grupo = grupos.cabeca.get(m.id);
  if (grupo) data = paraData(grupo.at(-1).criadoEm) || data;
  if (grupo && m.tipoArquivo === "arquivo") {
    bolha.classList.add("doc-msg", "docs");
    grupo.forEach((x) => { const d = x._envio ? docSaindo(x) : cartaoArquivo(x, minha); d.dataset.mid = x.id; bolha.appendChild(d); });
  } else if (m._envio && m.tipoArquivo === "arquivo") {
    bolha.classList.add("doc-msg"); bolha.appendChild(docSaindo(m));
  } else if (grupo) {
    bolha.classList.add("midia", "album"); if (!m.texto) bolha.classList.add("so-midia");
    bolha.appendChild(criarAlbum(grupo, minha));
    if (!minha) protegerBolha(bolha);
  } else if (url) {
    bolha.classList.add("midia");
    if (!m.texto) bolha.classList.add("so-midia");
    if (m.tipoArquivo === "video") {
      const v = document.createElement("video");
      v.src = url; v.controls = !m._envio; v.playsInline = true; v.preload = "metadata";
      bolha.appendChild(v); if (m._envio) bolha.appendChild(anelEnvio(m));
      if (!minha) protegerBolha(bolha);
    } else if (m.tipoArquivo === "arquivo") {
      bolha.classList.remove("midia", "so-midia"); bolha.classList.add("doc-msg");
      bolha.appendChild(cartaoArquivo(m, minha));
    } else if (m.tipoArquivo === "audio") {
      bolha.appendChild(criarAudioMsg(m, url));
      bolha.classList.remove("so-midia");
      if (!m.texto) bolha.classList.add("so-audio");
    } else if (ehFigurinha(m)) {
      // Figurinha: sem balão, como no WhatsApp; tocar mostra e deixa guardar nas suas
      bolha.classList.add("figurinha-msg"); bolha.classList.remove("midia", "so-midia");
      const img = document.createElement("img");
      img.className = "figurinha"; img.decoding = "async"; img.loading = "lazy";
      img.src = url; img.alt = "Figurinha"; img.dataset.semSuave = "1";
      img.addEventListener("click", (e) => { e.stopPropagation(); abrirFigurinhaRecebida(url, minha); });
      bolha.appendChild(img);
    } else {
      const img = document.createElement("img");
      img.className = "foto";
      img.loading = "lazy"; img.decoding = "async";
      img.src = url;
      img.alt = "Foto enviada";
      img.loading = "lazy";
      img.addEventListener("click", (e) => { e.stopPropagation(); abrirVisualizador(url, !minha); });
      bolha.appendChild(img); if (m._envio) bolha.appendChild(anelEnvio(m));
      if (!minha) protegerBolha(bolha);
    }
  }

  // Localização mandada como texto (versão anterior): vira o cartão com mapa.
  const locTexto = !m.tipoArquivo && /^📍 Minha localização: https:\/\/maps\.google\.com\/\?q=(-?\d{1,3}\.\d+),(-?\d{1,3}\.\d+)$/.exec(m.texto || "");
  if (locTexto) {
    bolha.classList.add("cartao-msg", "local-msg");
    bolha.appendChild(cartaoLocal({ tipo: "local", lat: Number(locTexto[1]), lng: Number(locTexto[2]) }, m.remetenteId === eu.uid));
  } else if (m.texto) {
    const nEmo = !m.tipoArquivo && !m.resposta ? soEmojis(m.texto) : 0;
    if (nEmo) bolha.classList.add("so-emoji", "e" + nEmo);
    const t = document.createElement("div");
    t.className = "texto";
    t.appendChild(textoComLinks(m.texto));
    bolha.appendChild(t);
  }

  const meta = document.createElement("span");
  meta.className = "meta";
  if (m.editadaEm) {
    const ed = document.createElement("button");
    ed.type = "button"; ed.className = "editada"; ed.textContent = "editada";
    ed.title = "Ver o que foi editado"; ed.setAttribute("aria-label", "Mensagem editada: ver a original");
    ed.addEventListener("click", (e) => { e.stopPropagation(); const a = mensagens.find((x) => x.id === m.id) || m; verEdicoesHF({ atual: a.texto || "", editadaEm: a.editadaEm, edicoes: a.edicoes }); });
    meta.appendChild(ed);
  }
  meta.appendChild(document.createTextNode(hora(data)));
  if (m.texto && bolha.querySelector(".texto")) bolha.querySelector(".texto").appendChild(meta);
  else bolha.appendChild(meta);

  ligarMenuBolha(bolha, orig);
  linha.appendChild(bolha);
  const pr = pilulaReacoes(m);
  if (pr) { linha.classList.add("com-reacao"); linha.appendChild(pr); }
  // Toque duplo no balão = ❤️ (de novo tira), como no Instagram.
  bolha.addEventListener("dblclick", (e) => { if (e.target.closest("a, button, audio, video, input")) return; e.preventDefault(); window.getSelection?.()?.removeAllRanges?.(); reagirMensagem(mensagens.find((x) => x.id === m.id) || m, "❤️"); });
  return linha;
}

// Fotos e vídeos seguidos num quadro só: até 4 à vista; no último, "+N". Tocar abre naquela, e dali passa para as outras.
function criarAlbum(grupo, minha) {
  const box = document.createElement("div"), n = Math.min(4, grupo.length); box.className = "album-grade n" + n;
  grupo.slice(0, n).forEach((x, i) => {
    const b = document.createElement("div"), video = x.tipoArquivo === "video", url = fonteDe(x); b.className = "album-item"; b.dataset.mid = x.id; b.tabIndex = 0; b.setAttribute("role", "button");
    b.setAttribute("aria-label", `${video ? "Vídeo" : "Foto"} ${i + 1} de ${grupo.length}`);
    const e = document.createElement(video ? "video" : "img");
    if (video) { e.preload = "metadata"; e.muted = true; e.playsInline = true; } else { e.className = "foto"; e.loading = "lazy"; e.decoding = "async"; e.alt = ""; }
    e.src = url; b.appendChild(e);
    if (video && !x._envio) b.appendChild(icone("play", "i album-play"));
    if (i === n - 1 && grupo.length > n && !x._envio) { const m = document.createElement("span"); m.className = "album-mais"; m.textContent = "+" + (grupo.length - n + 1); b.appendChild(m); }
    if (x._envio) b.appendChild(anelEnvio(x));
    const abrir = (ev) => { ev.stopPropagation(); if (!x._envio) abrirVisualizador(url, !minha, grupo.filter((q) => !q._envio), x.id); };
    b.addEventListener("click", abrir); b.addEventListener("keydown", (ev) => { if (ev.key === "Enter") { ev.preventDefault(); abrir(ev); } });
    box.appendChild(b);
  });
  return box;
}
// Andamento em cima da foto ou do vídeo que está subindo; tocar cancela. Não foi: vira a seta de tentar de novo.
function anelEnvio(m) {
  const b = document.createElement("button"), erro = !!m._envio.erro; b.type = "button"; b.className = "env-anel" + (erro ? " erro" : ""); b.dataset.env = m.id;
  b.style.setProperty("--p", m._envio.p); b.setAttribute("aria-label", erro ? "Não foi enviado. Tentar de novo" : "Cancelar envio"); b.appendChild(icone(erro ? "enviar" : "fechar", "i"));
  b.addEventListener("click", (e) => { e.stopPropagation(); if (m._envio.erro) (m._envio.tentar || m._envio.cancelar)(); else m._envio.cancelar(); });
  return b;
}
function docSaindo(m) {
  const d = document.createElement("div"); d.className = "doc-saindo";
  const tx = document.createElement("div"), b = document.createElement("b"), s = document.createElement("small"); b.textContent = m.nomeArquivo || "Arquivo"; s.textContent = m._envio.erro ? "Não foi enviado" : "Enviando…";
  tx.append(b, s); d.append(icone("nota", "i"), tx, anelEnvio(m)); return d;
}

// "Fulano apagou esta mensagem · 14:32" no lugar da mensagem (+ "Ver mensagem apagada" por 24 h).
function montarApagada(bolha, m, data) {
  bolha.classList.add("apagada");
  const quem = m.apagada.por === eu.uid ? "Você" : (String(ativa?.nome || "Contato").trim().split(/\s+/)[0]);
  const t = document.createElement("div");
  t.className = "texto";
  const tx = document.createElement("span");
  tx.textContent = `${quem} apagou esta mensagem · ${horaCurta(m.apagada.em)}`;
  t.append(icone("lixo"), tx);
  bolha.appendChild(t);
  if (noPrazo(m.apagada.em)) {
    const ver = document.createElement("button");
    ver.type = "button"; ver.className = "ver-apagada";
    ver.append(icone("olho"), document.createTextNode("Ver mensagem apagada"));
    ver.title = `Dá para abrir por mais ${tempoRestante(m.apagada.em)}`;
    ver.addEventListener("click", (e) => { e.stopPropagation(); verApagada(m); });
    bolha.appendChild(ver);
  }
  const meta = document.createElement("span");
  meta.className = "meta";
  meta.textContent = `enviada ${hora(data)}`;
  bolha.appendChild(meta);
}

function ligarMenuBolha(bolha, m) {
  // O elemento é reaproveitado entre atualizações: o menu usa sempre a versão atual da mensagem
  // (ex.: depois de "Enviando", já aparece "Apagar").
  let tocada = "";
  const msgAtual = () => mensagens.find((x) => x.id === (tocada || m.id)) || m;
  ["pointerdown", "contextmenu", "focusin"].forEach((ev) => bolha.addEventListener(ev, (e) => { tocada = e.target.closest?.("[data-mid]")?.dataset.mid || ""; }, true));
  const btnOp = document.createElement("button");
  btnOp.type = "button";
  btnOp.className = "btn-opcoes";
  btnOp.setAttribute("aria-label", "Opções da mensagem");
  btnOp.appendChild(icone("seta-baixo"));
  btnOp.addEventListener("click", (e) => {
    e.stopPropagation();
    const r = btnOp.getBoundingClientRect();
    abrirMenuMensagem(msgAtual(), r.left, r.bottom + 4);
  });
  bolha.appendChild(btnOp);

  bolha.addEventListener("contextmenu", (e) => { e.preventDefault(); abrirMenuMensagem(msgAtual(), e.clientX, e.clientY); });
  bolha.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === "ContextMenu") {
      e.preventDefault();
      const r = bolha.getBoundingClientRect();
      abrirMenuMensagem(msgAtual(), r.left + 10, r.bottom);
    }
  });
  // Toque longo no celular abre o menu.
  let timerToque = null;
  bolha.addEventListener("touchstart", (e) => {
    const t = e.touches[0];
    timerToque = setTimeout(() => {
      if (navigator.vibrate) navigator.vibrate(15);
      abrirMenuMensagem(msgAtual(), t.clientX, t.clientY);
    }, 480);
  }, { passive: true });
  ["touchend", "touchmove", "touchcancel"].forEach((ev) => bolha.addEventListener(ev, () => clearTimeout(timerToque), { passive: true }));
  ligarDeslizarResponder(bolha, msgAtual);
}

// Deslizar o balão para a direita responde a mensagem (como no WhatsApp). O balão acompanha o dedo com
// resistência, o ícone de responder aparece atrás e cresce; passou de LIMITE_RESP vibra uma vez e, ao soltar,
// abre a resposta. Só no toque; o gesto só "pega" se o dedo andar mais para o lado do que para cima/baixo
// (rolar a conversa continua igual). Balão com touch-action: pan-y para o navegador não roubar o gesto.
const LIMITE_RESP = 58;
function ligarDeslizarResponder(bolha, msgAtual) {
  const linha = () => bolha.closest(".linha-msg");
  let x0 = 0, y0 = 0, dx = 0, estado = "", passou = false, ic = null;
  const soltar = (responde) => {
    if (estado === "lado") {
      bolha.style.transition = "transform .22s cubic-bezier(.2,.8,.2,1)";
      bolha.style.transform = "";
      if (ic) { ic.style.transition = "opacity .18s, transform .18s"; ic.style.opacity = "0"; ic.style.transform = "translateY(-50%) scale(.4)"; }
      const i = ic; setTimeout(() => { i?.remove(); bolha.style.transition = ""; }, 240);
      linha()?.classList.remove("deslizando");
      if (responde && passou) { const m = msgAtual(); if (m && !m.apagada) responder(m); }
    }
    estado = ""; ic = null; passou = false; dx = 0;
  };
  bolha.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1 || bolha.classList.contains("apagada") || msgAtual()?.pendente) { estado = "nao"; return; }
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; estado = "?"; dx = 0; passou = false;
  }, { passive: true });
  bolha.addEventListener("touchmove", (e) => {
    if (!estado || estado === "nao" || estado === "vertical") return;
    const t = e.touches[0], mx = t.clientX - x0, my = t.clientY - y0;
    if (estado === "?") {
      if (Math.abs(mx) < 10 && Math.abs(my) < 10) return;
      if (mx > 0 && Math.abs(mx) > Math.abs(my) * 1.4) {
        estado = "lado";
        ic = document.createElement("span");
        ic.className = "desliza-resp"; ic.setAttribute("aria-hidden", "true");
        ic.appendChild(icone("responder"));
        linha()?.classList.add("deslizando");
        linha()?.prepend(ic);
        bolha.style.transition = "";
      } else { estado = "vertical"; return; }
    }
    // resistência: anda igual ao dedo até o limite e depois cada vez menos (máximo ~96 px)
    const d = Math.max(0, mx);
    dx = d <= LIMITE_RESP ? d : LIMITE_RESP + Math.min(38, (d - LIMITE_RESP) * 0.35);
    bolha.style.transform = `translateX(${dx}px)`;
    const f = Math.min(1, dx / LIMITE_RESP);
    if (ic) { ic.style.opacity = String(f); ic.style.transform = `translateY(-50%) scale(${0.4 + f * 0.6})`; ic.classList.toggle("pronto", f >= 1); }
    if (f >= 1 && !passou) { passou = true; if (navigator.vibrate && navigator.userActivation?.hasBeenActive !== false) navigator.vibrate(12); }
    else if (f < 1 && passou) passou = false;
  }, { passive: true });
  bolha.addEventListener("touchend", () => soltar(true), { passive: true });
  bolha.addEventListener("touchcancel", () => soltar(false), { passive: true });
}

async function irParaMensagem(id) {
  if (noApp()) app.rolar(id);
  const achar = () => id && document.querySelector(`.linha-msg[data-id="${CSS.escape(cabecaDe(id))}"]`);
  let linha = achar();
  // Mensagem antiga que ainda não foi carregada (antes dizia que ela "não está mais disponível").
  if (!linha && id && temMaisMsgs && ativa) {
    const conv = ativa.id;
    toast("Procurando a mensagem...");
    try { await carregarAte(id); }
    catch (e) { console.warn(e); if (ativa?.id === conv) toast("Não deu para buscar a mensagem agora. Confira a internet e tente de novo."); return; }
    if (ativa?.id !== conv) return;
    document.querySelectorAll(".toast").forEach((t) => t.remove());
    if (noApp()) app.aviso("");
    linha = achar();
  }
  if (!linha) { toast("Essa mensagem não está mais disponível."); return; }
  linha.scrollIntoView({ behavior: "smooth", block: "center" });
  if (noApp()) app.rolar(id);
  const b = linha.querySelector(".bolha");
  b.classList.remove("destaque");
  void b.offsetWidth;
  b.classList.add("destaque");
}

function atualizarBotaoFim() {
  $("irFim").hidden = pertoDoFim();
  if (pertoDoFim()) { novasAbaixo = 0; $("irFimQtd").textContent = ""; }
}
$("msgs").addEventListener("scroll", atualizarBotaoFim, { passive: true });
// Etiqueta do dia durante a rolagem: mostra o dia das mensagens do topo da tela e some 1,2 s depois.
let timerDiaFlutuante = null, ultimoTopoMsgs = 0;
$("msgs").addEventListener("scroll", () => {
  const caixa = $("msgs"), chip = $("diaFlutuante");
  const topo = caixa.scrollTop;
  const mexeu = Math.abs(topo - ultimoTopoMsgs) > 2;
  ultimoTopoMsgs = topo;
  if (!mexeu) return;
  let dia = null;
  // posição de cada dia medida a partir do topo da conversa (o offsetTop contava também o cabeçalho: o dia trocava
  // ~80 px antes e mostrava "Hoje" em cima das mensagens de ontem)
  const baseY = caixa.getBoundingClientRect().top;
  for (const d of caixa.querySelectorAll(".dia")) { if (d.getBoundingClientRect().top - baseY - 6 <= 0) dia = d; else break; }
  clearTimeout(timerDiaFlutuante);
  if (!dia) { chip.classList.remove("on"); return; }
  chip.textContent = dia.textContent;
  // Com a faixa do atendimento à mostra, a etiqueta do dia fica logo abaixo dela (antes ficava por cima: "Atender Ontem até 18h").
  const fa = $("faixaAtend");
  const abaixoFaixa = fa && !fa.hidden && fa.offsetHeight ? fa.offsetTop + fa.offsetHeight + 6 : 0;
  chip.style.top = Math.max(caixa.offsetTop + 8, abaixoFaixa) + "px";
  chip.classList.add("on");
  timerDiaFlutuante = setTimeout(() => chip.classList.remove("on"), 1200);
}, { passive: true });
$("irFim").addEventListener("click", () => irParaFim(true));

// ======================================================
// Menu da mensagem
// ======================================================
function fecharMenu() { $("menuMsg").hidden = true; }
// O menu (⋮ da conversa, segurar mensagem...) vira "janela aberta" para o voltar.js: o voltar do celular fecha só o
// menu, como no WhatsApp (antes voltava para a lista com o menu ainda aberto por cima). A classe acompanha o hidden.
new MutationObserver(() => $("menuMsg").classList.toggle("aberto", !$("menuMsg").hidden))
  .observe($("menuMsg"), { attributes: true, attributeFilter: ["hidden"] });

function abrirMenuMensagem(m, x, y) {
  const menu = $("menuMsg");
  menu.replaceChildren();
  const fixadaAqui = ativa?.dados?.mensagemFixada?.id === m.id;
  const minha = m.remetenteId === eu.uid;
  if (m.apagada) {
    // Apagada para todos: abrir o conteúdo (24 h) e tirar o aviso só da minha tela.
    const ops = [];
    if (noPrazo(m.apagada.em)) ops.push({ rotulo: "Ver mensagem apagada", icone: "olho", acao: () => verApagada(m) });
    ops.push({ rotulo: "Apagar para mim", icone: "lixo", perigo: true, acao: () => perguntarApagar(m) });
    if (noApp()) return app.menu({ secoes: [["", ops]] });
    return montarMenu(menu, ops, x, y);
  }
  // Reações rápidas em cima do menu (a sua fica marcada; tocar de novo tira).
  if (!m.pendente) {
    const barra = document.createElement("div"); barra.className = "menu-reacoes"; barra.setAttribute("role", "group"); barra.setAttribute("aria-label", "Reagir");
    const minhaR = m.reacoes?.[eu.uid];
    REACOES_MSG.forEach((e, k) => {
      const b = document.createElement("button"); b.type = "button"; b.textContent = e; b.style.setProperty("--k", k);
      if (minhaR === e) b.className = "eu";
      b.setAttribute("aria-label", (minhaR === e ? "Tirar a reação " : "Reagir com ") + e);
      b.addEventListener("click", (ev) => { ev.stopPropagation(); fecharMenu(); reagirMensagem(m, e); });
      barra.appendChild(b);
    });
    menu.appendChild(barra);
  }
  if (m._envio) {
    const ops = [m._envio.erro && m._envio.tentar && { rotulo: "Tentar de novo", icone: "enviar", acao: () => m._envio.tentar() }, { rotulo: m._envio.erro ? "Descartar" : "Cancelar envio", icone: "lixo", perigo: true, acao: () => m._envio.cancelar() }].filter(Boolean);
    return noApp() ? app.menu({ secoes: [["", ops]] }) : montarMenu(menu, ops, x, y);
  }
  const opcoes = [
    { rotulo: "Responder", icone: "responder", acao: () => responder(m) },
    !m.pendente && { rotulo: fixadaAqui ? "Desafixar" : "Fixar no topo", icone: "pin", acao: () => fixarMensagem(fixadaAqui ? null : m) },
  ].filter(Boolean);
  if (m.texto) opcoes.push({ rotulo: "Copiar texto", icone: "copiar", acao: () => copiar(m.texto) });
  if (m.tipoArquivo === "imagem" && urlSegura(m.arquivoUrl)) opcoes.push({ rotulo: "Ver foto", icone: "imagem", acao: () => (noApp() ? app.foto(m.id) : abrirVisualizador(m.arquivoUrl, !minha)) });
  if (m.tipoArquivo === "arquivo" && linkDocOk(m.arquivoUrl)) opcoes.push({ rotulo: "Baixar arquivo", icone: "baixar", acao: () => (document.querySelector(`.hf-doc[data-mid="${CSS.escape(m.id)}"]`) || document.querySelector(`.linha-msg[data-id="${CSS.escape(m.id)}"] .hf-doc`))?._baixar() });
  if (!m.pendente && podeGuardar(m)) opcoes.push({ rotulo: "Guardar nas Notas", icone: "nota", acao: () => guardarNasNotas(m) });
  if (minha && !m.pendente && podeEditar(m) && podeMexer(m.criadoEm)) opcoes.push({ rotulo: "Editar", icone: "lapis", acao: () => editarMensagem(m) });
  if (m.editadaEm && Array.isArray(m.edicoes) && m.edicoes.length) opcoes.push({ rotulo: "Ver original", icone: "relogio", acao: () => verEdicoesHF({ atual: m.texto || "", editadaEm: m.editadaEm, edicoes: m.edicoes }) });
  if (!m.pendente) opcoes.push({ rotulo: "Dados da mensagem", icone: "info", acao: () => abrirDados(m) });
  if (!m.pendente) opcoes.push({ rotulo: "Apagar", icone: "lixo", perigo: true, acao: () => perguntarApagar(m) });
  if (!minha) opcoes.push({ rotulo: "Denunciar", icone: "alerta", perigo: true, acao: () => denunciarMensagem(m) });
  if (noApp()) return app.menu({ reacoes: m.pendente ? [] : REACOES_MSG.map((e) => ({ e, eu: m.reacoes?.[eu.uid] === e ? 1 : 0 })), reagir: (e) => reagirMensagem(m, e), secoes: [["", opcoes]] });
  montarMenu(menu, opcoes, x, y);
}
function montarMenu(menu, opcoes, x, y) {
  opcoes.forEach((op) => {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("role", "menuitem");
    if (op.perigo) b.className = "perigo";
    b.append(icone(op.icone, "i"), document.createTextNode(op.rotulo));
    b.addEventListener("click", () => { fecharMenu(); op.acao(); });
    menu.appendChild(b);
  });
  menu.hidden = false;
  const r = menu.getBoundingClientRect();
  menu.style.left = Math.max(8, Math.min(x, innerWidth - r.width - 8)) + "px";
  menu.style.top = Math.max(8, Math.min(y, innerHeight - r.height - 8)) + "px";
  // Com o teclado do celular aberto, tirar o foco do campo fechava o teclado, a tela mudava de tamanho e o menu sumia.
  if (document.activeElement?.id !== "texto" || !matchMedia("(pointer: coarse)").matches) menu.querySelector("button")?.focus();
}

// Denunciar uma mensagem recebida (a pessoa não é avisada).
// Guardar nas Notas (22/12/2026): texto, foto, áudio ou arquivo desta conversa viram uma nota só minha, com uma cópia própria (continua
// lá se a mensagem for apagada).
const podeGuardar = (m) => !!m.texto || (["imagem", "audio", "arquivo"].includes(m.tipoArquivo) && !ehFigurinha(m) && !!urlSegura(m.arquivoUrl));
async function guardarNasNotas(m) {
  try {
    const url = ["imagem", "audio", "arquivo"].includes(m.tipoArquivo) && !ehFigurinha(m) ? urlSegura(m.arquivoUrl) : "";
    let arquivo = null;
    if (url && m.tipoArquivo === "arquivo" && !linkDocOk(url)) throw new Error("Este arquivo não foi conferido e não pode ser guardado.");
    if (url) {
      toast("Guardando nas Notas…");
      const nome = m.tipoArquivo === "arquivo" ? nomeDoc(m) : m.tipoArquivo === "audio" ? "Áudio da conversa" : "Foto da conversa.jpg";
      let b;
      if (url.startsWith("data:")) b = dataUrlParaBlob(url);
      else { const r = await fetch(url.split("#")[0]).catch(() => null); if (!r?.ok) throw new Error(r ? "Este arquivo não está mais disponível." : "Sem conexão para guardar o arquivo. Tente de novo."); b = await r.blob(); }
      arquivo = new File([b], nome, { type: m.tipoArquivo === "arquivo" ? "" : m.tipoArquivo === "audio" ? (b.type.startsWith("audio/") ? b.type : "audio/webm") : b.type || "image/jpeg" });
    }
    const { guardarEmNota } = await import("./notas-anexos.js?v=2");
    await guardarEmNota(eu.uid, { texto: m.texto ? limparTexto(m.texto) : "", arquivo });
    const it = $("convNotas"); if (it) it.replaceWith(itemNotas());
    toast("Guardado nas Notas. Toque para abrir.", () => abrirMinhasNotas());
  } catch (e) { console.warn(e); toast(e?.message || "Não foi possível guardar agora."); }
}
async function denunciarMensagem(m) {
  if (!ativa) return;
  const { abrirDenuncia } = await import("./denuncias.js?v=33");
  const outro = ativa.outroId;
  // Contexto para a equipe: até 5 mensagens antes e 5 depois (só os ids; o painel lê do servidor).
  const salvas = mensagens.filter((x) => !x.pendente);
  const i = salvas.findIndex((x) => x.id === m.id);
  const contexto = i < 0 ? [] : salvas.slice(Math.max(0, i - 5), i + 6).map((x) => x.id).filter((id) => id !== m.id);
  abrirDenuncia({ fb, eu, tipo: "mensagem", alvoId: m.remetenteId, itemId: m.id, conversaId: ativa.id, trecho: resumoMensagem(m), contexto, nomeAlvo: ativa.nome || "",
    podeBloquear: !bloqueios.meus.has(outro), aoBloquear: () => { if (!bloqueios.meus.has(outro)) return alternarBloqueio(); } });
}

// Etiqueta colorida do assunto no topo do chat
// Mensagem fixada no topo da conversa (endereço, combinado...). Qualquer um dos dois fixa ou tira.
async function fixarMensagem(m) {
  if (!ativa) return;
  try {
    await fb.setDoc(refConversa(ativa.id), { mensagemFixada: m ? { id: m.id, texto: resumoMensagem(m).slice(0, 200), por: eu.uid, em: fb.serverTimestamp() } : null }, { merge: true });
    toast(m ? "Mensagem fixada no topo" : "Mensagem desafixada");
  } catch (e) { console.error(e); toast("Não foi possível fixar agora."); }
}
function pintarFixada() {
  const f = ativa?.dados?.mensagemFixada;
  $("faixaFixada").hidden = !f?.id;
  if (f?.id) $("fixadaTexto").textContent = f.texto || "Mensagem";
}
$("faixaFixada").addEventListener("click", (e) => {
  if (e.target.closest("#fixadaTirar")) { fixarMensagem(null); return; }
  const id = ativa?.dados?.mensagemFixada?.id;
  if (id) irParaMensagem(id);
});

// Atendimento do negócio: horário de cada dia, pausa de almoço, ausência (com data de volta) e
// tempo médio de resposta. Aparece no topo de TODAS as conversas com quem tem negócio (inclusive
// de quem tem vínculo no Social); o tempo de resposta, só nas conversas de negócio.
// atendimento.semana: 7 textos "HH:MM-HH:MM" ou "" (domingo a sábado). Perfis antigos só têm
// atendimento.horario { dias, inicio, fim }: vale o mesmo horário nos dias marcados.
const DIAS_CURTOS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const DIAS_LONGOS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const hm = (t) => { const [h, m] = String(t || "").split(":").map(Number); return (h || 0) * 60 + (m || 0); };
const horaTxt = (t) => { const [h, m] = String(t || "").split(":"); return `${Number(h)}h${m && m !== "00" ? m : ""}`; };
const FAIXA_RE = /^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/;
const faixa = (txt) => (FAIXA_RE.test(String(txt || "")) ? { ini: txt.slice(0, 5), fim: txt.slice(6) } : null);
function semanaDe(a) {
  const h = a?.horario;
  if (Array.isArray(a?.semana) && a.semana.length === 7) {
    const s = a.semana.map(faixa);
    // Um aparelho com o site antigo grava só o resumo: se os dias não batem, o resumo é o mais novo.
    const abertos = s.map((f, i) => (f ? i : null)).filter((x) => x != null).join();
    if (s.some(Boolean) && (!h?.dias?.length || [...h.dias].map(Number).sort().join() === abertos)) return s;
    if (!h?.dias?.length) return null;
  }
  if (!h?.dias?.length || !h.inicio || !h.fim) return null;
  const dias = h.dias.map(Number);
  return Array.from({ length: 7 }, (_, i) => (dias.includes(i) ? { ini: h.inicio, fim: h.fim } : null));
}
// Ausente vale até a data de volta (no dia da volta o aviso sai sozinho).
const ausenteAgora = (a) => !!a?.ausente && !(ms(a.volta) && ms(a.volta) <= Date.now());
const dataVoltaTxt = (t) => {
  const d = new Date(ms(t)), hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const dias = Math.round((new Date(d).setHours(0, 0, 0, 0) - hoje) / 864e5);
  return dias === 1 ? "amanhã" : `${DIAS_CURTOS[d.getDay()]}, ${d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}`;
};
function resumoSemana(sem, almoco) {
  const grupos = [];
  [1, 2, 3, 4, 5, 6, 0].forEach((d) => {
    const f = sem[d], k = f ? `${f.ini}-${f.fim}` : "";
    const ult = grupos[grupos.length - 1];
    if (ult && ult.k === k) ult.dias.push(d); else grupos.push({ k, f, dias: [d] });
  });
  const partes = grupos.filter((g) => g.f).map((g) => `${g.dias.length > 2 ? `${DIAS_CURTOS[g.dias[0]]} a ${DIAS_CURTOS[g.dias[g.dias.length - 1]]}` : g.dias.map((x) => DIAS_CURTOS[x]).join(" e ")} ${horaTxt(g.f.ini)}–${horaTxt(g.f.fim)}`);
  const al = faixa(almoco);
  if (al) partes.push(`almoço ${horaTxt(al.ini)}–${horaTxt(al.fim)}`);
  return partes.join(", ");
}
const viraNoite = (f) => hm(f.fim) < hm(f.ini);
function situacaoHorario(sem, almoco, agora = new Date()) {
  const min = agora.getHours() * 60 + agora.getMinutes();
  const hoje = sem[agora.getDay()], ontem = sem[(agora.getDay() + 6) % 7], al = faixa(almoco);
  // Fecha depois da meia-noite (18:00-02:00): de madrugada ainda vale o horário de ontem.
  if (ontem && viraNoite(ontem) && min < hm(ontem.fim)) return { cls: "aberto", txt: `Atendendo agora · até ${horaTxt(ontem.fim)}` };
  if (hoje && min >= hm(hoje.ini) && (viraNoite(hoje) || min < hm(hoje.fim))) {
    if (al && min >= hm(al.ini) && min < hm(al.fim)) return { cls: "almoco", txt: `Pausa para almoço · volta às ${horaTxt(al.fim)}` };
    return { cls: "aberto", txt: `Atendendo agora · até ${horaTxt(hoje.fim)}` };
  }
  for (let i = 0; i < 8; i++) {
    const d = new Date(agora); d.setDate(agora.getDate() + i);
    const f = sem[d.getDay()];
    if (!f || (i === 0 && min >= hm(f.ini))) continue;
    const quando = i === 0 ? "hoje" : i === 1 ? "amanhã" : DIAS_CURTOS[d.getDay()];
    return { cls: "fechado", txt: `Fora do horário · volta ${quando} às ${horaTxt(f.ini)}` };
  }
  return { cls: "fechado", txt: "Fora do horário" };
}
const tempoTxt = (min) => (min < 1 ? "menos de 1 min" : min < 60 ? `~${Math.round(min)} min` : min < 1440 ? `~${Math.round(min / 60)} h` : "~1 dia");
function pintarAtendimento() {
  const box = $("faixaAtend");
  const a = perfilOutroAtual?.atendimento;
  if (!ativa || !a) { box.hidden = true; return; }
  const deNegocio = assuntoDe(ativa.dados) !== "pessoal";
  box.replaceChildren();
  const add = (cls, txt, forte) => {
    if (box.children.length) { const sp = document.createElement("span"); sp.className = "sep" + (cls === "aus" ? " aus-sep" : ""); sp.textContent = "·"; box.appendChild(sp); }
    const s = document.createElement("span");
    if (cls && cls !== "aus") { const p = document.createElement("i"); p.className = "ponto " + cls; s.appendChild(p); }
    if (cls === "aus") s.className = "aus";
    if (forte) { const b = document.createElement("b"); b.textContent = forte; s.append(b, txt ? " " : ""); }
    s.append(txt); box.appendChild(s); return s;
  };
  // Faixa compacta (pedido do dono, 09/11/2026: não poluir a conversa): só a situação de agora numa pílula;
  // horário da semana, tempo de resposta e recado ficam na gaveta (tocar).
  const ausente = ausenteAgora(a), sem = semanaDe(a);
  const respOutro = respostaDoPerfil(perfilOutroAtual);
  if (ausente) add("ausente", ms(a.volta) ? `volta ${dataVoltaTxt(a.volta)}` : "", ms(a.volta) ? "Ausente ·" : "Ausente no momento");
  else if (sem) { const st = situacaoHorario(sem, a.almoco, relogioDe(ufDe(perfilOutroAtual))); const [agora, ...resto] = st.txt.split(" · "); add(st.cls, resto.length ? "· " + resto.join(" · ") : "", agora); }
  else if (deNegocio && respOutro) add("aberto", `em ${tempoTxt(respOutro.media)}`, "Costuma responder");
  box.hidden = !box.children.length;
  // A faixa é um resumo de uma linha; tocar abre a gaveta com tudo organizado.
  box.setAttribute("role", "button"); box.tabIndex = 0; box.setAttribute("aria-label", "Ver o atendimento: " + box.textContent);
}
function alternarFaixaAtend(e) {
  if (e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return;
  e.preventDefault();
  abrirGavetaAtendimento();
}
$("faixaAtend").addEventListener("click", alternarFaixaAtend);
$("faixaAtend").addEventListener("keydown", alternarFaixaAtend);

// ---------- gavetas do chat (atendimento e prévia do perfil) ----------
// Sobem de baixo, por cima da conversa. O "voltar" do celular fecha (voltar.js: .pv-fundo).
const usar = (n, cls = "i s") => { const sv = document.createElementNS("http://www.w3.org/2000/svg", "svg"); sv.setAttribute("class", cls); const u = document.createElementNS("http://www.w3.org/2000/svg", "use"); u.setAttribute("href", "#i-" + n); sv.appendChild(u); return sv; };
const elm = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
function abrirGaveta(titulo) {
  document.querySelector(".pv-fundo")?._fechar?.();
  const fundo = elm("div", "pv-fundo");
  const g = elm("div", "pv-gaveta"); g.setAttribute("role", "dialog"); g.setAttribute("aria-modal", "true"); g.setAttribute("aria-label", titulo); g.tabIndex = -1;
  const cab = elm("div", "pv-cab"); const x = elm("button", "pv-x"); x.type = "button"; x.setAttribute("aria-label", "Fechar"); x.appendChild(usar("fechar"));
  cab.append(elm("strong", null, titulo), x);
  const corpo = elm("div", "pv-corpo");
  g.append(cab, corpo); fundo.appendChild(g);
  const fechar = () => { if (!fundo.isConnected || fundo._saindo) return; fundo._saindo = true; fundo.dataset.semVoltar = ""; fundo.classList.remove("on"); setTimeout(() => fundo.remove(), 250); };
  fundo._fechar = fechar;
  x.addEventListener("click", fechar);
  fundo.addEventListener("click", (e) => { if (e.target === fundo) fechar(); });
  fundo.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); fechar(); } });
  arrastarParaFechar(g, corpo, fechar);
  document.body.appendChild(fundo);
  requestAnimationFrame(() => { fundo.classList.add("on"); g.focus({ preventScroll: true }); });
  return { corpo, fechar };
}
// A gaveta acompanha o dedo para baixo (pelo topo, ou pelo conteúdo quando ele está no começo) e fecha ao soltar depois
// de 90 px ou num gesto rápido; menos que isso, volta. Só no toque.
function arrastarParaFechar(g, corpo, fechar) {
  let ini = null, dy = 0;
  const voltar = () => { g.style.transition = ""; g.style.transform = ""; };
  const rolou = (el) => { for (let n = el; n && n !== g; n = n.parentElement) if (n.scrollTop > 0) return true; return false; };
  g.addEventListener("touchstart", (e) => {
    ini = null; dy = 0;
    if (e.touches.length !== 1 || innerWidth >= 700) return;
    if (corpo.contains(e.target) && (rolou(e.target) || e.target.closest("input, textarea, select, canvas, video, audio, [data-sem-arrastar]"))) return;
    ini = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now(), vale: false };
  }, { passive: true });
  g.addEventListener("touchmove", (e) => {
    if (!ini) return;
    if (e.touches.length !== 1) { ini = null; voltar(); return; }
    const mx = e.touches[0].clientX - ini.x, my = e.touches[0].clientY - ini.y;
    if (!ini.vale) {
      if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
      if (my <= 0 || Math.abs(mx) > my) { ini = null; return; } // rolando para cima ou para o lado: é da lista
      ini.vale = true; g.style.transition = "none";
    }
    if (e.cancelable) e.preventDefault();
    dy = Math.max(0, my); g.style.transform = `translateY(${dy}px)`;
  }, { passive: false });
  const soltar = (e) => {
    if (!ini?.vale) { ini = null; return; }
    const rapido = dy > 30 && dy / Math.max(1, Date.now() - ini.t) > 0.5;
    ini = null; voltar();
    if (e.type === "touchend" && (dy > 90 || rapido)) fechar();
  };
  g.addEventListener("touchend", soltar); g.addEventListener("touchcancel", soltar);
}
// Dois toques rápidos na mesma opção (a gaveta ainda está saindo) faziam a ação duas vezes.
const umaVez = (fn) => { let foi = false; return () => { if (!foi) { foi = true; fn(); } }; };
// ---------- linhas de opção (Anexar, menu da conversa, escolhas) ----------
// op { rotulo, sub?, icone, cor?, marcado?, perigo?, acao }
function linhaOpcao(op, fechar, classe = "") {
  const b = elm("button", "op-lin" + (op.perigo ? " perigo" : "") + (classe ? " " + classe : "")); b.type = "button";
  if (op.cor) b.style.setProperty("--ax", op.cor);
  const ic = elm("span", "op-ic" + (op.cor ? " cor" : "")); ic.appendChild(usar(op.icone, "i"));
  const tx = elm("span", "op-tx"); tx.appendChild(elm("b", null, op.rotulo)); if (op.sub) tx.appendChild(elm("small", null, op.sub));
  b.append(ic, tx);
  if (op.marcado !== undefined) { b.setAttribute("aria-pressed", String(!!op.marcado)); if (op.marcado) b.appendChild(usar("check", "i op-ok")); }
  b.addEventListener("click", umaVez(() => { fechar(); depoisDoMenu(op.acao); }));
  return b;
}
function abrirOpcoes(titulo, ops, nota = "") {
  if (noApp()) return app.menu({ titulo, nota, secoes: [["", ops]] });
  const { corpo, fechar } = abrirGaveta(titulo);
  const l = elm("div", "op-lista"); l.append(...ops.map((o) => linhaOpcao(o, fechar))); corpo.appendChild(l);
  if (nota) corpo.appendChild(elm("p", "px-aviso", nota));
}
function abrirGavetaAtendimento() {
  const a = perfilOutroAtual?.atendimento;
  if (!ativa || !a) return;
  const { corpo, fechar } = abrirGaveta("Atendimento");
  const ausente = ausenteAgora(a), sem = semanaDe(a);
  const st = ausente ? { cls: "ausente", txt: "Ausente no momento", sub: ms(a.volta) ? `Volta ${dataVoltaTxt(a.volta)}` : "Sem data de volta" }
    : sem ? { ...situacaoHorario(sem, a.almoco, relogioDe(ufDe(perfilOutroAtual))) } : { cls: "fechado", txt: "Sem horário definido" };
  // Sem caixas (26/12/2026, print do dono): a situação de agora, a semana em linhas e o resto embaixo, tudo neutro; a cor fica só na bolinha.
  corpo.classList.add("pv-simples");
  const box = elm("div", "pv-status " + st.cls), tx = elm("div", "tx");
  const partes = st.txt.split(" · "), sub = st.sub || partes.slice(1).join(" · ");
  tx.appendChild(elm("b", null, partes[0])); if (sub) tx.appendChild(elm("small", null, maiusc(sub)));
  box.append(elm("i", "pt"), tx); corpo.appendChild(box);
  if (ausente && a.mensagem) corpo.appendChild(elm("p", "pv-recado", String(a.mensagem).slice(0, 200)));
  const linha = (nome, valor, cls = "") => { const l = elm("div", "pv-dia" + cls); l.append(elm("span", null, nome), elm("span", null, valor)); return l; };
  const dias = elm("div", "pv-dias");
  if (sem) {
    const hoje = relogioDe(ufDe(perfilOutroAtual)).getDay(), al = faixa(a.almoco);
    [1, 2, 3, 4, 5, 6, 0].forEach((d) => { const f = sem[d]; dias.appendChild(linha(DIAS_LONGOS[d], f ? `${horaTxt(f.ini)} às ${horaTxt(f.fim)}` : "Fechado", (f ? "" : " fech") + (d === hoje ? " hoje" : ""))); });
    if (al) dias.appendChild(linha("Pausa para almoço", `${horaTxt(al.ini)} às ${horaTxt(al.fim)}`, " pv-fim"));
  }
  const respPv = respostaDoPerfil(perfilOutroAtual);
  if (respPv) dias.appendChild(linha("Costuma responder em", tempoTxt(respPv.media), " pv-fim"));
  if (dias.children.length) corpo.appendChild(dias);
  const ver = elm("button", "pv-btn"); ver.type = "button"; ver.textContent = "Ver perfil e negócios";
  ver.addEventListener("click", () => { fechar(); setTimeout(abrirPreviaPerfil, 260); });
  corpo.appendChild(ver);
}
const maiusc = (t) => String(t).charAt(0).toUpperCase() + String(t).slice(1);

// Prévia do perfil (tocar e SEGURAR o nome no topo): foto, nome, bio e os negócios da pessoa.
// Tocar num negócio abre o perfil dele aqui mesmo (cardápio, loja, pedir orçamento); o pedido
// volta para esta conversa como cartão, sem sair do chat.
let vitrineMod = null;
function carregarVitrine() {
  if (!document.querySelector("link[data-vitrine]")) { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "vitrine.css?v=48"; l.dataset.vitrine = ""; document.head.appendChild(l); }
  return (vitrineMod ||= import("./vitrine.js?v=175"));
}
function usarCartaoNaConversa(uid, cartao) {
  document.querySelectorAll(".vt-modal").forEach((m) => m.remove());
  document.querySelector(".pv-fundo")?._fechar?.();
  if (!ativa || uid !== ativa.outroId) return;
  cartaoPendente = cartao;
  contextoPendente = TIPOS_NEGOCIO[cartao?.tipo] ? { tipo: cartao.tipo, titulo: String(cartao.titulo || "").slice(0, 120) } : null; // o pedido cai na aba Negócios de quem recebe
  try { sessionStorage.setItem("hf-cartao-pendente", JSON.stringify({ conversaId: ativa.id, cartao, contexto: contextoPendente })); } catch {}
  pintarCartaoPendente();
  setTimeout(() => $("texto")?.focus({ preventScroll: true }), 300);
  toast("Pronto: é só enviar.");
}
async function abrirPreviaPerfil() {
  if (!ativa || ativa.equipe) return;
  const uid = ativa.outroId;
  try { window.getSelection()?.removeAllRanges(); } catch {}
  const { corpo, fechar } = abrirGaveta("Perfil");
  const p = perfilOutroAtual || (await obterPerfil(uid)) || {};
  // Foto ao lado do nome e tudo em linhas, sem etiquetas, caixas nem cores (26/12/2026, print do dono).
  corpo.classList.add("pv-simples");
  const topo = elm("div", "pv-perfil"), quem = elm("div", "tx");
  const av = elm("div", "avatar"); pintarAvatar(av, p.fotoPerfil, p.nome || ativa.nome);
  const h = elm("h3"); h.appendChild(elm("span", null, nomeCurto(p.nome || ativa.nome || "Usuário"))); h.title = p.nome || ativa.nome || "";
  if (p.verificado) { const sv = usar("selo"); sv.setAttribute("aria-label", "Perfil verificado"); h.appendChild(sv); }
  quem.appendChild(h);
  const linhaId = [p.nickname && "@" + String(p.nickname).replace(/^@/, ""), p.cidade && String(p.cidade).split("/")[0].trim()].filter(Boolean).join(" · ");
  if (linhaId) quem.appendChild(elm("div", "pv-id", linhaId));
  const notaGeral = elm("div", "pv-nota-geral"); notaGeral.hidden = true;
  quem.appendChild(notaGeral); topo.append(av, quem);
  if (p.bio) topo.appendChild(elm("p", null, String(p.bio).slice(0, 220)));
  corpo.appendChild(topo);
  const verPerfilBtn = elm("button", "pv-btn"); verPerfilBtn.type = "button"; verPerfilBtn.textContent = "Ver perfil completo";
  verPerfilBtn.addEventListener("click", () => { fechar(); verPerfil(); });
  const sec = elm("div", "pv-sec"); sec.appendChild(elm("h4", null, "Negócios"));
  const lista = elm("div", "pv-negs"); lista.appendChild(elm("div", "pv-vazio", "Carregando..."));
  sec.appendChild(lista);
  corpo.append(sec, verPerfilBtn);
  let negs = [];
  try {
    const snap = await fb.getDocs(fb.query(fb.collection(fb.db, "negocios"), fb.where("donoId", "==", uid)));
    negs = snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((n) => !(ms(n.ocultoAte) > Date.now()));
    // Sem plano: só o perfil principal aparece e sem promoção (planos-base.js).
    if (uid !== eu?.uid) negs = await semPausados(fb, negs);
    if (!nivelPlano(await lerPlano(fb, uid))) negs.forEach((n) => { delete n.promocao; });
  } catch (e) { console.warn(e); }
  if (!negs.length) { sec.remove(); return; }
  // Estrelas de cada negócio e a média de todos (mesmos resumos das vitrines).
  let resumos = {};
  try { resumos = await lerResumos(fb, negs.map((n) => "neg_" + n.id)); } catch {}
  lista.replaceChildren();
  const tot = Object.values(resumos).reduce((t, x) => ({ total: t.total + (x?.total || 0), soma: t.soma + (x?.soma || 0) }), { total: 0, soma: 0 });
  notaGeral.replaceChildren();
  if (tot.total) {
    notaGeral.append(usar("estrela"), elm("b", null, notaTexto(media(tot))), document.createTextNode(` · ${tot.total} ${tot.total === 1 ? "avaliação" : "avaliações"}`));
  } else notaGeral.append(document.createTextNode("Ainda sem avaliações"));
  notaGeral.hidden = false;
  const ORDEM = ["servicos", "delivery", "lojinha", "imoveis", "saude", "automotivo"];
  negs.sort((x, y) => ORDEM.indexOf(x.tipo) - ORDEM.indexOf(y.tipo));
  const IR = { servicos: "Orçamento", delivery: "Pedir", lojinha: "Ver loja", imoveis: "Ver imóveis", saude: "Agendar", automotivo: "Orçamento" };
  negs.forEach((n) => {
    const b = elm("button", "pv-neg"); b.type = "button";
    const ft = elm("span", "ft");
    if (urlSegura(n.foto)) ft.style.backgroundImage = `url("${urlSegura(n.foto)}")`; else ft.textContent = String(n.nome || "?").trim().charAt(0).toUpperCase();
    const tx = elm("span", "tx");
    const tipoNome = (ASSUNTOS[n.tipo] || ASSUNTOS.servicos).nome, rs = resumos["neg_" + n.id];
    const pr = n.promocao?.titulo && ms(n.promocao.ate) > Date.now() ? n.promocao : null;
    // "Freelances · ★ 4,0 (2) · Centro, Florianópolis"
    const l2 = elm("span", "pv-l2"); l2.append(tipoNome, " · ");
    if (rs?.total) { const nota = elm("span", "pv-nota"); nota.append(usar("estrela"), `${notaTexto(media(rs))} (${rs.total})`); l2.append(nota); } else l2.append("Novo");
    const cid = (x) => String(x || "").split("/")[0].trim(), onde = [n.bairro, cid(n.cidade) !== cid(p.cidade) && cid(n.cidade)].filter(Boolean).join(", "); if (onde) /* a cidade só quando não é a que já está em cima */ l2.append(` · ${onde}`);
    tx.append(elm("b", null, n.nome || tipoNome), l2);
    if (pr) tx.appendChild(elm("span", "promo", pr.codigo ? `Cupom ${pr.codigo} · ${pr.titulo}` : pr.titulo));
    b.append(ft, tx, elm("span", "ir", IR[n.tipo] || "Abrir"));
    b.addEventListener("click", async () => {
      b.disabled = true;
      try {
        const v = await carregarVitrine();
        v.abrirDetalhe(n, { fb, eu, dono: p, proprio: false, origem: "mensagens", aoMensagem: usarCartaoNaConversa, aoPerfil: () => { document.querySelectorAll(".vt-modal").forEach((m) => m.remove()); } });
      } catch (e) { console.error(e); toast("Não foi possível abrir agora."); }
      finally { b.disabled = false; }
    });
    lista.appendChild(b);
  });
}
// Segurar o nome no topo abre a prévia; tocar continua abrindo o perfil.
(() => {
  const b = $("btnQuem");
  let t = 0, x0 = 0, y0 = 0, segurou = false;
  const parar = () => clearTimeout(t);
  b.addEventListener("pointerdown", (e) => {
    segurou = false; x0 = e.clientX; y0 = e.clientY; parar();
    t = setTimeout(() => { segurou = true; try { navigator.vibrate?.(12); } catch {} abrirPreviaPerfil(); }, 450);
  });
  b.addEventListener("pointermove", (e) => { if (Math.hypot(e.clientX - x0, e.clientY - y0) > 10) parar(); });
  ["pointerup", "pointercancel", "pointerleave"].forEach((ev) => b.addEventListener(ev, parar));
  b.addEventListener("contextmenu", (e) => e.preventDefault());
  b.addEventListener("click", (e) => { if (segurou) { e.preventDefault(); e.stopImmediatePropagation(); segurou = false; } }, true);
})();

function pintarAssuntoTopo() {
  pintarFixada();
  pintarAtendimento();
  const sub = $("topSub");
  sub.querySelector(".assunto-topo")?.remove();
  if (!ativa) return;
  const k = assuntoDe(ativa.dados);
  if (k === "pessoal") return;
  const tag = document.createElement("span");
  tag.className = "assunto-topo";
  tag.style.setProperty("--assunto", ASSUNTOS[k].cor);
  tag.textContent = ASSUNTOS[k].nome;
  const titulo = tituloAssunto(ativa.dados, k);
  if (titulo) tag.title = titulo;
  sub.prepend(tag);
}

// alvo: a conversa (padrão: a aberta).
function abrirMenuAssunto(alvo = ativa) {
  if (!alvo) return;
  const atual = assuntoDe(alvo.dados);
  abrirOpcoes("Esta conversa é", Object.entries(ASSUNTOS).filter(([k]) => k !== "publicacao" || k === atual).map(([k, a]) => ({
    rotulo: k === "pessoal" ? "Pessoal" : a.nome, icone: k === "pessoal" ? "pessoa" : ICONE_ASSUNTO[k] || "etiqueta", cor: a.cor, marcado: k === atual,
    acao: () => { if (k !== atual) classificarConversa(alvo, k); }
  })), "Só muda para você. A outra pessoa não é avisada.");
}
async function classificarConversa(alvo, k) {
  const id = alvo.id, antes = classConversas[id];
  const refazer = () => { if (ativa?.id === id) { pintarAssuntoTopo(); trocarModo(modoDe(ativa)); } renderizarLista(); };
  const nova = { t: k, de: chaveContexto(alvo.dados), em: Date.now() };
  classConversas = { ...classConversas, [id]: nova }; refazer();
  const mud = { [id]: nova };
  Object.entries(classConversas).sort((a, b) => (b[1]?.em || 0) - (a[1]?.em || 0)).slice(300).forEach(([x]) => { mud[x] = fb.deleteField(); delete classConversas[x]; });
  try {
    await semPrender(fb.setDoc(fb.doc(fb.db, "usuarios", eu.uid), { classConversas: mud }, { merge: true }), 2500);
    toast(`Conversa marcada como ${k === "pessoal" ? "Pessoal" : ASSUNTOS[k].nome}`);
  } catch (e) {
    console.error(e); toast("Não foi possível classificar a conversa.");
    if (antes) classConversas[id] = antes; else delete classConversas[id];
    refazer();
  }
}

// Fechar o menu ⋮ tira o passo dele do histórico (voltar.js faz history.go(-1), que chega um instante depois). Se a ação
// abrisse um painel/janela nesse meio-tempo, o "voltar" atrasado fechava o que acabou de abrir: "Configurações do chat"
// abria e sumia na hora (10/11/2026). Agora a ação espera esse passo sair (no máximo 450 ms).
function depoisDoMenu(fn) {
  if (!history.state?.hfCamadas) { fn(); return; }
  let feito = false;
  const vai = () => { if (feito) return; feito = true; removeEventListener("popstate", aoVoltar); fn(); };
  const aoVoltar = () => setTimeout(vai, 0);
  addEventListener("popstate", aoVoltar);
  setTimeout(vai, 450);
}
// ⋮ da conversa. No celular é uma gaveta (4 atalhos em cima e as opções em cartões); no computador, o menu ao lado do botão.
// Pix é um item só: abre o cartão para cobrar e, ali mesmo, criar ou mudar a chave.
function opcoesConversa() {
  const c = conversas.find((x) => x.id === ativa?.id), k = assuntoDe(ativa?.dados);
  const quieta = !!c && silenciada(c), arq = !!ativa && conversaArquivada({ dados: ativa.dados });
  const bloq = bloqueios.meus.has(ativa?.outroId), restr = restritos.has(ativa?.outroId);
  return {
    atalhos: [
      { rotulo: "Ver perfil", curto: "Perfil", icone: "perfil", acao: verPerfil },
      { rotulo: "Pesquisar na conversa", curto: "Pesquisar", icone: "lupa", acao: abrirBuscaChat },
      c && { rotulo: quieta ? "Reativar avisos" : "Silenciar avisos", curto: quieta ? "Reativar" : "Silenciar", icone: quieta ? "sino" : "sino-off", acao: () => marcarConversa(c, "silenciadaPara", !quieta) },
      c && { rotulo: arq ? "Desarquivar" : "Arquivar conversa", curto: arq ? "Desarquivar" : "Arquivar", icone: "arquivo", acao: () => arquivarConversa(c, !arq) }
    ].filter(Boolean),
    grupos: [
      // Sem poder escrever (bloqueio, solicitação que ainda não aceitei), o que envia não aparece: o servidor recusava e a
      // pessoa só via "Não foi possível enviar agora".
      ["Ferramentas", semEscrever ? [temNegocio && k !== "pessoal" && { rotulo: "Notas do cliente", sub: "Só você vê", icone: "nota", acao: abrirNotas }] : [
        { rotulo: "Pix", sub: "Cobrar ou mudar a sua chave", icone: "pix", acao: abrirCartaoPix },
        { rotulo: "Respostas rápidas", sub: "Textos prontos para enviar", icone: "responder", acao: abrirRespostasRapidas },
        temNegocio !== false && { rotulo: "Pedir avaliação", sub: "Do seu perfil de negócio", icone: "estrela", acao: escolherNegocioParaAvaliacao },
        temNegocio && k !== "pessoal" && { rotulo: "Notas do cliente", sub: "Só você vê", icone: "nota", acao: abrirNotas }
      ]],
      ["Conversa", [
        { rotulo: "Classificar conversa", sub: k === "pessoal" ? "Pessoal" : ASSUNTOS[k].nome, icone: "etiqueta", acao: () => abrirMenuAssunto() },
        { rotulo: "Configurações do chat", sub: "Aparência, privacidade e avisos", icone: "config", acao: () => abrirPainel("painelConfig") },
        innerWidth > 820 && { rotulo: "Fechar conversa", icone: "fechar", acao: () => fecharConversa() }
      ]],
      ["Privacidade e segurança", [
        { rotulo: restr ? "Remover restrição" : "Restringir", icone: "restringir", acao: alternarRestricao },
        { rotulo: bloq ? "Desbloquear" : "Bloquear", icone: "bloquear", perigo: !bloq, acao: alternarBloqueio },
        c && { rotulo: "Apagar conversa", icone: "lixo", perigo: true, acao: () => apagarConversaParaMim(c) }
      ]]
    ].map(([t, l]) => [t, l.filter(Boolean)]).filter(([, l]) => l.length)
  };
}
function abrirMenuConversa() {
  if (!ativa) return;
  const { atalhos, grupos } = opcoesConversa();
  if (noApp()) return app.menu({ titulo: ativa.nome || "Conversa", atalhos, secoes: grupos });
  if (innerWidth <= 820) {
    fecharPainelEmoji(); // o painel de emojis ficava aberto por baixo
    const { corpo, fechar } = abrirGaveta(ativa.nome || "Conversa");
    const at = elm("div", "op-atalhos");
    atalhos.forEach((o) => {
      const b = elm("button", "op-at"); b.type = "button"; b.setAttribute("aria-label", o.rotulo);
      b.append(usar(o.icone, "i"), elm("span", null, o.curto));
      b.addEventListener("click", umaVez(() => { fechar(); depoisDoMenu(o.acao); }));
      at.appendChild(b);
    });
    corpo.appendChild(at);
    grupos.forEach(([t, l]) => { const s = elm("div", "pv-sec"), box = elm("div", "op-lista"); box.append(...l.map((o) => linhaOpcao(o, fechar))); s.append(elm("h4", null, t), box); corpo.appendChild(s); });
    return;
  }
  const menu = $("menuMsg");
  menu.replaceChildren();
  [["", atalhos], ...grupos].forEach(([titulo, itens], gi) => {
    if (gi) { const hr = document.createElement("hr"); hr.setAttribute("role", "separator"); menu.appendChild(hr); }
    if (titulo) { const t = elm("div", "menu-sec", titulo); t.setAttribute("role", "presentation"); menu.appendChild(t); }
    itens.forEach((op) => {
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("role", "menuitem");
      if (op.perigo) b.className = "perigo";
      b.append(icone(op.icone, "i"), document.createTextNode(op.rotulo));
      b.addEventListener("click", () => { fecharMenu(); depoisDoMenu(op.acao); });
      menu.appendChild(b);
    });
  });
  menu.hidden = false;
  const r = $("btnMenuConversa").getBoundingClientRect();
  // Menu maior que a tela: rola por dentro.
  menu.style.maxHeight = Math.max(220, innerHeight - r.bottom - 14) + "px";
  const mr = menu.getBoundingClientRect();
  menu.style.left = Math.max(8, r.right - mr.width) + "px";
  menu.style.top = (r.bottom + 4) + "px";
}

document.addEventListener("click", (e) => { if (!$("menuMsg").contains(e.target)) fecharMenu(); });
let larguraMenu = innerWidth;
window.addEventListener("resize", () => {
  const menu = $("menuMsg");
  if (innerWidth !== larguraMenu) { larguraMenu = innerWidth; fecharMenu(); return; }
  if (menu.hidden) return;
  // Só a altura mudou (teclado subiu ou desceu): o menu fica, dentro da tela.
  const r = menu.getBoundingClientRect();
  menu.style.top = Math.max(8, Math.min(r.top, innerHeight - r.height - 8)) + "px";
});

async function copiar(texto) {
  toast(await copiarTexto(texto) ? "Texto copiado" : "Não foi possível copiar.");
}

function verPerfil() {
  if (!ativa) return; const uid = ativa.outroId, url = `usuarios.html?perfil=${encodeURIComponent(uid)}`, S = casca();
  // Na rede: o Perfil, que já está carregado, sobe por cima e esta conversa fica como está (27/12/2026: voltar passava pela lista e abria a conversa de novo).
  if (S?.abrirPerfil && !embutido) S.abrirPerfil(uid, window).then((ok) => { if (!ok) irPara(url); }, () => irPara(url)); else irPara(url);
}

// ======================================================
// Editar e apagar (para todos / para mim)
// ======================================================
// Texto e legenda de foto, vídeo e áudio se editam; cartões de pedido e de avaliação, não.
const podeEditar = (m) => !m.apagada && ["", "imagem", "video", "audio"].includes(m.tipoArquivo || "");
const ocultaParaMim = (conv, id) => Array.isArray(ocultasMsg[conv]) && ocultasMsg[conv].includes(id);
const refMsg = (id) => fb.doc(fb.db, "conversas", ativa.id, "mensagens", id);
const ultimaDaConversa = (m) => mensagens.filter((x) => !x.pendente).at(-1)?.id === m.id;

async function perguntarApagar(m) {
  const conv = ativa?.id;
  const minha = m.remetenteId === eu.uid && !m.apagada && !m.pendente;
  const modo = await escolherApagar({ podeTodos: minha && podeMexer(m.criadoEm), prazoPassou: minha && !podeMexer(m.criadoEm), jaApagada: !!m.apagada });
  if (ativa?.id !== conv) return;
  if (modo === "todos") apagarParaTodos(m);
  else if (modo === "mim") apagarParaMim(m);
}

// A última mensagem apagada só para mim continuava escrita na lista de conversas: guarda a hora dela (no aparelho) e a lista
// deixa de mostrar o texto até chegar outra.
const chavePrevia = () => "hf-previa-oculta-" + eu?.uid;
function previasOcultas() { try { return JSON.parse(localStorage.getItem(chavePrevia()) || "{}") || {}; } catch { return {}; } }
const previaOculta = (c) => { const t = previasOcultas()[c.id]; return !!t && t === ms(c.dados?.atualizadoEm); };
function esconderPrevia(conv, quando) {
  try { const p = previasOcultas(); delete p[conv]; p[conv] = quando; Object.keys(p).slice(0, -60).forEach((k) => delete p[k]); localStorage.setItem(chavePrevia(), JSON.stringify(p)); } catch {}
}
// Some só da minha tela (fica guardado na minha conta, vale em todos os aparelhos).
async function apagarParaMim(m) {
  if (!ativa) return;
  const conv = ativa.id;
  if (ultimaDaConversa(m)) { esconderPrevia(conv, ms(ativa.dados?.atualizadoEm)); renderizarLista(); }
  ocultasMsg = { ...ocultasMsg, [conv]: [...new Set([...(ocultasMsg[conv] || []), m.id])].slice(-500) };
  mensagens = mensagens.filter((x) => x.id !== m.id);
  renderizarMensagens(false);
  toast("Mensagem apagada para você");
  try { await fb.setDoc(fb.doc(fb.db, "usuarios", eu.uid), { ocultasMsg: { [conv]: fb.arrayUnion(m.id) } }, { merge: true }); }
  catch (e) { console.error(e); toast("Não foi possível guardar. A mensagem pode voltar ao recarregar."); }
}

// Para todos: a mensagem vira o aviso "apagou esta mensagem" e o conteúdo vai, na mesma gravação,
// para apagadas/{id} (os dois abrem por 24 horas). Com as regras antigas no servidor, apaga de vez.
async function apagarParaTodos(m) {
  if (!ativa) return;
  const conv = ativa.id, ultima = ultimaDaConversa(m), fixada = ativa.dados?.mensagemFixada?.id === m.id;
  const conteudo = {};
  for (const k of ["texto", "tipoArquivo", "arquivoUrl", "nomeArquivo", "cartao", "avaliacao", "resposta", "edicoes"]) if (m[k] !== undefined && m[k] !== null) conteudo[k] = m[k];
  try {
    const lote = fb.writeBatch(fb.db);
    lote.set(fb.doc(fb.db, "conversas", conv, "mensagens", m.id), { remetenteId: m.remetenteId, criadoEm: m.criadoEm, apagada: { por: eu.uid, em: fb.serverTimestamp() } });
    lote.set(fb.doc(fb.db, "conversas", conv, "apagadas", m.id), { remetenteId: eu.uid, conteudo, apagadaEm: fb.serverTimestamp() });
    await lote.commit();
    toast("Mensagem apagada para todos");
  } catch (e) {
    if (e?.code !== "permission-denied") { console.error(e); toast("Não foi possível apagar a mensagem."); return; }
    if (!podeMexer(m.criadoEm)) { toast("Passaram 10 minutos do envio: agora só dá para apagar para você."); return; }
    // Regras antigas: apaga de vez, mas o conteúdo vai junto para apagadas/{id} (a moderação ainda abre se houver
    // denúncia); se nem isso for aceito, o jeito mais antigo (some de vez, sem cópia).
    try {
      const lote = fb.writeBatch(fb.db);
      lote.delete(fb.doc(fb.db, "conversas", conv, "mensagens", m.id));
      lote.set(fb.doc(fb.db, "conversas", conv, "apagadas", m.id), { remetenteId: eu.uid, conteudo, apagadaEm: fb.serverTimestamp() });
      await lote.commit(); toast("Mensagem apagada");
    } catch {
      try { await fb.deleteDoc(fb.doc(fb.db, "conversas", conv, "mensagens", m.id)); toast("Mensagem apagada"); }
      catch (e2) { console.error(e2); toast("Não foi possível apagar a mensagem."); return; }
    }
  }
  const extra = {};
  if (ultima) extra.ultimaMensagem = "Mensagem apagada";
  if (fixada) extra.mensagemFixada = null;
  if (Object.keys(extra).length) fb.setDoc(refConversa(conv), extra, { merge: true }).catch(() => {});
}

// Editar: o texto novo e, em "edicoes", o de antes com a hora dele (quem conversa vê "editada").
async function editarMensagem(m) {
  const conv = ativa?.id;
  const novo = await editarTextoHF({ titulo: m.tipoArquivo ? "Editar legenda" : "Editar mensagem", texto: m.texto || "", max: 4000, permiteVazio: !!m.arquivoUrl });
  if (novo == null || ativa?.id !== conv) return;
  const atual = mensagens.find((x) => x.id === m.id) || m;
  if (atual.apagada || novo === (atual.texto || "")) return;
  const edicoes = [...(Array.isArray(atual.edicoes) ? atual.edicoes : []), { texto: atual.texto || "", em: atual.editadaEm || atual.criadoEm }].slice(-20);
  if (edicoes.length >= 20 && (atual.edicoes || []).length >= 19) { toast("Esta mensagem já foi editada muitas vezes."); return; }
  try {
    await fb.updateDoc(refMsg(m.id), { texto: novo, editadaEm: fb.serverTimestamp(), edicoes });
    toast("Mensagem editada");
    if (ativa?.id !== conv) return;
    if (ultimaDaConversa(m)) fb.setDoc(refConversa(conv), { ultimaMensagem: resumoMensagem({ ...atual, texto: novo }).slice(0, 200) }, { merge: true }).catch(() => {});
    if (ativa.dados?.mensagemFixada?.id === m.id) fb.setDoc(refConversa(ativa.id), { mensagemFixada: { id: m.id, texto: resumoMensagem({ ...atual, texto: novo }).slice(0, 200), por: eu.uid, em: fb.serverTimestamp() } }, { merge: true }).catch(() => {});
  } catch (e) {
    console.error(e);
    toast(e?.code !== "permission-denied" ? "Não foi possível editar a mensagem."
      : !podeMexer(atual.criadoEm) ? "Passaram 10 minutos do envio: a mensagem não pode mais ser editada."
      : "Você não pode mais escrever nesta conversa, então a mensagem não foi editada.");
  }
}

// "Ver mensagem apagada": o conteúdo guardado (24 h). Quem recebeu pode denunciar.
async function verApagada(m) {
  if (!ativa) return;
  const conv = ativa.id;
  let d = null;
  try { const s = await fb.getDoc(fb.doc(fb.db, "conversas", conv, "apagadas", m.id)); d = s.exists() ? s.data() : null; } catch (e) { console.warn(e); }
  if (!d) { toast(noPrazo(m.apagada?.em) ? "Não foi possível abrir a mensagem apagada." : "Já passaram 24 horas: esta mensagem foi apagada de vez."); return; }
  const c = d.conteudo || {};
  const caixa = document.createElement("div");
  const url = c.tipoArquivo === "cartao" ? "" : urlSegura(c.arquivoUrl);
  if (url && c.tipoArquivo === "imagem") { const im = document.createElement("img"); im.className = "hf-ma-midia"; im.src = url; im.alt = "Foto apagada"; caixa.appendChild(im); }
  else if (url && c.tipoArquivo === "video") { const v = document.createElement("video"); v.className = "hf-ma-midia"; v.src = url; v.controls = true; v.playsInline = true; caixa.appendChild(v); }
  else if (url && c.tipoArquivo === "arquivo") caixa.appendChild(cartaoArquivo(c, m.remetenteId === eu.uid));
  else if (url && c.tipoArquivo === "audio") caixa.appendChild(criarAudioMsg({ id: "apagada-" + m.id, ...c }, url));
  const tx = resumoMensagem({ ...c, apagada: null });
  if (tx && !(url && !c.texto)) {
    const v = document.createElement("div"); v.className = "hf-ma-versao";
    const b = document.createElement("b"); b.append(Object.assign(document.createElement("span"), { textContent: m.remetenteId === eu.uid ? "Você" : (ativa.nome || "Contato") }), Object.assign(document.createElement("span"), { textContent: `enviada ${hora(paraData(m.criadoEm) || new Date())}` }));
    const t = document.createElement("div"); t.textContent = tx;
    v.append(b, t); caixa.appendChild(v);
  }
  if (Array.isArray(c.edicoes) && c.edicoes.length) {
    const ed = document.createElement("p"); ed.className = "hf-ma-aviso"; ed.textContent = `Antes de apagar, ela tinha sido editada. Original: “${String(c.edicoes[0]?.texto || "").slice(0, 300)}”`;
    caixa.appendChild(ed);
  }
  const prazo = document.createElement("p"); prazo.className = "hf-ma-aviso";
  prazo.textContent = `Só vocês dois veem. Some de vez em ${tempoRestante(d.apagadaEm) || "instantes"}.`;
  caixa.appendChild(prazo);
  const acoes = [];
  if (m.remetenteId !== eu.uid) acoes.push({ rotulo: "Denunciar", classe: "perigo", acao: async () => {
    // Guarda o conteúdo para a equipe (só a moderação apaga depois) e abre a denúncia.
    fb.updateDoc(fb.doc(fb.db, "conversas", conv, "apagadas", m.id), { denunciada: true }).catch(() => {});
    denunciarMensagem({ ...m, ...c, apagada: null });
  } });
  acoes.push({ rotulo: "Fechar", classe: "pri" });
  janelaHF({ titulo: "Mensagem apagada", sub: `${m.apagada.por === eu.uid ? "Você apagou" : (ativa.nome || "Contato") + " apagou"} ${horaCurta(m.apagada.em)}.`, conteudo: caixa, acoes });
}

// Passadas 24 horas, o conteúdo guardado é apagado de vez por quem abrir a conversa primeiro.
const apagadasLimpas = new Set();
function limparApagadasVencidas(conv) {
  for (const m of mensagens) {
    if (!m.apagada || noPrazo(m.apagada.em) || apagadasLimpas.has(conv + "/" + m.id)) continue;
    apagadasLimpas.add(conv + "/" + m.id);
    fb.deleteDoc(fb.doc(fb.db, "conversas", conv, "apagadas", m.id)).catch(() => {});
  }
}

// ======================================================
// Responder
// ======================================================
function responder(m) {
  respondendo = m;
  if (noApp()) app.focar();
  $("respostaQuem").textContent = m.remetenteId === eu.uid ? "Respondendo à sua mensagem" : `Respondendo a ${primeiroNome()}`;
  $("respostaTexto").textContent = resumoMensagem(m);
  $("barraResposta").hidden = false;
  $("texto").focus();
}
function cancelarResposta() {
  respondendo = null;
  $("barraResposta").hidden = true;
}
$("cancelarResposta").addEventListener("click", cancelarResposta);

// ======================================================
// Anexos (foto sem Storage; foto/vídeo/áudio com Storage)
// ======================================================
function removerAnexo() {
  if (anexo?.previa) URL.revokeObjectURL(anexo.previa);
  anexo = null;
  $("barraAnexo").hidden = true;
  $("inputArquivo").value = "";
  atualizarBotaoEnviar();
}
$("cancelarAnexo").addEventListener("click", () => { removerAnexo(); if (recebido) recebido.arquivos = []; });
$("btnAnexar").addEventListener("click", abrirAnexar);
// Câmera: a foto entra no mesmo caminho da galeria (prévia, legenda e envio).
$("inputCamera").addEventListener("change", () => {
  const f = $("inputCamera").files?.[0];
  if (!f) return;
  const dt = new DataTransfer(); dt.items.add(f);
  $("inputArquivo").files = dt.files;
  $("inputArquivo").dispatchEvent(new Event("change"));
  $("inputCamera").value = ""; // depois: a cópia da foto já começou a ser lida
});
// Gaveta "Anexar": Enviar (galeria, câmera, localização, endereço) · Pagar e pedir (Pix, presente, entrega, corrida) ·
// Negócios (em linhas, porque os nomes são compridos) · Help.
async function abrirAnexar() {
  if (!ativa) return;
  fecharPainelEmoji();
  const conv = ativa.id;
  // No app do Android a gaveta é desenhada por ele (e a galeria, a câmera e os arquivos são os do app).
  const doApp = noApp(), secs = [["Enviar", []], ["Pagar e pedir", []], ["Negócios", []], ["", []]];
  let menuApp = null, vezSec = 0;
  const { corpo, fechar } = doApp ? { corpo: { appendChild() {}, isConnected: true }, fechar() {} } : abrirGaveta("Anexar");
  const nome1 = String(ativa.nome || "").split(" ")[0];
  const secao = (titulo, cls) => { const s = elm("div", "pv-sec"), g = elm("div", cls); s.append(elm("h4", null, titulo), g); corpo.appendChild(s); return [s, g]; };
  const op = (grade, icone, rot, cor, fn, dica) => {
    if (doApp) { secs[vezSec][1].push({ rotulo: rot, icone, acao: fn }); return; }
    const b = elm("button", "ax-op"); b.type = "button"; b.style.setProperty("--ax", cor);
    if (dica) { b.title = dica; b.setAttribute("aria-label", `${rot}: ${dica}`); }
    const ic = elm("span", "ax-ic"); ic.appendChild(usar(icone, "i"));
    b.append(ic, elm("b", null, rot));
    b.addEventListener("click", umaVez(() => { fechar(); depoisDoMenu(fn); }));
    grade.appendChild(b);
  };
  const [, enviar] = secao("Enviar", "ax-grade");
  op(enviar, "imagem", "Galeria", "#8b5cf6", doApp ? () => midiaDoApp("galeria") : () => $("inputArquivo").click(), storageFns ? "fotos e vídeos" : "fotos");
  op(enviar, "camera", "Câmera", "#ec4899", doApp ? () => midiaDoApp("camera") : () => $("inputCamera").click(), $("inputCamera").accept.includes("video") ? "foto ou vídeo" : "tirar foto");
  op(enviar, "nota", "Arquivo", "#0b8fd6", doApp ? () => midiaDoApp("arquivo") : escolherDocumento, TIPOS_TEXTO);
  op(enviar, "local", "Localização", "#22c55e", abrirEnviarLocalizacao, "atual ou em tempo real");
  op(enviar, "casa", "Endereço", "#f59e0b", usarMeuEndereco, "o seu, salvo");
  // Entregas e corridas (entregas.html): enviar algo para esta pessoa (ela acompanha e recebe o PIN) ou pedir um carro.
  const outro = ativa.equipe ? "" : ativa.outroId || "";
  const [, pagar] = secao("Pagar e pedir", "ax-grade"); vezSec = 1;
  op(pagar, "pix", "Pix", "#32bcad", abrirCartaoPix, "cobrar ou receber");
  if (outro) op(pagar, "presente", "Presente", "#e5487f", () => irParaTopo(`presentes.html?para=${encodeURIComponent(outro)}`), `para ${nome1 || "a pessoa"}`);
  if (!EM_BREVE.corridas) op(pagar, "pacote", "Entrega", "#f5b301", () => irParaTopo(`entregas.html?modo=entrega${outro ? `&para=${encodeURIComponent(outro)}&conversa=${encodeURIComponent(conv)}` : ""}`), outro ? `enviar para ${nome1 || "a pessoa"}` : "enviar algo");
  if (!EM_BREVE.corridas) op(pagar, "carro", "Corrida", "#00adee", () => irParaTopo("entregas.html?modo=corrida"), "pedir um carro");
  // Negócios: os da pessoa (para pedir sem sair daqui) e os meus (para mandar o cartão). Só aparece se um dos dois tem.
  const [sec, linhas] = secao("Negócios", "op-lista"); sec.hidden = true;
  const linha = (o, antes) => { if (doApp) { if (antes) secs[2][1].unshift(o); else secs[2][1].push(o); menuApp?.acrescentar(); return; } const l = linhaOpcao(o, fechar, "ax-op"); if (antes) linhas.prepend(l); else linhas.appendChild(l); sec.hidden = false; };
  const ajuda = elm("div", "op-lista");
  ajuda.appendChild(linhaOpcao({ rotulo: "Help", sub: "Pedir ajuda numa emergência", icone: "alerta", cor: "#e5484d", acao: () => irParaTopo("alertas.html?sos=novo") }, fechar, "ax-op"));
  corpo.appendChild(ajuda);
  if (doApp) { secs[3][1].push({ rotulo: "Help", sub: "Pedir ajuda numa emergência", icone: "alerta", cor: "#e5484d", acao: () => irParaTopo("alertas.html?sos=novo") }); menuApp = app.menu({ titulo: "Anexar", grade: 2, secoes: secs }); }
  // A pessoa é entregador/motorista no Help Floripa: chamar direto.
  if (outro && !EM_BREVE.corridas) fb.getDoc(fb.doc(fb.db, "entregadores", outro)).then((d) => {
    if (!d.exists() || d.data().status !== "ativo" || !corpo.isConnected) return;
    linha({ rotulo: `Chamar ${nome1 || "entregador"}`, sub: d.data().servicos?.includes("corrida") ? "Para uma entrega ou corrida" : "Para uma entrega", icone: "carro", cor: "#2fbf71", acao: () => irParaTopo(`entregas.html?entregador=${encodeURIComponent(outro)}`) }, true);
  }).catch(() => {});
  // "Fazer pedido" só se a pessoa tem negócio no ar (sem nenhum, abria o perfil sem nada para pedir).
  if (outro) fb.getDocs(fb.query(fb.collection(fb.db, "negocios"), fb.where("donoId", "==", outro))).then((s) => {
    if (s.docs.some((d) => noAr(d.data())) && corpo.isConnected) linha({ rotulo: "Fazer pedido", sub: `Ver os negócios de ${nome1 || "quem conversa com você"}`, icone: "loja", cor: "#ff7a1a", acao: () => { if (ativa?.id === conv) abrirPreviaPerfil(); } }, true);
  }).catch(() => {});
  // Os meus que estão no ar (fora do ar ou pausado, o cartão levava a uma página que não abre).
  let meus = (await negociosDoUsuario().catch(() => [])).filter(noAr);
  try { meus = await semPausados(fb, meus); } catch {}
  if (!corpo.isConnected) return;
  meus.forEach((n) => linha({ rotulo: n.nome || ASSUNTOS[n.tipo]?.nome || "Meu negócio", sub: `Enviar o cartão · ${(ASSUNTOS[n.tipo] || {}).nome || "perfil"}`, icone: "cartao-neg", cor: (ASSUNTOS[n.tipo] || ASSUNTOS.servicos).cor, acao: async () => {
    try { const v = await carregarVitrine(); if (ativa?.id !== conv) return; cartaoPendente = v.cartaoDeNegocio(n); contextoPendente = null; try { sessionStorage.setItem("hf-cartao-pendente", JSON.stringify({ conversaId: ativa.id, cartao: cartaoPendente })); } catch {} pintarCartaoPendente(); $("texto")?.focus({ preventScroll: true }); }
    catch { toast("Não foi possível preparar o cartão."); }
  } }));
}
// ---------- localização e endereço (cartão com mapa, como no WhatsApp) ----------
// cartao { tipo: "local", lat, lng, precisao?, endereco? } ou { tipo: "endereco", endereco, linha2?, lat?, lng? }.
// O mapa é montado com os "azulejos" do OpenStreetMap (sem chave); o nome da rua vem do Nominatim só na hora de enviar.
const coordOk = (la, lo) => Number.isFinite(la) && Number.isFinite(lo) && Math.abs(la) <= 90 && Math.abs(lo) <= 180;
function mapaEstatico(la, lo, z = 16) {
  const box = elm("div", "lc-mapa");
  la = Math.max(-85, Math.min(85, Number(la) || 0)); lo = Math.max(-180, Math.min(180, Number(lo) || 0)); // no polo (ou longe demais) a conta não tem fim e a página travava
  const n = 2 ** z, rad = (la * Math.PI) / 180;
  const px = ((lo + 180) / 360) * n * 256, py = ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n * 256;
  const meio = elm("div", "lc-meio");
  for (let tx = Math.floor((px - 360) / 256); tx <= Math.floor((px + 360) / 256); tx++) {
    for (let ty = Math.floor((py - 160) / 256); ty <= Math.floor((py + 160) / 256); ty++) {
      const img = document.createElement("img"); img.alt = ""; img.loading = "lazy"; img.decoding = "async"; img.draggable = false;
      img.onerror = () => img.remove(); // sem internet para o mapa: fica o fundo desenhado
      img.src = `https://tile.openstreetmap.org/${z}/${((tx % n) + n) % n}/${ty}.png`;
      img.style.left = `${tx * 256 - px}px`; img.style.top = `${ty * 256 - py}px`;
      meio.appendChild(img);
    }
  }
  const pino = elm("span", "lc-pino"); pino.appendChild(usar("local", "i"));
  box.append(meio, pino, elm("span", "lc-cred", "© OpenStreetMap"));
  return box;
}
const linkMapa = (c) => (coordOk(c.lat, c.lng) ? `https://www.google.com/maps/search/?api=1&query=${c.lat},${c.lng}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.endereco || "")}`);
const linkRota = (c) => `https://www.google.com/maps/dir/?api=1&destination=${coordOk(c.lat, c.lng) ? `${c.lat},${c.lng}` : encodeURIComponent(c.endereco || "")}`;
function cartaoLocal(c, minha) {
  const box = elm("div", "lc");
  const local = c.tipo === "local";
  const temCoord = coordOk(Number(c.lat), Number(c.lng));
  const abrir = document.createElement("a"); abrir.className = "lc-abrir"; abrir.href = linkMapa(c); abrir.target = "_blank"; abrir.rel = "noopener";
  if (temCoord) abrir.appendChild(mapaEstatico(Number(c.lat), Number(c.lng)));
  else { const sem = elm("div", "lc-mapa lc-sem"); const pino = elm("span", "lc-pino"); pino.appendChild(usar("casa", "i")); sem.appendChild(pino); abrir.appendChild(sem); }
  const tx = elm("div", "lc-tx");
  const ic = elm("span", "lc-ic"); ic.appendChild(usar(local ? "local" : "casa", "i"));
  const t2 = elm("div");
  t2.append(elm("b", null, local ? (minha ? "Minha localização" : "Localização") : "Endereço"),
    elm("span", null, String(c.endereco || (temCoord ? `${Number(c.lat).toFixed(5)}, ${Number(c.lng).toFixed(5)}` : "")).slice(0, 200)));
  if (c.linha2) t2.appendChild(elm("small", null, String(c.linha2).slice(0, 120)));
  if (!local && temCoord && Number(c.precisao) >= 300) t2.appendChild(elm("small", null, "Ponto aproximado no mapa"));
  else if (local && Number(c.precisao) > 0) t2.appendChild(elm("small", null, `Precisão de ${Math.round(c.precisao)} m`));
  tx.append(ic, t2);
  abrir.appendChild(tx);
  const acoes = elm("div", "lc-acoes");
  const rota = document.createElement("a"); rota.href = linkRota(c); rota.target = "_blank"; rota.rel = "noopener"; rota.append(usar("rota", "i s"), document.createTextNode("Como chegar"));
  // Mapa e caminho abrem aqui mesmo (percurso.js); o endereço do link só vale se a tela não puder abrir.
  abrir.addEventListener("click", (e) => { if (!temCoord) return; e.preventDefault(); abrirCaminho(c, minha, true); });
  rota.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); abrirCaminho(c, minha, false); });
  const copiar = elm("button"); copiar.type = "button"; copiar.append(usar("copiar", "i s"), document.createTextNode("Copiar"));
  copiar.addEventListener("click", (e) => { e.stopPropagation(); const t = [c.endereco, c.linha2].filter(Boolean).join(" · ") || `${c.lat}, ${c.lng}`; copiarTexto(t).then((ok) => toast(ok ? "Copiado" : "Não foi possível copiar.")); });
  acoes.append(rota, copiar);
  box.append(abrir, acoes);
  return box;
}
// Como chegar / ver no mapa, sem sair do chat.
let abrindoCaminho = false;
async function abrirCaminho(c, minha, soVer) {
  if (abrindoCaminho) return; abrindoCaminho = true;
  try {
    let lat = Number(c.lat), lng = Number(c.lng);
    if (!coordOk(lat, lng) || c.lat == null) { // endereço que foi sem o ponto: procura agora
      toast("Procurando o endereço no mapa…");
      const p = await coordDe([c.endereco, c.linha2].filter(Boolean).join(", ").replace(/ · /g, ", ").replace(/,?\s*Ref\.:.*$/, ""));
      if (!p) { abrirOpcoes("Não achamos esse endereço no mapa", [{ rotulo: "Procurar no Google Maps", sub: "Abre fora do Help Floripa", icone: "rota", cor: "#22c55e", acao: () => window.open(linkRota(c), "_blank", "noopener") }]); return; }
      lat = p.lat; lng = p.lng;
    }
    const { abrirPercurso } = await import("./percurso.js?v=3");
    const nome = c.tipo === "local" ? (minha ? "Minha localização" : `Localização de ${nomeCurto(ativa?.nome || "") || "quem enviou"}`) : String(c.endereco || "Endereço");
    abrirPercurso({ destino: { lat, lng, nome: nome.slice(0, 200), sub: String((c.tipo === "local" ? c.endereco : c.linha2) || "").slice(0, 200) }, soVer, toast });
  } catch (e) { console.error(e); toast("Não foi possível abrir o mapa agora."); }
  finally { abrindoCaminho = false; }
}
// Nome da rua a partir das coordenadas (só quem envia consulta; quem recebe já vê pronto).
async function enderecoDe(la, lo) {
  try {
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 6000);
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${la}&lon=${lo}&zoom=18&addressdetails=1&accept-language=pt-BR`, { signal: ctrl.signal });
    clearTimeout(t);
    const a = (await r.json())?.address || {};
    const rua = [a.road || a.pedestrian || a.footway, a.house_number].filter(Boolean).join(", ");
    return [rua, a.suburb || a.neighbourhood || a.quarter, a.city || a.town || a.village].filter(Boolean).join(" · ");
  } catch { return ""; }
}
// Ponto de um endereço. O serviço de mapas não conhece toda rua com número: tenta do mais exato ao mais geral e, nos
// gerais, devolve a precisão (o cartão diz "Ponto aproximado"). tentativas = [[texto, precisão em metros]...].
async function coordDe(tentativas) {
  const fim = Date.now() + 9000;
  for (const [texto, precisao] of typeof tentativas === "string" ? [[tentativas, 0]] : tentativas) {
    if (!texto || Date.now() > fim) continue;
    const ctrl = new AbortController(), t = setTimeout(() => ctrl.abort(), Math.min(5000, fim - Date.now()));
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=br&q=${encodeURIComponent(texto)}`, { signal: ctrl.signal });
      const x = r.ok ? (await r.json())?.[0] : null, lat = Number(Number(x?.lat).toFixed(6)), lng = Number(Number(x?.lon).toFixed(6));
      if (x && coordOk(lat, lng)) return precisao ? { lat, lng, precisao } : { lat, lng };
    } catch { if (navigator.onLine === false) return null; } finally { clearTimeout(t); }
  }
  return null;
}
// ---------- cartão de Pix ----------
// cartao { tipo: "pix", chave, tipoChave, nome, cidade, valor?, descricao? }: quem recebe manda a chave Pix na conversa;
// quem paga copia o código "copia e cola" (BR Code, pix.js) ou lê o QR Code no app do banco. O site não intermedia
// o pagamento. A chave fica guardada na conta (usuarios.pix) para a próxima vez.
const reaisPix = (v) => Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
// Golpe comum: cobrar "em nome do Help Floripa" pelo chat. Os planos se pagam só na tela de Planos.
const fingeHelpFloripa = (c) => /help\s*floripa/i.test(`${c?.nome || ""} ${c?.descricao || ""}`) || String(c?.chave || "").replace(/\D/g, "") === "61935934000100";
// Entregas e corridas: cartão com o andamento (lido do pedido; quem não tem acesso vê só o que veio no cartão).
function irParaTopo(url) { if (!embutido && abrirPorCima(url)) return; try { (window.top || window).location.href = url; } catch { location.href = url; } }
function cartaoEntrega(c, minha) {
  const box = elm("div", "en");
  const corrida = c.servico === "corrida";
  const cab = elm("div", "en-cab");
  const ic = elm("span", "en-ic"); ic.appendChild(usar(corrida ? "carro" : "pacote", "i"));
  const papel = c.papel === "pagador" ? (minha ? "Você usou o presente" : "Usou o seu presente") : c.papel === "entregador" ? (minha ? "Você chamou para levar" : "Chamado para você levar") : minha ? (corrida ? "Você pediu uma corrida" : "Você enviou uma entrega") : (corrida ? "Corrida" : "Entrega para você");
  const t = elm("div"); t.append(elm("small", null, papel), elm("b", null, String(c.titulo || (corrida ? "Corrida" : "Entrega")).slice(0, 80)));
  cab.append(ic, t);
  const rota = elm("div", "en-rota");
  rota.append(elm("i"), elm("span", null, String(c.de || "").slice(0, 80)), elm("i", "b"), elm("span", null, String(c.para || "").slice(0, 80)));
  const st = elm("div", "en-st"); st.textContent = c.papel === "entregador" && Number(c.valor) > 0 ? `Oferta: ${reaisEnt(c.valor)}` : "";
  const barra = elm("div", "en-passos");
  const id = /^[A-Za-z0-9]{10,40}$/.test(String(c.id || "")) ? c.id : "";
  const link = elm("a", "en-btn"); link.href = !id ? "entregas.html" : c.papel === "entregador" && !minha ? "entregador.html" : `entregas.html?id=${id}`;
  link.textContent = c.papel === "entregador" && !minha ? "Abrir o painel do entregador" : "Acompanhar no mapa";
  link.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); irParaTopo(link.getAttribute("href")); });
  box.append(cab, rota, st, barra, link);
  // Corridas e entregas guardadas para a próxima atualização (em-breve.js): cartão antigo só mostra o que diz, sem ler.
  if (EM_BREVE.corridas) { link.remove(); st.textContent = "Corridas e entregas voltam na próxima atualização."; return box; }
  if (id) fb.getDoc(fb.doc(fb.db, "corridas", id)).then((d) => {
    if (!d.exists()) return;
    const x = d.data();
    st.textContent = statusEntrega(x) + (x.entregador?.nome && x.status !== "procurando" ? ` · ${x.entregador.nome.split(" ")[0]}` : "");
    st.dataset.status = entregaExpirada(x) ? "expirada" : x.status;
    if (x.status !== "cancelada" && !entregaExpirada(x)) {
      const n = passoEntrega(x.status);
      barra.replaceChildren(...ETAPAS_ENTREGA[corrida ? "corrida" : "entrega"].map((_, i) => elm("i", i < n || x.status === "concluida" ? "feito" : i === n ? "agora" : "")));
    }
  }).catch(() => {});
  return box;
}
function cartaoPix(c, minha) {
  const box = elm("div", "px");
  if (fingeHelpFloripa(c)) box.appendChild(elm("p", "px-golpe", "Cuidado: o Help Floripa nunca cobra pelo chat. Planos só se pagam em Meus negócios → Planos. Não pague este Pix e denuncie a conversa."));
  const cab = elm("div", "px-cab");
  const ic = elm("span", "px-ic"); ic.appendChild(usar("pix", "i"));
  const t = elm("div"); t.append(elm("small", null, minha ? "Você enviou um Pix para receber" : "Pix para pagamento"), elm("b", null, Number(c.valor) > 0 ? reaisPix(c.valor) : "Valor a combinar"));
  cab.append(ic, t);
  box.appendChild(cab);
  const dados = elm("div", "px-dados");
  const linha = (rot, val) => { if (!val) return; const d = elm("div"); d.append(elm("span", null, rot), elm("strong", null, String(val).slice(0, 120))); dados.appendChild(d); };
  linha("Para", c.nome); linha(c.tipoChave || "Chave", c.chave); linha("Referente a", c.descricao);
  box.appendChild(dados);
  const codigo = codigoPix({ chave: c.chave, nome: c.nome, cidade: c.cidade, valor: Number(c.valor) > 0 ? c.valor : undefined, descricao: c.descricao });
  const acoes = elm("div", "px-acoes");
  const copiarTxt = (txt, aviso) => (e) => { e.stopPropagation(); copiarTexto(txt).then((ok) => toast(ok ? aviso : "Não foi possível copiar. Use o QR Code.")); };
  const b1 = elm("button", "pri"); b1.type = "button"; b1.append(usar("copiar", "i s"), document.createTextNode("Copiar código Pix")); b1.addEventListener("click", copiarTxt(codigo, "Código Pix copiado: cole no app do banco"));
  const b2 = elm("button"); b2.type = "button"; b2.append(usar("copiar", "i s"), document.createTextNode("Copiar chave")); b2.addEventListener("click", copiarTxt(c.chave, "Chave Pix copiada"));
  const b3 = elm("button"); b3.type = "button"; b3.append(usar("pix", "i s"), document.createTextNode("QR Code"));
  const qrBox = elm("div", "px-qr"); qrBox.hidden = true;
  b3.addEventListener("click", async (e) => {
    e.stopPropagation();
    if (!qrBox.childElementCount) { try { const { qrSvg } = await import("./qr.js?v=2"); qrBox.appendChild(await qrSvg(codigo, "QR Code do Pix")); } catch { toast("Não foi possível mostrar o QR Code."); return; } }
    qrBox.hidden = !qrBox.hidden;
  });
  acoes.append(b1, b2, b3);
  box.append(acoes, qrBox, elm("p", "px-aviso", "Confira o nome de quem recebe no app do banco antes de pagar. O Help Floripa não intermedia pagamentos."));
  return box;
}
const dicaChave = (tk) => (tk?.outra ? " (se é o celular, escreva com o DDD entre parênteses)" : "");
// A chave guardada na conta: undefined = ainda não li, null = não tem. "Não tem" só vale quando veio do servidor.
let pixConta, pixCerto = false, endConta, endCerto = false; // endConta: o endereço salvo, lido junto
function guardarPixLido(s) {
  const e = s?.data?.()?.endereco;
  if (e?.rua || e?.bairro) { endConta = e; endCerto = true; } else if (!s?.metadata?.fromCache) { endConta = null; endCerto = true; }
  const p = s?.data?.()?.pix, tem = !!(p && typeof p === "object" && p.chave);
  pixConta = tem ? p : null;
  if (!s?.metadata?.fromCache) pixCerto = true;
}
async function lerPix() {
  const s = await comPrazo(fb.getDoc(fb.doc(fb.db, "usuarios", eu.uid)), 8000);
  guardarPixLido(s);
  return pixConta;
}
// Uma janela só para o Pix. conv: a conversa em que o cartão vai (sem ela = Configurações, só a chave).
//   sem chave → convite "Criar meu cartão de Pix" → formulário → (conversa) valor e enviar | (configurações) a chave
// Antes a janela esperava o servidor responder para desenhar: com internet lenta abria vazia, só com o título.
const abrirCartaoPix = () => { if (ativa) abrirPix(ativa.id); };
const abrirConfigPagamento = () => abrirPix("");
function abrirPix(conv) {
  const { corpo, fechar } = abrirGaveta(conv ? "Cartão de Pix" : "Chave Pix");
  let tela = "";
  const aqui = () => corpo.isConnected;
  const mostrar = (nome, ...els) => { tela = nome; corpo.replaceChildren(...els); corpo.scrollTop = 0; corpo.closest(".pv-gaveta")?.focus({ preventScroll: true }); }; // o foco estava num botão que saiu: sem isto o Esc não fechava
  const botao = (rot, ic, fn, cls = "") => { const b = elm("button", "pv-btn" + cls); b.type = "button"; b.append(usar(ic, "i s"), document.createTextNode(rot)); b.addEventListener("click", fn); return b; };
  const campo = (rot, attrs, dica) => {
    const l = elm("label", "px-campo"); l.appendChild(elm("span", null, rot));
    const i = document.createElement("input"); Object.assign(i, attrs); l.appendChild(i);
    if (dica) l.appendChild(elm("small", null, dica));
    const avi = elm("small", "px-tipo"); l.appendChild(avi);
    return [l, i, avi];
  };
  const convite = (tit, txt, ...btns) => { const d = elm("div", "px-convite"); const ic = elm("span", "px-ic"); ic.appendChild(usar("pix", "i")); d.append(ic, elm("b", null, tit), elm("p", null, txt)); return [d, ...btns]; };
  const linhaChave = () => {
    const d = elm("div", "px-minha"), ic = elm("span", "px-ic"), t = elm("div"); ic.appendChild(usar("pix", "i"));
    t.append(elm("small", null, tipoChavePix(pixConta.chave)?.tipo || "Chave Pix"), elm("b", null, pixConta.chave), elm("span", null, [pixConta.nome, pixConta.cidade].filter(Boolean).join(" · ")));
    const alt = elm("button", "px-alterar", "Alterar"); alt.type = "button"; alt.addEventListener("click", () => telaForm());
    d.append(ic, t, alt);
    return d;
  };

  const telaLendo = () => { const a = elm("div", "px-lendo"); a.setAttribute("role", "status"); a.setAttribute("aria-label", "Carregando a sua chave Pix"); a.append(elm("i"), elm("i"), elm("i")); mostrar("lendo", a); };
  const telaErro = () => mostrar("erro", ...convite("Não deu para ler a sua chave agora", "Confira a internet e tente de novo. Se preferir, escreva a chave.",
    botao("Tentar de novo", "relogio", () => { telaLendo(); carregar(); }, " pri"), botao("Escrever a chave", "lapis", () => telaForm())));
  const telaConvite = () => mostrar("convite", ...convite("Você ainda não tem um cartão de Pix",
    "Cadastre a sua chave uma vez. Depois é só colocar o valor e enviar: a pessoa copia o código ou lê o QR Code no app do banco.",
    botao("Criar meu cartão de Pix", "mais-sinal", () => telaForm(), " pri")));
  function telaForm() {
    const p = pixConta || {}, novo = !p.chave;
    const [lC, iC, aC] = campo("Sua chave Pix", { value: p.chave || "", placeholder: "E-mail, celular, CPF, CNPJ ou aleatória", maxLength: 77, autocapitalize: "off", spellcheck: false, autocomplete: "off" });
    const [lN, iN] = campo("Nome de quem recebe", { value: p.nome || meuPerfil?.nome || eu.displayName || "", placeholder: "Como aparece no banco", maxLength: 60 }, "Igual ao do banco, para a pessoa conferir antes de pagar.");
    const [lD, iD] = campo("Cidade", { value: p.cidade || String(meuPerfil?.cidade || "").split("/")[0] || "", placeholder: "Florianópolis", maxLength: 40 });
    const pintar = () => { const t = iC.value.trim(), tk = tipoChavePix(t); aC.textContent = !t ? "" : tk ? `Tipo da chave: ${tk.tipo}${dicaChave(tk)}` : "Chave inválida: confira e-mail, celular com DDD, CPF, CNPJ ou chave aleatória."; aC.classList.toggle("erro", !!t && !tk); };
    iC.addEventListener("input", pintar); pintar();
    const salvar = botao(conv ? "Salvar e continuar" : "Salvar", "check", async () => {
      const tk = tipoChavePix(iC.value), nome = iN.value.trim().slice(0, 60), cidade = iD.value.trim().slice(0, 40);
      if (!tk) { toast("Confira a chave Pix: e-mail, celular com DDD, CPF, CNPJ ou chave aleatória."); iC.focus(); return; }
      if (nome.length < 3) { toast("Escreva o nome de quem recebe, como aparece no banco."); iN.focus(); return; }
      if (fingeHelpFloripa({ chave: tk.chave, nome })) { toast("Cartão de Pix é para receber em seu nome. Cobranças do Help Floripa não passam pelo chat."); iN.focus(); return; }
      const pix = { chave: tk.chave, nome, cidade };
      salvar.disabled = true;
      try { await semPrender(fb.setDoc(fb.doc(fb.db, "usuarios", eu.uid), { pix }, { merge: true }), 2500); }
      catch (e) { console.error(e); salvar.disabled = false; toast("Não foi possível salvar agora."); return; }
      pixConta = pix; pixCerto = true;
      if (!aqui()) return;
      toast("Chave Pix salva");
      telaPronta();
    }, " pri");
    const btns = [salvar];
    if (!novo) {
      btns.push(botao("Remover a chave salva", "lixo", async () => {
        if (!(await confirmarHF({ titulo: "Remover a chave Pix?", texto: "Ela sai da sua conta. Os cartões que você já enviou continuam nas conversas.", ok: "Remover", icone: "lixo" }))) return;
        try { await semPrender(fb.setDoc(fb.doc(fb.db, "usuarios", eu.uid), { pix: fb.deleteField() }, { merge: true }), 2500); }
        catch { toast("Não foi possível remover agora."); return; }
        pixConta = null; pixCerto = true; toast("Chave removida"); if (aqui()) telaConvite();
      }, " perigo"));
    }
    mostrar("form", lC, lN, lD, ...btns, elm("p", "px-aviso", "Fica guardada na sua conta e só aparece para quem recebe o cartão. O dinheiro vai direto para você: o Help Floripa não intermedia pagamentos."));
    if (novo) iC.focus({ preventScroll: true });
  }
  function telaEnviar() {
    const [lV, iV, aV] = campo("Valor", { inputMode: "decimal", placeholder: "0,00", maxLength: 12, autocomplete: "off" });
    lV.classList.add("px-valor");
    const [lR, iR] = campo("Referente a (opcional)", { placeholder: "Ex.: conserto do chuveiro", maxLength: 60, autocomplete: "off" });
    const errado = () => !!iV.value.trim() && !(valorBR(iV.value) > 0 && valorBR(iV.value) < 1e6);
    const pintar = () => { const v = valorBR(iV.value); aV.classList.toggle("erro", errado()); aV.textContent = !iV.value.trim() ? "Em branco, quem paga digita o valor no banco." : errado() ? "Escreva só o valor, por exemplo 50,00." : `A pessoa vai ver ${reaisPix(Math.round(v * 100) / 100)}`; };
    iV.addEventListener("input", pintar); pintar();
    const enviar = botao("Enviar cartão de Pix", "enviar", async () => {
      const tk = tipoChavePix(pixConta?.chave);
      if (!tk) { telaForm(); return; }
      if (errado()) { toast("Confira o valor: escreva só os números, por exemplo 50,00."); iV.focus(); return; }
      const v = valorBR(iV.value);
      const c = { tipo: "pix", chave: tk.chave, tipoChave: tk.tipo, nome: String(pixConta.nome || "").slice(0, 60), cidade: String(pixConta.cidade || "").slice(0, 40), valor: v > 0 ? Math.round(v * 100) / 100 : null, descricao: iR.value.trim().slice(0, 60) };
      if (fingeHelpFloripa(c)) { toast("Cartão de Pix é para receber em seu nome. Cobranças do Help Floripa não passam pelo chat."); return; }
      enviar.disabled = true;
      try { await semPrender(publicarMensagem(conv, { remetenteId: eu.uid, texto: "", criadoEm: fb.serverTimestamp(), tipoArquivo: "cartao", cartao: c }), 2500); fechar(); }
      catch (e) { console.error(e); enviar.disabled = false; toast(e?.code === "limite-diario" ? e.message : "Não foi possível enviar agora."); }
    }, " pri");
    mostrar("enviar", linhaChave(), lV, lR, enviar);
  }
  // Tem chave que ainda vale: cobrar (ou, nas Configurações, ver a chave). Chave antiga que hoje não passa na conferência: arrumar.
  function telaPronta() {
    if (!pixConta) return telaConvite();
    if (!tipoChavePix(pixConta.chave) || String(pixConta.nome || "").trim().length < 3) return telaForm();
    if (conv) return telaEnviar();
    mostrar("chave", linhaChave(), elm("p", "px-aviso", "Para cobrar: na conversa, toque no clipe → Pix, coloque o valor e envie."));
  }
  async function carregar() {
    const antes = JSON.stringify(pixConta || null);
    try { await lerPix(); } catch (e) { console.warn("Pix não lido:", e?.code || e); if (aqui() && tela === "lendo") telaErro(); return; }
    if (!aqui()) return;
    if (tela === "lendo") { if (pixConta || pixCerto) telaPronta(); else telaErro(); } // sem internet: não dá para dizer que não tem
    else if (JSON.stringify(pixConta || null) !== antes) { // mudou em outro aparelho
      if (tela === "enviar" && pixConta) corpo.querySelector(".px-minha")?.replaceWith(linhaChave());
      else if (tela !== "form") telaPronta();
    }
  }
  if (pixConta || pixCerto) telaPronta(); else telaLendo();
  carregar();
}
// Gaveta de confirmação: mostra o cartão como vai chegar e envia com um toque.
function confirmarEnvioLocal(titulo, cartao, rotuloBotao) {
  const conv = ativa?.id; // a conversa em que a pessoa pediu para enviar
  const { corpo, fechar } = abrirGaveta(titulo);
  const prev = elm("div", "lc-previa"); prev.appendChild(cartaoLocal(cartao, true));
  corpo.append(prev, botaoEnviarLocal(conv, cartao, rotuloBotao, fechar));
  return { corpo, prev };
}
function botaoEnviarLocal(conv, cartao, rotulo, fechar) {
  const enviar = elm("button", "pv-btn pri"); enviar.type = "button"; enviar.append(usar("enviar", "i s"), document.createTextNode(rotulo));
  enviar.addEventListener("click", async () => {
    if (!conv || ativa?.id !== conv) { fechar(); return; }
    enviar.disabled = true;
    try {
      await semPrender(publicarMensagem(conv, { remetenteId: eu.uid, texto: "", criadoEm: fb.serverTimestamp(), tipoArquivo: "cartao", cartao: { ...cartao } }), 2500);
      fechar();
    } catch (e) { console.error(e); enviar.disabled = false; toast(e?.code === "limite-diario" ? e.message : "Não foi possível enviar agora."); }
  });
  return enviar;
}
// ---------- Enviar localização (como no WhatsApp): mapa, tempo real, localização atual, lugares e busca ----------
let mapaVivoMod = null;
const carregarMapaVivo = () => (mapaVivoMod ||= import("./mapa-vivo.js?v=5").catch((e) => { mapaVivoMod = null; throw e; }));
async function abrirEnviarLocalizacao() {
  if (!ativa) return;
  const conv = ativa.id, nomeConv = String(ativa.nome || "A pessoa").split(" ")[0];
  document.querySelector(".lv-tela")?.remove();
  const tela = elm("div", "lv-tela"); tela.setAttribute("role", "dialog"); tela.setAttribute("aria-modal", "true"); tela.setAttribute("aria-label", "Enviar localização");
  const topo = elm("div", "lv-topo");
  const voltar = elm("button", "lv-bt"); voltar.type = "button"; voltar.dataset.fechar = ""; voltar.setAttribute("aria-label", "Voltar"); voltar.appendChild(usar("voltar", "i"));
  const titulo = elm("strong", null, "Enviar localização");
  const busca = elm("input", "lv-busca"); busca.type = "search"; busca.placeholder = "Buscar um lugar"; busca.hidden = true; busca.setAttribute("aria-label", "Buscar um lugar");
  const bBusca = elm("button", "lv-bt"); bBusca.type = "button"; bBusca.setAttribute("aria-label", "Buscar"); bBusca.appendChild(usar("lupa", "i"));
  const bRec = elm("button", "lv-bt"); bRec.type = "button"; bRec.setAttribute("aria-label", "Atualizar a localização"); bRec.appendChild(usar("relogio", "i"));
  topo.append(voltar, titulo, busca, bBusca, bRec);
  const mapaEl = elm("div", "lv-mapa");
  const centrar = elm("button", "lv-centro"); centrar.type = "button"; centrar.setAttribute("aria-label", "Minha localização"); centrar.appendChild(usar("bussola", "i"));
  const mapaBox = elm("div", "lv-mapa-box"); mapaBox.append(mapaEl, centrar);
  const lista = elm("div", "lv-lista");
  tela.append(topo, mapaBox, lista);
  document.body.appendChild(tela);
  const fechar = () => { tela.remove(); try { mapa?.destruir(); } catch {} if (vigia != null) navigator.geolocation?.clearWatch(vigia); };
  voltar.addEventListener("click", fechar);
  tela.addEventListener("keydown", (e) => { if (e.key === "Escape") fechar(); });
  let mapa = null, minha = null, vigia = null;
  // Linhas da lista
  const linha = (cls, icone, tituloT, sub, fn) => {
    const b = elm("button", "lv-op " + cls); b.type = "button";
    const i = elm("span", "lv-ic"); i.appendChild(usar(icone, "i"));
    const t = elm("span"); t.append(elm("b", null, tituloT)); if (sub) t.appendChild(elm("small", null, sub));
    b.append(i, t); b.addEventListener("click", fn); return b;
  };
  const vivo = linha("vivo", "local", "Localização em tempo real", temLocalNativo() ? "Continua com a tela apagada" : "Atualiza enquanto o Help Floripa estiver aberto", () => escolherDuracao());
  const atualTx = elm("small", null, "Procurando...");
  const atual = linha("atual", "local", "Localização atual", "", () => enviarPonto(minha, true));
  atual.querySelector("span:last-child").appendChild(atualTx);
  atual.disabled = true;
  const titLocais = elm("p", "lv-sec", "Locais próximos");
  const lugares = elm("div");
  lista.append(vivo, titLocais, atual, lugares);
  const enviarPonto = async (p, meu) => {
    if (!p) return;
    const cartao = meu ? { tipo: "local", lat: Number(p.lat.toFixed(6)), lng: Number(p.lng.toFixed(6)), precisao: Math.round(p.precisao || 0) } : { tipo: "endereco", endereco: String(p.nome || "").slice(0, 200), linha2: String(p.sub || "").slice(0, 120), lat: p.lat, lng: p.lng };
    fechar();
    const { prev } = confirmarEnvioLocal(meu ? "Enviar localização" : "Enviar local", cartao, meu ? "Enviar localização atual" : "Enviar este local");
    if (meu) { const end = await enderecoDe(cartao.lat, cartao.lng); if (end && prev.isConnected) { cartao.endereco = end.slice(0, 200); prev.replaceChildren(cartaoLocal(cartao, true)); } }
  };
  const escolherDuracao = () => {
    const { corpo, fechar: f2 } = abrirGaveta("Localização em tempo real");
    corpo.appendChild(elm("p", "lv-nota", `${nomeConv} vê onde você está, ao vivo, pelo tempo que escolher. ${temLocalNativo() ? "Continua com a tela apagada e aparece nas notificações." : "Funciona enquanto alguma página do Help Floripa estiver aberta no seu aparelho."} Você pode parar quando quiser.`));
    const ops = elm("div", "lv-duracoes");
    let min = 60;
    DURACOES_VIVO.forEach(([m, nome]) => { const b = elm("button", "lv-dur", nome); b.type = "button"; b.setAttribute("aria-pressed", String(m === min)); b.dataset.min = String(m); b.addEventListener("click", () => { min = m; ops.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); }); ops.appendChild(b); });
    const ok = elm("button", "pv-btn pri"); ok.type = "button"; ok.id = "lvComecar"; ok.append(usar("enviar", "i s"), document.createTextNode("Compartilhar"));
    ok.addEventListener("click", async () => {
      ok.disabled = true;
      try {
        if (navigator.onLine === false) throw new Error("Você está sem internet.");
        await criarSeNova(conv);
        const id = await compartilharAoVivo(fb, eu.uid, conv, min, minha ? { latitude: minha.lat, longitude: minha.lng, accuracy: minha.precisao } : null);
        // O cartão não foi: para de compartilhar (antes a posição continuava saindo sem ninguém ver nem como parar).
        const ida = publicarMensagem(conv, { remetenteId: eu.uid, texto: "", criadoEm: fb.serverTimestamp(), tipoArquivo: "cartao", cartao: { tipo: "local_vivo", id, minutos: min } })
          .catch((e) => { pararCompartilhar(fb, eu.uid, id).catch(() => {}); throw e?.code === "limite-diario" ? e : new Error("Não foi possível compartilhar agora."); });
        await semPrender(ida, 6000);
        f2(); fechar(); toast("Compartilhando a sua localização ao vivo");
      } catch (e) {
        ok.disabled = false;
        toast(e?.message === "gps" ? "Não deu para pegar a localização. Confira a permissão do navegador." : /permissions/i.test(e?.message || "") ? "A localização em tempo real ainda está sendo liberada." : e?.message && e.message !== "conversa" ? e.message : "Não foi possível compartilhar agora.");
      }
    });
    corpo.append(ops, ok);
  };
  // Mapa + GPS
  try { const mv = await carregarMapaVivo(); mapa = await mv.criarMapa(mapaEl, { zoom: 16 }); } catch { mapaEl.classList.add("lv-sem"); }
  if (!tela.isConnected) { try { mapa?.destruir(); } catch {} return; } // fechou enquanto o mapa vinha: não liga o GPS
  const mostrarMinha = (c) => {
    minha = { lat: c.latitude, lng: c.longitude, precisao: c.accuracy };
    atual.disabled = false;
    atualTx.textContent = c.accuracy > 0 ? `Precisão de ${Math.round(c.accuracy)} metros` : "Pelo GPS do aparelho";
    if (mapa) { if (!mapa.posicao("eu")) { mapa.marcar("eu", "eu", minha); mapa.irPara(minha, 17); } else mapa.mover("eu", minha, { ms: 600 }); }
  };
  const lerGps = () => {
    if (!navigator.geolocation) { atualTx.textContent = "Este aparelho não informa a localização."; return; }
    if (vigia != null) navigator.geolocation.clearWatch(vigia);
    vigia = navigator.geolocation.watchPosition((p) => mostrarMinha(p.coords), () => { atualTx.textContent = "Permita a localização no navegador."; }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 });
  };
  lerGps();
  bRec.addEventListener("click", () => { atualTx.textContent = "Procurando..."; lerGps(); });
  centrar.addEventListener("click", () => { if (minha) mapa?.irPara(minha, 17); else lerGps(); });
  // Busca de lugares
  let tm = 0, vezBusca = 0;
  bBusca.addEventListener("click", () => { busca.hidden = !busca.hidden; titulo.hidden = !busca.hidden ? true : false; if (!busca.hidden) busca.focus(); });
  busca.addEventListener("input", () => {
    clearTimeout(tm);
    const q = busca.value.trim(), vez = ++vezBusca;
    if (q.length < 3) { lugares.replaceChildren(); titLocais.textContent = "Locais próximos"; return; }
    tm = setTimeout(async () => {
      let r;
      try { const mv = await carregarMapaVivo(); r = await mv.buscarEndereco(q, minha || mapa?.centro()); } catch { r = null; }
      if (vez !== vezBusca) return; // resposta atrasada de uma busca anterior
      if (!r) { lugares.replaceChildren(); titLocais.textContent = "Não deu para buscar agora"; return; }
      titLocais.textContent = r.length ? "Resultados" : "Nada encontrado";
      lugares.replaceChildren(...r.slice(0, 8).map((p) => { const b = linha("lugar", "local", p.nome, p.sub, () => enviarPonto(p, false)); b.dataset.lugar = ""; return b; }));
    }, 450);
  });
}
// Cartão da localização em tempo real: mapa que se atualiza, "Ao vivo · termina em", Ver ao vivo e Parar (só quem enviou).
const vivosOuvindo = new Map();
// Só aparece como ativo depois que o SERVIDOR confirma: a cópia do aparelho podia mostrar "Ao vivo" de algo já encerrado.
function cartaoLocalVivo(c, minha, enviadoEm = 0) {
  const box = elm("div", "lc lv-cartao");
  const id = /^[A-Za-z0-9]{10,40}$/.test(String(c.id || "")) ? c.id : "";
  const mapaBox = elm("div", "lv-c-mapa");
  const tx = elm("div", "lc-tx");
  const ic = elm("span", "lc-ic lv-pulso"); ic.appendChild(usar("local", "i"));
  const t2 = elm("div"); const tit = elm("b", null, "Localização em tempo real"); const sub = elm("span", null, "Conferindo…"); t2.append(tit, sub);
  tx.append(ic, t2);
  const acoes = elm("div", "lc-acoes");
  const ver = elm("button"); ver.type = "button"; ver.append(usar("local", "i s"), document.createTextNode("Ver ao vivo"));
  acoes.appendChild(ver);
  const rotVer = (t) => { if (ver.lastChild.data !== t) ver.lastChild.data = t; };
  let parar = null;
  if (minha) { parar = elm("button", "lv-parar"); parar.type = "button"; parar.append(usar("fechar", "i s"), document.createTextNode("Parar")); acoes.appendChild(parar); }
  box.append(mapaBox, tx, acoes);
  // O prazo dela já passou (hora do envio + minutos): nem espera a resposta para dizer que acabou.
  const prazo = enviadoEm > 0 && Number(c.minutos) > 0 ? enviadoEm + Math.min(480, Number(c.minutos)) * 60000 : 0;
  let ultimo = null, certo = false, mapaDe = "";
  const estado = (cls) => { ["acabou", "sem-sinal"].forEach((k) => box.classList.toggle(k, k === cls)); };
  const horaDe = (t) => new Date(t).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const encerradaTit = (d) => (minha ? (d?.parado ? "Você parou de compartilhar" : "O tempo do compartilhamento acabou") : "Localização em tempo real encerrada");
  // Enquanto o servidor não responde: diz até que horas vale, que é certo, e os botões já funcionam (24/12/2026, relato do dono: ficava
  // em "Conferindo…" a cada oscilação da internet). No aparelho de quem manda, ele mesmo sabe se ainda está mandando.
  const espera = () => {
    const mando = minha && ativosDoAparelho(eu.uid).some((x) => x.id === id), fim = ms(ultimo?.ate) || prazo;
    estado(""); box.classList.toggle("neutro", !mando);
    tit.textContent = mando ? "Você está compartilhando a localização" : "Localização em tempo real";
    sub.textContent = fim ? (mando ? "Ao vivo · " : "") + `até ${horaDe(fim)}`.replace(/^a/, mando ? "a" : "A") : "Toque para ver no mapa";
    if (parar) parar.hidden = !mando;
  };
  const pintar = (d, seguro = true) => {
    ultimo = d; certo = seguro; box.classList.remove("neutro");
    if (!d) { tit.textContent = "Localização em tempo real encerrada"; sub.textContent = "O lugar não está mais disponível"; estado("acabou"); acoes.hidden = true; return; }
    const ponto = d.lat + "," + d.lng;
    if (ponto !== mapaDe) { mapaDe = ponto; mapaBox.replaceChildren(mapaEstatico(d.lat, d.lng, 16)); }
    if (vivoEncerrado(d)) { estado("acabou"); tit.textContent = encerradaTit(d); sub.textContent = vivoRestante(d); rotVer("Ver o último lugar"); if (parar) parar.hidden = true; return; }
    if (!seguro) { espera(); return; }
    const sem = vivoSemSinal(d);
    estado(sem >= 15 ? "acabou" : sem ? "sem-sinal" : "");
    tit.textContent = sem ? (minha ? "Sua localização parou de atualizar" : "Última localização recebida") : minha ? "Você está compartilhando a localização" : "Localização em tempo real";
    sub.textContent = vivoRestante(d);
    rotVer(sem ? "Ver o último lugar" : "Ver ao vivo");
    if (parar) parar.hidden = false;
  };
  if (!id) pintar(null);
  else {
    if (prazo && prazo + 60000 < Date.now()) { estado("acabou"); tit.textContent = encerradaTit(null); sub.textContent = vivoRestante({ ate: prazo }); rotVer("Ver o último lugar"); if (parar) parar.hidden = true; }
    else espera();
    if (!vivosOuvindo.has(id)) {
      const v = { ouvintes: new Set(), ultimo: undefined, certo: false, parar: null };
      vivosOuvindo.set(id, v);
      v.parar = ouvirLocalVivo(fb, id, (d, info) => {
        // Depois da 1ª resposta do servidor continua valendo: a conexão que oscila não volta o cartão para trás.
        v.ultimo = d; v.certo = v.certo || info.certo; v.ouvintes.forEach((f) => { if (f(d, v.certo) === false) v.ouvintes.delete(f); });
        // Cartão que saiu da tela não precisa de escuta; encerrado não muda mais.
        if (!v.ouvintes.size && vivosOuvindo.get(id) === v) vivosOuvindo.delete(id);
        if (!v.ouvintes.size || (v.certo && vivoEncerrado(d))) setTimeout(() => { v.parar?.(); v.parar = null; });
      });
    }
    const v = vivosOuvindo.get(id);
    let jaEsteve = false;
    v.ouvintes.add((d, seguro) => { if (box.isConnected) jaEsteve = true; else if (jaEsteve) return false; pintar(d, seguro); return true; });
    if (v.ultimo !== undefined) pintar(v.ultimo, v.certo);
    // Atualiza o "termina em" a cada 30 s.
    const relogio = setInterval(() => { if (!box.isConnected) { clearInterval(relogio); return; } if (ultimo) pintar(ultimo, certo); }, 30000);
  }
  ver.addEventListener("click", (e) => { e.stopPropagation(); if (id) abrirVivoNoMapa(id, minha); });
  parar?.addEventListener("click", async (e) => { e.stopPropagation(); try { await semPrender(pararCompartilhar(fb, eu.uid, id), 2500); toast("Você parou de compartilhar"); } catch { toast("Não foi possível parar agora."); } });
  return box;
}
async function abrirVivoNoMapa(id, minha) {
  document.querySelector(".lv-tela")?.remove();
  const quem = ativa?.nome || "Localização";
  const tela = elm("div", "lv-tela lv-ao-vivo"); tela.setAttribute("role", "dialog"); tela.setAttribute("aria-modal", "true"); tela.setAttribute("aria-label", "Localização em tempo real");
  const topo = elm("div", "lv-topo");
  const voltar = elm("button", "lv-bt"); voltar.type = "button"; voltar.dataset.fechar = ""; voltar.setAttribute("aria-label", "Voltar"); voltar.appendChild(usar("voltar", "i"));
  const tit = elm("div", "lv-vivo-tit"); const nome = elm("strong", null, minha ? "Você" : quem); const sub = elm("small", null, ""); tit.append(nome, sub);
  topo.append(voltar, tit);
  const mapaEl = elm("div", "lv-mapa");
  const rodape = elm("div", "lv-rodape");
  const rota = elm("button", "pv-btn"); rota.type = "button"; rota.disabled = true; rota.append(usar("rota", "i s"), document.createTextNode("Como chegar"));
  rodape.appendChild(rota);
  let btParar = null;
  if (minha) {
    btParar = elm("button", "pv-btn lv-parar-tela"); btParar.type = "button"; btParar.hidden = true; btParar.append(usar("fechar", "i s"), document.createTextNode("Parar de compartilhar"));
    btParar.addEventListener("click", async () => { btParar.disabled = true; try { await semPrender(pararCompartilhar(fb, eu.uid, id), 2500); toast("Você parou de compartilhar"); } catch { btParar.disabled = false; toast("Não foi possível parar agora."); } });
    rota.hidden = true; rodape.appendChild(btParar);
  }
  tela.append(topo, mapaEl, rodape);
  document.body.appendChild(tela);
  let mapa = null, parar = null, primeiro = true, caminho = null;
  const texto = (d, certo = tela._certo) => {
    const fim = vivoEncerrado(d);
    sub.textContent = !fim && !certo ? "Último lugar recebido" : vivoRestante(d) + (!fim && d.precisao ? ` · precisão de ${Math.round(d.precisao)} m` : "");
    sub.classList.toggle("fim", fim || !certo || vivoSemSinal(d) > 0);
  };
  const relogio = setInterval(() => { if (!tela.isConnected) { clearInterval(relogio); return; } if (tela._d) texto(tela._d); }, 30000);
  const fechar = () => { clearInterval(relogio); parar?.(); tela.remove(); try { mapa?.destruir(); } catch {} };
  voltar.addEventListener("click", fechar);
  tela.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); fechar(); } }); // é por aqui que o voltar do celular fecha
  // O caminho abre por cima desta tela e acompanha a pessoa: o destino anda junto com ela.
  rota.addEventListener("click", async () => {
    const d = tela._d; if (!d || caminho || rota.disabled) return;
    rota.disabled = true;
    try { const { abrirPercurso } = await import("./percurso.js?v=3"); if (tela.isConnected) caminho = abrirPercurso({ destino: { lat: d.lat, lng: d.lng, nome: `Até ${nomeCurto(quem)}`, sub: vivoRestante(d) }, toast, aoFechar: () => { caminho = null; } }); }
    catch { toast("Não foi possível abrir o mapa agora."); }
    rota.disabled = false;
  });
  try { const mv = await carregarMapaVivo(); mapa = await mv.criarMapa(mapaEl, { zoom: 16 }); } catch { mapaEl.classList.add("lv-sem"); }
  if (!tela.isConnected) { clearInterval(relogio); try { mapa?.destruir(); } catch {} return; } // fechou enquanto o mapa vinha
  parar = ouvirLocalVivo(fb, id, (d, info) => {
    if (!d) { sub.textContent = "Indisponível"; rota.disabled = true; if (btParar) btParar.hidden = true; return; }
    tela._d = d; tela._certo = tela._certo || info.certo; if (btParar) btParar.hidden = !info.certo || vivoEncerrado(d);
    texto(d); rota.disabled = false;
    const p = { lat: d.lat, lng: d.lng };
    caminho?.moverDestino(p, vivoRestante(d));
    if (!mapa) return;
    if (primeiro) { mapa.marcar("vivo", "veiculo", p, { veiculo: "pessoa", classe: vivoEncerrado(d) ? "livre" : "" }); mapa.irPara(p, 17); primeiro = false; }
    else mapa.mover("vivo", p, { ms: 1500 });
  });
}
// SOS no chat: o tipo, a situação ao vivo ("Fulano já está ajudando") e o botão para abrir.
function cartaoSos(c, minha) {
  const box = elm("div", "sos-c");
  const id = /^[A-Za-z0-9]{10,40}$/.test(String(c.id || "")) ? c.id : "";
  const t = TIPOS_SOS[c.sosTipo] || TIPOS_SOS.outro;
  const cab = elm("div", "sos-c-cab");
  cab.append(elm("span", "sos-c-ic", "HELP"), elm("div"));
  const quem = c.acao === "ajudando" ? (minha ? "Você avisou que está indo ajudar" : `${String(c.nome || "Alguém").split(" ")[0]}: estou indo ajudar`) : minha ? "Você pediu ajuda" : `${String(c.nome || "Alguém").split(" ")[0]} pediu ajuda`;
  cab.lastChild.append(elm("small", null, quem), elm("b", null, t[0]));
  { const [icn, cor] = iconeSos(c.sosTipo); cab.lastChild.querySelector("b").prepend(iconeEl(icn, { cor, tam: 16 }), " "); }
  const st = elm("span", "sos-c-st", "");
  const abrir = elm("button", "sos-c-ver"); abrir.type = "button"; abrir.textContent = minha ? "Ver" : "Ver e ajudar";
  abrir.addEventListener("click", (e) => { e.stopPropagation(); irParaTopo(`alertas.html?sos=${encodeURIComponent(id)}`); });
  box.append(cab, st, abrir);
  if (id) fb.getDoc(fb.doc(fb.db, "sos", id)).then((d) => {
    if (!d.exists()) return;
    const s = d.data();
    // O nome vem do pedido de Help (o do cartão é só para mostrar enquanto carrega).
    if (!minha && c.acao !== "ajudando" && s.nome) cab.lastChild.querySelector("small").textContent = `${String(s.nome).split(" ")[0]} pediu ajuda`;
    if (!minha && c.acao === "ajudando" && s.ajudanteNome) cab.lastChild.querySelector("small").textContent = `${String(s.ajudanteNome).split(" ")[0]}: estou indo ajudar`;
    st.textContent = s.status === "atendido" && s.ajudanteNome ? `${s.ajudanteNome.split(" ")[0]} já está ajudando` : !sosVivo(s) && ["aberto", "atendido"].includes(s.status) ? "Pedido expirado" : (STATUS_SOS[s.status] || [""])[0];
    st.dataset.st = s.status;
    if (!sosVivo(s)) { box.classList.add("acabou"); abrir.textContent = "Ver"; }
  }).catch(() => {});
  return box;
}
// Pet no chat: "Encontraram um animal parecido com X", "Pode ser o seu pet", "Vi o seu pet".
function cartaoPet(c, minha) {
  const box = elm("div", "sos-c pet-c");
  const cab = elm("div", "sos-c-cab");
  const n = Number(c.nota) || 0;
  const txt = c.acao === "achado" ? (minha ? `Você avisou: encontrou um animal parecido com ${c.nome || "o pet"}` : `Encontraram um animal parecido com ${c.nome || "o seu pet"}`)
    : c.acao === "dono" ? (minha ? "Você avisou que pode ser o seu pet" : `Pode ser o pet ${c.nome ? "“" + c.nome + "” " : ""}de quem escreveu`)
    : (minha ? `Você avisou que viu ${c.nome || "o pet"}` : `Viram o seu pet ${c.nome || ""}`);
  cab.append(iconeEl("pata", { cor: "#2fbf71", tam: 22, fundo: true }), elm("div"));
  cab.lastChild.append(elm("small", null, "RG do pet · Help Floripa"), elm("b", null, txt));
  box.appendChild(cab);
  if (n) box.appendChild(elm("span", "sos-c-st", `${textoSemelhanca(n)} (${n}%)`));
  const id = (x) => (/^[A-Za-z0-9]{10,40}$/.test(String(x || "")) ? x : "");
  const abrir = elm("button", "sos-c-ver"); abrir.type = "button"; abrir.textContent = c.achadoId ? "Ver o animal encontrado" : "Ver o RG do pet";
  abrir.addEventListener("click", (e) => { e.stopPropagation(); irParaTopo(c.achadoId && id(c.achadoId) ? `alertas.html?aba=pets&achado=${c.achadoId}` : `alertas.html?aba=pets&pet=${id(c.petId)}`); });
  box.appendChild(abrir);
  return box;
}
// Cartão de presente no chat: o que é, a situação e Aceitar/Recusar para quem recebe.
function cartaoPresente(c, minha) {
  const box = elm("div", "pr-c");
  const id = /^[A-Za-z0-9]{10,40}$/.test(String(c.id || "")) ? c.id : "";
  box.style.setProperty("--pc", TIPOS_PRESENTE[c.ptipo]?.cor || "#e5487f");
  // Ícone de traço (12/11/2026): o mimo vem do emoji guardado no cartão (versões antigas não guardam a chave).
  const mimo = Object.keys(MIMOS).find((k) => MIMOS[k][0] === c.emoji);
  const [icn, cor] = c.ptipo === "mimo" ? iconeMimo(mimo) : iconePresente({ tipo: c.ptipo });
  const em = iconeEl(icn, { cor, tam: 26, fundo: true, redondo: true }); em.classList.add("pr-c-emoji");
  const t = elm("div", "pr-c-tx");
  const lab = elm("small", null, c.acao === "usar" ? (minha ? "Você apresentou um vale-presente" : `Vale-presente de ${String(c.deNome || "alguém").split(" ")[0]} para usar aqui`) : minha ? "Você enviou um presente" : "Você recebeu um presente");
  const tit = elm("b", null, String(c.resumo || "Presente").slice(0, 80));
  const st = elm("span", "pr-c-st", "");
  t.append(lab, tit, st);
  const acoes = elm("div", "pr-c-acoes");
  const abrir = elm("button", "pr-c-ver"); abrir.type = "button"; abrir.textContent = "Abrir";
  abrir.addEventListener("click", (e) => { e.stopPropagation(); irParaTopo(`presentes.html?id=${encodeURIComponent(id)}`); });
  box.append(em, t, acoes);
  if (!(c.acao === "usar" && !minha)) acoes.appendChild(abrir);
  if (id) fb.getDoc(fb.doc(fb.db, "presentes", id)).then((d) => {
    if (!d.exists()) return;
    const p = { id, ...d.data() };
    // O que o presente é vem do próprio presente (o resumo do cartão só aparece enquanto carrega).
    try { const r = resumoPresente(p); if (r) tit.textContent = String(r).slice(0, 80); } catch {}
    const s = STATUS_PRESENTE[p.status] || ["", ""];
    st.textContent = s[0]; st.dataset.cor = s[1];
    if (p.mensagem) t.appendChild(elm("i", "pr-c-msg", `“${String(p.mensagem).slice(0, 120)}”`));
    if (!minha && p.status === "pendente" && p.para === eu.uid) {
      const sim = elm("button", "pr-c-sim", "Aceitar"); sim.type = "button";
      const nao = elm("button", "pr-c-nao", "Recusar"); nao.type = "button";
      const responder = async (status) => {
        sim.disabled = nao.disabled = true;
        // Pelo servidor (função "presentes"), como na página de presentes.
        try { const { chamarFuncao } = await import("./funcoes.js?v=9"); await chamarFuncao("presentes", "responder", { id, aceitar: status === "aceito" }); st.textContent = STATUS_PRESENTE[status][0]; st.dataset.cor = STATUS_PRESENTE[status][1]; sim.remove(); nao.remove(); toast(status === "aceito" ? `Presente aceito! ${proximoPasso({ ...p, status }, true)}` : "Presente recusado"); }
        catch (e) { sim.disabled = nao.disabled = false; toast(e?.message || "Não foi possível responder agora."); }
      };
      sim.addEventListener("click", (e) => { e.stopPropagation(); responder("aceito"); });
      nao.addEventListener("click", (e) => { e.stopPropagation(); responder("recusado"); });
      acoes.prepend(sim, nao);
    }
  }).catch(() => { st.textContent = ""; });
  return box;
}
// Enviar endereço (23/12/2026): abre na hora, com o endereço salvo pronto para ir; sem endereço salvo (ou para mandar
// outro), busca ali mesmo. Antes esperava o servidor calada (até 10 s) e mandava quem não tem endereço para Configurações.
const cidadeUfDe = (e) => (/\/[A-Z]{2}$/.test(String(e.cidade || "").trim()) ? String(e.cidade).trim() : [e.cidade, e.uf].filter(Boolean).join("/")); // cadastro antigo já tem a UF junto
function cartaoDoEndereco(e) {
  const rua = [[e.rua, e.numero].filter(Boolean).join(", "), e.complemento].filter(Boolean).join(" · ");
  return { tipo: "endereco", endereco: [rua, e.bairro].filter(Boolean).join(" · ").slice(0, 200), linha2: [cidadeUfDe(e), e.cep ? `CEP ${String(e.cep).replace(/^(\d{5})(\d{3})$/, "$1-$2")}` : "", e.referencia ? `Ref.: ${e.referencia}` : ""].filter(Boolean).join(" · ").slice(0, 120) };
}
// O ponto do endereço salvo fica guardado na conta: só procura de novo se o endereço mudou.
async function pontoDoSalvo(e) {
  const cid = cidadeUfDe(e).replace("/", ", "), de = [e.rua, e.numero, e.bairro, cid].filter(Boolean).join(", ").slice(0, 300), g = e.ponto;
  if (g && g.de === de && coordOk(g.lat, g.lng)) return { lat: g.lat, lng: g.lng, ...(g.precisao ? { precisao: g.precisao } : {}) };
  const junta = (...x) => x.filter(Boolean).join(", ");
  const p = await coordDe([[de, 0], [e.rua && junta(junta(e.rua, e.numero), cid), 0], [e.rua && junta(e.rua, cid), 300], [e.bairro && junta(e.bairro, cid), 1500]]);
  if (p) { e.ponto = { ...p, de }; if (endConta) endConta.ponto = e.ponto; fb.setDoc(fb.doc(fb.db, "usuarios", eu.uid), { endereco: { ponto: e.ponto } }, { merge: true }).catch(() => {}); }
  return p;
}
async function usarMeuEndereco() {
  const conv = ativa?.id; if (!conv) return;
  const { corpo, fechar } = abrirGaveta("Enviar endereço");
  const viva = () => corpo.isConnected && ativa?.id === conv;
  let vez = 0;
  const cadastrar = () => linhaOpcao({ rotulo: endConta ? "Mudar o endereço salvo" : "Salvar meu endereço na conta", sub: "Só você vê", icone: "casa", cor: "#f59e0b", acao: () => abrirConta("endereco") }, fechar);
  const outras = (...ls) => { const g = elm("div", "op-lista"); g.append(...ls); return g; };
  const op = (rotulo, sub, icone, cor, fn) => { const b = linhaOpcao({ rotulo, sub, icone, cor, acao: () => {} }, () => {}); const n = b.cloneNode(true); n.addEventListener("click", fn); return n; };
  const aqui = () => op("Onde estou agora", "Manda a sua localização", "local", "#22c55e", () => { fechar(); depoisDoMenu(abrirEnviarLocalizacao); });
  function mostrar(cartao, ponto, salvo) {
    const n = ++vez, prev = elm("div", "lc-previa"); prev.appendChild(cartaoLocal(cartao, true));
    corpo.replaceChildren(prev, botaoEnviarLocal(conv, cartao, "Enviar endereço", fechar), outras(op("Enviar outro endereço", "Buscar por rua e cidade", "lupa", "#2f9bff", buscarOutro), aqui(), ...(salvo ? [cadastrar()] : [])));
    ponto?.then((p) => { if (p && n === vez && viva()) { Object.assign(cartao, p); prev.replaceChildren(cartaoLocal(cartao, true)); } }).catch(() => {});
  }
  function buscarOutro() {
    const n = ++vez;
    const campo = elm("input", "lv-busca en-busca"); campo.type = "search"; campo.placeholder = "Rua, número e cidade"; campo.maxLength = 160; campo.setAttribute("aria-label", "Endereço"); campo.autocomplete = "street-address";
    const lista = elm("div", "en-achados"), dica = elm("p", "lv-nota", "Digite o endereço e escolha na lista.");
    corpo.replaceChildren(campo, dica, lista, outras(aqui(), ...(endConta ? [op("Usar o meu endereço salvo", cartaoDoEndereco(endConta).endereco, "casa", "#f59e0b", salvo)] : [cadastrar()])));
    if (matchMedia("(pointer: fine)").matches || endConta) campo.focus({ preventScroll: true });
    let tm = 0, v = 0;
    campo.addEventListener("input", () => {
      clearTimeout(tm); const q = campo.value.trim().replace(/\s+/g, " "), meu = ++v;
      if (q.length < 4) { lista.replaceChildren(); dica.textContent = "Digite o endereço e escolha na lista."; return; }
      // Rua que o mapa não conhece também vai: do jeito que foi escrita.
      const assim = () => { const b = op(`Enviar “${q.slice(0, 80)}”`, "Do jeito que você escreveu, sem o ponto no mapa", "enviar", "#8d9ba3", () => mostrar({ tipo: "endereco", endereco: q.slice(0, 200) }, coordDe([[q, 0]]))); return b; };
      tm = setTimeout(async () => {
        dica.textContent = "Procurando…";
        let r = []; try { r = await (await carregarMapaVivo()).buscarEndereco(q); } catch {}
        if (meu !== v || n !== vez || !viva()) return;
        // O número que a pessoa digitou não se perde quando o mapa só conhece a rua.
        const num = /(?:,|\s)\s*(\d{1,5})(?=\s*(?:,|$|-|\s[^\d]))/.exec(q)?.[1] || "";
        dica.textContent = r.length ? "Escolha o endereço:" : navigator.onLine === false ? "Sem internet para procurar no mapa." : "O mapa não achou esse endereço.";
        lista.replaceChildren(...r.slice(0, 5).map((p) => {
          const nome = num && !new RegExp(`\\b${num}\\b`).test(p.nome) ? `${p.nome}, ${num}` : p.nome;
          return op(nome, p.sub, "local", "#e5484d", () => mostrar({ tipo: "endereco", endereco: nome.slice(0, 200), linha2: String(p.sub || "").slice(0, 120), lat: p.lat, lng: p.lng, ...(nome !== p.nome ? { precisao: 300 } : {}) }));
        }), assim());
      }, 450);
    });
  }
  const salvo = () => mostrar(cartaoDoEndereco(endConta), pontoDoSalvo(endConta), true);
  if (endConta) salvo();
  else if (endCerto) buscarOutro();
  else { corpo.replaceChildren(elm("p", "lv-nota", "Abrindo o seu endereço…"), outras(op("Enviar outro endereço", "Buscar por rua e cidade", "lupa", "#2f9bff", buscarOutro), aqui())); }
  // Relê por trás: endereço novo ou mudado em outro aparelho.
  const antes = JSON.stringify(endConta ? cartaoDoEndereco(endConta) : null), inicio = vez;
  try { guardarPixLido(await comPrazo(fb.getDoc(fb.doc(fb.db, "usuarios", eu.uid)), 6000)); } catch {}
  if (!viva() || vez !== inicio || corpo.querySelector(".en-busca")?.value) return; // já escolheu outra coisa
  const agora = JSON.stringify(endConta ? cartaoDoEndereco(endConta) : null);
  if (agora !== antes || !vez) { if (endConta) salvo(); else buscarOutro(); }
}

$("inputArquivo").addEventListener("change", async () => {
  const max = 10, todos = [...($("inputArquivo").files || [])], arqs = todos.slice(0, max);
  if (!arqs.length) return;
  const conv = ativa?.id;
  // A leitura de todos começa já (no Android a permissão de ler pode acabar logo), na ordem em que foram escolhidos.
  const prontos = (await Promise.all(arqs.map((a, i) => conferirAnexo(a, arqs.slice(0, i).reduce((t, x) => t + x.size, 0)).catch(() => null)))).filter(Boolean);
  $("inputArquivo").value = "";
  if (todos.length > max) toast(`Vão até ${max} por vez: entraram as ${max} primeiras.`);
  if (!prontos.length || !conv || ativa?.id !== conv) return; // recusado (já avisou) ou trocou de conversa enquanto a foto era lida
  porAnexo(prontos);
});
// PDF, Word, Excel... Quem ainda não aceitou a solicitação não recebe arquivos (o servidor também recusa).
function semArquivos(conv = ativa) {
  const p = conv?.dados?.pedido;
  return !!conv && (porCriar.has(conv.id) || (!!p && p.status !== "aceito"));
}
// Galeria, câmera e arquivos escolhidos nas telas do app: chegam por recebido.js e entram em cima do campo, como sempre.
async function midiaDoApp(tipo) {
  const conv = ativa?.id; if (!conv) return;
  if (tipo === "arquivo" && semArquivos()) { toast(AVISO_SEM_ARQUIVOS); return; }
  try {
    const id = await app.midia({ tipo, video: !!storageFns });
    if (!id) return;
    const r = await receberNaPagina(id, toast); if (!r) return;
    const prontos = []; let soma = 0;
    for (const a of r.arquivos) { const x = await conferirAnexo(a, soma); if (x) { prontos.push(x); soma += a.size; } }
    if (prontos.length && ativa?.id === conv) porAnexo(prontos);
  } catch (e) { console.warn(e); toast("Não deu para abrir agora. Tente de novo."); }
}
const AVISO_SEM_ARQUIVOS = "Você poderá enviar arquivos quando a pessoa aceitar a sua solicitação de mensagem.";
$("inputDocumento").accept = ACEITA_DOCS;
function escolherDocumento() { if (semArquivos()) { toast(AVISO_SEM_ARQUIVOS); return; } $("inputDocumento").click(); }
$("inputDocumento").addEventListener("change", async () => {
  const todos = [...($("inputDocumento").files || [])], conv = ativa?.id, prontos = [];
  if (!todos.length) return;
  if (todos.length > 10) toast("São até 10 arquivos por vez: vão os 10 primeiros.");
  let soma = 0;
  for (const a of todos.slice(0, 10)) { const p = await conferirAnexo(a, soma); if (p) { prontos.push(p); soma += p.arquivo.size; } }
  $("inputDocumento").value = "";
  if (prontos.length && conv && ativa?.id === conv) porAnexo(prontos);
});
// Vídeo: 200 MB, igual ao Diário e ao Flash (storage.rules). Foto: ela é reduzida antes de ir, então o limite é só o que o celular abre.
const MAX_VIDEO_CHAT = 200 * 1024 * 1024, MAX_FOTO_CHAT = 100 * 1024 * 1024;
// Confere e copia o arquivo. Devolve { arquivo, tipo } ou null (o motivo já apareceu na tela).
async function conferirAnexo(arquivo, naMemoriaJa = 0) {
  // No Android a permissão de ler a foto escolhida na galeria pode acabar antes de enviar ("Não foi possível ler a
  // imagem"). Por isso a foto/vídeo é copiada para a memória na hora em que é escolhida.
  // Vários vídeos grandes de uma vez não cabem na memória do celular: os que passam da conta são lidos aos poucos no envio.
  if (arquivo.size + naMemoriaJa <= MAX_VIDEO_CHAT) {
    try {
      const buf = await arquivo.arrayBuffer();
      arquivo = new File([buf], arquivo.name || "foto", { type: arquivo.type, lastModified: arquivo.lastModified });
    } catch {
      toast("Não deu para abrir este arquivo (C1). Se ele está na nuvem, baixe no celular e escolha de novo.");
      return null;
    }
  }
  // Alguns celulares entregam o vídeo sem o tipo: descobre pelo nome (o Storage só aceita "video/...").
  if (!arquivo.type && ehVideoArq(arquivo)) arquivo = new File([arquivo], arquivo.name || "video.mp4", { type: tipoVideo(arquivo), lastModified: arquivo.lastModified });
  const ehVideo = arquivo.type.startsWith("video/");
  const ehImagem = arquivo.type.startsWith("image/");
  if (!ehImagem && !ehVideo) {
    const doc = comoDocumento(arquivo), problema = await problemaDoc(doc || arquivo).catch(() => "Não deu para abrir este arquivo. Escolha de novo.");
    if (problema) { toast(problema); return null; }
    return { arquivo: doc || arquivo, tipo: "arquivo" };
  }
  if (ehVideo && !storageFns) { toast("Envio de vídeos estará disponível em breve."); return null; }
  const max = ehVideo ? MAX_VIDEO_CHAT : MAX_FOTO_CHAT;
  if (arquivo.size > max) { toast(`${ehVideo ? "O vídeo" : "A foto"} tem ${Math.ceil(arquivo.size / 1048576)} MB. O limite é ${max / 1048576} MB.`); return null; }
  if (ehImagem && await arquivoPerigoso(arquivo)) { toast(AVISO_ARQUIVO); return null; }
  return { arquivo, tipo: ehVideo ? "video" : "imagem" };
}
// Põe em cima do campo o que vai junto: um arquivo ou vários (vários só vindos do "Compartilhar" de outro app).
function porAnexo(lista) {
  removerAnexo();
  if (semArquivos() && lista.some((x) => x.tipo === "arquivo")) {
    toast(AVISO_SEM_ARQUIVOS);
    lista = lista.filter((x) => x.tipo !== "arquivo");
    if (!lista.length) return;
  }
  const { arquivo, tipo } = lista[0], n = lista.length;
  anexo = { arquivo, tipo, previa: URL.createObjectURL(arquivo), lista };
  const thumb = $("anexoThumb");
  thumb.replaceChildren();
  if (tipo === "imagem") {
    const img = document.createElement("img");
    img.src = anexo.previa;
    img.alt = "";
    thumb.appendChild(img);
  } else {
    thumb.appendChild(icone(tipo === "arquivo" ? "nota" : "imagem", "i"));
  }
  const total = lista.reduce((s, x) => s + x.arquivo.size, 0);
  $("anexoTipo").textContent = n > 1 ? resumoRecebido(lista.map((x) => x.arquivo)) : tipo === "arquivo" ? "Arquivo" : tipo === "video" ? "Vídeo" : "Foto";
  $("anexoNome").textContent = `${n > 1 ? "Vão juntos na conversa" : arquivo.name} · ${total < 1048576 ? Math.max(1, Math.round(total / 1024)) + " KB" : (total / 1048576).toFixed(1).replace(".", ",") + " MB"}`;
  $("barraAnexo").hidden = false;
  atualizarBotaoEnviar();
  $("texto").focus();
}

// ---------- "Compartilhar" de outros apps (app do Android, recebido.js) ----------
// Veio com ?recebido=ID: se a conversa já foi escolhida (compartilhar.html), entra direto em cima do campo; senão uma faixa
// no alto da lista pede para escolher com quem. Só vai quando a pessoa toca em enviar. Escolheu a conversa errada e voltou:
// continua com ela, esperando outra conversa.
let recebido = null; // { texto, arquivos (já conferidos), conv: conversa em que está posto }
async function receberCompartilhado(id) {
  const r = await receberNaPagina(id, toast);
  if (!r) return;
  if (r.arquivos.some((a) => a.type.startsWith("video/"))) for (let i = 0; i < 80 && !storageFns; i++) await new Promise((ok) => setTimeout(ok, 100));
  const prontos = [];
  let soma = 0;
  for (const a of r.arquivos) { const x = await conferirAnexo(a, soma); if (x) { prontos.push(x); soma += a.size; } }
  if (!prontos.length && !r.texto) return;
  recebido = { texto: r.texto, arquivos: prontos, conv: "" };
  if (ativa) porRecebido(); else pintarRecebido();
}
function porRecebido() {
  if (!recebido || !ativa || recebido.conv === ativa.id) return;
  recebido.conv = ativa.id;
  pintarRecebido();
  const campo = $("texto");
  if (recebido.texto) { campo.value = campo.value.trim() ? `${campo.value.trim()}\n${recebido.texto}` : recebido.texto; ajustarAltura(); }
  if (recebido.arquivos.length) porAnexo(recebido.arquivos);
  else { atualizarBotaoEnviar(); campo.focus(); }
}
// Saindo da conversa sem enviar: o que foi compartilhado não vira rascunho dela, volta a esperar a escolha.
function soltarRecebido() {
  if (!recebido?.conv) return;
  const campo = $("texto"), t = recebido.texto;
  const tinhaTexto = !!t && campo.value.endsWith(t);
  if (!anexo && !tinhaTexto) { recebido = null; pintarRecebido(); return; } // a pessoa tirou ou reescreveu: já é dela
  if (tinhaTexto) campo.value = campo.value.slice(0, -t.length).trimEnd();
  recebido.conv = "";
  pintarRecebido();
}
function pintarRecebido() {
  const f = $("faixaRecebido"), mostrar = !!recebido && !recebido.conv;
  if (mostrar) $("frTexto").textContent = `Enviar ${resumoRecebido(recebido.arquivos.map((x) => x.arquivo), recebido.texto)} para quem?`;
  if (f.hidden === !mostrar) return;
  f.hidden = !mostrar;
  window.__hfMostrarTopoLista?.(true);
}
$("frCancelar").addEventListener("click", () => { recebido = null; pintarRecebido(); });

async function enviarParaStorage(arquivo, extensao, conversaId) {
  const { ref, uploadBytes, getDownloadURL } = storageFns;
  const caminho = `mensagens/${conversaId}/${eu.uid}/${Date.now()}.${extensao}`;
  const destino = ref(window.firebaseStorage, caminho);
  await uploadBytes(destino, arquivo, { contentType: arquivo.type || (ehVideoArq(arquivo) ? tipoVideo(arquivo) : "application/octet-stream"), cacheControl: "public, max-age=31536000, immutable" });
  return getDownloadURL(destino);
}

async function prepararImagem(arquivo, conversaId) {
  if (storageFns) {
    try {
      // Reduzida para até 1600 px em JPEG antes de subir: a foto de 10 MB do celular vira ~300 KB
      // (abre rápido no 4G e gasta menos Storage). HEIC e outros formatos viram JPEG também.
      const reduzida = dataUrlParaBlob(await comprimirImagem(arquivo, 1600, 0.82));
      return await enviarParaStorage(reduzida, "jpg", conversaId);
    } catch (e) {
      console.warn("Não deu para reduzir/enviar a foto, tentando o arquivo original:", e);
      // O aparelho não conseguiu desenhar a foto: manda o arquivo como veio (JPEG/PNG/WebP até 10 MB).
      const ext = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[arquivo.type];
      if (ext && arquivo.size < 10 * 1024 * 1024) {
        try { return await enviarParaStorage(arquivo, ext, conversaId); } catch (e2) { console.warn("Storage indisponível:", e2); }
      }
    }
  }
  // Sem Storage: foto comprimida dentro da própria mensagem (limite de 1 MB por documento).
  // Fotos mais leves: abrem rápido e gastam menos internet (até o Storage ser ativado).
  for (const [lado, q] of [[1080, 0.68], [900, 0.6], [720, 0.55]]) {
    const dataUrl = await comprimirImagem(arquivo, lado, q);
    if (dataUrl.length < 900000) return dataUrl;
  }
  throw new Error("A foto é grande demais. Tente outra imagem.");
}

// ======================================================
// Enviar
// ======================================================
// ---------- cartão pendente (vem da vitrine ou do perfil de negócio) ----------
let cartaoPendente = null, contextoPendente = null; // contexto: o assunto que a conversa ganha quando o cartão for enviado
function carregarCartaoPendente(conversaId) {
  cartaoPendente = contextoPendente = null;
  try {
    const salvo = JSON.parse(sessionStorage.getItem("hf-cartao-pendente") || "null");
    if (salvo && salvo.conversaId === conversaId && salvo.cartao) { cartaoPendente = salvo.cartao; contextoPendente = salvo.contexto || null; }
  } catch {}
  pintarCartaoPendente();
}
function pintarCartaoPendente() {
  const barra = $("barraCartao");
  barra.hidden = !cartaoPendente;
  if (!cartaoPendente) return;
  const c = cartaoPendente;
  barra.classList.toggle("caixa", c.tipo === "caixa");
  if (c.tipo === "caixa") {
    // Resposta da caixa de perguntas: a pergunta e a resposta vão junto, e a pessoa escreve a mensagem.
    barra.style.setProperty("--cxm", FAIXA_CX[c.cor] || FAIXA_CX.branco);
    const th = $("cartaoThumb"); th.style.background = ""; th.innerHTML = SVG_CX;
    $("cartaoTipo").textContent = `Respondendo: “${String(c.pergunta || "").slice(0, 60)}”`;
    $("cartaoTitulo").textContent = String(c.resposta || "");
    atualizarBotaoEnviar();
    return;
  }
  const cor = (ASSUNTOS[c.tipo] || ASSUNTOS.servicos).cor;
  barra.style.setProperty("--assunto", cor);
  const th = $("cartaoThumb");
  th.replaceChildren();
  th.style.background = urlSegura(c.foto) ? `center / cover url("${urlSegura(c.foto)}")` : "";
  $("cartaoTipo").textContent = `${(ASSUNTOS[c.tipo] || ASSUNTOS.servicos).nome} · ${c.pedido ? "pedido vai" : c.solicitacao ? "orçamento vai" : "vai"} junto na mensagem`;
  $("cartaoTitulo").textContent = [c.titulo, c.preco].filter(Boolean).join(" · ");
  atualizarBotaoEnviar();
}
function descartarCartao() {
  cartaoPendente = contextoPendente = null;
  try { sessionStorage.removeItem("hf-cartao-pendente"); } catch {}
  pintarCartaoPendente();
}
$("cancelarCartao").addEventListener("click", descartarCartao);

// No celular (teclado Android), o texto que ainda está "sendo escrito" pelo teclado volta para o campo logo
// depois de limpar, e um segundo toque em enviar mandava a mesma mensagem duas vezes. Guardamos o que acabou
// de ir: se o teclado devolver o mesmo texto em até 2 s, o campo é limpo de novo, e o mesmo texto na mesma
// conversa não sai duas vezes seguidas.
let ultimoEnviado = null;
const acabouDeIr = (conv, texto) => !!ultimoEnviado && ultimoEnviado.conv === conv && ultimoEnviado.texto === texto && Date.now() < ultimoEnviado.ate;
function limparEco() {
  const c = $("texto");
  if (c.value && ultimoEnviado && Date.now() < ultimoEnviado.ate && c.value.trim() === ultimoEnviado.texto) { c.value = ""; ajustarAltura(); }
}
["input", "compositionend", "keyup"].forEach((ev) => $("texto").addEventListener(ev, () => setTimeout(limparEco, 0)));

async function enviar() {
  if ($("chipCorretor")) { $("chipCorretor").hidden = true; corretorDispensado = ""; clearTimeout(tCorretor); }
  if (emailPendente(eu)) { mostrarAvisoEmail(eu); toast(MSG_EMAIL); return; }
  if (gravador) { pararGravacao(true); return; }
  if (ehMicVazio()) { iniciarGravacao("travado"); return; }
  const campo = $("texto");
  const texto = campo.value.trim();
  if ((!texto && !anexo && !cartaoPendente) || !ativa) return;
  if (texto && !anexo && !cartaoPendente && acabouDeIr(ativa.id, texto)) { campo.value = ""; ajustarAltura(); return; }
  if (texto && ehTrava(texto)) { toast(AVISO_TRAVA); return; }
  if (texto) ultimoEnviado = { conv: ativa.id, texto, ate: Date.now() + 2000 };
  enviouEm = Date.now();

  // Tudo o que vai é separado AGORA, com a conversa de agora: a pessoa pode voltar ou abrir outra enquanto a foto sobe.
  const conversaId = ativa.id, cartao = cartaoPendente, contexto = contextoPendente, arquivo = anexo?.arquivo || null, listaAnexo = anexo?.lista || [], resposta = respondendo;
  const dados = { remetenteId: eu.uid, texto, criadoEm: fb.serverTimestamp() };
  if (resposta) dados.resposta = { id: resposta.id, texto: resumoMensagem(resposta).slice(0, 160), remetenteId: resposta.remetenteId };

  campo.value = "";
  if (cartao) descartarCartao();
  if (arquivo) removerAnexo();
  if (recebido?.conv === conversaId) recebido = null; // foi
  ajustarAltura();
  // limpa de novo logo depois (o teclado pode devolver a palavra que estava escrevendo)
  requestAnimationFrame(limparEco); setTimeout(limparEco, 120); setTimeout(limparEco, 400);
  cancelarResposta();

  try {
    // Cartão do portfólio vai antes do texto, como assunto da conversa. Sem internet ele fica esperando na fila do
    // aparelho e o texto entra logo atrás (antes o texto ficava preso no campo até a internet voltar).
    if (cartao) {
      try {
        await semPrender(publicarMensagem(conversaId, { remetenteId: eu.uid, texto: "", criadoEm: fb.serverTimestamp(), tipoArquivo: "cartao", cartao, ...(!texto && dados.resposta ? { resposta: dados.resposta } : {}) }, "", contexto), 600);
      } catch (erro) {
        // Não foi: o cartão volta para cima do campo, junto com o texto.
        if (ativa?.id === conversaId && !cartaoPendente) {
          cartaoPendente = cartao; contextoPendente = contexto;
          try { sessionStorage.setItem("hf-cartao-pendente", JSON.stringify({ conversaId, cartao, contexto })); } catch {}
          pintarCartaoPendente();
        }
        throw erro;
      }
    }
    if (arquivo) {
      if (cartao && !texto) delete dados.resposta;
      enviarAnexo(conversaId, dados, listaAnexo);
    } else if (texto) await publicarMensagem(conversaId, dados);
  } catch (erro) {
    console.error("Erro ao enviar:", erro);
    ultimoEnviado = null;
    if (erro?.code === "permission-denied") relerBloqueios(true);
    devolverTexto(conversaId, texto, resposta);
    toast(erro.message && (!erro.code || erro.code === "limite-diario") ? erro.message : "Não foi possível enviar a mensagem. Tente novamente.");
  }
}
let enviouEm = 0; // um 2º toque no botão logo depois de enviar não começa a gravar áudio (o campo vazio vira microfone)
// Espera a gravação só até `t` ms: sem internet ela fica na fila do aparelho e só termina quando a conexão volta.
// Recusada depois disso, avisa.
function semPrender(promessa, t) {
  let passou = false;
  promessa.catch((e) => { if (passou) { console.error(e); toast(e?.code === "limite-diario" ? e.message : "O último envio não foi concluído. Tente novamente."); } });
  return Promise.race([promessa, new Promise((r) => setTimeout(() => { passou = true; r(); }, t))]);
}
// Não foi: o texto volta para o campo da conversa DELE (ou para o rascunho, se a pessoa já está em outra).
function devolverTexto(conversaId, texto, resposta) {
  if (ativa?.id === conversaId) {
    const campo = $("texto");
    if (texto) campo.value = campo.value.trim() ? `${texto}\n${campo.value}` : texto;
    if (resposta && !respondendo) responder(resposta);
    ajustarAltura();
  } else if (texto) { const r = lerRascunho(conversaId); gravarRascunho(conversaId, r ? `${texto}\n${r}` : texto); renderizarLista(); }
}
// Foto, vídeo, áudio e arquivo: aparecem na conversa na hora (saindo) e sobem um depois do outro, na ordem. Dá para continuar escrevendo,
// trocar de conversa ou sair do app (envio-fundo.js: notificação com o andamento). Não foi: fica na conversa com "Tentar de novo".
let filaEnvio = Promise.resolve(), acomp = null, lote = { total: 0, feitos: 0, vivos: new Set() };
function andouLote() {
  if (!acomp) return;
  const agora = [...lote.vivos], p = agora.reduce((q, n) => q + n.m._envio.p, 0);
  acomp.andar((lote.feitos + p) / Math.max(1, lote.total), lote.total > 1 ? `${Math.min(lote.total, lote.feitos + 1)} de ${lote.total}` : "");
}
const NOME_TIPO = { imagem: "foto", video: "vídeo", audio: "áudio", arquivo: "arquivo" };
/** itens: [{ dados (sem criadoEm), blob, mini?, subir(aoAndar, id) → url | {url, nome} }] */
function mandarMidias(conv, itens) {
  const l = saindo.get(conv) || []; saindo.set(conv, l);
  const nome = nomeCurto(conversas.find((c) => c.id === conv)?.nome || (ativa?.id === conv ? ativa.nome : "") || "");
  if (!lote.vivos.size) { lote = { total: 0, feitos: 0, vivos: new Set() }; }
  lote.total += itens.length;
  const oque = itens.length > 1 ? `${itens.length} ${itens.every((i) => i.dados.tipoArquivo === "arquivo") ? "arquivos" : itens.every((i) => i.dados.tipoArquivo === "imagem") ? "fotos" : itens.every((i) => i.dados.tipoArquivo === "video") ? "vídeos" : "itens"}` : NOME_TIPO[itens[0].dados.tipoArquivo];
  acomp ||= acompanharEnvio({ titulo: `Enviando ${oque}${nome ? ` para ${nome}` : ""}`, url: `mensagens.html?conversa=${encodeURIComponent(conv)}` });
  const novos = itens.map((x, i) => {
    const id = fb.doc(fb.collection(fb.db, "conversas", conv, "mensagens")).id; // o mesmo nas tentativas: nunca duplica
    midiaLocal.set(id, { url: URL.createObjectURL(x.blob), blob: x.blob });
    const n = { x, conv, nome, r: null, m: { ...x.dados, id, criadoEm: fb.Timestamp.fromMillis(Date.now() + i), arquivoUrl: "", pendente: true, _envio: { p: 0, erro: "", tentar: null, cancelar: () => cancelarEnvio(n) } } };
    return n;
  });
  l.push(...novos.map((n) => n.m)); pintarSaindo(conv); irParaFim(false);
  novos.forEach(enfileirar);
}
function enfileirar(n) { n.m._envio.erro = ""; lote.vivos.add(n); filaEnvio = filaEnvio.then(() => rodarEnvio(n)).catch((e) => console.error(e)); }
function tirarSaindo(n) { const l = (saindo.get(n.conv) || []).filter((m) => m !== n.m); if (l.length) saindo.set(n.conv, l); else saindo.delete(n.conv); }
function acabouDoLote(n, ok) {
  lote.vivos.delete(n); if (ok) lote.feitos++;
  if (lote.vivos.size) { andouLote(); return; }
  const faltou = [...saindo.values()].flat().some((m) => m._envio.erro);
  acomp?.fim(!faltou, `Não foi enviado${n.nome ? ` para ${n.nome}` : ""}`); acomp = null; lote = { total: 0, feitos: 0, vivos: new Set() };
}
function cancelarEnvio(n) { if (n.foi) { toast("Este já foi enviado."); return; } n.cancelou = true; tirarSaindo(n); lote.total = Math.max(0, lote.total - 1); acabouDoLote(n, false); pintarSaindo(n.conv); }
async function rodarEnvio(n) {
  if (n.cancelou) return;
  const env = n.m._envio, id = n.m.id;
  const andar = (f) => {
    env.p = Math.max(env.p, Math.min(.99, f)); andouLote();
    if (ativa?.id !== n.conv) return;
    document.querySelector(`[data-env="${CSS.escape(id)}"]`)?.style.setProperty("--p", env.p); atualizarChecks(); app?.progresso(id, env.p);
  };
  try {
    env.p = 0; andar(.04);
    await criarSeNova(n.conv); // a pasta do arquivo só aceita quem já está na conversa
    n.r ||= await n.x.subir((f) => andar(.05 + .85 * f), id);
    if (n.cancelou) return;
    n.foi = true; andar(.95);
    const dados = { ...n.x.dados, criadoEm: fb.serverTimestamp(), arquivoUrl: n.r.url || n.r, ...(n.r.nome ? { nomeArquivo: n.r.nome } : {}) }; // o nome limpo que o servidor guardou (as regras comparam)
    // Recusada no mesmo instante de outra gravação da conversa (lida, digitando...): espera um pouco e tenta mais uma vez antes de dizer que falhou.
    await semPrender(publicarMensagem(n.conv, dados, id).catch(async (e) => { if (e?.code !== "permission-denied") throw e; await new Promise((r) => setTimeout(r, 1300)); return publicarMensagem(n.conv, dados, id); }), 12000);
    tirarSaindo(n); acabouDoLote(n, true); pintarSaindo(n.conv);
    // Guarda só as últimas: o resto volta a vir do endereço de verdade quando a conversa for redesenhada.
    for (const k of [...midiaLocal.keys()].slice(0, -40)) { if ([...saindo.values()].flat().some((m) => m.id === k) || mensagens.some((m) => m.id === k)) continue; URL.revokeObjectURL(midiaLocal.get(k).url); midiaLocal.delete(k); }
  } catch (e) {
    console.error("Erro ao enviar:", e); n.foi = false;
    if (e?.code === "permission-denied") relerBloqueios(true);
    env.erro = e?.message && (!e.code || e.code === "limite-diario") ? e.message : "Não foi enviado";
    // Recusado pelo servidor (arquivo perigoso): repetir só gastaria as tentativas do dia.
    env.tentar = e?.definitivo ? null : () => { lote.total++; acomp ||= acompanharEnvio({ titulo: `Enviando ${NOME_TIPO[n.m.tipoArquivo]}${n.nome ? ` para ${n.nome}` : ""}`, url: `mensagens.html?conversa=${encodeURIComponent(n.conv)}` }); enfileirar(n); pintarSaindo(n.conv); };
    acabouDoLote(n, false); pintarSaindo(n.conv);
    if (ativa?.id !== n.conv || escondida()) toast(`Não foi enviado${n.nome ? ` para ${n.nome}` : ""}. Abra a conversa para tentar de novo.`);
  }
}
// id = o da mensagem (o servidor guarda o arquivo examinado com ele).
const subirAnexo = (conversaId, arquivo, tipo, aoAndar, id) => (tipo === "arquivo" ? enviarArquivo(arquivo, { id, destino: "chat", conversaId }, aoAndar) : tipo === "video"
  ? subirVideo(storageFns, `mensagens/${conversaId}/${eu.uid}/${Date.now()}`, arquivo, aoAndar).catch((e) => { throw new Error(erroVideo(e)); })
  : prepararImagem(arquivo, conversaId));
function enviarAnexo(conversaId, dados, lista) {
  // O texto e a resposta vão com o primeiro.
  mandarMidias(conversaId, lista.map(({ arquivo, tipo }, i) => ({ blob: arquivo, dados: { ...(i ? { remetenteId: dados.remetenteId, texto: "" } : dados), tipoArquivo: tipo, nomeArquivo: arquivo.name.slice(0, 120) },
    subir: (aoAndar, id) => subirAnexo(conversaId, arquivo, tipo, aoAndar, id) })));
}

// O tempo médio de resposta é calculado pelo servidor (functions/seguranca-chat.js → perfis_publicos.respostaServ).
async function registrarTempoResposta() {}

async function publicarMensagem(conversaId, dados, idFixo = "", contexto = null) {
  await criarSeNova(conversaId);
  const ref = refConversa(conversaId);
  const outroId = conversaId.split("_").find((u) => u !== eu.uid) || eu.uid;
  // Cliente esperando resposta numa conversa de negócio? Qualquer resposta conta para o tempo médio.
  const c = ativa?.id === conversaId ? ativa : null;
  const esperandoDesde = c && assuntoDe(c.dados) !== "pessoal" && c.dados?.ultimaMensagemRemetenteId === c.outroId ? ms(c.dados.atualizadoEm) : 0;
  if (esperandoDesde) c.dados.ultimaMensagemRemetenteId = eu.uid; // não conta duas vezes a mesma espera
  // A outra pessoa abriu um chat comigo (ou eu tinha recusado) e agora sou eu que escrevo: vale como aceitar. Vai na frente,
  // na mesma fila (sem esperar), porque as regras só deixam escrever depois de aceita.
  const dc = c?.dados || conversas.find((x) => x.id === conversaId)?.dados;
  if (aceitaAoEscrever(dc, eu.uid)) decidirSolicitacao(fb, eu.uid, conversaId, true).catch(() => {});
  const resumo = resumoMensagem(dados).slice(0, 120);
  // O resumo da conversa vai no MESMO envio da mensagem (22/12/2026; as regras conferem): se ela não pode sair (limite do
  // dia, bloqueio), a outra pessoa não recebe "mensagem nova" de uma mensagem que não existe.
  const refMsg = idFixo ? fb.doc(ref, "mensagens", idFixo) : fb.doc(fb.collection(ref, "mensagens")); // o mesmo id em todas as tentativas: nunca sai repetida
  const envio = comRitmo(fb, eu.uid, "msg", (lote) => {
    lote.set(refMsg, dados);
    lote.set(ref, {
      ultimaMensagem: resumo,
      ultimaMensagemRemetenteId: eu.uid,
      atualizadoEm: fb.serverTimestamp(),
      // Foto ou vídeo que terminou de subir com a conversa fechada não marca como lido o que chegou nesse meio tempo.
      ...(ativa?.id === conversaId && !escondida() ? { [campoLeitura(outroId)]: { [eu.uid]: fb.serverTimestamp() } } : {}),
      digitando: { [eu.uid]: null },
      ...(contexto ? { contexto } : {}),
      falaram: { [eu.uid]: true } // "já escreveu nesta conversa": libera avaliação e reclamação
    }, { merge: true });
    return refMsg.id;
  });
  ultimoDigitando = 0;
  // O aviso no celular da outra pessoa sai já (23/12/2026): sem isto ele espera o gatilho do banco, que leva alguns segundos
  // quando o servidor estava parado. O gatilho continua de reserva e o aviso sai uma vez só.
  if (!window.__hfSemAquecer) envio.then((mid) => mid && avisarMensagemJa(conversaId, mid)).catch(() => {});
  await envio;
  if (esperandoDesde) registrarTempoResposta(esperandoDesde);
}

// ======================================================
// Caixa de texto, "digitando..." e botão enviar/gravar
// ======================================================
const podeGravar = () => temGravadorNativo() || !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined";
// Sem Storage o áudio vai dentro da mensagem, então limitamos a duração.
const LIMITE_AUDIO_SEG = () => (storageFns ? 300 : 120);

// Teclado do celular: a conversa encolhe junto com a área visível (o campo nunca fica atrás do teclado).
// O "interactive-widget=resizes-content" do viewport já faz isso no Chrome; aqui é a reserva (Safari e afins).
// No app instalado (Android) o "100dvh" às vezes passa da área visível e o campo de mensagem ficava escondido
// embaixo da tela: a altura agora é sempre a da área que aparece de verdade (a menor entre a janela e a parte
// visível), e se mesmo assim o rodapé sair da tela, a conversa encolhe o que faltar.
if (window.visualViewport) {
  const vv = window.visualViewport;
  const raiz = document.documentElement.style;
  const acompanhar = () => {
    if (vv.scale > 1.05) return; // com zoom de pinça, não mexe
    const teclado = innerHeight - vv.height > 120;
    // Sem teclado, a página ocupa a janela inteira (igual às outras páginas, que vão até embaixo, por baixo da
    // faixa de gestos). Antes usava sempre a parte visível, que no Android "de ponta a ponta" deixa de fora a
    // faixa de gestos: o Mensagens ficava mais curto que as outras abas.
    const alt = Math.round(teclado ? vv.height : innerHeight);
    raiz.setProperty("--vv", alt + "px");
    if (teclado && (scrollY || vv.offsetTop)) scrollTo(0, 0);
    if (teclado && document.activeElement?.id === "texto" && (grudadoFim || pertoDoFim())) irParaFim();
    requestAnimationFrame(() => {
      const rod = $("rodapeConversa");
      if (!rod || rod.hidden || !document.body.classList.contains("chat-aberto")) return;
      const fora = rod.getBoundingClientRect().bottom - (teclado ? vv.height + vv.offsetTop : innerHeight);
      if (fora > 1) raiz.setProperty("--vv", Math.max(320, alt - Math.ceil(fora)) + "px");
    });
  };
  vv.addEventListener("resize", acompanhar);
  vv.addEventListener("scroll", acompanhar);
  addEventListener("resize", acompanhar);
  addEventListener("orientationchange", () => setTimeout(acompanhar, 300));
  addEventListener("pageshow", acompanhar);
  window.__hfMedirTela = acompanhar;
  acompanhar();
  // O campo cresce ao escrever várias linhas (ou a faixa de sugestões do teclado aparece depois): confere de novo se o
  // rodapé ainda cabe acima do teclado (antes só conferia quando a tela mudava de tamanho; 20/12/2026).
  try { const rod = document.getElementById("rodapeConversa"); if (rod && "ResizeObserver" in window) new ResizeObserver(() => acompanhar()).observe(rod); } catch {}
}
function ajustarAltura() {
  const t = $("texto");
  t.style.height = "42px";
  t.style.height = Math.min(t.scrollHeight, 140) + "px";
  salvarRascunho();
  atualizarBotaoEnviar();
}

function ehMicVazio() { return $("btnEnviar").classList.contains("mic") && !gravador; }
function atualizarBotaoEnviar() {
  const temConteudo = !!$("texto").value.trim() || !!anexo || !!cartaoPendente;
  const mic = !temConteudo && !gravador && podeGravar();
  $("btnEnviar").setAttribute("aria-label", gravador ? "Enviar áudio" : mic ? "Gravar mensagem de voz (segure para gravar)" : "Enviar");
  $("btnEnviar").classList.toggle("vazio", !temConteudo && !gravador);
  $("btnEnviar").classList.toggle("mic", mic);
  $("iconeEnviar")?.querySelector("use")?.setAttribute("href", mic || grav.modo === "segurando" || grav.toque ? "#i-mic" : "#i-enviar");
  // o microfone agora fica no botão redondo (como no WhatsApp); o pequeno só aparece se o navegador não grava
  $("btnAudio").hidden = true;
}

let ultimoDigitando = 0;
function avisarDigitando() {
  if (!ativa || porCriar.has(ativa.id) || !config.mostrarDigitando || restritos.has(ativa.outroId) || bloqueado(ativa.outroId)) return;
  const agora = Date.now();
  if (agora - ultimoDigitando < 3500) return;
  ultimoDigitando = agora;
  fb.setDoc(refConversa(ativa.id), { digitando: { [eu.uid]: fb.serverTimestamp() } }, { merge: true }).catch(() => {});
}

$("texto").addEventListener("input", () => { ajustarAltura(); if ($("texto").value.trim()) avisarDigitando(); agendarCorretor(); });
// Corretor (12/11/2026): enquanto escreve, se o corretor acha algo, aparece "Corrigir · N" acima do campo. Tocar abre a
// revisão (corretor-tela.js), com cada correção para aceitar ou não. "×" esconde até o texto mudar bastante.
let tCorretor = 0, corretorDispensado = "";
function agendarCorretor() {
  clearTimeout(tCorretor);
  tCorretor = setTimeout(pintarCorretor, 450);
}
function pintarCorretor() {
  const chip = $("chipCorretor"); if (!chip) return;
  const v = $("texto").value;
  const palavras = v.trim().split(/\s+/).filter(Boolean).length;
  if (!config.corretor || palavras < 2 || v.length > 2000 || (corretorDispensado && v.startsWith(corretorDispensado) && v.length - corretorDispensado.length < 12)) { chip.hidden = true; return; }
  if (corretorDispensado && !v.startsWith(corretorDispensado.slice(0, 8))) corretorDispensado = "";
  const r = corrigirTexto(v, { modo: "chat" });
  const n = r.total + r.sugestoes + r.desconhecidas.length;
  chip.hidden = !n;
  if (n) { $("chipCorretorN").textContent = String(n); chip.setAttribute("aria-label", `${n} ${n > 1 ? "correções" : "correção"} no texto: revisar`); }
}
// O dicionário (≈1 MB, guardado pelo service worker) só baixa quando a pessoa começa a escrever.
$("texto").addEventListener("focus", () => { if (config.corretor) carregarLexico().then((ok) => { if (ok) agendarCorretor(); }); }, { once: true });
$("chipCorretor")?.addEventListener("pointerdown", (e) => e.preventDefault()); // não tira o foco do campo (o teclado fica)
$("chipCorretor")?.addEventListener("click", async (e) => {
  const campo = $("texto");
  if (e.target.closest("#chipCorretorX")) { corretorDispensado = campo.value; $("chipCorretor").hidden = true; return; }
  const { revisarTexto } = await import("./corretor-tela.js?v=15");
  const novo = await revisarTexto(campo.value, { modo: "chat", titulo: "Revisar mensagem" });
  if (novo !== null && novo !== campo.value) { campo.value = novo; ajustarAltura(); }
  corretorDispensado = campo.value; $("chipCorretor").hidden = true;
  campo.focus({ preventScroll: true });
});
$("texto").addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey && config.enterEnvia && !e.isComposing) {
    e.preventDefault();
    enviar();
  }
});
$("texto").addEventListener("paste", (e) => {
  const arquivo = [...(e.clipboardData?.files || [])].find((f) => f.type.startsWith("image/"));
  if (!arquivo) return;
  e.preventDefault();
  const dt = new DataTransfer();
  dt.items.add(arquivo);
  $("inputArquivo").files = dt.files;
  $("inputArquivo").dispatchEvent(new Event("change"));
});
$("btnEnviar").addEventListener("click", () => enviar());
// Tocar em "enviar" não tira o foco do campo: no celular o teclado continua aberto
// (antes ele fechava e abria de novo a cada mensagem).
["pointerdown", "mousedown"].forEach((ev) => $("btnEnviar").addEventListener(ev, (e) => {
  if (document.activeElement === $("texto")) e.preventDefault();
}));
// ======================================================
// Áudio (20/12/2026, pedido do dono: "como o WhatsApp, no estilo da Help Floripa"):
// - com o campo vazio, o botão redondo vira microfone;
// - SEGURAR grava e soltar envia; deslizar para a esquerda cancela; deslizar para cima trava (mãos livres);
// - TOCAR (sem segurar) já começa travado, mais fácil para quem não consegue segurar;
// - travado: lixeira, pausa, onda ao vivo e enviar; pausado: ouvir o que gravou antes de mandar e continuar.
// Com Storage vai como arquivo; sem Storage vai dentro da mensagem (como antes). O áudio vai para a conversa em que
// a gravação COMEÇOU (antes, trocar de conversa no meio mandava para a outra).
// ======================================================
const MIN_AUDIO_MS = 700, SEGURAR_MS = 280, CANCELAR_PX = 110, TRAVAR_PX = 70;
const vibrar = (ms) => { try { navigator.userActivation?.hasBeenActive && navigator.vibrate?.(ms); } catch {} };
const tempoGravado = () => grav.acumulado + (grav.modo && grav.modo !== "pausado" ? Date.now() - grav.desde : 0);
const relogio = (ms) => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

function pintarGravacao() {
  const m = grav.modo || (grav.pedindo && grav.toque?.mostrar ? "segurando" : ""), el = $("gravacao"); // segurando: a barra aparece já, antes de o microfone abrir
  el.dataset.modo = m || "";
  $("gravacao").hidden = !m; $("caixaTexto").hidden = !!m;
  const gaveta = m === "travado" || m === "pausado";
  el.closest(".composer").classList.toggle("gaveta", gaveta);
  if (gaveta) { gravador?.fundo?.(); fecharPainelEmoji(); }
  $("gravTrava").hidden = m !== "segurando";
  $("gravPausa").hidden = !(m === "travado" || m === "pausado") || typeof gravador?.pause !== "function";
  $("gravPausa").setAttribute("aria-label", m === "pausado" ? "Continuar gravando" : "Pausar gravação");
  $("gravPausa").querySelector("use").setAttribute("href", m === "pausado" ? "#i-mic" : "#i-pausa");
  $("gravOuvir").hidden = m !== "pausado";
  $("cancelarGravacao").hidden = m === "segurando";
  $("gravacaoDica").hidden = m !== "segurando";
  $("btnEnviar").classList.toggle("gravando", m === "segurando");
  atualizarBotaoEnviar();
  app?.gravacao();
}

function amostrar() {
  if (grav.modo === "pausado") return;
  if (gravador?.nativo) { grav.niveis.push(gravador.nivel); if (grav.niveis.length > 3000) grav.niveis.shift(); return; }
  if (!grav.analisador) return;
  const dados = new Uint8Array(grav.analisador.fftSize);
  grav.analisador.getByteTimeDomainData(dados);
  let soma = 0; for (const v of dados) { const x = (v - 128) / 128; soma += x * x; }
  grav.niveis.push(Math.min(1, Math.sqrt(soma / dados.length) * 3.2));
  if (grav.niveis.length > 3000) grav.niveis.splice(0, grav.niveis.length - 3000);
}
function desenharOnda() {
  const cv = $("gravOnda"); if (!cv || cv.offsetParent === null) return;
  const dpr = devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const g = cv.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
  const cor = getComputedStyle(cv).color, passo = 4, larg = 2.4, n = Math.floor(w / passo);
  let lista = grav.niveis;
  if (grav.modo === "pausado") { // tudo o que foi gravado, espremido na largura, com o que já tocou na prévia aceso
    const out = []; for (let i = 0; i < n; i++) { const a = Math.floor(i * lista.length / n), b = Math.max(a + 1, Math.floor((i + 1) * lista.length / n)); let mx = 0; for (let j = a; j < b; j++) mx = Math.max(mx, lista[j] || 0); out.push(mx); }
    lista = out;
  } else lista = lista.slice(-n);
  const tocado = grav.previa && grav.previa.duration ? grav.previa.currentTime / grav.previa.duration : 0;
  const x0 = w - lista.length * passo;
  lista.forEach((v, i) => {
    const alt = Math.max(3, v * (h - 4));
    g.globalAlpha = grav.modo === "pausado" ? (i / lista.length <= tocado && tocado > 0 ? 1 : .45) : .5 + v * .5;
    g.fillStyle = cor;
    const x = (grav.modo === "pausado" ? 0 : x0) + i * passo, y = (h - alt) / 2;
    g.beginPath(); g.roundRect ? g.roundRect(x, y, larg, alt, 1.2) : g.rect(x, y, larg, alt); g.fill();
  });
  g.globalAlpha = 1;
}
function laco() {
  grav.raf = 0; if (!grav.modo) return;
  const agora = performance.now();
  if (agora - grav.amostra > 70) { grav.amostra = agora; amostrar(); }
  desenharOnda();
  $("gravacaoTempo").textContent = relogio(grav.modo === "pausado" && grav.previa && !grav.previa.paused ? grav.previa.currentTime * 1000 : tempoGravado());
  grav.raf = requestAnimationFrame(laco);
}

async function iniciarGravacao(modo = "travado") {
  if (gravador || grav.modo || grav.pedindo) return; // já gravando ou esperando a permissão (2 toques abriam 2 microfones)
  if (!ativa) return;
  if (emailPendente(eu)) { mostrarAvisoEmail(eu); toast(MSG_EMAIL); return; }
  grav.conv = ativa.id;
  let stream = null, nativo = null;
  grav.pedindo = true;
  try {
    nativo = await gravarNativo({ limiteMs: LIMITE_AUDIO_SEG() * 1000, aoPausar: pausouSozinho });
    if (!nativo) stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  } catch (e) {
    grav.conv = null; grav.toque = null; grav.pedindo = false; soltarArrasto(); pintarGravacao();
    toast(e?.code === "ligacao" ? "Termine a ligação para gravar um áudio." : "Permita o uso do microfone para gravar áudio.");
    return;
  } finally { grav.pedindo = false; }
  // Já deslizou para cancelar enquanto o microfone abria.
  if (grav.cancelou) { grav.cancelou = false; stream?.getTracks().forEach((t) => t.stop()); nativo?.descartar(); grav.conv = null; soltarArrasto(); pintarGravacao(); return; }
  // A pessoa soltou o dedo enquanto o celular perguntava a permissão: começa travado (não perde o toque).
  if (modo === "segurando" && !grav.toque) modo = "travado";
  if (!ativa || ativa.id !== grav.conv) { stream?.getTracks().forEach((t) => t.stop()); nativo?.descartar(); grav.conv = null; grav.toque = null; soltarArrasto(); pintarGravacao(); return; }
  partes = []; descartar = false; grav.stream = stream; grav.niveis = []; grav.acumulado = 0; grav.desde = Date.now();
  if (nativo) gravador = nativo;
  else try { gravador = new MediaRecorder(stream, storageFns ? undefined : { audioBitsPerSecond: 16000 }); }
  catch { gravador = new MediaRecorder(stream); }
  if (stream) try {
    const AC = window.AudioContext || window.webkitAudioContext;
    grav.ctx = new AC(); grav.analisador = grav.ctx.createAnalyser(); grav.analisador.fftSize = 1024;
    grav.ctx.createMediaStreamSource(stream).connect(grav.analisador);
  } catch { grav.ctx = null; grav.analisador = null; }
  const conversaId = grav.conv;
  gravador.ondataavailable = (e) => { if (e.data.size) partes.push(e.data); };
  gravador.onstop = () => terminarGravacao(conversaId, gravador?.mimeType || "audio/webm");
  gravador.start?.(1000);
  grav.modo = modo; vibrar(25);
  pintarGravacao();
  clearInterval(timerGravacao);
  timerGravacao = setInterval(() => { if (grav.modo && grav.modo !== "pausado" && tempoGravado() >= LIMITE_AUDIO_SEG() * 1000) pararGravacao(true); }, 250);
  if (!grav.raf) grav.raf = requestAnimationFrame(laco);
}

// O celular pausou por conta própria: chegou no limite de tempo ou outro app tomou o som (uma ligação do chip). Nada se perde.
function pausouSozinho(ms, motivo) {
  if (!grav.modo || grav.modo === "pausado") return;
  if (ms) grav.acumulado = ms;
  grav.toque = null; grav.modo = "pausado"; soltarArrasto(); pintarGravacao();
  toast(motivo === "limite" ? "Tempo máximo. Envie ou descarte o áudio." : "A gravação foi pausada.");
}

async function terminarGravacao(conversaId, tipo) {
  const longo = grav.acumulado;
  grav.stream?.getTracks().forEach((t) => t.stop());
  try { grav.ctx?.close(); } catch {}
  pararPrevia(); if (grav.previaUrl) { URL.revokeObjectURL(grav.previaUrl); grav.previaUrl = ""; }
  clearInterval(timerGravacao); cancelAnimationFrame(grav.raf);
  Object.assign(grav, { modo: "", conv: null, stream: null, ctx: null, analisador: null, raf: 0, toque: null, previa: null });
  gravador = null;
  soltarArrasto();
  pintarGravacao();
  if (descartar || !partes.length) return;
  if (longo < MIN_AUDIO_MS) { toast("Segure o microfone para gravar e solte para enviar."); return; }
  const blob = new Blob(partes, { type: tipo });
  const ext = tipo.includes("ogg") ? "ogg" : tipo.includes("mp4") ? "m4a" : "webm";
  mandarMidias(conversaId, [{ blob, dados: { remetenteId: eu.uid, texto: "", tipoArquivo: "audio", nomeArquivo: "audio" }, subir: async () => {
    if (storageFns) {
      try { return await enviarParaStorage(blob, ext, conversaId); }
      catch (e) { if (blob.size > 640000) throw e; console.warn("Storage indisponível, o áudio vai na mensagem:", e); }
    }
    const url = await new Promise((ok, falha) => {
      const leitor = new FileReader();
      leitor.onload = () => ok(leitor.result);
      leitor.onerror = () => falha(new Error("Não foi possível ler o áudio."));
      leitor.readAsDataURL(blob);
    });
    if (url.length > 900000) throw new Error("Áudio longo demais. Grave até 2 minutos.");
    return url;
  } }]);
}

function pararGravacao(enviarAudio) {
  if (!gravador || gravador.state === "inactive") return; // já mandou enviar: voltar para a lista em seguida não descarta
  if (grav.modo && grav.modo !== "pausado") grav.acumulado += Date.now() - grav.desde;
  grav.modo = grav.modo === "pausado" ? "pausado" : grav.modo;
  descartar = !enviarAudio;
  if (!enviarAudio) vibrar([20, 40, 20]);
  if (gravador.nativo) { if (enviarAudio) gravador.stop(); else gravador.descartar(); return; }
  try { gravador.state === "paused" && gravador.resume(); } catch {}
  try { gravador.stop(); } catch { terminarGravacao(grav.conv, "audio/webm"); }
}

function soltarArrasto() { const s = document.querySelector(".composer").style; ["--arrasto", "--sobe", "--some"].forEach((k) => s.removeProperty(k)); }
function pararPrevia() { try { grav.previa?.pause(); } catch {} $("gravOuvir")?.querySelector("use")?.setAttribute("href", "#i-play"); }
function pausarOuContinuar() {
  if (!gravador) return;
  if (grav.modo === "travado") {
    try { gravador.pause(); } catch { return; }
    grav.acumulado += Date.now() - grav.desde; grav.modo = "pausado";
    try { gravador.requestData(); } catch {}
  } else if (grav.modo === "pausado") {
    pararPrevia(); if (grav.previaUrl) { URL.revokeObjectURL(grav.previaUrl); grav.previaUrl = ""; } grav.previa = null;
    try { gravador.resume(); } catch { return; }
    grav.desde = Date.now(); grav.modo = "travado";
  }
  vibrar(15); pintarGravacao();
}
async function ouvirPrevia() {
  if (grav.modo !== "pausado") return;
  if (grav.previa && !grav.previa.paused) { pararPrevia(); return; }
  if (!grav.previa) {
    const g = gravador;
    let blob;
    try { blob = g.previa ? await g.previa() : (await new Promise((r) => setTimeout(r, 60)), new Blob(partes, { type: g.mimeType || "audio/webm" })); } // o pedaço do requestData chega logo depois da pausa
    catch { toast("Não foi possível tocar a prévia."); return; }
    if (grav.modo !== "pausado" || gravador !== g || grav.previa) return; // enviou, descartou ou continuou enquanto lia
    grav.previaUrl = URL.createObjectURL(blob);
    grav.previa = new Audio(grav.previaUrl);
    grav.previa.addEventListener("ended", pararPrevia);
  }
  try { await grav.previa.play(); $("gravOuvir").querySelector("use").setAttribute("href", "#i-pausa"); }
  catch { toast("Não foi possível tocar a prévia."); }
}
$("cancelarGravacao").addEventListener("click", () => pararGravacao(false));
$("gravPausa").addEventListener("click", pausarOuContinuar);
// "Voltar" do celular com a gavetinha aberta: pergunta antes de jogar fora (saía da conversa e o áudio se perdia).
document.querySelector(".composer").addEventListener("keydown", async (e) => {
  if (e.key !== "Escape" || !grav.modo) return;
  e.preventDefault(); e.stopPropagation();
  if (tempoGravado() < 3000) { pararGravacao(false); return; }
  if (grav.modo === "travado") pausarOuContinuar();
  if (await confirmarHF({ titulo: "Descartar o áudio?", texto: `São ${relogio(tempoGravado())} de gravação. Continuando, ele fica pausado aqui para você ouvir e enviar.`, ok: "Descartar", cancelar: "Continuar", icone: "lixo" })) pararGravacao(false);
});
// Arrastar a gavetinha para baixo ou para a esquerda = descartar. Só vale ao soltar: voltando o dedo, nada acontece.
(() => {
  // Começa em qualquer lugar, também em cima dos botões e do Enviar (23/12/2026: era de lá que o dono puxava, e nada
  // acontecia). Mexeu o dedo = é arrasto, e o botão embaixo dele não conta como tocado.
  const g = $("gravacao"), cx = g.closest(".composer"), PX = 84;
  let a = null, engolir = 0;
  cx.addEventListener("pointerdown", (e) => {
    if (e.button > 0 || !cx.classList.contains("gaveta") || !grav.modo) return;
    a = { id: e.pointerId, x: e.clientX, y: e.clientY, d: 0 };
  });
  cx.addEventListener("click", (e) => { if (Date.now() < engolir) { engolir = 0; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  cx.addEventListener("pointermove", (e) => {
    if (!a || a.id !== e.pointerId) return;
    const dx = Math.max(0, a.x - e.clientX), dy = Math.max(0, e.clientY - a.y), lado = dx > dy;
    a.d = Math.max(dx, dy);
    if (a.d < 10 && !a.ativo) return;
    if (!a.ativo) { a.ativo = true; try { cx.setPointerCapture(e.pointerId); } catch {} }
    const cp = g.parentElement, sai = a.d >= PX;
    cp.style.transition = "none"; cp.style.transform = lado ? `translateX(${-Math.min(dx * .7, 120)}px)` : `translateY(${Math.min(dy * .15, 12)}px)`; cp.style.opacity = String(Math.max(.75, 1 - a.d / 500));
    if (g.classList.contains("sai") !== sai) { g.classList.toggle("sai", sai); if (sai) vibrar(20); }
    $("gravAviso").textContent = sai ? "Solte para descartar" : "Arraste para descartar";
    g.classList.add("arrastando");
  });
  const soltar = (e) => {
    if (!a || a.id !== e.pointerId) return;
    const sai = a.d >= PX && e.type === "pointerup"; if (a.ativo) engolir = Date.now() + 400; a = null;
    const cp = g.parentElement; cp.style.transition = ""; cp.style.transform = ""; cp.style.opacity = "";
    g.classList.remove("sai", "arrastando");
    if (sai) pararGravacao(false);
  };
  cx.addEventListener("pointerup", soltar); cx.addEventListener("pointercancel", soltar);
})();
$("gravOuvir").addEventListener("click", ouvirPrevia);
$("btnAudio").addEventListener("click", () => { if (!gravador) iniciarGravacao("travado"); });

// Segurar o botão redondo (campo vazio = microfone).
(() => {
  const bt = $("btnEnviar");
  const ehMic = () => bt.classList.contains("vazio") && podeGravar() && !grav.modo;
  bt.addEventListener("pointerdown", (e) => {
    if (e.button > 0 || !ehMic()) return;
    e.preventDefault();
    if (Date.now() - enviouEm < 500) { grav.engolir = Date.now() + 700; return; }
    try { bt.setPointerCapture(e.pointerId); } catch {}
    grav.toque = { id: e.pointerId, x: e.clientX, y: e.clientY, em: Date.now() };
    grav.engolir = Date.now() + 1500; // o "click" que vem depois de soltar não pode enviar o áudio que acabou de começar
    const t = grav.toque;
    iniciarGravacao("segurando");
    setTimeout(() => { if (grav.toque === t && grav.pedindo) { t.mostrar = true; pintarGravacao(); } }, 160);
  });
  bt.addEventListener("pointermove", (e) => {
    const t = grav.toque; if (!t || t.id !== e.pointerId || !(grav.modo === "segurando" || grav.pedindo)) return;
    const dx = Math.min(0, e.clientX - t.x), dy = Math.min(0, e.clientY - t.y);
    // O microfone acompanha o dedo: para o lado (cancelar) ou para cima (travar), um de cada vez.
    const lado = -dx > -dy;
    const cx = bt.closest(".composer");
    cx.style.setProperty("--arrasto", `${lado ? Math.max(-CANCELAR_PX, dx) : 0}px`);
    cx.style.setProperty("--sobe", `${lado ? 0 : Math.max(-TRAVAR_PX, dy)}px`);
    cx.style.setProperty("--some", String(lado ? Math.max(0, 1 + dx / CANCELAR_PX) : 1));
    $("gravTrava").style.setProperty("--subida", `${Math.max(-TRAVAR_PX, dy)}px`);
    $("gravTrava").classList.toggle("quase", -dy > TRAVAR_PX * .6);
    if (-dx >= CANCELAR_PX) { grav.toque = null; if (grav.pedindo) { grav.cancelou = true; soltarArrasto(); pintarGravacao(); vibrar([20, 40, 20]); } else pararGravacao(false); }
    else if (grav.pedindo) return; // travar só depois de o microfone abrir
    else if (-dy >= TRAVAR_PX) { grav.toque = null; grav.modo = "travado"; vibrar(20); soltarArrasto(); pintarGravacao(); }
  });
  const soltar = (e) => {
    const t = grav.toque; if (!t || t.id !== e.pointerId) return;
    grav.toque = null;
    $("gravTrava").style.removeProperty("--subida"); $("gravTrava").classList.remove("quase");
    soltarArrasto();
    if (grav.pedindo) pintarGravacao();
    if (grav.modo !== "segurando") return; // ainda pedindo a permissão: o iniciar decide (vira travado)
    if (e.type === "pointercancel" || Date.now() - t.em < SEGURAR_MS) { grav.modo = "travado"; pintarGravacao(); return; }
    pararGravacao(true);
  };
  bt.addEventListener("pointerup", soltar);
  bt.addEventListener("pointercancel", soltar);
  bt.addEventListener("click", (e) => {
    if (grav.toque || grav.modo === "segurando" || (grav.engolir && Date.now() < grav.engolir)) { grav.engolir = 0; e.stopImmediatePropagation(); }
  }, true);
  bt.addEventListener("contextmenu", (e) => { if (grav.modo) e.preventDefault(); });
})();
addEventListener("pagehide", (e) => { if (!e.persisted && gravador?.nativo) { try { gravador.descartar(); } catch {} } }); // a página que ia enviar acabou
// Saiu da conversa (ou a página sumiu segurando): grava travado não se perde; trocar de conversa descarta.
document.addEventListener("visibilitychange", () => { if (document.hidden && grav.modo === "segurando") { grav.toque = null; grav.modo = "travado"; pintarGravacao(); } });

// ======================================================
// Pesquisa dentro da conversa
// ======================================================
let achados = [], achadoAtual = -1;
function abrirBuscaChat() {
  if (noApp()) { app.buscar(); return; }
  $("buscaChat").hidden = false;
  $("buscaChatInput").focus();
}
function fecharBuscaChat() {
  $("buscaChat").hidden = true;
  $("buscaChatInput").value = "";
  document.querySelectorAll(".bolha.achada").forEach((b) => b.classList.remove("achada", "atual"));
  achados = []; achadoAtual = -1;
  $("buscaChatContador").textContent = "";
}
// Procura no texto da mensagem (sem acento, sem a hora) e nos dados dos cartões que aparecem na conversa.
function executarBuscaChat(rolar = true) {
  const termo = semAcento($("buscaChatInput").value.trim());
  const idAtual = achados[achadoAtual]?.closest(".linha-msg")?.dataset.id;
  document.querySelectorAll(".bolha.achada").forEach((b) => b.classList.remove("achada", "atual"));
  achados = [];
  if (termo) {
    const textos = new Map(mensagens.map((m) => [m.id, m.apagada ? "" : semAcento(limparTexto(m.texto || ""))]));
    document.querySelectorAll(".linha-msg").forEach((linha) => { if ((textos.get(linha.dataset.id) || "").includes(termo)) achados.push(linha.querySelector(".bolha")); });
  }
  achados.forEach((b) => b.classList.add("achada"));
  const mesmo = achados.findIndex((b) => b.closest(".linha-msg").dataset.id === idAtual);
  if (rolar) achadoAtual = achados.length - 1;
  else achadoAtual = mesmo >= 0 ? mesmo : Math.min(achadoAtual, achados.length - 1);
  mostrarAchado(rolar);
}
function mostrarAchado(rolar = true) {
  document.querySelectorAll(".bolha.atual").forEach((b) => b.classList.remove("atual"));
  const termo = $("buscaChatInput").value.trim();
  $("buscaChatContador").textContent = termo ? (achados.length ? `${achadoAtual + 1} de ${achados.length}` : "0 de 0") : "";
  const alvo = achados[achadoAtual];
  if (alvo) {
    alvo.classList.add("atual");
    if (rolar) alvo.scrollIntoView({ block: "center", behavior: "smooth" });
  }
}
async function passoBusca(delta) {
  // Chegou na mais antiga das que estão na tela (ou não achou nenhuma): continua nas mensagens anteriores.
  if (temMaisMsgs && $("buscaChatInput").value.trim() && (!achados.length || (delta < 0 && achadoAtual === 0))) return buscarNasAntigas();
  if (!achados.length) return;
  achadoAtual = (achadoAtual + delta + achados.length) % achados.length;
  mostrarAchado();
}
let buscandoAntigas = false;
async function buscarNasAntigas() {
  if (buscandoAntigas || !ativa) return;
  buscandoAntigas = true;
  const conv = ativa.id, termo = $("buscaChatInput").value, antes = achados.length;
  const vale = () => ativa?.id === conv && !$("buscaChat").hidden && $("buscaChatInput").value === termo;
  $("buscaChatContador").textContent = "Procurando...";
  try {
    // Até 1.000 mensagens por toque; tocar de novo continua de onde parou.
    for (let i = 0; i < 5 && temMaisMsgs && vale() && achados.length === antes; i++) {
      const chegou = new Promise((r) => { aoCarregarMsgs = () => r(true); });
      carregarAnteriores();
      if (!(await Promise.race([chegou, new Promise((r) => setTimeout(() => r(false), 10000))]))) break;
    }
  } finally { buscandoAntigas = false; }
  if (!vale()) return;
  if (achados.length > antes) achadoAtual = achados.length - antes - 1; // a mais recente das que acabou de achar
  else toast(temMaisMsgs ? "Nada nas mensagens que carreguei. Toque de novo para procurar mais atrás." : "Nada nas mensagens anteriores.");
  mostrarAchado();
}
$("buscaChatInput").addEventListener("input", () => executarBuscaChat(true));
$("buscaChatInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter") { e.preventDefault(); passoBusca(e.shiftKey ? 1 : -1); }
  if (e.key === "Escape") fecharBuscaChat();
});
$("buscaAnterior").addEventListener("click", () => passoBusca(-1));
$("buscaProxima").addEventListener("click", () => passoBusca(1));
$("buscaFechar").addEventListener("click", fecharBuscaChat);
$("btnBuscarNaConversa").addEventListener("click", () => ($("buscaChat").hidden ? abrirBuscaChat() : fecharBuscaChat()));

// ---------- ligações de voz e vídeo (chamadas.js) ----------
// Liga para a pessoa da conversa aberta; quando acaba, fica um cartão na conversa ("Ligação de voz · 3 min",
// "Chamada de vídeo perdida"). Quem recebe vê a tela de chamada em qualquer página (firebase.js → ouvirChamadas).
async function fazerLigacao(modo) {
  if (!ativa?.outroId) return;
  if (bloqueios.meus.has(ativa.outroId) || bloqueios.deles?.has?.(ativa.outroId)) { toast("Não é possível ligar para esta pessoa."); return; }
  const conv = ativa.id;
  const { ligar } = await import("./chamadas.js?v=48");
  const r = await ligar({ para: ativa.outroId, nome: ativa.nome, foto: ativa.foto, conv, tipo: modo });
  if (r.status === "erro") { toast(r.erro); return; }
  if (r.status === "cruzada") return; // a pessoa ligou ao mesmo tempo: vale a ligação dela, e o cartão também
  try {
    await publicarCartaoChamada(conv, { modo, resultado: r.status, duracao: r.duracaoSeg || 0 }, r.idNativa);
    if (r.idNativa) (await import("./chamadas.js?v=48")).nativaCartaoFeito(r.idNativa);
  } catch (e) { console.warn("[Chamada] cartão", e); }
}
// Um cartão por ligação: o id da mensagem é o da chamada. O app guarda o resultado até a página confirmar que escreveu; se ela
// caía no meio, o mesmo cartão entrava de novo horas depois (23/12/2026: "Chamada de vídeo · 2 min 06 s" às 00:45 e às 10:00).
async function publicarCartaoChamada(conv, { modo, resultado, duracao }, idChamada) {
  const idMsg = idChamada ? "cham_" + idChamada : "";
  if (idMsg) {
    // Já está aqui, na tela ou na cópia do aparelho.
    const ref = fb.doc(refConversa(conv), "mensagens", idMsg);
    if (brutas.some((m) => m.id === idMsg) || (await fb.getDocFromCache(ref).catch(() => null))?.exists()) return;
    // Sem resposta do servidor NÃO é "não existe": fica pendente e a próxima passada confere.
    if ((await comPrazo(fb.getDocFromServer(ref), 10000)).exists()) return;
  }
  await publicarMensagem(conv, { remetenteId: eu.uid, texto: "", criadoEm: fb.serverTimestamp(), tipoArquivo: "cartao", cartao: { tipo: "chamada", modo, resultado, duracao } }, idMsg);
}
// Ligação feita pelo app que terminou com outra página aberta: o cartão que faltou entra agora.
async function cartoesDeLigacoesNativas() {
  if (window.top !== window && !window.__hfShell && !window.parent?.__hfShell) return;
  const { cartoesPendentesNativa } = await import("./chamadas.js?v=48");
  await cartoesPendentesNativa(eu?.uid, (p) => publicarCartaoChamada(p.conv, { modo: p.modo === "video" ? "video" : "audio", resultado: String(p.status || "encerrada"), duracao: Number(p.duracaoSeg) || 0 }, p.id));
}
$("btnLigar").addEventListener("click", () => fazerLigacao("audio"));
$("btnVideo").addEventListener("click", () => fazerLigacao("video"));
// ---------- Registro de chamadas (aba Chamadas) ----------
// Lê chamadas/{id} em que a pessoa ligou (de) ou recebeu (para). Com o índice (de/para + criadoEm) vêm as 50 mais
// recentes de cada lado; sem ele, lê sem ordem e ordena aqui. "Limpar" e "tirar do registro" ficam no aparelho; o "já vi" é da conta.
// Tela (09/11/2026): Nova chamada, filtros Todas · Perdidas · Recebidas · Feitas com contagem, busca por nome, ligações
// seguidas da mesma pessoa juntas numa linha ("Ana (3)"), e tocar na linha abre o histórico com aquela pessoa
// (Mensagem · Voz · Vídeo, cada ligação com hora e duração e o tempo total em ligação).
let chamadasLidas = null, soPerdidas = false, buscaChamadas = "";
const chaveCham = () => `hf-chamadas-${eu?.uid}`;
const lerCfgCham = () => { try { return JSON.parse(localStorage.getItem(chaveCham()) || "{}"); } catch { return {}; } };
const gravarCfgCham = (x) => { try { localStorage.setItem(chaveCham(), JSON.stringify({ ...lerCfgCham(), ...x })); } catch {} };
// Duração pela sinalização (aceitaEm → fimEm): a mesma para os dois lados.
function situacaoChamada(c) {
  const saiu = c.de === eu.uid, falou = !!c.aceitaEm;
  const dur = falou && c.fimEm ? Math.max(0, Math.round((ms(c.fimEm) - ms(c.aceitaEm)) / 1000)) : 0;
  const resultado = falou ? (c.status === "aceita" ? "aceita" : "encerrada") : c.status;
  return { saiu, dur, ...descreverChamada({ modo: c.tipo, resultado, duracao: dur, saiu }) };
}
const outroDa = (c) => (c.de === eu.uid ? c.para : c.de);
function chamadasVisiveis(lista = chamadasLidas || []) {
  const cfg = lerCfgCham(), tirados = cfg.tirados || {};
  return lista.filter((c) => ms(c.criadoEm) > (cfg.limpo || 0) && ms(c.criadoEm) > (tirados[outroDa(c)] || 0));
}
// "Já vi" (22/12/2026): até quando a pessoa viu as chamadas. Vale o mais recente entre este aparelho e a conta
// (usuarios.chamadasVisto), e perdida com mais de 3 dias nunca conta como nova: antes, app novo ou outro celular mostrava
// perdidas de semanas atrás. É a hora da ligação (do servidor), não a do relógio do aparelho.
const NOVA_MAX_MS = 3 * 86400000;
const vistoChamadas = () => Math.max(Number(lerCfgCham().visto) || 0, Date.now() - NOVA_MAX_MS);
// Congelado ao ENTRAR na aba: trocar de filtro ou buscar não apaga os números; eles somem na próxima visita.
let vistoVisita = null;
function marcarChamadasVistas() {
  if (!chamadasLidas || escondida()) return;
  const ate = Math.max(0, ...chamadasLidas.filter((c) => !tocando(c)).map((c) => ms(c.criadoEm)));
  if (!ate || ate <= (Number(lerCfgCham().visto) || 0)) return;
  gravarCfgCham({ visto: ate });
  fb.updateDoc(fb.doc(fb.db, "usuarios", eu.uid), { chamadasVisto: ate }).catch(() => {});
}
const tocando = (c) => c.status === "chamando" && Date.now() - ms(c.criadoEm) < 60000; // ainda não é perdida
const novaPerdida = (c, visto) => !tocando(c) && c.de !== eu.uid && ms(c.criadoEm) > visto && situacaoChamada(c).perdida;
// Fora da aba, o número dela sai de uma leitura curta: só as recebidas depois do "já vi" (nada novo = 1 leitura).
let recebidasNovas = [], conferiuCham = 0;
function perdidasNovas() {
  const visto = vistoChamadas(), ids = new Set();
  return chamadasVisiveis([...recebidasNovas, ...(chamadasLidas || [])]).filter((c) => !ids.has(c.id) && ids.add(c.id) && novaPerdida(c, visto)).length;
}
async function conferirPerdidas() {
  if (!eu || escondida() || Date.now() - conferiuCham < 60000) return;
  conferiuCham = Date.now();
  try {
    const r = await fb.getDocs(fb.query(fb.collection(fb.db, "chamadas"), fb.where("para", "==", eu.uid),
      fb.where("criadoEm", ">", new Date(vistoChamadas())), fb.orderBy("criadoEm", "desc"), fb.limit(30)));
    recebidasNovas = r.docs.map((d) => enxuta(d.data({ serverTimestamps: "estimate" }), d.id));
  } catch { return; } // sem o índice ou sem internet: fica sem o número, como antes
  if (chamadasLidas) {
    const ids = new Set(recebidasNovas.map((c) => c.id));
    chamadasLidas = [...recebidasNovas, ...chamadasLidas.filter((c) => !ids.has(c.id))].sort((x, y) => ms(y.criadoEm) - ms(x.criadoEm));
  }
  if (modo === "chamadas") { if (chamadasLidas) renderizarChamadas(false).catch(() => {}); } else pintarModos();
}
// De volta à tela (outra aba da rede, outro app): confere de novo; com a aba Chamadas aberta, é uma nova visita.
function voltouAsChamadas() {
  if (escondida() || !eu) return;
  if (modo === "chamadas" && Date.now() - conferiuCham >= 60000) vistoVisita = vistoChamadas();
  conferirPerdidas();
}
document.addEventListener("visibilitychange", voltouAsChamadas);
addEventListener("hf:gaveta", voltouAsChamadas);
addEventListener("hf:chamada-fim", () => setTimeout(() => { conferiuCham = 0; conferirPerdidas(); }, 1500));
// A lista de chamadas fica guardada no aparelho (22/12/2026): a aba abre na hora e o servidor só manda o que mudou desde a
// última (antes eram até 100 leituras, e espera, a cada visita). Uma vez por dia lê tudo de novo.
const MAX_CHAM = 120, CHAM_CHEIO_MS = 86400000;
let chamCheioEm = 0, chamIncerta = false; // incerta: o servidor não respondeu, a lista pode estar incompleta
const enxuta = (d, id) => { const c = { id }; ["de", "para", "conv", "tipo", "status", "criadoEm", "aceitaEm", "fimEm", "encerradaPor"].forEach((k) => { if (d[k] !== undefined) c[k] = d[k]; }); return c; };
const guardarChamadas = () => guardarLista("cham", eu.uid, () => (chamadasLidas && window.firebaseAuth?.currentUser?.uid === eu.uid ? { itens: chamadasLidas, cheioEm: chamCheioEm } : null));
function lerChamadasGuardadas() {
  const g = lerLista("cham", eu.uid, fb.Timestamp);
  if (Array.isArray(g?.itens)) { chamadasLidas = g.itens; chamCheioEm = Number(g.cheioEm) || 0; }
}
// Desde quando reler: 2 h antes da mais nova, ou desde a ligação que ficou sem fim (ainda tocando ou em andamento).
function chamadasDesde() {
  if (!chamadasLidas?.length || Math.abs(Date.now() - chamCheioEm) > CHAM_CHEIO_MS) return 0;
  const semFim = chamadasLidas.filter((c) => c.status === "chamando" || (c.status === "aceita" && !c.fimEm)).map((c) => ms(c.criadoEm)).filter((t) => t > Date.now() - CHAM_CHEIO_MS);
  return Math.min(ms(chamadasLidas[0].criadoEm) - 2 * 36e5, ...semFim.map((t) => t - 1000));
}
async function lerChamadas() {
  const col = fb.collection(fb.db, "chamadas"), desde = chamadasDesde();
  const completa = !desde; let certo = true;
  const lado = async (campo) => {
    const minhas = fb.where(campo, "==", eu.uid);
    try {
      const s = await fb.getDocs(fb.query(col, minhas, ...(desde ? [fb.where("criadoEm", ">", new Date(desde))] : []), fb.orderBy("criadoEm", "desc"), fb.limit(50)));
      if (s.metadata.fromCache) certo = false;
      return s.docs;
    } catch (e) {
      if (e?.code === "permission-denied") return [];
      try { const s = await fb.getDocs(fb.query(col, minhas, fb.limit(150))); if (s.metadata.fromCache) certo = false; return s.docs; } catch { certo = false; return []; }
    }
  };
  const [a, b] = await Promise.all([lado("de"), lado("para")]);
  const juntas = new Map();
  // Leitura completa do servidor vale sozinha; a parcial (ou sem internet) entra por cima do que já estava aqui.
  if (!completa || !certo) (chamadasLidas || []).forEach((c) => juntas.set(c.id, c));
  [...a, ...b].forEach((d) => juntas.set(d.id, enxuta(d.data({ serverTimestamps: "estimate" }), d.id)));
  chamadasLidas = [...juntas.values()].sort((x, y) => ms(y.criadoEm) - ms(x.criadoEm)).slice(0, MAX_CHAM);
  chamIncerta = !certo;
  if (completa && certo) chamCheioEm = Date.now();
  if (chamCheioEm) guardarChamadas();
  return chamadasLidas;
}
// Nome e foto de quem está na ligação: da conversa (já carregada) ou do perfil público.
function pessoaDaChamada(c) {
  const conv = conversas.find((x) => x.id === c.conv) || conversas.find((x) => x.outroId === outroDa(c));
  return { uid: outroDa(c), conv, nome: conv?.nome || "", foto: conv?.foto || "" };
}
async function completarNomes(itens) {
  const faltam = [...new Set(itens.map((c) => pessoaDaChamada(c)).filter((p) => !p.nome).map((p) => p.uid))];
  await perfisDaLista(faltam);
  const lidos = await Promise.all(faltam.map((u) => perfilConhecido(u).then((p) => [u, p]).catch(() => [u, {}])));
  return new Map(lidos);
}
const cronometro = (seg) => {
  const t = Math.max(0, Math.round(Number(seg) || 0)), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), x = String(t % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${x}` : `${m}:${x}`;
};
const diaDaChamada = (t) => { const d = new Date(t), hoje = new Date(), ontem = new Date(); ontem.setDate(hoje.getDate() - 1); return mesmoDia(d, hoje) ? "Hoje" : mesmoDia(d, ontem) ? "Ontem" : d.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" }); };
function setaChamada(sit) {
  const seta = document.createElementNS("http://www.w3.org/2000/svg", "svg"); seta.setAttribute("viewBox", "0 0 24 24");
  seta.setAttribute("class", "rc-seta " + (sit.perdida ? "perdida" : sit.saiu ? "saiu" : "entrou")); seta.setAttribute("aria-hidden", "true");
  seta.innerHTML = sit.saiu ? '<path d="M7 17L17 7M9 7h8v8"/>' : '<path d="M17 7L7 17M15 17H7V9"/>';
  return seta;
}
// Liga para a pessoa (abre a conversa e chama): da lista, do histórico e da Nova chamada.
async function ligarPara(convId, tipo) {
  if (!convId) { toast("Converse com a pessoa antes de ligar."); return; }
  await abrirConversa(convId);
  fazerLigacao(tipo === "video" ? "video" : "audio");
}
function botaoLigar(tipo, nome, convId, outro, cls = "rc-ligar") {
  const bt = elm("button", cls); bt.type = "button"; bt.appendChild(usar(tipo === "video" ? "videochamada" : "telefone", "i"));
  bt.setAttribute("aria-label", `${tipo === "video" ? "Chamada de vídeo" : "Chamada de voz"} para ${nome || "esta pessoa"}`);
  bt.disabled = !convId || bloqueado(outro);
  bt.addEventListener("click", (e) => { e.stopPropagation(); ligarPara(convId, tipo); });
  return bt;
}
// Ao trocar para Chamadas a lista de conversas some NA HORA (antes ficava alguns segundos até o servidor responder):
// com chamadas já lidas, desenha com elas primeiro e depois atualiza; sem elas, mostra o esqueleto.
let geracaoCham = 0;
async function renderizarChamadas(ler = true) {
  const lista = $("listaConversas");
  const minha = ler ? ++geracaoCham : geracaoCham;
  if (ler) {
    if (chamadasLidas) renderizarChamadas(false).catch(() => {});
    else {
      const esq = elm("div", "rc-esqueleto"); for (let i = 0; i < 5; i++) { const l = elm("div", "rc-sk"); l.append(elm("i", "sk-av"), elm("i", "sk-l1"), elm("i", "sk-l2")); esq.appendChild(l); }
      esq.setAttribute("aria-label", "Carregando as chamadas"); lista.replaceChildren(esq);
    }
    await lerChamadas();
    if (minha !== geracaoCham) return;
  }
  if (modo !== "chamadas") return;
  const visto = vistoVisita ??= vistoChamadas();
  marcarChamadasVistas(); pintarModos();
  const todas = chamadasVisiveis();
  const extras = await completarNomes(todas);
  if (modo !== "chamadas" || minha !== geracaoCham) return;
  const quem = (c) => { const p = pessoaDaChamada(c), x = extras.get(p.uid) || {}; return { ...p, nome: p.nome || x.nome || "Usuário", foto: p.foto || x.fotoPerfil || "" }; };
  const termo = semAcentoCham(buscaChamadas.trim());
  const itens = todas.filter((c) => !soPerdidas || situacaoChamada(c).perdida).filter((c) => !termo || semAcentoCham(quem(c).nome).includes(termo));

  // Desenho (23/12/2026, o dono riscou a fileira de rostos e os filtros: "simples, mas elegante"; NÃO recolocar): Recentes com o
  // resumo da semana e ⋯ (só as perdidas, limpar) · por dia, uma linha para cada pessoa. A lista de antes juntava meses numa linha só ("35 chamadas") e escondia o que aconteceu.
  const mais = () => abrirOpcoes("Chamadas", [
    soPerdidas ? { rotulo: "Ver todas as chamadas", icone: "telefone", acao: () => mostrarPerdidas(false) } : { rotulo: "Ver só as perdidas", icone: "telefone", acao: () => mostrarPerdidas(true) },
    { rotulo: "Limpar o registro", sub: "Só neste aparelho", icone: "lixo", perigo: true, acao: async () => {
      if (!(await confirmarHF({ titulo: "Limpar o registro de chamadas?", texto: "As ligações somem desta lista só neste aparelho. Os cartões das ligações nas conversas continuam.", ok: "Limpar", icone: "lixo" }))) return;
      gravarCfgCham({ limpo: Date.now() }); renderizarChamadas();
    } }
  ]);
  const nos = [];
  if (todas.length) nos.push(cabRecentes(todas, mais));
  if (!todas.length && chamIncerta) {
    // Sem resposta do servidor e nada guardado: não dá para dizer que não há chamadas.
    const vazio = elm("div", "rc-vazio"); const ic = elm("span", "rc-vazio-ic"); ic.appendChild(usar("telefone", "i"));
    const b = elm("button", "rc-nova", "Tentar de novo"); b.type = "button"; b.addEventListener("click", () => renderizarChamadas());
    vazio.append(ic, elm("strong", null, "Não deu para carregar as chamadas"), elm("span", null, "Confira sua internet."), b);
    nos.push(vazio);
  } else if (!itens.length) {
    const vazio = elm("div", "rc-vazio");
    const ic = elm("span", "rc-vazio-ic"); ic.appendChild(usar(soPerdidas ? "check" : "telefone", "i"));
    const tit = termo ? "Ninguém com esse nome" : soPerdidas ? "Nenhuma chamada perdida" : "Nenhuma chamada ainda";
    vazio.append(ic, elm("strong", null, tit), elm("span", null, termo ? "Confira o nome ou limpe a busca." : "Ligações de voz e vídeo com quem você conversa aparecem aqui."));
    if (!termo && !soPerdidas) { const b = elm("button", "rc-nova"); b.type = "button"; b.append(usar("telefone", "i s"), document.createTextNode("Fazer uma chamada")); b.addEventListener("click", abrirNovaChamada); vazio.appendChild(b); }
    nos.push(vazio);
  }
  const grupos = new Map();
  for (const c of itens) {
    const dia = diaDaChamada(ms(c.criadoEm)), k = dia + "|" + outroDa(c);
    if (!grupos.has(k)) grupos.set(k, { dia, lista: [] });
    grupos.get(k).lista.push(c);
  }
  let ultimoDia = "";
  for (const g of grupos.values()) {
    if (g.dia !== ultimoDia) { nos.push(elm("div", "rc-dia", g.dia)); ultimoDia = g.dia; }
    nos.push(linhaChamada(g.lista, quem(g.lista[0]), visto));
  }
  lista.replaceChildren(...nos);
}
// Uma pessoa num dia: seta (de onde veio), hora e como foi a última; quantas foram e quantas perdeu. Tocar abre o histórico.
function linhaChamada(lista, p, visto) {
  const c = lista[0], sit = situacaoChamada(c), quando = hora(new Date(ms(c.criadoEm)));
  const perdidas = lista.filter((x) => situacaoChamada(x).perdida), novas = perdidas.filter((x) => novaPerdida(x, visto)).length;
  const item = elm("div", "rc-item" + (sit.perdida ? " perdida" : "") + (novas ? " nova" : ""));
  item.tabIndex = 0; item.setAttribute("role", "button");
  const av = elm("div", "avatar"); pintarAvatar(av, p.foto, p.nome);
  const tx = elm("div", "rc-tx"), nome = elm("b", "rc-nome"); nome.title = p.nome; nome.append(elm("span", "rc-nm", nomeCurto(p.nome)));
  const estado = sit.falou && sit.dur ? duracaoTexto(sit.dur) : sit.perdida ? "Perdida" : sit.falou ? (sit.saiu ? "Feita" : "Recebida") : sit.estado;
  const linha = elm("small", "rc-linha");
  linha.append(setaChamada(sit), elm("span", "rc-hora", quando), elm("span", "rc-ponto", "·"), lista.length > 1 ? elm("span", "rc-sit", `${lista.length} chamadas`) : elm("span", "rc-sit" + (sit.perdida ? " perdida" : ""), estado));
  if (lista.length > 1 && perdidas.length) linha.append(elm("span", "rc-ponto", "·"), elm("span", "rc-sit perdida", `${perdidas.length} ${perdidas.length === 1 ? "perdida" : "perdidas"}`));
  tx.append(nome, linha);
  item.setAttribute("aria-label", `${p.nome}, ${lista.length} ${lista.length === 1 ? "chamada" : "chamadas"}; a última: ${c.tipo === "video" ? "vídeo" : "voz"}, ${quando}, ${estado}${perdidas.length ? `; ${perdidas.length} ${perdidas.length === 1 ? "perdida" : "perdidas"}` : ""}. Ver histórico`);
  const lado = elm("div", "rc-lado");
  lado.appendChild(botaoLigar(c.tipo, p.nome, p.conv?.id || c.conv, p.uid));
  item.append(av, tx, lado);
  const abrir = () => abrirDetalheChamadas(p, diaDaChamada(ms(c.criadoEm)));
  item.addEventListener("click", abrir);
  item.addEventListener("keydown", (e) => { if (e.target === item && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); abrir(); } });
  return item;
}
const mostrarPerdidas = (sim) => { soPerdidas = sim; renderizarChamadas(false); conferirPerdidas(); };
function cabRecentes(todas, mais) {
  const semana = todas.filter((c) => ms(c.criadoEm) > Date.now() - 7 * 86400000), seg = semana.reduce((t, c) => t + situacaoChamada(c).dur, 0);
  const cab = elm("div", "rc-cab"), tx = elm("div", "rc-cab-tx");
  tx.append(elm("strong", null, soPerdidas ? "Perdidas" : "Recentes"));
  if (soPerdidas) { const v = elm("button", "rc-voltar-todas", "Ver todas as chamadas"); v.type = "button"; v.addEventListener("click", () => mostrarPerdidas(false)); tx.append(v); }
  else if (semana.length) tx.append(elm("small", null, `Nesta semana: ${semana.length} ${semana.length === 1 ? "chamada" : "chamadas"}${seg >= 60 ? ` · ${duracaoCurta(seg)} de conversa` : ""}`));
  const b = elm("button", "rc-mais"); b.type = "button"; b.setAttribute("aria-label", "Opções das chamadas"); b.appendChild(usar("mais", "i")); b.addEventListener("click", mais);
  cab.append(tx, b);
  return cab;
}
const duracaoCurta = (seg) => { const m = Math.round(seg / 60), h = Math.floor(m / 60); return h ? `${h} h${m % 60 ? ` ${m % 60} min` : ""}` : `${m} min`; };
const semAcentoCham = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
// Histórico com uma pessoa: Mensagem · Voz · Vídeo, totais e cada ligação (dia, hora, tipo, situação e duração).
function abrirDetalheChamadas(p, diaTocado = "") {
  const { corpo, fechar } = abrirGaveta("Histórico de chamadas");
  corpo.classList.add("rcd");
  const minhas = chamadasVisiveis().filter((c) => outroDa(c) === p.uid);
  const convId = p.conv?.id || minhas[0]?.conv;
  // Cabeçalho: foto grande, nome, quantas ligações e quanto tempo de conversa.
  const cab = elm("div", "rcd-cab");
  const av = elm("div", "avatar"); pintarAvatar(av, p.foto, p.nome);
  const seg = minhas.reduce((t, c) => t + situacaoChamada(c).dur, 0);
  const quantas = (n) => `${n} ${n === 1 ? "chamada" : "chamadas"}`;
  cab.append(av, elm("strong", null, nomeCurto(p.nome)), elm("small", null, quantas(minhas.length) + (seg >= 60 ? ` · ${duracaoCurta(seg)} de conversa` : "")));
  const acoes = elm("div", "rcd-acoes");
  const acao = (icone, rot, fn, off) => { const b = elm("button", "rcd-acao"); b.type = "button"; b.disabled = !!off; const ic = elm("span"); ic.appendChild(usar(icone, "i")); b.append(ic, elm("b", null, rot)); b.addEventListener("click", () => { fechar(); setTimeout(fn, 220); }); acoes.appendChild(b); };
  const sem = !convId || bloqueado(p.uid);
  acao("chat", "Mensagem", () => abrirConversa(convId), !convId);
  acao("telefone", "Voz", () => ligarPara(convId, "audio"), sem);
  acao("videochamada", "Vídeo", () => ligarPara(convId, "video"), sem);
  corpo.append(cab, acoes);
  if (sem && convId) corpo.appendChild(elm("p", "rcd-aviso", "Não é possível ligar para esta pessoa."));
  // Um bloco por dia, com o resumo dele; o dia tocado já vem aberto (24/12/2026, pedido do dono). Tentativas iguais seguidas = uma linha.
  const box = elm("div", "rcd-lista"), dias = new Map();
  for (const c of minhas) { const d = diaDaChamada(ms(c.criadoEm)); if (!dias.has(d)) dias.set(d, []); dias.get(d).push(c); }
  if (!dias.has(diaTocado)) diaTocado = [...dias.keys()][0];
  for (const [dia, l] of dias) {
    const s0 = l.reduce((t, c) => t + situacaoChamada(c).dur, 0), perd = l.filter((c) => situacaoChamada(c).perdida).length;
    const bloco = elm("details", "rcd-bloco"), top = elm("summary"), tt = elm("div");
    bloco.open = dia === diaTocado;
    tt.append(elm("b", null, dia), elm("small", null, quantas(l.length) + (s0 ? ` · ${duracaoTexto(s0)}` : "") + (perd ? ` · ${perd} ${perd === 1 ? "perdida" : "perdidas"}` : "")));
    top.append(tt, usar("seta-baixo", "i s")); bloco.appendChild(top);
    for (const { c, s, n, ate } of juntarTentativas(l, situacaoChamada)) {
      const li = elm("div", "rcd-item " + (s.perdida ? "perdida" : s.saiu ? "saiu" : "entrou"));
      const ic = elm("span", "rcd-ic"); ic.appendChild(usar(c.tipo === "video" ? "videochamada" : "telefone", "i"));
      const t = elm("div", "rcd-t"), sub = elm("small"); sub.append(setaChamada(s), document.createTextNode(s.perdida ? "Perdida" : `${s.saiu ? "Feita" : "Recebida"} · ${s.estado}`));
      t.append(elm("b", null, (c.tipo === "video" ? "Vídeo" : "Voz") + (n > 1 ? ` (${n})` : "")), sub);
      const h1 = hora(new Date(ms(ate.criadoEm))), h2 = hora(new Date(ms(c.criadoEm)));
      li.append(ic, t, elm("span", "rcd-dur", h1 === h2 ? h2 : `${h1} – ${h2}`));
      bloco.appendChild(li);
    }
    box.appendChild(bloco);
  }
  corpo.appendChild(box);
  const tirar = elm("button", "pv-btn perigo rcd-tirar"); tirar.type = "button"; tirar.append(usar("lixo", "i s"), document.createTextNode("Tirar do registro"));
  tirar.addEventListener("click", async () => {
    if (!(await confirmarHF({ titulo: `Tirar as chamadas com ${p.nome}?`, texto: "Somem desta lista só neste aparelho. A conversa e os cartões das ligações continuam.", ok: "Tirar", icone: "lixo" }))) return;
    const cfg = lerCfgCham(); gravarCfgCham({ tirados: { ...(cfg.tirados || {}), [p.uid]: Date.now() } });
    fechar(); renderizarChamadas();
  });
  corpo.appendChild(tirar);
}
// Nova chamada: escolher alguém das suas conversas (busca pelo nome) e ligar por voz ou vídeo.
function abrirNovaChamada() {
  const { corpo, fechar } = abrirGaveta("Nova chamada");
  const busca = elm("label", "rc-busca"); busca.appendChild(usar("lupa", "i s"));
  const campo = elm("input"); campo.type = "search"; campo.placeholder = "Buscar nas suas conversas"; campo.setAttribute("aria-label", "Buscar pessoa");
  busca.appendChild(campo);
  const box = elm("div", "rcn-lista");
  corpo.append(busca, box);
  const pessoas = conversas.filter((c) => c.outroId && c.outroId !== eu.uid && !c.dados?.suporte && !c.dados?.equipe)
    .sort((a, b) => ms(b.dados?.atualizadoEm) - ms(a.dados?.atualizadoEm));
  const pintar = () => {
    const t = semAcentoCham(campo.value.trim());
    const l = pessoas.filter((c) => !t || semAcentoCham(c.nome).includes(t)).slice(0, 60);
    box.replaceChildren();
    if (!l.length) { box.appendChild(elm("div", "lista-vazia", pessoas.length ? "Ninguém com esse nome nas suas conversas." : "Você ainda não tem conversas. Mande uma mensagem para alguém e depois ligue.")); return; }
    for (const c of l) {
      const li = elm("div", "rcn-item");
      const av = elm("div", "avatar"); pintarAvatar(av, c.foto || "", c.nome || "Usuário");
      const tx = elm("div", "rc-tx"); tx.append(elm("b", null, nomeCurto(c.nome)));
      if (bloqueado(c.outroId)) tx.appendChild(elm("small", null, "Não é possível ligar"));
      const ligar = (tipo) => { const b = botaoLigar(tipo, c.nome, c.id, c.outroId); b.addEventListener("click", () => fechar(), true); return b; };
      li.append(av, tx, ligar("audio"), ligar("video"));
      box.appendChild(li);
    }
  };
  campo.addEventListener("input", pintar);
  pintar();
  if (!matchMedia("(pointer: coarse)").matches) setTimeout(() => campo.focus(), 250);
}
// Cartão da ligação na conversa (neutro dos dois lados, como os outros cartões): ícone, tipo, quem ligou e a situação
// (duração, Cancelada, Sem resposta, Perdida) e o botão para ligar de volta (em destaque quando é perdida).
function cartaoChamada(c, minha, m = null) {
  // O cartão pode entrar depois da ligação (app no fundo, internet ocupada): aí diz a hora em que ela aconteceu.
  const real = m?.id?.startsWith("cham_") ? ms((chamadasLidas || []).find((x) => "cham_" + x.id === m.id)?.criadoEm) : 0;
  const atrasou = real && ms(m.criadoEm) - real - (Number(c.duracao) || 0) * 1000 > 3 * MINUTO ? ` às ${hora(new Date(real))}` : "";
  const d = descreverChamada({ modo: c.modo, resultado: c.resultado, duracao: c.duracao, saiu: minha });
  const box = elm("div", "lig " + d.tom); // "lig" (não "lg": .avatar.lg é o avatar grande)
  const cab = elm("div", "lg-cab");
  const ic = elm("span", "lg-ic"); ic.appendChild(usar(c.modo === "video" ? "videochamada" : "telefone", "i"));
  const tx = elm("div", "lg-tx");
  const lin = elm("small"); lin.append(setaChamada({ saiu: minha, perdida: d.perdida }), document.createTextNode(d.perdida ? "Você não atendeu" : !minha && d.estado === "Você recusou" ? d.estado : `${minha ? "Você ligou" : "Ligou para você"}${atrasou} · ${d.estado}`));
  tx.append(elm("b", null, d.titulo), lin);
  cab.append(ic, tx);
  const de_novo = elm("button", "lg-bt"); de_novo.type = "button";
  de_novo.append(usar(c.modo === "video" ? "videochamada" : "telefone", "i s"), document.createTextNode(d.perdida ? "Retornar a chamada" : minha ? "Ligar de novo" : "Retornar"));
  de_novo.addEventListener("click", (e) => { e.stopPropagation(); fazerLigacao(c.modo === "video" ? "video" : "audio"); });
  box.append(cab, de_novo);
  return box;
}

// ======================================================
// Proteção de conteúdo (protecao.js): a outra pessoa ligou "Proteger minhas fotos e publicações" → a conversa some ao
// imprimir e as fotos/vídeos dela ganham a marca d'água com o seu @.
// ======================================================
function outroProtege() { return perfilOutroAtual?.protegido === true; }
function protegerBolha(bolha) {
  if (!outroProtege()) return;
  definirLeitor({ nick: meuPerfil.nickname, nome: meuPerfil.nome || eu?.displayName });
  marcar(bolha);
  bolha.querySelector("video")?.setAttribute("controlslist", "nodownload");
}
function protecaoConversa() {
  const sim = !!ativa && outroProtege();
  if (sim) definirLeitor({ nick: meuPerfil.nickname, nome: meuPerfil.nome || eu?.displayName });
  proteger($("msgs"), { ativo: sim });
  document.querySelectorAll("#msgs .bolha.midia").forEach((b) => { if (!b.closest(".minha") && b.querySelector("img.foto, video")) marcar(b, sim); });
}

// ======================================================
// Visualizador de fotos
// ======================================================
let albumAberto = null; // { lista, i, doOutro }
/** grupo e id: aberta de um álbum, com as setas e o arrastar para o lado passando para as outras. */
function abrirVisualizador(url, doOutro = false, grupo = null, id = "") {
  const daqui = /^blob:/.test(url) && [...midiaLocal.values()].some((x) => x.url === url), segura = daqui ? url : urlSegura(url);
  if (!segura) return;
  albumAberto = grupo ? { lista: grupo, i: Math.max(0, grupo.findIndex((m) => m.id === id)), doOutro } : null;
  const video = grupo?.[albumAberto.i]?.tipoArquivo === "video", v = $("visualizadorVideo");
  $("visualizadorImg").hidden = video; v.hidden = !video; v.pause();
  if (video) { v.src = segura; $("visualizadorImg").removeAttribute("src"); v.play().catch(() => {}); } else { v.removeAttribute("src"); $("visualizadorImg").src = segura; }
  $("visualizadorN").textContent = grupo ? `${albumAberto.i + 1} de ${grupo.length}` : "";
  $("visualizadorAntes").hidden = !grupo || !albumAberto.i; $("visualizadorDepois").hidden = !grupo || albumAberto.i >= grupo.length - 1;
  $("visualizadorBaixar").href = segura;
  // Foto de quem protege o conteúdo: marca d'água com o seu @ e sem o botão de baixar.
  const prot = doOutro && outroProtege();
  $("visualizadorBaixar").hidden = prot;
  proteger($("visualizador"), { midias: [$("visualizador")], ativo: prot });
  $("visualizador").hidden = false;
  $("visualizadorFechar").focus();
}
const passarAlbum = (d) => { const a = albumAberto, m = a?.lista[a.i + d]; if (m) abrirVisualizador(fonteDe(m), a.doOutro, a.lista, m.id); };
$("visualizadorAntes").addEventListener("click", (e) => { e.stopPropagation(); passarAlbum(-1); });
$("visualizadorDepois").addEventListener("click", (e) => { e.stopPropagation(); passarAlbum(1); });
{ let x0 = 0, y0 = 0; const z = $("visualizador");
  z.addEventListener("touchstart", (e) => { x0 = e.touches.length === 1 ? e.touches[0].clientX : NaN; y0 = e.touches[0].clientY; }, { passive: true });
  z.addEventListener("touchend", (e) => { const t = e.changedTouches[0], dx = t.clientX - x0; if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(t.clientY - y0)) passarAlbum(dx < 0 ? 1 : -1); }, { passive: true });
  z.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") passarAlbum(-1); else if (e.key === "ArrowRight") passarAlbum(1); }); }
function fecharVisualizador() {
  $("visualizador").hidden = true; albumAberto = null; $("visualizadorVideo").pause(); $("visualizadorVideo").removeAttribute("src");
  $("visualizadorImg").removeAttribute("src");
  // Foto fechada: a proteção dela sai (senão Ctrl+P ficaria bloqueado na conversa de quem não protege).
  proteger($("visualizador"), { midias: [$("visualizador")], ativo: false });
}
$("visualizadorFechar").addEventListener("click", fecharVisualizador);
// Voltar do celular (voltar.js manda Esc) e a tecla Esc fecham só a foto, a conversa continua aberta.
$("visualizador").addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); fecharVisualizador(); } });
$("visualizador").addEventListener("click", (e) => { if (e.target.id === "visualizador") fecharVisualizador(); });

// ======================================================
// Painéis: nova conversa e configurações
// ======================================================
function abrirPainel(id) {
  fecharPaineis();
  $(id).classList.add("aberto");
  const corpo = $(id).querySelector(".painel-corpo"); if (corpo) corpo.scrollTop = 0; // abre sempre do começo
  // Uma entrada no histórico: o "voltar" do celular fecha o painel em vez de sair da página.
  const estado = { ...(history.state || {}), painel: id };
  // Ajuda e suporte aberto pelas Configurações: o voltar devolve para elas (antes fechava tudo).
  if ((id === "painelSuporte" || id === "painelConta") && history.state?.painel === "painelConfig") history.pushState(estado, "", location.href);
  else if (history.state?.painel) history.replaceState(estado, "", location.href);
  else history.pushState(estado, "", location.href);
  if (id === "painelNova") { carregarPessoas(); setTimeout(() => $("buscaPessoas").focus(), 200); }
  if (id === "painelConfig") { mostrarPagConfig(""); pintarStatusNotificacao(); pintarRespostas(); pintarBloqueados(); pintarConfigAtendimento(); pintarQuemManda(); }
}
function fecharPaineis() { if ($("painelNotas").classList.contains("aberto")) salvarNotasCliente().catch(() => {}); document.querySelectorAll(".painel.aberto").forEach((p) => p.classList.remove("aberto")); }
// Fechar pelo botão da tela desfaz a entrada do histórico criada ao abrir.
// O painel fecha NA HORA e só depois sai o passo do histórico (23/12/2026, relato do dono: a tela travava). Antes esperava o
// "voltar" do navegador: na rede ele podia cair no passo de outra aba, aparecia o Perfil e o painel continuava aberto por trás.
function voltarDoPainel() {
  const temPasso = !!history.state?.painel, aberto = document.querySelector(".painel.aberto")?.id;
  if (!temPasso) { if (pagConfig) mostrarPagConfig(""); else fecharPaineis(); return; }
  if (aberto === "painelConfig") { if (pagConfig) mostrarPagConfig(""); else fecharPaineis(); }
  // Suporte aberto pelas Configurações volta para elas (popstate); se o passo não vier, fecha assim mesmo.
  else if (aberto === "painelSuporte") setTimeout(() => { if ($("painelSuporte").classList.contains("aberto") && !history.state?.painel) fecharPaineis(); }, 900);
  // A conta aberta pelas Configurações: elas reaparecem já, na página em que estavam.
  else if (aberto === "painelConta") { fecharPaineis(); if (contaDasConfig) { $("painelConfig").classList.add("aberto"); mostrarPagConfig(history.state?.cfgPag || ""); } }
  else fecharPaineis();
  try { casca()?.segurarAba?.(); } catch {}
  history.back();
}
// A casca da rede pergunta antes de trocar de aba num "voltar" que caiu nela: com um painel aberto aqui, fecha só ele.
window.__hfFecharPainelRede = () => {
  const aberto = document.querySelector(".painel.aberto"); if (!aberto) return false;
  if (aberto.id === "painelConfig" && pagConfig) mostrarPagConfig(""); else fecharPaineis();
  if (history.state?.painel) { const s = { ...history.state }; delete s.cfgPag; if (!document.querySelector(".painel.aberto")) delete s.painel; history.replaceState(s, "", location.href); }
  return true;
};
// Voltou para o Mensagens vindo de uma página aberta pelas Configurações (Editar perfil, Configurações da conta...): elas abrem
// de novo onde estavam. Antes o passo continuava no histórico com o painel fechado e o "voltar" seguinte saía da aba.
function retomarPainel() {
  const s = history.state; if (!s?.painel) return;
  if (s.painel === "painelConfig") {
    fecharPaineis(); $("painelConfig").classList.add("aberto"); mostrarPagConfig(s.cfgPag || "");
    pintarStatusNotificacao(); pintarRespostas(); pintarBloqueados(); pintarConfigAtendimento(); pintarQuemManda();
    return;
  }
  const n = { ...s }; delete n.painel; delete n.cfgPag; history.replaceState(n, "", location.href);
}
document.querySelectorAll("[data-fechar-painel]").forEach((b) => b.addEventListener("click", voltarDoPainel));
// Botão "+" flutuante (como o WhatsApp): nova conversa; na aba Chamadas, nova chamada.
$("btnNovaConversa").addEventListener("click", () => (modo === "chamadas" ? abrirNovaChamada() : abrirPainel("painelNova")));
function pintarFab() {
  const b = $("btnNovaConversa"); if (!b) return;
  const ch = modo === "chamadas";
  b.querySelector("use")?.setAttribute("href", ch ? "#i-telefone-mais" : "#i-mais-novo");
  b.setAttribute("aria-label", ch ? "Nova chamada" : "Nova conversa"); b.title = b.getAttribute("aria-label");
}
$("btnConfig").addEventListener("click", () => abrirPainel("painelConfig"));

// ---------- Configurações em páginas (22/12/2026): o menu com o resumo de cada parte e uma página para cada assunto ----------
// Cada página é um passo no histórico (state.cfgPag): o voltar do celular e a seta vão da página para o menu e dele para as conversas.
const PAGS_CONFIG = { notificacoes: "Notificações e ligações", quem: "Quem pode mandar mensagem", ligar: "Quem pode me ligar", privacidade: "Privacidade", aparencia: "Aparência", conversas: "Escrita e atalhos", respostas: "Respostas rápidas", atendimento: "Atendimento do negócio", dicas: "Dicas de segurança" };
let pagConfig = "", rolagemConfig = 0;
function mostrarPagConfig(k) {
  k = PAGS_CONFIG[k] ? k : "";
  const corpo = $("painelConfig").querySelector(".painel-corpo");
  if (!pagConfig && k) rolagemConfig = corpo.scrollTop;
  const voltou = pagConfig && !k;
  pagConfig = k;
  $("cfgTitulo").textContent = PAGS_CONFIG[k] || "Configurações das mensagens";
  $("cfgInicio").hidden = !!k;
  document.querySelectorAll("#painelConfig .cfg-pag").forEach((x) => { x.hidden = x.dataset.pag !== k; });
  corpo.scrollTop = voltou ? rolagemConfig : 0;
  if (!k) pintarResumosConfig();
  if (k === "conversas" || k === "respostas") pintarRespostas();
}
function abrirPagConfig(k) {
  if (!PAGS_CONFIG[k] || pagConfig === k) return;
  mostrarPagConfig(k);
  history.pushState({ ...(history.state || {}), painel: "painelConfig", cfgPag: k }, "", location.href);
}
document.querySelectorAll("#painelConfig [data-cfg-pag]").forEach((b) => b.addEventListener("click", () => abrirPagConfig(b.dataset.cfgPag)));
$("cfgIrPix").addEventListener("click", () => abrirConfigPagamento());
// O valor de agora embaixo de cada item (como nas configurações dos celulares).
let resumoPush = "", resumoAtend = "", resumoLigar = "";
// Só o estado de agora, curto e à direita. O que se explica pelo nome não leva texto (pedido dele, 23/12/2026).
function pintarResumosConfig() {
  $("cfgNativaLinha").hidden = !podeTestarNativa(eu?.uid); $("cfgNativa").checked = nativaLigada();
  const por = (id, t) => { $(id).textContent = t || ""; };
  por("resNotif", resumoPush);
  por("resLigar", resumoLigar);
  por("resApar", { claro: "Claro", escuro: "Escuro" }[config.tema] || "Automático");
  por("resAtend", resumoAtend);
  const vivas = conversas.filter((c) => !conversaOculta(c));
  por("resArq", vivas.filter((c) => conversaArquivada(c) && !restritos.has(c.outroId)).length);
  por("resRest", vivas.filter((c) => restritos.has(c.outroId)).length);
}

// Busca no Firebase só quem combina com o que foi digitado (pessoas.js).
let pessoasCache = [];
async function carregarPessoas() {
  const lista = $("listaPessoas");
  const termo = $("buscaPessoas").value.trim();
  if (!lista.children.length) {
    const s = document.createElement("div");
    s.className = "lista-vazia";
    s.textContent = "Carregando pessoas...";
    lista.replaceChildren(s);
  }
  let achados;
  try { [achados] = await Promise.all([buscarPessoas(fb, termo, { limite: 30 }), termo ? null : lerOnline()]); }
  catch (e) {
    console.warn(e);
    if ($("buscaPessoas").value.trim() !== termo) return;
    const s = document.createElement("div"); s.className = "lista-vazia"; s.textContent = "Não foi possível buscar pessoas agora. Confira a internet e tente de novo.";
    lista.replaceChildren(s);
    return;
  }
  if ($("buscaPessoas").value.trim() !== termo) return;
  // 16/11/2026 (pedido dele): sem a fileira "Online agora" em cima. Uma lista só: quem está online primeiro (bolinha
  // verde, os seus contatos antes), depois os outros do mais recente para o mais antigo, com "visto há".
  const vivos = onlineSet(), mostra = config.mostrarOnline !== false;
  const mapa = new Map();
  if (!termo && mostra) onlineTodos.filter((p) => vivos.has(p.uid)).forEach((p) => mapa.set(p.uid, p));
  achados.forEach((p) => { if (!mapa.has(p.uid)) mapa.set(p.uid, p); });
  pessoasCache = [...mapa.values()].filter((p) => p.uid !== eu.uid && !bloqueado(p.uid))
    .map((p) => ({ ...p, _on: mostra && (vivos.has(p.uid) || Date.now() - ms(p.ultimoAcesso) < ONLINE_MS) }));
  if (!termo) pessoasCache.sort((a, b) => Number(b._on) - Number(a._on) || (a._on ? Number(!!b.contato) - Number(!!a.contato) : 0) || ms(b.ultimoAcesso) - ms(a.ultimoAcesso));
  $("onlineAgora")?.setAttribute("hidden", "");
  renderizarPessoas();
}
// "visto há" da lista de pessoas: curto e sem hora exata depois de um dia.
function vistoHa(t) {
  const d = Date.now() - t;
  if (!t || d < 0) return "";
  if (d < MINUTO) return "visto agora";
  if (d < 60 * MINUTO) return `visto há ${Math.floor(d / MINUTO)} min`;
  if (d < 24 * 60 * MINUTO) return `visto há ${Math.floor(d / (60 * MINUTO))} h`;
  if (d < 48 * 60 * MINUTO) return "visto ontem";
  if (d < 7 * 24 * 60 * MINUTO) return `visto há ${Math.floor(d / (24 * 60 * MINUTO))} dias`;
  return "visto em " + new Date(t).toLocaleDateString("pt-BR", { day: "numeric", month: "short" }).replace(".", "");
}
function renderizarPessoas() {
  const lista = $("listaPessoas");
  const termo = $("buscaPessoas").value.trim();
  const itens = pessoasCache.slice(0, 60);
  lista.replaceChildren();
  if (!itens.length) {
    const v = document.createElement("div");
    v.className = "lista-vazia";
    v.textContent = termo ? "Ninguém encontrado com esse nome." : "Nenhuma pessoa para mostrar.";
    lista.appendChild(v);
    return;
  }
  const nOn = itens.filter((p) => p._on).length;
  if (!termo) {
    const h = document.createElement("div"); h.className = "conv-secao pes-secao";
    h.append(document.createTextNode("Pessoas no Help Floripa"));
    if (nOn) { const n = document.createElement("span"); n.className = "pes-on"; n.textContent = `${nOn} online`; h.appendChild(n); }
    lista.appendChild(h);
  }
  const mostra = config.mostrarOnline !== false;
  itens.forEach((p, i) => {
    if (!termo && nOn && i === nOn) { const d = document.createElement("div"); d.className = "pes-divisa"; lista.appendChild(d); }
    const item = document.createElement("button");
    item.type = "button";
    item.className = "conv-item pes-item" + (p._on ? " on" : "");
    const av = document.createElement("div");
    av.className = "avatar";
    pintarAvatar(av, p.fotoPerfil, p.nome);
    const main = document.createElement("div");
    main.className = "conv-main";
    const nome = document.createElement("div");
    nome.className = "conv-nome";
    nome.textContent = p.nome || "Usuário";
    const sub = document.createElement("div");
    sub.className = "conv-previa";
    sub.textContent = p.nickname ? `@${p.nickname}` : (p.cidade || "");
    main.append(nome, sub);
    const visto = document.createElement("span");
    visto.className = "pes-visto" + (p._on ? " on" : "");
    visto.textContent = !mostra ? "" : p._on ? "online" : vistoHa(ms(p.ultimoAcesso));
    item.append(av, main, visto);
    item.setAttribute("aria-label", [p.nome || "Usuário", visto.textContent].filter(Boolean).join(", "));
    item.addEventListener("click", () => iniciarConversaCom(p.uid));
    lista.appendChild(item);
  });
}
let tempoBuscaPessoas = null;
$("buscaPessoas").addEventListener("input", () => { clearTimeout(tempoBuscaPessoas); tempoBuscaPessoas = setTimeout(carregarPessoas, 300); });

async function iniciarConversaCom(uid) {
  const ids = [eu.uid, uid].sort();
  const id = `${ids[0]}_${ids[1]}`;
  try {
    // Nova conversa vira solicitação se a pessoa escolheu assim; "só quem eu sigo" não deixa começar.
    if (!conversas.some((c) => c.id === id)) await garantirConversa(fb, eu.uid, uid, { soAbrir: true }); // já está na lista: abre na hora (também sem internet)
    fecharPaineis();
    abrirConversa(id);
  } catch (e) {
    console.error(e);
    toast(e?.code === "conversa-fechada" ? e.message : "Não foi possível iniciar a conversa.");
  }
}

// Configurações
document.querySelectorAll("[data-cfg]").forEach((grupo) => {
  grupo.addEventListener("click", (e) => {
    const b = e.target.closest("[data-valor]");
    if (!b) return;
    if (grupo.dataset.cfg === "fundo" && b.dataset.valor === "foto") {
      let temFoto = false;
      try { temFoto = !!localStorage.getItem(CHAVE_FUNDO_FOTO); } catch {}
      if (!temFoto) { $("inputFundoFoto").click(); return; }
    }
    config[grupo.dataset.cfg] = b.dataset.valor;
    if (grupo.dataset.cfg === "fundo") config.fundoEscolhido = true;
    salvarConfig();
  });
});

$("btnTrocarFundoFoto").addEventListener("click", () => $("inputFundoFoto").click());
$("btnRemoverFundoFoto").addEventListener("click", () => {
  try { localStorage.removeItem(CHAVE_FUNDO_FOTO); } catch {}
  document.documentElement.style.removeProperty("--papel");
  config.fundo = CONFIG_PADRAO.fundo;
  salvarConfig();
});
$("inputFundoFoto").addEventListener("change", async () => {
  const arquivo = $("inputFundoFoto").files?.[0];
  $("inputFundoFoto").value = "";
  if (!arquivo) return;
  try {
    const { editarImagem } = await import("./editor-imagem.js?v=12");
    // A moldura tem o formato da área da conversa nesta tela.
    const area = document.querySelector(".chat");
    const larg = area.offsetWidth || window.innerWidth;
    const alt = area.offsetHeight || window.innerHeight;
    const proporcao = Math.min(2, Math.max(0.45, (larg || 390) / (alt || 844)));
    const dataUrl = await editarImagem(arquivo, {
      titulo: "Papel de parede da conversa",
      dica: "A moldura mostra a área da conversa nesta tela. Arraste e dê zoom; o que ficar fora da moldura não aparece.",
      proporcao,
      larguraSaida: proporcao < 1 ? 900 : 1600,
      qualidade: 0.72,
      limiteBytes: 1500000
    });
    if (!dataUrl) return;
    localStorage.setItem(CHAVE_FUNDO_FOTO, dataUrl);
    config.fundo = "foto";
    salvarConfig();
    toast("Papel de parede atualizado");
  } catch (e) {
    console.error(e);
    toast(e.name === "QuotaExceededError" ? "A foto é grande demais para salvar neste aparelho." : (e.message || "Não foi possível usar essa foto."));
  }
});
$("veuFundo").addEventListener("input", () => {
  config.veu = Number($("veuFundo").value);
  salvarConfig();
});
// Online e leitura: a linha mostra só "Ligado"; a explicação aparece ao abrir (igual às Configurações gerais).
document.querySelectorAll("#painelConfig [data-chave]").forEach((b) => b.addEventListener("click", (e) => {
  const c = b.querySelector("input"); if (e.target === c) return;
  const por = (v) => () => { if (c.checked === v) return; c.checked = v; b.querySelector(".val").textContent = v ? "Ligado" : "Desligado"; c.dispatchEvent(new Event("change")); };
  abrirOpcoes(b.querySelector(".txt").textContent, [{ rotulo: "Ligado", icone: "check", marcado: c.checked, acao: por(true) }, { rotulo: "Desligado", icone: "fechar", marcado: !c.checked, acao: por(false) }], b.dataset.nota);
}));
document.querySelectorAll("[data-cfg-bool]").forEach((inp) => {
  inp.addEventListener("change", () => {
    config[inp.dataset.cfgBool] = inp.checked;
    salvarConfig();
    if (inp.dataset.cfgBool === "mostrarOnline" || inp.dataset.cfgBool === "confirmacaoLeitura") {
      fb.setDoc(fb.doc(fb.db, "usuarios", eu.uid), { privacidade: { mostrarOnline: config.mostrarOnline !== false, confirmacaoLeitura: config.confirmacaoLeitura !== false } }, { merge: true })
        .then(() => toast("Salvo")).catch(() => toast("Não foi possível salvar na sua conta."));
    }
    if (inp.dataset.cfgBool === "mostrarOnline") { marcarPresenca(); atualizarStatusTopo(); }
    if (inp.dataset.cfgBool === "mostrarDigitando") { renderizarLista(); atualizarStatusTopo(); }
    if (inp.dataset.cfgBool === "confirmacaoLeitura") { renderizarLista(); atualizarChecks(); }
    if (inp.dataset.cfgBool === "atalhoNotas") renderizarLista();
    if (inp.dataset.cfgBool === "previaNotificacao") avisarTextoNotif();
  });
});

// Notificações deste aparelho (push.js: valem com o site ou o app fechado) e, no app do Android, os ajustes do próprio
// celular: som de cada canal, ligação em tela cheia e janelinha do vídeo. Antes a linha só conhecia o navegador e, no app,
// dizia que não havia notificações.
const pluginAndroid = () => { try { const C = top.Capacitor; return C?.isNativePlatform?.() ? C.Plugins?.HFNotif || null : null; } catch { return null; } };
const TX_PUSH = {
  ligado: ["Ligadas", "Ligadas"],
  desligado: ["Desligadas", "Desligadas"],
  instalar: ["No iPhone, instale na tela de início", ""],
  indisponivel: ["Só com o Help Floripa aberto", ""]
};
let dadosPush = {}, vezNotif = 0;
function pintarStatusNotificacao() {
  const vez = ++vezNotif, P = pluginAndroid();
  $("linhaSons").hidden = !!P;
  $("linhaVibrar").hidden = !!P || !("vibrate" in navigator);
  // O que é do celular aparece na hora; a conta (se este aparelho está na lista) vem da cópia e depois do servidor.
  let push = null, est = null, conta = null, falhou = false;
  const pintar = () => {
    if (vez !== vezNotif) return;
    const bloq = P && est?.permitidas === false; // desligadas no Android depois de dar a permissão
    const e = bloq ? "bloqueado" : !push ? "" : push.estadoPush(eu.uid, conta || {});
    const semConta = !conta && (e === "desligado" || !e); // sem ler a conta não dá para dizer "desligadas"
    const [longo, curto] = semConta ? [falhou ? "Sem conexão" : "Conferindo…", ""]
      : e === "bloqueado" ? [P ? "Bloqueadas nos ajustes do Android" : "Bloqueadas no navegador", "Bloqueadas"] : TX_PUSH[e] || TX_PUSH.indisponivel;
    $("notifStatus").textContent = longo;
    $("cfgPush").checked = e === "ligado"; $("cfgPush").disabled = !conta || !["ligado", "desligado"].includes(e);
    const ajustes = !!(P && est?.ajustes);
    $("btnNotifAjuste").hidden = !(ajustes && e === "bloqueado");
    $("cfgSomMsg").hidden = $("cfgSomLig").hidden = !ajustes;
    $("cfgTelaCheia").hidden = !est;
    $("cfgNaoPerturbe").hidden = !est?.naoPerturbe;
    if (est) $("cfgTelaCheiaTx").textContent = est.telaCheia === false ? "Desligada · toque para ligar" : "Ligada";
    if (e && !semConta) { resumoPush = curto; pintarResumosConfig(); }
  };
  const daConta = (x) => { if (!x) return; conta = x.data() || {}; if (vez === vezNotif) dadosPush = conta; pintar(); };
  P?.estado?.().then((r) => { est = r; pintar(); }).catch(() => {});
  P?.pip?.().then((r) => {
    if (vez !== vezNotif) return;
    $("cfgJanelinha").hidden = !r?.existe;
    $("cfgJanelinhaTx").textContent = r?.permitida === false ? "Desligada · toque para ligar" : "Ligada";
  }).catch(() => {});
  import("./push.js?v=20").then((m) => { push = m; pintar(); }).catch(() => { falhou = true; pintar(); });
  setTimeout(() => { if (!conta) { falhou = true; pintar(); } }, 8000);
  docRapido(fb, fb.doc(fb.db, "usuarios", eu.uid), daConta).then(daConta).catch(() => { falhou = true; pintar(); });
}
$("cfgPush").addEventListener("change", async () => {
  const quer = $("cfgPush").checked;
  $("cfgPush").disabled = true; vezNotif++; // uma conferência no meio não desfaz a escolha
  try {
    const push = await import("./push.js?v=20");
    const e = quer ? await push.ativarPush(fb, eu.uid, dadosPush) : await push.desativarPush(fb, eu.uid, dadosPush);
    toast(e === "ligado" ? "Notificações ligadas neste aparelho" : e === "bloqueado" ? "O aparelho está bloqueando as notificações." : quer ? "As notificações não foram ligadas." : "Notificações desligadas neste aparelho");
  } catch (x) { console.warn("Notificações:", x?.message || x); toast("Não foi possível mudar agora. Tente de novo."); }
  pintarStatusNotificacao();
});
const irAjuste = (id, f) => $(id).addEventListener("click", async () => { try { await f(pluginAndroid()); } catch { toast("Não foi possível abrir os ajustes do Android."); } });
irAjuste("btnNotifAjuste", (P) => P.ajusteNotif({}));
irAjuste("cfgSomMsg", (P) => P.ajusteNotif({ canal: "mensagens" }));
irAjuste("cfgSomLig", (P) => P.ajusteNotif({ canal: "ligacoes" }));
irAjuste("cfgNaoPerturbe", (P) => P.ajusteNotif({ canal: "ligacoes" }));
irAjuste("cfgTelaCheia", (P) => P.ajusteTelaCheia());
irAjuste("cfgJanelinha", (P) => P.ajustePip());
// Voltou dos ajustes do Android: confere de novo.
document.addEventListener("visibilitychange", () => { if (!document.hidden && eu && $("painelConfig").classList.contains("aberto")) pintarStatusNotificacao(); });
// "Mostrar o texto na notificação" vale também com o site/app fechado: quem desenha o aviso é o app ou o service worker.
function avisarTextoNotif() {
  const mostrar = config.previaNotificacao !== false;
  try { pluginAndroid()?.texto?.({ mostrar })?.catch?.(() => {}); } catch {}
  try { navigator.serviceWorker?.ready.then((r) => r.active?.postMessage({ tipo: "hf-texto-notif", mostrar })).catch(() => {}); } catch {}
}
avisarTextoNotif();

// ======================================================
// Presença (online / visto por último)
// ======================================================
function marcarPresenca() {
  if (!eu || document.hidden) return;
  const ref = fb.doc(fb.db, "perfis_publicos", eu.uid);
  const valor = config.mostrarOnline ? fb.serverTimestamp() : null;
  fb.setDoc(ref, { uid: eu.uid, ultimoAcesso: valor }, { merge: true }).catch(() => {});
}
// O sinal de tempos em tempos é um só para todas as páginas (presenca.js). Aqui, só ao ligar/desligar "Mostrar quando estou online".

// ======================================================
// Sair da conta (fim das configurações), com confirmação
// ======================================================
// A mesma janela "Sair da conta?" do menu e das configurações do perfil (confirmar.js).
$("btnSairConta").addEventListener("click", () => import("./confirmar.js?v=32").then((m) => m.sairDaConta({ antes: () => { try { sessionStorage.removeItem(CHAVE_AVAL); } catch {} } })));

// ======================================================
// Atendimento do negócio (configurações)
// ======================================================
// Campos novos (horário por dia, almoço e data de volta) só são aceitos pelas regras novas do
// Firestore. Com as regras antigas no servidor, o perfil público recebe a versão compatível
// (horário resumido; a data de volta vai junto do aviso) e o atendimento completo fica na parte
// privada da conta (usuarios/{uid}.atendimento). Depois da publicação, completarAtendimento()
// grava o completo no perfil público sozinho.
const NOVOS_ATEND = ["semana", "almoco", "volta"];
let atendimentoPrivado = null;   // usuarios/{uid}.atendimento (lido em carregarPrivacidade)
let semanaEdit = [null, { ini: "09:00", fim: "18:00" }, { ini: "09:00", fim: "18:00" }, { ini: "09:00", fim: "18:00" }, { ini: "09:00", fim: "18:00" }, { ini: "09:00", fim: "18:00" }, null];
const refMeuPerfil = () => fb.doc(fb.db, "perfis_publicos", eu.uid);
// Lê o atendimento direto do servidor. Com o cache do aparelho, uma conexão lenta fazia a tela
// mostrar uma cópia antiga (os dias "voltavam") e, ao salvar de novo, a cópia antiga era regravada.
async function lerAtendimentoDoServidor() {
  const s = await comPrazo(fb.getDocFromServer(refMeuPerfil()), 9000);
  const at = s.exists() ? (s.data().atendimento || null) : null;
  meuPerfil.atendimento = at || undefined;
  return at;
}
// O que vale para editar: o público; se o completo (privado) tiver os campos novos que o
// público ainda não tem, vale o completo (salvo com as regras antigas no servidor).
// Só vale se o público ainda é a versão compatível DESTE completo (mesmo resumo e mesma
// ausência); se o público mudou depois (outro aparelho), o público é o mais novo.
const mesmoResumo = (a, b) => (!a && !b) || (!!a && !!b && a.inicio === b.inicio && a.fim === b.fim && [...(a.dias || [])].map(Number).sort().join() === [...(b.dias || [])].map(Number).sort().join());
const temNovosAtend = (x) => NOVOS_ATEND.some((k) => x?.[k] != null);
const privadoValeAtend = (pub, priv) => temNovosAtend(priv) && !temNovosAtend(pub)
  && mesmoResumo(pub.horario, priv.horario) && !!pub.ausente === !!priv.ausente;
function atendimentoParaEditar() {
  const pub = meuPerfil.atendimento || {}, priv = atendimentoPrivado || {};
  return privadoValeAtend(pub, priv) ? { ...pub, ...priv, resposta: pub.resposta } : pub;
}
const dataInput = (t) => { if (!ms(t)) return ""; const d = new Date(ms(t)); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
async function pintarConfigAtendimento() {
  const tem = (await negociosDoUsuario()).length > 0;
  $("secaoAtend").hidden = $("cfgIrAtend").hidden = !tem;
  if (!tem) return;
  // Mudou agora e ainda está salvando: a tela já tem o certo. Recarregar trazia o antigo de volta, e era ele que ia salvo.
  if (tempoAtend || salvandoAtend) return;
  const sec = $("secaoAtend");
  sec.classList.add("carregando");
  definirStatusAtend("", "Carregando...");
  $("atendTempo").textContent = "Carregando...";
  let semServidor = false;
  const vezAt = ++vezLerAtend;
  try { await lerAtendimentoDoServidor(); }
  catch (e) { semServidor = true; console.warn("Atendimento lido do aparelho:", e?.code || e?.message); }
  if (vezAt !== vezLerAtend) return; // abriu de novo enquanto lia: vale a leitura mais nova
  sec.classList.remove("carregando");
  definirStatusAtend("", "As mudanças são salvas sozinhas.");
  const a = atendimentoParaEditar();
  const sem = semanaDe(a);
  resumoAtend = ausenteAgora(a) ? "Ausente" : sem ? "Com horário" : "";
  pintarResumosConfig();
  $("atendHorarioLig").checked = !!sem;
  if (sem) semanaEdit = sem.map((f) => (f ? { ...f } : null));
  const al = faixa(a.almoco);
  $("atendAlmocoLig").checked = !!al;
  $("atendAlmocoIni").value = al?.ini || "12:00";
  $("atendAlmocoFim").value = al?.fim || "13:00";
  // A data de volta já passou: a pessoa voltou. Antes a ausência continuava ligada aqui com a data velha, e qualquer mudança
  // no horário era recusada ("A data de volta precisa ser depois de hoje").
  $("atendAusente").checked = ausenteAgora(a);
  $("atendVolta").value = ausenteAgora(a) ? dataInput(a.volta) : "";
  $("atendMensagem").value = a.mensagem || "";
  $("atendTempo").textContent = semServidor
    ? "Sem conexão: confira antes de salvar"
    : respostaDoPerfil(meuPerfil) ? `Você responde em ${tempoTxt(respostaDoPerfil(meuPerfil).media)}, em média` : "Aparece no topo da conversa";
  pintarDiasAtend();
}
// Uma linha por dia (segunda primeiro): liga/desliga e horário de início e fim.
function pintarDiasAtend() {
  $("atendHorario").hidden = !$("atendHorarioLig").checked;
  $("atendAusencia").hidden = !$("atendAusente").checked;
  $("atendAlmoco").hidden = !$("atendAlmocoLig").checked;
  const box = $("atendSemana");
  box.replaceChildren();
  [1, 2, 3, 4, 5, 6, 0].forEach((d) => {
    const f = semanaEdit[d];
    const linha = document.createElement("div"); linha.className = "dia-linha" + (f ? " on" : ""); linha.dataset.dia = String(d);
    const tog = document.createElement("button"); tog.type = "button"; tog.className = "dia-tog";
    tog.setAttribute("aria-pressed", String(!!f)); tog.setAttribute("aria-label", `${DIAS_LONGOS[d]}: ${f ? "aberto" : "fechado"}`);
    tog.append(document.createElement("i"), DIAS_LONGOS[d].slice(0, 3));
    tog.addEventListener("click", () => {
      const modelo = semanaEdit.find(Boolean) || { ini: "09:00", fim: "18:00" };
      semanaEdit[d] = semanaEdit[d] ? null : { ...modelo };
      pintarDiasAtend(); agendarSalvarAtend();
    });
    const horas = document.createElement("div"); horas.className = "dia-horas";
    if (f) {
      const ini = document.createElement("input"); ini.type = "time"; ini.value = f.ini; ini.className = "ini"; ini.setAttribute("aria-label", `${DIAS_LONGOS[d]}: abre`);
      const fim = document.createElement("input"); fim.type = "time"; fim.value = f.fim; fim.className = "fim"; fim.setAttribute("aria-label", `${DIAS_LONGOS[d]}: fecha`);
      ini.addEventListener("change", () => { semanaEdit[d].ini = ini.value || "09:00"; pintarPreviaAtend(); agendarSalvarAtend(); });
      fim.addEventListener("change", () => { semanaEdit[d].fim = fim.value || "18:00"; pintarPreviaAtend(); agendarSalvarAtend(); });
      horas.append(ini, "às", fim);
    } else horas.appendChild(Object.assign(document.createElement("span"), { className: "fechado", textContent: "Fechado" }));
    linha.append(tog, horas);
    box.appendChild(linha);
  });
  pintarPreviaAtend();
}
// Atendimento escolhido na tela (completo, com os campos novos).
function atendimentoDaTela() {
  const lig = $("atendHorarioLig").checked && semanaEdit.some(Boolean);
  const semana = lig ? semanaEdit.map((f) => (f ? `${f.ini}-${f.fim}` : "")) : null;
  const abertos = lig ? semanaEdit.map((f, i) => (f ? i : null)).filter((x) => x != null) : [];
  const horario = lig ? { dias: abertos, inicio: abertos.map((i) => semanaEdit[i].ini).sort()[0], fim: abertos.map((i) => semanaEdit[i].fim).sort().pop() } : null;
  const almoco = lig && $("atendAlmocoLig").checked ? `${$("atendAlmocoIni").value || "12:00"}-${$("atendAlmocoFim").value || "13:00"}` : null;
  const ausente = $("atendAusente").checked;
  const v = ausente && $("atendVolta").value ? new Date($("atendVolta").value + "T00:00:00") : null;
  return { horario, semana, almoco, ausente, mensagem: $("atendMensagem").value.trim().slice(0, 200), volta: v && !isNaN(v) ? fb.Timestamp.fromDate(v) : null };
}
// Prévia: exatamente o que quem conversa com você vai ver agora.
function pintarPreviaAtend() {
  const a = atendimentoDaTela();
  const box = $("atendPrevia");
  box.replaceChildren();
  const sem = semanaDe(a);
  let txt = "";
  if (ausenteAgora(a)) txt = `Ausente${ms(a.volta) ? ` · volta ${dataVoltaTxt(a.volta)}` : " no momento"}${a.mensagem ? ` · ${a.mensagem}` : ""}${sem ? ` · Horário: ${resumoSemana(sem, a.almoco)}` : ""}`;
  else if (sem) { const st = situacaoHorario(sem, a.almoco, relogioDe(ufDe(meuPerfil))); txt = `${st.txt} · ${resumoSemana(sem, a.almoco)}`; }
  if (!txt) return;
  box.append(Object.assign(document.createElement("b"), { textContent: "Como aparece agora: " }), txt);
}
// Tudo no atendimento salva sozinho (como o resto das configurações): antes era preciso tocar em
// "Salvar atendimento" lá embaixo, e quem saía sem tocar perdia o que tinha mudado.
["atendHorarioLig", "atendAusente", "atendAlmocoLig"].forEach((id) => $(id).addEventListener("change", () => { pintarDiasAtend(); agendarSalvarAtend(); }));
["atendAlmocoIni", "atendAlmocoFim", "atendVolta"].forEach((id) => $(id).addEventListener("input", () => { pintarPreviaAtend(); agendarSalvarAtend(); }));
$("atendMensagem").addEventListener("input", () => { pintarPreviaAtend(); agendarSalvarAtend(1500); });
$("atendVoltaLimpar").addEventListener("click", () => { $("atendVolta").value = ""; pintarPreviaAtend(); agendarSalvarAtend(); });
$("atendCopiar").addEventListener("click", () => {
  const modelo = semanaEdit[[1, 2, 3, 4, 5, 6, 0].find((d) => semanaEdit[d])];
  if (!modelo) { toast("Abra pelo menos um dia primeiro."); return; }
  semanaEdit = semanaEdit.map((f) => (f ? { ...modelo } : null));
  pintarDiasAtend(); agendarSalvarAtend();
  toast(`Horário ${horaTxt(modelo.ini)}–${horaTxt(modelo.fim)} em todos os dias abertos`);
});
// Versão que as regras antigas aceitam: sem os campos novos; a data de volta vai no aviso.
function atendimentoCompativel(a) {
  const c = { horario: a.horario, ausente: a.ausente, mensagem: a.mensagem };
  if (a.ausente && ms(a.volta)) {
    const extra = `Volto em ${new Date(ms(a.volta)).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}.`;
    c.mensagem = (a.mensagem ? `${a.mensagem} ${extra}` : extra).slice(0, 200);
  }
  return c;
}
// Grava no perfil público: completo; se o servidor recusar (regras antigas), a versão compatível.
// Devolve true quando o completo foi aceito.
async function gravarAtendimentoPublico(a) {
  // Pelo servidor (functions/perfil.js): a data de volta vai em milissegundos; o tempo de resposta é do servidor.
  const { resposta, ...sem } = a || {};
  await comPrazo(salvarPerfil({ atendimento: { ...sem, volta: ms(sem.volta) || null } }), 15000);
  return true;
}
function definirStatusAtend(cls, texto) { const st = $("atendStatus"); st.className = "atend-status" + (cls ? " " + cls : ""); st.textContent = texto; }
// Salva logo depois da última mudança (um salvamento por vez; o que mudar durante entra no próximo).
let vezLerAtend = 0, tempoAtend = null, salvandoAtend = false, deNovoAtend = false;
function agendarSalvarAtend(espera = 700) {
  clearTimeout(tempoAtend);
  definirStatusAtend("", "Alterações ainda não salvas...");
  tempoAtend = setTimeout(salvarAtendimento, espera);
}
// Saiu da página (ou trocou de app) logo depois de mudar: salva na hora.
addEventListener("visibilitychange", () => { if (document.hidden && tempoAtend) { clearTimeout(tempoAtend); tempoAtend = null; salvarAtendimento(); } });
async function salvarAtendimento() {
  tempoAtend = null;
  if (salvandoAtend) { deNovoAtend = true; return; }
  const atendimento = atendimentoDaTela();
  const errado = semanaEdit.findIndex((f) => f && f.fim === f.ini);
  const al = faixa(atendimento.almoco);
  const problema = $("atendHorarioLig").checked && !atendimento.semana ? "Abra pelo menos um dia ou desligue o horário."
    : atendimento.semana && errado >= 0 ? `${DIAS_LONGOS[errado]}: abre e fecha na mesma hora. Mude um dos dois.`
    : al && hm(al.fim) <= hm(al.ini) ? "O fim do almoço precisa ser depois do início."
    : atendimento.volta && ms(atendimento.volta) <= Date.now() ? "A data de volta precisa ser depois de hoje." : "";
  if (problema) { definirStatusAtend("erro", problema + " (não salvo)"); return; }
  salvandoAtend = true;
  definirStatusAtend("salvando", "Salvando...");
  try {
    // Cópia completa na parte privada da conta (sempre aceita) e depois o perfil público.
    await comPrazo(fb.setDoc(fb.doc(fb.db, "usuarios", eu.uid), { atendimento }, { merge: true }), 15000).catch((e) => console.warn("Cópia do atendimento não salva:", e?.code || e));
    atendimentoPrivado = atendimento;
    const completo = await gravarAtendimentoPublico(atendimento);
    // Confere no servidor o que ficou gravado.
    const gravado = await lerAtendimentoDoServidor().catch(() => null);
    const esperado = completo ? atendimento : atendimentoCompativel(atendimento);
    const igual = gravado && mesmoResumo(gravado.horario, esperado.horario) && !!gravado.ausente === esperado.ausente
      && (!completo || (JSON.stringify(gravado.semana || null) === JSON.stringify(atendimento.semana) && (gravado.almoco || null) === atendimento.almoco));
    if (!gravado) definirStatusAtend("ok", "✓ Salvo neste aparelho. Aparece para os clientes quando a conexão voltar.");
    else if (!igual && !deNovoAtend) definirStatusAtend("erro", "Não ficou salvo como você escolheu. Mude de novo para tentar outra vez.");
    else definirStatusAtend("ok", completo ? "✓ Salvo" : "✓ Salvo (por enquanto os clientes veem o horário resumido)");
  } catch (e) {
    console.error(e);
    definirStatusAtend("erro", e?.code === "permission-denied" ? "O servidor recusou o atendimento. Fale com o suporte." : "Não foi possível salvar. Confira sua internet; vamos tentar de novo na próxima mudança.");
  } finally {
    salvandoAtend = false;
    if (deNovoAtend) { deNovoAtend = false; salvarAtendimento(); }
  }
}
// Atendimento salvo com as regras antigas no servidor: assim que as regras novas estiverem
// publicadas, grava o completo no perfil público (tenta no máximo uma vez por dia).
async function completarAtendimento() {
  const priv = atendimentoPrivado, pub = meuPerfil.atendimento || {};
  if (!priv || !privadoValeAtend(pub, priv)) return;
  let ultima = 0; try { ultima = Number(localStorage.getItem("hf-atend-antigas-" + eu.uid) || 0); } catch {}
  if (Date.now() - ultima < 864e5) return;
  if (!(await negociosDoUsuario()).length) return;
  try {
    const { resposta, ...semResposta } = priv;
    if (await gravarAtendimentoPublico(semResposta)) { meuPerfil.atendimento = { ...pub, ...semResposta }; console.info("[Atendimento] Perfil público completado."); }
  } catch (e) { console.warn("[Atendimento] Não completou:", e?.code || e?.message); }
}

// ======================================================
// Notas do negócio sobre o cliente (só o dono vê)
// ======================================================
const ETIQUETAS_PADRAO = ["Cliente fiel", "Cliente novo", "VIP", "Pagamento pendente", "Atenção", "Indicou amigos"];
const notasClientes = new Map();
async function carregarNotasClientes() {
  if (!(await negociosDoUsuario()).length) return;
  try {
    const snap = await fb.getDocs(fb.query(fb.collection(fb.db, "notas_clientes"), fb.where("donoId", "==", eu.uid), fb.limit(300)));
    snap.docs.forEach((d) => notasClientes.set(d.data().clienteId, d.data()));
    renderizarLista();
  } catch (e) { console.warn("Notas dos clientes indisponíveis:", e?.code || e); }
}
let notasBase = "", notasEtiquetas = [], notasDe = ""; // de quem são as notas que estão na tela
async function abrirNotas() {
  if (!ativa) return;
  // Lê a anotação de agora: a lista do começo tem só as 300 primeiras e pode estar velha (outro aparelho). Antes abria
  // em branco, e salvar apagava o que estava escrito.
  const cliente = ativa.outroId;
  let n;
  try {
    const d = await comPrazo(fb.getDoc(fb.doc(fb.db, "notas_clientes", `${eu.uid}_${cliente}`)), 8000);
    n = d.exists() ? d.data() : {};
    notasClientes.set(cliente, n);
  } catch (e) { console.warn("Notas do cliente:", e?.code || e); toast("Não deu para abrir as notas agora. Confira a internet e tente de novo."); return; }
  if (ativa?.outroId !== cliente) return;
  notasDe = cliente;
  notasEtiquetas = Array.isArray(n.etiquetas) ? [...n.etiquetas] : [];
  const quem = $("notasQuem");
  quem.replaceChildren();
  const av = document.createElement("div"); av.className = "avatar sm"; pintarAvatar(av, ativa.foto, ativa.nome);
  const tx = document.createElement("div"); const nm = document.createElement("strong"); nm.textContent = ativa.nome || "Cliente";
  const sb = document.createElement("small"); sb.textContent = "Anotações particulares do seu negócio";
  tx.append(nm, sb); quem.append(av, tx);
  $("notasTexto").value = n.nota || ""; $("notasNovaEtiqueta").value = "";
  notasBase = JSON.stringify(notasTela());
  pintarEtiquetas();
  abrirPainel("painelNotas");
}
function pintarEtiquetas() {
  const box = $("notasEtiquetas");
  box.replaceChildren();
  [...new Set([...ETIQUETAS_PADRAO, ...notasEtiquetas])].forEach((t) => {
    const b = document.createElement("button"); b.type = "button"; b.textContent = t;
    const on = notasEtiquetas.includes(t);
    b.className = on ? "on" : ""; b.setAttribute("aria-pressed", String(on));
    b.addEventListener("click", () => {
      if (on) notasEtiquetas = notasEtiquetas.filter((x) => x !== t);
      else if (notasEtiquetas.length >= 8) { toast("Até 8 etiquetas por cliente."); return; }
      else notasEtiquetas.push(t);
      pintarEtiquetas();
    });
    box.appendChild(b);
  });
}
function adicionarEtiqueta() {
  const t = $("notasNovaEtiqueta").value.trim().slice(0, 24);
  if (!t) return;
  if (!notasEtiquetas.includes(t)) { if (notasEtiquetas.length >= 8) { toast("Até 8 etiquetas por cliente."); return; } notasEtiquetas.push(t); }
  $("notasNovaEtiqueta").value = "";
  pintarEtiquetas();
}
$("notasAddEtiqueta").addEventListener("click", adicionarEtiqueta);
$("notasNovaEtiqueta").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); adicionarEtiqueta(); } });
const notasTela = () => {
  const e = [...notasEtiquetas], nova = $("notasNovaEtiqueta").value.trim().slice(0, 24); // escrita e não adicionada
  if (nova && !e.includes(nova) && e.length < 8) e.push(nova);
  return { etiquetas: e.slice(0, 8), nota: $("notasTexto").value.trim().slice(0, 1000) };
};
// Salva se mudou algo: pelo botão, pela seta ou pelo voltar do celular (antes, voltar perdia o que foi escrito).
async function salvarNotasCliente() {
  const clienteId = notasDe, tela = notasTela();
  if (!clienteId || JSON.stringify(tela) === notasBase) return;
  const antes = notasBase; notasBase = JSON.stringify(tela);
  const dados = { donoId: eu.uid, clienteId, ...tela, atualizadoEm: fb.serverTimestamp() };
  try {
    await semPrender(fb.setDoc(fb.doc(fb.db, "notas_clientes", `${eu.uid}_${clienteId}`), dados), 2500);
    notasClientes.set(clienteId, dados);
    renderizarLista();
    toast("Notas salvas");
  } catch (e) { console.error(e); if (notasDe === clienteId) notasBase = antes; toast("Não foi possível salvar as notas."); throw e; }
}
$("notasSalvar").addEventListener("click", () => salvarNotasCliente().then(voltarDoPainel, () => {}));

// ======================================================
// Notas (12/11/2026, pedido do dono): uma "conversa" fixa só sua no alto da lista, como um grupo só com você.
// Abre aqui mesmo, no lugar da conversa (a página notas.html dentro), sem sair das Mensagens.
// ======================================================
function resumoNotas() {
  let g = null;
  try { g = JSON.parse(localStorage.getItem(`hf-notas-${eu?.uid}`) || "null"); } catch {}
  const vivas = (g?.notas || []).filter((n) => !n.lixeira && !n.arquivada).sort((a, b) => (b.em || 0) - (a.em || 0));
  const ult = vivas[0];
  const tarefas = vivas.reduce((t, n) => t + (String(n.texto || "").match(/^\s*\[ \]/gm) || []).length, 0);
  const dH = new Date(), hoje = `${dH.getFullYear()}-${String(dH.getMonth() + 1).padStart(2, "0")}-${String(dH.getDate()).padStart(2, "0")}`; // dia daqui: pela hora mundial, depois das 21 h já era "amanhã"
  const atrasadas = vivas.filter((n) => n.prazo && n.prazo < hoje && /\[ \]/.test(n.texto || "")).length;
  const linha = ult ? (String(ult.titulo || "").trim() || String(ult.texto || "").split("\n").map((l) => l.replace(/^\s*(\[[ xX]\]|[•*-]|#+)\s*/, "").trim()).find(Boolean) || (ult.anexos?.length > 1 ? `${ult.anexos.length} anexos` : ult.anexos?.length ? { imagem: "Foto", audio: "Áudio" }[ult.anexos[0].tipo] || ult.anexos[0].nome : "") || String(ult.comentarios?.[0]?.t || "").slice(0, 80) || "Nota sem título") : "";
  return { n: vivas.length, ult, tarefas, atrasadas, linha };
}
function itemNotas() {
  const r = resumoNotas();
  const item = document.createElement("button");
  item.type = "button"; item.id = "convNotas";
  item.className = "conv-item conv-notas" + (minhasNotasAbertas() ? " ativa" : "");
  const av = document.createElement("div"); av.className = "avatar notas-av"; av.setAttribute("aria-hidden", "true");
  const main = document.createElement("div"); main.className = "conv-main";
  const l1 = document.createElement("div"); l1.className = "conv-linha";
  const nome = document.createElement("div"); nome.className = "conv-nome";
  const nm = document.createElement("span"); nm.className = "conv-nm"; nm.textContent = "Notas";
  const so = document.createElement("span"); so.className = "notas-so"; so.textContent = "Só você";
  // Alfinete = tirar o atalho da lista (volta em Configurações → Atalho para as Notas).
  const pin = document.createElement("span"); pin.className = "notas-pin"; pin.setAttribute("role", "button"); pin.tabIndex = 0;
  pin.title = "Tirar as Notas da lista"; pin.setAttribute("aria-label", "Tirar as Notas da lista de conversas");
  pin.appendChild(icone("pin", "i xs"));
  const tirarAtalho = async (e) => {
    e.preventDefault(); e.stopPropagation();
    if (!(await confirmarHF({ titulo: "Tirar as Notas da lista?", texto: "Suas notas continuam guardadas. Para pôr o atalho de volta: Configurações das Mensagens → Atalho para as Notas.", ok: "Tirar da lista", icone: "info", cor: "normal" }))) return;
    config.atalhoNotas = false; salvarConfig(); aplicarConfig?.(); renderizarLista();
    toast("Notas fora da lista. Ponha de volta nas Configurações.");
  };
  pin.addEventListener("click", tirarAtalho);
  pin.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") tirarAtalho(e); });
  nome.append(nm, so, pin);
  const quando = document.createElement("div"); quando.className = "conv-hora"; quando.textContent = r.ult ? dataLista(new Date(r.ult.em)) : "";
  l1.append(nome, quando);
  const l2 = document.createElement("div"); l2.className = "conv-linha";
  const pv = document.createElement("div"); pv.className = "conv-previa";
  if (r.atrasadas) { const a = document.createElement("span"); a.className = "notas-atraso"; a.textContent = `${r.atrasadas} ${r.atrasadas === 1 ? "atrasada" : "atrasadas"} · `; pv.appendChild(a); }
  const t = document.createElement("span");
  t.textContent = r.ult ? r.linha : "Anotações, listas e ideias · só você vê";
  if (!r.ult) t.className = "pv-nova";
  pv.appendChild(t);
  l2.appendChild(pv);
  if (r.tarefas) { const b = document.createElement("span"); b.className = "notas-tarefas"; b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 12.2l2.4 2.4 4.6-5"/></svg>'; b.append(r.tarefas > 99 ? "99+" : String(r.tarefas)); b.title = `${r.tarefas} ${r.tarefas === 1 ? "tarefa aberta" : "tarefas abertas"}`; b.setAttribute("aria-label", b.title); l2.appendChild(b); }
  main.append(l1, l2);
  item.append(av, main);
  item.setAttribute("aria-label", `Notas, só você vê${r.n ? `: ${r.n} ${r.n === 1 ? "nota" : "notas"}` : ""}${r.tarefas ? `, ${r.tarefas} ${r.tarefas === 1 ? "tarefa aberta" : "tarefas abertas"}` : ""}`);
  item.addEventListener("click", () => { if (selecionando || toqueTravado()) return; abrirMinhasNotas(); });
  return item;
}
const minhasNotasAbertas = () => !$("notasPane").hidden;
function abrirMinhasNotas({ historico = true } = {}) {
  if (historico && porCimaDaqui("notas.html")) return;
  if (ativa) fecharConversa({ historico: false });
  fecharPaineis();
  const q = $("quadroMinhasNotas");
  if (!q.getAttribute("src")) q.src = "notas.html";
  $("chatVazio").hidden = true; $("chatPane").hidden = true; $("notasPane").hidden = false;
  document.body.classList.add("chat-aberto", "notas-aberto");
  const url = "mensagens.html?notas=1";
  if (historico && !history.state?.notas) history.pushState({ notas: 1 }, "", url);
  else history.replaceState({ ...(history.state || {}), notas: 1 }, "", url);
  renderizarLista();
}
function fecharMinhasNotas({ historico = true } = {}) {
  if (!minhasNotasAbertas()) return;
  $("notasPane").hidden = true;
  document.body.classList.remove("chat-aberto", "notas-aberto");
  if (!ativa) $("chatVazio").hidden = false;
  if (historico) { if (history.state?.notas) history.back(); else history.replaceState({}, "", "mensagens.html"); }
  renderizarLista();
}
$("btnFecharNotas").addEventListener("click", () => fecharMinhasNotas());
window.__hfFecharNotas = () => fecharMinhasNotas(); // a seta de dentro da página das Notas
// a página das notas grava no aparelho: a prévia da lista acompanha
addEventListener("storage", (e) => { if (e.key === `hf-notas-${eu?.uid}`) { avisarNativa(); const it = $("convNotas"); if (it) it.replaceWith(itemNotas()); } });

// ======================================================
// Lista desenhada pelo app do Android (msgs-nativa.js / MsgLista.java, 23/12/2026)
// ======================================================
function avisarNativa() { try { casca()?.msgMudou?.(); } catch {} }
// A lista está à mostra, sem conversa, painel nem janela por cima? Só aí a do app aparece.
window.__hfMsgPronta = () => !!eu; // a casca espera isto para passar o que foi tocado no app
window.__hfMsgLivre = () => !!eu && !ativa && !recebido && !document.querySelector(".painel.aberto") && !minhasNotasAbertas() && !camadaAberta() && $("menuMsg").hidden;
// Lista, conversa ou nada: o que o app do Android desenha agora ("" = algo desta página está por cima: gaveta, painel, foto).
window.__hfMsgModo = () => {
  if (window.__hfMsgLivre()) return "lista";
  const livre = !!eu && !!ativa && !$("chatPane").hidden && !document.querySelector(".painel.aberto") && !minhasNotasAbertas() && !camadaAberta() && $("menuMsg").hidden && $("buscaChat").hidden && $("visualizador").hidden && painelE.hidden;
  return livre ? "c:" + ativa.id : "";
};
window.__hfMsgBarra = () => window.__hfMostrarTopoLista?.(true);
// O que só esta página sabe, para a lista do app mostrar igual.
window.__hfEstadoNativa = () => {
  if (!eu) return null;
  const novos = itensSuporte.filter((i) => i.naoLida), n = resumoNotas(), ras = {}, etq = {};
  for (const [id, t] of Object.entries(rascunhos())) ras[id] = String(t).replace(/\s+/g, " ").trim().slice(0, 120);
  for (const [u, x] of notasClientes) if (x?.etiquetas?.length) etq[u] = x.etiquetas.slice(0, 3).map(String);
  return {
    temNegocio: temNegocio === true, digitando: config.mostrarDigitando !== false, atalhoNotas: config.atalhoNotas !== false,
    rascunhos: ras, etiquetas: etq, previasOcultas: previasOcultas(),
    notas: { linha: n.linha.slice(0, 120), em: n.ult?.em || 0, tarefas: n.tarefas, atrasadas: n.atrasadas },
    suporte: { n: novos.length, texto: novos.length ? `${TEXTO_EQUIPE(novos[0])}: ${novos[0].tipo === "aviso" ? novos[0].titulo : novos[0].detalhe}`.replace(/^./, (c) => c.toUpperCase()).slice(0, 120) : "" }
  };
};
// Toques na lista do app que abrem algo daqui.
window.__hfDaNativa = (o) => {
  if (!eu) return;
  if (o.acao === "conversa") return abrirConversa(o.conversa); // a casca espera para tirar o "abrindo"
  else if (o.acao === "ligar") ligarPara(o.conversa, o.modo);
  else if (o.acao === "nova") abrirPainel("painelNova");
  else if (o.acao === "config") abrirPainel("painelConfig");
  else if (o.acao === "suporte") $("btnSuporte").click();
  else if (o.acao === "notas") abrirMinhasNotas();
  else if (o.acao === "tirarNotas") { config.atalhoNotas = false; salvarConfig(); renderizarLista(); }
};
// Conversa do app: o que ela precisa daqui (conversa-nativa.js).
app = ligarConversaNativa({
  $, casca, eu: () => eu, ativa: () => ativa, mensagens: () => mensagens, meuPerfil: () => meuPerfil, temMais: () => temMaisMsgs, carregando: () => $("msgs").firstElementChild?.dataset.carregando === "1" && !porCriar.has(ativa?.id) && Date.now() - abriuEm < 6000, enterEnvia: () => config.enterEnvia,
  hora: (m) => hora(paraData(m.criadoEm) || new Date()), dia: (m) => rotuloDia(paraData(m.criadoEm) || new Date()), reacoesDe, ehFigurinha, urlSegura, soEmojis, limparTexto, marcas: marcasDeLeitura, grupo: (id) => grupos.cabeca.get(id), noGrupo: (id) => cabecaDe(id) !== id, local: (id) => midiaLocal.get(id), dados: abrirDados, emojis: () => emojisRecentes(eu.uid), catsEmoji: () => EMOJI_CATS.map(([id, nome, ic]) => [nome, ic, listaDa(id).map(comTom).join(" ")]), buscarEmoji: (t) => buscarEmojis(t).slice(0, 120), tons: tonsDe, guardarTom,
  // O app viu mensagem nova nesta conversa; se a página não tem, a conexão dela parou.
  viu: (em) => setTimeout(() => { if (ativa && ms(ativa.dados?.atualizadoEm) < em - 1000) window.__hfReconectar?.(); }, 1500), usouEmoji: (e) => usarEmoji(eu.uid, e),
  protege: outroProtege, marca: () => { const n = meuPerfil.nickname ? "@" + meuPerfil.nickname : meuPerfil.nome || ""; const d = new Date(); return `${n} · ${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`; },
  enviar: () => { ultimoEnviado = null; ajustarAltura(); if ($("texto").value.trim() || anexo || cartaoPendente) enviar(); },
  responder, reagir: reagirMensagem, verReacoes: (m) => pilulaReacoes(m)?._ver(), menuMensagem: (m) => abrirMenuMensagem(m, 0, 0), figurinha: (m) => abrirFigurinhaRecebida(urlSegura(m.arquivoUrl), m.remetenteId === eu.uid),
  verEdicoes: (m) => verEdicoesHF({ atual: m.texto || "", editadaEm: m.editadaEm, edicoes: m.edicoes }), ouviu: (m) => { if (m.remetenteId !== eu.uid) marcarOuvido(m.id); },
  irPara: irParaMensagem, anteriores: carregarAnteriores, perfil: verPerfil, previa: abrirPreviaPerfil, opcoes: abrirMenuConversa, anexar: abrirAnexar, ligar: fazerLigacao,
  atendimento: abrirGavetaAtendimento, desafixar: () => fixarMensagem(null), fixada: () => { const id = ativa?.dados?.mensagemFixada?.id; if (id) irParaMensagem(id); },
  link: (u) => { try { const x = new URL(u); if (x.origin === location.origin) irPara(x.href); } catch {} },
  voltar: () => $("btnFecharConversa").click(),
  figurinhas: async () => { const [minhas, pacote] = await Promise.all([minhasFigurinhas(eu.uid), pacoteHelp()]); return { minhas: minhas.filter((x) => !x.pacote), favoritas: minhas.filter((x) => x.fav), recentes: minhas.filter((x) => x.usadoEm).sort((a, b) => b.usadoEm - a.usadoEm).slice(0, 15), pacote }; },
  mandarFig: (it) => enviarFigurinha(it.url, !it.id || it.pacote), criarFig: () => { abrirPainelEmoji("figurinhas"); abrirMenuCriar(); },
  menuFig: async (it) => { const g = it.id ? it : await usarFigurinhaSemUso(it.url); return app.menu({ titulo: it.texto || "Figurinha", secoes: [["", [
    { rotulo: "Enviar", icone: "enviar", acao: () => enviarFigurinha(it.url, !it.id || it.pacote) },
    { rotulo: g?.fav ? "Tirar das favoritas" : "Adicionar às favoritas", icone: "estrela-c", acao: async () => { const x = g || await guardarFigurinha(eu.uid, it.url, { pacote: true }); await atualizarFigurinha(x.id, { fav: !x.fav }); toast(x.fav ? "Tirada das favoritas" : "Adicionada às favoritas"); } },
    { rotulo: "Editar (salva uma nova)", icone: "lapis", acao: () => editarFigurinha(it.url) },
    it.id && !it.pacote && { rotulo: "Remover das suas figurinhas", icone: "lixo", perigo: true, acao: async () => { await apagarFigurinha(it.id); toast("Figurinha removida"); } }
  ].filter(Boolean)]] }); },
  grav: () => ({ modo: grav.modo || (grav.pedindo && grav.toque?.mostrar ? "segurando" : ""), tempo: relogio(grav.modo === "pausado" && grav.previa && !grav.previa.paused ? grav.previa.currentTime * 1000 : tempoGravado()), niveis: grav.niveis, ouvindo: !!grav.previa && !grav.previa.paused }),
  // Os mesmos passos dos botões daqui; o dedo é acompanhado pelo app.
  gravar: (v) => {
    if (v === "segurar") { if (grav.modo || grav.pedindo || !podeGravar()) return; const t = grav.toque = { id: "app", x: 0, y: 0, em: Date.now() }; iniciarGravacao("segurando"); setTimeout(() => { if (grav.toque === t && grav.pedindo) { t.mostrar = true; pintarGravacao(); } }, 160); return; }
    if (v === "soltar") { grav.toque = null; if (grav.pedindo) pintarGravacao(); if (grav.modo === "segurando") pararGravacao(true); return; }
    if (v === "soltou") { grav.toque = null; if (grav.pedindo) pintarGravacao(); if (grav.modo === "segurando") { grav.modo = "travado"; pintarGravacao(); } return; } // toque curto: segue gravando, travado
    if (v === "travar") { grav.toque = null; if (grav.modo === "segurando") { grav.modo = "travado"; vibrar(20); pintarGravacao(); } return; }
    if (v === "cancelar") { grav.toque = null; if (grav.pedindo) { grav.cancelou = true; pintarGravacao(); } else pararGravacao(false); return; }
    if (v === "voltar") { document.querySelector(".composer").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); return; }
    if (v === "pausa") pausarOuContinuar(); else if (v === "ouvir") ouvirPrevia(); else if (v === "enviar") pararGravacao(true);
  }
});
{ const cp = $("texto"), foco = cp.focus; cp.focus = (o) => { if (!noApp()) foco.call(cp, o); }; } // com a tela do app por cima, quem tem o teclado é ela
addEventListener("hf:aba-de-novo", () => { try { casca()?.msgTopo?.(); } catch {} });
$("cfgNativa").addEventListener("change", (e) => {
  ligarNativa(e.target.checked); try { casca()?.msgConferir?.(); } catch {}
  toast(e.target.checked ? "Ligada. Volte para a lista para ver." : "Desligada: a lista de antes está de volta.");
});

// ======================================================
// Ajuda e suporte sem sair das mensagens
// ======================================================
// link: abre direto um chamado ou aviso (suporte.html?chamado=... / ?aviso=...).
// No celular, dentro da rede, Suporte e Notas abrem por cima (rede-app.js abrirPagina), desenhados pelo app; no computador, no painel e ao lado da lista.
const porCimaDaqui = (url) => !embutido && matchMedia("(max-width: 820px)").matches && abrirPorCima(url);
function abrirSuporte(link = "") {
  if (porCimaDaqui(typeof link === "string" && link ? link : "suporte.html")) return;
  const q = $("quadroSuporte");
  if (typeof link === "string" && link) q.src = link;
  else if (!q.getAttribute("src")) q.src = "suporte.html";
  abrirPainel("painelSuporte");
}
$("btnSuporte").addEventListener("click", () => abrirSuporte(itensSuporte.find((i) => i.naoLida) ? "suporte.html" : ""));

// Suporte Help Floripa: respostas do suporte e avisos da equipe ainda não abertos aparecem
// numa faixa no topo da lista (conta oficial, com selo) e no número do botão de suporte.
let itensSuporte = [];
function pintarFaixaSuporte(itens) {
  itensSuporte = itens; avisarNativa();
  const novos = itens.filter((i) => i.naoLida);
  const b = $("badgeSuporte");
  b.hidden = !novos.length; b.textContent = novos.length > 9 ? "9+" : String(novos.length);
  const f = $("faixaSuporte");
  f.hidden = !novos.length;
  if (!novos.length) return;
  const nome = $("fsNome"); nome.replaceChildren("Suporte Help Floripa", seloOficial());
  const i = novos[0];
  $("fsTexto").textContent = `${TEXTO_EQUIPE(i).replace(/^./, (c) => c.toUpperCase())}: ${i.tipo === "aviso" ? i.titulo : i.detalhe}`;
  $("fsQtd").textContent = String(novos.length);
  f.setAttribute("aria-label", `Suporte Help Floripa, conta oficial: ${novos.length} ${novos.length === 1 ? "novidade" : "novidades"}`);
  f.onclick = () => abrirSuporte(novos.length === 1 ? linkEquipe(i) : "suporte.html");
}
// ======================================================
// Conta sem sair das mensagens (23/12/2026, pedido do dono): editar perfil, endereço, senha, e-mail e o resto das
// Configurações da conta abrem num painel daqui (configuracoes.html), e o voltar devolve para onde a pessoa estava.
// ======================================================
let contaDasConfig = false;
function abrirConta(parte = "") {
  const q = $("quadroConta");
  contaDasConfig = $("painelConfig").classList.contains("aberto");
  window.__hfParteConta = parte;
  let pronta = null; try { pronta = q.contentWindow?.__hfAbrirConta; } catch {}
  if (pronta) pronta(parte); else if (!q.getAttribute("src")) q.src = "configuracoes.html" + (parte ? "#" + parte : "");
  abrirPainel("painelConta");
}
document.querySelectorAll("[data-conta]").forEach((b) => b.addEventListener("click", () => abrirConta(b.dataset.conta)));
// Seta do menu da conta = fecha. "soTela": a janela de dentro (editar perfil, endereço) ainda está tirando o passo dela do
// histórico; o painel some já e o passo dele sai depois (passoDaConta), senão os dois "voltar" se atropelam.
window.__hfFecharConta = (soTela = false) => {
  if (!$("painelConta").classList.contains("aberto")) return;
  if (!soTela) { voltarDoPainel(); return; }
  fecharPaineis(); if (contaDasConfig) { $("painelConfig").classList.add("aberto"); mostrarPagConfig(history.state?.cfgPag || ""); }
};
window.__hfPassoDaConta = () => { if (history.state?.painel !== "painelConta") return; try { casca()?.segurarAba?.(); } catch {} history.back(); };
window.__hfIrDaConta = (url) => { if (/^suporte\.html/.test(url)) abrirSuporte(url); else irPara(url); };
// Selo de verificado ao lado do seu nome; tocar explica.
$("cfgSelo").addEventListener("click", () => confirmarHF({ titulo: "Perfil verificado", texto: "A equipe do Help Floripa conferiu seus documentos e confirmou que este perfil é seu.", ok: "Entendi", soOk: true, icone: "selo", cor: "normal" }));
// Salvou o perfil: o nome, o @ e a foto daqui mudam na hora.
window.__hfContaMudou = ({ nome, nickname, fotoPerfil } = {}) => {
  Object.assign(meuPerfil, { nome, nickname, fotoPerfil }); perfis.delete(eu.uid);
  $("cfgNome").textContent = nome || "Você"; $("cfgNick").textContent = nickname ? "@" + nickname : (eu.email || "");
  ["cfgAvatar", "barraAvatar"].forEach((id) => pintarAvatar($(id), fotoPerfil, nome || "Você"));  toast("Perfil atualizado");
};
document.querySelectorAll("[data-suporte]").forEach((a) => a.addEventListener("click", (e) => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  abrirSuporte();
}));

// ======================================================
// Foto de perfil (pelas configurações): mesma moldura do perfil
// ======================================================
const OPCOES_FOTO = { titulo: "Foto de perfil", dica: "O círculo mostra exatamente como sua foto aparece. Deixe o rosto dentro da linha tracejada.", proporcao: 1, circulo: true, larguraSaida: 480, qualidade: 0.86, limiteBytes: 250000 };
let salvandoFoto = false;
// url "" = sem foto (voltam as iniciais). O perfil público primeiro: se o servidor recusar, a conta não fica diferente dele.
async function guardarFotoPerfil(url) {
  await salvarPerfil({ fotoPerfil: url });
  await fb.setDoc(fb.doc(fb.db, "usuarios", eu.uid), { fotoPerfil: url }, { merge: true });
  meuPerfil.fotoPerfil = url;
  perfis.delete(eu.uid);
  const nome = meuPerfil.nome || eu.displayName || "Você";
  ["cfgAvatar", "barraAvatar"].forEach((id) => pintarAvatar($(id), url, nome));
}
async function trocarFotoPerfil(arquivo) {
  if (salvandoFoto) return;
  try {
    const dataUrl = await editarImagem(arquivo, OPCOES_FOTO);
    if (!dataUrl) return;
    salvandoFoto = true;
    toast("Salvando foto...");
    let url = dataUrl;
    if (storageFns && window.firebaseStorage) {
      try {
        const r = storageFns.ref(window.firebaseStorage, `fotosPerfil/${eu.uid}_${Date.now().toString(36)}.jpg`);
        await storageFns.uploadBytes(r, dataUrlParaBlob(dataUrl), { contentType: "image/jpeg", cacheControl: "public, max-age=31536000, immutable" });
        url = await storageFns.getDownloadURL(r);
      } catch (e) { console.warn("Storage indisponível, salvando no documento:", e); }
    }
    await guardarFotoPerfil(url);
    toast("Foto de perfil atualizada");
  } catch (e) { console.error(e); toast(e?.servidor ? e.message : "Não foi possível salvar a foto. Confira a internet e tente de novo."); }
  finally { salvandoFoto = false; }
}
async function removerFotoPerfil() {
  if (salvandoFoto || !(await confirmarHF({ titulo: "Remover a foto de perfil?", texto: "No lugar dela aparecem as iniciais do seu nome. Dá para pôr outra quando quiser.", ok: "Remover foto", cancelar: "Voltar", icone: "lixo" }))) return;
  salvandoFoto = true;
  try { await guardarFotoPerfil(""); toast("Foto de perfil removida"); }
  catch (e) { console.error(e); toast(e?.servidor ? e.message : "Não foi possível remover a foto. Confira a internet e tente de novo."); }
  finally { salvandoFoto = false; }
}
// Antes a galeria abria direto. A lista de fotos é a do próprio celular (o Android não deixa o app desenhar por cima dela);
// a escolha do que fazer é daqui.
function abrirOpcoesFoto() {
  if (salvandoFoto) { toast("Salvando a foto, só um instante."); return; }
  const tem = !!urlSegura(meuPerfil?.fotoPerfil);
  abrirOpcoes("Foto de perfil", [
    tem && { rotulo: "Ver foto", icone: "olho", acao: () => abrirVisualizador(meuPerfil.fotoPerfil) },
    matchMedia("(pointer: coarse)").matches && { rotulo: "Tirar foto", sub: "Com a câmera do celular", icone: "camera", acao: () => $("cfgCameraFoto").click() },
    { rotulo: "Escolher da galeria", sub: "Depois você ajusta o recorte", icone: "imagem", acao: () => $("cfgArquivoFoto").click() },
    tem && { rotulo: "Remover foto", icone: "lixo", perigo: true, acao: removerFotoPerfil }
  ].filter(Boolean));
}
["cfgTrocarFoto", "cfgFotoBt"].forEach((id) => $(id).addEventListener("click", abrirOpcoesFoto));
["cfgArquivoFoto", "cfgCameraFoto"].forEach((id) => $(id).addEventListener("change", () => {
  const f = $(id).files?.[0];
  $(id).value = "";
  if (f) trocarFotoPerfil(f);
}));

// ======================================================
// Configurações: respostas rápidas, contas bloqueadas, atalhos e restaurar
// ======================================================
// Por conta: num celular dividido, a outra conta via (e mandava) as respostas prontas de quem usou antes. As que já
// existiam no aparelho passam para a primeira conta que abrir.
function lerRespostas() {
  const CHAVE_RESPOSTAS = "hf-chat-respostas-" + (eu?.uid || "");
  try { const velhas = localStorage.getItem("hf-chat-respostas"); if (velhas && eu) { if (!localStorage.getItem(CHAVE_RESPOSTAS)) localStorage.setItem(CHAVE_RESPOSTAS, velhas); localStorage.removeItem("hf-chat-respostas"); } } catch {}
  try { const r = JSON.parse(localStorage.getItem(CHAVE_RESPOSTAS) || "[]"); return Array.isArray(r) ? r.filter((x) => typeof x === "string") : []; } catch { return []; }
}
function gravarRespostas(lista) { try { localStorage.setItem("hf-chat-respostas-" + eu.uid, JSON.stringify(lista.slice(0, 20))); } catch {} }
let editandoResp = null; // o texto da resposta que está sendo editada (null = nova)
function pintarRespostas() {
  const lista = lerRespostas(), box = $("rrLista");
  $("rrResumo").textContent = lista.length || "";
  box.replaceChildren(...lista.map((t) => {
    const l = elm("div", "rr-item" + (t === editandoResp ? " editando" : "")), tx = elm("button", "tx", t), rm = elm("button", "rm");
    tx.type = rm.type = "button"; tx.setAttribute("aria-label", "Editar: " + t); rm.setAttribute("aria-label", "Remover: " + t); rm.appendChild(usar("lixo"));
    tx.addEventListener("click", () => { editandoResp = t; $("rrTexto").value = t; pintarRespostas(); $("rrTexto").focus(); });
    rm.addEventListener("click", () => { gravarRespostas(lerRespostas().filter((x) => x !== t)); if (editandoResp === t) limparResposta(); else pintarRespostas(); toast("Resposta removida"); });
    l.append(tx, rm); return l;
  }));
  pintarCampoResposta();
}
function pintarCampoResposta() {
  const c = $("rrTexto"), n = c.value.length;
  $("rrConta").textContent = `${n}/300`; $("rrAdd").disabled = !c.value.trim(); $("rrAdd").textContent = editandoResp === null ? "Adicionar" : "Salvar"; $("rrCancelar").hidden = editandoResp === null;
  c.style.height = "auto"; if (c.scrollHeight) c.style.height = Math.min(260, c.scrollHeight + 2) + "px"; // cresce com o texto
}
function limparResposta() { editandoResp = null; $("rrTexto").value = ""; pintarRespostas(); }
$("rrTexto").addEventListener("input", pintarCampoResposta);
$("rrCancelar").addEventListener("click", limparResposta);
$("rrAdd").addEventListener("click", () => {
  const t = $("rrTexto").value.trim(), lista = lerRespostas(), i = editandoResp === null ? -1 : lista.indexOf(editandoResp);
  if (!t) return;
  if (lista.some((x, k) => x === t && k !== i)) { toast("Você já tem essa resposta."); return; }
  if (i < 0 && lista.length >= 20) { toast("Máximo de 20 respostas rápidas."); return; }
  if (i < 0) lista.push(t); else lista[i] = t;
  gravarRespostas(lista); limparResposta(); toast("Resposta rápida salva");
});
// Na conversa: escolhe uma resposta e ela vai para o campo de texto (a pessoa ainda pode editar).
function abrirRespostasRapidas() {
  const lista = lerRespostas();
  abrirOpcoes("Respostas rápidas", [
    ...lista.map((t) => ({ rotulo: t, icone: "responder", acao: () => {
      const campo = $("texto");
      campo.value = campo.value ? campo.value.trimEnd() + " " + t : t;
      campo.dispatchEvent(new Event("input", { bubbles: true }));
      campo.focus();
    } })),
    { rotulo: lista.length ? "Gerenciar respostas" : "Criar respostas rápidas", sub: lista.length ? "" : "Textos prontos, como \"Já estou a caminho\"", icone: "config", acao: () => { abrirPainel("painelConfig"); abrirPagConfig("respostas"); } }
  ]);
}

// Contas bloqueadas: lista com desbloquear.
async function pintarBloqueados() {
  const uids = [...bloqueios.meus];
  $("blqResumo").textContent = uids.length ? `${uids.length} ${uids.length === 1 ? "conta bloqueada" : "contas bloqueadas"}` : "Ninguém bloqueado";
  const box = $("blqBox");
  if (box.hidden) return;
  box.replaceChildren();
  if (!uids.length) { const v = document.createElement("div"); v.className = "vazio"; v.textContent = "Você não bloqueou ninguém."; box.appendChild(v); return; }
  await perfisDaLista(uids);
  const perfisB = await Promise.all(uids.map((u) => obterPerfil(u).catch(() => ({}))));
  uids.forEach((u, i) => {
    const p = perfisB[i] || {};
    const l = document.createElement("div"); l.className = "item";
    const av = document.createElement("div"); av.className = "avatar sm"; pintarAvatar(av, p.fotoPerfil, p.nome);
    const tx = document.createElement("span"); tx.className = "tx"; tx.textContent = p.nome || "Usuário";
    const b = document.createElement("button"); b.type = "button"; b.className = "btn-sec"; b.textContent = "Desbloquear";
    b.addEventListener("click", async () => {
      b.disabled = true;
      try {
        await fb.deleteDoc(fb.doc(fb.db, "bloqueios", `${eu.uid}_${u}`));
        bloqueios.meus.delete(u);
        if (ativa?.outroId === u) aplicarBloqueio();
        renderizarLista();
        toast(`${p.nome || "Contato"} desbloqueado`);
        pintarBloqueados();
      } catch { b.disabled = false; toast("Não foi possível desbloquear."); }
    });
    l.append(av, tx, b);
    box.appendChild(l);
  });
}
$("btnBloqueados").addEventListener("click", () => {
  const abrir = $("blqBox").hidden;
  $("blqBox").hidden = !abrir;
  $("btnBloqueados").setAttribute("aria-expanded", String(abrir));
  pintarBloqueados();
});

// Quem pode mandar mensagem (pref_publicas: msgPessoal / msgNegocios, conversa-acesso.js). Negócios só para quem tem.
async function pintarQuemManda() {
  const pref = await prefMensagens(fb, eu.uid, true);
  const grupo = (alvo, lista, campo) => {
    alvo.replaceChildren(...lista.map(([k, rot, sub]) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "cfg-msg-op" + (pref[campo] === k ? " on" : "");
      b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(pref[campo] === k));
      const r = document.createElement("span"); r.className = "radio";
      const tx = document.createElement("span"); tx.className = "tx";
      const t = document.createElement("strong"); t.textContent = rot; const sm = document.createElement("small"); sm.textContent = sub;
      tx.append(t, sm); b.append(r, tx);
      b.addEventListener("click", async () => {
        if (pref[campo] === k) return;
        try {
          await fb.setDoc(fb.doc(fb.db, "pref_publicas", eu.uid), { [campo]: k, atualizadoEm: fb.serverTimestamp() }, { merge: true });
          esquecerPrefMensagens(eu.uid); toast("Salvo"); pintarQuemManda();
        } catch (e) { toast(e?.code === "permission-denied" ? "Essa escolha passa a valer depois da publicação das regras novas." : "Não foi possível salvar agora."); }
      });
      return b;
    }));
  };
  grupo($("cfgMsgPessoal"), MSG_PESSOAL, "msgPessoal");
  grupo($("cfgLigacoes"), LIGACOES, "ligacoes");
  resumoLigar = { todos: "Todos", seguindo: "Quem eu sigo", ninguem: "Ninguém" }[pref.ligacoes];
  $("cfgMsgNegBox").hidden = temNegocio !== true;
  if (temNegocio) grupo($("cfgMsgNegocios"), MSG_NEGOCIOS, "msgNegocios");
  pintarResumosConfig();
  const n = conversas.filter((c) => c.pedido && !conversaOculta(c)).length;
  $("cfgSolResumo").textContent = n || "";
}

// Atalhos para as conversas restritas e arquivadas.
document.querySelectorAll("[data-ir-filtro]").forEach((b) => b.addEventListener("click", () => {
  const f = b.dataset.irFiltro;
  const pill = document.querySelector(`.pill[data-filtro="${f}"]`);
  if (pill) pill.hidden = false;
  // Espera o "voltar" do painel acabar: num celular lento ele chegava depois e abria de novo a conversa de antes.
  const depois = (fn) => {
    if (!history.state?.painel) { voltarDoPainel(); fn(); return; }
    let feito = false; const vai = () => { if (feito) return; feito = true; removeEventListener("popstate", ouvir); fn(); }, ouvir = () => setTimeout(vai, 0);
    addEventListener("popstate", ouvir); setTimeout(vai, 1200); voltarDoPainel();
  };
  depois(() => {
    if (ativa) fecharConversa();
    // Vindo da aba Chamadas a lista de conversas não é desenhada: volta antes para a aba de conversas.
    if (modo === "chamadas") { let m = "pessoal"; try { if (localStorage.getItem("hf-chat-modo") === "negocios" && temNegocio !== false) m = "negocios"; } catch {} trocarModo(m); }
    pill?.click();
    try { casca()?.msgFiltrar?.(f); } catch {}
  });
}));

// Restaurar padrões deste aparelho (online e confirmação de leitura são da conta: ficam como estão).
$("btnRestaurar").addEventListener("click", async () => {
  if (!(await confirmarHF({ titulo: "Restaurar o padrão?", texto: "Tema, papel de parede, tamanho do texto, sons e atalhos voltam ao padrão. As escolhas de privacidade e as suas respostas rápidas continuam como estão.", ok: "Restaurar", icone: "recarregar", cor: "normal" }))) return;
  // Nada de privacidade volta: quem escondeu "digitando" ou o texto da notificação continua escondido.
  config = { ...CONFIG_PADRAO, mostrarOnline: config.mostrarOnline, confirmacaoLeitura: config.confirmacaoLeitura, mostrarDigitando: config.mostrarDigitando, previaNotificacao: config.previaNotificacao };
  salvarConfig();
  avisarTextoNotif();
  renderizarLista();
  toast("Padrões restaurados");
});

// ======================================================
// Atalhos e botões gerais
// ======================================================
$("btnFecharConversa").addEventListener("click", () => {
  if (history.state?.conversa) history.back();
  else fecharConversa();
});
$("btnQuem").addEventListener("click", verPerfil);
$("btnMenuConversa").addEventListener("click", (e) => { e.stopPropagation(); abrirMenuConversa(); });
$("buscaConversas").addEventListener("input", () => {
  // Na aba Chamadas a mesma lupa procura nas ligações (pelo nome).
  if (modo === "chamadas") { buscaChamadas = $("buscaConversas").value; clearTimeout(window.__hfBuscaCham); window.__hfBuscaCham = setTimeout(renderizarChamadas, 200); return; }
  renderizarLista();
});
document.querySelectorAll(".pill").forEach((p) => p.addEventListener("click", () => {
  filtro = p.dataset.filtro;
  document.querySelectorAll(".pill").forEach((x) => {
    x.classList.toggle("on", x === p);
    x.setAttribute("aria-selected", x === p ? "true" : "false");
  });
  renderizarLista();
}));
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (!$("visualizador").hidden) return fecharVisualizador();
  if (!$("menuMsg").hidden) return fecharMenu();
  if (document.querySelector(".painel.aberto")) return voltarDoPainel();
  if (selecionando) return sairSelecao();
  if (!$("buscaChat").hidden) return fecharBuscaChat();
  if (respondendo) return cancelarResposta();
});

// ======================================================
// Inicialização
// ======================================================
function falhaGeral(texto) {
  $("carregandoApp").hidden = true;
  $("chatVazioTexto").textContent = texto;
  $("listaConversas").replaceChildren();
  const v = document.createElement("div");
  v.className = "lista-vazia";
  v.textContent = texto;
  $("listaConversas").appendChild(v);
}

async function iniciar() {
  for (let i = 0; i < 100 && (!window.firebaseAuth || !window.firebaseDb); i++) {
    await new Promise((r) => setTimeout(r, 50));
  }
  if (!window.firebaseAuth || !window.firebaseDb) {
    falhaGeral("Não foi possível conectar ao Help Floripa. Abra esta página pelo site (helpfloripa.com.br) e verifique sua internet.");
    return;
  }

  const [auth, firestore] = await Promise.all([
    import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js"),
    import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js"),
  ]);
  fb = { ...comReserva(firestore), db: window.firebaseDb };
  authMod = auth;
  // O Storage chega por fora: a conversa abre sem esperar por ele.
  Promise.resolve(window.firebaseStoragePronto).then(async () => {
    if (!window.firebaseStorage) return;
    try {
      storageFns = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js");
      $("inputArquivo").accept = "image/*,video/*";
      if (typeof (window.HFNativo || window.top?.HFNativo)?.camera === "function") $("inputCamera").accept = "image/*,video/*"; // câmera do app: foto e vídeo na mesma tela
      $("btnAnexar").setAttribute("aria-label", "Anexar foto ou vídeo");
    } catch { storageFns = null; }
  });

  auth.onAuthStateChanged(window.firebaseAuth, async (usuario) => {
    if (!usuario) { if (eu) apagarListas(eu.uid); if (window.__hfIrLogin) window.__hfIrLogin(); else irPara("login.html"); return; }
    if (eu?.uid === usuario.uid) return;
    eu = usuario;
    conferirEmail(eu);
    pintarListaGuardada(); lerChamadasGuardadas();
    // As duas leituras juntas (antes uma esperava a outra) e da cópia do aparelho quando houver.
    [meuPerfil] = await Promise.all([obterPerfil(eu.uid), carregarPrivacidade()]);
    setTimeout(conferirPerdidas, 1500); // o número da aba Chamadas não disputa com a lista de conversas
    const meuNome = meuPerfil.nome || eu.displayName || "Você";
    pintarAvatar($("cfgAvatar"), meuPerfil.fotoPerfil || eu.photoURL, meuNome);
    $("cfgNome").textContent = meuNome; $("cfgSelo").hidden = !meuPerfil.verificado;
    $("cfgNick").textContent = meuPerfil.nickname ? `@${meuPerfil.nickname}` : (eu.email || "");
    pintarAvatar($("barraAvatar"), meuPerfil.fotoPerfil || eu.photoURL, meuNome);

    atualizarBotaoEnviar();
    prepararRitmo(fb, eu.uid);
    conferirTemNegocio();
    ouvirConversas();
    ligarPuxarConversas();
    if (!chamadasLidas) setTimeout(() => { if (!chamadasLidas) lerChamadas().catch(() => {}); }, 5000); // 1ª vez neste aparelho: a aba Chamadas já abre pronta
    ouvirItensEquipe(fb, fb.db, eu.uid, pintarFaixaSuporte);
    setTimeout(completarAtendimento, 4000);
    // (2ª passada: "Ligar de novo" na tela do app acaba e volta para cá na mesma hora; o cartão só é escrito 15 s depois do fim)
    const cartoes = (t) => setTimeout(() => cartoesDeLigacoesNativas().catch(() => {}), t);
    cartoes(6000); cartoes(22000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) { cartoes(2000); cartoes(18000); } });
    carregarNotasClientes(); // etiquetas dos clientes (para quem tem negócio)
    $("carregandoApp").hidden = true;

    const recebidoId = pegarDaUrl(); // "Compartilhar" de outro app: sai do endereço antes de a conversa mexer nele
    if (recebidoId) receberCompartilhado(recebidoId).catch((e) => console.error("[Compartilhar]", e));
    // A lista fica no histórico, então "voltar" na conversa retorna para ela.
    const inicial = new URLSearchParams(location.search).get("conversa");
    // "Retornar" da notificação de chamada perdida (app do Android): abre a conversa e já liga de volta.
    // Só com o toque de AGORA ("em" = hora do toque, posta pelo app) e a página à vista. O pedido sai do endereço antes de tudo:
    // antes, com a internet lenta ou o app indo para o fundo, a página carregava muito depois e ligava sozinha (23/12/2026).
    const qLig = new URLSearchParams(location.search), ligarQ = qLig.get("ligar"), tocouEm = Number(qLig.get("em")) || 0;
    if (ligarQ) { qLig.delete("ligar"); qLig.delete("em"); history.replaceState(history.state, "", location.pathname + (qLig.toString() ? "?" + qLig : "")); }
    if (inicial && (ligarQ === "audio" || ligarQ === "video")) {
      const vale = () => !document.hidden && Math.abs(Date.now() - tocouEm) < 25000;
      const tentar = () => { if (!vale()) return; if (ativa?.id === inicial && !$("btnLigar").hidden) fazerLigacao(ligarQ); else setTimeout(tentar, 250); };
      if (vale()) setTimeout(tentar, 400); else setTimeout(() => toast("Toque no telefone ou na câmera, no alto, para ligar de volta."), 900);
    }
    if (new URLSearchParams(location.search).has("notas")) { history.replaceState({}, "", "mensagens.html"); abrirMinhasNotas(); }
    else if (!inicial) retomarPainel();
    else {
      // Na gaveta (por cima de outra página, ex.: "Responder" de dentro de um flash), a conversa abre sem passo
      // novo no histórico: um "voltar" fecha a gaveta e a pessoa volta para onde estava.
      let naGaveta = false; try { naGaveta = window.top !== window.self && window.top.location.origin === location.origin && !document.documentElement.classList.contains("na-rede"); } catch {}
      // Vindo de outra página do site para responder (ex.: caixa de perguntas do flash, &volta=1): também sem passo
      // novo, então UM "voltar" (ou a seta do topo) volta para lá — e o flash reabre.
      const volta = new URLSearchParams(location.search).get("volta") === "1";
      if (naGaveta || volta) abrirConversa(inicial, { historico: false });
      else { history.replaceState({}, "", "mensagens.html"); abrirConversa(inicial); }
    }
  });
}

iniciar().catch((e) => {
  console.error(e);
  falhaGeral("Não foi possível carregar as mensagens agora. Tente novamente em instantes.");
});

// ======================================================
// Emojis e figurinhas (09/11/2026): painel no lugar do teclado, como no WhatsApp.
// Emojis: recentes + categorias + busca em português (emojis.js). Figurinhas (figurinhas.js): criar de uma foto,
// importar .webp do WhatsApp, favoritas, recentes, as suas e o pacote da Help Floripa. Tocar envia na hora.
// ======================================================
const painelE = $("painelEmoji"), corpoE = $("peCorpo"), catsE = $("peCats"), buscaE = $("peBusca");
let abaE = "emojis", selTexto = null;
function painelAberto() { return !painelE.hidden; }
// Mesma altura do teclado deste celular (medida quando ele abre): trocar um pelo outro não faz a conversa pular.
const alturaPainelE = () => Math.round(Math.max(250, Math.min(Number(localStorage.getItem("hf-altura-teclado")) || 300, innerHeight * 0.44)));
(() => {
  let maior = innerHeight;
  addEventListener("resize", () => {
    if (innerWidth > 820) return;
    const h = Math.min(innerHeight, window.visualViewport?.height || innerHeight);
    if (document.activeElement?.id !== "texto") { maior = innerHeight; return; }
    maior = Math.max(maior, innerHeight);
    if (maior - h > 160 && maior - h < 480) try { localStorage.setItem("hf-altura-teclado", String(Math.round(maior - h))); } catch {}
  });
})();
function abrirPainelEmoji(aba) {
  const campo = $("texto");
  selTexto = { ini: campo.selectionStart ?? campo.value.length, fim: campo.selectionEnd ?? campo.value.length };
  if (document.activeElement === campo) campo.blur(); // fecha o teclado
  if (aba) abaE = aba;
  painelE.style.setProperty("--pe-h", alturaPainelE() + "px");
  painelE.hidden = false; painelE.classList.add("aberto");
  $("btnEmoji").setAttribute("aria-expanded", "true");
  pintarPainelE();
  requestAnimationFrame(() => window.__hfMedirTela?.());
}
function fecharPainelEmoji() {
  if (painelE.hidden) return;
  painelE.hidden = true; painelE.classList.remove("aberto", "expandido"); painelE.style.removeProperty("--pe-h"); fecharMenuFig();
  $("btnEmoji").setAttribute("aria-expanded", "false");
  buscaE.value = "";
  requestAnimationFrame(() => window.__hfMedirTela?.());
}
// Arrastar para cima = painel maior (como no WhatsApp); para baixo = volta ao tamanho normal ou fecha.
// Vale pela alça e pelo topo do painel. Na lista, rolar só rola (antes a 1ª rolagem já aumentava o painel); puxar para baixo
// no começo dela diminui ou fecha.
(() => {
  const normal = alturaPainelE;
  // Grande, ainda sobra conversa à vista (antes ficava só uma tirinha e parecia que a conversa tinha sumido).
  const maximo = () => Math.max(normal() + 60, Math.round((window.visualViewport?.height || innerHeight) * .62));
  let ar = null, semClique = false;
  const altura = () => painelE.getBoundingClientRect().height;
  const aplicar = (h) => { painelE.style.setProperty("--pe-h", Math.round(h) + "px"); window.__hfMedirTela?.(); };
  const comecar = (y) => { ar = { y0: y, h0: altura(), ult: y, t: performance.now(), v: 0, ativo: false }; };
  const mover = (y) => {
    if (!ar) return false;
    if (!ar.ativo) { if (Math.abs(y - ar.y0) < 8) return false; ar.ativo = true; painelE.classList.add("arrastando"); }
    const agora = performance.now(); ar.v = (y - ar.ult) / Math.max(1, agora - ar.t); ar.ult = y; ar.t = agora;
    aplicar(Math.max(110, Math.min(maximo(), ar.h0 + (ar.y0 - y))));
    return true;
  };
  const terminar = () => {
    if (!ar) return; const a = ar; ar = null;
    painelE.classList.remove("arrastando");
    if (!a.ativo) return;
    semClique = true; setTimeout(() => { semClique = false; }, 60);
    const h = altura(), n = normal(), mx = maximo(), estava = painelE.classList.contains("expandido");
    if (a.v < -0.45 || (a.v <= 0.45 && h > (n + mx) / 2)) expandir(true);
    else if ((a.v > 0.45 && !estava) || h < n * 0.62) { fecharPainelEmoji(); }
    else expandir(false);
  };
  function expandir(sim) {
    painelE.classList.toggle("expandido", sim);
    aplicar(sim ? maximo() : normal());
    $("peAlca").setAttribute("aria-label", sim ? "Arraste para baixo para diminuir" : "Arraste para cima para ver mais");
  }
  window.__hfPeExpandir = expandir;
  painelE.addEventListener("pointerdown", (e) => {
    if (!e.target.closest(".pe-alca, .pe-topo") || e.target.closest("input")) return;
    comecar(e.clientY);
    const mv = (ev) => { if (mover(ev.clientY)) ev.preventDefault(); };
    const up = () => { terminar(); removeEventListener("pointermove", mv); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); };
    addEventListener("pointermove", mv, { passive: false }); addEventListener("pointerup", up); addEventListener("pointercancel", up);
  });
  painelE.addEventListener("click", (e) => { if (semClique) { e.preventDefault(); e.stopPropagation(); } }, true);
  $("peAlca").addEventListener("click", () => expandir(!painelE.classList.contains("expandido")));
  let tq = null;
  corpoE.addEventListener("touchstart", (e) => { if (e.touches.length !== 1) { tq = null; return; } tq = { y: e.touches[0].clientY, x: e.touches[0].clientX, decidido: false, painel: false }; }, { passive: true });
  corpoE.addEventListener("touchmove", (e) => {
    if (!tq) return;
    const y = e.touches[0].clientY, dy = y - tq.y, dx = e.touches[0].clientX - tq.x;
    if (!tq.decidido) {
      if (Math.abs(dy) < 8 && Math.abs(dx) < 8) return;
      tq.decidido = true;
      tq.painel = Math.abs(dy) > Math.abs(dx) && corpoE.scrollTop <= 0 && dy > 0;
      if (tq.painel) comecar(tq.y);
    }
    if (tq.painel) { e.preventDefault(); mover(y); }
  }, { passive: false });
  const fimToque = () => { if (tq?.painel) terminar(); tq = null; };
  corpoE.addEventListener("touchend", fimToque); corpoE.addEventListener("touchcancel", fimToque);
  addEventListener("resize", () => { if (!painelE.hidden && painelE.classList.contains("expandido")) aplicar(maximo()); });
})();
$("btnEmoji").addEventListener("click", () => { if (painelAberto()) { fecharPainelEmoji(); $("texto").focus(); } else abrirPainelEmoji(); });
// tocar no campo de texto = volta o teclado (o painel sai)
$("texto").addEventListener("pointerdown", () => fecharPainelEmoji());
painelE.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); if (menuFig) fecharMenuFig(); else fecharPainelEmoji(); } });
painelE.querySelectorAll("[data-pe]").forEach((b) => b.addEventListener("click", () => { abaE = b.dataset.pe; buscaE.value = ""; pintarPainelE(); }));
buscaE.addEventListener("input", () => pintarCorpoE());
// Apagar (⌫): tira o último caractere/emoji antes do cursor, sem abrir o teclado
$("peApagar").addEventListener("click", () => {
  const campo = $("texto"); const ini = selTexto?.ini ?? campo.value.length, fim = selTexto?.fim ?? ini;
  let antes = campo.value.slice(0, ini);
  if (fim === ini && antes) {
    const partes = typeof Intl !== "undefined" && Intl.Segmenter ? [...new Intl.Segmenter("pt", { granularity: "grapheme" }).segment(antes)].map((x) => x.segment) : [...antes];
    partes.pop(); antes = partes.join("");
  }
  campo.value = antes + campo.value.slice(fim);
  selTexto = { ini: antes.length, fim: antes.length };
  campo.dispatchEvent(new Event("input", { bubbles: true }));
  ajustarAltura(); atualizarBotaoEnviar();
});
function porEmoji(e) {
  const campo = $("texto"); const ini = selTexto?.ini ?? campo.value.length, fim = selTexto?.fim ?? ini;
  campo.value = campo.value.slice(0, ini) + e + campo.value.slice(fim);
  selTexto = { ini: ini + e.length, fim: ini + e.length };
  campo.dispatchEvent(new Event("input", { bubbles: true }));
  ajustarAltura(); atualizarBotaoEnviar();
  usarEmoji(eu?.uid, e);
}
// A busca ocupa o lugar das categorias só enquanto a pessoa pesquisa.
function mostrarBuscaE(sim) {
  $("peBuscaCx").hidden = !sim; catsE.hidden = sim;
  $("peLupa").setAttribute("aria-expanded", String(sim)); $("peLupa").querySelector("use").setAttribute("href", sim ? "#i-fechar" : "#i-lupa");
  $("peLupa").setAttribute("aria-label", sim ? "Fechar a pesquisa" : "Pesquisar");
}
$("peLupa").addEventListener("click", () => {
  const abrir = $("peBuscaCx").hidden;
  mostrarBuscaE(abrir);
  if (abrir) buscaE.focus(); else if (buscaE.value) { buscaE.value = ""; pintarCorpoE(); }
});
$("peNovo").addEventListener("click", (e) => { e.stopPropagation(); abrirMenuCriar(); });
function pintarPainelE() {
  painelE.querySelectorAll("[data-pe]").forEach((b) => b.setAttribute("aria-selected", b.dataset.pe === abaE ? "true" : "false"));
  painelE.classList.toggle("figs", abaE === "figurinhas");
  buscaE.placeholder = abaE === "emojis" ? "Pesquisar emoji" : "Pesquisar figurinha";
  mostrarBuscaE(!!buscaE.value);
  $("peApagar").hidden = abaE !== "emojis"; $("peNovo").hidden = abaE !== "figurinhas";
  pintarCorpoE();
}
function botaoEmoji(base, fixo) {
  let e = fixo ? base : comTom(base);
  const b = elm("button", null, e); b.type = "button"; b.setAttribute("aria-label", e);
  const tons = tonsDe(base);
  if (tons.length) {
    // Segurar = escolher o tom de pele (fica guardado para este emoji)
    b.classList.add("tem-tom");
    let t = 0, segurou = false;
    const abrir = () => { segurou = true; navigator.vibrate?.(12); abrirTons(b, tons, (novo, i) => { guardarTom(base, i); e = novo; b.textContent = novo; b.setAttribute("aria-label", novo); porEmoji(novo); }); };
    b.addEventListener("pointerdown", () => { segurou = false; clearTimeout(t); t = setTimeout(abrir, 420); });
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => b.addEventListener(ev, () => clearTimeout(t)));
    b.addEventListener("contextmenu", (ev) => { ev.preventDefault(); clearTimeout(t); if (!segurou) abrir(); });
    b.addEventListener("click", () => { if (segurou) { segurou = false; return; } porEmoji(e); });
  } else b.addEventListener("click", () => porEmoji(e));
  return b;
}
function abrirTons(b, tons, escolher) {
  fecharMenuFig();
  const m = elm("div", "pe-menu pe-tons"); m.setAttribute("role", "menu"); m.setAttribute("aria-label", "Tom de pele");
  tons.forEach((x, i) => { const o = elm("button", null, x); o.type = "button"; o.setAttribute("role", "menuitem"); o.addEventListener("click", (ev) => { ev.stopPropagation(); fecharMenuFig(); escolher(x, i); }); m.appendChild(o); });
  painelE.appendChild(m); menuFig = m;
  const p = painelE.getBoundingClientRect(), r = b.getBoundingClientRect(), w = m.offsetWidth;
  m.style.left = Math.max(6, Math.min(p.width - w - 6, r.left - p.left + r.width / 2 - w / 2)) + "px";
  m.style.top = Math.max(4, r.top - p.top - m.offsetHeight - 6) + "px";
  setTimeout(() => document.addEventListener("pointerdown", (ev) => { if (menuFig === m && !m.contains(ev.target)) fecharMenuFig(); }, { once: true, capture: true }), 0);
}
// Desenhos das categorias (traço, como os outros ícones; antes eram emojis apagados)
const IC_CAT = {
  pessoas: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14.2a4.2 4.2 0 0 0 7 0M9 9.6v.2M15 9.6v.2"/>',
  natureza: '<path d="M12 20v-7M12 13c0-4 3-7.5 8-8 .3 5-2.6 8.3-8 8zM12 15.5c0-3-2.6-5.3-7-5.5 0 4 2.5 6 7 5.5z"/>',
  comida: '<path d="M4.5 9.5h13v5a5 5 0 0 1-5 5h-3a5 5 0 0 1-5-5zM17.5 11h1a2.3 2.3 0 0 1 0 4.6h-1.2M8 6.5V4.5M11 6.5V4.5M14 6.5V4.5"/>',
  atividades: '<circle cx="12" cy="12" r="8.5"/><path d="M12 8.2l3.6 2.6-1.4 4.3H9.8l-1.4-4.3zM12 3.5v4.7M20 9.5l-4.4 1.3M17 19l-2.8-3.9M7 19l2.8-3.9M4 9.5l4.4 1.3"/>',
  viagem: '<path d="M5 16.5v-4.2L6.8 7.5A2 2 0 0 1 8.7 6h6.6a2 2 0 0 1 1.9 1.5l1.8 4.8v4.2zM5 12.3h14M7 16.5V19M17 16.5V19M8 14.4h.2M15.8 14.4h.2"/>',
  objetos: '<path d="M9.5 18h5M10 20.5h4M8.9 15A6 6 0 1 1 15.1 15c-.6.5-.8 1-.8 1.7H9.7c0-.7-.2-1.2-.8-1.7z"/>',
  simbolos: '<path d="M12 19.5S4.5 15 4.5 9.7A4 4 0 0 1 12 7.9a4 4 0 0 1 7.5 1.8C19.5 15 12 19.5 12 19.5z"/>',
  bandeiras: '<path d="M6 21V4M6 5c4-2 7 2 12 0v9c-5 2-8-2-12 0"/>',
};
function icCat(id) { const x = elm("span", "pe-ic"); x.innerHTML = `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${IC_CAT[id]}</svg>`; return x.firstChild; }
function secaoE(id, titulo, extra) {
  const h = elm("div", "pe-sec", titulo); h.dataset.sec = id;
  if (extra) h.appendChild(elm("small", null, extra));
  return h;
}
function pintarCorpoE() {
  fecharMenuFig();
  if (abaE === "figurinhas") { pintarFigurinhas(); return; }
  const termo = buscaE.value.trim();
  corpoE.replaceChildren(); catsE.replaceChildren();
  if (termo) {
    const achados = buscarEmojis(termo);
    if (!achados.length) { corpoE.appendChild(elm("div", "pe-vazio", "Nenhum emoji para “" + termo + "”. Tente outra palavra, como feliz, amor ou festa.")); return; }
    const g = elm("div", "pe-grade"); achados.forEach((e) => g.appendChild(botaoEmoji(e)));
    corpoE.append(secaoE("busca", "Resultados"), g);
    return;
  }
  const recentes = emojisRecentes(eu?.uid);
  const grupos = [];
  if (recentes.length) grupos.push(["recentes", "Recentes", null, recentes]);
  EMOJI_CATS.forEach(([id, nome, ic]) => grupos.push([id, nome, ic, listaDa(id)]));
  for (const [id, nome, , lista] of grupos) {
    const g = elm("div", "pe-grade");
    lista.forEach((e) => g.appendChild(botaoEmoji(e, id === "recentes")));
    corpoE.append(secaoE(id, nome), g);
  }
  grupos.forEach(([id, nome, ic]) => {
    const b = elm("button"); b.type = "button"; b.dataset.cat = id; b.setAttribute("aria-label", nome); b.title = nome;
    b.appendChild(ic ? icCat(id) : usar("relogio", "i"));
    b.addEventListener("click", () => { const h = corpoE.querySelector(`[data-sec="${id}"]`); if (h) corpoE.scrollTo({ top: h.offsetTop - 4, behavior: "smooth" }); });
    catsE.appendChild(b);
  });
  marcarCatE();
}
// categoria acesa conforme a rolagem
function marcarCatE() {
  const secs = [...corpoE.querySelectorAll("[data-sec]")];
  let atualId = secs[0]?.dataset.sec;
  const off = 30 + (corpoE.querySelector(".pe-humor")?.offsetHeight || 0);
  for (const h of secs) if (h.offsetTop - corpoE.scrollTop <= off) atualId = h.dataset.sec;
  catsE.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.cat === atualId));
}
corpoE.addEventListener("scroll", () => requestAnimationFrame(marcarCatE), { passive: true });

// ---------- figurinhas ----------
let menuFig = null;
function fecharMenuFig() {
  if (!menuFig) return;
  const m = menuFig; menuFig = null;
  document.querySelectorAll(".pe-fig.segurada").forEach((x) => x.classList.remove("segurada"));
  m.classList.add("saindo"); setTimeout(() => m.remove(), 160);
}
// Atalhos de humor (como "Oi", "Haha", "Amor" do WhatsApp): filtram pelo texto das figurinhas.
const HUMORES = [["👋", "Oi", /\boi\b|ol[aá]|bom dia|boa (noite|tarde)|e a[ií]/], ["😂", "Haha", /k{3,}|haha|rs\b|rindo/], ["❤️", "Amor", /ame[il]|amo|amor|lind/],
  ["🙏", "Valeu", /valeu|obrigad|parab[eé]ns/], ["👍", "Ok", /combinado|fechado|\bok\b|beleza|pix|chegando|volto/], ["😮", "Uau", /s[eé]rio|uau|nossa|hmm/], ["😢", "Triste", /poxa|triste|chor/]];
let humorE = null;
async function pintarFigurinhas() {
  const termo = semAcentoCham(buscaE.value.trim());
  const [minhas, pacote] = await Promise.all([eu ? minhasFigurinhas(eu.uid) : [], pacoteHelp()]);
  if (abaE !== "figurinhas") return;
  const topoAntes = corpoE.scrollTop;
  corpoE.replaceChildren(); catsE.replaceChildren();
  const daConta = minhas.filter((x) => !x.pacote);
  const favoritas = minhas.filter((x) => x.fav);
  const recentes = minhas.filter((x) => x.usadoEm).sort((a, b) => b.usadoEm - a.usadoEm).slice(0, 15);
  const grade = (lista, opc = {}) => {
    const g = elm("div", "pe-figs");
    if (opc.criar) {
      const c = elm("button", "pe-criar"); c.type = "button";
      const ic = elm("span", "pe-criar-ic"); ic.appendChild(usar("adicionar", "i"));
      c.append(ic, elm("b", null, "Criar"), elm("small", null, "figurinha"));
      c.addEventListener("click", (e) => { e.stopPropagation(); abrirMenuCriar(); });
      g.appendChild(c);
    }
    lista.forEach((it) => g.appendChild(tileFig(it)));
    return g;
  };
  // fileira de humores (fica presa no alto ao rolar)
  const hum = elm("div", "pe-humor"); hum.setAttribute("role", "toolbar"); hum.setAttribute("aria-label", "Filtrar por humor");
  HUMORES.forEach(([e, n, re]) => {
    const b = elm("button", "pe-chip" + (humorE === n ? " on" : "")); b.type = "button"; b.append(elm("span", "pe-chip-e", e), elm("span", null, n)); b.setAttribute("aria-pressed", String(humorE === n));
    b.addEventListener("click", () => { humorE = humorE === n ? null : n; buscaE.value = ""; corpoE.scrollTop = 0; pintarFigurinhas(); });
    hum.appendChild(b);
  });
  corpoE.appendChild(hum);
  const re = humorE ? HUMORES.find((h) => h[1] === humorE)?.[2] : null;
  if (termo || re) {
    const todas = [...pacote.itens, ...daConta];
    const achadas = todas.filter((x) => { const t = semAcentoCham(x.texto || ""); return termo ? t.includes(termo) : re.test(t); });
    if (!achadas.length) corpoE.appendChild(elm("div", "pe-vazio", termo ? "Nenhuma figurinha com “" + buscaE.value.trim() + "”." : `Nenhuma figurinha de “${humorE}” ainda. Crie uma com texto!`));
    else corpoE.append(secaoE("busca", termo ? "Resultados" : `${HUMORES.find((h) => h[1] === humorE)[0]} ${humorE}`, `${achadas.length}`), grade(achadas));
    pintarCatsFig([]);
    return;
  }
  const secoes = [];
  if (recentes.length) secoes.push(["recentes", "Recentes", "relogio", recentes]);
  if (favoritas.length) secoes.push(["favoritas", "Favoritas", "estrela-c", favoritas]);
  secoes.push(["minhas", "Suas figurinhas", "figurinha", daConta, true]);
  secoes.push(["helpfloripa", pacote.nome || "Help Floripa", null, pacote.itens]);
  for (const [id, nome, , lista, criar] of secoes) {
    // Ainda sem nenhuma: um convite numa linha só, no lugar do quadrado com um vazio ao lado e do texto comprido.
    if (id === "minhas" && !lista.length) {
      const c = elm("button", "pe-convite"); c.type = "button"; c.dataset.sec = "minhas";
      const ic = elm("span", "pe-criar-ic"); ic.appendChild(usar("adicionar", "i"));
      const t = elm("span"); t.append(elm("b", null, "Criar figurinha"), elm("small", null, "De uma foto ou importada do WhatsApp"));
      c.append(ic, t); c.addEventListener("click", (e) => { e.stopPropagation(); abrirMenuCriar(); });
      corpoE.appendChild(c); continue;
    }
    corpoE.append(secaoE(id, nome, id === "minhas" ? `${daConta.length}` : id === "helpfloripa" ? `Pacote · ${lista.length}` : ""), grade(lista, { criar }));
  }
  pintarCatsFig(secoes);
  corpoE.scrollTop = topoAntes;
  marcarCatE();
}
// Barra de baixo das figurinhas: uma por seção + "Criar" sempre à mão
function pintarCatsFig(secoes) {
  catsE.replaceChildren();
  secoes.forEach(([id, nome, ic]) => {
    const b = elm("button"); b.type = "button"; b.dataset.cat = id; b.setAttribute("aria-label", nome); b.title = nome;
    if (ic) b.appendChild(usar(ic, "i")); else { const im = elm("img"); im.src = "figurinhas/capa.png"; im.alt = ""; im.dataset.semSuave = "1"; im.style.cssText = "width:24px;height:24px;object-fit:contain"; b.appendChild(im); }
    b.addEventListener("click", () => { const h = corpoE.querySelector(`[data-sec="${id}"]`); if (h) corpoE.scrollTo({ top: h.offsetTop - 50, behavior: "smooth" }); });
    catsE.appendChild(b);
  });
}
// Criar: da galeria, da câmera (selfie) ou importar uma pronta
function abrirMenuCriar() {
  fecharMenuFig();
  const m = elm("div", "pe-menu"); m.setAttribute("role", "menu");
  m.appendChild(elm("div", "pe-menu-tit", "Nova figurinha"));
  const op = (ic, txt, sub, fn) => { const b = elm("button"); b.type = "button"; b.setAttribute("role", "menuitem"); const t = elm("span", "pe-menu-tx"); t.append(elm("b", null, txt), elm("small", null, sub)); b.append(usar(ic, "i"), t); b.addEventListener("click", () => { fecharMenuFig(); fn(); }); m.appendChild(b); };
  op("imagem", "Criar de uma foto", "Recorte, tire o fundo, escreva e desenhe", () => { $("inputFigurinha").removeAttribute("data-arquivos"); $("inputFigurinha").click(); });
  op("camera", "Tirar uma foto", "Abre a câmera e depois o editor", () => $("inputFigCamera").click());
  op("baixar", "Importar figurinha", "Arquivo .webp do WhatsApp (animada também)", () => { $("inputFigurinha").setAttribute("data-arquivos", ""); $("inputFigurinha").click(); });
  op("fechar", "Cancelar", "", () => {});
  painelE.appendChild(m); menuFig = m;
}
function tileFig(it) {
  const b = elm("button", "pe-fig"); b.type = "button"; b.setAttribute("aria-label", it.texto ? `Figurinha ${it.texto}` : "Figurinha");
  const im = elm("img"); im.src = it.url; im.alt = ""; im.loading = "lazy"; im.decoding = "async"; im.dataset.semSuave = "1";
  b.appendChild(im);
  if (it.fav) { const f = usar("estrela-c", "fav"); b.appendChild(f); }
  let segurou = false, t = null;
  b.addEventListener("pointerdown", () => { segurou = false; clearTimeout(t); t = setTimeout(() => { segurou = true; navigator.vibrate?.(12); abrirMenuFig(it, b); }, 450); });
  ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => b.addEventListener(ev, () => clearTimeout(t)));
  b.addEventListener("contextmenu", (e) => { e.preventDefault(); if (!segurou) { segurou = true; abrirMenuFig(it, b); } });
  b.addEventListener("click", () => { if (segurou) { segurou = false; return; } enviarFigurinha(it.url, !it.id || it.pacote); });
  return b;
}
// Segurar uma figurinha (como no WhatsApp): a figurinha fica marcada na grade e abre uma folha por cima do painel com
// ela grande, de onde ela vem e as opções. Tocar fora (no fundo escurecido), em Fechar ou voltar fecha.
async function abrirMenuFig(it, tile) {
  fecharMenuFig();
  document.querySelector(".pe-folha-fundo")?.remove();
  tile?.classList.add("segurada");
  const fundo = elm("div", "pe-menu pe-folha-fundo"); fundo.setAttribute("role", "dialog"); fundo.setAttribute("aria-label", "Opções da figurinha");
  const folha = elm("div", "pe-folha");
  const fechar = elm("button", "pe-folha-x"); fechar.type = "button"; fechar.setAttribute("aria-label", "Fechar"); fechar.appendChild(usar("fechar", "i"));
  fechar.addEventListener("click", fecharMenuFig);
  const prev = elm("div", "pe-folha-fig"); const im = elm("img"); im.src = it.url; im.alt = it.texto ? `Figurinha ${it.texto}` : "Figurinha"; im.dataset.semSuave = "1"; prev.appendChild(im);
  const origem = it.pacote || !it.id ? "Pacote Help Floripa" : "Suas figurinhas";
  const leg = elm("div", "pe-folha-leg"); leg.append(elm("b", null, it.texto || "Figurinha"), elm("span", null, " · " + origem));
  const topo = elm("div", "pe-folha-topo"); topo.append(fechar, prev, leg);
  const lista = elm("div", "pe-folha-ops"); lista.setAttribute("role", "menu");
  const op = (ic, txt, fn, perigo) => { const b = elm("button", perigo ? "perigo" : ""); b.type = "button"; b.setAttribute("role", "menuitem"); b.append(usar(ic, "i"), document.createTextNode(txt)); b.addEventListener("click", async () => { fecharMenuFig(); await fn(); pintarFigurinhas(); }); lista.appendChild(b); };
  op("enviar", "Enviar", () => enviarFigurinha(it.url, !it.id || it.pacote));
  const guardado = it.id ? it : await usarFigurinhaSemUso(it.url);
  op("estrela-c", guardado?.fav ? "Tirar das favoritas" : "Adicionar às favoritas", async () => { const g = guardado || await guardarFigurinha(eu.uid, it.url, { pacote: true }); await atualizarFigurinha(g.id, { fav: !g.fav }); toast(g.fav ? "Tirada das favoritas" : "Adicionada às favoritas"); });
  op("lapis", "Editar (salva uma nova)", async () => { await editarFigurinha(it.url); });
  if (it.id && !it.pacote) op("lixo", "Remover das suas figurinhas", async () => { await apagarFigurinha(it.id); toast("Figurinha removida"); }, true);
  folha.append(elm("span", "pe-folha-alca"), topo, lista);
  fundo.appendChild(folha);
  // tocar fora da folha (no fundo) fecha
  fundo.addEventListener("pointerdown", (e) => { if (e.target === fundo) { e.preventDefault(); fecharMenuFig(); } });
  // folha na tela toda (como no WhatsApp): o fundo escuro cobre a conversa e o painel; tocar em qualquer parte fora fecha
  fundo.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); fecharMenuFig(); } });
  document.body.appendChild(fundo); menuFig = fundo;
  requestAnimationFrame(() => fechar.focus({ preventScroll: true }));
}
// já está guardada (como recente/favorita)? (não marca uso)
async function usarFigurinhaSemUso(url) { try { const l = await minhasFigurinhas(eu.uid); return l.find((x) => x.url === url) || null; } catch { return null; } }

async function enviarFigurinha(url, doPacote) {
  if (!ativa || !eu) return;
  if (emailPendente(eu)) { mostrarAvisoEmail(eu); toast(MSG_EMAIL); return; }
  const conv = ativa.id, resposta = respondendo;
  try {
    const dado = await paraDataUrl(url);
    const dados = { remetenteId: eu.uid, texto: "", criadoEm: fb.serverTimestamp(), tipoArquivo: "imagem", arquivoUrl: dado, nomeArquivo: NOME_FIG };
    if (resposta) dados.resposta = { id: resposta.id, texto: resumoMensagem(resposta).slice(0, 160), remetenteId: resposta.remetenteId };
    if (ativa?.id === conv) cancelarResposta();
    usarFigurinha(eu.uid, url, doPacote).then(() => { if (abaE === "figurinhas" && painelAberto()) pintarFigurinhas(); });
    await publicarMensagem(conv, dados);
  } catch (e) {
    console.error("Figurinha:", e);
    toast(e?.code === "limite-diario" || (e?.message && !e?.code) ? e.message : "Não foi possível enviar a figurinha.");
  }
}
// Escolheu um arquivo: WebP 512×512 (do WhatsApp) entra direto; foto abre o editor.
async function editarFigurinha(url) {
  try {
    const img = await new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = url; });
    const r = await criarFigurinha(img, { forma: "livre", contorno: false, titulo: "Editar figurinha" });
    if (!r) return;
    await guardarFigurinha(eu.uid, r.url, r.texto ? { texto: r.texto } : {});
    toast("Nova figurinha salva");
  } catch (e) { console.warn(e); toast("Não foi possível editar esta figurinha."); }
}
["inputFigurinha", "inputFigCamera"].forEach((id) => $(id).addEventListener("change", async () => {
  const arq = $(id).files?.[0]; $(id).value = "";
  if (!arq) return;
  try {
    const r = await prepararArquivo(arq);
    const feito = r.pronta ? { url: r.url } : await criarFigurinha(r.img);
    const url = feito?.url;
    if (!url) return;
    await guardarFigurinha(eu.uid, url, feito.texto ? { texto: feito.texto } : {});
    toast(r.pronta ? "Figurinha importada" : "Figurinha criada");
    abaE = "figurinhas"; humorE = null; if (!painelAberto()) abrirPainelEmoji("figurinhas"); else pintarPainelE();
  } catch (e) { console.warn(e); toast(e?.message === "Escolha uma imagem." ? e.message : "Não foi possível usar essa imagem."); }
}));
// Figurinha recebida: ver grande, guardar nas suas e favoritar
async function abrirFigurinhaRecebida(url, minha) {
  const { corpo, fechar } = abrirGaveta("Figurinha");
  const box = elm("div", "fgv");
  const im = elm("img"); im.src = url; im.alt = "Figurinha"; im.dataset.semSuave = "1";
  box.appendChild(im);
  const ja = eu ? await jaGuardada(eu.uid, url) : null;
  if (ja) {
    box.appendChild(elm("small", null, "Já está nas suas figurinhas."));
    const fav = elm("button", "pv-btn"); fav.type = "button"; fav.append(usar("estrela-c", "i s"), document.createTextNode(ja.fav ? "Tirar das favoritas" : "Favoritar"));
    fav.addEventListener("click", async () => { await atualizarFigurinha(ja.id, { fav: !ja.fav }); toast(ja.fav ? "Tirada das favoritas" : "Adicionada às favoritas"); fechar(); });
    box.appendChild(fav);
  } else {
    box.appendChild(elm("small", null, minha ? "Você enviou esta figurinha." : "Guarde para usar nas suas conversas. Fica salva neste aparelho."));
    const add = elm("button", "pv-btn pri"); add.type = "button"; add.append(usar("adicionar", "i s"), document.createTextNode("Adicionar às suas figurinhas"));
    add.addEventListener("click", async () => { try { await guardarFigurinha(eu.uid, url, {}); toast("Figurinha guardada"); } catch { toast("Não foi possível guardar neste aparelho."); } fechar(); });
    const fav = elm("button", "pv-btn"); fav.type = "button"; fav.append(usar("estrela-c", "i s"), document.createTextNode("Adicionar às favoritas"));
    fav.addEventListener("click", async () => { try { await guardarFigurinha(eu.uid, url, { fav: true }); toast("Adicionada às favoritas"); } catch { toast("Não foi possível guardar neste aparelho."); } fechar(); });
    box.append(add, fav);
  }
  corpo.appendChild(box);
}


// ======================================================
// Topo e barra de baixo que somem ao descer a lista (13/11/2026, pedido do dono: como no Diário/Comunidade/Perfil).
// No celular, o título, a busca, as abas e os filtros viram uma "cabeça" que fica por cima da lista (a lista ganha o
// espaço dela no começo); ao descer, a cabeça sobe e a barra de baixo e o "+" descem acompanhando o dedo; ao subir,
// voltam. Parou no meio = termina sozinho (por requestAnimationFrame, vale com "remover animações").
// ======================================================
(function topoQueSomeNaLista() {
  const sidebar = document.querySelector(".sidebar"), lista = $("listaConversas");
  const topo = sidebar?.querySelector(":scope > .side-top");
  if (!sidebar || !lista || !topo) return;
  const celular = matchMedia("(max-width: 820px)");
  const cabeca = document.createElement("div");
  cabeca.className = "side-cabeca";
  sidebar.insertBefore(cabeca, topo);
  for (const sel of [".side-top", ".search", ".modos", ".pills", ".faixa-recebido", ".faixa-suporte"]) {
    const el = sidebar.querySelector(":scope > " + sel); if (el) cabeca.appendChild(el);
  }
  let desl = 0, H = 0, ultimo = 0, anim = 0, tFim = 0;
  const ligado = () => celular.matches && !document.documentElement.classList.contains("embutido");
  const medir = () => {
    if (!ligado()) { lista.style.paddingTop = ""; H = 0; return; }
    H = cabeca.offsetHeight;
    lista.style.paddingTop = H + "px";
  };
  const aplicar = (v) => {
    desl = v;
    const k = H ? v / H : 0;
    cabeca.style.transform = v ? `translate3d(0, ${-v}px, 0)` : "";
    const b = $("barraRede"), fab = $("btnNovaConversa");
    const bh = b ? b.offsetHeight + 2 : 0;
    const t = k ? `translate3d(0, ${(k * bh).toFixed(1)}px, 0)` : "";
    if (b) b.style.transform = t;
    if (fab) fab.style.transform = t;
    document.body.classList.toggle("lista-topo-some", H > 0 && v >= H - 1);
  };
  const animar = (alvo) => {
    cancelAnimationFrame(anim);
    const de = desl, t0 = performance.now(), dur = 200;
    if (de === alvo) return;
    const passo = (agora) => {
      const p = Math.min(1, (agora - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      aplicar(de + (alvo - de) * e);
      if (p < 1) anim = requestAnimationFrame(passo);
    };
    anim = requestAnimationFrame(passo);
  };
  lista.addEventListener("scroll", () => {
    const y = Math.max(0, lista.scrollTop), d = y - ultimo;
    ultimo = y;
    if (!H || document.body.classList.contains("selecionando")) return;
    cancelAnimationFrame(anim);
    let v = Math.min(H, Math.max(0, desl + d));
    if (y < H) v = Math.min(v, y); // perto do começo, nunca esconde mais do que rolou
    aplicar(v);
    clearTimeout(tFim);
    tFim = setTimeout(() => { if (desl > 0 && desl < H) animar(desl > H / 2 && lista.scrollTop > H ? H : 0); }, 120);
  }, { passive: true });
  // Mostrar de novo: trocar de aba (Pessoal/Negócios/Chamadas), focar a busca, seleção, voltar à aba na rede.
  window.__hfMostrarTopoLista = (na) => { if (na) aplicar(0); else animar(0); };
  $("buscaConversas")?.addEventListener("focus", () => animar(0));
  new MutationObserver(() => { if (document.body.classList.contains("selecionando")) animar(0); }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  addEventListener("hf:gaveta", () => { if (window.__hfGavetaAberta !== false) animar(0); });
  // A cabeça muda de altura (faixa do suporte, filtros, busca do celular): a lista acompanha.
  try { new ResizeObserver(() => { const antes = H; medir(); if (desl > H) aplicar(H); else if (antes !== H) aplicar(desl); }).observe(cabeca); } catch {}
  celular.addEventListener?.("change", () => { medir(); aplicar(0); });
  medir();
})();
