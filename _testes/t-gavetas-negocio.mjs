// Prints do dono (26/12/2026): faixa do horário, gavetas Atendimento e Perfil sem caixas nem cores sobrando, e o "Flash indisponível" no app (relógio inteiro, emoji sem corte).
// Uso: ./emulador.sh + node servidor-csp.mjs → node seed.mjs → node t-gavetas-negocio.mjs [escuro|claro]   (as duas podem rodar juntas)
import { navegador, entrar, USUARIOS as U } from "./nav.mjs"; import { readFileSync } from "node:fs";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085"; initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
let ruins = 0; const ok = (c, m) => { if (!c) ruins++; console.log(c ? "  ✔" : "  ✘", m); };
const RETRATO = /retrato\.js\?v=\d+/.exec(readFileSync("../conversa-nativa.js", "utf8"))[0];
const tema = process.argv[2] === "claro" ? "claro" : "escuro", conv = [U.ana, U.bruno].sort().join("_"), id = "gnflash-" + tema, pub = db.doc(`perfis_publicos/${U.bruno}`);
const antes = (await pub.get()).data().atendimento; await pub.update({ atendimento: { ativo: true, semana: ["09:00-18:00", "09:00-18:00", "09:00-18:00", "", "09:00-18:00", "", "09:00-18:00"], almoco: "12:00-13:00" } });
await db.doc(`conversas/${conv}/mensagens/${id}`).set({ remetenteId: U.ana, texto: "", tipoArquivo: "cartao", cartao: { tipo: "flash", acao: "reacao", flashId: "naoexiste" + tema, autorId: U.bruno, nome: "Bruno", emoji: "😍" }, criadoEm: Timestamp.now() });
const { browser, ctx } = await navegador({ mobile: true }); await ctx.addInitScript((x) => localStorage.setItem("hf-chat-config", JSON.stringify({ tema: x })), tema);
try {
  const p = await entrar(ctx, "ana", `mensagens.html?conversa=${conv}`), erros = []; p.on("pageerror", (e) => erros.push(e.message));
  await p.waitForSelector(`[data-id="${id}"] .rsp-mini.sumiu`, { timeout: 25000 }); await p.waitForTimeout(800);
  const r = await p.evaluate(async ([id, m]) => { const { retratar } = await import("./" + m), b = document.querySelector(`[data-id="${id}"] .bolha`), q = retratar(b), e = b.querySelector(".rsp-emoji").getBoundingClientRect(), R = b.getBoundingClientRect(); return { relogio: q.l.some((x) => JSON.stringify(x).includes("M3.5 12a8.5") && JSON.stringify(x).includes("7.5")), dentro: e.right <= R.right + .5 && e.bottom <= R.bottom + .5 }; }, [id, RETRATO]);
  ok(r.relogio, "Flash indisponível: o relógio vai inteiro para o app"); ok(r.dentro, "o emoji da reação cabe no cartão");
  await p.waitForSelector("#faixaAtend:not([hidden])", { timeout: 9000 }); await p.screenshot({ path: `saida/gn-faixa-${tema}.png` });
  const vaza = () => p.evaluate(() => { const c = document.querySelector(".pv-corpo"); return c.scrollWidth > c.clientWidth + 1 || [...c.querySelectorAll("*")].some((e) => e.getBoundingClientRect().right > innerWidth + 1); });
  await p.locator("#faixaAtend").tap(); await p.waitForTimeout(600); ok(await p.locator(".pv-dia:not(.pv-fim)").count() === 7 && await p.locator(".pv-fim", { hasText: "almoço" }).count() === 1 && await p.locator(".pv-dia.hoje").count() === 1 && await p.locator(".pv-dia.fech").count() === 2, "Atendimento: 7 dias e a pausa, hoje marcado"); ok(await p.evaluate(() => [...document.querySelectorAll(".pv-dia")].every((e) => { const c = getComputedStyle(e); return c.borderLeftWidth === "0px" && c.backgroundColor === "rgba(0, 0, 0, 0)" && c.borderRadius === "0px"; })), "nenhuma linha com bordinha azul nem caixa"); ok(!(await vaza()), "nada passa da borda"); await p.screenshot({ path: `saida/gn-atendimento-${tema}.png` });
  await p.locator(".pv-btn", { hasText: "Ver perfil e negócios" }).tap(); await p.waitForSelector(".pv-neg", { timeout: 15000 }); await p.waitForTimeout(700);
  ok(await p.locator(".pv-perfil h3").textContent().then((t) => /Bruno/.test(t)) && (await p.locator(".pv-id").textContent()).startsWith("@"), "Perfil: nome, @ e cidade"); const l = await p.locator(".pv-l2").first().textContent(); ok(/ · (Novo|\d,\d \(\d+\))/.test(l), "negócio numa linha: " + l); ok(!(await vaza()), "nada passa da borda");
  await p.screenshot({ path: `saida/gn-perfil-${tema}.png` }); await p.locator(".pv-neg").first().tap(); ok(await p.waitForSelector(".vt-modal", { timeout: 15000 }).then(() => true, () => false), "tocar no negócio abre ele"); ok(!erros.length, "sem erro " + erros.join("|"));
} catch (e) { ok(false, e.message.split("\n")[0]); } finally { await browser.close(); await db.doc(`conversas/${conv}/mensagens/${id}`).delete(); if (tema === "escuro" && antes) { await new Promise((r) => setTimeout(r, 1000)); } }
process.exit(ruins ? 1 : 0);
