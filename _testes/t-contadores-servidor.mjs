// Contadores pelo servidor (functions/contadores.js): resumo das estrelas (diario_notas), contagem das enquetes
// (enquete_contas) e números dos negócios (neg_stats), subidos pelos gatilhos a partir do que o aparelho grava com
// srv: true. Confere também que o que veio sem srv (aparelho antigo, já contado por ele) não conta de novo, que a nota
// em publicação apagada não recria o resumo e o "Recalcular estrelas" da moderação.
// Uso: FUNCOES=1 ./emulador.sh (porta 5001), node seed.mjs e node trocar-regras.mjs main antes.
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp as appAdmin } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator, signInWithEmailAndPassword } from "firebase/auth";
import { getFirestore as fsCliente, connectFirestoreEmulator, doc, setDoc, updateDoc, deleteDoc, serverTimestamp } from "firebase/firestore";
import { getFunctions, connectFunctionsEmulator, httpsCallable } from "firebase/functions";
import { USUARIOS as U } from "./nav.mjs";
import { deltaNotas, deltaVoto, deltaVisita, fatiaDo } from "../functions/contadores.js";

const db = getFirestore(appAdmin({ projectId: "demo-hf" }, "adm"));
let falhas = 0;
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) falhas++; };
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
// Espera o gatilho: confere até dar certo (máx. 15 s).
async function ate(fn, t) { for (let i = 0; i < 50; i++) { if (await fn()) { ok(true, t); return; } await esperar(300); } ok(false, t); }
async function cliente(k) {
  const app = initializeApp({ apiKey: "demo", projectId: "demo-hf" }, k);
  const a = getAuth(app); connectAuthEmulator(a, "http://127.0.0.1:9099", { disableWarnings: true });
  await signInWithEmailAndPassword(a, `${k}@teste.com`, "teste123");
  const fs = fsCliente(app); connectFirestoreEmulator(fs, "127.0.0.1", 8085);
  const f = getFunctions(app, "southamerica-east1"); connectFunctionsEmulator(f, "127.0.0.1", 5001);
  return { fs, fn: httpsCallable(f, "moderacao", { timeout: 120000 }) };
}

console.log("Contas (sem servidor)");
ok(deltaNotas(null, { postId: "p", nota: 4 }) === null, "nota sem srv não conta (o aparelho antigo já contou)");
ok(JSON.stringify(deltaNotas({ postId: "p", nota: 4, srv: true }, { postId: "p", nota: 2, srv: true })?.mudar) === JSON.stringify({ total: 0, soma: -2, n4: -1, n2: 1 }), "trocar 4 → 2");
ok(deltaNotas({ postId: "p", nota: 4 }, { postId: "p", nota: 4, srv: true }) === null, "ganhar a marca sem mudar a nota não conta");
ok(deltaNotas({ postId: "p", nota: 4, srv: true }, null)?.mudar.total === -1, "tirar a nota desconta");
ok(deltaVoto(null, { alvo: "d_x", opcao: 1, fatia: 7, srv: true })?.id === "d_x_7", "voto vai para a fatia dele");
ok(fatiaDo({ uid: "abc" }) === fatiaDo({ uid: "abc" }) && fatiaDo({ uid: "abc" }) < 10, "sem fatia: uma fixa pela pessoa");
ok(deltaVoto(null, { alvo: "d_x", opcao: 9, srv: true }) === null, "opção fora de 0–3 não conta");
ok(deltaVisita({ acoes: ["whats"], itens: [], srv: true }, { acoes: ["whats", "rota", "hack"], itens: [], srv: true })?.mudar["a.rota"] === 1, "só a ação nova (e válida) conta");
ok(deltaVisita({ acoes: [], itens: [] }, { acoes: ["site"], itens: [], srv: true })?.mudar.v === undefined, "visita de antes ganhando srv: não conta a visita de novo");

const ana = await cliente("ana"), bruno = await cliente("bruno"), dani = await cliente("dani");
const T = Timestamp.now();
const POST = "cntPost1", POST2 = "cntPost2";
await db.doc(`diario/${POST}`).set({ autorId: U.bruno, nome: "Bruno", texto: "Contadores", criadoEm: T });
await db.doc(`diario/${POST2}`).set({ autorId: U.bruno, nome: "Bruno", texto: "Some", criadoEm: T });
for (const id of [POST, POST2]) await db.doc(`diario_notas/${id}`).delete();
for (const u of [U.ana, U.bruno]) for (const id of [POST, POST2]) await db.doc(`curtidas/${id}_${u}`).delete();
const resumo = async (id = POST) => (await db.doc(`diario_notas/${id}`).get()).data() || {};

