process.env.PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS = "1";
import { navegador, entrar } from "./nav.mjs";
const A = await navegador({ mobile: true, rede: true, sw: true });
const p = await entrar(A.ctx, "ana", "feed.html");
let lease = 0; p.on("console", (m) => { if (/lease|primary/i.test(m.text())) lease++; });
await p.waitForTimeout(3000);
const cdp = await A.ctx.newCDPSession(p);
await cdp.send("Network.enable");

const quadro = (re) => p.frames().find((f) => f.parentFrame() && re.test(f.url()));
async function medir(rot) {
  const t0 = Date.now();
  await p.goto("http://127.0.0.1:5057/rede.html?aba=diario", { waitUntil: "commit" }).catch((e) => console.log("goto", e.message.slice(0, 80)));
  let posts = null, perfil = null;
  for (let i = 0; i < 300 && (posts == null || perfil == null); i++) {
    const f = quadro(/feed\.html/), u = quadro(/usuarios\.html/);
    try { if (posts == null && f && await f.evaluate(() => document.querySelectorAll("#listaFeed .post-card").length > 0)) posts = Date.now() - t0; } catch {}
    try { if (perfil == null && u && await u.evaluate(() => !!document.querySelector("#meuPerfil .pf-nome, #meuPerfil h1, #meuPerfil [data-el=nome]") && !document.querySelector("#meuPerfil .erro"))) perfil = Date.now() - t0; } catch {}
    await p.waitForTimeout(100);
  }
  console.log(`${rot}: publicações ${posts ?? "—"} ms · perfil ${perfil ?? "—"} ms · lease ${lease}`);
}
await medir("1ª visita");
await p.waitForTimeout(8000);
await medir("2ª visita");
await p.waitForTimeout(8000);

await A.ctx.setOffline(true);
await medir("sem internet");
const u = quadro(/usuarios\.html/); if (u) console.log("perfil texto:", (await u.evaluate(() => document.querySelector("#meuPerfil")?.innerText.slice(0, 120) || "")).replace(/\n/g, " | "));
const f = quadro(/feed\.html/); if (f) console.log("fotos do Diário sem internet:", await f.evaluate(() => { const im = [...document.querySelectorAll("#listaFeed .post-card img")].filter((i) => /9199|firebasestorage/.test(i.src)); return im.filter((i) => i.complete && i.naturalWidth > 0).length + " de " + im.length; }));
await p.screenshot({ path: "saida/rede-offline.png" });
await A.browser.close(); process.exit(0);
