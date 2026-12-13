// 13/12/2026: (1) votos das enquetes dos comentários só para quem votou e o autor; a contagem (comentario_contas)
// sobe pelo gatilho contarVotoComentarioEnq e o "Recalcular estrelas" reconta e completa votos antigos;
// (2) conferirArquivoEnviado apaga do Storage o arquivo cujo conteúdo não é do tipo declarado.
// Uso: FUNCOES=1 ./emulador.sh, node seed.mjs e node trocar-regras.mjs main antes.
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
process.env.FIREBASE_STORAGE_EMULATOR_HOST = "127.0.0.1:9199";
import { initializeApp as appAdmin } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator, signInWithEmailAndPassword } from "firebase/auth";
import { getFirestore as fsCliente, connectFirestoreEmulator, doc, setDoc, getDoc, getDocs, collection, query, where, serverTimestamp } from "firebase/firestore";
import { getFunctions, connectFunctionsEmulator, httpsCallable } from "firebase/functions";
import { getStorage, connectStorageEmulator, ref, uploadBytes } from "firebase/storage";
import { USUARIOS as U } from "./nav.mjs";
import { conteudoConfere, formatoReal } from "../functions/conferir-arquivo.js";

const db = getFirestore(appAdmin({ projectId: "demo-hf" }, "adm"));
let falhas = 0;
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) falhas++; };
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
async function ate(fn, t) { for (let i = 0; i < 50; i++) { if (await fn()) { ok(true, t); return; } await esperar(300); } ok(false, t); }
const BUCKET = "helpfloripa-61e0d.firebasestorage.app"; // o mesmo do site (firebase.js) e da função
async function cliente(k) {
  const app = initializeApp({ apiKey: "demo", projectId: "demo-hf", storageBucket: BUCKET }, k);
  const a = getAuth(app); connectAuthEmulator(a, "http://127.0.0.1:9099", { disableWarnings: true });
  const c = await signInWithEmailAndPassword(a, `${k}@teste.com`, "teste123");
  const fs = fsCliente(app); connectFirestoreEmulator(fs, "127.0.0.1", 8085);
  const f = getFunctions(app, "southamerica-east1"); connectFunctionsEmulator(f, "127.0.0.1", 5001);
  const st = getStorage(app); connectStorageEmulator(st, "127.0.0.1", 9199);
  return { fs, st, uid: c.user.uid, fn: httpsCallable(f, "moderacao", { timeout: 120000 }) };
}

console.log("Conferência dos bytes (sem servidor)");
const B = (a) => Buffer.from(a);
ok(conteudoConfere("image/jpeg", B([0xff, 0xd8, 0xff, 0xe0, 0, 0x10])).ok, "JPEG de verdade passa");
ok(conteudoConfere("image/webp", B("RIFF\0\0\0\0WEBPVP8 ")).ok, "WebP (figurinha) passa");
ok(conteudoConfere("image/jpeg", B([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])).ok, "PNG dizendo ser JPEG passa (é imagem)");
ok(!conteudoConfere("image/jpeg", B("<!doctype html><script>alert(1)</script>")).ok, "HTML dizendo ser foto é recusado");
ok(!conteudoConfere("image/png", B('<svg xmlns="http://www.w3.org/2000/svg">')).ok, "SVG dizendo ser PNG é recusado");
ok(!conteudoConfere("video/mp4", B("MZ\x90\0\x03")).ok, "programa (.exe) dizendo ser vídeo é recusado");
ok(!conteudoConfere("image/jpeg", B([0x25, 0x50, 0x44, 0x46, 0x2d])).ok, "PDF no lugar de foto é recusado");
ok(conteudoConfere("audio/webm;codecs=opus", B([0x1a, 0x45, 0xdf, 0xa3, 1, 2])).ok, "áudio gravado no Chrome (WebM) passa");
ok(conteudoConfere("audio/mp4", B("\0\0\0\x1cftypM4A ")).ok, "áudio gravado no iPhone (MP4) passa");
ok(conteudoConfere("video/quicktime", B("\0\0\0\x14ftypqt  ")).ok, "vídeo do iPhone (MOV) passa");
ok(conteudoConfere("application/pdf", B("%PDF-1.7\n")).ok && formatoReal(B("%PDF-1.7")) === "pdf", "PDF passa");
ok(!conteudoConfere("text/html", B("<html>")).ok, "tipo declarado estranho é recusado");

