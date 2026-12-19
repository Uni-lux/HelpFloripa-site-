// Índice de versões do app (19/12/2026): o aparelho guarda TODAS as páginas com o código delas e, depois, só baixa o que
// mudou (app-versoes.json). Confere: 1ª vez guarda tudo; sem mudança só o índice é pedido; página conferida abre sem ir à
// rede; site atualizado = só a página que mudou desce; servidor no meio da troca (resumo diferente) não é confirmado;
// economia de dados = só as principais; sem internet as 40 páginas abrem; links de fora não entram no aparelho; apagar.
// Uso: node t-indice-app.mjs (servidor-csp.mjs e emulador ligados; seed.mjs antes)
process.env.PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS = "1";
import { createHash } from "node:crypto";
import { navegador, entrar, firebasePatch } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const B = "http://127.0.0.1:5057/";
const hash = (s) => createHash("sha256").update(s).digest("hex").slice(0, 12);
const A = await navegador({ mobile: true, sw: true });
const erros = [];
// O firebase.js dos testes é trocado (aponta o emulador): o índice dos testes leva o resumo dessa versão.
const fbHash = hash(firebasePatch());
let mudar = null; // (json) => json, para simular o servidor atualizado
await A.ctx.route(/\/app-versoes\.json$/, async (r) => {
  const res = await r.fetch();
  if (res.status() !== 200) return r.fulfill({ response: res });
  const d = JSON.parse(await res.text());
  d.arquivos["firebase.js"] = fbHash;
  if (mudar) mudar(d);
  d.v = hash(JSON.stringify([d.paginas, d.arquivos, d.imagens]));
  r.fulfill({ response: res, body: JSON.stringify(d), headers: { ...res.headers(), etag: '"' + d.v + '"' } });
});
// pedidos feitos pelo service worker ao site
let pedidos = [];
A.ctx.on("request", (q) => { if (q.serviceWorker() && q.url().startsWith(B)) pedidos.push(q.url().replace(B, "")); });
const p = await entrar(A.ctx, "ana", "index.html");
p.on("pageerror", (e) => erros.push(e.message));
await p.waitForFunction(() => navigator.serviceWorker?.controller, null, { timeout: 15000 }).catch(() => {});
const meta = () => p.evaluate(async () => { const r = await (await caches.open("hf-meta-1")).match("/__hf/indice"); return r ? r.json() : {}; });
const sinc = async (extra = {}) => {
  pedidos = [];
  await p.evaluate((x) => new Promise((ok) => {
    const f = (e) => { if (e.data?.tipo === "hf-guardado") { navigator.serviceWorker.removeEventListener("message", f); ok(); } };
    navigator.serviceWorker.addEventListener("message", f);
    navigator.serviceWorker.controller.postMessage({ tipo: "hf-sincronizar", agora: true, ...x });
    setTimeout(ok, 90000);
  }), extra);
  await p.waitForTimeout(300);
};
const estado = () => p.evaluate(() => new Promise((ok) => { const c = new MessageChannel(); c.port1.onmessage = (e) => ok(e.data); navigator.serviceWorker.controller.postMessage({ tipo: "hf-estado-guardado" }, [c.port2]); }));

// 1) primeira vez: tudo
const t0 = Date.now();
await sinc();
let m = await meta();
const idx = JSON.parse(await (await fetch(B + "app-versoes.json")).text());
const total = Object.keys(idx.paginas).length;
console.log(`    1ª vez: ${pedidos.length} arquivos em ${((Date.now() - t0) / 1000).toFixed(1)} s`);
ok(m.completo && Object.keys(m.paginas).length === total, `1ª vez: as ${total} páginas guardadas e conferidas (completo: ${m.completo}, ${Object.keys(m.paginas || {}).length})`);
ok(m.arquivos?.["firebase.js"] === fbHash && m.arquivos?.["auth-guard.js"], "código sem ?v (firebase.js, auth-guard.js) guardado e conferido");
ok(Object.keys(m.imagens || {}).length === Object.keys(idx.imagens).length, "imagens do índice guardadas");
const arq = await p.evaluate(async () => (await (await caches.open("hf-arq-1")).keys()).map((k) => k.url));
for (const f of ["notas.js", "presentes.js", "entregas.js", "social-vis.js", "corretor-tela.js"])
  ok(arq.some((u) => u.includes("/" + f + "?")), `código de página nunca aberta guardado: ${f}`);
