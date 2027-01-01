// Reclamações em nível nacional (reclamacoes-indice.js): índice, números somados, fila, fotos no Storage e a página com 1.200
// reclamações espalhadas pelo país (busca, lugar, área, situação, perfil com mais de 200).
// Uso: FUNCOES=1 ./emulador.sh · node servidor-csp.mjs · node seed.mjs && node t-reclamacoes-escala.mjs [360]
// Apaga as reclamações que criou no fim (ids "es_").
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { getFirestore, Timestamp, FieldValue } from "firebase-admin/firestore";
import { initializeApp as appWeb } from "firebase/app"; import { getAuth, connectAuthEmulator, signInWithEmailAndPassword } from "firebase/auth"; import { getFunctions, connectFunctionsEmulator, httpsCallable } from "firebase/functions";
import { navegador, entrar, USUARIOS as U, BASE } from "./nav.mjs";
import { chaveTempo, VERSAO } from "../reclamacoes-indice.js";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
await import("./dados-reclamacoes.mjs"); const db = getFirestore(), est = db.doc("notas/rec_estado");
const T = (h) => Timestamp.fromMillis(Date.now() - h * 36e5);
const rodada = (q = "&tempo=20000&lote=100") => fetch("http://127.0.0.1:5001/demo-hf/southamerica-east1/horaCertaAgora?so=reclamacoes" + q).then((r) => r.json());
const cliente = async (k) => { const app = appWeb({ apiKey: "demo", projectId: "demo-hf" }, k), a = getAuth(app); connectAuthEmulator(a, "http://127.0.0.1:9099", { disableWarnings: true }); await signInWithEmailAndPassword(a, `${k}@teste.com`, "teste123"); const f = getFunctions(app, "southamerica-east1"); connectFunctionsEmulator(f, "127.0.0.1", 5001); return async (fn, dados) => { try { return { ok: true, ...(await httpsCallable(f, fn)(dados)).data }; } catch (e) { return { ok: false, msg: e.message }; } }; };
const par = (a, b) => (a < b ? `${a}_${b}` : `${b}_${a}`), dado = async (p) => (await db.doc(p).get()).data();
async function limparCarga() { for (const c of ["queixas", "avaliacoes", "negocios", "perfis_publicos"]) for (;;) { const s = await db.collection(c).where("__name__", ">=", "es_").where("__name__", "<", "es`").limit(400).select().get(); if (s.empty) break; const l = db.batch(); s.docs.forEach((d) => l.delete(d.ref)); await l.commit(); } }
await limparCarga(); await est.delete(); for (const d of (await db.collection("notas").where("__name__", ">=", "rec_").where("__name__", "<", "rec`").get()).docs) await d.ref.delete();

// ---------- carga ----------
const ONDE = [["SP", 3550308, "São Paulo"], ["RJ", 3304557, "Rio de Janeiro"], ["BA", 2927408, "Salvador"], ["PR", 4106902, "Curitiba"], ["CE", 2304400, "Fortaleza"]], TIPOS = ["servicos", "delivery", "lojinha", "saude", "automotivo"], FOTO = "data:image/jpeg;base64," + "/9j/" + "A".repeat(3000);
const w = db.bulkWriter(), N = 1200; let t0 = Date.now();
for (let i = 0; i < 50; i++) { const [uf, cidadeIbge, cid] = ONDE[i % 5], u = `es_dono${i}`, tipo = TIPOS[Math.floor(i / 5) % 5]; w.set(db.doc(`perfis_publicos/${u}`), { nome: `Dono${i} Nacional`, nickname: "dono" + i, uf, cidadeIbge, cidade: `${cid}/${uf}` }); w.set(db.doc(`negocios/${u}_${tipo}`), { donoId: u, tipo, nome: i === 17 ? "Panificadora Aurora" : `Empresa ${i}`, uf, cidadeIbge, cidade: `${cid}/${uf}`, busca: i === 17 ? ["pan", "panificadora", "aurora"] : [], atualizadoEm: T(1) }); }
for (let i = 0; i < N; i++) {
  const k = i % 4 === 0 ? 3 : i % 50, tipo = TIPOS[Math.floor(k / 5) % 5], alvoId = `es_dono${k}`, negocioId = `${alvoId}_${tipo}`, h = 100 + i, autorId = `es_cli${i % 300}`; // o dono 3 recebe mais de 300
  if (i % 2) w.set(db.doc(`avaliacoes/es_${i}`), { tipo: "negocio", autorId, autorNome: "Cliente", autorFoto: i < 200 ? FOTO : "", alvoId, negocioId, nota: 1 + (i % 2), comentario: i === 1199 ? "Chegou com zumbido esquisito." : "Não gostei.", criadoEm: T(h) });
  else w.set(db.doc(`queixas/es_${i}`), { negocioId, alvoId, autorId, autorNome: "Cliente", motivo: "atraso", texto: "Demorou muito mais do que o combinado.", foto: i < 20 ? FOTO : "", aberturas: 1, abertaEm: T(h), criadoEm: T(h), ...(i % 4 ? { status: "aberta", resposta: null } : { status: i % 8 ? "aberta" : "resolvida", resposta: "Sentimos muito.", respondidaEm: T(h - 5), resolvidaEm: i % 8 ? null : T(h - 9) }) });
}
await w.close(); console.log(`carga de ${N} em ${Date.now() - t0} ms`);

