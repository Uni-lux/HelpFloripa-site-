// Nenhuma página pode sair do lugar logo depois de abrir (vídeos do dono, 01/01/2027: entrava 6 px mais larga e encolhia; o índice dos Termos abria e
// fechava). Abre cada página por cima da aba, como no app, e anota desde o 1º desenho: a largura útil e o que pulou (layout-shift do navegador).
// Uso: node seed.mjs && node t-sem-pulo.mjs [pagina.html ...] [lento]
import { navegador, entrar } from "./nav.mjs";
const arg = process.argv.slice(2), so = arg.filter((x) => x.includes(".html")), ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const INFO = ["ajuda", "seguranca", "sobre", "termos", "privacidade", "contato", "diretrizes", "como-ordenamos", "clientes", "profissionais", "socios-parcerias"].map((x) => x + ".html");
const OUTRAS = ["reclamacoes", "suporte", "notas", "configuracoes", "social", "notificacoes", "negocios", "presentes", "alertas", "servicos", "delivery", "shopping", "imoveis", "saude", "automotivo", "entregas", "entregador"].map((x) => x + ".html");
const PAGS = so.length ? so : [...INFO, ...OUTRAS];
const { browser, ctx } = await navegador({ mobile: true, rede: true });
// Anotador em todo quadro: a largura útil (o que sobra para o conteúdo) em cada desenho e os pulos com quem pulou.
await ctx.addInitScript(() => {
  if (top === window) return;
  const a = window.__pulo = { pulos: [] };
  const nome = (n) => (n?.id ? "#" + n.id : n?.nodeName?.toLowerCase() + (typeof n?.className === "string" && n.className ? "." + n.className.trim().split(/\s+/).join(".") : ""));
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput && e.value > .002) a.pulos.push([Math.round(e.startTime), +e.value.toFixed(4), e.sources.slice(0, 3).map((s) => `${nome(s.node)} ${Math.round(s.previousRect.x)},${Math.round(s.previousRect.y)} ${Math.round(s.previousRect.width)}x${Math.round(s.previousRect.height)} → ${Math.round(s.currentRect.x)},${Math.round(s.currentRect.y)} ${Math.round(s.currentRect.width)}x${Math.round(s.currentRect.height)}`)]); }).observe({ type: "layout-shift", buffered: true }); } catch {}
});
const p = await entrar(ctx, "ana", "feed.html"), erros = []; p.on("pageerror", (e) => erros.push(e.message));
await p.waitForFunction(() => window.__hfShell && document.querySelector("iframe[data-id=perfil]")?.dataset.carregou, null, { timeout: 60000 }); await p.waitForTimeout(1200);
await p.evaluate(() => { for (const k of ["mural", "perfil"]) document.querySelector(`iframe[data-id=${k}]`)?.contentWindow.location.replace("about:blank"); }); // o Firebase de teste aceita poucas conexões
if (arg.includes("lento")) { const c = await ctx.newCDPSession(p); await c.send("Emulation.setCPUThrottlingRate", { rate: 4 }); }
const W = await p.evaluate(() => innerWidth);
// Da casca, a cada desenho: a largura que sobra para o conteúdo no quadro que está por cima, desde que ele aparece.
await p.evaluate(() => { window.__larg = []; const olha = () => { try { const f = document.querySelector("iframe.pagina-cima.por-cima");
  if (f) { const w = f.contentWindow, d = w.document.documentElement, l = Math.round(d.clientWidth - parseFloat(w.getComputedStyle(d).paddingRight || 0)); if (!__larg.length) window.__desde = w.performance.now(); if (__larg.at(-1) !== l) __larg.push(l); } } catch {} requestAnimationFrame(olha); }; olha(); });
for (const u of PAGS) {
  await p.evaluate(() => { window.__larg = []; window.__desde = 0; });
  await p.evaluate((u) => document.querySelector("iframe[data-id=feed]").contentWindow.__hfIrPagina(u), u);
  await p.waitForSelector("iframe.pagina-cima.por-cima", { timeout: 20000, state: "attached" }).catch(() => {});
  await p.waitForTimeout(INFO.includes(u) ? 1500 : 3000);
  const r = await p.evaluate(() => { const f = document.querySelector("iframe.pagina-cima"); const a = f?.contentWindow?.__pulo; return a ? { pulos: a.pulos, larg: window.__larg, desde: window.__desde } : null; });
  if (r) r.pulos = r.pulos.filter((x) => r.desde && x[0] > r.desde); // só o que a pessoa vê
  const soma = r ? r.pulos.reduce((n, x) => n + x[1], 0) : 9;
  ok(r && r.larg.length === 1 && r.larg[0] === W, `${u}: largura certa desde o 1º desenho ${JSON.stringify(r?.larg)}`);
  ok(soma < .02, `${u}: nada pula (${soma.toFixed(3)})${soma < .02 ? "" : " " + JSON.stringify(r?.pulos.slice(0, 4))}`);
  await p.evaluate(() => history.back()); await p.waitForFunction(() => !document.querySelector("iframe.pagina-cima"), null, { timeout: 8000 }).catch(() => {});
}
ok(!erros.length, "sem erro na página " + [...new Set(erros)].join(" | ").slice(0, 300));
await browser.close(); process.exit();
