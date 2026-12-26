// Relatos do dono (26/12/2026): abrir o duo piscava, o "Painel da equipe" entrava depois na lista e sair das Configurações por outra aba deixava elas
// aparecerem na volta. App de mentira que anota a ordem das coisas. Uso: seed.mjs antes; node t-troca-config.mjs
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
import { initializeApp } from "firebase-admin/app"; import { getFirestore } from "firebase-admin/firestore";
initializeApp({ projectId: "demo-hf" }); const db = getFirestore(); await db.doc("admins/" + U.ana).set({ papel: "dono", nome: "Ana" });
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const esperar = async (fn, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await Promise.resolve().then(fn).catch(() => false)) return true; await espera(60); } return false; };
const A = await navegador({ mobile: true, rede: true });
await A.ctx.addInitScript(() => {
  localStorage.setItem("hf-msgs-nativa", "1"); if (window.top !== window) { window.HFNativo = window.top.HFNativo; return; }
  const N = window.__n = { T: {}, visivel: "", buraco: 0, m: [], trocas: 0 };
  // A cada quadro: com a página apagada, a tela do app tem que estar à vista (senão a pessoa vê o fundo: a piscada).
  const olhar = () => { try { for (const f of document.querySelectorAll("iframe")) if (f.classList.contains("ativo") && f.contentDocument.documentElement.classList.contains("app-cobre") && !N.visivel) N.buraco++; } catch {} requestAnimationFrame(olhar); }; requestAnimationFrame(olhar);
  window.HFNativo = { telaLado: () => {}, msgLado: () => {} };
  window.Capacitor = { isNativePlatform: () => true, Plugins: {
    MensagensNativas: { preparar: async () => { throw new Error("fora"); }, esconder: async () => {}, mostrar: async () => {}, estado: async () => {}, desligar: async () => {} },
    TelasNativas: { preparar: async () => ({ ok: true, copia: false, v: 1 }), receber: async ({ m }) => { m = JSON.parse(JSON.stringify(m)); N.m.push(m); const t = N.T[m.tela] ||= { b: {}, ordem: [] }; Object.assign(t.b, m.b || {}); if (m.ordem) t.ordem = m.ordem; },
      mostrar: (o) => new Promise((r) => setTimeout(() => { N.visivel = o.tela; N.trocas++; r(); }, 45)), esconder: async () => { try { const f = document.querySelector("iframe.ativo"); if (getComputedStyle(f.contentDocument.querySelector("main")).opacity !== "1") N.buraco++; } catch {} N.visivel = ""; }, desligar: async () => {} } } };
});
await A.ctx.route(/\/(mensagens)\.html/, (r) => r.fulfill({ contentType: "text/html", body: "<title>x</title>" }));
const p = await entrar(A.ctx, "ana", "feed.html"); const erros = []; p.on("pageerror", (e) => erros.push(e.message));
const n = (f, a) => p.evaluate(f, a), vis = (t, ms = 20000) => esperar(async () => (await n(() => window.__n.visivel)) === t, ms), q = () => p.frames().find((f) => /usuarios|configuracoes/.test(f.url()));
await esperar(() => n(() => !!window.__hfShell?.ir), 20000); await n(() => window.__hfShell.ir("perfil")); ok(await vis("perfil", 30000), "Perfil na tela do app"); await espera(1500);
await n(() => (window.__n.buraco = 0));
for (let i = 0; i < 3; i++) { await q().evaluate(() => { const f = document.createElement("div"); f.className = "dc-fundo"; f.id = "xis"; f.style.cssText = "position:fixed;inset:0"; document.body.appendChild(f); }); await vis("", 4000); await espera(150); await q().evaluate(() => document.getElementById("xis").remove()); await vis("perfil", 4000); await espera(200); }
ok(await n(() => window.__n.buraco) === 0, "abrir e fechar uma janela 3 vezes: nunca fica sem nada na tela");
ok(await q().evaluate(() => document.documentElement.classList.contains("app-cobre")), "no fim, a página fica apagada por baixo");

const abrir = async () => { await q().evaluate(() => { location.href = "configuracoes.html"; }); await vis("config"); };
await abrir(); await espera(2500);
await n(() => { window.__n.m = []; }); await q().evaluate(() => { location.href = "usuarios.html"; }); await vis("perfil"); await espera(1200); await n(() => { window.__n.m = []; }); await abrir(); await espera(2500);
const tem = await n(() => window.__n.m.filter((m) => m.tela === "config" && m.ordem).map((m) => m.ordem.length)); const temPainel = await n(() => JSON.stringify(window.__n.T.config.b).includes("Painel da equipe"));
ok(temPainel && await n(() => { const ms = window.__n.m.filter((m) => m.tela === "config" && m.b); return ms.length > 0 && JSON.stringify(ms.find((m) => JSON.stringify(m.b).includes("Meus negócios"))?.b).includes("Painel da equipe"); }), "o Painel da equipe já vem no primeiro desenho da lista");
ok(new Set(tem).size <= 1, "e a lista não muda de tamanho depois: " + tem);

await n(() => window.__hfShell.ir("comunidade"));
ok(await esperar(() => /usuarios\.html$/.test(q()?.url() || ""), 6000), "foi para outra aba: as Configurações fecham por trás"); await espera(2500);
const urls = []; const f = q(); const ouve = (x) => { if (x === f) urls.push(x.url()); }; p.on("framenavigated", ouve);
await n(() => window.__hfShell.ir("perfil")); ok(await vis("perfil", 6000), "voltar mostra o Perfil"); await espera(1200); ok(!urls.length, "sem recarregar na volta " + urls);
await db.doc("admins/" + U.ana).delete(); await abrir(); ok(await esperar(() => q().evaluate(() => document.getElementById("cfgEquipe").hidden), 8000), "quem saiu da equipe perde o atalho");
ok(!erros.length, "sem erro na página " + erros.slice(0, 2)); await A.browser.close(); process.exit();
