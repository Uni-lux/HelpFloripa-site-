// Limite de 3 chamados em andamento, desde 09/12/2026 conferido pelo SERVIDOR (função "suporte", que conta os chamados
// na própria coleção; a lista suporte_abertos deixou de existir):
//  - pela tela: 3 abrem, o 4º avisa e não grava; encerrar libera uma vaga;
//  - gravar direto no Firestore (sem passar pelo servidor) é recusado pelas regras.
// Uso: node seed.mjs && node t-suporte-limite.mjs
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const uid = U.fabi;
for (const d of (await db.collection("suporte").where("uid", "==", uid).get()).docs) await d.ref.delete();
await db.doc("servidor_limites/" + uid).delete().catch(() => {});
const abertos = async () => (await db.collection("suporte").where("uid", "==", uid).get()).docs.filter((d) => d.data().status !== "fechado");

const B = await navegador({ mobile: true });
const p = await entrar(B.ctx, "fabi", "suporte.html");
const erros = []; p.on("pageerror", (e) => erros.push(e.message));
await p.waitForSelector("#supLista:not([hidden])", { state: "attached", timeout: 20000 }); await p.waitForTimeout(1500);
async function novo(n, esperarAviso = false) {
  await p.locator("#supMais").tap(); await p.locator("#opcoesCorpo button", { hasText: "Novo chamado" }).tap(); await p.waitForTimeout(400);
  await p.locator("#supCatBt").tap(); await p.locator("#opcoesCorpo button").first().tap(); await p.waitForTimeout(500);
  await p.locator("#supAssunto").fill("Chamado de teste " + n);
  await p.locator("#supTexto").fill("Texto do chamado de teste número " + n + ".");
  await p.locator("#supEnviar").tap();
  if (esperarAviso) return p.waitForFunction(() => /já tem 3\s+chamados/.test(document.body.innerText), null, { timeout: 5000 }).then(() => true).catch(() => false);
  await p.waitForTimeout(2200);
}
for (let i = 1; i <= 3; i++) await novo(i);
const tres = await abertos();
ok(tres.length === 3, "3 chamados abertos pela tela");
ok(tres.every((d) => d.data().prioridade === "normal" && d.data().email === "fabi@teste.com"), "prioridade e e-mail gravados pelo servidor");
ok(await novo(4, true), "aviso de 3 chamados em andamento");
await p.waitForTimeout(1500);
ok((await abertos()).length === 3, "o 4º não é gravado");
await p.keyboard.press("Escape"); await p.waitForTimeout(600);
// Pessoa tenta furar pela tela de programação (sem o servidor): recusado pelas regras.
const furou = await p.evaluate(async (uid) => {
  const f = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");
  const db = window.firebaseDb, ref = f.doc(f.collection(db, "suporte")), b = f.writeBatch(db);
  b.set(ref, { uid, nome: "x", email: "", assunto: "Furando", categoria: "conta", status: "aberto", criadoEm: f.serverTimestamp(), atualizadoEm: f.serverTimestamp(), ultimaDe: "usuario" });
  b.set(f.doc(db, "suporte", ref.id, "mensagens", "inicio"), { autorId: uid, equipe: false, texto: "x", em: f.serverTimestamp() });
  try { await b.commit(); return true; } catch (e) { return e.code; }
}, uid);
ok(furou === "permission-denied", "gravar o chamado direto (sem o servidor) é recusado: " + furou);
// Encerrar um tira da lista.
await p.locator(".sup-item", { hasText: "Chamado de teste 1" }).first().tap(); await p.waitForTimeout(1200);
await p.locator("#chMais").tap(); await p.waitForTimeout(500);
await p.locator("button", { hasText: "Encerrar chamado" }).first().tap();
await p.waitForTimeout(1500);
ok((await abertos()).length === 2, "encerrar pela tela");
await p.keyboard.press("Escape"); await p.waitForTimeout(600);
ok(await novo(5).then(async () => (await abertos()).length === 3), "com uma vaga, abre outro");
await p.screenshot({ path: "saida/suporte-limite.png" });
ok(!erros.length, "sem erros na página: " + erros.join(" | "));
await B.browser.close();
for (const d of (await db.collection("suporte").where("uid", "==", uid).get()).docs) await db.recursiveDelete(d.ref);
await db.doc("servidor_limites/" + uid).delete().catch(() => {});
console.log(process.exitCode ? "Falhou" : "Tudo certo");
