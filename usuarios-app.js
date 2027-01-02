// Código da página (saiu de dentro do HTML para ficar guardado no aparelho pelo service worker: a página abre mais rápido).
import { anotarVazia, eraVazia } from "./rapido.js?v=2";
import { capaDaArea, categoriaDaCapa } from "./capa-tipo.js?v=3";
import { ligarTelaNativa } from "./tela-nativa.js?v=25";
import { ligarPuxar } from "./puxar-atualizar.js?v=32";
import {
  $, ms, paraData, LIMITE_DOC, el, icone, iniciais, urlSegura, pintarAvatar, pintarCapa, nomeCidade, numero, tempoRelativo, dataCompleta,
  toast, erroAmigavel, notificar, abrirFolha, fecharFolha, pilha, abrirOpcoes, abrirLista, confirmarHF,
  fb, authFns, storageFns, eu, refUsuario, dados, perfis, meusSeguindo, meusBloqueios, bloqueadoPor, restritos, escondido, ganchos,
  obterPerfil, lerOrdenado, editarPublicacao, comMencoes, salvarImagem, iniciarRede, meusSeguindoPronto, carregarMeusSeguindo, alternarSeguir, botaoSeguir, linhaPessoa, pessoasEmPilha, blocoCasado,
  removerSeguidor, bloquear, desbloquear, alternarRestricao, compartilharPerfil,
  barraInteracao, montarComentarios, abrirCompositor, montarBarraRede, pintarBarraRede, ouvirAvisos, editarImagem, conferirEmail,
  fotosDoPost, carrosselFotos, idsSalvos, listaColecoes, gravarColecoes, novaColecao, escolherColecao, alternarSalvo, coracaoNaFoto, abrirQuemCurtiu, silenciado, alternarSilenciar, marcarVista, definirOrigem, lerResumosEstrelas, contarComentarios, blocoEnquete, blocoCaixa, atualizarMinhasPublicacoes, apagarFlashesDaPublicacao
, protegerSe, proteger, ehProtegido
} from "./rede.js?v=290";
import { ligarEditarPerfil, abrirEditar, abrirOpcoesFoto, abrirOpcoesCapa, voltarDepoisDeEditar } from "./editar-perfil.js?v=52";
import { buscarPessoas } from "./pessoas.js?v=12";
import { abrirDenuncia } from "./denuncias.js?v=35";
import { camposEndereco, textoCidade } from "./endereco.js?v=1";
import { salvarPerfil } from "./funcoes.js?v=9";
import { avaliarNegocio, avaliarCliente, lerResumo, estrelas, pintarEstrelas } from "./avaliacoes.js?v=36";
import { lerLinks, pintarLinks, pintarProfissao, esquecerLinks } from "./links-perfil.js?v=5";
import { abrirDetalhe as abrirPerfilNegocio, prepararConversa } from "./vitrine.js?v=189";
import { anelNegocio, esquecerFlashesNegocio } from "./flash-negocio.js?v=32";
import { semPausados } from "./planos-base.js?v=18";
import { novaPublicacao, definirAoPublicarDiario, anelNoPerfil, novoFlash, novoFlashComVideo, voltarAoFlash, novoDestaque, abrirArquivo, editarDestaquePorId } from "./stories.js?v=261";
window.__hfFlashComVideo = (arq) => novoFlashComVideo(arq);
import { abrirVerificacao, explicarSelo } from "./verificacao.js?v=247";
import { completarGuardados, apagarComGuardado, motivoTexto } from "./guardar.js?v=1";
import { partesDoTexto, rodapeHashtags } from "./texto-pub.js?v=3";
import { casca, irPagina, abrirPorCima } from "./quadro-rede.js?v=7";
import { abrirComentarios, nomeCurto, adiantarNumeros } from "./rede.js?v=290";
import { marcarBarra } from "./barra-rede.js?v=40";
import { docsPorIds } from "./leituras.js?v=10";
import { corpoDaPublicacao } from "./corpo-post.js?v=34";
import { segurarTile, linkPub, compartilharPub, quemPublicou, abrirPreviaPub } from "./previa-pub.js?v=23";
import { lerModoDuo } from "./duo-modo.js?v=13";
import { salaoNoPerfil } from "./salao-base.js?v=4";
import { textoOffline, ehErroOffline } from "./sem-internet.js?v=9";

// ======================================================
// Estado desta página (o resto vem de rede.js)
// ======================================================
let postsLidos = false, contagemLida = false; // antes da resposta: o último número conhecido ou "–" (nunca 0)
let meusPosts = [], postsSemResposta = false; // sem internet: vazio não quer dizer "nunca publicou"
let meusVinculos = [];
let telaApp = null; // o desenho desta página para o app (tela-nativa.js)

// ======================================================
// Cabeçalho de perfil (seu e dos outros)
// ======================================================

function montarCabecalho(raiz) {
  raiz.replaceChildren($("tplPerfil").content.cloneNode(true));
  const el = (n) => raiz.querySelector(`[data-el="${n}"]`);
  const stat = (n) => raiz.querySelector(`[data-stat="${n}"]`);
  return { raiz, el, stat };
}

// ---------- O que aparece no perfil (12/11/2026, pedido dele: perfil enxuto, o resto só se a pessoa ativar) ----------
// pref_publicas/{uid}: negociosNoPerfil (já existia) e perfil {cidade, nota, destaques}. Padrão: tudo aparece.
const cachePref = new Map();
function prefPublicas(uid) {
  if (!cachePref.has(uid)) cachePref.set(uid, fb.getDoc(fb.doc(fb.db, "pref_publicas", uid)).then((d) => (d.exists() ? d.data() : {})).catch(() => ({})));
  return cachePref.get(uid);
}
// O que vem depois do nome (profissão, pronomes, redes) fica no aparelho: aparece junto com o resto e o servidor só corrige (26/12/2026, print do dono:
// a profissão e o LinkedIn chegavam atrasados). Sai ao sair da conta (confirmar.js).
const CAMPOS_PREF = ["pronomes", "profissao", "perfil", "negociosNoPerfil", "redes"];
const lerExtras = () => { try { const x = JSON.parse(localStorage.getItem("hf-pf-extra-" + eu.uid) || "{}"); return x && typeof x === "object" ? x : {}; } catch { return {}; } };
function guardarExtra(uid, o) { try { const t = lerExtras(), x = { ...t[uid], ...o, em: Date.now() }; delete t[uid]; const l = Object.entries(t).slice(-29); l.push([uid, x]); localStorage.setItem("hf-pf-extra-" + eu.uid, JSON.stringify(Object.fromEntries(l))); } catch {} }
// Com negócios ao lado, no máximo 4 lugares para as redes (3 e "+N").
function pintarRedes(h, links = h._links) { if (!links) return; h._links = links; pintarLinks(h.el("links"), links, { proprio: h === meuCab, max: h.el("negocios").hidden ? 5 : 4 }); }
const soPref = (p) => Object.fromEntries(CAMPOS_PREF.filter((k) => p?.[k] !== undefined).map((k) => [k, p[k]]));
function pintarCopia(h, uid) {
  if (h._copiaDe === uid) return; h._copiaDe = uid; const x = lerExtras()[uid]; if (!x) return;
  h._linkedin = x.links?.linkedin || null; h._linksTx = JSON.stringify(x.links || {});
  if (x.pref) aplicarPref(h, x.pref);
  if (x.links && h.el("links")) pintarRedes(h, x.links);
}
const mostraNoPerfil = (pref, k) => k === "negocios" ? pref?.negociosNoPerfil !== false : pref?.perfil?.[k] !== false;
async function salvarPref(campos) {
  const atual = await prefPublicas(eu.uid);
  const novo = { ...atual, ...campos, perfil: { ...(atual.perfil || {}), ...(campos.perfil || {}) } };
  if (!campos.perfil) delete novo.perfil;
  cachePref.set(eu.uid, Promise.resolve(novo));
  try {
    await fb.setDoc(fb.doc(fb.db, "pref_publicas", eu.uid), { ...campos, atualizadoEm: fb.serverTimestamp() }, { merge: true });
    return true;
  } catch (e) {
    cachePref.set(eu.uid, Promise.resolve(atual));
    toast(e?.code === "permission-denied" ? "Essa escolha passa a valer depois da publicação das regras novas." : "Não foi possível salvar agora.");
    return false;
  }
}
function salaoAqui(h, uid, nome) {
  const corpo = h?.raiz.querySelector(".pf2");
  salaoNoPerfil(fb, corpo, eu.uid, uid, String(nome || "").split(" ")[0]).catch(() => {});
  if (corpo && !corpo._salaoOuve) { corpo._salaoOuve = true; addEventListener("hf:destaques", () => { if (corpo.isConnected) salaoNoPerfil(fb, corpo, eu.uid, uid, String(nome || "").split(" ")[0]).catch(() => {}); }); }
}
// Cidade, avaliação e destaques seguem a escolha (também no seu perfil: você vê como os outros veem).
function aplicarPref(h, pref) {
  h.raiz.querySelectorAll(".pf-handle .pf-cidade").forEach((x) => { x.hidden = !mostraNoPerfil(pref, "cidade"); });
  h.raiz.querySelectorAll(".pf2, .pf-corpo").forEach((x) => x.classList.toggle("sem-destaques", !mostraNoPerfil(pref, "destaques")));
  // Pronomes e profissão (opcionais). No seu perfil vale também a cópia da conta (antes das regras novas).
  const meu = h === meuCab;
  const pron = String(pref?.pronomes || (meu ? dados.pronomes : "") || "").trim(), prof = String(pref?.profissao || (meu ? dados.profissao : "") || "").trim();
  const ep = h.el("pron"), ef = h.el("prof");
  if (ep) { ep.textContent = pron; ep.hidden = !pron; }
  h._prof = prof;
  if (ef) pintarProfissao(ef, prof, h._linkedin, { proprio: meu });
}

function preencherCabecalho(h, p, { posts = 0, seguidores = 0, seguindo = 0 } = {}) {
  pintarCapa(h.el("capa"), p.fotoCapa);
  pintarAvatar(h.el("avatar"), p.fotoPerfil, p.nome);
  h.el("nome").textContent = p.nome || "Usuário";
  h.el("selo").hidden = !p.verificado;
  // Tocar no selo: o que ele quer dizer (como nas outras redes).
  const selo = h.el("selo"); selo.setAttribute("role", "button"); selo.tabIndex = 0;
  selo.onclick = (e) => { e.stopPropagation(); explicarSelo(p.nome || ""); };
  const handle = h.el("handle");
  handle.replaceChildren();
  // O @ fica no topo (o seu e o de quem você visita): embaixo do nome só a cidade. Sem topo (outros lugares), mostra.
  if (p.nickname && h !== meuCab && h !== ppCab) {
    const s = document.createElement("span");
    s.textContent = "@" + p.nickname;
    handle.appendChild(s);
  }
  const cidade = textoCidade({ cidade: nomeCidade(p.cidade || p.cidadeNome), uf: p.uf });
  if (cidade) {
    // Tocar na cidade abre a CIDADE no mapa (nunca o endereço da pessoa).
    const s = document.createElement("a"); s.className = "pf-cidade";
    s.href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(cidade.replace("/", ", ") + ", Brasil");
    s.target = "_blank"; s.rel = "noopener"; s.title = "Ver " + cidade + " no mapa";
    s.append(icone("pin", "i xs"), document.createTextNode(cidade));
    handle.appendChild(s);
  }
  const bio = h.el("bio");
  bio.textContent = p.bio || "";
  bio.classList.remove("vazia");
  bio.hidden = !p.bio;
  // Perfil de quem protege o conteúdo: capa com a marca d'água e capa/foto fora da impressão (e tira de quem não protege).
  if (h !== meuCab) {
    const capa = h.el("capa"), avt = h.el("avatar");
    const uidAqui = h._protUid = p.uid;
    // Lido aqui (não pelo protegerSe): abrir outro perfil enquanto este carregava não pode deixar a proteção errada.
    (uidAqui ? obterPerfil(uidAqui) : Promise.resolve({})).then((pp) => {
      if (h._protUid !== uidAqui) return;
      const sim = ehProtegido(pp) && uidAqui !== eu?.uid;
      proteger(capa, { midias: [capa], ativo: sim });
      proteger(avt, { ativo: sim });
    }).catch(() => {});
  }
  for (const [k, v] of [["posts", posts], ["seguidores", seguidores], ["seguindo", seguindo]]) h.stat(k).querySelector(".num").textContent = v == null ? "–" : numero(v);
}
// Perfil pessoal sem a média das estrelas (13/11/2026, pedido dele): a avaliação fica só nos perfis de negócio.
// Links (Instagram/WhatsApp) em ícones pequenos embaixo da bio; cada um com "quem pode ver" (links-perfil.js).
function pintarLinksPerfil(h, uid, { proprio = false } = {}) {
  const alvo = h?.el("links");
  if (!alvo) return;
  pintarCopia(h, uid);
  // pref_publicas.redes diz quais redes a pessoa tem: lê só essas (sem o campo, tenta todas).
  prefPublicas(uid).then((pref) => lerLinks(fb, uid, { proprio, dados: proprio ? dados : null, redes: pref?.redes }))
    .then((l) => {
      if (h.el("links") !== alvo) return; const tx = JSON.stringify(l); h._linksOk = true;
      if (tx === h._linksTx && h.el("prof")?.childNodes.length) return; h._linksTx = tx; guardarExtra(uid, { links: l });
      pintarRedes(h, l);
      h._linkedin = l.linkedin || null;
      pintarProfissao(h.el("prof"), h._prof || "", h._linkedin, { proprio });
    })
    .catch(() => {});
}

// ---------- meu perfil ----------
let meuCab = null;
function renderizarMeuPerfil() {
  if (!meuCab) {
    meuCab = montarCabecalho($("meuPerfil"));
    // Botões de foto e capa
    const btnCapa = document.createElement("button");
    btnCapa.type = "button";
    btnCapa.className = "pf-editar-capa so-icone";
    btnCapa.setAttribute("aria-label", "Trocar a capa"); btnCapa.title = "Trocar a capa";
    btnCapa.append(icone("camera", "i xs"));
    btnCapa.addEventListener("click", () => abrirOpcoesCapa(true));
    meuCab.el("capa").appendChild(btnCapa);
    // Sem o "+" na foto (13/11/2026, pedido dele): o novo flash fica no Diário e na foto grande (tocar e segurar).
    segurarFoto(meuCab.raiz.querySelector(".pf-avatar-wrap"), () => ({ uid: eu.uid, p: dados, proprio: true }));
    anelNoPerfil(meuCab.el("avatar"), eu.uid);
    voltarAoFlash(); // voltou de um link aberto de dentro de um flash
    // Ações
    const acoes = meuCab.el("acoes");
    const bEditar = document.createElement("button");
    bEditar.type = "button"; bEditar.className = "btn sec icone"; bEditar.id = "meuPerfilEditar";
    bEditar.setAttribute("aria-label", "Editar perfil"); bEditar.title = "Editar perfil"; bEditar.appendChild(icone("lapis", "i s"));
    bEditar.addEventListener("click", () => abrirEditar());
    // Três ícones pequenos na linha do nome (27/12/2026, pedido do dono: os botões grandes roubavam espaço): editar · Meu diário · ⋯, com o resto.
    const bMais = document.createElement("button");
    bMais.type = "button"; bMais.className = "btn sec icone"; bMais.id = "meuPerfilMais";
    bMais.setAttribute("aria-label", "Mais opções do perfil"); bMais.title = "Mais opções";
    bMais.appendChild(icone("pontos", "i s"));
    bMais.addEventListener("click", menuMeuPerfil);
    acoes.append(bEditar, bMais); meuCab.raiz.querySelector(".pf-ident").prepend(acoes);
    salaoAqui(meuCab, eu.uid, dados.nome); // o ícone do Meu diário, antes do ⋯
    // Estatísticas
    meuCab.stat("posts").addEventListener("click", () => $("painelPosts").scrollIntoView({ behavior: "smooth", block: "start" }));
    meuCab.stat("seguidores").addEventListener("click", () => abrirListaRelacoes(eu.uid, "seguidores"));
    meuCab.stat("seguindo").addEventListener("click", () => abrirListaRelacoes(eu.uid, "seguindo"));
  }
  pintarMeuSocial();
  preencherCabecalho(meuCab, dados, { posts: postsLidos ? meusPosts.length : ultimoNumero(chavePosts("meu-" + eu.uid)), seguidores: contagemLida ? contagem.seguidores : ultimoNumero(chaveRel("alvoId", eu.uid)), seguindo: contagemLida ? contagem.seguindo : ultimoNumero(chaveRel("seguidorId", eu.uid)) });
  pintarLinksPerfil(meuCab, eu.uid, { proprio: true });
  // Sem bio ou sem links o perfil fica limpo, como nas outras redes (adiciona-se em Editar perfil).
  // Estatísticas, selo e o resto ficam no ⋯ e no ícone ao lado dos números (antes eram cartões grandes aqui).
  meuCab.el("extra").replaceChildren();
  prefPublicas(eu.uid).then((pref) => { guardarExtra(eu.uid, { pref: soPref(pref) }); aplicarPref(meuCab, pref); });
  desenharDuoCapa(meuCab, eu.uid, dados, meusVinculos);
  renderizarNegocios(meuCab.el("negocios"), meusNegocios, { proprio: true, dono: dados }); pintarRedes(meuCab);
  pintarAvatar($("comporAvatar"), dados.fotoPerfil, dados.nome);
  document.title = `${dados.nome || "Meu perfil"} | Help Floripa`;
  // @nome no topo, com a letra da marca (12/11/2026, pedido dele)
  const tn = $("topoNick");
  if (tn) {
    tn.replaceChildren();
    const n = document.createElement("span"); n.className = "tn-nome";
    if (dados.nickname) { const a = document.createElement("i"); a.textContent = "@"; n.append(a, document.createTextNode(dados.nickname)); }
    else n.textContent = dados.nome || "";
    tn.append(n);
    if (dados.verificado) { const v = icone("selo", "i tn-selo"); v.setAttribute("aria-label", "Verificado"); tn.append(v); }
    tn.title = n.textContent;
  }
}

