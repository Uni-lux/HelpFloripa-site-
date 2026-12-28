// Aviso de download e os três prints do painel de 28/12/2026 (histórico de punições, negócios e topo das Estatísticas).
//   FUNCOES=1 ./emulador.sh; node seed.mjs; node t-baixando.mjs [painel] [app] [claro] [360]      (sem parte = as duas)
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore"; import { mkdirSync } from "node:fs";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085"; initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const A = process.argv.slice(2), claro = A.includes("claro"), w = A.includes("360") ? 360 : 390, parte = (n) => !A.some((x) => ["painel", "app"].includes(x)) || A.includes(n);
let ruins = 0; const ok = (c, t, x = "") => { console.log(c ? "✔" : "✘", t, c ? "" : x); if (!c) ruins++; }; mkdirSync("saida/baixa", { recursive: true });
const foto = (p, n) => p.screenshot({ path: `saida/baixa/${n}${claro ? "-claro" : ""}-${w}.png` });
const preparar = async (ctx) => ctx.addInitScript((c) => { localStorage.setItem("hf-chat-config", JSON.stringify({ tema: c ? "claro" : "escuro" })); }, claro);
if (parte("painel")) {
  const longo = "Olá, Gui! O Help Floripa está passando por uma atualização para melhorar a plataforma. Durante esse período, algumas funções podem ficar indisponíveis temporariamente. Você não fez nada de errado.";
  await db.doc("sancoes/" + U.gui).set({ tipo: "suspensao", ate: Timestamp.fromMillis(Date.now() + 5 * 864e5), motivo: longo, por: U.admin, em: Timestamp.now(), historico: [
    { tipo: "suspensao", motivo: longo, ate: new Date(Date.now() + 5 * 864e5).toISOString(), em: new Date().toISOString(), por: "Dona Admin" }, { tipo: "removida", motivo: "Sanção removida pela equipe", em: new Date(Date.now() - 864e5).toISOString(), por: "Dona Admin" }] });
  await db.doc(`negocios/${U.bruno}_servicos`).set({ categoria: "limpeza" }, { merge: true });
  const { browser, ctx } = await navegador({ mobile: true, secoes: true }); await preparar(ctx);
  const p = await entrar(ctx, "admin", "admin.html#sancoes"), erros = []; p.setDefaultTimeout(20000); p.on("pageerror", (e) => erros.push(e.message)); await p.setViewportSize({ width: w, height: 800 });
  const larga = async (t) => { const l = await p.evaluate(() => [...document.querySelectorAll("#principal *")].filter((e) => e.getBoundingClientRect().right > innerWidth + 1 && !e.closest(".ad-filtros") && !e.closest("svg")).map((e) => e.className).slice(0, 4)); ok(!l.length, t + ": nada passa da largura", l.join(" | ")); };
  try {
    await p.waitForSelector(".ad-hs"); await p.waitForTimeout(2500); const hs = await p.locator(".ad-hs").allInnerTexts();
    ok(hs.length === 2 && /Suspensa até/.test(hs[0]) && /por Dona Admin/.test(hs[0]) && !/suspensao/.test(hs.join()), "histórico: um registro por bloco, em português", hs.join("¦")); ok(/Punição retirada/.test(hs[1]) && !/Sanção removida pela/.test(hs[1]), "punição retirada sem repetir o texto");
    const m = p.locator(".ad-hs .ad-longo").first(), a0 = (await m.boundingBox()).height; await m.locator("button").click(); ok((await m.boundingBox()).height > a0 + 15, "'ver mais' abre o motivo inteiro"); await m.locator("button").click();
    ok(await p.innerText("#adTitulo") === "Suspensões", "título cabe na barra"); await foto(p, "sancoes"); await larga("suspensões");
    await p.evaluate(() => document.querySelector('.ad-nav[data-secao="negocios"]').click()); await p.waitForSelector(".tb-neg tbody tr"); await p.waitForTimeout(1500);
    const sobre = await p.evaluate(() => [...document.querySelectorAll(".tb-neg tbody tr")].filter((tr) => { const r = [...tr.querySelectorAll("td, .tx strong, .tx small")].filter((e) => e.offsetParent && !e.querySelector(".tx")).map((e) => e.getBoundingClientRect()); return r.some((a, i) => r.some((b, j) => i < j && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1)); }).length);
    const ng = await p.locator(".tb-neg tbody tr").allInnerTexts(); ok(sobre === 0, "negócios: nenhum texto em cima do outro"); ok(ng.some((t) => /Freelances · Limpeza/.test(t)), "categoria e tipo na mesma linha", ng.join("¦")); await foto(p, "negocios"); await larga("negócios");
    await p.evaluate(() => document.querySelector('.ad-nav[data-secao="estatisticas"]').click()); await p.waitForSelector(".ad-grade .viz-cartao", { timeout: 40000 });
    const ys = await p.evaluate(() => [...document.querySelectorAll(".ad-cab-linha > *")].filter((e) => e.offsetParent).map((e) => Math.round(e.getBoundingClientRect().top + e.offsetHeight / 2))); ok(ys.length === 3 && Math.max(...ys) - Math.min(...ys) < 5, "estatísticas: lugar, Baixar e ⋯ numa linha", ys.join()); await foto(p, "estatisticas"); await larga("estatísticas");
    await p.click(".ad-cab-linha .ad-mais-bt"); await p.click(".ad-op:has-text('Comparar')"); await p.waitForFunction(() => /comparando com o período anterior/.test(document.querySelector(".ad-cab")?.textContent || "")); ok(true, "comparar fica no ⋯");
    await p.waitForTimeout(500); const d = p.waitForEvent("download", { timeout: 40000 }); await p.click(".ad-cab-linha .ad-bt.pri"); await p.click(".ad-op:has-text('PDF')");
    await p.waitForSelector(".hf-bx.indo"); ok(/Preparando|Baixando/.test(await p.innerText(".hf-bx")), "aparece 'Preparando…' na hora"); const arq = (await d).suggestedFilename(); await p.waitForSelector(".hf-bx.ok"); const t = await p.innerText(".hf-bx"); ok(/Download concluído/.test(t) && t.includes(arq), "termina em 'Download concluído' com o nome", t); await foto(p, "baixado");
    await p.click(".hf-bx .x"); ok(!(await p.locator(".hf-bx").count()), "fecha no X");
    await ctx.route("**/documentos", (r) => r.fulfill({ status: 403, contentType: "application/json", body: JSON.stringify({ error: { status: "PERMISSION_DENIED", message: "Sem permissão", details: { hf: true } } }) }));
    await p.click(".ad-cab-linha .ad-bt.pri"); await p.click(".ad-op:has-text('PDF')"); await p.waitForSelector(".ad-toast"); ok(!(await p.locator(".hf-bx").count()), "erro: o aviso não fica preso"); await ctx.unroute("**/documentos");
    await p.evaluate(() => document.querySelector('.ad-nav[data-secao="relatorios"]').click()); await p.waitForSelector(".ad-comp table", { timeout: 40000 }); await foto(p, "relatorios"); await larga("relatórios"); ok(!erros.length, "sem erro na página", erros.join(" | "));
  } catch (e) { ok(false, "parou", e.message.slice(0, 500)); await foto(p, "parou"); }
  await browser.close();
}
if (parte("app")) {
  const { browser, ctx } = await navegador({ mobile: true }); await preparar(ctx);
  await ctx.addInitScript(() => { if (window !== top) return; const L = (window.__chamadas = []); window.Capacitor = { isNativePlatform: () => true, isPluginAvailable: (n) => n === "HFApp", Plugins: { HFApp: {
    andamento: async (o) => { L.push(["andamento", o]); }, abrir: async (o) => { L.push(["abrir", o]); if (window.__semApp) throw new Error("x"); }, compartilhar: async () => {},
    baixar: async (o) => { L.push(["baixar", { ...o, dados: o.dados.length }]); await new Promise((r) => setTimeout(r, 600)); if (window.__cheio) throw new Error("cheio"); return window.__antigo ? { onde: "downloads" } : { onde: "downloads", uri: "content://x/1" }; } } } }; });
  const p = await entrar(ctx, "ana", "ajuda.html"); p.setDefaultTimeout(15000); await p.setViewportSize({ width: w, height: 800 });
  try {
    await p.waitForFunction(() => window.__hfAppNativo); const baixar = () => p.evaluate(() => import(performance.getEntriesByType("resource").map((r) => r.name).find((n) => /\/baixando\.js/.test(n))).then((m) => m.salvarArquivo(new Blob(["oi"], { type: "text/plain" }), "minha nota.txt")));
    await baixar(); await p.waitForSelector(".hf-bx.indo"); ok(/Baixando…/.test(await p.innerText(".hf-bx")), "app: 'Baixando…'"); await p.waitForSelector(".hf-bx.ok"); ok(/Baixado em Downloads/.test(await p.innerText(".hf-bx")), "app: 'Baixado em Downloads'"); await foto(p, "app");
    const c = await p.evaluate(() => window.__chamadas), ids = new Set(c.map(([, o]) => o.id)); ok(ids.size === 1 && c.some(([k, o]) => k === "andamento" && o.texto === "Baixando…") && c.at(-1)[0] === "baixar", "app: a notificação do Android acompanha o mesmo arquivo", JSON.stringify(c));
    await p.click(".hf-bx button:has-text('Abrir')"); ok(await p.evaluate(() => window.__chamadas.at(-1)[0] === "abrir" && window.__chamadas.at(-1)[1].uri === "content://x/1"), "app: 'Abrir' abre o arquivo"); await p.click(".hf-bx .x");
    await p.evaluate(() => { window.__antigo = true; }); await baixar(); await p.waitForSelector(".hf-bx.ok"); ok(!(await p.locator(".hf-bx button:has-text('Abrir')").count()), "app antigo: avisa, sem 'Abrir'"); await p.click(".hf-bx .x");
    await p.evaluate(() => { window.__cheio = true; }); await baixar(); await p.waitForSelector(".hf-bx.erro"); ok(await p.evaluate(() => window.__chamadas.at(-1)[1].texto === ""), "celular cheio: avisa e tira a notificação"); await p.click(".hf-bx .x");
    await p.evaluate(() => { window.__cheio = false; window.__hfTelaApp = { cobre: () => true, aviso: (...a) => (window.__avisos ||= []).push(a[0]) }; }); await baixar(); await p.waitForFunction(() => window.__avisos?.length >= 2 && /Baixado em Downloads/.test(window.__avisos.at(-1))); ok(!(await p.locator(".hf-bx").count()), "tela do app por cima: o aviso vai para ela");
  } catch (e) { ok(false, "parou", e.message.slice(0, 500)); await foto(p, "app-parou"); }
  await browser.close();
}
console.log(ruins ? `${ruins} falha(s)` : "tudo certo"); process.exit(ruins ? 1 : 0);
