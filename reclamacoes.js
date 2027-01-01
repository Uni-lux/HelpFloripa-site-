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
import { estrelas, lerResumos } from "./avaliacoes.js?v=34";
import { abrirQueixa, responderQueixa, resolverQueixa, semResposta, MOTIVOS, PRAZO_DIAS } from "./queixas.js?v=57";
import { NOMES_TIPO, PAGINA_TIPO } from "./vitrine.js?v=176";
import { docsComValidade, docsPorIds } from "./leituras.js?v=9";
import { semPausados } from "./planos-base.js?v=18";
import { chamarFuncao } from "./funcoes.js?v=9";
import { lerLocal, noLocal, aoMudarLocal } from "./local-escolhido.js?v=3";

const $ = (id) => document.getElementById(id);
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const ms = (ts) => ts?.toMillis?.() ?? 0;
const data = (ts) => { const d = ts?.toDate?.(); return d ? d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" }) : ""; };
const dataCurta = (ts) => { const d = ts?.toDate?.(); return d ? d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }) : ""; };
const iniciais = (n) => { const p = String(n || "?").trim().split(/\s+/); return ((p[0]?.[0] || "?") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase(); };
const primeiro = (n) => String(n || "").trim().split(/\s+/)[0] || "";
const COR = { servicos: "var(--c-servicos)", delivery: "var(--c-delivery)", lojinha: "var(--c-lojinha)", imoveis: "var(--c-imoveis)", saude: "#0fb5a6", automotivo: "#f5b301" };
const nomeClasse = (t) => (t === "lojinha" ? "Shopping" : NOMES_TIPO[t] || "Perfil");
const ROTULO = { pendente: "Aguardando", respondida: "Respondida", resolvida: "Resolvida" };
const CLASSE_ST = { pendente: "pend", respondida: "resp", resolvida: "resolv" };
const POR_PAGINA = 18;
const url = new URLSearchParams(location.search);

let fb = null, eu = null;
let todas = [];                 // reclamações carregadas
const respostas = new Map();    // id da avaliação -> resposta
const negocios = new Map();     // negocioId -> dados
const pessoas = new Map();      // uid -> perfil público
let aba = "todas", classe = "todas", termo = "", limite = POR_PAGINA;
let pessoa = "", lado = "recebidas";
let negocioSo = "";            // no perfil: só as reclamações deste negócio
const negociosDe = new Map();   // uid -> { lista, notas } (os negócios no ar da pessoa)

function toast(t) {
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
const V = 5 * 60000, LIM = 100;
const carregadas = new Map();   // id -> reclamação (sem repetir)
const pessoasLidas = new Set(); // uids com as recebidas/enviadas já lidas
let fimAval = null, fimQx = null, temMais = false, ordenado = true;

function deQueixa(d) {
  const q = d.data(), id = "q_" + d.id;
  if (q.resposta || q.status === "resolvida") respostas.set(id, { texto: q.resposta || "", criadoEm: q.respondidaEm, resolvido: q.status === "resolvida", resolvidoEm: q.resolvidaEm, autorId: q.alvoId });
  return { id, qid: d.id, origem: "queixa", dados: q, negocioId: q.negocioId, alvoId: q.alvoId, autorId: q.autorId, autorNome: q.autorNome, nota: 0, comentario: q.texto, motivo: q.motivo, foto: q.foto, criadoEm: q.abertaEm || q.criadoEm };
}
const deAval = (d) => ({ id: d.id, ...d.data() });
const baixa = (r) => r.tipo === "negocio" && (r.nota === 1 || r.nota === 2);

// Respostas, negócios e perfis só do que ainda não foi lido, em lote (30 por consulta).
async function completar(novas) {
  const idsAval = novas.filter((r) => r.origem !== "queixa" && !respostas.has(r.id)).map((r) => r.id);
  const ids = [...new Set(novas.map((r) => r.negocioId).filter((id) => id && !negocios.has(id)))];
  const uids = [...new Set([...novas.flatMap((r) => [r.alvoId, r.autorId]), pessoa, eu.uid].filter((u) => u && !pessoas.has(u)))];
  const [resp, negs, perfs] = await Promise.all([
    docsPorIds(fb, "reclamacoes", idsAval, 60000).catch(() => new Map()),
    docsPorIds(fb, "negocios", ids, 30 * 60000).catch(() => new Map()),
    docsPorIds(fb, "perfis_publicos", uids, 10 * 60000).catch(() => new Map())
  ]);
  resp.forEach((d, id) => { if (d) respostas.set(id, d); });
  ids.forEach((id) => { const n = negs.get(id); negocios.set(id, n ? { id, ...n } : { id, tipo: id.split("_").pop() }); });
  uids.forEach((u) => pessoas.set(u, perfs.get(u) || { excluido: true })); // sem perfil público = conta excluída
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
async function paginaBrasil() {
  const col = fb.collection(fb.db, "avaliacoes"), qcol = fb.collection(fb.db, "queixas");
  const seguinte = !!(fimAval || fimQx);
  const qAval = [fb.where("tipo", "==", "negocio"), fb.where("nota", "in", [1, 2]), fb.orderBy("criadoEm", "desc")];
  const qQx = [fb.orderBy("abertaEm", "desc")];
  let av, qx;
  try {
    [av, qx] = await Promise.all([
      seguinte ? (fimAval ? fb.getDocs(fb.query(col, ...qAval, fb.startAfter(fimAval), fb.limit(LIM))) : { docs: [] })
        : docsComValidade(fb, "recl-av", fb.query(col, ...qAval, fb.limit(LIM)), V),
      seguinte ? (fimQx ? fb.getDocs(fb.query(qcol, ...qQx, fb.startAfter(fimQx), fb.limit(LIM))) : { docs: [] })
        : docsComValidade(fb, "recl-qx", fb.query(qcol, ...qQx, fb.limit(LIM)), V).catch(() => fb.getDocs(fb.query(qcol, fb.limit(LIM)))).catch(() => ({ docs: [] }))
    ]);
  } catch (e) {
    // Sem o índice (tipo + nota + criadoEm) ainda criado: as de antes, sem ordem e sem "carregar mais".
    if (seguinte) throw e;
    console.warn("[Reclamações] sem o índice, lendo sem ordem:", e?.code || e);
    ordenado = false;
    const [n1, n2, q] = await Promise.all([
      docsComValidade(fb, "recl-n1", fb.query(col, fb.where("tipo", "==", "negocio"), fb.where("nota", "==", 1), fb.limit(LIM)), V),
      docsComValidade(fb, "recl-n2", fb.query(col, fb.where("tipo", "==", "negocio"), fb.where("nota", "==", 2), fb.limit(LIM)), V),
      docsComValidade(fb, "recl-qx", fb.query(qcol, ...qQx, fb.limit(LIM)), V).catch(() => ({ docs: [] }))
    ]);
    av = { docs: [...n1.docs, ...n2.docs], incerto: semServidor(n1) && semServidor(n2) }; qx = q;
  }
  if (!seguinte) { if (semServidor(av) || av.incerto) incertas.add(""); else incertas.delete(""); }
  if (ordenado) {
    fimAval = av.docs.length === LIM ? av.docs[av.docs.length - 1] : null;
    fimQx = qx.docs.length === LIM ? qx.docs[qx.docs.length - 1] : null;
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

async function carregar() {
  carregadas.clear(); pessoasLidas.clear(); fimAval = fimQx = null; temMais = false;
  const [brasil, minhas, dele] = await Promise.all([paginaBrasil(), daPessoa(eu.uid), daPessoa(pessoa), lerNegociosDe(pessoa)]);
  await completar(juntar([...brasil, ...minhas, ...dele]));
  contarNoSite();
}
async function carregarMais() {
  const novas = juntar(await paginaBrasil());
  await completar(novas);
}
const faltaLer = (uid) => !!uid && (!pessoasLidas.has(uid) || !negociosDe.has(uid));
async function garantirPessoa(uid) {
  const [lidas] = await Promise.all([daPessoa(uid), lerNegociosDe(uid)]);
  const novas = juntar(lidas);
  if (novas.length || !pessoas.has(uid)) await completar(novas);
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
  if (!pessoa) return todas.filter(noOnde);
  return negocioSo && lado === "recebidas" ? doLado().filter((r) => r.negocioId === negocioSo) : doLado();
}
function filtradas() {
  return base().filter((r) => {
    if (aba !== "todas" && estado(r) !== aba) return false;
    if (!pessoa && classe !== "todas" && tipoDe(r) !== classe) return false;
    if (termo) {
      const a = alvo(r), b = autor(r);
      const t = [a.nome, a.perfil, b.nome, r.comentario, respostas.get(r.id)?.texto].join(" ").toLowerCase();
      if (!t.includes(termo)) return false;
    }
    return true;
  });
}

// ---------- painéis ----------
function numeros(lista) {
  const n = { total: lista.length, resp: 0, resolvida: 0, respondida: 0, pendente: 0, atras: 0 };
  lista.forEach((r) => { if (respostas.get(r.id)?.texto) n.resp++; n[estado(r)]++; if (atrasada(r)) n.atras++; });
  n.pct = n.total ? Math.round((n.resp / n.total) * 100) : 0;
  n.pctTx = n.total ? `${n.pct}%` : "–";
  return n;
}
function pintarMeuPainel() {
  const p = dadosPessoa(eu.uid), rec = numeros(recebidasDe(eu.uid)), env = numeros(enviadasDe(eu.uid));
  $("mpAv").replaceWith(Object.assign(avatar(p), { id: "mpAv" }));
  $("mpNome").textContent = nomeCurto(p.nome); $("mpNome").title = p.nome;
  $("mpRec").textContent = rec.total;
  $("mpEnv").textContent = env.total;
  $("mpResolv").textContent = rec.resolvida + env.resolvida;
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
  partes.forEach(([k, q, um, varios]) => { const i = el("i", k); i.style.flexGrow = q; barra.appendChild(i); leg.appendChild(el("span", k, plural(q, um, varios))); });
  c.append(barra, leg);
  return c;
}
function resumoRecebidas(p) {
  const lista = recebidasDe(pessoa), n = numeros(lista), [cor, frase] = situacaoDe(n), fora = [];
  if (incertas.has(pessoa) && !n.total) return [];
  // Situação
  const cab = el("div", "rq-rep " + cor), anel = el("div", "rq-anel"), tx = el("div", "tx");
  anel.style.setProperty("--p", n.total ? n.pct : 100);
  if (n.total) anel.append(el("b", null, n.pctTx), el("small", null, "respondidas")); else anel.innerHTML = '<svg class="i" aria-hidden="true"><use href="#i-check"/></svg>';
  tx.append(el("strong", null, frase));
  if (n.total) {
    const d = el("dl");
    for (const [k, v] of [["Recebidas", n.total], ["Resolvidas", n.resolvida], ["Tempo de resposta", tempoResposta(lista)]]) { const l = el("div"); l.append(el("dt", null, k), el("dd", null, v)); d.appendChild(l); }
    tx.appendChild(d);
  } else tx.appendChild(el("p", null, p.excluido ? "Esta conta foi encerrada." : "Nenhuma reclamação aberta e nenhuma nota 1 ou 2 até agora."));
  cab.append(anel, tx);
  fora.push(bloco("", cab, n.total ? barraSituacao(n) : null));
  // Motivos
  if (n.total) {
    const conta = new Map();
    lista.forEach((r) => { const k = ehQueixa(r) ? MOTIVOS[r.motivo] || "Outro motivo" : "Nota 1 ou 2"; conta.set(k, (conta.get(k) || 0) + 1); });
    const ord = [...conta].sort((a, b) => b[1] - a[1]), maior = ord[0][1], ul = el("ul", "rq-motivos");
    ord.slice(0, 4).forEach(([k, q]) => { const li = el("li"), i = el("i"); i.style.width = `${(q / maior) * 100}%`; li.append(el("span", null, k), el("b", null, q), i); ul.appendChild(li); });
    fora.push(bloco("Do que reclamam", ul));
  }
  // Negócios (tocar mostra só as reclamações daquele)
  const info = negociosDe.get(pessoa), ids = [...new Set([...(info?.lista || []).map((x) => x.id), ...lista.map((r) => r.negocioId)])].filter(Boolean);
  if (ids.length) {
    const qtd = (id) => lista.filter((r) => r.negocioId === id).length;
    ids.sort((a, b) => qtd(b) - qtd(a));
    const cx = el("div", "rq-negs");
    ids.forEach((id) => {
      const g = negocios.get(id) || {}, t = g.tipo || id.split("_").pop(), q = qtd(id), nota = info?.notas?.["neg_" + id];
      const b = el("button"); b.type = "button"; b.style.setProperty("--c", COR[t] || "var(--accent)");
      b.setAttribute("aria-pressed", negocioSo === id ? "true" : "false"); b.disabled = !q;
      const tx2 = el("span", "tx"), l2 = el("small"); l2.append(el("i", "rq-area", nomeClasse(t)), el("span", null, q ? plural(q, "reclamação", "reclamações") : "Sem reclamações"));
      tx2.append(el("strong", null, g.nome || nomeClasse(t)), l2);
      b.append(avatar({ nome: g.nome || nomeClasse(t), foto: fotoSegura(g.foto) }), tx2);
      if (nota?.total) { const e = el("span", "rq-media"); e.append(el("b", null, (nota.soma / nota.total).toFixed(1).replace(".", ",")), el("small", null, plural(nota.total, "nota", "notas"))); b.appendChild(e); }
      b.addEventListener("click", () => { negocioSo = negocioSo === id ? "" : id; limite = POR_PAGINA; pintar(); });
      cx.appendChild(b);
    });
    fora.push(bloco("Negócios", cx));
  }
  return fora;
}
function resumoEnviadas() {
  const n = numeros(enviadasDe(pessoa));
  if (!n.total) return [];
  const g = el("div", "rq-nums");
  for (const [c, v, t] of [["", n.total, "enviadas"], ["res", n.resp, "com resposta"], ["ok", n.resolvida, "resolvidas"]]) { const d = el("div", c); d.append(el("b", null, v), el("span", null, t)); g.appendChild(d); }
  return [bloco("", g, barraSituacao(n))];
}
function pintarPainelPessoa() {
  $("painelPessoa").hidden = !pessoa;
  $("visaoGeral").hidden = !!pessoa;
  $("filtrosRec").hidden = !!pessoa && doLado().length < 7;
  if (!pessoa) return;
  const p = dadosPessoa(pessoa), rec = recebidasDe(pessoa).length, env = enviadasDe(pessoa).length;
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
function pintarNumeros() {
  const g = numeros(todas.filter(noOnde));
  $("nTotal").textContent = onde === "brasil" && totalSite != null ? Math.max(totalSite, g.total) : !g.total && incertas.has("") ? "–" : g.total;
  $("nTotalTx").textContent = onde === "brasil" ? "no Brasil" : `em ${onde === "estado" ? (localDoSite().uf || "") : rotuloOnde()}`;
  $("nNota").hidden = !(onde === "brasil" && totalSite > g.total);
  $("nNota").textContent = `Respondidas, aguardando e resolvidas contam as ${g.total} mais recentes.`;
  $("nResp").textContent = g.pctTx;
  $("nPend").textContent = g.pendente;
  $("nResolv").textContent = g.resolvida;
  const b = base();
  const conta = { todas: b.length, pendente: 0, respondida: 0, resolvida: 0 };
  b.forEach((r) => conta[estado(r)]++);
  document.querySelectorAll("#abasRec [data-aba]").forEach((bt) => { bt.querySelector("em").textContent = conta[bt.dataset.aba]; });
  $("abasRec").hidden = !b.length;
}

// ---------- cartão compacto ----------
const situacao = (r, st) => el("span", "rq-st " + (atrasada(r) ? "atras" : CLASSE_ST[st]), atrasada(r) ? "Sem resposta" : ROTULO[st]);
function cartao(r) {
  const a = alvo(r), b = autor(r), t = tipoDe(r), st = estado(r), s = respostas.get(r.id);
  const c = el("article", "rec-card");
  c.tabIndex = 0;
  c.setAttribute("role", "button");
  c.setAttribute("aria-label", `Reclamação de ${chamar(b)} para ${chamar(a)}, ${ehQueixa(r) ? MOTIVOS[r.motivo] || "reclamação" : `${r.nota} ${r.nota === 1 ? "estrela" : "estrelas"}`}, ${atrasada(r) ? "sem resposta" : ROTULO[st]}`);
  c.style.setProperty("--c", COR[t] || "var(--accent)");

  // Cartão: a área e a situação; quem recebeu; o motivo (ou a nota) e a data; o relato; a resposta; quem reclamou.
  const topo = el("div", "rq-topo"), quem = el("div", "rq-alvo"), tx = el("span", "tx"), mot = el("div", "rq-mot");
  topo.append(el("span", "rq-area", nomeClasse(t)), situacao(r, st));
  tx.append(Object.assign(el("strong", null, eh(a.uid) ? "Você" : nomeCurto(a.nome)), { title: a.nome }));
  if (a.perfil) tx.appendChild(el("small", null, a.perfil));
  quem.append(avatar(a), tx);
  mot.append(ehQueixa(r) ? el("span", "rq-motivo", MOTIVOS[r.motivo] || "Reclamação") : estrelas({ total: 1, soma: r.nota }, { soEstrelas: true }), el("time", null, dataCurta(r.criadoEm)));
  c.append(topo, quem, mot, el("p", "rq-relato" + (r.comentario ? "" : " vazio"), r.comentario || "Nota sem comentário."));
  if (s?.texto) { const q = el("div", "rq-trecho"); q.append(el("b", null, eh(a.uid) ? "Sua resposta" : "Resposta"), el("span", null, s.texto)); c.appendChild(q); }
  const rod = el("div", "rq-rod"), de = el("span", "de");
  de.append(avatar(b), el("span", null, `De ${eh(b.uid) ? "você" : nomeCurto(b.nome)}`));
  rod.append(de, eh(a.uid) && !s?.texto && st !== "resolvida" ? el("span", "rq-acao", "Responder") : el("span", "rq-vermais", "Ver tudo"));
  c.appendChild(rod);
  c.addEventListener("click", () => abrirDetalhe(r));
  c.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); abrirDetalhe(r); } });
  return c;
}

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
  info.append(el("span", "rq-area", nomeClasse(t)), situacao(r, st));
  corpo.appendChild(info);

  // Onde a reclamação está: aberta, respondida, resolvida.
  const passos = el("ol", "rd-passos"), feito = [true, !!s?.texto, st === "resolvida"];
  [[ehQueixa(r) && (r.dados.aberturas || 1) > 1 ? "Reaberta" : "Aberta", r.criadoEm], ["Respondida", s?.texto && s.criadoEm], ["Resolvida", s?.resolvidoEm]].forEach(([n, d], i) => { const li = el("li", feito[i] ? "feito" : ""); li.append(el("i"), el("b", null, n), el("small", null, (feito[i] && dataCurta(d)) || "–")); passos.appendChild(li); });
  corpo.appendChild(passos);

  const nota = el("div", "rd-nota");
  if (ehQueixa(r)) nota.append(el("span", "rq-motivo", MOTIVOS[r.motivo] || "Reclamação"));
  else nota.append(estrelas({ total: 1, soma: r.nota }, { soEstrelas: true }), el("span", null, `Nota ${r.nota} de 5`));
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
        pintar(); pintarDetalhe(r);
        return;
      }
      // Pelo servidor (função "avaliacoes"): confere que é o negócio avaliado e grava (ou corrige) a resposta.
      await chamarFuncao("avaliacoes", "responderReclamacao", { avalId: r.id, texto });
      respostas.set(r.id, (await fb.getDoc(fb.doc(fb.db, "reclamacoes", r.id))).data());
      toast(s ? "Resposta atualizada" : "Resposta publicada");
      pintar();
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
      pintar(); pintarDetalhe(r);
      return;
    }
    await chamarFuncao("avaliacoes", "resolverReclamacao", { avalId: r.id, resolvido: sim });
    respostas.set(r.id, (await fb.getDoc(fb.doc(fb.db, "reclamacoes", r.id))).data());
    toast(sim ? "Obrigado! Reclamação marcada como resolvida." : "Reclamação reaberta");
    pintar();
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
    respostas.clear(); await carregar(); abrirPessoa(eu.uid, "enviadas");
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
  pintarMeuPainel();
  pintarPainelPessoa();
  pintarNumeros();
  const lista = $("listaRec");
  const itens = filtradas();
  lista.replaceChildren();
  if (!itens.length) {
    const v = el("div", "lista-vazia");
    let t = "Nada encontrado", d = "Tente outra situação, classe ou palavra.";
    if (!base().length && incertas.has(pessoa || "")) {
      t = "Não deu para carregar"; d = "Sem conexão agora. Não quer dizer que não há reclamações: confira de novo quando a internet voltar.";
      const b = el("button", "rq-bt leve"); b.type = "button"; b.textContent = "Tentar de novo"; b.addEventListener("click", () => { b.disabled = true; b.textContent = "Carregando..."; carregar().catch(() => {}).then(pintar); });
      v.append(el("strong", null, t), d, document.createElement("br"), b); lista.appendChild(v);
      $("maisRec").hidden = true; pintarOnde();
      return;
    }
    // No perfil, "Sem reclamações" já está escrito em cima.
    if (pessoa && lado === "recebidas" && !doLado().length) { $("maisRec").hidden = true; return; }
    if (!base().length) {
      const nm = eh(pessoa) ? "você" : primeiro(dadosPessoa(pessoa).nome);
      if (!pessoa) { t = "Nenhuma reclamação por aqui"; d = "Ninguém reclamou nem deu nota 1 ou 2 até agora."; }
      else { t = eh(pessoa) ? "Você não enviou reclamações" : `${nm} não enviou reclamações`; d = "Nenhuma reclamação aberta e nenhuma nota 1 ou 2 dada."; }
    }
    v.append(el("strong", null, t), d);
    lista.appendChild(v);
  }
  itens.slice(0, limite).forEach((r) => lista.appendChild(cartao(r)));
  // Acabou o que está na tela: o botão busca as próximas no servidor (lista do Brasil).
  $("maisRec").hidden = itens.length <= limite && !(temMais && !pessoa);
  pintarOnde();
}

