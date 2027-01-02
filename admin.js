// =====================================================
// Painel do administrador (admin.html)
// Só entra quem tem o documento admins/{uid} (criado à mão no console do
// Firebase). As regras do Firestore conferem isso em cada leitura e ação.
// =====================================================
import { lerCopia, guardarCopia } from "./copia-lista.js?v=1";
import { conferirDocumento } from "./admin-documentos.js?v=4";
import { C, D, $, h, ms, toast, PAPEIS, vendoAgora, pode, registrar, carregarPessoas, enxugar } from "./admin-base.js?v=72";
import * as S from "./admin-secoes.js?v=194";
import { seguranca } from "./admin-seguranca.js?v=52";
import { previa, tocarSom } from "./admin-chat.js?v=121";
import { guia, abrirAjuda } from "./admin-guia.js?v=4";
import { membros, reclamacoesNovas } from "./admin-membros.js?v=4";
import { meusCanais, silenciado, canalPorId, convCanal } from "./equipe-canais.js?v=3";

// Nomes que não cabem na barra de cima do celular.
const CURTOS = { sancoes: "Suspensões", negocios: "Negócios" };
const SECOES = {
  visao: S.visao, estatisticas: S.estatisticas, relatorios: S.relatorios, usuarios: S.usuarios, verificacoes: S.verificacoes,
  suporte: S.suporte, denuncias: S.denuncias, reclamacoes: S.reclamacoes, sancoes: S.sancoes, negocios: S.negocios,
  parcerias: S.parcerias, planos: S.planos, comunicados: S.comunicados, registro: S.registro, equipe: S.equipe,
  tarefas: S.tarefas, publicacoes: S.publicacoes, seguranca, membros, guia
};
// QR Code de um documento baixado: admin.html?conferir=HF-XXXX-XXXX (lido já: trocar de seção limpa o endereço).
const CONFERIR = new URLSearchParams(location.search).get("conferir");
let atual = "visao", ultimaPresenca = "";
// Só os donos do site: planos (pagamentos, negociações, receita) e o registro de ações da equipe.
const SO_DONO = new Set(["planos", "registro"]);

