// Envio em segundo plano, capa dos vídeos e vários flashes de uma vez (16/12/2026).
// - Diário: vídeo → o formulário fecha na hora, a barrinha mostra o andamento e a publicação entra no topo do Diário,
//   mesmo no filtro "Seguindo"; a capa escolhida vai no link (#capa=) e aparece na grade do perfil.
// - Diário: escolher 6 fotos de uma vez → entram 4 (o limite) e o aviso diz.
// - Flash: vídeo de 2:10 → partes de 30 s (5 flashes), "Personalizar" corta e divide; 3 fotos de uma vez → 3 flashes,
//   cada um com a sua legenda; a barrinha do envio aparece e some.
// - Própria publicação: o botão diz "Republicações".
// Uso: FUNCOES=1 ./emulador.sh (com o Storage), node seed.mjs e node t-envio-fundo.mjs
process.env.STORAGE = "1";
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { execSync } from "node:child_process";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const db = getFirestore(initializeApp({ projectId: "demo-hf" }));
const gerar = (arq, seg) => { if (!existsSync(arq)) execSync(`ffmpeg -y -loglevel error -f lavfi -i "testsrc=size=160x284:rate=5" -f lavfi -i "sine=frequency=440" -t ${seg} -c:v libvpx -b:v 60k -c:a libvorbis ${arq}`); return new URL(arq, import.meta.url).pathname; };
const V20 = gerar("saida/video-20s.webm", 20), V130 = gerar("saida/video-130s.webm", 130);
const FOTO = (i) => new URL(`saida/fotos-pub/c${i}.jpg`, import.meta.url).pathname;
const RG = new URL("saida/regras-storage-teste.rules", import.meta.url).pathname;
writeFileSync(RG, readFileSync(new URL("../firestore.rules", import.meta.url), "utf8").replaceAll("https://firebasestorage[.]googleapis[.]com/", "(https://firebasestorage[.]googleapis[.]com|http://127[.]0[.]0[.]1:9199)/"));
execSync(`node trocar-regras.mjs ${RG}`);
for (const s of (await db.collection("stories").where("autorId", "==", U.ana).get()).docs) await s.ref.delete();
await db.doc(`servidor_arquivos/${U.ana}`).delete().catch(() => {});
await db.doc(`ritmo/${U.ana}`).delete().catch(() => {});
for (const d of (await db.collection("diario").where("autorId", "==", U.ana).get()).docs) if (d.data().texto === "Vídeo com capa e barrinha") await d.ref.delete();