// ⋯ do seu perfil: tudo o que não precisa ficar à mostra.
function menuMeuPerfil() {
  const ops = [
    { rotulo: "Compartilhar perfil", icone: "compartilhar", fn: () => compartilharPerfil(eu.uid, dados.nome) },
    { rotulo: "O que aparece no perfil", icone: "olho", fn: personalizarPerfil },
    { rotulo: "Redes e contatos", icone: "link", fn: () => abrirEditar("links") },
    { rotulo: "Estatísticas do perfil", icone: "graf", fn: abrirInsightsPerfil },
    { rotulo: "Meu diário", icone: "teia", fn: () => irPagina("social.html") },
    { rotulo: "Novo destaque", icone: "estrela", fn: () => novoDestaque() },
    { rotulo: "Arquivo do Flash", icone: "relogio", fn: () => abrirArquivo() },
    { rotulo: meusNegocios.length ? "Meus negócios" : "Criar um negócio", icone: "maleta", fn: () => irPagina(meusNegocios.length ? "negocios.html" : "negocios.html?novo=1") }
  ];
  if (!dados.verificado) ops.push({ rotulo: dados.solicitacaoVerificacao ? "Verificação em análise" : "Pedir o selo de verificado", icone: "selo", fn: solicitarVerificacao });
  abrirOpcoes("Seu perfil", ops);
}
// O que aparece no perfil para quem visita (e para você, igual): só o essencial fica sempre.
async function personalizarPerfil() {
  const pref = await prefPublicas(eu.uid);
  const itens = [
    ["cidade", "Cidade", "pin"], ["negocios", "Atalhos dos negócios", "maleta"], ["destaques", "Meu diário (momentos e destaques do Flash)", "raio"]
  ];
  abrirOpcoes("O que aparece no seu perfil", itens.map(([k, rot, ic]) => {
    const on = mostraNoPerfil(pref, k);
    return { rotulo: rot, sub: on ? "Aparece · tocar para esconder" : "Escondido · tocar para mostrar", icone: on ? ic : "olho-off",
      fn: async () => {
        const ok = k === "negocios" ? await salvarPref({ negociosNoPerfil: !on }) : await salvarPref({ perfil: { [k]: !on } });
        if (!ok) return;
        toast(`${rot}: ${on ? "escondido do perfil" : "aparece no perfil"}`);
        renderizarMeuPerfil();
        setTimeout(personalizarPerfil, 250);
      } };
  }));
}

function abrirInsightsPerfil() {
  import("./insights.js?v=253").then((m) => m.abrirInsights()).catch((e) => toast("Não foi possível abrir as estatísticas: " + erroAmigavel(e)));
}

// ======================================================
// Foto de perfil ampliada: tocar e SEGURAR na foto, com as opções do Help Floripa.
// ======================================================
function segurarFoto(wrap, dadosFoto) {
  if (wrap._segurar) return;
  wrap._segurar = true;
  wrap._hfSegurar = () => abrirFotoGrande(dadosFoto()); // tela do app
  let tempo = null, x0 = 0, y0 = 0;
  const parar = () => { clearTimeout(tempo); tempo = null; wrap.classList.remove("segurando"); };
  wrap.addEventListener("pointerdown", (e) => {
    if (e.button || e.target.closest(".pf-editar-foto, .pf-rosa, .pf-duo-bolha")) return;
    x0 = e.clientX; y0 = e.clientY; wrap.classList.add("segurando");
    tempo = setTimeout(() => { tempo = null; wrap.classList.remove("segurando"); wrap._segurou = true; setTimeout(() => { wrap._segurou = false; }, 700); navigator.vibrate?.(12); abrirFotoGrande(dadosFoto()); }, 420);
  });
  wrap.addEventListener("pointermove", (e) => { if (tempo && Math.hypot(e.clientX - x0, e.clientY - y0) > 10) parar(); });
  ["pointerup", "pointercancel", "pointerleave"].forEach((t) => wrap.addEventListener(t, () => { if (tempo) parar(); }));
  wrap.addEventListener("contextmenu", (e) => e.preventDefault());
  // Depois de segurar, o toque não abre o flash (o clique que vem junto é engolido aqui).
  wrap.addEventListener("click", (e) => { if (wrap._segurou) { wrap._segurou = false; e.stopPropagation(); e.preventDefault(); } }, true);
}
// Refeita em 27/12/2026 (pedido do dono, "com estilo próprio nosso"): o fundo é a própria foto desfocada, e o QR Code aparece virando a foto.
function abrirFotoGrande({ uid, p, proprio }) {
  document.querySelector(".foto-grande")?.remove();
  const tela = el("div", "foto-grande"); tela.setAttribute("role", "dialog"); tela.setAttribute("aria-modal", "true"); tela.setAttribute("aria-label", `Foto de ${p.nome || "perfil"}`);
  const fechar = () => { tela.classList.add("saindo"); document.removeEventListener("keydown", tecla, true); setTimeout(() => tela.remove(), 200); };
  const tecla = (e) => { if (e.key === "Escape") { e.stopImmediatePropagation(); fechar(); } };
  const url = /^[a-z0-9._]{3,30}$/.test(p.nickname || "") ? `${location.origin}/@${p.nickname}` : `${location.origin}${location.pathname.replace(/[^/]*$/, "")}usuarios.html?perfil=${encodeURIComponent(uid)}`;

  const fundo = el("div", "fg-fundo"); const av = el("div", "avatar"); pintarAvatar(av, p.fotoPerfil, p.nome);
  const src = av.querySelector("img")?.src; if (src) { const f = el("img"); f.alt = ""; f.src = src; f.dataset.semSuave = ""; fundo.appendChild(f); }
  const bX = el("button", "fg-fechar"); bX.type = "button"; bX.setAttribute("aria-label", "Fechar"); bX.appendChild(icone("fechar", "i"));
  bX.addEventListener("click", fechar);

  const centro = el("div", "fg-centro"), foto = el("div", "fg-foto"), carta = el("div", "fg-carta"), frente = el("div", "fg-frente"), verso = el("div", "fg-verso");
  frente.appendChild(av); verso.setAttribute("aria-hidden", "true"); carta.append(frente, verso); foto.appendChild(carta);
  if (proprio) {
    const lap = el("button", "fg-lapis"); lap.type = "button"; lap.setAttribute("aria-label", "Trocar a foto de perfil"); lap.appendChild(icone("lapis", "i"));
    lap.addEventListener("click", () => { fechar(); abrirOpcoesFoto(true); });
    foto.appendChild(lap);
  }
  const nome = el("div", "fg-nome"), l1 = el("strong", null, nomeCurto(p.nome || "Usuário"));
  if (p.verificado) { const v = icone("selo", "i fg-selo"); v.setAttribute("aria-label", "Verificado"); l1.appendChild(v); }
  nome.append(l1); if (p.nickname) nome.append(el("span", null, "@" + p.nickname));
  centro.append(foto, nome);

  const barra = el("div", "fg-acoes");
  const acao = (ic, rot, fn) => {
    const b = el("button", "ppv-acao fg-acao"); b.type = "button"; b.append(icone(ic, "i s"), el("span", null, rot)); b.addEventListener("click", () => fn(b)); barra.appendChild(b);
  };
  let pronto = null;
  const virar = async (b) => {
    const qr = !tela.classList.contains("com-qr");
    if (qr) {
      try { pronto ||= import("./qr.js?v=2").then((m) => m.qrSvg(url, `QR Code do perfil de ${p.nome || "alguém"}`)); const s = await pronto; if (!s.isConnected) verso.replaceChildren(s); }
      catch { pronto = null; toast("Não foi possível gerar o QR Code."); return; }
    }
    if (!tela.isConnected) return;
    tela.classList.toggle("com-qr", qr); verso.setAttribute("aria-hidden", String(!qr)); frente.setAttribute("aria-hidden", String(qr));
    b.querySelector("svg").replaceWith(icone(qr ? "pessoa" : "qr", "i s")); b.lastChild.textContent = qr ? "Ver foto" : "QR Code";
  };
  if (!proprio) acao("chat", "Mensagem", () => { fechar(); iniciarConversa(uid); });
  acao("compartilhar", "Compartilhar", () => compartilharPerfil(uid, p.nome));
  acao("link", "Copiar link", async () => { try { await navigator.clipboard.writeText(url); toast("Link do perfil copiado"); } catch { toast("Não foi possível copiar."); } });
  acao("qr", "QR Code", virar);
  if (proprio) acao("raio", "Novo flash", () => { fechar(); novoFlash(() => anelNoPerfil(meuCab.el("avatar"), eu.uid)); });
  if (!proprio) protegerSe(uid, foto, frente);
  tela.append(fundo, bX, centro, barra);
  tela.addEventListener("click", (e) => { if (e.target === tela || e.target === centro) fechar(); });
  document.addEventListener("keydown", tecla, true); // antes da folha de trás: Esc fecha só a prévia
  document.body.appendChild(tela);
}

const contagem = { seguidores: 0, seguindo: 0 };
const ppContagem = { seguidores: 0, seguindo: 0 }; // do perfil aberto (abas da lista)
const chaveRel = (campo, uid) => `hf-conta-rel-${campo}-${uid}`, chavePosts = (uid) => `hf-conta-posts-${uid}`;
const ultimoNumero = (k) => { try { const v = localStorage.getItem(k); return v !== null && Number.isFinite(Number(v)) ? Number(v) : null; } catch { return null; } };
const guardarNumero = (k, n) => { try { localStorage.setItem(k, String(n)); } catch {} };
// A última contagem fica no aparelho: sem internet o perfil mostra os números de antes (e não "0").
async function contarRelacoes(campo, uid) {
  const q = fb.query(fb.collection(fb.db, "relacoes"), fb.where("tipo", "==", "seguir"), fb.where(campo, "==", uid));
  const chave = chaveRel(campo, uid);
  const guardada = () => { const v = Number(localStorage.getItem(chave)); return Number.isFinite(v) ? v : 0; };
  if (navigator.onLine === false) return guardada();
  let n;
  try { n = (await fb.getCountFromServer(q)).data().count; }
  catch { try { const s = await fb.getDocs(q); if (s.metadata.fromCache) return guardada(); n = s.size; } catch { return guardada(); } }
  try { localStorage.setItem(chave, String(n)); } catch {}
  return n;
}
async function atualizarContagens() {
  try {
    const [a, b] = await Promise.all([contarRelacoes("alvoId", eu.uid), contarRelacoes("seguidorId", eu.uid)]);
    contagem.seguidores = a; contagem.seguindo = b; contagemLida = true;
    renderizarMeuPerfil();
  } catch (e) { console.warn("Contagens indisponíveis:", e); }
}

// ======================================================
// Publicações
// ======================================================
async function buscarPosts(uid) {
  const col = fb.collection(fb.db, "diario");
  // As escondidas e as agendadas (só no seu) são pedidas junto com a lista, não depois dela.
  const meu = uid === eu.uid, agendadas = meu ? import("./agendadas.js?v=8").then(async (m) => ({ m, l: await m.minhasAgendadas(fb, uid) })).catch(() => null) : null;
  const escondidas = meu ? fb.getDocs(fb.query(col, fb.where("autorId", "==", uid), fb.where("guardado", "==", true), fb.limit(60))).then((s) => s.docs.map((d) => ({ id: d.id, ...d.data() }))).catch(() => []) : null;
  const snap = await lerOrdenado(
    fb.query(col, fb.where("autorId", "==", uid), fb.orderBy("criadoEm", "desc"), fb.limit(120)),
    fb.query(col, fb.where("autorId", "==", uid), fb.limit(120)));
  if (snap.empty && snap.metadata?.fromCache) throw new Error("sem resposta do servidor"); // sem internet: vazio não quer dizer "nunca publicou"
  let lista = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  if (uid === eu.uid) {
    // As suas escondidas de verdade (esqueletos sem criadoEm não vêm na consulta ordenada) e as agendadas
    // (agendadas/{id}, só você vê): guardar.js e agendadas.js.
    const [esq, ag] = await Promise.all([
      escondidas,
      agendadas.then(async (r) => {
        if (!r) return [];
        // Agendadas antigas (no Diário com data futura): passam para o lugar novo.
        const antigas = lista.filter((p) => (p.agendadoPara?.toMillis?.() ?? 0) > Date.now());
        for (const x of antigas) await r.m.moverAntiga(fb, uid, x).catch(() => {});
        return antigas.length ? r.m.minhasAgendadas(fb, uid) : r.l;
      }).catch(() => [])
    ]);
    const agIds = new Set(ag.map((x) => x.id)), ja = new Set(lista.map((x) => x.id));
    lista = [...ag, ...(await completarGuardados(fb, "diario", [...lista.filter((x) => !agIds.has(x.id)), ...esq.filter((x) => !ja.has(x.id))]))];
  }
  return lista.filter((x) => uid === eu.uid || ((x.ocultoAte?.toMillis?.() ?? 0) <= Date.now() && (x.agendadoPara?.toMillis?.() ?? 0) <= Date.now())).sort((a, b) => (ms(b.criadoEm) || Date.now()) - (ms(a.criadoEm) || Date.now()));
}

