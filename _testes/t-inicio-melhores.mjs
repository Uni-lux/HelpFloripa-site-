// Início (01/01/2027): "Mais bem avaliados" do Brasil inteiro (não só entre os 60 mais recentes) e a tela do computador sem vazios.
// Uso: node seed.mjs && node t-inicio-melhores.mjs
import { navegador, entrar, BASE } from "./nav.mjs";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085"; initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
// Nenhuma fileira termina antes da borda da página, e nada passa da largura.
const vazios = (p) => p.evaluate(() => { const m = document.querySelector("main.pagina"), cs = getComputedStyle(m), r = m.getBoundingClientRect(), dir = r.right - parseFloat(cs.paddingRight), ruim = [], vis = [...m.children].filter((x) => x.getClientRects().length);
  for (const x of vis) { const c = x.getBoundingClientRect(); if (c.right < dir - 2 && !vis.some((y) => y !== x && y.getBoundingClientRect().top === c.top && y.getBoundingClientRect().left > c.right)) ruim.push(x.id || x.className); }
  for (const t of m.querySelectorAll(".trilho, .mob-faixa, .classes-grade, .anuncie")) { if (!t.getClientRects().length || !t.children.length) continue; if (t.lastElementChild.getBoundingClientRect().right < t.getBoundingClientRect().right - 3) ruim.push(t.id || t.className); }
  return [ruim, document.documentElement.scrollWidth - innerWidth, m.getBoundingClientRect().width]; });
// Um padrão só: todo cartão visível com a mesma largura, a mesma altura e a mesma foto 4:3, em qualquer fileira.
const padrao = (p) => p.evaluate(() => { const v = [...document.querySelectorAll(".trilho .mini:not(.esqueleto), .trilho .cm-mini")].filter((x) => x.offsetWidth), c = v.map((x) => x.querySelector(".capa, .cm-mini-capa")); const u = (l) => Math.max(...l) - Math.min(...l);
  return { n: v.length, larg: u(v.map((x) => x.getBoundingClientRect().width)), alt: u(v.map((x) => x.getBoundingClientRect().height)), foto: u(c.map((x) => x.getBoundingClientRect().width / x.getBoundingClientRect().height)), prop: c[0].clientWidth / c[0].clientHeight }; });
const igual = (m) => m.n > 5 && m.larg < 1.5 && m.alt < 2 && m.foto < .03 && Math.abs(m.prop - 4 / 3) < .03;
const { browser, ctx } = await navegador({}), p = await entrar(ctx, "ana"), erros = []; p.on("pageerror", (e) => erros.push(e.message));
await p.evaluate(() => localStorage.setItem("hf-sem-rede", "1"));
for (const w of [1000, 1280, 1440, 1920]) { await p.setViewportSize({ width: w, height: 900 }); await p.goto(BASE + "index.html"); await p.waitForSelector("#trilhoNovos .mini:not(.esqueleto)"); await p.evaluate(() => scrollTo(0, 1e5)); await p.waitForTimeout(1500);
  const [r, sobra] = await vazios(p); ok(!r.length && sobra <= 0, `${w} px: tela preenchida, sem vazio à direita ${r.join(", ")}`);
  const m = await padrao(p); ok(igual(m), `${w} px: cartões do mesmo tamanho em todas as fileiras ${JSON.stringify(m)}`); }
