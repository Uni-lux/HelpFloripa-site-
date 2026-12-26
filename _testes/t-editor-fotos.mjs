// Editor de fotos (editor-imagem.js) e publicação com até 20 fotos (26/12/2026).
// Uso: STORAGE=1 node t-editor-fotos.mjs [editor | muitas]   (as duas partes podem rodar juntas; precisa de regras novas no emulador)
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
import fs from "fs"; import { execSync } from "child_process";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
import { initializeApp } from "firebase-admin/app"; import { getFirestore } from "firebase-admin/firestore";
initializeApp({ projectId: "demo-hf" }); const db = getFirestore(), parte = process.argv[2] || "editor";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const w = (ms) => new Promise((r) => setTimeout(r, ms));
const esperar = async (fn, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await Promise.resolve().then(fn).catch(() => false)) return true; await w(100); } return false; };
// Fotos de verdade: metade de cima azul e de baixo laranja, com o número; a 1ª é bem alta (print do dono), a 2ª deitada.
fs.mkdirSync("saida/editor", { recursive: true });
execSync(`python3 - <<'P'
from PIL import Image, ImageDraw
for i in range(22):
    w,h=[(900,2000),(2000,1200),(1200,1500),(3000,4000)][i%4] if i<4 else (900,1100)
    im=Image.new('RGB',(w,h),(40+i*8,90,200)); d=ImageDraw.Draw(im); d.rectangle([0,h//2,w,h],fill=(225,130,40)); d.ellipse([w*.3,h*.3,w*.7,h*.3+w*.4],fill=(230,190,165)); d.rectangle([0,0,w//8,h//10],fill=(255,255,255)); im.save(f'saida/editor/{i}.jpg',quality=88)
P`);
if (parte === "muitas") { const RG = "saida/regras-storage-teste.rules"; fs.writeFileSync(RG, fs.readFileSync("../firestore.rules", "utf8").replaceAll("https://firebasestorage[.]googleapis[.]com/", "(https://firebasestorage[.]googleapis[.]com|http://127[.]0[.]0[.]1:9199)/")); execSync("node trocar-regras.mjs " + RG); }
const F = (i) => `saida/editor/${i}.jpg`, erros = [];
const A = await navegador({ mobile: true }), quem = parte === "editor" ? "ana" : "bruno", p = await entrar(A.ctx, quem, "feed.html"); p.on("pageerror", (e) => erros.push(e.message));
await db.doc("ritmo/" + U[quem]).delete(); await p.waitForSelector("#btnComporFeed", { timeout: 20000 });  await p.waitForFunction(() => !!window.__hfAbrirFlash, null, { timeout: 20000 });
const abrir = async () => { await p.evaluate(() => document.querySelector("#btnComporFeed").click()); await p.waitForSelector("#folhaPublicar.aberta"); await p.locator('.pub-tipo[data-tipo="foto"]').click(); };
const ed = p.locator(".hfe-fundo"), px = (x, y) => p.evaluate(([x, y]) => { const c = document.querySelector(".hfe-palco canvas"), m = document.querySelector(".hfe-moldura"), k = c.width / c.clientWidth; return [...c.getContext("2d").getImageData((m.offsetLeft + m.offsetWidth * x) * k, (m.offsetTop + m.offsetHeight * y) * k, 1, 1).data].slice(0, 3); }, [x, y]);
const razao = () => p.evaluate(() => { const m = document.querySelector(".hfe-moldura"); return m.offsetWidth / m.offsetHeight; });
const perto = (a, b, t = 12) => a.every((v, i) => Math.abs(v - b[i]) <= t), regua = (nome, v) => p.evaluate(([nome, v]) => { const i = document.querySelector(`.hfe-regua input[aria-label="${nome}"]`); i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); }, [nome, v]);
/** A foto pronta do formulário: [largura, altura, cor em (x, y)]. */
const pronta = (i, x = .5, y = .9) => p.evaluate(async ([i, x, y]) => { const im = new Image(); im.src = document.querySelectorAll("#pubPrevia .pub-foto img")[i].src; await im.decode(); const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext("2d"); g.drawImage(im, 0, 0); return [c.width, c.height, [...g.getImageData(Math.floor(c.width * x), Math.floor(c.height * y), 1, 1).data].slice(0, 3)]; }, [i, x, y]);
const estourou = () => p.evaluate(() => { const c = document.querySelector(".hfe-caixa"); return [...c.querySelectorAll(".hfe-topo, .hfe-abas, .hfe-painel, .hfe-tira, .hfe-regua")].some((e) => e.getBoundingClientRect().right > innerWidth + 1 || e.getBoundingClientRect().bottom > innerHeight + 1); });

