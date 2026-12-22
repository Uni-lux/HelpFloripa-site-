// Lista de conversas nativa do app (ConversasActivity, 22/12/2026): no app, a aba Mensagens abre a lista nativa; tocar numa
// conversa lá abre ela no quadro do Mensagens; fechar a conversa reabre a lista; voltar da lista devolve a aba de antes.
// App de mentira: os plugins anotam o que o site pede. Uso: FUNCOES=1 ./emulador.sh && node seed.mjs && node t-conversas-nativas.mjs
import { navegador, entrar, USUARIOS as U, BASE } from "./nav.mjs";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
const db = getFirestore(initializeApp({ projectId: "demo-hf" }));
// A Nova conversa lista as pessoas por último acesso: o seed não põe esse campo (a lista vinha vazia no banco novo).
for (const u of [U.bruno, U.dani]) await db.doc(`perfis_publicos/${u}`).set({ ultimoAcesso: Timestamp.fromMillis(Date.now() - 3600000) }, { merge: true });
const CONV2 = [U.ana, U.dani].sort().join("_");
await db.doc(`conversas/${CONV2}`).set({ participantes: [U.ana, U.dani], ultimaMensagem: "Oi, Ana", ultimaMensagemRemetenteId: U.dani, atualizadoEm: Timestamp.fromMillis(Date.now() - 3600000) });
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const esperar = async (fn, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn().catch(() => false)) return true; await new Promise((r) => setTimeout(r, 200)); } return false; };

const appNativo = (cfg) => {
  if (window.top !== window) return; // o Capacitor fica só na janela de cima (como no app)
  window.__hfNativaTeste = true;
  window.__nat = { abrir: [], entrar: 0 };
  let uid = "";
  const ouvintes = {};
  window.__natAvisar = (ev) => (ouvintes[ev] || []).forEach((f) => f({}));
  window.Capacitor = { isNativePlatform: () => true, Plugins: {
    ChamadaNativa: {
      estado: async () => ({ disponivel: cfg.disponivel, uid, emLigacao: false }),
      entrar: async ({ token }) => {
        window.__nat.entrar++;
        if (cfg.contaErrada) { uid = "outra"; return { uid }; }
        try { uid = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).uid || ""; } catch { uid = ""; }
        return { uid };
      },
      sair: async () => {}, config: async () => ({ sistema: true }), pendentes: async () => ({ lista: [] }), feito: async () => {}
    },
    ConversasNativas: {
      abrir: async (o) => { window.__nat.abrir.push(o); return { ok: true }; },
      addListener: (ev, f) => { (ouvintes[ev] ||= []).push(f); return Promise.resolve({ remove() {} }); }
    },
    HFNotif: { toque: async () => {}, limpar: async () => {}, conversa: async () => {}, sessao: async () => {}, estado: async () => ({ nativo: 2, telaCheia: true }), emLigacao: async () => ({}), addListener: () => ({ remove() {} }) }
  } };
};

const erros = [];
// ---------- 1) App novo, mesma conta ----------
const A = await navegador({ mobile: true, rede: true });
await A.ctx.addInitScript(appNativo, { disponivel: true });
const p = await entrar(A.ctx, "ana", "feed.html");
p.on("pageerror", (e) => erros.push(e.message));
await p.waitForURL(/rede\.html/, { timeout: 15000 }).catch(() => {});
await p.waitForFunction(() => !!document.querySelector('iframe.hf-quadro[data-id="feed"]'), null, { timeout: 20000 });
const quadroFeed = () => p.frame({ url: /feed\.html/ });
await esperar(async () => !!(await quadroFeed()?.locator('#barraRede [data-barra="mensagens"]').count()), 25000);
ok(await esperar(() => p.evaluate(() => window.__nat.entrar > 0), 20000), "a rede deixa o Firebase do app pronto sozinha (antes do 1º toque)");
await quadroFeed().locator('#barraRede [data-barra="mensagens"]').click();
ok(await esperar(() => p.evaluate(() => window.__nat.abrir.length === 1)), "tocar em Mensagens abre a lista nativa");
const op = await p.evaluate(() => window.__nat.abrir[0]);
ok(op.uid === U.ana && typeof op.escuro === "boolean" && !op.volta, "com a conta certa e o tema (sem volta)");
ok(await p.evaluate(() => window.__hfShell.atual) === "diario", "a aba continua no Diário por baixo da lista");

