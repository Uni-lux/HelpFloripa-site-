// O código do Storage não segura o login (auditoria de 21/12/2026): com o firebase-storage.js travado ou bloqueado, as
// páginas protegidas abrem, o login entra e o chat funciona; quando ele chega atrasado, os envios passam a usá-lo.
// Uso: node seed.mjs && node t-storage-lento.mjs
process.env.STORAGE = "1";
const { navegador, entrar, BASE } = await import("./nav.mjs");
let falhas = 0; const ok = (c, m) => { console.log(c ? "  ✔" : "  ✘", m); if (!c) falhas++; };
async function caso(nome, tratar, conferir) {
  const { browser, ctx } = await navegador({ mobile: true });
  const p = await entrar(ctx, "ana"); // entra com tudo normal
  await ctx.route(/firebase-storage\.js/, tratar);
  await conferir(p, ctx, nome); await ctx.unrouteAll({ behavior: "ignoreErrors" }); await browser.close();
}
const abre = async (p, pagina, sel) => {
  const t = Date.now(); await p.goto(BASE + pagina, { waitUntil: "commit" });
  await p.waitForFunction((s) => !document.documentElement.classList.contains("hf-auth-checking") && window.firebaseAuth?.currentUser && document.querySelector(s), sel, { timeout: 12000 }).catch(() => {});
  return { ms: Date.now() - t, onde: p.url().split("/").pop() };
};
let soltar; const preso = new Promise((r) => { soltar = r; });
await caso("travado", async (r) => { await preso; await r.fallback().catch(() => {}); }, async (p) => {
  for (const [pg, sel] of [["servicos.html", "#vtLocalBtn"], ["mensagens.html", "#listaConversas"], ["feed.html", "#comporAtalhos, #btnComporFeed"]]) {
    const r = await abre(p, pg, sel);
    ok(r.onde.startsWith(pg) && r.ms < 4000 && await p.evaluate(() => !!window.firebaseAuth?.currentUser), `Storage travado: ${pg} abre logado (${(r.ms / 1000).toFixed(1)} s, sem ir para o login)`);
  }
  ok(!(await p.evaluate(() => !!window.firebaseStorage)), "(o Storage ainda não tinha chegado)");
  soltar();
  ok(await p.waitForFunction(() => !!window.firebaseStorage, null, { timeout: 8000 }).then(() => true, () => false), "chegou atrasado: fica pronto sem recarregar a página");
});
await caso("bloqueado", (r) => r.abort(), async (p) => {
  const r = await abre(p, "configuracoes.html", "#cfgSair");
  ok(r.onde.startsWith("configuracoes.html"), "Storage bloqueado: a página abre do mesmo jeito");
});
{ // login de verdade pela tela, com o Storage travado
  const { browser, ctx } = await navegador({ mobile: true });
  await ctx.route(/firebase-storage\.js/, () => {});
  const p = await ctx.newPage(); await p.goto(BASE + "login.html", { waitUntil: "domcontentloaded" });
  await p.fill("input[autocomplete=username]", "ana@teste.com"); await p.fill("input[type=password]", "teste123"); await p.keyboard.press("Enter");
  ok(await p.waitForURL((u) => !/login\.html/.test(u.href), { timeout: 12000, waitUntil: "commit" }).then(() => true, () => false), "login pela tela entra com o Storage travado");
  await ctx.unrouteAll({ behavior: "ignoreErrors" });
  await browser.close();
}
console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo"); process.exit(falhas ? 1 : 0);