ok(!arq.some((u) => /\/corretor\//.test(u)), "dicionário do corretor fica para quando for usado");
// 2) sem mudança: só o índice
await sinc();
ok(pedidos.length === 1 && pedidos[0] === "app-versoes.json", `nada mudou: só o índice foi pedido (${pedidos.join(", ")})`);
// 2b) dentro de 10 min nem o índice
pedidos = [];
await p.evaluate(() => navigator.serviceWorker.controller.postMessage({ tipo: "hf-sincronizar" }));
await p.waitForTimeout(1200);
ok(pedidos.length === 0, `conferido há pouco: nem o índice é pedido (${pedidos.join(", ") || "nada"})`);
// 3) página conferida abre sem ir à rede (alertas.html nunca foi aberta)
pedidos = []; let pedidosPagina = 0;
const contaPag = (q) => { if (/alertas\.html/.test(q.url())) pedidosPagina++; };
A.ctx.on("request", contaPag);
await p.goto(B + "alertas.html", { waitUntil: "domcontentloaded" });
await p.waitForTimeout(800);
A.ctx.off("request", contaPag);
ok(pedidosPagina === 1 && /alertas/.test(p.url()), `página conferida veio do aparelho: o servidor não recebeu pedido (${pedidosPagina - 1} à rede)`);
ok(await p.evaluate(() => !!document.querySelector("body") && !/Você está sem internet/.test(document.body.innerText)), "a página aberta é a de verdade");
// 4) site atualizado: só a página que mudou desce
const marca = "<!-- versão nova " + Date.now() + " -->";
const corpoNovo = (await (await fetch(B + "ajuda.html")).text()).replace("</body>", marca + "</body>");
await A.ctx.route(/\/ajuda\.html(\?.*)?$/, (r) => r.fulfill({ body: corpoNovo, contentType: "text/html; charset=utf-8" }));
mudar = (d) => { d.paginas["ajuda.html"] = hash(corpoNovo); };
await sinc();
ok(pedidos.length === 2 && pedidos.includes("app-versoes.json") && pedidos.includes("ajuda.html"), `site atualizado: só o índice e a página que mudou desceram (${pedidos.join(", ")})`);
ok(await p.evaluate(async (mk) => (await (await caches.match(location.origin + "/ajuda.html", { cacheName: "hf-pag-1" })).text()).includes(mk), marca), "a cópia da página foi trocada pela nova");
m = await meta(); ok(m.completo && m.paginas["ajuda.html"] === hash(corpoNovo), "índice novo conferido");
// 5) servidor no meio da troca: o índice diz uma coisa e a página é outra → não confirma (tenta de novo depois)
mudar = (d) => { d.paginas["ajuda.html"] = "000000000000"; };
await sinc();
m = await meta();
ok(!m.completo && !m.paginas["ajuda.html"] && m.v === "", "resumo diferente do servidor: a página não é confirmada e o índice fica para conferir de novo");
pedidos = [];
await p.goto(B + "ajuda.html", { waitUntil: "domcontentloaded" }); await p.waitForTimeout(500);
mudar = null; await A.ctx.unroute(/\/ajuda\.html(\?.*)?$/);
await sinc();
m = await meta(); ok(m.completo, "servidor acertou: na conferência seguinte fica completo de novo");
// 5b) índice sumido (404) ou corrompido: nada quebra e o que já estava conferido continua valendo
for (const [nome, resp] of [["404", { status: 404, body: "nada" }], ["corrompido", { status: 200, body: "{isso não é json", contentType: "application/json" }], ["sem páginas", { status: 200, body: "{\"v\":\"x\"}", contentType: "application/json" }]]) {
  const h = (r) => r.fulfill(resp);
  await A.ctx.route(/\/app-versoes\.json$/, h);
  pedidos = [];
  await p.evaluate(() => navigator.serviceWorker.controller.postMessage({ tipo: "hf-sincronizar", agora: true }));
  await p.waitForTimeout(1500);
  await A.ctx.unroute(/\/app-versoes\.json$/, h);
  m = await meta();
  ok(m.completo && Object.keys(m.paginas).length === total && pedidos.length <= 1, `índice ${nome}: nada desce e o que estava conferido continua (${pedidos.join(", ")})`);
}
// 6) links de fora não entram no aparelho
await p.evaluate(() => navigator.serviceWorker.controller.postMessage({ tipo: "hf-guardar-fotos", urls: ["https://evil.example/x.png", "http://127.0.0.1:5057/logo.png", "javascript:alert(1)", 42] }));
await p.waitForTimeout(800);
ok(await p.evaluate(async () => (await (await caches.open("hf-fotos-1")).keys()).every((k) => /firebasestorage|127\.0\.0\.1:9199/.test(k.url))), "fotos: só links do Storage do site entram no aparelho");
// 7) sem internet: as páginas abrem do aparelho
await A.ctx.setOffline(true);
await p.evaluate(() => dispatchEvent(new Event("offline")));
const falhas = [];
for (const pg of Object.keys(idx.paginas)) {
  try {
    await p.goto(B + pg, { waitUntil: "domcontentloaded", timeout: 8000 });
    const t = await p.evaluate(() => document.title + "|" + (document.body?.innerText || "").slice(0, 300));
    if (/Você está sem internet/.test(t) && !/offline/.test(pg)) falhas.push(pg);
  } catch (e) { falhas.push(pg + " (" + e.message.split("\n")[0] + ")"); }
}
ok(!falhas.length, `sem internet: as ${total} páginas abrem do aparelho ${falhas.join(", ")}`);
await A.ctx.setOffline(false);
// 8) economia de dados: só as principais
await p.goto(B + "index.html", { waitUntil: "domcontentloaded" });
await p.waitForFunction(() => navigator.serviceWorker?.controller, null, { timeout: 15000 }).catch(() => {});
await p.evaluate(() => new Promise((ok) => { const c = new MessageChannel(); c.port1.onmessage = () => ok(); navigator.serviceWorker.controller.postMessage({ tipo: "hf-apagar-copias" }, [c.port2]); }));
let e = await estado();
ok(e && e.paginas === 0 && e.conferidas === 0, "Apagar cópias: nada guardado");
await sinc({ economia: true });
m = await meta(); e = await estado();
const ps = Object.keys(m.paginas);
ok(!m.completo && ps.length >= 8 && ps.length <= 13 && ps.includes("mensagens.html") && !ps.includes("termos.html"), `economia de dados: só as principais (${ps.length})`);
ok(!pedidos.some((u) => /\.(png|webp|svg)/.test(u)), "economia de dados: imagens ficam para depois");
await sinc();
e = await estado();
ok(e.completo && e.conferidas === total && e.paginas >= total, `estado: ${e.conferidas}/${e.total} páginas, ${e.arquivos} arquivos, ${(e.baixados / 1024).toFixed(0)} KB na última vez`);
ok(!erros.length, "sem erros na página " + erros.slice(0, 2).join(" | "));
await A.browser.close();
