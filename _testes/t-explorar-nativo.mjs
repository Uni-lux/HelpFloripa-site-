// Explorar desenhado pelo app do Android (27/12/2026), no mesmo quadro do Diário: cada um é uma tela do app. App de mentira; a tela de verdade é o
// DiarioNoAparelhoTest#explorar (usa saida/explorar-modelo*.json). Uso: node seed.mjs && node dados-explorar.mjs && node t-explorar-nativo.mjs [360] [claro]
import fs from "fs"; import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const tem = (x) => process.argv.includes(x), CLARO = tem("claro");
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const esperar = async (fn, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await Promise.resolve().then(fn).catch(() => false)) return true; await espera(80); } return false; };
const app = ({ claro }) => {
  localStorage.setItem("hf-msgs-nativa", "1"); localStorage.setItem("hf-chat-config", JSON.stringify({ tema: claro ? "claro" : "escuro" }));
  if (window.top !== window) { window.HFNativo = window.top.HFNativo; return; }
  const T = {}, N = window.__n = { T, m: [], visivel: "", vistas: [] }; window.HFNativo = { telaLado: () => {}, msgLado: () => {} };
  window.Capacitor = { isNativePlatform: () => true, Plugins: {
    MensagensNativas: { preparar: async () => { throw new Error("fora do teste"); }, esconder: async () => {}, mostrar: async () => {}, estado: async () => {}, desligar: async () => {} },
    TelasNativas: { preparar: async () => ({ ok: true, copia: false, v: 4 }), transparente: async () => {}, vidro: async ({ sim }) => { N.vidro = sim; },
      receber: async ({ m }) => { m = JSON.parse(JSON.stringify(m)); N.m.push(m); const t = T[m.tela] ||= { b: {}, ordem: [] }; if (!("aviso" in m)) Object.assign(t.b, m.b || {}); for (const k of ["ordem", "topo", "fundo", "w", "flut", "some", "segue", "lados"]) if (k in m) t[k] = m[k]; },
      mostrar: async (o) => { N.visivel = o.tela; N.vistas.push(o.tela); }, esconder: async () => { N.visivel = ""; N.vistas.push(""); }, desligar: async () => { N.visivel = ""; } } } };
};
const A = await navegador({ mobile: true, rede: true }), erros = []; await A.ctx.addInitScript(app, { claro: CLARO });
await A.ctx.route(/\/(mural|mensagens|usuarios)\.html/, (r) => r.fulfill({ contentType: "text/html", body: "<title>x</title>" })); // o Firebase de teste trava com as 4 abas
const p = await entrar(A.ctx, "ana", "feed.html"); if (tem("360")) await p.setViewportSize({ width: 360, height: 760 }); p.on("pageerror", (e) => erros.push(e.message));
const n = (f, a) => p.evaluate(f, a), q = () => p.frame({ url: /feed\.html/ }), manda = (o) => n((o) => window.__hfTelasApp(o), o);
const vis = (t, ms = 9000) => esperar(async () => (await n(() => window.__n.visivel)) === t, ms);
const tudo = () => n(() => { const T = window.__n.T.explorar, r = []; if (!T) return r; for (const l of T.ordem) for (const [x, dy, i] of l[2]) r.push({ i, x, y: l[0] + dy, ...T.b[i] }); return r; });
const textos = (r) => (r?.l || []).filter((x) => x[0] === "t").map((x) => x[5]).join(" ¦ ");
const achar = (nome) => n((nome) => { const T = window.__n.T.explorar, r = [["topo", T.topo], ...T.ordem.flatMap((l) => l[2].map(([, , i]) => [i, T.b[i]]))]; for (const [b, x] of r) for (const c of x?.l || []) if (c[0] === "b" && c[7].startsWith(nome)) return { b, n: c[6], nome: c[7] }; return null; }, nome);
const tocar = async (nome, acao = "toque") => { let a = null; await esperar(async () => (a = await achar(nome)), 6000); if (!a) { ok(false, "botão no desenho: " + nome); return; } await manda({ acao, ...a, y: 0 }); };

