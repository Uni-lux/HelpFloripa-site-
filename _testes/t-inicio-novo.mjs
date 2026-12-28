// Início de 28/12/2026: busca única, capas sem foto repetida, ordem da página, menu enxuto e a barra de 6 ícones da rede.
// node t-inicio-novo.mjs [busca] [pagina] [rede] (sem nada = todas; precisa do seed). FIRESTORE_EMULATOR_HOST=127.0.0.1:8085
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U, BASE } from "./nav.mjs";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
let ruim = 0; const ok = (c, t) => { console.log(`${c ? "✔" : "✘"} ${t}`); if (!c) ruim++; };
const partes = process.argv.slice(2), quer = (k) => !partes.length || partes.includes(k);
const agora = Timestamp.now(), feitos = [];
const por = async (c, d) => { feitos.push(c); await db.doc(c).set(d); };

async function busca() {
  // Uma pizzaria no Delivery e um imóvel que falam de "zimbro": só aparecem perguntando ao servidor (antigos, fora dos 60 do Início).
  const velho = Timestamp.fromMillis(Date.now() - 400 * 864e5);
  await por(`negocios/${U.hele}_delivery`, { donoId: U.hele, tipo: "delivery", nome: "Pizzaria do Zimbro", categoria: "pizza", cidade: "Recife/PE", uf: "PE", busca: ["piz", "pizza", "zim", "zimb", "zimbr", "zimbro"], atualizadoEm: velho, criadoEm: velho });
  await por(`negocios/${U.hele}_lojinha`, { donoId: U.hele, tipo: "lojinha", nome: "Zimbro Escondida", categoria: "roupas", oculto: true, busca: ["zim", "zimb", "zimbr", "zimbro"], atualizadoEm: velho, criadoEm: velho });
  await por("anuncios/teste_zimbro", { donoId: U.hele, tipo: "imovel", titulo: "Casa do Zimbro", categoria: "casa", finalidade: "venda", preco: 100000, ativo: true, cidade: "Recife/PE", uf: "PE", busca: ["cas", "casa", "zim", "zimb", "zimbr", "zimbro"], atualizadoEm: velho, criadoEm: velho });
  const { browser, ctx } = await navegador({ mobile: true }); const erros = [];
  const p = await entrar(ctx, "ana"); p.on("pageerror", (e) => erros.push(e.message));
  await p.goto(BASE + "index.html"); await p.waitForSelector("#trilhoNovos .mini:not(.esqueleto)", { timeout: 20000 });
  ok(!(await p.locator("#classeBusca, select").count()), "não pede mais para escolher a área");
  await p.tap("#buscaAbrir"); ok(await p.evaluate(() => document.activeElement?.id) === "ibCampo", "abre já com o campo pronto para escrever");
  await p.fill("#ibCampo", "zimbros"); await p.waitForSelector(".ib-linha", { timeout: 15000 });
  const r = await p.evaluate(() => [...document.querySelectorAll(".ib-sec")].map((s) => [s.dataset.tipo, s.querySelectorAll(".ib-linha").length, s.querySelector(".ib-cab a")?.getAttribute("href")]));
  ok(r.length === 2 && r.some((x) => x[0] === "delivery") && r.some((x) => x[0] === "imoveis"), `acha em mais de uma área, até no plural: ${JSON.stringify(r)}`);
  ok(!/Escondida/.test(await p.innerText("#ibCorpo")), "perfil escondido não aparece");
  ok(r.find((x) => x[0] === "delivery")?.[2] === "delivery.html?q=zimbro", "Ver todos leva à área com a mesma palavra");
  await p.fill("#ibCampo", "<img src=x onerror=alert(1)>"); await p.waitForTimeout(1500); ok(!(await p.locator("#ibCorpo img").count()), "texto estranho aparece só como texto");
  await p.fill("#ibCampo", "de"); await p.waitForTimeout(500); ok(!(await p.locator(".ib-linha").count()), "só \"de\" não traz todo mundo");
  await p.fill("#ibCampo", "zimbro"); await p.waitForSelector(".ib-linha"); await p.waitForTimeout(900);
  await p.locator('.ib-sec[data-tipo="delivery"] .ib-linha').tap(); await p.waitForURL(/delivery\.html/, { timeout: 15000 }); await p.waitForTimeout(1500);
  for (let i = 0; i < 3 && !/index\.html/.test(p.url()); i++) { await p.goBack(); await p.waitForTimeout(900); }
  await p.waitForSelector(".ib-linha", { timeout: 15000 }).catch(() => {});
  ok(await p.inputValue("#ibCampo") === "zimbro" && await p.locator(".ib-linha").count() > 0, "voltando do perfil, a busca está como estava");
  await p.goBack(); await p.waitForTimeout(700); ok(await p.locator("#buscaInicio").isHidden() && /index\.html/.test(p.url()), "voltar fecha a busca e fica no Início");
  await p.tap("#buscaAbrir"); await p.waitForTimeout(300); ok(/zimbro/i.test(await p.innerText("#ibCorpo")), "a busca feita fica nas recentes");
  await ctx.setOffline(true); await p.fill("#ibCampo", "quibebe"); await p.waitForTimeout(500);
  await p.waitForSelector(".ib-vazio", { timeout: 25000 }).catch(() => {}); const t = await p.innerText("#ibCorpo"); ok(!/Nada para/.test(t), `sem internet não diz que não existe: "${t.replace(/\n/g, " ")}"`); await ctx.setOffline(false);
  await p.goto(BASE + "index.html?q=pintura"); await p.waitForSelector(".ib-linha", { timeout: 15000 }); ok(/Edu Pinturas/.test(await p.innerText("#ibCorpo")) && !/q=/.test(p.url()), "endereço com ?q= abre a busca (página 404)");
  await p.goto(BASE + "nao-existe.html"); await p.fill("#termo", "pintura"); await p.press("#termo", "Enter"); await p.waitForSelector(".ib-linha", { timeout: 20000 }); ok(true, "a busca da página 404 usa a mesma");
  ok(!erros.length, `sem erro na página ${erros.join(" | ")}`); await browser.close();
}
async function pagina() {
  const { browser, ctx } = await navegador({ mobile: true }); const p = await entrar(ctx, "ana"); await p.setViewportSize({ width: 360, height: 740 });
  await p.goto(BASE + "index.html"); await p.waitForSelector("#trilhoPerto .mini:not(.esqueleto)", { timeout: 20000 }); await p.waitForTimeout(800);
  const v = await p.evaluate(() => { const y = (s) => document.querySelector(s).getBoundingClientRect().top; return { ordem: y(".classes-grade") < y("#secPerto") && y("#secPerto") < y("#secNovos") && y("#secNovos") < y(".banner"), larga: document.documentElement.scrollWidth, fotos: [...document.querySelectorAll(".mini .capa")].filter((c) => /servicos-480|imoveis-480/.test(c.style.backgroundImage)).length, capas: [...document.querySelectorAll("#trilhoPerto .hf-capa, #trilhoNovos .hf-capa")].map((c) => c.dataset.capa) }; });
  ok(v.ordem, "pessoas antes do anúncio"); ok(v.larga <= 360, `cabe em 360 px (${v.larga})`); ok(!v.fotos && new Set(v.capas).size >= 3, `sem foto emprestada; capa pela profissão: ${[...new Set(v.capas)].join(", ")}`);
  ok(/Perto de Florianópolis/.test(await p.innerText("#t-secPerto")), "o título diz a cidade da conta");
  await p.tap("#btnMenu"); await p.waitForTimeout(700);
  const m = await p.evaluate(() => [...document.querySelectorAll("#gaveta .gaveta-item")].filter((a) => a.offsetWidth).map((a) => [a.innerText.trim(), a.getAttribute("href"), Math.round(a.getBoundingClientRect().height)]));
  ok(m.length === 21 && !m.some((x) => /\n/.test(x[0])) && m.every((x) => x[2] >= 44), `menu com ${m.length} linhas simples`);
  const links = m.map((x) => x[1]).filter(Boolean); for (const l of links) { const s = (await p.request.get(BASE + l)).status(); if (s !== 200) ok(false, `${l}: ${s}`); }
  await p.goto(BASE + "imoveis.html"); await p.waitForSelector(".vt-imo", { timeout: 20000 }); ok(await p.locator(".vt-imo .hf-capa").count() > 0, "imóvel sem foto usa a capa da área");
  for (const u of ["reclamacoes", "ajuda", "contato", "termos", "seguranca", "sobre", "profissionais", "clientes", "socios-parcerias", "diretrizes", "privacidade", "como-ordenamos"]) { await p.goto(BASE + u + ".html"); await p.waitForTimeout(500); const w = await p.evaluate(() => [document.documentElement.scrollWidth, !!document.querySelector(".selo-classe")?.getClientRects().length]); if (w[0] > 360 || w[1]) ok(false, `${u}: ${w}`); }
  ok(true, "Reclamações e as 11 institucionais conferidas em 360 px");
  await p.goto(BASE + "termos.html"); await p.tap(".doc-indice h2 button"); ok(await p.locator(".doc-indice a").first().isVisible(), "Nesta página abre no toque");
  await browser.close();
}
async function rede() {
  const { browser, ctx } = await navegador({ mobile: true, rede: true }); const p = await entrar(ctx, "ana"); await p.setViewportSize({ width: 360, height: 740 });
  await p.goto(BASE + "rede.html?aba=perfil"); const q = (re) => p.frames().find((f) => f.parentFrame() && re.test(f.url()));
  const ate = async (f, ms = 25000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch?.(() => false) ?? f()) return true; await p.waitForTimeout(150); } return false; };
  const nomes = (f) => f?.evaluate(() => [...document.querySelectorAll("#barraRede a")].map((a) => a.dataset.barra).join()).catch(() => "");
  const certo = "inicio,diario,explorar,comunidade,mensagens,perfil";
  for (const re of [/usuarios\.html/, /feed\.html/, /mensagens\.html/]) { await ate(async () => (await nomes(q(re))) === certo, 30000); ok((await nomes(q(re))) === certo, `${re.source}: 6 ícones na mesma ordem`); }
  ok((await p.locator("#barraCasca a").count()) === 6, "a barra da casca também tem 6");
  const f = q(/usuarios\.html/); ok(await f.evaluate(() => { const l = [...document.querySelectorAll("#barraRede a")].map((a) => a.getBoundingClientRect()); return l.every((r) => r.top === l[0].top && r.width >= 55); }), "uma linha só, todos fáceis de tocar");
  await f.tap("#barraRede [data-barra=inicio]"); ok(await ate(async () => !!q(/index\.html/) && await p.evaluate(() => !!document.querySelector(".pagina-cima.por-cima")), 15000), "Início abre por cima, sem recarregar a rede");
  await p.goBack(); const volta = () => p.evaluate(() => `${!!document.querySelector(".pagina-cima.por-cima")} ${window.__hfShell.atual}`); await ate(async () => (await volta()) === "false perfil", 6000); ok((await volta()) === "false perfil", `voltar cai no Perfil (${await volta()})`);
  // A mesma barra no Início e nas vitrines (28/12/2026): mesmos 6, no mesmo lugar, e cada um leva à aba certa.
  const lugares = (alvo) => alvo.evaluate(() => [...document.querySelectorAll("#barraRede a")].map((a) => { const b = (a.querySelector(".bi, .mini-av")).getBoundingClientRect(); return `${a.dataset.barra}:${Math.round(b.left)},${Math.round(innerHeight - b.top)},${Math.round(b.width)}`; }).join(" "));
  const daRede = await lugares(q(/usuarios\.html/));
  for (const k of ["explorar", "comunidade"]) {
    await q(/usuarios\.html/).tap("#barraRede [data-barra=inicio]"); await ate(async () => !!q(/index\.html/) && await p.evaluate(() => !!document.querySelector(".pagina-cima.por-cima")), 15000); await ate(async () => p.frames().filter((x) => /index\.html/.test(x.url())).length === 1, 6000); await p.waitForTimeout(700); // a página fechada pelo voltar só sai do quadro 1,5 s depois
    if (k === "explorar") { const l = await lugares(q(/index\.html/)); ok(l === daRede, `Início: ícones no mesmo lugar da rede\n    ${l}\n    ${daRede}`); }
    await q(/index\.html/).tap(`#barraRede [data-barra=${k}]`); await ate(async () => (await volta()) === `false ${k}`, 8000); ok((await volta()) === `false ${k}`, `Início → ${k} (${await volta()})`);
    await p.evaluate(() => window.__hfShell.ir("perfil")); await p.waitForTimeout(900);
  }
  for (const f2 of [/feed\.html/, /usuarios\.html/]) ok(!(await q(f2).evaluate(() => document.querySelector('header.topo a[href="index.html"]'))), `${f2.source}: sem a casinha no topo`);
  await p.goto(BASE + "automotivo.html"); await p.waitForTimeout(1500); ok((await nomes(p.mainFrame())) === certo, "vitrine: os mesmos 6");
  await p.tap("#barraRede [data-barra=explorar]"); await p.waitForURL(/rede\.html\?aba=explorar/, { timeout: 15000 }).catch(() => {}); ok(/aba=explorar/.test(p.url()), "vitrine aberta sozinha → Explorar");
  await browser.close();
}
try { await Promise.all([quer("busca") && busca(), quer("pagina") && pagina(), quer("rede") && rede()]); } catch (e) { ok(false, e.stack.slice(0, 500)); }
await Promise.all(feitos.map((c) => db.doc(c).delete())); console.log(ruim ? `${ruim} falha(s)` : "tudo certo"); process.exit(ruim ? 1 : 0);
