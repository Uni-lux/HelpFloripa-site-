// Notificações no APP DO ANDROID (app-android/, Capacitor): o site usa o plugin PushNotifications (aqui de mentira),
// pede a permissão, cria os canais, guarda o token com tipo "android"; o servidor manda no formato do Android
// (functions/push.js corpoAndroid, canal por categoria) e tocar na notificação abre a página (só páginas do site).
// Uso: FUNCOES=1 ./emulador.sh → node seed.mjs → FIRESTORE_EMULATOR_HOST=127.0.0.1:8085 node t-push-app.mjs
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp, FieldValue } from "firebase-admin/firestore";
import { navegador, entrar, BASE, USUARIOS as U } from "./nav.mjs";
import { corpoAndroid, separarTokens, montarAviso } from "../functions/push.js";
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const esperar = async (f, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const r = await f(); if (r) return r; await new Promise((x) => setTimeout(x, 300)); } return null; };
const avisosPara = async (uid, desde) => (await db.collection("push_teste").where("uid", "==", uid).get()).docs.map((d) => d.data()).filter((x) => x.em >= desde);

console.log("Conta");
const s = separarTokens([{ t: "w".repeat(30) }, { t: "a".repeat(30), tipo: "android" }, { t: "curto" }]);
ok(s.web.length === 1 && s.android.length === 1, "separa navegador × app (token curto fica de fora)");
const c = corpoAndroid(["x"], montarAviso("chamada", { nome: "Bruno", conversa: "a_b", id: "c1", modo: "video" }));
ok(c.notification.title === "Chamada de vídeo" && c.android.notification.channelId === "chamadas" && c.android.priority === "high" && c.android.ttl === 45000, "ligação: canal Ligações, prioridade alta, some em 45 s");
ok(corpoAndroid(["x"], montarAviso("seguidor", { nome: "Ana", uid: "u" })).android.notification.channelId === "geral", "seguidor: canal Avisos");

// Plugin de mentira (só na janela de cima, como no app).
const plugin = () => {
  if (window.top !== window) return;
  const L = {}; window.__L = L; window.__canais = [];
  window.__perm = sessionStorage.getItem("perm") || "prompt";
  window.Capacitor = { isNativePlatform: () => true, Plugins: { TelaSegura: { ligar: async () => {}, pushPronto: async () => ({ pronto: !window.__semFirebase }) }, PushNotifications: {
    checkPermissions: async () => ({ receive: window.__perm }),
    requestPermissions: async () => { window.__perm = window.__negar ? "denied" : "granted"; sessionStorage.setItem("perm", window.__perm); return { receive: window.__perm }; },
    createChannel: async (x) => { window.__canais.push(x.id); },
    register: async () => { window.__registrou = true; setTimeout(() => (L.registration || []).forEach((f) => f({ value: "tok-android-" + "x".repeat(40) })), 50); },
    unregister: async () => { window.__desregistrou = true; },
    getDeliveredNotifications: async () => ({ notifications: Array.from({ length: Number(sessionStorage.getItem("entregues") || 0) }, () => ({})) }),
    removeAllDeliveredNotifications: async () => { sessionStorage.setItem("limpou", "1"); sessionStorage.setItem("entregues", "0"); },
    addListener: async (ev, f) => { (L[ev] ||= []).push(f); return { remove() { L[ev] = L[ev].filter((y) => y !== f); } }; }
  } } };
};

console.log("Configurações no app");
await db.doc(`usuarios/${U.ana}`).update({ pushTokens: FieldValue.delete(), pushPref: FieldValue.delete() });
await db.doc(`push_estado/${U.ana}`).delete(); // limite de repetição de outra rodada
await db.doc(`relacoes/${U.hele}_${U.ana}`).delete();
const { browser, ctx } = await navegador({ mobile: true });
await ctx.addInitScript(plugin);
const p = await entrar(ctx, "ana", "configuracoes.html");
const erros = []; p.on("pageerror", (x) => erros.push(x.message));
await p.waitForSelector("[data-ir=notificacoes]"); await p.waitForTimeout(1500);
ok(/Toque para ligar/.test(await p.textContent("#cfgNotifTxt")), "no app aparece \"Toque para ligar\" (sem a chave do navegador)");
await p.tap("[data-ir=notificacoes]"); await p.tap("#cfgNotifNavegador"); await p.waitForTimeout(500);
await p.tap("label.push-este .switch");
const u1 = await esperar(async () => { const d = (await db.doc(`usuarios/${U.ana}`).get()).data(); return d.pushTokens?.length ? d : null; });
ok(u1?.pushTokens[0].tipo === "android" && u1.pushTokens[0].t.startsWith("tok-android-") && u1.pushTokens[0].app === "Android · app", "ligou: token do app guardado com tipo android");
ok(await p.locator("#pushEste").isChecked() && /Ligadas neste aparelho/.test(await p.textContent("#pushEsteTxt")), "mostra ligado");
ok((await p.evaluate(() => window.__canais)).join() === "mensagens,chamadas,geral", "criou os canais Mensagens, Ligações e Avisos");

