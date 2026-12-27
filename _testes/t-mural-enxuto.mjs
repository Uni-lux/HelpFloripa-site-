// Comunidade enxuta e abas da rede com as cores do Mensagens (10/11/2026): sem o painel do topo, busca + lugar numa linha,
// filtros só com o nome, regra numa linha, "+" do topo abre a folha de publicar; fundo do Mensagens nas abas da rede e a
// barrinha de rolagem do Android fora da tela (quadro 6 px mais largo e a página devolvendo os 6 px).
// Uso: node seed.mjs | tail -1 > saida/seed-ids.json && node t-mural-enxuto.mjs
import { navegador, entrar } from "./nav.mjs";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { readFileSync } from "node:fs";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
const db = getFirestore(initializeApp({ projectId: "demo-hf" }, "me"));
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const ids = JSON.parse(readFileSync("saida/seed-ids.json", "utf8"));
for (const [i, cat] of ["doacao", "troca", "pedido"].entries()) await db.doc(`comunidade/me${i}`).set({ donoId: ids.bruno, categoria: cat, titulo: ["Sofá de dois lugares", "Bicicleta aro 26", "Roupas de bebê"][i], descricao: "Retirar no bairro.", tipoItem: "moveis", estado: "usado", entrega: "combinar", fotos: [], status: "disponivel", uf: "SC", cidade: "Florianópolis", cidadeIbge: 4205407, bairro: "Centro", aceiteRegras: true, criadoEm: Timestamp.now(), atualizadoEm: Timestamp.now() });
const erros = [];
const A = await navegador({ mobile: true, rede: true });
await A.ctx.addInitScript(() => { try { if (!sessionStorage.getItem("t")) { sessionStorage.setItem("t", "1"); localStorage.setItem("hf-chat-config", JSON.stringify({ tema: "escuro" })); } } catch {} });
const p = await entrar(A.ctx, "ana", "feed.html");
p.on("pageerror", (e) => erros.push(e.message));
await p.waitForURL(/rede\.html/, { timeout: 15000 }).catch(() => {});
for (let i = 0; i < 60 && (await p.evaluate(() => [...document.querySelectorAll(".hf-quadro")].filter((q) => q.dataset.carregou).length)) < 4; i++) await p.waitForTimeout(500);
await p.waitForTimeout(1200);
const quadro = (re) => p.frames().find((f) => f.parentFrame() && re.test(f.url()));
// cores do Mensagens nas abas
const corDe = (f) => f.evaluate(() => getComputedStyle(document.body).backgroundColor);
ok(await corDe(quadro(/feed\.html/)) === "rgb(0, 0, 0)", "Diário com o preto do X");
ok(await corDe(quadro(/usuarios\.html/)) === "rgb(0, 0, 0)", "Perfil com o preto do X");
ok(await p.evaluate(() => document.querySelector('meta[name="theme-color"]').content) === "#000000", "barra do celular na cor do topo do Mensagens");
// barrinha fora da tela
const larg = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll(".hf-quadro")].map((q) => [q.dataset.id, q.getBoundingClientRect().width - innerWidth])));
ok(larg.feed === 6 && larg.mural === 6 && larg.perfil === 6 && larg.mensagens === 0, "quadros 6 px mais largos (menos o Mensagens): " + JSON.stringify(larg));
const feed = quadro(/feed\.html/);
const comp = await feed.evaluate(() => ({ c: document.documentElement.classList.contains("hf-corte"), pad: getComputedStyle(document.documentElement).paddingRight, topo: document.querySelector(".topo").getBoundingClientRect().right, w: innerWidth }));
ok(comp.c && comp.pad === "6px" && comp.topo === comp.w - 6, "Diário devolve os 6 px (topo termina na borda da tela): " + JSON.stringify(comp));
const msg = quadro(/mensagens\.html/);
ok(!(await msg.evaluate(() => document.documentElement.classList.contains("hf-corte"))), "Mensagens sem o corte");
// Comunidade
await p.evaluate(() => window.__hfShell.ir("comunidade")); await p.waitForTimeout(1200);
const m = quadro(/mural\.html/);
await m.waitForSelector(".mu-post", { timeout: 20000 });
const t = await m.evaluate(() => ({ topo: !!document.querySelector("header.topo #btnBuscaCom") && !!document.querySelector("header.topo #muLocal"), abas: [...document.querySelectorAll("#abasCom button")].map((x) => x.textContent), aviso: document.querySelector(".mu-aviso")?.textContent,
  altura: document.querySelector("#muLista").getBoundingClientRect().top, cor: getComputedStyle(document.body).backgroundColor }));
ok(t.topo, "busca e lugar no topo"); ok(t.abas.length === 6 && t.abas[0] === "Tudo", "abas por tipo: " + t.abas.join(" · ")); ok(/Proibido vender/.test(t.aviso) && /Regras/.test(t.aviso), "regra numa linha só");
ok(t.altura < 360, "o 1º anúncio aparece logo (" + Math.round(t.altura) + " px)"); ok(t.cor === "rgb(0, 0, 0)", "Comunidade com o preto do X");
await m.locator("#btnPublicarMural").tap(); await p.waitForTimeout(500);
ok(await m.locator("#folhaOpcoes.aberta button:not(.icone-btn)").count() === 5, "+ abre os 5 tipos"); await m.locator("#folhaOpcoes button", { hasText: "Doar" }).tap(); await p.waitForTimeout(1500);
ok(await m.evaluate(() => !!document.querySelector(".cm-modal .cm-form")), "escolher Doar abre o formulário por cima");
await p.screenshot({ path: "saida/me-form.png" });
ok(!erros.length, "sem erros na página " + erros.join(" | "));
await A.browser.close();
