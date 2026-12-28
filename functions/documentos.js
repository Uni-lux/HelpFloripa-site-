// =====================================================
// Documentos emitidos pelo painel (PDF e Excel): cada um nasce com um código, registrado no nome de quem baixou. Função
// "documentos", só para a equipe:
//   emitir { titulo, formato, periodo, filtro, linhas }  devolve { codigo, nome, papel, em } (nome e função vêm do servidor)
//   fechar { codigo, sha }     a impressão digital (SHA-256) do arquivo pronto; só quem emitiu, uma vez, em até 1 hora
//   conferir { codigo, sha? }  quem emitiu, quando, o quê e, com o arquivo, se ele é o original
// documentos_emitidos/{codigo}: só o servidor lê e grava.
// =====================================================
import { randomInt } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
const LETRAS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"; // sem 0/O, 1/I/L: não confunde quem digita
const PAPEIS = { dono: "Dono", moderacao: "Moderação", suporte: "Suporte", comercial: "Comercial" };
const parte = () => Array.from({ length: 4 }, () => LETRAS[randomInt(LETRAS.length)]).join("");
const txt = (v, n) => String(v ?? "").replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, n);
export const CODIGO = /^HF-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}$/, SHA = /^[0-9a-f]{64}$/;
const POR_DIA = 200;

export async function acaoDocumentos(db, HttpsError, auth, dados = {}) {
  const erro = (c, m) => { throw new HttpsError(c, m, { hf: true }); };
  if (!auth) erro("unauthenticated", "Entre na sua conta.");
  const adm = await db.doc(`admins/${auth.uid}`).get(), papel = adm.get("papel");
  if (!PAPEIS[papel]) erro("permission-denied", "Só a equipe do Help Floripa emite documentos.");
  const { acao } = dados, col = db.collection("documentos_emitidos");

  if (acao === "emitir") {
    const formato = dados.formato === "pdf" ? "pdf" : "xlsx", titulo = txt(dados.titulo, 120) || "Documento";
    const nome = txt(adm.get("nome") || (await db.doc(`usuarios/${auth.uid}`).get()).get("nome") || "Equipe", 80);
    const agora = Date.now(), dia = new Date(agora - 3 * 36e5).toISOString().slice(0, 10), lim = db.doc(`servidor_limites/${auth.uid}`);
    for (let i = 0; i < 5; i++) {
      const codigo = `HF-${parte()}-${parte()}`, ref = col.doc(codigo);
      const feito = await db.runTransaction(async (tx) => {
        const [ja, l] = [await tx.get(ref), await tx.get(lim)]; if (ja.exists) return false;
        const n = l.get("docDia") === dia ? l.get("doc") || 0 : 0; if (n >= POR_DIA) erro("resource-exhausted", "Limite de documentos de hoje atingido. Amanhã libera de novo.");
        tx.set(lim, { docDia: dia, doc: n + 1 }, { merge: true });
        tx.set(ref, { uid: auth.uid, nome, papel, titulo, formato, periodo: txt(dados.periodo, 120), filtro: txt(dados.filtro, 200), linhas: Math.max(0, Math.min(1e9, Math.round(Number(dados.linhas) || 0))), em: FieldValue.serverTimestamp(), criadoMs: agora, sha: "" });
        tx.set(db.collection("admin_log").doc(), { acao: "documento", alvo: codigo, detalhe: `${titulo} (${formato === "pdf" ? "PDF" : "Excel"})${dados.periodo ? " · " + txt(dados.periodo, 120) : ""}`, por: auth.uid, porNome: nome, em: FieldValue.serverTimestamp() });
        return true;
      });
      if (feito) return { codigo, nome, papel: PAPEIS[papel], em: agora };
    }
    erro("unavailable", "Não foi possível emitir agora. Tente de novo.");
  }
  const codigo = String(dados.codigo || "").trim().toUpperCase(); if (!CODIGO.test(codigo)) erro("invalid-argument", "Código inválido. É no formato HF-XXXX-XXXX.");
  if (dados.sha && !SHA.test(dados.sha)) erro("invalid-argument", "Arquivo inválido.");
  const ref = col.doc(codigo), d = await ref.get();
  if (acao === "fechar") {
    if (!d.exists || d.get("uid") !== auth.uid || d.get("sha") || Date.now() - d.get("criadoMs") > 36e5 || !dados.sha) erro("failed-precondition", "Este documento já está fechado.");
    await ref.update({ sha: dados.sha }, { lastUpdateTime: d.updateTime }); return { ok: true };
  }
  if (acao === "conferir") {
    if (!d.exists) return { achou: false };
    const x = d.data();
    return { achou: true, codigo, nome: x.nome, papel: PAPEIS[x.papel], titulo: x.titulo, formato: x.formato, periodo: x.periodo, filtro: x.filtro, linhas: x.linhas, em: x.criadoMs, igual: dados.sha && x.sha ? x.sha === dados.sha : null };
  }
  erro("invalid-argument", "Ação desconhecida.");
}
