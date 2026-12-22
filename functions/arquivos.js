// =====================================================
// Arquivos das conversas e das Notas (22/12/2026). O arquivo vem direto para cá e SÓ ganha um link depois de examinado
// (exame-arquivo.js): não existe link para um arquivo que não passou. O que passa fica em documentos/{uid}/{id}.{ext}
// (pasta em que nenhum aparelho grava, storage.rules) e sempre baixa como arquivo, nunca abre como página.
//   enviar   { id, destino: "chat"|"nota", conversaId?, nome, b64, dur? } → { url, nome, tam, tipo }
//            chat: PDF, Word, Excel, PowerPoint e texto. O id é o da mensagem: as regras só aceitam a mensagem de arquivo
//            igual ao que está em documentos/{id}. nota: também foto e áudio.
//   apagar   { id }  anexo de nota, só a própria pessoa
//   bloquear { id }  moderação: apaga todas as cópias do mesmo arquivo e ele nunca mais entra
// Repetir o "enviar" com o mesmo id devolve o que já foi guardado (internet caiu na resposta).
// =====================================================
import { createHash, randomUUID } from "node:crypto";
import { HttpsError } from "firebase-functions/v2/https";
import { FieldValue } from "firebase-admin/firestore";
import { examinar, extensao, TIPOS_DOC, MAX_DOC } from "./exame-arquivo.js";
import { formatoReal } from "./conferir-arquivo.js";
import { dimensoesImagem, imagemPerigosa } from "./anti-trava.js";
import { linkDoStorage } from "./migrar-fotos.js";

export const POR_DIA = 100, MB_DIA = 500, MB_NOTAS = 1024, RUINS_DIA = 3;
const erro = (codigo, texto) => new HttpsError(codigo, texto, { hf: true });
const ms = (t) => (t?.toMillis ? t.toMillis() : typeof t === "number" ? t : 0);
const diaBR = (agora = Date.now()) => new Date(agora - 3 * 3600e3).toISOString().slice(0, 10);
const idOk = (v) => typeof v === "string" && /^[A-Za-z0-9]{10,40}$/.test(v);
const FOTO = { jpeg: ["jpg", "image/jpeg"], png: ["png", "image/png"], webp: ["webp", "image/webp"] };
const AUDIO = { webm: ["webm", "audio/webm"], mp4: ["m4a", "audio/mp4"], ogg: ["ogg", "audio/ogg"], mp3: ["mp3", "audio/mpeg"], wav: ["wav", "audio/wav"] };

