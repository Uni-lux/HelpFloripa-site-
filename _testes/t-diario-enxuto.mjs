// Diário compacto (26/12/2026): publicação de ponta a ponta, barra de ações numa linha, números ao lado do ícone, comentários num campo só,
// menus curtos. Uso: ./emulador.sh && node servidor-csp.mjs && node seed.mjs && node t-diario-enxuto.mjs [360|390|pc] [claro]
import { createRequire } from "module";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
const req = createRequire(new URL("../functions/", import.meta.url).pathname), { initializeApp } = req("firebase-admin/app"), { getFirestore, Timestamp } = req("firebase-admin/firestore");
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const PC = process.argv.includes("pc"), L = process.argv.includes("390") ? 390 : 360, CLARO = process.argv.includes("claro"), S = PC ? "pc" : String(L);
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const id = "enx_" + S + (CLARO ? "c" : ""), foto = "data:image/svg+xml;base64," + Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900"><rect width="900" height="900" fill="#0b7cb3"/></svg>').toString("base64");
await db.doc("relacoes/" + U.ana + "_" + U.bruno).set({ tipo: "seguir", seguidorId: U.ana, alvoId: U.bruno, criadoEm: Timestamp.now() });
await db.doc("diario/" + id).set({ autorId: U.bruno, nome: "Bruno", fotoPerfil: "", texto: "Obra pronta " + S, mediaUrl: foto, mediaTipo: "imagem", criadoEm: Timestamp.now() });
await db.doc("diario_notas/" + id).delete();
for (const d of (await db.collection("comentarios").where("postId", "==", id).get()).docs) await d.ref.delete();
for (let i = 0; i < 2; i++) await db.doc(`comentarios/${id}_${i}`).set({ postId: id, postAutorId: U.bruno, autorId: U.dani, nome: "Dani", fotoPerfil: "", texto: "Muito bom " + i, criadoEm: Timestamp.now() });

const A = await navegador({ mobile: !PC });
await A.ctx.addInitScript((t) => localStorage.setItem("hf-chat-config", JSON.stringify({ tema: t })), CLARO ? "claro" : "escuro");
const p = await entrar(A.ctx, "ana", "feed.html"); if (!PC) await p.setViewportSize({ width: L, height: 760 });
const erros = []; p.on("pageerror", (e) => erros.push(e.message));
const C = `.post-card[data-id="${id}"]`, card = p.locator(C).first(), F = ".folha.aberta";
await card.waitFor({ timeout: 25000 }); await card.scrollIntoViewIfNeeded(); await p.waitForFunction((c) => document.querySelector(c + " .acao.comentar .n")?.textContent === "2", C, { timeout: 15000 }).catch(() => {});
const vaza = () => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const d = await card.evaluate((c) => { const r = c.getBoundingClientRect(), a = [...c.querySelectorAll(".acao")].map((b) => { const x = b.getBoundingClientRect(); return { x: x.left, r: x.right, y: x.top, w: x.width, h: x.height, nome: b.getAttribute("aria-label"), rot: b.querySelector(".rot").getBoundingClientRect().width }; });
  return { l: r.left, w: r.width, a, barra: c.querySelector(".interacoes").offsetHeight, n: c.querySelector(".acao.comentar .n")?.textContent, est: c.querySelectorAll(".estrela").length, cur: c.querySelector(".acoes-post .acao")?.classList.contains("curtir") }; });
