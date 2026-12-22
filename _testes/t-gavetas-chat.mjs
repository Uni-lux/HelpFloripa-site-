// Anexar e menu ⋮ da conversa em gavetas (22/12/2026): cabem na tela, acompanham o dedo, voltar fecha só elas, o painel de
// emojis não fica por baixo e cada opção abre. No computador o ⋮ continua um menu ao lado do botão.
// Uso: node seed.mjs && node t-gavetas-chat.mjs
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const N = await navegador({ mobile: true }); const erros = [];
const p = await entrar(N.ctx, "ana", `mensagens.html?conversa=${U.conv}`); p.on("pageerror", (e) => erros.push(e.message));
await p.waitForFunction(() => document.getElementById("carregandoApp")?.hidden); await p.waitForTimeout(2500);
const esp = (n) => p.waitForTimeout(n), gav = p.locator(".pv-fundo:not([data-sem-voltar]) .pv-gaveta");
const cdp = await N.ctx.newCDPSession(p);
const arrastar = async (x, y, dy, passos = 8, ms = 25) => { const t = (type, yy) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y: yy }] }); await t("touchStart", y); for (let i = 1; i <= passos; i++) { await t("touchMove", y + (dy * i) / passos); await esp(ms); } await t("touchEnd"); await esp(500); };
for (const [w, h] of [[360, 640], [390, 844]]) {
  await p.setViewportSize({ width: w, height: h });
  for (const [bt, nome] of [["#btnAnexar", "Anexar"], ["#btnMenuConversa", "Menu"]]) {
    await p.locator(bt).tap(); await esp(1500);
    const m = await p.evaluate(() => { const g = document.querySelector(".pv-fundo.on .pv-gaveta"), c = g.querySelector(".pv-corpo"); const r = g.getBoundingClientRect(); return { topo: r.top, base: r.bottom, h: innerHeight, vaza: c.scrollWidth - c.clientWidth, miudo: [...c.querySelectorAll("button")].filter((b) => b.offsetHeight < 44).length }; });
    ok(m.topo >= 0 && m.base <= m.h + 1 && m.vaza <= 0 && !m.miudo, `${nome} em ${w}×${h}: cabe, não vaza para o lado e os toques são grandes ${JSON.stringify(m)}`);
    await p.screenshot({ path: `saida/gav-${nome}-${w}.png` });
    await p.goBack(); await esp(500);
    ok(await p.locator(".pv-fundo").count() === 0 && p.url().includes("conversa="), `${nome}: voltar fecha só a gaveta`);
  }
}
await p.locator("#btnEmoji").tap(); await esp(500); await p.locator("#btnMenuConversa").tap(); await esp(500);
ok(!(await p.evaluate(() => document.getElementById("painelEmoji").classList.contains("aberto"))) && await gav.count() === 1, "painel de emojis aberto: fecha, e o menu fica");
const b = await gav.boundingBox();
await arrastar(150, b.y + 90, 50, 8, 60); ok(await gav.count() === 1 && await p.evaluate(() => !document.querySelector(".pv-gaveta").style.transform), "arrastar pouco: volta ao lugar");
await arrastar(150, b.y + 90, 180); ok(await p.locator(".pv-fundo").count() === 0 && await p.evaluate(() => document.body.classList.contains("chat-aberto")), "arrastar para baixo fecha e a conversa continua");
const abrirMenu = async (rot, cls = ".op-lin") => { await p.locator("#btnMenuConversa").tap(); await esp(500); await gav.locator(cls, { hasText: rot }).first().tap(); await esp(1300); };
const conv = async () => (await db.doc(`conversas/${U.conv}`).get()).data();
await abrirMenu("Silenciar", ".op-at"); ok((await conv()).silenciadaPara?.[U.ana] === true, "Silenciar vale");
await p.locator("#btnMenuConversa").tap(); await esp(500); ok(await gav.locator(".op-at", { hasText: "Reativar" }).count() === 1, "e o botão vira Reativar"); await gav.locator(".op-at", { hasText: "Reativar" }).tap(); await esp(1000);
await abrirMenu("Classificar"); ok(await gav.locator(".op-lin").count() > 4, "Classificar abre as classes"); await p.screenshot({ path: "saida/gav-classificar.png" });
await gav.locator(".op-lin", { hasText: "Delivery" }).tap(); await esp(1500); ok((await db.doc(`usuarios/${U.ana}`).get()).data().classConversas?.[U.conv]?.t === "delivery", "classificou como Delivery");
await abrirMenu("Respostas"); await p.screenshot({ path: "saida/gav-respostas.png" }); await gav.locator(".op-lin").last().tap(); await esp(1500);
ok(await p.evaluate(() => document.getElementById("painelConfig").classList.contains("aberto") && !document.getElementById("rrBox").hidden), "Criar/gerenciar respostas abre e fica aberto");
await p.goBack(); await esp(400); await p.goBack(); await esp(700);
await abrirMenu("Pesquisar", ".op-at"); ok(await p.locator("#buscaChat").isVisible(), "Pesquisar abre a busca");
ok(!erros.length, "sem erros " + erros.join(" | "));
await N.browser.close();
const D = await navegador(); const d = await entrar(D.ctx, "ana", `mensagens.html?conversa=${U.conv}`);
await d.waitForFunction(() => document.getElementById("carregandoApp")?.hidden); await d.waitForTimeout(2000);
await d.click("#btnMenuConversa"); await d.waitForTimeout(400); await d.screenshot({ path: "saida/gav-menu-pc.png" });
ok(await d.locator("#menuMsg").isVisible() && await d.locator("#menuMsg button", { hasText: "Fechar conversa" }).count() === 1, "computador: menu ao lado do botão");
await d.locator("#menuMsg button", { hasText: "Pix" }).click(); await d.waitForTimeout(1500); ok(await d.locator(".pv-fundo.on .pv-btn").count() > 0, "computador: Pix abre"); await d.screenshot({ path: "saida/gav-pix-pc.png" });
await D.browser.close(); process.exit();
