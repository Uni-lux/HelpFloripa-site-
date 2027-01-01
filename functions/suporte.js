// =====================================================
// Suporte pelo SERVIDOR, lado da pessoa (09/12/2026). Antes o aparelho gravava o chamado com a prioridade, a lista
// suporte_abertos/{uid} (limite de 3 em andamento) e o contador do dia, e as regras conferiam tudo. Agora a função
// "suporte" faz isso: conta os chamados em andamento direto na coleção (a lista suporte_abertos deixou de existir),
// calcula a prioridade pelo assunto e pelo plano (suporte-fila.js, a MESMA conta do site e do painel) e grava o e-mail
// do login e o nome da conta. O lado da equipe (responder, assumir, transferir, notas) continua no painel.
// Ações:
//   abrir    { assunto, categoria, texto, anexos?: [{tipo, url, nome}] ≤3 }  → { id, prioridade }
//            SOS (Help) não conta no limite nem no do dia e entra sempre urgente.
//   mensagem { id, texto, anexo? }   escrever no próprio chamado (encerrado = reabre, contando no limite)
//   status   { id, status: aberto|fechado }   encerrar ou reabrir (reabrir conta no limite)
// Não exige e-mail confirmado nem conta sem sanção: quem foi suspenso precisa poder contestar.
// =====================================================
import { contarDia } from "./limite-dia.js";
import { dataPdfPerigoso } from "./exame-arquivo.js";
import { HttpsError } from "firebase-functions/v2/https";
import { FieldValue } from "firebase-admin/firestore";
import { prioridadeDe, MAX_ABERTOS } from "./suporte-fila.js";
import { nivelPlano } from "./planos-base.js";

const erro = (codigo, texto) => new HttpsError(codigo, texto);
const txt = (v, n) => String(v ?? "").replace(/[\u0000-\u0008\u000b-\u001f]/g, " ").trim().slice(0, n);
const idOk = (v) => typeof v === "string" && /^[A-Za-z0-9]{1,40}$/.test(v);
const diaBR = (agora = Date.now()) => new Date(agora - 3 * 3600e3).toISOString().slice(0, 10);
export const CATEGORIAS = ["conta", "pagamento", "golpe", "denuncia", "contestacao", "negocio", "sugestao", "outro", "sos"];
export const POR_DIA = 5; // chamados novos por dia (SOS fora)
const MAX_TEXTO = 2000;

