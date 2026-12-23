// =====================================================
// Help (pedido de ajuda, coleção `sos`) e localização ao vivo no chat pelo SERVIDOR (09/12/2026, item 6).
// Antes o aparelho gravava o pedido, o "vou ajudar", a escalada para quem está perto e as regras conferiam cada passo.
// Agora a função "help" faz isso. O que muda a cada poucos segundos (a posição de quem pediu e a de quem compartilha a
// localização ao vivo) continua indo direto pelas regras: passar pelo servidor deixaria mais lento e mais caro.
// Ações:
//   enviar     { id?, tipo, texto?, lat, lng, precisao?, avisados: [uid] ≤30, perto: agora|depois|nao, equipe }
//              → { id, suporteId? }. `id` vem do aparelho: se a conexão cair e o envio for repetido, não duplica.
//              Avisados: só quem tem vínculo aceito no Social com a pessoa (o resto é ignorado).
//              Equipe: o chamado urgente é aberto aqui (função suporte) quando quem está perto já é avisado ou não vai ser.
//   aceitar    { id }   "Vou ajudar": só uma pessoa (transação), quem foi avisado ou está perto (pedido público)
//   desistir   { id }   quem aceitou libera o pedido para outra pessoa
//   encerrar   { id, status: resolvido|cancelado }   quem pediu (os dois) ou quem ajuda (só resolvido)
//   escalar    { id, manual? }  ninguém do Social aceitou: avisa quem está perto (publico) e a equipe (chamado urgente)
//   perto      { lat, lng, raio } → { itens }   pedidos abertos perto (23/12/2026): sem o uid, o sobrenome nem o ponto exato
//   local      { conv, minutos, lat, lng, precisao?, rumo? } → { id }   começar a compartilhar a localização ao vivo
// Emergência não se bloqueia por sanção: só pede e-mail confirmado (como antes).
// =====================================================
import { HttpsError } from "firebase-functions/v2/https";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { TIPOS_SOS, RAIOS_ALERTA, geohash, vizinhos, distKm, sosVivo } from "./alertas-base.js";
import { acaoSuporte } from "./suporte.js";

const erro = (codigo, texto) => new HttpsError(codigo, texto);
const txt = (v, n) => String(v ?? "").replace(/[\u0000-\u0008\u000b-\u001f]/g, " ").trim().slice(0, n);
const idOk = (v) => typeof v === "string" && /^[A-Za-z0-9]{1,40}$/.test(v);
const ms = (t) => (t?.toMillis ? t.toMillis() : typeof t === "number" ? t : 0);
const par = (a, b) => (a < b ? `${a}_${b}` : `${b}_${a}`);
const diaBR = (agora = Date.now()) => new Date(agora - 3 * 3600e3).toISOString().slice(0, 10);
const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : NaN);
const r5 = (v) => Math.round(v * 1e5) / 1e5;
export const ESCALAR_MIN = 3, POR_DIA = 20, MINUTOS_VIVO = [15, 60, 480];

function exigirEmail(auth) {
  if (!auth) throw erro("unauthenticated", "Entre na sua conta.");
  if (auth.token?.email_verified !== true) throw erro("permission-denied", "Confirme seu e-mail para usar esta função.");
}
async function bloqueio(db, a, b) {
  const [x, y] = await Promise.all([db.doc(`bloqueios/${a}_${b}`).get(), db.doc(`bloqueios/${b}_${a}`).get()]);
  return x.exists || y.exists;
}
async function suspensa(db, uid) {
  const sc = await db.doc(`sancoes/${uid}`).get();
  return sc.exists && (sc.get("tipo") === "banimento" || ms(sc.get("ate")) > Date.now());
}
function ponto(d) {
  const lat = num(d.lat), lng = num(d.lng);
  if (!(lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180)) throw erro("invalid-argument", "Não deu para ler a sua localização.");
  const precisao = Math.max(0, Math.min(100000, Math.round(num(d.precisao) || 0)));
  return { lat: r5(lat), lng: r5(lng), precisao };
}

