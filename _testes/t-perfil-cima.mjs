// Perfil de outra pessoa por cima da aba (26/12/2026, pedido do dono): abrir pelo comentário e voltar cai nos comentários, com a rolagem no lugar.
// Uso: ./emulador.sh && node servidor-csp.mjs && node seed.mjs && node t-perfil-cima.mjs
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const esperar = async (fn, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await Promise.resolve().then(fn).catch(() => false)) return true; await espera(80); } return false; };
const agora = Date.now();
for (const d of (await db.collection("diario").where("autorId", ">=", "pc").where("autorId", "<", "pd").get()).docs) await d.ref.delete();
for (let i = 0; i < 6; i++) { await db.doc(`perfis_publicos/pc${i}`).set({ nome: "Pessoa Cima" + i, nickname: "pcima" + i, uid: "pc" + i, cidade: "Florianópolis", uf: "SC" }); await db.doc("diario/pcpost" + i).set({ autorId: "pc" + i, nome: "Pessoa Cima" + i, fotoPerfil: "", texto: "Publicação por cima " + i + " ".repeat(3) + "linha\n".repeat(12), mediaUrl: "", mediaTipo: "", criadoEm: Timestamp.fromMillis(agora - (i + 1) * 60000) }); }
for (const [id, post, autor, nome] of [["pcc1", "pcpost3", "pc4", "Pessoa Cima4"], ["pcc2", "pcpost4", "pc5", "Pessoa Cima5"]]) await db.doc("comentarios/" + id).set({ postId: post, postAutorId: post.replace("post", ""), autorId: autor, nome, fotoPerfil: "", texto: "Comentário de teste " + id, criadoEm: Timestamp.fromMillis(agora - 30000) });
await db.doc("stories/pcflash").set({ autorId: "pc2", nome: "Pessoa Cima2", fotoPerfil: "", midia: "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="90" height="160"><rect width="90" height="160" fill="#a33"/></svg>'), tipo: "imagem", texto: "", restrito: false, criadoEm: Timestamp.fromMillis(agora - 60000) });
const erros = [], A = await navegador({ mobile: true, rede: true });
await A.ctx.route(/\/(mural|mensagens)\.html/, (r) => r.fulfill({ contentType: "text/html", body: "<title>x</title>" }));
const p = await entrar(A.ctx, "ana", "feed.html"); p.on("pageerror", (e) => erros.push(e.message)); await p.setViewportSize({ width: 390, height: 800 });
const f = () => p.frame({ url: /feed\.html/ }), u = () => p.frame({ url: /usuarios\.html/ });
await esperar(() => f().evaluate(() => document.querySelectorAll("#listaFeed .post-card").length > 4), 30000);
await p.evaluate(() => window.__marca = 1); await f().evaluate(() => window.__marca = 1);
ok(await esperar(() => u().evaluate(() => window.__hfPerfilCima?.pronta === true), 25000), "o quadro do Perfil carregou por trás");
await f().evaluate(() => document.getElementById("maisFeed")?.click()); await espera(600);
const abrir = async (id) => { await f().evaluate((id) => { const c = document.querySelector(`[data-id="${id}"]`); c.scrollIntoView({ block: "center" }); }, id); await espera(500); await f().evaluate((id) => document.querySelector(`[data-id="${id}"] .acoes-post button[aria-label*="oment"], [data-id="${id}"] [title*="oment"]`).click(), id); };
await abrir("pcpost3"); const y = await f().evaluate(() => scrollY);
ok(await esperar(() => f().evaluate(() => /pcc1/.test(document.querySelector("#folhaComentarios")?.innerText || ""))), "comentários abertos"); await espera(400);
const est = async (t) => process.env.DEP && console.log("   ", t, await p.evaluate(() => [history.length, JSON.stringify(history.state), ...["feed","perfil"].map((k) => JSON.stringify(document.querySelector(`[data-id="${k}"]`).contentWindow.history.state))]));
await est("com"); const t0 = Date.now(); await f().locator("#folhaComentarios .coment-nome").first().click();
const cima = () => p.evaluate(() => document.querySelector('[data-id="perfil"]').classList.contains("por-cima"));
ok(await esperar(cima, 5000), `o perfil abre por cima (${Date.now() - t0} ms)`);
ok(await esperar(() => u().evaluate(() => /Pessoa Cima4/.test(document.querySelector("#folhaPerfil.aberta")?.innerText || ""))), "é o perfil de quem comentou"); await espera(900);
ok(await f().evaluate(() => window.__marca === 1 && document.querySelector("#folhaComentarios").classList.contains("aberta")), "o Diário não recarregou");
const aVista = () => f().evaluate(() => window.__marca === 1 && document.querySelector("#folhaComentarios.aberta") && /pcc1/.test(document.querySelector("#folhaComentarios").innerText));
await est("cima"); await p.evaluate(() => history.back()); ok(await esperar(async () => !(await cima()), 4000), "voltar fecha o perfil"); await est("voltou"); await espera(500); await est("depois"); await espera(700);
ok(await aVista() && Math.abs(await f().evaluate(() => scrollY) - y) < 3, "e cai nos comentários, no mesmo lugar");
await p.evaluate(() => history.back()); ok(await esperar(() => f().evaluate(() => !document.querySelector("#folhaComentarios.aberta")), 4000) && await p.evaluate(() => window.__hfShell.atual === "diario"), "voltar de novo fecha os comentários");
// De dentro de um flash: o perfil abre por cima e, ao voltar, o flash continua ali.
await f().evaluate(() => window.__hfAbrirFlashId("pcflash", {})); ok(await esperar(() => f().evaluate(() => !!document.querySelector(".story-visor .story-vai-perfil"))), "flash aberto"); await espera(900);
await f().locator(".story-visor .story-vai-perfil").first().click(); ok(await esperar(cima, 5000), "do flash, o perfil abre por cima"); await espera(6500);
await p.evaluate(() => history.back()); ok(await esperar(async () => !(await cima()), 4000) && await f().evaluate(() => !!document.querySelector(".story-visor")), "voltar: o mesmo flash continua aberto");
ok(await esperar(() => f().evaluate(() => !document.querySelector(".story-visor")), 9000), "e o tempo dele volta a andar"); await espera(600);
// Dentro do perfil: comentários dele → outra pessoa → voltar volta para o primeiro, com os comentários.
await abrir("pcpost3"); await esperar(() => f().evaluate(() => /pcc1/.test(document.querySelector("#folhaComentarios")?.innerText || ""))); await espera(300);
await f().locator("#folhaComentarios .coment-nome").first().click(); await esperar(cima);
await esperar(() => u().evaluate(() => document.querySelectorAll("#ppGrade .tile:not(.pp-esq)").length > 0)); await espera(800);
await u().evaluate(() => document.querySelector("#ppGrade .tile:not(.pp-esq)").click()); await espera(1200);
await u().evaluate(() => [...document.querySelectorAll("#folhaFeed button")].find((b) => /oment/.test(b.getAttribute("aria-label") || b.title || "")).click());
ok(await esperar(() => u().evaluate(() => /pcc2/.test(document.querySelector("#folhaComentarios.aberta")?.innerText || ""))), "comentários de dentro do perfil"); await espera(400);
await u().locator("#folhaComentarios .coment-nome").first().click();
ok(await esperar(() => u().evaluate(() => /Pessoa Cima5/.test(document.querySelector("#folhaPerfil.aberta")?.innerText || "") && !document.querySelector("#folhaComentarios.aberta"))), "abre a outra pessoa"); await espera(1000);
await p.evaluate(() => history.back()); ok(await esperar(() => u().evaluate(() => /Pessoa Cima4/.test(document.querySelector("#folhaPerfil.aberta")?.innerText || "") && /pcc2/.test(document.querySelector("#folhaComentarios.aberta")?.innerText || "")), 6000) && await cima(), "voltar: a primeira pessoa, com os comentários"); await espera(700);
// Trocar de aba com o perfil por cima.
await p.evaluate(() => window.__hfShell.ir("perfil")); ok(await esperar(async () => !(await cima()) && await p.evaluate(() => window.__hfShell.atual === "perfil"), 4000), "ir para outra aba fecha o que estava por cima"); await espera(900);
ok(await u().evaluate(() => !document.querySelector(".folha.aberta") && !document.documentElement.classList.contains("hf-outro-perfil") && getComputedStyle(document.getElementById("conteudo")).visibility === "visible"), "e a aba Perfil mostra o seu");
ok(await p.evaluate(() => window.__hfShell.atual === "perfil"), "a aba não volta sozinha");
await p.evaluate(() => window.__hfShell.ir("diario")); await espera(500);
ok(await f().evaluate(() => window.__marca === 1), "o Diário continua o mesmo"); ok(!erros.length, "sem erro na página " + erros.join(" | ")); await A.browser.close(); process.exit();
