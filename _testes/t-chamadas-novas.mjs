// Aba Chamadas: o que conta como perdida NOVA (22/12/2026). Antiga não conta; trocar de filtro não apaga; vale para a conta toda.
// Uso: node seed.mjs && node t-chamadas-novas.mjs
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp, FieldValue } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const conv = [U.ana, U.bruno].sort().join("_");
const limpar = async () => { for (const d of (await db.collection("chamadas").get()).docs) await d.ref.delete(); };
const conta = db.doc(`usuarios/${U.bruno}`);
await limpar(); await conta.update({ chamadasVisto: FieldValue.delete() });
const H = 3600000, em = (ms) => Timestamp.fromMillis(Date.now() - ms);
const ch = (x) => db.collection("chamadas").add({ conv, de: U.ana, para: U.bruno, tipo: "audio", status: "perdida", oferta: { type: "offer", sdp: "x" }, ...x });
await ch({ criadoEm: em(14 * 24 * H) }); await ch({ criadoEm: em(20 * 24 * H) });
const erros = [];
const abrir = async (nav) => { const p = await entrar(nav.ctx, "bruno", "mensagens.html"); p.on("pageerror", (e) => erros.push(e.message)); await p.waitForSelector(".conv-item", { timeout: 20000 }); await p.waitForTimeout(3000); return p; };
const aba = ".modos [data-modo='chamadas']";
const numAba = (p) => p.locator(aba + " .modo-n").evaluate((e) => e.hidden ? "" : e.textContent);
const entrarAba = async (p) => { await p.locator(aba).click(); await p.waitForSelector(".rc-item", { timeout: 10000 }); await p.waitForTimeout(800); };

const A = await navegador({ mobile: true }); let p = await abrir(A);
ok(await numAba(p) === "", "perdidas de semanas atrás: a aba não mostra número (aparelho novo)");
await entrarAba(p);
ok(await numAba(p) === "" && await p.locator(".rc-item.nova").count() === 0, "e dentro da aba também não contam como novas");
ok(await p.locator(".rc-item.perdida").count() >= 1, "mas continuam no registro (2 perdidas)");
await p.close();

await ch({ criadoEm: em(H) }); await ch({ criadoEm: em(2 * H) }); await ch({ criadoEm: em(3 * H), de: U.bruno, para: U.ana });
const tocando = await ch({ criadoEm: em(5000), status: "chamando" });
p = await abrir(A);
ok(await numAba(p) === "2", "2 perdidas novas aparecem na aba sem precisar abrir (a que está tocando e a que ele fez não contam): " + await numAba(p));
await tocando.update({ status: "recusada", encerradaPor: U.bruno }); await p.waitForSelector(".hfl", { state: "detached", timeout: 10000 });
await entrarAba(p);
ok(await numAba(p) === "" && await p.locator(".rc-item.nova").count() >= 1, "tocou na aba: o número some e a perdida nova fica destacada");
for (const t of [".op-lin >> text=Ver só as perdidas", ".rc-voltar-todas"]) { if (t.startsWith(".op")) { await p.locator(".rc-mais").click(); await p.waitForSelector(".pv-fundo.on .op-lin"); } await p.locator(t).click(); await p.waitForTimeout(900); }
ok(await p.locator(".rc-item.nova").count() >= 1, "trocar de filtro não apaga o destaque");
await p.locator("#buscaConversas").fill("ana"); await p.waitForTimeout(900);
ok(await p.locator(".rc-item.nova").count() >= 1, "buscar também não");
await p.locator("#buscaConversas").fill(""); await p.waitForTimeout(500);
await p.locator(".modos [data-modo]").first().click(); await p.waitForTimeout(500);
ok(await numAba(p) === "", "saiu da aba: já viu, o número some");
await entrarAba(p);
ok(await numAba(p) === "" && await p.locator(".rc-item.nova").count() === 0, "e na próxima visita também");
ok(Date.now() - (await conta.get()).get("chamadasVisto") < 1.1 * H, "o \"já vi\" ficou na conta");

const B = await navegador({ mobile: true }); let q = await abrir(B);
ok(await numAba(q) === "", "outro aparelho da mesma conta já vem visto");
await q.close();
await ch({ criadoEm: em(0) });
q = await abrir(B);
ok(await numAba(q) === "1" || await numAba(q) === "2", "perdida nova volta a contar: " + await numAba(q));
ok(!erros.length, "sem erros na página " + erros.join(" | "));
await A.browser.close(); await B.browser.close(); await limpar(); await conta.update({ chamadasVisto: FieldValue.delete() });