console.log("Preenchimento das antigas");
t0 = Date.now(); let r = await rodada("&tempo=2500"); ok(!r.pronto && r.antigas > 0 && (await dado("notas/rec_estado")).pronto === false, `a 1ª rodada faz um pedaço (${r.antigas}) e guarda onde parou`);
let voltas = 1; while (!r.pronto && voltas++ < 12) r = await rodada();
ok(r.pronto === true, `terminou em ${voltas} rodadas, ${Date.now() - t0} ms`);
const conta = async (col, k) => (await db.collection(col).where("rec.f", "array-contains", k).count().get()).data().count, soma = async (k) => (await conta("avaliacoes", k)) + (await conta("queixas", k));
const real = (await db.collection("queixas").count().get()).data().count + (await db.collection("avaliacoes").where("tipo", "==", "negocio").where("nota", "in", [1, 2]).count().get()).data().count;
ok(await soma("br||") === real, `todas no índice: ${await soma("br||")} de ${real}`);
const g3 = await dado("notas/rec_es_dono3"); ok(g3.r.n === await soma("r:es_dono3||") && g3.r.n > 250 && g3.r.resp === await soma("r:es_dono3||resp"), `números somados batem com a conta (dono com ${g3.r.n}, ${g3.r.resp} com resposta)`);
ok(g3.r.t.h5 === g3.r.resp, "tempo de resposta somado por faixa");
ok((await dado("avaliacoes/es_1")).autorFoto === "" , "foto repetida saiu das notas antigas"); ok(/^http.*reclamacoes%2Fes_cli0%2F/.test((await dado("queixas/es_0")).foto), "foto da reclamação antiga foi para o Storage, só com o link");
const antes = JSON.stringify(g3); await est.delete(); r = {}; while (!r.pronto) r = await rodada(); ok(JSON.stringify(await dado("notas/rec_es_dono3")) === antes, "rodar tudo de novo não conta duas vezes");

