// Páginas públicas sem ".html" no endereço (02/01/2027): os dois endereços abrem, voltar e links funcionam, e sem internet a cópia serve aos dois.
// Uso: node t-endereco-limpo.mjs (servidor-csp.mjs ligado)
import { readFileSync } from "node:fs";
import { navegador, entrar, BASE } from "./nav.mjs";
const P = "ajuda seguranca sobre termos privacidade contato diretrizes como-ordenamos clientes profissionais socios-parcerias".split(" ");
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const { browser, ctx } = await navegador({ mobile: true }), p = await ctx.newPage(), erros = []; p.on("pageerror", (e) => erros.push(e.message));
const fim = () => p.evaluate(() => location.pathname + location.search + location.hash), visivel = () => p.evaluate(() => getComputedStyle(document.documentElement).display !== "none" && document.body.innerText.length > 300);
const mapa = readFileSync(new URL("../sitemap.xml", import.meta.url), "utf8"); let ruim = [];
for (const x of P) {
  await p.goto(BASE + x + ".html", { waitUntil: "domcontentloaded" }); const t = await p.title(), a = await fim(); await p.goto(BASE + x, { waitUntil: "domcontentloaded" });
  if (a !== "/" + x || (await fim()) !== "/" + x || (await p.title()) !== t || !(await visivel()) || (await p.getAttribute("link[rel=canonical]", "href")) !== "https://helpfloripa.com.br/" + x || !mapa.includes(`.com.br/${x}<`)) ruim.push(x);
}
ok(!ruim.length, "as 11 abrem com e sem .html, com a mesma página, e o Google recebe o endereço limpo " + ruim);
await p.goto(BASE + "termos.html?a=1#x", { waitUntil: "domcontentloaded" }); ok((await fim()) === "/termos?a=1#x", "o resto do endereço continua: " + await fim());
await p.goto(BASE + "ajuda", { waitUntil: "domcontentloaded" }); await p.evaluate(() => { location.href = "sobre.html"; }); await p.waitForURL("**/sobre", { waitUntil: "domcontentloaded" }); await p.goBack({ waitUntil: "domcontentloaded" }); await p.waitForURL("**/ajuda", { waitUntil: "domcontentloaded" }); ok(await visivel(), "voltar cai na página certa");
await p.goto(BASE + "login.html", { waitUntil: "domcontentloaded" }); ok((await fim()) === "/login.html", "login continua como estava"); const r = await p.goto(BASE + "nao-existe", { waitUntil: "domcontentloaded" }); ok(r.status() === 404, "endereço que não existe continua 404");
// Dentro da rede nada muda de nome (é por ele que a casca reconhece a página).
const q = await entrar(ctx, "ana", "feed.html"); q.on("pageerror", (e) => erros.push(e.message)); await q.goto(BASE + "rede.html"); await q.waitForTimeout(4000);
const quadro = () => q.frames().find((f) => /\/(contato|sobre)/.test(f.url()));
await q.frames().find((f) => /feed\.html|index\.html/.test(f.url())).evaluate(() => { const a = document.createElement("a"); a.href = "/contato"; document.body.append(a); a.click(); }); await q.waitForTimeout(3500);
ok(/rede\.html|feed\.html|index\.html/.test(q.url()) || !/contato/.test(q.url()), "link limpo tocado dentro da rede abre por cima, sem sair dela: " + new URL(q.url()).pathname); ok(!!quadro(), "e a página aparece no quadro: " + (quadro()?.url() || "nenhum"));
// Sem internet: a cópia guardada com um endereço serve ao outro (navegador novo, com o service worker ligado).
const B = await navegador({ mobile: true, sw: true }), z = await B.ctx.newPage(), ir = (x) => z.goto(BASE + x, { waitUntil: "domcontentloaded" });
await ir("sobre.html"); await z.evaluate(() => navigator.serviceWorker.register("sw.js").then(() => navigator.serviceWorker.ready)); await z.waitForTimeout(1500);
await ir("sobre.html"); await z.waitForTimeout(1500); await ir("termos"); await z.waitForTimeout(1500);
ok(await z.evaluate(async () => (await (await caches.open((await caches.keys()).find((k) => /pag/i.test(k)))).keys()).every((k) => /\.html$/.test(new URL(k.url).pathname))), "uma cópia só por página, sempre com o nome do arquivo");
await B.ctx.setOffline(true); await ir("sobre").catch(() => {}); ok(/Sobre/.test(await z.title()), "sem internet, /sobre abre pela cópia de sobre.html: " + await z.title());
await ir("termos.html").catch(() => {}); ok(/Termos/.test(await z.title()), "e termos.html pela cópia de /termos: " + await z.title()); await B.browser.close();
ok(!erros.length, "sem erro na página " + erros.join(" | ").slice(0, 300)); await browser.close(); process.exit();
