// As 11 páginas institucionais desenhadas pelo app (de mentira) dentro da rede: texto, índice, âncora, busca da Ajuda, formulário e voltar.
// Uso: node seed.mjs && node t-info-app.mjs [claro] [pagina ...]
import { readFileSync, writeFileSync } from "node:fs";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const linha = readFileSync(new URL("./t-reclamacoes-app.mjs", import.meta.url), "utf8"), app = eval("(" + /const app=(\(\{uid\}\)=>\{[\s\S]*?\n receber:[^\n]*);\n/.exec(linha)[1] + ")"); // o mesmo app de mentira
const claro = process.argv.includes("claro"), ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; }, w = (ms) => new Promise((r) => setTimeout(r, ms));
const ate = async (f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await f()) return true; } catch {} await w(60); } return false; };
const { browser, ctx } = await navegador({ mobile: true, rede: true }), erros = []; await ctx.addInitScript(app, { uid: U.ana }); await ctx.addInitScript((c) => localStorage.setItem("hf-chat-config", JSON.stringify({ tema: c ? "claro" : "escuro" })), claro);
const p = await entrar(ctx, "ana", "feed.html"); p.on("pageerror", (e) => erros.push(e.message));
await p.waitForFunction(() => window.__hfShell && document.querySelector("iframe[data-id=perfil]")?.dataset.carregou, null, { timeout: 60000 }); await w(1000);
await p.evaluate(() => document.querySelector("iframe[data-id=mural]")?.contentWindow.location.replace("about:blank"));
const nome = () => p.evaluate(() => (window.__n.visivel ? window.__n.mostrar.at(-1).tela : "")), fr = () => p.evaluate(() => 0).then(() => p.frames().find((f) => f.parentFrame() && /\/(ajuda|seguranca|sobre|termos|privacidade|contato|diretrizes|como-ordenamos|clientes|profissionais|socios-parcerias)\.html/.test(f.url())));
const partes = (k) => p.evaluate((k) => { const t = window.__n.t[k]; return t ? [...(t.topo ? [["topo", t.topo]] : []), ...(t.ordem || []).flatMap((l) => l[2]).map((x) => [x[2], t.b[x[2]]]).filter((x) => x[1])] : []; }, k);
const textos = async (k) => (await partes(k)).flatMap((x) => x[1].l.filter((y) => y[0] === "t").map((y) => y[5])).join(" ").replace(/\s+/g, " ");
const tocar = async (k, n) => { for (const [b, x] of await partes(k)) for (const c of x.l) if (c[0] === "b" && String(c[7]).startsWith(n)) { await p.evaluate((o) => window.__hfTelasApp(o), { acao: "toque", b, n: c[6], nome: c[7], y: 0 }); return true; } return false; };
const abrir = async (u) => p.frame({ url: /feed\.html/ }).evaluate((u) => window.__hfIrPagina(u), u), fechar = async () => { for (let i = 0; i < 4; i++) { await p.evaluate(() => history.back()); if (await ate(() => p.evaluate(() => !document.body.classList.contains("com-pagina")), 1500)) { await w(1600); return; } } }; // quem tocou no índice volta primeiro ao ponto de antes
const PAG = { ajuda: /Como criar|conta/i, seguranca: /golpe/i, sobre: /Uni-lux/i, termos: /Termos/, privacidade: /dados/i, contato: /chamado|suporte/i, diretrizes: /Diretrizes/, "como-ordenamos": /orden/i, clientes: /client/i, profissionais: /profission/i, "socios-parcerias": /parceri/i };
const so = process.argv.slice(2).filter((x) => PAG[x]); ok(await ate(async () => (await nome()) !== "", 20000), "app pronto");
for (const [arqv, re] of Object.entries(PAG)) { const k = arqv.replace(/-/g, ""); // no app o nome da tela é só de a a z
  if (so.length && !so.includes(arqv)) continue;
  await abrir(arqv + ".html"); const foi = await ate(async () => (await nome()) === k && re.test(await textos(k)), 9000), t = await textos(k);
  // Todo texto à vista na página tem de estar no desenho (nada some).
  const faltando = async () => (await fr()).evaluate((t) => { const n = (x) => x.replace(/\s+/g, "").toLowerCase(), T = n(t), r = []; const it = document.createTreeWalker(document.querySelector("main"), NodeFilter.SHOW_TEXT); for (let x; (x = it.nextNode());) { const e = x.parentElement, q = e.getBoundingClientRect(); if (!x.data.trim() || /script|style/i.test(e.nodeName) || !e.checkVisibility({ checkVisibilityCSS: true }) || q.width < 2 || q.height < 2) continue; if (!T.includes(n(x.data))) r.push(x.data.trim().slice(0, 50)); } return r; }, await textos(k));
  let falta = ["não abriu: " + await nome()]; if (foi) await ate(async () => !(falta = await faltando()).length, 4000); // o que está longe da vista chega em seguida
  ok(foi && !falta.length && !/HELP FLORIPA Tudo/.test(t), `${k}: na tela do app, com todo o texto ${falta.slice(0, 4).join(" | ")}`);
  writeFileSync(`saida/info-${k}${claro ? "-claro" : ""}.json`, JSON.stringify(await p.evaluate((k) => window.__n.t[k] || {}, k)));
  if (k === "termos") { const f = await fr(); ok(!/2\. /.test(t.slice(0, 200)) && await tocar(k, "Nesta página") && await ate(() => f.evaluate(() => document.querySelector(".doc-indice").classList.contains("aberto"))), "o índice abre pelo app");
    const alvo = await f.evaluate(() => document.querySelector(".doc-indice li:nth-child(5) a").textContent.trim()); await p.evaluate(() => { window.__ir = []; const R = Capacitor.Plugins.TelasNativas, a = R.receber; R.receber = async (o) => { if ("ir" in o.m) __ir.push(o.m.ir); return a(o); }; }); await w(300);
    ok(await tocar(k, alvo) && await ate(() => p.evaluate(() => (window.__ir.at(-1) || 0) > 300)), "tocar num item do índice leva o app até ele"); }
  if (k === "ajuda") { const f = await fr(); const d = await f.evaluate(() => document.querySelector(".faq details summary").textContent.trim().slice(0, 30));
    ok(await tocar(k, d) && await ate(() => f.evaluate(() => document.querySelector(".faq details").open)), "a pergunta abre pelo app");
    await f.evaluate(() => document.getElementById("buscaFaq").focus()); ok(await ate(async () => (await nome()) !== "ajuda"), "escrevendo na busca: a página fica à frente"); await f.fill("#buscaFaq", "golpe"); await f.evaluate(() => document.getElementById("buscaFaq").blur());
    ok(await ate(async () => (await nome()) === "ajuda" && !/Mais procuradas/i.test(await textos("ajuda"))), "e a tela volta com o resultado"); }
  if (k === "contato") { await fechar(); await abrir("sobre.html#unilux"); ok(await ate(async () => (await nome()) === "sobre" && await (await fr()).evaluate(() => scrollY > 300)), "sobre.html#unilux abre no ponto certo"); }
  await fechar();
}
ok(await ate(async () => (await nome()) !== "sociosparcerias"), "o voltar sai da página"); ok(!erros.length, "sem erro " + [...new Set(erros)].join(" | ").slice(0, 300));
await browser.close(); process.exit();
