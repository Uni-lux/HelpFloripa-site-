// Meus negócios (27/12/2026): uma linha por negócio, a página de cada um, o formulário em assuntos que abrem e, no app, a tela desenhada por ele.
// Uso: node seed.mjs && node t-negocios.mjs [pagina|app] [claro] [360]. O formulário aqui é o que a pessoa vê (assuntos fechados).
import { navegador, entrar, abrirNegocio, USUARIOS as U, BASE } from "./nav.mjs";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085"; initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const A = process.argv.slice(2), CLARO = A.includes("claro"), L = A.includes("360") ? 360 : 390, P = A.filter((x) => !/^(claro|360)$/.test(x)), faz = (x) => !P.length || P.includes(x);
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; }, espera = (ms) => new Promise((r) => setTimeout(r, ms));
const esperar = async (fn, ms = 9000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await Promise.resolve().then(fn).catch(() => false)) return true; await espera(80); } return false; };
await db.doc(`planos/${U.bruno}`).delete(); await db.doc(`negocios/${U.bruno}_delivery`).delete();
await db.doc(`negocios/${U.bruno}_servicos`).set({ descricao: "", whatsapp: "", semana: null, promocao: null }, { merge: true });
for (const x of (await db.collection("planos_pedidos").where("uid", "==", U.bruno).get()).docs) await x.ref.delete();
await db.doc(`planos_negociacoes/${U.bruno}`).delete();
const erros = [], tema = (c) => localStorage.setItem("hf-chat-config", JSON.stringify({ tema: c ? "claro" : "escuro" }));
const cabe = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
if (faz("pagina")) {
  const { browser, ctx } = await navegador({ mobile: true, secoes: true }); await ctx.addInitScript(tema, CLARO);
  try {
    const p = await entrar(ctx, "bruno", "negocios.html"); await p.setViewportSize({ width: L, height: 780 }); p.on("pageerror", (e) => erros.push(e.message));
    ok(await esperar(async () => /Nenhuma pendente/.test(await p.innerText("#ngConta"))), "lista, plano e números carregam");
    ok(await p.locator(".ng-neg").count() === 2 && /Bruno Reparos\s+No ar · Freelances/.test(await p.innerText("#neg-servicos")) && /Pausado · Imóveis/.test(await p.innerText("#neg-imoveis")), "uma linha por negócio, com a situação");
    ok(await cabe(p), "nada passa da largura"); await p.screenshot({ path: `saida/negocios-lista${CLARO ? "-claro" : ""}.png` });
    await abrirNegocio(p, "servicos"); const t = await p.innerText("#ngPag");
    ok((await p.textContent("#ngTitulo")) === "Freelances" && /Falta:.*WhatsApp/.test(t) && /Serviços e preços/.test(t) && /Link e QR Code/.test(t), "a página do negócio diz o que falta"); ok(await cabe(p), "cabe na tela");
    await p.click("#ngAval"); ok(await esperar(() => p.locator(".hf-aval").count()), "Avaliações abre as notas"); await p.keyboard.press("Escape"); await esperar(async () => !(await p.locator(".hf-aval").count())); await espera(400);
    await p.click("#ngEditar"); await p.waitForSelector("#folhaNegocio.aberta"); await espera(500);
    ok(await p.locator("#folhaNegocio .ng-sec[open]").count() === 0 && /Sem WhatsApp/.test(await p.innerText('[data-sec="contato"] summary')) && /Não informado/.test(await p.innerText('[data-sec="horario"] summary')), "editar: tudo em linhas, com o valor de agora");
    await p.click('[data-sec="contato"] summary'); await p.fill("#negWhats", "48999887766"); ok((await p.inputValue("#negWhats")) === "(48) 99988-7766", "WhatsApp formatado"); await p.click('[data-sec="contato"] summary');
    ok(await esperar(async () => (await p.innerText('[data-sec="contato"] .val')) === "(48) 99988-7766"), "fechado, a linha mostra o número novo");
    await p.click('[data-sec="horario"] summary'); await p.locator("#negHorario .ng-chip", { hasText: "Seg a sex" }).click(); await p.click('[data-sec="horario"] summary'); ok(await esperar(async () => (await p.innerText('[data-sec="horario"] .val')) === "5 dias por semana"), "horário resumido");
    const cats = await p.locator('[data-sec="detalhes"] .val').textContent();
    if (cats === "Obrigatório") { await p.click("#negSalvar"); ok(await esperar(() => p.locator('[data-sec="detalhes"][open]').count()), "salvar sem área abre o assunto que falta"); await p.fill("#negAreasBusca", "eletric"); await p.locator("#negExtras .marca-op", { hasText: "Eletricista" }).first().click(); }
    await p.click("#negSalvar"); ok(await esperar(async () => !(await p.locator("#folhaNegocio.aberta").count()), 12000), "salva"); const d = (await db.doc(`negocios/${U.bruno}_servicos`).get()).data(); ok(d.whatsapp === "(48) 99988-7766" && d.semana?.[1] === "08:00-18:00", "gravado no banco");
    ok(await esperar(async () => !/WhatsApp/.test(await p.innerText("#ngEditar"))), "a página atualiza o que falta");
    await espera(400); await p.click("#ngPromo"); ok(await esperar(() => p.locator("#negPromoSec[open]").count()), "Promoção abre direto no assunto dela"); await espera(500); await p.goBack(); ok(await esperar(async () => !(await p.locator("#folhaNegocio.aberta").count())) && await p.locator("#ngPag").isVisible(), "voltar fecha só o formulário");
    await espera(400); await p.click(".topo [data-voltar]"); ok(await esperar(() => p.locator("#ngInicio").isVisible()), "a seta volta para a lista");
    await p.click("#ngCriar"); await p.waitForSelector("#opcoesCorpo button"); ok((await p.locator("#opcoesCorpo button").count()) === 4, "Criar outro perfil: só os 4 tipos que faltam"); await p.locator("#opcoesCorpo button", { hasText: "Delivery" }).click();
    await p.waitForSelector(".hf-confirma .sim"); await p.click(".hf-confirma .sim"); await p.waitForSelector("#folhaNegocio.aberta"); await espera(400);
    ok((await p.textContent("#tNegocio")) === "Novo perfil · Delivery" && await p.locator('[data-sec="nome"][open]').count() === 1 && await p.locator('[data-sec="foto"][open]').count() === 0, "perfil novo começa no que é obrigatório"); await espera(300); await p.goBack(); await esperar(async () => !(await p.locator("#folhaNegocio.aberta").count())); await espera(500);
    await p.click("#planoBox"); await p.waitForSelector(".pl-card"); await espera(300);
    ok(await p.locator(".pl-pe .pl-btn").isVisible() && await p.evaluate(() => { const r = document.querySelector(".pl-pe").getBoundingClientRect(); return Math.abs(r.bottom - innerHeight) < 2; }), "planos: o pagamento fica à vista embaixo, com o preço"); ok(/R\$\s?39,90/.test(await p.innerText(".pl-pe")) && /não renova sozinho/.test(await p.innerText(".pl-caixa")), "preço e aviso antes de pagar");
    ok(await p.evaluate(() => { const c = document.querySelector(".pl-caixa"); return c.scrollWidth <= c.clientWidth; }), "planos cabem na largura"); await p.screenshot({ path: `saida/negocios-planos${CLARO ? "-claro" : ""}.png` });
    await p.locator(".pl-comparar summary").click(); ok(await p.evaluate(() => { const c = document.querySelector(".pl-caixa"); return c.scrollWidth <= c.clientWidth && document.querySelectorAll(".pl-lin").length > 12; }), "a tabela de comparação cabe"); await p.goBack(); ok(await esperar(async () => !(await p.locator(".pl-fundo").count())), "voltar fecha os planos");
    await db.doc(`planos/${U.bruno}`).set({ plano: "pro", meses: 1, pedidoId: "x", ate: Timestamp.fromMillis(Date.now() + 20 * 864e5) }); await espera(400); await p.reload();
    ok(await esperar(async () => /Plano Pro/.test(await p.innerText("#planoBox")) && /faltam 20 dias/.test(await p.innerText("#planoBox")) && /No ar · Imóveis/.test(await p.innerText("#neg-imoveis"))), "com plano: dias que faltam e os dois no ar");
    await db.doc(`planos/${U.bruno}`).delete();
  } catch (e) { ok(false, e.message.split("\n")[0]); } await browser.close();
  const n = await navegador({ mobile: true, secoes: true }); await n.ctx.addInitScript(tema, CLARO);
  try { const a = await entrar(n.ctx, "ana", "negocios.html"); ok(await esperar(async () => (await a.locator("#criarNegocios .ng-criar").count()) === 6) && !(await a.locator("#atalhoEstat").count()), "sem negócio: os 6 tipos à vista e nada de estatísticas"); await espera(500); await a.screenshot({ path: `saida/negocios-vazio${CLARO ? "-claro" : ""}.png` }); } catch (e) { ok(false, e.message.split("\n")[0]); } await n.browser.close();
}
if (faz("app")) {
  const app = (claro) => {
    localStorage.setItem("hf-msgs-nativa", "1"); localStorage.setItem("hf-chat-config", JSON.stringify({ tema: claro ? "claro" : "escuro" }));
    if (window.top !== window) { window.HFNativo = window.top.HFNativo; return; }
    const N = window.__n = { t: {}, m: [], mostrar: [], visivel: false }; window.HFNativo = { telaLado: () => {}, msgLado: () => {} };
    window.Capacitor = { isNativePlatform: () => true, Plugins: { MensagensNativas: { preparar: async () => { throw new Error("fora do teste"); }, esconder: async () => {}, mostrar: async () => {}, estado: async () => {}, desligar: async () => {} },
      TelasNativas: { preparar: async () => ({ ok: true, copia: false, v: 4 }), vidro: async ({ sim }) => { N.vidro = sim; }, transparente: async () => {}, esconder: async () => { N.visivel = false; }, desligar: async () => { N.visivel = false; },
        mostrar: async (o) => { if (!N.t[o.tela]) throw new Error("sem tela"); N.mostrar.push(o); N.visivel = true; },
        receber: async ({ m }) => { m = JSON.parse(JSON.stringify(m)); N.m.push(m); if (!m.b && !m.ordem && !m.topo && !m.flut) return; const t = N.t[m.tela] ||= { b: {}, ordem: [], flut: [] }; Object.assign(t.b, m.b || {}); for (const k of ["ordem", "topo", "fundo", "w", "flut"]) if (k in m) t[k] = m[k]; } } } };
  };
  const { browser, ctx } = await navegador({ mobile: true, rede: true, secoes: true }); await ctx.addInitScript(app, CLARO);
  try {
    const p = await entrar(ctx, "bruno", "feed.html"); await p.setViewportSize({ width: L, height: 780 }); p.on("pageerror", (e) => erros.push(e.message)); const n = (f, a) => p.evaluate(f, a), q = () => p.frame({ url: /negocios\.html/ });
    await esperar(() => n(() => !!window.__hfShell), 20000); await espera(1200); await n(() => window.__hfShell.ir("perfil")); await esperar(() => p.frame({ url: /usuarios\.html/ })?.evaluate(() => window.__hfTelaPronta === true), 20000);
    await n(() => { for (const x of document.querySelectorAll("iframe")) if (/feed|mural|mensagens/.test(x.contentWindow.location.href)) x.contentWindow.location.replace("about:blank"); });
    await p.frame({ url: /usuarios\.html/ }).evaluate(() => { const a = document.createElement("a"); a.href = "negocios.html"; document.body.appendChild(a); a.click(); });
    const tela = () => n(() => (window.__n.visivel && !window.__n.vidro ? window.__n.mostrar.at(-1).tela : "")), T = () => n(() => window.__n.t.negocios);
    const partes = async () => { const t = await T(); return [["topo", t.topo], ...t.ordem.flatMap((l) => l[2].map(([, , i]) => [i, t.b[i]]))].filter((x) => x[1]); };
    const texto = async () => (await partes()).map(([, x]) => x.l.filter((c) => c[0] === "t").map((c) => c[5]).join(" ¦ ")).join(" ¦ ");
    const tocar = async (nome) => { for (const [b, x] of await partes()) for (const c of x.l) if (c[0] === "b" && c[7].startsWith(nome)) { await n((o) => window.__hfTelasApp(o), { acao: "toque", b, n: c[6], nome: c[7], y: 0 }); return true; } return false; };
    const menu = () => n(() => window.__n.m.findLast((m) => m.menu));
    ok(await esperar(async () => await tela() === "negocios" && /Bruno Reparos/.test(await texto()), 20000), "Meus negócios é desenhado pelo app"); ok(await esperar(async () => q().evaluate(() => document.documentElement.classList.contains("app-cobre"))), "a página fica por baixo");
    ok(await esperar(async () => /Sem plano/.test(await texto()) && /Criar outro perfil/.test(await texto())), "plano e criar no desenho");
    ok(await tocar("Bruno Reparos") && await esperar(async () => /Editar perfil/.test(await texto()) && /Freelances/.test(await texto()) && !/Bruno Imóveis/.test(await texto())), "tocar abre a página do negócio, ainda no app");
    ok(await tocar("Editar perfil") && await esperar(async () => await tela() === "" && await q().evaluate(() => !!document.querySelector("#folhaNegocio.aberta"))), "o formulário é o da página"); await espera(500); await n(() => history.back()); ok(await esperar(async () => await tela() === "negocios" && /Editar perfil/.test(await texto())), "voltar cai na página do negócio");
    await espera(500); await n(() => history.back()); ok(await esperar(async () => /Bruno Imóveis/.test(await texto())), "voltar de novo cai na lista");
    ok(await tocar("Criar outro perfil") && await esperar(async () => (await menu())?.t === "Criar um perfil" && (await menu()).s[0].l.length === 4), "criar usa o menu do app");
    ok(await tocar("Sem plano") && await esperar(async () => await tela() === "" && await q().evaluate(() => !!document.querySelector(".pl-card"))), "planos abrem por cima"); await espera(500); await n(() => history.back()); ok(await esperar(async () => await tela() === "negocios"), "e o voltar devolve a lista");
  } catch (e) { ok(false, e.message.split("\n")[0]); } await browser.close();
}
ok(!erros.length, "sem erro na página " + erros.join(" | ")); process.exit(process.exitCode || 0);
