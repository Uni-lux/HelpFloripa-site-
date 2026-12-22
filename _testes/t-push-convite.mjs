// Notificações pedidas logo no começo (push.js convidarPush): cartão "Ative as notificações" no navegador; "Ativar" grava o
// token; "Agora não" espera 3 dias; não aparece de novo na mesma página nem com as notificações ligadas.
// Uso: node t-push-convite.mjs (emulador + seed.mjs antes)
import { navegador, entrar, BASE } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const A = await navegador({ convite: true, mobile: true });
await A.ctx.addInitScript(() => { try { localStorage.setItem("hf-push-teste", "1"); localStorage.setItem("hf-push-convite-teste", "1"); } catch {} });
const p = await entrar(A.ctx, "ana");
await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (/^hf-push-(convite|token|renovado)/.test(k)) localStorage.removeItem(k); sessionStorage.clear(); });
const uid = await p.evaluate(() => window.firebaseAuth?.currentUser?.uid);
await p.evaluate(async (u) => { const f = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js"); await f.updateDoc(f.doc(window.firebaseDb, "usuarios", u), { pushTokens: [], pushPref: f.deleteField() }); }, uid).catch((e) => console.log("   zerar:", e.message));
await p.goto(BASE + "index.html");
const card = await p.waitForSelector("#hfPushConvite.on", { timeout: 15000 }).catch(() => null);
ok(!!card, "cartão “Ative as notificações” aparece logo no começo");
const caixa = await p.evaluate(() => { const r = document.querySelector("#hfPushConvite")?.getBoundingClientRect(); return r ? { l: r.left, r: r.right, b: r.bottom } : null; });
ok(caixa && caixa.l >= 0 && caixa.r <= 390 && caixa.b <= 780, "cartão cabe na tela do celular");
await A.ctx.grantPermissions(["notifications"], { origin: BASE.replace(/\/$/, "") });
await p.click("#hfPushConvite .sim");
await p.waitForSelector("#hfPushConvite", { state: "detached", timeout: 15000 }).catch(() => {});
const tokens = await p.evaluate(async (u) => { const f = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js"); return ((await f.getDocFromServer(f.doc(window.firebaseDb, "usuarios", u))).data().pushTokens || []).length; }, uid);
ok(tokens >= 1, `“Ativar” liga as notificações deste aparelho (${tokens} aparelho)`);
await p.evaluate(() => sessionStorage.clear());
await p.goto(BASE + "feed.html");
await p.waitForTimeout(8000);
ok(!(await p.$("#hfPushConvite")), "com as notificações ligadas não pergunta de novo");
// "Agora não": outra conta, sem permissão
const B = await navegador({ convite: true, mobile: true });
await B.ctx.addInitScript(() => { try { localStorage.setItem("hf-push-teste", "1"); localStorage.setItem("hf-push-convite-teste", "1"); } catch {} });
const q = await entrar(B.ctx, "bruno", "index.html");
const c2 = await q.waitForSelector("#hfPushConvite.on", { timeout: 15000 }).catch(() => null);
if (c2) await q.click("#hfPushConvite .nao");
await q.evaluate(() => sessionStorage.clear());
await q.goto(BASE + "feed.html"); await q.waitForTimeout(8000);
ok(c2 && !(await q.$("#hfPushConvite")), "“Agora não” fecha e não pergunta de novo logo em seguida");
await A.browser.close(); await B.browser.close();
