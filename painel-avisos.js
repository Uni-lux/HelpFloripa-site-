// =====================================================
// Painel de notificações (gaveta lateral)
// O sino do topo abre este painel na própria página. No celular, dentro da rede (rede.html), o sino abre a página de Notificações
// por cima da aba (no app, desenhada por ele): lá este painel não aparece.
// Carrega os avisos e desenha com a lista comum (avisos-lista.js). Ao abrir, os avisos contam como vistos.
// Funciona em qualquer página com o sino no topo (a[href="notificacoes.html"] dentro de .topo), menos na própria página de notificações.
// =====================================================
import { buscarReclamacoes, linkReclamacao } from "./avisos-reclamacoes.js?v=18";
import { buscarItensEquipe, linkEquipe } from "./avisos-equipe.js?v=3";
import { enquetesEncerradas } from "./enquetes.js?v=7";
import { avisoPlano } from "./planos-base.js?v=18";
import { docsComValidade, docsPorIds, esquecer } from "./leituras.js?v=10";
import { lerReacoesFlash } from "./flash-avisos.js?v=4";
import { fontesDoSino, lerFonte } from "./sino-fontes.js?v=2";
import { criarLista, svg, toastNt, menuNt, esqueletoNt } from "./avisos-lista.js?v=31";
import { textoAviso, detalheEnquete, guardarCopia, lerCopia, criarMiniaturas } from "./avisos-copia.js?v=2";
import { casca } from "./quadro-rede.js?v=7";
import { ligarPuxar } from "./puxar-atualizar.js?v=32";
import { haNovidade } from "./novidades.js?v=1";

const ms = (ts) => ts?.toMillis?.() ?? (typeof ts === "number" ? ts : 0);
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };

const TIPOS_DUO = ["duo", "namoro", "casamento"];

