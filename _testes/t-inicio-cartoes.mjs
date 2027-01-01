// Início (01/01/2027): cartões com caixa e borda nos dois temas, nada cinza de seção vazia e a cidade pequena aparece mesmo com mais de 60 negócios
// mais novos no Brasil. Uso: node seed.mjs && node t-inicio-cartoes.mjs
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U, BASE } from "./nav.mjs";
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
let ruim = 0; const ok = (c, t) => { console.log(`${c ? "✔" : "✘"} ${t}`); if (!c) ruim++; };
const ha = (dias) => Timestamp.fromMillis(Date.now() - dias * 864e5), lote = db.batch(), JATOBA = 2608057, SP = 3550308;
await db.doc(`planos/${U.bruno}`).set({ plano: "premium", ate: ha(-30), desde: ha(1) });
// 65 de São Paulo mais novos que tudo; em Jatobá/PE, um antigo; no mesmo estado (Recife), outro.
for (let i = 0; i < 65; i++) lote.set(db.doc(`negocios/novo${i}_lojinha`), { donoId: `novo${i}`, tipo: "lojinha", nome: `Loja ${i}`, categoria: "roupas", cidade: "São Paulo", uf: "SP", cidadeIbge: SP, criadoEm: ha(1), atualizadoEm: ha(0) });
lote.set(db.doc("negocios/jat_servicos"), { donoId: "jat", tipo: "servicos", nome: "Eletricista de Jatobá", categorias: ["reparos"], cidade: "Jatobá", uf: "PE", cidadeIbge: JATOBA, criadoEm: ha(200), atualizadoEm: ha(200) });
lote.set(db.doc("negocios/rec_lojinha"), { donoId: "rec", tipo: "lojinha", nome: "Loja do Recife", categoria: "roupas", cidade: "Recife", uf: "PE", cidadeIbge: 2611606, criadoEm: ha(300), atualizadoEm: ha(300) });
lote.set(db.doc("negocios/esc_lojinha"), { donoId: "esc", tipo: "lojinha", nome: "Escondida de Jatobá", oculto: true, categoria: "roupas", cidade: "Jatobá", uf: "PE", cidadeIbge: JATOBA, criadoEm: ha(3), atualizadoEm: ha(3) });
lote.set(db.doc("negocios/med_saude"), { donoId: "med", tipo: "saude", nome: "Clínica Sampa", categoria: "medico", cidade: "São Paulo", uf: "SP", cidadeIbge: SP, criadoEm: ha(5), atualizadoEm: ha(5) });
await lote.commit();

for (const tema of ["claro", "escuro"]) {
  const { browser, ctx } = await navegador({ mobile: true }); const erros = [];
  await ctx.addInitScript((t) => { localStorage.setItem("hf-chat-config", JSON.stringify({ tema: t }));
    if (!localStorage.getItem("hf-busca-local")) localStorage.setItem("hf-busca-local", JSON.stringify({ uf: "PE", cidade: "Jatobá", cidadeIbge: 2608057 }));
    // Toda vez que um retângulo cinza aparece dentro de Saúde, Comunidade, Imóveis ou notas, fica anotado.
    window.__cinza = []; setInterval(() => document.querySelectorAll(".esqueleto").forEach((e) => { const s = e.closest(".secao-home")?.id; if (e.offsetWidth && !window.__cinza.includes(s)) window.__cinza.push(s); }), 30); }, tema);
  const p = await entrar(ctx, "ana"); p.on("pageerror", (e) => erros.push(e.message)); await p.setViewportSize({ width: 360, height: 740 });
  await p.goto(BASE + "index.html"); await p.waitForSelector("#trilhoNovos .mini:not(.esqueleto)", { timeout: 20000 }); await p.waitForTimeout(1200);
  const nomes = await p.locator("#trilhoNovos .mini strong").allTextContents();
  ok(nomes[0] === "Eletricista de Jatobá", `${tema}: a cidade pequena vem primeiro (${nomes.slice(0, 3).join(", ")})`);
  ok(nomes[1] === "Loja do Recife", `${tema}: depois, o mesmo estado`); ok(!nomes.includes("Escondida de Jatobá"), `${tema}: escondido não aparece`);
  ok(/Jatobá/.test(await p.innerText("#t-secNovos")) && /Eletricista/.test(await p.innerText("#trilhoPerto")), `${tema}: título e "Perto de" com a cidade`);
  const v = await p.evaluate(() => [...document.querySelectorAll(".trilho .mini")].filter((e) => e.offsetWidth).map((e) => { const c = getComputedStyle(e); return { r: parseFloat(c.borderTopLeftRadius), b: parseFloat(c.borderTopWidth), cor: c.borderTopColor, fundo: getComputedStyle(document.body).backgroundColor, estilo: c.borderTopStyle, plano: /hf-pl-(plus|pro|premium)/.test(e.className) }; }));
  ok(v.length > 3 && v.every((x) => x.r >= 12 && x.b >= 1 && x.estilo === "solid" && (x.plano || x.cor !== x.fundo)), `${tema}: ${v.length} cartões com canto redondo e borda`);
  for (let y = 0; y < 5; y++) { await p.evaluate(() => scrollBy(0, 600)); await p.waitForTimeout(500); }
  await p.waitForSelector("#trilhoSaude .mini", { timeout: 15000 }).catch(() => {});
  ok(await p.locator("#secSaude").isVisible(), `${tema}: Saúde com alguém aparece`); ok(await p.locator("#secComunidade").isHidden(), `${tema}: Comunidade vazia não aparece`);
  const cinza = await p.evaluate(() => window.__cinza); ok(cinza.every((s) => ["secPerto", "secNovos"].includes(s)), `${tema}: sem retângulo cinza de seção vazia (${cinza.join(", ") || "nenhum"})`);
  ok(await p.evaluate(() => document.documentElement.scrollWidth) <= 360, `${tema}: cabe em 360 px`);
  if (tema === "claro") {
    // Trocou de cidade: a vazia pode passar a ter gente, e a nova cidade é pedida ao servidor.
    await db.doc("comunidade/teste_recife").set({ donoId: U.edu, autorId: U.edu, categoria: "doacao", titulo: "Sofá no Recife", status: "disponivel", cidade: "Recife", uf: "PE", cidadeIbge: 2611606, criadoEm: ha(0), atualizadoEm: ha(0) });
    await p.evaluate(async () => { const src = performance.getEntriesByType("resource").map((r) => r.name).find((n) => /\/local-escolhido\.js/.test(n)); localStorage.setItem("hf-busca-local", JSON.stringify({ uf: "PE", cidade: "Recife", cidadeIbge: 2611606 })); dispatchEvent(new StorageEvent("storage", { key: "hf-busca-local" })); return src; });
    await p.waitForFunction(() => /Recife/.test(document.querySelector("#t-secNovos").textContent), null, { timeout: 15000 }).catch(() => {});
    await p.waitForSelector("#secComunidade:not([hidden]) .cm-mini", { timeout: 15000 }).catch(() => {});
    ok((await p.locator("#trilhoNovos .mini strong").first().textContent()) === "Loja do Recife", "trocar de cidade: a cidade nova vem primeiro"); ok(await p.locator("#secComunidade").isVisible(), "a Comunidade escondida aparece quando passa a ter anúncio");
    await db.doc("comunidade/teste_recife").delete();
  }
  ok(!erros.length, `${tema}: sem erro na página ${erros.join(" | ")}`); await browser.close();
}
console.log(ruim ? `FALHOU ${ruim}` : "TUDO CERTO"); process.exit(ruim ? 1 : 0);
