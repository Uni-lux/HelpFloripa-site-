// Diário compacto e "Ver publicação" do Flash abrindo a própria publicação (não o perfil).
// - Topo sem o cartão "Diário", sem a caixa de publicar e sem a fileira de filtros: "+" no topo e uma linha fina.
// - Filtro de tipo por ícones; Principais/Amigos no "Principais ▾".
// - Flash com uma publicação: "Ver publicação" abre a tela da publicação aqui mesmo; voltar fecha.
// - feed.html?post=ID abre a publicação; publicação apagada avisa.
// Uso: node t-diario-compacto.mjs
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U, BASE, garantirImagem } from "./nav.mjs";
import { readFileSync } from "node:fs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const PX = "data:image/png;base64," + readFileSync(garantirImagem("saida/foto-dc.png", 800, 1000)).toString("base64");
await db.doc("diario/dcBruno").set({ autorId: U.bruno, nome: "Bruno Reparos", texto: "Telhado novo entregue hoje", mediaUrl: PX, criadoEm: Timestamp.fromMillis(Date.now() - 3 * 60000) });
await db.doc("diario/dcTexto").set({ autorId: U.bruno, nome: "Bruno Reparos", texto: "Dica: limpe as calhas antes da chuva", criadoEm: Timestamp.fromMillis(Date.now() - 4 * 60000) });
for (const s of (await db.collection("stories").where("autorId", "==", U.ana).get()).docs) await s.ref.delete();
const flash = await db.collection("stories").add({ restrito: false, autorId: U.ana, nome: "Ana", tipo: "imagem", midia: PX, postDe: { postId: "dcBruno", autorId: U.bruno, nome: "Bruno Reparos" }, criadoEm: Timestamp.now() });

const { browser, ctx } = await navegador({ mobile: true });
const p = await entrar(ctx, "ana", "feed.html");
const erros = [];
p.on("pageerror", (e) => erros.push(e.message));
await p.waitForSelector(".post-card", { timeout: 30000 }); await p.waitForTimeout(1500);

// ---------- 1) topo compacto ----------
ok(await p.locator("#feedIntro, .compor-box, #comporAtalhos").count() === 0, "sem o cartão 'Diário', a caixa de publicar e os atalhos");
const alt = await p.locator("#filtroFeed").evaluate((e) => e.getBoundingClientRect().height);
ok(alt <= 56, "linha do filtro fina: " + Math.round(alt) + " px");
const largura = await p.evaluate(() => document.documentElement.scrollWidth);
ok(largura <= 390, "nada passa da largura da tela: " + largura);
const topoPost = await p.locator(".post-card").first().evaluate((e) => e.getBoundingClientRect().top);
ok(topoPost < 330, "primeira publicação aparece logo: " + Math.round(topoPost) + " px do topo");
await p.screenshot({ path: "saida/dc-topo.png" });
await p.locator("#btnComporFeed").tap(); await p.waitForTimeout(500);
ok(await p.locator("#folhaCompor.aberta, .folha.aberta #pubTexto").count() >= 1, "'+' do topo abre a nova publicação");
await p.locator(".folha.aberta [data-fechar]").first().click().catch(() => {});
await p.waitForTimeout(400);

// ---------- 2) filtro de tipo por ícones ----------
await p.locator('#tiposFeed [data-tipo="textos"]').click(); await p.waitForTimeout(400);
const txt = await p.locator(".post-card").allTextContents();
ok(txt.some((t) => t.includes("limpe as calhas")) && !txt.some((t) => t.includes("Telhado novo")), "ícone Textos mostra só textos");
await p.screenshot({ path: "saida/dc-filtro.png" });
// O ícone de vídeo (no lugar do de fotos) abre os Reels; voltar fecha.
await p.locator('#tiposFeed [data-tipo="reels"]').click(); await p.waitForSelector(".reels", { timeout: 8000 }).catch(() => {});
ok(await p.locator(".reels").count() === 1, "ícone Reels abre os vídeos em tela cheia");
await p.locator(".reels-btn[aria-label^='Voltar']").click(); await p.waitForTimeout(500);
await p.locator('#tiposFeed [data-tipo="tudo"]').click(); await p.waitForTimeout(300);
await p.locator("#filtroFeedBtn").tap(); await p.waitForTimeout(400);
ok(await p.locator("#opcoesCorpo button", { hasText: "Amigos" }).count() === 1, "'Principais ▾' abre Principais/Amigos");
await p.locator("#opcoesCorpo button", { hasText: "Principais" }).tap(); await p.waitForTimeout(1500);