// Nome sem barras, sem letras invisíveis e sem as que invertem a escrita ("fdp.exe" que aparece "exe.pdf").
export function nomeLimpo(nome, ext) {
  const base = String(nome || "").normalize("NFC").replace(/[\p{C}\u2028\u2029]/gu, "").replace(/[\\/:*?"<>|%#]+/g, " ").replace(/\.[a-z0-9]{1,8}\s*$/i, "").replace(/\s+/g, " ").replace(/^[.\s]+|[.\s]+$/g, "");
  return ([...base].slice(0, 80).join("").trim() || "arquivo") + "." + ext;
}

async function liberada(db, auth) {
  if (!auth) throw erro("unauthenticated", "Entre na sua conta.");
  if (auth.token?.email_verified !== true) throw erro("permission-denied", "Confirme seu e-mail para enviar arquivos.");
  const s = await db.doc(`sancoes/${auth.uid}`).get();
  if (s.exists && !(s.get("tipo") === "suspensao" && ms(s.get("ate")) && ms(s.get("ate")) <= Date.now())) throw erro("permission-denied", "Sua conta está com uma restrição no momento.");
}
async function conversaLiberada(db, eu, id) {
  if (typeof id !== "string" || !/^[A-Za-z0-9]{1,128}_[A-Za-z0-9]{1,128}$/.test(id)) throw erro("invalid-argument", "Conversa inválida.");
  const c = await db.doc(`conversas/${id}`).get(), p = c.exists ? c.get("participantes") || [] : [];
  if (!p.includes(eu)) throw erro("permission-denied", "Esta conversa não está disponível.");
  const pedido = c.get("pedido");
  if (pedido && pedido.status !== "aceito") throw erro("failed-precondition", "Você poderá enviar arquivos quando a pessoa aceitar a sua solicitação de mensagem.");
  const outro = p.find((u) => u !== eu) || "";
  const [a, b] = await Promise.all([db.doc(`bloqueios/${eu}_${outro}`).get(), db.doc(`bloqueios/${outro}_${eu}`).get()]);
  if (a.exists || b.exists) throw erro("permission-denied", "Não é possível enviar para esta pessoa.");
}

function examinarMidia(b, nome) {
  const real = formatoReal(b);
  if (FOTO[real]) {
    if (b.length > 12 * 1024 * 1024) return { ok: false, motivo: "A foto passa de 12 MB." };
    const d = dimensoesImagem(b);
    if (!d || imagemPerigosa(d)) return { ok: false, motivo: "Esta foto não pôde ser conferida.", grave: !!d };
    return { ok: true, tipo: "imagem", ext: FOTO[real][0], mime: FOTO[real][1] };
  }
  if (AUDIO[real] && !TIPOS_DOC[extensao(nome)]) return { ok: true, tipo: "audio", ext: AUDIO[real][0], mime: AUDIO[real][1] };
  return null;
}

async function enviar({ db, bucket, base, logger }, auth, d) {
  await liberada(db, auth);
  const eu = auth.uid, nota = d.destino === "nota";
  if (!idOk(d.id) || !["chat", "nota"].includes(d.destino)) throw erro("invalid-argument", "Envio inválido.");
  const resposta = (x) => ({ url: x.url, nome: x.nome, tam: x.tam, tipo: x.tipo });
  const ref = db.doc(`documentos/${d.id}`), antes = await ref.get();
  if (antes.exists) {
    const x = antes.data();
    if (x.uid !== eu || !!x.nota !== nota || (!nota && x.conversaId !== d.conversaId) || !x.url) throw erro("already-exists", "Não foi possível enviar. Escolha o arquivo de novo.");
    return resposta(x);
  }
  if (!nota) await conversaLiberada(db, eu, d.conversaId);
  if (typeof d.b64 !== "string" || !d.b64) throw erro("invalid-argument", "O arquivo está vazio.");
  if (d.b64.length > (MAX_DOC * 4) / 3 + 8) throw erro("invalid-argument", "O arquivo passa de 20 MB.");
  const b = Buffer.from(d.b64, "base64"), mb = b.length / 1048576;
  if (!b.length) throw erro("invalid-argument", "O arquivo está vazio.");

  // Conta antes de examinar (os recusados também): ninguém usa o exame para ocupar o servidor.
  const refLim = db.doc(`servidor_limites/${eu}`), refUso = db.doc(`documentos_uso/${eu}`), dia = diaBR();
  await db.runTransaction(async (tx) => {
    const [l, u] = await Promise.all([tx.get(refLim), nota ? tx.get(refUso) : null]);
    const hoje = l.exists && l.get("dia") === dia, n = hoje ? l.get("arqN") || 0 : 0, m = hoje ? l.get("arqMb") || 0 : 0;
    if (hoje && (l.get("arqRuins") || 0) >= RUINS_DIA) throw erro("resource-exhausted", "O envio de arquivos está pausado hoje porque vários arquivos foram recusados. Tente amanhã.");
    if (n >= POR_DIA || m + mb > MB_DIA) throw erro("resource-exhausted", "Você chegou ao limite de arquivos de hoje. Tente amanhã.");
    if (nota && (u.get("mb") || 0) + mb > MB_NOTAS) throw erro("resource-exhausted", "Os anexos das suas notas chegaram a 1 GB. Apague alguns para guardar outros.");
    const novo = { arqN: n + 1, arqMb: Math.round((m + mb) * 100) / 100 };
    tx.set(refLim, hoje ? novo : { dia, ...novo }, { merge: hoje });
  });

  const sha = createHash("sha256").update(b).digest("hex");
  const bloqueado = (await db.doc(`documentos_bloqueados/${sha}`).get()).exists;
  let r = bloqueado ? { ok: false, motivo: "Este arquivo foi bloqueado pela equipe por segurança.", grave: true } : (nota && examinarMidia(b, d.nome)) || null;
  if (!r) { const x = examinar(b, d.nome); r = x.ok ? { ...x, tipo: "arquivo", ext: x.tipo, mime: TIPOS_DOC[x.tipo].mime } : x; }
  if (!r.ok) {
    if (r.grave) {
      await refLim.set({ arqRuins: FieldValue.increment(1) }, { merge: true });
      await db.collection("admin_log").add({ acao: "arquivo_recusado", alvo: eu, detalhe: `Tentou enviar ${nota ? "para as Notas" : "em uma conversa"}: ${nomeLimpo(d.nome, extensao(d.nome) || "?")}. ${r.motivo}`.slice(0, 900),
        por: "servidor", porNome: "Servidor (conferência de arquivos)", em: FieldValue.serverTimestamp() });
    }
    logger?.warn?.("arquivo recusado", { uid: eu, motivo: r.motivo });
    throw erro("failed-precondition", r.motivo);
  }

  const nome = nomeLimpo(d.nome, r.ext), caminho = `documentos/${eu}/${d.id}.${r.ext}`, token = randomUUID();
  await bucket.file(caminho).save(b, { resumable: false, contentType: r.mime, metadata: {
    cacheControl: "private, max-age=31536000, immutable",
    contentDisposition: `${r.tipo === "arquivo" ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(nome)}`,
    metadata: { firebaseStorageDownloadTokens: token }
  } });
  // O tamanho vai no fim do link (#t=), para a tela mostrar sem baixar.
  const x = { uid: eu, nota, conversaId: nota ? null : d.conversaId, nome, tam: b.length, tipo: r.tipo, caminho, sha, url: linkDoStorage(base, bucket.name, caminho, token) + `#t=${b.length}`, em: FieldValue.serverTimestamp() };
  try {
    await db.runTransaction(async (tx) => {
      const outra = await tx.get(ref);
      if (outra.exists) throw erro("already-exists", "Este envio já está em andamento.");
      tx.set(ref, x);
      if (nota) tx.set(refUso, { mb: FieldValue.increment(mb) }, { merge: true });
    });
  } catch (e) {
    // Dois envios iguais ao mesmo tempo: vale o que gravou primeiro; o arquivo é o mesmo caminho, com o link de quem gravou.
    const ja = await ref.get();
    if (!ja.exists || ja.get("uid") !== eu) { await bucket.file(caminho).delete({ ignoreNotFound: true }).catch(() => {}); throw e; }
    const tk = /token=([^#&]+)/.exec(ja.get("url"))?.[1];
    if (ja.get("sha") !== sha) throw e;
    await bucket.file(caminho).setMetadata({ metadata: { firebaseStorageDownloadTokens: tk } }).catch(() => {});
    return resposta(ja.data());
  }
  return resposta(x);
}

async function apagar({ db, bucket }, auth, d) {
  if (!auth) throw erro("unauthenticated", "Entre na sua conta.");
  if (!idOk(d.id)) throw erro("invalid-argument", "Anexo inválido.");
  const ref = db.doc(`documentos/${d.id}`), s = await ref.get();
  if (!s.exists) return { ok: true };
  if (s.get("uid") !== auth.uid || !s.get("nota")) throw erro("permission-denied", "Este anexo não pode ser apagado.");
  await bucket.file(s.get("caminho")).delete({ ignoreNotFound: true });
  await db.runTransaction(async (tx) => {
    const x = await tx.get(ref); if (!x.exists) return; // apagado duas vezes: desconta uma só
    tx.delete(ref); tx.set(db.doc(`documentos_uso/${auth.uid}`), { mb: FieldValue.increment(-(x.get("tam") || 0) / 1048576) }, { merge: true });
  });
  return { ok: true };
}

async function bloquear({ db, bucket }, auth, d) {
  const a = auth ? await db.doc(`admins/${auth.uid}`).get() : null;
  if (!a?.exists || !["dono", "moderacao"].includes(a.get("papel"))) throw erro("permission-denied", "Só a moderação pode bloquear arquivos.");
  if (!idOk(d.id)) throw erro("invalid-argument", "Arquivo inválido.");
  const s = await db.doc(`documentos/${d.id}`).get();
  if (!s.exists) throw erro("not-found", "Este arquivo não existe mais.");
  const sha = s.get("sha");
  await db.doc(`documentos_bloqueados/${sha}`).set({ por: auth.uid, nome: s.get("nome"), uid: s.get("uid"), em: FieldValue.serverTimestamp() });
  const copias = await db.collection("documentos").where("sha", "==", sha).get();
  for (const c of copias.docs) { await bucket.file(c.get("caminho")).delete({ ignoreNotFound: true }); await c.ref.set({ bloqueado: true }, { merge: true }); }
  await db.collection("admin_log").add({ acao: "arquivo_bloqueado", alvo: s.get("uid"), detalhe: `Bloqueou o arquivo ${s.get("nome")} (${copias.size} ${copias.size === 1 ? "cópia apagada" : "cópias apagadas"}).`, por: auth.uid, porNome: String(a.get("nome") || "").slice(0, 80), em: FieldValue.serverTimestamp() });
  return { ok: true, copias: copias.size };
}

export async function acaoArquivos(ctx, auth, d) {
  d = d && typeof d === "object" ? d : {};
  if (d.acao === "enviar") return enviar(ctx, auth, d);
  if (d.acao === "apagar") return apagar(ctx, auth, d);
  if (d.acao === "bloquear") return bloquear(ctx, auth, d);
  throw erro("invalid-argument", "Ação desconhecida.");
}
