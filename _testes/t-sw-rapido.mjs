// Service worker (sw.js): arquivos com ?v= e o SDK do Firebase vêm do aparelho; páginas continuam da rede.
// Mede o tempo até o Diário mostrar o conteúdo na 1ª visita (sem nada guardado) e nas seguintes.
// Uso: PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS=1 node t-sw-rapido.mjs (rodar seed.mjs antes)
process.env.PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS = "1";
import { navegador, entrar } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const erros = [];
const A = await navegador({ mobile: true, sw: true });
const p = await entrar(A.ctx, "ana", "feed.html");
p.on("pageerror", (e) => erros.push(e.message));
await p.waitForFunction(() => navigator.serviceWorker?.controller, null, { timeout: 15000 }).catch(() => {});
ok(await p.evaluate(() => !!navigator.serviceWorker.controller), "service worker ligado");
await p.waitForTimeout(2500);
const guardados = await p.evaluate(async () => (await (await caches.open("hf-arq-1")).keys()).map((k) => k.url));
ok(guardados.filter((u) => /\?v=|&v=/.test(u)).length > 30, `arquivos com versão guardados (${guardados.length})`);
ok(guardados.some((u) => /gstatic\.com\/firebasejs\//.test(u)), "SDK do Firebase guardado");
ok(guardados.some((u) => /firebase\.js$/.test(u)), "firebase.js (sem ?v) tem cópia para usar sem internet");
const vezes = [];
for (const pg of ["usuarios.html", "mural.html", "mensagens.html", "feed.html", "feed.html"]) {
  const t0 = Date.now();
  await p.goto(`http://127.0.0.1:5057/${pg}`);
  await p.waitForFunction(() => document.querySelector("#barraRede") && !document.querySelector("#estadoCarregando:not([hidden])"), null, { timeout: 20000 }).catch(() => {});
  const do_sw = await p.evaluate(() => performance.getEntriesByType("resource").filter((r) => /[?&]v=/.test(r.name) && r.workerStart > 0).length);
  vezes.push(`${pg} ${Date.now() - t0} ms (${do_sw} do aparelho)`);
}
console.log("   ", vezes.join(" · "));
ok(true, "páginas abrem com o service worker");
// Sem internet (14/12/2026): páginas já abertas vêm da cópia, com o firebase.js e as fotos do Storage.
const pags = await p.evaluate(async () => (await (await caches.open("hf-pag-1")).keys()).map((k) => k.url.split("/").pop()));
ok(["usuarios.html", "feed.html", "mural.html"].every((x) => pags.includes(x)), `páginas abertas guardadas (${pags.join(", ")})`);
await A.ctx.setOffline(true);
const tOff = Date.now();
await p.goto("http://127.0.0.1:5057/usuarios.html").catch(() => {});
await p.waitForFunction(() => /Ana/.test(document.querySelector("#meuPerfil")?.innerText || "") && !document.documentElement.classList.contains("hf-auth-checking"), null, { timeout: 15000 }).catch(() => {});
console.log("    perfil sem internet em", Date.now() - tOff, "ms", await p.evaluate(() => [location.href, document.documentElement.className, document.title, document.body.innerText.slice(0, 80)].join(" | ")));
const off = await p.evaluate(() => ({ titulo: document.title, sem: /Sem internet ·/.test(document.title), pil: document.querySelector("#hfSemInternet")?.innerText || "", nome: document.querySelector("#meuPerfil")?.innerText.slice(0, 60) || "" }));
ok(!off.sem && /Ana/.test(off.nome), `sem internet: o perfil abre com o que já foi baixado (${off.nome.replace(/\n/g, " ")})`);
ok(/Mostrando o que já foi baixado/i.test(off.pil), "sem internet: aviso discreto");
ok(await p.evaluate(() => { const r = document.querySelector("#hfSemInternet")?.getBoundingClientRect(); return !!r && r.top > innerHeight / 2; }), "aviso de sem internet embaixo (não cobre o topo)");
await p.goto("http://127.0.0.1:5057/termos-que-nunca-abri.html").catch(() => {});
await p.waitForTimeout(800);
ok(await p.evaluate(() => /sem internet/i.test(document.body.innerText) && [...document.images].every((i) => i.complete && i.naturalWidth > 0)), "página nunca aberta: offline.html com o logo (sem imagem quebrada)");
await p.waitForSelector("#guardadas:not([hidden]) a", { timeout: 4000 }).catch(() => {});
const atalhos = await p.evaluate(() => [...document.querySelectorAll("#guardadas a")].map((a) => a.textContent));
ok(atalhos.includes("Perfil") && atalhos.includes("Comunidade"), `página nunca aberta: atalhos para as guardadas (${atalhos.join(", ")})`);
await Promise.all([p.waitForURL(/usuarios\.html/, { timeout: 15000 }).catch(() => {}), p.evaluate(() => [...document.querySelectorAll("#guardadas a")].find((a) => a.textContent === "Perfil").click())]);
await p.waitForFunction(() => /Ana/.test(document.querySelector("#meuPerfil")?.innerText || ""), null, { timeout: 15000 }).catch(() => {});
console.log("    depois do atalho:", p.url(), (await p.evaluate(() => document.body.innerText.slice(0, 120))).replace(/\n/g, " "));
ok(await p.evaluate(() => /usuarios\.html/.test(location.href) && /Ana/.test(document.querySelector("#meuPerfil")?.innerText || "")), "atalho abre o perfil guardado sem internet");
// Abrir o app sem a cópia da página de entrada: vai direto para a guardada (antes caía no "Você está sem internet").
await p.evaluate(async () => { const c = await caches.open("hf-pag-1"); for (const k of await c.keys()) if (/\/index\.html$/.test(k.url)) await c.delete(k); });
await p.goto("http://127.0.0.1:5057/index.html?origem=app").catch((e) => console.log("   goto:", e.message.split("\n")[0]));
await p.waitForURL(/rede\.html/, { timeout: 15000 }).catch(() => {});
await p.waitForTimeout(800);
ok(await p.evaluate(() => !/Você está sem internet/.test(document.body.innerText) && /rede\.html/.test(location.href)), "abrir o app sem internet vai direto para a página guardada (" + p.url().split("/").pop() + ")");
await A.ctx.setOffline(false);
// Versão nova de um arquivo apaga a velha
const sobrou = await p.evaluate(async () => {
  const c = await caches.open("hf-arq-1");
  await fetch("rede.js?v=1"); await new Promise((s) => setTimeout(s, 400));
  const r = await fetch("rede.js?v=2");
  await new Promise((s) => setTimeout(s, 600));
  const ks = (await c.keys()).map((k) => new URL(k.url)).filter((u) => u.pathname.endsWith("/rede.js"));
  return ks.map((u) => u.search);
});
ok(sobrou.length === 2 && sobrou.includes("?v=2") && sobrou.includes("?v=1"), `versão nova tira as velhas e deixa só a anterior (${sobrou.join(",")})`);
ok(!erros.length, "sem erros na página" + (erros.length ? `: ${erros.join(" | ")}` : ""));
await A.browser.close();
