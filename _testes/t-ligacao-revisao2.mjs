// 2ª revisão das ligações (19/12/2026): relógio do aparelho adiantado, chamada "fantasma" de quem caiu, fim avisado
// pelo canal direto, câmera depois de virar com falha, microfone que parou, resposta rápida sem conversa e ligar sem
// internet ou com internet fraca. Cada caso falhava no código de antes.
// Uso: FUNCOES=1 ./emulador.sh (ou ./emulador.sh) && node seed.mjs && node t-ligacao-revisao2.mjs
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const limpar = async () => { for (const d of (await db.collection("chamadas").get()).docs) await d.ref.delete(); };
await limpar();
const esperar = async (fn, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn().catch(() => false)) return true; await new Promise((r) => setTimeout(r, 200)); } return false; };
const ultima = async () => (await db.collection("chamadas").orderBy("criadoEm", "desc").limit(1).get()).docs[0];
const A = await navegador({ mobile: true, camera: true }), B = await navegador({ mobile: true, camera: true });
// O relógio do celular da Ana está 2 minutos adiantado.
await A.ctx.addInitScript(() => { const o = Date.now; Date.now = () => o() + 120000; });
const ana = await entrar(A.ctx, "ana", "feed.html");
const bru = await entrar(B.ctx, "bruno", `mensagens.html?conversa=${U.conv}`);
const erros = []; ana.on("pageerror", (e) => erros.push("ana: " + e.message)); bru.on("pageerror", (e) => erros.push("bruno: " + e.message));
await bru.waitForSelector("#btnLigar:not([hidden])", { timeout: 20000 });
await ana.waitForTimeout(3000);
const sit = (p) => p.textContent(".hfl-sit").catch(() => "");
const conectados = () => esperar(async () => /^\d\d:\d\d$/.test(((await sit(bru)) || "").trim()) && /^\d\d:\d\d$/.test(((await sit(ana)) || "").trim()), 20000);

// 1) Relógio adiantado: a ligação toca (antes nunca tocava com 45 s ou mais de diferença) e não para em 3 s.
await bru.click("#btnLigar");
ok(await esperar(async () => await ana.locator(".hfl .hfl-bt.atender").count() > 0), "relógio 2 min adiantado: a ligação toca");
await ana.waitForTimeout(6000);
ok(await ana.locator(".hfl .hfl-bt.atender").count() > 0, "e continua tocando depois de 6 s");

