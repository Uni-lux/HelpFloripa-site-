// Som das ligações (15/12/2026, relato dele: "o áudio da ligação diminui se desligar e ligar de novo" + "coloque
// alto-falante"). No app: plugin AudioChamada (de mentira aqui) — modo de chamada ao conectar, botão Alto-falante/
// Telefone, modo normal ao encerrar, de novo na 2ª ligação. Sons curtos do site (bip.js) não abrem canal de som
// durante a ligação e fecham o canal depois. Uso: node seed.mjs && node t-ligacao-som.mjs
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U, BASE } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
for (const d of (await db.collection("chamadas").get()).docs) await d.ref.delete();
const esperar = async (fn, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn().catch(() => false)) return true; await new Promise((r) => setTimeout(r, 200)); } return false; };
const A = await navegador({ mobile: true, camera: true }), B = await navegador({ mobile: true, camera: true });
// "App" de mentira só para a Ana: o Capacitor com o plugin do som (guarda as chamadas) e um contador de canais de som.
await A.ctx.addInitScript(() => {
  if (window !== window.top) return;
  const log = (window.__somLog = []); let alto = false;
  window.Capacitor = { isNativePlatform: () => true, Plugins: { AudioChamada: {
    iniciar: async (o) => { log.push(["iniciar", !!o?.altoFalante]); alto = !!o?.altoFalante; return { ligado: alto, fone: false }; },
    altoFalante: async (o) => { log.push(["alto", !!o?.ligado]); alto = !!o?.ligado; return { ligado: alto, fone: false }; },
    terminar: async () => { log.push(["terminar"]); }
  } } };
});
await A.ctx.addInitScript(() => {
  const AC = window.AudioContext; if (!AC) return;
  window.__canais = { abertos: 0, criados: 0 };
  window.AudioContext = class extends AC { constructor(...a) { super(...a); __canais.criados++; __canais.abertos++; } close() { __canais.abertos--; return super.close(); } };
});
const ana = await entrar(A.ctx, "ana", "mensagens.html");
const bru = await entrar(B.ctx, "bruno", `mensagens.html?conversa=${U.conv}`);
const erros = []; ana.on("pageerror", (e) => erros.push(e.message));
await bru.waitForSelector("#btnLigar:not([hidden])", { timeout: 20000 }); await ana.waitForTimeout(1500);
const log = () => ana.evaluate(() => window.__somLog.map((x) => x.join(":")).join(" "));
const sit = async () => ((await bru.textContent(".hfl-sit").catch(() => "")) || "").trim();
async function ligacao(n) {
  await bru.click("#btnLigar");
  ok(await esperar(async () => await ana.locator(".hfl .hfl-bt.atender").count() > 0), `${n}ª ligação chega`);
  await ana.click(".hfl .hfl-bt.atender");
  ok(await esperar(async () => /^\d\d:\d\d$/.test(await sit())), `${n}ª conectou`);
}
await ligacao(1);
ok(await esperar(async () => /iniciar:false/.test(await log()), 5000), "ao conectar, o app põe o modo de chamada (voz começa no fone do celular)");
const bAlto = ana.locator(".hfl-bts .hfl-bt", { hasText: /Alto-falante|Telefone/ });
ok(await bAlto.isVisible() && /Telefone/.test(await bAlto.textContent()), "botão do alto-falante aparece no app (mostra “Telefone”)");
await bAlto.click();
ok(await esperar(async () => /alto:true/.test(await log()) && /Alto-falante/.test(await bAlto.textContent()), 4000) && await bAlto.evaluate((b) => b.classList.contains("on")), "tocar liga o alto-falante (botão aceso)");
await bAlto.click();
ok(await esperar(async () => /alto:false/.test(await log()) && /Telefone/.test(await bAlto.textContent()), 4000), "tocar de novo volta para o fone");
await ana.screenshot({ path: "saida/lig-som-botoes.png" });
// som curto do site durante a ligação: não abre canal de som
const antes = await ana.evaluate(() => __canais.criados);
await ana.evaluate(async () => { const { bip } = await import("/bip.js?v=1"); bip([[880, 0]]); });
ok((await ana.evaluate(() => __canais.criados)) === antes, "som de aviso durante a ligação não abre canal de som (não mexe no volume da chamada)");
await ana.locator(".hfl-bt.fim").click();
ok(await esperar(async () => /terminar/.test(await log()), 4000), "encerrou: o app devolve o modo normal");
await ana.waitForTimeout(2500);
// fora da ligação: o som toca e o canal fecha sozinho
const a2 = await ana.evaluate(() => ({ ...__canais }));
await ana.evaluate(async () => { const { bip } = await import("/bip.js?v=1"); bip([[880, 0], [1320, .09]]); });
await ana.waitForTimeout(900);
const a3 = await ana.evaluate(() => ({ ...__canais }));
ok(a3.criados === a2.criados + 1 && a3.abertos === a2.abertos, `fora da ligação o som toca e o canal fecha depois (abertos ${a2.abertos} → ${a3.abertos})`);
// 2ª ligação: tudo de novo, nada preso da 1ª
await ana.evaluate(() => { window.__somLog.length = 0; });
await ligacao(2);
ok(await esperar(async () => /^iniciar:false/.test(await log()), 5000), "2ª ligação: modo de chamada de novo (a 1ª não deixou nada preso)");
ok(await ana.evaluate(() => { const a = document.querySelector(".hfl audio"); return !!a && a.volume === 1 && !a.muted; }), "som da outra pessoa no volume cheio na 2ª ligação");
await ana.locator(".hfl-bt.fim").click();
ok(await esperar(async () => /terminar/.test(await log()), 4000), "2ª encerrada: modo normal");
ok((await ana.evaluate(() => __canais.abertos)) <= 0, "nenhum canal de som ficou aberto depois das ligações");
// navegador comum (Bruno, sem app): sem saídas para escolher, o botão não aparece
await ana.waitForTimeout(2000);
await bru.click("#btnLigar");
await esperar(async () => await ana.locator(".hfl .hfl-bt.atender").count() > 0); await ana.click(".hfl .hfl-bt.atender");
await esperar(async () => /^\d\d:\d\d$/.test(await sit()));
const saidas = await bru.evaluate(async () => (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "audiooutput" && d.deviceId !== "communications").length);
const bSaida = bru.locator(".hfl-bts .hfl-bt", { hasText: /Alto-falante|Telefone|Saída/ });
ok(saidas < 2 ? await bSaida.isHidden() : (await bSaida.isVisible() && /Saída/.test(await bSaida.textContent())), `no navegador: botão “Saída” só com mais de uma saída de som (${saidas} aqui)`);
await bru.locator(".hfl-bt.fim").click(); await ana.waitForTimeout(1500);
ok(!erros.length, "sem erros na página" + (erros.length ? ": " + erros.join(" | ") : ""));
await Promise.all([A.browser.close(), B.browser.close()]);
