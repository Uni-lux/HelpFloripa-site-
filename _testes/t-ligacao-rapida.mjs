// Ligação mais rápida e sem som trocado (20/12/2026, vídeos do dono comparando com o WhatsApp):
// - a notificação da ligação sai uma vez só: quem liga chama a função "ligacao" na hora e o gatilho do banco fica de reserva;
// - "Atender" abre a página leve ligacao.html, que atende sozinha (sem passar pelo Início/lista) e, no fim, vai para a conversa;
// - quem atendeu pela notificação não ouve bipe nenhum; no app, o toque é o do celular (HFNotif.toque), não o bipe do site;
// - o vigia da conversa não religa a internet quando a leitura de conferência só fica sem resposta (causava "lags").
// Uso: FUNCOES=1 ./emulador.sh && node seed.mjs && node t-ligacao-rapida.mjs
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const limpar = async () => { for (const d of (await db.collection("chamadas").get()).docs) await d.ref.delete(); };
const esperar = async (fn, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn().catch(() => false)) return true; await new Promise((r) => setTimeout(r, 200)); } return false; };
const ultima = async () => (await db.collection("chamadas").orderBy("criadoEm", "desc").limit(1).get()).docs[0];
await limpar();
// Ana com um aparelho do app novo (para o servidor gravar o aviso em push_teste).
const refAna = db.doc(`usuarios/${U.ana}`);
const antesTokens = (await refAna.get()).get("pushTokens") || null;
await refAna.set({ pushTokens: [{ t: "token-de-teste-ligacao-rapida-123456", em: Date.now(), tipo: "android", nativo: 2 }], pushPref: { ligado: true } }, { merge: true });

// App de mentira na Ana: o plugin HFNotif anota os pedidos de toque; o bipe do site (oscilador) é contado.
const appFalso = () => {
  window.__toques = []; window.__bipes = 0; window.__servico = []; window.__ouvintes = {};
  window.Capacitor = { isNativePlatform: () => true, Plugins: { HFNotif: {
    emLigacao: async (o) => { window.__servico.push(o); return { ok: true }; },
    addListener: (nome, f) => { (window.__ouvintes[nome] ||= []).push(f); return { remove() {} }; },
    toque: async (o) => { window.__toques.push(!!o.tocar); }, limpar: async () => {}, conversa: async () => {}, sessao: async () => {},
    estado: async () => ({ nativo: 2, telaCheia: true }) } } };
  const AC = window.AudioContext;
  if (AC) window.AudioContext = class extends AC { createOscillator() { window.__bipes++; return super.createOscillator(); } };
};
const A = await navegador({ mobile: true, camera: true }), B = await navegador({ mobile: true, camera: true });
await A.ctx.addInitScript(appFalso);
const bru = await entrar(B.ctx, "bruno", `mensagens.html?conversa=${U.conv}`);
const ana = await entrar(A.ctx, "ana", "feed.html");
const erros = []; ana.on("pageerror", (e) => erros.push("ana: " + e.message)); bru.on("pageerror", (e) => erros.push("bruno: " + e.message));
await bru.waitForSelector("#btnLigar:not([hidden])", { timeout: 20000 });
await ana.waitForTimeout(3000);

// 1) Ana com o app aberto: toca o toque do celular (HFNotif.toque), nunca o bipe do site.
await db.collection("push_teste").where("uid", "==", U.ana).get().then((s) => Promise.all(s.docs.map((d) => d.ref.delete())));
await bru.click("#btnLigar");
ok(await esperar(async () => await ana.locator(".hfl .hfl-bt.atender").count() > 0), "a ligação toca na Ana");
ok(await esperar(() => ana.evaluate(() => window.__toques[0] === true), 4000), "no app, toca o toque do próprio celular (HFNotif.toque)");
ok(await ana.evaluate(() => window.__bipes === 0), "e o bipe do site NÃO toca (parecia o 'chamando…' de quem liga)");
const idLig = (await ultima()).id;
// aviso uma vez só (a função "ligacao" de quem ligou + o gatilho de reserva)
await ana.waitForTimeout(5000);
const avisos = (await db.collection("push_teste").where("uid", "==", U.ana).get()).docs.filter((d) => d.get("tipo") === "chamada" && d.get("data")?.chamada === idLig);
ok(avisos.length === 1, `a notificação da ligação sai uma vez só (${avisos.length})`);
ok((await db.doc(`servidor_eventos/ligacao_${idLig}`).get()).exists, "marca do aviso gravada (o gatilho de reserva não repete)");
await ana.click(".hfl .hfl-bt.fim");
ok(await esperar(() => ana.evaluate(() => window.__toques.at(-1) === false), 4000), "recusou: o toque para");
await ana.waitForTimeout(1500); await limpar();

