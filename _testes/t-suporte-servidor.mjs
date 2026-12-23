// Suporte pelo servidor (functions/suporte.js, função "suporte"): abrir chamado (prioridade calculada no servidor,
// e-mail do login, nome da conta), limite de 3 em andamento contado na coleção (sem suporte_abertos), 5 por dia,
// SOS fora dos limites e sempre urgente, escrever/encerrar/reabrir só no próprio chamado, anexos conferidos.
// Uso: FUNCOES=1 ./emulador.sh (porta 5001) e node seed.mjs antes.
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp as appAdmin } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator, signInWithEmailAndPassword } from "firebase/auth";
import { getFunctions, connectFunctionsEmulator, httpsCallable } from "firebase/functions";
import { USUARIOS as U } from "./nav.mjs";

const db = getFirestore(appAdmin({ projectId: "demo-hf" }, "adm"));
let falhas = 0;
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) falhas++; };
async function cliente(k) {
  const app = initializeApp({ apiKey: "demo", projectId: "demo-hf" }, k);
  const a = getAuth(app); connectAuthEmulator(a, "http://127.0.0.1:9099", { disableWarnings: true });
  await signInWithEmailAndPassword(a, `${k}@teste.com`, "teste123");
  const f = getFunctions(app, "southamerica-east1"); connectFunctionsEmulator(f, "127.0.0.1", 5001);
  const fn = httpsCallable(f, "suporte", { timeout: 60000 });
  return async (acao, dados = {}) => { try { return { ok: true, ...(await fn({ acao, ...dados })).data }; } catch (e) { return { ok: false, code: e.code, msg: e.message }; } };
}
const gui = await cliente("gui"), hele = await cliente("hele");
async function limpar() {
  for (const u of [U.gui, U.hele]) {
    const s = await db.collection("suporte").where("uid", "==", u).get();
    for (const d of s.docs) { await db.recursiveDelete(d.ref); }
    await db.doc(`servidor_limites/${u}`).delete();
  }
  await db.doc(`planos/${U.gui}`).delete();
}
await limpar();
const chamado = async (id) => (await db.doc(`suporte/${id}`).get()).data();
const msgs = async (id) => (await db.collection(`suporte/${id}/mensagens`).get()).docs.map((d) => ({ id: d.id, ...d.data() }));
const BASE = { assunto: "Não consigo editar", categoria: "conta", texto: "O botão de salvar não responde." };

console.log("Abrir chamado");
let r = await gui("abrir", { ...BASE, categoria: "xyz" });
ok(!r.ok && /assunto/.test(r.msg), "categoria desconhecida é recusada");
r = await gui("abrir", { ...BASE, texto: "curto" });
ok(!r.ok && /10 caracteres/.test(r.msg), "texto curto é recusado com o motivo");
r = await gui("abrir", BASE);
ok(r.ok && r.prioridade === "normal", "conta → prioridade normal");
const id1 = r.id;
let c = await chamado(id1);
ok(c && c.uid === U.gui && c.status === "aberto" && c.ultimaDe === "usuario", "chamado gravado aberto, da pessoa");
ok(c.email === "gui@teste.com", "e-mail vem do login");
ok(typeof c.nome === "string" && c.nome.length > 0, "nome vem da conta");
let m = await msgs(id1);
ok(m.length === 1 && m[0].id === "inicio" && m[0].texto === BASE.texto && m[0].equipe === false, "primeira mensagem gravada");
r = await gui("abrir", { ...BASE, assunto: "Fui enganado", categoria: "golpe", texto: "Paguei e a pessoa sumiu do chat." });
ok(r.ok && r.prioridade === "urgente", "golpe → urgente");
const id2 = r.id;
await db.doc(`planos/${U.gui}`).set({ plano: "pro", ate: Timestamp.fromMillis(Date.now() + 20 * 864e5), meses: 1 });
r = await gui("abrir", { ...BASE, assunto: "Dúvida de negócio", categoria: "negocio", anexos: [{ tipo: "imagem", url: "data:image/jpeg;base64,AAAA", nome: "print.jpg" }] });
ok(r.ok && r.prioridade === "alta", "plano Pro → alta (prioridade calculada no servidor)");
const id3 = r.id;
m = await msgs(id3);
ok(m.some((x) => x.id === "inicio_1" && x.anexo?.tipo === "imagem"), "anexo vira mensagem inicio_1");

