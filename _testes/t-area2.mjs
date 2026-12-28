// Início e as 6 vitrines no estilo do app (25/12/2026): barra de baixo, busca no topo, nada passando da tela, e as páginas
// abrindo com a conta do aparelho, sem esperar o Google (conta-na-hora.js).
// Uso: node t-area2.mjs [telas | conta]   (rodar seed.mjs antes)
import { initializeApp } from "firebase-admin/app"; import { getAuth } from "firebase-admin/auth";
import { navegador, entrar, BASE, USUARIOS as U } from "./nav.mjs";
process.env.FIREBASE_AUTH_EMULATOR_HOST ||= "127.0.0.1:9099";
initializeApp({ projectId: "demo-hf" });
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const so = process.argv[2];
const VITRINES = ["servicos", "delivery", "shopping", "imoveis", "saude", "automotivo"];

async function telas() {
  const B = await navegador({ mobile: true }), p = await entrar(B.ctx, "ana", "index.html"), erros = [];
  p.on("pageerror", (e) => erros.push(p.url().split("/").pop() + ": " + e.message));
  await p.setViewportSize({ width: 360, height: 740 });
  for (const pg of ["index", ...VITRINES]) {
    await p.goto(BASE + pg + ".html"); await p.waitForTimeout(1900);
    const r = await p.evaluate(() => {
      const v = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { l: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), b: Math.round(b.bottom) }; };
      const cortes = [...document.querySelectorAll(".chip, .classe-card strong, .classe-card small, .mob-chip, .lin strong, .anuncie strong")].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent.trim());
      return { larga: document.documentElement.scrollWidth, aba: v(".classes [aria-current=page]"), barra: v("#barraRede"), busca: v(".busca"), itens: document.querySelectorAll("#barraRede a").length, cortes,
        nota: /Exemplo de detalhamento/.test(document.body.innerHTML), vazio: document.querySelector(".vt-vazio strong")?.textContent || "" };
    });
    ok(r.larga <= 361 && r.itens === 6 && r.barra.b === 740 && !r.cortes.length && !r.nota && (pg === "index" || (r.aba.l >= 0 && r.aba.r <= 360 && r.busca.t < 60)), `${pg}: cabe na tela, barra embaixo${pg === "index" ? "" : ", busca no topo e a aba à vista"} (${JSON.stringify(r)})`);
    if (pg === "shopping" && r.vazio) ok(/produto|lojinha/i.test(r.vazio), "Shopping sem produto não fala em filtro: " + r.vazio);
  }
  await p.goto(BASE + "index.html"); await p.waitForTimeout(1500);
  ok(await p.locator("#secTop").isHidden(), "sem nenhuma nota, “Mais bem avaliados” não aparece");
  await p.mouse.wheel(0, 900); await p.waitForTimeout(700);
  ok(await p.evaluate(() => document.querySelector("#barraRede").getBoundingClientRect().bottom <= innerHeight + 1), "a barra fica parada ao descer");
  await p.mouse.wheel(0, -300); await p.waitForTimeout(700);
  ok(await p.evaluate(() => Math.round(document.querySelector("#barraRede").getBoundingClientRect().bottom) === innerHeight), "e volta ao subir");
  await p.locator("#comoFunciona summary").click(); ok(await p.locator("#comoFunciona .passo").first().isVisible(), "“Como funciona” abre ali mesmo");
  ok(!erros.length, "sem erro de código" + (erros.length ? ": " + erros.join(" | ") : ""));
  await B.browser.close();
}

async function conta() {
  const B = await navegador({ mobile: true, rede: true }), p = await entrar(B.ctx, "ana", "index.html"); await p.waitForTimeout(2500);
  let perguntas = 0;
  await B.ctx.route(/127\.0\.0\.1:9099.*(lookup|token)/, async (r) => { perguntas++; await new Promise((o) => setTimeout(o, 6000)); r.continue().catch(() => {}); });
  let t = Date.now(); await p.goto(BASE + "index.html"); await p.frameLocator("iframe[data-id=inicio]").locator("main .classes-grade").waitFor({ timeout: 9000 }).catch(() => {});
  ok(Date.now() - t < 3000, `Início aparece sem esperar a resposta sobre a conta (${Date.now() - t} ms, resposta em 6 s)`);
  t = Date.now(); await p.frameLocator("iframe[data-id=inicio]").locator("#barraRede [data-barra=perfil]").click();
  await p.waitForURL(/rede\.html\?aba=perfil/); const q = p.frameLocator("iframe[data-id=perfil]");
  await q.locator("#meuPerfil .pf-topo").first().waitFor({ timeout: 9000 }).catch(() => {});
  ok(Date.now() - t < 4500, `Início → Perfil direto na rede (${Date.now() - t} ms)`);
  await p.waitForTimeout(3500); ok(perguntas > 0, `a conta é conferida depois, por trás (${perguntas})`);
  await B.browser.close();
  // Conta bloqueada em outro lugar: sai sozinha.
  const C = await navegador({ mobile: true }), c = await entrar(C.ctx, "bruno", "index.html"); await c.waitForTimeout(2000);
  await getAuth().updateUser(U.bruno, { disabled: true });
  try { await c.goto(BASE + "index.html"); await c.waitForURL(/login\.html/, { timeout: 15000 }).catch(() => {}); ok(/login\.html/.test(c.url()), "conta bloqueada: sai e vai para o login"); }
  finally { await getAuth().updateUser(U.bruno, { disabled: false }); }
  // Sem conta: continua indo para o login.
  const D = await navegador({}), d = await D.ctx.newPage(); await d.goto(BASE + "servicos.html"); await d.waitForURL(/login\.html/, { timeout: 12000 }).catch(() => {}); ok(/login\.html/.test(d.url()), "sem conta: vai para o login");
  await C.browser.close(); await D.browser.close();
}
await Promise.all([!so || so === "telas" ? telas() : null, !so || so === "conta" ? conta() : null]);
