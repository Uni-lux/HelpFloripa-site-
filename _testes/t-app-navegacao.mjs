// Navegar dentro do Perfil no app (25/12/2026, prints do dono): o toque sem efeito que o app dá no meio da página não pode acertar nada, a barra de baixo
// não some entre uma página e outra, e nenhuma tela de outra página aparece no caminho. App de mentira, igual ao t-social-nativo.mjs.
// Partes: diario | config | duo (esta com STORAGE=1 e saida/nav-video.webm, qualquer vídeo curto; põe a Ana verificada).
// Uso: seed.mjs, dados-perfil.mjs e dados-diario.mjs antes (FIRESTORE_EMULATOR_HOST=127.0.0.1:8085).
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const esperar = async (fn, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await Promise.resolve().then(fn).catch(() => false)) return true; await espera(60); } return false; };
const app = ({ uid }) => {
  localStorage.setItem("hf-msgs-nativa", "1"); localStorage.setItem("hf-chat-config", JSON.stringify({ tema: "escuro" })); localStorage.setItem("hf-msgs-uid", uid);
  if (window.top !== window) { window.HFNativo = window.top.HFNativo; return; }
  const N = window.__n = { m: [], mostrar: [], visivel: false, tela: "", telas: {}, linha: [] };
  const T = (k) => (N.telas[k] ||= { b: {}, ordem: [], topo: null });
  window.HFNativo = { telaLado: () => {}, msgLado: () => {} };
  window.Capacitor = { isNativePlatform: () => true, Plugins: {
    MensagensNativas: { preparar: async () => { throw new Error("fora do teste"); }, esconder: async () => {}, mostrar: async () => {}, estado: async () => {}, desligar: async () => {} },
    TelasNativas: {
      preparar: async () => ({ ok: true, copia: false }),
      receber: async ({ m }) => { m = JSON.parse(JSON.stringify(m)); N.m.push(m); if (!m.tela) return; const t = T(m.tela); Object.assign(t.b, m.b || {}); if (m.ordem) t.ordem = m.ordem; if (m.topo) t.topo = m.topo; },
      mostrar: async (o) => { N.mostrar.push(o); N.visivel = true; N.tela = o.tela; }, esconder: async () => { N.visivel = false; }, desligar: async () => { N.visivel = false; }
    }
  } };
  // A cada quadro: o que está na frente (tela do app ou página) e se há barra de baixo à vista.
  let ult = "";
  const olhar = () => {
    let s = ""; try {
      const f = (document.querySelector(".hf-quadro.pagina-cima.por-cima") || document.querySelector(".hf-quadro.ativo")), w = f.contentWindow, d = w.document, b = d.getElementById("barraRede"), r = b?.getBoundingClientRect();
      const ve = (b, w) => !!b && b.getBoundingClientRect().height > 20 && w.getComputedStyle(b).visibility === "visible" && b.getBoundingClientRect().top < innerHeight - 20;
      const copia = [...document.querySelectorAll("body > nav")].some((x) => ve(x, window));
      s = `${N.visivel ? "app:" + N.tela : "pagina:" + w.location.pathname.split("/").pop() + (d.querySelector(".folha.aberta") ? "+folha" : "")}|${ve(b, w) || copia ? "barra" : "SEM"}`; void r;
    } catch (e) { s = "?" + e.message; }
    if (s !== ult) N.linha.push([Math.round(performance.now()), ult = s]); requestAnimationFrame(olhar);
  };
  addEventListener("DOMContentLoaded", () => requestAnimationFrame(olhar));
};
const partes = process.argv.slice(2), parte = (k) => !partes.length || partes.includes(k);
const A = await navegador({ mobile: true, rede: true }); await A.ctx.addInitScript(app, { uid: U.ana });
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
const fs = await import("fs"), req = (await import("module")).createRequire(new URL("../functions/", import.meta.url).pathname), { initializeApp } = req("firebase-admin/app"), { getFirestore, Timestamp } = req("firebase-admin/firestore"); initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
await db.doc("usuarios/" + U.ana).set({ verificado: true, duoCapa: "gaveta" }, { merge: true });
await db.doc("perfis_publicos/" + U.ana).set({ verificado: true, duoCapa: "gaveta" }, { merge: true });
// Fotos do duo e vídeos do perfil: do Storage (STORAGE=1), demorando como no celular; conta quantas vezes cada um é pedido.
const pedidos = []; const ST = "http://127.0.0.1:9199/v0/b/helpfloripa-61e0d.firebasestorage.app/o/";
if (parte("duo") && process.env.STORAGE === "1") {
  for (let i = 0; i < 4; i++) await db.doc("diario/nav_f" + i).set({ autorId: U.bruno, nome: "Bruno", texto: "Foto", mediaUrl: ST + "foto" + i + "?alt=media", mediaTipo: "imagem", criadoEm: Timestamp.fromMillis(Date.now() - i * 1e6) });
  for (let i = 0; i < 2; i++) await db.doc("diario/nav_v" + i).set({ autorId: U.ana, nome: "Ana", texto: "", mediaUrl: ST + "video" + i + "?alt=media", mediaTipo: "video", criadoEm: Timestamp.fromMillis(Date.now() - i * 1e6) });
  const foto = Buffer.from(JSON.parse(fs.readFileSync("saida/fotos-diario.json", "utf8"))[0].split(",")[1], "base64"), video = fs.readFileSync("saida/nav-video.webm");
  await A.ctx.route(/9199\/v0\/b\/[^/]+\/o\/(foto|video)/, async (r) => {
    const u = r.request().url(), v = /o\/video/.test(u); pedidos.push(u.match(/o\/(\w+)/)[1]); await espera(500); const cors = { "access-control-allow-origin": "*", "accept-ranges": "bytes" };
    const g = v && /bytes=(\d+)-(\d*)/.exec(r.request().headers().range || ""); if (g) { const a = +g[1], b = g[2] ? +g[2] : video.length - 1; return r.fulfill({ status: 206, headers: { ...cors, "content-range": `bytes ${a}-${b}/${video.length}` }, contentType: "video/webm", body: video.subarray(a, b + 1) }); }
    r.fulfill({ headers: cors, contentType: v ? "video/webm" : "image/jpeg", body: v ? video : foto });
  });
}
// Internet de celular: cada página demora a chegar.
await A.ctx.route(/\/(usuarios|configuracoes|social|negocios|alertas|presentes)\.html/, async (r) => { await espera(350); r.fallback(); });
const p = await entrar(A.ctx, "ana", "feed.html"), erros = []; p.on("pageerror", (e) => erros.push(e.message));
const n = (f, a) => p.evaluate(f, a), tela = () => n(() => (window.__n.visivel ? window.__n.tela : ""));
/** Como o TelasPlugin.botao: um toque de verdade no meio da página e, junto, o pedido. */
const tocar = async (nome) => {
  const o = await n((nome) => { const N = window.__n, t = N.telas[N.tela]; for (const [b, x] of [...t.ordem.flatMap((l) => l[2].map(([, , i]) => [i, t.b[i]])), ["topo", t.topo]]) for (const c of x?.l || []) if (c[0] === "b" && c[7].startsWith(nome)) return { acao: "toque", b, n: c[6], nome: c[7], y: 0 }; return null; }, nome);
  if (!o) return false; const v = p.viewportSize(); await Promise.all([p.touchscreen.tap(v.width / 2, v.height / 2), n((o) => window.__hfTelasApp(o), o)]); return true;
};
const desde = () => n(() => { const N = window.__n; N.linha = N.linha.slice(-1); }), linha = () => n(() => window.__n.linha.map((x) => x.join(" ")));
const url = () => n(() => (document.querySelector(".hf-quadro.pagina-cima.por-cima") || document.querySelector(".hf-quadro.ativo")).contentWindow.location.href.split("/").pop());
const pronta = (re) => esperar(() => n((re) => { const w = (document.querySelector(".hf-quadro.pagina-cima.por-cima") || document.querySelector(".hf-quadro.ativo")).contentWindow; return new RegExp(re).test(w.location.href) && w.__hfTelaPronta === true; }, re), 25000);
const semSumir = async (t) => { const l = await linha(); ok(!l.some((x) => x.includes("SEM")), t + ": a barra fica" + (l.some((x) => x.includes("SEM")) ? "\n      " + l.join("\n      ") : "")); return l; };

