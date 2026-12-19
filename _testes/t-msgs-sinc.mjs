// Mensagens baixadas em segundo plano, como no WhatsApp (19/12/2026): sem abrir o Mensagens, as conversas com mensagem
// nova descem para o aparelho; depois só o que é novo; sem internet a conversa abre com tudo; outra conta no mesmo
// aparelho não vê nada; conversa sem permissão não trava; muitas novas de uma vez; áudio guardado toca sem internet.
// Uso: node seed.mjs && node t-msgs-sinc.mjs (emulador + servidor-csp)
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
process.env.PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS = "1";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, FieldValue, Timestamp } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const esperar = async (fn, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn().catch(() => false)) return true; await new Promise((r) => setTimeout(r, 300)); } return false; };
const B = "http://127.0.0.1:5057/";
const CONV = [U.ana, U.bruno].sort().join("_");
const RODADA = "r" + Date.now().toString(36);
async function mandar(n, de = U.bruno, desde = 0) {
  const lote = db.batch(); let ult = "";
  for (let i = 0; i < n; i++) {
    ult = `${RODADA} msg ${desde + i}`;
    lote.set(db.collection(`conversas/${CONV}/mensagens`).doc(), { remetenteId: de, texto: ult, criadoEm: Timestamp.fromMillis(Date.now() - (n - i) * 1000) });
  }
  lote.set(db.doc(`conversas/${CONV}`), { atualizadoEm: FieldValue.serverTimestamp(), ultimaMensagem: ult, ultimaMensagemRemetenteId: de }, { merge: true });
  await lote.commit();
}
await mandar(5);

