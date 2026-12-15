// Vídeo longo em partes de 1 minuto (Flash), Diário até 5 minutos e proteção anti-trava (15/12/2026).
// - Flash: vídeo de 2:10 → 3 flashes (#t=0,60 · #t=60,120 · #t=120,130), na ordem, com "parte N de 3" no visor;
//   no fim da parte 1 passa sozinho para a parte 2, que começa no minuto 1.
// - Diário: vídeo de 2:10 entra; de 6 min oferece o Flash em partes e abre o criador com ele.
// - Anti-trava: mensagem "zalgo" não sai; a que chega (app modificado) aparece limpa e o servidor limpa o texto;
//   imagem com 30000 × 30000 pixels é recusada no chat e apagada pelo servidor; limite de arquivos do dia.
// Uso: FUNCOES=1 ./emulador.sh (com o Storage) e node t-video-partes.mjs
process.env.STORAGE = "1";
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
process.env.FIREBASE_STORAGE_EMULATOR_HOST = "127.0.0.1:9199";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { execSync } from "node:child_process";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const app = initializeApp({ projectId: "demo-hf", storageBucket: "helpfloripa-61e0d.firebasestorage.app" });
const db = getFirestore(app);
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const gerar = (arq, seg) => { if (!existsSync(arq)) execSync(`ffmpeg -y -loglevel error -f lavfi -i "testsrc=size=160x284:rate=5" -f lavfi -i "sine=frequency=440" -t ${seg} -c:v libvpx -b:v 60k -c:a libvorbis ${arq}`); return new URL(arq, import.meta.url).pathname; };
const V130 = gerar("saida/video-130s.webm", 130), V360 = gerar("saida/video-360s.webm", 360);
const RG = new URL("saida/regras-storage-teste.rules", import.meta.url).pathname;
writeFileSync(RG, readFileSync(new URL("../firestore.rules", import.meta.url), "utf8").replaceAll("https://firebasestorage[.]googleapis[.]com/", "(https://firebasestorage[.]googleapis[.]com|http://127[.]0[.]0[.]1:9199)/"));
execSync(`node trocar-regras.mjs ${RG}`);
for (const s of (await db.collection("stories").where("autorId", "==", U.ana).get()).docs) await s.ref.delete();
await db.doc(`servidor_arquivos/${U.ana}`).delete().catch(() => {});
await db.doc(`servidor_arquivos/${U.bruno}`).delete().catch(() => {});

