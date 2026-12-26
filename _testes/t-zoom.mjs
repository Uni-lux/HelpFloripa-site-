// Zoom nas fotos com dois dedos (zoom-foto.js, 26/12/2026): no Diário a foto cresce e volta; em tela cheia o zoom fica e dois toques aproximam.
// Uso: ./emulador.sh && node servidor-csp.mjs && node seed.mjs && node t-zoom.mjs   (no app: DiarioNoAparelhoTest#zoom)
import fs from "fs";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const foto = "data:image/jpeg;base64," + fs.readFileSync("saida/fotos-pub/" + fs.readdirSync("saida/fotos-pub").find((x) => x.endsWith(".jpg"))).toString("base64");
await db.doc("diario/pzoom").set({ autorId: U.ana, nome: "Ana", fotoPerfil: "", texto: "Foto para aproximar", tipo: "foto", layout: "grade", mediaUrl: foto, midias: [foto, foto], mediaTipo: "imagem", criadoEm: Timestamp.now() });
await db.doc("diario/pzoom1").set({ autorId: U.ana, nome: "Ana", fotoPerfil: "", texto: "Foto sozinha", tipo: "foto", mediaUrl: foto, mediaTipo: "imagem", criadoEm: Timestamp.fromMillis(Date.now() - 1000) });
const A = await navegador({ mobile: true }), p = await entrar(A.ctx, "ana", "feed.html"), erros = []; p.on("pageerror", (e) => erros.push(e.message));
const cdp = await A.ctx.newCDPSession(p), toque = (type, pts) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
const pinca = async (x, y, de, ate, solta = true) => { await toque("touchStart", [[x - de, y]]); await toque("touchStart", [[x - de, y], [x + de, y]]); for (let i = 1; i <= 8; i++) { const d = de + (ate - de) * i / 8; await toque("touchMove", [[x - d, y], [x + d, y]]); await espera(16); } if (solta) { await toque("touchEnd", [[x - ate, y]]); await toque("touchEnd", []); } };
const card = (t) => p.locator(".post-card", { hasText: t }).first();
await card("Foto sozinha").waitFor({ timeout: 30000 }); await p.waitForTimeout(1200);
const img = card("Foto sozinha").locator(".post-midia-f img").first(); await img.scrollIntoViewIfNeeded(); await espera(500);
const b = await img.boundingBox(), cx = b.x + b.width / 2, cy = Math.min(700, Math.max(120, b.y + b.height / 2));
await pinca(cx, cy, 40, 110, false);
const z = await p.evaluate(() => { const c = document.querySelector(".hf-zoom img"); return c && { k: Number(c.style.transform.match(/scale\(([\d.]+)/)?.[1]), escondida: [...document.querySelectorAll(".post-midia-f img")].some((x) => x.style.visibility === "hidden"), pag: visualViewport.scale }; });
ok(z && z.k > 2.4 && z.k < 3 && z.escondida && z.pag === 1, "no Diário a foto cresce com os dedos e a página não " + JSON.stringify(z)); await p.screenshot({ path: "saida/zoom-1.png" });
await toque("touchEnd", []); await espera(500);
ok(await p.evaluate(() => !document.querySelector(".hf-zoom") && ![...document.querySelectorAll(".post-midia-f img")].some((x) => x.style.visibility === "hidden")) && await p.locator(".md-visor").count() === 0, "soltou: volta para o lugar, sem abrir nada");
// tela cheia
await card("Foto para aproximar").scrollIntoViewIfNeeded(); await espera(500); await card("Foto para aproximar").locator(".post-midia-f.modelo img").first().tap(); await p.waitForSelector(".md-visor img", { timeout: 6000 }); await espera(600);
const esc = () => p.evaluate(() => { const v = document.querySelector(".md-visor"); const i = v && [...v.querySelectorAll("img")].find((x) => { const r = x.getBoundingClientRect(); return r.left < innerWidth / 2 && r.right > innerWidth / 2; }); return i ? Number(i.style.transform.match(/scale\(([\d.]+)/)?.[1] || 1) : -1; });
const vw = p.viewportSize(); await pinca(vw.width / 2, vw.height / 2, 40, 100); await espera(400); const e1 = await esc(); ok(e1 > 2 && e1 < 3, "em tela cheia o zoom fica: " + e1); await p.screenshot({ path: "saida/zoom-2.png" });
await toque("touchStart", [[200, 400]]); for (let i = 1; i <= 6; i++) { await toque("touchMove", [[200 + i * 10, 400]]); await espera(16); } await toque("touchEnd", []); await espera(200);
ok(await esc() === e1 && await p.evaluate(() => /translate\((?!0px)/.test([...document.querySelectorAll(".md-visor img")].find((x) => x.style.transform)?.style.transform || "")), "um dedo anda pela foto");
const dois = async () => { for (let i = 0; i < 2; i++) { await toque("touchStart", [[190, 420]]); await toque("touchEnd", []); await espera(70); } await espera(450); };
await dois(); ok(await esc() === 1, "dois toques voltam ao normal"); await dois(); const e2 = await esc(); ok(Math.abs(e2 - 2.5) < .1, "e dois toques aproximam " + e2);
ok(!erros.length, "sem erro " + erros.slice(0, 2)); await db.doc("diario/pzoom").delete(); await db.doc("diario/pzoom1").delete(); await A.browser.close(); process.exit();
