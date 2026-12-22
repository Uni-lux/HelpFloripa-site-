// Mensagens e Chamadas dentro da rede, celular simples (processador 4x mais lento + 4G) e cópias do aparelho com mais de 10 min.
// Uso: node seed.mjs && node _medir-msgs.mjs   (N=40 conversas, 6 não lidas; NOVAS=1 todas não lidas; SEM=1 sem a parte do Diário)
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085"; process.env.PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS = "1";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
initializeApp({ projectId: "demo-hf" }); const db = getFirestore(), Q = +(process.env.N || 40), b = db.batch();
for (let i = 0; i < Q; i++) {
  const o = "zz" + String(i).padStart(3, "0") + "medir", id = [U.ana, o].sort().join("_"), t = Timestamp.fromMillis(Date.now() - (i + 1) * 36e5);
  b.set(db.doc("perfis_publicos/" + o), { nome: "Pessoa " + i, nickname: "pessoa" + i, uid: o });
  b.set(db.doc("conversas/" + id), { participantes: [U.ana, o].sort(), ultimaMensagem: "Oi " + i, ultimaMensagemRemetenteId: o, atualizadoEm: t, criadoEm: t, falaram: { [o]: true }, ...(i > 5 && !process.env.NOVAS ? { lidoEm: { [U.ana]: Timestamp.now() }, vistoEm: { [U.ana]: Timestamp.now() }, entregueEm: { [U.ana]: Timestamp.now() } } : {}) });
  if (i < 20) b.set(db.doc("chamadas/medir" + i), { de: i % 2 ? U.ana : o, para: i % 2 ? o : U.ana, conv: id, tipo: "audio", status: "perdida", criadoEm: t });
}
await b.commit();
const N = await navegador({ mobile: true, sw: true, rede: true });
const p = await entrar(N.ctx, "ana", "mensagens.html?x=1"); const BASE = p.url().replace(/[^/]*$/, "");
await p.waitForSelector(".conv-item[data-outro]", { timeout: 30000 }); await p.waitForTimeout(3000);
await p.goto(BASE + "rede.html?aba=mensagens"); await p.waitForTimeout(6000);
const velho = () => p.evaluate(() => { for (const k of Object.keys(localStorage)) if (/hf-(leituras|marcas|lidas)/.test(k)) { const m = JSON.parse(localStorage.getItem(k)); for (const x of Object.values(m)) { if (x && x.em) x.em -= 36e5; } for (const x in m) if (typeof m[x] === "number") m[x] -= 36e5; localStorage.setItem(k, JSON.stringify(m)); } });
await velho();
const c = await N.ctx.newCDPSession(p); await c.send("Network.enable");
await c.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 4e6 / 8, uploadThroughput: 1e6 / 8 });
await c.send("Emulation.setCPUThrottlingRate", { rate: 4 });
let disputas = 0; p.on("console", (m) => { if (/primary lease/.test(m.text())) disputas++; if (/MARCO/.test(m.text())) console.log("   ", m.text()); });
const quadro = () => p.frames().find((f) => /mensagens\.html/.test(f.url()));
const espera = async (sel, t0) => { for (;;) { const f = quadro(); if (f && await f.evaluate((s) => { const e = document.querySelector(s); return !!e && getComputedStyle(document.documentElement).visibility !== "hidden" && e.offsetParent !== null; }, sel).catch(() => false)) return Date.now() - t0; if (Date.now() - t0 > 40000) return "não apareceu"; await new Promise((r) => setTimeout(r, 40)); } };
let t = Date.now(); await p.goto(BASE + "rede.html?aba=mensagens", { waitUntil: "commit" });
console.log("Mensagens abre em", await espera(".conv-item[data-outro]", t), "ms");
await p.waitForTimeout(2500); t = Date.now(); await quadro().evaluate(() => document.querySelector('.modo[data-modo="chamadas"], [data-modo="chamadas"]').click());
console.log("Chamadas (1ª vez) em", await espera(".rc-linha", t), "ms");
if (!process.env.SEM) { await p.waitForTimeout(1500); await velho(); await p.goto(BASE + "rede.html?aba=diario", { waitUntil: "commit" }); await p.waitForTimeout(500); t = Date.now(); await p.frameLocator('iframe[data-id="feed"]').locator('#barraRede [data-barra="mensagens"]').click({ timeout: 30000 }); console.log("Do Diário (recém-aberto) para Mensagens", await espera(".conv-item[data-outro]", t), "ms"); }
console.log("disputas pela cópia do banco:", disputas); await N.browser.close();
