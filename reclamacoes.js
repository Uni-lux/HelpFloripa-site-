// =====================================================
// Reclamações do Help Floripa
// - Dois tipos de reclamação aparecem aqui:
//   1) aberta pelo cliente (queixas/{negocio}_{cliente}): motivo, relato e foto;
//      o negócio tem 7 dias para responder ("Sem resposta" depois disso);
//   2) avaliação com 1 ou 2 estrelas dada a um perfil de negócio (modelo antigo, continua valendo).
// - Botão "Abrir reclamação": escolhe um negócio com quem a pessoa conversou no chat.
// - Quem recebeu responde publicamente (reclamacoes/{id da avaliação}) e o
//   cliente que reclamou marca como resolvida.
// - Painel de cada pessoa (?pessoa=uid): reclamações recebidas e enviadas.
// - Sempre com o nome da pessoa, nunca "o negócio".
// =====================================================
import { fotoSegura, conferirEmail, emailPendente, MSG_EMAIL } from "./seguranca.js?v=8";
import { lerResumos } from "./avaliacoes.js?v=36";
import { abrirQueixa, responderQueixa, resolverQueixa, semResposta, MOTIVOS, PRAZO_DIAS } from "./queixas.js?v=59";
import { NOMES_TIPO, PAGINA_TIPO } from "./vitrine.js?v=189";
import { docsComValidade, docsPorIds, buscarDeNovo } from "./leituras.js?v=10";
import { semPausados } from "./planos-base.js?v=18";
import { chamarFuncao } from "./funcoes.js?v=9";
import { lerLocal, noLocal, aoMudarLocal } from "./local-escolhido.js?v=3";

import { palavraChave, combina } from "./busca.js?v=1";
import { lerCopia, guardarCopia, textoDaCopia } from "./copia-lista.js?v=1";
import { ligarTelaNativa } from "./tela-nativa.js?v=25";
import { ligarQuadro, casca } from "./quadro-rede.js?v=7";
import { ligarPuxar } from "./puxar-atualizar.js?v=32";

