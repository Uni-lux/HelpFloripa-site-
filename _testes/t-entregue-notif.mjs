// ✓✓ entregue em qualquer página e notificação na tela pelo service worker (19/12/2026).
// Antes só a página de Mensagens marcava "entregue": quem estava no Diário, no Início ou numa vitrine aparecia como
// "Enviada" (✓) para quem mandou. E a notificação com a aba escondida usava `new Notification`, que o Chrome do Android
// recusa ("Illegal constructor"): caía num aviso dentro da página que ninguém via.
// Uso: node seed.mjs && node t-entregue-notif.mjs
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const esperar = async (fn, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn().catch(() => false)) return true; await new Promise((r) => setTimeout(r, 300)); } return false; };
const ref = db.doc(`conversas/${U.conv}`);
const ANA = U.ana, BRU = U.bruno;
const mandar = async (texto) => {
  await ref.collection("mensagens").add({ remetenteId: BRU, texto, criadoEm: FieldValue.serverTimestamp() });
  await ref.update({ ultimaMensagem: texto, ultimaMensagemRemetenteId: BRU, atualizadoEm: FieldValue.serverTimestamp() });
  return Date.now();
};
const entregue = async (desde) => { const d = (await ref.get()).data(); const t = d.entregueEm?.[ANA]?.toMillis?.() || 0; return t >= desde - 1500; };
for (const [pagina, nome] of [["feed.html", "Diário (rede.js)"], ["servicos.html", "vitrine (categoria.js)"]]) {
  const A = await navegador({ mobile: true });
  await A.ctx.grantPermissions(["notifications"]);
  await A.ctx.addInitScript(() => {
    window.__notif = [];
    if (navigator.serviceWorker) navigator.serviceWorker.getRegistration = async () => ({ showNotification: async (t, o) => { window.__notif.push([t, o]); } });
    window.Notification = class { static permission = "granted"; constructor() { throw new TypeError("Illegal constructor"); } };
  });
  const p = await entrar(A.ctx, "ana", pagina);
  const erros = []; p.on("pageerror", (e) => erros.push(e.message));
  await p.waitForTimeout(4000);
  await ref.update({ [`lidoEm.${ANA}`]: FieldValue.delete(), [`vistoEm.${ANA}`]: FieldValue.delete(), [`entregueEm.${ANA}`]: FieldValue.delete() }).catch(() => {});
  await p.waitForTimeout(1500);
  if (pagina === "feed.html") await p.evaluate(() => { Object.defineProperty(document, "hidden", { get: () => true, configurable: true }); });
  const desde = await mandar(`Oi da ${nome} ${Date.now()}`);
  ok(await esperar(() => entregue(desde)), `${nome}: a mensagem fica ✓✓ entregue com a Ana fora das Mensagens`);
  if (pagina === "feed.html") {
    ok(await esperar(() => p.evaluate(() => window.__notif.length > 0), 8000), "aba escondida: a notificação saiu pelo service worker (não pelo new Notification)");
    const n = await p.evaluate(() => window.__notif[0]);
    ok(n && /mensagens\.html\?conversa=/.test(n[1]?.data?.url || "") && /^msg-/.test(n[1]?.tag || ""), `tocar leva para a conversa (${n?.[1]?.data?.url})`);
    // a mesma mensagem não grava "entregue" de novo
    const antes = (await ref.get()).data().entregueEm?.[ANA]?.toMillis?.();
    await p.waitForTimeout(2500);
    ok((await ref.get()).data().entregueEm?.[ANA]?.toMillis?.() === antes, "não grava de novo para a mesma mensagem");
  }
  ok(!erros.length, `${nome}: sem erros ${erros.join(" | ")}`);
  await A.browser.close();
}