console.log("Na hora, pelas ações");
const gui = await cliente("gui"), fabi = await cliente("fabi"), NEG = `${U.fabi}_delivery`, Q = `${NEG}_${U.gui}`;
await db.doc(`queixas/${Q}`).delete(); await db.doc(`cotas/${U.gui}`).delete(); await db.doc(`conversas/${par(U.gui, U.fabi)}`).set({ participantes: [U.gui, U.fabi].sort(), falaram: { [U.gui]: true, [U.fabi]: true } }, { mergeFields: ["participantes", "falaram"] });
const f0 = (await dado(`notas/rec_${U.fabi}`)).r, e0 = (await dado(`notas/rec_${U.gui}`))?.e?.n || 0;
r = await gui("avaliacoes", { acao: "queixa", negocioId: NEG, motivo: "ausencia", texto: "Esperei a entrega até meia noite e nada chegou.", foto: FOTO });
let q = await dado(`queixas/${Q}`); ok(r.ok && q.rec?.sit === "pendente" && q.rec.uf === "SC" && q.rec.busca.includes("fabi") && q.rec.busca.includes("entrega"), "reclamação nova já nasce achável (lugar, nome, palavras) " + (r.msg || "")); ok(/^http/.test(q.foto), "foto só com o link");
ok((await dado(`notas/rec_${U.fabi}`)).r.n === f0.n + 1 && (await dado(`notas/rec_${U.gui}`)).e.n === e0 + 1, "conta para quem recebeu e para quem enviou");
await fabi("avaliacoes", { acao: "responderQueixa", id: Q, texto: "Vou resolver hoje." }); await gui("avaliacoes", { acao: "resolverQueixa", id: Q }); q = await dado(`queixas/${Q}`); const f1 = (await dado(`notas/rec_${U.fabi}`)).r;
ok(q.rec.sit === "resolvida" && q.rec.resp && q.rec.t === "h0" && f1.resolvida === (f0.resolvida || 0) + 1 && (f1.pendente || 0) === (f0.pendente || 0), "responder e resolver mudam a situação e os números");
await gui("avaliacoes", { acao: "avaliar", tipo: "negocio", negocioId: NEG, nota: 1, comentario: "Ruim" }); const a1 = (await dado(`avaliacoes/n_${NEG}_${U.gui}`)); await gui("avaliacoes", { acao: "avaliar", tipo: "negocio", negocioId: NEG, nota: 5, comentario: "Mudei de ideia" });
ok(a1.rec?.sit === "pendente" && (await dado(`avaliacoes/n_${NEG}_${U.gui}`)).rec === null && (await dado(`notas/rec_${U.fabi}`)).r.n === f1.n, "nota que sobe de 1 para 5 sai das reclamações e dos números");
// Nome do negócio e da pessoa mudam: a busca acompanha.
r = await fabi("negocios", { acao: "parcial", tipo: "delivery", campos: { nome: "Cantina Borboleta" } }); await fabi("perfil", { acao: "salvar", nome: "Fabiana Girassol" }); const fila = (await dado("notas/rec_estado")).fila || [];
ok(fila.length === 2, `nome trocado entra na fila: ${fila.join(" ")} ${r.msg || ""}`); await rodada(); q = await dado(`queixas/${Q}`); ok(q.rec.busca.includes("borboleta") && q.rec.busca.includes("girassol") && !(await dado("notas/rec_estado")).fila.length, "e a busca acha pelos nomes novos");
ok(chaveTempo(36e5 * 0.5) === "h0" && chaveTempo(36e5 * 30) === "d1" && chaveTempo(0) === "", "faixas do tempo");

