// Limite diário (22/12/2026, varredura das regras, item 3): o contador diz QUAL item foi contado (ritmo.ultimoItem) e o
// resumo da conversa vai no mesmo envio da mensagem. Uso: node seed.mjs; node t-limite-diario.mjs
//   (roda com as regras de "depois de 06/01/2027" e devolve as do repositório no fim; com as de antes, do arquivo indicado:
//    ANTIGAS=saida/noar.rules node t-limite-diario.mjs)
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
import { readFileSync } from "node:fs";
const ANTIGAS = process.env.ANTIGAS || "";
const fonte = readFileSync(new URL("../firestore.rules", import.meta.url), "utf8");
const regras = (content) => fetch("http://127.0.0.1:8085/emulator/v1/projects/demo-hf:securityRules", { method: "PUT", body: JSON.stringify({ rules: { files: [{ name: "firestore.rules", content }] } }) });
await regras(ANTIGAS ? readFileSync(ANTIGAS, "utf8") : fonte.replace("timestamp.date(2027, 1, 6)", "timestamp.date(2020, 1, 6)"));
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const conv = [U.ana, U.bruno].sort().join("_");
await db.doc(`ritmo/${U.ana}`).delete(); // conta sem contador (1ª ação da janela)
const N = await navegador();
const pg = await entrar(N.ctx, "ana", `mensagens.html?conversa=${conv}`); pg.setDefaultTimeout(20000);
await pg.waitForFunction(() => window.firebaseAuth?.currentUser); await pg.waitForTimeout(1500);
// Pelo módulo do site (o mesmo ritmo.js que as páginas usam), com o Firebase da página.
const r = await pg.evaluate(async ({ conv, outro }) => {
  const F = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");
  const { comRitmo } = await import("./ritmo.js?v=6");
  const fb = { ...F, db: window.firebaseDb }, eu = window.firebaseAuth.currentUser.uid, S = F.serverTimestamp;
  const saida = {};
  const tenta = async (n, fn) => { try { saida[n] = (await fn()) || "ok"; } catch (e) { saida[n] = e.code || e.message; } };
  const msg = (l, id, texto) => l.set(F.doc(fb.db, "conversas", conv, "mensagens", id), { remetenteId: eu, texto, criadoEm: S() });
  const k = "L" + Date.now().toString(36);
  await tenta("uma", () => comRitmo(fb, eu, "msg", (l) => { msg(l, k + "a", "limite"); l.set(F.doc(fb.db, "conversas", conv), { ultimaMensagem: "limite", ultimaMensagemRemetenteId: eu, atualizadoEm: S() }, { merge: true }); return "enviada"; }));
  await tenta("varias", () => comRitmo(fb, eu, "msg", (l) => { for (let i = 0; i < 20; i++) msg(l, k + "b" + i, "spam"); return "enviada"; }));
  await tenta("pub", () => comRitmo(fb, eu, "pub", (l) => { l.set(F.doc(fb.db, "diario", k + "p"), { autorId: eu, nome: "Ana Souza", texto: "limite", criadoEm: S() }); return "enviada"; }));
  await tenta("com", () => comRitmo(fb, eu, "com", (l) => { l.set(F.doc(fb.db, "comentarios", k + "c"), { postId: k + "p", postAutorId: eu, autorId: eu, nome: "Ana Souza", texto: "oi", criadoEm: S() }); return "enviada"; }));
  return { ...saida, k };
}, { conv, outro: U.bruno });
console.log(r);
const rit = (await db.doc(`ritmo/${U.ana}`).get()).data();
ok(r.uma === "enviada" && (await db.doc(`conversas/${conv}/mensagens/${r.k}a`).get()).exists, "uma mensagem sai (com o resumo no mesmo envio)");
ok(r.pub === "enviada" && r.com === "enviada", "publicação e comentário saem");
if (ANTIGAS) ok(!("ultimoItem" in rit), "com as regras de antes, o site cai no contador antigo sozinho");
else {
  ok(rit.ultimoItem === r.k + "c", "o contador guarda qual item foi contado");
  ok(r.varias === "permission-denied" && !(await db.doc(`conversas/${conv}/mensagens/${r.k}b0`).get()).exists, "20 mensagens com uma soma só: recusado");
}
// Limite do dia: a mensagem não sai e a outra pessoa não vê "mensagem nova".
await db.doc(`ritmo/${U.ana}`).set({ inicio: Timestamp.now(), msg: 500, pub: 0, com: 0, parc: 0 });
await db.doc(`conversas/${conv}`).set({ ultimaMensagem: "antes" }, { merge: true });
await pg.goto(`http://127.0.0.1:5057/mensagens.html?conversa=${conv}`); await pg.waitForSelector("#texto:visible");
await pg.fill("#texto", "passou do limite"); await pg.click("#btnEnviar"); await pg.waitForTimeout(3500);
ok((await db.doc(`conversas/${conv}`).get()).get("ultimaMensagem") === "antes", "no limite do dia, o resumo da conversa não muda");
await db.doc(`ritmo/${U.ana}`).set({ inicio: Timestamp.now(), msg: 1, pub: 0, com: 0, parc: 0 });
await pg.reload(); await pg.waitForSelector("#texto:visible");
const T = "pela tela " + Date.now(); await pg.fill("#texto", T); await pg.click("#btnEnviar");
await pg.waitForFunction((t) => [...document.querySelectorAll("#msgs .bolha")].some((b) => b.textContent.includes(t)), T);
await new Promise((f) => setTimeout(f, 2500));
const c = (await db.doc(`conversas/${conv}`).get()).data();
ok(c.ultimaMensagem === T && c.ultimaMensagemRemetenteId === U.ana && c.falaram?.[U.ana] === true, "mensagem pela tela: resumo atualizado junto");
await N.browser.close(); await regras(fonte); process.exit(process.exitCode || 0);