// 2) Função "ligacao": só quem ligou pode pedir o aviso.
const token = await ana.evaluate(() => window.firebaseAuth.currentUser.getIdToken());
const chamar = (dados) => fetch("http://127.0.0.1:5001/demo-hf/southamerica-east1/ligacao", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + token }, body: JSON.stringify({ data: dados }) }).then((r) => r.json());
const falsa = db.collection("chamadas").doc();
await falsa.set({ de: U.bruno, para: U.ana, conv: U.conv, tipo: "audio", status: "cancelada", criadoEm: new Date() });
ok((await chamar({ acao: "avisar", id: falsa.id })).error?.status === "PERMISSION_DENIED", "outra pessoa não pede o aviso de uma ligação que não é dela");
ok((await chamar({ acao: "avisar", id: "../x" })).error?.status === "INVALID_ARGUMENT", "id estranho é recusado");
ok((await chamar({ acao: "aquecer" })).result?.ok === true, "aquecer responde na hora");
await falsa.delete();

// 3) Atender pela notificação: ligacao.html atende sozinha, sem bipe e sem toque; no fim vai para a conversa.
const aba2 = await A.ctx.newPage(); aba2.on("pageerror", (e) => erros.push("ana2: " + e.message));
await ana.goto(ana.url().replace(/[^/]*$/, "") + "termos.html"); // a outra página da Ana não fica ouvindo chamadas
await bru.click("#btnLigar");
ok(await esperar(async () => (await ultima())?.get("status") === "chamando"), "Bruno liga de novo");
const id2 = (await ultima()).id;
const t0 = Date.now();
await aba2.goto(ana.url().replace(/[^/]*$/, "") + `ligacao.html?atender=${id2}&conversa=${U.conv}`);
ok(await aba2.locator("#lgTitulo").isVisible(), "a página da ligação aparece na hora (escura, 'Conectando…')");
ok(await esperar(async () => (await ultima())?.get("status") === "aceita", 15000), `atendeu sozinha (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
ok(await aba2.evaluate(() => window.__bipes === 0 && !window.__toques.includes(true)), "nenhum bipe nem toque depois de atender pela notificação");
ok(!/mensagens\.html/.test(aba2.url()), "não passou pela página de mensagens antes da ligação");
ok(await esperar(() => aba2.evaluate(() => window.__servico.some((x) => x.ativo && x.desde > 0)), 15000), "conectou: a notificação 'ligação em andamento' mostra o tempo correndo");
ok(await aba2.evaluate(() => window.__servico.some((x) => x.ativo && /Bruno/.test(x.nome))), "com o nome de quem ligou");
await bru.waitForTimeout(1000);
await bru.locator(".hfl-bt", { hasText: "Encerrar" }).click();
ok(await esperar(async () => /mensagens\.html\?conversa=/.test(aba2.url()), 8000), "a ligação acabou: vai para a conversa");
await limpar();

// 3b) Encerrar pela notificação da ligação em andamento (o app avisa o site pelo evento "ligacao").
await bru.waitForTimeout(1500);
const ana3 = await A.ctx.newPage(); ana3.on("pageerror", (e) => erros.push("ana3: " + e.message));
await ana3.goto(ana.url().replace(/[^/]*$/, "") + "feed.html");
await aba2.goto(ana.url().replace(/[^/]*$/, "") + "termos.html");
await ana3.waitForTimeout(3500);
await bru.click("#btnLigar");
ok(await esperar(async () => await ana3.locator(".hfl .hfl-bt.atender").count() > 0), "toca de novo na Ana (página aberta)");
await ana3.click(".hfl .hfl-bt.atender");
ok(await esperar(() => ana3.evaluate(() => window.__servico.some((x) => x.ativo))), "atendeu: a notificação de ligação em andamento liga");
await ana3.waitForTimeout(2500);
await ana3.evaluate(() => (window.top.__ouvintes.ligacao || []).forEach((f) => f({ acao: "encerrar" })));
ok(await esperar(async () => ["encerrada"].includes((await ultima())?.get("status"))), "Encerrar na notificação encerra a ligação");
ok(await esperar(() => ana3.evaluate(() => window.__servico.at(-1)?.ativo === false)), "e a notificação some");
await limpar(); await ana3.waitForTimeout(1500);

// 3c) Atender pela notificação com a página antiga do app ainda aberta (no fundo): ela NÃO recusa ao sair.
await bru.click("#btnLigar");
ok(await esperar(async () => await ana3.locator(".hfl .hfl-bt.atender").count() > 0), "toca na página aberta (app no fundo)");
const id3 = (await ultima()).id;
await ana3.goto(ana.url().replace(/[^/]*$/, "") + `ligacao.html?atender=${id3}&conversa=${U.conv}`);
ok(await esperar(async () => (await ultima())?.get("status") === "aceita", 15000), "trocou para a página da ligação e atendeu (antes a página antiga recusava ao sair)");
await bru.waitForTimeout(1000);
await bru.locator(".hfl-bt", { hasText: "Encerrar" }).click();
await limpar(); await ana3.close();

// 3d) Ninguém atende e o aparelho de quem ligou "some" (app no fundo, congelado): o servidor grava "perdida" em 46 s.
const sem = db.collection("chamadas").doc();
await db.doc(`servidor_eventos/ligacao_${sem.id}`).delete().catch(() => {});
await sem.set({ de: U.bruno, para: U.ana, conv: U.conv, tipo: "audio", status: "chamando", criadoEm: new Date() });
ok(await esperar(async () => (await sem.get()).get("status") === "perdida", 75000), "sem resposta: o servidor encerra a chamada como perdida (não fica chamando para sempre)");
ok((await sem.get()).get("encerradaPor") === "servidor", "encerrada pelo servidor");
await sem.delete();

// 4) Atender uma ligação que já terminou: avisa e vai para a conversa.
const velha = db.collection("chamadas").doc();
await velha.set({ de: U.bruno, para: U.ana, conv: U.conv, tipo: "audio", status: "cancelada", criadoEm: new Date() });
await aba2.goto(ana.url().replace(/[^/]*$/, "") + `ligacao.html?atender=${velha.id}&conversa=${U.conv}`);
ok(await esperar(async () => /terminou/.test(await aba2.textContent("#lgTitulo").catch(() => ""))), "chamada que já acabou: 'A chamada já terminou'");
ok(await esperar(async () => /mensagens\.html\?conversa=/.test(aba2.url()), 6000), "e leva para a conversa");
await velha.delete();

// 5) Vigia da conversa: leitura sem resposta não derruba a internet do Firebase (antes religava a cada 30 s na rede).
const C = await navegador({ mobile: true, rede: true });
const rede = await entrar(C.ctx, "ana", "rede.html?aba=mensagens");
await rede.waitForTimeout(8000);
let fr = rede.frames().find((x) => /mensagens\.html/.test(x.url()));
await fr.evaluate((c) => { location.href = "mensagens.html?conversa=" + c; }, U.conv);
await rede.waitForTimeout(5000);
fr = rede.frames().find((x) => /mensagens\.html/.test(x.url()));
const motivo = await fr.evaluate(async () => { let m = ""; const o = window.__hfReconectar; window.__hfReconectar = (x) => { m = x; }; await window.__hfConferirConversa(); window.__hfReconectar = o; return m; });
ok(motivo === "", `na rede, o vigia não religa a conexão à toa (${motivo || "não religou"})`);
await C.browser.close();

ok(!erros.length, "sem erros na página " + erros.join(" | "));
await refAna.set({ pushTokens: antesTokens }, { merge: true });
await A.browser.close(); await B.browser.close();
