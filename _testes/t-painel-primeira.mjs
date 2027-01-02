// Painel na 1ª visita do aparelho (02/01/2027, print do dono: preso em "Carregando dados..."): a tela abre com a estrutura, os totais e as listas entram
// quando chegam, sem "0" nem "Tudo em dia" antes da hora. Uso: node seed.mjs && node t-painel-primeira.mjs
import { navegador, entrar, BASE, USUARIOS as U } from "./nav.mjs";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const ok = (c, t, x = "") => { console.log(c ? "✔" : "✘", t, c ? "" : x); if (!c) process.exitCode = 1; }, w = (ms) => new Promise((r) => setTimeout(r, ms));
const ate = async (f, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await f()) return true; } catch {} await w(40); } return false; };
await db.doc("denuncias/prim1").set({ tipo: "perfil", alvoId: U.bruno, autorId: U.ana, motivo: "golpe", status: "nova", detalhe: "", criadoEm: Timestamp.now() });
// Cada caso num aparelho zerado. `segurar`: que pedidos ao banco ficam presos.
async function caso(hash, segurar, f) {
  const { browser, ctx } = await navegador({ mobile: true }), p = await entrar(ctx, "admin", "ajuda.html"), erros = []; p.on("pageerror", (e) => erros.push(e.message));
  let solta; const preso = new Promise((r) => { solta = r; }); let admins = false;
  await ctx.route(/:8085\//, async (r) => { if (segurar(r.request(), admins)) await preso; r.continue().catch(() => {}); });
  await p.addInitScript(() => { const o = setInterval(() => { const a = document.getElementById("app"); if (a && !a.hidden) { window.__abriu = true; clearInterval(o); } }, 5); });
  const t = Date.now(); p.goto(BASE + "admin.html" + hash, { waitUntil: "commit" }).catch(() => {});
  const txt = () => p.evaluate(() => document.getElementById("principal").innerText), fim = () => p.evaluate(() => /às/.test(document.getElementById("atualizado").textContent));
  await f({ p, txt, fim, solta, t }); ok(!erros.length, "sem erro na página", erros.join(" | ")); await browser.close();
}
const CONTA = (r) => /runAggregationQuery/.test(r.url());
await Promise.all([
  caso("", CONTA, async ({ p, txt, fim, solta }) => {
    ok(await ate(() => p.evaluate(() => !!document.querySelector(".ad-atencao .ad-linha"))), "totais presos: as listas aparecem sem esperar por eles"); const a = await txt();
    if (process.env.FOTO) await p.screenshot({ path: "saida/painel-primeira.png" });
    ok(/Denúncias novas/.test(a) && await p.locator(".viz-kpi .ad-esq").count() >= 8 && !/Usuários\s*\d/.test(a), "e os números aparecem como linha cinza, não como zero", a.slice(0, 300)); ok(!(await fim()), "ainda não diz que terminou");
    await p.evaluate(() => { location.hash = "denuncias"; }); ok(await ate(async () => /Novas \(\d/.test(await txt())), "dá para usar as seções enquanto isso"); await p.evaluate(() => { location.hash = "visao"; }); await w(1300);
    solta(); ok(await ate(fim), "soltou: termina"); ok(await ate(async () => !(await p.locator("#principal .ad-esq").count()) && /Usuários\s*[1-9]/.test(await txt())), "e os números e gráficos entram sozinhos");
    const dup = await p.evaluate(() => { const r = performance.getEntriesByType("resource").map((x) => x.name.replace(location.origin + "/", "")).filter((n) => /\.js/.test(n)), pre = [...document.querySelectorAll("link[rel=modulepreload]")].map((l) => l.getAttribute("href")), nomes = r.map((n) => n.split("?")[0]); return { rep: [...new Set(nomes.filter((n, i) => nomes.indexOf(n) !== i && new Set(r.filter((x) => x.split("?")[0] === n)).size > 1))], n: pre.length }; });
    ok(!dup.rep.length, `arquivos adiantados (${dup.n}) com a mesma versão dos usados`, dup.rep.join(", "));
  }),
  caso("", (r) => /Listen\/channel/.test(r.url()) && r.method() === "POST" && /denuncias|estatisticas|comunicados/.test(r.postData() || ""), async ({ p, txt, fim, solta }) => {
    ok(await ate(() => p.evaluate(() => !!document.querySelector("#principal .ad-kpis"))), "listas presas: a visão geral abre"); await ate(async () => /Usuários\s*[1-9]/.test(await txt()), 6000); const a = await txt();
    ok(/Usuários\s*[1-9]/.test(a) && !/Tudo em dia|Nada com você/.test(a), "com os totais, e sem dizer “Tudo em dia”", a.slice(0, 300));
    solta(); ok(await ate(fim) && /Denúncias novas/.test(await txt()), "soltou: o que espera a equipe entra");
  }),
  caso("#denuncias", (r) => /Listen\/channel/.test(r.url()) && r.method() === "POST" && /denuncias|estatisticas|comunicados/.test(r.postData() || ""), async ({ p, txt, solta }) => {
    ok(await ate(() => p.evaluate(() => !!document.querySelector("#principal .ad-esq"))) && !/Nenhuma|\(0\)/.test(await txt()), "aberto direto em Denúncias: espera em cinza, sem dizer que não há nenhuma", (await txt()).slice(0, 200));
    solta(); ok(await ate(async () => /Novas \(\d/.test(await txt()) && /Bruno/.test(await txt())), "a lista entra sozinha, com os nomes", (await txt()).slice(0, 200));
  }),
  caso("", (r) => false, async ({ p, txt, fim }) => {
    await p.route(/runAggregationQuery/, (r) => r.abort()); ok(await ate(fim, 25000), "contagem recusada não prende o painel"); ok(await ate(async () => /Usuários\s*—/.test(await txt())), "e o número vira “—”, não zero", (await txt()).slice(0, 300));
  })
]);
await db.doc("denuncias/prim1").delete(); process.exit();
