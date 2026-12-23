// "Como chegar" dentro do site nas Vitrines, no Explorar e no Flash (como-chegar.js + percurso.js, 23/12/2026).
// Uso: node seed.mjs && node t-como-chegar.mjs [vitrine|achar|explorar|csp]   (podem rodar juntas)
import { navegador, entrar, garantirImagem, USUARIOS as U, BASE } from "./nav.mjs";
import { readFileSync } from "node:fs";
let ruins = 0; const ok = (c, m) => { if (!c) ruins++; console.log(c ? "  ✔" : "  ✘", m); };
const azulejo = readFileSync(garantirImagem("saida/azulejo.png", 256, 256));
const parte = process.argv[2] || "tudo", quer = (p) => parte === "tudo" || parte === p;
const espera = (p, f, t = 12000) => p.waitForFunction(f, null, { timeout: t }).then(() => true, () => false);
const rota = (url) => { const [a, b] = url.match(/driving\/([^?]+)/)[1].split(";").map((x) => x.split(",").map(Number)); return { routes: [{ distance: 4300, duration: 720, geometry: { coordinates: [a, b] }, legs: [{ steps: [{ name: "Rua A", distance: 4300, maneuver: { type: "depart", location: a } }, { name: "", distance: 0, maneuver: { type: "arrive", location: b } }] }] }] }; };
const pinheiros = [{ lat: "-23.5660", lon: "-46.6890", name: "Rua dos Pinheiros", address: { road: "Rua dos Pinheiros", city: "São Paulo" } }];
async function abrir(pagina, { nomin = pinheiros, mobile = true, quem = "ana" } = {}) {
  const { browser, ctx } = await navegador({ mobile }), est = { rotas: [], buscas: [], nomin };
  await ctx.route(/tile\.openstreetmap\.org/, (r) => r.fulfill({ body: azulejo, contentType: "image/png" }));
  await ctx.route(/project-osrm\.org|routing\.openstreetmap\.de/, (r) => { est.rotas.push(r.request().url()); return r.fulfill({ json: rota(r.request().url()) }); });
  await ctx.route(/nominatim/, (r) => { est.buscas.push(decodeURIComponent(r.request().url())); return r.fulfill({ json: est.nomin }); });
  await ctx.grantPermissions(["geolocation"]); await ctx.setGeolocation({ latitude: -23.55, longitude: -46.65 });
  const p = await entrar(ctx, quem, pagina), erros = [], csp = [], abas = [];
  p.on("pageerror", (e) => erros.push(e.message)); p.on("console", (m) => { if (/Content Security Policy/.test(m.text())) csp.push(m.text().slice(0, 160)); }); ctx.on("page", (x) => abas.push(x));
  return { browser, ctx, p, est, erros, csp, abas };
}
const link = (p) => p.locator(".vd-link", { hasText: "Como chegar" });
const aberta = (p) => espera(p, () => document.querySelector(".pcr-resumo b")?.textContent === "12 min");
const porCima = (p) => p.evaluate(() => { const t = document.querySelector(".pcr-tela").getBoundingClientRect(); return !!document.elementFromPoint(t.width / 2, t.height - 60)?.closest(".pcr-tela") && !!document.elementFromPoint(24, 24)?.closest(".pcr-tela"); });

