// Mensagens e Chamadas abrem na hora com a última lista guardada no aparelho (22/12/2026).
// Uso: node seed.mjs && node t-abrir-rapido.mjs
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
let falhas = 0; const ok = (c, t) => { console.log(`  ${c ? "✔" : "✘"} ${t}`); if (!c) falhas++; };
const horas = (h) => Timestamp.fromMillis(Date.now() - h * 36e5), gente = Array.from({ length: 12 }, (_, i) => "zy" + i + "abrir"), idDe = (o) => [U.ana, o].sort().join("_");
const b = db.batch();
gente.forEach((o, i) => {
  b.set(db.doc("perfis_publicos/" + o), { nome: "Vizinho Numero" + i, nickname: "viz" + i, uid: o });
  b.set(db.doc("conversas/" + idDe(o)), { participantes: [U.ana, o].sort(), ultimaMensagem: "Recado " + i, ultimaMensagemRemetenteId: o, atualizadoEm: horas(i / 10 + 0.1), criadoEm: horas(99) });
});
for (let i = 0; i < 4; i++) b.set(db.doc("chamadas/abrir" + i), { de: gente[i], para: U.ana, conv: idDe(gente[i]), tipo: "audio", status: "perdida", criadoEm: horas(i + 1), oferta: { sdp: "SEGREDO".repeat(300) } });
await b.commit();
const N = await navegador({ mobile: true });
// Servidor travado: as chamadas ao banco ficam sem resposta enquanto `preso` estiver ligado.
let preso = false, consultas = 0; const fila = [];
await N.ctx.route(/127\.0\.0\.1:8085/, async (r) => { consultas++; if (preso) await new Promise((k) => fila.push(k)); r.continue().catch(() => {}); });
const soltar = () => { preso = false; fila.splice(0).forEach((k) => k()); };
const p = await entrar(N.ctx, "ana", "mensagens.html"); const erros = []; p.on("pageerror", (e) => erros.push(e.message));
const linhas = () => p.locator(".conv-item[data-outro]");
const chaves = () => p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("hf-lista-")));
await linhas().first().waitFor({ timeout: 20000 });
ok(await p.locator(".conv-item", { hasText: "Vizinho Numero3" }).count() === 1, "1ª visita: os nomes chegam juntos");
await p.waitForTimeout(6500);
ok((await chaves()).length === 2, "as duas listas ficam guardadas");
ok(!(await p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("hf-lista-")).map((k) => localStorage.getItem(k)).join(""))).includes("SEGREDO"), "a chamada guardada não leva os dados da conexão");

// 2ª visita: nem a cópia do Firebase nem o servidor
await p.goto("about:blank"); preso = true;
await p.goto("http://127.0.0.1:5057/mensagens.html", { waitUntil: "commit" });
let t = Date.now(); const viu = await linhas().first().waitFor({ timeout: 6000 }).then(() => Date.now() - t).catch(() => 0);
ok(viu && viu < 3000, `servidor travado: a lista aparece mesmo assim (${viu} ms)`);
ok(/Vizinho Numero0/.test(await p.locator("#listaConversas").innerText()), "com os nomes certos");
await p.locator('[data-modo="chamadas"]').first().click(); t = Date.now();
ok(await p.locator(".rc-linha, .rc-item, [class^='rc-']", { hasText: "Vizinho Numero1" }).first().waitFor({ timeout: 3000 }).then(() => true).catch(() => false), `servidor travado: Chamadas aparece na hora (${Date.now() - t} ms)`);
// O que mudou enquanto isso entra depois
await db.doc("chamadas/abrirnova").set({ de: gente[7], para: U.ana, conv: idDe(gente[7]), tipo: "video", status: "perdida", criadoEm: Timestamp.now() });
await db.doc("perfis_publicos/" + gente[2]).update({ nome: "Trocou Denome" });
await db.doc("conversas/" + idDe(gente[5])).update({ ultimaMensagem: "Acabou de chegar", atualizadoEm: Timestamp.now() });
soltar();
ok(await p.locator("#listaConversas", { hasText: "Vizinho Numero7" }).waitFor({ timeout: 15000 }).then(() => true).catch(() => false), "servidor voltou: a chamada nova entra");
await p.locator('[data-modo="pessoal"]').first().click();
ok(await p.locator(".conv-item", { hasText: "Acabou de chegar" }).waitFor({ timeout: 15000 }).then(() => true).catch(() => false), "a conversa que mudou se atualiza");

// Nome trocado: com a validade vencida, mostra o antigo e corrige sozinho
await p.waitForTimeout(1200);
await p.evaluate(() => { const m = JSON.parse(localStorage.getItem("hf-validade")); for (const k in m) { if (typeof m[k] === "number") m[k] -= 36e5; else m[k].em -= 36e5; } localStorage.setItem("hf-validade", JSON.stringify(m)); });
await p.goto("about:blank"); await p.goto("http://127.0.0.1:5057/mensagens.html");
ok(await p.locator(".conv-item", { hasText: "Trocou Denome" }).waitFor({ timeout: 15000 }).then(() => true).catch(() => false), "quem trocou de nome aparece com o nome novo");