// Republicados (13/11/2026, pedido dele): as publicações de outras pessoas que a pessoa republicou (republicacoes/{post}_{uid}),
// da mais nova para a mais antiga. Lidas só quando a aba abre.
const repubCache = new Map();
async function buscarRepublicados(uid) {
  const col = fb.collection(fb.db, "republicacoes");
  const snap = await lerOrdenado(
    fb.query(col, fb.where("uid", "==", uid), fb.orderBy("criadoEm", "desc"), fb.limit(60)),
    fb.query(col, fb.where("uid", "==", uid), fb.limit(60))).catch(() => ({ docs: [] }));
  const reps = snap.docs.map((d) => d.data()).filter((r) => r.postId).sort((a, b) => ms(b.criadoEm) - ms(a.criadoEm));
  const posts = await Promise.all(reps.map((r) => fb.getDoc(fb.doc(fb.db, "diario", r.postId)).then((d) => (d.exists() ? { id: d.id, ...d.data(), _repubEm: r.criadoEm } : null)).catch(() => null)));
  return posts.filter((x) => x && x.autorId !== uid && !escondido(x.autorId) && (x.ocultoAte?.toMillis?.() ?? 0) <= Date.now() && (x.agendadoPara?.toMillis?.() ?? 0) <= Date.now());
}
const temMidia = (p) => !!urlSegura(p.mediaUrl);
// Abas do perfil (13/11/2026, pedido dele): Publicações (fotos, textos e enquetes juntos, na ordem) · Vídeos ·
// Republicados · Salvos (só você). Textos e Marcados saíram (os textos vão na grade, como cartão).
const ABAS_PERFIL = [["posts", "Publicações", "grade"], ["reels", "Vídeos", "reels"], ["repub", "Republicados", "republicar"], ["salvos", "Salvos", "salvo"]];
const abaDaGrade = new WeakMap();
function renderizarGrade(container, posts, opcoes) {
  const { uid, proprio } = opcoes;
  if (!uid) { desenharGrade(container, posts, opcoes); return; }
  let barra = opcoes.barra || container.previousElementSibling;
  if (!barra?.classList.contains("abas-perfil")) { barra = el("div", "abas-perfil"); if (!proprio) barra.id = "abasOutro"; barra.setAttribute("role", "tablist"); barra.setAttribute("aria-label", "Conteúdo do perfil"); container.before(barra); }
  let atual = abaDaGrade.get(container) || "posts";
  if (!ABAS_PERFIL.some(([k]) => k === atual) || (atual === "salvos" && !proprio)) atual = "posts";
  if (atual === "repub" && !repubCache.has(uid)) {
    repubCache.set(uid, null);
    buscarRepublicados(uid).then((l) => { repubCache.set(uid, l); if (container.isConnected && abaDaGrade.get(container) === "repub") renderizarGrade(container, posts, opcoes); })
      .catch(() => repubCache.set(uid, []));
  }
  const grupos = {
    posts,
    reels: posts.filter((p) => temMidia(p) && p.mediaTipo === "video"),
    repub: (repubCache.get(uid) || []).map((p) => ({ ...p, _marcacao: true, _repub: true }))
  };
  if (proprio) { ultimaGrade = { container, posts, opcoes }; if (!abaInicial) abaInicial = atual; }
  barra.replaceChildren(...ABAS_PERFIL.filter(([k]) => k !== "salvos" || proprio).map(([k, rot, ic]) => {
    const b = el("button"); b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(k === atual)); b.dataset.aba = k;
    b.setAttribute("aria-label", rot); b.title = rot;
    if (k === "salvos") b.id = "abaSalvos";
    b.append(icone(ic, "i s"), el("span", null, rot));
    b.addEventListener("click", () => {
      if (k === atual) return;
      abaDaGrade.set(container, k); renderizarGrade(container, posts, opcoes);
      if (!proprio) return; // no perfil de outra pessoa, voltar sai do perfil
      // Cada aba é um passo: o "voltar" volta para a aba anterior.
      const st = { ...(history.state || {}), hfAbaPerfil: k }; delete st.hfBase; delete st.hfGuarda; delete st.hfCamadas;
      history.pushState(st, "", location.href);
    });
    return b;
  }));
  // Salvos (só você): grade própria
  const salvosEl = $("gradeSalvos"), notaS = $("notaSalvos");
  if (proprio) { salvosEl.hidden = atual !== "salvos"; notaS.hidden = atual !== "salvos"; $("btnCompor").hidden = atual !== "posts"; }
  container.hidden = atual === "salvos";
  if (atual === "salvos") { mostrarSalvos(); return; }
  const vazios = {
    posts: proprio ? "Fotos, textos e enquetes que você publicar aparecem aqui." : "Nenhuma publicação ainda",
    reels: proprio ? "Os vídeos que você publicar aparecem aqui." : "Nenhum vídeo ainda",
    repub: proprio ? "Toque em Republicar numa publicação do Diário para mostrar aqui." : "Nada republicado ainda"
  };
  if (atual === "repub" && repubCache.get(uid) === null) { container.replaceChildren(el("div", "vazio-grade", "Carregando...")); return; }
  desenharGrade(container, grupos[atual], { ...opcoes, vazio: vazios[atual] });
}
let ultimaGrade = null, abaInicial = "";
addEventListener("popstate", () => {
  if (!ultimaGrade) return;
  const k = history.state?.hfAbaPerfil || abaInicial;
  if (k && abaDaGrade.get(ultimaGrade.container) !== k) { abaDaGrade.set(ultimaGrade.container, k); renderizarGrade(ultimaGrade.container, ultimaGrade.posts, ultimaGrade.opcoes); }
});
// Quadradinho no modelo do cartão (Salvos): selo + pergunta + opções/campo, ou citação; quem publicou embaixo.
function miniModelo(post, autor) {
  const box = el("span", "mm");
  const e = post.enquete?.pergunta && Array.isArray(post.enquete.opcoes) ? post.enquete : null;
  const cx = !e && post.caixa?.pergunta ? post.caixa : null;
  if (e || cx) {
    box.classList.add(e ? "mm-enq" : "mm-cx");
    const selo = el("span", "mm-selo"); selo.append(icone(e ? "enquete" : "caixa", "i xs"), el("span", null, e ? "Enquete" : "Perguntas"));
    box.append(selo, el("strong", "mm-perg", (e || cx).pergunta));
    if (e) {
      const ops = el("span", "mm-ops");
      e.opcoes.slice(0, 2).forEach((o) => { const op = el("span", "mm-op"); op.append(el("i"), el("span", null, o)); ops.appendChild(op); });
      if (e.opcoes.length > 2) ops.appendChild(el("span", "mm-mais", `+${e.opcoes.length - 2} ${e.opcoes.length - 2 === 1 ? "opção" : "opções"}`));
      box.appendChild(ops);
    } else box.appendChild(el("span", "mm-campo", "Escreva sua resposta…"));
  } else {
    const txt = String(post.texto || "Publicação");
    box.classList.add("mm-cit", txt.length <= 60 ? "t-curto" : txt.length <= 160 ? "t-medio" : "t-longo");
    box.append(el("span", "mm-aspas", "“"), el("p", null, txt));
  }
  const rod = el("span", "mm-rodape"); const av = el("span", "avatar");
  pintarAvatar(av, autor?.fotoPerfil || post.fotoPerfil, autor?.nome || post.nome);
  rod.append(av, el("span", null, tempoRelativo(paraData(post.criadoEm))));
  box.appendChild(rod);
  return box;
}
function desenharGrade(container, posts, { proprio, autor, vazio, salvo }) {
  container.replaceChildren();
  if (!posts.length) {
    const v = document.createElement("div");
    v.className = "vazio-grade";
    const t = document.createElement("strong");
    if (proprio && postsSemResposta) {
      t.textContent = "Não deu para carregar as suas publicações"; v.append(t, "Confira a internet e puxe para atualizar."); container.appendChild(v); return;
    }
    t.textContent = proprio ? "Sua vitrine começa aqui" : vazio || "Nenhuma publicação ainda";
    v.append(t); if (proprio) v.append(vazio || "Publique fotos dos seus trabalhos, novidades e avisos para seus seguidores.");
    container.appendChild(v);
    return;
  }
  posts.forEach((post, i) => {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "tile";
    const url = urlSegura(post.mediaUrl);
    if (url && post.mediaTipo === "video") {
      tile.classList.add("video");
      const v = document.createElement("video");
      v.muted = true; v.playsInline = true; v.preload = "none"; v.src = url; // só a capa (capas-videos.js): com "metadata" o vídeo baixava duas vezes
      tile.appendChild(v);
      const m = el("span", "selo-video"); m.appendChild(icone("play", "i xs")); tile.appendChild(m);
    } else if (url) {
      const img = document.createElement("img");
      img.src = url; img.alt = post.texto ? post.texto.slice(0, 80) : "Publicação"; img.loading = "lazy";
      tile.appendChild(img);
      if (fotosDoPost(post).length > 1) { tile.appendChild(icone("fotos", "i s marca-fotos")); tile.setAttribute("data-fotos", String(fotosDoPost(post).length)); }
    } else if (salvo || post.enquete?.pergunta || post.caixa?.pergunta) {
      // Salvos: o mesmo modelo do Diário e do Flash — enquete, caixa de perguntas ou citação.
      tile.appendChild(miniModelo(post, autor));
    } else {
      // Texto: cartão com aspas, o texto em destaque (maior quando é curto) e quem escreveu embaixo.
      const txt = String(post.texto || "Publicação");
      tile.classList.add("texto", txt.length <= 60 ? "t-curto" : txt.length <= 160 ? "t-medio" : "t-longo");
      tile.dataset.tom = String(tomDoTexto(post.id));
      const p = el("p", null, txt);
      const rod = el("span", "tt-rodape");
      const av = el("span", "avatar");
      const quem = post._marcacao ? { foto: post.fotoPerfil, nome: post.nome } : { foto: autor?.fotoPerfil || post.fotoPerfil, nome: autor?.nome || post.nome };
      pintarAvatar(av, quem.foto, quem.nome);
      rod.append(av, el("span", null, tempoRelativo(paraData(post.criadoEm))));
      tile.append(el("span", "tt-aspas", "“"), p, rod);
    }
    // Foto com enquete ou caixa de perguntas: selo no canto (nos Salvos).
    if (salvo && url && (post.enquete?.pergunta || post.caixa?.pergunta)) {
      const sb = el("span", "sv-tipo"); sb.append(icone(post.enquete?.pergunta ? "enquete" : "caixa", "i xs"), el("span", null, post.enquete?.pergunta ? "Enquete" : "Perguntas"));
      tile.appendChild(sb);
    }
    if (url && post.texto) {
      const l = document.createElement("span");
      l.className = "legenda";
      l.textContent = post.texto;
      tile.appendChild(l);
    }
    if (post._marcacao) {
      // Republicada: a foto de quem publicou no canto.
      tile.classList.add("marcacao");
      const s = el("span", "selo-marcado"); const av = el("span", "avatar"); pintarAvatar(av, post.fotoPerfil, post.nome);
      s.append(av, icone(post._repub ? "republicar" : "pessoa-mais", "i xs")); s.title = post._repub ? `Republicada de ${post.nome || "outra pessoa"}` : `Publicação de ${post.nome || "outra pessoa"} com você`;
      tile.appendChild(s);
      obterPerfil(post.autorId).then((pp) => { if (pp.fotoPerfil || pp.nome) pintarAvatar(av, pp.fotoPerfil, pp.nome); }).catch(() => {});
    }
    // Autor que protege o conteúdo (protecao.js): marca d'água com o seu @ na foto/vídeo e some ao imprimir.
    if (url) protegerSe(post._marcacao || !autor ? post.autorId : (autor.uid || post.autorId), tile, tile);
    if (salvo) {
      // Salvos: quem publicou embaixo e o marcador no canto (coleções, remover).
      tile.classList.add("salvo-tile");
      tile.querySelector(".legenda")?.remove();
      if (url) {
        const q = el("span", "sv-autor"); const av = el("span", "avatar"); pintarAvatar(av, post.fotoPerfil, post.nome);
        const nm = el("span", null, String(post.nome || "Usuário").split(" ")[0]);
        q.append(av, nm); tile.appendChild(q);
        obterPerfil(post.autorId).then((pp) => { if (pp.fotoPerfil || pp.nome) { pintarAvatar(av, pp.fotoPerfil, pp.nome); nm.textContent = String(pp.nome || post.nome || "Usuário").split(" ")[0]; } }).catch(() => {});
      }
      const mk = el("span", "sv-marca"); mk.setAttribute("role", "button"); mk.tabIndex = 0; mk.setAttribute("aria-label", "Opções do salvo"); mk.appendChild(icone("salvo", "i xs"));
      const opc = (e) => {
        e.stopPropagation(); e.preventDefault();
        const naCol = listaColecoes().find((c) => c.id === salvosVista.colecao);
        abrirOpcoes("Salvo", [
          { rotulo: "Salvar em uma coleção", sub: "Escolha ou crie uma pasta", icone: "fotos", fn: () => escolherColecao(post, () => mostrarSalvos()) },
          naCol && { rotulo: `Tirar de “${naCol.nome}”`, sub: "Continua em Todos os salvos", icone: "fechar", fn: async () => { if (await gravarColecoes(listaColecoes().map((c) => (c.id === naCol.id ? { ...c, ids: c.ids.filter((x) => x !== post.id) } : c)))) mostrarSalvos(); } },
          { rotulo: "Remover dos salvos", icone: "lixo", perigo: true, fn: async () => { await alternarSalvo(post); mostrarSalvos(); } }
        ]);
      };
      mk.addEventListener("click", opc);
      mk.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") opc(e); });
      tile.appendChild(mk);
    }
    if ((post.agendadoPara?.toMillis?.() ?? 0) > Date.now()) { tile.classList.add("agendada"); tile.appendChild(el("span", "selo-agendada", "Agendada")); }
    tile.setAttribute("aria-label", post._repub ? `Publicação republicada de ${post.nome || "outra pessoa"}` : post._marcacao ? `Publicação de ${post.nome || "outra pessoa"} com marcação` : "Abrir publicação");
    // Tocar: as publicações em lista, rolando para baixo (como no Instagram). Segurar: a prévia grande.
    tile.addEventListener("click", () => abrirFeedPerfil(posts, i, { proprio, autor }));
    segurarTile(tile, () => abrirPreviaPub(post, { autor, abrir: () => abrirFeedPerfil(posts, i, { proprio, autor }) }));
    container.appendChild(tile);
  });
}
// ======================================================
// Publicações do perfil (14/11/2026, pedido dele): tocar abre a lista rolando para baixo; segurar abre a prévia grande.
// ======================================================
// Lista das publicações (folha em tela cheia): cada uma com quem publicou, a mídia, o texto e a barra de ações.
let feedPerfil = null;
function abrirFeedPerfil(lista, indice, opcoes) {
  const corpo = $("feedLista");
  feedPerfil?.obs?.disconnect();
  feedPerfil?.videos?.disconnect();
  feedPerfil = { lista, opcoes, obs: null, videos: new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && e.intersectionRatio >= .6) e.target.play().catch(() => {}); else e.target.pause(); }), { threshold: [0, .6] }) };
  corpo.replaceChildren();
  const q0 = quemPublicou(lista[indice] || {}, opcoes.autor);
  $("feedSub").textContent = opcoes.proprio ? "Suas publicações" : q0.nome ? q0.nome : "";
  adiantarNumeros(lista.slice(Math.max(0, indice - 3), indice + 12).filter((p) => !p._agendada)); // os números juntos, antes de aparecer
  const itens = lista.map((p, i) => itemFeed(p, i));
  corpo.append(...itens);
  // A barra de ações e a vista só quando a publicação aparece (não lê tudo de uma vez).
  feedPerfil.obs = new IntersectionObserver((ents) => ents.forEach((e) => {
    const it = e.target;
    if (e.isIntersecting) { it._ligar?.(); it.querySelectorAll("video[preload=none]").forEach((v) => { if (!v.poster) v.preload = "metadata"; }); }
    else it.querySelector("video")?.pause();
  }), { root: corpo.closest(".folha-corpo"), rootMargin: "300px 0px" });
  itens.forEach((it) => feedPerfil.obs.observe(it));
  abrirFolha("folhaFeed");
  // Abre na publicação tocada e fica nela enquanto as fotos e as barras de cima chegam (1,5 s, ou até a pessoa mexer).
  const c = corpo.closest(".folha-corpo"), alvo = itens[indice];
  if (!alvo || !c) return;
  const parar = () => { ro.disconnect(); ["touchstart", "wheel", "keydown", "pointerdown"].forEach((t) => c.removeEventListener(t, parar)); };
  const naTocada = () => { c.scrollTop += alvo.getBoundingClientRect().top - c.getBoundingClientRect().top - c.clientTop; };
  const ro = new ResizeObserver(naTocada);
  itens.slice(0, indice + 1).forEach((x) => ro.observe(x));
  ["touchstart", "wheel", "keydown", "pointerdown"].forEach((t) => c.addEventListener(t, parar, { passive: true }));
  requestAnimationFrame(naTocada); setTimeout(parar, 1500);
}
function itemFeed(post, i) {
  const { opcoes } = feedPerfil;
  const proprio = opcoes.proprio && !post._marcacao;
  const q = quemPublicou(post, opcoes.autor);
  // O mesmo cartão do Diário (classe post-card e corpo-post.js): a publicação aparece aqui do jeito que foi postada.
  const art = el("article", "post-card pfd-item");
  const cab = el("div", "post-cab");
  const av = el("div", "avatar"), avW = el("span", "pc-av"); pintarAvatar(av, q.foto, q.nome); avW.appendChild(av);
  const tx = el("div", "quem"), l1 = el("div", "pc-l1"), l2 = el("div", "pc-l2");
  const nm = el("button", "pc-nome", nomeCurto(q.nome) || "Usuário"); nm.type = "button";
  const selo = icone("selo", "i pc-selo"); selo.style.display = "none";
  l1.append(nm, selo, el("small", "pc-tempo", "· " + tempoRelativo(paraData(post.criadoEm)) + (post.editadoEm ? " · editada" : "")));
  const nick = el("span", "pc-nick"); l2.appendChild(nick);
  if (post.local?.nome) { const lb = el("a", "local-post"); if (Number.isFinite(post.local.lat)) lb.href = `feed.html?local=${post.local.lat},${post.local.lng}&n=${encodeURIComponent(post.local.nome)}`; lb.append(icone("local", "i xs"), el("span", null, post.local.nome)); l2.appendChild(lb); }
  tx.append(l1, l2);
  if (q.uid) obterPerfil(q.uid).then((pp) => { if (pp.nome) nm.textContent = nomeCurto(pp.nome); if (post._marcacao && (pp.fotoPerfil || pp.nome)) pintarAvatar(av, pp.fotoPerfil, pp.nome); if (pp.verificado) selo.style.display = ""; if (pp.nickname) nick.textContent = "@" + pp.nickname; }).catch(() => {});
  const mais = el("button", "icone-btn pfd-mais"); mais.type = "button"; mais.setAttribute("aria-label", "Opções da publicação"); mais.appendChild(icone("pontos", "i s"));
  cab.append(avW, tx, mais);
  if (q.uid && q.uid !== eu.uid) { const ir = () => abrirPerfilPublico(q.uid); av.addEventListener("click", ir); nm.addEventListener("click", ir); av.style.cursor = "pointer"; }
  art.appendChild(cab);
  let barra = null;
  const curtir = { get curtir() { return barra?.curtir; } }; // a barra só nasce quando a publicação chega perto da tela
  corpoDaPublicacao(art, post, { preguica: true, barra: curtir, observar: feedPerfil.videos, aoPerfil: () => fecharFolha("folhaFeed") });
  protegerSe(q.uid, art, () => [art._midia, art._video, art._casada?.querySelector("img")?.parentElement].filter(Boolean));
  const social = el("div", "pfd-social"); art.appendChild(social);
  let ligado = false;
  art._ligar = () => {
    if (ligado || post._agendada) return; ligado = true;
    const p2 = { ...post, autorId: post.autorId || q.uid };
    barra = barraInteracao(p2, { aoComentar: () => abrirComentarios(p2, { aoMudar: (n) => barra.atualizarComentarios(n) }) });
    social.appendChild(barra);
    if (!proprio) marcarVista(p2);
  };
  const quando = post.agendadoPara?.toMillis?.() ?? 0;
  if (post._agendada || quando > Date.now()) {
    // Agendada: só a pessoa vê. Mostra quando sai e o "Publicar agora" (antes só existia na tela antiga da publicação).
    const av = el("div", "pfd-aviso");
    av.append(icone("relogio", "i xs"), document.createTextNode(quando ? `Agendada para ${new Date(quando).toLocaleString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}. Só você vê até lá.` : "Agendada: só você vê até a hora marcada."));
    if (proprio) {
      const ja = el("button", "btn pri mini", "Publicar agora"); ja.type = "button";
      ja.addEventListener("click", () => publicarAgoraPost(post, ja, () => fecharFolha("folhaFeed")));
      av.appendChild(ja);
    }
    social.appendChild(av);
  }
  mais.addEventListener("click", () => opcoesPublicacao(post, art, i));
  return art;
}
// "Publicar agora" de uma publicação agendada (agendadas/{id} → diario/{id}; as antigas com agendadoPara no Diário só
// trocam a data). Usado na lista de publicações do perfil e na tela antiga da publicação.
async function publicarAgoraPost(post, botao, depois) {
  if (botao) botao.disabled = true;
  try {
    if (post._agendada) {
      const m = await import("./agendadas.js?v=8");
      await m.publicarAgendada(fb, eu.uid, post.id);
      delete post._agendada;
    } else {
      await fb.updateDoc(fb.doc(fb.db, "diario", post.id), { agendadoPara: fb.serverTimestamp() });
    }
    post.agendadoPara = null; post.criadoEm = { toMillis: () => Date.now() };
    toast("Publicada agora");
    depois?.();
    carregarMeusPosts();
  } catch (e) {
    if (botao) botao.disabled = false;
    toast("Não foi possível: " + erroAmigavel(e));
  }
}
function opcoesPublicacao(post, art, i) {
  const { lista, opcoes } = feedPerfil;
  const proprio = opcoes.proprio && !post._marcacao;
  const q = quemPublicou(post, opcoes.autor);
  const itens = proprio
    ? [
        { rotulo: "Editar", icone: "lapis", fn: () => {
          if (post._agendada) { toast("Para mudar uma publicação agendada, apague e agende de novo (ou publique agora e edite)."); return; }
          if (post.guardado) { toast(`${motivoTexto(post)}: enquanto isso não dá para editar.`); return; }
          editarPublicacao(post, () => { const novo = itemFeed(post, i); art.replaceWith(novo); feedPerfil.obs?.observe(novo); renderizarGrade($("gradePosts"), meusPosts, { proprio: true, autor: dados, uid: eu.uid, barra: $("abasMeuPerfil") }); });
        } },
        { rotulo: "Quem curtiu", icone: "curtir", fn: () => abrirQuemCurtiu(post) },
        { rotulo: "Estatísticas", icone: "graf", fn: () => import("./estatisticas-post.js?v=256").then((m) => m.abrirEstatisticas(post)) },
        { rotulo: "Comentários", icone: "chat", fn: () => abrirComentarios(post) },
        { rotulo: "Copiar link", icone: "link", fn: async () => { try { await navigator.clipboard.writeText(linkPub(post.id)); toast("Link da publicação copiado"); } catch { toast("Não foi possível copiar."); } } },
        { rotulo: "Apagar", icone: "lixo", perigo: true, fn: async () => { if (await apagarPublicacao(post)) { art.remove(); lista.splice(lista.indexOf(post), 1); if (!lista.length) fecharFolha("folhaFeed"); } } }
      ]
    : [
        { rotulo: "Comentários", icone: "chat", fn: () => abrirComentarios(post) },
        { rotulo: "Compartilhar", icone: "compartilhar", fn: () => compartilharPub(post, q.nome) },
        { rotulo: "Copiar link", icone: "link", fn: async () => { try { await navigator.clipboard.writeText(linkPub(post.id)); toast("Link da publicação copiado"); } catch { toast("Não foi possível copiar."); } } },
        { rotulo: "Denunciar", icone: "alerta", perigo: true, fn: () => denunciarPublicacao(post, opcoes.autor) }
      ];
  abrirOpcoes("Publicação", itens);
}
// Apagar e denunciar: usados pela folha da publicação e pela lista.
async function apagarPublicacao(post) {
  if (!await confirmarHF({ titulo: post._agendada ? "Apagar esta publicação agendada?" : "Apagar esta publicação?", texto: post._agendada ? "Ela não vai ser publicada. Não dá para desfazer." : "Ela some do seu perfil e do Diário. Não dá para desfazer.", ok: "Apagar", icone: "lixo" })) return false;
  try {
    if (post._agendada) await fb.deleteDoc(fb.doc(fb.db, "agendadas", post.id));
    else if (post.guardado) await apagarComGuardado(fb, "diario", post.id); // escondida: o esqueleto e o conteúdo guardado juntos
    else await fb.deleteDoc(fb.doc(fb.db, "diario", post.id));
    apagarFlashesDaPublicacao(post.id);
    meusPosts = meusPosts.filter((p) => p.id !== post.id);
    renderizarGrade($("gradePosts"), meusPosts, { proprio: true, autor: dados, uid: eu.uid, barra: $("abasMeuPerfil") });
    renderizarMeuPerfil();
    toast("Publicação apagada");
    return true;
  } catch (e) {
    console.error(e);
    toast("Não foi possível apagar: " + erroAmigavel(e));
    return false;
  }
}
function denunciarPublicacao(post, autor) {
  const autorId = post.autorId || autor?.uid;
  const nomeA = (post._marcacao ? post.nome : autor?.nome) || post.nome || "";
  abrirDenuncia({ fb, eu, tipo: "publicacao", alvoId: autorId, itemId: post.id, trecho: post.texto || "", nomeAlvo: nomeA,
    aoBloquear: async () => { if (await bloquear(autorId, nomeA)) { fecharFolha("folhaFeed"); abrirPerfilPublico(autorId); } } });
}
$("folhaFeed")?.addEventListener("fechada", () => { feedPerfil?.obs?.disconnect(); $("feedLista").querySelectorAll("video").forEach((v) => v.pause()); });

