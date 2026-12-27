// Condição especial / negociação depois do plano grátis: formulário com o aviso do grátis, plano com 50% na baixa renda e
// documentos recolhidos no celular; painel: responsável (assumir), aprovar escolhendo o tempo (dias), os perfis no ar e
// esconder o selo; a pessoa vê quem cuida do pedido; vitrine sem o selo e com o perfil desmarcado pausado; "Ajustar".
// Uso: node seed.mjs && node t-negociacao.mjs  (precisa das regras do repositório)
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { navegador, entrar, garantirImagem, USUARIOS as U, BASE } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
for (const c of ["planos_pedidos", "planos_negociacoes"]) for (const d of (await db.collection(c).get()).docs) await d.ref.delete();
await db.doc(`planos/${U.bruno}`).delete().catch(() => {});
// Bruno: Freelances (principal) + Delivery.
await db.doc(`negocios/${U.bruno}_servicos`).set({ principal: "servicos", ocultoAte: null, atualizadoEm: Timestamp.now() }, { merge: true });
const DEL = `${U.bruno}_delivery`;
const base = (await db.doc(`negocios/${U.bruno}_servicos`).get()).data();
await db.doc(`negocios/${DEL}`).set({ ...base, tipo: "delivery", nome: "Lanches do Bruno", categoria: "lanches", itens: [], principal: "servicos", ocultoAte: null, criadoEm: Timestamp.now(), atualizadoEm: Timestamp.now() });

// ---------- 1) formulário ----------
const B = await navegador({ mobile: true });
const p = await entrar(B.ctx, "bruno", "negocios.html?planos=1");
await p.waitForSelector(".pl-ajuda", { timeout: 20000 });
ok((await p.textContent(".pl-ajuda")).includes("50% de desconto"), "linha da baixa renda diz o desconto");
await p.locator(".pl-ajuda .pl-tipo", { hasText: "Baixa renda" }).click(); await p.waitForSelector(".pl-form");
const gr = (await p.textContent(".pl-form > p")).replace(/\s+/g, " ");
ok(gr.includes("de graça") && gr.includes("1 perfil") && gr.includes("3 itens"), "aviso do grátis: " + gr.slice(0, 90));
const visiveis = await p.locator(".pl-doc:visible").count();
ok(visiveis === 4 && await p.locator(".pl-doc[data-doc='depois']").count() === 0, `4 documentos mais usados à vista, sem "mando depois" (${visiveis})`);
const cartoes = (await p.locator(".pl-pn").allTextContents()).map((t) => t.replace(/\s+/g, " "));
ok(cartoes.length === 3 && /R\$\s29,90/.test(cartoes[0]) && cartoes[0].includes("14,95") && cartoes[1].includes("19,95") && cartoes[2].includes("29,95") && cartoes[2].includes("59,90"), "baixa renda: os 3 planos com 50% (Plus 14,95 · Pro 19,95 · Premium 29,95)");
ok(await p.locator(".pl-chip").count() === 0 && await p.locator("#plNegValor").isHidden(), "sem perguntas de perfis, meses ou valor");
ok((await p.locator(".pl-passo:visible h4").allTextContents()).join(" | ") === "Plano | Por quanto tempo | Documento que comprova | Sua situação", "formulário em 4 assuntos");
await p.locator(".pl-prova").scrollIntoViewIfNeeded(); await p.screenshot({ path: "saida/neg-form-docs.png" });
await p.locator(".pl-mais-docs").click();
ok(await p.locator(".pl-doc:visible").count() === 9, "\"Ver outros documentos\" mostra os 9");
await p.locator(".pl-pn[data-p='pro']").click();
ok(await p.locator(".pl-pn.on[data-p='pro']").count() === 1, "escolher o Pro marca o cartão");
const pers = (await p.locator(".pl-per-neg .pl-per").allTextContents()).map((t) => t.replace(/\s+/g, " "));
ok(pers.length === 4 && pers[1].includes("59,85") && pers[1].includes("119,70") && pers[3].includes("239,40"), "tempo na baixa renda: 1/3/6/12 meses com os 50% (3 meses do Pro = 59,85): " + pers[1]);
await p.locator(".pl-per-neg .pl-per[data-m='3']").click();
await p.locator(".pl-tempo").screenshot({ path: "saida/neg-tempo.png" });
await p.locator(".pl-doc[data-doc='bolsa']").click();
await p.setInputFiles("#plNegArquivo", garantirImagem("saida/doc-bolsa.png", 900, 1200));
await p.waitForSelector(".pl-prova .ax-previa", { timeout: 10000 });
await p.fill("#plNegMsg", "Sou autônomo, a renda caiu e preciso do delivery e dos freelances no ar.");
await p.check("#plNegDecl");
await p.locator(".pl-form").screenshot({ path: "saida/neg-form.png" });
const larg = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
ok(larg[0] <= larg[1], `formulário cabe no celular (${larg[0]} ≤ ${larg[1]})`);
await p.locator(".pl-form button[type=submit]").click(); await p.waitForTimeout(2000);
let ng = (await db.doc(`planos_negociacoes/${U.bruno}`).get()).data();
ok(!ng?.perfisPedidos && ng?.mesesPedidos === 3 && ng?.comprovanteTipo === "bolsa" && !!ng.comprovante && ng.plano === "pro" && ng.valorProposto === 19.95, "pedido gravado: Pro com 50% (19,95), comprovante anexado: " + JSON.stringify({ plano: ng?.plano, valor: ng?.valorProposto }));