const urlStories = (p) => p.evaluate(() => performance.getEntriesByType("resource").map((e) => e.name).find((n) => /stories\.js\?v=/.test(n)));
try {
  const A = await navegador({ mobile: true });
  const p = await entrar(A.ctx, "ana", "feed.html");
  const erros = []; p.on("pageerror", (e) => erros.push(e.message));
  // Diário no filtro "Seguindo" (a Ana não segue a si mesma: antes a publicação dela não aparecia aqui).
  await p.evaluate(() => localStorage.setItem("hf-filtro-diario", "seguindo"));
  await p.reload(); await p.waitForSelector("#btnComporFeed", { timeout: 30000 }); await p.waitForTimeout(2000);
  ok((await p.locator("#abasDiario [aria-selected=true]").textContent()).trim() === "Seguindo", "Diário no filtro Seguindo");

  // ---------- 1) Diário: vídeo com capa, em segundo plano ----------
  await p.click("#btnComporFeed"); await p.waitForSelector("#folhaPublicar.aberta"); await p.waitForTimeout(400);
  await p.click("#pubTipoVideo"); await p.waitForTimeout(300);
  await p.setInputFiles("#pubArquivoVideo", V20);
  await p.waitForSelector("#pubPrevia video", { timeout: 15000 });
  await p.waitForSelector(".pub-capa", { timeout: 10000 });
  await p.waitForFunction(() => /url\(/.test(document.querySelector(".pub-capa-mini")?.style.backgroundImage || ""), null, { timeout: 15000 }).catch(() => {});
  ok(/url\(/.test(await p.locator(".pub-capa-mini").evaluate((e) => e.style.backgroundImage)), "Diário: a capa (um quadro do vídeo) aparece na prévia");
  await p.click(".pub-capa"); await p.waitForSelector(".vc-fundo", { timeout: 5000 });
  await p.waitForTimeout(1500);
  const tb = await p.locator(".vc-tira").boundingBox();
  await p.mouse.click(tb.x + tb.width * 0.7, tb.y + tb.height / 2); await p.waitForTimeout(800);
  const tempoCapa = await p.locator(".vc-tempo").textContent();
  ok(/0:1[2-5]/.test(tempoCapa), "Diário: deslizar pela faixa escolhe o quadro (" + tempoCapa + ")");
  await p.click(".vc-ok"); await p.waitForTimeout(500);
  ok(!(await p.locator(".vc-fundo").count()), "Diário: \"Usar esta capa\" fecha a tela da capa");
  await p.fill("#pubTexto", "Vídeo com capa e barrinha");
  const t0 = Date.now();
  await p.click("#pubEnviar");
  await p.waitForFunction(() => !document.querySelector("#folhaPublicar.aberta"), null, { timeout: 5000 }).catch(() => {});
  ok(Date.now() - t0 < 4000 && !(await p.locator("#folhaPublicar.aberta").count()), "Diário: o formulário fecha na hora (" + (Date.now() - t0) + " ms)");
  ok(await p.locator(".hf-envio").count() > 0, "Diário: aparece a barrinha \"Publicando…\"");
  await p.waitForSelector(".hf-envio.ok", { timeout: 60000 }).catch(() => {});
  ok(await p.locator(".hf-envio.ok").count() > 0, "Diário: a barrinha mostra \"Publicado!\"");
  await p.waitForTimeout(1500);
  const meus = (await db.collection("diario").where("autorId", "==", U.ana).get()).docs.map((d) => ({ id: d.id, ...d.data() })).filter((x) => x.texto === "Vídeo com capa e barrinha");
  ok(meus.length === 1, "Diário: uma publicação gravada (" + meus.length + ")");
  ok(/#capa=http/.test(meus[0]?.mediaUrl || ""), "Diário: a capa vai no fim do link do vídeo");
  const topo = await p.locator("#listaFeed .post-card").first().getAttribute("data-id");
  ok(topo === meus[0]?.id, "Diário: a publicação nova aparece no topo, mesmo no filtro Seguindo");
  ok((await p.locator(`.post-card[data-id="${meus[0]?.id}"] .acao.republicar .rot`).textContent())?.trim() === "Republicações", "a própria publicação: o botão diz \"Republicações\"");
  await p.waitForSelector(".hf-envio", { state: "detached", timeout: 8000 }).catch(() => {});
  ok(!(await p.locator(".hf-envio").count()), "Diário: a barrinha some sozinha");

  // ---------- 2) Diário: 6 fotos de uma vez → 4 ----------
  await p.click("#btnComporFeed"); await p.waitForSelector("#folhaPublicar.aberta"); await p.waitForTimeout(400);
  await p.click("#pubTipoFoto"); await p.waitForTimeout(300);
  await p.setInputFiles("#pubArquivoFoto", [0, 1, 2, 3, 4, 5].map(FOTO));
  for (let i = 0; i < 4; i++) { await p.waitForSelector(".hfe-btn.pri", { timeout: 15000 }); await p.waitForTimeout(500); await p.click(".hfe-btn.pri"); await p.waitForTimeout(700); }
  await p.waitForTimeout(800);
  ok(await p.locator("#pubPrevia .pub-foto").count() === 4, "Diário: de 6 fotos escolhidas juntas entram 4 (o limite)");
  await p.locator("#folhaPublicar [data-fechar]").first().click().catch(() => {});
  await p.waitForTimeout(600);
  const sair = p.locator("#folhaOpcoes.aberta button, .hf-confirma-fundo button", { hasText: "Descartar" });
  if (await sair.count()) await sair.click();
  await p.waitForTimeout(500);

  // ---------- 3) Flash: vídeo de 2:10 em partes de 30 s e personalizado ----------
  const us = await urlStories(p);
  await p.evaluate(async (u) => (await import(u)).novoFlash(), us);
  await p.waitForSelector(".flash-criar", { timeout: 10000 }); await p.waitForTimeout(500);
  let [fc] = await Promise.all([p.waitForEvent("filechooser"), p.locator(".flash-esc-btn", { hasText: "Galeria" }).click()]);
  await fc.setFiles(V130);
  await p.waitForSelector(".flash-lote:not([hidden]) .fl-mini", { timeout: 10000 });
  ok(await p.locator(".flash-lote .fl-mini").count() === 3, "Flash: 2:10 em partes de 1 min = 3");
  await p.locator(".fl-chip", { hasText: "30 s" }).click(); await p.waitForTimeout(400);
  ok(await p.locator(".flash-lote .fl-mini").count() === 5, "Flash: partes de 30 s = 5 flashes");
  await p.locator(".fl-chip", { hasText: "15 s" }).click(); await p.waitForTimeout(400);
  ok(await p.locator(".flash-lote .fl-mini").count() === 9, "Flash: partes de 15 s = 9 flashes");
  // Personalizado: corta de 0:00 a 1:00 e partes de 20 s → 3
  await p.locator(".fl-chip", { hasText: "Personalizar" }).click(); await p.waitForSelector(".flash-corte");
  await p.evaluate(() => { const r = document.querySelectorAll(".flash-corte input[type=range]"); const pr = (el, v) => { el.value = String(v); el.dispatchEvent(new Event("input", { bubbles: true })); }; pr(r[1], 60); pr(r[2], 20); });
  ok(/3 flashes/.test(await p.locator(".fc-resumo").textContent()), "Flash: cortar até 1:00 com partes de 20 s = 3 flashes (" + (await p.locator(".fc-resumo").textContent()) + ")");
  await p.locator(".flash-corte .fe-pronto").click(); await p.waitForTimeout(500);
  ok(await p.locator(".flash-lote .fl-mini").count() === 3, "Flash: aplicado (3 partes)");
  // legenda só da 2ª parte
  await p.locator(".flash-lote .fl-mini").nth(1).click(); await p.waitForTimeout(300);
  await p.fill(".flash-legenda", "Segunda parte");
  await p.locator(".flash-lote .fl-mini").nth(0).click(); await p.waitForTimeout(300);
  ok((await p.inputValue(".flash-legenda")) === "", "Flash: cada parte tem a sua legenda (a 1ª continua vazia)");
  const caixa = await p.locator(".flash-publicar").boundingBox(), alt = await p.evaluate(() => innerHeight);
  ok(caixa && caixa.y + caixa.height <= alt + 1, "Flash: o Compartilhar continua na tela com a fileira de baixo");
  await p.locator(".flash-publicar").click();
  await p.waitForFunction(() => !document.querySelector(".flash-criar"), null, { timeout: 30000 }).catch(() => {});
  ok(await p.locator(".hf-envio").count() > 0, "Flash: fecha e mostra a barrinha");
  await p.waitForSelector(".hf-envio.ok", { timeout: 90000 }).catch(() => {});
  await p.waitForTimeout(1500);
  let fls = (await db.collection("stories").where("autorId", "==", U.ana).get()).docs.map((d) => ({ id: d.id, ...d.data() })).filter((x) => x.tipo === "video").sort((a, b) => a.criadoEm.toMillis() - b.criadoEm.toMillis());
  ok(fls.length === 3 && /#t=0,20&parte=1-3&capa=/.test(fls[0].midia) && /#t=40,60&parte=3-3&capa=/.test(fls[2].midia), "Flash: 3 partes de 20 s com capa (" + fls.map((f) => f.midia.split("#")[1]?.slice(0, 22)).join(" | ") + ")");
  ok(!fls[0].texto && fls[1].texto === "Segunda parte", "Flash: a legenda foi só na 2ª parte");
  for (const s of (await db.collection("stories").where("autorId", "==", U.ana).get()).docs) await s.ref.delete();
  await p.waitForTimeout(2500);

  // ---------- 4) Flash: 3 fotos de uma vez ----------
  await p.evaluate(async (u) => (await import(u)).novoFlash(), us);
  await p.waitForSelector(".flash-criar", { timeout: 10000 }); await p.waitForTimeout(500);
  [fc] = await Promise.all([p.waitForEvent("filechooser"), p.locator(".flash-esc-btn", { hasText: "Galeria" }).click()]);
  await fc.setFiles([FOTO(0), FOTO(1), FOTO(2)]);
  await p.waitForSelector(".flash-lote:not([hidden]) .fl-mini", { timeout: 10000 }); await p.waitForTimeout(600);
  ok(await p.locator(".flash-lote .fl-mini:not(.fl-mais)").count() === 3, "Flash: 3 fotos = 3 flashes na fileira");
  await p.fill(".flash-legenda", "Foto um");
  await p.locator(".flash-lote .fl-mini").nth(2).click(); await p.waitForTimeout(700);
  ok((await p.inputValue(".flash-legenda")) === "", "Flash: trocar de foto troca a legenda");
  await p.fill(".flash-legenda", "Foto três");
  await p.locator(".flash-lote .fl-mini").nth(0).click(); await p.waitForTimeout(700);
  ok((await p.inputValue(".flash-legenda")) === "Foto um", "Flash: voltar para a 1ª mantém a edição dela");
  await p.locator(".flash-publicar").click();
  await p.waitForFunction(() => !document.querySelector(".flash-criar"), null, { timeout: 30000 }).catch(() => {});
  await p.waitForSelector(".hf-envio.ok", { timeout: 60000 }).catch(() => {});
  await p.waitForTimeout(1500);
  fls = (await db.collection("stories").where("autorId", "==", U.ana).get()).docs.map((d) => d.data()).filter((x) => x.tipo === "imagem").sort((a, b) => a.criadoEm.toMillis() - b.criadoEm.toMillis());
  ok(fls.length === 3 && fls.map((f) => f.texto || "").join("|") === "Foto um||Foto três", "Flash: 3 flashes, cada um com a sua legenda (" + fls.map((f) => f.texto || "-").join("|") + ")");

  // ---------- 5) Grade do perfil: o vídeo mostra a capa ----------
  const pp = await entrar(A.ctx, "ana", "usuarios.html");
  await pp.waitForSelector(".tile.video video", { timeout: 20000 }).catch(() => {});
  await pp.waitForTimeout(1500);
  const poster = await pp.locator(".tile.video video").first().getAttribute("poster").catch(() => "");
  ok(/^http/.test(poster || ""), "perfil: o vídeo da grade tem a capa (" + String(poster).slice(0, 40) + ")");
  ok(!erros.length, "sem erros na página: " + erros.join(" | "));
  await A.browser.close();
} finally {
  execSync("node trocar-regras.mjs main");
}
