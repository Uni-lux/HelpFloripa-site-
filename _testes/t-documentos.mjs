// Documentos baixados no painel: PDF e Excel com marca, quem baixou e código; conferir pelo código e pelo arquivo.
//   node seed.mjs; node t-documentos.mjs [cel]      (precisa das funções: FUNCOES=1 ./emulador.sh; grava em saida/docs)
import { navegador, entrar } from "./nav.mjs";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs"; import { execFileSync } from "node:child_process";
const cel = process.argv[2] === "cel"; let ruins = 0; const ok = (c, t, x = "") => { console.log(c ? "✔" : "✘", t, c ? "" : x); if (!c) ruins++; };
const DIR = "saida/docs" + (cel ? "-cel" : ""); mkdirSync(DIR, { recursive: true });
const { browser, ctx } = await navegador({ secoes: true, mobile: cel });
const p = await entrar(ctx, "admin", "admin.html#relatorios"), erros = []; p.on("pageerror", (e) => erros.push(e.message));
const baixar = async (loc, f) => { const e = p.waitForEvent("download", { timeout: 40000 }); await loc.click(); if (f) await p.locator(".ad-op", { hasText: f }).first().click(); const d = await e, n = d.suggestedFilename(), c = `${DIR}/${n}`; await d.saveAs(c); return { c, n, codigo: n.match(/HF-[2-9A-Z]{4}-[2-9A-Z]{4}/)?.[0] }; };
const texto = (c) => execFileSync("pdftotext", ["-layout", "-nodiag", c, "-"]).toString();
const dentro = (c) => execFileSync("python3", ["-I", "-c", "import zipfile,sys\nz=zipfile.ZipFile(sys.argv[1])\nprint(' '.join(z.read(n).decode() for n in z.namelist() if n.endswith('.xml')), z.namelist())", c], { maxBuffer: 1e8 }).toString();
const secao = (n) => p.evaluate((n) => document.querySelector(`.ad-nav[data-secao="${n}"]`).click(), n);
try {
  await p.waitForSelector(".ad-comp table", { timeout: 60000 }); const B = p.locator(".ad-cab .ad-bt", { hasText: /^Baixar$/ });
  const pdf = await baixar(B, "PDF"), t = texto(pdf.c);
  ok(/^relatorio-HF-.*\.pdf$/.test(pdf.n), "nome do arquivo com o código", pdf.n);
  ok(t.includes(pdf.codigo) && /Emitido por/.test(t) && /uma marca da/.test(t) && /Uni-lux/.test(t), "PDF: código, quem emitiu e a Uni-lux");
  ok(/Números principais/.test(t) && /Usuários por estado/.test(t) && /Receita no período/.test(t), "PDF: números, estados e receita (dono)"); ok(!/NaN|undefined/.test(t), "PDF sem NaN");
  const xl = await baixar(B, "Excel"), z = dentro(xl.c); const foto = execFileSync("python3", ["-I", "-c", "import zipfile,sys\nprint(zipfile.ZipFile(sys.argv[1]).read('xl/media/image1.jpeg')[:2].hex())", xl.c]).toString().trim();
  ok(foto === "ffd8" && z.includes(xl.codigo) && /image1\.jpeg/.test(z) && /Uni-lux/.test(z), "Excel: código no arquivo, marcas em imagem e rodapé"); ok(xl.codigo !== pdf.codigo, "cada documento tem o seu código");
  await p.locator(".ad-bt", { hasText: "Conferir documento" }).click(); await p.fill(".ad-doc input:not([type=file])", pdf.codigo.toLowerCase()); await p.locator(".ad-doc .ad-bt.pri").click();
  await p.waitForSelector(".ad-doc-ok"); const r = await p.innerText(".ad-doc-res"); ok(/Relatório da plataforma/.test(r) && /Emitido por/.test(r), "conferir pelo código mostra o quê e quem", r);
  await p.screenshot({ path: `${DIR}/conferir.png` });
  const enviar = async (f) => { await p.setInputFiles(".ad-doc input[type=file]", f); await p.waitForFunction(() => /original/.test(document.querySelector(".ad-doc-res")?.textContent || "")); return p.innerText(".ad-doc-res"); };
  ok(/Arquivo original, sem/.test(await enviar(pdf.c)), "o arquivo baixado é o original");
  const m = readFileSync(pdf.c); m[Math.floor(m.length / 2)] ^= 1; writeFileSync("saida/mexido.pdf", m); await p.locator(".ad-doc .ad-bt.pri").click(); await p.waitForFunction(() => /Documento emitido/.test(document.querySelector(".ad-doc-res")?.textContent || ""));
  ok(/NÃO é o original/.test(await enviar("saida/mexido.pdf")), "arquivo alterado é recusado");
  await p.fill(".ad-doc input:not([type=file])", "HF-2222-2222"); await p.locator(".ad-doc .ad-bt.pri").click(); await p.waitForFunction(() => /não foi emitido/.test(document.querySelector(".ad-doc-res")?.textContent || "")); ok(true, "código inventado não passa");
  await p.locator(".ad-doc .ad-bt", { hasText: "Fechar" }).click();
  // Gráfico solto, estatísticas, receita e lista
  await secao("estatisticas"); await p.waitForSelector(".ad-grade .viz-cartao", { timeout: 60000 });
  const um = await baixar(p.locator(".viz-bt", { hasText: "Excel" }).first()); ok(!!um.codigo, "Excel de um gráfico também sai com código");
  const est = await baixar(B, "PDF"); ok(/Faixa etária/.test(texto(est.c)), "Estatísticas em PDF");
  await secao("planos"); await p.locator(".ad-chip", { hasText: "Receita" }).evaluate((b) => b.click()); await p.waitForSelector(".ad-receita"); const BR = p.locator(".ad-receita .ad-bt", { hasText: /^Baixar$/ });
  const rec = await baixar(BR, "PDF"); ok(/Receita por plano/.test(texto(rec.c)) && /R\$/.test(texto(rec.c)), "Receita em PDF"); await baixar(BR, "Excel");
  await secao("usuarios"); await p.waitForSelector(".tb-usu table"); const us = await baixar(p.locator(".ad-bt", { hasText: "Baixar Excel" })); ok(/Ana/.test(dentro(us.c)), "lista de usuários");
  await p.goto(p.url().replace(/admin\.html.*/, "admin.html?conferir=" + rec.codigo)); await p.waitForSelector(".ad-doc-ok", { timeout: 60000 }); ok(/Receita/.test(await p.innerText(".ad-doc-res")), "QR Code abre a conferência");
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "nada passa da largura"); ok(!erros.length, "sem erro na página", erros.join(" | "));
} catch (e) { ok(false, "parou", e.message.slice(0, 600)); await p.screenshot({ path: "saida/doc-parou.png" }); }
await browser.close(); console.log(ruins ? `${ruins} falha(s)` : "tudo certo"); process.exit(ruins ? 1 : 0);