// Texto do chamado urgente da equipe (igual ao que o site montava).
function textoChamado(s, id, motivo) {
  const t = TIPOS_SOS[s.tipo]?.[0] || "Pedido de ajuda", n = (s.avisados || []).length;
  return [
    "PEDIDO DE AJUDA (HELP) · URGENTE",
    `O que está acontecendo: ${t}`,
    s.texto ? `Detalhes: “${s.texto}”` : "",
    `Onde: https://www.google.com/maps?q=${s.lat},${s.lng}${s.precisao ? ` (precisão de ${s.precisao} m)` : ""}`,
    `Social avisado: ${n} ${n === 1 ? "pessoa" : "pessoas"}.`,
    motivo,
    `Acompanhar ao vivo: https://helpfloripa.com.br/alertas.html?sos=${id}`
  ].filter(Boolean).join("\n").slice(0, 2000);
}
async function abrirChamado(db, auth, s, id, motivo) {
  const t = TIPOS_SOS[s.tipo]?.[0] || "Pedido de ajuda";
  const r = await acaoSuporte(db, auth, { acao: "abrir", categoria: "sos", assunto: `Help: ${t}`.slice(0, 120), texto: textoChamado(s, id, motivo) });
  return r.id;
}

// ---------- enviar ----------
async function enviar(db, auth, d) {
  exigirEmail(auth);
  const uid = auth.uid;
  if (!TIPOS_SOS[d.tipo]) throw erro("invalid-argument", "Escolha o que está acontecendo.");
  if (d.id != null && !idOk(d.id)) throw erro("invalid-argument", "Pedido inválido.");
  const perto = ["agora", "depois", "nao"].includes(d.perto) ? d.perto : "depois";
  const ref = d.id ? db.doc(`sos/${d.id}`) : db.collection("sos").doc();
  const ja = await ref.get();
  if (ja.exists) {
    if (ja.get("uid") !== uid) throw erro("already-exists", "Pedido inválido.");
    return { ok: true, id: ref.id, suporteId: ja.get("suporteId") || null, repetido: true };
  }
  // Avisados: só quem tem vínculo aceito no Social (ninguém usa o Help para mandar mensagem a desconhecidos).
  const pedidos = [...new Set((Array.isArray(d.avisados) ? d.avisados : []).filter((u) => idOk(u) && u !== uid))].slice(0, 30);
  const vincs = await Promise.all(pedidos.map((u) => db.doc(`vinculos/${par(uid, u)}`).get()));
  const avisados = pedidos.filter((_, i) => vincs[i].exists && vincs[i].get("status") === "aceito");
  const temSocial = avisados.length > 0;
  const publico = perto === "agora" || (perto === "depois" && !temSocial);
  const equipe = d.equipe !== false;
  const u = await db.doc(`usuarios/${uid}`).get();
  const p = ponto(d);
  const s = {
    uid, nome: txt(u.get("nome"), 80), tipo: d.tipo, texto: txt(d.texto, 300), ...p, geo4: geohash(p.lat, p.lng, 4),
    publico, avisados, status: "aberto", ajudanteId: "", equipe, escalarMin: perto === "depois" && temSocial ? ESCALAR_MIN : 0,
    criadoEm: FieldValue.serverTimestamp(), atualizadoEm: FieldValue.serverTimestamp()
  };
  const refLim = db.doc(`servidor_limites/${uid}`), dia = diaBR();
  await db.runTransaction(async (tx) => {
    const [lim, de] = await Promise.all([tx.get(refLim), tx.get(ref)]);
    if (de.exists) return; // chegou por outro envio repetido no meio do caminho
    const l = lim.data() || {}, n = l.dia === dia ? Number(l.sos || 0) : 0;
    if (n >= POR_DIA) throw erro("resource-exhausted", "Muitos pedidos de ajuda hoje. Em emergência, ligue 190, 192 ou 193.");
    if (l.dia === dia) tx.set(refLim, { sos: n + 1 }, { merge: true }); else tx.set(refLim, { dia, sos: 1 });
    tx.set(ref, s);
  });
  // Equipe: na hora quando quem está perto já foi avisado (ou não vai ser); senão, junto com a escalada.
  let suporteId = null;
  if (equipe && (publico || perto === "nao")) {
    try {
      suporteId = await abrirChamado(db, auth, s, ref.id, temSocial ? "" : "Sem ninguém no Social: equipe avisada na hora.");
      await ref.update({ suporteId, atualizadoEm: FieldValue.serverTimestamp() });
    } catch (e) { suporteId = null; } // o pedido já foi; a escalada tenta de novo
  }
  return { ok: true, id: ref.id, avisados, publico, suporteId };
}