if (quer("vitrine")) for (const mobile of [true, false]) {
  const { browser, p, est, erros, csp, abas } = await abrir(`servicos.html?negocio=${U.edu}_servicos`, { mobile });
  await link(p).waitFor({ timeout: 20000 }); await link(p).click();
  ok(await aberta(p), `vitrine (${mobile ? "celular" : "computador"}): o caminho abre aqui, com o tempo`);
  ok(/Edu Pinturas/.test(await p.locator(".pcr-topo").textContent()) && /Rua dos Pinheiros, 900/.test(await p.locator(".pcr-topo").textContent()), "mostra o nome e a rua do negócio");
  ok(/Rua dos Pinheiros, 900, Pinheiros, São Paulo/.test(est.buscas[0]) && /-46\.689,-23\.566/.test(est.rotas[0]), "vai até o endereço dele");
  ok(!abas.length && await porCima(p), "não abre outra aba e fica por cima do perfil");
  await p.waitForTimeout(600); await p.screenshot({ path: `saida/como-chegar-vitrine-${mobile ? "cel" : "pc"}.png` });
  await p.goBack(); await p.waitForTimeout(800);
  ok(await p.locator(".pcr-tela").count() === 0 && await link(p).isVisible(), "voltar fecha só o mapa: o perfil continua aberto");
  await link(p).click(); ok(await aberta(p) && est.buscas.length === 1, "abrir de novo não procura o endereço outra vez");
  ok(!erros.length && !csp.length, "sem erro nem bloqueio da página " + [...erros, ...csp].join(" | ")); await browser.close();
}
if (quer("achar")) {
  // A mesma rua em outra cidade não vale; sem nada: avisa e oferece o Google Maps (só se a pessoa quiser).
  const { browser, p, est, erros, abas } = await abrir(`servicos.html?negocio=${U.edu}_servicos`, { nomin: [{ lat: "-30.03", lon: "-51.20", name: "Rua dos Pinheiros", address: { road: "Rua dos Pinheiros", city: "Porto Alegre" } }] });
  await link(p).waitFor({ timeout: 20000 }); await link(p).click();
  const cx = p.locator(".hf-confirma-fundo"); await cx.waitFor({ timeout: 12000 });
  ok(/Não achamos este endereço/.test(await cx.textContent()) && await p.locator(".pcr-tela").count() === 0, "rua igual em outra cidade: não leva para o lugar errado");
  await cx.locator("button", { hasText: "Agora não" }).click(); await p.waitForTimeout(500);
  ok(!abas.length, "“Agora não” não abre nada");
  est.nomin = pinheiros; await link(p).click(); ok(await aberta(p), "tentar de novo funciona");
  ok(/google\.com\/maps/.test(await link(p).getAttribute("href")), "o link do Google Maps continua para abrir em outra aba");
  ok(!erros.length, "sem erro " + erros.join(" | ")); await browser.close();
}
if (quer("explorar")) {
  const { browser, p, est, erros, csp, abas } = await abrir("feed.html?local=-23.5614,-46.6559&n=" + encodeURIComponent("MASP, São Paulo"));
  const b = p.locator(".topico .tp-bt", { hasText: "Como chegar" }); await b.waitFor({ timeout: 25000 }); await b.click();
  ok(await aberta(p), "Explorar: o caminho até o lugar abre aqui");
  ok(/MASP/.test(await p.locator(".pcr-topo b").textContent()) && !est.buscas.some((u) => /search/.test(u)), "usa o ponto do lugar, sem procurar endereço");
  ok(!abas.length && await porCima(p), "por cima da página do lugar"); await p.waitForTimeout(500); await p.screenshot({ path: "saida/como-chegar-explorar.png" });
  await p.goBack(); await p.waitForTimeout(800);
  ok(await p.locator(".pcr-tela").count() === 0 && await b.isVisible(), "voltar continua na página do lugar");
  ok(!erros.length && !csp.length, "sem erro nem bloqueio " + [...erros, ...csp].join(" | ")); await browser.close();
}
if (quer("csp")) {
  // Toda página que mostra o botão libera o mapa e os serviços de rota.
  for (const f of ["servicos", "delivery", "shopping", "imoveis", "saude", "automotivo", "feed", "usuarios", "mensagens", "alertas"]) {
    const s = readFileSync(new URL(`../${f}.html`, import.meta.url), "utf8"), c = s.match(/connect-src[^;]*/)[0], i = s.match(/img-src[^;]*/)[0];
    ok(["nominatim.openstreetmap.org", "router.project-osrm.org", "routing.openstreetmap.de"].every((x) => c.includes(x)) && i.includes("tile.openstreetmap.org"), `${f}.html libera o mapa e as rotas`);
  }
}
console.log(ruins ? `\n${ruins} falha(s)` : "\nTudo certo"); process.exit(ruins ? 1 : 0);