console.log("Servidor");
await db.doc(`usuarios/${U.ana}`).update({ pushBadge: 0 });
let t0 = Date.now();
await db.doc(`relacoes/${U.hele}_${U.ana}`).set({ tipo: "seguir", seguidorId: U.hele, alvoId: U.ana, criadoEm: Timestamp.now() });
const seg = await esperar(async () => (await avisosPara(U.ana, t0)).find((x) => x.tipo === "seguidor"));
ok(seg?.alvo === "android" && seg.notification?.title === "Novo seguidor" && seg.android?.notification?.channelId === "geral" && seg.data?.url === `usuarios.html?perfil=${U.hele}`, "novo seguidor: vai no formato do Android, com o link");
ok(seg?.android?.notification?.icon === "ic_stat_hf", "com o ícone da ponte");
ok(seg?.android?.notification?.notificationCount === 1 && seg.data?.badge === "1", "número no ícone do app: 1 (" + seg?.android?.notification?.notificationCount + ")");
t0 = Date.now();
const cid = "pushapp_" + Date.now();
await db.doc(`chamadas/${cid}`).set({ de: U.bruno, para: U.ana, conv: [U.ana, U.bruno].sort().join("_"), tipo: "audio", status: "chamando", criadoEm: Timestamp.now() });
const lig = await esperar(async () => (await avisosPara(U.ana, t0)).find((x) => x.tipo === "chamada"));
ok(lig?.android?.notification?.channelId === "chamadas" && lig.android.priority === "high", "ligação tocando: canal Ligações, prioridade alta");
ok(!lig?.android?.notification?.notificationCount, "ligação tocando não conta no número do ícone");
// Desliga a ligação de teste (a tela de chamada cobriria o resto do teste).
await db.doc(`chamadas/${cid}`).update({ status: "cancelada", fimEm: Timestamp.now() });
const perd = await esperar(async () => (await avisosPara(U.ana, t0)).find((x) => x.tipo === "chamada_perdida"));
ok(perd?.android?.notification?.notificationCount === 2, "ligação perdida conta: número 2 (" + perd?.android?.notification?.notificationCount + ")");
ok((await db.doc(`usuarios/${U.ana}`).get()).get("pushBadge") === 2, "conta guarda o número (2)");
await p.evaluate(() => sessionStorage.setItem("entregues", "2"));
await p.waitForTimeout(1500);

console.log("Tocar na notificação");
await p.evaluate(() => (window.__L.pushNotificationActionPerformed || []).forEach((f) => f({ notification: { data: { url: "https://outro-site.com/x.html" } } })));
await p.waitForTimeout(800);
ok(/configuracoes\.html/.test(p.url()), "link de fora do site é ignorado");
await Promise.all([p.waitForURL(/notificacoes\.html/, { timeout: 10000 }).catch(() => {}),
  p.evaluate(() => (window.__L.pushNotificationActionPerformed || []).forEach((f) => f({ notification: { data: { url: "notificacoes.html" } } })))]);
ok(/notificacoes\.html/.test(p.url()), "tocar abre a página da notificação");
ok(await esperar(async () => (await db.doc(`usuarios/${U.ana}`).get()).get("pushBadge") === 0, 8000), "abrir o app zera o número do ícone");
ok(await p.evaluate(() => sessionStorage.getItem("limpou") === "1"), "e tira da gaveta do Android as notificações já vistas");

