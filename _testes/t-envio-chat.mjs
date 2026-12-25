// Envio dentro da conversa, álbum, "Visto há…", dados da mensagem e registro por dia (24/12/2026).
// Uso (TZ=America/Sao_Paulo, o fuso do navegador do teste): FUNCOES=1 ./emulador.sh && node servidor-csp.mjs && node seed.mjs && node t-envio-chat.mjs [album|doc|leitura|ligacao|gps]
import { initializeApp } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
const db = getFirestore(initializeApp({ projectId: "demo-hf" })), parte = process.argv[2] || "", so = (x) => !parte || parte === x;
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const conv = db.doc("conversas/" + U.conv), ms = conv.collection("mensagens"), ha = (min) => Timestamp.fromMillis(Date.now() - min * 60000), A = U.ana, B = U.bruno;
await db.recursiveDelete(ms); await db.doc("ritmo/" + A).delete();
await conv.set({ participantes: [A, B].sort(), ultimaMensagem: "oi", ultimaMensagemRemetenteId: B, atualizadoEm: ha(9), lidoEm: { [A]: ha(1), [B]: ha(30) }, pedido: null, mensagemFixada: null }, { merge: true });
await ms.doc("m1").set({ remetenteId: B, texto: "Me manda as fotos?", criadoEm: ha(9) });
const N = await navegador({ mobile: true }), erros = [];
let trava = null; await N.ctx.route(/\/arquivos$/, async (r) => { if (r.request().method() === "POST" && trava) { const q = await trava(); if (q === "cai") return r.abort(); } return r.continue(); });
const p = await entrar(N.ctx, "ana", "mensagens.html?conversa=" + U.conv); p.on("pageerror", (e) => erros.push(e.message));
await p.waitForSelector('.linha-msg[data-id="m1"]', { timeout: 30000 });
const F = (n) => Array.from({ length: n }, (_, i) => `saida/fotos-pub/env${i % 5}.jpg`), marca = () => p.locator(".msg-visto").allTextContents(), foto = (n) => p.screenshot({ path: `saida/envio-${n}.png` });
if (so("album")) {
  await p.setInputFiles("#inputArquivo", F(5)); await p.waitForSelector("#barraAnexo:not([hidden])"); await p.fill("#texto", "Olha elas"); await p.click("#btnEnviar");
  await p.waitForSelector(".bolha.album", { timeout: 3000 });
  ok(await p.locator(".hf-envio").count() === 0, "sem a barrinha por cima da conversa: já é um álbum na conversa");
  ok(/Enviando…/.test((await marca()).join()) && await p.locator(".env-anel").count() > 0, `andamento na própria mensagem: ${(await marca()).join()}`); await foto("album-indo");
  await p.waitForFunction(() => !document.querySelector(".env-anel"), null, { timeout: 40000 }); await p.waitForTimeout(800);
  const g = (await ms.orderBy("criadoEm").get()).docs.map((d) => d.data()).filter((d) => d.tipoArquivo === "imagem");
  ok(g.length === 5 && g[0].texto === "Olha elas" && !g[1].texto, "as 5 no banco, na ordem, texto só na primeira");
  ok(await p.locator(".bolha.album").count() === 1 && await p.locator(".album-item").count() === 4 && await p.textContent(".album-mais") === "+2", "um quadro só: 4 à vista e +2"); await foto("album");
  ok((await marca()).join() === "Enviada", "embaixo: Enviada");
  await p.locator(".album-item").nth(1).click(); await p.waitForSelector("#visualizador:not([hidden])"); ok(await p.textContent("#visualizadorN") === "2 de 5", "abre na que tocou");
  await p.click("#visualizadorDepois"); await p.click("#visualizadorDepois"); ok(await p.textContent("#visualizadorN") === "4 de 5", "e passa para as outras"); await p.click("#visualizadorFechar");
  await p.locator(".album-item").nth(2).click({ button: "right" }); await p.locator("#menuMsg button", { hasText: "Dados da mensagem" }).click(); await p.waitForSelector(".pv-fundo.on");
  ok(/Enviada/.test(await p.textContent(".pv-fundo")) && /Ainda não/.test(await p.textContent(".pv-fundo")), "dados: enviada e ainda não vista"); await p.keyboard.press("Escape"); await p.waitForTimeout(400);
  await p.reload(); await p.waitForSelector(".bolha.album"); ok(await p.locator(".album-item").count() === 4, "reabrindo a página continua agrupado");
}
if (so("doc")) {
  let solta; trava = () => new Promise((r) => { solta = r; });
  const doc = (n) => ({ name: n, mimeType: "text/plain", buffer: Buffer.from("Lista de material " + n + "\ncimento\n") });
  await p.setInputFiles("#inputDocumento", [doc("um.txt"), doc("dois.txt"), doc("tres.txt")]); await p.waitForSelector("#barraAnexo:not([hidden])"); await p.click("#btnEnviar");
  await p.waitForSelector(".bolha.docs"); ok(await p.locator(".doc-saindo").count() === 3, "3 arquivos num balão, subindo"); await foto("docs-indo");
  await p.locator('.doc-saindo .env-anel').nth(2).click(); await p.waitForTimeout(300); ok(await p.locator(".doc-saindo").count() === 2, "cancelar tira só aquele");
  for (let i = 0; i < 50 && !solta; i++) await p.waitForTimeout(100); solta("cai"); await p.waitForSelector(".msg-visto.erro", { timeout: 15000 });
  ok(/tentar de novo/.test((await marca()).join()), "caiu a internet: " + (await marca()).join(" | ")); await foto("erro");
  trava = null; solta?.(""); await p.locator(".msg-visto.erro").first().click(); await p.waitForFunction(() => !document.querySelector(".doc-saindo"), null, { timeout: 60000 }).catch(() => {}); await p.waitForFunction(() => document.querySelector(".msg-visto")?.textContent === "Enviada", null, { timeout: 15000 }).catch(() => {});
  const d = (await ms.get()).docs.map((x) => x.data()).filter((x) => x.tipoArquivo === "arquivo").map((x) => x.nomeArquivo).sort(); ok(d.join() === "dois.txt,um.txt", "tentar de novo manda, sem repetir e sem o cancelado: " + d.join());
}
if (so("leitura")) {
  await p.fill("#texto", "Viu?"); await p.click("#btnEnviar"); await p.waitForFunction(() => { const l = [...document.querySelectorAll(".linha-msg")].at(-1); return /Viu\?/.test(l.textContent) && l.querySelector(".msg-visto")?.textContent === "Enviada"; });
  await conv.set({ lidoEm: { [B]: Timestamp.now() } }, { merge: true });
  await p.waitForFunction(() => document.querySelector(".msg-visto.visto")?.textContent === "Visto agora", null, { timeout: 8000 }); ok(await p.locator(".msg-visto").count() === 1, "Visto agora, numa linha só: " + (await marca()).join(" | "));
  ok(!(await p.locator(".bolha .check").count()), "nenhum ✓ nos balões"); await foto("visto");
  await p.click(".msg-visto"); await p.waitForSelector(".pv-fundo.on"); ok(/VisualizadaHoje, \d\d:\d\d/.test((await p.textContent(".pv-fundo")).replace(/\s+/g, " ").replace(/ (?=Hoje)/, "")), "dados: visualizada com a hora"); await foto("dados"); await p.keyboard.press("Escape");
  await ms.doc("r1").set({ remetenteId: B, texto: "Vi!", criadoEm: Timestamp.now() }); await p.waitForSelector('.linha-msg[data-id="r1"]'); await p.waitForTimeout(300); ok(!(await p.locator(".msg-visto").count()), "respondeu: o Visto some");
}
if (so("ligacao")) {
  const cs = await db.collection("chamadas").where("conv", "==", U.conv).get(); await Promise.all(cs.docs.map((d) => d.ref.delete()));
  const h = (hr, min) => { const d = new Date(); d.setDate(d.getDate() - 1); d.setHours(hr, min, 0, 0); return Timestamp.fromDate(d); }, C = (id, t, d) => db.doc("chamadas/" + id).set({ de: A, para: B, conv: U.conv, tipo: "video", status: "encerrada", criadoEm: t, aceitaEm: null, fimEm: null, ...d });
  await C("lx1", ha(6), { aceitaEm: ha(5.9), fimEm: ha(5) }); await C("lx2", h(15, 0), { status: "cancelada" }); await C("lx3", h(15, 1), { status: "cancelada" }); await C("lx4", h(15, 2), { status: "cancelada" }); await C("lx5", h(16, 0), { de: B, para: A, status: "perdida" });
  await ms.doc("cham_lx1").set({ remetenteId: A, texto: "", criadoEm: Timestamp.now(), tipoArquivo: "cartao", cartao: { tipo: "chamada", modo: "video", resultado: "encerrada", duracao: 54 } });
  await p.goto(p.url().split("?")[0]); await p.click('.modos [data-modo="chamadas"]'); await p.waitForSelector(".rc-item"); await p.waitForTimeout(1500);
  const l = (await p.locator(".rc-item").allTextContents()).map((x) => x.replace(/\s+/g, " ")); ok(l.length === 2 && /4 chamadas.*1 perdida/.test(l[1]), "uma linha por pessoa em cada dia: " + l.join(" / ")); await foto("registro");
  await p.locator(".rc-item").nth(1).click(); await p.waitForSelector(".rcd-bloco"); await p.waitForTimeout(400);
  const b = p.locator(".rcd-bloco"); ok(await b.count() === 2 && !(await b.nth(0).getAttribute("open") !== null) && await b.nth(1).getAttribute("open") !== null, "histórico: um bloco por dia, o dia tocado aberto");
  const t = (await b.nth(1).textContent()).replace(/\s+/g, " "); ok(/4 chamadas · 1 perdida/.test(t) && /Vídeo \(3\)/.test(t) && /15:00 – 15:02/.test(t), "3 canceladas seguidas numa linha: " + t); await foto("historico");
  await p.goto(p.url().split("?")[0] + "?conversa=" + U.conv); await p.waitForSelector('[data-id="cham_lx1"]'); await p.waitForTimeout(2500); ok(/Você ligou às \d\d:\d\d · 54 s/.test(await p.textContent('[data-id="cham_lx1"]')), "cartão que entrou atrasado diz a hora da ligação: " + (await p.textContent('[data-id="cham_lx1"] small')));
}
if (so("gps")) {
  await db.doc("locais_vivos/vivoTeste123").set({ uid: B, conv: U.conv, participantes: [A, B].sort(), lat: -27.6, lng: -48.5, precisao: 10, rumo: 0, ate: ha(-50), parado: false, criadoEm: ha(10), atualizadoEm: Timestamp.now() });
  await ms.doc("v1").set({ remetenteId: B, texto: "", criadoEm: ha(5), tipoArquivo: "cartao", cartao: { tipo: "local_vivo", id: "vivoTeste123", minutos: 60 } });
  const vistos = new Set(), t0 = Date.now(); while (Date.now() - t0 < 5000) { const x = await p.locator('[data-id="v1"] .lc-tx').textContent({ timeout: 300 }).catch(() => ""); if (x) vistos.add(x); await p.waitForTimeout(60); }
  ok(vistos.size && ![...vistos].some((x) => /Conferindo/.test(x)) && /Ao vivo/.test([...vistos].at(-1)), "GPS nunca diz Conferindo: " + [...vistos].join(" → "));
  ok(await p.locator('[data-id="v1"] .lc-acoes button').first().isVisible(), "Ver ao vivo sempre à mão");
}
ok(!erros.length, "sem erros na página" + (erros.length ? ": " + erros.join(" | ") : "")); await N.browser?.close?.(); process.exit();
