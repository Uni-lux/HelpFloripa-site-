// Nova publicação refeita (26/12/2026): cada tipo (Texto, Foto, Vídeo, Enquete, Perguntas) e cada ferramenta, do toque até a publicação gravada.
// Uso: ./emulador.sh && node servidor-csp.mjs && node seed.mjs && STORAGE=1 node t-publicar.mjs [claro]
import { createRequire } from "module"; import { existsSync, readFileSync, writeFileSync } from "fs"; import { execFileSync, execSync } from "child_process";
import { navegador, entrar, garantirImagem, USUARIOS as U } from "./nav.mjs";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
const req = createRequire(new URL("../functions/", import.meta.url).pathname), { initializeApp } = req("firebase-admin/app"), { getFirestore, Timestamp } = req("firebase-admin/firestore");
initializeApp({ projectId: "demo-hf" }); const db = getFirestore(), CLARO = process.argv.includes("claro");
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; }, IMG = garantirImagem("saida/publicar.png"), VID = new URL("saida/publicar.webm", import.meta.url).pathname;
if (!existsSync(VID)) execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-f", "lavfi", "-i", "testsrc=size=320x568:rate=15:duration=2", "-c:v", "libvpx", VID]);
await db.doc(`relacoes/${U.ana}_${U.bruno}`).set({ tipo: "seguir", seguidorId: U.ana, alvoId: U.bruno, criadoEm: Timestamp.now() });
for (const c of ["diario", "agendadas"]) for (const d of (await db.collection(c).where("autorId", "==", U.ana).get()).docs) if (/^tp /.test(d.data().texto || d.data().dados?.texto || "")) await d.ref.delete();
await db.doc("ritmo/" + U.ana).delete();
const RG = new URL("saida/regras-storage-teste.rules", import.meta.url).pathname;
writeFileSync(RG, readFileSync(new URL("../firestore.rules", import.meta.url), "utf8").replaceAll("https://firebasestorage[.]googleapis[.]com/", "(https://firebasestorage[.]googleapis[.]com|http://127[.]0[.]0[.]1:9199)/"));
execSync(`node trocar-regras.mjs ${RG}`);
const A = await navegador({ mobile: true }); await A.ctx.addInitScript((t) => { localStorage.setItem("hf-chat-config", JSON.stringify({ tema: t })); for (const k of Object.keys(localStorage)) if (k.startsWith("hf-pub-auto-")) localStorage.removeItem(k); }, CLARO ? "claro" : "escuro");
const p = await entrar(A.ctx, "ana", "feed.html"); await p.setViewportSize({ width: 360, height: 760 });
const erros = []; p.on("pageerror", (e) => erros.push(e.message)); let galerias = 0; p.on("filechooser", () => galerias++);
await p.waitForSelector("#btnComporFeed"); await p.waitForFunction(() => !!window.__hfAbrirFlash, null, { timeout: 20000 });
const w = (n) => p.waitForTimeout(n), T = (s) => p.locator(s).first();
const abrir = async () => { await T("#btnComporFeed").click(); await p.waitForSelector("#folhaPublicar.aberta"); await w(500); };
const ordem = (a, b) => p.evaluate(([a, b]) => document.querySelector(a).getBoundingClientRect().bottom <= document.querySelector(b).getBoundingClientRect().top + 1, [a, b]);
const achar = async (tx, col = "diario") => { for (let i = 0; i < 40; i++) { const d = (await db.collection(col).where("autorId", "==", U.ana).get()).docs.map((x) => (col === "agendadas" ? { quando: x.data().quando, ...x.data().dados } : x.data())).find((x) => String(x.texto || "").startsWith(tx)); if (d) return d; await w(400); } return null; };
const publicar = async (tx, col) => { await T("#pubEnviar").click(); const d = await achar(tx, col); await p.waitForSelector("#folhaPublicar.aberta", { state: "detached", timeout: 500 }).catch(() => {}); await w(700); return d; };
const enquadrar = async () => { await p.waitForSelector(".hfe-btn.pri:enabled", { timeout: 15000 }); await w(400); await p.locator(".hfe-btn.pri").last().click(); await p.waitForSelector(".hfe-fundo", { state: "detached", timeout: 15000 }); };
const folha = async (bt) => { await T(bt).click(); await p.waitForSelector("#folhaLista.aberta"); await w(500); };
const dentro = () => p.evaluate(() => { const cx = document.querySelector("#folhaLista .folha-caixa").getBoundingClientRect(); return [...document.querySelectorAll("#listaCorpo :is(button, input:not([type=checkbox]), p)")].filter((e) => e.offsetWidth).every((e) => { const r = e.getBoundingClientRect(); return r.left >= cx.left + 6 && r.right <= cx.right - 6; }); });