let porHistorico = false;
addEventListener("popstate", () => {
  const s = location.hash.slice(1) || "visao";
  if (s !== atual && SECOES[s] && C.irPara) { porHistorico = true; try { irPara(s); } finally { porHistorico = false; } }
});
function irPara(sec, termo = "") {
  let filtro = "";
  if (sec.includes(":")) [sec, filtro] = sec.split(":");
  if (!SECOES[sec]) sec = "visao";
  if (SO_DONO.has(sec) && !pode("dono")) { if (!porHistorico) toast("Só os donos do Help Floripa veem esta seção."); sec = "visao"; filtro = ""; }
  atual = sec;
  document.querySelectorAll(".ad-nav").forEach((b) => { if (b.dataset.secao === sec) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  const el = $("principal"); el.replaceChildren();
  const falta = C.espera?.listas && !["visao", "guia"].includes(sec); // 1ª visita: as listas ainda vêm; a seção entra sozinha quando chegam
  try {
    if (falta) { C.depois = filtro ? `${sec}:${filtro}` : sec; C.depoisTermo = termo; el.append(S.linhasEspera(6)); }
    else if (filtro && sec !== "usuarios") { S.definirFiltro(sec, filtro); SECOES[sec](el, termo); }
    else if (sec === "usuarios" && filtro) { const chip = filtro; SECOES.usuarios(el, termo); el.querySelector(`.ad-chip:nth-child(${["todos", "novos", "ativos", "inativos", "negocio", "plano", "verificados", "desativado", "exclusao", "sancao"].indexOf(chip) + 1})`)?.click(); }
    else SECOES[sec](el, termo);
  } catch (e) { console.error(e); el.appendChild(h("div", "ad-vazio", "Não foi possível montar esta seção: " + e.message)); }
  // Trocar de seção é um passo no histórico: o "voltar" volta para a seção anterior.
  if (!porHistorico && location.hash.slice(1) && location.hash.slice(1) !== sec) { const st = { ...(history.state || {}) }; delete st.hfBase; delete st.hfGuarda; delete st.hfCamadas; history.pushState(st, "", `admin.html#${sec}`); }
  else history.replaceState(history.state, "", `admin.html#${sec}`);
  const tt = $("adTitulo"); if (tt) tt.textContent = CURTOS[sec] || el.querySelector("h1")?.textContent || document.querySelector(`.ad-nav[data-secao="${sec}"]`)?.dataset.nome || "Painel";
  C.marcarItem?.(null);
  requestAnimationFrame(() => C.pintarVendo?.());
  if (C.marcarPresenca && sec !== ultimaPresenca) { ultimaPresenca = sec; C.marcarPresenca(true); }
  { const aj = $("btAjuda"); if (aj) aj.hidden = sec === "guia"; }
  menuLateral(false);
  el.focus({ preventScroll: true }); window.scrollTo({ top: 0 });
}

function contadores() {
  const pend = (n) => (n ? String(n) : "");
  const set = (k, v) => { const e = document.querySelector(`[data-cont="${k}"]`); if (e) { e.textContent = v; e.hidden = !v; } };
  set("usuarios", D.contPessoas.total ? String(D.contPessoas.total) : "");
  set("verificacoes", pend(D.pendVerif.length));
  set("suporte", pend(D.suporte.filter((s) => s.status === "aberto").length));
  set("denuncias", pend(D.denuncias.filter((d) => d.status === "nova").length + D.reportes.filter((r) => r.status === "novo").length));
  set("reclamacoes", pend(D.queixas.filter((q) => q.status === "aberta" && !q.resposta && ms(q.abertaEm) < Date.now() - 7 * 864e5).length));
  set("sancoes", pend([...D.sancoes.values()].filter((s) => s.tipo === "banimento" || ms(s.ate) > Date.now()).length));
  set("parcerias", pend(D.parcerias.filter((p) => (p.status || "novo") === "novo").length));
  set("planos", pend((D.planosPedidos || []).filter((p) => p.status === "pendente").length + (D.planosNeg || []).filter((n) => n.status === "novo").length
    + (D.planosPedidos || []).reduce((t, p) => t + Object.values(p.ocorrencias || {}).filter((o) => o.situacao === "aberta").length, 0)));
  set("membros", pend(reclamacoesNovas()));
  set("equipe", pend((C.chatNaoLidas || 0) + (C.dmNaoLidas || 0) + (C.canaisNaoLidas || 0)));
  set("tarefas", pend(C.tarefas.filter((t) => t.status !== "feito" && t.responsavel === C.eu?.uid).length));
  // Online = abriu o painel nos últimos minutos e não está "Fora do turno".
  const on = D.admins.filter((a) => a.id !== C.eu?.uid && C.online(a.id) && C.statusDe?.(a.id) !== "fora").length;
  const e = $("equipeOnline"); if (e) { e.hidden = !on; e.textContent = `${on} online`; }
}

// Presença no painel (a cada minuto) + chat da equipe, ao vivo.
function equipeAoVivo() {
  const { fb } = C;
  C.presenca = new Map(); C.chat = []; C.chatNaoLidas = 0;
  C.online = (uid) => uid === C.eu.uid || ms(C.presenca.get(uid)?.em) > Date.now() - 150000;
  const chaveVisto = "hf-equipe-chat-visto-" + C.eu.uid;
  let visto = 0; try { visto = Number(localStorage.getItem(chaveVisto) || 0); } catch {}
  C.marcarChatVisto = () => { visto = Date.now(); try { localStorage.setItem(chaveVisto, String(visto)); } catch {} C.chatNaoLidas = 0; contadores(); };
  const avisar = () => { contadores(); C.pintarVendo?.(); if (atual === "equipe") C.aoMudarEquipe?.(); };
  let itemAtual = null, itemNome = null;
  // Situação de quem está no painel: Disponível, Em pausa ou Fora do turno (guardada no aparelho e na presença).
  const chaveStatus = "hf-status-" + C.eu.uid;
  try { C.meuStatus = ["disponivel", "pausa", "fora"].includes(localStorage.getItem(chaveStatus)) ? localStorage.getItem(chaveStatus) : "disponivel"; } catch { C.meuStatus = "disponivel"; }
  let semStatus = false; // regras antigas no servidor: a presença vai sem a situação
  C.marcarPresenca = (forcar) => {
    if (document.hidden && !forcar) return;
    const dados = { nome: C.nome.slice(0, 80), secao: atual, item: itemAtual, itemNome, em: fb.serverTimestamp() };
    const ref = fb.doc(fb.db, "equipe_presenca", C.eu.uid);
    fb.setDoc(ref, semStatus ? dados : { ...dados, status: C.meuStatus }).catch((e) => {
      if (e?.code === "permission-denied" && !semStatus) { semStatus = true; return fb.setDoc(ref, dados); }
      throw e;
    }).catch((e) => console.warn("Presença:", e.code || e.message));
  };
  C.statusDe = (uid) => (!C.online(uid) ? null : uid === C.eu.uid ? C.meuStatus : (["pausa", "fora"].includes(C.presenca.get(uid)?.status) ? C.presenca.get(uid).status : "disponivel"));
  C.mudarStatus = (st) => {
    C.meuStatus = st; try { localStorage.setItem(chaveStatus, st); } catch {}
    C.marcarPresenca(true); avisar();
  };
  // Item aberto agora (ficha, denúncia, chamado, proposta): a equipe vê "fulano está vendo".
  C.marcarItem = (item, nome) => { if (item === itemAtual) return; itemAtual = item || null; itemNome = item ? String(nome || "").slice(0, 120) || null : null; C.marcarPresenca(true); };
  // Marca nos cartões da tela quem da equipe está com aquele item aberto.
  C.pintarVendo = () => {
    document.querySelectorAll("[data-item]").forEach((el) => {
      const nomes = vendoAgora(el.dataset.item);
      let tag = el.querySelector(":scope .ad-vendo");
      if (!nomes.length) { tag?.remove(); return; }
      if (!tag) { tag = h("span", "ad-vendo"); (el.querySelector(".cab") || el).appendChild(tag); }
      tag.textContent = `${nomes.join(", ")} ${nomes.length > 1 ? "estão" : "está"} vendo agora`;
    });
  };
  C.marcarPresenca(true);
  setInterval(() => C.marcarPresenca(), 60000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) C.marcarPresenca(true); });
  setInterval(avisar, 30000); // quem parou de mandar sinal sai do "online"
  fb.onSnapshot(fb.collection(fb.db, "equipe_presenca"), (s) => { C.presenca = new Map(s.docs.map((d) => [d.id, d.data()])); avisar(); }, (e) => console.warn("Presença:", e.code || e.message));
  let primeiraT = true;
  fb.onSnapshot(fb.query(fb.collection(fb.db, "equipe_tarefas"), fb.orderBy("criadoEm", "desc"), fb.limit(500)), (s) => {
    C.tarefas = s.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) }));
    if (!primeiraT) s.docChanges().filter((c) => c.type !== "removed" && c.doc.data().responsavel === C.eu.uid && c.doc.data().status === "a_fazer" && c.doc.data().criadoPor !== C.eu.uid && !c.doc.metadata.hasPendingWrites).slice(-1).forEach((c) => toast(`Nova tarefa para você: ${c.doc.data().titulo}`));
    primeiraT = false; contadores(); if (atual === "tarefas" || atual === "visao") C.aoMudarTarefas?.();
  }, (e) => console.warn("Tarefas:", e.code || e.message));
  // Chat de todos: quem está com ele aberto não acumula "não lidas".
  const vendoConversa = (id) => atual === "equipe" && C.conversaAberta === id && (C.chatNaTela ? C.chatNaTela() : !document.hidden);
  let primeira = true;
  fb.onSnapshot(fb.query(fb.collection(fb.db, "equipe_chat"), fb.orderBy("em", "desc"), fb.limit(150)), (s) => {
    C.chat = s.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) })).reverse();
    const novas = C.chat.filter((m) => m.autorId !== C.eu.uid && ms(m.em) > visto);
    C.chatNaoLidas = vendoConversa("equipe") ? 0 : novas.length;
    if (!primeira) s.docChanges().filter((c) => c.type === "added" && c.doc.data().autorId !== C.eu.uid && !c.doc.metadata.hasPendingWrites).slice(-1).forEach((c) => {
      const m = c.doc.data(), mencao = (m.mencoes || []).includes(C.eu.uid);
      if (vendoConversa("equipe") && !mencao) return;
      toast(mencao ? `${m.nome || "Alguém"} mencionou você no Geral: ${previa(m).slice(0, 60)}` : `Geral · ${m.nome || "mensagem"}: ${previa(m).slice(0, 60)}`);
      tocarSom();
    });
    primeira = false; avisar();
  }, (e) => console.warn("Chat da equipe:", e.code || e.message));
  // Canais por setor: só o resumo de cada um (≤ 7 documentos); as mensagens são lidas quando o canal é aberto.
  C.canais = new Map(); C.canaisNaoLidas = 0;
  C.papelEu = D.admins.find((a) => a.id === C.eu.uid)?.papel || "suporte";
  C.prefCanais = {};
  C.meusCanais = () => meusCanais(C.papelEu, C.prefCanais);
  const chaveCanais = "hf-canais-visto-" + C.eu.uid;
  let vistoCanais = {}; try { vistoCanais = JSON.parse(localStorage.getItem(chaveCanais) || "{}") || {}; } catch {}
  C.canalVisto = (id) => Number(vistoCanais[id] || 0);
  C.marcarCanalVisto = (id) => { vistoCanais[id] = Date.now(); try { localStorage.setItem(chaveCanais, JSON.stringify(vistoCanais)); } catch {} contarCanais(); contadores(); };
  // Preferências da pessoa (entrar, sair e silenciar canais) ficam na conta dela.
  C.salvarPrefCanais = async (pref) => {
    C.prefCanais = pref; contarCanais(); avisar();
    await fb.setDoc(fb.doc(fb.db, "usuarios", C.eu.uid), { equipeCanais: pref }, { merge: true });
  };
  const naoLidaCanal = (id, d) => C.meusCanais().includes(id) && d.ultimoAutor !== C.eu.uid && ms(d.ultimaEm) > C.canalVisto(id) && !vendoConversa(convCanal(id));
  const mencionaMe = (d) => Array.isArray(d.mencoes) && d.mencoes.includes(C.eu.uid);
  // Canal silenciado não conta (a não ser que tenham mencionado você).
  const contarCanais = () => { C.canaisNaoLidas = [...C.canais.entries()].filter(([id, d]) => naoLidaCanal(id, d) && (!silenciado(id, C.prefCanais) || mencionaMe(d))).length; };
  fb.getDoc(fb.doc(fb.db, "usuarios", C.eu.uid)).then((sn) => { const p = sn.data()?.equipeCanais; if (p && typeof p === "object") { C.prefCanais = p; contarCanais(); avisar(); } }).catch(() => {});
  let primeiraC = true;
  fb.onSnapshot(fb.collection(fb.db, "equipe_canais"), (s) => {
    C.canais = new Map(s.docs.filter((d) => canalPorId(d.id)).map((d) => [d.id, d.data({ serverTimestamps: "estimate" })]));
    contarCanais();
    if (!primeiraC) s.docChanges().filter((c) => c.type !== "removed" && !c.doc.metadata.hasPendingWrites && canalPorId(c.doc.id)).forEach((c) => {
      const d = c.doc.data({ serverTimestamps: "estimate" });
      if (!naoLidaCanal(c.doc.id, d)) return;
      const mencao = mencionaMe(d);
      if (silenciado(c.doc.id, C.prefCanais) && !mencao) return;
      toast(mencao ? `${d.ultimoNome || "Alguém"} mencionou você em ${canalPorId(c.doc.id).nome}: ${String(d.ultimaTexto || "").slice(0, 60)}` : `${canalPorId(c.doc.id).nome} · ${d.ultimoNome || "mensagem"}: ${String(d.ultimaTexto || "").slice(0, 60)}`);
      tocarSom();
    });
    primeiraC = false; avisar();
  }, (e) => console.warn("Canais da equipe:", e.code || e.message));
  // Conversas individuais: só o resumo de cada uma (quem falou por último, quando, e quando eu li).
  C.dms = new Map(); C.dmNaoLidas = 0;
  let primeiraDm = true;
  fb.onSnapshot(fb.query(fb.collection(fb.db, "equipe_dm"), fb.where("participantes", "array-contains", C.eu.uid), fb.limit(100)), (s) => {
    C.dms = new Map(s.docs.map((d) => [d.id, d.data({ serverTimestamps: "estimate" })]));
    const naoLida = (id, d) => d.ultimoAutor !== C.eu.uid && ms(d.ultimaEm) > ms(d.lidoEm?.[C.eu.uid]) && !vendoConversa(id);
    C.dmNaoLidas = [...C.dms.entries()].filter(([id, d]) => naoLida(id, d)).length;
    if (!primeiraDm) s.docChanges().filter((c) => c.type !== "removed" && !c.doc.metadata.hasPendingWrites).forEach((c) => {
      const d = c.doc.data({ serverTimestamps: "estimate" });
      if (d.ultimoAutor === C.eu.uid || !naoLida(c.doc.id, d)) return;
      const de = D.admins.find((a) => a.id === d.ultimoAutor)?.nome || "Alguém da equipe";
      toast(`${de} (mensagem privada): ${String(d.ultimaTexto || "").slice(0, 60)}`); tocarSom();
    });
    primeiraDm = false; avisar();
  }, (e) => console.warn("Conversas individuais:", e.code || e.message));
}

