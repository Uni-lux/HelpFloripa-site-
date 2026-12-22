// "Trocar foto" pergunta antes o que fazer (Ver, Tirar foto, Galeria, Remover) no Mensagens e no Perfil.
// Uso: FUNCOES=1 ./emulador.sh && node seed.mjs && FIRESTORE_EMULATOR_HOST=127.0.0.1:8085 node t-foto-opcoes.mjs
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
const req = createRequire(new URL("../functions/", import.meta.url));
const { initializeApp } = req("firebase-admin/app"); const { getFirestore } = req("firebase-admin/firestore");
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
mkdirSync("saida", { recursive: true });
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const esperar = async (fn, ms = 10000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn().catch(() => false)) return true; await new Promise((r) => setTimeout(r, 150)); } return false; };
const uid = U.ana.uid || U.ana, erros = [];
const fotos = async () => [(await db.doc(`usuarios/${uid}`).get()).get("fotoPerfil") || "", (await db.doc(`perfis_publicos/${uid}`).get()).get("fotoPerfil") || ""];
const zerar = (f = "") => Promise.all([db.doc(`usuarios/${uid}`).set({ fotoPerfil: f }, { merge: true }), db.doc(`perfis_publicos/${uid}`).set({ fotoPerfil: f }, { merge: true })]);
process.on("uncaughtException", (e) => { console.log("  ✘", String(e.message).split("\n")[0]); process.exit(1); });

await zerar();
const { ctx, browser } = await navegador({ mobile: true });
let p = await entrar(ctx, "ana", "mensagens.html"); p.setDefaultTimeout(8000); p.on("pageerror", (e) => erros.push(e.message));
// uma imagem de verdade, feita na própria página
const img = Buffer.from(await p.evaluate(() => { const c = document.createElement("canvas"); c.width = 900; c.height = 700; const g = c.getContext("2d"); g.fillStyle = "#2a7"; g.fillRect(0, 0, 900, 700); g.fillStyle = "#fff"; g.fillRect(300, 200, 300, 300); return c.toDataURL("image/jpeg").split(",")[1]; }), "base64");
const arq = { name: "foto.jpg", mimeType: "image/jpeg", buffer: img };
const M = ".pv-fundo .op-lin", rot = (sel) => p.locator(sel).evaluateAll((l) => l.map((b) => (b.querySelector("b") || b.querySelector("span")?.firstChild || b).textContent.trim()));

console.log("Mensagens › Configurações");
await p.locator("#btnConfig").click(); await p.waitForTimeout(700);
await p.locator("#cfgFotoBt").click(); await p.locator(M).first().waitFor();
ok((await rot(M)).join() === "Tirar foto,Escolher da galeria", "sem foto: só tirar e escolher (" + (await rot(M)).join() + ")");
await p.waitForTimeout(400); await p.goBack(); 
ok(await esperar(async () => !(await p.locator(".pv-fundo").count())) && await p.locator("#cfgInicio").isVisible(), "voltar do celular fecha só a gaveta");
await p.locator("#cfgTrocarFoto").click(); await p.waitForTimeout(400);
let [ch] = await Promise.all([p.waitForEvent("filechooser"), p.locator(M, { hasText: "Tirar foto" }).click()]);
ok(await ch.element().getAttribute("capture") === "user", "Tirar foto abre a câmera da frente");
await ch.setFiles(arq); await p.locator(".hfe-btn.pri").waitFor(); await p.waitForTimeout(500); await p.locator(".hfe-btn.pri").click();
ok(await esperar(async () => { const [a, b] = await fotos(); return a.startsWith("data:image/jpeg") && a === b; }), "recorta e salva na conta e no perfil público");
await p.waitForTimeout(900);
await p.locator("#cfgFotoBt").click(); await p.waitForTimeout(500);
ok((await rot(M)).join() === "Ver foto,Tirar foto,Escolher da galeria,Remover foto", "com foto: ver, tirar, escolher e remover");
for (const w of [360, 390]) { await p.setViewportSize({ width: w, height: 760 }); await p.waitForTimeout(150); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll(".pv-fundo .op-lin")].every((b) => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && r.height >= 44; })), `cabe em ${w} px`); }
await p.screenshot({ path: "saida/foto-opcoes-msg.png" });
await p.locator(M, { hasText: /^Ver foto/ }).click();
ok(await esperar(() => p.evaluate(() => { const v = document.getElementById("visualizador"); if (v.hidden) return false; const r = v.querySelector("img").getBoundingClientRect(); return r.width > 100 && v.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); })), "Ver foto mostra a foto por cima de tudo");
await p.waitForTimeout(500); await p.goBack();
ok(await esperar(() => p.evaluate(() => document.getElementById("visualizador").hidden)) && await p.locator("#cfgInicio").isVisible(), "voltar fecha só a foto");
await p.locator("#cfgFotoBt").click(); await p.waitForTimeout(500);
[ch] = await Promise.all([p.waitForEvent("filechooser"), p.locator(M, { hasText: "galeria" }).click()]);
ok(await ch.element().getAttribute("capture") === null, "Escolher da galeria abre a galeria");
// servidor recusando: a conta não fica diferente do perfil público
const antes = await fotos();
await ctx.route(/\/perfil$/, (r) => r.request().method() === "OPTIONS" ? r.continue() : r.abort());
await p.waitForTimeout(400); await p.locator("#cfgFotoBt").click(); await p.waitForTimeout(500);
await p.locator(M, { hasText: "Remover" }).click(); await p.locator(".hf-confirma-fundo button", { hasText: "Remover foto" }).click();
ok(await esperar(async () => /Não foi possível|conexão/i.test(await p.locator("#toast, .toast").last().textContent())), "sem servidor: avisa");
ok((await fotos()).join() === antes.join(), "e nada muda pela metade");
await ctx.unroute(/\/perfil$/);
await p.waitForTimeout(500); await p.locator("#cfgFotoBt").click(); await p.waitForTimeout(500);
await p.locator(M, { hasText: "Remover" }).click(); await p.locator(".hf-confirma-fundo button", { hasText: "Voltar" }).click(); await p.waitForTimeout(700);
ok((await fotos()).join() === antes.join(), "Voltar na pergunta não remove");
await p.locator("#cfgFotoBt").click(); await p.waitForTimeout(500);
await p.locator(M, { hasText: "Remover" }).click(); await p.locator(".hf-confirma-fundo button", { hasText: "Remover foto" }).click();
ok(await esperar(async () => (await fotos()).join() === ","), "Remover tira da conta e do perfil público");
ok(await esperar(async () => !(await p.locator("#cfgAvatar img").count())), "voltam as iniciais");
await p.close();