const A = await navegador({ mobile: true, sw: true });
const erros = [];
const p = await entrar(A.ctx, "ana", "index.html");
p.on("pageerror", (e) => erros.push(e.message));
const guardadas = () => p.evaluate(async (k) => {
  const db = await new Promise((ok, er) => { const r = indexedDB.open("hf-msgs", 1); r.onsuccess = () => ok(r.result); r.onerror = () => er(r.error); r.onupgradeneeded = () => r.result.createObjectStore("conversas", { keyPath: "k" }).createIndex("uid", "uid"); });
  const it = await new Promise((ok) => { const r = db.transaction("conversas").objectStore("conversas").get(k); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); });
  db.close();
  return it ? JSON.parse(it.texto).map((m) => m.texto) : [];
}, U.ana + "|" + CONV);
// 1) sem abrir o Mensagens: a conversa desce para o aparelho
ok(await esperar(async () => (await guardadas()).filter((t) => t.startsWith(RODADA)).length === 5), "sem abrir o Mensagens, as 5 mensagens novas foram baixadas para o aparelho");
// 2) mensagens novas: só elas (e não abrir nada)
let pedidosMsgs = 0;
await mandar(3, U.bruno, 5);
ok(await esperar(async () => (await guardadas()).filter((t) => t.startsWith(RODADA)).length === 8), "3 novas chegaram: o aparelho fica com as 8");
const g = (await guardadas()).filter((t) => t.startsWith(RODADA));
ok(new Set(g).size === g.length, "nenhuma mensagem repetida no aparelho");
// faltando(): conversa em dia não é baixada de novo; outra com atividade nova é
const f = await p.evaluate(async ([uid, conv]) => {
  const m = await import("./sincronia-msgs.js?v=1");
  const agora = Date.now();
  return { emDia: m.faltando(uid, [{ id: conv, quando: agora - 60000 }]).length, nova: m.faltando(uid, [{ id: "x_y", quando: agora }]).length,
    aberta: m.faltando(uid, [{ id: "x_z", quando: agora }], "x_z").length, antiga: m.faltando(uid, [{ id: "x_w", quando: agora - 200 * 864e5 }]).length };
}, [U.ana, CONV]);
ok(f.emDia === 0 && f.nova === 1 && f.aberta === 0 && f.antiga === 0, `só desce o que falta (em dia: ${f.emDia}, nova: ${f.nova}, a aberta na tela: ${f.aberta}, parada há 200 dias: ${f.antiga})`);
// teto de espaço: conversa cheia de fotos dentro das mensagens não passa de 20 MB no aparelho
const teto = await p.evaluate(async (uid) => {
  const m = await import("./cache-msgs.js?v=2");
  const foto = "data:image/jpeg;base64," + "A".repeat(700000);
  const msgs = Array.from({ length: 60 }, (_, i) => ({ id: "f" + i, texto: "", arquivoUrl: foto, criadoEm: { seconds: 1e9 + i, nanoseconds: 0, toMillis() { return (1e9 + i) * 1000; } } }));
  await m.guardarAgora(uid, "teste_teto", msgs, {});
  const T = class { constructor(s, n) { this.seconds = s; this.nanoseconds = n; } toMillis() { return this.seconds * 1000; } };
  const g = await m.lerConversa(uid, "teste_teto", T);
  await m.esquecerConversa(uid, "teste_teto");
  return { n: g.msgs.length, mb: JSON.stringify(g.msgs).length / 1048576, mais: g.temMais, ultima: g.msgs[g.msgs.length - 1].id };
}, U.ana);
ok(teto.mb <= 20 && teto.n < 60 && teto.mais && teto.ultima === "f59", `teto de 20 MB por conversa: ficaram as ${teto.n} mais novas (${teto.mb.toFixed(1)} MB) e o resto pelo "carregar anteriores"`);
// 3) conversa sem permissão / que não existe: não trava as outras
await mandar(1, U.bruno, 8);
const r3 = await p.evaluate(async ([uid, conv]) => {
  const m = await import("./sincronia-msgs.js?v=1");
  const fs = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");
  m.sincronizarMensagens(fs, window.firebaseDb, uid, [{ id: "outra_gente", quando: Date.now() + 5000 }, { id: conv, quando: Date.now() }]);
  return true;
}, [U.ana, CONV]);
ok(r3 && await esperar(async () => (await guardadas()).filter((t) => t.startsWith(RODADA)).length === 9), "conversa de outras pessoas (sem permissão) não trava: a de verdade continua descendo");
// 4) muitas novas de uma vez (mais de 300): guarda as últimas como conversa nova, sem ler as 300+
await mandar(320, U.bruno, 100);
ok(await esperar(async () => (await guardadas()).includes(`${RODADA} msg 419`), 40000), "mais de 300 novas: as últimas descem (o resto pelo \"carregar anteriores\")");
// 5) sem internet: a conversa abre com tudo
await p.goto(B + "mensagens.html", { waitUntil: "domcontentloaded" });
await p.waitForTimeout(3000);
await A.ctx.setOffline(true);
await p.evaluate(() => dispatchEvent(new Event("offline")));
await p.goto(B + "mensagens.html?conversa=" + CONV, { waitUntil: "domcontentloaded" }).catch(() => {});
const viu = await esperar(() => p.evaluate((r) => document.querySelector("#msgs")?.innerText.includes(r + " msg 419"), RODADA), 25000);
ok(viu, "sem internet: a conversa abre com as mensagens guardadas");
if (!viu) console.log("    tela:", (await p.evaluate(() => document.body.innerText)).replace(/\s+/g, " ").slice(-300), await guardadas().then((g) => g.length + " guardadas, última " + g[g.length - 1]));
await A.ctx.setOffline(false);
// 6) áudio guardado toca sem internet
const audio = await p.evaluate(async () => {
  const url = "http://127.0.0.1:9199/v0/b/x/o/mensagens%2Fteste.wav?alt=media";
  const sr = 8000, n = sr / 2, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); w(8, "WAVE"); w(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, n * 2, true);
  await (await caches.open("hf-fotos-1")).put(url, new Response(buf, { headers: { "content-type": "audio/wav" } }));
  const a = new Audio(); a.src = url;
  return await new Promise((ok) => { a.onloadedmetadata = () => ok(a.duration); a.onerror = () => ok("erro " + a.error?.code); setTimeout(() => ok("demorou"), 6000); });
});
ok(typeof audio === "number" && audio > 0.4, `áudio guardado no aparelho toca (${audio})`);
// 7) outra conta no mesmo aparelho não vê as mensagens guardadas da Ana
await p.evaluate(() => window.firebaseAuth.signOut());
await p.waitForTimeout(2000);
const p2 = await A.ctx.newPage();
await p2.goto(B + "login.html", { waitUntil: "domcontentloaded" }); await p2.waitForFunction(() => !!window.__login, null, { timeout: 20000 });
await p2.evaluate(() => window.__login("dani@teste.com", "teste123"));
const daDani = await p2.evaluate(async ([uid, conv]) => { const m = await import("./cache-msgs.js?v=2"); return [await m.lerConversa(uid, conv, class { constructor(s) { this.s = s; } }), Object.keys(m.ultimasGuardadas(uid)).length]; }, [U.dani, CONV]);
ok(daDani[0] === null && daDani[1] === 0, "outra conta no mesmo aparelho: nada da Ana aparece");
ok(!erros.length, "sem erros na página " + erros.slice(0, 2).join(" | "));
await A.browser.close();
