// Publicar no app com o teclado aberto e o "voltar" (prints do dono, 26/12/2026): a tela do Diário voltava para a frente do formulário e o 2º "voltar"
// saía da página. App de mentira, como no t-diario-nativo. Uso: node seed.mjs && node t-publicar-teclado.mjs
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const esperar = async (fn, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await Promise.resolve().then(fn).catch(() => false)) return true; await espera(100); } return false; };
const app = ({ uid, claro, v }) => {
  localStorage.setItem("hf-msgs-nativa", "1"); localStorage.setItem("hf-chat-config", JSON.stringify({ tema: claro ? "claro" : "escuro" }));
  if (window.top !== window) { window.HFNativo = window.top.HFNativo; return; }
  const T = {}, N = window.__n = { T, m: [], mostrar: [], visivel: "", transp: false };
  window.HFNativo = { telaLado: () => {}, msgLado: () => {} };
  window.Capacitor = { isNativePlatform: () => true, Plugins: {
    MensagensNativas: { preparar: async () => { throw new Error("fora do teste"); }, esconder: async () => {}, mostrar: async () => {}, estado: async () => {}, desligar: async () => {} },
    TelasNativas: {
      preparar: async () => ({ ok: true, copia: false, v }), transparente: async ({ sim }) => { N.transp = sim; }, vidro: async ({ sim }) => { N.vidro = sim; N.frente = !sim; },
      receber: async ({ m }) => { m = JSON.parse(JSON.stringify(m)); N.m.push(m); const t = T[m.tela] ||= { b: {}, ordem: [] }; if (!("aviso" in m)) Object.assign(t.b, m.b || {}); for (const k of ["ordem", "topo", "fundo", "w", "flut", "some", "segue"]) if (k in m) t[k] = m[k]; },
      mostrar: async (o) => { N.mostrar.push(o); N.visivel = o.tela; N.frente = true; N.transp = false; }, esconder: async () => { N.visivel = ""; }, desligar: async () => { N.visivel = ""; }
    }
  } };
};
const erros = [], perguntas = [];
const A = await navegador({ mobile: true, rede: true });
await A.ctx.addInitScript(app, { uid: U.ana, claro: false, v: 3 });
await A.ctx.route(/\/(mural|mensagens|usuarios)\.html/, (r) => r.fulfill({ contentType: "text/html", body: "<title>x</title>" }));
const p = await entrar(A.ctx, "ana", "feed.html"); p.on("pageerror", (e) => erros.push(e.message)); p.on("dialog", (d) => { perguntas.push(d.type()); d.accept(); });
const n = (f, a) => p.evaluate(f, a), q = () => p.frame({ url: /feed\.html/ }), tam = p.viewportSize();
const aberta = (id) => q().evaluate((id) => document.getElementById(id).classList.contains("aberta"), id);
const frente = () => n(() => window.__n.frente), voltar = async () => { await n(() => history.back()); await espera(700); };
const mais = () => n(() => { const T = window.__n.T.diario; for (const x of T.flut || []) for (const c of x.l) if (c[0] === "b" && /ublica/.test(c[7])) { window.__hfTelasApp({ acao: "toque", b: x.id, n: c[6], nome: c[7], y: 0 }); return true; } return false; });
ok(await esperar(() => n(() => window.__n.visivel === "diario" && window.__n.frente), 30000), "Diário na tela do app"); await espera(1500);
ok(await esperar(mais) && await esperar(() => aberta("folhaPublicar")), "o + abre o formulário"); ok(await esperar(async () => !(await frente())), "a tela do app vai para trás");
await espera(500);
// Teclado: a página fica mais baixa.
await p.setViewportSize({ width: tam.width, height: 480 }); await espera(900); ok(!(await frente()), "teclado aberto: o formulário continua na frente");
await q().locator("#pubTexto").fill("Oiê tu"); await espera(900); ok(!(await frente()), "escrevendo: também");
await p.setViewportSize(tam); await espera(600); ok(!(await frente()), "teclado fechado: também");
await voltar(); ok(await aberta("folhaOpcoes") && await aberta("folhaPublicar"), "voltar pergunta se quer sair da publicação");
const t1 = await n(() => history.length); await voltar(); ok(!(await aberta("folhaOpcoes")) && await aberta("folhaPublicar"), "voltar de novo fecha só a pergunta");
await voltar(); ok(await aberta("folhaOpcoes"), "e a próxima volta a perguntar"); ok(await n(() => history.length) === t1, "sem criar passos novos no histórico");
await q().locator("#folhaOpcoes button", { hasText: "Continuar editando" }).click(); await espera(600);
ok(await aberta("folhaPublicar") && await q().locator("#pubTexto").inputValue() === "Oiê tu", "Continuar editando: tudo como estava");
await p.setViewportSize({ width: tam.width, height: 480 }); await espera(300); await voltar(); await q().locator("#folhaOpcoes button", { hasText: "Descartar" }).click();
ok(await esperar(async () => !(await aberta("folhaPublicar"))) && await esperar(frente), "Descartar fecha e o Diário volta para a frente");
const a = await n(() => window.__n.mostrar.length); await p.setViewportSize(tam); await espera(700); ok(await n(() => window.__n.mostrar.length) > a && await frente(), "e acerta o tamanho quando o teclado some");
ok(await mais() && await esperar(() => aberta("folhaPublicar")), "abre de novo"); await espera(500); await q().locator("#pubTexto").fill("Publicada com o teclado"); await q().locator("#pubEnviar").click();
ok(await esperar(async () => !(await aberta("folhaPublicar"))) && await esperar(frente), "publicou e voltou ao Diário");
ok(await esperar(() => n(() => JSON.stringify(window.__n.T.diario.b).includes("Publicada com o teclado"))), "a publicação aparece na tela do app");
ok(!perguntas.length && /rede\.html/.test(p.url()), "nunca saiu da página nem mostrou a pergunta do navegador"); ok(!erros.length, "sem erro na página " + erros.join(" | "));
await A.browser.close(); process.exit();
