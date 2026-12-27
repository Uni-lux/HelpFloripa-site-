// Notas (12/11/2026): caixa de digitação como numa conversa, atalho nas Mensagens com alfinete (tira) e
// Configurações das Mensagens → "Atalho para as Notas" (põe de volta); sem as pílulas Todas/Não lidas.
// Uso: node seed.mjs | tail -1 > saida/seed-ids.json && node t-notas-rapida.mjs
import { navegador, entrar } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const erros = [];
const marca = Date.now().toString(36);
const A = await navegador({ mobile: true });
const p = await entrar(A.ctx, "ana", "mensagens.html");
p.on("pageerror", (e) => erros.push(e.message));
await p.waitForSelector("#convNotas", { timeout: 25000 }); await p.waitForTimeout(800);
ok(await p.locator('.pill[data-filtro="naoLidas"]').count() === 0 && await p.locator('.pill[data-filtro="todas"]').isHidden(), "sem as pílulas Todas e Não lidas");
const av = await p.evaluate(() => getComputedStyle(document.querySelector("#convNotas .notas-av")).backgroundImage);
ok(/notas-avatar\.webp/.test(av), "foto das Notas: a imagem própria (notas-avatar.webp)");
await p.screenshot({ path: "saida/nr-lista.png" });
// alfinete tira o atalho
await p.locator("#convNotas .notas-pin").tap(); await p.waitForTimeout(400);
await p.locator(".hf-confirma-fundo button", { hasText: "Tirar da lista" }).click(); await p.waitForTimeout(600);
ok(await p.locator("#convNotas").count() === 0, "alfinete tira as Notas da lista");
// Configurações → Atalho para as Notas
await p.evaluate(() => document.querySelector('[data-cfg-bool="atalhoNotas"]').closest("label").scrollIntoView());
const cb = p.locator('[data-cfg-bool="atalhoNotas"]');
ok(await cb.count() === 1 && !(await cb.isChecked()), "configuração 'Atalho para as Notas' desligada");
await p.evaluate(() => { const i = document.querySelector('[data-cfg-bool="atalhoNotas"]'); i.checked = true; i.dispatchEvent(new Event("change")); });
await p.waitForTimeout(600);
ok(await p.locator("#convNotas").count() === 1, "ligar nas configurações põe as Notas de volta");
// página das notas: "+" abre a nota em branco e o voltar guarda (27/12/2026: no lugar da caixa de digitação)
const q = await A.ctx.newPage(); q.on("pageerror", (e) => erros.push(e.message));
await q.setViewportSize({ width: 390, height: 844 });
await q.goto("http://127.0.0.1:5057/notas.html"); await q.waitForSelector("#ntGrade .nt-card, #ntGrade .nt-vazio b", { timeout: 20000 }); await q.waitForTimeout(800);
await q.locator("#ntNova").tap(); await q.locator(".nt-op", { hasText: "Nota completa" }).tap(); await q.locator("#edTexto").fill(`Comprar tinta ${marca}\nfalar com o pintor amanhã`); await q.waitForTimeout(700); await q.locator(".nt-ed [data-fechar]").tap(); await q.waitForTimeout(400);
ok(await q.locator(".nt-card", { hasText: `Comprar tinta ${marca}` }).count() === 1, "+ cria a nota e ela entra na lista");
await q.locator("[data-visao=tarefas]").tap(); await q.locator("#ntRapida").fill(`pão ${marca}`); await q.locator("#ntRapidaEnviar").tap(); await q.waitForTimeout(500);
ok(await q.locator(".nt-tl", { hasText: `pão ${marca}` }).count() === 1, "nas Tarefas, + põe na lista de tarefas");
ok(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "sem passar da largura"); await q.screenshot({ path: "saida/nr-notas.png" });
ok(!erros.length, "sem erros" + (erros.length ? ": " + erros.join(" | ") : ""));
await A.browser.close();
