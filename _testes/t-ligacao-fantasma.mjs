// Ligação que saía sozinha, cartão repetido e "online" falso (23/12/2026, relatos do dono).
// Uso: FUNCOES=1 ./emulador.sh && node seed.mjs && node t-ligacao-fantasma.mjs [ligar | cartao | online]
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const partes = process.argv.slice(2), roda = (x) => !partes.length || partes.includes(x);
const esperar = async (fn, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn().catch(() => false)) return true; await new Promise((r) => setTimeout(r, 200)); } return false; };
const minhas = async () => (await db.collection("chamadas").where("de", "==", U.ana).get()).docs;

if (roda("ligar")) {
  for (const d of await minhas()) await d.ref.delete();
  const N = await navegador({ mobile: true, camera: true });
  // Pedido velho no endereço (página que carregou tarde, versão antiga do app sem a hora do toque): só abre a conversa.
  for (const [rot, em] of [["sem a hora do toque", ""], ["tocado há 10 minutos", "&em=" + (Date.now() - 600000)]]) {
    const p = await entrar(N.ctx, "ana", `mensagens.html?conversa=${U.conv}&ligar=audio${em}`);
    await p.waitForSelector("#btnLigar:not([hidden])", { timeout: 20000 }); await p.waitForTimeout(3500);
    ok(await p.locator(".hfl").count() === 0 && !(await minhas()).length, "“Ligar de volta” " + rot + ": abre a conversa e NÃO liga");
    ok(!/ligar=|em=/.test(p.url()), "o pedido sai do endereço (recarregar não liga)");
    await p.close();
  }
  const p = await entrar(N.ctx, "ana", `mensagens.html?conversa=${U.conv}&ligar=audio&em=${Date.now() + 8000}`);
  ok(await esperar(async () => (await p.locator(".hfl").count()) === 1 && (await minhas()).length === 1, 25000), "tocado agora: liga");
  await p.locator(".hfl-bt.fim").click(); await p.waitForTimeout(1500);
  for (const d of await minhas()) await d.ref.delete();
  // Sem internet no meio: a ligação desiste e NÃO sai depois, quando a internet volta.
  await p.route(/127\.0\.0\.1:8085/, (r) => r.abort());
  await p.click("#btnLigar");
  ok(await esperar(async () => (await p.locator(".hfl").count()) === 0 && /internet|ligar agora/.test(await p.locator("#toast, .toast").allTextContents().then((x) => x.join(" "))), 30000), "banco fora do ar: desiste e avisa");
  await p.unroute(/127\.0\.0\.1:8085/); await p.waitForTimeout(7000);
  ok(!(await minhas()).length, "a internet voltou: nenhuma ligação fantasma sai depois");
  // App no fundo: não liga.
  const r = await p.evaluate(async ([para, conv]) => { Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" }); const src = performance.getEntriesByType("resource").map((x) => x.name).find((x) => /\/chamadas\.js/.test(x)); return (await import(src)).ligar({ para, conv, tipo: "audio", nome: "Bruno" }); }, [U.bruno, U.conv]);
  ok(r.status === "erro" && !(await minhas()).length, "com a página escondida, não liga: " + r.erro);
  await N.browser.close();
}
if (roda("cartao")) {
  const N = await navegador({ mobile: true });
  // O app guarda o resultado até a página confirmar; aqui a confirmação nunca chega (página que caiu no meio).
  await N.ctx.addInitScript(([conv, em]) => { window.__hfNativaTeste = true; window.Capacitor = { isNativePlatform: () => true, Plugins: { ChamadaNativa: { estado: async () => ({ disponivel: false }), pendentes: async () => ({ lista: [{ id: "rep" + em, conv, modo: "video", status: "encerrada", duracaoSeg: 126, em }, { id: "velha" + em, conv, modo: "audio", status: "encerrada", duracaoSeg: 9, em: em - 9 * 3600e3 }] }), feito: async () => { throw new Error("caiu"); }, sair: async () => {}, config: async () => {} } } }; }, [U.conv, Date.now() - 60000]);
  const desde = Date.now();
  const cartoes = async () => (await db.collection(`conversas/${U.conv}/mensagens`).where("criadoEm", ">=", Timestamp.fromMillis(desde - 5000)).get()).docs.filter((d) => d.get("cartao")?.tipo === "chamada");
  const p = await entrar(N.ctx, "ana", "mensagens.html");
  ok(await esperar(async () => (await cartoes()).length === 1, 20000), "o cartão que faltava é escrito");
  await p.reload(); await p.waitForTimeout(9000);
  await p.evaluate(() => { document.dispatchEvent(new Event("visibilitychange")); document.dispatchEvent(new Event("visibilitychange")); }); await p.waitForTimeout(3500);
  const c = await cartoes();
  ok(c.length === 1 && c[0].id.startsWith("cham_"), "sem confirmação do app, abrir de novo não repete o cartão: " + c.length);
  ok(!c.some((d) => d.get("cartao").duracao === 9), "ligação de outro dia não vira cartão com a hora de agora");
  for (const d of c) await d.ref.delete();
  await N.browser.close();
}
if (roda("online")) {
  const perfil = db.doc("perfis_publicos/" + U.ana), antes = Timestamp.fromMillis(Date.now() - 3600e3);
  await perfil.update({ ultimoAcesso: antes });
  const N = await navegador({ mobile: true });
  const p = await entrar(N.ctx, "ana", "feed.html");
  ok(await esperar(async () => (await perfil.get()).get("ultimoAcesso").toMillis() > Date.now() - 60000, 15000), "página aberta: online");
  // Parada: a tela ficou acesa e ninguém mexe.
  await perfil.update({ ultimoAcesso: antes });
  await p.evaluate((u) => { localStorage.removeItem("hf-presenca-" + u); const D = Date.now; Date.now = () => D() + 6 * 60000; }, U.ana);
  await p.waitForTimeout(62000);
  ok((await perfil.get()).get("ultimoAcesso").toMillis() === antes.toMillis(), "tela esquecida acesa por 6 minutos: deixa de mandar o sinal");
  await p.mouse.move(100, 300); await p.mouse.down(); await p.mouse.up();
  ok(await esperar(async () => (await perfil.get()).get("ultimoAcesso").toMillis() > antes.toMillis(), 8000), "mexeu: volta a ficar online");
  await perfil.update({ ultimoAcesso: null });
  await p.evaluate((u) => localStorage.removeItem("hf-presenca-" + u), U.ana); await p.reload(); await p.waitForTimeout(5000);
  ok((await perfil.get()).get("ultimoAcesso") === null, "quem escondeu o online continua escondido");
  // Quem está na conversa vê: 3 min = online, 6 min = visto há 6 min (antes ficava online por 9).
  for (const [min, re] of [[2, /online/], [6, /há 6 min/]]) {
    await perfil.update({ ultimoAcesso: Timestamp.fromMillis(Date.now() - min * 60000 - 2000) });
    const B = await navegador({ mobile: true }); const b = await entrar(B.ctx, "bruno", `mensagens.html?conversa=${U.conv}`);
    ok(await esperar(async () => re.test(await b.textContent("#topStatus")), 15000), `sinal de ${min} min atrás: ` + await b.textContent("#topStatus"));
    await B.browser.close();
  }
  await N.browser.close();
}
