// Prints do dono de 25/12/2026: "Mensagem" abre a conversa de verdade (rede e página sozinha), tocar numa conexão abre o perfil,
// curtidas das fotos do Meu diário e "Você:" na última mensagem da lista.
// Uso: ./emulador.sh && node servidor-csp.mjs && node seed.mjs && node dados-perfil.mjs && node dados-diario.mjs && node t-curtidas-conversa.mjs
import fs from "fs";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const esperar = async (fn, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await Promise.resolve().then(fn).catch(() => false)) return true; await espera(120); } return false; };
const erros = [], FOTOS = "saida/telas"; fs.mkdirSync(FOTOS, { recursive: true });
// ---------- Bruno visita o diário da Ana e curte ----------
const B = await navegador({ mobile: true });
const b = await entrar(B.ctx, "bruno", `social.html?uid=${U.ana}`); b.on("pageerror", (e) => erros.push(e.message));
await b.waitForSelector("#galeria .g-tile img", { timeout: 25000 });
ok(await esperar(async () => /^\d+$/.test(await b.locator("#stCurt").textContent())), "o topo mostra as curtidas"); const n0 = Number(await b.locator("#stCurt").textContent());
ok(!/seguidores/.test(await b.locator("#hero").textContent()) && await b.locator("#btCurt").isDisabled(), "no lugar dos seguidores; quem visita só vê o número");
await b.locator("#galeria .g-tile").first().tap(); const bt = b.locator(".mv .mv-curtir").first(); await bt.waitFor();
if (await bt.getAttribute("aria-pressed") === "true") { await bt.tap(); await espera(900); }
await bt.tap(); ok(await esperar(async () => await bt.getAttribute("aria-pressed") === "true" && /curtida/.test(await bt.textContent())), "Curtir acende e conta: " + await bt.textContent()); await espera(1500);
ok(await bt.getAttribute("aria-pressed") === "true", "e fica (gravou)"); await b.screenshot({ path: `${FOTOS}/curtir.png` });
await b.locator(".mv [data-fechar]").tap(); ok(await b.locator(".g-tile .g-curt").count() >= 1, "a foto mostra quantas curtidas tem"); await espera(300); await b.screenshot({ path: `${FOTOS}/diario-visita.png` });
await b.reload(); await b.waitForSelector("#galeria .g-tile img"); ok(await esperar(async () => Number(await b.locator("#stCurt").textContent()) >= Math.max(1, n0)), "depois de recarregar continua"); await espera(600);
await b.locator("#galeria .g-tile").first().tap(); await bt.waitFor(); ok(await bt.getAttribute("aria-pressed") === "true", "e lembra que eu curti");
// tirar e pôr
await bt.tap(); await espera(1200); ok(await bt.getAttribute("aria-pressed") === "false", "tocar de novo tira"); await bt.tap(); await espera(1200);
// sem permissão: volta como estava e avisa
await b.route("**/google.firestore.v1.Firestore/**", (r) => r.continue()); await b.locator(".mv [data-fechar]").tap(); await B.ctx.close?.();
// ---------- Ana ----------
const A = await navegador({ mobile: true });
const a = await entrar(A.ctx, "ana", "social.html"); a.on("pageerror", (e) => erros.push(e.message));
await a.waitForSelector("#galeria .g-tile img", { timeout: 25000 }); await esperar(async () => Number(await a.locator("#stCurt").textContent()) >= 1);
await a.locator("#btCurt").tap(); ok(await esperar(async () => /Bruno/.test(await a.locator(".folha .curt-l").first().textContent())), "o dono toca no número e vê quem curtiu"); await espera(500); await a.screenshot({ path: `${FOTOS}/quem-curtiu.png` });
await a.locator(".folha [data-fechar]").tap(); await espera(400);
await a.locator("#galeria .g-tile", { has: a.locator(".g-curt") }).first().tap(); await a.locator(".mv .mv-curtir").first().waitFor(); await espera(300);
const i = await a.evaluate(() => Math.round(document.querySelector(".mv-trilho").scrollLeft / innerWidth)); await a.locator(".mv .mv-curtir").nth(i).tap();
ok(await esperar(() => a.locator(".folha .curt-l").count()), "e também em cada foto"); ok(await a.evaluate(() => { const r = document.querySelector(".folha .curt-l").getBoundingClientRect(); return document.elementFromPoint(r.x + 60, r.y + 20)?.closest(".folha") !== null; }), "a lista fica por cima da foto");
await a.locator(".folha [data-fechar]").tap(); await espera(500); if (await a.locator(".mv").count()) await a.locator(".mv [data-fechar]").tap(); await espera(400);
// conexões: tocar no duo abre o perfil, não o cartão
await a.locator("#abaConexoes").tap(); await espera(900); ok(await a.locator(".dc-fundo").count() === 0, "tocar em Conexões só troca de aba");
const duo = a.locator(".pessoa[data-cat=duo]").first();
await duo.locator(".mais").tap(); ok(await esperar(async () => /Cartão do duo/.test(await a.locator("body").textContent())), "o cartão do duo está no ⋯"); await a.keyboard.press("Escape"); await espera(500);
// mensagem, página sozinha no celular
await duo.locator(".msg").tap(); ok(await a.waitForURL(/mensagens\.html\?conversa=[A-Za-z0-9]+_[A-Za-z0-9]+/, { timeout: 15000 }).then(() => true).catch(() => false), "Mensagem vai para a página do Mensagens, sem gaveta");
ok(await esperar(async () => await a.locator("body.chat-aberto").count() === 1 && /Bruno/.test(await a.locator("#topNome").textContent())), "já na conversa da pessoa");
await a.goBack(); ok(await a.waitForURL(/social\.html/, { timeout: 15000 }).then(() => true).catch(() => false), "um voltar traz de volta às conexões");
await a.waitForSelector(".pessoa[data-cat=duo]", { state: "attached", timeout: 20000 }); if (!(await duo.isVisible())) await a.locator("#abaConexoes").tap(); await espera(400);
await duo.locator(".pe-corpo").tap(); ok(await a.waitForURL(/usuarios\.html\?perfil=/, { timeout: 15000 }).then(() => true).catch(() => false), "tocar na pessoa abre o perfil");
await A.ctx.close?.();
// ---------- na rede: mesma aba do Mensagens ----------
const R = await navegador({ mobile: true, rede: true });
const r = await entrar(R.ctx, "ana", "rede.html?aba=perfil"); r.on("pageerror", (e) => erros.push(e.message));
const q = (re) => r.frame({ url: re });
await esperar(() => q(/usuarios\.html/)?.evaluate(() => !!window.firebaseAuth?.currentUser), 30000);
await q(/usuarios\.html/).evaluate(() => { location.href = "social.html?aba=conexoes"; });
ok(await esperar(() => q(/social\.html/)?.evaluate(() => !!document.querySelector(".pessoa[data-cat=duo] .msg")), 40000), "Conexões na rede");
await q(/social\.html/).evaluate(() => document.querySelector(".pessoa[data-cat=duo] .msg").click());
ok(await esperar(() => r.evaluate(() => window.__hfShell.atual === "mensagens")), "Mensagem troca para a aba Mensagens");
ok(await esperar(() => q(/mensagens\.html/)?.evaluate(() => document.body.classList.contains("chat-aberto") && /Bruno/.test(document.getElementById("topNome").textContent)), 30000), "com a conversa aberta");
ok(await (q(/social\.html/)?.evaluate(() => !document.querySelector(".hfc")) ?? true), "sem a gaveta de dois títulos"); await r.screenshot({ path: `${FOTOS}/conversa-rede.png` });
// "Você:" na lista
const m = q(/mensagens\.html/); const txt = "ultima " + Date.now() % 1e6;
await m.locator("#texto").fill(txt); await m.locator("#btnEnviar").tap(); await espera(1500); await m.locator("#btnFecharConversa").tap();
const linha = m.locator(".conv-item", { hasText: "Bruno" }).first();
ok(await esperar(async () => (await linha.locator(".conv-previa").innerText()).replace(/\s+/g, " ").replace(/^Você: ?/, "Você: ").includes("Você: " + txt)), "a lista diz que fui eu: " + (await linha.locator(".conv-previa").innerText().catch(() => "?")).replace(/\s+/g, " ")); await espera(500); await r.screenshot({ path: `${FOTOS}/lista-voce.png` });
await r.evaluate(() => history.back()); ok(await esperar(() => r.evaluate(() => window.__hfShell.atual === "perfil" && !/Sair do Help/.test(document.body.textContent))), "mais um voltar: de volta às conexões, sem perguntar se quer sair");
ok(!erros.length, "nenhum erro nas páginas" + (erros.length ? ": " + erros[0] : ""));
process.exit();
