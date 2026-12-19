// =====================================================
// Presentes pelo SERVIDOR (09/12/2026, item 6). Antes o aparelho gravava presentes/{id} e as regras conferiam quem pode
// mandar, os itens (com o preço que o próprio aparelho mandava), o negócio aberto e cada mudança de situação. Agora a
// função "presentes" faz isso e o preço dos itens vem do cardápio do negócio (o aparelho manda só qual item e quantos).
// Ações:
//   enviar    { para, tipo, mimo?, mensagem?, valor?, negocioId?, itens?: [{i, qtd}] ≤10, corridaId? } → { id, resumo, emoji }
//             corridaId = gorjeta (Pix) para quem levou uma entrega/corrida concluída: vale sempre.
//   responder { id, aceitar: true|false }   quem recebe, enquanto está "pendente"
//   cancelar  { id }                        quem mandou, enquanto está "pendente"
//   usar      { id }                        quem recebe, produto ou vale aceito (o pedido/cartão vai pelo Mensagens)
//   concluir  { id }                        qualquer um dos dois, aceito ou usado
// O cartão no Mensagens continua sendo mandado pelo site (a conversa segue as regras de sempre).
// =====================================================
import { HttpsError } from "firebase-functions/v2/https";
import { FieldValue } from "firebase-admin/firestore";
import { MIMOS, VALOR_MAX_PRESENTE, resumoPresente, emojiPresente } from "./presentes-base.js";

const erro = (codigo, texto) => new HttpsError(codigo, texto);
const txt = (v, n) => String(v ?? "").replace(/[\u0000-\u0008\u000b-\u001f]/g, " ").trim().slice(0, n);
const idOk = (v) => typeof v === "string" && /^[A-Za-z0-9_-]{1,60}$/.test(v);
const ms = (t) => (t?.toMillis ? t.toMillis() : typeof t === "number" ? t : 0);
const par = (a, b) => (a < b ? `${a}_${b}` : `${b}_${a}`);
const diaBR = (agora = Date.now()) => new Date(agora - 3 * 3600e3).toISOString().slice(0, 10);
const reais = (v) => Math.round(Number(v) * 100) / 100;
export const TIPOS = ["mimo", "pix", "produto", "corrida", "entrega", "vale"];
export const POR_DIA = 30;

async function contaLiberada(db, auth) {
  if (!auth) throw erro("unauthenticated", "Entre na sua conta.");
  if (auth.token?.email_verified !== true) throw erro("permission-denied", "Confirme seu e-mail para mandar presentes.");
  const s = await db.doc(`sancoes/${auth.uid}`).get();
  if (s.exists && (s.get("tipo") === "banimento" || ms(s.get("ate")) > Date.now())) throw erro("permission-denied", "Sua conta está com uma restrição no momento.");
}
async function bloqueio(db, a, b) {
  const [x, y] = await Promise.all([db.doc(`bloqueios/${a}_${b}`).get(), db.doc(`bloqueios/${b}_${a}`).get()]);
  return x.exists || y.exists;
}
// Quem pode mandar: pref_publicas/{para}.presentes (todos | seguindo = quem eu sigo e meus vínculos | vinculos | ninguem).
export async function presentePermitido(db, de, para) {
  const [p, v, r] = await Promise.all([db.doc(`pref_publicas/${para}`).get(), db.doc(`vinculos/${par(de, para)}`).get(), db.doc(`relacoes/${para}_${de}`).get()]);
  const q = (p.exists && p.get("presentes")) || "seguindo";
  const vinculo = v.exists && v.get("status") === "aceito";
  return q === "todos" || (["seguindo", "vinculos"].includes(q) && vinculo) || (q === "seguindo" && r.exists);
}
// Escondido pela equipe/pela conta ou agendado: não recebe presente.
const negocioNoAr = (n) => !!n && !(ms(n.ocultoAte) > Date.now()) && !(ms(n.agendadoPara) > Date.now()) && n.guardado !== true;