// ---------- abre com a última cópia (02/01/2027) ----------
// O painel só aparecia depois da última de umas 70 consultas, em cinco levas, uma esperando a outra. Agora saem todas juntas, e enquanto elas vêm a tela já
// mostra o que está no aparelho: as listas saem da cópia do próprio banco e os totais (só números) da copia-lista.js. As duas somem ao sair da conta.
const COPIA = "painel";
let vezCarga = 0, mexeu = 0, desenhado = "", releu = false;
addEventListener("click", (e) => { if (e.target.closest?.("button, a, select, input, textarea")) mexeu = Date.now(); }, true);
const retrato = () => JSON.stringify([D.contPessoas, D.contNeg, D.serie30, D.contagens, D.mediaNeg, D.denuncias, D.queixas, D.suporte, D.parcerias, D.comunicados, D.log, D.admins, D.estatisticas, D.respostasSup, D.reportes, D.notasSuporte, D.verificacoes, D.planosPedidos, D.planosNeg, D.pendVerif, [...D.planos], [...D.sancoes], [...D.exclusoes], [...D.pessoas.values()].map((p) => [p.uid, p.nome, p.verificado])]);
// Os dados do servidor chegaram com a cópia na tela: troca sem tirar a pessoa do lugar, e só quando ela não está no meio de alguma coisa.
function trocarCopia(antes) {
  if (retrato() === antes) return;
  const ocupada = () => Date.now() - mexeu < 1200 || document.querySelector(".ad-modal-fundo, .ad-gaveta-fundo, .hf-confirma-fundo") || $("principal").contains(document.activeElement?.closest?.("input, textarea, select")) || [...$("principal").querySelectorAll("input[type=search], input[type=text], textarea")].some((c) => c.value.trim()) || $("buscaGlobal").value.trim();
  const vez = vezCarga, sec = atual;
  const tentar = () => { if (vez !== vezCarga || atual !== sec) return; if (ocupada()) { setTimeout(tentar, 500); return; } const y = scrollY; irPara(atual); scrollTo({ top: y, behavior: "instant" }); };
  tentar();
}