// ---------- 3) Flash → Ver publicação ----------
await p.goto(BASE + `feed.html?flash=${flash.id}`); await p.waitForTimeout(4000);
// Como no Instagram: tocar na publicação mostra o balão "Ver publicação"; o balão abre a publicação POR CIMA do flash.
ok(await p.locator(".story-visor .story-post-area").count() === 1 && await p.locator(".story-visor .story-post:visible").count() === 0, "flash com publicação: área de toque, sem botão fixo");
await p.locator(".story-visor .story-post-area").click(); await p.waitForTimeout(400);
const link = p.locator(".story-visor .story-post.balao:visible");
ok(await link.count() === 1 && await p.locator(".story-visor .pausado, .story-caixa.pausado").count() >= 1, "tocar na publicação mostra o balão 'Ver publicação' e pausa o flash");
await p.screenshot({ path: "saida/dc-balao.png" });
await link.click(); await p.waitForTimeout(2500);
ok(await p.locator(".story-visor").count() === 1, "o flash continua aberto por baixo");
ok(await p.locator(".visor-exp.sobre-flash").count() === 1 && (await p.locator(".visor-exp .post-card").first().textContent()).includes("Telhado novo"), "abre a PUBLICAÇÃO (não o perfil), por cima do flash");
ok(/feed\.html/.test(p.url()) && !/usuarios/.test(p.url()), "continua no Diário: " + p.url().replace(BASE, ""));
ok((await p.locator(".visor-exp .ve-tit strong").textContent()) === "Publicação", "topo 'Publicação'");
await p.screenshot({ path: "saida/dc-publicacao.png" });
await p.goBack(); await p.waitForTimeout(900);
ok(await p.locator(".visor-exp").count() === 0 && await p.locator(".story-visor").count() === 1, "voltar fecha a publicação e VOLTA AO FLASH");
await p.waitForTimeout(300);
ok(await p.locator(".story-caixa.pausado").count() === 0, "o flash continua tocando");
await p.goBack(); await p.waitForTimeout(800);
ok(await p.locator(".story-visor").count() === 0 && await p.locator(".post-card").count() > 0, "mais um voltar fecha o flash e mostra o Diário");

// ---------- 4) link direto ----------
await p.goto(BASE + "feed.html?post=dcTexto"); await p.waitForTimeout(4500);
ok(await p.locator(".visor-exp .post-card").count() >= 1 && (await p.locator(".visor-exp .post-card").first().textContent()).includes("limpe as calhas"), "feed.html?post=ID abre a publicação");
// aberta por link de fora (sem página anterior do site): tocar e voltar fecha a publicação e mostra o Diário (sem "Sair?")
await p.locator(".visor-exp .post-card").first().click({ position: { x: 20, y: 20 } }).catch(() => {}); await p.waitForTimeout(300);
await p.goBack(); await p.waitForTimeout(900);
ok(await p.locator(".visor-exp").count() === 0 && await p.locator(".hf-confirma-fundo").count() === 0 && /feed\.html/.test(p.url()), "link de fora: voltar fecha a publicação e fica no Diário");
// vinda de outra página do site (Mensagens): um "voltar" volta para lá
await p.goto(BASE + "mensagens.html"); await p.waitForTimeout(2500);
await p.evaluate(() => { const a = document.createElement("a"); a.href = "feed.html?post=dcTexto"; a.id = "lk"; a.textContent = "x"; document.body.appendChild(a); });
await p.evaluate(() => document.getElementById("lk").click()); await p.waitForSelector(".visor-exp .post-card", { timeout: 15000 }); await p.waitForTimeout(800);
await p.goBack(); await p.waitForTimeout(1500);
ok(/mensagens\.html/.test(p.url()), "vinda do Mensagens: um voltar volta para lá (" + p.url().replace(BASE, "") + ")");
await p.goto(BASE + "feed.html?post=naoExiste"); await p.waitForTimeout(4000);
ok(await p.locator(".visor-exp").count() === 0 && (await p.locator(".toast").allTextContents()).join(" ").includes("não existe"), "publicação apagada avisa");

