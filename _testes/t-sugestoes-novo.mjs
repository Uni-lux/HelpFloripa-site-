// Sugestões do Diário refeitas ("Ver todos") e profissão + LinkedIn do perfil saindo junto (26/12/2026).
// Uso: ./emulador.sh && node servidor-csp.mjs && node seed.mjs && node t-sugestoes-novo.mjs [claro]
import { navegador, entrar, USUARIOS as U } from "./nav.mjs"; import fs from "fs";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
initializeApp({ projectId: "demo-hf" }); const db = getFirestore(); const CLARO = process.argv.includes("claro");
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const esperar = async (fn, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await Promise.resolve().then(fn).catch(() => false)) return true; await espera(80); } return false; };
const foto = (n) => fs.existsSync(`saida/modelos-fotos/${n}.jpg`) ? "data:image/jpeg;base64," + fs.readFileSync(`saida/modelos-fotos/${n}.jpg`).toString("base64") : "", agora = Date.now();
for (let i = 0; i < 6; i++) await db.doc(`perfis_publicos/sg${i}`).set({ uid: "sg" + i, nome: "Sugestão Pessoa" + i, nickname: "sugere" + i, cidade: "Florianópolis", uf: "SC", ultimoAcesso: Timestamp.fromMillis(agora - i * 60000), ...(i % 2 ? {} : { fotoCapa: foto(1 + i % 4), fotoPerfil: foto(2) }) });
for (let i = 0; i < 5; i++) await db.doc("diario/sgp" + i).set({ autorId: "sg" + i, nome: "Sugestão Pessoa" + i, fotoPerfil: "", texto: "Texto de teste " + i, mediaUrl: "", mediaTipo: "", criadoEm: Timestamp.fromMillis(agora - i * 60000) });
await db.doc(`pref_publicas/${U.ana}`).set({ profissao: "CEO & Fundadora", pronomes: "ela/dela", redes: ["linkedin", "instagram"] }, { merge: true });
for (const [t, v] of [["linkedin", "ana-souza"], ["instagram", "anasouza"]]) await db.doc(`contatos_perfil/${U.ana}_${t}`).set({ uid: U.ana, tipo: t, valor: v, ver: "todos", em: Timestamp.now() });
const erros = [], A = await navegador({ mobile: true }); await A.ctx.addInitScript((c) => localStorage.setItem("hf-chat-config", JSON.stringify({ tema: c ? "claro" : "escuro" })), CLARO);
const p = await entrar(A.ctx, "ana", "feed.html"); p.on("pageerror", (e) => erros.push(e.message)); await p.setViewportSize({ width: 360, height: 780 });
await esperar(() => p.evaluate(() => { document.getElementById("maisFeed")?.click(); return !!document.querySelector(".feed-sug:not([hidden]) .sug-cartao"); }), 25000);
ok(await p.locator(".feed-sug .sug-cartao").count() >= 2, "cartões no Diário"); await p.locator(".feed-sug").scrollIntoViewIfNeeded(); await espera(700); await p.screenshot({ path: "saida/sug1.png" });
ok(await p.evaluate(() => { const c = document.querySelector(".sug-capa").getBoundingClientRect(); return c.height >= 90 && document.documentElement.scrollWidth <= innerWidth; }), "capa maior, sem passar da tela");
await p.locator(".feed-sug-topo button").click(); ok(await esperar(() => p.evaluate(() => document.querySelectorAll("#folhaSugestoes.aberta .sug-linha").length >= 3)), "Ver todos abre a lista"); await espera(600); await p.screenshot({ path: "saida/sug2.png" });
const n0 = await p.locator("#folhaSugestoes .sug-linha").count(); await p.locator("#folhaSugestoes .sug-tirar").first().click(); await espera(300); ok(await p.locator("#folhaSugestoes .sug-linha").count() === n0 - 1, "dispensar tira da lista");
await p.locator("#folhaSugestoes .btn").first().click(); ok(await esperar(() => p.evaluate(() => /Seguindo/.test(document.querySelector("#folhaSugestoes .sug-linha .btn").textContent))), "seguir pela lista");
// Perfil: 2ª abertura com o servidor lento.
await p.goto("http://127.0.0.1:5057/usuarios.html"); await esperar(() => p.evaluate(() => /CEO/.test(document.querySelector("#meuPerfil .pf-prof")?.innerText || "") && !!document.querySelector("#meuPerfil .pf-prof svg"))); await espera(500);
await p.addInitScript(() => { window.__v = []; const t0 = performance.now(); let nome = 0; const olha = () => { const h = document.querySelector("#meuPerfil [data-el='nome']"), f = document.querySelector("#meuPerfil .pf-prof"); if (h?.textContent && h.getClientRects().length) nome ||= performance.now(); if (nome && !window.__prof && /CEO/.test(f?.textContent || "") && f.querySelector("svg")) window.__prof = performance.now() - nome; if (performance.now() - t0 < 9000) requestAnimationFrame(olha); }; requestAnimationFrame(olha); });
await p.reload(); await esperar(() => p.evaluate(() => window.__prof !== undefined)); const t = await p.evaluate(() => window.__prof); ok(t < 60, `profissão e LinkedIn junto com o nome (${Math.round(t)} ms)`); await espera(800); await p.screenshot({ path: "saida/sug3.png" });
ok(!erros.length, "sem erro na página " + erros.join(" | ")); await A.browser.close(); process.exit();