ok(await p.evaluate(() => { const c = getComputedStyle(document.querySelector(".hh-texto h1")).color, f = document.querySelector(".hh-foto").getBoundingClientRect(), h = document.querySelector(".hero-home"); return c === "rgb(255, 255, 255)" && getComputedStyle(h).backgroundColor === "rgb(2, 10, 24)" && Math.abs(f.right - h.getBoundingClientRect().right) < 1; }), "painel escuro com a foto até a borda e letra branca");
const cl = await p.evaluate(async () => Promise.all([...document.querySelectorAll(".classe-card")].map(async (x) => { const u = /url\("?([^")]+)/.exec(getComputedStyle(x).backgroundImage)?.[1] || "", i = new Image(); i.src = u; const ok = await i.decode().then(() => i.naturalWidth >= 480, () => false), ic = x.querySelector(".ic use").getAttribute("href"); return { foto: /\.webp$/.test(u) && ok, icone: /^#cl-/.test(ic) && !!document.querySelector(ic), fundo: getComputedStyle(x.querySelector(".ic")).backgroundColor, topo: Math.round(x.querySelector("strong").getBoundingClientRect().top) }; })));
ok(cl.length === 6 && cl.every((x) => x.foto && x.icone && x.fundo === cl[0].fundo && x.topo === cl[0].topo), "as 6 classes no mesmo padrão: foto, ícone da mesma família e título na mesma altura");
const vg = p.locator("#trilhoImoveis .vaga").first(); ok(await vg.isVisible() && /tipo=imoveis/.test(await vg.getAttribute("href")), "lugar que sobra vira convite para anunciar");
await p.click("#secPerto .hm-filtro .t-imoveis"); await p.waitForTimeout(700); ok(igual({ ...(await padrao(p)) }) && await p.evaluate(() => document.getElementById("secPerto").classList.contains("meia")), "filtrar não muda o tamanho nem o lugar da seção");
await p.setViewportSize({ width: 360, height: 740 }); await p.goto(BASE + "index.html"); await p.waitForSelector("#trilhoNovos .mini:not(.esqueleto)"); await p.evaluate(() => scrollTo(0, 1e5)); await p.waitForTimeout(1500);
ok(igual(await padrao(p)) && !(await p.locator(".vaga:visible").count()), "360 px: o mesmo padrão, sem os convites " + JSON.stringify(await padrao(p))); await p.setViewportSize({ width: 1440, height: 900 });
const lote = db.batch(), feitos = [], base = { tipo: "servicos", categoria: "Pintura", status: "ativo", cidade: "Rio Branco", uf: "AC", cidadeIbge: 1200401 };
const por = (c, d) => { const r = db.doc(c); lote.set(r, d); feitos.push(r); };
for (let i = 0; i < 65; i++) por(`negocios/mb${i}_servicos`, { ...base, donoId: "mb" + i, nome: "Recente " + i, atualizadoEm: Timestamp.fromMillis(Date.now() - i * 1000), criadoEm: Timestamp.now() });
por("negocios/mbTop_servicos", { ...base, donoId: "mbTop", nome: "Campeão do Acre", atualizadoEm: Timestamp.fromMillis(Date.now() - 400 * 864e5), criadoEm: Timestamp.fromMillis(Date.now() - 500 * 864e5) });
por("notas/neg_mbTop_servicos", { total: 20, soma: 100, n5: 20, topo: 4.8435 });
por("negocios/mbEsc_servicos", { donoId: "mbEsc", guardado: true }); por("notas/neg_mbEsc_servicos", { total: 30, soma: 150, n5: 30, topo: 4.8909 });
await lote.commit();
try {
  await p.evaluate(() => { localStorage.removeItem("hf-validade"); }); await p.goto(BASE + "index.html");
  await p.waitForSelector("#trilhoTop .mini", { timeout: 20000 }); await p.waitForTimeout(1500);
  const t = await p.textContent("#trilhoTop"); ok(/Campeão do Acre/.test(t), "o mais bem avaliado do país aparece, mesmo parado há mais de um ano");
  const nomes = await p.$$eval("#trilhoTop .mini", (l) => l.map((x) => x.innerText.trim())); ok(nomes.length && nomes.every((x) => !/undefined|null/.test(x)) && !/mbEsc/.test(await p.innerHTML("#trilhoTop")), "negócio escondido não aparece");
  const [r] = await vazios(p); ok(!r.length, "com muitos cartões também fica cheio " + r.join(", "));
} finally { const l = db.batch(); feitos.forEach((r) => l.delete(r)); await l.commit(); }
ok(!erros.length, "sem erro " + erros.join(" | ")); await browser.close(); process.exit();