// Conta apagada: as reclamações ficam, sem o nome, e ninguém mais acha por ele.
const { criarLimpeza } = await import("../scripts/limpeza/limpeza-conta.mjs"); await db.doc("perfis_publicos/es_cli7").set({ nome: "Zenobia Quartzo" }); const dela = (await db.collection("avaliacoes").where("autorId", "==", "es_cli7").limit(1).get()).docs[0].id; await db.doc("notas/rec_estado").set({ fila: ["avaliacoes/" + dela] }, { merge: true }); await rodada(); const comNome = (await dado("avaliacoes/" + dela)).rec.busca.includes("zenobia");
await criarLimpeza({ db, auth: { deleteUser: async () => {} }, FieldValue }).limpar("es_cli7"); await rodada(); q = await dado("avaliacoes/" + dela); ok(comNome && !q.rec.busca.includes("zenobia") && q.autorNome === "Ex-usuário", "conta apagada: o nome sai da busca, a reclamação fica");
console.log("Página");
// No GitHub não há navegador: lá roda só a parte do servidor; a página é testada antes do push.
if (process.env.CI && !process.env.CHROMIUM) { console.log("   (sem navegador no GitHub: parte da página não rodou)"); await limparCarga(); await est.delete(); process.exit(); }
const cel = process.argv.includes("360"), { browser, ctx } = await navegador({ mobile: true }), erros = [], p = await entrar(ctx, "bruno", "sobre.html"); if (cel) await p.setViewportSize({ width: 360, height: 740 }); p.on("pageerror", (e) => erros.push(String(e)));
await p.evaluate(() => { localStorage.setItem("hf-busca-local", JSON.stringify({ uf: "BA", cidade: "Salvador", cidadeIbge: 2927408 })); localStorage.setItem("hf-local-manual", "1"); });
const ate = async (fn, ms = 12000) => { for (const f = Date.now() + ms; Date.now() < f;) { if (await p.evaluate(fn).catch(() => false)) return true; await p.waitForTimeout(100); } return false; }, tx = (s) => p.textContent(s);
t0 = Date.now(); await p.goto(BASE + "reclamacoes.html"); ok(await ate(() => document.querySelectorAll("#listaRec .rec-card:not(.rq-sk)").length > 4), `lista na tela em ${Date.now() - t0} ms`);
const br = await soma("br||"); await ate(() => /%/.test(document.getElementById("geralRec").textContent)); ok((await tx("#geralRec")).startsWith(`${br} reclamações no Brasil`) && !/entre as/.test(await tx("#geralRec")), await tx("#geralRec"));
ok(await ate(() => [...document.querySelectorAll("#abasRec em")].every((e) => e.textContent)) && Number(await tx('[data-aba="resolvida"] em')) === await soma("br||resolvida"), "as abas contam o país todo");
await p.screenshot({ path: "saida/recl-escala-1.png" });
await p.click('[data-aba="resolvida"]'); ok(await ate(() => { const l = [...document.querySelectorAll("#listaRec .rec-card:not(.rq-sk)")]; return l.length > 4 && l.every((c) => /Resolvida/.test(c.textContent)); }), "Resolvidas: pergunta ao servidor"); await p.click('[data-aba="todas"]');
await p.click("#btnFiltrar"); await p.locator("#ondeRec .chip", { hasText: "Salvador" }).click(); await p.locator('#filterChips [data-filter="saude"]').click();
const nBA = await soma("c2927408|saude|"); await p.waitForFunction((n) => document.getElementById("filtrosVer").textContent.includes(String(n)), nBA, { timeout: 9000 }).catch(() => {}); ok(nBA > 20 && (await tx("#filtrosVer")).includes(String(nBA)), `Salvador + Saúde: ${await tx("#filtrosVer")}`); await p.click("#filtrosVer");
ok(await ate(() => { const l = [...document.querySelectorAll("#listaRec .rec-card:not(.rq-sk)")]; return l.length > 4 && l.every((c) => /Dono\d+ Nacional/.test(c.textContent)); }), "1ª página só com o filtro");
for (let i = 0; i < 12 && await p.isVisible("#maisRec"); i++) { await p.click("#maisRec"); await p.waitForTimeout(350); } ok(await p.locator("#listaRec .rec-card").count() === nBA, `"Carregar mais" chega ao fim: ${await p.locator("#listaRec .rec-card").count()} de ${nBA}`);
await p.click("#filtrosAtivos"); await ate(() => /no Brasil/.test(document.getElementById("geralRec").textContent));
// Busca: a mais antiga do país e um negócio pelo nome.
await p.click("#btnBuscar"); await p.fill("#searchInput", "zumbido esquisito"); ok(await ate(() => /zumbido/.test(document.querySelector("#buscaLista .rec-card")?.textContent || "")), "busca acha a reclamação mais antiga do Brasil"); ok(await p.locator("#buscaLista .rec-card").count() === 1, "só ela");
await p.fill("#searchInput", "xyzabc"); ok(await ate(() => /Nada encontrado/.test(document.getElementById("buscaLista").textContent)), "o que não existe: Nada encontrado"); await p.fill("#searchInput", "pa"); ok(await ate(() => /3 letras/.test(document.getElementById("buscaLista").textContent)), "2 letras: pede mais");
await p.fill("#searchInput", "panificadora aurora"); ok(await ate(() => /Panificadora Aurora/.test(document.querySelector("#buscaLista .rq-achou")?.textContent || "") && !/Procurando/.test(document.getElementById("buscaLista").textContent)), "acha o negócio pelo nome"); await p.screenshot({ path: "saida/recl-escala-2.png" });
console.log("    ", (await tx("#buscaLista .rq-achou")).trim()); await p.locator("#buscaLista .rq-achou button").first().click(); const n17 = (await dado("notas/rec_es_dono17")).r.n;
ok(await ate(() => /Dono17/.test(document.getElementById("ppNome").textContent)) && (await ate(() => document.getElementById("ppRec").textContent !== "0")) && Number(await tx("#ppRec")) === n17, `abre o perfil dele, com ${await tx("#ppRec")} recebidas`);
// Perfil com mais de 250: números certos.
await p.goto(BASE + "reclamacoes.html?pessoa=es_dono3"); await ate(() => document.querySelectorAll("#listaRec .rec-card:not(.rq-sk)").length > 4); const g = (await dado("notas/rec_es_dono3")).r;
ok(Number(await tx("#ppRec")) === g.n && (await tx("#ppResumo")).includes(`${Math.round((g.resp / g.n) * 100)}%`) && /5 h/.test(await tx("#ppResumo")), `dono com ${g.n} reclamações: porcentagem e tempo certos (antes parava em 200)`); await p.screenshot({ path: "saida/recl-escala-3.png" });
await p.click('[data-aba="respondida"]'); ok(await ate(() => { const l = [...document.querySelectorAll("#listaRec .rec-card:not(.rq-sk)")]; return l.length > 4 && l.every((c) => /Respondida/.test(c.textContent)); }), "situação dentro do perfil");
// Bruno responde: some de "aguardando" e o painel dele muda.
await p.goto(BASE + "reclamacoes.html?aba=recebidas"); await ate(() => document.querySelectorAll("#listaRec .rec-card:not(.rq-sk)").length > 2); const pend = Number(await tx('[data-aba="pendente"] em')); await p.click('[data-aba="pendente"]'); await ate(() => document.querySelectorAll("#listaRec .rec-card:not(.rq-sk)").length > 0); await p.locator("#listaRec .rec-card").first().click(); await p.getByRole("button", { name: "Responder publicamente" }).click(); await p.fill(".rec-form textarea", "Já estou resolvendo."); await p.getByRole("button", { name: "Publicar resposta" }).click();
ok(await p.waitForFunction((n) => Number(document.querySelector('[data-aba="pendente"] em').textContent) === n - 1, pend, { timeout: 12000 }).then(() => true, () => false), `respondeu: aguardando ${pend} → ${await tx('[data-aba="pendente"] em')}`);
// Segunda visita: a cópia do aparelho.
await p.goto(BASE + "reclamacoes.html"); await ate(() => document.querySelectorAll("#listaRec .rec-card:not(.rq-sk)").length > 4); await p.waitForTimeout(1500); t0 = Date.now(); await p.goto(BASE + "reclamacoes.html"); ok(await ate(() => document.querySelectorAll("#listaRec .rec-card:not(.rq-sk)").length > 4) , `2ª visita em ${Date.now() - t0} ms`);
ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "nada passa da largura"); 
// Índices do banco ainda não criados: cai no jeito antigo, sem tela vazia.
await ctx.route("**/reclamacoes.js?*", async (r) => { const x = await r.fetch(); await r.fulfill({ response: x, body: (await x.text()).replace("async function pagina(L,", 'async function pagina() { throw Object.assign(new Error("sem índice"), { code: "failed-precondition" }); }\nasync function paginaFora(L,') }); });
await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (/recl/.test(k)) localStorage.removeItem(k); indexedDB.databases?.().then((l) => l.filter((d) => /copia|lista/.test(d.name)).forEach((d) => indexedDB.deleteDatabase(d.name))); });
await p.goto(BASE + "reclamacoes.html"); ok(await ate(() => document.querySelectorAll("#listaRec .rec-card:not(.rq-sk)").length > 4) && await ate(() => /entre as/.test(document.getElementById("geralRec").textContent)), "sem os índices: mostra do jeito antigo");
ok(!erros.length, "sem erro na página " + erros.join(" | ")); await browser.close();
await limparCarga(); await db.doc(`avaliacoes/n_${NEG}_${U.gui}`).delete(); await est.delete(); process.exit();