try {
  const A = await navegador({ mobile: true });
  const p = await entrar(A.ctx, "ana", "feed.html");
  const erros = []; p.on("pageerror", (e) => erros.push(e.message));
  await p.waitForSelector("#btnComporFeed", { timeout: 30000 }); await p.waitForTimeout(1500);

  // ---------- 1) Flash em partes ----------
  await p.evaluate(async () => { const u = performance.getEntriesByType("resource").map((e) => e.name).find((n) => /stories\.js\?v=/.test(n)); (await import(u)).novoFlash(); });
  await p.waitForSelector(".flash-criar", { timeout: 10000 }); await p.waitForTimeout(500);
  const [fc] = await Promise.all([p.waitForEvent("filechooser"), p.locator(".flash-esc-btn", { hasText: "Galeria" }).click()]);
  await fc.setFiles(V130);
  await p.waitForSelector(".flash-lote:not([hidden]) .fl-mini", { timeout: 10000 });
  ok(await p.locator(".flash-lote .fl-mini").count() === 3, "criador: fileira com os 3 flashes");
  await p.locator(".flash-publicar").click();
  await p.waitForFunction(() => !document.querySelector(".flash-criar"), null, { timeout: 60000 }).catch(() => {});
  ok(await p.locator(".hf-envio").count() > 0, "fecha na hora e mostra a barrinha do envio");
  await p.waitForSelector(".hf-envio.ok", { timeout: 90000 }).catch(() => {});
  await p.waitForTimeout(1500);
  const fls = (await db.collection("stories").where("autorId", "==", U.ana).get()).docs.map((d) => ({ id: d.id, ...d.data() }))
    .filter((x) => x.tipo === "video").sort((a, b) => a.criadoEm.toMillis() - b.criadoEm.toMillis());
  ok(fls.length === 3, `3 flashes gravados (${fls.length})`);
  const base = (fls[0]?.midia || "").split("#")[0];
  ok(fls.every((f) => f.midia.split("#")[0] === base), "o vídeo subiu uma vez só (mesmo arquivo nas 3 partes)");
  ok(/#t=0,60&parte=1-3&capa=/.test(fls[0]?.midia) && /#t=60,120&parte=2-3&capa=/.test(fls[1]?.midia) && /#t=120,130&parte=3-3&capa=/.test(fls[2]?.midia), "trechos certos, na ordem e com a capa de cada parte");
  ok(fls.map((f) => f.duracao).join(",") === "60,60,10", "duração de cada parte: " + fls.map((f) => f.duracao).join(","));
  await A.browser.close();

  const B = await navegador({ mobile: true });
  const pb = await entrar(B.ctx, "bruno", `feed.html?flash=${fls[0].id}`);
  await pb.waitForSelector(".story-visor video", { timeout: 20000 }); await pb.waitForTimeout(1500);
  const q = await pb.locator(".story-nome small").first().textContent();
  ok(/1\/3/.test(q), "visor: \"1/3\" (" + q + ")");
  // pula para o fim da parte 1: tem que passar sozinho para a parte 2, que começa no minuto 1
  await pb.evaluate(() => { const v = document.querySelector(".story-visor video"); v.muted = true; v.currentTime = 58.5; v.play(); });
  await pb.waitForFunction(() => /2\/3/.test(document.querySelector(".story-nome small")?.textContent || ""), null, { timeout: 15000 }).catch(() => {});
  ok(/2\/3/.test(await pb.locator(".story-nome small").first().textContent()), "no fim da parte 1 passa sozinho para a parte 2");
  await pb.waitForTimeout(1500);
  const t2 = await pb.evaluate(() => document.querySelector(".story-visor video")?.currentTime || 0);
  ok(t2 >= 59.5 && t2 < 75, "a parte 2 começa no minuto 1 (" + t2.toFixed(1) + " s)");
  await pb.screenshot({ path: "saida/video-partes.png" });
  await B.browser.close();

  // ---------- 2) Diário: até 5 min; mais que isso vai para o Flash ----------
  const C = await navegador({ mobile: true });
  const pc = await entrar(C.ctx, "ana", "feed.html");
  await pc.waitForSelector("#btnComporFeed", { timeout: 30000 }); await pc.waitForTimeout(1500);
  await pc.locator("#btnComporFeed").click(); await pc.waitForTimeout(400);
  await pc.locator("#pubTipoVideo").click();
  let [f2] = await Promise.all([pc.waitForEvent("filechooser"), pc.locator("#pubEscolher").click()]);
  await f2.setFiles(V130);
  ok(await pc.waitForSelector("#pubPrevia video", { timeout: 10000 }).then(() => true).catch(() => false), "Diário: vídeo de 2:10 entra (limite de 5 minutos)");
  await pc.locator("#pubPrevia button, #pubPrevia .x").first().click().catch(() => {});
  await pc.evaluate(() => { const i = document.getElementById("pubArquivoVideo"); i.value = ""; });
  await pc.setInputFiles("#pubArquivoVideo", V360);
  await pc.waitForSelector(".hf-confirma-fundo", { timeout: 10000 });
  ok(/6 partes/.test(await pc.locator(".hf-confirma-fundo").textContent()), "Diário: vídeo de 6 min oferece o Flash em 6 partes");
  await pc.locator(".hf-confirma-fundo button", { hasText: "Publicar no Flash" }).click();
  await pc.waitForSelector(".flash-lote:not([hidden]) .fl-mini", { timeout: 15000 }).catch(() => {});
  ok(await pc.locator(".flash-lote .fl-mini").count() === 6, "abre o criador do Flash com o vídeo em 6 partes");
  await C.browser.close();

  // ---------- 3) Anti-trava no chat ----------
  const conv = [U.ana, U.bruno].sort().join("_");
  const zalgo = "oi" + "́̂̃̄̅".repeat(300) + "‮".repeat(20);
  const M = await navegador({ mobile: true });
  const pm = await entrar(M.ctx, "bruno", `mensagens.html?conversa=${conv}`);
  await pm.waitForSelector("#texto", { timeout: 20000 }); await pm.waitForTimeout(2500);
  const antes = (await db.collection(`conversas/${conv}/mensagens`).count().get()).data().count;
  await pm.locator("#texto").fill(zalgo); await pm.locator("#btnEnviar").click(); await pm.waitForTimeout(1500);
  ok((await db.collection(`conversas/${conv}/mensagens`).count().get()).data().count === antes, "mensagem feita para travar não sai");
  ok(/travar/.test(await pm.locator(".toast").last().textContent().catch(() => "")), "avisa quem tentou enviar");
  // chegou por um app modificado (gravado direto): aparece limpa e o servidor limpa o texto
  const ref = await db.collection(`conversas/${conv}/mensagens`).add({ remetenteId: U.ana, texto: zalgo, criadoEm: FieldValue.serverTimestamp() });
  await pm.waitForTimeout(3500);
  const mostrado = await pm.locator(".bolha .texto").last().textContent();
  ok(mostrado.length < 40 && mostrado.startsWith("oi"), "quem recebe vê o texto limpo (" + mostrado.length + " letras)");
  let limpo = null; for (let i = 0; i < 20 && !limpo; i++) { await espera(500); const d = (await ref.get()).data(); if (d.limpaServ) limpo = d; }
  ok(limpo && limpo.texto.length < 30, "o servidor limpou o texto da mensagem");
  // imagem "bomba" (30000 × 30000): recusada no chat
  const png = Buffer.alloc(64); Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]).copy(png); png.writeUInt32BE(30000, 16); png.writeUInt32BE(30000, 20);
  writeFileSync("saida/bomba.png", png);
  await pm.setInputFiles("#inputArquivo", new URL("saida/bomba.png", import.meta.url).pathname); await pm.waitForTimeout(800);
  ok(/tamanho de imagem fora do normal/.test(await pm.locator(".toast").last().textContent().catch(() => "")) && !(await pm.locator("#anexoTipo:visible").count()), "imagem de 30000 × 30000 é recusada no chat");
  await M.browser.close();

  // servidor: a mesma imagem enviada direto ao Storage é apagada
  const bucket = getStorage(app).bucket();
  const caminho = `mensagens/${conv}/${U.bruno}/bomba_${Date.now()}.png`;
  await bucket.file(caminho).save(png, { contentType: "image/png" });
  let existe = true; for (let i = 0; i < 20 && existe; i++) { await espera(500); [existe] = await bucket.file(caminho).exists(); }
  ok(!existe, "servidor apagou a imagem-bomba enviada direto ao Storage");
  // limite do dia: com a conta já no limite, o próximo arquivo é apagado
  await db.doc(`servidor_arquivos/${U.bruno}`).set({ dia: new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10), n: 300, mb: 10, avisado: false, recusados: 0 });
  const jpg = readFileSync(new URL("saida/fotos-pub", import.meta.url).pathname + "/" + execSync("ls saida/fotos-pub | head -1").toString().trim());
  const cam2 = `mensagens/${conv}/${U.bruno}/foto_${Date.now()}.jpg`;
  await bucket.file(cam2).save(jpg, { contentType: "image/jpeg" });
  existe = true; for (let i = 0; i < 20 && existe; i++) { await espera(500); [existe] = await bucket.file(cam2).exists(); }
  ok(!existe, "passou de 300 arquivos no dia: o próximo é apagado");
  await db.doc(`servidor_arquivos/${U.bruno}`).delete();
  await ref.delete();
  ok(!erros.length, "sem erros na página: " + erros.join(" | ").slice(0, 300));
  for (const f of fls) await db.doc(`stories/${f.id}`).delete();
} finally { execSync("node trocar-regras.mjs main"); }
process.exit(process.exitCode || 0);
