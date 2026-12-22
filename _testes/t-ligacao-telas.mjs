// Tela da ligação pelo site em telas diferentes (22/12/2026, prints do dono): a gavetinha aparece inteira em qualquer
// altura de tela; tocar na alça para abrir/fechar NÃO liga nenhum botão que fica embaixo do dedo (era o Alto-falante
// ligando sozinho); a minha imagem fica embaixo à direita, acima da gavetinha, sem tampar o nome.
// Uso: FUNCOES=1 ./emulador.sh && node seed.mjs && node t-ligacao-telas.mjs
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const limpar = async () => { for (const d of (await db.collection("chamadas").get()).docs) await d.ref.delete(); };
const esperar = async (fn, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn().catch(() => false)) return true; await new Promise((r) => setTimeout(r, 200)); } return false; };
await limpar();
const A = await navegador({ mobile: true, camera: true }), B = await navegador({ mobile: true, camera: true });
const ana = await entrar(A.ctx, "ana", "feed.html");
const bru = await entrar(B.ctx, "bruno", `mensagens.html?conversa=${U.conv}`);
const erros = []; ana.on("pageerror", (e) => erros.push(e.message));
await bru.waitForSelector("#btnVideo:not([hidden])", { timeout: 20000 });
await ana.waitForTimeout(3000);
await bru.click("#btnVideo");
ok(await esperar(async () => await ana.locator(".hfl .hfl-bt.atender").count() > 0), "Ana recebe a chamada de vídeo");
const t0 = Date.now();
await ana.click(".hfl .hfl-bt.atender");
ok(await esperar(async () => /^\d\d:\d\d$/.test(((await ana.textContent(".hfl-sit").catch(() => "")) || "").trim())), `conectou (${Date.now() - t0} ms depois de atender)`);

const estados = () => ana.locator(".hfl-linha .hfl-bt").evaluateAll((l) => l.map((b) => b.className).join("|"));
for (const [w, h] of [[390, 844], [360, 640], [360, 560], [320, 480], [412, 915]]) {
  await ana.setViewportSize({ width: w, height: h }); await ana.waitForTimeout(400);
  const g = await ana.locator(".hfl .hfl-bts.gav").boundingBox();
  ok(g && g.y >= 0 && g.y + g.height <= h + 1, `${w}×${h}: gavetinha inteira na tela (${g ? Math.round(g.y) + "–" + Math.round(g.y + g.height) : "sumiu"})`);
  const loc = await ana.locator(".hfl-local").boundingBox(), cab = await ana.locator(".hfl-cab b").boundingBox();
  if (loc && h >= 560) ok(loc.y > cab.y + cab.height && loc.y + loc.height <= g.y + 1 && loc.x + loc.width > w - 40, `${w}×${h}: minha imagem embaixo à direita, acima da gavetinha`);
}
await ana.setViewportSize({ width: 390, height: 844 }); await ana.waitForTimeout(400);
// Tocar na alça (toque de verdade): abre/fecha sem mexer em nenhum botão.
for (let i = 0; i < 4; i++) {
  const antes = await estados(), aberta = await ana.locator(".hfl-bts.gav").evaluate((g) => g.classList.contains("aberta"));
  const a = await ana.locator(".hfl-alca").boundingBox();
  await ana.touchscreen.tap(a.x + a.width / 2, a.y + a.height / 2); await ana.waitForTimeout(500);
  const depois = await estados(), agora = await ana.locator(".hfl-bts.gav").evaluate((g) => g.classList.contains("aberta"));
  ok(agora !== aberta && antes === depois, `toque ${i + 1} na alça ${agora ? "abre" : "fecha"} e não liga nenhum botão`);
}
// E os botões continuam funcionando com um toque normal.
const sil = ana.locator(".hfl-linha .hfl-bt").nth(1);
const b = await sil.boundingBox(); await ana.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
ok(await esperar(async () => /Mudo/.test(await sil.textContent()), 3000), "tocar em Silenciar ainda funciona");
await ana.screenshot({ path: "saida/ligacao-telas.png" });
ok(!erros.length, "sem erros " + erros.join(" | "));
await bru.locator(".hfl-bt.fim").first().click().catch(() => {});
await limpar(); await A.browser.close(); await B.browser.close();
