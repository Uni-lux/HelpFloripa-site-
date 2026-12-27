// Fotos de Meus negócios e planos: node _ver-negocios.mjs PASTA [360] [claro] (precisa do seed). Sem conferência.
import { mkdirSync } from "node:fs";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS } from "./nav.mjs";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
initializeApp({ projectId: "demo-hf" });
const db = getFirestore(), args = process.argv.slice(2), pasta = `saida/${args[0] || "neg"}/`;
mkdirSync(pasta, { recursive: true });
const claro = args.includes("claro"), larg = args.includes("360") ? 360 : 390, suf = (claro ? "-claro" : "") + (larg === 360 ? "-360" : "");
const { browser, ctx } = await navegador({ mobile: true, secoes: true });
await ctx.addInitScript((c) => localStorage.setItem("hf-chat-config", JSON.stringify({ tema: c ? "claro" : "escuro" })), claro);
const alto = async () => { await p.setViewportSize({ width: larg, height: 2600 }); await p.waitForTimeout(300); };
const foto = async (p, n, full = false) => { await p.waitForTimeout(900); await p.screenshot({ path: `${pasta}${n}${suf}.png`, fullPage: full }); console.log(n); };
const plano = (p) => p ? db.doc("planos/" + USUARIOS.bruno).set({ plano: p, ate: Timestamp.fromMillis(Date.now() + 40 * 864e5), meses: 3, pedidoId: "x" }) : db.doc("planos/" + USUARIOS.bruno).delete();
await plano(null);
const p = await entrar(ctx, "bruno"); await p.setViewportSize({ width: larg, height: 780 });
await p.goto("http://127.0.0.1:5057/negocios.html"); await p.waitForTimeout(3500);
await foto(p, "1-sem-plano", true);
await plano("pro"); await p.reload(); await p.waitForTimeout(3000); await foto(p, "2-pro", true); await foto(p, "2-pro-topo"); await p.click("#neg-servicos").catch(() => {}); await foto(p, "2-pro-negocio"); await p.click("#ngEstat").catch(() => {}); await p.waitForTimeout(1500); await alto(); await foto(p, "2-pro-estat"); await p.setViewportSize({ width: larg, height: 780 });
await plano(null);
await p.goto("http://127.0.0.1:5057/negocios.html?planos=1"); await p.waitForTimeout(3000);
await foto(p, "3-planos"); await alto(); await foto(p, "3-planos-todo"); await p.setViewportSize({ width: larg, height: 780 });
for (const t of ["apoio", "parceria"]) { await p.evaluate((t) => document.querySelector(`[data-t="${t}"]`)?.click(), t); await alto(); await foto(p, "4-neg-" + t); await p.setViewportSize({ width: larg, height: 780 }); await p.click(".pl-volta").catch(() => {}); await p.waitForTimeout(400); }
await p.goto("http://127.0.0.1:5057/negocios.html"); await p.waitForTimeout(2500);
await p.evaluate(() => document.querySelector("#neg-imoveis").click()); await foto(p, "5-negocio"); await p.evaluate(() => history.back()); await p.waitForTimeout(500); await p.evaluate(() => { document.querySelector("#neg-servicos").click(); document.querySelector("#ngEditar").click(); }); await p.waitForTimeout(800); await foto(p, "5-form"); await p.evaluate(() => document.querySelectorAll("#folhaNegocio summary").forEach((x) => x.click())); await alto(); await foto(p, "5-form-aberto");
await p.setViewportSize({ width: larg, height: 780 });
await browser.close(); const n2 = await navegador({ mobile: true, secoes: true }); await n2.ctx.addInitScript((c) => localStorage.setItem("hf-chat-config", JSON.stringify({ tema: c ? "claro" : "escuro" })), claro); const a = await entrar(n2.ctx, "ana"); await a.setViewportSize({ width: larg, height: 780 }); await a.goto("http://127.0.0.1:5057/negocios.html"); await a.waitForTimeout(3000); await foto(a, "6-sem-negocio", true);
await n2.browser.close(); process.exit(0);
