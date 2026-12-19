// A escuta das ligações passa para outra janela enquanto o telefone toca (na rede, o quadro → a página de cima): a
// mesma ligação não pode ser recusada como "ocupado". Antes a escuta nova via a chamada como nova e recusava a própria
// ligação que estava tocando. (19/12/2026)
// Uso: node seed.mjs && node t-ligacao-escuta.mjs
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore } from "firebase-admin/firestore";
import { readFileSync } from "node:fs";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
for (const d of (await db.collection("chamadas").get()).docs) await d.ref.delete();
const esperar = async (fn, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn().catch(() => false)) return true; await new Promise((r) => setTimeout(r, 200)); } return false; };
const V = /chamadas\.js\?v=(\d+)/.exec(readFileSync("../firebase.js", "utf8"))[1];
const A = await navegador({ mobile: true, camera: true }), B = await navegador({ mobile: true, camera: true });
const ana = await entrar(A.ctx, "ana", "feed.html");
const bru = await entrar(B.ctx, "bruno", `mensagens.html?conversa=${U.conv}`);
const erros = []; ana.on("pageerror", (e) => erros.push(e.message));
await bru.waitForSelector("#btnLigar:not([hidden])", { timeout: 20000 });
await ana.waitForTimeout(3000);
await bru.click("#btnLigar");
ok(await esperar(async () => await ana.locator(".hfl .hfl-bt.atender").count() > 0), "Ana recebe a ligação");
// a escuta começa de novo (como quando outra janela assume) com a ligação ainda tocando
await ana.evaluate(async (v) => {
  const m = await import(`/chamadas.js?v=${v}`);
  window.__hfChamadasParar?.(); window.__hfChamadas = null; try { window.top.__hfLig.dono = null; } catch {}
  m.ouvirChamadas(window.firebaseAuth.currentUser.uid);
}, V);
await ana.waitForTimeout(2500);
const ch = (await db.collection("chamadas").get()).docs[0]?.data() || {};
ok(ch.status === "chamando", `a ligação continua tocando (status: ${ch.status})`);
ok(await ana.locator(".hfl").count() === 1, "uma tela de chamada só (não abriu outra)");
await ana.click(".hfl .hfl-bt.atender");
ok(await esperar(async () => /^\d\d:\d\d$/.test(((await bru.textContent(".hfl-sit").catch(() => "")) || "").trim())), "Ana atende e conecta");
await bru.locator(".hfl-bt", { hasText: "Encerrar" }).click();
ok(await esperar(async () => (await ana.locator(".hfl").count()) === 0, 8000), "encerrou dos dois lados");
// Ana já está em outra ligação (outra janela do site): quem liga vê "Ocupado" e o cartão no chat diz "Ocupado"
await ana.evaluate(() => { const f = document.createElement("iframe"); f.src = "about:blank"; document.body.appendChild(f);
  f.contentWindow.__hfEmChamada = true; window.top.__hfLig.emChamada = f.contentWindow; });
for (const d of (await db.collection("chamadas").get()).docs) await d.ref.delete();
await bru.waitForTimeout(1500);
await bru.click("#btnLigar");
ok(await esperar(async () => /Ocupado/.test((await bru.textContent(".hfl-sit").catch(() => "")) || "")), "quem liga vê \"Ocupado\"");
ok(await esperar(async () => ((await db.collection("chamadas").get()).docs[0]?.data() || {}).status === "ocupada"), "a chamada fica como ocupada");
ok(await ana.locator(".hfl").count() === 0, "não abre a tela de chamada para quem está ocupada");
ok(await esperar(async () => (await bru.locator(".hfl").count()) === 0, 8000), "a tela de quem ligou fecha sozinha");
ok(await esperar(async () => /Ocupado/.test(await bru.locator(".chamada-msg").last().textContent().catch(() => ""))), "cartão no chat: \"Ocupado\"");
ok(!erros.length, "sem erros: " + erros.join(" | "));
await A.browser.close(); await B.browser.close();
