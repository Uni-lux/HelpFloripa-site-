// Solicitação só com mensagem (22/12/2026, relato do dono): abrir o chat e sair não avisa ninguém.
// Uso: node t-solic-abrir.mjs (rodar seed.mjs antes)
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const par = (a, b) => [a, b].sort().join("_"), id = par(U.ana, U.edu), ref = db.doc(`conversas/${id}`);
const msgs = async () => (await ref.collection("mensagens").orderBy("criadoEm").get()).docs.map((d) => d.data());
const limpar = async () => { await db.recursiveDelete(ref); };
for (const [a, b] of [[U.ana, U.edu], [U.edu, U.ana]]) { await db.doc(`relacoes/${a}_${b}`).delete(); await db.doc(`pref_publicas/${a}`).delete(); }
await limpar();
const erros = [], abrir = async (quem, pag) => { const n = await navegador({ mobile: true }); const p = await entrar(n.ctx, quem, pag); p.on("pageerror", (e) => erros.push(quem + ": " + e.message)); await p.waitForTimeout(2500); return p; };
// Conversa apagada pelo teste (no site isso não acontece): sai também da lista guardada no aparelho.
const esquecer = (p) => p.evaluate(() => { for (const k of Object.keys(localStorage)) if (/^hf-(lista|msgs|rapido)/.test(k)) localStorage.removeItem(k); });
const url = (p, r) => p.url().replace(/[\w-]+\.html.*/, r);

// 1) o chat aberto por versões antigas (conversa vazia com pedido) não aparece para quem recebe
const agora = Timestamp.now();
await ref.set({ participantes: [U.ana, U.edu].sort(), ultimaMensagem: "", atualizadoEm: agora, pedido: { de: U.edu, status: "pendente", em: agora } });
const [pa, pe] = await Promise.all([abrir("ana", "mensagens.html"), abrir("edu", "mensagens.html")]);
ok(await pa.locator(".sol-faixa").count() === 0 && await pa.locator("#pillSolicitacoes").isHidden(), "chat só aberto não vira solicitação para quem recebe");
await pa.goto(url(pa, `mensagens.html?conversa=${id}`)); await pa.waitForTimeout(2500);
ok(await pa.locator("#rodapeConversa").isVisible() && await pa.locator("#barraPedido").isHidden(), "quem recebeu pode escrever: não há o que aceitar");
await pa.locator("#texto").fill("Oi Edu, tudo bem?"); await pa.locator("#btnEnviar").click(); await pa.waitForTimeout(2000);
ok((await msgs()).length === 1 && (await ref.get()).data().pedido.status === "aceito", "escrever vale como aceitar, e a mensagem sai");
await limpar();

// 2) abrir pelo link e sair não grava nada; foto como 1ª mensagem também funciona
await pe.waitForTimeout(500); await esquecer(pe); await esquecer(pa);
await pe.goto(url(pe, `mensagens.html?conversa=${id}`)); await pe.waitForTimeout(2500);
ok(await pe.locator("#msgs").innerText().then((t) => t.includes("Nenhuma mensagem ainda")), "chat novo abre vazio, sem erro");
await pe.locator("#texto").pressSequentially("Oi"); await pe.waitForTimeout(1000);
ok(!(await ref.get()).exists, "digitar sem enviar não grava nada");
ok(await pe.locator("#btnLigar").isHidden() && await pe.locator("#btnVideo").isHidden(), "sem ligar antes de ser aceito");
await pe.screenshot({ path: "saida/solic-abrir.png" });
await pe.locator("#texto").fill("");
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
await pe.locator("#inputArquivo").setInputFiles({ name: "a.png", mimeType: "image/png", buffer: png }); await pe.waitForTimeout(1200);
await pe.locator("#btnEnviar").click(); await pe.waitForTimeout(3500);
let m = await msgs();
ok(m.length === 1 && m[0].tipoArquivo === "imagem" && (await ref.get()).data().pedido?.status === "pendente", "foto como 1ª mensagem: a solicitação nasce com ela");
await pa.goto(url(pa, "mensagens.html")); await pa.waitForTimeout(2500);
ok(await pa.locator(".sol-faixa").count() === 1, "agora sim quem recebe vê a solicitação");

// 3) recusou e depois quis conversar
await pa.locator(".sol-faixa").click(); await pa.locator("#listaConversas .conv-item", { hasText: "Eduardo" }).click(); await pa.waitForTimeout(1200);
await pa.locator("#pedidoRecusar").click(); await pa.locator(".hf-confirma-fundo button", { hasText: "Recusar" }).click(); await pa.waitForTimeout(1500);
await pa.goto(url(pa, `mensagens.html?conversa=${id}`)); await pa.waitForTimeout(2500);
ok((await pa.locator("#barraPedidoTit").textContent()) === "Você recusou esta solicitação" && await pa.locator("#pedidoRecusar").isHidden() && await pa.locator("#rodapeConversa").isHidden(), "quem recusou vê que recusou e pode aceitar");
await pa.locator("#pedidoAceitar").click(); await pa.waitForTimeout(1500);
await pa.locator("#texto").fill("Mudei de ideia"); await pa.locator("#btnEnviar").click(); await pa.waitForTimeout(1800);
ok((await msgs()).some((x) => x.texto === "Mudei de ideia"), "depois de aceitar, consegue escrever");
await limpar(); await esquecer(pe);

// 4) pelo perfil de outra pessoa: "Mensagem" abre o chat sem gravar
await pe.goto(url(pe, `usuarios.html?perfil=${U.ana}`)); await pe.waitForTimeout(3000);
await pe.locator("button:visible, a:visible", { hasText: /^\s*Mensagem\s*$/ }).first().click(); await pe.waitForTimeout(3500);
ok(!(await ref.get()).exists, "“Mensagem” no perfil: nada é gravado só por abrir");
const q = pe.frames().find((f) => f.url().includes("mensagens.html"));
await q.locator("#texto").fill("Oi pelo perfil"); await q.locator("#btnEnviar").click(); await pe.waitForTimeout(2500);
ok((await msgs())[0]?.texto === "Oi pelo perfil", "e a 1ª mensagem sai por ali");
ok(!erros.length, "sem erro na página" + (erros.length ? ": " + erros.join(" | ") : ""));
await limpar(); process.exit();
