// Chat, 3ª varredura (22/12/2026). Partes: 1) reação em mensagem de mais de 15 min não aparecia; 2) rajada de avisos ao
// abrir a página; 3) foto terminando de subir com a conversa fechada marcava como lida; 4) seleção presa sem internet e
// "enviada" sem ter saído; 5) última mensagem apagada para mim continuava na lista; 6) várias novas de uma vez contavam 1;
// 7) voltar do celular com a janela de apagar/editar aberta; 8) toque com a lista atualizando ligava a seleção; 9) título contava
// arquivadas; 10) equipe: texto, foto e áudio iam para a conversa errada; 11) equipe: lida com a tela escondida.
// Uso: node seed.mjs && node t-chat-bugs3.mjs [partes] (1,6 · 2 · 3,5 · 4 · 7,8 juntas; 9 e 10,11 sozinhas)
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { navegador, entrar, BASE, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const arg = process.argv[2] || "", so = arg ? new Set(arg.split(",")) : null, faz = (n) => !so || so.has(String(n));
const X = "pessoaZteste" + (arg || "todas").replace(/\D/g, "x") + "q", AX = [U.ana, X].sort().join("_");
const espera = (ms) => new Promise((r) => setTimeout(r, ms)), refC = db.doc(`conversas/${AX}`), msg = (id) => refC.collection("mensagens").doc(id);
const T0 = Date.now() - 90 * 60000, ms = (t) => t?.toMillis?.() || 0;
const chega = async (id, texto) => { await msg(id).set({ remetenteId: X, texto, criadoEm: Timestamp.now() }); await refC.set({ ultimaMensagem: texto, ultimaMensagemRemetenteId: X, atualizadoEm: Timestamp.now() }, { merge: true }); };
const limpar = async () => { await db.recursiveDelete(refC); await db.doc(`perfis_publicos/${X}`).delete(); };
await limpar();
await db.doc(`perfis_publicos/${X}`).set({ nome: "Rita " + X, nickname: "rita" + arg.replace(/\D/g, ""), criadoEm: Timestamp.now() });
{ const l = db.batch(); for (let i = 0; i < 60; i++) l.set(msg(`m${String(i).padStart(4, "0")}`), { remetenteId: i % 2 ? X : U.ana, texto: `linha ${i}`, criadoEm: Timestamp.fromMillis(T0 + i * 60000) }); await l.commit(); }
await refC.set({ participantes: [U.ana, X].sort(), criadoEm: Timestamp.fromMillis(T0), atualizadoEm: Timestamp.fromMillis(T0 + 59 * 60000), ultimaMensagem: "linha 59", ultimaMensagemRemetenteId: X, lidoEm: { [U.ana]: Timestamp.now() }, falaram: { [U.ana]: true, [X]: true } });

const A = await navegador({ mobile: true });
const erros = [];
if (!so || [1, 2, 3, 4, 5, 6, 7, 8, 9].some(faz)) {
  const p = await entrar(A.ctx, "ana", "mensagens.html"); p.setDefaultTimeout(8000); p.on("pageerror", (e) => erros.push(e.message));
  await p.addStyleTag({ content: "#hfPushConvite { display: none !important; }" }); // convite de notificações cobre os botões
  const pronta = async () => { await p.waitForSelector("#listaConversas .conv-item", { timeout: 15000 }); await espera(1500); };
  await pronta();
  const item = () => p.locator(".conv-item", { hasText: X }).first();
  const abrir = async () => { await item().tap(); await p.waitForSelector("body.chat-aberto .linha-msg"); await espera(1500); };
  const sair = async () => { await p.locator("#btnFecharConversa").tap(); await p.waitForFunction(() => !document.body.classList.contains("chat-aberto")); await espera(400); };
  const menuDa = (id) => p.evaluate((id) => { const b = document.querySelector(`.linha-msg[data-id="${id}"] .bolha`), r = b.getBoundingClientRect(); b.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.left + 20, clientY: Math.min(r.top + 10, innerHeight - 30) })); }, id);
  const doMenu = async (t) => { await p.locator("#menuMsg button", { hasText: t }).first().tap(); await espera(500); };
  if (faz(1)) {
    await abrir(); await espera(1200); await sair();
    await msg("m0040").set({ reacoes: { [X]: "🔥" } }, { merge: true });
    await abrir();
    ok(await p.locator(".linha-msg[data-id=m0040] .msg-reacoes").count() === 1, "1) reação da outra pessoa numa mensagem de 20 min antes aparece ao abrir a conversa");
    await p.evaluate(() => document.querySelector(".linha-msg[data-id=m0035] .bolha").dispatchEvent(new MouseEvent("dblclick", { bubbles: true, cancelable: true }))); await espera(1200);
    await sair(); await abrir();
    ok(await p.locator(".linha-msg[data-id=m0035] .msg-reacoes.minha").count() === 1, "1) a minha reação numa mensagem antiga continua lá ao reabrir");
    await sair();
  }
  if (faz(6)) {
    await abrir(); await p.evaluate(() => { const m = document.getElementById("msgs"); m.scrollTop = 200; }); await espera(500);
    const l = db.batch(); [1, 2, 3].forEach((i) => l.set(msg("junta" + i), { remetenteId: X, texto: "junta " + i, criadoEm: Timestamp.fromMillis(Date.now() + i) })); await l.commit(); await espera(1500);
    ok(await p.locator("#irFimQtd").textContent() === "3", `6) chegaram 3 de uma vez: o botão de descer mostra 3 (“${await p.locator("#irFimQtd").textContent()}”)`);
    await sair();
  }
  if (faz(2)) {
    await p.goto("about:blank"); await chega("fora1", "mandada com a página fechada");
    await A.ctx.addInitScript(() => { window.__avisos = []; new MutationObserver((l) => l.forEach((m) => m.addedNodes.forEach((n) => { if (n.classList?.contains("toast")) window.__avisos.push(n.textContent); }))).observe(document, { childList: true, subtree: true }); });
    await p.goto(BASE + "mensagens.html"); await pronta(); await espera(1500);
    const av = await p.evaluate(() => window.__avisos);
    ok(!av.some((t) => /mandada com/.test(t)), `2) ao abrir a página, o que chegou antes não vira aviso (${av.join(" | ") || "nenhum"})`);
    ok(await p.locator(".conv-item.nao-lida", { hasText: X }).count() === 1, "2) confere: aparece como não lida");
    await chega("fora2", "chegou agora com a lista aberta"); await espera(1500);
    ok((await p.evaluate(() => window.__avisos)).some((t) => /chegou agora/.test(t)), "2) confere: a que chega depois avisa");
  }
  if (faz(3)) {
    await abrir();
    await p.evaluate(() => { const f = createImageBitmap; window.createImageBitmap = async (...a) => { while (window.__segura) await new Promise((r) => setTimeout(r, 50)); return f(...a); }; });
    await p.evaluate(async () => { const c = document.createElement("canvas"); c.width = c.height = 200; c.getContext("2d").fillRect(0, 0, 90, 90); const b = await new Promise((r) => c.toBlob(r, "image/jpeg")); const dt = new DataTransfer(); dt.items.add(new File([b], "f.jpg", { type: "image/jpeg" })); const i = document.getElementById("inputArquivo"); i.files = dt.files; i.dispatchEvent(new Event("change")); });
    await espera(1500); await p.evaluate(() => { window.__segura = 1; }); await p.locator("#btnEnviar").tap(); await espera(300); await sair();
    await chega("urgente", "urgente, me responde"); const quando = Date.now(); await espera(400); await p.evaluate(() => { window.__segura = 0; });
    for (let i = 0; i < 24 && !(await refC.collection("mensagens").where("tipoArquivo", "==", "imagem").get()).size; i++) await espera(500);
    await espera(1000);
    const d = (await refC.get()).data(), foi = (await refC.collection("mensagens").where("tipoArquivo", "==", "imagem").get()).size;
    ok(foi === 1, "3) confere: a foto foi enviada com a conversa fechada");
    ok(ms(d.lidoEm[U.ana]) < quando - 200, "3) a outra pessoa não vê “lida” numa mensagem que ninguém abriu");
  }
  if (faz(5)) {
    const seg = "segredo" + Date.now(); await chega(seg, "texto que quero esconder"); await abrir(); await menuDa(seg); await doMenu("Apagar"); await p.locator(".hf-ma-op", { hasText: "Apagar para mim" }).click(); await espera(700); await sair();
    ok(!/quero esconder/.test(await item().textContent()), "5) apaguei só para mim a última mensagem: ela some também da lista");
    await chega("outra", "mensagem seguinte"); await espera(1200);
    ok(/mensagem seguinte/.test(await item().textContent()), "5) confere: a próxima mensagem aparece na lista");
  }
  if (faz(7)) {
    await abrir(); await chega("para7", "apagar?"); await espera(800); await menuDa("para7"); await doMenu("Apagar");
    ok(await p.locator(".hf-ma-fundo").count() === 1, "7) confere: janela de apagar aberta");
    await p.evaluate(() => history.back()); await espera(900);
    ok(await p.locator(".hf-ma-fundo").count() === 0 && await p.evaluate(() => document.body.classList.contains("chat-aberto")), "7) o voltar do celular fecha a janela e continua na conversa");
    if (await p.locator(".hf-ma-x").count()) await p.locator(".hf-ma-x").tap();
    if (await p.evaluate(() => document.body.classList.contains("chat-aberto"))) await sair();
  }
  if (faz(8)) {
    const r = await item().boundingBox(), c = await A.ctx.newCDPSession(p), x = r.x + 120, y = r.y + 25;
    await c.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    await refC.set({ digitando: { [X]: Timestamp.now() } }, { merge: true }); await espera(300);
    await c.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await espera(1200);
    const abriu = await p.evaluate(() => document.body.classList.contains("chat-aberto"));
    ok(abriu && !(await p.evaluate(() => document.body.classList.contains("selecionando"))), "8) um toque com a lista atualizando abre a conversa, sem ligar a seleção escondida"); if (abriu) await sair();
    await msg("foto8").set({ remetenteId: X, texto: "", tipoArquivo: "imagem", arquivoUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", nomeArquivo: "f.png", criadoEm: Timestamp.now() });
    await abrir(); await menuDa("foto8"); await espera(400); await doMenu("Ver foto"); await espera(900);
    ok(await p.locator("#visualizador").isVisible(), "8) confere: “Ver foto” pelo menu abre e fica aberta");
    await p.keyboard.press("Escape"); await espera(500); if (await p.evaluate(() => document.body.classList.contains("chat-aberto"))) await sair();
  }
  if (faz(9)) {
    const n = async () => Number((/\((\d+)\)/.exec(await p.title()) || [])[1] || 0);
    await chega("p9", "não lida"); await espera(1200); const a = await n();
    await refC.set({ arquivadaPara: { [U.ana]: Timestamp.now() } }, { merge: true }); await espera(1200);
    ok(await n() === a - 1, `9) o título conta o mesmo que o número da lista, sem as arquivadas (${a} → ${await n()})`);
  }
  if (faz(4)) {
    await refC.set({ arquivadaPara: { [U.ana]: null } }, { merge: true }); await espera(900); // a parte 9 arquivou
    await abrir(); await p.evaluate(() => window.__semNet = 1); await sair();
    await A.ctx.setOffline(true); await espera(500);
    await abrir(); await p.locator("#texto").fill("escrita sem internet"); await p.locator("#btnEnviar").tap(); await espera(800); await sair();
    ok(await item().locator(".check").getAttribute("title") === "Enviando", `4) sem internet a lista mostra “Enviando”, não “Enviada” (${await item().locator(".check").getAttribute("title")})`);
    { const b = await item().boundingBox(), c = await A.ctx.newCDPSession(p), t = { x: b.x + 120, y: b.y + 25 }; await c.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [t] }); await espera(700); await c.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await espera(600); }
    await p.locator("#selArquivar").tap(); await espera(3500);
    ok(await p.locator("#barraSelecao").isHidden(), "4) sem internet, arquivar as selecionadas não deixa a barra presa");
    await A.ctx.setOffline(false); await espera(6000);
    ok(!!(await refC.get()).data().arquivadaPara?.[U.ana], "4) confere: com a internet de volta, foi arquivada");
  }
}
if (faz(10) || faz(11)) {
  await db.collection("equipe_dm").listDocuments().then((l) => Promise.all(l.map((d) => db.recursiveDelete(d))));
  const T3 = "equipeterceira1"; await db.doc(`admins/${T3}`).set({ nome: "Teresa Suporte", papel: "suporte" }); await db.doc(`perfis_publicos/${T3}`).set({ nome: "Teresa Suporte", nickname: "teresa3" });
  const p = await entrar(A.ctx, "admin", "admin.html#equipe"); p.setDefaultTimeout(8000); p.on("pageerror", (e) => erros.push(e.message));
  await p.waitForSelector(".eq-chat", { timeout: 20000 }); await espera(2000);
  const nomes = await p.evaluate(() => { document.querySelector(".eq-modos [data-modo=individual]").click(); return [...document.querySelectorAll(".eq-item strong, .eq-item .nm")].map((x) => x.textContent); });
  const abrir = (i) => p.evaluate((i) => { document.querySelector(".eq-voltar").click(); document.querySelectorAll(".eq-item")[i].click(); }, i).then(() => espera(900));
  const quem = () => p.locator(".eq-quem strong").textContent();
  const parDe = async (nome) => (await db.collection("equipe_dm").get()).docs.map((d) => d.data());
  if (faz(10)) {
    await abrir(0); const n1 = await quem(); await p.locator(".eq-caixa textarea").fill("só para você: salário");
    await abrir(1); const n2 = await quem();
    ok(n1 !== n2 && await p.locator(".eq-caixa textarea").inputValue() === "", `10) equipe: o que escrevi para ${n1} não fica no campo de ${n2} (“${await p.locator(".eq-caixa textarea").inputValue()}”)`);
    await p.evaluate((n) => { document.querySelector(".eq-voltar").click(); [...document.querySelectorAll(".eq-item")].find((x) => x.textContent.includes(n)).click(); }, n1); await espera(700);
    ok(await p.locator(".eq-caixa textarea").inputValue() === "só para você: salário", "10) equipe: voltando, o rascunho está lá");
    await p.locator(".eq-caixa textarea").fill("");
    await p.evaluate(async (n) => {
      const c = document.createElement("canvas"); c.width = 3000; c.height = 2500; const g = c.getContext("2d"); for (let i = 0; i < 4000; i++) { g.fillStyle = `hsl(${i % 360} 70% 50%)`; g.fillRect((i * 97) % 3000, (i * 61) % 2500, 60, 60); }
      const b = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.95)); const dt = new DataTransfer(); dt.items.add(new File([b], "x.jpg", { type: "image/jpeg" }));
      const i = document.querySelector(".eq-conversa input[type=file]"); i.files = dt.files; i.dispatchEvent(new Event("change"));
      document.querySelector(".eq-voltar").click(); [...document.querySelectorAll(".eq-item")].find((x) => x.textContent.includes(n)).click();
    }, n2); await espera(5000);
    const dms = (await db.collection("equipe_dm").get()).docs;
    const donos = await Promise.all(dms.map(async (d) => (await db.doc(`admins/${d.data().participantes.find((u) => u !== U.admin)}`).get()).data()?.nome));
    ok(donos.length === 1 && n1.includes(donos[0]?.split(" ")[0]), `10) equipe: a foto vai para quem estava aberto na hora de escolher (${n1}; foi para ${donos.join(", ") || "ninguém"})`);
  }
  if (faz(11)) {
    await abrir(0); const uid = await p.evaluate(() => 0) || (await db.collection("admins").get()).docs.filter((d) => d.id !== U.admin);
    const n = await quem(), o = uid.find((d) => n.includes((d.data().nome || "").split(" ")[0])) || uid[0], par = [U.admin, o.id].sort().join("_"), r = db.doc(`equipe_dm/${par}`);
    await p.evaluate(() => { Object.defineProperty(document, "hidden", { get: () => window.__esc !== false, configurable: true }); });
    const lt = db.batch(); lt.set(r.collection("mensagens").doc(), { autorId: o.id, nome: "x", texto: "leu?", em: Timestamp.now() });
    lt.set(r, { participantes: [U.admin, o.id].sort(), ultimaEm: Timestamp.now(), ultimaTexto: "leu?", ultimoAutor: o.id }, { merge: true }); await lt.commit(); const q = Date.now(); await espera(2500);
    ok(ms((await r.get()).data().lidoEm?.[U.admin]) < q - 500, "11) equipe: com a tela escondida, a mensagem não é marcada como lida");
    await p.evaluate(() => { window.__esc = false; document.dispatchEvent(new Event("visibilitychange")); }); await espera(1500);
    ok(ms((await r.get()).data().lidoEm?.[U.admin]) >= q - 500, "11) equipe: ao voltar para a tela, marca");
  }
}
if (faz(10) || faz(11)) { await db.doc("admins/equipeterceira1").delete(); await db.doc("perfis_publicos/equipeterceira1").delete(); await db.collection("equipe_dm").listDocuments().then((l) => Promise.all(l.map((d) => db.recursiveDelete(d)))); }
ok(!erros.length, "sem erros na página " + erros.join(" | "));
await A.browser.close(); await limpar();
