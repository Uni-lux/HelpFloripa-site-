// Proteções da página de login contra ataques de verdade (padrão de qualidade, CLAUDE.md 18/12/2026):
// embutir em outro site (iframe normal/sandbox), continuar aparecendo dentro da rede do próprio site, desviar para site
// falso depois de entrar (?redirect= / ?continuar=), injeção pelo ?email=, descobrir quem tem conta pela mensagem,
// clique duplo no Entrar e a senha nunca indo para o endereço. Uso: emulador + servidor-csp + seed; node t-login-protecao.mjs
import { navegador } from "./nav.mjs";
let falhas = 0; const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) falhas++; };
const BASE = "http://127.0.0.1:5057/", PAG = BASE + "login.html";
const alertas = [];
const novo = async (opc = {}) => { const n = await navegador({ mobile: true, ...opc }); n.ctx.on("page", (pg) => pg.on("dialog", (d) => { alertas.push(d.message()); d.dismiss(); })); return n; };

console.log("Embutir em outro site (clickjacking)");
{
  const { browser, ctx } = await novo();
  let golpeHtml = "";
  await ctx.route("https://golpe.test/**", (r) => r.fulfill({ contentType: "text/html", body: golpeHtml }));
  for (const [nome, attrs] of [["iframe normal", ""], ["sandbox com scripts, sem sair do quadro", 'sandbox="allow-scripts allow-forms allow-same-origin"'], ["sandbox SEM scripts", 'sandbox="allow-forms"']]) {
    golpeHtml = `<!doctype html><title>Ganhe um prêmio</title><iframe ${attrs} src="${PAG}" width="400" height="700"></iframe>`;
    const pg = await ctx.newPage();
    await pg.goto("https://golpe.test/").catch(() => {});
    await pg.waitForTimeout(3500);
    const f = pg.frames().find((x) => x.url().includes("login.html"));
    const vis = f ? await f.evaluate(() => getComputedStyle(document.documentElement).display !== "none").catch(() => null) : null;
    const saiu = pg.url().startsWith(PAG), branco = !!f && vis === false;
    ok(saiu || branco, `${nome}: ${saiu ? "sai do quadro e abre sozinha" : branco ? "carregou no quadro e ficou em branco" : !f ? "o quadro não carregou (teste inválido)" : "VISÍVEL dentro do site de golpe"}`);
    await pg.close();
  }
  // sozinha na janela: aparece
  const pg = await ctx.newPage(); await pg.goto(PAG); await pg.waitForTimeout(1500);
  ok(await pg.evaluate(() => getComputedStyle(document.documentElement).display !== "none") && await pg.isVisible("#formLogin"), "aberta normalmente: aparece e o formulário está lá");
  await browser.close();
}
{
  // dentro da rede do próprio site (rede.html): a sessão cai e a aba vai para o login ali mesmo — tem que aparecer
  const { browser, ctx } = await novo({ rede: true });
  const pg = await ctx.newPage(); await pg.goto(BASE + "rede.html"); await pg.waitForTimeout(4000);
  const f = pg.frames().find((x) => x.url().includes("login.html"));
  const vis = f ? await f.evaluate(() => getComputedStyle(document.documentElement).display !== "none").catch(() => null) : null;
  const topoLogin = pg.url().includes("login.html");
  ok(topoLogin || vis === true, `sem conta na rede do site: o login aparece (${topoLogin ? "na página inteira" : f ? "dentro da aba" : "não achado"})`);
  await browser.close();
}