const redesenhar = () => { const y = scrollY; irPara(atual); scrollTo({ top: y, behavior: "instant" }); };

// Carrega tudo o que o painel usa. Em sites maiores, o relatório diário (estatisticas/) evita recalcular.
async function carregar(mostrar = true, copia = null) {
  // 1ª visita neste aparelho (02/01/2027, print do dono): nada esperava pronto, e a tela ficava em "Carregando dados..." até a última consulta. Agora vem em
  // três passos: a tela na hora, as listas quando chegam e os totais por último. O que falta aparece como linha cinza, nunca como zero.
  const porPartes = !copia && !D.carregadoEm;
  if (porPartes) { C.espera = { listas: true, totais: true }; irPara(atual); }
  const { fb } = C, vez = ++vezCarga, comeco = Date.now(), ler = copia ? fb.getDocsFromCache : fb.getDocs;
  const col = (n) => fb.collection(fb.db, n);
  const todos = (q) => ler(q).then((s) => s.docs.map((d) => ({ id: d.id, ...d.data() }))).catch((e) => { console.warn("Painel:", e.code || e.message); return []; });
  // Veio vazia: pode ser que os itens não tenham o campo da ordem. Um item de prova vai junto, em vez de uma volta a mais só para conferir.
  const ordenado = (n, campo, lim) => Promise.all([todos(fb.query(col(n), fb.orderBy(campo, "desc"), fb.limit(lim))), todos(fb.query(col(n), fb.limit(1)))]).then(([l, prova]) => (l.length || !prova.length ? l : todos(fb.query(col(n), fb.limit(lim)))));
  const contar = (n) => fb.getCountFromServer(col(n)).then((s) => s.data().count).catch(() => null);
  const contarQ = (q) => fb.getCountFromServer(q).then((s) => s.data().count).catch(() => null);
  const dias = (n) => fb.Timestamp.fromMillis(Date.now() - n * 864e5);
  const pub = col("perfis_publicos");
  const contarPessoas = async () => {
    const entre = (campo, de, ate) => contarQ(fb.query(pub, fb.where(campo, ">=", dias(de)), ...(ate ? [fb.where(campo, "<", dias(ate))] : [])));
    const [total, verificados, novos7, novos7a, novos30, novos30a, ativos1, ativos7, ativos30] = await Promise.all([
      contar("perfis_publicos"), contarQ(fb.query(pub, fb.where("verificado", "==", true))),
      entre("criadoEm", 7), entre("criadoEm", 14, 7), entre("criadoEm", 30), entre("criadoEm", 60, 30),
      entre("ultimoAcesso", 1), entre("ultimoAcesso", 7), entre("ultimoAcesso", 30)
    ]);
    return { total, verificados, novos7, novos7a, novos30, novos30a, ativos1, ativos7, ativos30 };
  };
  const contarNeg = async () => {
    const tipos = ["servicos", "delivery", "lojinha", "imoveis", "saude", "automotivo"];
    const [total, anuncios, ...porTipo] = await Promise.all([contar("negocios"), contar("anuncios"), ...tipos.map((t) => contarQ(fb.query(col("negocios"), fb.where("tipo", "==", t))))]);
    return { total, anuncios, ...Object.fromEntries(tipos.map((t, i) => [t, porTipo[i]])) };
  };
  if (mostrar || copia) $("atualizado").textContent = "Atualizando...";
  // Coleção que passou do limite: as mais novas + TODAS as que ainda esperam alguém (antes vinha um pedaço sem ordem e o
  // que era novo podia ficar de fora). Abaixo do limite, lê tudo, como sempre.
  const parcial = copia ? copia.parcial || {} : {}, eraParcial = { ...D.parcial };
  const crescente = async (n, campo, lim, abertos = [], campoSt = "status") => {
    if (copia) return todos(fb.query(col(n), fb.limit(lim)));
    // Da última vez cabia inteira: lê direto, sem contar antes (era uma espera a mais em cada uma). Veio cheia: passou do limite.
    if (!eraParcial[n]) { const l = await todos(fb.query(col(n), fb.limit(lim))); if (l.length < lim) return l; }
    if (((await contar(n)) ?? 0) <= lim) return todos(fb.query(col(n), fb.limit(lim)));
    parcial[n] = true;
    const [novos, esp] = await Promise.all([todos(fb.query(col(n), fb.orderBy(campo, "desc"), fb.limit(lim))), abertos.length ? todos(fb.query(col(n), fb.where(campoSt, "in", abertos), fb.limit(2000))) : []]);
    return [...new Map([...novos, ...esp].map((x) => [x.id, x])).values()];
  };
  // Nota média dos negócios na Visão geral: até 1.000 negócios (o banco não soma uma faixa de ids sozinho); passou disso, é uma amostra e a tela diz.
  const mediaNegocios = () => todos(fb.query(col("notas"), fb.where(fb.documentId(), ">=", "neg_"), fb.where(fb.documentId(), "<", "neg`"), fb.limit(1000)))
    .then((l) => ({ total: l.reduce((a, n) => a + (n.total || 0), 0), soma: l.reduce((a, n) => a + (n.soma || 0), 0), amostra: l.length === 1000 }));
  const seteDias = fb.Timestamp.fromMillis(Date.now() - 7 * 864e5);
  // Gráfico "Novos usuários por dia": uma contagem por dia (Brasília), feita no servidor.
  const hojeBR = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10), ini = Date.parse(hojeBR + "T00:00:00-03:00");
  const porDia = () => Promise.all(Array.from({ length: 30 }, (_, i) => {
    const de = ini - (29 - i) * 864e5, T = (x) => fb.Timestamp.fromMillis(x), dia = new Date(de - 3 * 3600e3).toISOString();
    return contarQ(fb.query(pub, fb.where("criadoEm", ">=", T(de)), fb.where("criadoEm", "<", T(de + 864e5)))).then((n) => ({ rotulo: `${dia.slice(8, 10)}/${dia.slice(5, 7)}`, valor: n || 0 }));
  }));
  const num = (fn) => (copia ? Promise.resolve(null) : fn()); // total: na cópia vem pronto
  const resto = Promise.all([
    // Suporte nacional: TODOS os chamados esperando a equipe (não só os 500 mexidos por último), para a fila e o "Pegar o próximo".
    todos(fb.query(col("suporte"), fb.where("status", "==", "aberto"), fb.limit(2000))), todos(fb.query(col("suporte_respostas"), fb.limit(300))),
    // Reportes do suporte (só moderação e donos leem) e notas do atendimento.
    pode("moderar") ? crescente("reportes", "criadoEm", 500, ["novo", "em_analise"]) : Promise.resolve([]),
    crescente("suporte_notas", "criadoEm", 2000),
    pode("moderar") ? crescente("verificacoes", "atualizadoEm", 500, ["pendente", "em_analise"]) : Promise.resolve([]),
    // Planos e negociações (só donos): sem as regras novas publicadas a leitura falha e a seção fica vazia.
    pode("dono") ? crescente("planos_pedidos", "criadoEm", 500, ["pendente"]) : Promise.resolve([]),
    pode("dono") ? crescente("planos_negociacoes", "criadoEm", 500, ["novo", "em_conversa", "aguardando_pagamento"]) : Promise.resolve([]),
    crescente("planos", "ate", 500)
  ]);
  const numeros = ([contPessoas, contNeg, serie30, diario, conversas, comentarios, avaliacoes, diario7]) => ({ contPessoas, contNeg, serie30, contagens: { diario, diario7, conversas, comentarios, avaliacoes } });
  const listas = Promise.all([
    // Pessoas: só os totais e os pedidos de verificação (cada pessoa é lida quando aparece na tela).
    pode("moderar") ? todos(fb.query(col("usuarios"), fb.where("solicitacaoVerificacao", "==", true), fb.limit(200))) : Promise.resolve([]),
    crescente("denuncias", "criadoEm", 1500, ["nova", "em_analise"]), crescente("queixas", "abertaEm", 1500, ["aberta"]),
    ordenado("suporte", "atualizadoEm", 500), crescente("parcerias", "criadoEm", 500, ["novo", "em_conversa", "proposta"]), crescente("sancoes", "ate", 1000, ["banimento"], "tipo"),
    crescente("exclusoes", "pedidaEm", 1000), crescente("comunicados", "em", 100),
    pode("dono") ? ordenado("admin_log", "em", 300) : Promise.resolve([]), todos(fb.query(col("admins"), fb.limit(500))), ordenado("estatisticas", "dia", 400), num(mediaNegocios) // a nota média também é uma leitura
  ]);
  // Só números: negócios e publicações são paginados na seção deles e lidos inteiros só quando uma seção precisa.
  const soTotais = Promise.all([num(contarPessoas), num(contarNeg), num(porDia),
    num(() => contar("diario")), pode("moderar") ? num(() => contar("conversas")) : Promise.resolve(null), num(() => contar("comentarios")), num(() => contar("avaliacoes")),
    num(() => contarQ(fb.query(col("diario"), fb.where("criadoEm", ">=", seteDias))))
  ]);
  if (porPartes) soTotais.then((t) => {
    if (vez !== vezCarga || !C.espera?.listas) return; // as listas chegaram antes: entra com elas, no fim
    Object.assign(D, numeros(t)); C.espera = { listas: true, totais: false }; contadores(); if (atual === "visao") redesenhar();
  });
  const [pendVerif, denuncias, queixas, suporte, parcerias, sancoes, exclusoes, comunicados, log, admins, estatisticas, mediaNeg] = await listas;
  const [esperando, respostasSup, reportes, notasSuporte, verificacoes, planosPedidos, planosNeg, planosAtivos] = await resto;
  const jaSup = new Set(suporte.map((x) => x.id)); suporte.push(...esperando.filter((x) => !jaSup.has(x.id)));
  const N = { posts: [], denuncias, queixas, suporte, parcerias, comunicados, log, admins, estatisticas, respostasSup, notasSuporte, verificacoes, planosPedidos, planosNeg, parcial, negocios: [], anuncios: [] };
  // Reclamação do atendimento sobre um dono, ou sobre quem está olhando, fica com um dono (Membros → Reclamações).
  N.reportes = pode("dono") ? reportes : reportes.filter((r) => r.tipo !== "atendimento" || (r.alvoId !== C.eu.uid && admins.find((a) => a.id === r.alvoId)?.papel !== "dono"));
  N.planos = new Map(planosAtivos.map((p) => [p.id, p])); N.sancoes = new Map(sancoes.map((s) => [s.id, s])); N.exclusoes = new Map(exclusoes.map((s) => [s.id, s])); N.notas = new Map();
  // Pedidos de verificação: os do usuarios.solicitacaoVerificacao e os da coleção nova.
  N.pendVerif = [...new Set([...pendVerif.filter((u) => !u.verificado).map((u) => u.id), ...verificacoes.filter((v) => v.status === "pendente" || v.status === "em_analise").map((v) => v.id)])];
  const totais = async () => {
    const t = numeros(await soTotais);
    return { ...t, mediaNeg, contagens: { ...t.contagens, ...(parcial.queixas ? { queixas: await contar("queixas") } : {}), ...(parcial.planos ? { planos: await contarQ(fb.query(col("planos"), fb.where("ate", ">", fb.Timestamp.fromMillis(Date.now() - 3 * 864e5)))) } : {}) } };
  };
  // Só quem espera a equipe agora; as listas buscam o resto quando a página aparece (emPaginas).
  const gente = new Map(), vemTotais = copia ? copia.totais || {} : totais(), vemGente = carregarPessoas([
    ...N.pendVerif, ...denuncias.filter((d) => ["nova", "em_analise"].includes(d.status)).slice(0, 100).flatMap((d) => [d.alvoId, d.autorId]), ...queixas.filter((q) => q.status === "aberta").slice(0, 100).flatMap((q) => [q.alvoId, q.autorId]),
    ...suporte.filter((s) => s.status === "aberto").slice(0, 200).map((s) => s.uid), ...log.flatMap((x) => [x.alvo, x.por]), ...admins.map((a) => a.id),
    ...N.reportes.slice(0, 60).flatMap((r) => [r.autorId, r.alvoId]), ...verificacoes.filter((v) => ["pendente", "em_analise"].includes(v.status)).map((v) => v.id), ...planosPedidos.filter((p) => p.status === "pendente").slice(0, 60).map((p) => p.uid), ...planosNeg.slice(0, 60).map((n) => n.uid || n.id)
  ], gente);
  if (porPartes && vez === vezCarga) {
    const entrar = () => {
      const d = C.depois, t = C.depoisTermo; C.depois = C.depoisTermo = null;
      if (d && d.split(":")[0] === atual) irPara(d, t || ""); else if (atual !== "guia") redesenhar();
    };
    // Visão geral: não espera os nomes das pessoas; as outras seções, sim.
    if (atual !== "visao") await vemGente;
    if (vez !== vezCarga) return;
    Object.assign(D, N, { mediaNeg, pessoas: gente, carregadoEm: Date.now() }); C.espera = { ...C.espera, listas: false };
    // Já fica guardado: quem sai antes dos totais abre com as listas na próxima.
    guardarCopia(COPIA, JSON.stringify({ uid: C.eu.uid, papel: C.papel, parcial, totais: null }));
    contadores(); entrar(); desenhado = retrato(); equipeAoVivo();
  }
  await vemGente;
  const T = await vemTotais;
  if (vez !== vezCarga) return; // outra carga começou depois desta: vale a mais nova
  // Mexeu em alguma coisa enquanto os dados vinham: o que chegou pode ser de antes disso. Lê de novo.
  if (!copia && !mostrar && desenhado && mexeu > comeco && !releu) { releu = true; const d = desenhado; await new Promise((r) => setTimeout(r, 1500)); return vez === vezCarga && d === desenhado ? carregar(false) : undefined; }
  const faltava = C.espera; C.espera = copia && !copia.totais ? { totais: true } : null;
  if (porPartes) Object.assign(D, T); /* as listas já estão na tela e podem ter mudado por um toque */ else Object.assign(D, N, T, { pessoas: gente, carregadoEm: Date.now() });
  if (!copia) guardarCopia(COPIA, JSON.stringify({ uid: C.eu.uid, papel: C.papel, parcial, totais: T }));
  if (copia) { contadores(); irPara(atual); desenhado = retrato(); return; }
  $("atualizado").textContent = `Atualizado às ${new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
  contadores();
  if (faltava) { const d = desenhado; desenhado = ""; trocarCopia(d); } else if (mostrar) { desenhado = ""; irPara(atual); } else if (desenhado) { const d = desenhado; desenhado = ""; trocarCopia(d); }
}

(async function iniciar() {
  for (let i = 0; i < 100 && (!window.firebaseAuth || !window.firebaseDb); i++) await new Promise((r) => setTimeout(r, 50));
  if (!window.firebaseAuth) { document.body.textContent = "Não foi possível conectar."; return; }
  const [A, F] = await Promise.all([
    import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js"),
    import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js")
  ]);
  C.fb = { ...F, db: window.firebaseDb }; C.A = A;
  const usuario = await new Promise((ok) => { const parar = A.onAuthStateChanged(window.firebaseAuth, (u) => { parar(); ok(u); }); });
  if (!usuario) { if (window.__hfIrLogin) { window.__hfIrLogin(); return; } location.replace("login.html?redirect=" + encodeURIComponent("admin.html")); return; }
  C.eu = usuario;
  let eAdmin = false, ficha = null;
  try { const s = await F.getDoc(F.doc(C.fb.db, "admins", usuario.uid)); eAdmin = s.exists(); ficha = s.exists() ? s.data() : null; } catch {}
  if (!eAdmin) {
    $("bloqueio").hidden = false; $("bloqueioId").hidden = false; $("meuUid").textContent = usuario.uid;
    $("bloqueioTxt").textContent = `Você entrou como ${usuario.email || usuario.displayName || "usuário"}, que não está na equipe.`;
    return;
  }
  C.nome = ficha?.nome || usuario.displayName || usuario.email || "Equipe";
  C.papel = PAPEIS[ficha?.papel] ? ficha.papel : "suporte";
  C.tarefas = [];
  document.body.dataset.papel = C.papel;
  document.querySelectorAll("[data-so-dono]").forEach((b) => { b.hidden = !pode("dono"); });
  const mp = $("meuPapel"); if (mp) { mp.textContent = PAPEIS[C.papel]; mp.hidden = false; }
  C.irPara = irPara;
  C.contadores = contadores;
  C.recarregar = (mostrar) => carregar(mostrar);
  $("app").hidden = false;
  // Itens com muitos botões: a ação principal à vista e o resto no ⋯.
  new MutationObserver(() => $("principal").querySelectorAll(".ad-item > .ad-acoes:not([data-enxuto])").forEach(enxugar)).observe($("principal"), { childList: true, subtree: true });
  document.querySelectorAll(".ad-nav[data-secao]").forEach((b) => b.addEventListener("click", () => irPara(b.dataset.secao)));
  $("equipeOnline").addEventListener("click", () => irPara("equipe"));
  // Menu lateral (celular): abre com fundo escuro, trava a página de trás (a rolagem fica no menu) e
  // fecha ao tocar fora.
  $("btMenu").addEventListener("click", () => menuLateral(!$("lateral").classList.contains("aberta")));
  $("btAjuda").addEventListener("click", () => abrirAjuda(atual));
  $("btAtualizar").addEventListener("click", async () => { await carregar(true); toast("Dados atualizados"); });
  // Celular: a lupa abre o campo de busca por cima da barra; o × (ou Esc) fecha.
  const topoBusca = document.querySelector(".ad-topo");
  const fecharBusca = () => { topoBusca.classList.remove("buscando"); $("buscaGlobal").blur(); };
  $("btBuscaCel").addEventListener("click", () => { topoBusca.classList.add("buscando"); $("buscaGlobal").placeholder = "Nome, @, e-mail, telefone ou ID"; $("buscaGlobal").focus(); });
  $("btBuscaFechar").addEventListener("click", (e) => { e.preventDefault(); $("buscaGlobal").value = ""; fecharBusca(); });
  $("buscaGlobal").addEventListener("keydown", (e) => { if (e.key === "Escape") fecharBusca(); });
  $("buscaGlobal").addEventListener("blur", () => setTimeout(() => { if (!$("buscaGlobal").value.trim() && document.activeElement !== $("buscaGlobal")) topoBusca.classList.remove("buscando"); }, 150));
  let tempo; $("buscaGlobal").addEventListener("input", (e) => { clearTimeout(tempo); const t = e.target.value; tempo = setTimeout(() => { if (t.trim()) irPara("usuarios", t.trim()); }, 300); });
  atual = (location.hash.slice(1) || "visao");
  const c = await lerCopia(COPIA, (x) => x, 7 * 864e5);
  if (c?.uid === usuario.uid && c.papel === C.papel) {
    C.daCopia = true;
    try { await carregar(false, c); } catch (e) { console.warn("Cópia do painel:", e); desenhado = ""; } finally { C.daCopia = false; }
  }
  const ja = !!desenhado; if (ja) equipeAoVivo();
  await carregar(!ja);
  if (CONFERIR) conferirDocumento(CONFERIR.slice(0, 16));
  marcarEntrada();
})();

// Primeira entrada do dia no painel vai para o registro (o histórico de cada pessoa começa por ela).
function marcarEntrada() {
  const dia = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10), chave = `hf-painel-entrou-${C.eu.uid}`;
  try { if (localStorage.getItem(chave) === dia) return; localStorage.setItem(chave, dia); } catch {}
  registrar("entrou", "", `Papel: ${PAPEIS[C.papel] || C.papel}`);
}

function menuLateral(abrir) {
  const lat = $("lateral");
  lat.classList.toggle("aberta", abrir);
  document.documentElement.classList.toggle("ad-menu-aberto", abrir);
  let fundo = document.querySelector(".ad-menu-fundo");
  if (abrir && !fundo && matchMedia("(max-width: 900px)").matches) { fundo = document.createElement("div"); fundo.className = "ad-menu-fundo"; fundo.addEventListener("click", () => menuLateral(false)); document.body.appendChild(fundo); }
  if (!abrir) fundo?.remove();
}
