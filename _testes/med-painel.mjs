// Primeira visita ao painel com o aparelho zerado e rede de celular (150 ms por ida e volta): quando aparece cada parte.
// Uso: node seed.mjs && node med-painel.mjs
import { navegador, entrar, BASE } from "./nav.mjs";
const { browser, ctx } = await navegador({ mobile: true }), w = (n) => new Promise((r) => setTimeout(r, n));
await ctx.route(/:8085\//, async (r) => { await w(400); r.continue().catch(() => {}); });
const p = await entrar(ctx, "admin", "ajuda.html"); await w(1500);
const c = await ctx.newCDPSession(p); await c.send("Network.enable"); await c.send("Network.clearBrowserCache");
await p.goto("about:blank"); await c.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 2e6, uploadThroughput: 2e5 });
const t0 = Date.now(), m = {}; const olha = async (k, f) => { while (Date.now() - t0 < 40000) { try { if (await p.evaluate(f)) { m[k] = Date.now() - t0; return; } } catch {} await w(40); } m[k] = "não"; };
p.goto(BASE + "admin.html", { waitUntil: "commit" }).catch(() => {});
await w(100);
await Promise.all([
  olha("tela", () => !document.documentElement.classList.contains("hf-auth-checking") && document.getElementById("app") && !document.getElementById("app").hidden),
  olha("visao", () => !!document.querySelector("#principal .ad-kpis")),
  olha("listas", () => !!document.querySelector(".ad-atencao .ad-linha, .ad-atencao .ad-nada")),
  olha("fim", () => /às/.test(document.getElementById("atualizado").textContent))]);
console.log(JSON.stringify(m), "arquivos:", await p.evaluate(() => { const r = performance.getEntriesByType("resource").filter((x) => /\.js/.test(x.name)); return r.length + " js, último em " + Math.round(Math.max(...r.map((x) => x.responseEnd))) + " ms"; }));
console.log(await p.evaluate(() => performance.getEntriesByType("resource").filter((x) => /\.js|\.css/.test(x.name)).map((x) => `${Math.round(x.startTime)}-${Math.round(x.responseEnd)} ${x.name.split("/").pop().split("?")[0]} ${Math.round(x.decodedBodySize / 1024)}k`).join("\n")));
await browser.close(); process.exit();
