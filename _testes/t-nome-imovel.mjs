// Imóvel sem título (dono, 01/01/2027: "melhora os imóveis sem título"): o mesmo nome, montado com os dados do anúncio, na vitrine, no Início, na busca, em
// Meus negócios e no formulário (campo vazio mostra como vai ficar). Uso: node seed.mjs && node t-nome-imovel.mjs [foto]
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { navegador, entrar, BASE, USUARIOS as U } from "./nav.mjs"; import { nomeImovel as n, nomeMontado } from "../nome-imovel.js";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085"; initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
let falhas = 0; const ok = (c, t, x = "") => { console.log((c ? "ok   " : "FALHA ") + t + (c ? "" : " " + JSON.stringify(x))); if (!c) falhas++; };
const igual = (a, b) => ok(n(a) === b, b, n(a));
igual({ categoria: "casa", quartos: 3, finalidade: "aluguel" }, "Casa com 3 quartos para alugar");
igual({ categoria: "apartamento", quartos: "1", finalidade: "temporada", titulo: " . " }, "Apartamento com 1 quarto para temporada");
igual({ categoria: "terreno", quartos: 2, area: 1300, finalidade: "venda" }, "Terreno de 1.300 m² à venda");
igual({ categoria: "outros", categoriaPersonalizada: " chácara ", finalidade: "venda" }, "Chácara à venda");
igual({ categoria: "outros", finalidade: "aluguel" }, "Imóvel para alugar");
igual({ categoria: "constructor", finalidade: "toString", quartos: -2, area: "x" }, "Imóvel"); igual({}, "Imóvel"); igual(null, "Imóvel");
igual({ categoria: "casa", titulo: "Casa 2 da praia", quartos: 9 }, "Casa 2 da praia");
ok(nomeMontado({ categoria: "outros", categoriaPersonalizada: "x".repeat(30), area: 1e7, finalidade: "temporada" }).length <= 60, "nunca passa de 60 letras");

const T = Timestamp.now(), b = { donoId: U.bruno, tipo: "imovel", ativo: true, titulo: "", bairro: "Centro", cidade: "Florianópolis", uf: "SC", cidadeIbge: 4205407, fotos: [], criadoEm: T, atualizadoEm: T };
await db.doc("anuncios/st1").set({ ...b, categoria: "casa", quartos: 3, vagas: 2, area: 120, preco: 3200, finalidade: "aluguel", busca: ["casa", "aluguel", "imovel", "centro"] });
await db.doc("anuncios/st2").set({ ...b, categoria: "terreno", area: 300, preco: 250000, finalidade: "venda", busca: ["terreno", "venda", "imovel", "centro"] });
// Sem plano só 1 imóvel por pessoa vai para a vitrine: os de lá são de outras duas contas.
for (const [id, de, dono] of [["st3", "st1", U.gui], ["st4", "st2", U.ana]]) await db.doc("anuncios/" + id).set({ ...(await db.doc("anuncios/" + de).get()).data(), donoId: dono });
const A = "Casa com 3 quartos para alugar", B = "Terreno de 300 m² à venda", foto = process.argv.includes("foto");
const { browser, ctx } = await navegador(), p = await entrar(ctx, "bruno"), erros = []; p.on("pageerror", (e) => erros.push(e.message));
const tem = (t, sel = "body") => p.waitForFunction(([x, s]) => [...document.querySelectorAll(s)].some((e) => e.textContent.replace(/\s+/g, " ").includes(x)), [t, sel], { timeout: 20000 }).then(() => true, () => false);
const print = (x) => foto && p.screenshot({ path: `saida/nome-imovel-${x}.png` });
await p.goto(BASE + "imoveis.html"); ok(await tem(A, ".vt-pd") && await tem(B, ".vt-pd"), "vitrine: cartões com o nome montado"); await p.waitForTimeout(800); await p.setViewportSize({ width: 360, height: 760 }); await p.waitForTimeout(600); await print("vitrine");
await p.goto(BASE + "imoveis.html?anuncio=st1"); ok(await tem(A, ".vd-cab h3"), "janela do imóvel"); await print("janela");
await p.goto(BASE + "index.html"); ok(await tem(A, ".mini.imovel strong"), "Início");
await p.goto(BASE + "negocios.html"); await p.waitForTimeout(3000);
const r = await p.evaluate(() => { const l = document.querySelector("#ngItens, .ng-linha"); return [...document.querySelectorAll("button,a")].map((e) => e.textContent.trim()).filter((t) => /im[óo]v/i.test(t)).slice(0, 8).concat(l ? "" : "sem ngItens"); });
await p.evaluate(() => [...document.querySelectorAll("button,a")].find((e) => /Bruno Imóveis/.test(e.textContent))?.click()); await p.waitForTimeout(1500);
await p.evaluate(() => document.getElementById("ngItens")?.click());
ok(await tem(A, ".neg-anuncio"), "Meus negócios: lista", r); await print("lista");
await p.evaluate((t) => [...document.querySelectorAll(".neg-anuncio")].find((e) => e.textContent.includes(t))?.click(), A); await p.waitForTimeout(800);
const ph = () => p.evaluate(() => document.querySelector("#anCorpo input[maxlength='60']")?.placeholder);
ok(await ph() === A, "formulário: campo vazio mostra o nome", await ph()); await print("form");
await p.evaluate(() => { const s = [...document.querySelectorAll("#anCorpo select")].find((x) => x.querySelector("[value=venda]")); s.value = "venda"; s.dispatchEvent(new Event("change", { bubbles: true })); });
ok(await ph() === "Casa com 3 quartos à venda", "formulário: acompanha a mudança", await ph());
ok(!erros.length, "sem erro na página", erros);
for (const i of [1, 2, 3, 4]) await db.doc("anuncios/st" + i).delete(); await browser.close();
console.log(falhas ? `${falhas} falha(s)` : "Tudo certo"); process.exit(falhas ? 1 : 0);
