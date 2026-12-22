// Função "arquivos" (22/12/2026): o arquivo só ganha link depois de examinado; limites, permissões, repetição e bloqueio.
// Uso: FUNCOES=1 ./emulador.sh, node seed.mjs e node trocar-regras.mjs main antes.
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { readFileSync } from "node:fs";
import { initializeApp as appAdmin } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator, signInWithEmailAndPassword } from "firebase/auth";
import { getFunctions, connectFunctionsEmulator, httpsCallable } from "firebase/functions";
import { getStorage, connectStorageEmulator, ref, uploadBytes } from "firebase/storage";
import { USUARIOS as U } from "./nav.mjs";
import { pdf, office } from "./docs-teste.mjs";
import { nomeLimpo } from "../functions/arquivos.js";
const db = getFirestore(appAdmin({ projectId: "demo-hf" }, "adm"));
const BUCKET = "helpfloripa-61e0d.firebasestorage.app";
let falhas = 0;
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) falhas++; };
async function cliente(k) {
  const app = initializeApp({ apiKey: "demo", projectId: "demo-hf", storageBucket: BUCKET }, k), a = getAuth(app);
  connectAuthEmulator(a, "http://127.0.0.1:9099", { disableWarnings: true }); await signInWithEmailAndPassword(a, `${k}@teste.com`, "teste123");
  const f = getFunctions(app, "southamerica-east1"); connectFunctionsEmulator(f, "127.0.0.1", 5001);
  const st = getStorage(app); connectStorageEmulator(st, "127.0.0.1", 9199);
  const fn = httpsCallable(f, "arquivos", { timeout: 120000 });
  return { st, uid: a.currentUser.uid, fn: (d) => fn(d).then((r) => r.data, (e) => ({ erro: e.message, codigo: e.code, hf: !!e.details?.hf })) };
}
const semFn = async (d) => { const app = initializeApp({ apiKey: "demo", projectId: "demo-hf" }, "ninguem"); const f = getFunctions(app, "southamerica-east1"); connectFunctionsEmulator(f, "127.0.0.1", 5001); return httpsCallable(f, "arquivos")(d).then((r) => r.data, (e) => ({ erro: e.message })); };
const id = () => "t" + Math.random().toString(36).slice(2).padEnd(12, "0") + "Arq";
const b64 = (b) => Buffer.from(b).toString("base64");
const baixar = (u) => fetch(u.replace("https://firebasestorage.googleapis.com", "http://127.0.0.1:9199"));
const zerar = (uid) => db.doc(`servidor_limites/${uid}`).set({ arqN: 0, arqMb: 0, arqRuins: 0 }, { merge: true });
const [ana, bruno, dani] = await Promise.all(["ana", "bruno", "dani"].map(cliente));
const conv = [ana.uid, bruno.uid].sort().join("_"), refC = db.doc(`conversas/${conv}`);
const convAntes = (await refC.get()).data();
await refC.set({ participantes: [ana.uid, bruno.uid].sort(), pedido: FieldValue.delete() }, { merge: true });
await zerar(ana.uid); await zerar(bruno.uid);
const chat = (mais = {}) => ({ acao: "enviar", id: id(), destino: "chat", conversaId: conv, nome: "contrato.pdf", b64: b64(pdf()), ...mais });
const nota = (mais = {}) => ({ acao: "enviar", id: id(), destino: "nota", nome: "a.pdf", b64: b64(pdf()), ...mais });

console.log("Nome do arquivo");
ok(nomeLimpo("../../Conta\u202efdp.exe.pdf", "pdf") === "Contafdp.exe.pdf", "sem barras nem letra que inverte a escrita");
ok(nomeLimpo("  ", "docx") === "arquivo.docx" && nomeLimpo("a".repeat(300) + ".pdf", "pdf").length === 84, "vazio e comprido");

console.log("Enviar na conversa");
const p1 = chat({ nome: "Orçamento João.pdf" }), r1 = await ana.fn(p1);
ok(r1.url?.startsWith("https://firebasestorage.googleapis.com/v0/b/") && r1.nome === "Orçamento João.pdf" && r1.tam === pdf().length, "PDF comum aprovado, com link " + (r1.erro || ""));
const g = r1.url ? await baixar(r1.url) : null;
ok(g?.status === 200 && Buffer.compare(Buffer.from(await g.arrayBuffer()), pdf()) === 0, "baixa igual, byte a byte");
ok(/^attachment/.test(g?.headers.get("content-disposition") || ""), "baixa como arquivo, nunca abre como página");
const r1b = await ana.fn(p1); ok(r1b.url === r1.url, "repetir o mesmo envio devolve o mesmo link");
ok((await bruno.fn({ ...p1 })).erro, "outra pessoa não pega o link repetindo o id");
ok((await ana.fn(chat({ nome: "a.docx", b64: b64(office("docx")) }))).tipo === "arquivo", "Word aprovado");
const junto = chat(), dois = await Promise.all([ana.fn(junto), ana.fn(junto)]);
ok(dois.filter((x) => x.url).every((x) => x.url === dois.find((y) => y.url).url) && dois.some((x) => x.url), "o mesmo envio duas vezes ao mesmo tempo: um link só");
{ const d = await db.doc(`documentos/${junto.id}`).get(); ok((await baixar(d.get("url"))).status === 200, "e o link que ficou funciona"); }

