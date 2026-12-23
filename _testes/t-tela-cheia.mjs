// Android 14+: ligação em tela cheia (push.js convidarTelaCheia + Configurações). App de mentira com o plugin HFNotif.
// Uso: emulador + seed.mjs → FIRESTORE_EMULATOR_HOST=127.0.0.1:8085 node t-tela-cheia.mjs
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };

const plugin = () => {
  if (window.top !== window) return;
  const L = {};
  localStorage.setItem("hf-push-convite-teste", "1");
  window.Capacitor = { isNativePlatform: () => true, Plugins: {
    TelaSegura: { ligar: async () => {}, pushPronto: async () => ({ pronto: true }) },
    HFNotif: {
      limpar: async () => {},
      estado: async () => { if (sessionStorage.getItem("hfErro") === "1") throw new Error("x"); return { nativo: 2, telaCheia: sessionStorage.getItem("tela") === "1" || sessionStorage.getItem("antigo") === "1" }; },
      ajusteTelaCheia: async () => { sessionStorage.setItem("abriuAjuste", String(Number(sessionStorage.getItem("abriuAjuste") || 0) + 1)); }
    },
    PushNotifications: {
      checkPermissions: async () => ({ receive: "granted" }), requestPermissions: async () => ({ receive: "granted" }),
      createChannel: async () => {}, register: async () => { setTimeout(() => (L.registration || []).forEach((f) => f({ value: "tok-android-" + "y".repeat(40) })), 50); },
      unregister: async () => {}, getDeliveredNotifications: async () => ({ notifications: [] }), removeAllDeliveredNotifications: async () => {},
      addListener: async (ev, f) => { (L[ev] ||= []).push(f); return { remove() {} }; }
    }
  } };
};
const limpar = async () => {
  await db.doc(`usuarios/${U.ana}`).update({ pushTokens: FieldValue.delete(), pushPref: FieldValue.delete() });
};

console.log("Convite ao entrar (Android 14 sem a permissão)");
await limpar();
let { browser, ctx } = await navegador({ convite: true, mobile: true });
await ctx.addInitScript(plugin);
let p = await entrar(ctx, "ana", "index.html");
const erros = []; p.on("pageerror", (x) => erros.push(x.message));
const cartao = await p.waitForSelector("#hfPushConvite.on", { timeout: 20000 }).catch(() => null);
ok(!!cartao, "cartão aparece depois de ligar as notificações");
ok(/Ligações em tela cheia/.test(await p.textContent("#hfPushConvite strong").catch(() => "")) && (await p.textContent("#hfPushConvite .sim").catch(() => "")) === "Permitir", "título e botão certos");
await p.tap("#hfPushConvite .sim"); await p.waitForTimeout(400);
ok(await p.evaluate(() => sessionStorage.getItem("abriuAjuste")) === "1", "Permitir abre o ajuste do Android");
ok(await p.isVisible("#hfPushConvite"), "cartão fica enquanto a pessoa não volta com a permissão");
// volta sem permitir: continua
await p.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))); await p.waitForTimeout(500);
ok(await p.isVisible("#hfPushConvite"), "voltou sem permitir: o cartão continua");
// volta com a permissão dada: some
await p.evaluate(() => { sessionStorage.setItem("tela", "1"); document.dispatchEvent(new Event("visibilitychange")); }); await p.waitForTimeout(800);
ok(!(await p.$("#hfPushConvite")), "voltou com a permissão: o cartão some");
const conv = await p.evaluate((u) => JSON.parse(localStorage.getItem("hf-telacheia-convite-" + u) || "{}"), U.ana);
ok(conv.n === 1, "conta a vez do convite");
await browser.close();

console.log("Agora não / 3 dias / já permitido / app antigo");
for (const [nome, prep, espera] of [
  ["recusou há pouco: não pergunta de novo", (u) => localStorage.setItem("hf-telacheia-convite-" + u, JSON.stringify({ n: 1, em: Date.now() })), false],
  ["3 vezes: não insiste mais", (u) => localStorage.setItem("hf-telacheia-convite-" + u, JSON.stringify({ n: 3, em: 0 })), false],
  ["já permitido (ou Android < 14): nada aparece", () => sessionStorage.setItem("tela", "1"), false],
  ["plugin com erro: nada aparece e sem erro na página", () => sessionStorage.setItem("hfErro", "1"), false],
  ["passaram 3 dias: pergunta de novo", (u) => localStorage.setItem("hf-telacheia-convite-" + u, JSON.stringify({ n: 1, em: Date.now() - 4 * 864e5 })), true]
]) {
  await limpar();
  ({ browser, ctx } = await navegador({ convite: true, mobile: true }));
  await ctx.addInitScript(plugin);
  await ctx.addInitScript({ content: `(${prep.toString()})(${JSON.stringify(U.ana)})` });
  p = await entrar(ctx, "ana", "index.html");
  const err = []; p.on("pageerror", (x) => err.push(x.message));
  const viu = await p.waitForSelector("#hfPushConvite.on", { timeout: espera ? 20000 : 11000 }).then(() => true).catch(() => false);
  ok(viu === espera && !err.length, nome + (err.length ? " · " + err[0] : ""));
  await browser.close();
}

console.log("Configurações");
await limpar();
({ browser, ctx } = await navegador({ convite: true, mobile: true }));
await ctx.addInitScript(plugin);
await ctx.addInitScript({ content: `localStorage.setItem("hf-telacheia-convite-${U.ana}", JSON.stringify({ n: 3, em: 0 }))` });
p = await entrar(ctx, "ana", "configuracoes.html");
await p.waitForSelector("[data-ir=notificacoes]"); await p.waitForTimeout(1200);
await p.tap("[data-ir=notificacoes]"); await p.tap("#cfgNotifNavegador"); await p.waitForTimeout(600);
ok(await p.isVisible("#pushTelaCheia"), "aparece \"Ligações em tela cheia\" quando não está permitido");
await p.tap("#pushTelaCheia"); await p.waitForTimeout(300);
ok(await p.evaluate(() => sessionStorage.getItem("abriuAjuste")) === "1", "tocar abre o ajuste");
await p.evaluate(() => { sessionStorage.setItem("tela", "1"); document.dispatchEvent(new Event("visibilitychange")); }); await p.waitForTimeout(600);
ok(!(await p.isVisible("#pushTelaCheia")), "voltou com a permissão: o aviso some");
await browser.close();
({ browser, ctx } = await navegador({ convite: true, mobile: true }));
p = await entrar(ctx, "ana", "configuracoes.html");
await p.waitForSelector("[data-ir=notificacoes]"); await p.waitForTimeout(1200);
await p.tap("[data-ir=notificacoes]"); await p.tap("#cfgNotifNavegador"); await p.waitForTimeout(600);
ok(!(await p.isVisible("#pushTelaCheia")), "no navegador (sem o app) o aviso não aparece");
await browser.close();
ok(!erros.length, "sem erros na página" + (erros.length ? ": " + erros[0] : ""));
await limpar();
