// =====================================================
// Notificações (notificacoes.html): curtidas, comentários, seguidores, pedidos do social, enquetes, reclamações, suporte e o plano.
// Os dados chegam ao vivo pelo rede.js (ouvirAvisos) e são desenhados pela lista comum com o painel do sino (avisos-lista.js).
// Dentro da rede abre por cima da aba e, no app, é desenhada por ele (tela-nativa.js, tela "avisos").
// =====================================================
import { irPagina, casca } from "./quadro-rede.js?v=7";
import {
  $, erroAmigavel, toast, fb, eu, dados, refUsuario, ganchos, iniciarRede, carregarMeusSeguindo, seguindoCerto, botaoSeguir, montarBarraRede, pintarBarraRede,
  ouvirAvisos, aoMudarAvisos, atualizarAvisos, avisosVistosEm, marcarAvisosVistos, abrirComentarios, abrirResultadoEnquete, abrirOpcoes
} from "./rede.js?v=291";
import { linkReclamacao } from "./avisos-reclamacoes.js?v=18";
import { linkEquipe } from "./avisos-equipe.js?v=3";
import { criarLista, esqueletoNt } from "./avisos-lista.js?v=31";
import { textoAviso, detalheEnquete, guardarCopia, lerCopia, criarMiniaturas } from "./avisos-copia.js?v=2";
import { docsPorIds } from "./leituras.js?v=10";
import { ligarPuxar } from "./puxar-atualizar.js?v=32";
import { pilulaNovidades } from "./novidades.js?v=1";
import { ligarTelaNativa } from "./tela-nativa.js?v=25";

let vistoAntes = 0, ultimo = null, abriuPedida = false, lista = null, tela = null, temAlgo = false;
const minis = new Map();

// Duo, namoro e casamento ocupam o mesmo lugar: só um aceito por vez.
const TIPOS_DUO = ["duo", "namoro", "casamento"];
async function responderVinculo(v, aceitar) {
  try {
    if (aceitar && TIPOS_DUO.includes(v.tipoParaMim)) {
      const s = await fb.getDocs(fb.query(fb.collection(fb.db, "vinculos"), fb.where("participantes", "array-contains", eu.uid), fb.limit(60)));
      const ja = s.docs.map((d) => ({ id: d.id, ...d.data() })).find((x) => x.id !== v.id && x.status === "aceito" && TIPOS_DUO.includes(x.de === eu.uid ? x.tipoDe : x.tipoPara));
      if (ja) { toast("Você já tem um duo no seu social. Desfaça antes de aceitar."); return; }
    }
    if (aceitar) { await fb.updateDoc(fb.doc(fb.db, "vinculos", v.id), { status: "aceito", aceitoEm: fb.serverTimestamp() }); import("./social-vis.js?v=2").then((m) => m.acertarVinculo(fb.db, v.id)).catch(() => {}); }
    else await fb.deleteDoc(fb.doc(fb.db, "vinculos", v.id));
    toast(aceitar ? "Vínculo aceito" : "Pedido recusado");
  } catch (e) { toast("Não foi possível responder: " + erroAmigavel(e)); }
}

// Os ids seguem os do painel do sino (painel-avisos.js), para "lida" e "removida" valerem nos dois.
function itens(a) {
  const de = (tipo, l, p, mais = () => ({})) => (l || []).map((x) => ({ ...x, tipo, docId: x.id, id: p + x.id, ...mais(x) })), texto = (x) => ({ detalhe: x.texto });
  const l = [
    ...de("seguidor", a.seguidores, "s_"), ...de("curtida", a.curtidas, "c_"), ...de("comentario", a.comentarios, "m_", texto),
    ...de("resposta", a.respostas.filter((x) => !a.comentarios.some((c) => c.id === x.id)), "r_", texto),
    ...de("marcacao", a.marcacoes, "k_"), ...de("republicacao", a.republicacoes, "p_"), ...a.flash,
    ...a.enquetes.map((x) => ({ ...x, ...(x.souAutor ? { nome: "Sua enquete" } : {}), detalhe: detalheEnquete(x) })),
    ...a.vinculos.map((x) => ({ ...x, tipo: "social" })), ...a.reclamacoes, ...a.equipe, ...a.planos
  ];
  return l.map((x) => ({ ...x, texto: textoAviso(x), ...(minis.get(x.postId) ? { mini: minis.get(x.postId) } : {}) })).sort((x, y) => y.quando - x.quando);
}

