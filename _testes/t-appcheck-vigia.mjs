// Vigia do App Check (app-check-vigia.js + função appCheckFalha): sem a prova do site o aparelho avisa a equipe; com o
// Exigir ligado recarrega 1 vez e depois mostra "Atualize o app"; o painel mostra as falhas. Precisa de FUNCOES=1 ./emulador.sh.
// O Google (reCAPTCHA) não é alcançável daqui: a falha é simulada com window.__hfTesteAppCheck.
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
import { navegador, entrar, BASE, USUARIOS as U } from "./nav.mjs";
import { initializeApp } from "firebase-admin/app"; import { getFirestore } from "firebase-admin/firestore";
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
let falhas = 0;
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) falhas++; };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const dia = new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10);
await db.doc(`servidor_appcheck/${dia}`).delete();

async function abrir(teste, pagina = "ajuda.html") {
  const { browser, ctx } = await navegador({ mobile: true });
  await ctx.addInitScript((t) => { window.__hfTesteAppCheck = t; }, teste);
  const page = await ctx.newPage();
  let cargas = 0; page.on("load", () => cargas++);
  page.on("pageerror", (e) => console.log("[pageerror]", e.message));
  await page.goto(BASE + pagina);
  return { browser, ctx, page, cargas: () => cargas };
}

// 1) Exigir desligado: nada muda para a pessoa, só o aviso para a equipe.
{
  const { browser, page, cargas } = await abrir({ falhar: "recaptcha-error", exigido: false });
  await espera(4500);
  ok(cargas() === 1, "Exigir desligado: a página não recarrega");
  ok(!(await page.locator("#hfAcAviso").count()), "Exigir desligado: sem aviso na tela");
  const d = (await db.doc(`servidor_appcheck/${dia}`).get()).data() || {};
  ok(d.total === 1 && d.motivos?.["recaptcha-error"] === 1 && d.paginas?.ajuda === 1 && d.semConta === 1, "a falha foi contada no servidor (motivo, página, sem conta)");
  await page.reload(); await espera(4000);
  const d2 = (await db.doc(`servidor_appcheck/${dia}`).get()).data() || {};
  ok(d2.total === 1, "a mesma sessão não conta de novo");
  await browser.close();
}
// 2) Sem dizer se exige: o vigia pergunta ao banco (que aqui não exige) e não recarrega.
{
  const { browser, page, cargas } = await abrir({ falhar: "tempo" });
  await espera(4500);
  ok(cargas() === 1 && !(await page.locator("#hfAcAviso").count()), "banco sem Exigir (descoberto sozinho): nada muda na tela");
  await browser.close();
}
// 3) Exigir ligado: recarrega 1 vez sozinho e, se ainda falhar, mostra "Atualize o app".
{
  const { browser, page, cargas } = await abrir({ falhar: "recaptcha-error", exigido: true });
  await page.waitForSelector("#hfAcAviso", { timeout: 15000 }).catch(() => {});
  ok(cargas() === 2, "Exigir ligado: recarregou sozinho uma vez (" + cargas() + " cargas)");
  ok(await page.locator("#hfAcAviso").isVisible(), "depois da 2ª falha aparece o aviso");
  ok(/Atualize o app/.test(await page.locator("#hfAcAviso").innerText()), "o aviso diz \"Atualize o app\"");
  await espera(1500);
  ok(cargas() === 2, "não fica recarregando sem parar");
  await page.locator("#hfAcAviso [data-ac=fechar]").click();
  ok(!(await page.locator("#hfAcAviso").count()), "\"Agora não\" fecha o aviso");
  // Funcionando de novo: a marca da recarga sai e a próxima falha volta a recarregar 1 vez.
  await page.addInitScript(() => { window.__hfTesteAppCheck = { falhar: "", exigido: true }; });
  await page.reload(); await espera(2500);
  ok((await page.evaluate(() => sessionStorage.getItem("hf-ac-recarregou"))) === null, "quando a prova volta a funcionar, a marca da recarga sai");
  await browser.close();
}
// 4) Com a conta entrada e "Atualizar".
{
  const { browser, ctx } = await navegador({ mobile: true });
  const page = await entrar(ctx, "ana", null);
  await page.evaluate(() => sessionStorage.setItem("hf-ac-recarregou", "1"));
  await ctx.addInitScript(() => { window.__hfTesteAppCheck = { falhar: "fetch-status-error", exigido: true }; });
  let cargas = 0; page.on("load", () => cargas++);
  await page.goto(BASE + "index.html");
  await page.waitForSelector("#hfAcAviso", { timeout: 15000 });
  await espera(3500);
  await page.locator("#hfAcAviso [data-ac=atualizar]").click();
  await page.waitForLoadState("load"); await espera(500);
  ok(cargas >= 2, "\"Atualizar\" recarrega a página");
  const d = (await db.doc(`servidor_appcheck/${dia}`).get()).data() || {};
  ok(d.comConta >= 1 && d.motivos?.["fetch-status-error"] >= 1, "falha com a conta entrada contada como \"com conta\"");
  // Quem não é da equipe não vê os números.
  const r = await page.evaluate(async () => { try { const m = await import("./funcoes.js?v=3"); await m.chamarFuncao("appCheckFalha", "ver"); return "leu"; } catch (e) { return e.code; } });
  ok(r === "permission-denied", "quem não é da equipe não vê as falhas (" + r + ")");
  await browser.close();
}
// 5) Painel: a equipe vê as falhas na Visão geral.
{
  const { browser, ctx } = await navegador({ mobile: false });
  const page = await entrar(ctx, "admin", "admin.html");
  const bloco = page.locator(".ad-bloco", { hasText: "App Check" });
  await bloco.waitFor({ timeout: 30000 }).catch(() => {});
  ok(await bloco.count() === 1, "painel: bloco do App Check na Visão geral");
  await page.waitForFunction(() => /Falhas \(7 dias\)/.test(document.querySelector(".ad-ac")?.innerText || ""), null, { timeout: 20000 }).catch(() => {});
  const txt = await bloco.innerText().catch(() => "");
  ok(/Falhas \(7 dias\)/.test(txt) && /reCAPTCHA bloqueado/.test(txt) && /ajuda/.test(txt), "painel: números, motivo e página");
  await page.screenshot({ path: "saida/appcheck-painel.png", fullPage: false });
  await browser.close();
}
console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