// ---------- navegação entre painéis ----------
async function abrirPessoa(uid, l = "recebidas", empilhar = true) {
  pessoa = uid || ""; lado = l; limite = POR_PAGINA; negocioSo = ""; aba = "todas"; termo = $("searchInput").value = ""; marcarAba();
  if (faltaLer(pessoa)) { $("listaRec").replaceChildren(Object.assign(el("div", "lista-vazia"), { textContent: "Carregando reclamações..." })); try { await garantirPessoa(pessoa); } catch (e) { console.warn(e); } }
  if (empilhar) {
    const u = new URL(location.href);
    ["negocio", "aba", "pessoa", "lado"].forEach((k) => u.searchParams.delete(k));
    if (pessoa) { u.searchParams.set("pessoa", pessoa); if (lado !== "recebidas") u.searchParams.set("lado", lado); }
    history.pushState({ pessoa, lado }, "", u);
  }
  pintar();
  scrollTo({ top: 0 });
}
window.addEventListener("popstate", () => {
  const q = new URLSearchParams(location.search);
  const nova = q.get("pessoa") || "", ladoNovo = q.get("lado") === "enviadas" ? "enviadas" : "recebidas";
  if (nova === pessoa && ladoNovo === lado) return; // só fechou uma janela
  pessoa = nova; lado = ladoNovo; negocioSo = ""; limite = POR_PAGINA;
  fecharDetalhe();
  if (eu) (faltaLer(pessoa) ? garantirPessoa(pessoa).catch(() => {}) : Promise.resolve()).then(pintar);
});

