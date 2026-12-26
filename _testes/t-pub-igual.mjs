// A publicação com um desenho só (corpo-post.js, 26/12/2026) e os números chegando juntos: o que aparece no Diário aparece igual na lista do perfil e na
// prévia; a foto do texto com imagem não é cortada; as curtidas já estão prontas quando a pessoa rola.
// Uso: ./emulador.sh && node servidor-csp.mjs && node seed.mjs && node dados-perfil.mjs && node t-pub-igual.mjs [claro]
import { createRequire } from "module"; import { execFileSync } from "child_process";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
const req = createRequire(new URL("../functions/", import.meta.url).pathname), { initializeApp } = req("firebase-admin/app"), { getFirestore, Timestamp } = req("firebase-admin/firestore");
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const CLARO = process.argv.includes("claro"), ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const foto = (w, h, cor) => "data:image/jpeg;base64," + execFileSync("python3", ["-c", `
import sys,io,base64
from PIL import Image,ImageDraw
im=Image.new("RGB",(${w},${h}),"${cor}");d=ImageDraw.Draw(im)
d.ellipse((${w / 2 - 90},40,${w / 2 + 90},260),fill="#ffd9b8");d.rectangle((8,8,${w - 8},${h - 8}),outline="white",width=8)
b=io.BytesIO();im.save(b,"JPEG");print(base64.b64encode(b.getvalue()).decode())`]).toString().trim();
const T = (min) => Timestamp.fromMillis(Date.now() - min * 60000), n0 = Date.now();
const base = { autorId: U.bruno, nome: "Bruno", fotoPerfil: "" };
const P = {
  casada: { texto: "Mais um dia de trabalho na Beira-Mar. Obra entregue no prazo e cliente feliz! #obra #floripa", mediaUrl: foto(720, 900, "#0b7cb3"), mediaTipo: "imagem", estilo: "casada", tipo: "texto" },
  foto: { titulo: "Pôr do sol", texto: "Vista de hoje", mediaUrl: foto(900, 700, "#a34"), mediaTipo: "imagem", tipo: "foto" },
  duas: { texto: "Antes e depois", mediaUrl: foto(720, 900, "#393"), midias: null, mediaTipo: "imagem", tipo: "foto", layout: "grade" },
  texto: { texto: "Só um texto para dizer bom dia." },
  enq: { texto: "", enquete: { pergunta: "Qual cor fica melhor?", opcoes: ["Azul", "Branco"], fimEm: Timestamp.fromMillis(Date.now() + 86400000) } }
};
P.duas.midias = [P.duas.mediaUrl, foto(720, 900, "#663399")];
for (const d of (await db.collection("diario").where("autorId", "==", U.bruno).get()).docs) if (d.id.startsWith("ig")) await d.ref.delete(); // só os deste teste
let k = 0; const ids = [];
for (const [nome, d] of Object.entries(P)) { const id = `ig${n0}_${nome}`; ids.push(id); await db.doc("diario/" + id).set({ ...base, ...d, criadoEm: T(.05 * k++) }); await db.doc("diario_notas/" + id).set({ total: 3 + k, soma: 5 * (3 + k), n1: 0, n2: 0, n3: 0, n4: 0, n5: 3 + k }); }
for (let i = 0; i < 8; i++) { const id = `ig${n0}_m${i}`; ids.push(id); await db.doc("diario/" + id).set({ ...base, texto: "Mais uma " + i, mediaUrl: foto(700, 700, "#246"), mediaTipo: "imagem", criadoEm: T(.5 + i * .05) }); await db.doc("diario_notas/" + id).set({ total: 7, soma: 35, n1: 0, n2: 0, n3: 0, n4: 0, n5: 7 }); }
await db.doc("relacoes/" + U.ana + "_" + U.bruno).set({ tipo: "seguir", seguidorId: U.ana, alvoId: U.bruno, criadoEm: T(1) });
const A = await navegador({ mobile: true });
await A.ctx.addInitScript((t) => { localStorage.setItem("hf-chat-config", JSON.stringify({ tema: t })); }, CLARO ? "claro" : "escuro");
const erros = [];
const p = await entrar(A.ctx, "ana", "feed.html"); p.on("pageerror", (e) => erros.push(e.message)); await p.setViewportSize({ width: 390, height: 844 });
const forma = (raiz) => p.evaluate(([r, ids]) => Object.fromEntries(ids.map((id) => {
  const c = document.querySelector(r.replace("ID", id)); if (!c) return [id, null];
  const m = c.querySelector(".post-midia-f, .casada-foto"), im = m?.querySelector("img"), b = im?.getBoundingClientRect();
  return [id.split("_")[1], { pecas: [...c.querySelectorAll(".post-titulo, .post-midia-f, .casada-foto, .casada-texto, .post-texto, .enquete, .hf-tags")].map((x) => x.classList[0]).join(), w: b && Math.round(b.width), h: b && Math.round(b.height), prop: im && b.width / b.height, real: im && im.naturalWidth / im.naturalHeight, tx: c.querySelector(".casada-texto, .post-texto")?.textContent }];
})), [raiz, ids.slice(0, 5)]);
await p.locator("#listaFeed .post-card").first().waitFor({ timeout: 25000 }); await p.locator('#abasDiario [data-dia="seguindo"]').click();
await p.locator(`.post-card[data-id="${ids[0]}"]`).waitFor({ timeout: 25000 }); await p.waitForTimeout(3500);
const num = await p.evaluate(() => [...document.querySelectorAll("#listaFeed > .post-card[data-id^=ig]")].map((c) => c.querySelector(".acao.curtir .n")?.textContent || ""));
ok(num.length >= 8 && num.every(Boolean), "números: todos já estão nas publicações de baixo, sem rolar (" + num.join(" ") + ")");
const feed = await forma('#listaFeed .post-card[data-id="ID"]');
ok(Math.abs(feed.casada.prop - feed.casada.real) < .03 && feed.casada.w >= 385, `texto com imagem: foto inteira, de ponta a ponta (${feed.casada.w}×${feed.casada.h})`);
await p.locator(`.post-card[data-id="${ids[0]}"]`).screenshot({ path: `saida/ig-diario${CLARO ? "-claro" : ""}.png` });
// recarregou: os números aparecem junto com a publicação
await p.reload(); await p.locator('#listaFeed .post-card').first().waitFor({ timeout: 25000 });
await p.locator('#abasDiario [data-dia="seguindo"]').click(); 
const t0 = await p.evaluate((id) => new Promise((ok) => { const v = setInterval(() => { const c = document.querySelector(`#listaFeed .post-card[data-id="${id}"]`); if (c) { clearInterval(v); ok(c.querySelector(".acao.curtir .n")?.textContent || ""); } }, 5); setTimeout(() => ok("demorou"), 20000); }), ids[4]);
ok(t0 === "8", "voltando ao Diário: a curtida já vem no primeiro desenho (" + t0 + ")");
// perfil
await p.goto(`http://127.0.0.1:5057/usuarios.html?perfil=${U.bruno}`); await p.locator("#ppPosts .tile, .folha.aberta .tile").first().waitFor({ timeout: 25000 }); await p.waitForTimeout(1200);
const tile = p.locator(".folha.aberta .tile").first();
await tile.scrollIntoViewIfNeeded(); const b = await tile.boundingBox();
await p.mouse.move(b.x + 40, b.y + 40); await p.mouse.down(); await p.waitForTimeout(650); await p.mouse.up(); await p.waitForTimeout(700);
await p.screenshot({ path: `saida/ig-previa${CLARO ? "-claro" : ""}.png` });
const pv = await p.evaluate(() => { const c = document.querySelector(".ppv-corpo"), im = c?.querySelector("img"), r = im?.getBoundingClientRect(); return c && { pecas: [...c.querySelectorAll(".casada-foto, .casada-texto, .hf-tags")].map((x) => x.classList[0]).join(), h: r?.height, prop: r && r.width / r.height, real: im && im.naturalWidth / im.naturalHeight, fim: document.querySelector(".ppv-acoes").getBoundingClientRect().bottom }; });
ok(pv?.pecas === "casada-foto,casada-texto,post-tags" && pv.h > 200 && pv.fim <= 844, "prévia: as mesmas peças, cabendo na tela " + JSON.stringify(pv));
await p.keyboard.press("Escape"); await p.waitForTimeout(400);
await tile.click(); await p.locator("#folhaFeed.aberta .pfd-item").first().waitFor(); await p.waitForTimeout(1800);
await p.evaluate(() => document.querySelectorAll("#feedLista .pfd-item").forEach((x, i) => { x.dataset.t = i; }));
const lista = await p.evaluate((n) => [...document.querySelectorAll("#feedLista .pfd-item")].slice(0, n).map((c) => { const im = c.querySelector(".post-midia-f img, .casada-foto img"), b = im?.getBoundingClientRect(); return { pecas: [...c.querySelectorAll(".post-titulo, .post-midia-f, .casada-foto, .casada-texto, .post-texto, .enquete, .hf-tags")].map((x) => x.classList[0]).join(), w: b && Math.round(b.width), h: b && Math.round(b.height), tx: c.querySelector(".casada-texto, .post-texto")?.textContent, n: c.querySelector(".acao.curtir .n")?.textContent }; }), 5);
Object.keys(P).forEach((nome, i) => { const a = feed[nome], l = lista[i]; ok(a && l && a.pecas === l.pecas && Math.abs((a.h || 0) - (l.h || 0)) <= 3 && a.tx === l.tx, `lista do perfil igual ao Diário: ${nome} (${a?.w}×${a?.h} / ${l?.w}×${l?.h}) ${a?.pecas === l?.pecas ? "" : a?.pecas + " ≠ " + l?.pecas}`); });
ok(lista[0].n && lista[1].n, "lista do perfil: curtidas presentes");
await p.screenshot({ path: `saida/ig-lista${CLARO ? "-claro" : ""}.png` });
await p.locator("#feedLista .pfd-item .acao.comentar").first().click(); await p.waitForTimeout(900);
ok(await p.locator(".folha.aberta .coment-campo, .folha.aberta textarea").count() > 0, "comentar abre os comentários por cima da lista");
ok(!erros.length, "sem erros na página " + erros.join(" | "));
process.exit();