// O que acontece ao tocar numa notificação (ou no botão dela).
async function abrirItem(i) {
  if (i.tipo === "enquete") return abrirResultadoEnquete(i);
  if (i.oficial) return irPagina(linkEquipe(i));
  if (i.tipo.startsWith("reclamacao") || i.tipo === "avaliacao") return irPagina(linkReclamacao(i, eu.uid));
  if (i.tipo === "plano") return irPagina("negocios.html?planos=1");
  // Flash e publicação: por cima daqui, no Diário que já está carregado; o voltar traz esta lista como estava.
  if (i.tipo === "flash") { if (!(await casca()?.abrirFlash?.(i.flashId))) irPagina(`feed.html?flash=${encodeURIComponent(i.flashId)}`); return; }
  if (i.tipo === "comentario" || i.tipo === "resposta") {
    let s; try { s = await fb.getDoc(fb.doc(fb.db, "diario", i.postId)); } catch (e) { toast(e?.code === "permission-denied" ? "Essa publicação não está disponível." : "Não deu para abrir. Confira a internet."); return; }
    if (!s.exists()) { toast("Essa publicação foi apagada."); return; }
    return abrirComentarios({ id: s.id, ...s.data() });
  }
  if (i.postId) { if (!(await casca()?.abrirPublicacao?.(i.postId))) irPagina(`feed.html?post=${encodeURIComponent(i.postId)}`); return; }
  ganchos.abrirPerfil(i.uid);
}

// Preferências por categoria: usuarios/{uid}.prefNotif (o próprio dono grava; o número do sino respeita).
async function salvarPrefs(prefs) {
  if (navigator.onLine === false) throw new Error("sem internet");
  await fb.setDoc(refUsuario, { prefNotif: prefs }, { merge: true });
  dados.prefNotif = prefs;
  try { localStorage.removeItem("hf-sino-" + eu.uid); } catch {}
  window.dispatchEvent(new CustomEvent("hf:prefs-notif", { detail: prefs }));
}
let tCopia = 0;
const guardar = () => { clearTimeout(tCopia); tCopia = setTimeout(() => { if (ultimo) guardarCopia(eu.uid, { visto: Date.now(), prefs: dados.prefNotif || {}, itens: itens(ultimo) }); }, 900); };

