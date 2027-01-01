// Reclamações: cartões, perfil da pessoa (situação, motivos, negócios), voltar do celular e as contas que batem entre si.
// Uso: node seed.mjs && node dados-reclamacoes.mjs && node t-reclamacoes-perfil.mjs [claro] [360]
import { navegador, entrar, BASE, USUARIOS as U } from "./nav.mjs";
let falhas = 0; const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) falhas++; };
const claro = process.argv.includes("claro"), w = Number(process.argv.find((x) => /^\d+$/.test(x))) || 390, erros = [];
const { browser, ctx } = await navegador({ mobile: true }); await ctx.addInitScript((c) => localStorage.setItem("hf-chat-config", JSON.stringify({ tema: c ? "claro" : "escuro" })), claro);
await ctx.addInitScript(() => localStorage.setItem("hf-busca-local", JSON.stringify({ uf: "SC", cidade: "Florianópolis", cidadeIbge: 4205407 })));
const p = await entrar(ctx, "bruno", "sobre.html"); p.setDefaultTimeout(9000); p.on("pageerror", (e) => erros.push(e.message)); await p.setViewportSize({ width: w, height: 800 });
const qtd = async (s, q) => { for (let i = 0; i < 60 && await p.locator(s + ":not(.rq-sk)").count() !== q; i++) await p.waitForTimeout(100); return p.locator(s + ":not(.rq-sk)").count(); };
const tx = (s) => p.locator(s).innerText(), n = (s) => p.locator(s).count(), cards = "#listaRec .rec-card", naTela = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
await p.goto(BASE + "reclamacoes.html"); await p.waitForSelector(cards);
await p.waitForFunction(() => document.querySelector('[data-aba="pendente"] em').textContent === "4");
ok(await qtd(cards, 9) === 9 && /^9 reclamações no Brasil · 56% respondidas$/.test(await tx("#geralRec")), "9 reclamações, com o total e o que foi respondido em cima");
await p.waitForFunction(() => /5 recebidas/.test(document.getElementById("mpTx").textContent)).catch(() => {}); ok(/5 recebidas · 0 enviadas/.test(await tx("#mpTx")) && /^2 /.test(await tx("#mpEspera")), "painel: 5 recebidas, 2 esperando resposta");
ok(await p.evaluate(() => [...document.querySelectorAll("#abasRec button")].every((b) => { const r = b.getBoundingClientRect(); return r.right <= innerWidth && b.scrollWidth <= b.clientWidth + 1; })), "as quatro abas cabem na tela");
ok(await naTela(), "nada passa da largura (lista)");
await p.click('[data-aba="resolvida"]'); ok(await qtd(cards, 2) === 2, "aba Resolvidas filtra"); await p.click('[data-aba="todas"]');
// Lugar e área: uma linha só na página, o resto na gaveta.
ok(await p.evaluate(() => document.getElementById("filtrosRec").offsetHeight < 60) && await p.isHidden("#filterChips"), "busca e filtro numa linha só");
await p.click("#btnFiltrar"); await p.waitForTimeout(200); ok(await naTela(), "nada passa da largura (filtros)"); await p.screenshot({ path: `saida/recl-filtros${claro ? "-claro" : ""}.png` });
await p.click('#filterChips [data-filter="delivery"]'); await p.waitForTimeout(100); ok(/^Ver 2 reclama/.test(await tx("#filtrosVer")), "a gaveta já diz quantas"); await p.goBack(); await p.waitForTimeout(500);
ok(await p.isHidden("#filtrosModal") && await qtd(cards, 2) === 2 && /Delivery/.test(await tx("#filtrosAtivos")), "voltar fecha a gaveta e o filtro Delivery continua, com a etiqueta"); await p.screenshot({ path: `saida/recl-filtrado${claro ? "-claro" : ""}.png` });
await p.click("#filtrosAtivos"); await p.waitForTimeout(150); ok(await qtd(cards, 9) === 9 && await p.isHidden("#filtrosAtivos"), "tocar na etiqueta limpa");
await p.click("#btnFiltrar"); await p.locator("#ondeRec .chip", { hasText: "Florian" }).click(); await p.click('#filterChips [data-filter="automotivo"]'); await p.waitForTimeout(100); await p.click("#filtrosVer"); await p.waitForTimeout(500);
ok(await naTela() && await p.evaluate(() => document.querySelector("#btnBuscar").offsetWidth >= 170) && /Florianópolis\/SC · Automotivo/.test(await tx("#filtrosAtivos")), "filtro comprido não espreme a busca"); await p.click("#filtrosAtivos"); await p.waitForTimeout(150);
// Busca numa tela por cima: sem acento, e a reclamação achada abre dali.
await p.click("#btnBuscar"); await p.fill("#searchInput", "orcamento"); await p.waitForTimeout(150); ok(await qtd("#buscaLista .rec-card", 1) === 1 && await naTela(), "busca acha sem acento"); await p.screenshot({ path: `saida/recl-busca${claro ? "-claro" : ""}.png` });
await p.locator("#buscaLista .rec-card").click(); await p.waitForTimeout(300); ok(!(await p.isHidden("#recModal")), "abre da busca"); await p.goBack(); await p.waitForTimeout(500); ok(await p.isHidden("#recModal") && !(await p.isHidden("#buscaModal")), "voltar cai na busca");
await p.fill("#searchInput", "zzzz"); await p.waitForFunction(() => /Nada/.test(document.getElementById("buscaLista").textContent)).catch(() => {}); ok(/Nada encontrado/.test(await tx("#buscaLista")), "busca sem resultado"); await p.goBack(); await p.waitForTimeout(500); ok(await p.isHidden("#buscaModal") && await qtd(cards, 9) === 9, "voltar de novo cai na lista");
// Aberta: o voltar do celular fecha só ela.
await p.locator(cards).first().click(); await p.waitForSelector("#recModal:not([hidden])"); ok(await n(".rd-passos .feito") === 1 && /5 dias/.test(await tx(".rd-prazo")), "aberta: passo 1 de 3 e o prazo"); ok(await naTela(), "nada passa da largura (aberta)");
await p.waitForTimeout(200); await p.goBack(); await p.waitForTimeout(500); ok(await p.isHidden("#recModal") && /reclamacoes\.html$/.test(p.url()), "voltar fecha a reclamação e continua na página");
// Dela para o perfil de quem reclamou, e voltar.
await p.locator(cards).first().click(); await p.waitForTimeout(200); await p.locator(".rd-lado").first().click(); await p.waitForFunction(() => /Ana/.test(document.getElementById("ppNome").textContent)); await p.waitForTimeout(700);
ok(p.url().includes(`pessoa=${U.ana}`) && !(await p.isHidden("#painelPessoa")) && await tx("#ppEnv") === "2" && await qtd(cards, 2) === 2, "abre o perfil da Ana nas enviadas");
await p.click("#leituraFechar"); await p.waitForTimeout(600); ok(await p.isHidden("#painelPessoa") && await qtd(cards, 9) === 9, "a seta de cima volta para a lista");
// Perfil completo.
await p.click("#mpAbrir"); await p.waitForSelector(".rq-anel"); const r = await tx("#ppResumo");
ok(/60%/.test(r) && /Responde algumas/.test(r) && /1 sem resposta/.test(r) && /1 dia/.test(r), "situação: 60%, sem resposta e tempo"); ok(await n("#ppNome .rq-selo") === 1, "selo de verificado");
ok(/Atraso ou prazo não cumprido\s*2/.test(r), "motivos contados"); ok(/4,5/.test(r) && /31 notas/.test(r), "nota do negócio é a dele"); ok(await naTela(), "nada passa da largura (perfil)");
await p.locator(".rq-negs button", { hasText: "Almeida Auto" }).click(); ok(await qtd(cards, 1) === 1 && await n('.rq-negs [aria-pressed="true"]') === 1, "tocar no negócio mostra só as dele"); await p.locator(".rq-negs button", { hasText: "Almeida Auto" }).click(); ok(await qtd(cards, 5) === 5, "tocar de novo mostra todas");
await p.click('#ppAbas [data-lado="enviadas"]'); await p.waitForTimeout(200); ok(/Você não enviou/.test(await tx("#listaRec")), "enviadas vazias com aviso");
// Outra pessoa, conta sem nada, conta apagada e link de um negócio.
await p.goto(BASE + `reclamacoes.html?pessoa=${U.fabi}`); await p.waitForSelector(".rq-anel"); ok(/Responde todas/.test(await tx("#ppResumo")), "Fabi: responde todas"); await p.click("#ppBts button"); await p.waitForSelector(".rec-escolher-item, .hf-aval-fundo"); ok(await n(".rec-escolher-item") === 2, "abrir reclamação: escolhe entre os negócios dela"); await p.waitForTimeout(200); await p.goBack(); await p.waitForTimeout(400); ok(await n(".rec-escolher-item") === 0 && p.url().includes("pessoa="), "voltar fecha a escolha");
await p.goto(BASE + `reclamacoes.html?pessoa=${U.dani}`); await p.waitForSelector(".rq-anel"); ok(/Sem reclamações/.test(await tx("#ppResumo")) && await n("#listaRec > *") === 0, "sem reclamações: dito uma vez só");
await p.goto(BASE + "reclamacoes.html?pessoa=conta_apagada_2"); await p.waitForSelector(".rq-anel"); ok(/Ex-usuário/.test(await tx("#ppNome")) && /encerrada/.test(await tx("#ppDesde")) && await n("#ppBts > *") === 0, "conta apagada: Ex-usuário, sem botões");
await p.goto(BASE + `reclamacoes.html?negocio=${U.bruno}_automotivo`); await p.waitForSelector(".rq-anel"); ok(await qtd(cards, 1) === 1, "link de um negócio abre só as dele");
ok(!erros.length, "sem erro na página " + erros.join(" | "));
await browser.close(); console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo."); process.exit(falhas ? 1 : 0);