// ---------- dados ----------
let fs = null, db = null, eu = null;
async function prontoFirebase() {
  for (let i = 0; i < 100 && (!window.firebaseAuth || !window.firebaseDb); i++) await new Promise((r) => setTimeout(r, 50));
  if (!window.firebaseAuth || !window.firebaseDb) return false;
  if (!fs) {
    const [auth, firestore] = await Promise.all([
      import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js"),
      import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js")
    ]);
    fs = firestore; db = window.firebaseDb;
    eu = await new Promise((ok) => { const parar = auth.onAuthStateChanged(window.firebaseAuth, (u) => { parar(); ok(u); }); });
  }
  return !!eu;
}
// Rápido (como a parte social): tudo sai junto (antes eram ~10 esperas em fila: conta → fontes → enquetes → plano →
// flash → miniaturas → quem eu sigo → perfis). Miniaturas e nomes/fotos de agora chegam depois, pela lista
// (ganchos.miniatura e ganchos.perfis), sem segurar a primeira pintura.
async function carregar() {
  const uid = eu.uid;
  const ler = (col, ...f) => fs.getDocs(fs.query(fs.collection(db, col), ...f, fs.limit(60))).then((s) => s.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) }))).catch(() => []);
  const usuarioP = fs.getDoc(fs.doc(db, "usuarios", uid)).then((s) => (s.exists() ? s.data() : {})).catch(() => ({}));
  // Só as 30 mais novas de cada fonte (sino-fontes.js). Mensagens, respostas da caixa, reações em comentários e no
  // Flash e avaliação boa do negócio saíram do sino (ficam na página de origem).
  const F = fontesDoSino(fs, uid);
  const fonte = (k) => lerFonte(fs, db, F[k]).then((s) => s.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) }))).catch(() => []);
  // Quem eu já sigo (para o "Seguir de volta"): a mesma cópia de 15 min das páginas da rede. Não segura a lista.
  docsComValidade({ ...fs, db }, "seguindo-" + uid, fs.query(fs.collection(db, "relacoes"), fs.where("tipo", "==", "seguir"), fs.where("seguidorId", "==", uid), fs.limit(500)), 15 * 60000)
    .then((snap) => { sigo = new Set(snap.docs.map((d) => d.data().alvoId)); if (lista && estado) lista.redesenhar(); })
    .catch(() => { sigo = null; });
  const bloq = (campo, k) => docsComValidade({ ...fs, db }, k + uid, fs.query(fs.collection(db, "bloqueios"), fs.where(campo, "==", uid)), 10 * 60000).then((s) => s.docs.map((d) => d.data())).catch(() => []); // a mesma cópia das páginas da rede
  const [dados, seg, curt, com, resp, vin, recl, equipe, marc, repub, enq, plano, flash, bMeus, bDeles] = await Promise.all([
    usuarioP,
    fonte("seguidores"), fonte("curtidas"), fonte("comentarios"), fonte("respostas"),
    ler("vinculos", fs.where("participantes", "array-contains", uid)),
    buscarReclamacoes(fs, db, uid).then((l) => l.filter((x) => !(x.tipo === "avaliacao" && !x.cliente))).catch(() => []),
    usuarioP.then((d) => buscarItensEquipe(fs, db, uid, d.suporteLido || {})).catch(() => []),
    fonte("marcacoes"), fonte("republicacoes"),
    usuarioP.then((d) => enquetesEncerradas(fs, db, uid, d)).catch(() => []),
    avisoPlano({ ...fs, db }, uid).catch(() => null),
    lerReacoesFlash(fs, db, uid).catch(() => []),
    bloq("bloqueadorId", "bloq-meus-"), bloq("bloqueadoId", "bloq-deles-")
  ]);
  // Restritos e bloqueados (dos dois lados) não aparecem.
  const restritos = new Set([...(dados.restritos || []), ...bMeus.map((b) => b.bloqueadoId), ...bDeles.map((b) => b.bloqueadorId)]);
  const itens = [];
  // Enquetes que terminaram (minhas e em que votei)
  enq.forEach((x) => itens.push({ ...x, ...(x.souAutor ? { nome: "Sua enquete", foto: dados.fotoPerfil || "" } : {}), detalhe: detalheEnquete(x) }));
  seg.forEach((r) => itens.push({ tipo: "seguidor", id: "s_" + r.id, uid: r.seguidorId, quando: ms(r.criadoEm) }));
  curt.filter((c) => c.uid !== uid && Number(c.nota) > 0).forEach((c) => itens.push({ tipo: "curtida", id: "c_" + c.id, uid: c.uid, nota: Number(c.nota), postId: c.postId, quando: Math.max(ms(c.criadoEm), ms(c.atualizadoEm)) }));
  com.filter((c) => c.autorId !== uid).forEach((c) => itens.push({ tipo: "comentario", id: "m_" + c.id, uid: c.autorId, nome: c.nome, foto: c.foto, detalhe: c.texto, postId: c.postId, quando: ms(c.criadoEm) }));
  marc.filter((p) => p.autorId !== uid && (p.agendadoPara?.toMillis?.() ?? 0) <= Date.now()).forEach((p) => itens.push({ tipo: "marcacao", id: "k_" + p.id, uid: p.autorId, postId: p.id, quando: ms(p.criadoEm) }));
  repub.filter((r) => r.uid !== uid).forEach((r) => itens.push({ tipo: "republicacao", id: "p_" + r.id, uid: r.uid, nome: r.nome, postId: r.postId, quando: ms(r.criadoEm) }));
  resp.filter((c) => c.autorId !== uid && c.postAutorId !== uid).forEach((c) => itens.push({ tipo: "resposta", id: "r_" + c.id, uid: c.autorId, nome: c.nome, foto: c.foto, detalhe: c.texto, postId: c.postId, quando: ms(c.criadoEm) }));
  vin.forEach((v) => {
    const outro = (v.participantes || []).find((x) => x !== uid);
    const pendente = v.status !== "aceito";
    if (pendente && v.para === uid) itens.push({ tipo: "social", id: v.id, vinculoId: v.id, uid: outro, pendente: true, tipoParaMim: v.tipoPara, quando: ms(v.criadoEm) });
    else if (!pendente && v.de === uid) itens.push({ tipo: "social", id: v.id, vinculoId: v.id, uid: outro, pendente: false, tipoParaMim: v.tipoDe, quando: ms(v.aceitoEm) });
  });
  recl.forEach((x) => itens.push({ ...x }));
  equipe.forEach((x) => itens.push({ ...x }));
  if (plano) itens.push(plano);
  flash.forEach((x) => itens.push({ ...x }));
  // Nome e foto: os da cópia de 30 min do aparelho (docsPorIds) entram já; o resto a lista busca em lote e redesenha.
  const perfis = lerPerfisGuardados(itens.filter((i) => i.uid && !i.nome).map((i) => i.uid));
  itens.forEach((i) => { const p = perfis.get(i.uid); if (p) { i.nome = i.nome || p.nome; i.foto = i.foto || p.fotoPerfil; } i.nome = i.nome || "Usuário"; });
  itens.forEach((i) => { if (i.postId && minis.has(i.postId)) i.mini = minis.get(i.postId); i.texto = textoAviso(i); });
  return { visto: ms(dados.notificacoesVistasEm), prefs: dados.prefNotif || {}, itens: itens.filter((i) => i.quando && !restritos.has(i.uid)).sort((a, b) => b.quando - a.quando) };
}
// Perfis que já estão na memória desta página (preenchidos pelo gancho da lista).
const perfisMem = new Map();
function lerPerfisGuardados(ids) { const r = new Map(); ids.forEach((u) => { if (perfisMem.has(u)) r.set(u, perfisMem.get(u)); }); return r; }
function perfisEmLote(ids) {
  return docsPorIds({ ...fs, db }, "perfis_publicos", ids, 30 * 60000).then((m) => { m.forEach((v, k) => perfisMem.set(k, v || {})); return m; });
}
const minis = new Map(); let pedirMini = null, tGuardar = 0;
function miniatura(i) {
  pedirMini ||= criarMiniaturas(fs, db);
  return pedirMini(i.postId).then((m) => { minis.set(i.postId, m); clearTimeout(tGuardar); tGuardar = setTimeout(guardar, 800); return m; });
}
// Ao abrir o sino, a última lista aparece NA HORA e a do servidor chega por trás (redesenha sozinha).
const guardar = () => { if (estado && eu) guardarCopia(eu.uid, estado); };
const daCopia = () => { const c = lerCopia(eu.uid); c?.itens.forEach((i) => { if (i.postId && i.mini && !minis.has(i.postId)) minis.set(i.postId, i.mini); }); return c; };

