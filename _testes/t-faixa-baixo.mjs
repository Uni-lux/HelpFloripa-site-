// A faixa da barra de baixo ao abrir páginas pelo menu lateral (prints do dono, 01/01/2027: ficava o rodapé do menu e depois um vazio preto). App de mentira:
// (1) a tela do app só guarda o lugar da barra nas páginas que têm barra; (2) enquanto a página carrega, a faixa mostra a barra, nunca o menu.
// Uso: node seed.mjs && node t-faixa-baixo.mjs [foto]
import { readFileSync } from "node:fs";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const linha = readFileSync(new URL("./t-reclamacoes-app.mjs", import.meta.url), "utf8"), app = eval("(" + /const app=(\(\{uid\}\)=>\{[\s\S]*?\n receber:[^\n]*);\n/.exec(linha)[1] + ")");
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; }, w = (ms) => new Promise((r) => setTimeout(r, ms)), foto = process.argv.includes("foto");
const ate = async (f, ms = 9000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await f()) return true; } catch {} await w(50); } return false; };
const { browser, ctx } = await navegador({ mobile: true, rede: true }), erros = []; await ctx.addInitScript(app, { uid: U.ana });
const p = await entrar(ctx, "ana", "rede.html?aba=inicio"); p.on("pageerror", (e) => erros.push(e.message));
const ini = () => p.frames().find((f) => f.parentFrame() && /index\.html/.test(f.url())), n = () => p.evaluate(() => (window.__n.visivel ? window.__n.mostrar.at(-1) : {}));
ok(await ate(async () => (await n()).tela === "inicio", 40000), "app pronto"); await w(800);
// Quem está na faixa de baixo agora? (casca = a barra da própria casca; senão o quadro e, nele, o menu ou a barra)
const naFaixa = () => p.evaluate(() => { const y = innerHeight - 20, e = document.elementFromPoint(150, y); if (e?.closest("#barraCasca, .barra-fixa")) return "barra"; if (e?.tagName !== "IFRAME") return e?.className || e?.tagName; const d = e.contentDocument, x = d.elementFromPoint(150, y); return x?.closest(".gaveta, .gaveta-fundo") ? "menu" : x?.closest("#barraRede") ? "barra" : "pagina"; });
const abrirMenu = async () => { await ini().evaluate(() => { if (!document.body.classList.contains("gaveta-aberta")) document.getElementById("btnMenu").click(); }); await w(350); };
const ir = (h) => ini().evaluate((h) => document.querySelector(`.gaveta a[href="${h}"]`).click(), h), fecha = async () => { await p.evaluate(() => history.back()); await ate(() => p.evaluate(() => !document.body.classList.contains("com-pagina"))); await w(1700); };
let atraso = 0; await ctx.route(/\/[\w-]+\.html(\?.*)?$/, async (r) => { if (atraso) await w(atraso); return r.fallback(); });
// Todos os links do próprio menu: nenhum fica de fora.
await abrirMenu(); const links = await ini().evaluate(() => [...new Set([...document.querySelectorAll(".gaveta a[href]")].filter((a) => !a.hidden && !a.target).map((a) => a.getAttribute("href")))].filter((h) => /^[\w-]+\.html$/.test(h) && !/^(index|usuarios|feed|explorar|mensagens|comunidade|mural|rede|admin|login|conta)\.html$/.test(h)));
console.log("   ", links.join(" ")); const vistas = [];
for (const h of links) {
  await abrirMenu(); await ir(h); const k = h.replace(".html", ""), ab = await ate(() => p.evaluate(() => document.body.classList.contains("com-pagina"))); await w(500);
  if (!ab) { ok(false, h + " não abriu"); continue; }
  const r = await p.evaluate(() => { const f = document.querySelector("iframe.pagina-cima.por-cima"), b = f.contentDocument.getElementById("barraRede"); return { barra: !!b?.getBoundingClientRect().height, arq: f.contentWindow.location.pathname }; }), m = await n();
  ok(!m.tela || m.tela === "inicio" || (m.base > 0) === r.barra, `${k}: ${r.barra ? "com" : "sem"} barra, o app guarda ${Math.round((m.base || 0) * 100)}% (${m.tela || "página"})`); if (r.barra && m.tela) vistas.push(h);
  await fecha();
}
// 2ª vez: o app tem a cópia e mostra antes de a página chegar. Com a página demorando 1,8 s, a faixa nunca pode mostrar o menu.
atraso = 1800;
for (const h of vistas.slice(0, 3)) {
  await abrirMenu(); ok(await naFaixa() === "menu", "antes: menu aberto na faixa"); await ir(h); await w(60); const v = new Set(), t0 = Date.now(); let f = false;
  while (Date.now() - t0 < 3200) { v.add(await naFaixa()); if (foto && !f && Date.now() - t0 > 700) { f = true; await p.screenshot({ path: `saida/faixa-${h}.png` }); } await w(30); }
  ok(v.size === 1 && v.has("barra"), `${h}: na espera e depois só a barra (${[...v].join(", ")})`); await fecha(); ok(await naFaixa() === "menu" && !(await p.evaluate(() => document.querySelector("#barraCasca.segura"))), "voltar cai no menu, sem sobra");
}
ok(!erros.length, "sem erro " + erros.slice(0, 2).join(" | ")); await browser.close(); process.exit();