const $ = (id) => document.getElementById(id);
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const ms = (ts) => ts?.toMillis?.() ?? 0;
const data = (ts) => { const d = ts?.toDate?.(); return d ? d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" }) : ""; };
const dataCurta = (ts) => { const d = ts?.toDate?.(); return d ? d.toLocaleDateString("pt-BR", { day: "numeric", month: "short", ...(d.getFullYear() !== new Date().getFullYear() && { year: "numeric" }) }).replace(/\./g, "").replace(/ de /g, " ") : ""; };
const iniciais = (n) => { const p = String(n || "?").trim().split(/\s+/); return ((p[0]?.[0] || "?") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase(); };
const primeiro = (n) => String(n || "").trim().split(/\s+/)[0] || "";
const COR = { servicos: "var(--c-servicos)", delivery: "var(--c-delivery)", lojinha: "var(--c-lojinha)", imoveis: "var(--c-imoveis)", saude: "#0fb5a6", automotivo: "#f5b301" };
const nomeClasse = (t) => (t === "lojinha" ? "Shopping" : NOMES_TIPO[t] || "Perfil");
const ROTULO = { pendente: "Aguardando", respondida: "Respondida", resolvida: "Resolvida" };
const CLASSE_ST = { pendente: "pend", respondida: "resp", resolvida: "resolv" };
const POR_PAGINA = 18;
const url = new URLSearchParams(location.search);

let fb = null, eu = null, telaApp = null;
let entrou; const comFirebase = new Promise((ok) => { entrou = ok; }); // a lista guardada aparece antes de o Firebase abrir
let todas = [];                 // reclamações carregadas
const respostas = new Map();    // id da avaliação -> resposta
const negocios = new Map();     // negocioId -> dados
const pessoas = new Map();      // uid -> perfil público
let aba = "todas", classe = "todas", termo = "", limite = POR_PAGINA;
let pessoa = "", lado = "recebidas";
let negocioSo = "";            // no perfil: só as reclamações deste negócio
const negociosDe = new Map();   // uid -> { lista, notas } (os negócios no ar da pessoa)

function toast(t) {
  if (telaApp?.cobre()) { window.__hfTelaApp.aviso(t); return; }
  const d = el("div", "vt-toast", String(t ?? "").replace(/(R\$|\d)\s+(?=\S)/g, "$1\u00a0"));
  Object.assign(d.style, { position: "fixed", left: "50%", bottom: "24px", transform: "translateX(-50%)", zIndex: 9300, padding: "12px 18px", borderRadius: "12px", background: "var(--text)", color: "var(--panel)", fontWeight: 700, maxWidth: "min(calc(100% - 32px), 440px)", width: "max-content", textAlign: "center", lineHeight: 1.35, textWrap: "balance" });
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 3200);
}
const tipoDe = (r) => negocios.get(r.negocioId)?.tipo || String(r.negocioId || "").split("_").pop();
const estado = (r) => { const s = respostas.get(r.id); return s?.resolvido ? "resolvida" : s?.texto ? "respondida" : "pendente"; };
const ehQueixa = (r) => r.origem === "queixa";
const atrasada = (r) => ehQueixa(r) && semResposta(r.dados);

// ---------- quem é quem ----------
function alvo(r) {
  const p = pessoas.get(r.alvoId) || {}, n = negocios.get(r.negocioId) || {};
  const nome = p.nome || n.nome || (p.excluido ? "Ex-usuário" : "Usuário");
  const perfil = n.nome && n.nome.trim().toLowerCase() !== nome.trim().toLowerCase() ? n.nome : "";
  return { uid: r.alvoId, nome, perfil, foto: fotoSegura(p.fotoPerfil) || fotoSegura(n.foto), nick: p.nickname || "", cidade: p.cidade || n.cidade || "" };
}
function autor(r) {
  const p = pessoas.get(r.autorId) || {};
  return { uid: r.autorId, nome: p.excluido ? "Ex-usuário" : (p.nome || r.autorNome || "Cliente"), foto: fotoSegura(p.fotoPerfil) || fotoSegura(r.autorFoto), nick: p.nickname || "", cidade: p.cidade || "" };
}
function dadosPessoa(uid) {
  const p = pessoas.get(uid);
  if (p) return { uid, excluido: !!p.excluido, verificado: p.verificado === true, desde: p.criadoEm, nome: p.nome || (p.excluido ? "Ex-usuário" : "Usuário"), foto: fotoSegura(p.fotoPerfil), nick: p.nickname || "", cidade: p.cidade || "" };
  const r = todas.find((x) => x.alvoId === uid);
  if (r) return alvo(r);
  const r2 = todas.find((x) => x.autorId === uid);
  if (r2) return autor(r2);
  if (uid === eu?.uid) return { uid, nome: eu.displayName || "Você", foto: fotoSegura(eu.photoURL), nick: "", cidade: "" };
  return { uid, nome: "Usuário", foto: "", nick: "", cidade: "" };
}
const eh = (uid) => uid === eu?.uid;
const chamar = (p) => (eh(p.uid) ? "Você" : p.nome);
function avatar(p, cls = "av") {
  const a = el("span", cls);
  if (p.foto) { const i = document.createElement("img"); i.src = p.foto; i.alt = ""; i.loading = "lazy"; a.appendChild(i); } else a.textContent = iniciais(p.nome);
  return a;
}
function linkPerfil(uid) { return eh(uid) ? "usuarios.html" : `usuarios.html?perfil=${encodeURIComponent(uid)}`; }
function linkVitrine(r) {
  const t = tipoDe(r);
  return t === "imoveis" || !PAGINA_TIPO[t] ? linkPerfil(r.alvoId) : `${PAGINA_TIPO[t]}?negocio=${encodeURIComponent(r.negocioId)}`;
}

// ---------- carregar ----------
// Nacional: as 100 mais recentes do Brasil (avaliações 1–2 e reclamações abertas), com "Carregar mais" buscando
// as próximas no servidor, e SEMPRE as suas (e as da pessoa do painel) por consulta própria — antes o seu
// painel só via o que estivesse entre as 450 carregadas do país inteiro. Cada lista vale 5 min no aparelho.
// 01/01/2027 (relato do dono: "demorando demais"): lia 100 + 100 de uma vez e só desenhava no fim; nota antiga guarda a foto de quem deu
// dentro dela (até 200 KB cada). Agora abre com a última lista guardada no aparelho; sem ela, as 10 primeiras aparecem assim que chegam.
const V = 5 * 60000, LIM1 = 10, LIM = 30;
const carregadas = new Map();   // id -> reclamação (sem repetir)
const pessoasLidas = new Set(); // uids com as recebidas/enviadas já lidas
let fimAval = null, fimQx = null, temMais = false, ordenado = true;
// As duas coleções vêm em páginas separadas: o que é mais antigo que o fim de uma delas espera a próxima página (senão entraria no meio da lista depois).
const corte = () => Math.max(fimAval ? ms(fimAval.data().criadoEm) : 0, fimQx ? ms(fimQx.data().abertaEm) : 0);

function deQueixa(d) {
  const q = d.data(), id = "q_" + d.id;
  if (q.resposta || q.status === "resolvida") respostas.set(id, { texto: q.resposta || "", criadoEm: q.respondidaEm, resolvido: q.status === "resolvida", resolvidoEm: q.resolvidaEm, autorId: q.alvoId });
  return { id, qid: d.id, origem: "queixa", dados: q, negocioId: q.negocioId, alvoId: q.alvoId, autorId: q.autorId, autorNome: q.autorNome, nota: 0, comentario: q.texto, motivo: q.motivo, foto: q.foto, criadoEm: q.abertaEm || q.criadoEm };
}
const deAval = (d) => ({ id: d.id, ...d.data() });
const baixa = (r) => r.tipo === "negocio" && (r.nota === 1 || r.nota === 2);

// Respostas, negócios e perfis só do que ainda não foi lido, em lote (30 por consulta).
async function completar(novas, tudo = false) {
  const falta = (mapa, id) => id && (tudo || !mapa.has(id));
  const idsAval = novas.filter((r) => r.origem !== "queixa" && falta(respostas, r.id)).map((r) => r.id);
  const ids = [...new Set(novas.map((r) => r.negocioId).filter((id) => falta(negocios, id)))];
  const uids = [...new Set([...novas.flatMap((r) => [r.alvoId, r.autorId]), pessoa, eu.uid].filter((u) => falta(pessoas, u)))];
  const [resp, negs, perfs] = await Promise.all([
    docsPorIds(fb, "reclamacoes", idsAval, 60000).catch(() => new Map()),
    docsPorIds(fb, "negocios", ids, 30 * 60000).catch(() => null),
    docsPorIds(fb, "perfis_publicos", uids, 10 * 60000).catch(() => null)
  ]);
  resp.forEach((d, id) => { if (d) respostas.set(id, d); else respostas.delete(id); });
  if (negs) ids.forEach((id) => { const n = negs.get(id); negocios.set(id, n ? { id, ...n } : { id, tipo: id.split("_").pop() }); });
  if (perfs) uids.forEach((u) => pessoas.set(u, perfs.get(u) || { excluido: true })); // sem perfil público = conta excluída
}
function juntar(lista) {
  const novas = lista.filter((r) => r && !carregadas.has(r.id));
  novas.forEach((r) => carregadas.set(r.id, r));
  todas = [...carregadas.values()].sort((a, b) => ms(b.criadoEm) - ms(a.criadoEm));
  return novas;
}

// Página do Brasil (a 1ª ou as seguintes, a partir de onde parou).
// Sem internet a busca vem vazia da cópia do aparelho: "não tem reclamações" só com a resposta do servidor (é o que a
// pessoa consulta antes de contratar).
const incertas = new Set(); // "" = Brasil; uid = a pessoa
const semServidor = (s) => s.falhou || (!s.docs.length && !!s.metadata?.fromCache);
async function paginaBrasil(lim = LIM) {
  const col = fb.collection(fb.db, "avaliacoes"), qcol = fb.collection(fb.db, "queixas");
  const seguinte = !!(fimAval || fimQx);
  const qAval = [fb.where("tipo", "==", "negocio"), fb.where("nota", "in", [1, 2]), fb.orderBy("criadoEm", "desc")];
  const qQx = [fb.orderBy("abertaEm", "desc")];
  let av, qx;
  try {
    [av, qx] = await Promise.all([
      seguinte ? (fimAval ? fb.getDocs(fb.query(col, ...qAval, fb.startAfter(fimAval), fb.limit(lim))) : { docs: [] })
        : docsComValidade(fb, "recl-av" + lim, fb.query(col, ...qAval, fb.limit(lim)), V),
      seguinte ? (fimQx ? fb.getDocs(fb.query(qcol, ...qQx, fb.startAfter(fimQx), fb.limit(lim))) : { docs: [] })
        : docsComValidade(fb, "recl-qx" + lim, fb.query(qcol, ...qQx, fb.limit(lim)), V).catch(() => fb.getDocs(fb.query(qcol, fb.limit(lim)))).catch(() => ({ docs: [] }))
    ]);
  } catch (e) {
    // Sem o índice (tipo + nota + criadoEm) ainda criado: as de antes, sem ordem e sem "carregar mais".
    if (seguinte) throw e;
    console.warn("[Reclamações] sem o índice, lendo sem ordem:", e?.code || e);
    ordenado = false;
    const [n1, n2, q] = await Promise.all([
      docsComValidade(fb, "recl-n1", fb.query(col, fb.where("tipo", "==", "negocio"), fb.where("nota", "==", 1), fb.limit(60)), V),
      docsComValidade(fb, "recl-n2", fb.query(col, fb.where("tipo", "==", "negocio"), fb.where("nota", "==", 2), fb.limit(60)), V),
      docsComValidade(fb, "recl-qx", fb.query(qcol, ...qQx, fb.limit(60)), V).catch(() => ({ docs: [] }))
    ]);
    av = { docs: [...n1.docs, ...n2.docs], incerto: semServidor(n1) && semServidor(n2) }; qx = q;
  }
  if (!seguinte) { if (semServidor(av) || av.incerto) incertas.add(""); else incertas.delete(""); }
  if (ordenado) {
    fimAval = av.docs.length === lim ? av.docs[av.docs.length - 1] : null;
    fimQx = qx.docs.length === lim ? qx.docs[qx.docs.length - 1] : null;
    temMais = !!(fimAval || fimQx);
  }
  return [...av.docs.map(deAval), ...qx.docs.map(deQueixa)];
}

// Recebidas e enviadas de uma pessoa (com igualdade e "in", sem índice composto).
async function daPessoa(uid) {
  if (!uid || pessoasLidas.has(uid)) return [];
  pessoasLidas.add(uid);
  const col = fb.collection(fb.db, "avaliacoes"), qcol = fb.collection(fb.db, "queixas");
  const ler = (k, q) => docsComValidade(fb, `recl-${k}-${uid}`, q, V).catch(() => ({ docs: [], falhou: true }));
  const [ar, ae, qr, qe] = await Promise.all([
    ler("ar", fb.query(col, fb.where("alvoId", "==", uid), fb.where("nota", "in", [1, 2]), fb.limit(200))),
    ler("ae", fb.query(col, fb.where("autorId", "==", uid), fb.where("nota", "in", [1, 2]), fb.limit(200))),
    ler("qr", fb.query(qcol, fb.where("alvoId", "==", uid), fb.limit(200))),
    ler("qe", fb.query(qcol, fb.where("autorId", "==", uid), fb.limit(200)))
  ]);
  // Alguma das quatro sem resposta: fica marcada e a próxima abertura lê de novo.
  if ([ar, ae, qr, qe].some(semServidor)) { incertas.add(uid); pessoasLidas.delete(uid); } else incertas.delete(uid);
  return [...[...ar.docs, ...ae.docs].map(deAval).filter(baixa), ...[...qr.docs, ...qe.docs].map(deQueixa)];
}

// ---------- nível nacional (02/01/2027, reclamacoes-indice.js) ----------
// Com o índice do servidor pronto (notas/rec_estado), cada filtro é uma pergunta ao país todo, os números da pessoa vêm
// somados (notas/rec_{uid}) e as abas contam no servidor. Sem ele (ou sem os índices do banco), vale o jeito de cima.
let novo = false, semIndice = false;
const listas = new Map();     // chave do filtro -> { ids, fimA, fimQ, mais, lim }
const sumarios = new Map();   // uid -> { r, e, atras }
const contagens = new Map();  // LUGAR|AREA -> { pendente, respondida, resolvida, resp, em }
const lugarChave = () => { const f = localDoSite(); return onde === "estado" && f.uf ? f.uf : onde === "cidade" && f.cidadeIbge ? "c" + Number(f.cidadeIbge) : "br"; };
const escopo = () => `${lugarChave()}|${classe === "todas" ? "" : classe}`;
const sitAba = () => (aba === "todas" ? "" : aba);
const chaveAtual = () => (!pessoa ? `${escopo()}|${sitAba()}` : lado === "enviadas" ? `e:${pessoa}||${sitAba()}` : `r:${pessoa}|${negocioSo}|${sitAba()}`);
const consulta = (col, campo, valor, ...mais) => fb.query(fb.collection(fb.db, col), fb.where(campo, "array-contains", valor), fb.orderBy("rec.em", "desc"), ...mais);
// Próxima página das duas coleções juntas. Devolve as reclamações (ainda sem nomes e respostas).
async function pagina(L, campo, valor, lim, apelido = "") {
  const ler = (col, fim, k) => (L.lida && !L[fim] ? { docs: [] } : L.lida ? fb.getDocs(consulta(col, campo, valor, fb.startAfter(L[fim]), fb.limit(lim)))
    : apelido ? docsComValidade(fb, `recl2-${k}-${lim}-${apelido}`, consulta(col, campo, valor, fb.limit(lim)), V) : fb.getDocs(consulta(col, campo, valor, fb.limit(lim))));
  const [av, qx] = await Promise.all([ler("avaliacoes", "fimA", "a"), ler("queixas", "fimQ", "q")]);
  if (!L.lida && semServidor(av) && semServidor(qx)) L.incerta = true;
  for (const [s, fim] of [[av, "fimA"], [qx, "fimQ"]]) if (!L.lida || L[fim]) L[fim] = s.docs.length === lim ? s.docs[s.docs.length - 1] : null;
  L.lida = true; L.mais = !!(L.fimA || L.fimQ);
  const l = [...av.docs.map(deAval), ...qx.docs.map(deQueixa)]; l.forEach((r) => { if (!L.ids.includes(r.id)) L.ids.push(r.id); });
  return l;
}
const novaLista = () => ({ ids: [], fimA: null, fimQ: null, mais: false, lida: false });
// Uma coleção pode ter chegado mais longe no tempo que a outra: o que passa do fim dela espera a próxima página.
const visiveis = (L) => { const c = Math.max(L.corte || 0, L.fimA ? ms(L.fimA.data().rec?.em) : 0, L.fimQ ? ms(L.fimQ.data().rec?.em) : 0); return L.ids.map((id) => carregadas.get(id)).filter((r) => r && ms(r.criadoEm) >= c).sort((a, b) => ms(b.criadoEm) - ms(a.criadoEm)); };
async function aprender(l, tudo) { await insistir(() => completar(l, tudo)); l.forEach((r) => carregadas.set(r.id, r)); juntar([]); }
async function lerLista(k, lim = LIM1) {
  let L; const l = await insistir(() => { L = novaLista(); return pagina(L, "rec.f", k, lim, k); });
  await aprender(l, true); listas.set(k, L); if (L.incerta) incertas.add("l:" + k); else incertas.delete("l:" + k);
}
// A lista maior já veio inteira (poucas reclamações): o recorte sai dela na hora, sem ir ao servidor.
function recortar() {
  const k = chaveAtual(); if (listas.has(k)) return;
  for (const m of pessoa ? [k.replace(/\|[^|]*$/, "|"), k.replace(/\|.*$/, "||")] : [`${escopo()}|`, "br||"]) {
    const M = listas.get(m); if (!M?.lida || M.mais || M.daCopia || incertas.has("l:" + m)) continue;
    listas.set(k, { ...novaLista(), lida: true, ids: M.ids.filter((id) => { const r = carregadas.get(id); return (r?.rec || r?.dados?.rec)?.f?.includes(k); }) }); return;
  }
}
const pedindo = new Set();
function pedirLista(k = chaveAtual()) {
  if (pedindo.has(k) || !fb) return; pedindo.add(k);
  lerLista(k).catch((e) => { console.warn("[Reclamações]", e?.code || e); if (!faltaIndice(e)) { incertas.add("l:" + k); listas.set(k, { ...novaLista(), lida: true }); } })
    .then(() => { pedindo.delete(k); if (chaveAtual() === k) pintar(); });
}
// Índice do banco ainda não criado: volta ao jeito antigo até a próxima abertura.
function faltaIndice(e) { if (e?.code !== "failed-precondition" || !novo) return false; novo = false; semIndice = true; carregadas.clear(); listas.clear(); prontas.clear(); leuBrasil = false; carregar(); return true; }
async function verEstado() {
  if (semIndice) { novo = false; return; }
  const antes = novo, m = await docsPorIds(fb, "notas", ["rec_estado"], 10 * 60000).catch(() => null), e = m?.get("rec_estado");
  novo = m ? e?.pronto === true : antes;
  if (novo !== antes) { listas.clear(); sumarios.clear(); contagens.clear(); prontas.clear(); carregadas.clear(); todas = []; leuBrasil = false; }
}
async function lerSumario(uid) {
  const m = await docsPorIds(fb, "notas", ["rec_" + uid], V), s = m.get("rec_" + uid) || {};
  let atras = 0;
  if (s.r?.pendente) atras = await fb.getCountFromServer(fb.query(fb.collection(fb.db, "queixas"), fb.where("rec.f", "array-contains", `r:${uid}||pendente`), fb.where("rec.em", "<", new Date(Date.now() - PRAZO_DIAS * 864e5)))).then((x) => x.data().count).catch((e) => { if (e?.code === "failed-precondition") throw e; return 0; });
  sumarios.set(uid, { r: s.r || {}, e: s.e || {}, atras });
}
let contando = "";
async function contar(forcar) {
  const k = escopo(); if (pessoa || !fb || contando === k) return;
  if (!contagens.size) try { Object.entries(JSON.parse(localStorage.getItem("hf-recl-cont") || "{}")).forEach(([c, v]) => contagens.set(c, v)); } catch {}
  const g = contagens.get(k); if (g && !forcar && Date.now() - g.em < 10 * 60000) return;
  contando = k;
  try {
    const c = { em: Date.now() };
    await Promise.all(["pendente", "respondida", "resolvida", "resp"].map(async (s) => {
      const [a, q] = await Promise.all(["avaliacoes", "queixas"].map((col) => fb.getCountFromServer(fb.query(fb.collection(fb.db, col), fb.where("rec.f", "array-contains", `${k}|${s}`)))));
      c[s] = a.data().count + q.data().count;
    }));
    contagens.set(k, c);
    try { localStorage.setItem("hf-recl-cont", JSON.stringify(Object.fromEntries([...contagens].sort((a, b) => b[1].em - a[1].em).slice(0, 20)))); } catch {}
  } catch (e) { console.warn("[Reclamações] contagem:", e?.code || e); }
  contando = ""; if (escopo() === k) pintar(); else contar();
}
// Os números de uma pessoa, da soma do servidor ou (jeito antigo) da lista.
const comPct = (n) => { n.pct = n.total ? Math.round((n.resp / n.total) * 100) : 0; n.pctTx = n.total ? `${n.pct}%` : "–"; return n; };
const daSoma = (s = {}, atras = 0) => comPct({ total: s.n || 0, resp: s.resp || 0, resolvida: s.resolvida || 0, respondida: s.respondida || 0, pendente: s.pendente || 0, atras });
const recebidasN = (uid) => (novo ? daSoma(sumarios.get(uid)?.r, sumarios.get(uid)?.atras) : numeros(recebidasDe(uid)));
const enviadasN = (uid) => (novo ? daSoma(sumarios.get(uid)?.e) : numeros(enviadasDe(uid)));
function meioDaSoma(t = {}) {
  const l = Object.entries(t).map(([k, q]) => [k, q, (k[0] === "h" ? 1 : 24) * Number(k.slice(1))]).sort((a, b) => a[2] - b[2]), n = l.reduce((s, x) => s + x[1], 0);
  let falta = Math.floor((n - 1) / 2) + 1, k = ""; for (const x of l) { falta -= x[1]; if (falta <= 0) { k = x[0]; break; } }
  return !k ? "–" : k === "h0" ? "menos de 1 h" : k[0] === "h" ? `${k.slice(1)} h` : plural(Number(k.slice(1)), "dia", "dias");
}
async function carregarNovo(vez) {
  const copia = carregadas.size > 0; let falhou = null;
  negociosDe.clear(); pedindo.clear(); contar(copia);
  const k = chaveAtual(), antigas = [...listas.keys()].filter((x) => x !== k);
  const umaPessoa = async (uid) => { if (!uid) return; await Promise.all([insistir(() => lerSumario(uid)), insistir(() => completar([], true)), uid === pessoa ? insistir(() => lerNegociosDe(uid)) : null]); incertas.delete(uid); prontas.add(uid); if (vez === vezCarga) pintar(); };
  await Promise.all([lerLista(k, pessoa ? LIM : copia ? LIM : LIM1).then(() => { leuBrasil = true; if (vez === vezCarga) pintar(); }), umaPessoa(eu.uid), pessoa !== eu.uid ? umaPessoa(pessoa) : null].map((p) => p?.catch?.((e) => { falhou = e; })));
  if (vez !== vezCarga) return;
  antigas.forEach((x) => listas.delete(x));
  if (falhou) {
    console.warn("[Reclamações]", falhou?.code || falhou); if (faltaIndice(falhou)) return;
    leuBrasil = true; if (!listas.has(k)) { incertas.add("l:" + k); listas.set(k, { ...novaLista(), lida: true }); } if (pessoa && !prontas.has(pessoa)) { prontas.add(pessoa); incertas.add(pessoa); }
    pintar(); return;
  }
  pintar(); guardar();
}

const prazo = (p, t) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("demorou")), t))]);
// Leitura que não volta (várias abas abertas dividem a cópia do Firebase e às vezes a principal nunca responde): religa a conexão e pede de novo.
async function insistir(fn) {
  for (let i = 0; ; i++) {
    try { return await prazo(fn(), i ? 14000 : 7000); }
    catch (e) {
      console.warn("[Reclamações]", e?.message || e); if (i > 1 || e?.code === "failed-precondition") throw e;
      if (e?.message === "demorou") try { window.__hfReconectar?.("Reclamações sem resposta"); } catch {}
      await new Promise((ok) => setTimeout(ok, i ? 2500 : 500));
    }
  }
}
// "Brasil" e a pessoa chegam separados, e cada um aparece assim que chega.
let leuBrasil = false, vezCarga = 0;
const prontas = new Set(); // pessoas com tudo na tela
async function carregar() {
  const vez = ++vezCarga; await insistir(verEstado).catch(() => {}); if (vez !== vezCarga) return;
  if (novo) return carregarNovo(vez);
  const copia = carregadas.size > 0, antes = new Set(carregadas.keys()), vistas = new Set(); let falhou = null;
  pessoasLidas.clear(); negociosDe.clear(); fimAval = fimQx = null; temMais = false; ordenado = true;
  const chegou = async (lista) => {
    await insistir(() => completar(lista, true)); if (vez !== vezCarga) return;
    lista.forEach((r) => { vistas.add(r.id); carregadas.set(r.id, r); }); juntar([]);
  };
  const daVez = async (uid) => { if (!uid) return; const [l] = await insistir(() => { pessoasLidas.delete(uid); return Promise.all([daPessoa(uid), uid === pessoa ? lerNegociosDe(uid) : null]); }); await chegou(l); prontas.add(uid); if (vez === vezCarga && !copia) pintar(); };
  await Promise.all([
    insistir(() => { fimAval = fimQx = null; return paginaBrasil(copia ? LIM : LIM1); }).then(chegou).then(() => { leuBrasil = true; if (vez === vezCarga && !copia) pintar(); }),
    daVez(eu.uid), pessoa !== eu.uid ? daVez(pessoa) : lerNegociosDe(pessoa)
  ].map((p) => p?.catch?.((e) => { falhou = e; })));
  if (vez !== vezCarga) return;
  if (falhou) { if (!leuBrasil) incertas.add(""); leuBrasil = true; if (pessoa && !prontas.has(pessoa)) { prontas.add(pessoa); incertas.add(pessoa); } pintar(); return; } // fica o que já estava na tela
  antes.forEach((id) => { if (!vistas.has(id)) carregadas.delete(id); }); juntar([]);
  pintar(); guardar(); contarNoSite(); encher();
}
async function carregarMais() {
  const novas = await insistir(() => paginaBrasil());
  await completar(novas); juntar(novas);
}
// Situação ou lugar com pouca coisa entre as que já vieram: busca mais algumas páginas sozinha.
let enchendo = false;
async function encher(lista = filtradas, teto = 3) {
  if (novo || enchendo || pessoa) return; enchendo = true;
  try { for (let i = 0; i < teto && temMais && !pessoa && lista().length < 8; i++) { await carregarMais(); pintar(); } } catch (e) { console.warn(e); }
  enchendo = false;
}