// 2) Fim pelo canal direto: Bruno sem conexão com o banco encerra e a tela da Ana fecha na hora.
await ana.click(".hfl .hfl-bt.atender");
ok(await conectados(), "atendeu e conectou");
await bru.evaluate(async () => { const f = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js"); await f.disableNetwork(window.firebaseDb); });
await bru.locator(".hfl-bt", { hasText: "Encerrar" }).click();
ok(await esperar(async () => (await bru.locator(".hfl").count()) === 0, 2000), "a tela de quem encerrou fecha na hora (sem esperar o banco)");
ok(await esperar(async () => (await ana.locator(".hfl").count()) === 0, 4000), "a outra pessoa sai da ligação na hora, mesmo sem o fim chegar pelo banco");
ok(((await ultima())?.data() || {}).status === "aceita", "(o fim de Bruno ainda não chegou ao banco)");
await bru.evaluate(async () => { const f = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js"); await f.enableNetwork(window.firebaseDb); });
ok(await esperar(async () => ((await ultima())?.data() || {}).status === "encerrada", 10000), "quando a internet volta, o fim é gravado");
await limpar(); await bru.waitForTimeout(1500);

// 3) Câmera: virar falhou duas vezes (a câmera parou) e depois "Câmera" liga de novo.
await bru.click("#btnVideo");
ok(await esperar(async () => await ana.locator(".hfl .hfl-bt.atender").count() > 0), "chamada de vídeo toca");
await ana.click(".hfl .hfl-bt.atender");
ok(await conectados(), "chamada de vídeo conectou");
await bru.evaluate(() => { const g = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); let n = 2;
  navigator.mediaDevices.getUserMedia = (c) => (c?.video && !c.audio && n-- > 0 ? Promise.reject(new DOMException("ocupada", "NotReadableError")) : g(c)); });
await bru.locator(".hfl-bt", { hasText: "Virar" }).click();
ok(await esperar(async () => !(await bru.locator(".hfl-bt", { hasText: "Virar" }).isVisible())), "virar falhou: a câmera fica desligada");
await bru.locator(".hfl-bt[aria-label='Ligar a câmera']").click();
ok(await esperar(async () => (await bru.locator(".hfl-bt.on[aria-label='Desligar a câmera']").count()) === 1, 8000), "tocar em Câmera liga a câmera de novo (antes a câmera parada ficava na frente)");

// 4) Microfone parou (fone desconectou): pede de novo e troca na conexão.
const trilhaMic = () => bru.evaluate(() => { const v = document.querySelector(".hfl-local"); const t = v?.srcObject?.getAudioTracks?.()[0]; return t ? t.id + "|" + t.readyState : ""; });
const antes = await trilhaMic();
await bru.evaluate(() => { const t = document.querySelector(".hfl-local").srcObject.getAudioTracks()[0]; t.stop(); t.dispatchEvent(new Event("ended")); });
ok(await esperar(async () => { const d = await trilhaMic(); return d && d !== antes && d.endsWith("|live"); }, 8000), "microfone que parou é trocado por um novo, ligado");
await bru.locator(".hfl-bt", { hasText: "Encerrar" }).click();
ok(await esperar(async () => (await ana.locator(".hfl").count()) === 0, 8000), "encerrou");
await limpar(); await bru.waitForTimeout(1500);

// 5) Resposta rápida numa ligação sem conversa do site (chat da equipe): não diz "mensagem enviada".
await db.collection("chamadas").add({ de: U.bruno, para: U.ana, conv: "sem_conversa", tipo: "audio", status: "chamando", oferta: { type: "offer", sdp: "v=0" }, criadoEm: FieldValue.serverTimestamp() });
ok(await esperar(async () => await ana.locator(".hfl .hfl-rapido").count() > 0), "chamada sem conversa toca");
await ana.locator(".hfl-rapido", { hasText: "Mensagem" }).click();
await ana.locator(".hfl-msgs button").first().click();
ok(await esperar(async () => /deu para mandar/.test(await sit(ana)), 8000), "avisa que não deu para mandar a mensagem: " + (await sit(ana)));
ok(((await ultima())?.data() || {}).status === "chamando", "e a ligação continua (não é recusada)");
await ana.locator(".hfl .hfl-bt.fim").click();
await limpar(); await ana.waitForTimeout(1500);

// 6) Chamada "fantasma": quem ligou caiu sem desligar. Quem recebe para de tocar em 45 s e grava "perdida"
//    (antes a chamada ficava "chamando" e voltava a tocar em outra página).
await db.collection("chamadas").add({ de: U.bruno, para: U.ana, conv: U.conv, tipo: "audio", status: "chamando", oferta: { type: "offer", sdp: "v=0" }, criadoEm: FieldValue.serverTimestamp() });
ok(await esperar(async () => await ana.locator(".hfl .hfl-bt.atender").count() > 0), "chamada de quem caiu toca");
ok(await esperar(async () => ((await ultima())?.data() || {}).status === "perdida", 55000), "depois de 45 s grava \"perdida\"");
ok((await ultima()).data().encerradaPor === U.ana, "gravada por quem recebeu");
ok(await ana.locator(".hfl").count() === 0, "e a tela fecha");
await limpar();

// 7) Quem liga vê o fim gravado pelo outro lado ("perdida").
await bru.click("#btnLigar");
ok(await esperar(async () => !!(await ultima())), "ligação criada");
const id = (await ultima()).id;
await db.doc(`chamadas/${id}`).update({ status: "perdida", fimEm: FieldValue.serverTimestamp(), encerradaPor: U.ana });
ok(await esperar(async () => (await bru.locator(".hfl").count()) === 0, 6000), "quem ligou para de chamar quando o outro lado grava \"perdida\"");
ok(await esperar(async () => /Sem resposta/.test(await bru.locator(".chamada-msg").last().textContent().catch(() => ""))), "cartão no chat: \"Sem resposta\"");
await limpar(); await bru.waitForTimeout(1000);

// 8) Sem internet: avisa na hora.
await B.ctx.setOffline(true);
await bru.click("#btnLigar");
ok(await esperar(async () => /Sem internet/.test(await bru.textContent(".toast").catch(() => "")), 5000), "sem internet: avisa em vez de ficar chamando");
ok(await bru.locator(".hfl").count() === 0, "nenhuma tela de chamada aberta");
await B.ctx.setOffline(false); await bru.waitForTimeout(1500);

// 9) Internet fraca (o banco não responde): desiste em 15 s e nada sai depois, quando a internet volta.
const quantas = async () => (await db.collection("chamadas").count().get()).data().count, nAntes = await quantas();
await bru.route(/127\.0\.0\.1:8085/, () => {}); // os pedidos ficam sem resposta nenhuma
await bru.click("#btnLigar");
ok(await esperar(async () => /fraca demais/.test(await bru.textContent(".toast").catch(() => "")), 22000), "banco sem resposta: desiste com aviso em até 15 s");
ok(await bru.locator(".hfl").count() === 0, "a tela de chamada fecha");
await bru.unroute(/127\.0\.0\.1:8085/); await bru.waitForTimeout(5000);
// (o pedido que estava no ar pode chegar ao banco quando a internet volta: aí já sai cancelado)
ok(await quantas() === nAntes || await esperar(async () => ((await ultima())?.data() || {}).status === "cancelada", 5000), "a internet voltou e nenhuma ligação fica chamando");
ok(await ana.locator(".hfl").count() === 0, "e não toca para a outra pessoa");

ok(!erros.length, "sem erros: " + erros.join(" | "));
await A.browser.close(); await B.browser.close();