// ---------- 2) painel: responsável e aprovar ----------
const ADM = await navegador({ mobile: true });
const a = await entrar(ADM.ctx, "admin", "admin.html#planos");
await a.waitForSelector(".ad-chip", { timeout: 30000 });
await a.locator(".ad-chip", { hasText: "Negociações" }).click();
await a.waitForSelector(".ad-neg", { timeout: 10000 });
const card = (await a.textContent(".ad-neg")).replace(/\s+/g, " ");
ok(card.includes("Baixa renda (50% off)") && card.includes("19,95") && card.includes("Sem responsável"), "cartão: baixa renda 50% no Pro e \"Sem responsável\"");
await a.locator(".ad-neg .ad-bt", { hasText: "Assumir" }).click(); await a.waitForTimeout(1500);
ng = (await db.doc(`planos_negociacoes/${U.bruno}`).get()).data();
ok(ng.responsavel === U.admin && !!ng.responsavelNome, "Assumir grava o responsável: " + ng.responsavelNome);
await a.waitForSelector(".ad-neg"); await a.screenshot({ path: "saida/neg-painel.png" });
ok((await a.textContent(".ad-neg")).includes("Com você"), "selo \"Com você\"");
// a pessoa vê quem cuida
await p.reload(); await p.waitForSelector(".pl-ajuda .pl-btn, #planoBox", { timeout: 20000 });
await p.goto(BASE + "negocios.html?planos=1"); await p.waitForSelector(".pl-ajuda", { timeout: 20000 });
await p.locator(".pl-ajuda .pl-tipo").click(); await p.waitForSelector(".pl-resp-neg", { timeout: 8000 });
ok((await p.textContent(".pl-resp-neg")).includes("está cuidando do seu pedido"), "a pessoa vê quem da equipe cuida do pedido: " + (await p.textContent(".pl-resp-neg")));
await p.locator(".pl-neg").screenshot({ path: "saida/neg-situacao.png" });

await a.locator(".ad-neg .ad-bt", { hasText: "Aprovar e dar o plano" }).click(); await a.waitForSelector(".ad-modal");
ok(await a.locator(".ad-modal .ad-campo", { hasText: "Vale até" }).isHidden(), "data só aparece com \"Até uma data…\"");
await a.selectOption(".ad-modal .ad-campo:has-text('Por quanto tempo') select", "data");
ok(await a.locator(".ad-modal .ad-campo", { hasText: "Vale até" }).isVisible(), "escolher \"Até uma data…\" mostra o campo da data");
await a.selectOption(".ad-modal .ad-campo:has-text('Por quanto tempo') select", "15");
await a.selectOption(".ad-modal .ad-campo:has-text('Plano') select", "plus");
await a.locator(".ad-modal .ad-multi-op", { hasText: "Delivery" }).locator("input").uncheck();
await a.selectOption(".ad-modal .ad-campo:has-text('Selo do plano') select", "esconder");
ok(await a.inputValue(".ad-modal .ad-campo:has-text('Valor combinado') input") === "59,85", "valor sugerido: metade do Pro × 3 meses (59,85)");
await a.locator(".ad-modal .ad-campo", { hasText: "Valor combinado" }).locator("input").fill("0");
await a.locator(".ad-modal").screenshot({ path: "saida/neg-aprovar.png" });
await a.locator(".ad-modal .ad-bt.pri", { hasText: "Aprovar" }).click(); await a.waitForTimeout(2500);
const pl = (await db.doc(`planos/${U.bruno}`).get()).data(); ng = (await db.doc(`planos_negociacoes/${U.bruno}`).get()).data();
const diasPl = Math.round((pl.ate.toMillis() - Date.now()) / 864e5);
ok(pl.plano === "plus" && pl.dias === 15 && diasPl === 15 && pl.semSelo === true && JSON.stringify(pl.tipos) === JSON.stringify(["servicos", "lojinha", "imoveis", "saude", "automotivo"]), "plano: Plus por 15 dias, sem selo, Delivery fora: " + JSON.stringify({ dias: pl.dias, tipos: pl.tipos, semSelo: pl.semSelo }));
ok(ng.status === "aprovado" && ng.dias === 15 && ng.semSelo === true && ng.responsavel === U.admin, "negociação aprovada com os mesmos dados e o responsável");