if (parte === "editor") {
  await abrir(); await p.setInputFiles("#pubArquivoFoto", [F(0), F(1), F(2)]);
  ok(await ed.waitFor({ timeout: 15000 }).then(() => true), "3 fotos abrem num editor só"); await w(1200);
  ok(await p.locator(".hfe-topo h2").textContent() === "1 de 3" && await p.locator(".hfe-item").count() === 3, "1 de 3, com a fila das fotos"); ok(Math.abs(await razao() - .8) < .02, "começa em 4:5"); ok(!(await estourou()), "nada passa da tela"); await p.screenshot({ path: "saida/editor/t-cortar.png" });
  // Cortar
  await p.locator(".hfe-op", { hasText: "Inteira" }).click(); await w(300); await p.screenshot({ path: "saida/editor/t-inteira.png" }); const borda = await px(.03, .8); ok(!perto(borda, [225, 130, 40], 30) && perto(await px(.5, .8), [225, 130, 40], 14), "Inteira: a foto alta cabe toda, com o fundo desfocado em volta"); await p.locator(".hfe-op", { hasText: "Inteira" }).click();
  await p.locator(".hfe-op", { hasText: "1:1" }).click(); await w(300); ok(Math.abs(await razao() - 1) < .02, "1:1"); await p.locator(".hfe-op", { hasText: "4:5" }).click(); await w(200);
  await p.locator(".hfe-op", { hasText: "Girar" }).click(); await w(300); ok(perto(await px(.95, .5), [225, 130, 40], 14) !== perto(await px(.05, .5), [225, 130, 40], 14), "Girar: o de baixo foi para o lado"); for (let i = 0; i < 3; i++) await p.locator(".hfe-op", { hasText: "Girar" }).click();
  await regua("Endireitar", 20); await w(300); const cantos = await Promise.all([[.01, .01], [.99, .01], [.01, .99], [.99, .99]].map(([x, y]) => px(x, y))); ok(cantos.every((c) => c[0] + c[1] + c[2] > 120), "Endireitar 20°: sem canto vazio"); await p.locator('[data-acao="limpar"]').click(); await w(300);
  const cx = await p.locator(".hfe-palco").boundingBox(), meio = [cx.x + cx.width / 2, cx.y + cx.height / 2], topo = await px(.5, .3); await p.mouse.move(...meio); await p.mouse.down(); await p.mouse.move(meio[0], meio[1] - 260, { steps: 6 }); await w(100); await p.mouse.up(); await w(200); ok(!perto(topo, await px(.5, .3), 14), "arrastar mexe a foto"); await p.locator('[data-acao="limpar"]').click();
  // Filtros
  await p.locator('.hfe-abas [data-aba="filtros"]').click(); await w(700); ok(await p.locator(".hfe-op.fi").count() === 10, "10 filtros com amostra"); await p.locator(".hfe-op.fi", { hasText: "P&B" }).click(); await w(400); const pb = await px(.5, .9); ok(Math.max(...pb) - Math.min(...pb) < 6, "P&B na foto"); await p.screenshot({ path: "saida/editor/t-filtros.png" });
  await regua("Força do filtro", 50); await w(300); const meia = await px(.5, .9); ok(Math.max(...meia) - Math.min(...meia) > 30 && Math.max(...meia) - Math.min(...meia) < 150, "força 50%: no meio do caminho");
  await p.mouse.move(...meio); await p.mouse.down(); await w(400); ok(perto(await px(.5, .9), [225, 130, 40], 10) && await p.locator(".hfe-original").isVisible(), "segurar mostra a original"); await p.mouse.up(); await w(200); ok(!perto(await px(.5, .9), [225, 130, 40], 10), "soltar volta");
  await regua("Força do filtro", 100); await p.locator(".hfe-todas").click();
  // Ajustar, na 2ª
  await p.locator(".hfe-item > button:first-child").nth(1).click(); await w(700); ok(await p.locator(".hfe-topo h2").textContent() === "2 de 3" && Math.max(...await px(.5, .9)) - Math.min(...await px(.5, .9)) < 6, "“Em todas”: a 2ª também ficou P&B");
  await p.locator(".hfe-op.fi", { hasText: "Original" }).click(); await p.locator('.hfe-abas [data-aba="ajustar"]').click(); await w(300); ok(await p.locator(".hfe-op.aj").count() === 10, "Auto e 9 ajustes"); const antes = await px(.5, .9); await regua("Brilho", -60); await w(300); const esc = await px(.5, .9); ok(esc[0] < antes[0] - 30, "Brilho escurece"); await p.screenshot({ path: "saida/editor/t-ajustar.png" });
  await p.locator('[data-aj="vinheta"]').click(); await regua("Vinheta", 100); await w(300); const c2 = await px(.98, .98); ok(c2[0] < esc[0] - 40, "Vinheta escurece os cantos"); await p.locator(".hfe-op.aj", { hasText: "Auto" }).click(); await w(300); ok(await p.locator(".hfe-op.aj.mexeu").count() > 2, "Auto preenche os ajustes"); await p.locator(".hfe-op.aj", { hasText: "Auto" }).click(); await w(200); await regua("Vinheta", 0);
  // Ordem: a 1ª vai para o fim.
  const a = await p.locator(".hfe-item").nth(0).boundingBox(), b = await p.locator(".hfe-item").nth(2).boundingBox(); await p.mouse.move(a.x + 20, a.y + 25); await p.mouse.down(); await w(320); await p.mouse.move(b.x + 25, b.y + 25, { steps: 8 }); await w(100); await p.mouse.up(); await w(500);
  ok(await p.locator(".hfe-topo h2").textContent() === "1 de 3", "segurar e arrastar muda a ordem (a que estava aberta agora é a 1ª)");
  // Sair com edição pergunta
  await p.locator('[data-acao="cancelar"]').click(); await w(500); ok(await p.locator(".hf-confirma-fundo").count() === 1, "X com edição pergunta"); await p.locator(".hf-confirma-fundo button", { hasText: "Continuar" }).click(); await w(400); ok(await ed.count() === 1, "e continua editando");
  await p.locator('[data-acao="ok"]').click(); ok(await esperar(async () => await p.locator("#pubPrevia .pub-foto").count() === 3), "as 3 vão para o formulário"); await w(400);
  const f3 = await pronta(2), f1 = await pronta(0, .03); ok(f3[0] === 1080 && f3[1] === 1350, "1080 × 1350"); ok(Math.max(...f3[2]) - Math.min(...f3[2]) < 8, "a foto final sai com o filtro (P&B na que foi para o fim)"); ok(perto(f1[2], [225, 130, 40], 14), "e a sem filtro sai igual à original");
  // Tocar na miniatura: continua de onde parou.
  await p.locator(".pub-foto-abrir").nth(2).click(); await ed.waitFor({ timeout: 10000 }); await w(1200); ok(await p.locator(".hfe-topo h2").textContent() === "3 de 3", "tocar na miniatura abre nela"); await p.locator('.hfe-abas [data-aba="filtros"]').click(); await w(500); ok((await p.locator(".hfe-op.fi.on").textContent()) === "P&B", "com o filtro que estava"); await p.locator(".hfe-op.fi", { hasText: "Original" }).click(); await p.locator('[data-acao="ok"]').click(); await ed.waitFor({ state: "detached" }); await w(400); ok(perto((await pronta(2))[2], [225, 130, 40], 14), "tirar o filtro depois: a cor original volta, sem perda");
  // Arrastar no formulário
  const m0 = await p.locator(".pub-foto").nth(0).boundingBox(), m1 = await p.locator(".pub-foto").nth(1).boundingBox(), s1 = await p.locator(".pub-foto img").nth(1).getAttribute("src"); await p.mouse.move(m1.x + 40, m1.y + 60); await p.mouse.down(); await w(320); await p.mouse.move(m0.x + 30, m0.y + 60, { steps: 8 }); await w(100); await p.mouse.up(); await w(400); ok(await p.locator(".pub-foto img").nth(0).getAttribute("src") === s1 && await ed.count() === 0, "no formulário também dá para mudar a ordem");
  // Rascunho automático com fotos: fechar a página no meio
  await p.locator("#pubTexto").fill("Com três fotos"); await w(1200); await p.reload(); await p.waitForSelector("#btnComporFeed", { timeout: 20000 }); await w(1500); await p.evaluate(() => document.querySelector("#btnComporFeed").click()); ok(await esperar(async () => await p.locator("#pubPrevia .pub-foto").count() === 3), "saiu no meio: as 3 fotos voltam");
} else {
  await abrir(); await p.setInputFiles("#pubArquivoFoto", Array.from({ length: 22 }, (_, i) => F(i))); await ed.waitFor({ timeout: 20000 }); ok(await p.locator(".hfe-item").count() === 20, "escolheu 22: entram 20"); await w(1500); await p.screenshot({ path: "saida/editor/t-20.png" });
  const t0 = Date.now(); await p.locator('[data-acao="ok"]').click(); ok(await esperar(async () => await p.locator("#pubPrevia .pub-foto").count() === 20, 60000), `20 fotos prontas em ${((Date.now() - t0) / 1000).toFixed(1)} s`); ok(await p.locator(".pub-foto-mais").count() === 0, "cheio: sem o “+”"); await p.screenshot({ path: "saida/editor/t-form20.png" });
  ok(await p.locator('.pub-modelo[data-modelo="pizza"]').count() === 0 && await p.locator('.pub-modelo[data-modelo="grade"]').count() === 1, "com 20, os modelos sem a Pizza"); await p.locator("#pubTexto").fill("Vinte fotos de teste"); await p.locator("#pubEnviar").click();
  let d = null; ok(await esperar(async () => { const s = await db.collection("diario").where("texto", "==", "Vinte fotos de teste").get(); d = s.docs[0]?.data(); return !!d; }, 45000), "publicou"); ok(d?.midias?.length === 20 && new Set(d.midias).size === 20 && d.midias.every((u) => /^https?:/.test(u)), "20 links do Storage na publicação");
  const c = p.locator(".post-card", { hasText: "Vinte fotos de teste" }).first(); ok(await c.waitFor({ timeout: 15000 }).then(() => true, () => false), "aparece no Diário"); await c.scrollIntoViewIfNeeded(); await w(800);
  ok(await c.locator(".car-pontos i:not([hidden])").count() === 7 && await c.locator(".car-cont").textContent() === "1/20", "7 pontinhos e 1/20"); await c.locator(".car-trilho").evaluate((t) => { t.scrollLeft = t.clientWidth * 11; }); await w(500); ok(await c.locator(".car-cont").textContent() === "12/20" && await c.locator(".car-pontos i:not([hidden])").count() === 7, "deslizou: 12/20"); await c.screenshot({ path: "saida/editor/t-card20.png" });
  const id = (await db.collection("diario").where("texto", "==", "Vinte fotos de teste").get()).docs[0].id;
  for (const l of ["grade", "mosaico", "baralho"]) { await db.doc("diario/" + id).update({ layout: l }); await p.goto(new URL("feed.html?post=" + id, p.url()).href); const q = p.locator(l === "baralho" ? ".md-baralho" : ".md-" + l).first(); await q.waitFor({ timeout: 20000 }); await w(700); const n = await q.locator(l === "baralho" ? ".md-carta:not([hidden])" : ".md-cel").count(); ok(n === { grade: 9, mosaico: 5, baralho: 5 }[l] && (l === "baralho" || await q.locator(".md-mais").textContent() === `+${20 - n}`), `${l}: ${n} à vista`); await q.screenshot({ path: `saida/editor/t-${l}.png` }); }
}
ok(!erros.length, "sem erro na página " + erros.join(" | ")); await A.browser.close(); process.exit();
