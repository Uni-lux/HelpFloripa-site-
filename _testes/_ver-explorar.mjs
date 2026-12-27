// Fotos do Explorar no celular. Uso: node dados-explorar.mjs && node _ver-explorar.mjs [claro] [360]
import { navegador, entrar } from "./nav.mjs";
const claro = process.argv.includes("claro"), w = process.argv.includes("360") ? 360 : 390, T = (claro ? "claro" : "escuro") + (w === 360 ? "-360" : "");
const { browser, ctx } = await navegador({ mobile: true });
await ctx.addInitScript((c) => { localStorage.setItem("hf-chat-config", JSON.stringify({ tema: c ? "claro" : "escuro" })); localStorage.setItem("hf-busca-local", JSON.stringify({ uf: "SC", cidade: "Florianópolis", cidadeIbge: 4205407 })); localStorage.setItem("hf-local-manual", "1"); localStorage.setItem("hf-buscas", '["faxina","#praia","Bruno"]'); }, claro);
const p = await entrar(ctx, "ana", "feed.html?aba=explorar"); p.on("pageerror", (e) => console.log("ERRO", e.message)); await p.setViewportSize({ width: w, height: 800 });
const foto = async (n) => { await p.waitForTimeout(700); await p.screenshot({ path: `saida/ex-${n}-${T}.png` }); };
await p.waitForSelector("#exploraGrade .exp-tile"); await p.waitForTimeout(1200); await foto("1voce");
console.log("largura:", await p.evaluate(() => document.documentElement.scrollWidth - innerWidth));
for (const k of ["alta", "negocios", "enquetes", "comunidade"]) { await p.locator(`#abasExplorar [data-exp=${k}]`).tap(); await p.waitForTimeout(1500); await foto("2" + k); }
await p.locator("#abasExplorar [data-exp=alta]").tap(); await p.locator('.exp-pils [data-tipo=pessoas]').tap(); await foto("3pessoas"); await p.locator('.exp-pils [data-tipo=tudo]').tap();
await p.locator("#btnBuscaExp").tap(); await foto("4busca"); await p.locator("#buscaPessoas").fill("b"); await p.locator("#buscaPessoas").fill("floripa"); await p.waitForTimeout(1800); await foto("5resultado"); await p.goBack(); await p.waitForTimeout(400);
console.log("voltar fecha a busca:", await p.locator("#expBusca").isHidden(), p.url());
await p.locator(".alta-item", { hasText: "#floripa" }).tap(); await p.waitForTimeout(1500); await foto("6tag"); await p.goBack(); await p.waitForTimeout(400);
await p.locator(".alta-item", { hasText: "Lagoa" }).tap(); await p.waitForTimeout(1800); await foto("7lugar"); await p.goBack(); await p.waitForTimeout(400);
await p.locator("#abasExplorar [data-exp=voce]").tap(); await p.waitForTimeout(300); await p.locator("#exploraGrade .exp-tile").first().evaluate((x) => x._hfSegurar()); await foto("8segurar"); await p.goBack(); await p.waitForTimeout(400);
await p.locator("#exploraGrade .exp-tile").first().tap(); await p.waitForTimeout(1500); await foto("9publicacao");
await browser.close(); process.exit();