console.log("Recusas");
ok((await semFn(chat())).erro, "sem conta");
ok(/documento/i.test((await ana.fn(chat({ nome: "a.docx", b64: b64("MZ programa") }))).erro), "programa com nome de Word");
ok(/tipo de arquivo/i.test((await ana.fn(chat({ nome: "a.apk" }))).erro), "APK");
const foto = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xc0, 0, 17, 8, 0, 10, 0, 10, 3, 1, 0x11, 0, 2, 0x11, 1, 3, 0x11, 1, 0xff, 0xd9]), Buffer.alloc(64)]);
ok((await ana.fn(chat({ nome: "a.jpg", b64: b64(foto) }))).erro, "foto não vai por aqui na conversa (só nas Notas)");
ok(/20 MB/.test((await ana.fn(chat({ b64: b64(Buffer.alloc(21 << 20, 32)) }))).erro), "mais de 20 MB");
ok((await ana.fn(chat({ b64: "" }))).erro && (await ana.fn(chat({ id: "../x" }))).erro && (await ana.fn(chat({ destino: "x" }))).erro && (await ana.fn(null)).erro, "pedidos sem sentido");
ok((await dani.fn(chat())).erro, "quem não é da conversa");
await refC.update({ pedido: { de: ana.uid, status: "pendente" } });
ok(/aceitar/.test((await ana.fn(chat())).erro), "solicitação ainda não aceita: desconhecido não manda arquivo");
await refC.update({ pedido: FieldValue.delete() });
await db.doc(`bloqueios/${bruno.uid}_${ana.uid}`).set({ bloqueadorId: bruno.uid, bloqueadoId: ana.uid });
ok((await ana.fn(chat())).erro, "bloqueado"); await db.doc(`bloqueios/${bruno.uid}_${ana.uid}`).delete();
await db.doc(`sancoes/${ana.uid}`).set({ tipo: "banimento" });
ok(/restrição/.test((await ana.fn(chat())).erro), "conta banida"); await db.doc(`sancoes/${ana.uid}`).delete();
ok(await uploadBytes(ref(ana.st, `documentos/${ana.uid}/x.pdf`), pdf(), { contentType: "application/pdf" }).then(() => false, () => true), "ninguém grava direto na pasta dos aprovados");

console.log("Tentativas repetidas e limite do dia");
await zerar(ana.uid);
const ruim = () => chat({ b64: b64(pdf({ extra: "/S/JavaScript" })) });
const vr = []; for (let i = 0; i < 3; i++) vr.push(await ana.fn(ruim()));
ok(vr.every((x) => /JavaScript/.test(x.erro) && x.hf), "PDF com programa recusado, com o motivo");
ok(/pausado/.test((await ana.fn(chat())).erro), "depois de 3 arquivos perigosos o envio pausa no dia");
ok(!(await db.collection("admin_log").where("acao", "==", "arquivo_recusado").where("alvo", "==", ana.uid).get()).empty, "a equipe vê no registro");
await db.doc(`servidor_limites/${ana.uid}`).update({ arqRuins: 0, arqN: 100 });
ok(/limite/.test((await ana.fn(chat())).erro), "100 arquivos por dia"); await zerar(ana.uid);

