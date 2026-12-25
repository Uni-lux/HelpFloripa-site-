// Chat (22/12/2026, pedido do dono: "procure e corrija outros bugs em mensagens"). Cada bloco falhava no código de antes:
// 1) texto escrito para uma pessoa aparecia na conversa de outra; 2) foto/áudio com a conversa fechada no meio do envio;
// 3) sem internet as últimas mensagens guardadas sumiam; 4) "Carregar anteriores" mostrava menos do que já estava na tela;
// 5) cartão + texto sem internet; 6) mensagem citada/fixada antiga; 7) "digitando..." para sempre com o relógio atrasado;
// 8) recusada pelo limite do dia, a outra pessoa via "mensagem nova"; 10) áudio que o armazenamento recusou.
// Partes: node t-chat-bugs.mjs 2,10 (1 · 2,10 · 3 · 4,6 · 5 podem rodar juntas; 7,8 sozinha).
// Uso: node seed.mjs && STORAGE=1 node t-chat-bugs.mjs
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085"; process.env.STORAGE = "1";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp, FieldValue } from "firebase-admin/firestore";
import { readFileSync, writeFileSync } from "node:fs"; import { execSync } from "node:child_process";
import { navegador, entrar, BASE, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const so = process.argv[2] ? new Set(process.argv[2].split(",")) : null, faz = (n) => !so || so.has(String(n));
const AB = [U.ana, U.bruno].sort().join("_");
const X = "pessoaXteste" + (process.argv[2] || "todas").replace(/\D/g, "x"), AX = [U.ana, X].sort().join("_");
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const msgs = async (c, campo, v) => (await db.collection(`conversas/${c}/mensagens`).where(campo, "==", v).get()).docs.map((d) => d.data());
// Pessoa e conversa só deste teste: 420 mensagens, uma por minuto, a última há 5 min.
const T0 = Date.now() - 425 * 60000;
await db.doc(`perfis_publicos/${X}`).set({ nome: "Xavier " + X, nickname: "xavierteste", busca: ["xavier"], criadoEm: Timestamp.now() });
for (const d of (await db.collection(`conversas/${AX}/mensagens`).get()).docs) await d.ref.delete();
{ let l = db.batch(); for (let i = 0; i < 420; i++) { l.set(db.doc(`conversas/${AX}/mensagens/m${String(i).padStart(4, "0")}`), { remetenteId: i % 2 ? X : U.ana, texto: `mensagem numero ${i}`, criadoEm: Timestamp.fromMillis(T0 + i * 60000), ...(i === 419 ? { resposta: { id: "m0003", texto: "mensagem numero 3", remetenteId: X } } : {}) }); } await l.commit(); }
await db.doc(`conversas/${AX}`).set({ participantes: [U.ana, X].sort(), criadoEm: Timestamp.fromMillis(T0), atualizadoEm: Timestamp.fromMillis(T0 + 419 * 60000), ultimaMensagem: "mensagem numero 419", ultimaMensagemRemetenteId: X, lidoEm: { [U.ana]: Timestamp.now() } });
if (faz(8)) await db.doc(`ritmo/${U.ana}`).delete();

const A = await navegador({ mobile: true, camera: true });
const p = await entrar(A.ctx, "ana", "mensagens.html");
p.setDefaultTimeout(8000); const erros = []; p.on("pageerror", (e) => erros.push(e.message));
await p.waitForSelector(".conv-item", { timeout: 15000 });
const abrir = async (nome) => { await p.locator(".conv-item", { hasText: nome === "Xavier" ? "Xavier " + X : nome }).first().tap(); await p.waitForSelector("body.chat-aberto"); await p.waitForFunction(() => document.querySelector(".linha-msg"), null, { timeout: 10000 }); };
const sair = async () => { await p.locator("#btnFecharConversa").tap(); await p.waitForFunction(() => !document.body.classList.contains("chat-aberto")); };
const naTela = (t) => p.locator(".linha-msg", { hasText: t }).count();
await espera(1500);

if (faz(1)) {
  await abrir("Bruno"); await p.locator("#texto").fill("segredo só para o Bruno"); await sair();
  await abrir("Xavier");
  ok(await p.locator("#texto").inputValue() === "", "1) o texto escrito para o Bruno não aparece na conversa do Xavier");
  await sair();
  await espera(800);
  ok(await p.locator(".conv-item", { hasText: "Bruno" }).first().locator("text=Rascunho").count() === 1, "1) a lista mostra o rascunho");
  await p.screenshot({ path: "saida/chat-rascunho.png" });
  await abrir("Bruno");
  ok(await p.locator("#texto").inputValue() === "segredo só para o Bruno", "1) voltando ao Bruno, o rascunho está lá");
  await p.locator("#texto").fill(""); await sair();
  ok(await p.locator(".conv-item", { hasText: "Bruno" }).first().locator("text=Rascunho").count() === 0, "1) apagou o texto: sem rascunho");
}
// As regras só aceitam o link do Storage de verdade: neste teste, também o do emulador (volta no fim).
if (faz(2) || faz(10)) {
  const RG = new URL("saida/regras-storage-teste.rules", import.meta.url).pathname;
  writeFileSync(RG, readFileSync(new URL("../firestore.rules", import.meta.url), "utf8").replaceAll("https://firebasestorage[.]googleapis[.]com/", "(https://firebasestorage[.]googleapis[.]com|http://127[.]0[.]0[.]1:9199)/"));
  execSync(`node trocar-regras.mjs ${RG}`, { stdio: "ignore" }); process.on("exit", () => { try { execSync("node trocar-regras.mjs main", { stdio: "ignore" }); } catch {} });
}
if (faz(2)) {
  const jpg = Buffer.from(await p.evaluate(() => { const c = document.createElement("canvas"); c.width = c.height = 600; const g = c.getContext("2d"); for (let i = 0; i < 200; i++) { g.fillStyle = `hsl(${i * 7},80%,50%)`; g.fillRect(i * 3, i * 2, 60, 60); } return c.toDataURL("image/jpeg").split(",")[1]; }), "base64");
  const antes = (await msgs(AB, "tipoArquivo", "imagem")).length, antesX = (await msgs(AX, "tipoArquivo", "imagem")).length;
  await A.ctx.route(/127\.0\.0\.1:9199\/v0/, async (r) => { await espera(1500); await r.continue(); });
  await abrir("Bruno");
  await p.locator("#inputArquivo").setInputFiles({ name: "praia.jpg", mimeType: "image/jpeg", buffer: jpg });
  await p.waitForSelector("#barraAnexo:not([hidden])"); await p.locator("#texto").fill("legenda da praia");
  await p.locator("#btnEnviar").tap(); await sair();                     // sai da conversa com a foto ainda subindo
  await abrir("Xavier"); await p.locator("#texto").fill("oi Xavier"); await p.locator("#btnEnviar").tap(); await espera(700);
  ok(await naTela("oi Xavier") === 1, "2) com a foto do Bruno subindo, dá para escrever em outra conversa");
  await espera(7000);
  const fotos = await msgs(AB, "tipoArquivo", "imagem"), nova = fotos.find((m) => m.texto === "legenda da praia");
  ok(fotos.length === antes + 1 && !!nova, `2) saiu da conversa no meio: a foto chegou no Bruno (${fotos.length - antes})`);
  ok(String(nova?.arquivoUrl).includes(encodeURIComponent(`mensagens/${AB}/`)), "2) a foto foi para a pasta da conversa do Bruno");
  ok((await msgs(AX, "tipoArquivo", "imagem")).length === antesX, "2) nada foi para o Xavier");
  // áudio: enviar e voltar na mesma hora
  await sair(); await abrir("Bruno"); await p.locator("#texto").fill("");
  const au = (await msgs(AB, "tipoArquivo", "audio")).length;
  await p.locator("#btnEnviar").tap(); await p.waitForSelector("#gravacao[data-modo=travado]"); await espera(1500);
  await p.locator("#btnEnviar").tap(); await sair(); await espera(6000);
  ok((await msgs(AB, "tipoArquivo", "audio")).length === au + 1, "2) áudio enviado e conversa fechada em seguida: chegou");
  // foto que não foi: continua no campo, com a legenda e a citação
  await A.ctx.unroute(/127\.0\.0\.1:9199\/v0/);
}
if (faz(10)) {
  const LEG = "vídeo da festa " + Date.now();
  await A.ctx.route(/127\.0\.0\.1:9199\/v0/, (r) => r.fulfill({ status: 403, contentType: "application/json", body: "{}" }));
  await abrir("Bruno");
  const au = (await msgs(AB, "tipoArquivo", "audio")).length;
  await p.locator("#btnEnviar").tap(); await p.waitForSelector("#gravacao[data-modo=travado]"); await espera(1500);
  await p.locator("#btnEnviar").tap(); await espera(3500);
  const ficou = (await msgs(AB, "tipoArquivo", "audio")).length === au + 1 || await p.getByText("Tentar de novo").count() > 0;
  ok(ficou, "10) armazenamento recusou o áudio: não se perde (vai dentro da mensagem ou oferece tentar de novo)");
  // vídeo só vai pelo armazenamento: recusado, a barrinha oferece "Tentar de novo" e ele não se perde nem duplica
  await p.locator("#inputArquivo").setInputFiles({ name: "festa.mp4", mimeType: "video/mp4", buffer: Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypmp42"), Buffer.alloc(3000)]) });
  await p.waitForSelector("#barraAnexo:not([hidden])"); await p.locator("#texto").fill(LEG); await p.locator("#btnEnviar").tap();
  await p.locator(".msg-visto.erro", { hasText: "tentar de novo" }).last().waitFor();
  await p.screenshot({ path: "saida/chat-envio-erro.png" });
  await A.ctx.unroute(/127\.0\.0\.1:9199\/v0/); await espera(300);
  await p.getByText("Tentar de novo").last().tap(); await espera(3500);
  const nv = (await msgs(AB, "texto", LEG)).length; ok(nv === 1, `10) vídeo recusado: “Tentar de novo” manda, com a legenda, uma vez só (${nv}; ${(await p.locator(".msg-visto").allInnerTexts()).join(" / ").replace(/\s+/g, " ")})`);
  await sair();
}
if (faz(4)) {
  await abrir("Xavier"); await espera(1500);
  const cargas = [];
  for (let k = 0; k < 2; k++) { const b = p.locator(".msgs-anteriores"); if (!(await b.count())) break; await b.scrollIntoViewIfNeeded(); await b.tap(); await espera(2500); cargas.push(await p.locator(".linha-msg").count()); }
  ok(cargas.at(-1) >= 420, `4) carregar anteriores traz tudo (${cargas.join(" → ")})`);
  // conversa guardada com 400 mensagens: tocar em "anteriores" não pode diminuir
  await sair(); await espera(900);
  await p.evaluate(async ([uid, conv]) => { const m = await import("./cache-msgs.js?v=2"); const fs = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js"); const s = await fs.getDocs(fs.query(fs.collection(window.firebaseDb, "conversas", conv, "mensagens"), fs.orderBy("criadoEm", "asc"), fs.limitToLast(400))); await m.guardarAgora(uid, conv, s.docs.map((d) => ({ id: d.id, ...d.data() })), { cheio: true, temMais: true }); }, [U.ana, AX]);
  await abrir("Xavier"); await espera(1500);
  const a = await p.locator(".linha-msg").count(); await p.locator(".msgs-anteriores").scrollIntoViewIfNeeded(); await p.locator(".msgs-anteriores").tap(); await espera(3000);
  const b = await p.locator(".linha-msg").count();
  ok(a >= 400 && b > a, `4) com ${a} guardadas, "carregar anteriores" mostra mais (${b})`);
  await sair();
}
if (faz(6)) {
  await db.doc(`conversas/${AX}`).set({ mensagemFixada: { id: "m0010", texto: "mensagem numero 10", por: X, em: Timestamp.now() } }, { merge: true });
  await p.evaluate(async ([uid, c]) => { const m = await import("./cache-msgs.js?v=2"); await m.esquecerConversa(uid, c); }, [U.ana, AX]);
  await abrir("Xavier"); await espera(1500);
  const vis = (id) => p.evaluate((id) => { const l = document.querySelector(`.linha-msg[data-id="${id}"]`); if (!l) return false; const r = l.getBoundingClientRect(); return r.top > 0 && r.bottom < innerHeight; }, id);
  await p.locator(".linha-msg[data-id=m0419] .citacao").tap(); await espera(4500);
  ok(await vis("m0003"), "6) tocar na citação de uma mensagem antiga carrega e mostra ela");
  await sair(); await abrir("Xavier"); await espera(1500); await p.locator("#faixaFixada").tap(); await espera(4500);
  ok(await vis("m0010"), "6) mensagem fixada antiga também");
  await sair();
}
if (faz(7)) {
  await abrir("Bruno");
  // relógio do aparelho atrasado 1 h = para ele, a hora do servidor está 1 h na frente
  await db.doc(`conversas/${AB}`).update({ [`digitando.${U.bruno}`]: Timestamp.fromMillis(Date.now() + 3600000) });
  await espera(1200);
  ok(/digitando/.test(await p.locator("#topStatus").textContent()), "7) relógio atrasado: “digitando...” aparece");
  await espera(9000);
  ok(!/digitando/.test(await p.locator("#topStatus").textContent()), "7) e some sozinho depois de uns segundos");
  await db.doc(`conversas/${AB}`).update({ [`digitando.${U.bruno}`]: null }); await sair();
}
if (faz(8)) {
  await abrir("Xavier"); await espera(800);
  await db.doc(`ritmo/${U.ana}`).set({ inicio: Timestamp.now(), msg: 500, pub: 0, com: 0, parc: 0, ultimaEm: Timestamp.now(), ultimoTipo: "msg" });
  await p.reload(); await p.waitForSelector("body.chat-aberto", { timeout: 15000 }); await espera(2500);
  const antes = (await db.doc(`conversas/${AX}`).get()).data();
  await p.locator("#texto").fill("passou do limite"); await p.locator("#btnEnviar").tap(); await espera(3000);
  const d = (await db.doc(`conversas/${AX}`).get()).data();
  ok((await msgs(AX, "texto", "passou do limite")).length === 0 && d.ultimaMensagem === antes.ultimaMensagem, `8) recusada pelo limite: a conversa não anuncia mensagem nova (“${d.ultimaMensagem}”)`);
  ok(await p.locator("#texto").inputValue() === "passou do limite", "8) o texto volta para o campo");
  await p.locator("#texto").fill(""); await db.doc(`ritmo/${U.ana}`).delete(); await p.reload(); await p.waitForSelector("body.chat-aberto", { timeout: 15000 }); await espera(1500); await sair();
}
if (faz(3)) {
  // Na gaveta do chat (por cima de outra página) o Firebase não tem cópia no aparelho: só a nossa (cache-msgs.js).
  await abrir("Xavier"); await espera(2500); await sair();
  for (const [nome, cheioEm] of [["guardada hoje", null], ["guardada há 2 dias", Date.now() - 2 * 864e5]]) {
    await p.goto(BASE + "ajuda.html"); // qualquer página do site em volta
    await p.evaluate(([k, c]) => new Promise((ok) => { const r = indexedDB.open("hf-msgs", 1); r.onsuccess = () => { const s = r.result.transaction("conversas", "readwrite").objectStore("conversas"); const g = s.get(k); g.onsuccess = () => { const it = g.result; if (c) it.cheioEm = c; s.put(it).onsuccess = () => { r.result.close(); ok(); }; }; }; }), [U.ana + "|" + AX, cheioEm]);
    await p.evaluate(() => { document.body.innerHTML = '<iframe id="g" src="mensagens.html" style="position:fixed;inset:0;width:100%;height:100%;border:0;z-index:99999"></iframe>'; });
    const g = p.frameLocator("#g"), linhas = g.locator(".linha-msg"), quadro = async () => p.frames().find((f) => f.url().includes("mensagens.html"));
    await g.locator(".conv-item", { hasText: X }).first().waitFor(); await espera(800);
    const rede = async (f) => (await quadro()).evaluate(async (f) => { const m = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js"); await m[f](window.firebaseDb); }, f);
    await rede("disableNetwork"); // a internet caiu
    await g.locator(".conv-item", { hasText: X }).first().tap(); await espera(2000);
    ok(await linhas.count() >= 150 && await g.locator(".linha-msg", { hasText: "mensagem numero 419" }).count() === 1, `3) sem internet (${nome}): as guardadas continuam na tela (${await linhas.count()})`);
    const t = "escrita sem internet " + nome;
    await g.locator("#texto").fill(t); await g.locator("#btnEnviar").tap(); await espera(3200);
    ok(await linhas.count() >= 151 && await linhas.last().getByText(t).count() === 1, `3) escrever sem internet não esconde a conversa (${await linhas.count()})`);
    await rede("enableNetwork"); await espera(3500);
    ok((await msgs(AX, "texto", t)).length === 1 && await g.locator(".linha-msg", { hasText: t }).count() === 1, "3) voltou a internet: saiu, uma vez só");
  }
}
if (faz(5)) {
  await p.evaluate((c) => sessionStorage.setItem("hf-cartao-pendente", JSON.stringify({ conversaId: c, cartao: { tipo: "servicos", titulo: "Pintura", link: "servicos.html?negocio=x_servicos" } })), AB);
  await abrir("Bruno"); await espera(1500);
  await p.evaluate(async () => { const f = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js"); await f.disableNetwork(window.firebaseDb); });
  const t = "quero um orçamento " + Date.now();
  await p.locator("#texto").fill(t); await p.locator("#btnEnviar").tap(); await espera(3200);
  ok(await naTela(t) === 1 && await p.locator("#texto").inputValue() === "", "5) cartão + texto sem internet: os dois entram na conversa e o campo limpa");
  await espera(2500); await p.evaluate(async () => { const f = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js"); await f.enableNetwork(window.firebaseDb); }); await espera(3500);
  ok((await msgs(AB, "texto", t)).length === 1, `5) voltou a internet: texto uma vez só (${(await msgs(AB, "texto", t)).length})`);
  await sair();
}
if (faz(1)) {
  await abrir("Xavier"); await p.locator("#texto").fill("toque duplo");
  await p.evaluate(() => { const b = document.getElementById("btnEnviar"); const e = (t) => b.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 7, button: 0 })); const toque = () => { e("pointerdown"); e("pointerup"); b.click(); }; toque(); toque(); });
  await espera(1500);
  ok(await naTela("toque duplo") === 1 && await p.locator("#gravacao").isHidden(), "1) dois toques em enviar: vai uma vez e não começa a gravar áudio");
}
ok(!erros.length, "sem erros na página " + erros.join(" | "));
await A.browser.close();
// Tira a conversa e a pessoa só deste teste (os outros contam as conversas da Ana).
await db.recursiveDelete(db.doc(`conversas/${AX}`)); await db.doc(`perfis_publicos/${X}`).delete();
