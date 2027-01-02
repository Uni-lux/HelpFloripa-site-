// O painel abre com a última cópia do aparelho e troca pelos dados do servidor quando chegam (02/01/2027). Meus negócios também.
// Uso: node seed.mjs && node t-painel-rapido.mjs
import { navegador, entrar, BASE, USUARIOS as U } from "./nav.mjs";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const ok = (c, t, x = "") => { console.log(c ? "✔" : "✘", t, c ? "" : x); if (!c) process.exitCode = 1; }, w = (ms) => new Promise((r) => setTimeout(r, ms));
const ate = async (f, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await f()) return true; } catch {} await w(60); } return false; };
const { browser, ctx } = await navegador({ mobile: true }), LENTO = /:8085\//, erros = []; let espera = 0;
await ctx.route(LENTO, async (r) => { if (espera) await w(espera); r.continue().catch(() => {}); });
const p = await entrar(ctx, "admin", "admin.html"); p.on("pageerror", (e) => erros.push(e.message));
const pronto = () => p.evaluate(() => /às/.test(document.getElementById("atualizado").textContent)), txt = () => p.evaluate(() => document.getElementById("principal").innerText);
const abrir = async (h, sel) => { await p.goto("about:blank"); const t = Date.now(); await p.goto(BASE + h, { waitUntil: "commit" }); await p.waitForSelector(sel, { timeout: 30000 }); return Date.now() - t; };
ok(await ate(pronto, 25000), "1ª vez: carrega do servidor"); await p.waitForSelector("#principal .ad-kpis"); await w(1200);
const numeros = await txt();

espera = 900; const t1 = await abrir("admin.html", "#principal .ad-kpis"), antes = await pronto();
ok(!antes, `2ª vez com o banco lento: a visão geral aparece (${t1} ms) antes de o servidor terminar`); ok((await txt()).includes("Usuários") && !/Carregando dados/.test(await txt()), "com os números da última vez");
ok(await ate(pronto, 30000), "e o servidor termina por trás"); ok((await txt()).replace(/\s+/g, " ") === numeros.replace(/\s+/g, " "), "nada mudou: a tela fica igual"); espera = 0; await w(500);

// Chegou uma denúncia enquanto a cópia estava na tela.
await p.goto("about:blank"); await db.doc("denuncias/rapido1").set({ tipo: "perfil", alvoId: U.bruno, autorId: U.ana, motivo: "golpe", status: "nova", detalhe: "", criadoEm: Timestamp.now() });
espera = 700; await abrir("admin.html#denuncias", "#principal .ad-item"); ok(!(await pronto()) && /Novas \(1\)/.test(await txt()), "Denúncias: abre com a que já estava no aparelho", (await txt()).slice(0, 120));
ok(await ate(async () => /Novas \(2\)/.test(await txt()), 30000), "e a nova entra sozinha", (await txt()).slice(0, 120)); espera = 0; await w(500);

// Escrevendo: a troca espera.
await p.goto("about:blank"); await db.doc("denuncias/rapido2").set({ tipo: "perfil", alvoId: U.bruno, autorId: U.ana, motivo: "spam", status: "nova", detalhe: "", criadoEm: Timestamp.now() });
espera = 700; await abrir("admin.html#denuncias", "#principal .ad-item"); await p.evaluate(() => { const i = document.createElement("textarea"); i.id = "meuTexto"; document.getElementById("principal").prepend(i); i.focus(); i.value = "escrevendo"; });
await ate(pronto, 30000); await w(1800); ok(await p.evaluate(() => document.getElementById("meuTexto")?.value === "escrevendo"), "escrevendo: a tela não é trocada no meio");
await p.evaluate(() => { const i = document.getElementById("meuTexto"); i.value = ""; i.blur(); }); ok(await ate(async () => /Novas \(3\)/.test(await txt()), 6000), "terminou: entra o que chegou"); espera = 0; await w(500);

// Saiu da equipe: a cópia não aparece.
const ficha = (await db.doc("admins/" + U.admin).get()).data(); await db.doc("admins/" + U.admin).delete();
await p.goto("about:blank"); await p.goto(BASE + "admin.html"); ok(await ate(() => p.evaluate(() => !document.getElementById("bloqueio").hidden)) && await p.evaluate(() => document.getElementById("app").hidden && !document.querySelector("#principal .ad-kpis")), "fora da equipe: acesso restrito, sem mostrar a cópia");
await db.doc("admins/" + U.admin).set(ficha); await abrir("admin.html", "#principal .ad-kpis"); await ate(pronto); await w(800);

// Sair da conta apaga a cópia.
await p.evaluate(async () => { const m = await import([...performance.getEntriesByType("resource")].map((x) => x.name).find((x) => /confirmar\.js/.test(x))); m.sairDaConta({}); });
await p.locator(".hf-confirma-fundo button", { hasText: "Sair" }).last().click(); await p.waitForURL(/login/, { timeout: 20000 });
ok(await p.evaluate(() => new Promise((ok) => { const r = indexedDB.open("hf-copias", 1); r.onupgradeneeded = () => r.result.createObjectStore("listas"); r.onsuccess = () => { const g = r.result.transaction("listas").objectStore("listas").get("painel"); g.onsuccess = () => ok(!g.result); }; r.onerror = () => ok(false); })), "sair da conta apaga a cópia do painel");
for (const d of ["rapido1", "rapido2"]) await db.doc("denuncias/" + d).delete();

const n = await entrar(ctx, "bruno", "negocios.html"); n.on("pageerror", (e) => erros.push(e.message)); await n.waitForSelector("#neg-servicos", { timeout: 20000 }); await w(1500);
espera = 1500; await n.goto("about:blank"); const t2 = Date.now(); await n.goto(BASE + "negocios.html", { waitUntil: "commit" }); await n.waitForSelector("#neg-servicos", { timeout: 20000 }); const d2 = Date.now() - t2; ok(d2 < 1500, `Meus negócios abre com a lista da última vez (${d2} ms, banco a 1500 ms)`, d2);
ok(!erros.length, "sem erro", erros.join(" | ")); await browser.close(); process.exit();
