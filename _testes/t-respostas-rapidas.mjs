// Respostas rápidas do Mensagens numa página própria (26/12/2026). Uso: ./emulador.sh + node servidor-csp.mjs → node seed.mjs → node t-respostas-rapidas.mjs [claro]
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
let ruins = 0; const ok = (c, m) => { if (!c) ruins++; console.log(c ? "  ✔" : "  ✘", m); }; const tema = process.argv[2] === "claro" ? "claro" : "escuro";
const { browser, ctx } = await navegador({ mobile: true }); await ctx.addInitScript((x) => localStorage.setItem("hf-chat-config", JSON.stringify({ tema: x })), tema);
try {
  const p = await entrar(ctx, "ana", "mensagens.html"), erros = []; p.on("pageerror", (e) => erros.push(e.message)); await p.waitForFunction(() => document.getElementById("carregandoApp")?.hidden, null, { timeout: 25000 }); await p.waitForTimeout(800);
  const salvas = () => p.evaluate((u) => JSON.parse(localStorage.getItem("hf-chat-respostas-" + u) || "[]"), U.ana), t = p.locator("#rrTexto"), add = p.locator("#rrAdd");
  await p.click("#btnConfig"); await p.locator('.cfg-ir[data-cfg-pag="conversas"]').click(); await p.click("#btnRespostas"); await p.waitForTimeout(400);
  const b = await t.boundingBox(), a = await add.boundingBox(), W = p.viewportSize().width; ok(b.width > W - 45 && b.height >= 100 && a.width > W - 45 && a.height >= 48, `campo e botão da largura da tela (${Math.round(b.width)}×${Math.round(b.height)})`); ok(await add.isDisabled(), "vazio: Adicionar apagado");
  await t.tap(); await p.waitForTimeout(200); ok(await t.evaluate((e) => { const c = getComputedStyle(e); return c.outlineStyle === "none"; }), "sem o contorno laranja"); ok(await t.evaluate((e) => e.scrollHeight <= e.clientHeight + 1), "o exemplo cabe inteiro");
  await t.fill("Olá! Obrigado pelo contato, já te respondo."); await add.tap(); await t.fill("Já estou a caminho\nchego em 10 minutos"); await add.tap(); ok((await salvas()).length === 2 && await p.locator(".rr-item").count() === 2 && await t.inputValue() === "", "salva e limpa o campo");
  await t.fill("Já estou a caminho\nchego em 10 minutos"); await add.tap(); ok((await salvas()).length === 2, "repetida não entra"); await p.screenshot({ path: `saida/rr-${tema}.png` });
  await p.locator(".rr-item .tx").first().tap(); ok(await add.textContent() === "Salvar" && await p.locator("#rrCancelar").isVisible(), "tocar numa resposta edita"); await t.fill("Oi! Já respondo."); await add.tap(); ok((await salvas())[0] === "Oi! Já respondo." && (await salvas()).length === 2, "edição grava no mesmo lugar");
  await t.fill("x".repeat(400)); ok((await t.inputValue()).length <= 400 && await p.evaluate(() => document.getElementById("rrTexto").maxLength === 300), "limite de 300"); await t.fill("");
  await p.locator(".rr-item .rm").first().tap(); ok((await salvas()).length === 1, "lixeira remove"); await p.goBack(); await p.waitForTimeout(400); ok(await p.locator("#cfgTitulo").textContent() === "Escrita e atalhos" && await p.locator("#rrResumo").textContent() === "1", "voltar cai em Escrita e atalhos, com o número"); await p.screenshot({ path: `saida/rr-lista-${tema}.png` });
  ok(await p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth) && !erros.length, "sem erro " + erros.join("|"));
} catch (e) { ok(false, e.message.split("\n")[0]); } await browser.close(); process.exit(ruins ? 1 : 0);
