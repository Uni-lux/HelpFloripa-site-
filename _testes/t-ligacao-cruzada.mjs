// Ligação cruzada (22/12/2026): os dois tocam em "Ligar" ao mesmo tempo (comum quando a ligação cai e cada um tenta de
// novo). Antes cada aparelho respondia "Ocupado" ao outro e as duas ligações caíam. Agora vale uma só e os dois conectam.
// Uso: node seed.mjs && node t-ligacao-cruzada.mjs
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const limpar = async () => { for (const d of (await db.collection("chamadas").get()).docs) await d.ref.delete(); };
await limpar();
const esperar = async (fn, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn().catch(() => false)) return true; await new Promise((r) => setTimeout(r, 200)); } return false; };
const A = await navegador({ mobile: true, camera: true }), B = await navegador({ mobile: true, camera: true });
const [ana, bru] = await Promise.all([entrar(A.ctx, "ana", `mensagens.html?conversa=${U.conv}`), entrar(B.ctx, "bruno", `mensagens.html?conversa=${U.conv}`)]);
const erros = []; for (const p of [ana, bru]) p.on("pageerror", (e) => erros.push(e.message));
await Promise.all([ana, bru].map((p) => p.waitForSelector("#btnLigar:not([hidden])", { timeout: 20000 })));
await ana.waitForTimeout(3000);
const sit = async (p) => ((await p.textContent(".hfl-sit", { timeout: 300 }).catch(() => "")) || "").trim();
const conectada = async (p) => /^\d\d:\d\d$/.test(await sit(p));
const cartoes = (p) => p.locator(".chamada-msg").count();

for (const [nome, botao] of [["voz", "#btnLigar"], ["vídeo", "#btnVideo"]]) {
  const antes = await cartoes(ana);
  await Promise.all([ana.click(botao), bru.click(botao)]);
  ok(await esperar(async () => await conectada(ana) && await conectada(bru), 20000), `${nome}: os dois ligaram ao mesmo tempo e conectaram (${await sit(ana)} / ${await sit(bru)})`);
  const st = (await db.collection("chamadas").get()).docs.map((d) => d.data().status).sort();
  ok(!st.includes("ocupada") && st.filter((s) => s === "aceita").length === 1, `${nome}: uma ligação só em andamento, ninguém "ocupado" (${st})`);
  ok(await ana.locator(".hfl").count() === 1 && await bru.locator(".hfl").count() === 1, `${nome}: uma tela de chamada em cada aparelho`);
  await bru.locator(".hfl-bt", { hasText: "Encerrar" }).click({ timeout: 3000 }).catch(() => {});
  ok(await esperar(async () => !(await ana.locator(".hfl").count()) && !(await bru.locator(".hfl").count()), 8000), `${nome}: encerrar fecha dos dois lados`);
  await ana.waitForTimeout(2500);
  ok(await cartoes(ana) === antes + 1, `${nome}: um cartão só no chat (${await cartoes(ana) - antes})`);
  await limpar(); await ana.waitForTimeout(1000);
}
// Quem tem o uid menor fica com a ligação que vale (V); o outro cede (C).
const [V, C, uv, uc] = U.ana < U.bruno ? [ana, bru, U.ana, U.bruno] : [bru, ana, U.bruno, U.ana];
// Voz × vídeo: a que vale é de vídeo e o outro só quis voz. A câmera dele não liga sozinha: toca para ele escolher.
await Promise.all([V.click("#btnVideo"), C.click("#btnLigar")]);
ok(await esperar(async () => await C.locator(".hfl .hfl-bt.atender").count() > 0), "voz × vídeo: toca a chamada de vídeo para quem ligou por voz (sem atender sozinho)");
await C.waitForTimeout(1500);
ok(!(await conectada(V)), "voz × vídeo: não conectou sem a pessoa atender");
await V.locator(".hfl-bt", { hasText: /Cancelar|Encerrar/ }).first().click();
await esperar(async () => !(await C.locator(".hfl").count()) && !(await V.locator(".hfl").count()), 8000);
await limpar(); await V.waitForTimeout(1000);
// O outro aparelho com a versão antiga: responde "ocupada" à minha e continua chamando. A dele toca aqui.
await V.click("#btnLigar");
ok(await esperar(async () => (await db.collection("chamadas").get()).size === 1), "versão antiga do outro lado: a minha ligação saiu");
const minha = (await db.collection("chamadas").get()).docs[0];
await db.doc("chamadas/antiga1").set({ ...minha.data(), de: uc, para: uv, criadoEm: new Date() });
await V.waitForTimeout(600);
await minha.ref.update({ status: "ocupada", fimEm: new Date(), encerradaPor: uc });
ok(await esperar(async () => await V.locator(".hfl .hfl-bt.atender").count() > 0, 10000), "versão antiga do outro lado: a ligação dele toca depois do \"Ocupado\"");
await limpar();
ok(!erros.length, "sem erros: " + erros.join(" | "));
await A.browser.close(); await B.browser.close();