// Tom do cartão de texto (sempre o mesmo para a mesma publicação).
function tomDoTexto(id) { let h = 0; for (const c of String(id || "")) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 5; }

async function carregarMeusPosts() {
  // Há pouco o servidor disse que não há nenhuma: a frase de vazio já aparece, e a resposta de agora troca se precisar.
  if (!postsLidos && navigator.onLine !== false && eraVazia("posts-" + eu.uid, 3 * 864e5)) renderizarGrade($("gradePosts"), [], { proprio: true, autor: dados, uid: eu.uid, barra: $("abasMeuPerfil") });
  // Primeira vez nesta página: a grade abre NA HORA com as publicações que o aparelho já tem (como os apps grandes) e a
  // lista completa do servidor (com as escondidas e as agendadas) entra por trás.
  if (!meusPosts.length && fb.getDocsFromCache) {
    try {
      const c = await fb.getDocsFromCache(fb.query(fb.collection(fb.db, "diario"), fb.where("autorId", "==", eu.uid), fb.orderBy("criadoEm", "desc"), fb.limit(120)));
      if (c.size && !meusPosts.length) {
        const copia = c.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) })).filter((p) => !p.guardado);
        if (copia.length) renderizarGrade($("gradePosts"), copia, { proprio: true, autor: dados, uid: eu.uid, barra: $("abasMeuPerfil") });
      }
    } catch {}
  }
  try {
    meusPosts = await buscarPosts(eu.uid); postsSemResposta = false; postsLidos = true;
    guardarNumero(chavePosts("meu-" + eu.uid), meusPosts.length); anotarVazia("posts-" + eu.uid, !meusPosts.length);
  } catch (e) {
    console.warn("Publicações indisponíveis:", e); // fica o que já estava na tela
    postsSemResposta = true;
  }
  renderizarGrade($("gradePosts"), meusPosts, { proprio: true, autor: dados, uid: eu.uid, barra: $("abasMeuPerfil") });
  renderizarMeuPerfil();
}

// ---------- Salvos (só você vê): coleções em cima, filtros e a grade com quem publicou ----------
let salvosVista = { colecao: "", tipo: "tudo" };
const tipoDoPost = (p) => (!urlSegura(p.mediaUrl) ? "textos" : p.mediaTipo === "video" ? "videos" : "fotos");
function capaColecao(posts) {
  const m = el("span", "col-capa" + (posts.length >= 4 ? " q4" : posts.length >= 2 ? " q2" : ""));
  (posts.length ? posts.slice(0, posts.length >= 4 ? 4 : posts.length >= 2 ? 2 : 1) : [null]).forEach((p) => {
    const c = el("span", "col-cel");
    const u = p && urlSegura(p.mediaUrl);
    if (u && p.mediaTipo !== "video") { const i = document.createElement("img"); i.src = u; i.alt = ""; i.loading = "lazy"; c.appendChild(i); }
    else if (u) { const v = document.createElement("video"); v.src = u; v.muted = true; v.preload = "metadata"; c.appendChild(v); }
    else if (p) {
      c.classList.add("txt", "mm-capa");
      const tipo = p.enquete?.pergunta ? "enquete" : p.caixa?.pergunta ? "caixa" : "";
      if (tipo) c.appendChild(icone(tipo, "i xs"));
      else c.appendChild(el("b", null, "“"));
      c.appendChild(el("span", null, String((p.enquete?.pergunta || p.caixa?.pergunta || p.texto || "")).slice(0, 48)));
    }
    else { c.classList.add("vazia"); c.appendChild(icone("salvo", "i s")); }
    m.appendChild(c);
  });
  return m;
}
async function mostrarSalvos() {
  const g = $("gradeSalvos");
  g.replaceChildren(el("div", "vazio-grade", "Carregando..."));
  const ids = idsSalvos().slice(0, 90);
  const docs = await Promise.all(ids.map((id) => fb.getDoc(fb.doc(fb.db, "diario", id)).catch(() => null)));
  const lista = docs.filter((d) => d?.exists()).map((d) => ({ id: d.id, ...d.data() })).filter((p) => !escondido(p.autorId) && (p.ocultoAte?.toMillis?.() ?? 0) <= Date.now());
  const porId = new Map(lista.map((p) => [p.id, p]));
  g.replaceChildren();
  g.classList.add("salvos2");
  if (!lista.length) {
    const v = el("div", "vazio-grade salvos-vazio");
    const ic = el("span", "sv-ic"); ic.appendChild(icone("salvo", "i"));
    v.append(ic, el("strong", null, "Guarde o que vale rever"), "Toque em Salvar numa publicação para guardar aqui. Depois, organize em coleções.");
    g.replaceChildren(v); return;
  }
  const cols = listaColecoes();
  const atual = cols.find((c) => c.id === salvosVista.colecao) || null;
  if (!atual) salvosVista.colecao = "";
  const base = atual ? atual.ids.slice().reverse().map((id) => porId.get(id)).filter(Boolean) : lista;

  // Cabeçalho: coleções (ou o nome da coleção aberta)
  if (!atual) {
    const tit = el("div", "sv-titulo"); tit.append(el("strong", null, "Coleções"), el("span", null, `${lista.length} ${lista.length === 1 ? "salvo" : "salvos"}`));
    const linha = el("div", "col-carrossel");
    const cartao = (nome, posts, n, fn, cls = "") => {
      const b = el("button", "col-cartao " + cls); b.type = "button";
      b.append(capaColecao(posts), el("strong", null, nome), el("small", null, n == null ? "" : `${n} ${n === 1 ? "item" : "itens"}`));
      b.addEventListener("click", fn);
      return b;
    };
    linha.appendChild(cartao("Todos os salvos", lista, lista.length, () => {}, "ativa"));
    cols.forEach((c) => { const ps = c.ids.slice().reverse().map((id) => porId.get(id)).filter(Boolean); linha.appendChild(cartao(c.nome, ps, ps.length, () => { salvosVista = { colecao: c.id, tipo: "tudo" }; mostrarSalvos(); })); });
    const nova = el("button", "col-cartao col-criar"); nova.type = "button";
    const capa = el("span", "col-capa"); const mais = el("span", "col-cel vazia"); mais.appendChild(icone("mais", "i")); capa.appendChild(mais);
    nova.append(capa, el("strong", null, "Nova coleção"), el("small", null, "Organize em pastas"));
    nova.addEventListener("click", criarColecaoSalvos);
    linha.appendChild(nova);
    g.append(tit, linha);
  } else {
    const topo = el("div", "sv-col-topo");
    const v = el("button", "icone-btn"); v.type = "button"; v.setAttribute("aria-label", "Voltar para todos os salvos"); v.appendChild(icone("voltar", "i s"));
    v.addEventListener("click", () => { salvosVista = { colecao: "", tipo: "tudo" }; mostrarSalvos(); });
    const tx = el("div", "sv-col-tx"); tx.append(el("strong", null, atual.nome), el("small", null, `${base.length} ${base.length === 1 ? "item" : "itens"} · só você vê`));
    const m = el("button", "icone-btn"); m.type = "button"; m.setAttribute("aria-label", "Opções da coleção"); m.appendChild(icone("pontos", "i s"));
    m.addEventListener("click", () => abrirOpcoes(atual.nome, [
      { rotulo: "Renomear coleção", icone: "lapis", fn: () => renomearColecao(atual) },
      { rotulo: "Apagar coleção", sub: "As publicações continuam em Todos os salvos", icone: "lixo", perigo: true, fn: async () => {
        if (!(await confirmarHF({ titulo: "Apagar a coleção?", texto: `“${atual.nome}” some, mas as publicações continuam nos seus salvos.`, ok: "Apagar", icone: "lixo" }))) return;
        if (await gravarColecoes(listaColecoes().filter((c) => c.id !== atual.id))) { salvosVista = { colecao: "", tipo: "tudo" }; toast("Coleção apagada"); mostrarSalvos(); }
      } }
    ]));
    topo.append(v, tx, m);
    g.appendChild(topo);
  }

  // Filtros por tipo (com contagem)
  const tipos = [["tudo", "Tudo"], ["fotos", "Fotos"], ["videos", "Vídeos"], ["textos", "Textos"]].filter(([k]) => k === "tudo" || base.some((p) => tipoDoPost(p) === k));
  if (!tipos.some(([k]) => k === salvosVista.tipo)) salvosVista.tipo = "tudo";
  if (tipos.length > 2) {
    const chips = el("div", "rel-chips sv-chips");
    tipos.forEach(([k, rot]) => {
      const c = el("button", "rel-chip" + (k === salvosVista.tipo ? " ativo" : "")); c.type = "button"; c.setAttribute("aria-pressed", String(k === salvosVista.tipo));
      c.append(el("span", null, rot), el("em", null, String(k === "tudo" ? base.length : base.filter((p) => tipoDoPost(p) === k).length)));
      c.addEventListener("click", () => { salvosVista.tipo = k; mostrarSalvos(); });
      chips.appendChild(c);
    });
    g.appendChild(chips);
  }
  const vis = salvosVista.tipo === "tudo" ? base : base.filter((p) => tipoDoPost(p) === salvosVista.tipo);
  const grade = el("div", "grade sv-grade");
  g.appendChild(grade);
  definirOrigem("salvos");
  if (!vis.length) {
    const v = el("div", "vazio-grade"); v.append(el("strong", null, "Coleção vazia"), "Nas publicações, toque em ⋯ → Salvar em uma coleção.");
    grade.replaceChildren(v); return;
  }
  desenharGrade(grade, vis, { proprio: false, autor: null, salvo: true });
}
async function criarColecaoSalvos() {
  const nome = await pedirTexto("Nova coleção", "Ex.: Ideias, Lugares, Receitas", "");
  if (nome == null) return;
  const c = await novaColecao(nome);
  if (c) { toast(`Coleção “${c.nome}” criada. Nas publicações, toque em ⋯ → Salvar em uma coleção.`); salvosVista = { colecao: c.id, tipo: "tudo" }; mostrarSalvos(); }
}
async function renomearColecao(c) {
  const nome = await pedirTexto("Renomear coleção", "Nome da coleção", c.nome);
  if (!nome?.trim()) return;
  if (await gravarColecoes(listaColecoes().map((x) => (x.id === c.id ? { ...x, nome: nome.trim().replace(/\s+/g, " ").slice(0, 40) } : x)))) mostrarSalvos();
}
// Campo de texto numa folha (sem o prompt() do navegador).
function pedirTexto(titulo, dica, valor) {
  return new Promise((resolve) => {
    const corpo = abrirLista(titulo);
    let feito = false;
    const form = el("form", "col-nova col-nova-folha");
    const campo = document.createElement("input"); campo.maxLength = 40; campo.placeholder = dica; campo.value = valor || ""; campo.setAttribute("aria-label", titulo);
    const bt = el("button", "btn pri"); bt.type = "submit"; bt.textContent = valor ? "Salvar" : "Criar";
    form.append(campo, bt);
    form.addEventListener("submit", (e) => { e.preventDefault(); if (!campo.value.trim()) { campo.focus(); return; } feito = true; fecharFolha("folhaLista"); resolve(campo.value); });
    corpo.appendChild(form);
    const folha = $("folhaLista");
    const obs = new MutationObserver(() => { if (!folha.classList.contains("aberta")) { obs.disconnect(); if (!feito) resolve(null); } });
    obs.observe(folha, { attributes: true, attributeFilter: ["class", "hidden"] });
    setTimeout(() => campo.focus(), 150);
  });
}

