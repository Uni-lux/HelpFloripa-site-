// Fotos das duas partes coloridas de Meus negócios (tipos para criar e plano): node _ver-cor.mjs [claro]. Sem conferência.
import { mkdirSync } from "node:fs";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS } from "./nav.mjs";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085"; initializeApp({ projectId: "demo-hf" });
const db = getFirestore(), claro = process.argv.includes("claro"), s = claro ? "-claro" : ""; mkdirSync("saida/cor", { recursive: true });
const { browser, ctx } = await navegador({ mobile: true });
await ctx.addInitScript((c) => localStorage.setItem("hf-chat-config", JSON.stringify({ tema: c ? "claro" : "escuro" })), claro);
const p = await entrar(ctx, "ana"), pl = db.doc("planos/" + USUARIOS.ana);
for (const [n, d, w] of [["sem", null, 360], ["pro", ["pro", 362, 12], 390], ["plus", ["plus", 5, 1], 390], ["premium", ["premium", 40, 3], 390], ["venceu", ["pro", -1, 1], 390], ["pc", ["pro", 200, 12], 1280]]) {
  if (d) await pl.set({ plano: d[0], ate: Timestamp.fromMillis(Date.now() + d[1] * 864e5), meses: d[2], pedidoId: "x" }); else await pl.delete();
  await p.setViewportSize({ width: w, height: 800 }); await p.goto("http://127.0.0.1:5057/negocios.html"); await p.waitForSelector("#planoBox"); await p.waitForTimeout(1500);
  await p.screenshot({ path: `saida/cor/${n}${s}.png` });
}
await pl.delete(); await browser.close(); process.exit(0);