// ---------- quem está perto (23/12/2026) ----------
// Antes o aparelho lia a coleção por região, e a regra de uma LISTA não consegue conferir bloqueio. Aqui o servidor confere
// tudo e manda só o que o cartão mostra; o pedido inteiro abre um a um (a regra confere de novo).
export const CELULAS_DIA = 40, POR_MINUTO = 30; // regiões diferentes por dia (ninguém varre o país) e pedidos por minuto
const CELULA_KM = 19; // altura de uma célula do geohash de 4 letras
const usoPerto = new Map(); // por cópia da função
const primeiro = (v) => txt(v, 80).split(" ")[0];
// As 9 células em volta cobrem ~19 km; no raio de 25 km entram também as de cima e de baixo.
export function celulasDoRaio(p, raio) {
  const d = Math.max(0, raio - CELULA_KM) / 111;
  return [...new Set([0, d, -d].flatMap((x) => vizinhos(Math.max(-89, Math.min(89, p.lat + x)), p.lng, 4)))];
}
async function perto(db, auth, d) {
  exigirEmail(auth);
  const uid = auth.uid, p = ponto(d), raio = RAIOS_ALERTA.includes(Number(d.raio)) ? Number(d.raio) : 10;
  const minuto = Math.floor(Date.now() / 60000), uso = usoPerto.get(uid);
  if (usoPerto.size > 5000) usoPerto.clear();
  usoPerto.set(uid, uso?.minuto === minuto ? { minuto, n: uso.n + 1 } : { minuto, n: 1 });
  if (usoPerto.get(uid).n > POR_MINUTO) throw erro("resource-exhausted", "Espere um minuto para atualizar de novo.");
  if (await suspensa(db, uid)) throw erro("permission-denied", "Sua conta está suspensa no momento, por isso não é possível ver os pedidos de ajuda.");
  const refLim = db.doc(`servidor_limites/${uid}`), dia = diaBR(), celula = geohash(p.lat, p.lng, 4);
  const listaDe = (l) => (l?.dia === dia && Array.isArray(l.helpCel) ? l.helpCel : []);
  if (!listaDe((await refLim.get()).data()).includes(celula)) await db.runTransaction(async (tx) => {
    const l = (await tx.get(refLim)).data() || {}, cel = listaDe(l);
    if (cel.includes(celula)) return;
    if (cel.length >= CELULAS_DIA) throw erro("resource-exhausted", "Você já consultou muitas regiões hoje. Tente de novo amanhã.");
    if (l.dia === dia) tx.set(refLim, { helpCel: [...cel, celula] }, { merge: true }); else tx.set(refLim, { dia, helpCel: [celula] });
  });
  const q = await db.collection("sos").where("publico", "==", true).where("status", "in", ["aberto", "atendido"]).where("geo4", "in", celulasDoRaio(p, raio)).limit(300).get();
  const achados = q.docs.map((x) => ({ id: x.id, ...x.data(), km: distKm(p, x.data()) }))
    .filter((s) => s.uid !== uid && s.km != null && s.km <= raio && sosVivo(s)).sort((a, b) => a.km - b.km).slice(0, 50);
  const donos = [...new Set(achados.map((s) => s.uid))];
  const blq = donos.length ? await db.getAll(...donos.flatMap((o) => [db.doc(`bloqueios/${uid}_${o}`), db.doc(`bloqueios/${o}_${uid}`)])) : [];
  const fora = new Set(donos.filter((_, i) => blq[i * 2].exists || blq[i * 2 + 1].exists));
  return {
    ok: true,
    itens: achados.filter((s) => !fora.has(s.uid)).map((s) => ({
      id: s.id, tipo: s.tipo, texto: txt(s.texto, 300), nome: primeiro(s.nome), status: s.status, ajudanteNome: primeiro(s.ajudanteNome),
      km: Math.round(s.km * 10) / 10, em: ms(s.criadoEm)
    }))
  };
}