// ---------- filtros ----------
function marcarAba() { document.querySelectorAll("#abasRec [data-aba]").forEach((x) => x.setAttribute("aria-selected", x.dataset.aba === aba ? "true" : "false")); }
document.querySelectorAll("#abasRec [data-aba]").forEach((b) => b.addEventListener("click", () => {
  aba = b.dataset.aba; limite = POR_PAGINA; marcarAba();
  pintar();
}));
$("filterChips").addEventListener("click", (e) => { const c = e.target.closest(".chip"); if (!c) return; classe = c.dataset.filter; limite = POR_PAGINA; setTimeout(pintar, 0); });
$("searchInput").addEventListener("input", (e) => { termo = e.target.value.trim().toLowerCase(); limite = POR_PAGINA; pintar(); });
$("maisRec").addEventListener("click", async () => {
  const bt = $("maisRec");
  if (filtradas().length <= limite && temMais && !pessoa) {
    bt.disabled = true; bt.textContent = "Carregando...";
    try { await carregarMais(); } catch (e) { console.warn(e); toast("Não foi possível carregar mais agora."); }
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
  const n = filtradas().length;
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
  if (f.cidadeIbge || f.cidade) ops.push(["cidade", rotuloOnde()]);
  if (!ops.some(([k]) => k === onde)) onde = "brasil";
  box.replaceChildren(...ops.map(([k, t]) => {
    const b = el("button", "chip" + (k === onde ? " active" : ""), t); b.type = "button";
    b.setAttribute("aria-pressed", k === onde ? "true" : "false");
    b.addEventListener("click", () => { onde = k; limite = POR_PAGINA; pintar(); });
    return b;
  }));
}
aoMudarLocal(() => { onde = "brasil"; if (eu) pintar(); });
$("ppAbas").querySelectorAll("[data-lado]").forEach((b) => b.addEventListener("click", () => { if (b.dataset.lado !== lado) abrirPessoa(pessoa, b.dataset.lado); }));
$("ppVoltar").addEventListener("click", () => abrirPessoa("", "recebidas"));
$("mpAbrir").addEventListener("click", () => abrirPessoa(eu.uid, "recebidas"));
$("btnAbrirReclamacao")?.addEventListener("click", () => { if (eu) escolherNegocio(); });
document.querySelectorAll("#meuPainel [data-lado]").forEach((b) => b.addEventListener("click", () => abrirPessoa(eu.uid, b.dataset.lado)));
$("recFechar").addEventListener("click", fecharDetalhe);
$("recModal").addEventListener("click", (e) => { if (e.target === $("recModal")) fecharDetalhe(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { fecharDetalhe(); fecharFiltros(); } });

// ---------- início ----------
(async function iniciar() {
  for (let i = 0; i < 100 && (!window.firebaseAuth || !window.firebaseDb); i++) await new Promise((r) => setTimeout(r, 50));
  if (!window.firebaseDb) return;
  const [auth, fs] = await Promise.all([
    import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js"),
    import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js")
  ]);
  fb = { ...fs, db: window.firebaseDb };
  auth.onAuthStateChanged(window.firebaseAuth, async (u) => {
    if (!u || eu) return;
    eu = u;
    // Endereços antigos: ?aba=recebidas (meu painel) e ?negocio=uid_tipo (painel do dono).
    if (url.get("pessoa")) { pessoa = url.get("pessoa"); lado = url.get("lado") === "enviadas" ? "enviadas" : "recebidas"; }
    else if (url.get("aba") === "recebidas") pessoa = eu.uid;
    else if (url.get("negocio")) {
      const n = url.get("negocio");
      pessoa = n.slice(0, n.lastIndexOf("_")) || "";
      negocioSo = n;
    }
    try {
      await carregar();
      // Link de um negócio sem reclamações: mostra o perfil inteiro, não uma lista vazia.
      if (negocioSo && !recebidasDe(pessoa).some((r) => r.negocioId === negocioSo)) negocioSo = "";
      pintar();
      // reclamacoes.html?abrir=negocioId (vindo do perfil do negócio): abre o formulário direto
      if (url.get("abrir")) negocioPorId(url.get("abrir")).then(iniciarQueixa);
    } catch (e) {
      console.error(e);
      $("listaRec").replaceChildren(Object.assign(el("div", "lista-vazia"), { textContent: "Não foi possível carregar as reclamações agora." }));
    }
  });
})();