console.log("Depois de entrar, só páginas do site (?redirect= / ?continuar=)");
{
  const golpes = ["https://golpe.test/x.html", "//golpe.test/index.html", "https://helpfloripa.com.br.golpe.test/index.html",
    "javascript:alert(1)", "data:text/html,<script>alert(1)</script>", "/\\golpe.test/index.html", "index.html/../../golpe.html",
    "index.html?x=1#@golpe.test", "%2F%2Fgolpe.test", "feed.html?a=\"><script>alert(1)</script>"];
  let seguro = 0;
  for (const [k, g] of golpes.entries()) {
    const { browser, ctx } = await novo();
    const pg = await ctx.newPage();
    await pg.goto(`${PAG}?${k % 2 ? "continuar" : "redirect"}=${encodeURIComponent(g)}`); await pg.waitForTimeout(1200);
    await pg.fill("#email", "ana@teste.com"); await pg.fill("#senha", "teste123"); await pg.click("#entrar");
    await pg.waitForURL((u) => !u.toString().includes("login.html"), { timeout: 12000 }).catch(() => {});
    await pg.waitForTimeout(500);
    const u = pg.url();
    if (u.startsWith(BASE) && !/golpe|javascript|data:/i.test(decodeURIComponent(u))) seguro++; else console.log("    ->", g, "=>", u);
    await browser.close();
  }
  ok(seguro === golpes.length && !alertas.length, `${seguro} de ${golpes.length} tentativas de desvio ficaram no Help Floripa (domínio parecido, //, \\, javascript:, data:, ../, #@, código)`);
}
{
  const { browser, ctx } = await novo();
  const pg = await ctx.newPage();
  await pg.goto(`${PAG}?redirect=${encodeURIComponent("feed.html?flash=abc")}`); await pg.waitForTimeout(1000);
  await pg.fill("#email", "ana@teste.com"); await pg.fill("#senha", "teste123"); await pg.click("#entrar");
  await pg.waitForURL((u) => !u.toString().includes("login.html"), { timeout: 12000 }).catch(() => {});
  ok(pg.url().startsWith(BASE + "feed.html?flash=abc"), "página do site pedida (feed.html?flash=abc): volta para ela depois de entrar");
  // já conectado: o botão "Continuar" também só leva para o site
  await pg.goto(`${PAG}?redirect=${encodeURIComponent("https://golpe.test/x.html")}`); await pg.waitForTimeout(2000);
  const href = await pg.getAttribute("#continuar", "href").catch(() => null);
  ok(href === "index.html", `já conectado: "Continuar" com redirect de golpe leva ao Início (${href})`);
  await browser.close();
}

console.log("Injeção e outras");
{
  const { browser, ctx } = await novo();
  const pg = await ctx.newPage();
  const sujo = `"><img src=x onerror=alert('email')>@a.com`;
  await pg.goto(`${PAG}?email=${encodeURIComponent(sujo)}&redirect=${encodeURIComponent("<svg onload=alert(1)>")}`); await pg.waitForTimeout(2000);
  const html = await pg.content();
  ok(!alertas.length && !/<img src="?x|<svg onload/i.test(html), "código no ?email= e no ?redirect= não roda nem vira HTML");
  ok((await pg.inputValue("#email")) === "", "e-mail com caracteres estranhos não é preenchido");
  await pg.goto(`${PAG}?email=${encodeURIComponent("ana@teste.com")}`); await pg.waitForTimeout(1200);
  ok((await pg.inputValue("#email")) === "ana@teste.com", "e-mail normal no endereço continua sendo preenchido");
  // descobrir quem tem conta pela mensagem
  await pg.fill("#email", "ana@teste.com"); await pg.fill("#senha", "errada123"); await pg.click("#entrar");
  await pg.waitForFunction(() => document.querySelector("#avisoLogin")?.textContent.trim(), null, { timeout: 10000 }).catch(() => {});
  const m1 = (await pg.textContent("#avisoLogin")).trim();
  await pg.fill("#email", "ninguem.aqui@teste.com"); await pg.fill("#senha", "errada123"); await pg.click("#entrar");
  await pg.waitForFunction((a) => document.querySelector("#avisoLogin")?.textContent.trim() && !document.querySelector("#entrar").disabled, m1, { timeout: 10000 }).catch(() => {});
  await pg.waitForTimeout(800);
  const m2 = (await pg.textContent("#avisoLogin")).trim();
  ok(m1 === m2 && /incorretos/.test(m1), `senha errada × e-mail sem conta: a mesma mensagem ("${m1}")`);
  const nomes = await pg.$$eval("#formLogin input", (is) => is.map((i) => i.name));
  ok(nomes.every((n) => !n), "campos sem 'name': mesmo sem JavaScript a senha nunca vai para o endereço");
  await browser.close();
}
{
  // clique duplo no Entrar: um login só e uma troca de página
  const { browser, ctx } = await novo();
  const pg = await ctx.newPage(); let pedidos = 0;
  pg.on("request", (r) => { if (/signInWithPassword/.test(r.url())) pedidos++; });
  await pg.goto(PAG); await pg.waitForTimeout(1200);
  await pg.fill("#email", "ana@teste.com"); await pg.fill("#senha", "teste123");
  await pg.evaluate(() => { const b = document.getElementById("entrar"); b.click(); b.click(); b.click(); });
  await pg.waitForURL((u) => !u.toString().includes("login.html"), { timeout: 12000 }).catch(() => {});
  ok(pedidos === 1, `3 cliques seguidos no Entrar: ${pedidos} pedido(s) de login`);
  await browser.close();
}

console.log(falhas ? `${falhas} falha(s)` : "0 falhas"); process.exit(falhas ? 1 : 0);
