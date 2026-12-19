// App guardado no aparelho (16/12/2026): o service worker guarda o código inteiro das páginas principais, a cópia abre
// na hora, versão nova é baixada por trás e oferecida ("Nova versão · Atualizar"), e a tela sem internet é animada e
// funciona sem nada da rede. Uso: node t-app-guardado.mjs (seed.mjs antes)
process.env.PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS = "1";
import { navegador, entrar } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const B = "http://127.0.0.1:5057/";
const A = await navegador({ mobile: true, sw: true });
const erros = [];
const p = await entrar(A.ctx, "ana", "index.html");
p.on("pageerror", (e) => erros.push(e.message));
await p.waitForFunction(() => navigator.serviceWorker?.controller, null, { timeout: 15000 }).catch(() => {});
// guardar as páginas principais com o código delas
await p.evaluate(() => navigator.serviceWorker.controller.postMessage({ tipo: "hf-guardar-paginas", paginas: ["index.html", "rede.html", "feed.html", "mensagens.html", "servicos.html", "alertas.html"] }));
let n = 0;
for (let i = 0; i < 40; i++) { await p.waitForTimeout(1000); const m = await p.evaluate(async () => (await (await caches.open("hf-arq-1")).keys()).length); if (m === n && m > 60) break; n = m; }
const arq = await p.evaluate(async () => (await (await caches.open("hf-arq-1")).keys()).map((k) => k.url.replace(location.origin + "/", "")));
console.log("    arquivos guardados:", arq.length);
for (const f of ["feed.js", "rede.js", "stories.js", "mensagens-app.js", "alertas.js", "vitrine.js", "inicio.js", "rede-app.js"])
  ok(arq.some((u) => u.startsWith(f + "?")), `código guardado sem abrir a página: ${f}`);
ok(!arq.some((u) => u.startsWith("corretor/")), "dicionário do corretor fica para quando for usado");
// cópia abre na hora, mesmo com a rede lenta
await p.goto(B + "alertas.html"); await p.waitForTimeout(1500);
await A.ctx.route(/alertas\.html/, async (r) => { await new Promise((s) => setTimeout(s, 4000)); r.continue(); });
const t0 = Date.now();
await p.goto(B + "alertas.html", { waitUntil: "domcontentloaded" });
const t = Date.now() - t0;
ok(t < 1500, `página guardada abre na hora com a rede lenta (${t} ms; antes esperava até 2,5 s)`);
await A.ctx.unroute(/alertas\.html/);
// versão nova: a cópia é diferente do servidor → aviso "Nova versão"
await p.evaluate(async () => {
  const c = await caches.open("hf-pag-1"); const k = (await c.keys()).find((x) => /\/index\.html$/.test(x.url));
  const r = await c.match(k); const tx = (await r.text()).replace("</body>", "<!-- versão velha --></body>");
  // cópia velha de verdade: o resumo guardado com ela é o da versão velha (não bate com o índice conferido)
  const h = new Headers(r.headers); h.set("x-hf-hash", "velha0000000");
  await c.put(k, new Response(tx, { headers: h })); sessionStorage.removeItem("hf-versao-avisada");
});
await p.goto(B + "index.html");
await p.waitForSelector("#hfSemInternetV.on", { timeout: 15000 }).catch(() => {});
ok(await p.evaluate(() => /Nova versão/.test(document.querySelector("#hfSemInternetV")?.innerText || "")), "site atualizado: aviso Nova versão · Atualizar");
const novo = await p.evaluate(async () => { const c = await caches.open("hf-pag-1"); const k = (await c.keys()).find((x) => /\/index\.html$/.test(x.url)); return !/versão velha/.test(await (await c.match(k)).text()); });
ok(novo, "a cópia já foi trocada pela versão nova (a próxima abertura vem nova)");
// tocar em "Atualizar" recarrega e a página que abre é a nova (sem a marca da velha)
await p.evaluate(() => { window.__antes = 1; });
await p.locator("#hfSemInternetV .nv-sim").click();
await p.waitForFunction(() => !window.__antes && document.readyState !== "loading", null, { timeout: 15000 }).catch(() => {});
await p.waitForTimeout(800);
ok(await p.evaluate(() => !window.__antes && !document.documentElement.outerHTML.includes("versão velha") && !document.querySelector("#hfSemInternetV")),
  "Atualizar: recarrega já com a versão nova e o aviso não volta");
// sem internet: o aviso de manutenção sai e fica só a pílula
await A.ctx.setOffline(true);
await p.evaluate(() => dispatchEvent(new Event("offline")));
await p.waitForTimeout(500);
ok(await p.evaluate(() => { const m = document.querySelector(".hfman"); return document.documentElement.classList.contains("hf-sem-net") && (!m || getComputedStyle(m).display === "none"); }), "sem internet: aviso de manutenção não fica embaixo da pílula");
// tela sem internet: animação anda, sem nenhuma imagem da rede, também com as animações desligadas
await p.emulateMedia({ reducedMotion: "reduce" });
await p.goto(B + "pagina-que-nunca-abri.html").catch(() => {});
await p.waitForTimeout(3200);
const o = await p.evaluate(() => ({
  tela: /Você está sem internet/.test(document.body.innerText),
  letras: [...document.querySelectorAll("#nome span")].every((s) => +s.style.opacity > 0.99),
  ponte: /linear-gradient/.test(document.querySelector("#ponte").style.maskImage || document.querySelector("#ponte").style.webkitMaskImage || ""),
  conteudo: +getComputedStyle(document.getElementById("conteudo")).opacity > 0.99,
  rede: performance.getEntriesByType("resource").filter((r) => !/^data:/.test(r.name)).map((r) => r.name)
}));
ok(o.tela && o.letras && o.ponte && o.conteudo, "tela sem internet: nome, ponte e texto aparecem animados (animações do celular desligadas)");
ok(o.rede.length === 0, `tela sem internet não precisa de nada da rede (${o.rede.join(", ") || "nada"})`);
await p.screenshot({ path: "saida/offline-anim.png" });
await A.ctx.setOffline(false);
ok(!erros.length, "sem erros na página " + erros.slice(0, 2).join(" | "));
await A.browser.close();
