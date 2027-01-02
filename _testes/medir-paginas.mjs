// Mede quando cada página fica pronta, com o banco atrasado de propósito. Uso: node medir-paginas.mjs <conta> <página>... (ATRASO=350)
// Saída: 1ª visita | reabrindo = ms até sumir o último "Carregando"/esqueleto e ms da última mudança no texto; e as mudanças da 2ª visita.
import { navegador, entrar, BASE, USUARIOS as U } from "./nav.mjs";
const w = (ms) => new Promise((r) => setTimeout(r, ms)), D = Number(process.env.ATRASO || 350), [conta, ...pags] = process.argv.slice(2);
const { browser, ctx } = await navegador({ mobile: true });
await ctx.route(/127\.0\.0\.1:(8085|9099|5001)/, async (r) => { await w(D); r.continue().catch(() => {}); });
await ctx.addInitScript(() => {
  let ult = ""; window.__m = [];
  const ver = () => {
    const b = document.body;
    if (b && getComputedStyle(document.documentElement).visibility !== "hidden") {
      const t = b.innerText.replace(/\s+/g, " ").trim(), sk = [...document.querySelectorAll("[class*=esqueleto],[class*=skeleton],.sk")].filter((x) => x.getClientRects().length).length, k = t + "|" + sk;
      if (k !== ult) { let i = 0; while (i < k.length && k[i] === ult[i]) i++; window.__m.push([Math.round(performance.now()), /carregando|aguarde/i.test(t) || sk ? 1 : 0, t.length, k.slice(i, i + 60)]); ult = k; }
    }
    requestAnimationFrame(ver);
  }; requestAnimationFrame(ver);
});
const p = await entrar(ctx, conta, "index.html"); await w(1200);
for (const q of pags) {
  const pag = q.replace(/\{(\w+)\}/g, (_, k) => U[k]), r = [];
  for (const v of [1, 2]) { await p.goto("about:blank"); await p.goto(BASE + pag).catch(() => {}); await w(v === 1 ? 5500 : 4500); r.push(await p.evaluate(() => window.__m).catch(() => [])); }
  const res = (l) => { const c = l.findLast((x) => x[1]), i = l.indexOf(c); return `pronta ${c ? l[i + 1]?.[0] ?? "NUNCA" : l[0]?.[0]} · última ${l.at(-1)?.[0]}`; };
  console.log(`## ${conta} ${q} | 1ª: ${res(r[0])} | reabrindo: ${res(r[1])}`); for (const x of r[1].slice(-5)) console.log("     ", x.join(" ").slice(0, 110));
}
await browser.close(); process.exit();
