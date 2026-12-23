// Arquivar conversa e aviso da mensagem na hora (23/12/2026, relatos do dono):
// 1) arquivar com a conversa aberta fecha e volta para a lista; o toque no aviso desfaz;
// 2) arquivada volta para a lista quando chega mensagem nova; silenciada continua guardada e não conta no número;
// 3) desarquivar a última não deixa a pessoa numa tela vazia;
// 4) o aviso no celular da outra pessoa é pedido por quem mandou e sai uma vez só; ninguém pede aviso de mensagem alheia;
// 5) notificação que chega antes da mensagem religa a conexão (e só nesse caso).
// Uso: FUNCOES=1 ./emulador.sh && node seed.mjs && node t-arquivar.mjs
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp, FieldValue } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const ate = async (fn, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await Promise.resolve(fn()).catch(() => false)) return true; await espera(150); } return false; };
const conv = U.conv, ref = db.doc(`conversas/${conv}`), marca = async (u) => (await ref.get()).get(`arquivadaPara.${u}`);
const chega = async (t) => { await ref.collection("mensagens").add({ remetenteId: U.bruno, texto: t, criadoEm: Timestamp.now() }); await ref.set({ ultimaMensagem: t, ultimaMensagemRemetenteId: U.bruno, atualizadoEm: Timestamp.now() }, { merge: true }); };
const zerar = () => ref.update({ [`arquivadaPara.${U.ana}`]: FieldValue.delete(), [`silenciadaPara.${U.ana}`]: FieldValue.delete() });
await ref.set({ participantes: conv.split("_"), arquivadaPara: {}, silenciadaPara: {} }, { merge: true }); await zerar(); await chega("oi, tudo bem?");
const A = await navegador({ mobile: true }), p = await entrar(A.ctx, "ana", "mensagens.html"); p.setDefaultTimeout(9000);
const erros = []; p.on("pageerror", (e) => erros.push(e.message));
await p.addStyleTag({ content: "#hfPushConvite{display:none!important}" });
const item = p.locator('.conv-item[data-outro="' + U.bruno + '"]');
await item.waitFor({ timeout: 20000 });
const abrir = async () => { await item.first().click(); await p.waitForSelector("body.chat-aberto"); await espera(900); };
const pelaMenu = async (rot) => { await p.click("#btnMenuConversa"); await p.locator(`.op-at[aria-label="${rot}"]`).click(); };

await abrir(); await pelaMenu("Arquivar conversa");
ok(await ate(() => p.evaluate(() => !document.body.classList.contains("chat-aberto"))), "1) arquivar com a conversa aberta fecha e volta para a lista");
ok(await ate(async () => await item.count() === 0), "1) ela some da lista");
ok(await ate(() => p.locator(".toast", { hasText: "desfazer" }).isVisible()), "1) aviso com desfazer");
await p.locator(".toast").click();
ok(await ate(async () => await item.count() === 1 && !(await marca(U.ana))), "1) desfazer traz de volta");
ok(await p.evaluate(() => !location.search.includes("conversa") && !history.state?.conversa), "1) o voltar do celular não reabre a conversa arquivada");
await espera(600);
await abrir(); await pelaMenu("Arquivar conversa"); await ate(async () => await item.count() === 0); await espera(800);
await chega("mensagem depois de arquivar");
ok(await ate(async () => await item.count() === 1), "2) mensagem nova: a arquivada volta para a lista");
ok(await item.first().evaluate((b) => b.classList.contains("nao-lida")), "2) e aparece como não lida");
await ref.update({ [`silenciadaPara.${U.ana}`]: true, [`arquivadaPara.${U.ana}`]: Timestamp.now() });
await ate(async () => await item.count() === 0); await chega("mensagem na silenciada"); await espera(1500);
ok(await item.count() === 0, "2) silenciada e arquivada continua guardada");
ok(await p.evaluate(async (d) => { const m = await import("./mensagens-novas.js?v=" + d.v); return !m.temNovas({ ultimaMensagemRemetenteId: "x", atualizadoEm: 9e12, arquivadaPara: { a: 5 }, silenciadaPara: { a: true } }, "a") && m.temNovas({ ultimaMensagemRemetenteId: "x", atualizadoEm: 9e12, arquivadaPara: { a: 5 } }, "a"); }, { v: 1 }), "2) o número do ícone não conta a silenciada arquivada");

await p.locator("#pillArquivadas").click(); await item.waitFor(); await abrir(); await pelaMenu("Desarquivar");
await espera(600); await p.evaluate(() => history.back()); await p.waitForFunction(() => !document.body.classList.contains("chat-aberto"));
ok(await ate(async () => await item.count() === 1 && !(await p.locator(".lista-vazia").count())), "3) desarquivar a última volta para a lista de todas");
await zerar();

// 4) aviso
await db.doc(`usuarios/${U.bruno}`).set({ pushTokens: [{ t: "token-de-teste-arquivar-123456789", em: Date.now(), tipo: "android", nativo: 2 }], pushPref: { ligado: true } }, { merge: true });
const avisos = async (t) => (await db.collection("push_teste").where("uid", "==", U.bruno).get()).docs.filter((d) => d.get("data.texto") === t).length;
await item.waitFor(); await abrir();
const t0 = "aviso já " + Date.now(); await p.fill("#texto", t0); await p.click("#btnEnviar");
ok(await ate(async () => await avisos(t0) >= 1), "4) o aviso sai"); await espera(4000);
ok(await avisos(t0) === 1, "4) e sai uma vez só (função e gatilho)");
const ultima = (await ref.collection("mensagens").orderBy("criadoEm", "desc").limit(1).get()).docs[0];
ok((await db.doc(`servidor_eventos/msg_${conv}_${ultima.id}`).get()).exists, "4) marca gravada");
const alheia = (await ref.collection("mensagens").where("remetenteId", "==", U.bruno).limit(1).get()).docs[0];
const pedir = (d) => p.evaluate(async (x) => { const m = await import("./funcoes.js?v=9"); try { return await m.chamarFuncao("ligacao", "mensagem", x, 15000); } catch (e) { return { erro: e.message }; } }, d);
ok(!!(await pedir({ conversa: conv, msg: alheia.id })).erro, "4) não dá para pedir o aviso da mensagem de outra pessoa");
ok(!!(await pedir({ conversa: "outra_pessoa", msg: "x" })).erro, "4) nem numa conversa que não é sua");
ok(!!(await pedir({ conversa: "../x", msg: "a/b" })).erro, "4) nem com endereço estranho");
ok((await pedir({ conversa: conv, msg: ultima.id })).avisou === false, "4) pedir de novo não repete");

// 5) conexão presa
await p.evaluate(() => { window.__relig = 0; window.__hfReconectar = () => { window.__relig++; return Promise.resolve(true); }; });
await espera(Math.max(0, 1)); await p.waitForFunction(() => performance.now() > 20000);
await chega("chegou junto"); await espera(500); await p.evaluate((c) => window.__hfChegouMsg(c), conv); await espera(2600);
ok(await p.evaluate(() => window.__relig) === 0, "5) mensagem já na tela: não religa");
await p.evaluate(() => window.__hfChegouMsg("conversa_que_nao_mudou")); await espera(2600);
ok(await p.evaluate(() => window.__relig) === 1, "5) notificação sem a mensagem: religa");
ok(!erros.length, "sem erros na página " + erros.join(" | "));
await A.b?.close?.(); await A.browser?.close?.(); process.exit();
