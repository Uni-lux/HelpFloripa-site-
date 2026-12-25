// Perfil do app abrindo pela última cópia guardada no celular (telas-nativas.js, 25/12/2026): aparece antes de a página chegar, o que a pessoa
// toca espera a página, e um erro da página não fica escondido atrás da cópia. App de mentira (o mesmo do t-perfil-nativo.mjs).
// Uso: ./emulador.sh && node servidor-csp.mjs && node seed.mjs && node dados-perfil.mjs && node t-perfil-copia.mjs
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const CLARO = process.argv.includes("claro");
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const esperar = async (fn, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await Promise.resolve().then(fn).catch(() => false)) return true; await espera(100); } return false; };
const app = ({ uid, claro, copia }) => {
  localStorage.setItem("hf-msgs-nativa", "1"); if (claro !== undefined) localStorage.setItem("hf-chat-config", JSON.stringify({ tema: claro ? "claro" : "escuro" }));
  if (copia) localStorage.setItem("hf-msgs-uid", uid);
  if (window.top !== window) { window.HFNativo = window.top.HFNativo; return; }
  const N = window.__n = { preparar: [], m: [], mostrar: [], lado: [], visivel: false, b: {}, ordem: [], topo: null, copia };
  window.HFNativo = { telaLado: (t, f) => N.lado.push(f), msgLado: () => {} };
  window.Capacitor = { isNativePlatform: () => true, Plugins: {
    MensagensNativas: { preparar: async () => { throw new Error("fora do teste"); }, esconder: async () => {}, mostrar: async () => {}, estado: async () => {}, desligar: async () => {} },
    TelasNativas: {
      preparar: async (o) => { N.preparar.push(o); return { ok: true, copia: !!copia }; },
      receber: async ({ m }) => { m = JSON.parse(JSON.stringify(m)); N.m.push(m); Object.assign(N.b, m.b || {}); if (m.ordem) N.ordem = m.ordem; if (m.topo) N.topo = m.topo; if (m.fundo) N.fundo = m.fundo; if ("w" in m) N.w = m.w; },
      mostrar: async (o) => { N.mostrar.push(o); N.visivel = true; }, esconder: async () => { N.visivel = false; }, desligar: async () => { N.visivel = false; }
    }
  } };
};
const erros = [];
const A = await navegador({ mobile: true, rede: true });
await A.ctx.addInitScript(app, { uid: U.ana, claro: CLARO, copia: true });
let segura = true; const presas = [];
await A.ctx.route(/usuarios-app\.js/, async (r) => { if (segura) { presas.push(r); return; } await r.fallback(); }); // a página do Perfil demora
const p = await entrar(A.ctx, "ana", "feed.html"); if (process.argv.includes("360")) await p.setViewportSize({ width: 360, height: 760 }); // a largura do Android virtual (PerfilNoAparelhoTest)
p.on("pageerror", (e) => erros.push(e.message));
const n = (f, a) => p.evaluate(f, a), q = () => p.frame({ url: /usuarios\.html/ });
const vis = (sim, ms = 9000) => esperar(async () => (await n(() => window.__n.visivel)) === sim, ms);
const textos = (r) => r.l.filter((x) => x[0] === "t").map((x) => x[5]).join(" ¦ ");
const tudo = () => n(() => { const N = window.__n, r = [N.topo]; for (const l of N.ordem) for (const [, , i] of l[2]) r.push(N.b[i]); return r.filter(Boolean); });
/** Aperta no app o botão com este nome. */
const tocar = (nome, o = {}) => n(([nome, o]) => { const N = window.__n, r = [["topo", N.topo], ...N.ordem.flatMap((l) => l[2].map(([, , i]) => [i, N.b[i]]))]; for (const [b, x] of r) for (const c of x?.l || []) if (c[0] === "b" && c[7].startsWith(nome)) { window.__hfTelasApp({ acao: "toque", b, n: c[6], nome: c[7], y: 0, ...o }); return true; } return false; }, [nome, o]);


await esperar(() => n(() => window.__n.preparar.length > 0), 25000);
await n(() => window.__hfShell.ir("perfil"));
ok(await vis(true, 2500), "a cópia aparece na hora, com a página ainda carregando");
ok(await n(() => window.__n.mostrar.at(-1).tela) === "perfil", "é a do Perfil");
await n(() => { window.__hfTelasApp({ acao: "puxar" }); }); ok(await n(() => window.__n.m.some((m) => m.puxou)), "puxar nessa hora não fica girando");
await n(() => window.__hfTelasApp({ acao: "toque", b: "topo", n: 9, nome: "Coisa que não existe", y: 0 }));
await n(() => window.__hfShell.ir("diario")); ok(await vis(false), "sair da aba esconde"); await n(() => window.__hfShell.ir("perfil")); await vis(true);
await n(() => window.__hfTelasApp({ acao: "toque", b: "topo", n: 1, nome: "Configurações", y: 0 }));
segura = false; await esperar(() => presas.length > 0); for (const r of presas) await r.fallback();
ok(await esperar(() => !!p.frame({ url: /configuracoes\.html/ }), 30000), "o toque dado antes vale quando a página chega");
ok(await esperar(() => n(() => window.__n.visivel && window.__n.mostrar.at(-1).tela === "config"), 20000), "e as Configurações entram na tela do app");
await n(() => window.__hfShell.ir("perfil")); ok(await esperar(() => n(() => window.__n.mostrar.at(-1).tela === "perfil" && window.__n.visivel), 1500), "voltar ao Perfil é na hora");
await esperar(() => q()?.evaluate(() => window.__hfTelaPronta === true), 25000);
// página que não abriu (sem internet na 1ª vez): o aviso dela aparece
await q().evaluate(() => { window.__hfTelaPronta = false; const e = document.getElementById("estadoErro"); e.hidden = false; e.textContent = "Não deu"; document.getElementById("conteudo").hidden = true; });
ok(await vis(false), "erro da página não fica escondido atrás da cópia");
ok(!erros.length, "nenhum erro na página" + (erros.length ? ": " + erros[0] : ""));
process.exit();