// ---------- link direto para uma publicação: usuarios.html?post=ID ----------
async function abrirPostPorLink(id) {
  definirOrigem("link");
  try {
    const s = await fb.getDoc(fb.doc(fb.db, "diario", id));
    if (!s.exists()) { toast("Essa publicação não existe mais."); return; }
    const post = { id: s.id, ...s.data() };
    if (escondido(post.autorId) || ((post.ocultoAte?.toMillis?.() ?? 0) > Date.now() && post.autorId !== eu.uid)) { toast("Essa publicação não está disponível."); return; }
    const autor = post.autorId === eu.uid ? dados : { uid: post.autorId, ...(await obterPerfil(post.autorId).catch(() => ({}))) };
    abrirFeedPerfil([post], 0, { proprio: post.autorId === eu.uid, autor });
  } catch (e) { toast(e?.code === "permission-denied" ? "Essa publicação não está disponível." : "Não foi possível abrir a publicação: " + erroAmigavel(e)); }
}

// ---------- nova publicação (rede.js) ----------
definirAoPublicarDiario(() => carregarMeusPosts());
$("btnCompor").addEventListener("click", () => novaPublicacao());

// Foto, capa e "Editar perfil": editar-perfil.js (o mesmo formulário das Configurações).
ligarEditarPerfil({
  cabecalho: () => meuCab?.raiz,
  prefMudou: () => cachePref.delete(eu.uid),
  publicacoesAtualizadas: () => meusPosts.forEach((p) => Object.assign(p, { nome: dados.nome, fotoPerfil: dados.fotoPerfil || "" })),
  aoSalvar: ({ tudo }) => {
    renderizarMeuPerfil();
    if (tudo) renderizarGrade($("gradePosts"), meusPosts, { proprio: true, autor: dados, uid: eu.uid, barra: $("abasMeuPerfil") });
  }
});

// ======================================================
// Verificação, compartilhar
// ======================================================
// Verificação: tela completa (verificacao.js) com situação, requisitos e o pedido em passos.
function solicitarVerificacao() { abrirVerificacao({ aoMudar: () => renderizarMeuPerfil() }); }
// ======================================================
// Seguir
// ======================================================
// Quem me segue (para os filtros "não segue de volta" e o selo "Segue você"): uma leitura por página.
let meusSeguidoresP = null;
const meusSeguidores = () => (meusSeguidoresP ||= fb.getDocs(fb.query(fb.collection(fb.db, "relacoes"), fb.where("tipo", "==", "seguir"), fb.where("alvoId", "==", eu.uid), fb.limit(500)))
  .then((s) => new Set(s.docs.map((d) => d.data().seguidorId))).catch(() => { meusSeguidoresP = null; return new Set(); }));
const semAcento = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Seguidores / Seguindo: abas no topo, busca por nome ou @ e filtros úteis (não segue de volta, mútuos...).
async function abrirListaRelacoes(uid, tipo, comFiltro = "todos") {
  const proprioL = uid === eu.uid;
  const corpo = $("listaCorpo");
  $("tLista").textContent = proprioL ? "Sua rede" : "Conexões";
  corpo.replaceChildren();
  abrirFolha("folhaLista");
  const topo = el("div", "rel-topo");
  const abas = el("div", "rel-abas"); abas.setAttribute("role", "tablist");
  const busca = el("label", "rel-busca"); busca.appendChild(icone("lupa", "i s"));
  const campo = document.createElement("input"); campo.type = "search"; campo.placeholder = "Buscar por nome ou @usuário"; campo.setAttribute("aria-label", "Buscar na lista"); campo.autocomplete = "off";
  const limpar = el("button", "rel-limpar"); limpar.type = "button"; limpar.hidden = true; limpar.setAttribute("aria-label", "Limpar busca"); limpar.appendChild(icone("fechar", "i xs"));
  busca.append(campo, limpar);
  const chips = el("div", "rel-chips");
  topo.append(abas, busca, chips);
  const lista = el("div", "rel-lista");
  corpo.append(topo, lista);
  const cache = {};
  let atual = tipo, filtro = comFiltro;
  const carregarTipo = (t) => (cache[t] ||= (async () => {
    await meusSeguindoPronto;
    const seg = t === "seguidores";
    const snap = await fb.getDocs(fb.query(fb.collection(fb.db, "relacoes"), fb.where("tipo", "==", "seguir"), fb.where(seg ? "alvoId" : "seguidorId", "==", uid), fb.limit(300)));
    const rel = snap.docs.map((d) => d.data()).filter((r) => r[seg ? "seguidorId" : "alvoId"] && !escondido(r[seg ? "seguidorId" : "alvoId"]))
      .sort((x, y) => ms(y.criadoEm) - ms(x.criadoEm));
    const [perfis, meSeguem] = await Promise.all([Promise.all(rel.map((r) => obterPerfil(r[seg ? "seguidorId" : "alvoId"]).catch(() => ({})))), meusSeguidores()]);
    return rel.map((r, i) => { const u = r[seg ? "seguidorId" : "alvoId"], p = perfis[i] || {}; return { uid: u, p, desde: r.criadoEm, sigo: meusSeguindo.has(u), meSegue: meSeguem.has(u), txt: semAcento(`${p.nome || ""} ${p.nickname || ""}`) }; });
  })());
  // Filtros de cada lista (contados na hora).
  const FILTROS_REL = {
    seguidores: proprioL
      ? [["todos", "Todos", () => true], ["naoSigo", "Você não segue de volta", (x) => !x.sigo], ["mutuos", "Mútuos", (x) => x.sigo]]
      : [["todos", "Todos", () => true], ["sigo", "Quem você segue", (x) => x.sigo], ["meSeguem", "Seguem você", (x) => x.meSegue]],
    seguindo: proprioL
      ? [["todos", "Todos", () => true], ["naoMeSegue", "Não seguem você de volta", (x) => !x.meSegue], ["mutuos", "Mútuos", (x) => x.meSegue]]
      : [["todos", "Todos", () => true], ["sigo", "Quem você segue", (x) => x.sigo], ["meSeguem", "Seguem você", (x) => x.meSegue]]
  };
  const pintarAbas = () => {
    abas.replaceChildren(...[["seguidores", "Seguidores"], ["seguindo", "Seguindo"]].map(([k, rot]) => {
      const b = el("button", "rel-aba" + (k === atual ? " ativa" : "")); b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(k === atual));
      const n = k === "seguidores" ? (proprioL ? contagem.seguidores : ppContagem.seguidores) : (proprioL ? contagem.seguindo : ppContagem.seguindo);
      b.append(el("strong", null, String(n ?? "")), el("span", null, rot));
      b.addEventListener("click", () => { if (k === atual) return; atual = k; filtro = "todos"; pintarAbas(); desenhar(); });
      return b;
    }));
  };
  const desenhar = async () => {
    const meu = atual;
    if (!cache[meu]) lista.replaceChildren(el("div", "lista-vazia", "Carregando..."));
    let itens;
    try { itens = await carregarTipo(meu); } catch (e) { delete cache[meu]; if (meu === atual) lista.replaceChildren(el("div", "lista-vazia", "Não foi possível carregar: " + erroAmigavel(e))); return; }
    if (meu !== atual) return;
    itens.forEach((x) => { x.sigo = meusSeguindo.has(x.uid); });
    // Só os filtros que têm alguém; a busca, quando a lista não cabe na tela.
    const fs = FILTROS_REL[meu].filter(([k, , f]) => k === "todos" || itens.some(f));
    if (!fs.some(([k]) => k === filtro)) filtro = "todos";
    chips.hidden = fs.length < 2; busca.hidden = itens.length < 8 && !campo.value;
    chips.replaceChildren(...fs.map(([k, rot, f]) => {
      const n = itens.filter(f).length;
      const c = el("button", "rel-chip" + (k === filtro ? " ativo" : "")); c.type = "button"; c.setAttribute("aria-pressed", String(k === filtro));
      c.append(el("span", null, rot), el("em", null, String(n)));
      c.addEventListener("click", () => { filtro = k; desenhar(); });
      return c;
    }));
    const termo = semAcento(campo.value.trim().replace(/^@/, ""));
    const f = (fs.find(([k]) => k === filtro) || fs[0])[2];
    const vis = itens.filter((x) => f(x) && (!termo || x.txt.includes(termo)));
    if (!itens.length) { lista.replaceChildren(el("div", "lista-vazia", meu === "seguidores" ? "Ainda sem seguidores." : "Ainda não segue ninguém.")); return; }
    if (!vis.length) { lista.replaceChildren(el("div", "lista-vazia", termo ? `Ninguém encontrado para “${campo.value.trim()}”.` : "Ninguém nesse filtro.")); return; }
    const dica = filtro === "naoMeSegue" ? "Essas contas não seguem você. Toque em Seguindo para deixar de seguir." : filtro === "naoSigo" ? "Essas pessoas seguem você, mas você não segue de volta." : "";
    lista.replaceChildren(...(dica ? [el("p", "rel-dica", dica)] : []), ...vis.map((x) => {
      const meusSeg = meu === "seguidores" && proprioL;
      const sub = [x.p.nickname ? "@" + x.p.nickname : textoCidade({ cidade: nomeCidade(x.p.cidade), uf: x.p.uf })].filter(Boolean).join("");
      const l = linhaPessoa({
        uid: x.uid, nome: x.p.nome, foto: x.p.fotoPerfil, sub, meSegue: x.meSegue,
        acoes: meusSeg ? [{ rotulo: "Remover", fn: async (_b, linha) => { if (await removerSeguidor(x.uid, x.p.nome)) { linha.remove(); const i = itens.indexOf(x); if (i >= 0) itens.splice(i, 1); contagem.seguidores = Math.max(0, contagem.seguidores - 1); pintarAbas(); } } }] : []
      });
      if (x.meSegue && x.uid !== eu.uid && !meusSeg) { const t = el("span", "rel-selo", "Segue você"); const sm = l.querySelector(".txt small"); if (sm) sm.append(t); else l.querySelector(".txt")?.append(t); }
      return l;
    }));
  };
  let espera = null;
  campo.addEventListener("input", () => { limpar.hidden = !campo.value; clearTimeout(espera); espera = setTimeout(desenhar, 120); });
  limpar.addEventListener("click", () => { campo.value = ""; limpar.hidden = true; desenhar(); campo.focus(); });
  pintarAbas();
  desenhar();
}


// Link de avaliação (usuarios.html?avaliar=ID do pedido), enviado pelo chat ou WhatsApp.
// Uma nota por cliente em cada negócio: o pedido só marca "Atendimento confirmado".
async function avaliarPorLink(pid) {
  try {
    const snap = await fb.getDoc(fb.doc(fb.db, "pedidos", pid));
    if (!snap.exists()) { toast("Pedido de avaliação não encontrado."); return; }
    const pe = snap.data();
    const souCliente = pe.clienteId === eu.uid;
    if (!souCliente && pe.vendedorId !== eu.uid) { toast("Este pedido de avaliação é de outra pessoa."); return; }
    const autor = { nome: dados?.nome, foto: dados?.fotoPerfil };
    if (souCliente) {
      const neg = await fb.getDoc(fb.doc(fb.db, "negocios", pe.negocioId)).then((s) => (s.exists() ? { id: s.id, ...s.data() } : null)).catch(() => null);
      await avaliarNegocio(fb, eu, neg || { id: pe.negocioId, donoId: pe.vendedorId, tipo: pe.tipo }, { pedidoId: pid, autor, aoAvaliar: (n, editou) => toast(editou ? "Avaliação atualizada" : "Obrigado pela avaliação!") });
    } else {
      const outro = await obterPerfil(pe.clienteId).catch(() => ({}));
      await avaliarCliente(fb, eu, pe.negocioId, pe.clienteId, { nomeCliente: outro?.nome || "cliente", pedidoId: pid, autor, aoAvaliar: () => toast("Avaliação do cliente salva") });
    }
  } catch (e) { console.error(e); toast("Não foi possível abrir a avaliação: " + erroAmigavel(e)); }
}

