// Configurações do Mensagens "travando" (23/12/2026, relato do dono): "Editar perfil" trocava a aba Mensagens pelo Perfil e o voltar
// caía em outra aba com o painel aberto por trás. Partes: editar | aba | silenciar (e "app" depois = dentro do app).
// Uso: node seed.mjs && node t-config-travada.mjs editar [app]
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const w = (ms) => new Promise((r) => setTimeout(r, ms));
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const esperar = async (fn, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn().catch(() => false)) return true; await w(100); } return false; };
process.on("uncaughtException", (e) => { console.log("  ✘", String(e.message).split("\n")[0]); process.exit(1); });
const [, , parte = "editar", app] = process.argv;

if (parte === "silenciar") {
  // "Mensagem" na tela de chamada do app abre a conversa com &silenciar=ID: a página não toca nem recusa a ligação.
  process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
  const { initializeApp } = await import("firebase-admin/app"), { getFirestore, FieldValue } = await import("firebase-admin/firestore");
  initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
  const A = await navegador({ mobile: true });
  const conv = [U.ana, U.bruno].sort().join("_"), c = db.collection("chamadas").doc(), d = db.collection("chamadas").doc();
  const nova = { de: U.bruno, para: U.ana, conv, tipo: "video", status: "chamando", oferta: { type: "offer", sdp: "x" }, criadoEm: FieldValue.serverTimestamp() };
  await c.set(nova);
  const p = await entrar(A.ctx, "ana", `mensagens.html?conversa=${conv}&silenciar=${c.id}`);
  ok(await esperar(() => p.evaluate(() => document.body.classList.contains("chat-aberto"))), "a conversa abre");
  await w(5000);
  ok(await p.locator(".hfl").count() === 0 && (await c.get()).get("status") === "chamando", "a ligação não aparece por cima da conversa nem é recusada");
  await d.set({ ...nova, criadoEm: FieldValue.serverTimestamp() });
  ok(await esperar(async () => await p.locator(".hfl").count() === 1), "outra ligação depois toca normal");
  await c.update({ status: "cancelada" }); await d.update({ status: "cancelada" });
  await A.browser.close(); process.exit();
}

const A = await navegador({ mobile: true, rede: true });
if (app) await A.ctx.addInitScript(() => { if (top === window) window.Capacitor = { isNativePlatform: () => true, Plugins: {} }; });
const p = await entrar(A.ctx, "ana", "rede.html?aba=perfil"); p.setDefaultTimeout(6000);
const F = (n) => p.frames().find((f) => f.parentFrame() && new URL(f.url(), "http://x").pathname.includes(n));
await esperar(async () => F("mensagens") && F("mural") && F("feed") && await F("mensagens").locator("#listaConversas .conv-item").count() > 1, 40000);
const m = F("mensagens");
const est = async () => ({ aba: await p.evaluate(() => window.__hfShell.atual), pag: await m.evaluate(() => location.pathname.slice(1)), cfg: await m.evaluate(() => !!document.getElementById("painelConfig")?.classList.contains("aberto")), tit: await m.evaluate(() => document.getElementById("cfgTitulo")?.textContent) });
const seta = () => m.locator("#painelConfig [data-fechar-painel]").click();
const igual = async (q, t) => { await esperar(async () => { const e = await est(); return Object.keys(q).every((k) => e[k] === q[k]); }, 9000); await w(700); const e = await est(); ok(Object.keys(q).every((k) => e[k] === q[k]), `${t} ${JSON.stringify(e)}`); };
await p.evaluate(() => window.__hfShell.ir("mensagens")); await w(400);
await m.locator("#btnConfig").click(); await w(400);
if (parte === "editar") {
  for (const modo of ["X", "voltar do celular"]) {
    await m.locator('[data-conta="editar"]').click(); await esperar(async () => F("configuracoes"));
    ok(await esperar(() => F("configuracoes").locator("#folhaEditar.aberta").isVisible(), 15000), "Editar perfil abre ali mesmo"); await w(600);
    if (modo === "X") await F("configuracoes").locator("#folhaEditar [data-fechar]").first().click(); else await p.evaluate(() => history.back());
    await igual({ aba: "mensagens", pag: "mensagens.html", cfg: true, tit: "Configurações das mensagens" }, `fechar (${modo}) volta para as Configurações`);
  }
  await m.locator('[data-cfg-pag="privacidade"]').click(); await w(300);
  await seta(); await igual({ aba: "mensagens", cfg: true, tit: "Configurações das mensagens" }, "uma página e a seta: volta ao menu");
  await seta(); await igual({ aba: "mensagens", cfg: false, pag: "mensagens.html" }, "a seta fecha com UM toque e fica no Mensagens");
}
if (parte === "aba") {
  await p.evaluate(() => window.__hfShell.ir("perfil")); await w(400); await p.evaluate(() => window.__hfShell.ir("mensagens")); await w(400);
  await seta(); await igual({ aba: "mensagens", cfg: false }, "saiu da aba com o painel aberto e voltou: a seta fecha com UM toque");
  await m.locator("#btnConfig").click(); await m.locator('[data-cfg-pag="aparencia"]').click(); await w(200);
  await m.evaluate(() => { const b = document.querySelector("#painelConfig [data-fechar-painel]"); b.click(); b.click(); });
  await igual({ aba: "mensagens", cfg: false }, "dois toques seguidos na seta: fecha tudo e fica no Mensagens");
  await m.locator("#btnConfig").click(); await w(300); await p.evaluate(() => window.__hfShell.ir("perfil")); await w(300); await p.evaluate(() => window.__hfShell.ir("mensagens")); await w(300);
  await p.evaluate(() => history.back());
  await igual({ aba: "mensagens", cfg: false }, "voltar do celular: fecha o painel sem trocar de aba");
  await m.locator("#btnConfig").click(); await w(300); await igual({ aba: "mensagens", cfg: true, tit: "Configurações das mensagens" }, "abre de novo normal");
}
await A.browser.close();