// Anexo: foto (JPEG) ou PDF dentro da mensagem, ou um arquivo da pasta suporte/{uid}/ do Storage.
const semPerigo = (a) => { const m = dataPdfPerigoso(a?.url); if (m) throw erro("invalid-argument", m); };
export function anexoOk(a, uid) {
  if (!a || typeof a !== "object") return false;
  if (Object.keys(a).some((k) => !["tipo", "url", "nome"].includes(k))) return false;
  if (!["imagem", "video", "arquivo"].includes(a.tipo)) return false;
  if (typeof a.url !== "string" || a.url.length > 750000) return false;
  if (a.nome != null && (typeof a.nome !== "string" || a.nome.length > 120)) return false;
  const pasta = `suporte%2F${uid}%2F`;
  return /^data:(image\/jpeg|application\/pdf);base64,/.test(a.url)
    || a.url.startsWith(`https://firebasestorage.googleapis.com/v0/b/helpfloripa-61e0d.firebasestorage.app/o/${pasta}`)
    || (process.env.FUNCTIONS_EMULATOR === "true" && /^http:\/\/127\.0\.0\.1:9199\/v0\/b\//.test(a.url) && a.url.split("/o/")[1]?.startsWith(pasta));
}
const limparAnexo = (a) => ({ tipo: a.tipo, url: a.url, ...(a.nome ? { nome: txt(a.nome, 120) } : {}) });

// Chamados em andamento da pessoa que contam no limite (SOS e conversas abertas pela equipe ficam fora).
const contaNoLimite = (c) => c.status !== "fechado" && c.categoria !== "sos" && !c.abertoPor;
async function emAndamento(tx, db, uid, menos = "") {
  const s = await tx.get(db.collection("suporte").where("uid", "==", uid).limit(200));
  return s.docs.filter((d) => d.id !== menos && contaNoLimite(d.data())).length;
}
const textoLimite = `Você já tem ${MAX_ABERTOS} chamados em andamento. Continue por um deles ou espere a equipe responder.`;

// ---------- abrir ----------
async function abrir(db, auth, d) {
  const uid = auth.uid;
  const categoria = CATEGORIAS.includes(d.categoria) ? d.categoria : null;
  if (!categoria) throw erro("invalid-argument", "Escolha o assunto do chamado.");
  const assunto = txt(d.assunto, 120), texto = String(d.texto ?? "").trim().slice(0, MAX_TEXTO);
  if (assunto.length < 3) throw erro("invalid-argument", "Escreva um resumo do assunto.");
  if (texto.length < (categoria === "sos" ? 1 : 10)) throw erro("invalid-argument", "Conte um pouco mais (mínimo de 10 caracteres).");
  const anexos = Array.isArray(d.anexos) ? d.anexos : [];
  if (anexos.length > 3 || anexos.some((a) => !anexoOk(a, uid))) throw erro("invalid-argument", "Anexo inválido (até 3 fotos, vídeos ou PDF).");
  for (const a of anexos) semPerigo(a);
  const [u, plano] = await Promise.all([db.doc(`usuarios/${uid}`).get(), db.doc(`planos/${uid}`).get()]);
  const prioridade = prioridadeDe(categoria, plano.exists ? nivelPlano(plano.data()) : 0);
  const ref = db.collection("suporte").doc();
  const refLim = db.doc(`servidor_limites/${uid}`), dia = diaBR();
  await db.runTransaction(async (tx) => {
    const lim = categoria === "sos" ? null : (await tx.get(refLim)).data() || {};
    if (lim) {
      if ((await emAndamento(tx, db, uid)) >= MAX_ABERTOS) throw erro("resource-exhausted", textoLimite);
      const n = lim.dia === dia ? Number(lim.sup || 0) : 0;
      if (n >= POR_DIA) throw erro("resource-exhausted", `Você já abriu ${POR_DIA} chamados hoje. Continue pelos que já estão abertos ou tente amanhã.`);
      if (lim.dia === dia) tx.set(refLim, { sup: n + 1 }, { merge: true }); else tx.set(refLim, { dia, sup: 1 });
    }
    tx.set(ref, {
      uid, nome: txt(u.get("nome"), 80), email: txt(auth.token?.email, 120), assunto, categoria, prioridade,
      status: "aberto", criadoEm: FieldValue.serverTimestamp(), atualizadoEm: FieldValue.serverTimestamp(), ultimaDe: "usuario"
    });
    tx.set(ref.collection("mensagens").doc("inicio"), { autorId: uid, equipe: false, texto, em: FieldValue.serverTimestamp() });
    anexos.forEach((a, i) => tx.set(ref.collection("mensagens").doc(`inicio_${i + 1}`), { autorId: uid, equipe: false, texto: "", anexo: limparAnexo(a), em: FieldValue.serverTimestamp() }));
  });
  return { ok: true, id: ref.id, prioridade };
}

async function meuChamado(tx, db, uid, id) {
  if (!idOk(id)) throw erro("invalid-argument", "Chamado inválido.");
  const ref = db.doc(`suporte/${id}`);
  const s = await tx.get(ref);
  if (!s.exists || s.get("uid") !== uid) throw erro("not-found", "Chamado não encontrado.");
  return { ref, c: s.data() };
}
// Reabrir um encerrado conta de novo no limite (SOS e conversas abertas pela equipe, não).
async function podeReabrir(tx, db, uid, id, c) {
  if (c.status === "fechado" && c.categoria !== "sos" && !c.abertoPor && (await emAndamento(tx, db, uid, id)) >= MAX_ABERTOS)
    throw erro("resource-exhausted", `Você já tem ${MAX_ABERTOS} chamados em andamento. Encerre um deles para reabrir este.`);
}

// ---------- escrever no próprio chamado ----------
async function mensagem(db, auth, d) {
  const uid = auth.uid, texto = String(d.texto ?? "").trim().slice(0, MAX_TEXTO);
  const anexo = d.anexo || null;
  if (anexo && !anexoOk(anexo, uid)) throw erro("invalid-argument", "Anexo inválido.");
  if (!texto && !anexo) throw erro("invalid-argument", "Escreva a mensagem.");
  semPerigo(anexo);
  await contarDia(db, uid, "supMsg");
  await db.runTransaction(async (tx) => {
    const { ref, c } = await meuChamado(tx, db, uid, d.id);
    await podeReabrir(tx, db, uid, d.id, c);
    tx.set(ref.collection("mensagens").doc(), { autorId: uid, equipe: false, texto, ...(anexo ? { anexo: limparAnexo(anexo) } : {}), em: FieldValue.serverTimestamp() });
    tx.update(ref, { status: "aberto", atualizadoEm: FieldValue.serverTimestamp(), ultimaDe: "usuario" });
  });
  return { ok: true };
}

// ---------- encerrar ou reabrir ----------
async function status(db, auth, d) {
  if (!["aberto", "fechado"].includes(d.status)) throw erro("invalid-argument", "Situação inválida.");
  await db.runTransaction(async (tx) => {
    const { ref, c } = await meuChamado(tx, db, auth.uid, d.id);
    if (d.status === "aberto") await podeReabrir(tx, db, auth.uid, d.id, c);
    tx.update(ref, { status: d.status, atualizadoEm: FieldValue.serverTimestamp(), ultimaDe: "usuario" });
  });
  return { ok: true };
}

// ---------- entrada ----------
const ACOES = { abrir, mensagem, status };
export async function acaoSuporte(db, auth, d = {}) {
  const fn = ACOES[d?.acao];
  if (!fn) throw erro("invalid-argument", "Ação desconhecida.");
  if (!auth) throw erro("unauthenticated", "Entre na sua conta.");
  return fn(db, auth, d);
}
