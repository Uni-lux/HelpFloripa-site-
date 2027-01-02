// Mapbox no mapa e nas rotas, com volta automática para o OpenStreetMap/OSRM. O Mapbox aqui é de mentira (não gasta a cota).
// Uso: node seed.mjs && node t-mapbox.mjs        VERDADE=1 TOKEN=pk... node t-mapbox.mjs fotos  (usa o serviço de verdade, só para ver)
import { navegador, entrar, garantirImagem, USUARIOS as U } from "./nav.mjs";
import { readFileSync } from "node:fs";
import { execFile } from "node:child_process";
const azulejo = readFileSync(garantirImagem("saida/azulejo.png", 256, 256)), conv = [U.ana, U.bruno].sort().join("_");
const ok = (c, m) => { if (!c) process.exitCode = 1; console.log(c ? "  ✔" : "  ✘", m); };
const v = readFileSync("../mapa-vivo.js", "utf8").match(/mapa-config\.js\?v=\d+/)[0], mv = readFileSync("../percurso.js", "utf8").match(/mapa-vivo\.js\?v=\d+/)[0];
const rota = (km) => ({ routes: [{ distance: km * 1000, duration: 600, geometry: { coordinates: [[-48.548, -27.5954], [-48.52, -27.58]] }, legs: [{ steps: [] }] }] });
async function abrir({ ligado = true, mapa = 200, rotas = 200, app = false, verdade = false, tema = "dark" } = {}) {
  const { browser, ctx } = await navegador({ mobile: true }), est = { mapa, rotas, mb: [], osm: [], dir: [], osrm: [], geo: [] };
  await ctx.addInitScript(({ ligado, app }) => { if (ligado) window.HF_MAPBOX_TESTE = true; if (app) window.Capacitor = { isNativePlatform: () => true, isPluginAvailable: () => false, Plugins: {} }; }, { ligado, app });
  await ctx.route(/\/mapa-config\.js/, (r) => r.fulfill({ contentType: "text/javascript", body: readFileSync("../mapa-config.js", "utf8").replace(/mapboxToken: "[^"]*"/, `mapboxToken: "${process.env.TOKEN || "pk.teste"}"`) }));
  await ctx.route(/tile\.openstreetmap\.org/, (r) => { est.osm.push(r.request().url()); return r.fulfill({ body: azulejo, contentType: "image/png" }); });
  await ctx.route(/project-osrm\.org|routing\.openstreetmap\.de/, (r) => { est.osrm.push(r.request().url()); return r.fulfill({ json: rota(5) }); });
  await ctx.route(/nominatim/, (r) => { est.geo.push(r.request().url()); return r.fulfill({ json: /reverse/.test(r.request().url()) ? { address: { road: "Rua X" } } : [{ lat: "-27.58", lon: "-48.52", name: "Rua X", address: { road: "Rua X" } }] }); });
  if (!verdade) await ctx.route(/api\.mapbox\.com/, (r) => { const u = r.request().url(), d = /directions/.test(u); est[d ? "dir" : "mb"].push(u); const s = d ? est.rotas : est.mapa;
    return s === "cai" ? r.abort() : s !== 200 ? r.fulfill({ status: s, json: { message: "não" }, headers: { "access-control-allow-origin": "*" } }) : d ? r.fulfill({ json: rota(4), headers: { "access-control-allow-origin": "*" } }) : r.fulfill({ body: azulejo, contentType: "image/png" }); });
  // O navegador de teste não sai para a internet: o curl busca o Mapbox de verdade.
  if (verdade) await ctx.route(/api\.mapbox\.com/, (r) => new Promise((f) => execFile("curl", ["-sS", "-m", "15", r.request().url()], { encoding: "buffer", maxBuffer: 9e6 }, (e, b) => f(e ? r.abort() : r.fulfill({ body: b, headers: { "access-control-allow-origin": "*" }, contentType: b[0] === 123 ? "application/json" : "image/png" })))));
  const p = await entrar(ctx, "ana", `mensagens.html?conversa=${conv}`); await p.waitForSelector("#btnAnexar", { timeout: 20000, state: "attached" });
  const erros = []; p.on("pageerror", (e) => erros.push(e.message)); p.on("console", (m) => { if (/Content Security/.test(m.text())) erros.push(m.text()); });
  await p.evaluate((t) => { document.documentElement.dataset.theme = t; }, tema);
  return { browser, ctx, p, est, erros };
}
const vivo = (p) => p.evaluate(async (mv) => {
  const d = document.createElement("div"); d.id = "tmapa"; d.style.cssText = "position:fixed;inset:0;z-index:99999;background:#888"; document.body.appendChild(d);
  window.MV = await import("/" + mv); window.MAPA_T = await window.MV.criarMapa(d, { zoom: 14 });
}, mv).then(() => p.waitForTimeout(1500));
const noMapa = (p) => p.evaluate(() => ({ cred: document.querySelector("#tmapa .leaflet-control-attribution")?.textContent || "", marca: !!document.querySelector("#tmapa .mv-mapbox img"), src: document.querySelector("#tmapa .leaflet-tile")?.src || "", vistos: document.querySelectorAll("#tmapa .leaflet-tile-loaded").length }));
const parado = (p) => p.evaluate(async (v) => {
  const m = await import("/" + v), b = document.createElement("div"); b.className = "lc-mapa"; b.style.cssText = "position:fixed;left:20px;top:80px;width:300px;z-index:99999"; const meio = document.createElement("div"), c = document.createElement("span"); meio.className = "lc-meio"; c.className = "lc-cred"; b.append(meio, c); document.body.appendChild(b);
  m.encherMapaParado(meio, c, -27.5954, -48.548, 16, 360, 160); await new Promise((r) => setTimeout(r, 1500));
  const r = b.getBoundingClientRect(), cobre = [[2, 2], [298, 2], [2, 148], [298, 148]].every(([x, y]) => [...meio.children].some((i) => { const q = i.getBoundingClientRect(); return q.left <= r.left + x && q.right >= r.left + x && q.top <= r.top + y && q.bottom >= r.top + y; }));
  return { n: meio.children.length, src: meio.children[0]?.src || "", cred: c.textContent, marca: !!b.querySelector(".mapbox-marca"), cobre };
}, v);
const rotaDe = (p, lng = -48.52) => p.evaluate((lng) => window.MV.buscarPercurso({ lat: -27.5954, lng: -48.548 }, { lat: -27.58, lng }, "carro").then((r) => r.km), lng);

if (process.argv[2] === "fotos") {
  await Promise.all(["dark", "light"].map(async (tema) => {
    const { browser, p, erros } = await abrir({ verdade: !!process.env.VERDADE, tema });
    await vivo(p); await p.evaluate(async () => { const a = { lat: -27.5954, lng: -48.548 }, b = { lat: -27.58, lng: -48.52 }, r = await window.MV.buscarPercurso(a, b, "carro"); window.P = r.passos.map((x) => x.texto); MAPA_T.desenharRota(r.pontos); MAPA_T.marcar("a", "origem", a); MAPA_T.marcar("b", "destino", b); MAPA_T.enquadrar([a, b]); });
    await p.waitForTimeout(4000); await p.screenshot({ path: `saida/mapbox-${tema}.png` }); if (tema === "dark") console.log(await p.evaluate(() => window.P));
    await p.evaluate(() => document.getElementById("tmapa").remove()); console.log(tema, await parado(p)); await p.waitForTimeout(2000); await p.screenshot({ path: `saida/mapbox-cartao-${tema}.png`, clip: { x: 0, y: 60, width: 390, height: 190 } });
    console.log("erros", erros); await browser.close();
  }));
  process.exit();
}
const casos = [
  async () => { // tudo certo
    const { browser, p, est, erros } = await abrir(); await vivo(p); let m = await noMapa(p);
    ok(/dark-v11\/tiles\/512/.test(m.src) && m.vistos > 0 && m.marca && /Mapbox.*OpenStreetMap/.test(m.cred), "mapa do Mapbox, escuro, com a marca e o crédito");
    await p.evaluate(() => { document.documentElement.dataset.theme = "light"; }); await p.waitForTimeout(900); m = await noMapa(p);
    ok(/streets-v12/.test(m.src) && await p.locator("#tmapa .mv-mapbox").count() === 1, "trocou o tema: mapa claro, uma marca só");
    ok(await rotaDe(p) === 4 && !est.osrm.length, "rota do Mapbox");
    ok(await p.evaluate(() => window.MV.buscarEndereco("Rua X").then((l) => l.length)) === 1 && est.geo.length && !est.mb.concat(est.dir).some((u) => /geocoding/.test(u)), "busca de endereço continua no OpenStreetMap");
    const c = await parado(p); ok(/mapbox/.test(c.src) && c.n <= 6 && c.cobre && c.marca, `cartão do chat com poucos quadrados e sem buraco (${c.n})`);
    await p.evaluate(() => MAPA_T.destruir()); ok(!erros.length, "sem erros nem bloqueio da CSP " + erros.join("|")); await browser.close(); },
  async () => { // cota acabou
    const { browser, p, est, erros } = await abrir({ mapa: 429, rotas: 429 }); await vivo(p); const m = await noMapa(p);
    ok(/openstreetmap/.test(m.src) && m.vistos > 0 && !m.marca && !/Mapbox/.test(m.cred), "cota do mapa acabou: volta ao OpenStreetMap sozinho");
    ok(await rotaDe(p) === 5, "cota das rotas acabou: rota do OSRM na mesma hora"); const n = est.dir.length, k = est.mb.length; await rotaDe(p, -48.51);
    ok(est.dir.length === n, "a rota seguinte nem tenta o Mapbox"); const c = await parado(p); ok(/openstreetmap/.test(c.src) && est.mb.length === k && c.cobre, "o cartão também não tenta de novo");
    ok(!erros.length, "sem erros " + erros.join("|")); await browser.close(); },
  async () => { // só o mapa fora; cartão é o primeiro a descobrir; rotas com erro de um pedido só
    const { browser, p, est, erros } = await abrir({ mapa: "cai", rotas: 422 }); const c = await parado(p);
    ok(/openstreetmap/.test(c.src) && !c.marca && c.cred === "© OpenStreetMap" && c.cobre, "cartão: Mapbox fora do ar, troca inteiro");
    await p.evaluate(async (mv) => { window.MV = await import("/" + mv); }, mv); ok(await rotaDe(p) === 5, "rota recusada (422): usa o OSRM"); est.rotas = 200;
    ok(await rotaDe(p, -48.51) === 4, "e a próxima volta ao Mapbox"); ok(!erros.length, "sem erros " + erros.join("|")); await browser.close(); },
  async () => { // sem internet não desliga o Mapbox
    const { browser, ctx, p, est } = await abrir(); await vivo(p); await ctx.setOffline(true); est.mapa = "cai"; await p.evaluate(() => MAPA_T.irPara({ lat: -23.55, lng: -46.63 })); await p.waitForTimeout(1200);
    ok((await noMapa(p)).marca && !(await p.evaluate(() => sessionStorage.getItem("hf-mapbox-pausa-mapa"))), "sem internet: continua no Mapbox quando voltar"); await browser.close(); },
  async () => { // app e endereço de teste
    const a = await abrir({ app: true }); const c = await parado(a.p); ok(/openstreetmap/.test(c.src) && !a.est.mb.length, "no app o cartão fica no OpenStreetMap (o APK só aceita ele)"); await vivo(a.p); ok((await noMapa(a.p)).marca, "no app o mapa grande é do Mapbox"); await a.browser.close();
    const b = await abrir({ ligado: false }); await vivo(b.p); ok(!b.est.mb.length && !(await noMapa(b.p)).marca, "fora do endereço de verdade não gasta a cota"); await b.browser.close(); }
];
await Promise.all(casos.map((f) => f().catch((e) => ok(false, String(e).slice(0, 300)))));
process.exit();