// ---------- quem ajuda ----------
async function lerSos(tx, db, id) {
  if (!idOk(id)) throw erro("invalid-argument", "Pedido inválido.");
  const ref = db.doc(`sos/${id}`), s = await tx.get(ref);
  if (!s.exists) throw erro("not-found", "Pedido não encontrado.");
  return { ref, s: s.data() };
}
async function aceitar(db, auth, d) {
  exigirEmail(auth);
  const uid = auth.uid;
  // Pedir ajuda não se bloqueia por sanção, mas IR AO ENCONTRO de quem pediu sim: vê o lugar exato e abre a conversa.
  if (await suspensa(db, uid)) throw erro("permission-denied", "Sua conta está suspensa no momento, por isso não é possível aceitar pedidos de ajuda.");
  const u = await db.doc(`usuarios/${uid}`).get();
  let dono = "";
  await db.runTransaction(async (tx) => {
    const { ref, s } = await lerSos(tx, db, d.id);
    if (s.uid === uid) throw erro("failed-precondition", "Este pedido é seu.");
    if (!(s.publico === true || (s.avisados || []).includes(uid))) throw erro("permission-denied", "Você não tem acesso a este pedido.");
    if (s.status !== "aberto" || !sosVivo(s)) throw erro("failed-precondition", s.status === "atendido" ? "Outra pessoa já aceitou ajudar." : "Este pedido já foi encerrado.");
    if (await bloqueio(db, uid, s.uid)) throw erro("permission-denied", "Não é possível ajudar nesta conversa.");
    dono = s.uid;
    tx.update(ref, { status: "atendido", ajudanteId: uid, ajudanteNome: txt(u.get("nome"), 80), aceitoEm: FieldValue.serverTimestamp(), atualizadoEm: FieldValue.serverTimestamp() });
  });
  return { ok: true, dono };
}
async function desistir(db, auth, d) {
  if (!auth) throw erro("unauthenticated", "Entre na sua conta.");
  await db.runTransaction(async (tx) => {
    const { ref, s } = await lerSos(tx, db, d.id);
    if (s.ajudanteId !== auth.uid || s.status !== "atendido") throw erro("failed-precondition", "Você não está ajudando neste pedido.");
    tx.update(ref, { status: "aberto", ajudanteId: "", ajudanteNome: "", aceitoEm: null, atualizadoEm: FieldValue.serverTimestamp() });
  });
  return { ok: true };
}
async function encerrar(db, auth, d) {
  if (!auth) throw erro("unauthenticated", "Entre na sua conta.");
  if (!["resolvido", "cancelado"].includes(d.status)) throw erro("invalid-argument", "Situação inválida.");
  await db.runTransaction(async (tx) => {
    const { ref, s } = await lerSos(tx, db, d.id);
    const dono = s.uid === auth.uid, ajudante = s.ajudanteId === auth.uid && s.ajudanteId !== "";
    if (!dono && !(ajudante && d.status === "resolvido")) throw erro("permission-denied", "Só quem pediu pode cancelar.");
    if (!["aberto", "atendido"].includes(s.status)) throw erro("failed-precondition", "Este pedido já foi encerrado.");
    tx.update(ref, { status: d.status, fimEm: FieldValue.serverTimestamp(), atualizadoEm: FieldValue.serverTimestamp() });
  });
  return { ok: true };
}

