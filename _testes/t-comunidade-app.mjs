// Comunidade nova (27/12/2026): abas, linhas, busca, "Meus", janela do anúncio e o desenho no app do Android (app de mentira).
// Uso: node seed.mjs && node dados-explorar.mjs && bash saida/limpo.sh; node dados-comunidade.mjs; node t-comunidade-app.mjs app|pagina|links [360] [claro]
import fs from "fs"; import { navegador, entrar } from "./nav.mjs";
const tem = (x) => process.argv.includes(x), CLARO = tem("claro");
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const esperar = async (fn, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await Promise.resolve().then(fn).catch(() => false)) return true; await espera(80); } return false; };
const erros = [], sem = (ctx, re) => ctx.route(re, (r) => r.fulfill({ contentType: "text/html", body: "<title>x</title>" })); // o Firebase de teste trava com as 4 abas
const tema = (t) => localStorage.setItem("hf-chat-config", JSON.stringify({ tema: t }));

if (tem("pagina")) {
  const A = await navegador({ mobile: true }); await A.ctx.addInitScript(tema, CLARO ? "claro" : "escuro");
  const p = await entrar(A.ctx, "ana", "mural.html"); p.on("pageerror", (e) => erros.push(e.message)); if (tem("360")) await p.setViewportSize({ width: 360, height: 760 });
  await p.waitForSelector(".mu-post", { timeout: 25000 }); await p.waitForSelector("#muCombina:not([hidden]) .mu-post", { timeout: 9000 }).catch(() => {}); await espera(600);
  ok(await p.evaluate(() => { const a = [...document.querySelectorAll("#abasCom button")]; return a.length === 6 && a.every((b) => b.getBoundingClientRect().right <= innerWidth + 1) && document.documentElement.scrollWidth <= innerWidth; }), "as 6 abas cabem e nada passa da largura");
  ok(/Sofá de dois lugares/.test(await p.textContent("#muCombina")) && /Você pediu: Preciso de um sofá/.test(await p.textContent("#muCombina")), "Combina com você: o seu pedido com a doação");
  const ids = await p.$$eval("main .mu-post", (l) => l.map((x) => x.dataset.id)); ok(new Set(ids).size === ids.length, "nenhum anúncio repetido");
  await p.locator('#abasCom [data-k="troca"]').click(); await espera(300);
  ok((await p.$$eval("#muLista .mu-post", (l) => l.map((x) => x.dataset.cat))).every((k) => k === "troca") && !(await p.isVisible("#muAlertas")), "aba Trocas: só trocas, sem os atalhos");
  await p.click("#btnPublicarMural"); await p.waitForSelector(".cm-form"); ok(await p.textContent(".cm-cat.on") === "Trocar", "publicar dentro da aba já abre no tipo dela");
  await p.locator(".cm-form input").first().fill("Violão por teclado"); await p.locator(".cm-x").click();
  ok(await p.waitForSelector(".hf-confirma-fundo", { timeout: 4000 }).then(() => true, () => false) && await p.locator(".cm-form").count() === 1, "fechar com algo escrito pergunta antes");
  await p.locator(".hf-confirma-fundo button", { hasText: "Descartar" }).click(); await espera(600); ok(await p.locator(".cm-modal").count() === 0, "Descartar fecha");
  await p.locator('#abasCom [data-k=""]').click();
  // busca
  await p.click("#btnBuscaCom"); ok(await p.evaluate(() => document.activeElement?.id === "muBusca"), "Pesquisar abre já no campo"); await p.fill("#muBusca", "berco"); await espera(900);
  ok((await p.$$eval("#muAchados .mu-post strong", (l) => l.map((x) => x.textContent))).join() === "Preciso de um berço", "busca sem acento acha o berço");
  await p.locator("#muAchados .mu-post").click(); await p.waitForSelector(".cm-modal .cm-quem strong"); await espera(500);
  ok(await p.evaluate(() => { const r = document.querySelector(".cm-modal .cm-acoes").getBoundingClientRect(); return document.elementFromPoint(r.left + 60, r.top + 25)?.textContent === "Posso ajudar"; }), "o anúncio abre por cima da busca, com a ação à vista");
  ok(/perfil=/.test(await p.getAttribute(".cm-quem", "href")) && /Fabiana/.test(await p.textContent(".cm-quem")), "quem publicou leva ao perfil DELA");
  await p.locator(".cm-acoes [aria-label='Mais opções']").click(); await espera(400); ok(await p.locator("#folhaOpcoes.aberta button", { hasText: "Denunciar" }).isVisible(), "Denunciar no ⋯");
  await p.goBack(); await espera(500); ok(await p.locator(".cm-modal").count() === 1 && !(await p.locator("#folhaOpcoes.aberta").count()), "voltar fecha só o menu");
  await p.goBack(); await espera(500); ok(await p.locator(".cm-modal").count() === 0 && await p.isVisible("#muBuscaTela"), "outro voltar fecha só o anúncio");
  await p.fill("#muBusca", "zzxyq"); await espera(1300); ok(/Nada com/.test(await p.textContent("#muAchados")), "sem resultado: diz e oferece pedir");
  await p.goBack(); await espera(500); ok(!(await p.isVisible("#muBuscaTela")), "e mais um fecha a busca");
  // meus anúncios
  await p.click("#btnMeus"); ok(await esperar(async () => (await p.locator("#muMeus .mu-post").count()) === 2), "Meus: os dois anúncios da Ana"); ok(/Disponível/.test(await p.textContent("#muMeus")), "com a situação");
  await p.locator("#muMeus .mu-post", { hasText: "Livros" }).click(); await p.waitForSelector(".cm-modal .cm-acoes"); await espera(400);
  ok(await p.evaluate(() => { const r = document.querySelector(".cm-modal .cm-acoes").getBoundingClientRect(); return document.elementFromPoint(r.left + 40, r.top + 25)?.closest(".cm-acoes") !== null && !!document.elementFromPoint(r.left + 40, r.top + 25)?.closest(".cm-acoes"); }), "o anúncio abre por cima da folha");
  await p.locator(".cm-acoes [aria-label='Mais opções']").click(); await espera(400); await p.locator("#folhaOpcoes button", { hasText: "Marcar como reservado" }).click();
  ok(await esperar(async () => /Reservado/.test(await p.textContent("#muMeus"))), "reservar atualiza a folha na hora");
  ok(await esperar(async () => !(await p.textContent("#muLista")).includes("Livros do ensino")), "e o reservado sai da lista de todos");
  await p.keyboard.press("Escape"); await espera(500); ok(!(await p.locator("#folhaMeus.aberta").count()), "Esc fecha a folha");
  // segurar e ordem
  await p.click("#muOrdem"); await espera(300); ok(await p.locator("#folhaOpcoes.aberta .op-escolha").count() === 2, "ordenar: Recentes e Mais perto"); await p.keyboard.press("Escape"); await espera(300);
  await p.locator("#muLista .mu-post").first().evaluate((x) => x._hfSegurar()); await espera(300); ok(/Compartilhar/.test(await p.textContent("#folhaOpcoes")), "segurar um anúncio abre as opções"); await p.keyboard.press("Escape");
  await A.browser.close();
}
if (tem("links")) {
  const A = await navegador({ mobile: true, rede: true }); await sem(A.ctx, /\/(mensagens|usuarios)\.html/);
  const p = await entrar(A.ctx, "ana", "feed.html"); p.on("pageerror", (e) => erros.push(e.message));
  const q = (re) => p.frames().find((f) => f.parentFrame() && re.test(f.url())); await esperar(() => q(/feed\.html/)?.evaluate(() => !!document.querySelector("#barraRede")), 30000); await esperar(() => q(/mural\.html/)?.evaluate(() => !!window.__hfComunidade), 30000);
  await q(/feed\.html/).evaluate(() => { const a = document.createElement("a"); a.href = "comunidade.html?item=cx03&de=explorar"; a.id = "xx"; document.body.appendChild(a); a.click(); });
  ok(await esperar(() => q(/mural\.html/)?.evaluate(() => /Vaga perto da UFSC/.test(document.querySelector(".cm-modal")?.textContent || ""))), "anúncio tocado no Explorar abre na aba Comunidade");
  ok(await p.evaluate(() => window.__hfShell.atual === "comunidade") && !!q(/feed\.html/), "e o quadro do Diário continua sendo o Diário"); await q(/mural\.html/).evaluate(() => document.querySelector(".cm-x").click()); await espera(500);
  await q(/feed\.html/).evaluate(() => { const a = document.querySelector("#xx"); a.href = "comunidade.html?meus=1"; a.click(); }); ok(await esperar(() => q(/mural\.html/).evaluate(() => document.querySelectorAll("#folhaMeus.aberta .mu-post").length >= 2)), "comunidade.html?meus=1 abre os seus anúncios");
  await A.browser.close();
}
if (tem("app")) {
  const app = ({ claro }) => {
    localStorage.setItem("hf-msgs-nativa", "1"); localStorage.setItem("hf-chat-config", JSON.stringify({ tema: claro ? "claro" : "escuro" }));
    if (window.top !== window) { window.HFNativo = window.top.HFNativo; return; }
    const T = {}, N = window.__n = { T, m: [], visivel: "", vistas: [] }; window.HFNativo = { telaLado: () => {}, msgLado: () => {} };
    window.Capacitor = { isNativePlatform: () => true, Plugins: {
      MensagensNativas: { preparar: async () => { throw new Error("fora do teste"); }, esconder: async () => {}, mostrar: async () => {}, estado: async () => {}, desligar: async () => {} },
      TelasNativas: { preparar: async () => ({ ok: true, copia: false, v: 4 }), transparente: async () => {}, vidro: async ({ sim }) => { N.vidro = sim; },
        receber: async ({ m }) => { m = JSON.parse(JSON.stringify(m)); N.m.push(m); const t = T[m.tela] ||= { b: {}, ordem: [] }; if (!("aviso" in m)) Object.assign(t.b, m.b || {}); for (const k of ["ordem", "topo", "fundo", "w", "flut", "some", "segue", "lados"]) if (k in m) t[k] = m[k]; },
        mostrar: async (o) => { N.visivel = o.tela; N.vistas.push(o.tela); }, esconder: async () => { N.visivel = ""; N.vistas.push(""); }, desligar: async () => { N.visivel = ""; } } } };
  };
  const A = await navegador({ mobile: true, rede: true }); await A.ctx.addInitScript(app, { claro: CLARO }); await sem(A.ctx, /\/(mensagens|usuarios|alertas)\.html/);
  const p = await entrar(A.ctx, "ana", "feed.html"); if (tem("360")) await p.setViewportSize({ width: 360, height: 760 }); p.on("pageerror", (e) => erros.push(e.message));
  const n = (f, a) => p.evaluate(f, a), q = () => p.frame({ url: /mural\.html/ }), manda = (o) => n((o) => window.__hfTelasApp(o), o), vis = (t, ms = 9000) => esperar(async () => (await n(() => window.__n.visivel)) === t, ms);
  const textos = () => n(() => { const T = window.__n.T.comunidade; return T ? T.ordem.flatMap((l) => l[2].map(([, , i]) => (T.b[i]?.l || []).filter((x) => x[0] === "t").map((x) => x[5]).join(" ¦ "))).join("\n") : ""; });
  const achar = (nome) => n((nome) => { const T = window.__n.T.comunidade, r = [["topo", T.topo], ...(T.flut || []).map((f) => [f.id, f]), ...T.ordem.flatMap((l) => l[2].map(([, , i]) => [i, T.b[i]]))]; for (const [b, x] of r) for (const c of x?.l || []) if (c[0] === "b" && c[7].startsWith(nome)) return { b, n: c[6], nome: c[7] }; return null; }, nome);
  const tocar = async (nome, acao = "toque") => { let a = null; await esperar(async () => (a = await achar(nome)), 6000); if (!a) { ok(false, "botão no desenho: " + nome); return; } await manda({ acao, ...a, y: 0 }); };
  ok(await vis("diario", 40000), "o Diário aparece no app"); await n(() => window.__hfShell.ir("comunidade")); ok(await vis("comunidade", 25000), "a Comunidade aparece desenhada pelo app"); await espera(1500);
  ok(await n(() => /Pesquisar/.test(JSON.stringify(window.__n.T.comunidade.topo)) && /Achados/.test(JSON.stringify(window.__n.T.comunidade.topo))), "em cima: a busca e as abas");
  const t = await textos(); ok(/Help/.test(t) && /Combina com você/.test(t) && /Violão por bicicleta/.test(t), "atalhos, Combina com você e a lista no desenho");
  fs.writeFileSync(`saida/comunidade-modelo${CLARO ? "-claro" : ""}.json`, JSON.stringify(await n(() => window.__n.T.comunidade)));
  await tocar("Trocas"); ok(await esperar(async () => { const x = await textos(); return /Violão/.test(x) && !/berço/.test(x) && !/Help/.test(x); }), "tocar em Trocas troca a lista");
  ok(await n(() => { const l = window.__n.T.comunidade.lados; return l?.e === "aba" && l?.d === "aba"; }), "dedo para o lado troca as abas de cima");
  await manda({ acao: "aba", lado: "dir", y: 0 }); await espera(600); await manda({ acao: "aba", lado: "dir", y: 0 }); ok(await esperar(async () => /berço/.test(await textos())), "e volta até Tudo"); ok(await n(() => window.__n.T.comunidade.lados?.d === "nada"), "na primeira aba não abre o Flash");
  await tocar("Publicar na Comunidade"); ok(await esperar(() => n(() => window.__n.m.some((m) => m.menu && m.t === "Publicar" && m.s[0].l.length === 5))), "o + abre o menu do app com os 5 tipos");
  ok(await n(() => Object.keys(window.__n.m.filter((m) => m.menu).at(-1).ic).length === 5), "com os 5 ícones");
  await tocar("Violão por", "segurar"); ok(await esperar(() => n(() => window.__n.m.filter((m) => m.menu).at(-1).t.startsWith("Violão"))), "segurar abre as opções do anúncio no menu do app");
  await tocar("Violão por"); ok(await esperar(() => q().evaluate(() => !!document.querySelector(".cm-modal")), 5000), "tocar abre o anúncio"); ok(await esperar(() => n(() => window.__n.vidro === true)), "com a tela do app parada atrás");
  await espera(500); await n(() => history.back()); ok(await esperar(() => q().evaluate(() => !document.querySelector(".cm-modal"))), "voltar fecha o anúncio"); ok(await esperar(() => n(() => window.__n.vidro === false)) && await n(() => window.__hfShell.atual === "comunidade"), "e continua na Comunidade"); await espera(400);
  await tocar("Pesquisar"); ok(await esperar(() => q().evaluate(() => document.activeElement?.id === "muBusca")), "Pesquisar abre a busca já no campo"); await espera(500); await n(() => history.back()); ok(await esperar(() => q().evaluate(() => document.querySelector("#muBuscaTela").hidden)), "voltar fecha a busca"); await espera(500);
  const m0 = await n(() => { window.__n.vistas.length = 0; window.__n.ja = new Set(Object.keys(window.__n.T.comunidade.b)); return window.__n.m.length; });
  await n(() => window.__hfShell.ir("diario")); ok(await vis("diario"), "voltar ao Diário"); await espera(600); await n(() => window.__hfShell.ir("comunidade")); ok(await vis("comunidade"), "e à Comunidade na hora"); await espera(900);
  ok(!(await n(() => window.__n.vistas.includes(""))), "sem a página aparecer no meio"); const x = await n((m0) => window.__n.m.slice(m0).filter((m) => m.tela === "comunidade").reduce((s, m) => s + Object.keys(m.b || {}).filter((i) => window.__n.ja.has(i)).length, 0), m0); ok(x <= 2, "sem mandar tudo de novo (" + x + ")");
  await A.browser.close();
}
ok(!erros.length, "sem erros " + erros.join(" | ")); process.exit();
