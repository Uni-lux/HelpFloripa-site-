// Social privado nas regras (09/12/2026): vínculo só aparece para quem é de fora com "publico" true,
// e "publico" só fica true se nenhum dos dois escolheu "Ninguém" (no duo, a rosinha no perfil mantém o duo à vista).
// Uso: node seed.mjs | tail -1 > saida/seed-ids.json && FIRESTORE_EMULATOR_HOST=127.0.0.1:8085 node dados-perfil.mjs && node t-social-regra.mjs
import { navegador, entrar } from "./nav.mjs";
import { readFileSync } from "node:fs";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const ids = JSON.parse(readFileSync("saida/seed-ids.json", "utf8"));
initializeApp({ projectId: "demo-hf" });
const db = getFirestore();
const par = (a, b) => [a, b].sort().join("_");
const pub = async (a, b) => (await db.doc(`vinculos/${par(a, b)}`).get()).data()?.publico;
const esperar = async (fn, ms = 12000) => { const fim = Date.now() + ms; while (Date.now() < fim) { if (await fn()) return true; await new Promise((r) => setTimeout(r, 300)); } return false; };

// Começo: vínculos sem "publico" (como os antigos) e a Ana com o social aberto a todos.
for (const o of [ids.bruno, ids.dani, ids.edu]) await db.doc(`vinculos/${par(ids.ana, o)}`).update({ publico: FieldValue.delete() }).catch(() => {});
await db.doc(`perfis_publicos/${ids.ana}`).set({ socialVisibilidade: "todos", duoCapa: "gaveta" }, { merge: true });

const G = await navegador({ mobile: true });
const g = await entrar(G.ctx, "gui", `social.html?uid=${ids.ana}&aba=conexoes`);
await g.waitForTimeout(4000);
ok(await g.locator("#rede .pessoa").count() === 0, "antes de alguém acertar, quem é de fora não vê os vínculos antigos (sem \"publico\")");

// A Ana entra: a sessão acerta o "publico" dos vínculos dela.
const A = await navegador({ mobile: true });
const a = await entrar(A.ctx, "ana", "usuarios.html");
ok(await esperar(async () => (await pub(ids.ana, ids.bruno)) === true && (await pub(ids.ana, ids.dani)) === true), "a sessão da Ana marcou os vínculos como públicos");

await g.goto(g.url()); await g.waitForTimeout(4000);
const n1 = await g.locator("#rede .pessoa").count();
ok(n1 >= 2, `quem é de fora vê as conexões da Ana (${n1})`);

// Ana escolhe "Ninguém" nas Configurações.
await a.goto(a.url().replace(/usuarios\.html.*/, "configuracoes.html"));
await a.waitForSelector("#cfgSocialVis [data-valor=ocultar]", { state: "attached", timeout: 20000 });
await a.evaluate(() => document.querySelector("#cfgSocialVis [data-valor=ocultar]").click());
ok(await esperar(async () => (await pub(ids.ana, ids.dani)) === false), "\"Ninguém\": o vínculo com a Dani deixou de ser público");
ok((await pub(ids.ana, ids.bruno)) === true, "o duo continua público (a rosinha está no perfil)");

// No social da Dani (aberto), a Ana some para quem é de fora; no do Bruno o duo continua.
await g.goto(g.url().replace(ids.ana, ids.dani)); await g.waitForTimeout(4000);
const nomesDani = await g.locator("#rede .pessoa").allTextContents();
ok(!nomesDani.some((t) => /Ana/.test(t)), "no social da Dani a Ana não aparece para quem é de fora");
const direto = await g.evaluate(async (id) => {
  const f = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");
  try { await f.getDoc(f.doc(window.firebaseDb, "vinculos", id)); return "leu"; } catch (e) { return e.code; }
}, par(ids.ana, ids.dani));
ok(direto === "permission-denied", "e nem pelo link direto (regra recusa: " + direto + ")");

// Ana volta para "Todos": tudo público de novo.
await a.evaluate(() => document.querySelector("#cfgSocialVis [data-valor=todos]").click());
ok(await esperar(async () => (await pub(ids.ana, ids.dani)) === true), "\"Todos\" de novo: o vínculo volta a ser público");

await A.browser.close(); await G.browser.close();
