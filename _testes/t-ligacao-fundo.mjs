// 15ª varredura (22/12/2026): a ligação com o app no fundo não fica muda, dois toques em "Ligar", internet lenta, "Atender" na
// notificação do navegador com a rede aberta e a lista de aparelhos das notificações.
// Partes: node t-ligacao-fundo.mjs fundo | toque | lenta | navegador | aparelhos (sem nada = todas).
// Uso: FUNCOES=1 ./emulador.sh && node servidor-csp.mjs && node seed.mjs
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
process.env.PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS = "1";
import { initializeApp } from "firebase-admin/app"; import { getFirestore } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const esperar = async (fn, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn().catch(() => false)) return true; await new Promise((r) => setTimeout(r, 150)); } return false; };
const dorme = (ms) => new Promise((r) => setTimeout(r, ms));
const partes = process.argv.slice(2), P = (k) => !partes.length || partes.includes(k);
const erros = [];
const chamada = (id, de, para) => db.doc("chamadas/" + id).set({ de, para, conv: U.conv, tipo: "audio", status: "chamando", oferta: { type: "offer", sdp: "x" }, criadoEm: new Date() });
const fim = async (id) => { await db.doc("chamadas/" + id).update({ status: "cancelada" }).catch(() => {}); };
// App de mentira: anota, na ordem, tudo o que a página pede. window.__fundo = app no fundo (a página continua viva).
const app = (cfg) => {
  window.__hfNativaTeste = true; window.__log = []; window.__fundo = false;
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (window.__fundo ? "hidden" : "visible") });
  let uid = ""; const og = async () => ({});
  window.Capacitor = { isNativePlatform: () => true, Plugins: {
    ChamadaNativa: { estado: async () => ({ disponivel: cfg.nativa, uid, emLigacao: !!window.__emLig }), config: og, sair: og, feito: og, pendentes: async () => ({ lista: [] }),
      entrar: async ({ token }) => { if (cfg.lenta) await new Promise((r) => setTimeout(r, 9000)); uid = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).uid; return { uid }; },
      recebida: async (o) => { window.__log.push("recebida:" + o.chamada); },
      ligar: async () => { window.__log.push("ligar"); if (window.__emLig) throw new Error("ocupado"); window.__emLig = true; await new Promise((r) => { window.__desligar = r; }); window.__emLig = false; return { status: "encerrada", duracaoSeg: 1, id: "n1" }; } },
    HFNotif: { toque: async ({ tocar }) => { window.__log.push("toque:" + tocar); }, limpar: async ({ tag }) => { window.__log.push("limpar:" + tag); }, limparVistas: og, conversa: og, sessao: og, emLigacao: og, texto: og, estado: async () => ({ nativo: 2, telaCheia: true }), addListener: () => ({ remove() {} }) }
  } };
};
const abrir = async (cfg, pagina, op = {}) => { const N = await navegador({ mobile: true, camera: true, ...op }); if (cfg) await N.ctx.addInitScript(app, cfg); const p = await entrar(N.ctx, "ana", pagina); p.on("pageerror", (e) => erros.push(e.message)); return { N, p }; };
const log = (p) => p.evaluate(() => window.__log);