// ======================================================
// Perfil de outra pessoa
// ======================================================
let ppCab = null, ppMeSegue = false;
// De dentro do perfil de alguém (comentários de uma publicação) para outra pessoa: fechar volta para o primeiro, com os comentários abertos.
const antesDele = [];
let ppUid = "";
// O perfil de outra pessoa toma o lugar do seu na página (html.hf-outro-perfil esconde o seu); fechar mostra o seu de volta, na rolagem em que estava.
const raiz = document.documentElement.classList, noOutro = () => raiz.contains("hf-outro-perfil");
let yMeu = 0;
function entrarNoOutro() {
  const fp = $("folhaPerfil"); fp._ficaAqui = false;
  if (!noOutro()) { yMeu = scrollY; raiz.add("hf-outro-perfil"); }
  history.scrollRestoration = "manual"; // o navegador devolveria a rolagem do passo dele, por cima da nossa
  const a = casca()?.atual; marcarBarra(a && a !== "perfil" ? a : "perfil"); // por cima de outra aba: a barra continua marcando ela
}
function sairDoOutro() {
  if (!noOutro()) return; raiz.remove("hf-outro-perfil"); delete $("folhaPerfil").dataset.uid; marcarBarra("perfil"); scrollTo({ top: yMeu, behavior: "instant" }); telaApp?.mudou(0);
  setTimeout(() => { if (!noOutro()) history.scrollRestoration = "auto"; }, 400);
}
function mostrarOutro() { window.__hfTelaPronta = true; /* antes disso a casca mostraria a cópia do seu perfil */ entrarNoOutro(); $("folhaPerfil").dataset.uid = ppUid; abrirFolha("folhaPerfil"); scrollTo({ top: 0, behavior: "instant" }); $("folhaPerfil")._aberta?.(); telaApp?.recomecar("outro"); }
// "Perfil" na barra de baixo com o de outra pessoa aberto: vai para o seu.
addEventListener("click", (e) => {
  if (!noOutro() || !e.target.closest?.("#barraRede [data-barra=perfil]")) return;
  e.preventDefault(); e.stopImmediatePropagation(); const S = casca();
  if (S && S.atual !== "perfil") S.ir("perfil"); else abrirPerfilPublico(eu.uid);
}, true);
async function outroPerfil(uid) {
  const fp = $("folhaPerfil"), com = $("folhaComentarios");
  if (!uid || uid === eu.uid || !fp?.classList.contains("aberta") || uid === ppUid) return abrirPerfilPublico(uid);
  if (antesDele.length < 6) antesDele.push({ uid: ppUid, y: scrollY, post: com?.classList.contains("aberta") ? com._post : null });
  for (const id of pilha.slice().reverse()) if (id !== "folhaPerfil") fecharFolha(id);
  await abrirPerfilPublico(uid);
}
// Fechou: volta para quem estava antes. _voltou avisa quem mais ouve o fechamento que a tela continua aberta.
$("folhaPerfil")?.addEventListener("fechada", () => {
  const fp = $("folhaPerfil"), x = antesDele.pop(); fp._voltou = !!x;
  if (x) { setTimeout(() => { abrirPerfilPublico(x.uid, { y: x.y }); if (x.post) abrirComentarios(x.post); }, 0); return; }
  ppUid = ""; if (fp.dataset.semVoltar && !fp._ficaAqui) return; // vai voltar para a página de antes: o seu não aparece no meio
  sairDoOutro();
});
// Por cima de outra aba da rede (rede-app.js abrirPerfil).
window.__hfPerfilCima = {
  pronta: false,
  async abrir(uid, aoFechar) {
    const fp = $("folhaPerfil"); antesDele.length = 0;
    for (const id of pilha.slice().reverse()) fecharFolha(id);
    entrarNoOutro();
    const ouvir = () => { if (fp._voltou) return; fp.removeEventListener("fechada", ouvir); aoFechar(); };
    fp.addEventListener("fechada", ouvir);
    await Promise.race([abrirPerfilPublico(uid), new Promise((ok) => { fp._aberta = ok; }), new Promise((ok) => setTimeout(ok, 1500))]);
    // Indo daqui para outra página (vitrine, diário dela...), o "voltar" acha este perfil de novo.
    setTimeout(() => { if (ppUid === uid && fp.classList.contains("aberta") && history.state?.hfCamadas) history.replaceState(history.state, "", `usuarios.html?perfil=${encodeURIComponent(uid)}`); }, 80);
  },
  fechar() { antesDele.length = 0; for (const id of pilha.slice().reverse()) fecharFolha(id); },
};
// puxou: atualizar o que já está aberto (sem passar pelo esqueleto). y: voltar para este ponto da página.
async function abrirPerfilPublico(uid, { puxou = false, y = 0 } = {}) {
  definirOrigem("perfil"); ppUid = uid;
  if (!uid) return;
  if (puxou) { perfis.delete(uid); repubCache.delete(uid); cachePref.delete(uid); await obterPerfil(uid).catch(() => {}); if (ppUid !== uid) return; }
  if (uid === eu.uid) { $("folhaPerfil")._ficaAqui = true; pilha.slice().forEach(fecharFolha); mostrarMeuPerfil(); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
  esquecerLinks(uid); // seguir/deixar de seguir muda o que dá para ver
  const cab = ppCab = montarCabecalho($("ppCabecalho")), trocou = () => ppCab !== cab; // abriu outro perfil no meio
  for (const k of ["posts", "seguidores", "seguindo"]) cab.stat(k).querySelector(".num").textContent = "–"; // nunca "0" enquanto não se sabe
  $("ppGrade").replaceChildren(); if ($("ppGrade").previousElementSibling?.classList.contains("abas-perfil")) $("ppGrade").previousElementSibling.remove();
  abaDaGrade.delete($("ppGrade"));
  if (!puxou) perfis.delete(uid);
  const pedidoPerfil = obterPerfil(uid); prefPublicas(uid).then((pref) => lerLinks(fb, uid, { redes: pref?.redes })).catch(() => {}); // já vão vindo junto com o nome
  // As publicações e os números já vão sendo buscados junto com o nome e a foto (antes esperavam por eles).
  const cedo = bloqueadoPor.has(uid) || meusBloqueios.has(uid) ? null : { posts: postsDePerfil(uid), vins: buscarVinculos(uid).catch(() => []), segs: contarRelacoes("alvoId", uid).catch(() => 0), sigs: contarRelacoes("seguidorId", uid).catch(() => 0), inv: fb.getDoc(fb.doc(fb.db, "relacoes", `${uid}_${eu.uid}`)).then((d) => d.exists()).catch(() => false) };
  // Nome e foto demorando: a tela abre assim mesmo, com o desenho do perfil (antes nada acontecia ao tocar).
  const pronto = await Promise.race([pedidoPerfil.then(() => true), new Promise((ok) => setTimeout(() => ok(false), 120))]);
  if (trocou()) return;
  if (!pronto) { $("ppCabecalho").classList.add("carregando"); $("tPerfilPublico").textContent = "Perfil"; mostrarOutro(); }
  const p = await pedidoPerfil; if (trocou()) return;
  $("ppCabecalho").classList.remove("carregando");
  if (!p.uid) p.uid = uid; // a proteção de conteúdo do cabeçalho precisa de quem é
  preencherCabecalho(ppCab, p);
  prefPublicas(uid).then(async (pref) => {
    // Quem tem LinkedIn: a profissão espera um instante para sair já com o ícone dele (sem cópia no aparelho).
    if (pref?.redes?.includes?.("linkedin") && !cab._linkedin) for (let i = 0; i < 10 && !cab._linksOk; i++) await new Promise((ok) => setTimeout(ok, 60));
    guardarExtra(uid, { pref: soPref(pref) }); if (!trocou()) aplicarPref(cab, pref);
  });
  pintarLinksPerfil(ppCab, uid);
  anelNoPerfil(ppCab.el("avatar"), uid);
  voltarAoFlash();
  segurarFoto(ppCab.raiz.querySelector(".pf-avatar-wrap"), () => ({ uid, p, proprio: false }));
  // Topo do perfil de outra pessoa (como nos apps): voltar · @nome (e o selo) · compartilhar.
  const tp = $("tPerfilPublico"); tp.replaceChildren();
  const tn = el("span", "tn-nome");
  if (p.nickname) { const ar = el("i", null, "@"); tn.append(ar, document.createTextNode(p.nickname)); } else tn.textContent = p.nome || "Perfil";
  tp.appendChild(tn);
  if (p.verificado) tp.appendChild(icone("selo", "i tn-selo"));
  tp.title = p.nickname ? "@" + p.nickname : p.nome || "Perfil";
  $("ppCompartilhar").onclick = () => compartilharPerfil(uid, p.nome);
  if (pronto) mostrarOutro();

  const acoesTopo = ppCab.el("acoes");
  acoesTopo.replaceChildren(botaoOpcoesPerfil(uid, p));
  if (bloqueadoPor.has(uid) || meusBloqueios.has(uid)) {
    const eu_bloqueei = meusBloqueios.has(uid);
    ppCab.raiz.querySelector(".pf-stats").hidden = true;
    const aviso = document.createElement("div");
    aviso.className = "bloqueado-aviso";
    const t = document.createElement("strong");
    t.textContent = eu_bloqueei ? "Você bloqueou esta conta" : "Perfil indisponível";
    aviso.append(t, eu_bloqueei ? "Desbloqueie para ver as publicações e trocar mensagens." : "Não é possível ver este perfil.");
    if (eu_bloqueei) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "btn sec"; b.style.marginTop = "12px"; b.textContent = "Desbloquear";
      b.addEventListener("click", async () => { if (await desbloquear(uid)) abrirPerfilPublico(uid); });
      aviso.append(document.createElement("br"), b);
    }
    ppCab.el("extra").replaceChildren(aviso);
    return;
  }
  // Conta desativada (ou com exclusão pedida): nada do perfil aparece.
  if ((p.desativadaAte?.toMillis?.() ?? 0) > Date.now()) {
    ppCab.raiz.querySelector(".pf-stats").hidden = true;
    acoesTopo.replaceChildren();
    const aviso = document.createElement("div");
    aviso.className = "bloqueado-aviso";
    const t = document.createElement("strong");
    t.textContent = "Conta desativada";
    aviso.append(t, "Esta pessoa desativou a conta por um tempo. O perfil volta a aparecer quando ela reativar.");
    ppCab.el("extra").replaceChildren(aviso);
    return;
  }

  // Cada parte aparece assim que chega: os botões na hora, os números e as publicações por trás.
  const numero1 = (k, v) => { if (!trocou()) cab.stat(k).querySelector(".num").textContent = v == null ? "–" : numero(v); };
  for (const [k, c] of [["posts", chavePosts(uid)], ["seguidores", chaveRel("alvoId", uid)], ["seguindo", chaveRel("seguidorId", uid)]]) numero1(k, ultimoNumero(c)); // o da última visita
  ppContagem.seguidores = 0; ppContagem.seguindo = 0;
  cedo.segs.then((n) => { if (trocou()) return; ppContagem.seguidores = n; numero1("seguidores", n); });
  cedo.sigs.then((n) => { if (trocou()) return; ppContagem.seguindo = n; numero1("seguindo", n); });
  await meusSeguindoPronto; if (trocou()) return;
  const acoes = ppCab.el("acoes");
  acoes.replaceChildren();
  ppMeSegue = false;
  const aoSeguindo = () => abrirOpcoes(p.nome || "Seguindo", [
    opcaoSilenciar(uid, p), opcaoRestringir(uid, p),
    { rotulo: "Deixar de seguir", icone: "pessoa-menos", perigo: true, fn: async () => { try { await alternarSeguir(uid); } catch (e) { toast("Não foi possível: " + erroAmigavel(e)); } document.querySelectorAll("[data-seguir]").forEach((x) => x.pintar?.()); } }
  ]);
  let bSeguir = botaoSeguir(uid, { mini: false, aoSeguindo });
  cedo.inv.then((meSegue) => {
    if (trocou() || !meSegue) return; ppMeSegue = true;
    const novo = botaoSeguir(uid, { meSegue, mini: false, aoSeguindo }); bSeguir.replaceWith(novo); bSeguir = novo; // "Seguir de volta"
  });
  // O número de seguidores acompanha o botão.
  let sigo = meusSeguindo.has(uid);
  ppSeguiu = () => { const s = meusSeguindo.has(uid); if (trocou() || s === sigo) return; sigo = s; ppContagem.seguidores = Math.max(0, ppContagem.seguidores + (s ? 1 : -1)); numero1("seguidores", ppContagem.seguidores); };
  pintarComuns(cab, uid, trocou);
  const bMsg = document.createElement("button");
  bMsg.type = "button"; bMsg.className = "btn sec";
  bMsg.append(icone("chat", "i xs"), document.createTextNode("Mensagem"));
  bMsg.addEventListener("click", () => iniciarConversa(uid));
  // Como nas redes sociais: Seguir · Mensagem · ⋯ (Social, compartilhar, bloquear... ficam no ⋯)
  acoes.append(bSeguir, bMsg, botaoOpcoesPerfil(uid, { ...p, comSocial: (p.socialVisibilidade || "todos") !== "ocultar" }));
  salaoAqui(ppCab, uid, p.nome);
  ppCab.stat("seguidores").addEventListener("click", () => abrirListaRelacoes(uid, "seguidores"));
  ppCab.stat("seguindo").addEventListener("click", () => abrirListaRelacoes(uid, "seguindo"));
  // O duo na capa segue a escolha do dono: clicável, só a foto ou oculto.
  cedo.vins.then((v) => { if (!trocou()) desenharDuoCapa(cab, uid, p, v); });
  // Atalhos dos negócios: só se a pessoa deixou aparecer no perfil (pref_publicas.negociosNoPerfil; padrão sim).
  // Quem já foi visto neste aparelho abre com a cópia; a lista do servidor troca por trás.
  let negChegou = false;
  const pintarNegs = (pedido, doServidor) => Promise.all([pedido.then((lista) => semPausados(fb, lista)), atalhosNoPerfil(uid)])
    .then(([lista, mostra]) => { if (trocou() || (!doServidor && (negChegou || !lista.length))) return; negChegou ||= doServidor; renderizarNegocios(cab.el("negocios"), mostra ? lista : [], { proprio: false, dono: { ...p, uid } }); pintarRedes(cab); }).catch(() => {});
  pintarNegs(buscarNegocios(uid, fb.getDocsFromCache), false); pintarNegs(buscarNegocios(uid), true);
  ppCab.stat("posts").addEventListener("click", () => $("ppGrade").scrollIntoView({ behavior: "smooth" }));
  // Publicações: a cópia do aparelho, depois as 12 mais novas, depois todas (só desenha de novo se mudou).
  let feita = null;
  const mostrar = (lista, todas) => {
    if (trocou() || !lista) return;
    const marca = lista.map((x) => x.id + (ms(x.editadoEm) || "")).join();
    if (todas) { numero1("posts", lista.length); guardarNumero(chavePosts(uid), lista.length); }
    if (marca === feita) return;
    feita = marca; renderizarGrade($("ppGrade"), lista, { proprio: false, autor: { ...p, uid }, uid });
  };
  if (feita == null && !$("ppGrade").children.length) $("ppGrade").replaceChildren(...Array.from({ length: 6 }, () => el("span", "tile pp-esq")));
  // Há pouco não havia nenhuma: a frase já aparece; sem resposta agora, a tela diz que não carregou.
  const kv = "posts-" + uid; let supos = false;
  if (navigator.onLine !== false && eraVazia(kv, 3 * 864e5)) { mostrar([]); supos = true; }
  let chegou = 0; // o que chega depois é sempre mais completo
  cedo.posts.copia.then((l) => { if (l?.length && chegou < 1) { chegou = 1; mostrar(l); } });
  cedo.posts.primeiras.then((l) => { if (l && chegou < 2) { chegou = 2; if (feita == null || !l.every((x) => feita.includes(x.id))) mostrar(l); } });
  const lista = await cedo.posts.todas.catch(() => null); chegou = 3; if (trocou()) return;
  if (lista) { mostrar(lista, true); anotarVazia(kv, !lista.length); }
  else if (feita == null || (supos && !feita)) { const v = el("div", "vazio-grade"); v.append(el("strong", null, "Não deu para carregar as publicações"), "Confira a internet e puxe para atualizar."); $("ppGrade").replaceChildren(v); }
  if (y && scrollY < 5) { scrollTo({ top: y, behavior: "instant" }); if (telaApp?.cobre()) telaApp.ir(y); }
}
let ppSeguiu = null;
// "Seguido por Ana e mais 2 pessoas": quem você segue e também segue esta pessoa (até 60 das que você segue; guardado 6 h no aparelho).
async function pintarComuns(cab, uid, trocou) {
  const alvo = cab.el("comuns"); if (!alvo) return;
  const quem = [...meusSeguindo].filter((u) => u !== uid && !escondido(u)).slice(0, 60); if (!quem.length) return;
  const m = await docsPorIds(fb, "relacoes", quem.map((u) => `${u}_${uid}`), 6 * 3600e3).catch(() => null); if (!m || trocou()) return;
  const l = quem.filter((u) => m.get(`${u}_${uid}`)); if (!l.length) return;
  alvo.replaceChildren(pessoasEmPilha(l, { prefixo: "Seguido por", titulo: "Seguido por", total: l.length, aoTocar: () => abrirListaRelacoes(uid, "seguidores", "sigo") })); alvo.hidden = false;
}
// As publicações de outra pessoa em três tempos: { copia, primeiras, todas } (cada uma é uma promessa).
function postsDePerfil(uid) {
  const col = fb.collection(fb.db, "diario"), q = (n) => fb.query(col, fb.where("autorId", "==", uid), fb.orderBy("criadoEm", "desc"), fb.limit(n));
  const agora = Date.now(), limpar = (s) => s.docs.map((d) => ({ id: d.id, ...d.data() })).filter((x) => (ms(x.ocultoAte) || 0) <= agora && (ms(x.agendadoPara) || 0) <= agora);
  let inteira = false; // vieram menos de 12 do servidor: são todas, não precisa ler de novo
  const primeiras = fb.getDocs(q(12)).then((s) => { inteira = s.size < 12 && !s.metadata?.fromCache; return limpar(s); }).catch(() => null);
  return { copia: fb.getDocsFromCache ? fb.getDocsFromCache(q(120)).then(limpar).catch(() => null) : Promise.resolve(null), primeiras, todas: primeiras.then((l) => (inteira ? l : buscarPosts(uid))) };
}

// ======================================================
// Bloquear, restringir, remover seguidor
// ======================================================
const opcaoSilenciar = (uid, p) => ({ rotulo: silenciado(uid) ? "Mostrar no meu Diário" : "Silenciar", icone: silenciado(uid) ? "olho" : "olho-off", fn: () => alternarSilenciar(uid, p.nome) });
const opcaoRestringir = (uid, p) => ({ rotulo: restritos.has(uid) ? "Remover restrição" : "Restringir", icone: "restringir", fn: () => alternarRestricao(uid, p.nome) });
function botaoOpcoesPerfil(uid, p) {
  const b = document.createElement("button");
  b.type = "button"; b.className = "btn sec icone"; b.setAttribute("aria-label", "Mais opções");
  b.appendChild(icone("pontos", "i s"));
  b.addEventListener("click", () => {
    // Sem explicação aqui: bloquear, restringir e remover explicam ao perguntar; silenciar, ao terminar.
    const bloq = meusBloqueios.has(uid), livre = !bloq && !bloqueadoPor.has(uid);
    const v = meusVinculos.map((x) => lerVinculo(x, eu.uid)).find((x) => x.outro === uid);
    abrirOpcoes(p.nome || "Opções", [
      livre && (v ? { rotulo: `${v.pendente ? "Pedido de conexão" : "Conexão"}: ${rotuloTipo(v.tipo)}`, icone: "fio", fn: () => opcoesVinculo(v, p) } : { rotulo: "Adicionar às conexões", icone: "fio", fn: () => abrirNovoVinculo({ uid, ...p }) }),
      p.comSocial && !bloq && { rotulo: "Ver o diário", icone: "teia", fn: () => irPagina(`social.html?uid=${encodeURIComponent(uid)}`) },
      livre && { rotulo: "Enviar um presente", icone: "coracao", fn: () => irPagina(`presentes.html?para=${encodeURIComponent(uid)}`) },
      livre && opcaoSilenciar(uid, p),
      !bloq && opcaoRestringir(uid, p),
      !bloq && ppMeSegue && { rotulo: "Remover seguidor", icone: "pessoa-menos", fn: async () => { if (await removerSeguidor(uid, p.nome)) { ppMeSegue = false; abrirPerfilPublico(uid, { puxou: true }); } } },
      { rotulo: "Denunciar", icone: "alerta", perigo: true,
        fn: () => abrirDenuncia({ fb, eu, tipo: "perfil", alvoId: uid, itemId: uid, trecho: [p.nome, p.nickname ? "@" + p.nickname : "", p.bio].filter(Boolean).join(" · "), nomeAlvo: p.nome || "",
          podeBloquear: !bloq, aoBloquear: async () => { if (await bloquear(uid, p.nome)) abrirPerfilPublico(uid, { puxou: true }); } }) },
      { rotulo: bloq ? "Desbloquear" : "Bloquear", icone: "bloquear", perigo: !bloq,
        fn: async () => { const ok = bloq ? await desbloquear(uid) : await bloquear(uid, p.nome); if (ok) abrirPerfilPublico(uid, { puxou: true }); } }
    ]);
  });
  return b;
}