console.log("Perfil › Editar perfil");
await zerar(antes[0]);
p = await ctx.newPage(); p.setDefaultTimeout(20000); p.on("pageerror", (e) => erros.push(e.message));
await p.goto((process.env.BASE || "http://127.0.0.1:5057/") + "usuarios.html?acao=editar");
await p.locator("#edLocal select").first().waitFor({ state: "attached" }); await p.waitForTimeout(1200);
const O = "#opcoesCorpo button";
await p.locator("#edTrocarFoto").click(); await p.waitForTimeout(500);
ok((await rot(O)).join() === "Tirar foto,Escolher da galeria,Remover foto", "mesmas opções no perfil (" + (await rot(O)).join() + ")");
await p.screenshot({ path: "saida/foto-opcoes-perfil.png" });
await p.locator(O, { hasText: "Remover" }).click(); await p.waitForTimeout(500);
ok(!(await p.locator("#edAvatar img").count()) && (await fotos())[0] === antes[0], "Remover no Editar só vale depois de Salvar");
await p.locator("#edTrocarFoto").click(); await p.waitForTimeout(500);
[ch] = await Promise.all([p.waitForEvent("filechooser"), p.locator(O, { hasText: "Tirar" }).click()]);
ok(await ch.element().getAttribute("capture") === "user", "Tirar foto abre a câmera");
await ch.setFiles(arq); await p.locator(".hfe-btn.pri").waitFor(); await p.waitForTimeout(500); await p.locator(".hfe-btn.pri").click();
ok(await esperar(async () => !!(await p.locator("#edAvatar img").count())), "a foto entra no Editar perfil");
await p.waitForTimeout(600); await p.locator("#folhaEditar [data-fechar]").first().click(); await p.waitForTimeout(900);
// foto grande (segurar) → lápis
const av = await p.locator("#meuPerfil .pf-avatar-wrap").first().boundingBox();
await p.mouse.move(av.x + av.width / 2, av.y + av.height / 2); await p.mouse.down(); await p.waitForTimeout(650); await p.mouse.up();
await p.locator(".fg-lapis").click(); await p.waitForTimeout(700);
ok((await rot(O)).join() === "Tirar foto,Escolher da galeria,Remover foto" && await p.locator(O).first().isVisible(), "o lápis da foto grande abre as mesmas opções");
await p.locator(O, { hasText: "Remover" }).click(); await p.locator(".hf-confirma-fundo button", { hasText: "Remover foto" }).click();
ok(await esperar(async () => (await fotos()).join() === ","), "e Remover vale na hora");
ok(!erros.length, "sem erro nas páginas " + erros.join(" | "));
await browser.close(); process.exit(process.exitCode || 0);
