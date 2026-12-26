// Diário: curtidas (notas antigas contam; publicação antiga sem resumo) e prévia de foto alta.
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { deflateSync } from "node:zlib";
import { readFileSync } from "node:fs";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => console.log(c ? "  ✔" : "  ✘", t);
// PNG 200x700 (print de tela alto), cinza.
function png(w, hgt) {
  const crc = (b) => { let c, t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } c = 0xffffffff; for (const x of b) c = t[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const ch = (tipo, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(tipo), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(hgt, 4); ih[8] = 8; ih[9] = 0;
  const raw = Buffer.alloc((w + 1) * hgt, 120); for (let y = 0; y < hgt; y++) raw[y * (w + 1)] = 0;
  return "data:image/png;base64," + Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch("IHDR", ih), ch("IDAT", deflateSync(raw)), ch("IEND", Buffer.alloc(0))]).toString("base64");
}
initializeApp({ projectId: "demo-hf" });
const db = getFirestore();
await db.doc("diario/p-alta").set({ autorId: U.bruno, nome: "Bruno Reparos", texto: "Print de tela", mediaUrl: png(200, 700), mediaTipo: "imagem", criadoEm: Timestamp.now() });
await db.doc(`curtidas/p-alta_${U.edu}`).set({ postId: "p-alta", uid: U.edu, postAutorId: U.bruno, nota: 3 });
const modo = process.argv[2] || "normal";
// normal: com o resumo (diario_notas); antigo: publicação de antes, sem resumo (conta no servidor).
if (modo === "normal") await db.doc("diario_notas/p-alta").set({ total: 1, soma: 3, n1: 0, n2: 0, n3: 1, n4: 0, n5: 0 });
const { browser, ctx } = await navegador({ mobile: true });
const p = await entrar(ctx, "ana", "feed.html");
await p.waitForSelector(".post-card .acao.curtir", { timeout: 30000 }).catch(() => {});
const card = p.locator(".post-card", { hasText: "Print de tela" }).first();
await card.waitFor({ timeout: 20000 });
await card.scrollIntoViewIfNeeded(); await p.waitForTimeout(1500);
console.log("modo:", modo);
const cur = card.locator(".acao.curtir");
ok((await cur.locator(".n").textContent()) === "1" && await cur.getAttribute("aria-pressed") === "false", "a nota antiga (3) conta como 1 curtida");
if (modo === "normal") {
  await cur.tap(); await p.waitForTimeout(1800);
  ok((await cur.locator(".n").textContent()) === "2" && await cur.getAttribute("aria-pressed") === "true", "curtir: 2");
  const r = (await db.doc("diario_notas/p-alta").get()).data();
  ok(r.total === 2 && r.n5 === 1 && r.n3 === 1, "contagem no servidor: " + JSON.stringify(r));
  await cur.locator(".n").tap(); await p.waitForTimeout(1800);
  ok(await p.locator("#folhaCurtidas").count() === 0 && (await cur.locator(".n").textContent()) === "1", "na publicação dos outros o número faz parte do botão (tira a curtida)");
}
// Foto: no recorte da publicação; print bem alto fica em 4:5 mostrando o começo; sem "Ver inteira".
ok(await card.locator(".post-midia-f.alta").count() === 1 && (await card.locator(".post-midia-f").evaluate((m) => m.style.getPropertyValue("--prop"))) === "0.8" && await card.locator(".ver-inteira").count() === 0, "foto alta: fica em 4:5, mostrando o começo, sem \"Ver inteira\"");
await p.screenshot({ path: `saida/feed-${modo}.png` });
await browser.close();