// ======================================================
// Social: duo (Akai Ito), família, amigos
// ======================================================
const TIPOS = {
  duo: { rotulo: "Duo", cat: "duo" },
  namoro: { rotulo: "Namorado(a)", cat: "amor" },
  casamento: { rotulo: "Cônjuge", cat: "amor" },
  melhor_amigo: { rotulo: "Melhor amigo(a)", cat: "amizade" },
  amigo: { rotulo: "Amigo(a)", cat: "amizade" },
  irmao: { rotulo: "Irmão(ã)", cat: "familia" },
  pai_mae: { rotulo: "Pai/Mãe", cat: "familia" },
  filho: { rotulo: "Filho(a)", cat: "familia" },
  primo: { rotulo: "Primo(a)", cat: "familia" },
  tio: { rotulo: "Tio(a)", cat: "familia" },
  sobrinho: { rotulo: "Sobrinho(a)", cat: "familia" },
  avo: { rotulo: "Avô/Avó", cat: "familia" },
  neto: { rotulo: "Neto(a)", cat: "familia" },
  parceiro: { rotulo: "Parceiro(a) de trabalho", cat: "trabalho" }
};
const INVERSO = { duo: "duo", namoro: "namoro", casamento: "casamento", melhor_amigo: "melhor_amigo", amigo: "amigo", irmao: "irmao", pai_mae: "filho", filho: "pai_mae", primo: "primo", tio: "sobrinho", sobrinho: "tio", avo: "neto", neto: "avo", parceiro: "parceiro" };
// Duo, namoro e casamento são o mesmo lugar: a pessoa ligada pelo Akai Ito. Só um por vez.
const TIPOS_DUO = ["duo", "namoro", "casamento"];
const EXCLUSIVOS = { duo: TIPOS_DUO, namoro: TIPOS_DUO, casamento: TIPOS_DUO };
const rotuloTipo = (t) => TIPOS[t]?.rotulo || "Vínculo";

// Do ponto de vista de "uid": quem é o outro e o que ele é para "uid".
function lerVinculo(v, uid) {
  const outro = (v.participantes || []).find((x) => x !== uid);
  const tipo = uid === v.de ? v.tipoDe : v.tipoPara;
  return { ...v, outro, tipo, pendente: v.status !== "aceito" };
}

async function buscarVinculos(uid) {
  if (uid === eu.uid) {
    const snap = await fb.getDocs(fb.query(fb.collection(fb.db, "vinculos"), fb.where("participantes", "array-contains", uid), fb.limit(60)));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }
  // De fora: só aceitos e públicos, por de/para (as regras conferem quem vê as conexões; social-vis.js).
  // Lista fechada para mim: o duo ainda aparece se a rosinha está no perfil.
  const m = await import("./social-vis.js?v=2");
  const r = await m.vinculosVisiveis(fb.db, uid);
  if (!r.fechado) return r.lista;
  const duo = await m.duoVisivel(fb.db, uid);
  return duo ? [duo] : [];
}

// Quem pode abrir os perfis do social de alguém.
function podeAbrirSocial(p, uid, meSegue) {
  if (uid === eu.uid) return true;
  const vis = p.socialVisibilidade || "todos";
  if (vis === "todos") return true;
  if (vis === "seguidores") return meusSeguindo.has(uid);
  if (vis === "amigos") return meusSeguindo.has(uid) && !!meSegue;
  return false;
}

// No seu próprio perfil, o botão Social mostra como está a privacidade das conexões.
function pintarMeuSocial() {
  const b = $("meuSocial");
  if (!b) return;
  const vis = dados.socialVisibilidade || "todos";
  b.replaceChildren(icone(vis === "todos" ? "teia" : "cadeado", "i xs"), document.createTextNode("Diário"));
  b.classList.toggle("restrito", vis !== "todos");
  b.title = {
    todos: "Todos veem as conexões do seu social",
    seguidores: "Só seus seguidores veem as conexões do seu social",
    amigos: "Só amigos (quem segue e é seguido) veem as conexões do seu social",
    ocultar: "O botão Diário não aparece para os visitantes"
  }[vis] || "";
}

function botaoSocial(uid) {
  const b = document.createElement("a");
  b.className = "btn sec";
  b.href = uid === eu.uid ? "social.html" : `social.html?uid=${encodeURIComponent(uid)}`;
  b.append(icone("teia", "i xs"), document.createTextNode("Diário"));
  return b;
}

// Duo (Akai Ito): uma rosinha no canto da foto de perfil. O dono escolhe (Social → "Seu duo no perfil" ou Configurações):
// gaveta (prévia do perfil do duo saindo da rosinha), bolinha (a fotinho, como antes), só a rosinha ou nada; na gaveta e na
// bolinha também se tocar abre o perfil do duo (duo-modo.js).
let adiantou = false; // as fotos da prévia do meu duo já foram pedidas nesta página
function desenharDuoCapa(cab, uid, dono, vinculos = []) {
  const linha = cab.raiz.querySelector(".pf-avatar-wrap");
  const faixa = cab.raiz.querySelector(".pf-linha-av") || linha.parentElement;
  linha.querySelectorAll(".pf-rosa, .pf-duo-bolha").forEach((x) => x.remove());
  faixa.querySelectorAll(".pf-duo-gaveta").forEach((x) => x.remove());
  linha.classList.remove("com-rosa");
  const { estilo, clique: podeAbrir } = lerModoDuo(dono.duoCapa);
  if (estilo === "ocultar") return;
  const duo = vinculos.map((v) => lerVinculo(v, uid)).find((v) => TIPOS_DUO.includes(v.tipo) && !v.pendente && !escondido(v.outro));
  if (!duo) return;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "pf-rosa";
  btn.appendChild(icone("rosa", "i"));
  // o dedo na rosinha não vale como toque/segurar na foto (17/11/2026: "a bolinha às vezes leva a outros lugares")
  ["pointerdown", "touchstart"].forEach((t) => btn.addEventListener(t, (e) => e.stopPropagation(), { passive: true }));
  btn.addEventListener("contextmenu", (e) => { e.preventDefault(); e.stopPropagation(); });
  linha.appendChild(btn);
  linha.classList.add("com-rosa");
  const papel = duo.tipo === "duo" ? "Duo" : rotuloTipo(duo.tipo);
  const rotulo = papel === "Duo" ? "Duo · Akai Ito" : `${papel} · Akai Ito`;
  btn.setAttribute("aria-label", papel);
  btn.setAttribute("aria-expanded", "false");
  const proprio = uid === eu.uid;
  const avisoDono = (t) => { if (proprio) toast(t); };
  if (estilo === "rosa") {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      btn.classList.remove("pulsa"); void btn.offsetWidth; btn.classList.add("pulsa"); navigator.vibrate?.(6);
      avisoDono("Duo em \"Só a rosinha\": ninguém vê a foto nem o nome do seu duo. Mude no Meu diário.");
    });
    return;
  }
  let caixa;
  if (estilo === "gaveta") {
    // Cartão do duo (16/11/2026, pedido dele): a gaveta apertada por cima dos números virou um cartão inteiro
    // (duo-cartao.js) com os dois, desde quando, a frase, o álbum do casal e as ações.
    btn.setAttribute("aria-haspopup", "dialog");
    obterPerfil(duo.outro).then((o) => btn.setAttribute("aria-label", `${papel}: ${o.nome || "Usuário"}`));
    if (proprio && !adiantou) { adiantou = true; setTimeout(() => import("./duo-cartao.js?v=18").then((m) => m.adiantarFotosDuo(fb, eu.uid, uid, duo.outro)).catch(() => {}), 3000); } // depois do resto da página
    // 17/11/2026 (pedido dele, com o desenho): a rosinha abre a GAVETINHA (prévia compacta ao lado da foto); o cartão
    // grande fica no botão de dentro dela. A gavetinha abre na hora (sem esperar o import) e engole o toque de fora.
    let abrindo = false;
    btn.addEventListener("click", async (e) => {
      e.stopPropagation(); e.preventDefault();
      if (abrindo || document.querySelector(".dp-fundo")) return;
      abrindo = true;
      btn.classList.add("ativa"); btn.setAttribute("aria-expanded", "true"); navigator.vibrate?.(6);
      try {
        const [{ abrirPreviaDuo }, perfil] = await Promise.all([import("./duo-cartao.js?v=18"), obterPerfil(duo.outro).catch(() => null)]);
        const fimCartao = () => { btn.classList.remove("ativa"); btn.setAttribute("aria-expanded", "false"); };
        abrirPreviaDuo({
          fb, eu: eu.uid, dono: { uid, nome: dono.nome, fotoPerfil: dono.fotoPerfil },
          vinculo: { ...duo, papel }, perfil, podeAbrir: podeAbrir || proprio, toast,
          ancora: btn, caixa: cab.raiz.querySelector(".pf2") || cab.raiz,
          retrato: duo.retrato ? fb.getDoc(fb.doc(fb.db, "vinculos_retrato", duo.id)).then((r) => (r.exists() ? r.data().foto : "")).catch(() => "") : null,
          abrirPerfil: (u) => abrirPerfilPublico(u),
          aoFechar: fimCartao, aoFecharCartao: fimCartao
        });
      } catch { btn.classList.remove("ativa"); toast("Não foi possível abrir agora."); }
      finally { setTimeout(() => { abrindo = false; }, 300); }
    });
    return;
  } else {
    // Bolinha (como antes): a fotinho redonda do duo no lugar da rosinha.
    caixa = document.createElement("button");
    caixa.type = "button"; caixa.className = "pf-duo-bolha" + (podeAbrir ? "" : " so-ver sem-nome"); caixa.hidden = true;
    const av = document.createElement("div"); av.className = "avatar";
    const nm = document.createElement("span"); nm.className = "nm";
    caixa.append(av, nm);
    linha.appendChild(caixa);
    obterPerfil(duo.outro).then((o) => {
      pintarAvatar(av, o.fotoPerfil, o.nome);
      nm.replaceChildren(el("small", null, rotulo), el("b", null, (o.nome || "Usuário").split(" ")[0]));
      btn.setAttribute("aria-label", `${papel}: ${o.nome || "Usuário"}`);
      caixa.setAttribute("aria-label", podeAbrir ? `Abrir o perfil de ${o.nome || "Usuário"}` : `${papel}: ${o.nome || "Usuário"}`);
    });
    caixa.addEventListener("click", (e) => {
      e.stopPropagation();
      if (podeAbrir) { esconder(); abrirPerfilPublico(duo.outro); }
      else avisoDono("Bolinha só para ver: visitantes não abrem o perfil do seu duo por ela. Mude no Meu diário.");
    });
  }
  let tempo = null;
  const fora = (e) => { if (!caixa.contains(e.target) && !btn.contains(e.target)) esconder(); };
  const tecla = (e) => { if (e.key === "Escape") esconder(); };
  function esconder() {
    caixa.classList.remove("aberta"); btn.setAttribute("aria-expanded", "false"); btn.classList.remove("ativa"); clearTimeout(tempo);
    document.removeEventListener("pointerdown", fora, true); document.removeEventListener("keydown", tecla);
    setTimeout(() => { if (!caixa.classList.contains("aberta")) caixa.hidden = true; }, 320);
  }
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (caixa.classList.contains("aberta")) { esconder(); return; }
    if (estilo === "gaveta") {
      // a gaveta começa no meio da rosinha
      const r = btn.getBoundingClientRect(), f = faixa.getBoundingClientRect();
      caixa.style.setProperty("--dg-x", Math.round(r.left + r.width / 2 - f.left) + "px");
    }
    caixa._fotos?.();
    caixa.hidden = false; requestAnimationFrame(() => requestAnimationFrame(() => caixa.classList.add("aberta")));
    btn.setAttribute("aria-expanded", "true"); btn.classList.add("ativa");
    navigator.vibrate?.(6);
    document.addEventListener("pointerdown", fora, true); document.addEventListener("keydown", tecla);
    clearTimeout(tempo); if (estilo === "bolinha") tempo = setTimeout(esconder, 5000);
  });
}

// ======================================================
// Perfis de negócio: serviços, delivery, lojinha, imóveis
// ======================================================
const NEGOCIOS = {
  servicos: { rotulo: "Freelances", pagina: "servicos.html" },
  delivery: { rotulo: "Delivery", pagina: "delivery.html" },
  lojinha: { rotulo: "Lojinha", pagina: "shopping.html" },
  imoveis: { rotulo: "Imóveis", pagina: "imoveis.html" },
  saude: { rotulo: "Saúde", pagina: "saude.html" },
  automotivo: { rotulo: "Automotivo", pagina: "automotivo.html" }
};
let meusNegocios = [];

async function buscarNegocios(uid, ler = fb.getDocs) {
  const snap = await ler(fb.query(fb.collection(fb.db, "negocios"), fb.where("donoId", "==", uid), fb.limit(8)));
  if (uid === eu.uid && snap.empty && snap.metadata.fromCache) throw new Error("sem resposta do servidor");
  return snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => Object.keys(NEGOCIOS).indexOf(a.tipo) - Object.keys(NEGOCIOS).indexOf(b.tipo));
}
async function carregarMeusNegocios() {
  if (!meusNegocios.length && fb.getDocsFromCache) {
    try { const c = await fb.getDocsFromCache(fb.query(fb.collection(fb.db, "negocios"), fb.where("donoId", "==", eu.uid), fb.limit(8))); if (c.size && !meusNegocios.length) { meusNegocios = c.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => Object.keys(NEGOCIOS).indexOf(a.tipo) - Object.keys(NEGOCIOS).indexOf(b.tipo)); renderizarMeuPerfil(); } } catch {}
  }
  try { meusNegocios = await buscarNegocios(eu.uid); } catch (e) { console.warn("Negócios indisponíveis:", e); } // fica o que já estava
  renderizarMeuPerfil();
}

// Atalhos dos negócios no perfil (12/11/2026): quem tem negócio escolhe se aparecem para os visitantes; quem não tem
// não vê a fileira (nem o "Novo negócio"). Guardado em pref_publicas/{uid}.negociosNoPerfil (todos leem).
function atalhosNoPerfil(uid) { return prefPublicas(uid).then((d) => mostraNoPerfil(d, "negocios")); }
async function mudarAtalhos(mostrar) {
  if (!(await salvarPref({ negociosNoPerfil: mostrar }))) return;
  toast(mostrar ? "Seus negócios aparecem no seu perfil" : "Seus negócios saíram do seu perfil (continuam nas vitrines e na busca)");
  renderizarMeuPerfil();
}
function renderizarNegocios(box, lista, { proprio, dono }) {
  // Sem negócio: nada (o "Novo negócio" fica em Meus negócios e no menu).
  if (!lista.length) { box.hidden = true; return; }
  box.hidden = false;
  box.replaceChildren();
  // Pequenos, ao lado das redes: o nomezinho em cima e as fotos embaixo. O nome de cada um fica na lista (toque em "Negócios" ou em "+N").
  const linha = document.createElement("div");
  linha.className = "vinculos";
  const abrir = [], vale = lista.filter((n) => NEGOCIOS[n.tipo]), verTodos = () => abrirOpcoes(vale.length > 1 ? "Negócios" : "Negócio", vale.map((n, i) => ({ rotulo: n.nome || NEGOCIOS[n.tipo].rotulo, sub: NEGOCIOS[n.tipo].rotulo, icone: ICONE_NEG[n.tipo] || "maleta", fn: abrir[i] })));
  const titulo = el("button", "pf-negs-t", vale.length > 1 ? "Negócios" : "Negócio"); titulo.type = "button"; titulo.addEventListener("click", verTodos);
  vale.forEach((n) => {
    const t = NEGOCIOS[n.tipo];
    if (!t) return;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "vinculo";
    b.dataset.cat = n.tipo;
    const av = document.createElement("div");
    av.className = "avatar";
    pintarAvatar(av, n.foto, n.nome);
    if (!urlSegura(n.foto)) { av.style.position = "relative"; av.replaceChildren(capaDaArea(n.tipo, categoriaDaCapa(n))); }
    const nome = document.createElement("span");
    nome.className = "nome";
    nome.textContent = n.nome || t.rotulo;
    const papel = document.createElement("span");
    papel.className = "papel";
    papel.textContent = t.rotulo;
    b.append(av, nome, papel);
    b.title = `${n.nome || t.rotulo} · ${t.rotulo}`; b.setAttribute("aria-label", b.title);
    const abrirNeg = () => abrirPerfilNegocio(n, {
      fb, eu, dono, proprio, origem: "perfil",
      aoMensagem: (uid, cartao) => iniciarConversa(uid, cartao),
      aoPerfil: (uid) => abrirPerfilPublico(uid),
      aoEditar: proprio ? (neg) => { irPagina(`negocios.html?tipo=${encodeURIComponent(neg.tipo)}`); } : null
    });
    // Flash do negócio: anel na foto; tocar na foto abre o flash (o nome embaixo abre o perfil do negócio). No flash, o
    // botão "Ver produtos/cardápio/serviços" fecha o flash e abre aqui mesmo o perfil do negócio (vitrine e pedidos).
    anelNegocio(fb, eu, av, n, { aoPerfil: (uid) => abrirPerfilPublico(uid), aoMensagem: proprio ? null : () => iniciarConversa(n.donoId), aoVitrine: abrirNeg });
    b.addEventListener("click", abrirNeg); abrir.push(abrirNeg);
    linha.appendChild(b);
  });
  const mais = el("button", "pf-neg-n"); mais.type = "button"; mais.hidden = true; mais.addEventListener("click", verTodos); linha.appendChild(mais);
  box.classList.toggle("um", vale.length === 1);
  box.append(titulo, linha);
  caberNegocios(box);
}
// Quantos cabem ao lado das redes; o resto vira "+N". Confere de novo quando as redes chegam ou a tela muda de largura.
const ICONE_NEG = { servicos: "servicos", delivery: "delivery", lojinha: "lojinha", imoveis: "casa", saude: "saude", automotivo: "automotivo" };
function caberNegocios(box) {
  const fora = box?.parentElement; if (!fora) return;
  if (!fora._mede) { fora._mede = new ResizeObserver(() => caberNegocios(fora.querySelector(".pf-negs"))); fora._mede.observe(fora); fora._mede.observe(fora.querySelector(".pf-links")); }
  const larg = fora.clientWidth, itens = [...box.querySelectorAll(".vinculo")], mais = box.querySelector(".pf-neg-n"); if (!larg || !itens.length) return;
  const redes = fora.querySelector(".pf-links"), livre = larg - (redes.hidden ? 0 : redes.offsetWidth + 33), n = Math.max(1, Math.floor((livre + 9) / 43)); // 34 de cada foto + 9 entre elas
  const cabem = itens.length <= n ? itens.length : Math.max(1, n - 1);
  itens.forEach((x, i) => { x.hidden = i >= cabem; }); mais.hidden = cabem >= itens.length; mais.textContent = "+" + (itens.length - cabem); mais.setAttribute("aria-label", "Ver todos os negócios");
}