// ---------- a última lista, guardada no aparelho ----------
const COPIA = "reclamacoes", dataCopia = (seconds, nanoseconds) => ({ seconds, nanoseconds, toMillis: () => seconds * 1000 + Math.floor(nanoseconds / 1e6), toDate() { return new Date(this.toMillis()); } });
// Só o que a tela usa, e sem as fotos que vêm dentro do texto.
const escolher = (o, ks) => Object.fromEntries(ks.filter((k) => o?.[k] !== undefined && !(typeof o[k] === "string" && o[k].startsWith("data:") && o[k].length > 60000)).map((k) => [k, o[k]]));
function guardar() {
  const br = listas.get("br||"); if (novo && !br) return;
  const l = novo ? visiveis(br).slice(0, 40) : todas.filter((r, i) => i < 40 || r.alvoId === eu.uid || r.autorId === eu.uid).slice(0, 120), ids = new Set(l.map((r) => r.id)), us = new Set([eu.uid, ...l.flatMap((r) => [r.alvoId, r.autorId])]), ns = new Set(l.map((r) => r.negocioId));
  const rs = l.map((r) => ({ ...escolher(r, ["id", "qid", "origem", "tipo", "negocioId", "alvoId", "autorId", "autorNome", "nota", "comentario", "motivo", "criadoEm"]), ...(r.dados && { dados: escolher(r.dados, ["status", "abertaEm", "criadoEm", "aberturas", "resposta", "respondidaEm", "resolvidaEm"]) }) }));
  guardarCopia(COPIA, textoDaCopia({ uid: eu.uid, novo, soma: novo ? sumarios.get(eu.uid) : undefined, corte: novo ? (br.mais ? ms(l.at(-1)?.criadoEm) : 0) : corte(), negs: negociosDe.get(eu.uid) && { lista: negociosDe.get(eu.uid).lista.map((n) => escolher(n, ["id", "tipo", "nome", "foto"])), notas: { ...negociosDe.get(eu.uid).notas } }, r: rs, s: [...respostas].filter(([id]) => ids.has(id)), n: [...negocios].filter(([id]) => ns.has(id)).map(([id, n]) => [id, escolher(n, ["id", "tipo", "nome", "foto", "cidade", "uf", "cidadeIbge"])]), p: [...pessoas].filter(([id]) => us.has(id)).map(([id, p]) => [id, escolher(p, ["nome", "nickname", "fotoPerfil", "cidade", "uf", "cidadeIbge", "verificado", "criadoEm", "excluido"])]) }));
}
let corteCopia = 0;
async function abrirCopia() {
  const c = await lerCopia(COPIA, dataCopia); if (!c || eu || carregadas.size) return;
  eu = { uid: c.uid, daCopia: true }; corteCopia = c.corte || 0;
  c.s.forEach(([k, v]) => respostas.set(k, v)); c.n.forEach(([k, v]) => negocios.set(k, v)); c.p.forEach(([k, v]) => pessoas.set(k, v)); prontas.add(c.uid); if (c.negs) negociosDe.set(c.uid, c.negs);
  juntar(c.r); leuBrasil = true;
  if (c.novo) { novo = true; listas.set("br||", { ...novaLista(), lida: true, daCopia: true, corte: corteCopia, ids: c.r.map((r) => r.id) }); if (c.soma) sumarios.set(c.uid, c.soma); else prontas.delete(c.uid); }
  lerEndereco(); pintar(); window.__hfTelaPronta = true;
}
const faltaLer = (uid) => !!uid && !eu?.daCopia && (novo ? !sumarios.has(uid) || !negociosDe.has(uid) : !pessoasLidas.has(uid) || !negociosDe.has(uid));
async function garantirPessoa(uid) {
  await comFirebase;
  if (novo) { await Promise.all([insistir(() => lerSumario(uid)), insistir(() => lerNegociosDe(uid)), insistir(() => completar([]))]); incertas.delete(uid); prontas.add(uid); return; }
  const [lidas] = await insistir(() => Promise.all([daPessoa(uid), lerNegociosDe(uid)]));
  if (lidas.length || !pessoas.has(uid)) await completar(lidas);
  juntar(lidas); prontas.add(uid);
}

// Os negócios no ar da pessoa e a nota de cada um (para o perfil dela aqui).
async function lerNegociosDe(uid) {
  if (!uid || negociosDe.has(uid)) return;
  try {
    const s = await docsComValidade(fb, "recl-neg-" + uid, fb.query(fb.collection(fb.db, "negocios"), fb.where("donoId", "==", uid), fb.limit(12)), V);
    if (semServidor(s)) return;
    const agora = Date.now();
    const lista = await semPausados(fb, s.docs.map((d) => ({ id: d.id, ...d.data() })).filter((n) => n.nome && n.guardado !== true && ms(n.ocultoAte) <= agora));
    const notas = await lerResumos(fb, lista.map((n) => "neg_" + n.id)).catch(() => ({}));
    lista.forEach((n) => negocios.set(n.id, n));
    negociosDe.set(uid, { lista, notas });
  } catch (e) { console.warn("[Reclamações] negócios da pessoa:", e?.code || e); }
}

