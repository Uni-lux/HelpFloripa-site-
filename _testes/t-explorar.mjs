// Explorar (Social etapa 4): busca com abas (Pessoas, Negócios, Hashtags, Publicações) e buscas recentes,
// hashtags subindo, enquetes abertas, negócios da cidade (sem sugestões: ficam no Diário) e filtros dos destaques.
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
let falhas = 0;
const ok = (c, t) => { if (!c) falhas++; console.log(c ? "  ✔" : "  ✘", t); };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const agora = Date.now();
const PX = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==";
const post = (id, autor, nome, texto, horas, extra = {}) => db.doc(`diario/${id}`).set({ autorId: U[autor], nome, texto, tags: [], criadoEm: Timestamp.fromMillis(agora - horas * 3600e3), ...extra });
// Ana segue Bruno; Bruno segue Fabi (Fabi = "Seguido por Bruno"); Edu segue Ana ("Segue você").
for (const [a, b] of [["ana", "bruno"], ["bruno", "fabi"], ["edu", "ana"]]) await db.doc(`relacoes/${U[a]}_${U[b]}`).set({ tipo: "seguir", seguidorId: U[a], alvoId: U[b], criadoEm: Timestamp.now() });
for (const [k, m] of [["edu", 1], ["fabi", 2], ["hele", 3], ["gui", 4]]) await db.doc(`perfis_publicos/${U[k]}`).set({ ultimoAcesso: Timestamp.fromMillis(agora - m * 60e3) }, { merge: true });
await post("xFoto1", "edu", "Eduardo Lima", "Bolo de cenoura #confeitaria", 1, { tags: ["confeitaria"], mediaUrl: PX, mediaTipo: "image" });
await post("xFoto2", "fabi", "Fabiana Rocha", "Doces da semana #confeitaria", 2, { tags: ["confeitaria"], mediaUrl: PX, mediaTipo: "image" });
await post("xFoto3", "bruno", "Bruno Reparos", "Reforma do banheiro #reforma", 40, { tags: ["reforma"], mediaUrl: PX, mediaTipo: "image" });
await post("xTexto1", "hele", "Helena Prado", "Alguém indica um bom eletricista no Centro?", 3);
await post("xEnq1", "edu", "Eduardo Lima", "", 1, { enquete: { pergunta: "Qual o melhor doce?", opcoes: ["Brigadeiro", "Beijinho"], fimEm: Timestamp.fromMillis(agora + 5 * 3600e3) } });
await post("xEnq2", "fabi", "Fabiana Rocha", "", 30, { enquete: { pergunta: "Enquete que já acabou", opcoes: ["Sim", "Não"], fimEm: Timestamp.fromMillis(agora - 3600e3) } });

const B = await navegador({ mobile: true });
const p = await entrar(B.ctx, "ana", "feed.html?aba=explorar");
await p.evaluate(() => { localStorage.removeItem("hf-buscas"); localStorage.removeItem("hf-sug-dispensados"); localStorage.removeItem("hf-explorar-filtro"); });
await p.reload(); await p.waitForTimeout(4500);

