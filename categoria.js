// =====================================================
// Páginas de classe (serviços, delivery, shopping, imóveis)
// - Topo: foto do perfil e sino com o total de notificações novas
//   (seguidores, estrelas, comentários, social, reclamações e mensagens).
// - Categorias: marca a escolhida (a vitrine.js filtra a lista).
// - Busca: o botão da lupa leva até o campo.
// =====================================================
import { fontesDoSino, lerFonte } from "./sino-fontes.js?v=2";
import { fotoSegura } from "./seguranca.js?v=8";
import { contarNovas, marcarEntregue } from "./mensagens-novas.js?v=4";
import { sincronizarMensagens } from "./sincronia-msgs.js?v=6"; // mensagens baixadas em segundo plano (WhatsApp)
import { definirPerfilMenu, definirBadgeMensagens } from "./menu.js?v=70";
import { buscarReclamacoes } from "./avisos-reclamacoes.js?v=18";
import { avisoPlano } from "./planos-base.js?v=18";
import { ouvirItensEquipe } from "./avisos-equipe.js?v=3";
import { enquetesEncerradas } from "./enquetes.js?v=7";
import "./painel-avisos.js?v=92"; // o sino abre o painel de notificações na própria página
import "./chat-gaveta.js?v=6";
import "./sem-menu-imagem.js?v=14"; // segurar a foto não abre o menu de baixar/compartilhar
import "./fotos-suaves.js?v=1"; // fotos entram suaves
import { docComValidade } from "./leituras.js?v=9"; // "Mensagens" abre as conversas por cima da página, sem sair dela

const $ = (id) => document.getElementById(id);

// ---------- categorias ----------
const chips = $("filterChips");
chips?.addEventListener("click", (e) => {
  const c = e.target.closest(".chip");
  if (!c) return;
  chips.querySelectorAll(".chip").forEach((x) => {
    x.classList.toggle("active", x === c);
    x.setAttribute("aria-pressed", x === c ? "true" : "false");
  });
  c.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
});

// ---------- busca ----------
$("searchForm")?.addEventListener("submit", (e) => e.preventDefault());