console.log("Votos das enquetes dos comentários");
const ana = await cliente("ana"), bruno = await cliente("bruno");
const post = db.collection("diario").doc("tcvaPost");
await post.set({ autorId: U.ana, nome: "Ana", texto: "Enquete no comentário", criadoEm: FieldValue.serverTimestamp() });
const cRef = db.collection("comentarios").doc();
await cRef.set({ postId: post.id, postAutorId: U.ana, autorId: U.ana, nome: "Ana", foto: "", texto: "", enquete: { pergunta: "Qual?", opcoes: ["A", "B", "C"] }, criadoEm: FieldValue.serverTimestamp() });
const cid = cRef.id;
await setDoc(doc(bruno.fs, "comentario_votos", `${cid}_${bruno.uid}`), { comentarioId: cid, uid: bruno.uid, opcao: 1, autorId: U.ana, srv: true, criadoEm: serverTimestamp() });
await ate(async () => (await db.doc(`comentario_contas/${cid}`).get()).get("n1") === 1, "o servidor somou o voto (n1 = 1)");
ok(await getDoc(doc(bruno.fs, "comentario_votos", `${cid}_${bruno.uid}`)).then((s) => s.exists()).catch(() => false), "quem votou lê o próprio voto");
ok(await getDocs(query(collection(ana.fs, "comentario_votos"), where("autorId", "==", U.ana), where("comentarioId", "==", cid))).then((s) => s.size === 1).catch(() => false), "o autor do comentário lê quem votou");
const edu = await cliente("edu"), dani = await cliente("dani");
ok(await getDoc(doc(edu.fs, "comentario_votos", `${cid}_${bruno.uid}`)).then(() => false).catch(() => true), "outra conta NÃO lê o voto do Bruno");
ok(await getDocs(query(collection(edu.fs, "comentario_votos"), where("comentarioId", "==", cid))).then(() => false).catch(() => true), "outra conta NÃO lista os votos da enquete");
ok(await getDoc(doc(dani.fs, "comentario_votos", `${cid}_${bruno.uid}`)).then((x) => x.exists()).catch(() => false), "a moderação lê");
ok(await getDoc(doc(edu.fs, "comentario_contas", cid)).then((s) => s.get("n1") === 1).catch(() => false), "a contagem (só números) qualquer conta lê");
// Voto antigo (sem autorId/srv) e contagem errada: o "Recalcular estrelas" acerta os dois.
const velho = db.doc(`comentario_votos/${cid}_velho`);
await velho.set({ comentarioId: cid, uid: "velho", opcao: 2, criadoEm: FieldValue.serverTimestamp() });
await db.doc(`comentario_contas/${cid}`).set({ n0: 9 }, { merge: true });
const r = await dani.fn({ acao: "recalcularEstrelas" }).then((x) => x.data).catch((e) => ({ erro: e.message }));
ok(r && r.enquetesComentarios >= 1, "Recalcular estrelas também reconta as enquetes dos comentários");
const k = (await db.doc(`comentario_contas/${cid}`).get()).data() || {};
ok(k.n0 === 0 && k.n1 === 1 && k.n2 === 1, "contagem refeita pelos votos (0 · 1 · 1)");
const v = (await velho.get()).data();
ok(v.autorId === U.ana && v.srv === true, "voto antigo completado com o autor (o autor passa a ler)");
await esperar(1500);
ok(((await db.doc(`comentario_contas/${cid}`).get()).get("n2")) === 1, "completar o voto antigo não conta de novo");
await velho.delete();
await ate(async () => (await db.doc(`comentario_contas/${cid}`).get()).get("n2") === 0, "apagar um voto (limpeza de conta) desconta");

console.log("Storage: conteúdo conferido depois do envio");
const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xff, 0xd9]);
const falso = new TextEncoder().encode("<!doctype html><title>x</title><script>alert('oi')</script>");
const nomeBom = `fotosPerfil/${ana.uid}_t${Date.now()}.jpg`, nomeFalso = `fotosPerfil/${ana.uid}_f${Date.now()}.jpg`;
await uploadBytes(ref(ana.st, nomeBom), jpg, { contentType: "image/jpeg" });
await uploadBytes(ref(ana.st, nomeFalso), falso, { contentType: "image/jpeg" });
const existe = (n) => fetch(`http://127.0.0.1:9199/v0/b/${BUCKET}/o/${encodeURIComponent(n)}`, { headers: { Authorization: "Bearer owner" } }).then((x) => x.status === 200);
await ate(async () => !(await existe(nomeFalso)), "página HTML enviada como foto foi apagada");
ok(await existe(nomeBom), "a foto de verdade continua lá");
await ate(async () => !(await db.collection("admin_log").where("acao", "==", "arquivo_recusado").where("alvo", "==", ana.uid).get()).empty, "ficou o registro no painel (arquivo_recusado)");

await db.doc(`comentario_contas/${cid}`).delete(); await cRef.delete(); await post.delete();
await db.doc(`comentario_votos/${cid}_${bruno.uid}`).delete();
console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
