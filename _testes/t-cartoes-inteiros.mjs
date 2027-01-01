// Cartões com textos difíceis (dono, 01/01/2027: "não aparecer quebrados"): em 320, 360 e 390 px, 2 e 3 por linha, nada é cortado no meio. O que não cabe sai
// inteiro; só o nome (2 linhas) e um pedaço que sozinho passa da largura podem ganhar "…". Uso: node seed.mjs && node t-cartoes-inteiros.mjs [foto]
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { navegador, entrar, BASE } from "./nav.mjs";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085"; initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
let falhas = 0; const ok = (c, t) => { console.log((c ? "ok   " : "FALHA ") + t); if (!c) falhas++; };
const T = Timestamp.now(), l = db.batch(), foto = process.argv.includes("foto");
const base = { bairro: "Centro", status: "ativo", telefone: "48999990000", fotos: [], criadoEm: T, atualizadoEm: T };
const LUG = [["São José do Vale do Rio Preto", "RJ", 3305158], ["Florianópolis", "SC", 4205407], ["Itu", "SP", 3523909]];
const NOME = ["Clínica Odontológica Especializada Sorriso da Ilha Ltda", "Otorrinolaringologistasassociadosdesantacatarina", "Zé"];
const CAT = { servicos: ["aulas", "limpeza", "pintura"], delivery: ["pizza", "acai", "hamburguer"], lojinha: ["roupas", "casa", "roupas"], saude: ["medico", "psicologo", "dentista"], automotivo: ["mecanica", "guincho", "mecanica"] };
for (const t in CAT) for (let i = 0; i < 9; i++) { const k = i % 3, [cidade, uf, cidadeIbge] = LUG[(i + (i > 2)) % 3];
  l.set(db.doc(`negocios/ci${i}_${t}`), { ...base, cidade, uf, cidadeIbge, donoId: `ci${i}${t}`, tipo: t, nome: NOME[k], categoria: CAT[t][k], categorias: [CAT[t][k], CAT[t][(k + 1) % 3]], descricao: "x", tempoMin: 30, tempoMax: 120, taxaEntrega: k ? 1250.5 : 0, precoDesde: [98765.43, 0, 50][k],
    diferenciais: k === 1 ? ["urgencia"] : [], atendimento: ["online"], saude: { profissao: CAT.saude[k], especialidades: ["Terapia cognitivo-comportamental infantil"], modalidades: ["online", "domicilio"], valorConsulta: [1250.5, 0, 90][k], convenios: k === 1 ? ["Unimed"] : [], particular: true },
    itens: [{ nome: "Camisa social de manga comprida em algodão egípcio azul", preco: [12345.67, 80, 0][k], precoAntigo: [19999.99, 100, 0][k], estoque: k === 1 ? 1 : 5 }] });
  if (i < 6) l.set(db.doc(`planos/ci${i}${t}`), { plano: i < 3 ? "premium" : "plus", ate: Timestamp.fromMillis(Date.now() + 9e8), desde: T }); }
