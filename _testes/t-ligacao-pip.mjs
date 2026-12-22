// Saindo do app no meio da chamada de vídeo (22/12/2026, relato do dono: "a janelinha quando a pessoa sai do app não
// aparece mais, o vídeo [não] continua em tempo real"). Ligação feita pelo site dentro do app:
//  - o app (MainActivity) põe html.hf-pip e manda "hf:pip": a ligação minimizada abre e só o vídeo aparece na janelinha;
//  - sem a janelinha (página escondida no celular), a câmera pausa e a outra pessoa vê "saiu do app", e volta sozinha;
//  - no computador trocar de aba não pausa a câmera;
//  - janelinha desligada nas configurações do celular: atalho "Janelinha flutuante desligada · Ativar".
// Uso: node seed.mjs && node t-ligacao-pip.mjs
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
for (const d of (await db.collection("chamadas").get()).docs) await d.ref.delete();
const esperar = async (fn, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn().catch(() => false)) return true; await new Promise((r) => setTimeout(r, 200)); } return false; };

// App de mentira (Ana): HFNotif com a janelinha DESLIGADA nas configurações; o ChamadaNativa fica de fora (a ligação vai
// pelo site, que é o caminho desta correção).
const appSemPip = () => {
  window.__pip = { emLigacao: [], ajuste: 0 };
  window.Capacitor = { isNativePlatform: () => true, Plugins: {
    HFNotif: { toque: async () => {}, limpar: async () => {}, conversa: async () => {}, sessao: async () => {}, estado: async () => ({ nativo: 2, telaCheia: true }),
      emLigacao: async (o) => { window.__pip.emLigacao.push(o); return { ok: true }; }, addListener: () => ({ remove() {} }),
      pip: async () => ({ existe: true, permitida: false }), ajustePip: async () => { window.__pip.ajuste++; } }
  } };
};
const escondida = (p, sim) => p.evaluate((s) => {
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (s ? "hidden" : "visible") });
  Object.defineProperty(document, "hidden", { configurable: true, get: () => s });
  document.dispatchEvent(new Event("visibilitychange"));
}, sim);
const camAtiva = (p) => p.evaluate(() => { const v = document.querySelector(".hfl-local")?.srcObject?.getVideoTracks()[0]; return !!v && v.enabled; });

const A = await navegador({ mobile: true, camera: true }), B = await navegador({ mobile: true, camera: true });
await A.ctx.addInitScript(appSemPip);
const erros = [];
const ana = await entrar(A.ctx, "ana", `mensagens.html?conversa=${U.conv}`);
const bru = await entrar(B.ctx, "bruno", `mensagens.html?conversa=${U.conv}`);
ana.on("pageerror", (e) => erros.push("ana: " + e.message)); bru.on("pageerror", (e) => erros.push("bruno: " + e.message));
await bru.waitForSelector("#btnVideo:not([hidden])", { timeout: 20000 });
await ana.waitForTimeout(2500);

await bru.click("#btnVideo");
ok(await esperar(async () => await ana.locator(".hfl .hfl-bt.atender").count() > 0), "Ana recebe a chamada de vídeo");
await ana.click(".hfl-bt.atender");
ok(await esperar(async () => /^\d\d:\d\d$/.test(((await ana.textContent(".hfl-sit").catch(() => "")) || "").trim())), "conectou");
ok(await esperar(() => ana.evaluate(() => window.__pip.emLigacao.some((o) => o.ativo && o.video))), "o app sabe que é chamada de VÍDEO (liga a janelinha)");

// Atalho da janelinha desligada
ok(await esperar(async () => ana.locator(".hfl-pipav").isVisible(), 5000), "janelinha desligada no celular: aparece \"Janelinha flutuante desligada · Ativar\"");
await ana.click(".hfl-pipav");
ok(await ana.evaluate(() => window.__pip.ajuste === 1), "tocar abre o ajuste da janelinha");
ok(await bru.locator(".hfl-pipav").isHidden(), "no navegador (sem o app) o atalho não aparece");