console.log("Estrelas");
await setDoc(doc(ana.fs, "curtidas", `${POST}_${U.ana}`), { postId: POST, uid: U.ana, postAutorId: U.bruno, nota: 5, srv: true, criadoEm: serverTimestamp() });
await setDoc(doc(bruno.fs, "curtidas", `${POST}_${U.bruno}`), { postId: POST, uid: U.bruno, postAutorId: U.bruno, nota: 3, srv: true, criadoEm: serverTimestamp() });
await ate(async () => { const r = await resumo(); return r.total === 2 && r.soma === 8 && r.n5 === 1 && r.n3 === 1; }, "duas notas: total 2, soma 8");
await updateDoc(doc(ana.fs, "curtidas", `${POST}_${U.ana}`), { nota: 2, srv: true, atualizadoEm: serverTimestamp() });
await ate(async () => { const r = await resumo(); return r.total === 2 && r.soma === 5 && r.n5 === 0 && r.n2 === 1; }, "Ana troca 5 → 2");
await deleteDoc(doc(bruno.fs, "curtidas", `${POST}_${U.bruno}`));
await ate(async () => { const r = await resumo(); return r.total === 1 && r.soma === 2 && r.n3 === 0; }, "Bruno tira a nota");
// Nota de antes (sem srv, já contada pelo aparelho antigo): ganha a marca e sai; o servidor desconta uma vez só.
await db.doc(`curtidas/${POST}_${U.bruno}`).set({ postId: POST, uid: U.bruno, postAutorId: U.bruno, nota: 4 });
await db.doc(`diario_notas/${POST}`).set({ total: 2, soma: 6, n2: 1, n4: 1 }, { merge: true });
await esperar(1500);
ok((await resumo()).total === 2, "nota de antes gravada sem srv não conta de novo");
await updateDoc(doc(bruno.fs, "curtidas", `${POST}_${U.bruno}`), { srv: true, atualizadoEm: serverTimestamp() });
await deleteDoc(doc(bruno.fs, "curtidas", `${POST}_${U.bruno}`));
await ate(async () => { const r = await resumo(); return r.total === 1 && r.soma === 2 && r.n4 === 0; }, "nota de antes sai e é descontada uma vez");
// Publicação apagada: tirar a nota não recria o resumo.
await setDoc(doc(ana.fs, "curtidas", `${POST2}_${U.ana}`), { postId: POST2, uid: U.ana, postAutorId: U.bruno, nota: 4, srv: true, criadoEm: serverTimestamp() });
await ate(async () => (await resumo(POST2)).total === 1, "nota na 2ª publicação");
await db.doc(`diario/${POST2}`).delete(); await db.doc(`diario_notas/${POST2}`).delete();
await deleteDoc(doc(ana.fs, "curtidas", `${POST2}_${U.ana}`));
await esperar(2000);
ok(!(await db.doc(`diario_notas/${POST2}`).get()).exists, "publicação apagada: o resumo não volta");

console.log("Recalcular estrelas");
await db.doc(`diario_notas/${POST}`).set({ total: 99, soma: 99, n1: 99, n2: 0, n3: 0, n4: 0, n5: 0 });
let r = await ana.fn({ acao: "recalcularEstrelas" }).then((x) => ({ ok: true, ...x.data })).catch((e) => ({ ok: false, code: e.code }));
ok(!r.ok, "pessoa comum não recalcula");
r = await dani.fn({ acao: "recalcularEstrelas" }).then((x) => ({ ok: true, ...x.data })).catch((e) => ({ ok: false, msg: e.message }));
ok(r.ok && r.publicacoes >= 1, "moderação recalcula: " + JSON.stringify(r));
const rr = await resumo();
ok(rr.total === 1 && rr.soma === 2 && rr.n1 === 0, "resumo refeito a partir das notas");
ok(!(await db.collection("admin_log").where("acao", "==", "recalcular_estrelas").where("por", "==", U.dani).limit(1).get()).empty, "registro gravado pelo servidor");