function opcoesVinculo(v, o) {
  const nome = o.nome || "Usuário";
  if (v.pendente && v.para === eu.uid) {
    abrirOpcoes(`${nome}: ${rotuloTipo(v.tipo)}`, [
      { rotulo: "Aceitar", icone: "check", fn: () => responderVinculo(v.id, true) },
      { rotulo: "Recusar", icone: "fechar", perigo: true, fn: () => responderVinculo(v.id, false) },
      { rotulo: "Ver perfil", icone: "olho", fn: () => abrirPerfilPublico(v.outro) }
    ]);
    return;
  }
  abrirOpcoes(`${nome}: ${rotuloTipo(v.tipo)}`, [
    { rotulo: "Ver perfil", icone: "olho", fn: () => abrirPerfilPublico(v.outro) },
    { rotulo: v.pendente ? "Cancelar pedido" : "Desfazer vínculo", sub: v.pendente ? "" : "Some dos dois perfis", icone: "lixo", perigo: true,
      fn: async () => {
        if (!v.pendente && !await confirmarHF({ titulo: `Desfazer o vínculo com ${nome}?`, texto: "Ele some dos dois perfis.", ok: "Desfazer", icone: "pessoa" })) return;
        try { await fb.deleteDoc(fb.doc(fb.db, "vinculos", v.id)); toast(v.pendente ? "Pedido cancelado" : "Vínculo desfeito"); }
        catch (e) { toast("Não foi possível: " + erroAmigavel(e)); }
      } }
  ]);
}

function conflitoExclusivo(tipo, ignorarId) {
  const grupo = EXCLUSIVOS[tipo];
  if (!grupo) return null;
  return meusVinculos.map((v) => lerVinculo(v, eu.uid)).find((v) => v.id !== ignorarId && !v.pendente && grupo.includes(v.tipo)) || null;
}

async function responderVinculo(id, aceitar) {
  try {
    const v = meusVinculos.find((x) => x.id === id);
    if (aceitar && v) {
      const conflito = conflitoExclusivo(lerVinculo(v, eu.uid).tipo, id);
      if (conflito) { toast(`Você já tem ${rotuloTipo(conflito.tipo).toLowerCase()} no seu social. Desfaça antes de aceitar.`); return; }
    }
    if (aceitar) { await fb.updateDoc(fb.doc(fb.db, "vinculos", id), { status: "aceito", aceitoEm: fb.serverTimestamp() }); import("./social-vis.js?v=2").then((m) => m.acertarVinculo(fb.db, id)).catch(() => {}); }
    else await fb.deleteDoc(fb.doc(fb.db, "vinculos", id));
    toast(aceitar ? "Vínculo aceito" : "Pedido recusado");
  } catch (e) { toast("Não foi possível responder: " + erroAmigavel(e)); }
}

// ---------- novo vínculo ----------
let vinTipo = "duo", vinAlvo = null;
function abrirNovoVinculo(alvo) {
  vinAlvo = alvo && alvo.uid ? alvo : null;
  vinTipo = "duo";
  const tipos = $("vinTipos");
  tipos.replaceChildren();
  Object.entries(TIPOS).forEach(([k, t]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "tipo" + (k === vinTipo ? " on" : "");
    b.dataset.cat = t.cat;
    const bola = document.createElement("i");
    if (k === "duo" || k === "namoro" || k === "casamento") b.append(icone("rosa", "i s"), document.createTextNode(k === "duo" ? "Duo (Akai Ito)" : t.rotulo));
    else b.append(bola, document.createTextNode(t.rotulo));
    b.addEventListener("click", () => {
      vinTipo = k;
      tipos.querySelectorAll(".tipo").forEach((x) => x.classList.toggle("on", x === b));
    });
    tipos.appendChild(b);
  });
  pintarAlvoVinculo();
  abrirFolha("folhaVinculo");
}
function pintarAlvoVinculo() {
  const box = $("vinPessoa");
  box.replaceChildren();
  if (vinAlvo) {
    const e = document.createElement("div");
    e.className = "escolhido";
    const av = document.createElement("div");
    av.className = "avatar";
    pintarAvatar(av, vinAlvo.fotoPerfil, vinAlvo.nome);
    const n = document.createElement("strong");
    n.textContent = vinAlvo.nome || "Usuário";
    const trocar = document.createElement("button");
    trocar.type = "button"; trocar.className = "btn sec mini"; trocar.textContent = "Trocar";
    trocar.addEventListener("click", () => { vinAlvo = null; pintarAlvoVinculo(); });
    e.append(av, n, trocar);
    box.appendChild(e);
    return;
  }
  const busca = document.createElement("div");
  busca.className = "busca";
  busca.style.margin = "0 0 8px";
  busca.appendChild(icone("lupa", "i s"));
  const inp = document.createElement("input");
  inp.type = "search"; inp.placeholder = "Buscar pelo nome ou @usuário"; inp.setAttribute("aria-label", "Buscar pessoa");
  busca.appendChild(inp);
  const res = document.createElement("div");
  box.append(busca, res);
  let tempoBusca = null;
  const desenhar = async () => {
    const termo = inp.value.trim();
    const achados = await buscarPessoas(fb, termo, { limite: 15 });
    if (inp.value.trim() !== termo) return;
    res.replaceChildren();
    achados.filter((p) => p.uid !== eu.uid && !escondido(p.uid))
      .sort((a, b) => Number(meusSeguindo.has(b.uid)) - Number(meusSeguindo.has(a.uid)))
      .slice(0, 8)
      .forEach((p) => res.appendChild(linhaPessoa({ uid: p.uid, nome: p.nome, foto: p.fotoPerfil, sub: p.nickname ? "@" + p.nickname : "", semSeguir: true, aoClicar: () => { vinAlvo = p; pintarAlvoVinculo(); } })));
  };
  inp.addEventListener("input", () => { clearTimeout(tempoBusca); tempoBusca = setTimeout(desenhar, 300); });
  desenhar();
}
$("vinEnviar").addEventListener("click", async () => {
  if (!vinAlvo) { toast("Escolha a pessoa."); return; }
  const ids = [eu.uid, vinAlvo.uid].sort();
  const id = `${ids[0]}_${ids[1]}`;
  if (meusVinculos.some((v) => v.id === id)) { toast("Vocês já têm um vínculo ou pedido. Desfaça o atual para mudar."); return; }
  const conflito = conflitoExclusivo(vinTipo);
  if (conflito) { toast(`Você já tem ${rotuloTipo(conflito.tipo).toLowerCase()} no seu social.`); return; }
  const btn = $("vinEnviar");
  btn.disabled = true;
  try {
    await fb.setDoc(fb.doc(fb.db, "vinculos", id), {
      participantes: ids, de: eu.uid, para: vinAlvo.uid, tipoDe: vinTipo, tipoPara: INVERSO[vinTipo],
      status: "pendente", criadoEm: fb.serverTimestamp()
    });
    fecharFolha("folhaVinculo");
    toast(`Pedido enviado para ${vinAlvo.nome || "a pessoa"}`);
  } catch (e) { toast("Não foi possível enviar: " + erroAmigavel(e)); }
  finally { btn.disabled = false; }
});

function ouvirVinculos() {
  const q = fb.query(fb.collection(fb.db, "vinculos"), fb.where("participantes", "array-contains", eu.uid), fb.limit(60));
  fb.onSnapshot(q, (snap) => {
    meusVinculos = snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) }));
    renderizarMeuPerfil();
  }, (e) => console.warn("Social indisponível:", e));
}

// Com cartão: a conversa fica marcada com o assunto (serviços, delivery...) e o cartão vai junto na mensagem.
function iniciarConversa(uid, cartao) {
  return prepararConversa(fb, eu, uid, cartao || null);
}

// ======================================================
// Inicialização
// ======================================================
function mostrarErro(texto) {
  $("estadoCarregando").hidden = true;
  $("estadoErro").hidden = false;
  $("estadoErro").textContent = texto;
}

// Perfil de outra pessoa pelo link. Veio de outra página do site (conversa, flash, notificação): fechar volta direto
// para lá, com um "voltar" só. Nesse caso o endereço guarda o ?perfil= para reabrir a mesma pessoa ao voltar para esta página.
const mostrarMeuPerfil = () => sairDoOutro();
async function abrirPerfilDoLink(uid) {
  let doSite = false;
  try { const r = new URL(document.referrer); doSite = r.origin === location.origin && !/usuarios\.html$/.test(r.pathname) && history.length > 1; } catch {}
  const fp = $("folhaPerfil");
  if (doSite) fp.dataset.semVoltar = "1";
  else history.replaceState(history.state, "", "usuarios.html"); // antes do passo da folha: fechar cai no seu perfil
  fp.addEventListener("fechada", function fim() {
    if (fp._voltou) return; fp.removeEventListener("fechada", fim);
    try { casca()?.perfilFechou?.(); } catch {}
    delete fp.dataset.semVoltar;
    if (doSite && !fp._ficaAqui) { history.back(); return; }
    history.replaceState(history.state, "", "usuarios.html");
    mostrarMeuPerfil();
  });
  try { await Promise.race([abrirPerfilPublico(uid), new Promise((ok) => { fp._aberta = ok; })]); }
  catch (e) { console.warn("Perfil do link:", e); if (!fp.classList.contains("aberta")) { mostrarMeuPerfil(); toast("Não foi possível abrir este perfil agora."); } }
}

// O perfil em pedaços, na ordem da página: cabeçalho, abas, "Compartilhe…", e a grade quadradinho por quadradinho.
let meusPostsP = null;
function blocosDaTela() {
  const l = [], por = (x) => { if (x && !x.hidden && x.getClientRects().length) l.push(x); };
  if (noOutro()) { por(document.querySelector("#ppCabecalho > .pf2")); por($("abasOutro")); for (const x of $("ppGrade").children) por(x); return l; }
  por(document.querySelector("#meuPerfil > .pf2")); por($("abasMeuPerfil")); por($("btnCompor"));
  for (const g of [$("gradePosts"), $("gradeSalvos")]) { if (g.hidden) continue; for (const x of g.children) { if (x.classList.contains("sv-grade")) for (const y of x.children) por(y); else por(x); } }
  por($("notaSalvos"));
  return l;
}
async function iniciar() {
  try { await iniciarRede({ sincronizar: true }); }
  catch (e) { mostrarErro(textoOffline(e, e.message || "Não foi possível carregar seu perfil agora.")); if (ehErroOffline(e)) addEventListener("online", () => location.reload(), { once: true }); return; }
  ganchos.abrirPerfil = outroPerfil; window.__hfPerfilCima.pronta = true;
  ganchos.aposSeguir = () => { ppSeguiu?.(); atualizarContagens(); };
  ganchos.aoPublicar = () => carregarMeusPosts();
  // No app do Android o seu perfil e o de outra pessoa são desenhados pelo app, a partir desta página (tela-nativa.js): duas telas dele, uma de cada vez.
  let prontoP = false;
  if (!location.search || /^\?perfil=/.test(location.search)) telaApp = ligarTelaNativa({
    nome: () => (noOutro() ? "outro" : "perfil"), topo: () => (noOutro() ? document.querySelector("#folhaPerfil .pp-topo") : document.querySelector("header.topo")), blocos: blocosDaTela,
    pronta: () => (noOutro() ? $("folhaPerfil").classList.contains("aberta") : prontoP && !$("conteudo").hidden),
    atualizar: () => (noOutro() && ppUid ? abrirPerfilPublico(ppUid, { puxou: true }) : window.__hfAtualizarPerfil?.()),
    menuDaPagina: (titulo, ops, nota) => abrirOpcoes(titulo, ops, nota),
  });
  montarBarraRede("perfil");
  pintarBarraRede();
  carregarMeusSeguindo();
  // Link para o perfil de outra pessoa: ele abre primeiro e o seu só carrega por trás (antes passava pelo seu).
  const perfilPedido = new URLSearchParams(location.search).get("perfil");
  if (perfilPedido && perfilPedido !== eu.uid) { await abrirPerfilDoLink(perfilPedido); await new Promise((ok) => setTimeout(ok, 1000)); } // o seu espera a internet do outro
  else if (perfilPedido) { history.replaceState(history.state, "", "usuarios.html"); mostrarMeuPerfil(); }
  $("estadoCarregando").hidden = true;
  $("conteudo").hidden = false;
  renderizarMeuPerfil();
  ouvirVinculos();
  ouvirAvisos();
  carregarMeusNegocios();
  atualizarContagens();
  meusPostsP = carregarMeusPosts();
  // Puxar para atualizar (como no Instagram): números, negócios (com o anel do flash) e publicações de novo do servidor.
  const atualizar = () => { esquecerFlashesNegocio(); repubCache.clear(); esquecerLinks(eu.uid); return Promise.all([carregarMeusNegocios(), atualizarContagens(), carregarMeusPosts()]); };
  const puxar = () => (noOutro() && ppUid ? abrirPerfilPublico(ppUid, { puxou: true }) : atualizar());
  const deCima = () => (noOutro() ? document.querySelector("#folhaPerfil .pp-topo") : document.querySelector("header.topo"));
  ligarPuxar({ aoAtualizar: puxar, conteudo: () => (noOutro() ? document.querySelector("#folhaPerfil .folha-corpo") : null), topo: () => deCima()?.getBoundingClientRect().bottom || 0 });
  // Voltou das Configurações ou do Meu diário (abertos por cima, rede-app.js): nome, foto, selo e o que aparece no perfil podem ter mudado.
  window.__hfAtualizarPerfil = atualizar;
  if (telaApp) Promise.race([meusPostsP, new Promise((ok) => setTimeout(ok, 6000))]).catch(() => {}).then(() => { prontoP = true; window.__hfTelaPronta = true; telaApp.mudou(0); });
  window.__hfRelerPerfil = async () => { try { const s = await fb.getDoc(refUsuario); if (s.exists() && !s.metadata.fromCache) Object.assign(dados, s.data()); } catch {} esquecerLinks(eu.uid); renderizarMeuPerfil(); };
  const params = new URLSearchParams(location.search);
  // Links antigos de negócio agora vão para a página Meus negócios.
  if (params.get("acao") === "negocio") { location.replace("negocios.html" + (params.get("tipo") ? `?tipo=${encodeURIComponent(params.get("tipo"))}` : "")); return; }
  if (params.get("acao") === "social") { history.replaceState(history.state, "", "usuarios.html"); abrirNovoVinculo(null); }
  // Vindo do Salão (social.html): criar um destaque do Flash ou abrir o arquivo.
  if (params.get("acao") === "destaque") { history.replaceState(history.state, "", "usuarios.html"); novoDestaque(); }
  if (params.get("acao") === "editarDestaque" && /^[A-Za-z0-9_-]{1,64}$/.test(params.get("id") || "")) { const id = params.get("id"); history.replaceState(history.state, "", "usuarios.html"); editarDestaquePorId(id); }
  if (params.get("acao") === "arquivo") { history.replaceState(history.state, "", "usuarios.html"); abrirArquivo(); }
  if (params.get("acao") === "editar") { history.replaceState(history.state, "", "usuarios.html"); abrirEditar(); if (params.get("volta") === "1") voltarDepoisDeEditar(); }
  const avaliarPedido = params.get("avaliar");
  if (avaliarPedido) { history.replaceState(history.state, "", "usuarios.html"); avaliarPorLink(avaliarPedido); }
  // Link antigo de publicação (usuarios.html?post=ID): abre a própria publicação no Diário, como no Instagram
  // (antes abria o seu perfil com uma folha por cima, e o "voltar" ficava no perfil).
  const postPedido = params.get("post");
  if (postPedido && /^[A-Za-z0-9_-]{1,64}$/.test(postPedido)) { location.replace(`feed.html?post=${encodeURIComponent(postPedido)}`); return; }
}

iniciar().catch((e) => { console.error(e); mostrarErro("Não foi possível carregar a página. Tente novamente."); });

// #hashtags no rodapé da publicação: pequenas e discretas, cada uma abre a página da hashtag.
function rodapeTags(tags) { return rodapeHashtags(tags); }