// Total do site contado no servidor (a lista mostra só as mais recentes). Guardado 10 min no aparelho.
let totalSite = null;
async function contarNoSite() {
  try {
    const g = JSON.parse(localStorage.getItem("hf-recl-total") || "null");
    if (g && Date.now() - g.em < 10 * 60000) { totalSite = g.n; pintarNumeros(); return; }
  } catch {}
  try {
    const [a, q] = await Promise.all([
      fb.getCountFromServer(fb.query(fb.collection(fb.db, "avaliacoes"), fb.where("tipo", "==", "negocio"), fb.where("nota", "in", [1, 2]))),
      fb.getCountFromServer(fb.collection(fb.db, "queixas"))
    ]);
    totalSite = a.data().count + q.data().count;
    try { localStorage.setItem("hf-recl-total", JSON.stringify({ em: Date.now(), n: totalSite })); } catch {}
    pintarNumeros();
  } catch {}
}

// ---------- recortes ----------
const limiteBrasil = () => (eu?.daCopia ? corteCopia : corte());
const recebidasDe = (uid) => todas.filter((r) => r.alvoId === uid);
const enviadasDe = (uid) => todas.filter((r) => r.autorId === uid);
// Onde: Todo o Brasil, o estado ou a cidade escolhida no site (mesmo lugar do Início e das vitrines),
// pelo endereço do negócio que recebeu a reclamação.
let onde = "brasil";
const localDoSite = () => lerLocal() || {};
function noOnde(r) {
  if (onde === "brasil" || pessoa) return true;
  const f = localDoSite(), n = negocios.get(r.negocioId) || {}, p = pessoas.get(r.alvoId) || {};
  const item = n.uf || n.cidade ? n : p;
  return noLocal(item, onde === "estado" ? { uf: f.uf } : f);
}
const doLado = () => (lado === "enviadas" ? enviadasDe(pessoa) : recebidasDe(pessoa));
function base() {
  if (!pessoa) { const c = limiteBrasil(); return todas.filter((r) => ms(r.criadoEm) >= c && noOnde(r)); }
  return negocioSo && lado === "recebidas" ? doLado().filter((r) => r.negocioId === negocioSo) : doLado();
}
function filtradas() {
  if (novo) { const L = listas.get(chaveAtual()); return L ? visiveis(L).filter((r) => aba === "todas" || estado(r) === aba) : []; }
  return base().filter((r) => (aba === "todas" || estado(r) === aba) && (pessoa || classe === "todas" || tipoDe(r) === classe));
}
const semAcento = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
function achadas() {
  if (novo) return busca?.t === termo ? visiveis(busca.L).filter((r) => combina(termo, textoDe(r))) : [];
  return !termo ? [] : base().filter((r) => { const a = alvo(r), b = autor(r); return semAcento([a.nome, a.perfil, b.nome, MOTIVOS[r.motivo], nomeClasse(tipoDe(r)), r.comentario, respostas.get(r.id)?.texto].join(" ")).includes(termo); });
}

// ---------- painéis ----------
function numeros(lista) {
  const n = { total: lista.length, resp: 0, resolvida: 0, respondida: 0, pendente: 0, atras: 0 };
  lista.forEach((r) => { if (respostas.get(r.id)?.texto) n.resp++; n[estado(r)]++; if (atrasada(r)) n.atras++; });
  return comPct(n);
}
function pintarMeuPainel() {
  const p = dadosPessoa(eu.uid), rec = recebidasN(eu.uid), env = enviadasN(eu.uid).total;
  $("mpAv").replaceWith(Object.assign(avatar(p), { id: "mpAv" }));
  $("mpTx").textContent = prontas.has(eu.uid) ? `${plural(rec.total, "recebida", "recebidas")} · ${plural(env, "enviada", "enviadas")}` : "Recebidas e enviadas";
  $("mpEspera").hidden = !rec.pendente;
  $("mpEspera").querySelector("span").textContent = rec.pendente === 1 ? "1 esperando a sua resposta" : `${rec.pendente} esperando a sua resposta`;
  $("meuPainel").hidden = $("capaRec").hidden = !!pessoa;
}

// ---------- perfil da pessoa nas reclamações ----------
const nomeCurto = (n) => { const p = String(n || "").trim().split(/\s+/); return p.length > 2 ? `${p[0]} ${p[p.length - 1]}` : p.join(" "); };
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const SELO = '<svg class="rq-selo" viewBox="0 0 24 24" role="img" aria-label="Perfil verificado"><path d="M12 1.8l2.6 2 3.3-.2 1 3.1 2.7 1.9-1 3.1 1 3.2-2.7 1.9-1 3.1-3.3-.2-2.6 2-2.6-2-3.3.2-1-3.1-2.7-1.9 1-3.2-1-3.1 2.7-1.9 1-3.1 3.3.2z" fill="currentColor"/><path d="M8 12l2.8 2.8L16.2 9.3" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
// Só o que os números dizem, sem nota inventada.
function situacaoDe(n) {
  if (!n.total) return ["ok", "Sem reclamações"];
  if (n.resp + n.resolvida === 0) return n.atras || n.total > n.pendente ? ["ruim", "Não respondeu"] : ["medio", "Ainda não respondeu"];
  if (n.pct === 100) return ["ok", "Responde todas"];
  if (n.pct >= 70) return ["ok", "Responde a maioria"];
  if (n.pct >= 40) return ["medio", "Responde algumas"];
  return ["ruim", "Responde poucas"];
}
// Tempo do meio entre a reclamação e a resposta (uma resposta muito demorada não distorce o número).
function tempoResposta(lista) {
  const t = lista.map((r) => ms(respostas.get(r.id)?.texto && respostas.get(r.id).criadoEm) - ms(r.criadoEm)).filter((x) => x > 0 && x < 400 * 864e5).sort((a, b) => a - b);
  if (!t.length) return "–";
  const m = t[Math.floor((t.length - 1) / 2)], h = m / 36e5;
  return h < 1 ? "menos de 1 h" : h < 24 ? `${Math.round(h)} h` : plural(Math.round(h / 24), "dia", "dias");
}
function bloco(titulo, ...filhos) { const s = el("section", "rq-caixa rq-bloco"); if (titulo) s.appendChild(el("h3", null, titulo)); s.append(...filhos.filter(Boolean)); return s; }
function barraSituacao(n) {
  const partes = [["ok", n.resolvida, "resolvida", "resolvidas"], ["res", n.respondida, "respondida", "respondidas"], ["pend", n.pendente - n.atras, "aguardando", "aguardando"], ["atras", n.atras, "sem resposta", "sem resposta"]].filter(([, q]) => q > 0);
  const c = el("div", "rq-sit"), barra = el("div", "rq-barra"), leg = el("div", "rq-leg");
  barra.setAttribute("aria-hidden", "true");
  partes.forEach(([k, q, um, varios]) => { const i = el("i", k); i.style.flexGrow = q; barra.appendChild(i); const sp = el("span", k); sp.append(el("i"), plural(q, um, varios)); leg.appendChild(sp); });
  c.append(barra, leg);
  return c;
}
// Círculo em desenho (a tela do app repete igual).
function desenhoAnel(pct) {
  const a = Math.min(99.9, pct) / 100 * 2 * Math.PI, x = 50 + 44 * Math.sin(a), y = 50 - 44 * Math.cos(a);
  return `<svg class="rq-volta" viewBox="0 0 100 100" aria-hidden="true"><circle class="f" cx="50" cy="50" r="44"/>${pct ? `<path class="v" d="M 50 6 A 44 44 0 ${pct > 50 ? 1 : 0} 1 ${x.toFixed(2)} ${y.toFixed(2)}"/>` : ""}</svg>`;
}
function resumoRecebidas(p) {
  const soma = novo ? sumarios.get(pessoa)?.r || {} : null, lista = soma ? [] : recebidasDe(pessoa), n = recebidasN(pessoa), [cor, frase] = situacaoDe(n), fora = [];
  if (incertas.has(pessoa) && !n.total) return [];
  // Situação
  const cab = el("div", "rq-rep " + cor), anel = el("div", "rq-anel"), tx = el("div", "tx");
  anel.innerHTML = desenhoAnel(n.total ? n.pct : 100);
  if (n.total) anel.append(el("b", null, n.pctTx), el("small", null, "respondidas")); else anel.insertAdjacentHTML("beforeend", '<svg class="i" aria-hidden="true"><use href="#i-check"/></svg>');
  tx.append(el("strong", null, frase));
  if (n.total) {
    const d = el("dl");
    for (const [k, v] of [["Recebidas", n.total], ["Resolvidas", n.resolvida], ["Tempo de resposta", soma ? meioDaSoma(soma.t) : tempoResposta(lista)]]) { const l = el("div"); l.append(el("dt", null, k), el("dd", null, v)); d.appendChild(l); }
    tx.appendChild(d);
  } else tx.appendChild(el("p", null, p.excluido ? "Esta conta foi encerrada." : "Nenhuma reclamação aberta e nenhuma nota 1 ou 2 até agora."));
  cab.append(anel, tx);
  fora.push(bloco("", cab, n.total ? barraSituacao(n) : null));
  // Motivos
  if (n.total) {
    const conta = new Map(Object.entries(soma?.m || {}).map(([k, q]) => [k === "nota" ? "Nota 1 ou 2" : MOTIVOS[k] || "Outro motivo", q]));
    lista.forEach((r) => { const k = ehQueixa(r) ? MOTIVOS[r.motivo] || "Outro motivo" : "Nota 1 ou 2"; conta.set(k, (conta.get(k) || 0) + 1); });
    const ord = [...conta].sort((a, b) => b[1] - a[1]), maior = ord[0][1], ul = el("ul", "rq-motivos");
    ord.slice(0, 4).forEach(([k, q]) => { const li = el("li"), i = el("i"); i.style.width = `${(q / maior) * 100}%`; li.append(el("span", null, k), el("b", null, q), i); ul.appendChild(li); });
    fora.push(bloco("Do que reclamam", ul));
  }
  // Negócios (tocar mostra só as reclamações daquele)
  const info = negociosDe.get(pessoa), ids = [...new Set([...(info?.lista || []).map((x) => x.id), ...(soma ? Object.keys(soma.g || {}) : lista.map((r) => r.negocioId))])].filter(Boolean);
  if (ids.length) {
    const qtd = (id) => (soma ? soma.g?.[id]?.n || 0 : lista.filter((r) => r.negocioId === id).length);
    ids.sort((a, b) => qtd(b) - qtd(a));
    const cx = el("div", "rq-negs");
    ids.forEach((id) => {
      const g = negocios.get(id) || {}, t = g.tipo || id.split("_").pop(), q = qtd(id), nota = info?.notas?.["neg_" + id];
      const b = el("button"); b.type = "button"; b.style.setProperty("--c", COR[t] || "var(--accent)");
      b.setAttribute("aria-pressed", negocioSo === id ? "true" : "false"); b.disabled = !q;
      const tx2 = el("span", "tx"), l2 = el("small"); l2.append(areaDe(t), el("span", null, q ? plural(q, "reclamação", "reclamações") : "Sem reclamações"));
      tx2.append(el("strong", null, g.nome || nomeClasse(t)), l2);
      b.append(avatar({ nome: g.nome || nomeClasse(t), foto: fotoSegura(g.foto) }), tx2);
      if (nota?.total) { const e = el("span", "rq-media"); const mb = el("b"); mb.innerHTML = ESTRELA; mb.append((nota.soma / nota.total).toFixed(1).replace(".", ",")); e.append(mb, el("small", null, plural(nota.total, "nota", "notas"))); b.appendChild(e); }
      b.addEventListener("click", () => { negocioSo = negocioSo === id ? "" : id; limite = POR_PAGINA; pintar(); });
      cx.appendChild(b);
    });
    fora.push(bloco("Negócios", cx));
  }
  return fora;
}
function resumoEnviadas() {
  const n = enviadasN(pessoa);
  if (!n.total) return [];
  const g = el("div", "rq-nums");
  for (const [c, v, t] of [["", n.total, "enviadas"], ["res", n.resp, "com resposta"], ["ok", n.resolvida, "resolvidas"]]) { const d = el("div", c); d.append(el("b", null, v), el("span", null, t)); g.appendChild(d); }
  return [bloco("", g, barraSituacao(n))];
}
function pintarPainelPessoa() {
  $("painelPessoa").hidden = !pessoa;
  $("filtrosRec").hidden = !!pessoa;
  if (!pessoa) return;
  const p = dadosPessoa(pessoa), rec = recebidasN(pessoa).total, env = enviadasN(pessoa).total;
  $("ppAv").replaceWith(Object.assign(avatar(p), { id: "ppAv" }));
  const nome = $("ppNome"); nome.replaceChildren(document.createTextNode(p.nome)); if (p.verificado) nome.insertAdjacentHTML("beforeend", SELO);
  $("ppSub").textContent = [p.nick ? "@" + p.nick : "", p.cidade].filter(Boolean).join(" · ");
  const d = p.desde?.toDate?.();
  $("ppDesde").textContent = p.excluido ? "Conta encerrada" : d ? `No Help Floripa desde ${d.toLocaleDateString("pt-BR", { month: "short", year: "numeric" })}` : "";
  const bts = $("ppBts"); bts.replaceChildren();
  if (!p.excluido) {
    const ver = el("a", "rq-bt leve", eh(pessoa) ? "Ver meu perfil" : "Ver perfil"); ver.href = linkPerfil(pessoa); bts.appendChild(ver);
    const meus = negociosDe.get(pessoa)?.lista || [];
    if (eh(pessoa) || meus.length) { const q = el("button", "rq-bt", "Abrir reclamação"); q.type = "button"; q.addEventListener("click", () => (eh(pessoa) ? escolherNegocio() : meus.length === 1 ? iniciarQueixa(meus[0]) : escolherNegocio(meus))); bts.appendChild(q); }
  }
  $("ppRec").textContent = rec;
  $("ppEnv").textContent = env;
  $("ppAbas").querySelectorAll("[data-lado]").forEach((b) => b.setAttribute("aria-selected", b.dataset.lado === lado ? "true" : "false"));
  $("ppResumo").replaceChildren(...(lado === "enviadas" ? resumoEnviadas() : resumoRecebidas(p)));
}
function pintarAbas(c) {
  const conta = c && { todas: c.pendente + c.respondida + c.resolvida, ...c };
  document.querySelectorAll("#abasRec [data-aba]").forEach((bt) => { bt.querySelector("em").textContent = conta?.todas ? conta[bt.dataset.aba] : ""; });
  $("abasRec").hidden = conta ? !conta.todas : false;
}
// Números do lugar e da área escolhidos, contados no servidor (o país todo, não só o que está na tela).
function numerosNovos() {
  if (pessoa) { const s = sumarios.get(pessoa), x = lado === "enviadas" ? s?.e : negocioSo ? s?.r?.g?.[negocioSo] : s?.r; return incertas.has(pessoa) ? null : daSoma(x); }
  const c = contagens.get(escopo()); return c ? daSoma({ ...c, n: c.pendente + c.respondida + c.resolvida }) : null;
}
function pintarNumeros() {
  if (novo) {
    const n = numerosNovos(); pintarAbas(n);
    if (!pessoa) $("geralRec").textContent = n?.total ? `${plural(n.total, "reclamação", "reclamações")} ${onde === "brasil" ? "no Brasil" : `em ${onde === "estado" ? localDoSite().uf : rotuloOnde()}`}${classe === "todas" ? "" : `, em ${nomeClasse(classe)}`} · ${n.pctTx} respondidas` : "Veja quem responde e quem resolve antes de contratar.";
    return;
  }
  const b = base(), g = numeros(b), tudo = !!pessoa || !temMais, t = $("geralRec");
  if (!pessoa && leuBrasil && g.total) {
    const total = onde === "brasil" && totalSite != null ? Math.max(totalSite, g.total) : g.total, lugar = onde === "brasil" ? "no Brasil" : `em ${onde === "estado" ? localDoSite().uf || "" : rotuloOnde()}`;
    t.textContent = `${plural(total, "reclamação", "reclamações")} ${lugar} · ${g.pctTx} respondidas${total > g.total ? ` entre as ${g.total} mais recentes` : ""}`;
  } else t.textContent = "Veja quem responde e quem resolve antes de contratar.";
  const conta = { todas: b.length, pendente: g.pendente, respondida: g.respondida, resolvida: g.resolvida };
  // O número só aparece quando conta todas de verdade.
  document.querySelectorAll("#abasRec [data-aba]").forEach((bt) => { bt.querySelector("em").textContent = tudo && leuBrasil && !eu.daCopia && b.length ? conta[bt.dataset.aba] : ""; });
  $("abasRec").hidden = !b.length;
}