(async function iniciar() {
  esqueletoNt($("listaAvisos"));
  try { await iniciarRede(); }
  catch (e) { const d = document.createElement("div"); d.className = "lista-vazia"; d.textContent = e.message || "Não foi possível carregar."; $("listaAvisos").replaceChildren(d); window.__hfTelaPronta = true; return; }
  montarBarraRede("avisos");
  pintarBarraRede();
  const pedirMini = criarMiniaturas(fb, fb.db, guardar);
  lista = criarLista({ raiz: $("listaAvisos"), abas: $("abasAvisos"), uid: eu.uid, ganchos: {
    abrir: abrirItem, salvarPrefs, responderVinculo, toast,
    miniatura: (i) => pedirMini(i.postId).then((m) => { minis.set(i.postId, m); return m; }),
    perfis: (ids) => docsPorIds(fb, "perfis_publicos", ids, 30 * 60000),
    botaoSeguir: (uid) => (seguindoCerto ? botaoSeguir(uid) : null), // sem saber ainda: nenhum botão (mostrava "Seguir" para quem você já segue)
    menu: (t, ops) => abrirOpcoes(t, ops.filter(Boolean)),
    irAvisosCelular: () => irPagina("configuracoes.html#notificacoes"),
    marcarTodasVistas: () => { vistoAntes = Date.now(); marcarAvisosVistos(); },
    aoTrocar: () => { if (tela?.cobre()) tela.ir(0); else scrollTo({ top: 0, behavior: "instant" }); }
  } });
  $("ntMais").addEventListener("click", () => abrirOpcoes("Notificações", [
    lista.contarNaoLidas() && { rotulo: "Marcar tudo como lido", icone: "check", fn: lista.lerTudo },
    { rotulo: "O que aparece aqui", icone: "config", fn: lista.preferencias }]));
  tela = ligarTelaNativa({ nome: "avisos", topo: () => [document.querySelector("header.topo"), $("abasAvisos")], pronta: () => temAlgo, blocos: () => lista.blocos(), atualizar: () => atualizarAvisos(), menuDaPagina: abrirOpcoes });
  // A última lista aparece na hora; a ao vivo troca quando todas as fontes responderam (antes, a cada uma que chegava a lista encolhia e crescia).
  const c = lerCopia(eu.uid);
  if (c) { c.itens.forEach((i) => { if (i.postId && i.mini) minis.set(i.postId, i.mini); }); lista.pintar(c.itens, { vistoAntes: c.visto, prefs: dados.prefNotif || {} }); temAlgo = true; tela?.mudou(0); }
  window.__hfTelaPronta = true;
  ouvirAvisos({ notificarNovos: false });
  vistoAntes = avisosVistosEm;
  const refazer = () => { if (temAlgo) { lista.redesenhar(); tela?.mudou(0); } };
  carregarMeusSeguindo().then(refazer); addEventListener("hf:seguindo", refazer);
  const pedida = new URLSearchParams(location.search).get("enquete");
  // "N novas notificações ↑": o que chega ao vivo enquanto a pessoa está lá embaixo na lista (tocar sobe).
  let conhecidos = null, prazo = 0, venceu = false;
  const pilula = pilulaNovidades({ sumirNoTopo: true });
  const FONTES = 10, chegou = (a) => {
    if (a.chegou.length < FONTES && !venceu) { prazo ||= setTimeout(() => { venceu = true; if (ultimo) chegou(ultimo); }, c ? 6000 : 2500); ultimo = a; return; } // uma fonte que não responde não segura as outras
    const lst = itens(a);
    if (conhecidos) {
      const novos = lst.filter((i) => !conhecidos.has(i.id) && i.quando > Date.now() - 36e5);
      if (novos.length && scrollY > 200) {
        const n = novos.length + (pilula.ligada ? Number(pilula.elemento.dataset.n || 0) : 0);
        pilula.elemento.dataset.n = n;
        pilula.mostrar({ texto: n === 1 ? "1 nova notificação" : `${n} novas notificações`, fotos: novos.map((i) => ({ foto: i.foto, nome: i.nome })) });
      }
    }
    conhecidos = new Set(lst.map((i) => i.id));
    ultimo = a; temAlgo = true; lista.pintar(lst, { vistoAntes, prefs: dados.prefNotif || {} }); guardar(); tela?.mudou(0);
    const x = pedida && a.enquetes.find((e) => e.alvo === pedida);
    if (x && !abriuPedida) { abriuPedida = true; abrirResultadoEnquete(x); }
  };
  aoMudarAvisos(chegou);
  // Puxar para atualizar: o que é ao vivo já está aqui; relê só o plano, as enquetes e as contagens do Flash.
  ligarPuxar({ aoAtualizar: async () => { pilula.esconder(); await atualizarAvisos(); } });
  // Abriu a página: os avisos contam como vistos (continuam destacados até sair).
  setTimeout(marcarAvisosVistos, 1500);
})();
