// Proteções da página do link dos e-mails (conta-acao.html) contra ataques de verdade:
// embutir em outro site (clickjacking: iframe normal, sandbox com scripts e sandbox sem scripts), injeção de código pelo
// endereço (mode, continueUrl, oobCode, lang), "continuar" para fora do site, o código saindo do endereço e sem passar o
// endereço adiante. Uso: emulador + servidor-csp + seed; node t-conta-acao-protecao.mjs
import { navegador } from "./nav.mjs";
let falhas = 0; const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) falhas++; };
const BASE = "http://127.0.0.1:5057/", AUTH = "http://127.0.0.1:9099";
const PAG = BASE + "conta-acao.html";
const { browser, ctx } = await navegador({ mobile: true });
// Site de golpe de mentira que tenta embutir a página
const GOLPE = "https://golpe.test/";
let golpeHtml = "";
await ctx.route(GOLPE + "**", (r) => r.fulfill({ contentType: "text/html", body: golpeHtml }));
const alertas = []; ctx.on("page", (pg) => pg.on("dialog", (d) => { alertas.push(d.message()); d.dismiss(); }));

const visivelNoQuadro = async (pg) => {
  const f = pg.frames().find((x) => x.url().includes("conta-acao.html"));
  if (!f) return { existe: false };
  const vis = await f.evaluate(() => getComputedStyle(document.documentElement).display !== "none" && document.body.innerText.trim().length > 0).catch(() => null);
  return { existe: true, vis };
};

console.log("Embutir em outro site (clickjacking)");
for (const [nome, attrs] of [["iframe normal", ""], ["sandbox com scripts, sem sair do quadro", 'sandbox="allow-scripts allow-forms allow-same-origin"'], ["sandbox SEM scripts", 'sandbox="allow-forms"']]) {
  golpeHtml = `<!doctype html><title>Ganhe um prêmio</title><p>Clique no botão!</p><iframe ${attrs} src="${PAG}?mode=resetPassword&oobCode=abc" width="400" height="700"></iframe>`;
  const pg = await ctx.newPage(); pg.on("dialog", (d) => { alertas.push(d.message()); d.dismiss(); });
  await pg.goto(GOLPE).catch(() => {});
  await pg.waitForTimeout(3500);
  const topo = pg.url();
  const q = await visivelNoQuadro(pg);
  // Só conta como protegido o que foi conferido: a página saiu do quadro OU carregou no quadro e ficou em branco.
  const saiu = topo.startsWith(PAG), branco = q.existe && q.vis === false;
  ok(saiu || branco, `${nome}: ${saiu ? "a página sai do quadro e abre sozinha" : branco ? "carregou no quadro e ficou em branco" : !q.existe ? "o quadro não carregou (teste inválido)" : "VISÍVEL dentro do site de golpe"}`);
  await pg.close();
}

console.log("Injeção de código pelo endereço");
{
  const pg = await ctx.newPage(); pg.on("dialog", (d) => { alertas.push(d.message()); d.dismiss(); });
  const ataques = {
    mode: `<img src=x onerror=alert('mode')>`,
    oobCode: `"><script>alert('cod')</script>`,
    lang: `"><svg onload=alert('lang')>`,
    continueUrl: `javascript:alert('cont')`,
  };
  const q = new URLSearchParams(ataques).toString();
  await pg.goto(`${PAG}?${q}`); await pg.waitForTimeout(3000);
  const html = await pg.content();
  ok(!alertas.length, "nenhum código rodou (mode, oobCode, lang e continueUrl com <script>/onerror/javascript:)" + (alertas.length ? " → " + alertas.join(", ") : ""));
  ok(!/<img src="?x|<svg onload|<script>alert/i.test(html), "o que veio no endereço não virou HTML na página");
  const links = await pg.$$eval("a[href]", (as) => as.map((a) => a.getAttribute("href")));
  ok(links.every((h) => !/^\s*(javascript|data|vbscript):/i.test(h) && !/^\/\/|^https?:\/\/(?!helpfloripa\.com\.br)/i.test(h)), "nenhum botão leva para javascript: ou outro site (" + links.length + " links)");
  ok(await pg.evaluate(() => !location.search), "o código sai do endereço na hora (nem fica no histórico)");
  await pg.close();
}
{
  // continueUrl de golpe nos formatos que costumam enganar filtros
  const golpes = ["https://golpe.test/login.html", "//golpe.test/login.html", "https://helpfloripa.com.br.golpe.test/x.html",
    "https://helpfloripa.com.br@golpe.test/x.html", "/\\golpe.test/x.html", "http://127.0.0.1:5057/../../golpe.html", "data:text/html,<script>alert(1)</script>"];
  let seguro = 0;
  for (const c of golpes) {
    const pg = await ctx.newPage(); pg.on("dialog", (d) => { alertas.push(d.message()); d.dismiss(); });
    // verifyEmail com código inválido: mostra o resultado com os botões (o "continuar" entra neles)
    await pg.goto(`${PAG}?mode=verifyEmail&oobCode=invalido&continueUrl=${encodeURIComponent(c)}`); await pg.waitForTimeout(2500);
    const links = await pg.$$eval("#resBotoes a", (as) => as.map((a) => a.href));
    if (links.every((h) => h.startsWith(BASE))) seguro++; else console.log("    ->", c, links);
    await pg.close();
  }
  ok(seguro === golpes.length, `"continuar" de golpe (domínio parecido, @, //, \\, data:): ${seguro} de ${golpes.length} ficam no site`);
}

console.log("Endereço não vaza");
{
  const pg = await ctx.newPage();
  await pg.goto(`${PAG}?mode=resetPassword&oobCode=segredo123`); await pg.waitForTimeout(1500);
  const meta = await pg.$eval('meta[name="referrer"]', (m) => m.content).catch(() => "");
  const robos = await pg.$eval('meta[name="robots"]', (m) => m.content).catch(() => "");
  const csp = await pg.$eval('meta[http-equiv="Content-Security-Policy"]', (m) => m.content).catch(() => "");
  ok(meta === "no-referrer", "não passa o endereço (com o código) para outros sites ao sair");
  ok(/noindex/.test(robos), "fora da busca do Google");
  ok(/object-src 'none'/.test(csp) && /base-uri 'self'/.test(csp) && /default-src 'self'/.test(csp), "CSP: sem plugins, sem trocar a base dos links, só origens conhecidas");
  const inputs = await pg.$$eval("#formNova input", (is) => is.map((i) => i.name));
  ok(inputs.every((n) => !n), "campos da senha sem 'name': mesmo sem JavaScript a senha nunca vai para o endereço");
  await pg.close();
}

await browser.close();
console.log(falhas ? `${falhas} falha(s)` : "0 falhas"); process.exit(falhas ? 1 : 0);