await n(() => window.__hfShell.ir("perfil")); ok(await esperar(async () => await tela() === "perfil", 30000), "Perfil na tela do app"); await espera(1200);
await n(() => { for (const f of document.querySelectorAll("iframe")) if (!/usuarios/.test(f.contentWindow.location.href)) f.contentWindow.location.replace("about:blank"); }); await espera(400);
if (parte("diario")) {
// 1. Meu diário → Conexões: fica no Meu diário
await desde(); ok(await tocar("Meu diário") && await pronta("social") && await esperar(async () => await tela() === "social"), "Meu diário"); await espera(1500); await semSumir("Perfil → Meu diário");
await tocar("Conexões"); await espera(500); await tocar("Conexões"); await espera(1500);
ok(/social\.html\?aba=conexoes/.test(await url()) && await tela() === "social", "Conexões não abre o perfil de ninguém (" + await url() + ")");
// 2. voltar e Configurações
if (!/social/.test(await url())) { await n((u) => { (document.querySelector(".hf-quadro.pagina-cima.por-cima") || document.querySelector(".hf-quadro.ativo")).contentWindow.location.href = u; }, "social.html"); await pronta("social"); await espera(1500); }
await desde(); await tocar("Voltar ao perfil"); await pronta("usuarios"); await espera(1200); await semSumir("Meu diário → Perfil");
}
if (parte("config")) {
await desde(); await tocar("Configurações"); await pronta("configuracoes"); await esperar(async () => await tela() === "config"); await espera(1000); await semSumir("Perfil → Configurações (1ª vez)");
ok(await n(() => { const d = (document.querySelector(".hf-quadro.pagina-cima.por-cima") || document.querySelector(".hf-quadro.ativo")).contentWindow.document; return d.getElementById("cfgSelo").getBoundingClientRect().width > 10; }), "selo de verificado ao lado do nome");
ok(await n(() => { const t = window.__n.telas.config; return t.ordem.flatMap((l) => l[2]).some(([, , i]) => JSON.stringify(t.b[i].l).includes("Editar perfil")); }), "Configurações desenhada");
// 3. cada botão das Configurações
const abre = async (nome, volta) => {
  await desde(); if (!(await tocar(nome))) { ok(false, nome + ": não achei"); return; } await espera(1500); const l = await linha();
  const ruim = l.slice(1).filter((x) => /app:perfil|pagina:usuarios/.test(x)); ok(!ruim.length, `${nome}: não passa pelo Perfil` + (ruim.length ? "\n      " + l.join("\n      ") : "")); console.log("      ", l.slice(1).join(" → "), "|", await url()); await volta(); await espera(900);
};
const quadro = (sel) => n((sel) => { const w = (document.querySelector(".hf-quadro.pagina-cima.por-cima") || document.querySelector(".hf-quadro.ativo")).contentWindow; if (sel) w.document.querySelector(sel)?.click(); else w.history.back(); }, sel);
for (const k of ["Dados da conta", "Senha e e-mail", "Privacidade", "Notificações", "Aparência", "Publicações e Flash"]) await abre(k, () => quadro(".topo [data-voltar]"));
await abre("Armazenamento e dados", () => quadro(".folha.aberta [data-fechar]"));
await abre("Editar perfil", () => quadro(".folha.aberta [data-fechar]"));
for (const k of ["Meu diário", "Help e alertas", "Meus negócios", "Presentes"]) await abre(k, async () => { await n(() => { (document.querySelector(".hf-quadro.pagina-cima.por-cima") || document.querySelector(".hf-quadro.ativo")).contentWindow.location.href = "configuracoes.html"; }); await pronta("configuracoes"); await esperar(async () => await tela() === "config"); });
}
if (parte("duo") && process.env.STORAGE === "1") {
const q = () => p.frames().find((f) => /usuarios\.html/.test(f.url()));
const capas = () => q().evaluate(() => [...document.querySelectorAll("#gradePosts video")].filter((v) => /o\/video[01]\?/.test(v.src)).map((v) => v.poster.startsWith("data:image/jpeg")));
ok(await esperar(async () => { const c = await capas(); return c.length === 2 && c.every(Boolean); }, 15000), "vídeos antigos ganham a capa"); console.log("       pedidos na 1ª vez:", pedidos.filter((x) => /video/.test(x)).length);
await espera(3500); // as fotos do duo já foram pedidas por trás
const abrirDuo = async () => { const t = await q().evaluate(async () => { const t0 = performance.now(); document.querySelector("#meuPerfil .pf-rosa").click(); while (performance.now() - t0 < 6000) { const l = [...document.querySelectorAll(".dp-fotos img")]; if (l.length === 4 && l.every((i) => i.complete && i.naturalWidth)) return Math.round(performance.now() - t0); await new Promise((r) => setTimeout(r, 20)); } return -1; }); await q().evaluate(() => document.querySelector(".dp-x").click()); await espera(500); return t; };
const t1 = await abrirDuo(); ok(t1 >= 0 && t1 < 450, `fotos do duo na 1ª vez: ${t1} ms`);
pedidos.length = 0; await q().evaluate(() => location.reload()); await espera(800); await pronta("usuarios");
ok(await esperar(async () => { const c = await capas(); return c.length === 2 && c.every(Boolean); }, 6000) && !pedidos.some((x) => /video/.test(x)), "abrindo de novo, a capa já está no aparelho (vídeo não baixa: " + pedidos.join() + ")");
await esperar(() => q().evaluate(() => !!document.querySelector("#meuPerfil .pf-rosa"))); const t2 = await abrirDuo(); ok(t2 >= 0 && t2 < 1200, `fotos do duo abrindo de novo: ${t2} ms`);
// perfil de outra pessoa: Seguir e Mensagem antes das publicações
await q().evaluate((u) => { location.href = "usuarios.html?perfil=" + u; }, U.bruno); ok(await esperar(() => q().evaluate(() => /Mensagem/.test(document.querySelector("#ppCabecalho [data-el=acoes]").textContent))), "perfil do duo com Seguir e Mensagem");
ok(await esperar(() => q().evaluate(() => /^\d+$/.test(document.querySelector("#ppCabecalho [data-stat=posts] .num").textContent) && document.querySelectorAll("#ppGrade .tile").length >= 4)), "e as publicações");
await q().evaluate(() => document.querySelector("#folhaPerfil [data-fechar]").click());
}
ok(!erros.length, "nenhum erro na página" + (erros.length ? ": " + erros[0] : ""));
for (const c of ["nav_f0", "nav_f1", "nav_f2", "nav_f3", "nav_v0", "nav_v1"]) await db.doc("diario/" + c).delete();
process.exit();