ok(await vis("diario", 40000), "o Diário aparece no app");
await espera(1500); const antes = await n(() => window.__n.m.length); const idsD = await n(() => JSON.stringify(window.__n.T.diario.ordem));
await n(() => window.__hfShell.ir("explorar")); ok(await vis("explorar", 20000), "o Explorar aparece desenhado pelo app"); await espera(1500);
ok(await n(() => /Pesquisar/.test(JSON.stringify(window.__n.T.explorar.topo)) && /Em alta/.test(JSON.stringify(window.__n.T.explorar.topo))), "em cima: a busca e as abas");
let t = await tudo(); const tiles = t.filter((r) => r.l?.some((x) => x[0] === "b" && /^Publicação de/.test(x[7])));
ok(tiles.length >= 9 && textos(t[0]).includes("Freelances"), "categorias e grade no desenho (" + tiles.length + " quadrinhos)");
ok(tiles[0].w > tiles[1].w * 1.8 && tiles[1].x > tiles[0].x + tiles[0].w - 1, "a primeira é a grande, com as outras ao lado");
fs.writeFileSync(`saida/explorar-modelo${CLARO ? "-claro" : ""}.json`, JSON.stringify(await n(() => window.__n.T.explorar)));
// rolar: entram mais, sem mudar as que já estavam
const ids0 = tiles.map((x) => x.i); await manda({ acao: "rolou", y: await q().evaluate(() => document.documentElement.scrollHeight) }); ok(await esperar(async () => (await tudo()).filter((r) => r.l?.some((x) => x[0] === "b" && /^Publicação de/.test(x[7]))).length > tiles.length), "chegando ao fim entram mais publicações");
const ids1 = (await tudo()).map((x) => x.i); ok(ids0.every((i) => ids1.includes(i)), "as que já estavam ficam no lugar"); await manda({ acao: "rolou", y: 0 });
// abas
await tocar("Em alta"); ok(await esperar(async () => (await tudo()).some((r) => textos(r).includes("#floripa"))), "tocar em Em alta desenha a lista");
fs.writeFileSync(`saida/explorar-alta-modelo${CLARO ? "-claro" : ""}.json`, JSON.stringify(await n(() => window.__n.T.explorar)));
await tocar("Onde contar"); ok(await esperar(() => n(() => window.__n.m.some((m) => m.menu && m.t === "Em alta em"))), "Brasil/estado/cidade no menu do app");
const l = await n(() => window.__n.T.explorar.lados); ok(l?.e === "aba" && l?.d === "aba", "dedo para o lado: troca as abas de cima (" + JSON.stringify(l) + ")");
await manda({ acao: "aba", lado: "dir", y: 0 }); ok(await esperar(() => n(() => window.__n.T.explorar.lados?.d === "nada")), "na primeira aba o dedo para a direita não abre o Flash"); ok(await n(() => window.__n.m.some((m) => m.entrou)), "e o app fica sabendo que o conteúdo chegou");
// segurar, tocar e busca: por cima, com a tela do app parada atrás
await tocar("Publicação de", "segurar"); ok(await esperar(() => q().evaluate(() => !!document.querySelector(".pp-previa"))), "segurar um quadrinho abre a prévia"); ok(await esperar(() => n(() => window.__n.vidro === true)), "com a tela do app parada atrás");
await q().evaluate(() => document.querySelector(".pp-previa [data-fechar]").click()); ok(await esperar(() => n(() => window.__n.vidro === false)), "fechar volta para o app"); await espera(400);
await tocar("Pesquisar"); ok(await esperar(() => q().evaluate(() => !document.querySelector("#expBusca").hidden), 3000), "tocar em Pesquisar abre a busca"); ok(await esperar(() => q().evaluate(() => document.activeElement?.id === "buscaPessoas")), "já no campo"); await espera(500);
await n(() => history.back()); ok(await esperar(() => q().evaluate(() => document.querySelector("#expBusca").hidden)), "voltar fecha a busca"); ok(await vis("explorar") && await n(() => window.__hfShell.atual === "explorar"), "e continua no Explorar"); await espera(400);
await tocar("Publicação de"); ok(await esperar(() => q().evaluate(() => !!document.querySelector(".visor-exp .post-card, .reels"))), "tocar abre a publicação"); await espera(500); await n(() => history.back()); await esperar(() => q().evaluate(() => !document.querySelector(".visor-exp"))); await espera(700);
// Diário ↔ Explorar: nenhum dos dois é mandado de novo
const m0 = await n(() => { window.__n.vistas.length = 0; window.__n.ja = new Set(Object.keys(window.__n.T.diario.b)); return window.__n.m.length; }); await n(() => window.__hfShell.ir("diario")); ok(await vis("diario"), "voltar ao Diário mostra a tela dele"); await espera(900);
const novas = await n((m0) => window.__n.m.slice(m0).filter((m) => m.tela === "diario").reduce((s, m) => s + Object.keys(m.b || {}).filter((i) => window.__n.ja.has(i)).length, 0), m0); ok(novas <= 3, "sem mandar o Diário inteiro de novo (" + novas + " blocos)");
ok((await n(() => JSON.stringify(window.__n.T.diario.ordem))).length >= idsD.length * .5, "o desenho do Diário está inteiro");
await n(() => window.__hfShell.ir("explorar")); ok(await vis("explorar"), "e o Explorar também volta na hora"); ok(!(await n(() => window.__n.vistas.includes(""))), "sem a página aparecer no meio: " + JSON.stringify(await n(() => window.__n.vistas)));
ok(!erros.length, "sem erros " + erros.join(" | ")); await A.browser.close(); process.exit();
