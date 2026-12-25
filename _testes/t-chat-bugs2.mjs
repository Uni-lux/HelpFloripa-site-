// Chat, 2ª varredura (22/12/2026). Partes (cada uma falhava no código de antes, menos onde diz "confere"):
// 1) conversa apagada contava como não lida; 2) conversa com 150+ mensagens: a nova não contava no botão de descer;
// 3) dois toques em "Confirmar pedido" pulavam uma etapa; 4) bloqueio feito em outra tela não aparecia no chat aberto;
// 5) áudio continuava tocando com a conversa fechada / sem controle depois de uma reação; 6) busca: sem acento não achava,
// achava pela hora, e não procurava nas antigas; 7) menu da mensagem fechava quando o teclado descia; 8) internet falhando
// ao abrir conversa por outra página dava "sem permissão"; 9) gaveta (confere).
// Uso: node seed.mjs && node t-chat-bugs2.mjs [partes] (6 · 2 · 3,4 · 5,7 · 8,9 podem rodar juntas; 1 sozinha)
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { navegador, entrar, BASE, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const arg = process.argv[2] || "", so = arg ? new Set(arg.split(",")) : null, faz = (n) => !so || so.has(String(n));
const X = "pessoaYteste" + (arg || "todas").replace(/\D/g, "x"), AX = [U.ana, X].sort().join("_");
const espera = (ms) => new Promise((r) => setTimeout(r, ms)), refC = db.doc(`conversas/${AX}`), msg = (id) => refC.collection("mensagens").doc(id);
const T0 = Date.now() - 260 * 60000;
const wav = () => { const n = 8000 * 12, b = Buffer.alloc(44 + n, 128); b.write("RIFF", 0); b.writeUInt32LE(36 + n, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(8000, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write("data", 36); b.writeUInt32LE(n, 40); return "data:audio/wav;base64," + b.toString("base64"); };
const limpar = async () => { await db.recursiveDelete(refC); await db.doc(`perfis_publicos/${X}`).delete(); await db.doc(`bloqueios/${U.ana}_${X}`).delete(); };
await limpar();
await db.doc(`perfis_publicos/${X}`).set({ nome: "José " + X, nickname: "zeca" + arg.replace(/\D/g, ""), criadoEm: Timestamp.now() });
{ let l = db.batch(); for (let i = 0; i < 250; i++) l.set(msg(`m${String(i).padStart(4, "0")}`), { remetenteId: i % 2 ? X : U.ana, texto: i === 5 ? "o orçamento do telhado" : `linha ${i}`, criadoEm: Timestamp.fromMillis(T0 + i * 60000) }); await l.commit(); }
const chega = async (id, dados, resumo = "nova") => { await msg(id).set({ remetenteId: X, texto: "", criadoEm: Timestamp.now(), ...dados }); await refC.set({ ultimaMensagem: resumo, ultimaMensagemRemetenteId: X, atualizadoEm: Timestamp.now() }, { merge: true }); };
await refC.set({ participantes: [U.ana, X].sort(), criadoEm: Timestamp.fromMillis(T0), atualizadoEm: Timestamp.fromMillis(T0 + 249 * 60000), ultimaMensagem: "linha 249", ultimaMensagemRemetenteId: X, lidoEm: { [U.ana]: Timestamp.fromMillis(T0) }, falaram: { [U.ana]: true, [X]: true } });
if (faz(1)) await refC.set({ ocultaPara: { [U.ana]: Timestamp.now() } }, { merge: true });

const A = await navegador({ mobile: true });
const p = await entrar(A.ctx, "ana", "mensagens.html"); p.setDefaultTimeout(8000);
const erros = []; p.on("pageerror", (e) => erros.push(e.message));
await p.evaluate(() => { const a = window.Audio; window.__audios = []; window.Audio = function (u) { const x = new a(u); window.__audios.push(x); return x; }; });
await p.waitForSelector("#listaConversas .conv-item", { timeout: 15000 }); await espera(1500);
const item = () => p.locator(".conv-item", { hasText: X }).first();
const abrir = async () => { await item().tap(); await p.waitForSelector("body.chat-aberto .linha-msg"); await espera(1200); };
const sair = async () => { await p.locator("#btnFecharConversa").tap(); await p.waitForFunction(() => !document.body.classList.contains("chat-aberto")); await espera(300); };

if (faz(1)) {
  const antes = await p.title();
  await refC.set({ ocultaPara: {} }, { mergeFields: ["ocultaPara"] }); await espera(1500);
  const n = (t) => Number((/\((\d+)\)/.exec(t) || [])[1] || 0), t2 = await p.title();
  ok(n(t2) === n(antes) + 1, `1) conversa apagada só para mim não conta como não lida no título (“${antes}” → visível: “${t2}”)`);
}
if (faz(6)) {
  await p.locator("#buscaConversas").fill("jose"); await espera(400);
  ok(await item().count() === 1, "6) procurar “jose” na lista acha “José”"); await p.locator("#buscaConversas").fill(""); await espera(300);
  await abrir(); await p.evaluate(() => document.getElementById("btnBuscarNaConversa").click()); const c = () => p.locator("#buscaChatContador").textContent();
  await p.locator("#buscaChatInput").fill(":"); await espera(400);
  ok(/^0/.test(await c()), `6) a busca não procura na hora da mensagem (“${await c()}”)`);
  await p.locator("#buscaChatInput").fill("orcamento"); await espera(400); await p.locator("#buscaAnterior").tap(); await espera(4500);
  ok(/^1 de 1/.test(await c()) && await p.locator(".linha-msg[data-id=m0005] .bolha.atual").count() === 1, `6) procura também nas mensagens antigas, sem acento (“${await c()}”)`);
  await p.locator("#buscaFechar").tap(); await sair();
}
if (faz(2)) {
  await abrir();
  await p.evaluate(() => { const m = document.getElementById("msgs"); m.scrollTop = m.scrollHeight - m.clientHeight - 1500; }); await espera(500);
  const topo = () => p.evaluate(() => { const c = document.getElementById("msgs").getBoundingClientRect(); const l = [...document.querySelectorAll(".linha-msg")].find((x) => x.getBoundingClientRect().top >= c.top); return l.dataset.id + "@" + Math.round(l.getBoundingClientRect().top); });
  const t1 = await topo(); const n0 = await p.locator(".linha-msg").count();
  await chega("n1", { texto: "chegou agora" }); await espera(1200); await chega("n2", { texto: "e mais uma" }); await espera(1500);
  ok(await p.locator("#irFimQtd").textContent() === "2", `2) lendo mais acima, o botão de descer conta as 2 que chegaram (“${await p.locator("#irFimQtd").textContent()}”, ${n0} na tela)`);
  ok(t1 === await topo(), `2) a tela não anda (${t1} → ${await topo()})`);
  await sair();
}
if (faz(3)) {
  await chega("pedido1", { tipoArquivo: "cartao", cartao: { tipo: "delivery", titulo: "Pedido · Lanche", link: "delivery.html?negocio=x", pedido: { itens: [{ nome: "X-salada", qtd: 1, preco: 20 }], total: 20, subtotal: 20, modo: "retirada" } } });
  await abrir(); const b = p.locator(".pd-acoes .pri").last(); await b.scrollIntoViewIfNeeded(); const r = await b.boundingBox();
  await p.touchscreen.tap(r.x + 30, r.y + 15); await espera(250);
  const b2 = await p.locator(".pd-acoes .pri").last().boundingBox(); await p.touchscreen.tap(b2.x + 30, b2.y + 15); await espera(2000);
  for (let i = 0; i < 12 && !(await refC.collection("mensagens").where("cartao.refMsg", "==", "pedido1").get()).size; i++) await espera(500); // o servidor pode demorar
  const st = (await refC.collection("mensagens").where("cartao.refMsg", "==", "pedido1").get()).docs.map((d) => d.data().cartao.status);
  ok(st.join() === "recebido", `3) dois toques em “Confirmar pedido” confirmam uma vez, sem pular para “Preparando” (${st.join(", ")})`);
  await espera(1500); await p.locator(".pd-acoes .pri").last().tap(); await espera(1500);
  ok((await refC.collection("mensagens").where("cartao.refMsg", "==", "pedido1").get()).size === 2, "3) confere: depois, a próxima etapa vai normal");
  await sair();
}
if (faz(4)) {
  await abrir(); await espera(4000); ok(await p.locator("#rodapeConversa").isVisible(), "4) confere: dá para escrever");
  await db.doc(`bloqueios/${U.ana}_${X}`).set({ bloqueadorId: U.ana, bloqueadoId: X, criadoEm: Timestamp.now() }); // bloqueou pelo perfil, em outra aba
  await p.evaluate(() => { window.dispatchEvent(new Event("hf:gaveta")); }); await espera(2500);
  ok(await p.locator("#barraBloqueio").isVisible() && await p.locator("#rodapeConversa").isHidden(), "4) bloqueou em outra tela: ao voltar, o chat já mostra o bloqueio");
  await db.doc(`bloqueios/${U.ana}_${X}`).delete(); await sair();
}
if (faz(5)) {
  await chega("audio1", { tipoArquivo: "audio", arquivoUrl: wav(), nomeArquivo: "audio" }); await abrir();
  const tocando = () => p.evaluate(() => window.__audios.filter((a) => !a.paused).length);
  await p.locator(".linha-msg[data-id=audio1] .hf-audio-play").tap(); await espera(700);
  ok(await tocando() === 1, "5) confere: áudio tocando");
  await msg("audio1").set({ reacoes: { [X]: "👍" } }, { merge: true }); await espera(1200);
  ok(await tocando() === 1 && await p.locator(".linha-msg[data-id=audio1] .hf-audio.tocando").count() === 1 && await p.locator(".linha-msg[data-id=audio1] .msg-reacoes").count() === 1, "5) chegou uma reação: o áudio segue tocando, com o botão de pausar");
  await sair(); ok(await tocando() === 0, "5) voltou para a lista: o áudio para");
}
if (faz(7)) {
  await abrir(); await p.setViewportSize({ width: 390, height: 460 }); await p.locator("#texto").focus(); await espera(300);
  await p.evaluate(() => { const b = [...document.querySelectorAll(".linha-msg .bolha")].at(-1), r = b.getBoundingClientRect(); b.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.left + 20, clientY: Math.min(r.top + 10, innerHeight - 20) })); }); await espera(200);
  ok(await p.locator("#menuMsg").isVisible(), "7) confere: menu da mensagem aberto com o teclado");
  await p.setViewportSize({ width: 390, height: 780 }); await espera(400);
  const r = await p.locator("#menuMsg").boundingBox();
  ok(!!r && r.y >= 0 && r.y + r.height <= 780, "7) o teclado desceu: o menu continua aberto e dentro da tela");
  await p.keyboard.press("Escape"); await sair();
}
if (faz(8)) {
  const r = await p.evaluate(async ([eu, outro]) => {
    const m = await import("./conversa-acesso.js?v=99"); const f = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");
    const fb = { ...f, db: window.firebaseDb, getDoc: (ref) => (ref.path.startsWith("conversas/") ? Promise.reject(Object.assign(new Error("offline"), { code: "unavailable" })) : f.getDoc(ref)) };
    try { await m.garantirConversa(fb, eu, outro); return "seguiu"; } catch (e) { return e.code; }
  }, [U.ana, X]);
  const d = (await refC.get()).data();
  ok(r === "unavailable" && d.ultimaMensagem !== "" , `8) internet falhou ao conferir a conversa: avisa e não apaga o resumo dela (${r}, “${d.ultimaMensagem}”)`);
}
if (faz(9)) {
  await p.setViewportSize({ width: 1200, height: 820 }); // a gaveta só existe no computador
  await p.goto(BASE + "ajuda.html"); await p.waitForTimeout(1500);
  await p.evaluate(async (u) => { const m = await import("./chat-gaveta.js?v=99"); window.__abrir = () => m.abrirChat(u); window.__abrir(); }, `mensagens.html?conversa=${AX}`);
  const g = p.frameLocator(".hfc iframe"); await g.locator("body.chat-aberto .linha-msg").first().waitFor({ timeout: 15000 });
  await g.locator("#btnFecharConversa").tap(); await espera(700);
  await p.evaluate(() => document.querySelector(".hfc-topo button").click()); await espera(700);
  await p.evaluate(() => window.__abrir()); await espera(3000);
  ok(await g.locator("body.chat-aberto").count() === 1, "9) confere: tocar de novo no link da conversa abre a conversa (não a lista)");
}
ok(!erros.length, "sem erros na página " + erros.join(" | "));
await A.browser.close(); await limpar();