if (P("fundo")) {
  console.log("Ligação com o app no fundo");
  let { N, p } = await abrir({ nativa: true }, "notificacoes.html");
  await esperar(() => p.evaluate(() => window.__hfNativaPronta?.()));
  await dorme(1500);
  await p.evaluate(() => { window.__fundo = true; });
  await chamada("fundo1", U.bruno, U.ana);
  ok(await esperar(async () => (await log(p)).includes("recebida:fundo1")), "ligação nativa: a página avisa o app");
  ok(!(await log(p)).includes("limpar:chamada-fundo1"), "e não apaga a notificação que está tocando");
  await fim("fundo1"); await N.browser.close();
  ({ N, p } = await abrir({ nativa: false }, "notificacoes.html"));
  await dorme(2500);
  await p.evaluate(() => { window.__fundo = true; });
  await chamada("fundo2", U.bruno, U.ana);
  ok(await esperar(async () => await p.locator(".hfl .hfl-bt.atender").count() > 0), "pelo site: a tela de chamada fica pronta por trás");
  await dorme(500);
  ok(!(await log(p)).includes("limpar:chamada-fundo2"), "e a notificação continua tocando enquanto a pessoa não vê a tela");
  await p.evaluate(() => { window.__fundo = false; document.dispatchEvent(new Event("visibilitychange")); });
  ok(await esperar(async () => { const l = await log(p); return l.includes("limpar:chamada-fundo2") && l.includes("toque:true"); }, 3000), "abriu o app: a notificação sai e a tela passa a tocar");
  await fim("fundo2"); await N.browser.close();
}
if (P("toque")) {
  console.log("Dois toques em Ligar");
  const { N, p } = await abrir({ nativa: true }, `mensagens.html?conversa=${U.conv}`);
  await p.waitForSelector("#btnLigar:not([hidden])", { timeout: 20000 });
  await esperar(() => p.evaluate(() => window.__hfNativaPronta?.()));
  await p.evaluate(() => { document.querySelector("#btnLigar").click(); document.querySelector("#btnLigar").click(); });
  await esperar(async () => (await log(p)).includes("ligar"));
  await dorme(1500);
  ok((await log(p)).filter((x) => x === "ligar").length === 1, "só uma ligação é pedida ao app");
  ok(await p.evaluate(() => top.__hfLig?.saindo?.nativa === true), "a marca da ligação que está saindo continua");
  await p.evaluate(() => window.__desligar());
  ok(await esperar(() => p.evaluate(() => !top.__hfLig?.saindo)), "acabou: a marca sai");
  await dorme(500);
  await p.click("#btnLigar");
  ok(await esperar(async () => (await log(p)).filter((x) => x === "ligar").length === 2), "e dá para ligar de novo");
  await N.browser.close();
}
if (P("lenta")) {
  console.log("Internet lenta: o app ainda não está pronto");
  const { N, p } = await abrir({ nativa: true, lenta: true }, "notificacoes.html");
  await dorme(1200);
  const t0 = Date.now();
  await chamada("lenta1", U.bruno, U.ana);
  const tocou = await esperar(async () => await p.locator(".hfl .hfl-bt.atender").count() > 0 || (await log(p)).includes("recebida:lenta1"), 15000);
  ok(tocou && Date.now() - t0 < 5000, `a ligação toca sem esperar o app ficar pronto (${Date.now() - t0} ms)`);
  await fim("lenta1"); await N.browser.close();
}
if (P("navegador")) {
  console.log("Navegador: tocar na notificação com a rede aberta");
  const N = await navegador({ camera: true, sw: true, rede: true });
  await N.ctx.grantPermissions(["notifications", "microphone", "camera"], { origin: "http://127.0.0.1:5057" });
  const p = await entrar(N.ctx, "ana", "rede.html");
  await p.waitForFunction(() => navigator.serviceWorker?.controller, null, { timeout: 15000 }).catch(() => {});
  await esperar(() => p.evaluate(() => !!window.__hfLig?.dono), 20000);
  await dorme(1500);
  await chamada("nav1", U.bruno, U.ana);
  const toca = async () => (await Promise.all(p.frames().map((f) => f.locator(".hfl .hfl-bt.atender").count().catch(() => 0)))).some((n) => n > 0);
  ok(await esperar(toca), "a ligação toca num quadro da rede");
  const sw = N.ctx.serviceWorkers()[0];
  const clicar = (action, a, url) => sw.evaluate(async ({ action, a, url }) => {
    await self.registration.showNotification("teste", { tag: "t", data: { url, a } });
    const n = (await self.registration.getNotifications({ tag: "t" }))[0];
    self.dispatchEvent(new NotificationEvent("notificationclick", { notification: n, action }));
  }, { action, a, url });
  await clicar("atender", { chamada: "nav1", tipo: "chamada" }, `mensagens.html?conversa=${U.conv}`);
  ok(await esperar(async () => !(await toca()), 8000), "Atender na notificação atende no quadro que está tocando");
  await fim("nav1"); await dorme(2500);
  const antes = p.frames().filter((f) => f !== p.mainFrame()).map((f) => f.url().split("/").pop());
  await clicar("", { tipo: "mensagem" }, `mensagens.html?conversa=${U.conv}`);
  ok(await esperar(async () => /mensagens\.html\?conversa=/.test(p.url()) , 8000), "tocar numa mensagem abre a conversa na janela, não num quadro (" + p.url().split("/").pop() + " · quadros antes: " + antes.join(", ") + ")");
  await N.browser.close();
}
if (P("aparelhos")) {
  console.log("Lista de aparelhos das notificações");
  const ref = db.doc(`usuarios/${U.ana}`), antes = (await ref.get()).data();
  const outro = { t: "token-do-computador-0123456789", em: 1, app: "Windows · navegador" };
  await ref.update({ pushTokens: [], pushPref: { ligado: true } });
  const { N, p } = await abrir(null, "notificacoes.html");
  await N.ctx.grantPermissions(["notifications"], { origin: "http://127.0.0.1:5057" });
  const chamar = (nome, ...x) => p.evaluate(async ([nome, uid, x]) => {
    localStorage.setItem("hf-push-teste", "1");
    const src = (await (await fetch("firebase.js")).text()).match(/push\.js\?v=\d+/)[0];
    const [m, f] = await Promise.all([import("/" + src), import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js")]);
    return m[nome]({ ...f, db: window.firebaseDb }, uid, { pushTokens: [], pushPref: { ligado: true } }, ...x); // o que a página leu antes
  }, [nome, U.ana, x]);
  // Depois de a página ler a conta, o computador ligou as notificações e desligou as de seguidores.
  await ref.update({ pushTokens: [outro], pushPref: { ligado: true, seguidores: false } });
  await chamar("ativarPush").catch((e) => erros.push(e.message));
  let d = (await ref.get()).data();
  ok(d.pushTokens.length === 2 && d.pushTokens.some((x) => x.t === outro.t), "ligar aqui não tira o computador da lista");
  ok(d.pushPref.seguidores === false, "nem desfaz o que foi escolhido no outro aparelho");
  await chamar("salvarPrefPush", { social: false });
  d = (await ref.get()).data();
  ok(d.pushPref.seguidores === false && d.pushPref.social === false, "mudar uma escolha não desfaz as outras");
  await chamar("desativarPush");
  d = (await ref.get()).data();
  ok(d.pushTokens.length === 1 && d.pushTokens[0].t === outro.t, "desligar aqui deixa o computador ligado");
  await ref.update({ pushTokens: antes.pushTokens ?? [], pushPref: antes.pushPref ?? {} });
  await N.browser.close();
}
ok(!erros.length, "sem erros na página " + erros.join(" | "));
process.exit();