const irAba = async (k) => { await p.locator(`#abasExplorar [data-exp=${k}]`).tap(); await p.waitForTimeout(1300); };
ok((await p.locator("#abasExplorar button").allTextContents()).join(",") === "Para você,Em alta,Negócios,Enquetes,Comunidade", "abas de cima do Explorar");
ok(await p.locator("#expClasses a").count() === 6 && await p.locator("#exploraGrade .exp-tile").count() >= 6, "Para você: categorias e a grade");
ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "nada passa da largura da tela");
await p.screenshot({ path: "saida/explorar-etapa4.png", fullPage: true });
await irAba("alta");
ok((await p.locator(".alta-item", { hasText: "#confeitaria" }).locator("small").textContent()).startsWith("Novo · 2 publicações"), "Em alta: #confeitaria marcada como nova");
await irAba("enquetes");
const enqs = await p.locator("#secEnquetes .post-card").allTextContents();
ok(enqs.some((t) => t.includes("Qual o melhor doce?") && /Termina em 5 h/.test(t)) && !enqs.some((t) => t.includes("já acabou")), "Enquetes: só as abertas, com o prazo");
await irAba("negocios");
ok((await p.locator("#secNegocios h2").textContent()) === "Em Florianópolis", "negócios: pela cidade dela");
const negs = await p.locator("#secNegocios .exp-neg strong").allTextContents();
ok(negs.length >= 3 && !negs.includes("Edu Pinturas"), "negócios: só os de Florianópolis (sem o de São Paulo) → " + negs.join(", "));
ok(await p.locator("#expClasses").isVisible(), "as categorias aparecem também nos Negócios");
ok(await p.locator(".sug-cartao, .sug-linha").count() === 0, "Explorar sem \"Sugestões para você\" (ficam no Diário)");
await irAba("voce");
ok(await p.locator("#exploraGrade .exp-tile.texto").count() >= 1 && await p.locator("#exploraGrade .exp-tile img").count() >= 3, "a grade junta fotos e textos");

// Tocar numa publicação: abre a tela do Explorar (como no Instagram), com a tocada em cima e as parecidas embaixo.
await p.locator("#exploraGrade .exp-tile", { hasText: "eletricista" }).tap();
await p.waitForSelector(".visor-exp .post-card", { timeout: 8000 }); await p.waitForTimeout(800);
ok(p.url().includes("feed.html") && await p.locator(".visor-exp").isVisible(), "tocar na publicação não sai para o perfil: abre a tela da publicação");
ok((await p.locator(".visor-exp .post-card").first().textContent()).includes("eletricista"), "a publicação tocada vem primeiro");
const nCards = await p.locator(".visor-exp .post-card").count();
ok(nCards >= 5, "embaixo vêm mais publicações (" + nCards + " cartões)");
ok(await p.locator(".visor-exp .post-card .enquete, .visor-exp .post-card .enq-opcoes").count() >= 1 && await p.locator(".visor-exp .post-card .post-midia-f").count() >= 1, "tem foto e enquete na mesma rolagem");
await p.screenshot({ path: "saida/explorar-visor.png" });
await p.locator(".visor-exp .ve-rolagem").evaluate((r) => r.scrollTo(0, r.scrollHeight)); await p.waitForTimeout(1500);
ok((await p.locator(".visor-exp .ve-fim").textContent()).includes("Você viu tudo"), "rolando até o fim: carrega o resto e avisa quando acabou");
const ids = await p.locator(".visor-exp .post-card").evaluateAll((cs) => cs.map((c) => c._post?.id));
ok(new Set(ids).size === ids.length, "sem repetir publicação (" + ids.length + ")");
await p.goBack(); await p.waitForTimeout(500);
ok(await p.locator(".visor-exp").count() === 0 && p.url().includes("feed.html") && await p.locator("#painelExplorar").isVisible(), "voltar do celular fecha a tela e fica no Explorar");
await p.locator("#exploraGrade .exp-tile").first().tap(); await p.waitForSelector(".visor-exp .post-card", { timeout: 8000 });
await p.locator(".visor-exp .ve-topo .icone-btn").tap(); await p.waitForTimeout(500);
ok(await p.locator(".visor-exp").count() === 0 && await p.locator("#painelExplorar").isVisible(), "seta de voltar fecha a tela");

