// Fotos das Reclamações: node seed.mjs && node dados-reclamacoes.mjs && node _ver-reclamacoes.mjs [claro] [360|390|1280]. Sem conferência, só mostra o que passa da largura.
import { mkdirSync, readFileSync } from "node:fs"; import { navegador, entrar, BASE, USUARIOS as U } from "./nav.mjs";
const claro = process.argv.includes("claro"), w = Number(process.argv.find((x) => /^\d+$/.test(x))) || 390, ANTES = process.env.ANTES, s = (ANTES ? "-antes" : "") + (claro ? "-claro" : "") + (w === 390 ? "" : "-" + w); mkdirSync("saida/recl", { recursive: true });
const { browser, ctx } = await navegador({ mobile: w < 900 }); await ctx.addInitScript((c) => { localStorage.setItem("hf-chat-config", JSON.stringify({ tema: c ? "claro" : "escuro" })); localStorage.setItem("hf-busca-local", JSON.stringify({ uf: "SC", cidade: "Florianópolis", cidadeIbge: 4205407 })); }, claro);
if (ANTES) await ctx.route(/\/(reclamacoes\.html|reclamacoes\.js|info\.css|categoria\.css)(\?.*)?$/, (r) => { const f = new URL(r.request().url()).pathname.slice(1); return r.fulfill({ body: readFileSync(`${ANTES}/${f}`), contentType: f.endsWith("html") ? "text/html" : f.endsWith("js") ? "text/javascript" : "text/css" }); });
const p = await entrar(ctx, "bruno"); p.setDefaultTimeout(8000); p.on("pageerror", (e) => console.log("ERRO", e.message)); await p.setViewportSize({ width: w, height: 800 }); let n = 0;
const foto = async (nome, full = true) => { await p.waitForTimeout(700); await p.screenshot({ path: `saida/recl/${String(++n).padStart(2, "0")}-${nome}${s}.png`, fullPage: full }); const v = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (v > 0) console.log("passa da largura", nome, v); };
const vai = async (u) => { await p.goto(BASE + u); await p.waitForSelector("#listaRec .rec-card, #listaRec .lista-vazia strong, .rq-anel"); await p.waitForTimeout(600); };
await vai("reclamacoes.html"); await foto("todas");
await p.locator(".rec-card").first().click(); await foto("detalhe", false);
await vai(`reclamacoes.html?pessoa=${U.bruno}`); await foto("meu-perfil");
await vai(`reclamacoes.html?pessoa=${U.fabi}`); await foto("perfil-fabi");
await vai(`reclamacoes.html?pessoa=${U.ana}&lado=enviadas`); await foto("perfil-ana");
await vai(`reclamacoes.html?pessoa=${U.dani}`); await foto("perfil-vazio");
await browser.close(); process.exit();