// ---------- cartão ----------
const situacao = (r, st) => { const s = el("span", "rq-st " + (atrasada(r) ? "atras" : CLASSE_ST[st])); s.append(el("i"), atrasada(r) ? "Sem resposta" : ROTULO[st]); return s; };
const areaDe = (t) => { const a = el("span", "rq-area"); a.style.setProperty("--c", COR[t] || "var(--accent)"); a.append(el("i"), nomeClasse(t)); return a; };
const ESTRELA = '<svg class="rq-estrela" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.2 1.2-6.5L2.5 9.5l6.6-.9z"/></svg>';
function notaEm(n) { const s = el("span", "rq-estrelas"); s.setAttribute("aria-label", `Nota ${n} de 5`); s.innerHTML = ESTRELA.repeat(5); [...s.children].forEach((x, i) => x.classList.toggle("on", i < n)); return s; }
const usar = (k) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${document.querySelector(`#filterChips [data-filter="${k}"] svg`)?.innerHTML || ""}</svg>`;
// De quem é, a situação; o motivo; o relato; quem reclamou e quando; a resposta logo embaixo, como numa conversa.
function cartao(r) {
  const a = alvo(r), b = autor(r), t = tipoDe(r), st = estado(r), s = respostas.get(r.id), meu = eh(a.uid);
  const c = el("article", "rec-card");
  c.tabIndex = 0;
  c.setAttribute("role", "button");
  c.setAttribute("aria-label", `Reclamação de ${chamar(b)} para ${chamar(a)}, ${ehQueixa(r) ? MOTIVOS[r.motivo] || "reclamação" : `${r.nota} ${r.nota === 1 ? "estrela" : "estrelas"}`}, ${atrasada(r) ? "sem resposta" : ROTULO[st]}`);
  c.style.setProperty("--c", COR[t] || "var(--accent)");
  const cab = el("div", "rq-cab"), ft = el("span", "rq-foto"), sel = el("span", "rq-tipo"), tx = el("span", "tx"), tit = el("div", "rq-tit");
  sel.innerHTML = usar(t); ft.append(avatar(a), sel);
  tx.append(Object.assign(el("strong", null, nomeCurto(a.nome)), { title: a.nome }), el("small", null, [meu ? "Você" : "", a.perfil || nomeClasse(t)].filter(Boolean).join(" · ")));
  cab.append(ft, tx, situacao(r, st));
  if (ehQueixa(r)) tit.append(MOTIVOS[r.motivo] || "Reclamação"); else tit.append(notaEm(r.nota), el("span", null, `Nota ${r.nota}${r.comentario ? "" : ", sem comentário"}`));
  c.append(cab, tit);
  if (r.comentario) c.appendChild(el("p", "rq-relato", r.comentario));
  const por = el("div", "rq-por"); por.append(avatar(b), el("span", null, `${eh(b.uid) ? "Você" : nomeCurto(b.nome)} · ${dataCurta(r.criadoEm)}`)); c.appendChild(por);
  if (s?.texto) { const q = el("div", "rq-trecho"), qb = el("b", null, meu ? "Você respondeu" : `${primeiro(a.nome)} respondeu`); if (s.criadoEm) qb.appendChild(el("small", null, ` · ${dataCurta(s.criadoEm)}`)); q.append(qb, el("span", null, s.texto)); c.appendChild(q); }
  else if (meu && st !== "resolvida") c.appendChild(el("span", "rq-acao", "Responder"));
  c.addEventListener("click", () => abrirDetalhe(r));
  c.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); abrirDetalhe(r); } });
  return c;
}
function esqueletos(onde_, n = 3) { onde_.replaceChildren(...Array.from({ length: n }, () => { const c = el("div", "rec-card rq-sk"); c.setAttribute("aria-hidden", "true"); c.append(el("i", "a"), el("i", "b"), el("i", "c"), el("i", "d")); return c; })); }

// ---------- detalhe ----------
let ultimoFoco = null, detalheAberto = null;
function abrirDetalhe(r) {
  detalheAberto = r;
  ultimoFoco = document.activeElement;
  pintarDetalhe(r);
  $("recModal").hidden = false;
  document.body.style.overflow = "hidden";
  requestAnimationFrame(() => $("recModal").classList.add("aberto"));
  $("recFechar").focus();
}
function fecharDetalhe() {
  if ($("recModal").hidden) return;
  $("recModal").classList.remove("aberto");
  $("recModal").hidden = true;
  document.body.style.overflow = "";
  detalheAberto = null;
  ultimoFoco?.focus?.();
}
// A reclamação aberta é um passo do "voltar" (voltar.js): abrir outra coisa espera esse passo sair.
function sairDoDetalhe(fn) {
  const espera = !!history.state?.hfCamadas;
  fecharDetalhe();
  if (!espera) { fn(); return; }
  let foi = false;
  const ir = () => { if (foi) return; foi = true; window.removeEventListener("popstate", ir); fn(); };
  window.addEventListener("popstate", ir); setTimeout(ir, 450);
}
function pintarDetalhe(r) {
  const a = alvo(r), b = autor(r), t = tipoDe(r), st = estado(r), s = respostas.get(r.id);
  const corpo = $("recModalCorpo");
  corpo.replaceChildren();
  corpo.style.setProperty("--c", COR[t] || "var(--accent)");
  $("recModalTitulo").textContent = `Reclamação · ${nomeClasse(t)}`;

  // de quem -> para quem
  const par = el("div", "rd-par");
  const lado_ = (p, rot) => {
    const bt = el("button", "rd-lado"); bt.type = "button";
    const tx = el("span", "rd-lado-tx");
    tx.append(el("small", null, rot), el("strong", null, chamar(p)));
    bt.append(avatar(p), tx);
    bt.title = `Abrir o painel de ${chamar(p)}`;
    bt.addEventListener("click", () => sairDoDetalhe(() => abrirPessoa(p.uid, rot === "Reclamou" ? "enviadas" : "recebidas")));
    return bt;
  };
  const seta = el("span", "rd-seta"); seta.innerHTML = '<svg class="i xs" aria-hidden="true"><use href="#i-seta"/></svg>';
  par.append(lado_(b, "Reclamou"), seta, lado_(a, "Recebeu"));
  corpo.appendChild(par);

  const info = el("div", "rd-info");
  if (a.perfil) info.appendChild(el("strong", "rd-perfil", a.perfil));
  info.append(areaDe(t), situacao(r, st));
  corpo.appendChild(info);

  // Onde a reclamação está: aberta, respondida, resolvida.
  const passos = el("ol", "rd-passos"), feito = [true, !!s?.texto, st === "resolvida"];
  [[ehQueixa(r) && (r.dados.aberturas || 1) > 1 ? "Reaberta" : "Aberta", r.criadoEm], ["Respondida", s?.texto && s.criadoEm], ["Resolvida", s?.resolvidoEm]].forEach(([n, d], i) => { const li = el("li", feito[i] ? "feito" : ""); li.append(el("i"), el("b", null, n), el("small", null, (feito[i] && dataCurta(d)) || "–")); passos.appendChild(li); });
  corpo.appendChild(passos);

  const nota = el("div", "rd-nota");
  if (ehQueixa(r)) nota.append(el("span", "rq-motivo", MOTIVOS[r.motivo] || "Reclamação"));
  else nota.append(notaEm(r.nota), el("span", null, `Nota ${r.nota} de 5`));
  nota.appendChild(el("time", null, data(r.criadoEm)));
  corpo.appendChild(nota);
  corpo.appendChild(el("blockquote", "rd-texto" + (r.comentario ? "" : " vazio"), r.comentario || `${chamar(b)} deu a nota sem escrever comentário.`));
  if (ehQueixa(r) && r.foto) { const im = document.createElement("img"); im.className = "rd-foto"; im.src = fotoSegura(r.foto); im.alt = "Foto anexada pelo cliente"; im.loading = "lazy"; if (im.src) corpo.appendChild(im); }
  if (ehQueixa(r) && st === "pendente") {
    const dias = Math.max(0, PRAZO_DIAS - Math.floor((Date.now() - ms(r.criadoEm)) / 864e5));
    corpo.appendChild(el("p", "rd-prazo" + (atrasada(r) ? " atras" : ""), atrasada(r) ? `Prazo de ${PRAZO_DIAS} dias para responder terminou sem resposta.` : `${dias} ${dias === 1 ? "dia" : "dias"} para ${eh(a.uid) ? "você responder" : "o negócio responder"}.`));
  }

  if (s?.texto) {
    const bx = el("div", "resposta");
    const cab = el("div", "resposta-cab");
    cab.append(avatar(a), el("strong", null, eh(a.uid) ? "Sua resposta" : `Resposta de ${nomeCurto(a.nome)}`));
    bx.append(cab, el("p", null, s.texto));
    bx.appendChild(el("small", null, [data(s.criadoEm), s.editadoEm ? "editada" : "", s.resolvido ? `marcada como resolvida por ${eh(b.uid) ? "você" : primeiro(b.nome)} em ${data(s.resolvidoEm)}` : ""].filter(Boolean).join(" · ")));
    corpo.appendChild(bx);
  } else {
    corpo.appendChild(el("p", "rd-aguarda", eh(a.uid) ? "Você ainda não respondeu. A resposta aparece para todos." : `${nomeCurto(a.nome)} ainda não respondeu.`));
  }

  const acoes = el("div", "rec-acoes");
  if (eh(a.uid) && !(ehQueixa(r) && st === "resolvida")) {
    const bt = el("button", "botao" + (s?.texto ? " sec" : ""), s?.texto ? "Editar resposta" : "Responder publicamente");
    bt.type = "button";
    bt.addEventListener("click", () => abrirResposta(corpo, r, s, acoes));
    acoes.appendChild(bt);
  }
  if (eh(b.uid) && ehQueixa(r)) {
    // Reclamação aberta pelo cliente: ele marca resolvida a qualquer momento; resolvida, pode reabrir com relato novo.
    const bt = el("button", "botao" + (st === "resolvida" ? " sec" : ""), st === "resolvida" ? "Reabrir com relato novo" : "Marcar como resolvida");
    bt.type = "button";
    bt.addEventListener("click", () => (st === "resolvida" ? reabrir(r) : marcarResolvida(r, true, bt)));
    acoes.appendChild(bt);
  } else if (eh(b.uid) && s) {
    const bt = el("button", "botao" + (s.resolvido ? " sec" : ""), s.resolvido ? "Reabrir reclamação" : "Marcar como resolvida");
    bt.type = "button";
    bt.addEventListener("click", () => marcarResolvida(r, !s.resolvido, bt));
    acoes.appendChild(bt);
  }
  const painel = el("button", "botao sec", eh(a.uid) ? "Meu painel" : `Reclamações de ${primeiro(a.nome)}`); painel.type = "button";
  painel.addEventListener("click", () => sairDoDetalhe(() => abrirPessoa(a.uid, "recebidas")));
  acoes.appendChild(painel);
  if (!pessoas.get(a.uid)?.excluido) { const ver = el("a", "botao sec", eh(a.uid) ? "Meu perfil" : "Ver o negócio"); ver.href = linkVitrine(r); acoes.appendChild(ver); }
  corpo.appendChild(acoes);
}

// Situação mudou: a tela na hora; números e filtros, do servidor.
function mudou() { pintar(); if (novo) { buscarDeNovo(); carregar().catch(() => {}); } }
async function precisaEmail() {
  if (!emailPendente(eu)) return false;
  if (await conferirEmail(eu)) return false;
  toast(MSG_EMAIL);
  return true;
}
function abrirResposta(corpo, r, s, acoes) {
  if (corpo.querySelector(".rec-form")) return;
  const f = el("div", "rec-form campo");
  const lb = el("label", null, s ? "Editar sua resposta pública" : "Sua resposta pública"); lb.htmlFor = "resp_" + r.id;
  const tx = el("textarea"); tx.id = "resp_" + r.id; tx.maxLength = 1000; tx.value = s?.texto || "";
  tx.placeholder = "Explique o que aconteceu e como vai resolver. Seja educado: todos podem ler.";
  const aj = el("span", "ajuda", "Até 1000 caracteres. A resposta fica visível para todos, junto da reclamação.");
  const lin = el("div", "rec-acoes");
  const env = el("button", "botao", s ? "Salvar" : "Publicar resposta"); env.type = "button";
  const can = el("button", "botao sec", "Cancelar"); can.type = "button";
  can.addEventListener("click", () => { f.remove(); acoes.hidden = false; });
  env.addEventListener("click", async () => {
    const texto = tx.value.trim();
    if (texto.length < 2) { tx.focus(); return; }
    if (await precisaEmail()) return;
    env.disabled = true;
    try {
      if (ehQueixa(r)) {
        await responderQueixa(fb, r.qid, texto);
        respostas.set(r.id, { texto, criadoEm: { toMillis: () => Date.now(), toDate: () => new Date() }, autorId: eu.uid });
        toast(s?.texto ? "Resposta atualizada" : "Resposta publicada");
        mudou(); pintarDetalhe(r);
        return;
      }
      // Pelo servidor (função "avaliacoes"): confere que é o negócio avaliado e grava (ou corrige) a resposta.
      await chamarFuncao("avaliacoes", "responderReclamacao", { avalId: r.id, texto });
      respostas.set(r.id, (await fb.getDoc(fb.doc(fb.db, "reclamacoes", r.id))).data());
      toast(s ? "Resposta atualizada" : "Resposta publicada");
      mudou();
      pintarDetalhe(r);
    } catch (e) { console.error(e); env.disabled = false; toast(e?.message && !/^\w+\/|^Missing/.test(e.message) ? e.message : "Não foi possível salvar a resposta. Tente de novo."); }
  });
  lin.append(env, can);
  f.append(lb, tx, aj, lin);
  acoes.hidden = true;
  corpo.appendChild(f);
  tx.focus();
}
async function marcarResolvida(r, sim, bt) {
  if (await precisaEmail()) return;
  bt.disabled = true;
  try {
    if (ehQueixa(r)) {
      await resolverQueixa(fb, r.qid);
      r.dados.status = "resolvida";
      respostas.set(r.id, { ...(respostas.get(r.id) || { texto: "" }), resolvido: true, resolvidoEm: { toMillis: () => Date.now(), toDate: () => new Date() } });
      toast("Obrigado! Reclamação marcada como resolvida.");
      mudou(); pintarDetalhe(r);
      return;
    }
    await chamarFuncao("avaliacoes", "resolverReclamacao", { avalId: r.id, resolvido: sim });
    respostas.set(r.id, (await fb.getDoc(fb.doc(fb.db, "reclamacoes", r.id))).data());
    toast(sim ? "Obrigado! Reclamação marcada como resolvida." : "Reclamação reaberta");
    mudou();
    pintarDetalhe(r);
  } catch (e) { console.error(e); bt.disabled = false; toast(e?.message && !/^\w+\/|^Missing/.test(e.message) ? e.message : "Não foi possível atualizar agora."); }
}

// ---------- abrir reclamação ----------
async function negocioPorId(id) {
  if (negocios.has(id) && negocios.get(id).donoId) return negocios.get(id);
  const s = await fb.getDoc(fb.doc(fb.db, "negocios", id)).catch(() => null);
  const n = s?.exists() ? { id, ...s.data() } : null;
  if (n) negocios.set(id, n);
  return n;
}
async function iniciarQueixa(n) {
  if (!n) { toast("Negócio não encontrado."); return; }
  abrirQueixa(fb, eu, n, { autor: { nome: dadosPessoa(eu.uid).nome }, aoAbrir: async () => {
    toast("Reclamação enviada. O negócio tem 7 dias para responder.");
    buscarDeNovo(); await carregar(); abrirPessoa(eu.uid, "enviadas");
  } });
}
function reabrir(r) { sairDoDetalhe(() => negocioPorId(r.negocioId).then(iniciarQueixa)); }
// Lista os negócios de quem a pessoa já conversou no chat (só eles podem receber reclamação dela).
async function escolherNegocio(prontos = null) {
  const fundo = el("div", "rec-modal escolher aberto"); fundo.setAttribute("role", "dialog"); fundo.setAttribute("aria-modal", "true");
  const caixa = el("div", "rec-caixa");
  const cab = el("div", "rec-escolher-cab");
  cab.append(el("strong", null, "De qual negócio você quer reclamar?"));
  const x = el("button", "icone-btn"); x.type = "button"; x.setAttribute("aria-label", "Fechar"); x.innerHTML = '<svg class="i" aria-hidden="true"><use href="#i-fechar"/></svg>';
  const fechar = () => { fundo.remove(); document.body.style.overflow = ""; };
  x.addEventListener("click", fechar);
  fundo.addEventListener("click", (e) => { if (e.target === fundo) fechar(); });
  fundo.addEventListener("keydown", (e) => { if (e.key === "Escape") fechar(); }); // e o "voltar" do celular (voltar.js)
  cab.appendChild(x);
  const lista = el("div", "rec-escolher-lista", "Carregando...");
  caixa.append(cab, prontos ? "" : el("p", "ajuda", "Só aparecem os negócios com quem você já conversou pelo chat."), lista);
  fundo.appendChild(caixa);
  document.body.appendChild(fundo);
  document.body.style.overflow = "hidden";
  const mostrar = (negs) => negs.forEach((n) => {
    const b = el("button", "rec-escolher-item"); b.type = "button";
    b.style.setProperty("--c", COR[n.tipo] || "var(--accent)");
    const p = { nome: n.nome, foto: fotoSegura(n.foto) };
    const tx = el("span", "tx"); tx.append(el("strong", null, n.nome), el("small", null, [nomeClasse(n.tipo), n.cidade].filter(Boolean).join(" · ")));
    b.append(avatar(p), tx);
    b.addEventListener("click", () => { fechar(); iniciarQueixa(n); });
    lista.appendChild(b);
  });
  if (prontos) { lista.replaceChildren(); mostrar(prontos); return; }
  try {
    const conv = await fb.getDocs(fb.query(fb.collection(fb.db, "conversas"), fb.where("participantes", "array-contains", eu.uid), fb.limit(60)));
    const outros = [...new Set(conv.docs.filter((d) => d.data().falaram?.[eu.uid]).map((d) => (d.data().participantes || []).find((x) => x !== eu.uid)).filter(Boolean))];
    const negs = [];
    for (let k = 0; k < outros.length; k += 30) {
      const s = await fb.getDocs(fb.query(fb.collection(fb.db, "negocios"), fb.where("donoId", "in", outros.slice(k, k + 30)))).catch(() => ({ docs: [] }));
      s.docs.forEach((d) => { const n = { id: d.id, ...d.data() }; negocios.set(d.id, n); if (n.nome && n.oculto !== true) negs.push(n); });
    }
    lista.replaceChildren();
    if (semServidor(conv)) { lista.append(el("p", "lista-vazia", "Sem conexão: não deu para carregar os negócios com quem você conversou.")); return; }
    if (!negs.length) { lista.append(el("p", "lista-vazia", "Você ainda não conversou com nenhum negócio pelo chat. Abra o perfil do negócio e mande uma mensagem primeiro.")); return; }
    mostrar(negs);
  } catch (e) { console.error(e); lista.replaceChildren(el("p", "lista-vazia", "Não foi possível carregar seus negócios agora.")); }
}

// ---------- lista ----------
function pintar() {
  if (pessoa && !prontas.has(pessoa)) {
    for (const k of ["painelPessoa", "meuPainel", "capaRec", "abasRec", "filtrosRec", "maisRec"]) $(k).hidden = true;
    esqueletos($("listaRec")); telaApp?.mudou(0); return;
  }
  pintarMeuPainel();
  pintarPainelPessoa();
  pintarNumeros();
  if (telaApp) setTimeout(() => telaApp.mudou(0), 0);
  if (!$("buscaModal").hidden) pintarBusca();
  const lista = $("listaRec");
  if (!pessoa && !leuBrasil) { esqueletos(lista); $("maisRec").hidden = true; pintarOnde(); return; }
  if (novo) recortar();
  const L = novo ? listas.get(chaveAtual()) : null;
  if (novo && !pessoa) contar();
  if (novo && !L) { // filtro que ainda não foi perguntado ao servidor
    if (pessoa && lado === "recebidas" && !recebidasN(pessoa).total && !incertas.has(pessoa)) { lista.replaceChildren(); $("maisRec").hidden = true; return; }
    esqueletos(lista); $("maisRec").hidden = true; pintarOnde(); pedirLista(); return;
  }
  const itens = filtradas(), vazio = novo ? !numerosNovos()?.total : !base().length, incerta = novo ? incertas.has("l:" + chaveAtual()) || incertas.has(pessoa) : vazio && incertas.has(pessoa || "");
  lista.replaceChildren();
  if (!itens.length) {
    const v = el("div", "lista-vazia");
    let t = "Nada encontrado", d = "Tente outra situação, classe ou palavra.";
    if (incerta) {
      t = "Não deu para carregar"; d = "Sem conexão agora. Não quer dizer que não há reclamações: confira de novo quando a internet voltar.";
      const b = el("button", "rq-bt leve"); b.type = "button"; b.textContent = "Tentar de novo"; b.addEventListener("click", () => { b.disabled = true; b.textContent = "Carregando..."; incertas.clear(); listas.clear(); leuBrasil = false; pintar(); carregar(); });
      v.append(el("strong", null, t), d, document.createElement("br"), b); lista.appendChild(v);
      $("maisRec").hidden = true; pintarOnde();
      return;
    }
    // No perfil, "Sem reclamações" já está escrito em cima.
    if (pessoa && lado === "recebidas" && (novo ? !recebidasN(pessoa).total : !doLado().length)) { $("maisRec").hidden = true; return; }
    if (vazio) {
      const nm = eh(pessoa) ? "você" : primeiro(dadosPessoa(pessoa).nome);
      if (!pessoa) { t = "Nenhuma reclamação por aqui"; d = novo && (onde !== "brasil" || classe !== "todas") ? "Ninguém reclamou nem deu nota 1 ou 2 com esse filtro." : "Ninguém reclamou nem deu nota 1 ou 2 até agora."; }
      else { t = eh(pessoa) ? "Você não enviou reclamações" : `${nm} não enviou reclamações`; d = "Nenhuma reclamação aberta e nenhuma nota 1 ou 2 dada."; }
    }
    v.append(el("strong", null, t), d);
    lista.appendChild(v);
  }
  itens.slice(0, limite).forEach((r) => lista.appendChild(cartao(r)));
  // Acabou o que está na tela: o botão busca as próximas no servidor (lista do Brasil).
  $("maisRec").hidden = itens.length <= limite && !(novo ? L.mais : temMais && !pessoa);
  pintarOnde();
}

// ---------- navegação entre painéis ----------
let yLista = 0;
async function abrirPessoa(uid, l = "recebidas", empilhar = true) {
  const deOnde = pessoa; pessoa = uid || ""; lado = l; limite = POR_PAGINA; negocioSo = ""; aba = "todas"; if (empilhar && !deOnde) yLista = scrollY; marcarAba();
  if (faltaLer(pessoa)) { if (!prontas.has(pessoa)) { pintar(); scrollTo({ top: 0 }); } try { await garantirPessoa(pessoa); } catch (e) { console.warn(e); prontas.add(pessoa); incertas.add(pessoa); } }
  if (empilhar) {
    const u = new URL(location.href);
    ["negocio", "aba", "pessoa", "lado"].forEach((k) => u.searchParams.delete(k));
    if (pessoa) { u.searchParams.set("pessoa", pessoa); if (lado !== "recebidas") u.searchParams.set("lado", lado); }
    history.pushState({ pessoa, lado }, "", u);
  }
  pintar();
  scrollTo({ top: 0 });
  if (pessoa) telaApp?.recomecar("reclamacoesoutra"); else telaApp?.ir(0);
}
window.addEventListener("popstate", () => {
  const q = new URLSearchParams(location.search);
  const nova = q.get("pessoa") || "", ladoNovo = q.get("lado") === "enviadas" ? "enviadas" : "recebidas";
  if (nova === pessoa && ladoNovo === lado) return; // só fechou uma janela
  pessoa = nova; lado = ladoNovo; negocioSo = ""; limite = Math.max(limite, POR_PAGINA);
  fecharDetalhe();
  const y = pessoa ? 0 : yLista; // a lista volta onde estava
  if (eu) (faltaLer(pessoa) ? garantirPessoa(pessoa).catch(() => { prontas.add(pessoa); incertas.add(pessoa); }) : Promise.resolve()).then(() => { pintar(); scrollTo({ top: y }); telaApp?.ir(y); });
});

// ---------- filtros ----------
function marcarAba() { document.querySelectorAll("#abasRec [data-aba]").forEach((x) => x.setAttribute("aria-selected", x.dataset.aba === aba ? "true" : "false")); }
document.querySelectorAll("#abasRec [data-aba]").forEach((b) => b.addEventListener("click", () => {
  aba = b.dataset.aba; limite = POR_PAGINA; marcarAba();
  pintar(); encher();
}));
$("filterChips").addEventListener("click", (e) => { const c = e.target.closest(".chip"); if (!c) return; classe = c.dataset.filter; limite = POR_PAGINA; setTimeout(() => { pintar(); encher(); }, 0); });
// A busca abre numa tela: escreve em cima, o que achou embaixo.
// Nível nacional: pergunta ao servidor pela palavra mais longa e confere as outras aqui; lê mais páginas até achar o
// suficiente. Em cima, os negócios com esse nome (com ou sem reclamação): é o que se consulta antes de contratar.
let busca = null;
const textoDe = (r) => { const a = alvo(r), b = autor(r); return [a.nome, a.perfil, a.nick, a.cidade, b.nome, MOTIVOS[r.motivo], nomeClasse(tipoDe(r)), r.comentario, respostas.get(r.id)?.texto].join(" "); };
async function procurar(continuar = false) {
  const t = termo, chave = palavraChave(t);
  if (!continuar) busca = { t, L: novaLista(), negs: null, lendo: true };
  const B = busca; B.lendo = true; B.falhou = false; pintarBusca();
  if (!chave) { B.lendo = false; B.curta = true; pintarBusca(); return; }
  await comFirebase;
  const negs = async () => {
    const s = await fb.getDocs(fb.query(fb.collection(fb.db, "negocios"), fb.where("busca", "array-contains", chave), fb.limit(20)));
    if (semServidor(s)) { B.falhou = true; return; }
    const l = s.docs.map((d) => ({ id: d.id, ...d.data() })).filter((n) => n.nome && n.guardado !== true && ms(n.ocultoAte) <= Date.now() && combina(t, [n.nome, n.cidade, nomeClasse(n.tipo), n.categoria].join(" "))).slice(0, 5);
    const m = await docsPorIds(fb, "notas", l.map((n) => "rec_" + n.donoId), V).catch(() => null);
    l.forEach((n) => negocios.set(n.id, n)); B.negs = l.map((n) => [n, m ? m.get("rec_" + n.donoId)?.r?.g?.[n.id] || {} : null]);
  };
  const recl = async () => {
    const quer = B.L.ids.length ? achadas().length + 10 : 10;
    for (let i = 0; i < 5 && (!B.L.lida || B.L.mais) && busca === B; i++) {
      const l = await insistir(() => pagina(B.L, "rec.busca", chave, LIM)); await aprender(l, false); if (B.L.incerta) B.falhou = true;
      pintarBusca(); if (achadas().length >= quer) break;
    }
  };
  await Promise.all([continuar ? null : negs(), recl()].map((p) => p?.catch((e) => { console.warn("[Reclamações] busca:", e?.code || e); B.falhou = true; })));
  B.lendo = false; if (busca === B) pintarBusca();
}
function linhaNegocio([n, g]) {
  const b = el("button", "rec-escolher-item"), tx = el("span", "tx"); b.type = "button"; b.style.setProperty("--c", COR[n.tipo] || "var(--accent)");
  const q = g?.n ? `${plural(g.n, "reclamação", "reclamações")} · ${Math.round(((g.resp || 0) / g.n) * 100)}% respondidas` : g ? "Sem reclamações" : "";
  tx.append(el("strong", null, n.nome), el("small", null, [nomeClasse(n.tipo), n.cidade].filter(Boolean).join(" · ")), el("small", null, q));
  b.append(avatar({ nome: n.nome, foto: fotoSegura(n.foto) }), tx);
  b.addEventListener("click", () => sairDaBusca(() => abrirPessoa(n.donoId, "recebidas").then(() => { if (g?.n) { negocioSo = n.id; pintar(); } })));
  return b;
}
function sairDaBusca(fn) { const espera = !!history.state?.hfCamadas; fecharBusca(); if (!espera) { fn(); return; } let foi = false; const ir = () => { if (foi) return; foi = true; window.removeEventListener("popstate", ir); fn(); }; window.addEventListener("popstate", ir); setTimeout(ir, 450); }
function pintarBuscaNova(c) {
  const B = busca, l = achadas(), fora = [], aviso = (t) => el("div", "lista-vazia", t);
  if (!B || B.t !== termo) { c.replaceChildren(aviso("Procurando...")); return; }
  if (B.curta) { c.replaceChildren(aviso("Escreva pelo menos 3 letras.")); return; }
  if (B.negs?.length) { const g = el("div", "rq-achou"); g.append(el("h3", null, "Negócios"), ...B.negs.map(linhaNegocio)); fora.push(g); if (l.length) fora.push(el("h3", "rq-achou-t", "Reclamações")); }
  fora.push(...l.map(cartao));
  if (B.lendo) { if (!l.length) fora.push(aviso("Procurando...")); }
  else if (B.falhou) { const v = aviso("Não deu para procurar agora. Não quer dizer que não há reclamações."), b = el("button", "rq-bt leve", "Tentar de novo"); b.type = "button"; b.addEventListener("click", () => procurar()); v.append(document.createElement("br"), b); fora.push(v); }
  else if (B.L.mais) { const b = el("button", "rq-bt leve", l.length ? "Ver mais" : "Continuar procurando"); b.type = "button"; b.addEventListener("click", () => procurar(true)); fora.push(b); }
  else if (!l.length) fora.push(aviso(B.negs?.length ? "Nenhuma reclamação com essas palavras." : "Nada encontrado."));
  c.replaceChildren(...fora);
}
function pintarBusca() {
  if (novo) { if (termo) pintarBuscaNova($("buscaLista")); else $("buscaLista").replaceChildren(); return; }
  const l = achadas(), c = $("buscaLista");
  if (!termo) { c.replaceChildren(); return; }
  if (!l.length) { c.replaceChildren(el("div", "lista-vazia", enchendo ? "Procurando..." : "Nada encontrado.")); return; }
  c.replaceChildren(...l.slice(0, 30).map(cartao));
}
function fecharBusca() { const m = $("buscaModal"); if (m.hidden) return; m.hidden = true; m.classList.remove("aberto"); document.body.style.overflow = ""; $("btnBuscar").focus({ preventScroll: true }); }
$("btnBuscar").addEventListener("click", () => { const m = $("buscaModal"); m.hidden = false; m.classList.add("aberto"); document.body.style.overflow = "hidden"; $("searchInput").focus(); pintarBusca(); });
$("buscaFechar").addEventListener("click", fecharBusca);
let digitou = 0;
$("searchInput").addEventListener("input", (e) => { termo = semAcento(e.target.value.trim()); pintarBusca(); clearTimeout(digitou); digitou = setTimeout(() => { if (novo) { if (termo) procurar(); return; } if (termo.length > 2 && temMais) encher(achadas, 5).then(pintarBusca); }, 450); });
$("maisRec").addEventListener("click", async () => {
  const bt = $("maisRec");
  const L = novo ? listas.get(chaveAtual()) : null;
  if (filtradas().length <= limite && (novo ? L?.mais : temMais && !pessoa)) {
    bt.disabled = true; bt.textContent = "Carregando...";
    try { if (novo) await aprender(await insistir(() => pagina(L, "rec.f", chaveAtual(), LIM)), false); else await carregarMais(); } catch (e) { console.warn(e); toast("Não foi possível carregar mais agora."); }
    bt.disabled = false; bt.textContent = "Carregar mais";
  }
  limite += POR_PAGINA; pintar();
});
function rotuloOnde() { const f = localDoSite(); return f.cidade ? `${f.cidade}${f.uf ? "/" + f.uf : ""}` : f.uf || ""; }
// Lugar e área ficam numa gaveta; na página só o botão ao lado da busca e, com filtro ligado, uma etiqueta que limpa.
function pintarFiltros() {
  const f = localDoSite(), ativos = pessoa ? [] : [onde === "estado" ? f.uf : onde === "cidade" ? rotuloOnde() : "", classe === "todas" ? "" : nomeClasse(classe)].filter(Boolean);
  $("btnFiltrar").hidden = !!pessoa;
  $("btnFiltrar").classList.toggle("ligado", !!ativos.length);
  $("filtrosQtd").hidden = !ativos.length; $("filtrosQtd").textContent = ativos.length;
  $("filtrosAtivos").hidden = !ativos.length; $("filtrosAtivos").querySelector("span").textContent = ativos.join(" · ");
  $("filtrosAtivos").setAttribute("aria-label", `Limpar filtros: ${ativos.join(", ")}`);
  const n = novo ? numerosNovos()?.total ?? -1 : filtradas().length;
  if (n < 0) { $("filtrosVer").textContent = "Ver reclamações"; return; }
  $("filtrosVer").textContent = n ? `Ver ${plural(n, "reclamação", "reclamações")}` : "Nenhuma reclamação";
}
function fecharFiltros() { const m = $("filtrosModal"); if (m.hidden) return; m.hidden = true; m.classList.remove("aberto"); document.body.style.overflow = ""; $("btnFiltrar").focus({ preventScroll: true }); }
$("btnFiltrar").addEventListener("click", () => { const m = $("filtrosModal"); m.hidden = false; m.classList.add("aberto"); document.body.style.overflow = "hidden"; $("filtrosFechar").focus(); });
$("filtrosFechar").addEventListener("click", fecharFiltros);
$("filtrosVer").addEventListener("click", fecharFiltros);
$("filtrosModal").addEventListener("click", (e) => { if (e.target === $("filtrosModal")) fecharFiltros(); });
$("filtrosAtivos").addEventListener("click", () => { onde = "brasil"; $("filterChips").querySelector('[data-filter="todas"]').click(); });
// Chips "Todo o Brasil · Estado · Cidade" (só aparecem com um lugar escolhido no site).
function pintarOnde() {
  const box = $("ondeRec"), f = localDoSite();
  box.hidden = $("ondeTitulo").hidden = !!pessoa || !f.uf;
  pintarFiltros();
  if (box.hidden) return;
  const ops = [["brasil", "Todo o Brasil"], ["estado", f.uf]];
  if (f.cidadeIbge || (f.cidade && !novo)) ops.push(["cidade", rotuloOnde()]);
  if (!ops.some(([k]) => k === onde)) onde = "brasil";
  box.replaceChildren(...ops.map(([k, t]) => {
    const b = el("button", "chip" + (k === onde ? " active" : ""), t); b.type = "button";
    b.setAttribute("aria-pressed", k === onde ? "true" : "false");
    b.addEventListener("click", () => { onde = k; limite = POR_PAGINA; pintar(); encher(); });
    return b;
  }));
}
aoMudarLocal(() => { onde = "brasil"; if (eu) pintar(); });
$("ppAbas").querySelectorAll("[data-lado]").forEach((b) => b.addEventListener("click", () => { if (b.dataset.lado !== lado) abrirPessoa(pessoa, b.dataset.lado); }));
$("ppVoltar").addEventListener("click", () => abrirPessoa("", "recebidas"));
for (const k of ["mpAbrir", "mpEspera"]) $(k).addEventListener("click", () => { if (eu) abrirPessoa(eu.uid, "recebidas"); });
$("btnAbrirReclamacao")?.addEventListener("click", () => { if (eu) comFirebase.then(() => escolherNegocio()); });
$("recFechar").addEventListener("click", fecharDetalhe);
$("recModal").addEventListener("click", (e) => { if (e.target === $("recModal")) fecharDetalhe(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { if (!$("recModal").hidden) return fecharDetalhe(); fecharBusca(); fecharFiltros(); } });

// ---------- início ----------
// Endereços antigos: ?aba=recebidas (meu painel) e ?negocio=uid_tipo (painel do dono).
function lerEndereco() {
  const u = new URLSearchParams(location.search);
  if (u.get("pessoa")) { pessoa = u.get("pessoa"); lado = u.get("lado") === "enviadas" ? "enviadas" : "recebidas"; }
  else if (u.get("aba") === "recebidas") pessoa = eu.uid;
  else if (u.get("negocio")) { const n = u.get("negocio"); pessoa = n.slice(0, n.lastIndexOf("_")) || ""; negocioSo = n; }
}
ligarQuadro();
if (casca()) document.documentElement.classList.add("rq-na-rede"); // sem o rodapé do site
$("meuPainel").hidden = $("capaRec").hidden = $("abasRec").hidden = $("filtrosRec").hidden = /[?&](pessoa|negocio|aba)=/.test(location.search);
esqueletos($("listaRec"));
const atualizar = async () => { await comFirebase; buscarDeNovo(); await carregar(); };
telaApp = ligarTelaNativa({
  nome: () => (pessoa ? "reclamacoesoutra" : "reclamacoes"), topo: () => document.querySelector("header.leitura-topo"), pronta: () => !!eu && window.__hfTelaPronta === true, atualizar,
  blocos: () => [$("capaRec"), ...$("meuPainel").children, ...$("painelPessoa").children, $("abasRec"), $("filtrosRec"), ...$("listaRec").children, $("maisRec"), ...document.querySelector(".rq-como").children].filter((x) => !x.hidden)
});
ligarPuxar({ aoAtualizar: atualizar, topo: () => document.querySelector(".leitura-topo").getBoundingClientRect().bottom });
const copiada = abrirCopia();
(async function iniciar() {
  for (let i = 0; i < 300 && (!window.firebaseAuth || !window.firebaseDb); i++) await new Promise((r) => setTimeout(r, 30));
  if (!window.firebaseDb) return;
  const [auth, fs] = await Promise.all([
    import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js"),
    import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js"), copiada
  ]);
  fb = { ...fs, db: window.firebaseDb };
  auth.onAuthStateChanged(window.firebaseAuth, async (u) => {
    if (!u || (eu && !eu.daCopia)) return;
    // Cópia de outra conta: não serve.
    if (eu && eu.uid !== u.uid) { for (const m of [carregadas, respostas, negocios, pessoas]) m.clear(); prontas.clear(); negociosDe.clear(); todas = []; leuBrasil = false; pessoa = negocioSo = ""; eu = null; }
    const tinha = !!eu; eu = u;
    if (!tinha) lerEndereco();
    entrou();
    try {
      await carregar();
      // Link de um negócio sem reclamações: mostra o perfil inteiro, não uma lista vazia.
      if (negocioSo && (novo ? !sumarios.get(pessoa)?.r?.g?.[negocioSo] : !recebidasDe(pessoa).some((r) => r.negocioId === negocioSo))) { negocioSo = ""; pintar(); }
      // reclamacoes.html?abrir=negocioId (vindo do perfil do negócio): abre o formulário direto
      if (url.get("abrir")) negocioPorId(url.get("abrir")).then(iniciarQueixa);
    } catch (e) { console.error(e); incertas.add(pessoa || ""); leuBrasil = true; pintar(); }
    window.__hfTelaPronta = true; telaApp?.mudou(0);
  });
})();
