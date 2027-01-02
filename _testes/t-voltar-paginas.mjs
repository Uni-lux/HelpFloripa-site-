// A seta de voltar das páginas abertas pelo menu lateral (pedido do dono, 02/01/2027): um toque tem que voltar sempre, também depois de
// o navegador recarregar a aba, e em página aberta direto por um link (passando ou não pelo login). Precisa do seed.
import { navegador, entrar, BASE } from "./nav.mjs";
const w = (ms) => new Promise((r) => setTimeout(r, ms)), ate = async (f, ms = 9000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await f()) return true; } catch {} await w(40); } return false; };
let ruins = 0; const ok = (c, t, x = "") => { if (!c) ruins++; console.log(c ? "✔" : "✘", t, c ? "" : x); };
const SETA = "#leituraFechar, .topo [data-voltar]";
const { browser, ctx } = await navegador({ mobile: true, rede: true });
const p = await entrar(ctx, "ana", "rede.html?aba=inicio");
const ini = () => p.frames().find((f) => f.parentFrame() && /index\.html/.test(f.url()));
const pronta = async () => { await ate(() => ini().evaluate(() => document.readyState === "complete" && !!document.getElementById("barraRede") && !!window.__hfVoltarLigado), 25000); await w(900); };
const aberta = () => p.evaluate(() => document.body.classList.contains("com-pagina"));
const quadro = async () => (await p.$("iframe.pagina-cima.por-cima"))?.contentFrame();
const estado = () => p.evaluate(() => JSON.stringify(history.state) + " len " + history.length);
async function abrir(h) {
  if (!(await ini().evaluate(() => document.body.classList.contains("gaveta-aberta")))) { await ini().tap("#btnMenu"); await w(500); }
  await ini().locator(`.gaveta a[href="${h}"]`).first().tap(); return await ate(aberta) && ate(async () => (await quadro()).locator(SETA).first().isVisible());
}
async function umToque(h, quando) { ok(await abrir(h), `${quando}: ${h} abriu`); await w(400); await (await quadro()).locator(SETA).first().tap(); ok(await ate(async () => !(await aberta()), 2000), `${quando}: um toque na seta fecha ${h}`, await estado()); }

await pronta();
await umToque("sobre.html", "normal");
await umToque("configuracoes.html", "normal");
// O navegador recarregou a aba (memória cheia, puxar para atualizar) com uma página aberta por cima.
await abrir("reclamacoes.html"); await w(300); await p.reload(); await pronta();
for (const h of ["sobre.html", "alertas.html", "reclamacoes.html", "configuracoes.html"]) { await umToque(h, "depois de recarregar"); while (await aberta()) { await p.evaluate(() => history.go(-1)); await w(400); if (await aberta()) await p.evaluate(() => history.go(-1)); await w(400); } }
await p.close();

// Aberta direto (link, favorito), já dentro da conta: sem página anterior, vai para o Início.
const d = await ctx.newPage(); await d.goto(`${BASE}sobre.html`); await ate(() => d.locator("#leituraFechar").isVisible()); await w(900);
await d.locator("#leituraFechar").tap(); ok(await ate(() => /index\.html|rede\.html/.test(d.url()), 4000), "link direto: um toque vai para o Início", d.url()); await d.close();
await browser.close();

// Aberta direto sem estar na conta: o login manda de volta para ela, e a seta não pode cair no login (que devolveria para a mesma página).
const n = await navegador({ mobile: true }); const q = await n.ctx.newPage(); await q.goto(`${BASE}reclamacoes.html`); ok(await ate(() => /login\.html/.test(q.url())), "sem conta: vai para o login", q.url());
await q.fill("#email", "ana@teste.com"); await q.fill("#senha", "teste123"); await q.keyboard.press("Enter");
ok(await ate(() => /reclamacoes\.html/.test(q.url()), 12000), "entrou: volta para a página pedida", q.url()); await ate(() => q.locator("#leituraFechar").isVisible()); await w(1200);
await q.locator("#leituraFechar").tap(); await w(2500); ok(/index\.html|rede\.html/.test(q.url()), "vindo do login: um toque vai para o Início", q.url());
await n.browser.close();
console.log(ruins ? `${ruins} ✘` : "TUDO OK"); process.exit(ruins ? 1 : 0);
