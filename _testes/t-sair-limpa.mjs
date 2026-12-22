// Sair da conta apaga as cópias deste aparelho (conversas, fotos e banco) e a conta seguinte não vê nada da anterior
// (auditoria de 21/12/2026, troca de conta). As notas ainda não enviadas ficam. Uso: node seed.mjs && node t-sair-limpa.mjs
import { navegador, entrar, BASE, USUARIOS as U } from "./nav.mjs";
let falhas = 0; const ok = (c, m) => { console.log(c ? "  ✔" : "  ✘", m); if (!c) falhas++; };
const { browser, ctx } = await navegador({ mobile: true });
const p = await entrar(ctx, "ana", "mensagens.html");
await p.waitForSelector(".conv-item", { timeout: 20000 }); await p.locator(".conv-item[data-id], .conv-item").last().click();
const guardadas = (uid) => p.evaluate(async (uid) => (await import("./cache-msgs.js?v=3")).resumoGuardado(uid).then((r) => r.conversas), uid);
for (let i = 0; i < 30 && !(await guardadas(U.ana)); i++) await p.waitForTimeout(400);
ok(await guardadas(U.ana) > 0, `antes: ${await guardadas(U.ana)} conversa(s) guardada(s) no aparelho`);
// textos guardados na cópia do banco (IndexedDB do Firestore)
const temNoBanco = (texto) => p.evaluate(async (texto) => {
  const nomes = (await indexedDB.databases()).map((d) => d.name).filter((n) => n.startsWith("firestore/"));
  for (const n of nomes) {
    const db = await new Promise((ok, no) => { const r = indexedDB.open(n); r.onsuccess = () => ok(r.result); r.onerror = no; });
    for (const s of db.objectStoreNames) { const l = await new Promise((ok) => { const r = db.transaction(s).objectStore(s).getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => ok([]); }); if (JSON.stringify(l).includes(texto)) { db.close(); return true; } }
    db.close();
  }
  return false;
}, texto);
ok(await temNoBanco("ana@teste.com"), "antes: a conta da Ana está na cópia do banco");
await p.evaluate(async (uid) => { localStorage.setItem("hf-notas-" + uid, "[\"nota\"]"); const c = await caches.open("hf-fotos-1"); await c.put("/foto-teste", new Response("x")); }, U.ana);
await p.goto(BASE + "configuracoes.html"); await p.waitForSelector("#cfgSair", { timeout: 15000 }); await p.waitForTimeout(1500);
await p.evaluate(() => document.getElementById("cfgSair").click());
await p.locator(".hf-confirma .sim").click();
await p.waitForURL(/login\.html/, { timeout: 15000 }); await p.waitForFunction(() => !!window.__login, null, { timeout: 15000 });
ok(await guardadas(U.ana) === 0, "saiu: nenhuma conversa guardada");
ok(!(await temNoBanco("ana@teste.com")), "saiu: a cópia do banco foi apagada");
ok(await p.evaluate(async (uid) => !(await caches.has("hf-fotos-1")) && !!localStorage.getItem("hf-notas-" + uid) && !localStorage.getItem("hf-limpar-banco"), U.ana), "fotos apagadas; notas do aparelho preservadas");
await p.evaluate(() => window.__login("bruno@teste.com", "teste123")); await p.goto(BASE + "mensagens.html");
await p.waitForSelector(".conv-item", { timeout: 20000 });
ok(await p.evaluate(() => window.firebaseAuth.currentUser?.email) === "bruno@teste.com" && !(await temNoBanco("ana@teste.com")), "outra conta entra e funciona, sem dados da anterior");
await browser.close();
console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo"); process.exit(falhas ? 1 : 0);