// A lista nativa pede uma conversa: abre no quadro do Mensagens, sem recarregar a página.
const r = await p.evaluate((c) => window.__hfMensagensNativa({ conversa: c }), U.conv);
ok(r === true, "o site aceita abrir a conversa que a lista mandou");
ok(await esperar(() => p.evaluate(() => window.__hfShell.atual === "mensagens")), "troca para a aba Mensagens");
const quadroMsg = () => p.frame({ url: /mensagens\.html/ });
ok(await esperar(async () => (await quadroMsg()?.evaluate(() => document.body.classList.contains("chat-aberto"))) === true, 20000), "a conversa abre no quadro do Mensagens");
ok(await p.evaluate(() => window.__hfMensagensNativa({ conversa: "../x" })) === false, "a rede recusa id de conversa estranho (não recarrega nada)");
ok(await quadroMsg().evaluate(() => window.__hfMensagensNativa({ conversa: "a/b" }) === false), "o quadro recusa id de conversa estranho");

// Voltar (fechar a conversa) reabre a lista nativa.
await quadroMsg().evaluate(() => history.back());
ok(await esperar(async () => (await quadroMsg().evaluate(() => document.body.classList.contains("chat-aberto"))) === false), "voltar fecha a conversa");
ok(await esperar(() => p.evaluate(() => window.__nat.abrir.length === 2)), "e a lista nativa abre de novo");
ok((await p.evaluate(() => window.__nat.abrir[1])).volta === true, "(como 'volta', só com o app na frente)");

// Voltar da lista (evento "fechou"): a rede volta para o Diário.
await p.evaluate(() => window.__natAvisar("fechou"));
ok(await esperar(() => p.evaluate(() => window.__hfShell.atual === "diario")), "fechar a lista nativa devolve a aba de antes (Diário)");

// A lista nativa não conseguiu ler as conversas ("falhou"): a aba do site abre.
await p.evaluate(() => window.__hfShell.ir("perfil"));
await p.evaluate(() => window.__hfShell.ir("mensagens"));
await esperar(() => p.evaluate(() => window.__nat.abrir.length >= 3));
await p.evaluate(() => window.__natAvisar("falhou"));
ok(await esperar(() => p.evaluate(() => window.__hfShell.atual === "mensagens")), "lista nativa sem dados (falhou): abre a aba do site");
await p.evaluate(() => window.__hfShell.ir("diario"));

// Tocar em Mensagens vindo de outra aba também abre a lista nativa.
await p.evaluate(() => window.__hfShell.ir("perfil"));
const n0 = await p.evaluate(() => window.__nat.abrir.length);
await p.evaluate(() => window.__hfShell.ir("mensagens"));
ok(await esperar(() => p.evaluate((n) => window.__nat.abrir.length === n + 1, n0)), "vindo do Perfil, o toque em Mensagens também abre a lista nativa");
await p.evaluate(() => window.__natAvisar("fechou"));
// Conversa aberta pelo site (não pela lista): fechar NÃO reabre a lista nativa.
await p.evaluate((c) => { const f = document.querySelector('iframe.hf-quadro[data-id="mensagens"]'); f.src = "mensagens.html?conversa=" + c; }, U.conv);
await esperar(async () => (await quadroMsg()?.evaluate(() => document.body.classList.contains("chat-aberto"))) === true, 20000);
const n2 = await p.evaluate(() => window.__nat.abrir.length);
await quadroMsg().evaluate(() => history.back());
await new Promise((x) => setTimeout(x, 2000));
ok(await p.evaluate((n) => window.__nat.abrir.length === n, n2), "conversa aberta pelo site não reabre a lista nativa ao fechar");

