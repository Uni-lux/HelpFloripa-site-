// O painel conta certo com MAIS do que cabia antes (5.000 contas, 3.000 negócios, 2.000 pagamentos), pelo servidor e sem ele.
// Deixa 6.200 contas no emulador: reinicie o emulador depois (apagar tantas de uma vez trava os gatilhos dele).
//   node seed.mjs; node t-escala-painel.mjs [aqui]     (aqui = função fora do ar: conta no aparelho)
import { navegador, entrar } from "./nav.mjs";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
const R = createRequire(import.meta.url), { initializeApp } = R("firebase-admin/app"), { getFirestore, Timestamp } = R("firebase-admin/firestore");
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const semServidor = process.argv[2] === "aqui"; let ruins = 0;
const ok = (c, t, x = "") => { console.log(c ? "✔" : "✘", t, c ? "" : x); if (!c) ruins++; };
const DIA = 864e5, id = (i) => "zzesc" + String(i).padStart(23, "0"), N = 6200, agora = Date.now(), T = (n) => Timestamp.fromMillis(agora - n * DIA);
const LUG = [["SC", "Florianópolis", "4205407"], ["SP", "São Paulo", "3550308"], ["BA", "Salvador", "2927408"]];
async function encher() {
  const w = db.bulkWriter();
  for (let i = 0; i < N; i++) {
    const [uf, cidade, ibge] = LUG[i % 3], criadoEm = T(i % 200), base = { nome: "Conta " + i, nickname: "zzesc" + i, cidade, uf, cidadeIbge: ibge, criadoEm };
    w.set(db.doc("perfis_publicos/" + id(i)), { ...base, ultimoAcesso: T(i % 100) });
    w.set(db.doc("usuarios/" + id(i)), { ...base, uid: id(i), dataNascimento: `${1960 + (i % 40)}-01-01`, endereco: { bairro: i % 2 ? "Centro" : "Trindade" } });
    if (i < 3400) w.set(db.doc(`negocios/${id(i)}_servicos`), { donoId: id(i), tipo: "servicos", nome: "Negócio " + i, criadoEm: T(i % 60), atualizadoEm: T(1) });
    if (i < 2300) w.set(db.doc("planos_pedidos/zzesc" + i), { uid: id(i), nome: "Conta " + i, plano: "plus", meses: 1, valor: 29.9, status: "pago", criadoEm: T(i % 300), decididoEm: T(i % 300) });
  }
  await w.close();
}
const contar = async (q) => (await q.count().get()).data().count, br = (n) => Number(n).toLocaleString("pt-BR");