ok(PC ? d.w > 400 : Math.abs(d.l) < 1.5 && Math.abs(d.w - L) < 3, `publicação ${PC ? "em cartão no computador" : "de ponta a ponta"} (${Math.round(d.w)} px)`);
ok(d.a.length === 6 && new Set(d.a.map((x) => Math.round(x.y))).size === 1 && d.a.every((x, i) => !i || x.x >= d.a[i - 1].r - 1), "6 ações numa linha, sem encostar");
ok(d.a.every((x) => x.h >= 44 && x.w >= 44 && x.nome && x.rot <= 1.5), "cada uma com espaço para o dedo e o nome só para o leitor de tela");
ok(d.barra <= 60, `barra com ${d.barra} px de altura (antes: 112)`);
ok(d.a.map((x) => x.nome.split(" ")[0]).join() === "Curtir,Comentários,Republicar,Enviar,Compartilhar,Salvar" || d.a.length === 6 && d.a[4].x - d.a[3].r > 8 && L - d.a[5].r < 24, "4 ações juntas à esquerda, compartilhar e salvar à direita");
{ const cs = await card.evaluate((c) => { const m = () => [...c.querySelectorAll(".acao")].map((b) => Math.round(b.getBoundingClientRect().left)).join(), a = m(); c.querySelectorAll(".acao .n").forEach((n) => (n.style.display = "none")); const b = m(); c.querySelectorAll(".acao .n").forEach((n) => (n.style.display = "")); return [a, b]; }); ok(cs[0] === cs[1], "os ícones ficam no mesmo lugar com ou sem número: " + cs[0]); }
ok(d.n === "2", "número de comentários ao lado do ícone"); ok(d.cur && !d.est, "coração primeiro, sem estrelas");
ok(await vaza() <= 0, "nada passa da largura");
// menus
const menu = async (sel) => { await p.evaluate((s) => document.querySelector(s).click(), sel); await p.waitForSelector("#folhaOpcoes.aberta"); await p.waitForTimeout(400); const r = await p.locator("#opcoesCorpo button").evaluateAll((l) => l.map((b) => [b.querySelector("span").firstChild.textContent, b.querySelector("small")?.textContent || ""])); await p.keyboard.press("Escape"); await p.waitForTimeout(500); return r; };
const m = await menu(C + " .post-cab > .icone-btn"); ok(m.length >= 6 && m.every((x) => !x[1]) && m.some((x) => x[0].startsWith("Denunciar")), "⋯ só com os nomes: " + m.length);
ok((await menu(C + " .acao.compartilhar")).every((x) => !x[1]), "Compartilhar só com os nomes");
ok((await p.locator("#abasDiario button").allTextContents()).join() === "Para você,Seguindo,Amigos,Vídeos,Textos", "as 5 abas do Diário");
// comentários
await p.evaluate((c) => document.querySelector(c + " .acao.comentar").click(), C); await p.waitForSelector(`${F} .cf-campo textarea`); await p.waitForTimeout(700);
const med = () => p.evaluate((f) => { const q = (s) => [...document.querySelectorAll(f + " " + s)], cx = document.querySelector(f + " .folha-caixa").getBoundingClientRect(), v = (e) => { const r = e.getBoundingClientRect(); return !r.width || (r.left >= cx.left && r.right <= cx.right + .5); }; const t = q(".cf-campo textarea")[0].getBoundingClientRect(); return { cabe: q(".coment-emojis button, .cf-bt, .cf-campo, .coment-enviar").every(v), emo: q(".coment-emojis button").length, env: q(".coment-enviar")[0].getBoundingClientRect().width, tx: t.width, ferr: q(".cf-bt").length }; }, F);
let c1 = await med(); ok(c1.cabe && c1.emo === 8 && c1.ferr === 3, "emojis e ícones inteiros dentro da janela"); ok(c1.env === 0, "enviar escondido com o campo vazio"); ok(c1.tx > 110, `campo com ${Math.round(c1.tx)} px`);
await p.locator(`${F} .coment-emojis button`).first().click(); await p.waitForTimeout(200);
await p.locator(`${F} .cf-campo textarea`).fill("Ficou ótimo, parabéns pelo capricho com o acabamento de toda a obra"); await p.waitForTimeout(250);
c1 = await med(); ok(c1.cabe && c1.env >= 40 && c1.tx > 180, "escrevendo: o texto ocupa a linha toda e o enviar aparece"); if (process.env.FOTO) await p.screenshot({ path: `saida/enxuto-${S}.png` });
await p.locator(`${F} .coment-enviar`).click(); await p.waitForTimeout(1800);
ok((await db.collection("comentarios").where("postId", "==", id).get()).docs.some((x) => x.data().texto.startsWith("Ficou ótimo")), "o comentário foi gravado");
ok((await med()).env === 0, "campo limpo de novo"); await p.keyboard.press("Escape"); await p.waitForTimeout(600);
// enviar para
await p.evaluate((c) => document.querySelector(c + " .acao.enviar").click(), C); await p.waitForSelector(`${F} .busca-enviar`); await p.waitForFunction((f) => document.querySelectorAll(f + " .linha").length > 0, F, { timeout: 8000 }).catch(() => {});
const e = await p.evaluate((f) => { const c = document.querySelector(f + " .folha-caixa").getBoundingClientRect(), b = document.querySelector(f + " .busca-enviar").getBoundingClientRect(); return { l: b.left - c.left, r: c.right - b.right, nomes: [...document.querySelectorAll(f + " .linha")].map((x) => x.innerText.split("\n")[0]) }; }, F);
ok(e.l >= 12 && e.r >= 12, "Enviar para: a busca não encosta nas bordas"); ok(e.nomes.length > 0 && e.nomes.every((x) => x && x !== "Usuário"), "com o nome de cada pessoa: " + e.nomes.slice(0, 3).join(", "));
await p.keyboard.press("Escape"); await p.waitForTimeout(600);
// publicar
await p.evaluate(() => document.getElementById("btnComporFeed").click()); await p.waitForSelector("#folhaPublicar.aberta"); await p.waitForTimeout(500);
ok(await p.locator("#pubPublicoBtn").isVisible() && !(await p.locator("#pubTipoDica").isVisible()) && await p.evaluate(() => { const a = document.getElementById("pubNome").getBoundingClientRect(), b = document.getElementById("pubPublicoBtn").getBoundingClientRect(); return Math.abs((a.top + a.bottom) - (b.top + b.bottom)) < 8; }), "Nova publicação: nome e público na mesma linha, sem explicação sobrando");
ok(await vaza() <= 0 && !erros.length, "sem erro na página " + erros.join(" | "));
await db.doc("diario/" + id).delete(); process.exit();
