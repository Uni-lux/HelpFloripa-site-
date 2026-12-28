// Menu lateral (28/12/2026): só linhas simples, abre onde a pessoa estava, marca a página atual, tema e saída no fim.
import { navegador, entrar, BASE } from "./nav.mjs";
let ruim = 0; const ok = (c, t) => { console.log(`${c ? "✔" : "✘"} ${t}`); if (!c) ruim++; };
const { browser, ctx } = await navegador({ mobile: true }); const erros = [];
const p = await entrar(ctx, "ana", "servicos.html"); p.on("pageerror", (e) => erros.push(e.message)); await p.setViewportSize({ width: 360, height: 640 });
await p.waitForTimeout(1500); await p.tap("#btnMenu"); await p.waitForTimeout(600);
const secs = await p.evaluate(() => [...document.querySelectorAll(".gaveta-secao")].filter((s) => s.querySelector("h3")).map((s) => `${s.querySelector("h3").textContent}: ${s.querySelectorAll(".gaveta-item").length}`));
ok(secs.join(" | ") === "Áreas: 8 | Rede social: 2 | Você: 5 | Ajuda: 5 | Aparência: 0", secs.join(" | "));
ok(await p.evaluate(() => document.querySelector('.gaveta-item[aria-current="page"]')?.innerText.trim()) === "Freelances", "a página atual vem marcada");
await p.tap('[data-tema="claro"]').catch(() => {}); ok(await p.evaluate(() => document.documentElement.dataset.theme) === "light", "o tema muda na hora");
await p.evaluate(() => { document.getElementById("gaveta").scrollTop = 0; }); await p.waitForTimeout(250); await p.locator('.gaveta-item[href="automotivo.html"]').scrollIntoViewIfNeeded(); await p.tap('.gaveta-item[href="automotivo.html"]');
await p.waitForURL(/automotivo/); await p.waitForTimeout(1800); await p.tap("#btnMenu"); await p.waitForTimeout(600);
ok(await p.evaluate(() => { const g = document.getElementById("gaveta").getBoundingClientRect(), a = document.querySelector('.gaveta-item[aria-current="page"]').getBoundingClientRect(); return a.top >= g.top && a.bottom <= g.bottom; }), "abre com a página atual à vista");
await p.evaluate(() => { document.getElementById("gaveta").scrollTop = 9999; }); ok(await p.locator("#gavetaSair").isVisible() && /CNPJ/.test(await p.innerText(".gaveta-rodape")), "sair e CNPJ no fim");
await p.tap(".gaveta-fundo", { position: { x: 340, y: 300 } }); await p.waitForTimeout(400); ok(!(await p.evaluate(() => document.body.classList.contains("gaveta-aberta"))), "tocar fora fecha");
ok(!erros.length, "sem erro " + erros.join(" | ")); await browser.close(); process.exit(ruim ? 1 : 0);