// ---------- topo: perfil e mensagens ----------
const iniciais = (n) => { const p = String(n || "?").trim().split(/\s+/); return ((p[0]?.[0] || "?") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase(); };
const ms = (ts) => ts?.toMillis?.() ?? 0;

// Avisos novos desde a última vez que a pessoa viu as notificações.
// Mesmas fontes da página notificacoes.html (rede.js), sem ficar ouvindo em tempo real.
// O número fica guardado no aparelho por 15 min (vale para todas as abas); ver as
// notificações zera o número guardado sem precisar ler tudo de novo.
const SINO_VALIDADE = 15 * 60000;
const chaveSino = (uid) => "hf-sino-" + uid;
function sinoGuardado(uid) {
  try { const c = JSON.parse(localStorage.getItem(chaveSino(uid)) || "null"); if (c && typeof c.n === "number" && Date.now() - c.em < SINO_VALIDADE) return c; } catch {}
  return null;
}
async function contarAvisos(fs, db, uid) {
  const guardado = sinoGuardado(uid);
  if (guardado) return guardado;
  try {
    const usuario = await fs.getDoc(fs.doc(db, "usuarios", uid));
    const visto = ms(usuario.exists() ? usuario.data().notificacoesVistasEm : null);
    const ler = (q) => fs.getDocs(fs.query(...q, fs.limit(60))).then((s) => s.docs.map((d) => d.data())).catch(() => []);
    const col = (n) => fs.collection(db, n);
    // Só as 30 mais novas de cada fonte (sino-fontes.js); o que saiu do sino não é mais lido aqui.
    const F = fontesDoSino(fs, uid);
    const fonte = (k) => lerFonte(fs, db, F[k]).then((s) => s.docs.map((d) => d.data())).catch(() => []);
    const [seg, curt, com, resp, vin, recl, marc, repub] = await Promise.all([
      fonte("seguidores"), fonte("curtidas"), fonte("comentarios"), fonte("respostas"),
      ler([col("vinculos"), fs.where("participantes", "array-contains", uid)]),
      buscarReclamacoes(fs, db, uid).then((l) => l.filter((x) => !(x.tipo === "avaliacao" && !x.cliente))).catch(() => []),
      fonte("marcacoes"), fonte("republicacoes")
    ]);
    const novo = (t) => t > visto;
    // Preferências de notificação (usuarios.prefNotif): categoria desligada não conta.
    const prefs = (usuario.exists() ? usuario.data().prefNotif : null) || {};
    const on = (c) => prefs[c] !== false;
    let n = 0;
    if (on("seguidores")) n += seg.filter((x) => novo(ms(x.criadoEm))).length;
    if (on("publicacoes")) {
      n += curt.filter((x) => x.uid !== uid && Number(x.nota) > 0 && novo(Math.max(ms(x.criadoEm), ms(x.atualizadoEm)))).length;
      n += [...com, ...resp.filter((r) => r.postAutorId !== uid)].filter((x) => x.autorId !== uid && novo(ms(x.criadoEm))).length;
      n += marc.filter((x) => x.autorId !== uid && novo(ms(x.criadoEm)) && (x.agendadoPara?.toMillis?.() ?? 0) <= Date.now()).length;
      n += repub.filter((x) => x.uid !== uid && novo(ms(x.criadoEm))).length;
    }
    if (on("social")) n += vin.filter((v) => (v.status !== "aceito" && v.para === uid) || (v.status === "aceito" && v.de === uid && novo(ms(v.aceitoEm)))).length;
    if (on("negocios")) {
      n += recl.filter((x) => novo(x.quando)).length;
      const plano = await avisoPlano({ ...fs, db }, uid).catch(() => null);
      if (plano && novo(plano.quando)) n++;
    }
    if (on("enquetes")) {
      n += (await enquetesEncerradas(fs, db, uid, usuario.exists() ? usuario.data() : {}).catch(() => [])).filter((x) => novo(x.quando)).length;
    }
    const r = { n, visto, msgs: on("mensagens"), em: Date.now() };
    try { localStorage.setItem(chaveSino(uid), JSON.stringify(r)); } catch {}
    return r;
  } catch { return { n: 0, visto: Date.now() }; }
}

async function iniciarTopo() {
  for (let i = 0; i < 100 && (!window.firebaseAuth || !window.firebaseDb); i++) await new Promise((r) => setTimeout(r, 50));
  if (!window.firebaseAuth) return;
  const [auth, fs] = await Promise.all([
    import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js"),
    import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js")
  ]);
  const db = window.firebaseDb;
  let parar = null, pararEquipe = null;
  auth.onAuthStateChanged(window.firebaseAuth, async (u) => {
    parar?.(); parar = null; pararEquipe?.(); pararEquipe = null;
    if (!u) {
      // Visitante (páginas públicas): o topo e o menu levam para o login.
      definirPerfilMenu({ logado: false });
      const link = $("topoAvatar")?.closest("a");
      if (link) { link.href = "login.html"; link.setAttribute("aria-label", "Entrar"); }
      // Sem conta não há notificações: o sino some (o lugar fica, para a marca continuar no meio).
      const sino = $("badgeAvisos")?.closest("a");
      if (sino) { sino.href = "login.html"; sino.style.visibility = "hidden"; sino.setAttribute("aria-hidden", "true"); sino.tabIndex = -1; }
      return;
    }
    { const sino = $("badgeAvisos")?.closest("a"); if (sino) { sino.style.visibility = ""; sino.removeAttribute("aria-hidden"); sino.removeAttribute("tabindex"); } }
    // Foto do perfil
    try {
      // Foto e nome do topo: cópia do aparelho por 10 min (mudar a foto atualiza a cópia na hora).
      const s = await docComValidade({ ...fs, db }, ["perfis_publicos", u.uid], 10 * 60000);
      const p = s.exists() ? s.data() : {};
      definirPerfilMenu({ logado: true, nome: p.nome || u.displayName || "", nick: p.nickname || p.nick || "", foto: p.fotoPerfil || u.photoURL || "" });
      const av = $("topoAvatar");
      if (av) {
        const url = fotoSegura(p.fotoPerfil || u.photoURL);
        const ja = av.querySelector("img"); // a barra já nasce com a foto anotada (hf-barra-av): a mesma foto não pisca
        try { localStorage.setItem("hf-barra-av", JSON.stringify({ f: /^https:/.test(url || "") ? url : "", n: iniciais(p.nome || u.displayName || "") })); } catch {}
        if (url && ja?.src === url) { /* a mesma */ }
        else if (av.replaceChildren(), url) { const img = document.createElement("img"); img.src = url; img.alt = ""; img.onerror = () => { av.textContent = iniciais(p.nome || u.displayName); }; av.appendChild(img); }
        else av.textContent = iniciais(p.nome || u.displayName || u.email);
      }
    } catch {}
    // Sino: avisos novos (leitura única, guardada por 15 min) + mensagens que chegaram
    // depois da última vez que as notificações foram vistas (tempo real).
    // O menu "Mensagens" continua mostrando todas as conversas não lidas.
    // Suporte Help Floripa: avisos da equipe e respostas do suporte ainda não abertos contam
    // no sino (se chegaram depois da última vez que viu as notificações) e em Mensagens.
    let avisosNovos = 0, visto = Infinity, naoLidas = [], equipe = [], msgsNoSino = true;
    const pintarSino = () => {
      const eqNaoLidas = equipe.filter((i) => i.naoLida);
      const n = avisosNovos + (msgsNoSino ? naoLidas.filter((c) => c.quando > visto).length : 0) + eqNaoLidas.filter((i) => i.quando > visto).length, b = $("badgeAvisos");
      if (b) { b.hidden = !n; b.textContent = n > 9 ? "9+" : String(n); }
      // Mensagens: o total de mensagens não lidas (não só as conversas).
      definirBadgeMensagens(naoLidas.reduce((t, c) => t + (c.n || 1), 0) + eqNaoLidas.length);
    };
    pararEquipe?.(); pararEquipe = ouvirItensEquipe(fs, db, u.uid, (itens) => { equipe = itens; pintarSino(); });
    const recontar = () => contarAvisos(fs, db, u.uid).then((r) => { avisosNovos = r.n; visto = r.visto || 0; msgsNoSino = r.msgs !== false; pintarSino(); });
    recontar();
    // Preferências de notificação mudaram: conta de novo (o número guardado já foi apagado).
    addEventListener("hf:prefs-notif", recontar);
    addEventListener("hf:avisos-vistos", () => { avisosNovos = 0; visto = Date.now(); pintarSino(); });
    // Outra aba viu as notificações: zera aqui também.
    addEventListener("storage", (e) => { if (e.key === chaveSino(u.uid)) { const r = sinoGuardado(u.uid); if (r) { avisosNovos = r.n; visto = r.visto || 0; pintarSino(); } } });
    const q = fs.query(fs.collection(db, "conversas"), fs.where("participantes", "array-contains", u.uid), fs.limit(300));
    let vez = 0;
    parar = fs.onSnapshot(q, async (snap) => {
      const minha = ++vez;
      const lista = await Promise.all(snap.docs.map(async (d) => {
        const c = d.data({ serverTimestamps: "estimate" });
        marcarEntregue(fs, db, u.uid, { id: d.id, ...c });
        const lido = Math.max(ms(c.lidoEm?.[u.uid]), ms(c.vistoEm?.[u.uid]), ms(c.ocultaPara?.[u.uid]));
        if (!(c.ultimaMensagemRemetenteId && c.ultimaMensagemRemetenteId !== u.uid && ms(c.atualizadoEm) > lido)) return null;
        if (c.pedido?.status === "pendente" && c.pedido.de !== u.uid) return null; // solicitação: fica em "Solicitações"
        return { quando: ms(c.atualizadoEm), n: await contarNovas(fs, db, u.uid, { id: d.id, ...c }) };
      }));
      if (minha !== vez) return;
      sincronizarMensagens(fs, db, u.uid, snap.docs.map((d) => ({ id: d.id, quando: ms(d.data({ serverTimestamps: "estimate" }).atualizadoEm) })));
      naoLidas = lista.filter(Boolean);
      pintarSino();
    }, () => {});
  });
}
iniciarTopo();

// ---------- abas das páginas institucionais (.nav-inst) ----------
// A aba da página atual aparece na tela (no meio, se der) e as bordas esmaecem quando há mais abas para os lados.
(function abasInstitucionais() {
  const barra = document.querySelector(".nav-inst");
  if (!barra) return;
  // As abas rolam numa fileira por dentro; a barra fica parada, com o fundo sólido (o esmaecido não deixa a página aparecer).
  const nav = document.createElement("div"); nav.className = "nav-inst-trilho";
  nav.append(...barra.childNodes);
  barra.appendChild(nav); barra.classList.add("pronto");
  const bordas = () => {
    nav.classList.toggle("tem-esq", nav.scrollLeft > 4);
    nav.classList.toggle("tem-dir", nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 4);
  };
  const atual = nav.querySelector('[aria-current="page"]');
  if (atual) { nav.style.scrollBehavior = "auto"; nav.scrollLeft = Math.max(0, atual.offsetLeft - (nav.clientWidth - atual.offsetWidth) / 2); nav.style.scrollBehavior = ""; }
  bordas();
  nav.addEventListener("scroll", bordas, { passive: true });
  addEventListener("resize", bordas);
})();

// "Nesta página" (Termos, Privacidade, Diretrizes, Como ordenamos): no celular abre e fecha, para o texto vir primeiro.
{
  const ind = document.querySelector(".doc-indice"), h = ind?.querySelector("h2");
  if (h) {
    const b = document.createElement("button"); b.type = "button"; b.textContent = h.textContent; b.setAttribute("aria-expanded", "false");
    b.addEventListener("click", () => b.setAttribute("aria-expanded", String(ind.classList.toggle("aberto"))));
    h.replaceChildren(b); ind.classList.add("fecha");
    ind.addEventListener("click", (e) => { if (e.target.closest("a")) { ind.classList.remove("aberto"); b.setAttribute("aria-expanded", "false"); } });
  }
}
