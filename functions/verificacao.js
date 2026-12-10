// Verificação do perfil (selo azul) pelo servidor: o pedido com a foto do documento e a selfie, o cancelamento e a
// decisão da moderação. As regras de verificacoes ficam só de leitura (a pessoa lê o dela; a moderação lê todos).
//
//   Pessoa:     pedir     { categoria, nomeLegal, conhecidoComo, documentoTipo, documento, selfie, links, motivo }
//               cancelar  {}                       (as duas fotos são apagadas junto)
//   Moderação:  analisar  { uid }                  pendente → em_analise (as fotos ficam até a decisão)
//               decidir   { uid, aprovar, motivo, idade? } aprovada: selo + negócios "sem verificação" voltam ao ar;
//                                                  recusada: motivo para a pessoa (pede de novo em 30 dias).
//               Nas duas, a foto do documento e a selfie saem do pedido NA MESMA gravação da decisão.
// Ninguém da moderação decide o próprio pedido (só um dono). Menor de 18 anos não pede nem é aprovado.
import { HttpsError } from "firebase-functions/v2/https";
import { FieldValue } from "firebase-admin/firestore";
import { equipe, registrar, avisar, devolver, idade, MARCA_SEM_VERIF } from "./moderacao.js";

const DIA = 864e5, ESPERA_DIAS = 30, CONTA_MIN_DIAS = 7, IDADE_MIN = 18, POR_DIA = 5;
const CATEGORIAS = ["pessoa", "profissional", "negocio", "publica", "organizacao"];
const DOCUMENTOS = ["rg", "cnh", "passaporte", "rne", "cnpj"];
const erro = (codigo, texto) => new HttpsError(codigo, texto);
const txt = (v, n) => String(v ?? "").replace(/[\u0000-\u0009\u000b-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
const texto = (v, n) => String(v ?? "").replace(/[\u0000-\u0009\u000b-\u001f]/g, " ").trim().slice(0, n);
const idOk = (v) => typeof v === "string" && /^[A-Za-z0-9_-]{1,160}$/.test(v);
const ms = (t) => t?.toMillis?.() ?? (typeof t === "number" ? t : 0);
const diaBR = () => new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10);
const dataBR = (t) => new Date(t).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", day: "numeric", month: "long" });

// Foto JPEG em base64 (começa com FF D8 FF = "/9j/"), dentro do limite.
function fotoJpeg(v, limite, nome) {
  if (typeof v !== "string" || !v) throw erro("invalid-argument", `Envie a ${nome}.`);
  if (v.length > limite) throw erro("invalid-argument", `A ${nome} ficou grande demais. Tire outra, com menos zoom.`);
  if (!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(v)) throw erro("invalid-argument", `A ${nome} precisa ser uma foto (JPEG).`);
  return v;
}
function links(v) {
  if (v == null) return [];
  if (!Array.isArray(v) || v.length > 3) throw erro("invalid-argument", "Envie até 3 links.");
  return v.map((x) => String(x || "").trim()).filter(Boolean).map((x) => {
    const l = /^https?:\/\//i.test(x) ? x : "https://" + x;
    // Só endereço de site de verdade (nada de "javascript:", "data:" ou outro esquema).
    if (l.length > 200 || !/^https?:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}(:\d{1,5})?([/?#][^\s]*)?$/i.test(l)) throw erro("invalid-argument", "Um dos links não parece um endereço de site.");
    return l;
  });
}

// ---------- pessoa ----------
async function pedir(db, auth, d) {
  if (auth.token?.email_verified !== true) throw erro("permission-denied", "Confirme seu e-mail antes de pedir a verificação.");
  const uid = auth.uid;
  const categoria = CATEGORIAS.includes(d.categoria) ? d.categoria : "";
  if (!categoria) throw erro("invalid-argument", "Escolha o tipo de perfil.");
  const nomeLegal = txt(d.nomeLegal, 120);
  if (nomeLegal.length < 5) throw erro("invalid-argument", "Escreva o nome como está no documento.");
  const documentoTipo = DOCUMENTOS.includes(d.documentoTipo) ? d.documentoTipo : "";
  if (!documentoTipo) throw erro("invalid-argument", "Escolha o tipo de documento.");
  const pedido = {
    uid, categoria, nomeLegal, conhecidoComo: txt(d.conhecidoComo, 80), documentoTipo,
    documento: fotoJpeg(d.documento, 700000, "foto do documento"), selfie: fotoJpeg(d.selfie, 450000, "selfie com o documento"),
    links: links(d.links), motivo: texto(d.motivo, 500), status: "pendente",
    criadoEm: FieldValue.serverTimestamp(), atualizadoEm: FieldValue.serverTimestamp()
  };
  const vRef = db.doc(`verificacoes/${uid}`), uRef = db.doc(`usuarios/${uid}`), lRef = db.doc(`servidor_limites/${uid}`);
  await db.runTransaction(async (tx) => {
    const [v, u, s, l] = await Promise.all([tx.get(vRef), tx.get(uRef), tx.get(db.doc(`sancoes/${uid}`)), tx.get(lRef)]);
    const agora = Date.now();
    if (s.exists && (s.get("tipo") === "banimento" || ms(s.get("ate")) > agora)) throw erro("permission-denied", "Contas com suspensão não podem pedir o selo.");
    const conta = u.data() || {};
    if (conta.verificado === true) throw erro("failed-precondition", "Seu perfil já é verificado.");
    const anos = idade(conta.dataNascimento);
    if (anos != null && anos < IDADE_MIN) throw erro("failed-precondition", `A verificação é só para maiores de ${IDADE_MIN} anos.`);
    const criada = ms(conta.criadoEm);
    if (criada && agora - criada < CONTA_MIN_DIAS * DIA) throw erro("failed-precondition", `A conta precisa ter ${CONTA_MIN_DIAS} dias ou mais para pedir o selo.`);
    if (v.exists) {
      const st = v.get("status");
      if (st === "pendente" || st === "em_analise") throw erro("failed-precondition", "Você já tem um pedido em análise.");
      if (st === "aprovada") throw erro("failed-precondition", "O seu pedido já foi aprovado.");
      if (st === "recusada") {
        const libera = ms(v.get("analisadaEm") || v.get("atualizadoEm")) + ESPERA_DIAS * DIA;
        if (agora < libera) throw erro("failed-precondition", `Você pode pedir de novo a partir de ${dataBR(libera)}.`);
      }
    }
    const hoje = diaBR(), mesmoDia = l.exists && l.get("dia") === hoje;
    const n = mesmoDia ? Number(l.get("verif") || 0) : 0;
    if (n >= POR_DIA) throw erro("resource-exhausted", "Você já enviou muitos pedidos hoje. Tente de novo amanhã.");
    tx.set(vRef, pedido); // pedido novo apaga o anterior inteiro (motivo de recusa, quem analisou)
    tx.set(uRef, { solicitacaoVerificacao: true, solicitacaoVerificacaoEm: FieldValue.serverTimestamp(), verificacaoPedido: FieldValue.delete() }, { merge: true });
    if (mesmoDia) tx.set(lRef, { verif: n + 1 }, { merge: true }); else tx.set(lRef, { dia: hoje, verif: 1 });
  });
  return { ok: true, status: "pendente" };
}
async function cancelar(db, auth) {
  const uid = auth.uid, vRef = db.doc(`verificacoes/${uid}`);
  await db.runTransaction(async (tx) => {
    const v = await tx.get(vRef);
    if (!v.exists || !["pendente", "em_analise"].includes(v.get("status"))) throw erro("failed-precondition", "Não há pedido em análise para cancelar.");
    tx.update(vRef, { status: "cancelada", atualizadoEm: FieldValue.serverTimestamp(), documento: FieldValue.delete(), selfie: FieldValue.delete() });
    tx.set(db.doc(`usuarios/${uid}`), { solicitacaoVerificacao: false }, { merge: true });
  });
  return { ok: true };
}

// ---------- moderação ----------
async function alvo(db, eu, d) {
  if (!idOk(d.uid)) throw erro("invalid-argument", "Conta inválida.");
  if (d.uid === eu.uid && eu.papel !== "dono") throw erro("permission-denied", "Você não pode decidir o seu próprio pedido.");
  return d.uid;
}
async function analisar(db, eu, d) {
  const uid = await alvo(db, eu, d), vRef = db.doc(`verificacoes/${uid}`);
  await db.runTransaction(async (tx) => {
    const v = await tx.get(vRef);
    if (!v.exists) throw erro("not-found", "Pedido não encontrado.");
    if (v.get("status") !== "pendente") throw erro("failed-precondition", "Este pedido não está esperando análise.");
    tx.update(vRef, { status: "em_analise", analisadaPor: eu.uid, analisadaEm: FieldValue.serverTimestamp(), atualizadoEm: FieldValue.serverTimestamp() });
  });
  return { ok: true };
}
// Negócios e anúncios que saíram do ar por falta de verificação voltam (guardados com motivo sem_verif e, do jeito
// antigo, só com a marca de 2999-11-30).
async function voltarSemVerif(db, uid) {
  let n = 0;
  const g = await db.collection("guardados").where("dono", "==", uid).get();
  for (const x of g.docs) if (x.get("motivo") === "sem_verif") { await devolver(db, x.get("colecao"), x.get("docId")).catch(() => {}); n++; }
  for (const col of ["negocios", "anuncios"]) {
    const s = await db.collection(col).where("donoId", "==", uid).get();
    for (const x of s.docs) if (x.get("guardado") !== true && ms(x.get("ocultoAte")) === MARCA_SEM_VERIF) { await x.ref.update({ ocultoAte: null, ocultoPelaEquipe: false }).catch(() => {}); n++; }
  }
  return n;
}
async function decidir(db, eu, d) {
  const uid = await alvo(db, eu, d);
  const aprovar = d.aprovar === true;
  const motivo = texto(d.motivo, 500);
  if (!aprovar && motivo.length < 3) throw erro("invalid-argument", "Escreva o motivo para a pessoa.");
  const vRef = db.doc(`verificacoes/${uid}`), uRef = db.doc(`usuarios/${uid}`);
  await db.runTransaction(async (tx) => {
    const [v, u] = await Promise.all([tx.get(vRef), tx.get(uRef)]);
    if (!u.exists) throw erro("not-found", "Conta não encontrada.");
    const conta = u.data();
    if (aprovar) {
      const anos = idade(conta.dataNascimento);
      if (anos != null && anos < IDADE_MIN) throw erro("failed-precondition", `Pelo cadastro, esta pessoa tem ${anos} anos. O selo é só para maiores de ${IDADE_MIN}.`);
    }
    if (v.exists) {
      if (!["pendente", "em_analise"].includes(v.get("status"))) throw erro("failed-precondition", "Este pedido já foi decidido ou cancelado.");
      tx.update(vRef, {
        status: aprovar ? "aprovada" : "recusada", analisadaPor: eu.uid, analisadaEm: FieldValue.serverTimestamp(), atualizadoEm: FieldValue.serverTimestamp(),
        documento: FieldValue.delete(), selfie: FieldValue.delete(), motivoRecusa: aprovar ? FieldValue.delete() : motivo
      });
    } else {
      // Pedido antigo, sem formulário nem documento (usuarios.verificacaoPedido): só um dono aprova.
      if (!conta.solicitacaoVerificacao && !conta.verificacaoPedido) throw erro("not-found", "Pedido não encontrado.");
      if (aprovar && eu.papel !== "dono") throw erro("permission-denied", "Pedido sem documento: só um dono do site aprova.");
    }
    tx.update(uRef, { verificado: aprovar, solicitacaoVerificacao: false, verificacaoRespondidaEm: FieldValue.serverTimestamp(), verificacaoPedido: FieldValue.delete() });
    const nome = v.exists && v.get("nomeLegal") ? ` · documento: ${v.get("nomeLegal")}` : "";
    registrar(tx, db, eu, aprovar ? "verificar" : "tirar_selo", uid, aprovar ? `Pedido aprovado${nome}` : `Pedido não aprovado · ${motivo}`);
    if (aprovar) avisar(tx, db, eu, uid, "Seu perfil foi verificado", "Parabéns! O seu perfil agora tem o selo azul de verificado, ao lado do seu nome em todo o Help Floripa.\n\nPara manter o selo, mantenha o mesmo nome e siga os Termos de Uso.");
    else {
      const idade18 = d.idade === true;
      avisar(tx, db, eu, uid, "Pedido de verificação não aprovado", idade18
        ? `${motivo}\n\nO seu perfil continua normal: só o selo que fica para depois.`
        : `${motivo}\n\nVocê pode pedir de novo em ${ESPERA_DIAS} dias, em Configurações → Verificação do perfil.`);
    }
  });
  await db.doc(`perfis_publicos/${uid}`).update({ verificado: aprovar }).catch(() => {});
  const voltaram = aprovar ? await voltarSemVerif(db, uid) : 0;
  return { ok: true, status: aprovar ? "aprovada" : "recusada", voltaram };
}

// ---------- entrada ----------
const DA_PESSOA = { pedir, cancelar };
const DA_EQUIPE = { analisar, decidir };
export async function acaoVerificacao(db, auth, d = {}) {
  if (!auth) throw erro("unauthenticated", "Entre na sua conta.");
  if (DA_PESSOA[d?.acao]) return DA_PESSOA[d.acao](db, auth, d);
  if (DA_EQUIPE[d?.acao]) return DA_EQUIPE[d.acao](db, await equipe(db, auth), d);
  throw erro("invalid-argument", "Ação desconhecida.");
}