console.log("Enquetes");
const ENQ = "cntEnq1", ALVO = "d_" + ENQ;
await db.doc(`diario/${ENQ}`).set({ autorId: U.bruno, nome: "Bruno", texto: "?", enquete: { pergunta: "Qual?", opcoes: ["A", "B", "C"] }, criadoEm: T });
for (let f = 0; f < 10; f++) await db.doc(`enquete_contas/${ALVO}_${f}`).delete();
for (const u of [U.ana, U.dani]) await db.doc(`enquete_votos/${ALVO}_${u}`).delete();
const somaOpcao = async (k) => { let s = 0; for (let f = 0; f < 10; f++) s += (await db.doc(`enquete_contas/${ALVO}_${f}`).get()).data()?.["n" + k] || 0; return s; };
await setDoc(doc(ana.fs, "enquete_votos", `${ALVO}_${U.ana}`), { alvo: ALVO, tipo: "d", itemId: ENQ, uid: U.ana, opcao: 1, fatia: 4, autorId: U.bruno, srv: true, criadoEm: serverTimestamp() });
await setDoc(doc(dani.fs, "enquete_votos", `${ALVO}_${U.dani}`), { alvo: ALVO, tipo: "d", itemId: ENQ, uid: U.dani, opcao: 1, srv: true, criadoEm: serverTimestamp() });
await ate(async () => (await somaOpcao(1)) === 2, "dois votos na opção B");
ok(((await db.doc(`enquete_contas/${ALVO}_4`).get()).data()?.n1 || 0) >= 1, "o voto da Ana caiu na fatia 4");
await db.doc(`enquete_votos/${ALVO}_${U.dani}`).delete(); // limpeza de conta (servidor)
await ate(async () => (await somaOpcao(1)) === 1, "voto apagado (limpeza de conta) sai da contagem");

console.log("Estatísticas do negócio");
const NEG = `${U.bruno}_delivery`;
const d = new Date(Date.now() - 3 * 3600e3);
const dia = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, "0")}${String(d.getUTCDate()).padStart(2, "0")}`, hora = d.getUTCHours();
const negJaTinha = (await db.doc(`negocios/${NEG}`).get()).exists;
await db.doc(`negocios/${NEG}`).set({ donoId: U.bruno, tipo: "delivery", nome: "Bruno Lanches", criadoEm: T, atualizadoEm: T }, { merge: true });
await db.doc(`neg_stats/${NEG}_${dia}`).delete();
for (const u of [U.ana, U.dani]) await db.doc(`neg_visitas/${NEG}_${u}_${dia}`).delete();
const stats = async () => (await db.doc(`neg_stats/${NEG}_${dia}`).get()).data() || {};
await setDoc(doc(ana.fs, "neg_visitas", `${NEG}_${U.ana}_${dia}`), { negocioId: NEG, uid: U.ana, dia, hora, origem: "busca", acoes: [], itens: [], srv: true });
await ate(async () => { const s = await stats(); return s.v === 1 && s.o?.busca === 1 && s.h?.[hora] === 1 && s.donoId === U.bruno; }, "1ª visita do dia cria os números (com o dono)");
await setDoc(doc(dani.fs, "neg_visitas", `${NEG}_${U.dani}_${dia}`), { negocioId: NEG, uid: U.dani, dia, hora, origem: "link", acoes: [], itens: [], srv: true });
await ate(async () => { const s = await stats(); return s.v === 2 && s.o?.link === 1; }, "2ª visita soma");
await updateDoc(doc(ana.fs, "neg_visitas", `${NEG}_${U.ana}_${dia}`), { acoes: ["whats"], srv: true });
await updateDoc(doc(ana.fs, "neg_visitas", `${NEG}_${U.ana}_${dia}`), { itens: ["p_x_bacon"], srv: true });
await ate(async () => { const s = await stats(); return s.a?.whats === 1 && s.it?.p_x_bacon === 1 && s.v === 2; }, "ação e item contam, a visita não conta de novo");

// Limpeza
for (const id of [POST, POST2, ENQ]) await db.doc(`diario/${id}`).delete();
await db.doc(`diario_notas/${POST}`).delete();
await db.doc(`curtidas/${POST}_${U.ana}`).delete();
for (const u of [U.ana, U.dani]) { await db.doc(`neg_visitas/${NEG}_${u}_${dia}`).delete(); await db.doc(`enquete_votos/${ALVO}_${u}`).delete(); }
await db.doc(`neg_stats/${NEG}_${dia}`).delete();
for (let f = 0; f < 10; f++) await db.doc(`enquete_contas/${ALVO}_${f}`).delete();
if (!negJaTinha) await db.doc(`negocios/${NEG}`).delete();
console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo.");
process.exit(falhas ? 1 : 0);
