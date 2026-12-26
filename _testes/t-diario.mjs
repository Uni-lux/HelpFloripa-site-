// Diário: várias fotos (publicar e ver), coração (toque duplo e botão), quem curtiu, salvar e Salvos,
// editar legenda. Ana publica; Bruno vê, curte com toque duplo e salva.
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { deflateSync } from "node:zlib";
import { writeFileSync } from "node:fs";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => console.log(c ? "  ✔" : "  ✘", t);
function png(w, hgt, cor) {
  const crc = (b) => { let c, t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } c = 0xffffffff; for (const x of b) c = t[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const ch = (tipo, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(tipo), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(hgt, 4); ih[8] = 8; ih[9] = 2;
  const raw = Buffer.alloc((w * 3 + 1) * hgt); for (let y = 0; y < hgt; y++) { raw[y * (w * 3 + 1)] = 0; for (let x = 0; x < w; x++) { const o = y * (w * 3 + 1) + 1 + x * 3; raw[o] = cor[0]; raw[o + 1] = cor[1]; raw[o + 2] = (x * 7 + y * 3) % 255; } }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch("IHDR", ih), ch("IDAT", deflateSync(raw)), ch("IEND", Buffer.alloc(0))]);
}
const arqs = [[200, 60, 60], [60, 160, 60], [60, 60, 200]].map((c, i) => { const f = new URL(`saida/foto${i}.png`, import.meta.url).pathname; writeFileSync(f, png(800, 1000, c)); return f; });
initializeApp({ projectId: "demo-hf" });
const db = getFirestore();
const A = await navegador({ mobile: true }), B = await navegador({ mobile: true });
const pa = await entrar(A.ctx, "ana", "feed.html");
await pa.waitForSelector("#btnComporFeed", { timeout: 30000 }); await pa.waitForTimeout(1500);
// 1) Publicar com 3 fotos
await pa.locator("#btnComporFeed").tap();
await pa.locator("#pubTexto").fill("Obra pronta: antes e depois");
for (const f of arqs) {
  await pa.setInputFiles("#pubArquivoFoto", f);
  await pa.locator(".hfe-btn.pri").click({ timeout: 15000 });
  await pa.waitForTimeout(500);
}
ok(await pa.locator("#pubPrevia .pub-foto").count() === 3 && await pa.locator(".pub-foto-mais").count() === 1, "compor: 3 miniaturas e o quadrado de adicionar (3/4)");
await pa.screenshot({ path: "saida/diario-compor.png" });
await pa.locator("#pubEnviar").click();
await pa.waitForFunction(() => !document.getElementById("folhaPublicar")?.classList.contains("aberta"), null, { timeout: 30000 }).catch(() => {});
// O envio segue em segundo plano (envio-fundo.js): espera ele terminar.
let snap; for (let i = 0; i < 40; i++) { snap = await db.collection("diario").where("autorId", "==", U.ana).get(); if (snap.docs.some((d) => d.data().texto === "Obra pronta: antes e depois")) break; await pa.waitForTimeout(300); }
console.log("posts da Ana logo depois de publicar:", snap.size);
const pub = snap.docs.map((d) => ({ id: d.id, ...d.data() })).find((p) => p.texto === "Obra pronta: antes e depois");
if (process.argv[2] === "ar") {
  // Regras do ar (sem "midias"): publica com a primeira foto e avisa.
  await pa.waitForTimeout(500);
  ok(pub && !pub.midias && pub.mediaUrl, "regras do ar: publicou com a primeira foto → aviso: " + (await pa.locator("#toast, .toast").allTextContents().catch(() => [])).join(" "));
  await A.browser.close(); await B.browser.close(); process.exit(0);
}
ok(pub && Array.isArray(pub.midias) && pub.midias.length === 3 && pub.midias[0] === pub.mediaUrl, "publicou com 3 fotos (midias) · tamanho do documento: " + (pub ? Math.round(JSON.stringify(pub).length / 1024) + " KB" : "-"));
// 2) Bruno vê o carrossel, desliza, curte com toque duplo e salva
const pb = await entrar(B.ctx, "bruno", "feed.html");
await pb.waitForSelector("#abasDiario button", { timeout: 30000 });
const card = pb.locator(".post-card", { hasText: "Obra pronta" }).first();
await card.waitFor({ timeout: 20000 }); await card.scrollIntoViewIfNeeded(); await pb.waitForTimeout(1200);
ok(await card.locator(".carrossel.varias img").count() === 3 && (await card.locator(".car-cont").textContent()) === "1/3", "feed: carrossel com 3 fotos e \"1/3\"");
await card.locator(".car-trilho").evaluate((t) => t.scrollTo({ left: t.clientWidth, behavior: "instant" }));
await pb.waitForTimeout(400);
ok((await card.locator(".car-cont").textContent()) === "2/3", "feed: deslizar mostra \"2/3\"");
await pb.screenshot({ path: "saida/diario-carrossel.png" });
// Toque duplo = curtir na hora, com um coração grande no meio; de novo não tira. O coração da barra tira e põe.
const box = await card.locator(".car-trilho").boundingBox();
const meio = [box.x + box.width / 2, box.y + box.height / 2], duplo = async () => { await pb.touchscreen.tap(...meio); await pb.waitForTimeout(90); await pb.touchscreen.tap(...meio); };
const cur = card.locator(".acao.curtir"), estado = async () => ({ on: await cur.getAttribute("aria-pressed"), n: await cur.locator(".n").textContent().catch(() => "") }), gravada = async () => (await db.doc(`curtidas/${pub.id}_${U.bruno}`).get()).data()?.nota;
pb.setDefaultTimeout(4000);
await duplo(); ok(await pb.waitForSelector(".post-card .coracao-pulo", { timeout: 3000 }).then(() => true, () => false), "toque duplo: o coração aparece na foto"); await pb.screenshot({ path: "saida/diario-coracao.png" });
await pb.waitForTimeout(1800); let e1 = await estado(); ok(e1.on === "true" && e1.n === "1" && await gravada() === 5, "curtiu: coração cheio, 1, e gravou " + JSON.stringify(e1));
await duplo(); await pb.waitForTimeout(1500); e1 = await estado(); ok(e1.on === "true" && e1.n === "1", "toque duplo de novo não tira");
await cur.tap(); await pb.waitForTimeout(1500); ok(await cur.getAttribute("aria-pressed") === "false" && await cur.locator(".n").count() === 0 && await gravada() === undefined, "tocar no coração tira a curtida " + JSON.stringify([await estado(), await gravada()]));
for (let k = 0; k < 5; k++) await cur.tap(); await pb.waitForTimeout(3000); e1 = await estado(); ok(e1.on === "true" && e1.n === "1" && await gravada() === 5, "5 toques seguidos: vale o último " + JSON.stringify(e1));
pb.setDefaultTimeout(30000);
// Barra da publicação (estilo Instagram): comentar, enviar, compartilhar e salvar.
ok(await card.locator(".interacoes .acoes-post .acao").count() === 6 && (await card.locator(".interacoes .acoes-post .rot").allTextContents()).join("|") === "Curtir|Comentar|Republicar|Enviar|Compartilhar|Salvar", "publicação: Comentar · Salvar · Republicar · Compartilhar · Enviar (ícone com o nome), embaixo da foto");
await card.locator(".interacoes .acao.salvar").tap(); await pb.waitForTimeout(800);
ok(await card.locator(".interacoes .acao.salvar.on[aria-pressed=true]").count() === 1, "salvar: o ícone fica preenchido");
await card.screenshot({ path: "saida/diario-barra.png" });
await pb.goto(new URL("usuarios.html", pb.url()).href); await pb.waitForSelector("#abaSalvos", { timeout: 30000 }); await pb.waitForTimeout(1200);
await pb.locator("#abaSalvos").tap(); await pb.waitForTimeout(2000);
ok(await pb.locator("#gradeSalvos .tile").count() === 1, "Perfil → Salvos: mostra a publicação salva");
ok(await pb.locator("#abasDiario").count() === 0, "(perfil não tem o filtro do Diário)");
// 3) Ana: quem curtiu + editar legenda
await pa.reload(); await pa.waitForSelector("#abasDiario button", { timeout: 30000 }); await pa.waitForTimeout(1500);
const meu = pa.locator(".post-card", { hasText: "Obra pronta" }).first();
await meu.scrollIntoViewIfNeeded(); await pa.waitForTimeout(1500);
await meu.locator(".acao.curtir .n").tap();
await pa.waitForSelector("#folhaCurtidas.aberta .linha", { timeout: 8000 }).catch(() => {}); await pa.waitForTimeout(1200);
const quem = await pa.locator("#folhaCurtidas").textContent();
ok(quem.includes("1 curtida") && quem.includes("Bruno") && await pa.locator("#folhaCurtidas .est-quem .linha").count() === 1, "tocar no número da sua publicação: quem curtiu → " + quem.replace(/\s+/g, " ").slice(0, 80));
await pa.screenshot({ path: "saida/diario-quem.png" });
await pa.keyboard.press("Escape"); await pa.waitForTimeout(500);
await meu.locator(".acao.curtir .i").tap(); await pa.waitForTimeout(2000);
ok(await meu.locator(".acao.curtir.on .n").textContent() === "2", "dá para curtir a própria publicação");
const rs = (await db.doc(`diario_notas/${pub.id}`).get()).data();
ok(rs.total === 2 && rs.n5 === 2, "contagem do servidor: " + JSON.stringify(rs));
await meu.locator(".post-cab .icone-btn").tap();
await pa.locator("#opcoesCorpo button", { hasText: "Editar publicação" }).tap();
await pa.locator("#edPostTexto").fill("Obra pronta: antes e depois (Trindade)");
await pa.locator("#edPostSalvar").tap(); await pa.waitForTimeout(1500);
ok(await pa.locator(".post-card", { hasText: "(Trindade)" }).count() === 1, "editar legenda: texto novo aparece");
// 4) Perfil: grade com marca de várias fotos e carrossel na publicação
await pa.goto(new URL("usuarios.html", pa.url()).href); await pa.waitForSelector("#gradePosts .tile", { timeout: 30000 }); await pa.waitForTimeout(1000);
ok(await pa.locator("#gradePosts .tile[data-fotos='3'] .marca-fotos").count() === 1, "perfil: miniatura com a marca de várias fotos");
await pa.locator("#gradePosts .tile[data-fotos='3']").tap(); await pa.waitForTimeout(1200);
ok(await pa.locator("#folhaFeed.aberta .pfd-item >> nth=0").locator(".carrossel.varias img").count() === 3, "perfil: publicação abre com as 3 fotos");
ok(await pa.locator("#folhaFeed.aberta .pfd-item >> nth=0").locator(".interacoes .acao").count() === 6, "perfil: publicação aberta tem curtir, comentar, salvar, republicar, compartilhar e enviar");
await pa.screenshot({ path: "saida/diario-perfil.png" });
await A.browser.close(); await B.browser.close();