// ---------- visual da gaveta (a lista em si vem do avisos-lista.js) ----------
const CSS = `
.pa-fundo { position: fixed; inset: 0; z-index: 9500; background: rgba(0, 0, 0, .5); opacity: 0; transition: opacity .25s; }
.pa-fundo.on { opacity: 1; pointer-events: auto; }
.pa-fundo:not(.on) { pointer-events: none; }
.pa { --nt-f: var(--panel, #fff); position: fixed; top: 0; right: 0; bottom: 0; z-index: 9501; width: min(420px, 100vw); display: flex; flex-direction: column;
  background: var(--nt-f); color: var(--text, #eaf0f3); border-left: 1px solid var(--line, #213038);
  transform: translateX(100%); transition: transform .3s cubic-bezier(.2, .8, .2, 1); outline: none; font-family: inherit; }
:root[data-theme="dark"] .pa { --nt-f: #000; }
.pa.on { transform: none; }
.pa-cab { flex: none; display: grid; grid-template-columns: 44px 1fr 44px; align-items: center; min-height: 56px; padding: env(safe-area-inset-top) 6px 0; }
.pa-cab h2 { margin: 0; text-align: center; font-size: 17px; font-weight: 800; letter-spacing: -.2px; }
.pa-cab p { margin: 0; text-align: center; font-size: 12px; color: var(--muted, #8c9ca7); }
.pa-cab p:empty { display: none; }
.pa-btn { width: 44px; height: 44px; border: 0; display: grid; place-items: center; cursor: pointer; color: inherit; background: transparent; }
.pa-btn:focus-visible { outline: 2px solid var(--accent, #00adee); outline-offset: -4px; border-radius: 12px; }
.pa-btn svg { width: 22px; height: 22px; }
.pa-corpo { flex: 1; overflow-y: auto; overscroll-behavior: contain; padding-bottom: calc(16px + env(safe-area-inset-bottom)); }
.pa-corpo .nt2-abas { position: sticky; top: 0; z-index: 2; background: var(--nt-f); }
.pa-erro { padding: 72px 24px; text-align: center; color: var(--muted, #8c9ca7); }
html.pa-aberto { overflow: hidden; }
@media (prefers-reduced-motion: reduce) { .pa, .pa-fundo { transition: none !important; } }
`;
let cssPronto = false;
function css() { if (cssPronto) return; cssPronto = true; const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s); }

