// Notas sem internet, barra de baixo que não recarrega a aba e ícone de internet embaixo (19/12/2026, pedido dele).
// Uso: PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS=1 node t-notas-offline.mjs (rodar seed.mjs antes)
process.env.PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS = "1";
import { navegador, entrar } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const erros = [];
const A = await navegador({ mobile: true, sw: true });
const p = await entrar(A.ctx, "ana", "mensagens.html");
p.on("pageerror", (e) => erros.push(e.message));
await p.waitForFunction(() => navigator.serviceWorker?.controller, null, { timeout: 15000 }).catch(() => {});
// 1) Notas com a foto própria
await p.goto("http://127.0.0.1:5057/mensagens.html");
await p.waitForSelector("#convNotas", { timeout: 20000 });
const av = await p.evaluate(() => { const a = document.querySelector("#convNotas .notas-av"); return { bg: getComputedStyle(a).backgroundImage, svg: !!a.querySelector("svg") }; });
ok(/notas-avatar\.webp/.test(av.bg) && !av.svg, "Notas com foto de perfil própria na lista");
ok(await p.evaluate(async () => (await fetch("notas-avatar.webp?v=1")).ok), "imagem da foto das Notas existe");
// 2) Notas: abre online uma vez (guarda a página) e cria uma nota
await p.goto("http://127.0.0.1:5057/mensagens.html?notas=1");
const fr = () => p.frameLocator("#quadroMinhasNotas");
await fr().locator("#ntNova").waitFor({ timeout: 20000 }); await p.waitForTimeout(800);
await fr().locator("#ntNova").click(); await fr().locator(".nt-op", { hasText: "Nota completa" }).click(); await fr().locator("#edTexto").fill("Nota feita com internet"); await fr().locator(".nt-ed [data-fechar]").first().click();
await fr().locator(".nt-card", { hasText: "Nota feita com internet" }).waitFor({ timeout: 8000 });
await p.waitForTimeout(2500);
// 3) Sem internet: recarrega e as notas aparecem, criar/fixar funciona
await A.ctx.setOffline(true);
await p.goto("http://127.0.0.1:5057/mensagens.html?notas=1").catch(() => {});
const temCard = await fr().locator(".nt-card", { hasText: "Nota feita com internet" }).waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
const txt = await fr().locator("body").innerText().catch(() => "");
ok(temCard, "sem internet: as notas abrem do aparelho");
ok(!/client is offline|Failed to get/i.test(txt), "sem internet: nenhum erro em inglês");
await fr().locator("#ntNova").click(); await fr().locator(".nt-op", { hasText: "Nota completa" }).click(); await fr().locator("#edTexto").fill("Nota feita sem internet"); await fr().locator(".nt-ed [data-fechar]").first().click();
ok(await fr().locator(".nt-card", { hasText: "Nota feita sem internet" }).waitFor({ timeout: 6000 }).then(() => true).catch(() => false), "sem internet: criar nota funciona");
const pil = await p.evaluate(() => { const el = document.querySelector("#hfSemInternet"); const r = el?.getBoundingClientRect(); return el && { on: el.classList.contains("on"), top: r.top, h: innerHeight }; });
ok(pil && pil.on && pil.top > pil.h - 160, "ícone de sem internet embaixo, acima da barra (" + JSON.stringify(pil) + ")");
await p.waitForTimeout(3000);
ok(await p.evaluate(() => document.querySelector("#hfSemInternet")?.classList.contains("on")), "ícone continua enquanto não há internet");
// 4) Internet volta: a nota feita sem internet vai para a conta e o ícone some
await A.ctx.setOffline(false);
await p.evaluate(() => { dispatchEvent(new Event("online")); document.getElementById("quadroMinhasNotas").contentWindow.dispatchEvent(new Event("online")); });
await p.waitForTimeout(2500);
ok(await p.evaluate(() => !document.querySelector("#hfSemInternet")?.classList.contains("on")), "internet voltou: o ícone some");
const naConta = await p.frameLocator("#quadroMinhasNotas").locator("body").evaluate(async () => {
  const { getDocs, collection } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");
  for (let i = 0; i < 20; i++) {
    const s = await getDocs(collection(window.firebaseDb, "notas", window.firebaseAuth.currentUser.uid, "itens")).catch(() => null);
    if (s && s.docs.some((d) => /sem internet/.test(d.data().texto + d.data().titulo))) return true;
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
});
ok(naConta, "internet voltou: a nota feita sem internet foi para a conta");
// 5) Barra de baixo: tocar na aba atual não recarrega (só sobe ao topo)
await p.goto("http://127.0.0.1:5057/mural.html");
await p.waitForSelector("#barraRede a[aria-current=page]", { timeout: 20000 });
await p.evaluate(() => { window.__marca = 1; scrollTo(0, 600); });
await p.locator("#barraRede a[aria-current=page]").click();
await p.waitForTimeout(1200);
ok(await p.evaluate(() => window.__marca === 1), "tocar na aba atual não recarrega a página");
ok(await p.evaluate(() => scrollY < 50), "tocar na aba atual sobe para o começo");
// Dentro da rede (rede.html): a aba atual também não recarrega
const B = await navegador({ mobile: true, rede: true });
const q = await entrar(B.ctx, "ana", "rede.html?aba=comunidade");
await q.waitForTimeout(4000);
const mural = q.frames().find((f) => /mural\.html/.test(f.url()));
if (mural) {
  await mural.waitForSelector("#barraRede a[aria-current=page]", { timeout: 20000 }).catch(() => {});
  await mural.evaluate(() => { window.__marca = 2; });
  await mural.locator("#barraRede a[aria-current=page]").click();
  await q.waitForTimeout(1500);
  const m2 = q.frames().find((f) => /mural\.html/.test(f.url()));
  ok(await m2?.evaluate(() => window.__marca === 2).catch(() => false), "na rede: tocar na aba atual não recarrega o quadro");
} else ok(false, "na rede: quadro da Comunidade não abriu");
ok(!erros.length, "sem erros na página" + (erros.length ? `: ${erros.join(" | ")}` : ""));
await A.browser.close(); await B.browser.close();