for (let i = 0; i < 9; i++) { const [cidade, uf, cidadeIbge] = LUG[i % 3]; l.set(db.doc("anuncios/ci" + i), { ...base, cidade, uf, cidadeIbge, bairro: i % 2 ? "Jardim Nossa Senhora do Perpétuo Socorro" : "Centro", tipo: "imovel", ativo: true, donoId: "cii" + i, titulo: NOME[i % 3], finalidade: ["venda", "aluguel", "temporada"][i % 3], categoria: "casa", preco: [12500000, 125000.5, 90][i % 3], quartos: 12, vagas: 10, area: 12500 }); }
for (const t in CAT) for (const i of [2, 4, 7]) l.set(db.doc(`notas/neg_ci${i}_${t}`), { total: 1234, soma: 5800, n1: 0, n2: 0, n3: 0, n4: 234, n5: 1000 });
await l.commit();
const { browser, ctx } = await navegador({ mobile: true }); const p = await entrar(ctx, "ana"); const erros = []; p.on("pageerror", (e) => erros.push(e.message));
const medir = () => p.evaluate(() => {
  const r = (e) => e.getBoundingClientRect(), ruins = []; let n = 0;
  for (const c of document.querySelectorAll(".vt-pd, a.mini:not(.vaga)")) { if (!r(c).width) continue; n++; const nome = c.querySelector(".nm, .tx strong")?.textContent.slice(0, 14), ma = (x, e) => ruins.push(`${x} [${nome}] ${e.textContent}`);
    for (const cx of c.querySelectorAll(".pd-t, .pd-specs, .pd-preco, .vd-preco-prod, .pcs, .pd-tag")) { const a = r(cx); if (!a.width) continue; fs = [...cx.children].filter((e) => e.tagName !== "svg");
      if (cx.classList.contains("pd-preco") && cx.querySelector(".vd-preco-prod")) continue;
      const vis = fs.filter((e) => r(e).top < a.bottom - 3 && r(e).bottom > a.top + 3);
      if (fs.length && !vis.length) ma("linha vazia", cx);
      for (const e of vis) { if (r(e).top < a.top - 2 || r(e).bottom > a.bottom + 3) ma("meia letra", e); if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth && !(vis.length === 1 && e === fs[0] && !cx.matches(".pd-tag, .pd-preco, .vd-preco-prod"))) ma("cortado", e); } }
    const pr = c.querySelector(".pd-preco b, .pd-preco strong"); if (pr) { const a = r(pr), q = r(pr.closest(".pd-preco")); if (a.top < q.top - 3 || a.bottom > q.bottom + 3 || pr.scrollWidth > pr.clientWidth + 1 && pr.clientWidth) ma("sem o valor", pr); }
    const s = c.querySelector(".selo-pro, .hm-pro"), t = c.querySelector(".pd-tag, .tag"), ro = c.querySelector(".pd-rosto"); const bate = (x, y) => x && y && r(x).width && r(y).width && r(x).left < r(y).right && r(y).left < r(x).right && r(x).top < r(y).bottom && r(y).top < r(x).bottom;
    if (bate(s, t) || bate(ro, t)) ma("etiqueta por cima", t);
    const lu = c.querySelector(".pd-lugar, .lugar"), es = lu?.querySelector(".hf-estrelas"); if (es && !es.classList.contains("novo")) { const a = r(es), q = r(lu); if (a.bottom > q.bottom + 2 || a.right > q.right + 2) ma("nota cortada", lu); } if (es && !lu.textContent.trim()) ma("sem lugar", c);
    if (c.scrollWidth > c.clientWidth + 1) ma("passou da borda", c.querySelector(".tx"));
  }
  return { n, ruins: [...new Set(ruins)], lado: document.documentElement.scrollWidth - innerWidth };
});
for (const pg of ["servicos", "delivery", "shopping", "imoveis", "saude", "automotivo", "index"]) {
  await p.setViewportSize({ width: 360, height: 800 }); await p.goto(`${BASE}${pg}.html`); await p.waitForSelector(pg === "index" ? "a.mini:not(.vaga):not(.esqueleto)" : ".vt-pd", { timeout: 20000 }); await p.waitForTimeout(1200);
  for (const modo of pg === "index" ? [""] : ["2", "3"]) {
    if (modo) await p.locator(".vt-modos-ver button").nth(Number(modo)).evaluate((b) => b.click()); await p.waitForTimeout(250);
    for (const w of [320, 360, 390]) { await p.setViewportSize({ width: w, height: 800 }); await p.waitForTimeout(120); const r = await medir(); ok(r.n > 0 && !r.ruins.length && r.lado <= 0, `${pg} ${w}px ${modo ? modo + " por linha" : ""}: ${r.n} cartões inteiros ${r.ruins.slice(0, 6).join(" | ")}`); }
    if (foto) { await p.evaluate(() => (document.querySelector("#vtGrade") || document.querySelector("a.mini"))?.scrollIntoView()); await p.screenshot({ path: `saida/ci-${pg}-${modo || 0}.png` }); }
  }
}
await p.setViewportSize({ width: 360, height: 800 });
for (const [pg, sel] of [["servicos", ".vt-pd"], ["index", "a.mini"]]) {
  await p.goto(`${BASE}${pg}.html`); await p.waitForSelector(sel + " .hf-sigla", { timeout: 20000 }); await p.waitForTimeout(1200);
  const s = p.locator(sel + " .hf-sigla", pg === "index" ? {} : { hasText: /São José|SJVRP/ }).first(); const inteiro = (await s.getAttribute("aria-label")).replace("Ver nome completo: ", ""); await s.scrollIntoViewIfNeeded(); const t = await s.textContent(); await s.click(); await p.waitForTimeout(300);
  ok(t.length <= inteiro.length && await p.locator(".hf-nome-inteiro").textContent() === inteiro && (pg === "index" || p.url().includes(pg)) && !/negocio=/.test(p.url()) && await p.locator(".vt-modal").count() === 0, `${pg}: a sigla "${t}" mostra o nome inteiro sem abrir o cartão`);
  if (foto) await p.screenshot({ path: `saida/ci-sigla-${pg}.png` });
  await p.mouse.click(180, 20); await p.waitForTimeout(200); ok(await p.locator(".hf-nome-inteiro").count() === 0, "  some no próximo toque");
}
{ const r = await p.evaluate(async () => { const { formasCurtas: f } = await import("./siglas.js"), { arrumarNome: a, erroNome: e } = await import("./nome-padrao.js"); return [f("São José do Vale do Rio Preto").at(-1), f("Zé").length, a("LOJA   DA  MARIAAAAA SILVA!!!! 🔥🔥🔥"), a("SENAI"), a("João III"), !!e("Ligue (48) 99999-0000", "negocio"), !!e("x".repeat(46), "negocio"), e("Padaria do Zé", "negocio")]; }); ok(JSON.stringify(r) === JSON.stringify(["SJVRP", 1, "Loja da Maria Silva! 🔥", "SENAI", "João III", true, true, ""]), "siglas e nomes no padrão " + JSON.stringify(r)); }
{ const r = await p.evaluate(async () => { const c = await import("./capa-tipo.js"), v = await import("./vitrine.js"), falta = []; for (const t in v.CATEGORIAS) { const ja = {}; for (const k in v.CATEGORIAS[t]) { const d = c.desenhoDaCategoria(t, k); if (ja[d] || (k !== "outros" && d === c.desenhoDaCategoria(t, ""))) falta.push(`${t}:${k}`); ja[d] = k; } } return falta; }); ok(!r.length, "cada profissão com o seu ícone " + r.join(" ")); }
await p.goto(BASE + "servicos.html"); await p.waitForSelector(".vt-pd"); ok(await p.evaluate(() => [...document.querySelectorAll(".vt-pd")].every((c) => c.querySelector(".pd-area > svg path, .pd-area > svg rect, .pd-area > svg circle"))), "ícone da profissão em todo cartão");
ok(!erros.length, "sem erro na página " + erros.join(" | ")); await browser.close(); console.log(falhas ? falhas + " FALHA(S)" : "TUDO CERTO"); process.exit(falhas ? 1 : 0);