let painel = null, fundo = null, estado = null, quemAbriu = null, carregadoEm = 0, sigo = null, lista = null;

function destino(i) {
  if (i.oficial) return linkEquipe(i);
  if (i.tipo.startsWith("reclamacao") || i.tipo === "avaliacao") return linkReclamacao(i, eu.uid);
  if (i.tipo === "plano") return "negocios.html?planos=1";
  if (i.tipo === "flash") return `feed.html?flash=${encodeURIComponent(i.flashId)}`;
  if (i.tipo === "seguidor" || i.tipo === "social") return `usuarios.html?perfil=${encodeURIComponent(i.uid)}`;
  // Curtidas, comentários, respostas e marcações: abre a própria publicação.
  if (i.postId && ["curtida", "comentario", "resposta", "marcacao", "republicacao"].includes(i.tipo)) return `feed.html?post=${encodeURIComponent(i.postId)}`;
  if (i.tipo === "enquete") return `notificacoes.html?enquete=${encodeURIComponent(i.alvo)}`;
  return "notificacoes.html";
}
async function responderVinculo(i, aceitar) {
  try {
    if (aceitar && TIPOS_DUO.includes(i.tipoParaMim)) {
      const s = await fs.getDocs(fs.query(fs.collection(db, "vinculos"), fs.where("participantes", "array-contains", eu.uid), fs.limit(60)));
      const ja = s.docs.map((d) => ({ id: d.id, ...d.data() })).find((x) => x.id !== i.vinculoId && x.status === "aceito" && TIPOS_DUO.includes(x.de === eu.uid ? x.tipoDe : x.tipoPara));
      if (ja) { toastNt("Você já tem um duo no seu social. Desfaça antes de aceitar."); lista.redesenhar(); return; }
    }
    if (aceitar) { await fs.updateDoc(fs.doc(db, "vinculos", i.vinculoId), { status: "aceito", aceitoEm: fs.serverTimestamp() }); import("./social-vis.js?v=2").then((m) => m.acertarVinculo(db, i.vinculoId)).catch(() => {}); }
    else await fs.deleteDoc(fs.doc(db, "vinculos", i.vinculoId));
    estado.itens = estado.itens.filter((x) => x !== i);
    if (aceitar) { const n = { ...i, pendente: false, aceitoPorMim: true, quando: Date.now() }; n.texto = textoAviso(n); estado.itens.unshift(n); }
    toastNt(aceitar ? "Vínculo aceito" : "Pedido recusado");
    lista.pintar(estado.itens);
    pintarCab();
  } catch { toastNt("Não foi possível responder agora."); lista.redesenhar(); }
}
// "Seguir" / "Seguindo" (mesmo documento que as páginas da rede: relacoes/{eu}_{alvo}).
function botaoSeguir(alvo) {
  if (!sigo) return null;
  const b = el("button", "nt2-bt"); b.type = "button";
  const pintarB = () => { const on = sigo.has(alvo); b.classList.toggle("pri", !on); b.textContent = on ? "Seguindo" : "Seguir"; };
  pintarB();
  b.addEventListener("click", async (e) => {
    e.stopPropagation(); b.disabled = true;
    const ref = fs.doc(db, "relacoes", `${eu.uid}_${alvo}`);
    try {
      if (sigo.has(alvo)) { await fs.deleteDoc(ref); sigo.delete(alvo); }
      else { await fs.setDoc(ref, { tipo: "seguir", seguidorId: eu.uid, alvoId: alvo, criadoEm: fs.serverTimestamp() }); sigo.add(alvo); }
      esquecer("seguindo-" + eu.uid);
    } catch { toastNt("Não foi possível seguir agora."); }
    finally { b.disabled = false; pintarB(); }
  });
  return b;
}
// Preferências por categoria: usuarios/{uid}.prefNotif (o próprio dono grava).
async function salvarPrefs(prefs) {
  await fs.setDoc(fs.doc(db, "usuarios", eu.uid), { prefNotif: prefs }, { merge: true });
  if (estado) estado.prefs = prefs;
  try { localStorage.removeItem("hf-sino-" + eu.uid); } catch {}
  window.dispatchEvent(new CustomEvent("hf:prefs-notif", { detail: prefs }));
  pintarCab();
}
const pintarCab = (t = "") => { painel.querySelector(".pa-cab p").textContent = t; };
function marcarVistos() {
  if (!eu) return;
  fs.setDoc(fs.doc(db, "usuarios", eu.uid), { notificacoesVistasEm: fs.serverTimestamp() }, { merge: true }).catch(() => {});
  try { localStorage.setItem("hf-sino-" + eu.uid, JSON.stringify({ n: 0, visto: Date.now(), em: Date.now() })); } catch {}
  // O sino do topo e as páginas da rede social atualizam o contador
  window.dispatchEvent(new CustomEvent("hf:avisos-vistos"));
}
function montar() {
  css();
  fundo = el("div", "pa-fundo");
  fundo.addEventListener("click", fechar);
  painel = el("aside", "pa");
  painel.setAttribute("role", "dialog"); painel.setAttribute("aria-modal", "true"); painel.setAttribute("aria-labelledby", "paTitulo");
  painel.tabIndex = -1;
  const cab = el("div", "pa-cab");
  const bot = (ic, rot, fn) => { const b = el("button", "pa-btn"); b.type = "button"; b.setAttribute("aria-label", rot); b.appendChild(svg(ic)); b.addEventListener("click", fn); return b; };
  const tit = el("div"), h = el("h2", null, "Notificações"); h.id = "paTitulo"; tit.append(h, el("p", null, "Carregando..."));
  cab.append(bot("voltar", "Fechar notificações", fechar), tit, bot("mais", "Mais opções", () => lista && menuNt("Notificações", [
    lista.contarNaoLidas() && { rotulo: "Marcar tudo como lido", ic: "checks", fn: lista.lerTudo },
    { rotulo: "O que aparece aqui", ic: "config", fn: lista.preferencias }])));
  const corpo = el("div", "pa-corpo");
  painel.append(cab, corpo);
  // Esc fecha (o menu ⋯ e as preferências tratam o Esc antes)
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && painel.classList.contains("on") && !document.querySelector(".nt2-fundo")) { e.preventDefault(); fechar(); } });
  painel.addEventListener("keydown", (e) => {
    if (e.key === "Tab") { // mantém o foco dentro do painel
      const f = [...painel.querySelectorAll("button, a, [tabindex='0']")].filter((x) => !x.disabled && x.offsetParent);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });
  document.body.append(fundo, painel);
  // Puxar para atualizar dentro do painel (como o Instagram): primeiro pergunta às 6 fontes se chegou algo depois que a
  // lista foi lida (1 leitura cada, sem documento quando não há nada); sem novidade, a lista fica. Lida há mais de 5 min
  // (pedidos do social, reclamações e suporte não entram na conferência), lê tudo de novo.
  ligarPuxar({
    area: corpo, rolagem: corpo, conteudo: corpo, indicadorEm: painel,
    topo: () => cab.offsetHeight + (getComputedStyle(painel).transform === "none" ? painel.getBoundingClientRect().top : 0),
    ativo: () => painel.classList.contains("on") && !document.querySelector(".nt2-fundo"),
    aoAtualizar: async () => {
      if (!(await prontoFirebase())) return;
      if (estado && carregadoEm && Date.now() - carregadoEm < 5 * 60000 && !(await temNovidade())) { pintarCab(); return; }
      try { await buscar(); desenhar(); } catch (e) { console.warn("[Avisos]", e); }
    },
  });
}
async function temNovidade() {
  const F = fontesDoSino(fs, eu.uid);
  const desde = { seconds: Math.floor((carregadoEm - 60000) / 1000), nanoseconds: 0 };
  const r = await Promise.all(Object.values(F).map(([col, filtros]) => haNovidade(fs, db, col, filtros, "criadoEm", desde)));
  return r.some(Boolean);
}
function desenhar(atualizando) {
  if (!lista) {
    const corpo = painel.querySelector(".pa-corpo");
    corpo.replaceChildren();
    lista = criarLista({ raiz: corpo, uid: eu.uid, ganchos: { perfis: perfisEmLote, miniatura, abrir: (i) => { location.href = destino(i); }, botaoSeguir, responderVinculo, salvarPrefs, marcarTodasVistas: () => { estado.visto = Date.now(); marcarVistos(); },
      irAvisosCelular: () => { location.href = "configuracoes.html#notificacoes"; }, aoTrocar: () => { corpo.scrollTop = 0; } } });
  }
  lista.pintar(estado.itens, { vistoAntes: estado.visto, prefs: estado.prefs });
  pintarCab(atualizando ? "atualizando…" : "");
}
// Busca do servidor (uma de cada vez). Começa já no toque do sino (pointerdown), antes do clique.
let buscando = null;
function buscar() {
  if (!buscando) buscando = carregar().then((e) => { estado = e; carregadoEm = Date.now(); guardar(); return e; }).finally(() => { buscando = null; });
  return buscando;
}
async function abrir(origem) {
  quemAbriu = origem;
  if (!painel) montar();
  document.documentElement.classList.add("pa-aberto");
  requestAnimationFrame(() => { fundo.classList.add("on"); painel.classList.add("on"); painel.focus({ preventScroll: true }); });
  origem?.setAttribute("aria-expanded", "true");
  if (!(await prontoFirebase())) { location.href = "login.html"; return; }
  // Reabriu logo depois: mostra o que já foi carregado, sem ler tudo de novo.
  if (estado && Date.now() - carregadoEm < 60000) { desenhar(); return; }
  // Cópia do aparelho na hora (a última lista vista); sem cópia, o esqueleto.
  if (!estado) estado = daCopia();
  if (estado) desenhar(true); else { esqueletoNt(painel.querySelector(".pa-corpo")); pintarCab(); }
  try {
    await buscar();
    if (painel.classList.contains("on")) desenhar();
    // Abriu: os avisos contam como vistos no servidor (continuam destacados até fechar).
    setTimeout(() => { if (painel?.classList.contains("on")) marcarVistos(); }, 1200);
  } catch (e) {
    console.warn("[Avisos]", e);
    if (estado) { pintarCab(); return; } // fica a cópia
    lista = null;
    painel.querySelector(".pa-corpo").replaceChildren(el("div", "pa-erro", "Não foi possível carregar as notificações agora."));
  }
}
function fechar() {
  if (!painel?.classList.contains("on")) return;
  painel.classList.remove("on"); fundo.classList.remove("on");
  document.documentElement.classList.remove("pa-aberto");
  // Da próxima vez, o que foi visto agora já não é "novo".
  if (estado) estado.visto = Date.now();
  quemAbriu?.setAttribute("aria-expanded", "false");
  quemAbriu?.focus({ preventScroll: true });
}

// ---------- liga o sino do topo ----------
const naPagina = () => !!casca() && matchMedia("(max-width: 820px)").matches; // na rede, no celular: a página, por cima da aba (o link segue)
function ligar() {
  if (/(^|\/)notificacoes\.html$/.test(location.pathname)) return; // a própria página já é a lista completa
  document.querySelectorAll('.topo a[href="notificacoes.html"]').forEach((a) => {
    if (a.dataset.painel) return;
    a.dataset.painel = "1";
    a.setAttribute("aria-haspopup", "dialog");
    a.setAttribute("aria-expanded", "false");
    // Começa a buscar no toque (ganha o tempo entre encostar o dedo e soltar).
    a.addEventListener("pointerdown", () => { if (naPagina()) return; prontoFirebase().then((ok) => { if (ok && !(estado && Date.now() - carregadoEm < 60000)) buscar().catch(() => {}); }); }, { passive: true });
    a.addEventListener("click", (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1) return; // nova aba continua indo para a página
      if (naPagina()) return;
      e.preventDefault();
      abrir(a);
    });
  });
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ligar); else ligar();