// ---------- enviar ----------
async function enviar(db, auth, d) {
  await contaLiberada(db, auth);
  const de = auth.uid, para = d.para;
  if (!idOk(para) || para === de) throw erro("invalid-argument", "Escolha para quem é o presente.");
  const tipo = TIPOS.includes(d.tipo) ? d.tipo : null;
  if (!tipo) throw erro("invalid-argument", "Escolha o presente.");
  const corridaId = d.corridaId ? String(d.corridaId) : "";
  if (corridaId && (!idOk(corridaId) || tipo !== "pix")) throw erro("invalid-argument", "Gorjeta inválida.");
  const [eu, ele, blq] = await Promise.all([db.doc(`usuarios/${de}`).get(), db.doc(`perfis_publicos/${para}`).get(), bloqueio(db, de, para)]);
  if (!ele.exists) throw erro("not-found", "Pessoa não encontrada.");
  if (blq) throw erro("permission-denied", "Não é possível mandar presente para esta pessoa.");
  if (corridaId) {
    const c = await db.doc(`corridas/${corridaId}`).get();
    if (!c.exists || c.get("clienteId") !== de || c.get("entregadorId") !== para || c.get("status") !== "concluida")
      throw erro("failed-precondition", "Gorjeta só para quem levou uma entrega ou corrida sua já concluída.");
  } else if (!(await presentePermitido(db, de, para))) {
    throw erro("permission-denied", "Esta pessoa não recebe presentes de você (ela escolhe quem pode mandar).");
  }
  const doc = {
    de, deNome: txt(eu.get("nome"), 80), para, paraNome: txt(ele.get("nome"), 80), tipo,
    mensagem: txt(d.mensagem, 300), status: "pendente", criadoEm: FieldValue.serverTimestamp(), atualizadoEm: FieldValue.serverTimestamp()
  };
  if (tipo === "mimo") {
    if (!MIMOS[d.mimo]) throw erro("invalid-argument", "Escolha o mimo.");
    doc.mimo = d.mimo;
  } else if (tipo === "produto") {
    const n = await negocioDoPresente(db, d.negocioId, ["delivery", "lojinha"]);
    const lista = Array.isArray(d.itens) ? d.itens : [];
    if (!lista.length || lista.length > 10) throw erro("invalid-argument", "Escolha de 1 a 10 itens.");
    const usados = new Set();
    doc.itens = lista.map((x) => {
      const i = Number(x?.i), qtd = Number(x?.qtd);
      const it = Array.isArray(n.itens) ? n.itens[i] : null;
      if (!Number.isInteger(i) || usados.has(i) || !it || it.disponivel === false || !(Number(it.preco) > 0)) throw erro("failed-precondition", "Um dos itens mudou ou não está mais à venda. Escolha de novo.");
      if (!Number.isInteger(qtd) || qtd < 1 || qtd > 99) throw erro("invalid-argument", "Quantidade inválida.");
      usados.add(i);
      return { nome: txt(it.nome || "Item", 60), preco: reais(it.preco), qtd };
    });
    doc.valor = reais(doc.itens.reduce((s, x) => s + x.preco * x.qtd, 0));
    if (doc.valor > VALOR_MAX_PRESENTE) throw erro("invalid-argument", `O presente pode ter até R$ ${VALOR_MAX_PRESENTE} em itens.`);
    Object.assign(doc, { negocioId: n.id, negocioNome: txt(n.nome, 80), donoId: n.donoId });
  } else {
    const valor = reais(d.valor);
    if (!(valor >= 1 && valor <= VALOR_MAX_PRESENTE)) throw erro("invalid-argument", `O valor vai de R$ 1 a R$ ${VALOR_MAX_PRESENTE}.`);
    doc.valor = valor;
    if (tipo === "vale") {
      const n = await negocioDoPresente(db, d.negocioId);
      Object.assign(doc, { negocioId: n.id, negocioNome: txt(n.nome, 80), donoId: n.donoId });
    }
  }
  if (corridaId) doc.corridaId = corridaId;
  const ref = db.collection("presentes").doc(), refLim = db.doc(`servidor_limites/${de}`), dia = diaBR();
  await db.runTransaction(async (tx) => {
    const lim = (await tx.get(refLim)).data() || {};
    const k = lim.dia === dia ? Number(lim.pres || 0) : 0;
    if (k >= POR_DIA) throw erro("resource-exhausted", `Você já mandou ${POR_DIA} presentes hoje. Tente amanhã.`);
    if (lim.dia === dia) tx.set(refLim, { pres: k + 1 }, { merge: true }); else tx.set(refLim, { dia, pres: 1 });
    tx.set(ref, doc);
  });
  return { ok: true, id: ref.id, resumo: resumoPresente(doc).slice(0, 80), emoji: emojiPresente(doc), valor: doc.valor ?? null };
}
async function negocioDoPresente(db, id, tipos) {
  if (!idOk(id)) throw erro("invalid-argument", "Escolha o negócio.");
  const s = await db.doc(`negocios/${id}`).get();
  const n = s.exists ? { id: s.id, ...s.data() } : null;
  if (!negocioNoAr(n) || !n.donoId) throw erro("failed-precondition", "Este negócio não está disponível no momento.");
  if (tipos && !tipos.includes(n.tipo)) throw erro("invalid-argument", "Escolha um delivery ou uma loja.");
  return n;
}

