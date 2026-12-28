// Funções resumoPainel e documentos: quem pode, receita só para donos, trava, código, impressão digital e limite.
//   node seed.mjs; node t-resumo-servidor.mjs      (FUNCOES=1 ./emulador.sh)
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp as TS } from "firebase-admin/firestore"; import { getAuth } from "firebase-admin/auth";
import { USUARIOS as U } from "./nav.mjs";
process.env.FIREBASE_AUTH_EMULATOR_HOST ||= "127.0.0.1:9099"; initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
let ruins = 0; const ok = (c, t, x = "") => { console.log(c ? "✔" : "✘", t, c ? "" : JSON.stringify(x)); if (!c) ruins++; };
const token = async (uid) => (await (await fetch("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=x", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: await getAuth().createCustomToken(uid), returnSecureToken: true }) })).json()).idToken;
const T = {}; const chamar = async (quem, fn, data) => { const t = quem && (T[quem] ||= await token(U[quem])); const r = await (await fetch(`http://127.0.0.1:5001/demo-hf/southamerica-east1/${fn}`, { method: "POST", headers: { "content-type": "application/json", ...(t ? { authorization: "Bearer " + t } : {}) }, body: JSON.stringify({ data }) })).json(); return r.error ? { erro: r.error.status } : r.result; };
await db.doc("admins/" + U.dani).set({ papel: "suporte", nome: "Daniel" }, { merge: true }); await db.doc("servidor_limites/" + U.dani).delete();
await db.doc("planos_pedidos/rspago").set({ uid: U.ana, plano: "pro", valor: 39.9, status: "pago", decididoEm: TS.now() }); await db.doc("painel_resumo/_estado").delete();
for (const f of ["resumoPainel", "documentos"]) { ok((await chamar("", f, { acao: "ver" })).erro === "UNAUTHENTICATED", f + ": sem conta não entra"); ok((await chamar("ana", f, { acao: f === "documentos" ? "emitir" : "ver", titulo: "x" })).erro === "PERMISSION_DENIED", f + ": quem não é da equipe não entra"); }
const a = await chamar("admin", "resumoPainel", { acao: "atualizar" }); ok(a.feito === true, "dono conta de novo", a);
const b = await chamar("admin", "resumoPainel", { acao: "atualizar" }); ok(b.feito === false && b.motivo === "recente", "segunda vez em menos de 10 min não lê tudo de novo", b);
ok((await chamar("dani", "resumoPainel", { acao: "atualizar" })).erro === "PERMISSION_DENIED", "suporte não manda contar");
const dono = await chamar("admin", "resumoPainel", { acao: "ver", lugar: "br" }), sup = await chamar("dani", "resumoPainel", { acao: "ver", lugar: "br" });
const n = (await db.collection("perfis_publicos").count().get()).data().count; ok(dono.x.t >= n && dono.x.rec.n >= 1, `conta todas as pessoas (${dono.x.t})`); ok(sup.x.t === dono.x.t && !sup.x.rec, "suporte vê os números, mas não a receita");
ok((await chamar("admin", "resumoPainel", { acao: "ver", lugar: "../usuarios" })).erro === "INVALID_ARGUMENT", "lugar inventado é recusado"); ok((await chamar("admin", "resumoPainel", { acao: "ver", lugar: "uf_ZZ" })).vazio === true, "estado sem ninguém vem vazio");
await db.doc("painel_resumo/_estado").set({ rodando: Date.now() + 6e5 }); ok((await chamar("admin", "resumoPainel", { acao: "atualizar" })).motivo === "rodando", "duas contagens ao mesmo tempo não"); await db.doc("painel_resumo/_estado").delete();
// Documentos
const d = await chamar("dani", "documentos", { acao: "emitir", titulo: "Teste <b>", formato: "pdf", nome: "Outra Pessoa", linhas: 3 }), sha = "a".repeat(64), outro = "b".repeat(64);
ok(/^HF-[2-9A-Z]{4}-[2-9A-Z]{4}$/.test(d.codigo) && d.nome === "Daniel" && d.papel === "Suporte", "o nome no documento é o da conta, não o que o aparelho mandou", d);
ok((await chamar("admin", "documentos", { acao: "fechar", codigo: d.codigo, sha: outro })).erro === "FAILED_PRECONDITION", "só quem emitiu fecha"); ok((await chamar("dani", "documentos", { acao: "fechar", codigo: d.codigo, sha })).ok === true, "quem emitiu fecha"); ok((await chamar("dani", "documentos", { acao: "fechar", codigo: d.codigo, sha: outro })).erro === "FAILED_PRECONDITION", "a impressão digital não se troca");
const c1 = await chamar("admin", "documentos", { acao: "conferir", codigo: d.codigo.toLowerCase(), sha }), c2 = await chamar("admin", "documentos", { acao: "conferir", codigo: d.codigo, sha: outro }); ok(c1.igual === true && c1.nome === "Daniel" && !/[<>]/.test(c1.titulo), "original confere", c1); ok(c2.igual === false, "alterado não confere");
ok((await chamar("admin", "documentos", { acao: "conferir", codigo: "HF-AAAA-AAAA" })).achou === false, "código inventado"); const lg = await db.collection("admin_log").where("alvo", "==", d.codigo).get(); ok(lg.size === 1 && lg.docs[0].get("por") === U.dani, "fica no registro da equipe");
await db.doc("servidor_limites/" + U.dani).set({ docDia: new Date(Date.now() - 108e5).toISOString().slice(0, 10), doc: 200 }, { merge: true }); ok((await chamar("dani", "documentos", { acao: "emitir", titulo: "x" })).erro === "RESOURCE_EXHAUSTED", "limite do dia");
await db.doc("servidor_limites/" + U.dani).delete(); await db.doc("planos_pedidos/rspago").delete();
console.log(ruins ? `${ruins} falha(s)` : "tudo certo"); process.exit(ruins ? 1 : 0);
