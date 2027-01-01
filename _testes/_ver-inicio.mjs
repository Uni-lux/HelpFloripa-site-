// Fotos do Início com planos pagos, notas e sem Saúde nem Comunidade. Uso: node seed.mjs && node _ver-inicio.mjs nome [claro] [pc] [360] [1920] [fotos]
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U, BASE } from "./nav.mjs";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085"; initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const [nome = "agora"] = process.argv.slice(2), tem = (x) => process.argv.includes(x), claro = tem("claro"), pc = tem("pc"), w = tem("1920") ? 1920 : pc ? 1280 : tem("360") ? 360 : 390;
const ate = Timestamp.fromMillis(Date.now() + 30 * 864e5), T = [nome, claro ? "claro" : "escuro", w].join("-");
for (const [q, plano] of [["bruno", "premium"], ["edu", "pro"]]) await db.doc(`planos/${U[q]}`).set({ plano, ate, desde: Timestamp.now() });
for (const k of ["bruno", "edu", "fabi"]) await db.doc(`notas/neg_${U[k]}_servicos`).set({ total: 3, soma: 13, n5: 1, n4: 2 }, { merge: true });
await db.doc("anuncios/an1").set({ quartos: 2, vagas: 8, area: 5889 }, { merge: true });
if (tem("fotos")) { // fotos de medidas bem diferentes (em pé, deitada, quadrada) para ver o padrão dos cartões
  const { readFileSync } = await import("node:fs"), F = JSON.parse(readFileSync("saida/fotos-medidas.json"));
  await Promise.all([["negocios/" + U.bruno + "_servicos", 0], ["negocios/" + U.edu + "_servicos", 1], ["negocios/" + U.fabi + "_servicos", 2], ["anuncios/an1", 3], ["anuncios/an2", 4]].map(([d, i]) => db.doc(d).update({ fotos: [F[i]] }).catch((e) => console.log(d, e.code)))); }
const { browser, ctx } = await navegador({ mobile: !pc });
await ctx.addInitScript((c) => localStorage.setItem("hf-chat-config", JSON.stringify({ tema: c ? "claro" : "escuro" })), claro);
const p = await entrar(ctx, "ana"); p.on("pageerror", (e) => console.log("ERRO", e.message)); await p.setViewportSize({ width: w, height: pc ? 900 : 800 });
await p.goto(BASE + "index.html"); await p.waitForSelector("#trilhoNovos .mini:not(.esqueleto)", { timeout: 20000 }); await p.waitForTimeout(1500);
await p.screenshot({ path: `saida/ini-${T}-topo.png` });
await p.locator("#secPerto").evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 70)); await p.waitForTimeout(1500); await p.screenshot({ path: `saida/ini-${T}-meio.png` });
await p.locator(".banner").evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 70)); await p.waitForTimeout(2500); await p.screenshot({ path: `saida/ini-${T}-fim.png` });
console.log("sobra de largura:", await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), "esqueletos:", await p.evaluate(() => [...document.querySelectorAll(".esqueleto")].filter((e) => e.offsetWidth).length));
if (pc) { await p.evaluate(() => scrollTo(0, 0)); await p.addStyleTag({ content: ".topo{position:absolute!important;left:0;right:0} .barra-inicio{display:none!important}" }); await p.waitForTimeout(500); }
if (pc) await p.screenshot({ path: `saida/ini-${T}-tudo.png`, fullPage: true });
await browser.close(); process.exit();