console.log("Desligar e bloqueio");
await p.goto(BASE + "configuracoes.html"); await p.waitForSelector("[data-ir=notificacoes]"); await p.waitForTimeout(1500);
await p.tap("[data-ir=notificacoes]"); await p.tap("#cfgNotifNavegador"); await p.waitForTimeout(500);
await p.tap("label.push-este .switch");
const u2 = await esperar(async () => { const d = (await db.doc(`usuarios/${U.ana}`).get()).data(); return !d.pushTokens?.length ? d : null; });
ok(!!u2 && await p.evaluate(() => window.__desregistrou === true), "desligou: tirou o token e desregistrou no Android");
// Desligou neste aparelho: não volta a ligar sozinho na próxima página (o convite liga quando a permissão já existe).
await p.goto(BASE + "notificacoes.html"); await p.waitForTimeout(7000);
ok(!(await db.doc(`usuarios/${U.ana}`).get()).data().pushTokens?.length, "desligado neste aparelho continua desligado");
// Ligar de novo e sair da conta: o aparelho sai da lista da conta; o app fica sabendo quem está entrado.
await p.goto(BASE + "configuracoes.html"); await p.waitForSelector("[data-ir=notificacoes]"); await p.waitForTimeout(1500);
await p.evaluate(() => { const P = window.Capacitor.Plugins; P.HFNotif = { sessao: async (x) => { sessionStorage.setItem("sessao", JSON.stringify(x)); }, limparVistas: async () => { sessionStorage.setItem("vistas", "1"); } }; });
await p.tap("[data-ir=notificacoes]"); await p.tap("#cfgNotifNavegador"); await p.waitForTimeout(500);
await p.tap("label.push-este .switch");
ok(await esperar(async () => (await db.doc(`usuarios/${U.ana}`).get()).data().pushTokens?.length === 1), "ligou de novo");
await p.evaluate(() => { sessionStorage.removeItem("limpou"); sessionStorage.setItem("entregues", "1"); document.dispatchEvent(new Event("visibilitychange")); });
ok(await esperar(() => p.evaluate(() => sessionStorage.getItem("vistas") === "1" && !sessionStorage.getItem("limpou")), 5000), "app novo: tira só as vistas (uma ligação tocando fica)");
await p.evaluate(() => document.getElementById("cfgSair").click());
await p.locator(".hf-confirma .sim").click();
await p.waitForURL(/login\.html/, { timeout: 20000 });
ok(!(await db.doc(`usuarios/${U.ana}`).get()).data().pushTokens?.length, "saiu da conta: este aparelho não recebe mais as notificações dela");
ok(/"logado":false/.test(await p.evaluate(() => sessionStorage.getItem("sessao") || "")), "o app fica sabendo que ninguém está entrado");
const B = await navegador({ mobile: true });
await B.ctx.addInitScript(plugin); await B.ctx.addInitScript(() => { window.__negar = true; });
const pb = await entrar(B.ctx, "bruno", "configuracoes.html");
await pb.waitForSelector("[data-ir=notificacoes]"); await pb.waitForTimeout(1500);
await pb.tap("[data-ir=notificacoes]"); await pb.tap("#cfgNotifNavegador"); await pb.waitForTimeout(500);
await pb.tap("label.push-este .switch"); await pb.waitForTimeout(1500);
ok(/Android/.test(await pb.textContent("#pushAvisoTxt")) && /configurações do Android/.test(await pb.textContent("#pushEsteTxt")), "negou: explica como liberar nas configurações do Android");
// App compilado sem o google-services.json: pedir as notificações fecharia o app; o site não chega a pedir.
const C = await navegador({ mobile: true });
await C.ctx.addInitScript(plugin); await C.ctx.addInitScript(() => { window.__semFirebase = true; sessionStorage.setItem("perm", "granted"); });
await db.doc(`usuarios/${U.bruno}`).update({ pushTokens: FieldValue.delete() });
const pc = await entrar(C.ctx, "bruno", "configuracoes.html");
await pc.waitForSelector("[data-ir=notificacoes]"); await pc.waitForTimeout(1500);
await pc.tap("[data-ir=notificacoes]"); await pc.tap("#cfgNotifNavegador"); await pc.waitForTimeout(500);
await pc.tap("label.push-este .switch"); await pc.waitForTimeout(2000);
const ub = (await db.doc(`usuarios/${U.bruno}`).get()).data();
ok(!(await pc.evaluate(() => window.__registrou)) && !(ub.pushTokens || []).length, "app sem o Firebase ligado: não pede o registro (o app fecharia) e não guarda token");
ok(/Atualize o app/.test(await pc.evaluate(() => document.body.innerText)), "e avisa para atualizar o app");
await C.browser.close();
ok(erros.length === 0, "sem erros na página" + (erros[0] ? " · " + erros[0] : ""));

await Promise.all([browser.close(), B.browser.close()]);
await db.doc(`relacoes/${U.hele}_${U.ana}`).delete(); await db.doc(`chamadas/${cid}`).delete();
console.log(process.exitCode ? "\nFalhou algo." : "\nTudo certo.");
