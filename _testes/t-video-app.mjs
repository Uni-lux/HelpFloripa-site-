// O que o dono filmou no app em 27/12/2026: escrever nas Notas mostrava o Mensagens por trás; de uma vitrine para outra aparecia o Explorar e a tela preta;
// vitrines com até 5 s de cartões cinza; o Diário sumia ao puxar o Flash; "Comunidade" cortada. App de mentira.
// Uso: node seed.mjs && node dados-explorar.mjs && node t-video-app.mjs [notas|vitrine|copia|gesto|abas]
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; }, espera = (ms) => new Promise((r) => setTimeout(r, ms));
const esperar = async (fn, ms = 9000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await Promise.resolve().then(fn).catch(() => false)) return Date.now() - t0 || 1; await espera(40); } return 0; };
const app = ({ uid }) => {
  localStorage.setItem("hf-msgs-nativa", "1"); localStorage.setItem("hf-msgs-uid", uid); if (window.top !== window) { window.HFNativo = window.top.HFNativo; return; }
  const N = window.__n = { t: {}, mostrar: [], log: [], visivel: false }; window.HFNativo = { telaLado: () => {}, msgLado: () => {} };
  const quadros = () => [...document.querySelectorAll(".hf-quadro")].filter((q) => getComputedStyle(q).visibility === "visible"); window.__quadros = quadros;
  // O que a página mostra neste instante, atrás da tela do app: o que apareceria se ela saísse da frente agora.
  const conteudo = () => quadros().map((q) => { const d = q.contentDocument, m = d?.querySelector("main,.app"); return { id: q.dataset.id, op: m ? getComputedStyle(m).opacity : "" }; });
  const reg = (q) => N.log.push({ q, c: conteudo() });
  window.Capacitor = { isNativePlatform: () => true, Plugins: { MensagensNativas: { preparar: async () => { throw new Error("fora"); }, esconder: async () => {}, mostrar: async () => {}, estado: async () => {}, desligar: async () => {} },
    TelasNativas: { preparar: async ({ tela }) => ({ ok: true, copia: !!N.t[tela], v: 4 }), vidro: async ({ sim }) => { N.vidro = sim; if (sim) reg("vidro"); }, transparente: async () => { reg("transparente"); }, esconder: async () => { N.visivel = false; reg("esconder"); }, desligar: async () => { N.visivel = false; },
      mostrar: async (o) => { if (!N.t[o.tela]) throw new Error("sem tela"); N.mostrar.push(o); N.visivel = true; },
      receber: async ({ m }) => { m = JSON.parse(JSON.stringify(m)); if (!m.b && !m.ordem && !m.topo && !m.flut) return; const t = N.t[m.tela] ||= { b: {}, ordem: [], flut: [] }; Object.assign(t.b, m.b || {}); for (const k of ["ordem", "topo", "flut"]) if (k in m) t[k] = m[k]; } } } };
};
const partes = process.argv.slice(2), quer = (x) => !partes.length || partes.includes(x);
async function parte(nome, comApp, fn) {
  if (!quer(nome)) return; console.log("—", nome); const { browser, ctx } = await navegador({ mobile: true, rede: true }); if (comApp) await ctx.addInitScript(app, { uid: U.ana });
  try { const p = await entrar(ctx, "ana", nome === "gesto" || nome === "notas" ? "feed.html" : "feed.html?aba=explorar"), n = (f, a) => p.evaluate(f, a), q = (r) => p.frames().filter((f) => r.test(f.url())).at(-1); await p.setViewportSize({ width: 360, height: 780 }); await esperar(() => n(() => !!window.__hfShell), 20000); await fn(p, n, q, ctx); }
  catch (e) { ok(false, e.message.split("\n")[0]); } await browser.close();
}
const soltar = (n, r) => n((r) => { for (const x of document.querySelectorAll("iframe")) if (new RegExp(r).test(x.contentWindow.location.href)) x.contentWindow.location.replace("about:blank"); }, r);
await parte("notas", true, async (p, n, q) => {
  await n(() => window.__hfShell.ir("mensagens")); await esperar(() => q(/mensagens\.html/)?.evaluate(() => !!document.querySelector("#listaConversas *")), 25000); await espera(1500); await soltar(n, "mural|usuarios");
  await q(/mensagens\.html/).evaluate(() => window.__hfIrPagina("notas.html"));
  const tela = () => n(() => (window.__n.visivel ? (window.__n.vidro ? "vidro:" : "") + window.__n.mostrar.at(-1).tela : "")); ok(await esperar(async () => await tela() === "notas", 25000), "as Notas abrem na tela do app"); await espera(500);
  await n(() => { const f = window.__n.t.notas.flut; for (const x of f) for (const c of x.l) if (c[0] === "b" && /nota/i.test(c[7]) && !/Adicionar|Gravar/.test(c[7])) return window.__hfTelasApp({ acao: "toque", b: x.id, n: c[6], nome: c[7], y: 0 }); });
  await p.touchscreen.tap(180, 300); // o toque sem efeito que o app dá (libera o teclado)
  ok(await esperar(async () => await tela() === "vidro:notas", 5000), "tocar no campo: a tela das Notas continua atrás da barra de escrever");
  ok((await n(() => window.__quadros().map((x) => x.dataset.id))).join() === "pagina", "só a barra das Notas se desenha: o Mensagens não aparece por trás"); await p.screenshot({ path: "saida/video-notas.png", omitBackground: true });
  const N = q(/notas\.html/); await N.fill("#ntRapida", "Comprar café"); await N.click("#ntRapidaEnviar"); ok(await esperar(() => n(() => JSON.stringify(window.__n.t.notas).includes("Comprar café"))), "a nota enviada já entra na lista do app");
  await N.evaluate(() => document.activeElement?.blur()); ok(await esperar(async () => await tela() === "notas", 4000), "fechou o teclado: volta à lista"); await espera(400);
  await n(() => { window.__n.log.length = 0; history.back(); }); ok(await esperar(() => n(() => !window.__n.visivel), 5000), "voltar sai das Notas");
  const l = await n(() => window.__n.log.find((x) => x.q === "esconder")); ok(l?.c.length === 1 && l.c[0].id === "mensagens" && l.c[0].op === "1", "quando a tela do app sai, o Mensagens já está desenhado: " + JSON.stringify(l?.c));
});
await parte("vitrine", false, async (p, n, q) => {
  const F = () => q(/feed\.html/); await esperar(() => F().evaluate(() => !!document.querySelector("#expClasses a")), 25000); await espera(1200); await soltar(n, "mural|usuarios|mensagens");
  await F().evaluate(() => document.querySelector('#expClasses a[href*="servicos"]').click());
  const vis = () => n(() => { const s = (q) => getComputedStyle(q).visibility === "visible"; return [...document.querySelectorAll(".hf-quadro")].filter(s).map((q) => q.contentWindow.location.pathname.split("/").pop()); });
  ok(await esperar(async () => (await vis()).join() === "servicos.html", 20000), "Freelances abre, e o Explorar não fica por baixo");
  await n(() => { window.__v = []; const s = (q) => getComputedStyle(q).visibility === "visible"; window.__o = setInterval(() => { const l = [...document.querySelectorAll(".hf-quadro")].filter(s).map((q) => { try { const d = q.contentDocument; return q.contentWindow.location.pathname.split("/").pop() + (d.body?.firstElementChild && q.contentWindow.getComputedStyle(d.documentElement).visibility === "visible" ? "" : ":vazio"); } catch { return "?"; } }).join("+"); if (window.__v.at(-1) !== l) window.__v.push(l); }, 8); });
  console.log("   ", await n(() => { const d = document.querySelector(".pagina-cima").contentDocument; return [d.documentElement.className, d.defaultView.getComputedStyle(d.documentElement).visibility, history.length, JSON.stringify(history.state)].join(" "); })); for (const x of ["delivery", "shopping", "imoveis"]) { await q(new RegExp((await vis())[0])).evaluate((x) => document.querySelector(`.classe-link[href="${x}.html"]`).click(), x); ok(await esperar(async () => (await vis()).join() === x + ".html", 9000), "vai para " + x + " " + await n(() => history.length + " " + JSON.stringify(history.state))); await espera(250); }
  const v = await n(() => { clearInterval(window.__o); return window.__v; }); console.log("   ", v.join(" → ")); ok(v.length && !v.some((x) => !x || /feed|vazio|\?|about|blank/.test(x)), "no caminho não aparece o Explorar nem tela vazia");
  ok(await n(() => document.querySelectorAll(".hf-quadro.pagina-cima").length === 1), "o quadro da vitrine anterior sai");
  await q(/imoveis/).evaluate(() => document.querySelector('.classe-link[href="saude.html"]').click()); await espera(60); await q(/imoveis/).evaluate(() => document.querySelector('.classe-link[href="automotivo.html"]').click());
  ok(await esperar(async () => (await vis()).join() === "automotivo.html", 9000), "dois toques seguidos: fica a última"); await espera(500);
  await n(() => history.back()); ok(await esperar(async () => (await vis()).join() === "feed.html", 4000), "um voltar cai no Explorar: " + (await vis()).join());
});
await parte("copia", false, async (p, n, q, ctx) => {
  await p.goto("http://127.0.0.1:5057/servicos.html"); ok(await esperar(() => n(() => !!document.querySelector("#vtDestaques .vt-cv, #vtGrade .vt-cv")), 20000), "1ª visita: a lista vem do servidor"); await espera(1500);
  let segura = true; await ctx.route(/127\.0\.0\.1:8085/, async (r) => { while (segura) await espera(100); await r.continue().catch(() => {}); });
  const t0 = Date.now(); await p.goto("http://127.0.0.1:5057/servicos.html", { waitUntil: "commit" }); const ms = await esperar(() => n(() => !!document.querySelector("#vtDestaques .vt-cv, #vtGrade .vt-cv")), 8000);
  ok(ms, `2ª visita com o servidor parado: os cartões aparecem (${Date.now() - t0} ms)`); const nomes = () => n(() => [...document.querySelectorAll("#vtDestaques .vt-cv, #vtGrade .vt-cv")].map((x) => x.textContent.replace(/\s+/g, " ").trim()).join("|")); const a = await nomes();
  segura = false; await espera(3500); ok(a && a === await nomes(), "a resposta do servidor não mexe no que está igual"); ok(await n(() => !document.querySelector(".vt-vazio")), "sem aviso de vazio");
});
await parte("gesto", true, async (p, n, q) => {
  ok(await esperar(() => n(() => window.__n.visivel && window.__n.mostrar.at(-1).tela === "diario"), 30000), "Diário na tela do app"); await soltar(n, "mural|usuarios|mensagens"); await espera(900);
  await n(() => { window.__n.log.length = 0; const F = [...document.querySelectorAll("iframe")].find((f) => /feed/.test(f.contentWindow.location.href)).contentWindow; F.__hfAbrirFlash = () => { window.__abriu = Date.now(); }; window.__hfTelasApp({ acao: "arrastoComecou", lado: "dir", y: 0 }); });
  await espera(400); const l = await n(() => window.__n.log.find((x) => x.q === "transparente")); ok(l && l.c.some((x) => x.id === "feed" && x.op === "1"), "puxando para o Flash, a página já está desenhada quando a tela do app fica transparente: " + JSON.stringify(l?.c));
  await n(() => { window.__hfTelasApp({ acao: "arrasto", p: .6 }); window.__m = window.__n.mostrar.length; window.__hfTelasApp({ acao: "arrastoFim", vai: true, v: 1 }); }); await espera(700);
  ok(await n(() => !!window.__abriu && window.__n.mostrar.length === window.__m), "soltou: a câmera abre sem o Diário voltar no meio"); ok(await esperar(() => n(() => window.__n.mostrar.length > window.__m), 3000), "depois o Diário volta ao lugar");
});
await parte("abas", false, async (p, n, q) => {
  const F = () => q(/feed\.html/); await esperar(() => F().evaluate(() => !!document.querySelector("#abasExplorar button")), 25000); await espera(1500);
  for (const w of [360, 390, 412]) { await p.setViewportSize({ width: w, height: 780 }); await espera(300); const r = await F().evaluate(() => { const x = document.querySelector("#abasExplorar"); return [x.scrollWidth, x.clientWidth, Math.round(x.lastElementChild.getBoundingClientRect().right), innerWidth]; }); ok(r[0] <= r[1] && r[2] <= w, `${w} px: as cinco abas cabem ${JSON.stringify(r)}`); }
  await esperar(() => F().evaluate(() => !!document.querySelector("#secAlta").children.length && !!document.querySelector("#secEnquetes").children.length && !document.querySelector("#secEnquetes .exp-esq")), 9000);
  ok(await F().evaluate(() => { document.querySelector('[data-exp="enquetes"]').click(); const s = document.querySelector("#secEnquetes"); return s.getClientRects().length > 0 && s.children.length > 0 && !s.querySelector(".exp-esq"); }), "Enquetes já está pronta no toque");
  await F().evaluate(() => document.querySelector('[role=tab][data-exp="comunidade"]').click()); await p.screenshot({ path: "saida/video-esq.png" });
});
process.exit(process.exitCode || 0);