const { browser, ctx } = await navegador({ secoes: true });
try {
  for (const d of (await db.collection("painel_resumo").get()).docs) await d.ref.delete(); // começa sem contagem pronta
  if (!(await db.doc("perfis_publicos/" + id(N - 1)).get()).exists) { await encher(); await new Promise((r) => setTimeout(r, 25000)); } // o emulador ainda roda os gatilhos da carga
  const P = db.collection("perfis_publicos"), total = await contar(P), negs = await contar(db.collection("negocios"));
  if (semServidor) await ctx.addInitScript(() => Object.defineProperty(window, "__hfFuncoesEmulador", { get: () => 5999, set() {} }));
  const p = await entrar(ctx, "admin", "admin.html#estatisticas"), t0 = Date.now();
  await p.waitForSelector(".ad-grade", { timeout: 120000 }); console.log("  gráficos em", ((Date.now() - t0) / 1000).toFixed(1), "s");
  const cart = (t) => p.evaluate((t) => { const c = [...document.querySelectorAll(".ad-grade > *")].find((x) => x.querySelector("h3")?.textContent.trim() === t); return [...(c?.querySelectorAll("table tr") || [])].map((r) => [...r.children].map((x) => x.textContent.trim())); }, t);
  const opcoes = (n) => p.locator(`select[aria-label="Filtrar por ${n}"] option`).allTextContents();
  const uf = await opcoes("estado"); ok(uf.some((x) => x.startsWith("São Paulo") && Number(x.replace(/\D/g, "")) >= 2067), "estados com mais de 2 mil contas cada", uf);
  ok(!(await p.textContent("#principal")).includes("amostra"), "sem aviso de amostra");
  await p.selectOption('select[aria-label="Filtrar por estado"]', "SP"); await p.waitForSelector('select[aria-label="Filtrar por cidade"]');
  await p.selectOption('select[aria-label="Filtrar por cidade"]', "São Paulo/SP"); await p.waitForSelector('select[aria-label="Filtrar por bairro"]');
  const bai = await opcoes("bairro"); ok(bai.some((x) => /^Centro \(1\.03\d\)/.test(x)), "bairros da cidade contados", bai);
  await p.selectOption('select[aria-label="Filtrar por bairro"]', "Centro"); await p.waitForFunction(() => document.querySelector('select[aria-label="Filtrar por bairro"]')?.value === "Centro" && document.querySelector(".ad-grade"));
  const baixar = async (loc) => { const [d] = await Promise.all([p.waitForEvent("download", { timeout: 240000 }), loc.click()]); const f = "saida/escala.xlsx"; await d.saveAs(f); return f; };
  // Relatórios
  await p.evaluate(() => { location.hash = "relatorios"; }); await p.reload(); await p.waitForSelector(".ad-comp table", { timeout: 120000 });
  const comp = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll(".ad-comp tr")].map((r) => [r.children[0]?.textContent, r.children[1]?.textContent])));
  const novos = await contar(P.where("criadoEm", ">", Timestamp.fromMillis(Date.parse(new Date(agora - 3 * 36e5 - 29 * DIA).toISOString().slice(0, 10) + "T00:00:00-03:00"))));
  ok(comp["Usuários"] === br(total), `usuários: ${comp["Usuários"]} de ${br(total)}`); ok(comp["Novos"] === br(novos), `novos em 30 dias: ${comp["Novos"]} de ${br(novos)}`);
  ok(Number(comp["Novos perfis de negócio"].replace(/\D/g, "")) >= 1690, "negócios novos passam do teto antigo", comp["Novos perfis de negócio"]);
  await p.waitForFunction(() => /De onde vieram/.test(document.querySelector(".ad-comp")?.textContent || ""), null, { timeout: 20000 }); ok(true, "cidades dos novos");
  // Planilhas inteiras
  const linhas = (f) => Number(execFileSync("python3", ["-c", "import zipfile,re,sys\nz=zipfile.ZipFile(sys.argv[1])\nprint(max(len(re.findall(r'<row ',z.read(n).decode())) for n in z.namelist() if 'worksheets/sheet' in n))", f]).toString());
  await p.locator('.ad-comp ~ * :text("Outras planilhas")').first().click();
  let f = await baixar(p.locator(".ad-bt", { hasText: /^Negócios$/ })); ok(linhas(f) >= negs, `planilha de negócios: ${linhas(f)} linhas para ${negs}`);
  await p.goto(p.url().replace(/#.*/, "") + "#usuarios"); await p.waitForSelector(".tb-usu table", { timeout: 60000 });
  f = await baixar(p.locator(".ad-bt", { hasText: "Baixar Excel" })); ok(linhas(f) >= total, `planilha de usuários: ${linhas(f)} linhas para ${total}`);
  // Receita
  await p.evaluate(() => document.querySelector('.ad-nav[data-secao="planos"]').click()); await p.waitForSelector(".ad-chip:has-text('Receita')", { timeout: 60000 });
  await p.locator(".ad-chip", { hasText: "Receita" }).click(); await p.waitForSelector(".ad-receita");
  const todos = (await db.collection("planos_pedidos").where("status", "==", "pago").get()).docs.reduce((t, d) => t + Number(d.get("valor")), 0);
  const rec = await p.textContent(".ad-receita"); ok(rec.replace(/\s/g, " ").includes(todos.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }).replace(/\s/g, " ")), `receita total de todos os pagamentos (${todos.toFixed(2)})`, rec.slice(0, 400));
  await p.locator(".ad-chip", { hasText: "Histórico" }).click(); await p.waitForSelector(".ad-lista .ad-item"); ok(await p.locator(".ad-lista .ad-item").count() === 15, "histórico em páginas de 15");
  ok(!p.erros?.length, "sem erro na página", JSON.stringify(p.erros));
} catch (e) { ok(false, "parou", e.message.slice(0, 500)); }
finally { await browser.close(); }
console.log(ruins ? `${ruins} falha(s)` : "tudo certo"); process.exit(ruins ? 1 : 0);