// "Nova conversa" pela lista nativa: abre a escolha de pessoas do site.
await p.evaluate(() => window.__hfMensagensNativa({ acao: "nova" }));
ok(await esperar(async () => (await quadroMsg().evaluate(() => document.getElementById("painelNova")?.classList.contains("aberto"))) === true), "o + da lista abre a Nova conversa do site");
// Fechar a escolha sem escolher ninguém: volta para a lista nativa.
let n3 = await p.evaluate(() => window.__nat.abrir.length);
await quadroMsg().evaluate(() => history.back());
ok(await esperar(() => p.evaluate((n) => window.__nat.abrir.length > n && window.__nat.abrir.at(-1).volta, n3)), "fechar a Nova conversa sem escolher reabre a lista nativa");
// Escolher alguém: a conversa abre e, ao fechar, volta para a lista nativa.
await p.evaluate(() => window.__hfMensagensNativa({ acao: "nova" }));
await esperar(async () => (await quadroMsg().locator("#painelNova.aberto .pes-item").count()) > 0, 20000);
n3 = await p.evaluate(() => window.__nat.abrir.length);
await quadroMsg().locator("#painelNova.aberto .pes-item").first().click();
ok(await esperar(async () => (await quadroMsg().evaluate(() => document.body.classList.contains("chat-aberto"))) === true, 20000), "escolher alguém na Nova conversa abre a conversa");
await new Promise((x) => setTimeout(x, 800));
ok(await p.evaluate((n) => window.__nat.abrir.length === n, n3), "abrir a conversa escolhida não reabre a lista por cima");
await quadroMsg().evaluate(() => history.back());
ok(await esperar(() => p.evaluate((n) => window.__nat.abrir.length > n && window.__nat.abrir.at(-1).volta, n3)), "fechar a conversa escolhida volta para a lista nativa");

// Lista aberta vindo do Perfil → conversa → Diário → de novo no Mensagens (atalho do ícone): fechar a lista não joga no Perfil.
await p.evaluate(() => window.__hfShell.ir("perfil"));
let n4 = await p.evaluate(() => window.__nat.abrir.length);
await p.evaluate(() => window.__hfShell.ir("mensagens"));
await esperar(() => p.evaluate((n) => window.__nat.abrir.length > n, n4));
await new Promise((x) => setTimeout(x, 300));
await p.evaluate((c) => window.__hfMensagensNativa({ conversa: c }), U.conv);
await esperar(() => p.evaluate(() => window.__hfShell.atual === "mensagens"));
await p.evaluate(() => window.__hfShell.ir("diario"));
await p.evaluate((c) => window.__hfMensagensNativa({ conversa: c }), U.conv);
await esperar(() => p.evaluate(() => window.__hfShell.atual === "mensagens"));
await p.evaluate(() => window.__natAvisar("fechou"));
await new Promise((x) => setTimeout(x, 600));
ok(await p.evaluate(() => window.__hfShell.atual === "mensagens"), "fechar a lista não leva para uma aba de uma visita antiga");

// Conversa A aberta → atalho Mensagens do ícone (a lista por cima) → B: o voltar vai para a LISTA nativa (não para a conversa A).
const conversaAberta = () => quadroMsg().evaluate(() => (document.body.classList.contains("chat-aberto") ? new URLSearchParams(location.search).get("conversa") : ""));
await p.evaluate((c) => window.__hfMensagensNativa({ conversa: c }), U.conv);
await esperar(async () => (await conversaAberta()) === U.conv);
await p.evaluate((c) => window.__hfMensagensNativa({ conversa: c }), CONV2);
ok(await esperar(async () => (await conversaAberta()) === CONV2, 4000), "com a conversa A ainda aberta por baixo, a B escolhida na lista abre na hora (antes: 8 s e recarregava)");
n3 = await p.evaluate(() => window.__nat.abrir.length);
await quadroMsg().evaluate(() => history.back());
ok(await esperar(() => p.evaluate((n) => window.__nat.abrir.length > n && window.__nat.abrir.at(-1).volta, n3), 6000), "voltar da B vai para a lista nativa");
ok((await conversaAberta()) === "", "e não para a conversa A");

