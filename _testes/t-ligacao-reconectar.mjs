// Ligação que cai no meio (troca do Wi-Fi para o 4G, túnel): quem ligou pede um caminho novo (reconexão ICE combinada pelo
// banco: chamadas.reoferta / reresposta) e a ligação continua, em vez de cair em 15 s. (19/12/2026)
// A queda é simulada: o estado da conexão do Bruno passa a dizer "disconnected" (a rede de verdade aqui não muda).
// Uso: node seed.mjs && node t-ligacao-reconectar.mjs
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
for (const d of (await db.collection("chamadas").get()).docs) await d.ref.delete();
const esperar = async (fn, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn().catch(() => false)) return true; await new Promise((r) => setTimeout(r, 200)); } return false; };
const A = await navegador({ mobile: true, camera: true }), B = await navegador({ mobile: true, camera: true });
// guarda as conexões para simular a queda
await B.ctx.addInitScript(() => { const O = window.RTCPeerConnection; if (!O) return; window.__pcs = []; window.RTCPeerConnection = function (...a) { const p = new O(...a); window.__pcs.push(p); return p; }; window.RTCPeerConnection.prototype = O.prototype; });
const ana = await entrar(A.ctx, "ana", "feed.html");
const bru = await entrar(B.ctx, "bruno", `mensagens.html?conversa=${U.conv}`);
const erros = []; bru.on("pageerror", (e) => erros.push(e.message)); ana.on("pageerror", (e) => erros.push(e.message));
await bru.waitForSelector("#btnLigar:not([hidden]), #btnVideo:not([hidden])", { timeout: 20000 });
await ana.waitForTimeout(3000);
await bru.click("#btnLigar");
ok(await esperar(async () => await ana.locator(".hfl .hfl-bt.atender").count() > 0), "Ana recebe a ligação");
await ana.click(".hfl .hfl-bt.atender");
const relogio = async (p) => /^\d\d:\d\d$/.test(((await p.textContent(".hfl-sit").catch(() => "")) || "").trim());
ok(await esperar(() => relogio(bru)), "conectou");
const chamada = async () => (await db.collection("chamadas").get()).docs[0]?.data() || {};
// cai
await bru.evaluate(() => { const p = window.__pcs.at(-1); Object.defineProperty(p, "connectionState", { get: () => "disconnected", configurable: true }); p.onconnectionstatechange?.(); });
ok(await esperar(async () => /Reconectando/.test(await bru.textContent(".hfl-sit"))), "Bruno vê \"Reconectando…\"");
ok(await esperar(async () => !!(await chamada()).reoferta?.sdp, 10000), "quem ligou mandou a reoferta (caminho novo)");
ok(await esperar(async () => !!(await chamada()).reresposta?.sdp, 10000), "quem atendeu respondeu a reconexão");
ok(/a=ice-ufrag/.test((await chamada()).reoferta.sdp), "a reoferta é uma oferta de verdade (com credenciais ICE novas)");
ok(await esperar(() => bru.evaluate(() => window.__pcs.at(-1).signalingState === "stable"), 8000), "a negociação terminou (stable)");
// volta
await bru.evaluate(() => { const p = window.__pcs.at(-1); delete p.connectionState; p.onconnectionstatechange?.(); });
ok(await esperar(() => bru.evaluate(() => window.__pcs.at(-1).connectionState === "connected"), 10000), "a conexão continua ligada depois da reconexão");
ok(await esperar(() => relogio(bru), 5000), "o relógio da ligação voltou");
ok((await chamada()).status === "aceita", "a ligação não foi encerrada");
// cai de novo e a 1ª tentativa fica sem resposta (o celular da Ana ainda sem rede): a seguinte manda um pedido NOVO
// (antes ficava parada em "have-local-offer" até a ligação cair em 25 s)
await ana.evaluate(() => { const o = RTCPeerConnection.prototype.setRemoteDescription; window.__ignorar = 1;
  RTCPeerConnection.prototype.setRemoteDescription = function (d) { if (d?.type === "offer" && window.__ignorar > 0) { window.__ignorar--; return Promise.reject(new Error("sem rede")); } return o.call(this, d); }; });
const resp1 = (await chamada()).reresposta.sdp, of1 = (await chamada()).reoferta.sdp;
await bru.evaluate(() => { const p = window.__pcs.at(-1); Object.defineProperty(p, "connectionState", { get: () => "disconnected", configurable: true }); p.onconnectionstatechange?.(); });
let of2 = "";
ok(await esperar(async () => { const r = (await chamada()).reoferta?.sdp; if (r && r !== of1) of2 = of2 || r; return !!of2; }, 10000), "2ª queda: mandou a reoferta (que ficou sem resposta)");
ok(await esperar(async () => { const r = (await chamada()).reoferta?.sdp; return r && r !== of1 && r !== of2; }, 20000), "a tentativa seguinte mandou um pedido novo");
ok(await esperar(async () => { const r = (await chamada()).reresposta?.sdp; return r && r !== resp1; }, 10000), "e a Ana respondeu esse");
ok(await esperar(() => bru.evaluate(() => window.__pcs.at(-1).signalingState === "stable"), 8000), "negociação terminou de novo (stable)");
await bru.evaluate(() => { const p = window.__pcs.at(-1); delete p.connectionState; p.onconnectionstatechange?.(); });
ok(await esperar(() => relogio(bru), 5000), "o relógio voltou depois da 2ª queda");
await bru.locator(".hfl-bt", { hasText: "Encerrar" }).click();
ok(await esperar(async () => (await ana.locator(".hfl").count()) === 0, 8000), "encerrou dos dois lados");
ok(!erros.length, "sem erros: " + erros.join(" | "));
await A.browser.close(); await B.browser.close();