console.log("Notas");
const n1 = nota(), rn = await ana.fn(n1); ok(rn.tipo === "arquivo", "PDF na nota " + (rn.erro || ""));
const rf = await ana.fn(nota({ nome: "foto.jpg", b64: b64(foto) })); ok(rf.tipo === "imagem", "foto na nota " + (rf.erro || ""));
for (const f of ["../favicon-96x96.png", "../notas-avatar.webp"]) ok((await ana.fn(nota({ nome: "foto.jpg", b64: b64(readFileSync(new URL(f, import.meta.url))) }))).tipo === "imagem", "foto de verdade: " + f.slice(3));
const ra = await ana.fn(nota({ nome: "audio.webm", b64: b64([0x1a, 0x45, 0xdf, 0xa3, 1, 2, 3]) })); ok(ra.tipo === "audio", "áudio na nota " + (ra.erro || ""));
const bomba = Buffer.from(foto); bomba.writeUInt16BE(60000, 7); bomba.writeUInt16BE(60000, 9);
ok((await ana.fn(nota({ nome: "f.jpg", b64: b64(bomba) }))).erro, "foto feita para travar");
ok((await ana.fn(nota({ nome: "f.jpg", b64: b64("<svg onload=x>") }))).erro, "página com nome de foto");
await new Promise((r) => setTimeout(r, 2500));
ok((await baixar(rf.url)).status === 200 && (await baixar(rn.url)).status === 200, "a conferência geral do Storage não apaga os aprovados");
ok((await bruno.fn({ acao: "apagar", id: n1.id })).erro && (await ana.fn({ acao: "apagar", id: p1.id })).erro, "só apaga anexo da própria nota");
await db.doc(`documentos_uso/${ana.uid}`).set({ mb: 1024 });
ok(/1 GB/.test((await ana.fn(nota())).erro), "1 GB de anexos por conta"); await db.doc(`documentos_uso/${ana.uid}`).set({ mb: 1 });
await Promise.all([ana.fn({ acao: "apagar", id: n1.id }), ana.fn({ acao: "apagar", id: n1.id })]);
ok((await baixar(rn.url)).status !== 200 && !(await db.doc(`documentos/${n1.id}`).get()).exists, "apagado de verdade");
ok(Math.abs((await db.doc(`documentos_uso/${ana.uid}`).get()).get("mb") - (1 - pdf().length / 1048576)) < 1e-6, "o espaço volta uma vez só");

console.log("Moderação");
const suj = office("docx", { "word/extra.xml": "<a>" + id() + "</a>" }), s1 = chat({ nome: "x.docx", b64: b64(suj) }), rs = await ana.fn(s1), rs2 = await bruno.fn({ ...s1, id: id() });
ok(rs.url && rs2.url && (await bruno.fn({ acao: "bloquear", id: s1.id })).erro, "quem não é da moderação não bloqueia");
ok((await dani.fn({ acao: "bloquear", id: s1.id })).copias === 2, "moderação bloqueia todas as cópias");
ok((await baixar(rs.url)).status !== 200 && (await baixar(rs2.url)).status !== 200, "os links param de funcionar");
ok(/bloqueado/.test((await ana.fn({ ...s1, id: id() })).erro), "o mesmo arquivo não entra mais");

console.log("PDF no suporte");
{ const ruim = pdf({ extra: "/S/JavaScript" }), n = `suporte/${ana.uid}/t${id()}.pdf`, bom = `suporte/${ana.uid}/b${id()}.pdf`;
  for (const [c, b] of [[n, ruim], [bom, pdf()]]) await uploadBytes(ref(ana.st, c), b, { contentType: "application/pdf" });
  const tem = (c) => fetch(`http://127.0.0.1:9199/v0/b/${BUCKET}/o/${encodeURIComponent(c)}`, { headers: { Authorization: "Bearer owner" } }).then((x) => x.status === 200);
  let sumiu = false; for (let i = 0; i < 30 && !sumiu; i++) { await new Promise((r) => setTimeout(r, 300)); sumiu = !(await tem(n)); }
  ok(sumiu && await tem(bom), "PDF com programa é apagado e o comum fica");
  const { dataPdfPerigoso } = await import("../functions/exame-arquivo.js"), d = (b) => "data:application/pdf;base64," + b64(b);
  ok(dataPdfPerigoso(d(ruim)) && !dataPdfPerigoso(d(pdf())) && !dataPdfPerigoso(d("%PDF-1.4 curto")), "também no PDF que vai dentro da mensagem"); }
console.log("Conta apagada");
{ const fonte = readFileSync(new URL("../scripts/limpeza/limpeza-conta.mjs", import.meta.url), "utf8"); ok(/`documentos\/\$\{uid\}\/`/.test(fonte) && /col\("documentos"\)/.test(fonte), "a limpeza de conta leva arquivos e registros"); }

for (const u of [ana.uid, bruno.uid]) { await zerar(u); await db.doc(`documentos_uso/${u}`).delete(); const s = await db.collection("documentos").where("uid", "==", u).get(); for (const d of s.docs) await d.ref.delete(); }
if (convAntes) await refC.set(convAntes); else await refC.delete();
console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo"); process.exit(falhas ? 1 : 0);
