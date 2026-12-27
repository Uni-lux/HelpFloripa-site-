// Fotos dos Presentes: node seed.mjs && node dados-perfil.mjs && node _ver-presentes.mjs [claro] [360|390|1280]. Sem conferência. Apaga os presentes do emulador.
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore"; import { mkdirSync } from "node:fs";
import { navegador, entrar, BASE, USUARIOS as U } from "./nav.mjs";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085"; initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const claro = process.argv.includes("claro"), w = Number(process.argv.find((x) => /^\d+$/.test(x))) || 390, s = (claro ? "-claro" : "") + (w === 390 ? "" : "-" + w); mkdirSync("saida/pre", { recursive: true });
for (const d of (await db.collection("presentes").get()).docs) await d.ref.delete();
const T = (h) => Timestamp.fromMillis(Date.now() - h * 36e5), B = { de: U.bruno, deNome: "Bruno Reparos", para: U.ana, paraNome: "Ana Souza" }, A = { de: U.ana, deNome: "Ana Souza", para: U.bruno, paraNome: "Bruno Reparos" };
const L = { r1: { ...B, tipo: "mimo", mimo: "cafe", mensagem: "Obrigado por tudo. Você fez a diferença.", status: "pendente", criadoEm: T(1) }, r2: { ...B, tipo: "pix", valor: 50, status: "aceito", mensagem: "", criadoEm: T(30) }, r3: { ...B, tipo: "produto", negocioId: U.fabi + "_delivery", donoId: U.fabi, negocioNome: "Fabi Lanches", valor: 31, itens: [{ nome: "X-Salada", preco: 18, qtd: 1 }, { nome: "Suco natural", preco: 6.5, qtd: 2 }], status: "usado", mensagem: "Bom apetite!", criadoEm: T(80) }, r4: { ...B, tipo: "vale", negocioNome: "Studio Bela", donoId: U.fabi, valor: 100, status: "recusado", mensagem: "", criadoEm: T(300) },
  e1: { ...A, tipo: "corrida", valor: 30, status: "pendente", mensagem: "", criadoEm: T(3) }, e2: { ...A, tipo: "mimo", mimo: "buque", status: "aceito", mensagem: "Parabéns!", criadoEm: T(50) } };
for (const [k, v] of Object.entries(L)) await db.doc("presentes/ver_" + k).set(v);
for (const u of [U.bruno, U.fabi, U.dani]) await db.doc(`relacoes/${U.ana}_${u}`).set({ tipo: "seguir", seguidorId: U.ana, alvoId: u, criadoEm: T(9) });
await db.doc(`pref_publicas/${U.bruno}`).set({ presentes: "todos" }, { merge: true });
await db.doc(`negocios/${U.fabi}_delivery`).set({ donoId: U.fabi, tipo: "delivery", nome: "Fabi Lanches", cidade: "Florianópolis/SC", itens: [{ nome: "X-Salada", preco: 18 }, { nome: "Suco natural", preco: 6.5 }, { nome: "Batata frita", preco: 15 }], criadoEm: T(99), atualizadoEm: T(1) }, { merge: true });
const { browser, ctx } = await navegador({ mobile: w < 900 }); await ctx.addInitScript((c) => { localStorage.setItem("hf-chat-config", JSON.stringify({ tema: c ? "claro" : "escuro" })); }, claro);
const p = await entrar(ctx, "ana"); p.setDefaultTimeout(8000); p.on("pageerror", (e) => console.log("ERRO", e.message)); await p.setViewportSize({ width: w, height: 800 }); let n = 0;
const foto = async (nome) => { await p.waitForTimeout(600); await p.screenshot({ path: `saida/pre/${String(++n).padStart(2, "0")}-${nome}${s}.png` }); const v = await p.evaluate(() => { const c = document.querySelector(".ent-folha-corpo") || document.documentElement; return c.scrollWidth - c.clientWidth; }); if (v > 0) console.log("passa da largura", nome, v); };
const vai = async (u) => { await p.goto(BASE + u); await p.waitForSelector(".pr-linha,.pr-vazio"); await p.waitForTimeout(1200); }, desce = () => p.evaluate(() => { document.querySelector(".ent-folha-corpo").scrollTop = 9e4; });
await vai("presentes.html"); await foto("lista"); await p.click('[data-aba="enviados"]'); await foto("enviados"); await p.click('[data-aba="recebidos"]'); await p.click("#prQuem"); await foto("quem");
await vai("presentes.html?aba=enviar"); await foto("enviar"); await p.fill("#prBusca", "bru"); await p.waitForSelector("[data-achado]"); await foto("busca"); await p.click("[data-achado]"); await foto("mimo"); await p.click('[data-ocasiao="aniversario"]'); await desce(); await foto("recado");
await p.click('[data-tipo="pix"]'); await p.click("text=R$ 20"); await foto("dinheiro"); await p.click('[data-tipo="produto"]'); await p.waitForSelector("[data-loja]"); await foto("lojas"); await p.click(`[data-loja="${U.fabi}_delivery"]`); await p.click('[data-item="0"]'); await foto("itens"); await desce(); await foto("itens2");
for (const k of ["r1", "r2", "r3", "e1"]) { await vai("presentes.html?id=ver_" + k); await foto("ver-" + k); }
await vai("presentes.html?id=ver_r2"); await p.click("text=Mandar minha chave Pix"); await foto("pix");
for (const d of (await db.collection("presentes").get()).docs) await d.ref.delete(); await vai("presentes.html"); await foto("vazio");
await browser.close(); process.exit();