// ---------- escalar ----------
async function escalar(db, auth, d) {
  if (!auth) throw erro("unauthenticated", "Entre na sua conta.");
  if (!idOk(d.id)) throw erro("invalid-argument", "Pedido inválido.");
  const ref = db.doc(`sos/${d.id}`);
  let s = null;
  await db.runTransaction(async (tx) => {
    const r = await lerSos(tx, db, d.id);
    s = r.s;
    if (s.uid !== auth.uid) throw erro("permission-denied", "Só quem pediu pode avisar quem está perto.");
    if (!sosVivo(s)) throw erro("failed-precondition", "Este pedido já foi encerrado.");
    if (s.publico === true) return;
    tx.update(ref, { publico: true, escaladoEm: FieldValue.serverTimestamp(), atualizadoEm: FieldValue.serverTimestamp() });
  });
  let suporteId = s.suporteId || null;
  if (s.equipe !== false && !suporteId) {
    const n = (s.avisados || []).length;
    try {
      suporteId = await abrirChamado(db, auth, s, d.id, `Ninguém do Social (${n}) aceitou em ${s.escalarMin || ESCALAR_MIN} min${d.manual ? " (a pessoa pediu para avisar todos)" : ""}.`);
      await ref.update({ suporteId, atualizadoEm: FieldValue.serverTimestamp() });
    } catch { suporteId = null; }
  }
  return { ok: true, suporteId };
}

// ---------- pedidos esquecidos abertos (22/12/2026) ----------
// Passou de 3 horas (sosVivo): o site já não mostra, mas o documento continuava aberto para quem está perto, com o nome e
// o lugar exato de quem pediu. A horaCerta (a cada 5 min) encerra como "expirado" com 10 min de folga.
export async function expirarSos(db, agora = Date.now()) {
  const s = await db.collection("sos").where("status", "in", ["aberto", "atendido"]).limit(500).get();
  const velhos = s.docs.filter((d) => ms(d.get("criadoEm")) && !sosVivo(d.data(), agora - 10 * 60e3));
  let n = 0;
  for (const d of velhos) {
    // só se ninguém mexeu no meio (resolvido na mesma hora continua resolvido)
    try { await d.ref.update({ status: "expirado", fimEm: FieldValue.serverTimestamp(), atualizadoEm: FieldValue.serverTimestamp() }, { lastUpdateTime: d.updateTime }); n++; }
    catch (e) { console.warn("help: não expirou agora", d.id, e?.code || e?.message); }
  }
  return { sosExpirados: n };
}

// ---------- localização ao vivo no chat ----------
async function local(db, auth, d) {
  exigirEmail(auth);
  const uid = auth.uid, conv = String(d.conv || "");
  const ids = conv.split("_");
  if (ids.length !== 2 || !ids.includes(uid) || !ids.every(idOk) || ids[0] >= ids[1]) throw erro("invalid-argument", "Conversa inválida.");
  const minutos = MINUTOS_VIVO.includes(Number(d.minutos)) ? Number(d.minutos) : null;
  if (!minutos) throw erro("invalid-argument", "Escolha por quanto tempo.");
  const outro = ids.find((x) => x !== uid);
  const [c, blq] = await Promise.all([db.doc(`conversas/${conv}`).get(), bloqueio(db, uid, outro)]);
  if (!c.exists) throw erro("not-found", "Conversa não encontrada.");
  if (blq) throw erro("permission-denied", "Não é possível compartilhar nesta conversa.");
  const pd = c.get("pedido");
  if (pd && pd.status && pd.status !== "aceito") throw erro("failed-precondition", "Espere a pessoa aceitar a conversa para compartilhar a localização.");
  const p = ponto(d), rumo = Math.round(num(d.rumo) || 0) % 360;
  const ref = db.collection("locais_vivos").doc();
  const ate = Timestamp.fromMillis(Date.now() + minutos * 60000 - 5000);
  await ref.set({
    uid, conv, participantes: [...ids].sort(), ...p, rumo, ate, parado: false,
    criadoEm: FieldValue.serverTimestamp(), atualizadoEm: FieldValue.serverTimestamp()
  });
  return { ok: true, id: ref.id, ate: ate.toMillis() };
}

// ---------- entrada ----------
const ACOES = { enviar, aceitar, desistir, encerrar, escalar, local, perto };
export async function acaoHelp(db, auth, d = {}) {
  const fn = ACOES[d?.acao];
  if (!fn) throw erro("invalid-argument", "Ação desconhecida.");
  if (!auth) throw erro("unauthenticated", "Entre na sua conta.");
  return fn(db, auth, d);
}