// "+": só o formulário
await abrir(); ok(galerias === 0 && await p.locator(".pub-tipo.ativo[data-tipo=texto]").count() === 1, "“+” abre o formulário em Texto, sem galeria");
const tp = await p.locator(".pub-tipo:visible").evaluateAll((l) => l.map((b) => { const r = b.getBoundingClientRect(), s = b.querySelector("span").getBoundingClientRect(); return { n: b.innerText.trim(), h: r.height, cabe: s.left >= r.left - .5 && s.right <= r.right + .5 }; }));
ok(tp.map((x) => x.n).join() === "Texto,Foto,Vídeo,Enquete,Perguntas" && tp.every((x) => x.h >= 44 && x.cabe), "os 5 tipos inteiros em 360 px");
// Texto + ferramentas
await T("#pubTitulo").fill("Obra"); await T("#pubTexto").fill("tp texto"); await T("#pubHashtag").click(); ok((await T("#pubTexto").inputValue()).endsWith(" #"), "Hashtag põe o # no texto"); await T("#pubTexto").fill("tp texto #obra");
ok(/#obra/.test(await T("#pubTagsPrev").textContent()) && await p.locator("#pubModelos .pub-modelo").count() === 3, "texto: hashtag reconhecida e 3 modelos");
await folha("#pubMarcar"); await p.locator("#listaCorpo .btn", { hasText: "Marcar" }).first().click(); await w(500); ok(await dentro(), "Marcar: nada encosta na borda"); await p.keyboard.press("Escape"); await w(500); ok(await p.locator("#pubMarcados .chip-extra").count() === 1, "Marcar: a pessoa aparece");
await folha("#pubLocal"); await p.locator(".linha-local", { hasText: "Sua cidade" }).click({ timeout: 8000 }); await w(500); ok(/Florianópolis/.test(await T("#pubLocalBox").textContent()), "Local: a cidade entra");
await folha("#pubAjustes"); ok(!(await p.locator(".pub-regras").isVisible()) && await dentro(), "Ajustes curtos, com o detalhe fechado"); await p.locator(".pub-ajustes .pa-chip", { hasText: "Seguidores" }).click(); await p.locator(".pub-ajustes .enq-chave").first().click(); await p.locator(".pub-regras-box summary").click(); ok(await p.locator(".pub-regras").isVisible(), "tocar mostra o que cabe no tipo"); await p.keyboard.press("Escape"); await w(500);
await T("#pubPublicoFerr").click(); await p.waitForSelector(".pa-pagina"); await w(500); await p.keyboard.press("Escape"); await w(600); ok(await p.locator("#folhaPublicar.aberta").count() === 1, "Público abre e volta ao formulário");
await T("#pubVerPrevia").click(); await w(600); ok(await p.locator(".pub-previa-post .post-card").count() === 1, "Ver como vai ficar"); await p.keyboard.press("Escape"); await w(500);
let d = await publicar("tp texto"); ok(d?.tipo === "texto" && d.titulo === "Obra" && d.tags?.includes("obra") && d.marcados?.includes(U.bruno) && d.local?.nome && d.quemComenta === "seguidores" && d.ocultarNotas === true, "Texto publicado com título, hashtag, marcação, local e ajustes");
// Agendar e rascunho
await abrir(); await T("#pubTexto").fill("tp agendada"); await folha("#pubAgendar"); ok(await dentro(), "Agendar: campos e botão com margem");
const q = new Date(Date.now() + 26 * 36e5), iso = new Date(q.getTime() - 180 * 6e4).toISOString(); await p.locator("#listaCorpo input[type=date]").fill(iso.slice(0, 10)); await p.locator("#listaCorpo input[type=time]").fill(iso.slice(11, 16)); await p.locator("#listaCorpo .btn.pri").click(); await w(400);
ok((await T("#pubEnviar").textContent()) === "Agendar", "o botão vira Agendar"); d = await publicar("tp agendada", "agendadas"); ok(d && Math.abs(d.quando.toMillis() - q.getTime()) < 90000, "agendada para o dia e a hora escolhidos");
await abrir(); await T("#pubTexto").fill("tp rascunho"); await T("#pubSalvarRascunho").click(); await w(1500); await T("#pubTexto").fill(""); await folha("#pubRascunhos"); await p.locator("#listaCorpo .rascunho", { hasText: "tp rascunho" }).first().locator("button", { hasText: "Abrir" }).click(); await w(500); ok((await T("#pubTexto").inputValue()) === "tp rascunho", "Rascunhos: salva e abre de volta");
// Foto
await T("#pubTipoFoto").click(); await w(300); ok(galerias === 0, "tocar em Foto não abre a galeria sozinha"); ok(await ordem("#pubPrevia", "#pubTexto") && await p.locator("#pubModelosBox").isHidden(), "Foto: a escolha vem antes do texto, sem modelos de texto");
await T("#pubTexto").fill("tp foto"); let [fc] = await Promise.all([p.waitForEvent("filechooser"), T("#pubEscolher").click()]); await fc.setFiles(IMG); await enquadrar(); ok(await p.locator("#pubPrevia img").count() === 1, "a galeria só abre ao tocar em Escolher as fotos");
d = await publicar("tp foto"); ok(d?.tipo === "foto" && !!d.mediaUrl, "Foto publicada");
// Vídeo
if (await (await abrir(), p.locator("#pubTipoVideo").isVisible())) { await T("#pubTipoVideo").click(); await w(300); ok(await ordem("#pubPrevia", "#pubTexto"), "Vídeo: a escolha vem antes do texto"); await T("#pubTexto").fill("tp video"); [fc] = await Promise.all([p.waitForEvent("filechooser"), T("#pubEscolher").click()]); await fc.setFiles(VID); await p.waitForSelector("#pubPrevia video"); await w(1200); d = await publicar("tp video"); ok(d?.tipo === "video" && d.mediaTipo === "video", "Vídeo publicado"); }
else ok(false, "Vídeo: rodar com STORAGE=1");
// Enquete
await abrir(); await T("#pubEnqueteBtn").click(); await w(300); ok(await ordem("#pubEnquete", "#pubTexto") && await p.locator("#pubModelosBox").isHidden(), "Enquete: a pergunta vem antes do texto, sem modelos de texto");
await T("#pubEnviar").click(); await w(400); ok(await p.locator("#folhaPublicar.aberta").count() === 1 && /pergunta da enquete/.test(await p.locator(".toast").last().textContent()), "enquete vazia não publica e explica");
await T("#pubEnquete .pe-pergunta").fill("Qual cor?"); await p.locator("#pubEnquete .pe-opcao input").nth(0).fill("Azul"); await p.locator("#pubEnquete .pe-opcao input").nth(1).fill("Verde"); await T("#pubTexto").fill("tp enquete"); ok(await p.locator('#pubModelos [data-modelo="duelo"]').count() === 1, "enquete com pergunta: modelos de enquete");
d = await publicar("tp enquete"); ok(d?.enquete?.opcoes?.length === 2 && d.enquete.fimEm, "Enquete publicada, com prazo");
// Perguntas
await abrir(); await T("#pubCaixaBtn").click(); await w(300); ok(await ordem("#pubCaixa", "#pubTexto"), "Perguntas: a pergunta vem antes do texto"); await T("#pubTexto").fill("tp caixa"); await p.locator("#pubCaixa .enq-chave").click(); d = await publicar("tp caixa"); ok(d?.caixa?.pergunta && d.caixa.anonima === true, "Perguntas publicada, anônima");
ok(!erros.length && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "sem erro na página " + erros.join(" | "));
execSync("node trocar-regras.mjs main"); await A.browser.close(); process.exit();