// Busca: abas e resultados
await p.locator("#btnBuscaExp").tap(); await p.waitForTimeout(400);
ok(await p.evaluate(() => document.activeElement?.id === "buscaPessoas"), "tocar em Pesquisar abre a tela da busca, já no campo");
await p.locator("#buscaPessoas").fill("faxina"); await p.waitForTimeout(1800);
ok(await p.locator("#abasBusca").isVisible(), "buscando: as abas dos resultados aparecem");
ok((await p.locator("#listaPessoas .linha-neg").first().textContent()).includes("Fabi Faxina"), "busca \"faxina\" acha o negócio Fabi Faxina");
ok((await p.locator("#listaPessoas .linha-neg").first().getAttribute("href")) === `servicos.html?negocio=${U.fabi}_servicos&de=explorar`, "negócio leva à vitrine (com a origem para as estatísticas)");
await p.locator("#buscaPessoas").press("Enter"); await p.waitForTimeout(300);
await p.locator("#buscaPessoas").fill("bolo"); await p.waitForTimeout(1800);
ok(await p.locator("#listaPessoas .exp-tile").count() === 1, "busca \"bolo\" acha a publicação pela legenda");
ok(await p.locator("#abasBusca button", { hasText: "Pessoas" }).count() === 0, "sem pessoas achadas, a aba Pessoas não aparece");
await p.locator("#buscaPessoas").fill("zzqqx"); await p.waitForTimeout(1800);
ok((await p.locator("#listaPessoas").textContent()).includes("Nada encontrado"), "busca sem resultado avisa");
await p.locator("#buscaPessoas").fill("#conf"); await p.waitForTimeout(1800);
ok((await p.locator("#abasBusca button[aria-selected=true]").textContent()).startsWith("Hashtags") && (await p.locator("#listaPessoas .linha-tag").first().textContent()).includes("#confeitaria"), "\"#conf\" abre na aba Hashtags com #confeitaria em primeiro");
await p.locator("#buscaPessoas").fill("#confeitaria"); await p.waitForTimeout(2200);
ok((await p.locator("#listaPessoas .linha-tag").first().textContent()).includes("2 publicações"), "hashtag exata conta no servidor → " + (await p.locator("#listaPessoas .linha-tag").first().textContent()));
await p.locator("#buscaPessoas").fill("edu"); await p.waitForTimeout(1800);
ok((await p.locator("#listaPessoas .linha:not(.linha-neg)").first().textContent()).includes("Eduardo"), "busca \"edu\": pessoa Eduardo");
await p.screenshot({ path: "saida/explorar-busca.png", fullPage: true });
// Buscas recentes
await p.locator("#buscaPessoas").fill(""); await p.locator("#buscaPessoas").focus(); await p.waitForTimeout(500);
const rec = await p.locator("#buscaRecentes .br-usar").allTextContents();
ok(await p.locator("#buscaRecentes").isVisible() && rec[0] === "faxina", "buscas recentes ao tocar na busca vazia → " + rec.join(", "));
await p.screenshot({ path: "saida/explorar-recentes.png" });
await p.locator("#buscaRecentes .br-tirar").first().tap(); await p.waitForTimeout(300);
ok(await p.locator("#buscaRecentes .br-usar", { hasText: "faxina" }).count() === 0 && (await p.evaluate(() => localStorage.getItem("hf-buscas"))) === "[]", "X tira a busca da lista (e do aparelho)");
await p.goBack(); await p.waitForTimeout(400);
ok(await p.locator("#expBusca").isHidden() && await p.locator("#exploraConteudo").isVisible(), "voltar do celular fecha a busca");
// Dispensar vale depois de recarregar
await p.reload(); await p.waitForTimeout(4500);
ok(await p.locator("#exploraSugestoes :is(.sug-cartao, .sug-linha)", { hasText: "Helena" }).count() === 0, "sugestão dispensada continua fora depois de recarregar");

// Tema claro também
await p.evaluate(() => { document.documentElement.dataset.theme = "light"; });
await p.screenshot({ path: "saida/explorar-claro.png", fullPage: true });
const erros = [];
p.on("pageerror", (e) => erros.push(e.message));
await p.reload(); await p.waitForTimeout(3000);
ok(!erros.length, "sem erro de JavaScript na página " + erros.join(" | "));
await B.browser.close();
console.log(falhas ? `${falhas} falha(s)` : "tudo certo");
process.exit(falhas ? 1 : 0);
