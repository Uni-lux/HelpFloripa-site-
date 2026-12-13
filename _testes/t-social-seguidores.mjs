// Seguidores/Amigos de verdade (13/12/2026): quem não passa pela escolha não vê as conexões (regra confere);
// o duo continua pela rosinha.
// Uso: node seed.mjs | tail -1 > saida/seed-ids.json && FIRESTORE_EMULATOR_HOST=127.0.0.1:8085 node dados-perfil.mjs && node t-social-seguidores.mjs
import { navegador, entrar } from "./nav.mjs";
import { readFileSync } from "node:fs";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const ids = JSON.parse(readFileSync("saida/seed-ids.json", "utf8"));
initializeApp({ projectId: "demo-hf" });
const db = getFirestore();
const par = (a, b) => [a, b].sort().join("_");
const seguir = (a, b) => db.doc(`relacoes/${a}_${b}`).set({ tipo: "seguir", seguidorId: a, alvoId: b, criadoEm: new Date() });
const vinculos = (await db.collection("vinculos").where("participantes", "array-contains", ids.ana).where("status", "==", "aceito").get()).docs;
for (const d of vinculos) await d.ref.update({ publico: true });
ok(vinculos.length >= 2, `a Ana tem ${vinculos.length} conexões`);
await db.doc(`perfis_publicos/${ids.ana}`).set({ socialVisibilidade: "seguidores", duoCapa: "gaveta" }, { merge: true });
await db.doc(`relacoes/${ids.gui}_${ids.ana}`).delete();
await db.doc(`relacoes/${ids.ana}_${ids.edu}`).delete();
await seguir(ids.edu, ids.ana);

const contar = async (p) => { await p.waitForSelector("#conteudo:not([hidden])", { timeout: 20000 }); await p.waitForTimeout(1500); return p.locator("#rede .pessoa").count(); };
const G = await navegador({ mobile: true });
const g = await entrar(G.ctx, "gui", `social.html?uid=${ids.ana}&aba=conexoes`);
ok(await contar(g) === 0, "Seguidores: quem não segue não vê as conexões");
ok(/Só quem segue/.test(await g.locator("#notaOculto").textContent()) && await g.locator("#notaOculto").isVisible(), "e vê o aviso \"Só quem segue ... vê as conexões\"");
ok((await g.locator("#stCon").textContent()).trim() === "–", "o número de conexões fica \"–\"");
// Pelo link direto: com o outro lado também fechado (a escolha de cada um vale na própria lista).
const vin = vinculos.find((d) => d.data().tipoDe !== "duo");
const outro = vin.data().participantes.find((x) => x !== ids.ana);
await db.doc(`perfis_publicos/${outro}`).set({ socialVisibilidade: "amigos" }, { merge: true });
const direto = await g.evaluate(async (id) => {
  const f = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");
  try { await f.getDoc(f.doc(window.firebaseDb, "vinculos", id)); return "leu"; } catch (e) { return e.code; }
}, vin.id);
ok(direto === "permission-denied", "nem pelo link direto (regra: " + direto + ")");
await db.doc(`perfis_publicos/${outro}`).set({ socialVisibilidade: "todos" }, { merge: true });

const E = await navegador({ mobile: true });
const e = await entrar(E.ctx, "edu", `social.html?uid=${ids.ana}&aba=conexoes`);
const nE = await contar(e);
ok(nE >= 2, `Seguidores: quem segue vê as conexões (${nE})`);
ok(await e.locator("#rede .pessoa button:not([disabled])").count() > 0, "e abre os perfis");

// Duo pela rosinha: no perfil da Ana, quem não segue ainda vê a rosinha.
await g.goto(g.url().replace(/social\.html.*/, `usuarios.html?perfil=${ids.ana}`));
ok(await g.locator(".pf-rosa").first().waitFor({ timeout: 15000 }).then(() => true).catch(() => false), "a rosinha do duo continua no perfil para quem não segue");

// Amigos: só seguir não basta.
await db.doc(`perfis_publicos/${ids.ana}`).set({ socialVisibilidade: "amigos" }, { merge: true });
await e.goto(e.url()); ok(await contar(e) === 0, "Amigos: só seguir não basta");
ok(/amigos/i.test(await e.locator("#notaOculto").textContent()), "aviso fala de amigos");
await seguir(ids.ana, ids.edu);
await e.goto(e.url()); ok(await contar(e) >= 2, "Amigos: quem segue e é seguido vê");

// Volta ao normal.
await db.doc(`perfis_publicos/${ids.ana}`).set({ socialVisibilidade: "todos" }, { merge: true });
await g.goto(g.url().replace(/usuarios\.html.*/, `social.html?uid=${ids.ana}&aba=conexoes`));
ok(await contar(g) >= 2, "Todos: quem não segue volta a ver");
await G.browser.close(); await E.browser.close();