// Fechou uma conversa e, antes de a lista nativa reabrir, abriu outra: a lista não aparece por cima dela.
await p.evaluate((c) => window.__hfMensagensNativa({ conversa: c }), U.conv);
await esperar(async () => (await conversaAberta()) === U.conv);
await quadroMsg().evaluate(() => { const f = window.__hfNativaPronta; window.__hfNativaPronta = () => new Promise((r) => setTimeout(() => { window.__hfNativaPronta = f; r(true); }, 1200)); });
n3 = await p.evaluate(() => window.__nat.abrir.length);
await quadroMsg().evaluate(() => history.back());
await esperar(async () => (await conversaAberta()) === "");
await p.evaluate((c) => window.__hfMensagensNativa({ conversa: c }), CONV2);
await new Promise((x) => setTimeout(x, 2200));
ok(await p.evaluate((n) => window.__nat.abrir.length === n, n3) && (await conversaAberta()) === CONV2, "lista nativa atrasada não abre por cima da conversa nova");
await A.fechar?.();

// ---------- 2) Conta do app diferente: a lista nativa NÃO abre, fica a aba do site ----------
const B = await navegador({ mobile: true, rede: true });
await B.ctx.addInitScript(appNativo, { disponivel: true, contaErrada: true });
const q = await entrar(B.ctx, "ana", "feed.html");
q.on("pageerror", (e) => erros.push(e.message));
await q.waitForURL(/rede\.html/, { timeout: 15000 }).catch(() => {});
const qFeed = () => q.frame({ url: /feed\.html/ });
await esperar(async () => !!(await qFeed()?.locator('#barraRede [data-barra="mensagens"]').count()), 25000);
await qFeed().locator('#barraRede [data-barra="mensagens"]').click();
ok(await esperar(() => q.evaluate(() => window.__hfShell.atual === "mensagens")), "conta do app diferente: abre a aba do site");
ok(await q.evaluate(() => window.__nat.abrir.length === 0), "e a lista nativa não é aberta");
await B.fechar?.();

// ---------- 3) App antigo (sem o plugin): a aba do site, como sempre ----------
const C = await navegador({ mobile: true, rede: true });
const s = await entrar(C.ctx, "ana", "feed.html");
s.on("pageerror", (e) => erros.push(e.message));
await s.waitForURL(/rede\.html/, { timeout: 15000 }).catch(() => {});
const sFeed = () => s.frame({ url: /feed\.html/ });
await esperar(async () => !!(await sFeed()?.locator('#barraRede [data-barra="mensagens"]').count()), 25000);
await sFeed().locator('#barraRede [data-barra="mensagens"]').click();
ok(await esperar(() => s.evaluate(() => window.__hfShell.atual === "mensagens"), 5000), "sem o app: a aba do Mensagens do site abre na hora");

// ---------- 4) Página do Mensagens aberta sozinha com "&nativa=1" (app que estava fechado) ----------
const D = await navegador({ mobile: true });
await D.ctx.addInitScript(appNativo, { disponivel: true });
const m = await entrar(D.ctx, "ana", `mensagens.html?conversa=${U.conv}&nativa=1`);
m.on("pageerror", (e) => erros.push(e.message));
await esperar(() => m.evaluate(() => document.body.classList.contains("chat-aberto")), 20000);
await esperar(() => m.evaluate(() => window.__nat.entrar > 0), 15000);
await m.evaluate(() => history.back());
ok(await esperar(() => m.evaluate(() => window.__nat.abrir.some((o) => o.volta))), "sozinha com &nativa=1: fechar a conversa reabre a lista nativa");
await m.goto(BASE + "mensagens.html?nova=1");
ok(await esperar(() => m.evaluate(() => document.getElementById("painelNova")?.classList.contains("aberto"))), "?nova=1 abre a Nova conversa");

ok(!erros.length, "sem erros de JavaScript" + (erros.length ? ": " + erros.slice(0, 3).join(" | ") : ""));
process.exit();