// ---------- mudar a situação ----------
async function mudar(db, auth, id, fn) {
  if (!auth) throw erro("unauthenticated", "Entre na sua conta.");
  if (!idOk(id)) throw erro("invalid-argument", "Presente inválido.");
  const ref = db.doc(`presentes/${id}`);
  let novo = "";
  await db.runTransaction(async (tx) => {
    const s = await tx.get(ref);
    if (!s.exists) throw erro("not-found", "Presente não encontrado.");
    const p = s.data();
    if (![p.de, p.para].includes(auth.uid)) throw erro("not-found", "Presente não encontrado.");
    const campos = fn(p, auth.uid === p.para);
    novo = campos.status;
    tx.update(ref, { ...campos, atualizadoEm: FieldValue.serverTimestamp() });
  });
  return { ok: true, status: novo };
}
const agora = () => FieldValue.serverTimestamp();
function responder(db, auth, d) {
  return mudar(db, auth, d.id, (p, recebi) => {
    if (!recebi) throw erro("permission-denied", "Só quem recebeu responde o presente.");
    if (p.status !== "pendente") throw erro("failed-precondition", "Este presente já foi respondido.");
    return { status: d.aceitar === true ? "aceito" : "recusado", respondidoEm: agora() };
  });
}
function cancelar(db, auth, d) {
  return mudar(db, auth, d.id, (p, recebi) => {
    if (recebi) throw erro("permission-denied", "Só quem mandou pode desistir.");
    if (p.status !== "pendente") throw erro("failed-precondition", "A pessoa já respondeu: não dá mais para desistir.");
    return { status: "cancelado" };
  });
}
function usar(db, auth, d) {
  return mudar(db, auth, d.id, (p, recebi) => {
    if (!recebi || !["produto", "vale"].includes(p.tipo)) throw erro("permission-denied", "Este presente não se usa por aqui.");
    if (p.status !== "aceito") throw erro("failed-precondition", p.status === "usado" ? "Este presente já foi usado." : "Aceite o presente antes de usar.");
    return { status: "usado", usadoEm: agora() };
  });
}
function concluir(db, auth, d) {
  return mudar(db, auth, d.id, (p) => {
    if (!["aceito", "usado"].includes(p.status)) throw erro("failed-precondition", "Este presente ainda não pode ser concluído.");
    // Aceito só se conclui no Pix (pago fora do site). Produto, vale, corrida e entrega precisam ser usados antes: senão quem
    // mandou podia "concluir" e tirar o presente de quem recebeu antes dela usar.
    if (p.status === "aceito" && p.tipo !== "pix" && p.tipo !== "mimo") throw erro("failed-precondition", "Este presente ainda não foi usado por quem recebeu.");
    return { status: "concluido", concluidoEm: agora() };
  });
}

// ---------- entrada ----------
const ACOES = { enviar, responder, cancelar, usar, concluir };
export async function acaoPresentes(db, auth, d = {}) {
  const fn = ACOES[d?.acao];
  if (!fn) throw erro("invalid-argument", "Ação desconhecida.");
  if (!auth) throw erro("unauthenticated", "Entre na sua conta.");
  return fn(db, auth, d);
}