// Ana minimiza e sai do app → o app vira janelinha (hf-pip): a ligação abre de novo, só o vídeo
await ana.click(".hfl-min");
ok(await esperar(async () => (await ana.locator(".hfm").count()) === 1, 5000), "Ana minimizou (pílula)");
await ana.evaluate(() => { document.documentElement.classList.add("hf-pip"); dispatchEvent(new CustomEvent("hf:pip", { detail: { pip: true } })); });
ok(await esperar(async () => (await ana.locator(".hfm").count()) === 0 && await ana.locator(".hfl").isVisible(), 4000), "na janelinha a ligação abre de novo (o vídeo aparece nela)");
const pip = await ana.evaluate(() => ({ topo: getComputedStyle(document.querySelector(".hfl-topo")).display, rod: getComputedStyle(document.querySelector(".hfl-rodape")).display,
  local: getComputedStyle(document.querySelector(".hfl-local")).display }));
ok(pip.topo === "none" && pip.rod === "none" && pip.local === "none", "na janelinha só o vídeo da outra pessoa: " + JSON.stringify(pip));
// Na janelinha a página continua "à vista": a câmera NÃO pausa
await escondida(ana, true); await ana.waitForTimeout(1200);
ok(await camAtiva(ana), "na janelinha a câmera continua (a outra pessoa continua vendo)");
await escondida(ana, false);
await ana.evaluate(() => { document.documentElement.classList.remove("hf-pip"); dispatchEvent(new CustomEvent("hf:pip", { detail: { pip: false } })); });
ok(await esperar(async () => (await ana.locator(".hfm").count()) === 1, 4000), "saiu da janelinha: volta minimizada como estava");
await ana.locator(".hfm-tx").click();
await ana.waitForTimeout(500);

// Sem janelinha: o app vai para o fundo → a câmera pausa e o Bruno vê "Ana saiu do app"
await escondida(ana, true);
ok(await esperar(async () => !(await camAtiva(ana)), 3000), "sem a janelinha, a câmera da Ana pausa no fundo");
ok(await esperar(async () => /Ana saiu do app/.test(await bru.textContent(".hfl-outro").catch(() => "")), 6000), "Bruno vê \"Ana saiu do app · a imagem volta quando voltar\"");
ok(await esperar(() => bru.evaluate(() => document.querySelector(".hfl-remoto").hidden), 4000), "Bruno vê a foto (não a imagem congelada)");
await escondida(ana, false);
ok(await esperar(() => camAtiva(ana), 3000), "voltou ao app: a câmera volta sozinha");
ok(await esperar(async () => await bru.locator(".hfl-outro").isHidden(), 6000), "e o aviso some para o Bruno");
// Câmera desligada pela pessoa continua desligada quando ela volta
await ana.locator(".hfl-bt", { hasText: "Câmera" }).click(); await ana.waitForTimeout(400);
await escondida(ana, true); await ana.waitForTimeout(1200); await escondida(ana, false); await ana.waitForTimeout(500);
ok(!(await camAtiva(ana)), "câmera que ela mesma desligou não liga sozinha ao voltar");
ok(/Ana desligou a câmera/.test(await bru.textContent(".hfl-outro").catch(() => "")), "Bruno vê \"desligou a câmera\" (não \"saiu do app\")");

// Computador: trocar de aba não pausa a câmera
await A.browser.close(); await B.browser.close();
for (const d of (await db.collection("chamadas").get()).docs) await d.ref.delete();
const C = await navegador({ camera: true }), D = await navegador({ camera: true });
const ana2 = await entrar(C.ctx, "ana", `mensagens.html?conversa=${U.conv}`);
const bru2 = await entrar(D.ctx, "bruno", `mensagens.html?conversa=${U.conv}`);
await bru2.waitForSelector("#btnVideo:not([hidden])", { timeout: 20000 }); await ana2.waitForTimeout(2500);
await bru2.click("#btnVideo");
await esperar(async () => await ana2.locator(".hfl .hfl-bt.atender").count() > 0);
await ana2.click(".hfl-bt.atender");
await esperar(async () => /^\d\d:\d\d$/.test(((await ana2.textContent(".hfl-sit").catch(() => "")) || "").trim()));
await escondida(ana2, true); await ana2.waitForTimeout(1500);
ok(await camAtiva(ana2), "no computador, trocar de aba não pausa a câmera");
await ana2.locator(".hfl-bt.fim").first().click().catch(() => {});
ok(!erros.length, "sem erros na página " + erros.join(" | "));
await C.browser.close(); await D.browser.close();
