// Flash e Vídeos no estilo da casa (27/12/2026): menus sem explicação, Atividade sem número repetido, denúncia, arquivo/destaque e Vídeos.
// Uso: node t-flash-videos.mjs [360|390] [claro]   (põe e tira os próprios dados: dados-flash.mjs)
import { navegador, entrar, USUARIOS as U } from "./nav.mjs"; import { servir, por, tirar } from "./dados-flash.mjs";
import { getFirestore } from "firebase-admin/firestore";
const W = +process.argv.find((x) => /^\d{3}$/.test(x)) || 390, claro = process.argv.includes("claro"), db = getFirestore(); let ruim = 0;
const ok = (c, t) => { if (!c) ruim++; console.log(c ? "✔" : "✘", t); };
await por(); const den = db.doc(`denuncias/perfil_${U.bruno}_${U.ana}`); await den.delete();
const A = await navegador({ mobile: true }); await servir(A.ctx); if (claro) await A.ctx.addInitScript(() => localStorage.setItem("hf-chat-config", JSON.stringify({ tema: "claro" })));
const p = await entrar(A.ctx, "ana", "feed.html"), erros = []; p.setDefaultTimeout(12000); p.on("pageerror", (e) => erros.push(e.message)); await p.setViewportSize({ width: W, height: 844 });
const raiz = p.url().split("feed.html")[0], ir = async (u, s) => { await p.goto(raiz + u); await p.waitForSelector(s); await p.waitForTimeout(900); }, foto = (n) => p.screenshot({ path: `saida/fv2-${n}.png` });
const fora = (s) => p.evaluate(([s, W]) => [...document.querySelectorAll(s)].filter((e) => e.offsetWidth && e.getBoundingClientRect().right > W + 1).map((e) => e.className), [s, W]);
const itens = () => p.evaluate(() => [...document.querySelectorAll("#opcoesCorpo button")].map((b) => b.innerText.trim()));
// visor de outra pessoa
await ir("feed.html?flash=fxB1", ".story-repostar"); ok(!(await fora(".story-rodape *")).length, "rodapé do visor cabe na tela"); ok((await p.locator(".story-repostar").innerText()) === "Repostar", "botão Repostar");
await ir("feed.html?flash=fxB3", ".story-enq .enq-op"); const enq = await p.locator(".story-enq").first().innerText();
ok(!/toque para votar|ENQUETE/i.test(enq), "enquete sem rótulo nem explicação"); await foto("enquete");
await p.locator(".story-enq .enq-op").first().tap(); await p.waitForFunction(() => /Voto registrado/.test(document.querySelector(".story-enq")?.innerText || "")); ok(true, "votar continua funcionando");
await p.locator(".story-btn[aria-label='Opções']").tap(); await p.waitForTimeout(400); let l = await itens();
ok(l.length === 4 && l.every((x) => !x.includes("\n")) && l.at(-1) === "Denunciar", "menu de outra pessoa: " + l.join(" · "));
await p.locator("#opcoesCorpo button", { hasText: "Denunciar" }).tap(); await p.waitForSelector(".hf-den"); await p.locator(".hf-den label, .hf-den [role=radio], .hf-den input[type=radio]").first().click(); 
await p.locator(".hf-den button", { hasText: /denunciar|enviar/i }).last().click(); let d; for (let i = 0; i < 30 && !d; i++) { await p.waitForTimeout(200); d = (await den.get()).data(); }
ok(d?.trecho?.includes("fxB3"), "denúncia leva o flash para a equipe: " + (d?.trecho || "nada").slice(0, 60));
// o seu
await ir("feed.html?flash=fxA2", ".story-vistos"); await p.locator(".story-btn[aria-label='Opções']").tap(); await p.waitForTimeout(400); l = await itens();
ok(l.at(-1) === "Apagar" && !l.some((x) => /Salão|\n/.test(x)), "menu do seu flash: " + l.join(" · ")); await p.locator("#opcoesCorpo button", { hasText: "Atividade" }).tap();
await p.waitForSelector(".vv-pessoa"); await p.waitForTimeout(500); await foto("atividade"); const barra = await p.locator(".vv-barra-n").innerText(), n = await p.locator(".vv-pessoa").count();
ok(barra.startsWith(`${n} visualizações · some em`), "uma linha só: " + barra); ok(await p.locator(".vv-num, .vv-quando, .vv-nota").count() === 0, "sem cartões de número nem notas"); ok(await p.evaluate(() => [...document.querySelectorAll(".vv-mini img")].every((i) => i.naturalWidth > 0)), "miniaturas carregadas");
await p.locator(".vv-aba", { hasText: "Enquete" }).tap(); await p.waitForSelector(".vv-enq-op"); await foto("votos"); ok(!(await fora("#folhaLista *")).length, "nada passa da largura");
await ir("feed.html?flash=fxA3", ".story-vistos"); await p.locator(".story-enq .cx-ver").tap(); await p.waitForSelector(".vv-resp"); await foto("respostas"); await p.locator(".vv-resp").first().tap(); await p.waitForTimeout(400); l = await itens(); ok(l.includes("Pôr no flash") && l.at(-1) === "Apagar", "resposta: " + l.join(" · "));
// arquivo
await p.goto(raiz + "usuarios.html?acao=arquivo"); await p.waitForSelector(".dq-tile"); await p.waitForTimeout(500); ok(await p.locator("#folhaLista .dq-nota").count() === 0, "arquivo sem texto de explicação");
// Vídeos
await ir("feed.html?reels=fxVid1", ".reel video"); await p.waitForTimeout(800); await foto("videos"); const r = p.locator(".reel").first();
ok(await r.locator(".reel-lado .acao").count() === 6 && await r.locator(".acao.compartilhar").count() === 0, "coluna: 5 ações e o ⋯"); ok(await r.locator(".rot").evaluateAll((x) => x.every((e) => e.offsetWidth <= 1)), "sem nome embaixo do ícone");
ok(!(await fora(".reel-lg, .reel-mais, .reel-legenda, .reel-tx, .reel-quem > *, .reel-lado *")).length, "nada passa da largura nos Vídeos"); ok(!(await r.locator(".reel-legenda").innerText()).includes("#"), "hashtags fora do texto");
await r.locator(".reel-mais").tap(); ok(await r.locator(".reel-tags a").count() >= 2 && await r.locator(".reel-tags").isVisible(), "aberta mostra as hashtags separadas"); await foto("legenda");
await r.locator(".acao.mais").tap(); await p.waitForTimeout(400); l = await itens(); ok(l.includes("Compartilhar") && l.at(-1) === "Denunciar", "⋯ do vídeo: " + l.join(" · "));
const antes = await p.locator(".reel").count(); await p.locator("#opcoesCorpo button", { hasText: "Silenciar" }).tap(); await p.waitForTimeout(1200);
ok(await p.locator(".reel").count() < antes, "silenciar tira os vídeos da pessoa"); await db.doc(`usuarios/${U.ana}`).update({ silenciados: [] });
ok(!erros.length, "sem erro na página " + erros.join(" | ")); await den.delete(); await tirar(); await A.browser.close(); console.log(ruim ? `${ruim} falha(s)` : "tudo certo"); process.exit(ruim ? 1 : 0);