// Sem cópia nenhuma e com o servidor lento: esqueleto, nunca "Nenhuma conversa ainda"
await p.goto("about:blank");
await p.goto("http://127.0.0.1:5057/offline.html"); await p.evaluate(() => Object.keys(localStorage).filter((k) => /^hf-lista-|^hf-validade/.test(k)).forEach((k) => localStorage.removeItem(k)));
await p.evaluate(async () => { for (const d of await indexedDB.databases()) if (/^firestore/.test(d.name)) await new Promise((k) => { const r = indexedDB.deleteDatabase(d.name); r.onsuccess = r.onerror = r.onblocked = k; }); });
const mentiu = p.waitForFunction(() => /Nenhuma conversa ainda/.test(document.querySelector("#listaConversas")?.textContent || ""), null, { timeout: 9000, polling: 20 }).then(() => true).catch(() => false);
await p.goto("http://127.0.0.1:5057/mensagens.html"); await linhas().first().waitFor({ timeout: 20000 });
ok(!(await mentiu), "aparelho sem cópia: não diz “Nenhuma conversa ainda” antes de saber");

// Cópia estragada não trava a página
await p.waitForTimeout(1200);
await p.evaluate(() => { const k = Object.keys(localStorage).find((x) => x.startsWith("hf-lista-msgs-")); localStorage.setItem(k, '{"v":1,"itens":[{"id":"x"},null]}'); const c = Object.keys(localStorage).find((x) => x.startsWith("hf-lista-cham-")); if (c) localStorage.setItem(c, "{{{"); });
await p.goto("about:blank"); await p.goto("http://127.0.0.1:5057/mensagens.html");
ok(await p.locator(".conv-item", { hasText: "Vizinho Numero9" }).waitFor({ timeout: 15000 }).then(() => true).catch(() => false), "cópia estragada: abre normal pelo servidor");

// Sem internet e sem nada guardado: não afirma que não há chamadas
{
  await p.evaluate(() => Object.keys(localStorage).filter((k) => /^hf-lista-cham/.test(k)).forEach((k) => localStorage.removeItem(k)));
  await p.goto("about:blank"); await p.goto("http://127.0.0.1:5057/mensagens.html"); await linhas().first().waitFor({ timeout: 20000 });
  await N.ctx.setOffline(true); await p.waitForTimeout(400);
  await p.evaluate(async () => { const f = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js").catch(() => null); if (f) await f.disableNetwork(window.firebaseDb); });
  await p.locator('[data-modo="chamadas"]').first().click(); await p.waitForTimeout(2500);
  const tx = await p.locator("#listaConversas").innerText();
  ok(!/Nenhuma chamada ainda/.test(tx) && /Não deu para carregar|Vizinho/.test(tx), "sem internet: Chamadas não diz que está vazio (" + tx.replace(/\s+/g, " ").slice(0, 70) + ")");
  await N.ctx.setOffline(false); await p.locator('[data-modo="pessoal"]').first().click();
}

// Muitas conversas: desenha em partes e as outras entram ao rolar, sem repetir nem pular
{
  const w = db.batch(); for (let i = 0; i < 150; i++) { const o = "zy9" + String(i).padStart(3, "0") + "abrir"; gente.push(o); w.set(db.doc("perfis_publicos/" + o), { nome: "Muita Gente" + i, uid: o }); w.set(db.doc("conversas/" + idDe(o)), { participantes: [U.ana, o].sort(), ultimaMensagem: "m", ultimaMensagemRemetenteId: U.ana, atualizadoEm: horas(200 + i), criadoEm: horas(999) }); } await w.commit();
  await p.goto("about:blank"); await p.goto("http://127.0.0.1:5057/mensagens.html"); await p.waitForTimeout(3500);
  const antes = await linhas().count();
  for (let i = 0; i < 25; i++) { await p.evaluate(() => { const l = document.querySelector("#listaConversas"); l.scrollTop = l.scrollHeight; }); await p.waitForTimeout(80); }
  const r = await p.evaluate(() => { const v = [...document.querySelectorAll(".conv-item[data-outro]")].map((x) => x.dataset.outro); return { n: v.length, unicos: new Set(v).size, todas: v.filter((x) => /^zy9\d{3}/.test(x)).length }; });
  ok(antes <= 60 && r.n === r.unicos && r.todas === 150, `muitas conversas: começa com ${antes} e mostra as ${r.n} ao rolar, sem repetir`);
}

// Cópia do Firebase limpa pelo celular e servidor mudo: a última lista continua inteira (e não é trocada por uma vazia)
{
  await p.waitForTimeout(1200); await p.goto("http://127.0.0.1:5057/offline.html");
  await p.evaluate(async () => { for (const d of await indexedDB.databases()) if (/^firestore/.test(d.name)) await new Promise((k) => { const r = indexedDB.deleteDatabase(d.name); r.onsuccess = r.onerror = r.onblocked = k; }); });
  preso = true; await p.goto("http://127.0.0.1:5057/mensagens.html", { waitUntil: "commit" });
  await linhas().first().waitFor({ timeout: 8000 }).catch(() => {}); await p.waitForTimeout(7000);
  const n = await linhas().count(); ok(n >= 40, `servidor mudo por 7 s: a lista continua na tela (${n})`); soltar(); await p.waitForTimeout(1500);
}

// Sair da conta: nada fica
await p.waitForTimeout(1200); ok((await chaves()).length >= 1, "(guardou de novo)");
await p.evaluate(async () => { const f = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js"); await f.signOut(window.firebaseAuth); }).catch(() => {});
await p.waitForTimeout(3000);
ok(!(await chaves()).length, "saiu da conta: as listas guardadas somem do aparelho");
ok(!erros.length, "sem erros: " + (erros[0] || "nenhum"));
const d = db.batch(); gente.forEach((o) => { d.delete(db.doc("perfis_publicos/" + o)); d.delete(db.doc("conversas/" + idDe(o))); }); ["0", "1", "2", "3", "nova"].forEach((x) => d.delete(db.doc("chamadas/abrir" + x))); await d.commit();
await N.browser.close(); process.exit(falhas ? 1 : 0);