console.log("Limites");
r = await gui("abrir", BASE);
ok(!r.ok && r.code === "functions/resource-exhausted" && /3 chamados/.test(r.msg), "4º chamado em andamento é recusado");
r = await gui("abrir", { categoria: "sos", assunto: "Help: Mal-estar", texto: "PEDIDO DE AJUDA" });
ok(r.ok && r.prioridade === "urgente", "Help (SOS) passa do limite e é urgente");
const idSos = r.id;
r = await gui("status", { id: id1, status: "fechado" });
ok(r.ok && (await chamado(id1)).status === "fechado", "encerra o próprio chamado");
r = await gui("abrir", BASE);
ok(r.ok, "com um encerrado, abre outro");
const id4 = r.id;
r = await gui("status", { id: id1, status: "aberto" });
ok(!r.ok && /Encerre um deles/.test(r.msg), "reabrir com 3 em andamento é recusado");
r = await gui("mensagem", { id: id1, texto: "Voltei" });
ok(!r.ok && /Encerre um deles/.test(r.msg), "escrever no encerrado (reabre) também conta no limite");
await gui("status", { id: id4, status: "fechado" });
r = await gui("mensagem", { id: id1, texto: "Voltei, ainda não resolveu." });
ok(r.ok && (await chamado(id1)).status === "aberto", "escrever no encerrado reabre quando há vaga");
for (const id of [id1, id2, id3]) await gui("status", { id, status: "fechado" });
r = await gui("abrir", BASE);
ok(r.ok, "5º chamado do dia ainda abre");
await gui("status", { id: r.id, status: "fechado" });
r = await gui("abrir", BASE);
ok(!r.ok && /5 chamados hoje/.test(r.msg), "6º chamado do dia é recusado (5 por dia)");
const lim = (await db.doc(`servidor_limites/${U.gui}`).get()).data();
ok(lim?.sup === 5, "contador do dia no servidor (5)");
r = await gui("abrir", { categoria: "sos", assunto: "Help: Acidente", texto: "Ajuda" });
ok(r.ok, "Help (SOS) passa também do limite do dia");

console.log("Só no próprio chamado");
r = await hele("mensagem", { id: id2, texto: "Oi, sou outra pessoa" });
ok(!r.ok && r.code === "functions/not-found", "outra pessoa não escreve no chamado");
r = await hele("status", { id: id2, status: "fechado" });
ok(!r.ok, "outra pessoa não encerra");
r = await gui("mensagem", { id: idSos, texto: "" });
ok(!r.ok && /Escreva/.test(r.msg), "mensagem vazia é recusada");
r = await gui("mensagem", { id: idSos, anexo: { tipo: "arquivo", url: "data:application/pdf;base64,JVBE", nome: "b.pdf" } });
ok(r.ok, "PDF sem texto é aceito");
r = await gui("mensagem", { id: idSos, anexo: { tipo: "imagem", url: `https://firebasestorage.googleapis.com/v0/b/helpfloripa-61e0d.firebasestorage.app/o/suporte%2F${U.gui}%2Fa.jpg?alt=media` } });
ok(r.ok, "foto da própria pasta do Storage é aceita");
r = await gui("mensagem", { id: idSos, anexo: { tipo: "imagem", url: `https://firebasestorage.googleapis.com/v0/b/helpfloripa-61e0d.firebasestorage.app/o/suporte%2F${U.hele}%2Fa.jpg?alt=media` } });
ok(!r.ok, "foto da pasta de outra pessoa é recusada");
r = await gui("mensagem", { id: idSos, anexo: { tipo: "arquivo", url: "data:text/html;base64,PGgxPg==" } });
ok(!r.ok, "HTML em data: é recusado");
r = await gui("mensagem", { id: idSos, anexo: { tipo: "imagem", url: "https://exemplo.com/x.jpg" } });
ok(!r.ok, "foto de outro site é recusada");
r = await gui("status", { id: idSos, status: "pendente" });
ok(!r.ok, "situação inventada é recusada");
r = await gui("xyz", {});
ok(!r.ok, "ação desconhecida é recusada");

await limpar();
console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
