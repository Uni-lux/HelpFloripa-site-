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
const { browser, ctx } = await navegador({}), p = await entrar(ctx, "ana"), erros = []; p.on("pageerror", (e) => erros.push(e.message));
await p.evaluate(() => localStorage.setItem("hf-sem-rede", "1"));
for (const w of [1000, 1280, 1440, 1920]) { await p.setViewportSize({ width: w, height: 900 }); await p.goto(BASE + "index.html"); await p.waitForSelector("#trilhoNovos .mini:not(.esqueleto)"); await p.evaluate(() => scrollTo(0, 1e5)); await p.waitForTimeout(1500);
  const [r, sobra] = await vazios(p); ok(!r.length && sobra <= 0, `${w} px: tela preenchida, sem vazio à direita ${r.join(", ")}`); }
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
