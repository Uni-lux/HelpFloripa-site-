// Álbum do casal (27/12/2026): cartão do duo, prévia da rosinha, pôr e tirar fotos, quem visita, e o desenho da linha do duo no app.
// Uso: node seed.mjs | tail -1 > saida/seed-ids.json && node dados-perfil.mjs && node t-duo-album.mjs [claro]
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
import { navegador, entrar, BASE, USUARIOS as U } from "./nav.mjs"; import { execFileSync } from "node:child_process"; import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
initializeApp({ projectId: "demo-hf" }); const db = getFirestore(), claro = process.argv.includes("claro"); let ruim = 0; const ok = (c, t) => { if (!c) ruim++; console.log(c ? "  ✔" : "  ✘", t); };
const jpeg = (cor) => execFileSync("python3", ["-c", `import io,sys;from PIL import Image,ImageDraw;i=Image.new("RGB",(480,600),"${cor}");d=ImageDraw.Draw(i);d.ellipse((120,180,360,420),fill="#ffffff");i.save(sys.stdout.buffer,"JPEG",quality=70)`]);
for (const u of [U.ana, U.bruno]) for (const d of (await db.collection("momentos").where("uid", "==", u).get()).docs) await d.ref.delete();
const M = (uid, com, ver, i) => ({ uid, tipo: "foto", titulo: i ? "Praia" : "", texto: "", data: "", local: "", categoria: "amor", foto: "data:image/jpeg;base64," + jpeg(["#7a1428", "#0b7cb3", "#c9a45c", "#2f7a4b"][i]).toString("base64"), fixado: false, ver, com, criadoEm: Timestamp.fromMillis(Date.now() - i * 864e5), atualizadoEm: Timestamp.now() });
await db.doc("diario/duoAlb").set({ autorId: U.bruno, nome: "Bruno Reparos", texto: "Só do Bruno", mediaUrl: M(U.bruno, [], "todos", 2).foto, mediaTipo: "imagem", criadoEm: Timestamp.now() });
await db.doc(`perfis_publicos/${U.ana}`).set({ duoCapa: "gaveta" }, { merge: true }); await db.doc(`usuarios/${U.ana}`).set({ duoCapa: "gaveta" }, { merge: true });
const A = await navegador({ mobile: true }), erros = []; await A.ctx.addInitScript((t) => localStorage.setItem("hf-chat-config", JSON.stringify({ tema: t })), claro ? "claro" : "escuro");
const p = await entrar(A.ctx, "ana", "usuarios.html"); p.setDefaultTimeout(15000); p.on("pageerror", (e) => erros.push(e.message));
await p.waitForSelector("#meuPerfil .pf-rosa"); await p.waitForTimeout(1200); await p.locator("#meuPerfil .pf-rosa").tap(); await p.waitForSelector(".dp-vazio"); await p.waitForTimeout(500); await p.screenshot({ path: "saida/da-1.png" });
ok(await p.locator(".dp-ft img").count() === 0 && /Álbum de vocês/.test(await p.locator(".dp-vazio").innerText()), "sem álbum: a prévia convida, e não mostra as fotos da pessoa");
await p.locator(".dp-vazio").tap(); await p.waitForSelector("#dcAdicionar"); await p.waitForTimeout(500);
const [fc] = await Promise.all([p.waitForEvent("filechooser"), p.locator("#dcAdicionar").tap()]); await fc.setFiles([0, 1].map((i) => ({ name: i + ".jpg", mimeType: "image/jpeg", buffer: jpeg(["#7a1428", "#0b7cb3"][i]) })));
await p.waitForFunction(() => document.querySelectorAll(".dc-album .dc-ft img").length === 2); ok(true, "duas fotos entram de uma vez");
let l = (await db.collection("momentos").where("uid", "==", U.ana).get()).docs.map((d) => d.data()); ok(l.length === 2 && l.every((x) => x.com[0] === U.bruno && x.ver === "todos"), "ficam no diário da Ana, marcadas com o Bruno");
await db.doc("momentos/daB").set(M(U.bruno, [U.ana], "todos", 1)); await db.doc("momentos/daEu").set(M(U.bruno, [U.ana], "eu", 2)); await db.doc("momentos/daSolta").set(M(U.bruno, [], "todos", 3));
await p.goto(BASE + "social.html"); await p.waitForSelector("#akAbrir"); await p.waitForTimeout(1500); await p.screenshot({ path: "saida/da-2.png" });
ok(await p.locator("#duo svg").count() === 2 && await p.locator("#akEditar").count() === 0, "linha do duo: fotos, rosinha e a seta");
await p.locator("#akAbrir").tap(); await p.waitForFunction(() => document.querySelectorAll(".dc-album .dc-ft img").length === 3); await p.waitForTimeout(600); await p.screenshot({ path: "saida/da-3.png" });
ok(/Álbum · 3/.test(await p.locator(".dc-fotos-cab").innerText()), "fotos dos dois; a 'só eu' do Bruno e a sem marcação ficam de fora");
await p.locator(".dc-album .dc-ft").nth(1).tap(); await p.waitForSelector(".dc-ver.aberta"); await p.waitForTimeout(500); await p.screenshot({ path: "saida/da-4.png" });
ok(/1 de 3/.test(await p.locator(".dc-ver-pe").innerText()), "foto grande: " + (await p.locator(".dc-ver-pe").innerText()).replace(/\n/g, " | "));
await p.goBack(); await p.waitForTimeout(600); ok(await p.locator(".dc-ver").count() === 0 && await p.locator(".dc").count() === 1, "voltar fecha só a foto");
await p.locator(".dc-album .dc-ft").nth(1).tap(); await p.waitForSelector(".dc-ver.aberta"); await p.locator(".dc-ver-pe .dc-lig").tap(); await p.waitForFunction(() => document.querySelectorAll(".dc-album .dc-ft img").length === 2);
l = (await db.collection("momentos").where("uid", "==", U.ana).get()).docs.map((d) => d.data()); ok(l.length === 2 && l.filter((x) => x.com.length).length === 1, "tirar do álbum não apaga do diário");
await p.locator("#dcEditar").tap(); await p.waitForSelector("#memFrase"); ok(true, "Editar abre a memória de vocês");
await p.goto(BASE + "usuarios.html"); await p.waitForSelector("#meuPerfil .pf-rosa"); await p.waitForTimeout(1200); await p.locator("#meuPerfil .pf-rosa").tap(); await p.waitForFunction(() => document.querySelectorAll(".dp-ft img").length === 2); await p.waitForTimeout(500); await p.screenshot({ path: "saida/da-5.png" }); ok(true, "a prévia mostra o álbum");
// desenho da linha no app: nada de caixa cor-de-rosa
await p.goto(BASE + "social.html"); await p.waitForSelector("#akAbrir"); await p.waitForTimeout(800);
const des = await p.evaluate(async () => { const v = [...document.scripts].length && performance.getEntriesByType("resource").map((r) => r.name).find((n) => /retrato\.js/.test(n)); const { retratar } = await import(v || "./retrato.js"); const r = retratar(document.getElementById("duo"), { rico: true }); return JSON.stringify(r).match(/ff4d6d/gi)?.length || 0; });
ok(des === 0, "no app a linha do duo não tem retângulo rosa");
// visita
const B = await navegador({ mobile: true }), q = await entrar(B.ctx, "dani", `social.html?uid=${U.ana}`); q.setDefaultTimeout(15000); await q.waitForSelector("#akAbrir"); await q.waitForTimeout(800); await q.locator("#akAbrir").tap(); await q.waitForFunction(() => document.querySelectorAll(".dc-album .dc-ft img").length === 2);
ok(await q.locator("#dcAdicionar, #dcEditar").count() === 0, "quem visita vê o álbum, sem Adicionar nem Editar");
ok(!erros.length, "sem erro na página " + erros.join(" | ")); for (const u of [U.ana, U.bruno]) for (const d of (await db.collection("momentos").where("uid", "==", u).get()).docs) await d.ref.delete(); await db.doc("diario/duoAlb").delete();
await A.browser.close(); await B.browser.close(); console.log(ruim ? ruim + " falha(s)" : "tudo certo"); process.exit(ruim ? 1 : 0);