// ---------- 3) vitrine ----------
const C = await navegador({ mobile: true });
const c = await entrar(C.ctx, "ana", "servicos.html");
await c.waitForSelector("#vtGrade .vt-conta", { timeout: 20000 }); await c.waitForTimeout(2500);
const nomeBruno = c.locator("#vtGrade strong.nm", { hasText: "Bruno Reparos" }).first();
ok(await nomeBruno.count() === 1 && await nomeBruno.locator(".selo-pro").count() === 0, "Freelances do Bruno no ar e sem o selo PLUS no cartão (escondido)");
await c.goto(BASE + `servicos.html?negocio=${U.bruno}_servicos`); await c.waitForTimeout(6000); await c.screenshot({ path: "saida/neg-detalhe.png" });
ok(await c.locator(".vd-capa").count() === 1 && await c.locator(".vd-selo-pro").count() === 0, "perfil do negócio aberto e sem o selo do plano");
await c.goto(BASE + "delivery.html"); await c.waitForTimeout(4000);
ok(!(await c.textContent("body")).includes("Lanches do Bruno"), "Delivery do Bruno pausado (fora dos perfis liberados)");
await C.browser.close();
await p.evaluate(() => history.replaceState(null, "")); await p.goto(BASE + "negocios.html"); await p.waitForSelector("#neg-delivery", { timeout: 20000 }); await p.waitForTimeout(2000);
await p.click("#neg-delivery"); ok((await p.textContent("#neg-delivery")).includes("Pausado") && (await p.textContent(".ng-resolver")).includes("plano combinado"), "Meus negócios: Delivery pausado explicando o plano combinado");

// ---------- 4) ajustar o plano ativo ----------
await a.locator(".ad-chip", { hasText: "Ativos" }).click(); await a.waitForTimeout(500);
const at = a.locator(".ad-item", { hasText: "selo escondido" }).first();
ok((await at.textContent()).includes("no ar: Freelances, Lojinha, Imóveis, Saúde"), "Ativos mostra os perfis no ar e o selo escondido");
await at.locator(".ad-bt", { hasText: "Ajustar" }).click(); await a.waitForSelector(".ad-modal");
await a.selectOption(".ad-modal .ad-campo:has-text('Prazo') select", "30");
await a.locator(".ad-modal .ad-multi-op", { hasText: "Delivery" }).locator("input").check();
await a.selectOption(".ad-modal .ad-campo:has-text('Selo do plano') select", "mostrar");
await a.locator(".ad-modal .ad-bt.pri", { hasText: "Salvar" }).click(); await a.waitForTimeout(2000);
const pl2 = (await db.doc(`planos/${U.bruno}`).get()).data();
const dias2 = Math.round((pl2.ate.toMillis() - Date.now()) / 864e5);
ok(dias2 === 45 && !pl2.tipos && !pl2.semSelo && pl2.negociacaoId === U.bruno, `ajustado: +1 mês (${dias2} dias), todos os perfis, selo de volta, origem mantida`);
const log = (await db.collection("admin_log").where("acao", "==", "plano_ajustar").get()).size;
ok(log >= 1, "registro: \"Ajustou plano\"");
await ADM.browser.close(); await B.browser.close();
await db.doc(`negocios/${DEL}`).delete(); await db.doc(`planos/${U.bruno}`).delete();
