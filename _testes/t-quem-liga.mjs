// "Quem pode me ligar" e o selo nas Configurações das mensagens (25/12/2026).
// Uso: node seed.mjs && node t-quem-liga.mjs
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const db = getFirestore(initializeApp({ projectId: "demo-hf" })), A = U.ana, B = U.bruno;
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const esperar = async (fn, ms = 10000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await Promise.resolve().then(fn).catch(() => false)) return true; await new Promise((r) => setTimeout(r, 120)); } return false; };
const pref = db.doc("pref_publicas/" + A), erros = [], chamadas = async () => (await db.collection("chamadas").where("de", "==", B).get()).size;
const zerar = async () => { await Promise.all([pref.delete(), db.doc(`relacoes/${A}_${B}`).delete(), db.doc(`servidor_ligacoes/${B}`).delete(), db.doc("vinculos/" + [A, B].sort().join("_")).delete()]); for (const d of (await db.collection("chamadas").get()).docs) await db.recursiveDelete(d.ref); };
await zerar(); await db.doc("perfis_publicos/" + A).set({ verificado: true }, { merge: true });
await db.doc("conversas/" + U.conv).set({ participantes: [A, B].sort(), ultimaMensagem: "oi", ultimaMensagemRemetenteId: B, atualizadoEm: Timestamp.now(), pedido: null }, { merge: true });

const N = await navegador({ mobile: true }); const p = await entrar(N.ctx, "ana", "mensagens.html"); p.on("pageerror", (e) => erros.push(e.message));
await p.setViewportSize({ width: 360, height: 740 }); await p.waitForTimeout(2500);
await p.locator("#btnConfig").click(); await p.waitForTimeout(900);
ok(await p.locator("#cfgTitulo").textContent() === "Configurações das mensagens" && await p.locator("#cfgTitulo").evaluate((e) => e.scrollWidth <= e.clientWidth && e.getBoundingClientRect().height < 40), "título: Configurações das mensagens (cabe em 360 px, uma linha)");
ok(await p.locator("#cfgSelo").isVisible(), "selo de verificado ao lado do nome");
ok(await esperar(async () => await p.locator("#resLigar").textContent() === "Todos"), "Quem pode me ligar · Todos (padrão)");
await p.screenshot({ path: "saida/cfg-ligar-menu.png" });
await p.locator("#cfgSelo").click(); ok(await esperar(() => p.locator(".hf-confirma-fundo", { hasText: "Perfil verificado" }).isVisible()), "tocar no selo explica"); await p.locator(".hf-confirma-fundo button", { hasText: "Entendi" }).click(); await p.waitForTimeout(600);
await p.locator('[data-cfg-pag="ligar"]').click(); await p.waitForTimeout(400);
ok(await p.locator("#cfgTitulo").textContent() === "Quem pode me ligar" && await p.locator("#cfgLigacoes [role=radio]").count() === 3, "3 escolhas numa página própria");
await p.locator("#cfgLigacoes [role=radio]", { hasText: "Ninguém" }).click();
ok(await esperar(async () => (await pref.get()).data()?.ligacoes === "ninguem" && await p.locator("#cfgLigacoes [aria-checked=true]").textContent().then((t) => t.includes("Ninguém"))), "Ninguém: gravado e marcado");
await p.screenshot({ path: "saida/cfg-ligar-pag.png" });
await p.locator("#painelConfig [data-fechar-painel]").click(); ok(await esperar(async () => await p.locator("#resLigar").textContent() === "Ninguém"), "voltar: o menu mostra Ninguém");

const M = await navegador({ mobile: true, camera: true }); const q = await entrar(M.ctx, "bruno", "mensagens.html"); q.on("pageerror", (e) => erros.push(e.message));
await q.goto(q.url().replace(/mensagens\.html.*/, "mensagens.html?conversa=" + U.conv)); await q.waitForTimeout(2500);
await q.locator("#btnLigar").click();
ok(await esperar(() => q.locator("text=/não recebe ligações suas/").first().isVisible()) && await q.locator(".hfl").count() === 0 && await chamadas() === 0, "quem não pode ligar é avisado na hora e nada toca");
await pref.set({ ligacoes: "seguindo" }); await q.reload(); await q.waitForTimeout(2500);
await q.locator("#btnVideo").click(); ok(await esperar(() => q.locator("text=/não recebe ligações suas/").first().isVisible()) && await chamadas() === 0, "Quem eu sigo: quem a Ana não segue não liga (vídeo também)");
await db.doc(`relacoes/${A}_${B}`).set({ seguidorId: A, seguidoId: B, criadoEm: Timestamp.now() });
await q.waitForTimeout(500); await q.locator("#btnLigar").click();
ok(await esperar(async () => await chamadas() === 1), "a Ana passou a seguir: a ligação sai");
ok(!erros.length, "sem erro na página" + (erros.length ? ": " + erros.join(" | ") : ""));
await zerar(); process.exit();