// ---------- 5) "Preparando..." some quando o criador abre ----------
await p.goto(BASE + "feed.html"); await p.waitForSelector(".post-card", { timeout: 30000 }); await p.waitForTimeout(1500);
const card = p.locator("article", { hasText: "Telhado novo" }).first();
await card.scrollIntoViewIfNeeded();
await card.locator(".acoes-post button", { hasText: "Compartilhar" }).click(); await p.waitForTimeout(500);
await p.locator("#opcoesCorpo button", { hasText: "Adicionar ao seu flash" }).click();
await p.waitForSelector(".flash-criar .flash-repost-selo", { timeout: 15000 }); await p.waitForTimeout(300);
ok(await p.locator(".toast", { hasText: "Preparando" }).count() === 0, "o aviso 'Preparando...' não fica por cima do criador");
await p.screenshot({ path: "saida/dc-criador.png" });

// ---------- 6) caixa de perguntas no flash: a resposta vai para o seu flash ----------
const fCaixa = await db.collection("stories").add({ restrito: false, autorId: U.ana, nome: "Ana", tipo: "imagem", midia: PX, caixa: { pergunta: "Qual serviço vocês querem ver?", anonima: true }, criadoEm: Timestamp.now() });
await db.collection("caixa_respostas").add({ alvo: `f_${fCaixa.id}`, tipo: "f", itemId: fCaixa.id, autorId: U.ana, texto: "Pintura de fachada!", anonima: true, criadoEm: Timestamp.now() });
await p.goto(BASE + `feed.html?flash=${fCaixa.id}`); await p.waitForSelector(".story-cx .cx-ver", { timeout: 15000 }); await p.waitForTimeout(1500);
// "ver" abre a Atividade do flash na aba Respostas (cartões); tocar no cartão mostra "Pôr no flash".
await p.locator(".story-cx .cx-ver").click(); await p.waitForSelector(".vv-resp", { timeout: 10000 });
ok((await p.locator(".vv-resp").first().textContent()).includes("Pintura de fachada"), "autora vê a resposta da caixa no flash");
await p.locator(".vv-resp").first().click(); await p.waitForTimeout(200);
await p.locator(".vv-acao", { hasText: "Pôr no flash" }).first().click();
await p.waitForSelector(".flash-criar .flash-repost-selo", { timeout: 10000 }); await p.waitForSelector(".flash-fotobox .flash-foto", { timeout: 10000 }); await p.waitForTimeout(600);
ok((await p.locator(".flash-repost-selo").textContent()).includes("Resposta da caixa") && await p.locator(".story-visor").count() === 0, "'No flash' abre o criador com a pergunta e a resposta");
await p.screenshot({ path: "saida/dc-resposta-flash.png" });
await p.locator(".flash-publicar").tap(); await p.waitForTimeout(3500);
ok((await db.collection("stories").where("autorId", "==", U.ana).get()).size >= 2, "resposta publicada no flash");

// ---------- 7) respostas desligadas: a estrela fica sozinha ----------
const fSem = await db.collection("stories").add({ restrito: false, autorId: U.bruno, nome: "Bruno", tipo: "imagem", midia: PX, respostas: "ninguem", criadoEm: Timestamp.now() });
await db.doc(`relacoes/${U.ana}_${U.bruno}`).set({ tipo: "seguir", seguidorId: U.ana, alvoId: U.bruno, criadoEm: Timestamp.now() });
await p.goto(BASE + `feed.html?flash=${fSem.id}`); await p.waitForTimeout(4000);
ok(await p.locator(".story-so-estrela .story-estrela").count() === 1 && await p.locator(".story-responder:not([hidden])").count() === 0, "respostas desligadas: estrela sem o campo de responder");
await p.locator(".story-so-estrela .story-estrela").click(); await p.waitForTimeout(1500);
ok((await db.doc(`stories/${fSem.id}/reacoes/${U.ana}`).get()).data()?.curtiu === true, "estrela gravada");
await fSem.delete(); await fCaixa.delete();

ok(!erros.length, "sem erros na página: " + erros.join(" | ").slice(0, 300));
await db.doc("diario/dcBruno").delete(); await db.doc("diario/dcTexto").delete(); await flash.delete();
await browser.close();
process.exit(process.exitCode || 0);
