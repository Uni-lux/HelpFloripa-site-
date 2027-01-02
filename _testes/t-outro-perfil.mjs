// Perfil de outra pessoa como página (27/12/2026): no lugar do seu, com a barra de baixo, menu enxuto, "Seguido por", redes | negócios na mesma linha,
// e desenhado pelo app (telas-nativas.js: tela "outro"), assim como o Meu diário dela ("socialoutra").
// Uso: ./emulador.sh && node servidor-csp.mjs && node seed.mjs && node dados-perfil.mjs && node dados-diario.mjs && node t-outro-perfil.mjs pagina | app [360] [claro]
import fs from "fs";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
initializeApp({ projectId: "demo-hf" }); const db = getFirestore(), T = Timestamp.now();
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const esperar = async (fn, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await Promise.resolve().then(fn).catch(() => false)) return true; await espera(80); } return false; };
const MODO = process.argv[2] || "pagina", CLARO = process.argv.includes("claro"), W = process.argv.includes("360") ? 360 : 390, erros = [];
// Uma pessoa só deste teste, com 5 negócios e 4 redes; quem a Ana segue também segue ela.
const X = "opx1", TIPOS = ["servicos", "delivery", "lojinha", "imoveis", "saude"];
await db.doc("perfis_publicos/" + X).set({ uid: X, nome: "Olivia Prado Exemplo", nickname: "oliviaprado", cidade: "Florianópolis", uf: "SC", bio: "Fotografia e arte", verificado: true });
const redes = { instagram: "olivia", whatsapp: "5548999990000", email: "o@x.com", tiktok: "olivia" };
for (const [t, valor] of Object.entries(redes)) await db.doc(`contatos_perfil/${X}_${t}`).set({ uid: X, tipo: t, valor, ver: "todos", em: T });
await db.doc("pref_publicas/" + X).set({ redes: Object.keys(redes) });
await db.doc("planos/" + X).set({ plano: "premium", ate: Timestamp.fromMillis(Date.now() + 30 * 864e5), meses: 1 });
for (const t of TIPOS) await db.doc(`negocios/${X}_${t}`).set({ donoId: X, tipo: t, nome: "Olivia " + t, ativo: true, atualizadoEm: T, criadoEm: T });
for (let i = 0; i < 24; i++) await db.doc("diario/opx_" + i).set({ autorId: X, nome: "Olivia", fotoPerfil: "", texto: "Trabalho da Olivia " + i, mediaUrl: "", mediaTipo: "", criadoEm: Timestamp.fromMillis(Date.now() - (i + 30) * 864e5) });
const seg = (a, b) => db.doc(`relacoes/${a}_${b}`).set({ tipo: "seguir", seguidorId: a, alvoId: b, criadoEm: T });
await seg(X, U.ana); await seg(U.bruno, X); await seg(U.ana, U.bruno); await db.doc(`relacoes/${U.ana}_${X}`).delete();
await db.doc(`relacoes/${U.carla || U.dani}_${X}`).delete().catch(() => {});
const limpar = async () => { for (const c of ["diario", "negocios", "relacoes", "contatos_perfil", "perfis_publicos", "pref_publicas", "planos"]) for (const d of (await db.collection(c).get()).docs) if (/opx/.test(d.id)) await d.ref.delete(); };

if (MODO === "pagina") {
  const A = await navegador({ mobile: true }); const p = await entrar(A.ctx, "ana", "usuarios.html"); p.on("pageerror", (e) => erros.push(e.message)); await p.setViewportSize({ width: W, height: 800 });
  await p.waitForSelector("#gradePosts .tile", { timeout: 25000 }); await espera(800);
  await p.evaluate(() => scrollTo(0, 120)); const y = await p.evaluate(() => scrollY);
  await p.evaluate(() => { const a = document.createElement("button"); a.id = "irX"; document.body.appendChild(a); });
  const abrir = () => p.evaluate((u) => window.__hfPerfilCima.abrir(u, () => {}), X);
  await abrir(); await p.waitForSelector("#ppGrade .tile:not(.pp-esq)", { timeout: 15000 }); await espera(1500);
  const r = await p.evaluate(() => { const q = (s) => document.querySelector(s), c = q("#ppCabecalho"); return { fixo: getComputedStyle(q("#folhaPerfil")).position, meu: q("main").getClientRects().length, barra: q("#barraRede").getBoundingClientRect().height, rola: document.scrollingElement.scrollHeight > innerHeight + 200, travado: document.body.classList.contains("travado"),
    segue: /Segue você/.test(c.textContent), comuns: c.querySelector(".pf-comuns")?.textContent, seguir: c.querySelector("[data-seguir]")?.textContent, largo: document.documentElement.scrollWidth <= innerWidth,
    vis: [...c.querySelectorAll(".pf-negs .vinculo")].filter((x) => !x.hidden).length, tot: c.querySelectorAll(".pf-negs .vinculo").length, mais: c.querySelector(".pf-neg-n")?.textContent, tit: c.querySelector(".pf-negs-t")?.textContent,
    linha: Math.abs(c.querySelector(".pf-link").getBoundingClientRect().bottom - c.querySelector(".pf-negs .vinculo .avatar").getBoundingClientRect().bottom), dentro: c.querySelector(".pf-negs .vinculos").lastElementChild.getBoundingClientRect().right <= c.querySelector(".pf-contato").getBoundingClientRect().right + 1 }; });
  ok(r.fixo === "static" && r.rola && !r.travado, "é a página que rola, não uma janela por cima"); ok(r.meu === 0, "o seu perfil sai da tela"); ok(r.barra > 40, "com a barra de baixo"); ok(r.largo, "sem passar da largura");
  ok(!r.segue && r.seguir === "Seguir de volta", "“Seguir de volta” no botão (sem a etiqueta “Segue você”)"); ok(/Seguido por Bruno/.test(r.comuns || ""), "“Seguido por”: " + r.comuns);
  ok(r.tit === "Negócios" && r.tot === 5 && r.vis >= 1 && r.vis < 5 && r.mais === "+" + (5 - r.vis), `negócios pequenos: ${r.vis} e ${r.mais}`); ok(r.linha < 1.5 && r.dentro, "alinhados com as redes, dentro do cartão");
  await p.screenshot({ path: `saida/op-pagina-${W}.png` });
  await p.click("#ppCabecalho .pf-neg-n"); await espera(500); ok(await p.locator("#opcoesCorpo button").count() === 5, "+N abre a lista com os 5"); await p.keyboard.press("Escape"); await espera(500);
  await p.click("#ppCabecalho [aria-label='Mais opções']"); await espera(500);
  const menu = await p.evaluate(() => ({ l: [...document.querySelectorAll("#opcoesCorpo button")].map((b) => b.textContent), sub: document.querySelectorAll("#opcoesCorpo small").length }));
  ok(menu.sub === 0 && ["Adicionar às conexões", "Ver o diário", "Enviar um presente", "Silenciar", "Restringir", "Remover seguidor", "Denunciar", "Bloquear"].every((x) => menu.l.includes(x)), "⋯ enxuto, sem explicações"); await p.keyboard.press("Escape"); await espera(500);
  await p.click("#ppCabecalho [data-seguir]"); ok(await esperar(() => p.evaluate(() => document.querySelector("#ppCabecalho [data-seguir]").textContent === "Seguindo" && document.querySelector("#ppCabecalho [data-stat=seguidores] .num").textContent === "2")), "seguir: o botão e o número mudam");
  await p.click("#ppCabecalho [data-seguir]"); await espera(500); ok(await p.evaluate(() => [...document.querySelectorAll("#opcoesCorpo button")].map((b) => b.textContent).join()) === "Silenciar,Restringir,Deixar de seguir", "tocar em Seguindo pergunta o que fazer");
  await p.locator("#opcoesCorpo button", { hasText: "Deixar de seguir" }).click(); ok(await esperar(() => p.evaluate(() => document.querySelector("#ppCabecalho [data-seguir]").textContent === "Seguir de volta" && document.querySelector("#ppCabecalho [data-stat=seguidores] .num").textContent === "1")), "deixar de seguir");
  await p.click("#ppCabecalho .pf-comuns button"); await espera(1500); ok(await p.evaluate(() => document.querySelector(".rel-chip.ativo span")?.textContent === "Quem você segue"), "“Seguido por” abre a lista já filtrada"); await p.keyboard.press("Escape"); await espera(500);
  // Abas: não viram passos
  await p.click("#abasOutro [data-aba=repub]"); ok(await esperar(() => p.evaluate(() => /Nada republicado ainda/.test(document.querySelector("#ppGrade").textContent))), "aba vazia numa linha só");
  await p.evaluate(() => history.back()); ok(await esperar(() => p.evaluate(() => !document.querySelector("#folhaPerfil.aberta") && document.querySelector("main").getClientRects().length > 0)), "um voltar sai do perfil");
  ok(Math.abs(await p.evaluate(() => scrollY) - y) < 3, "e o seu volta na mesma rolagem"); await espera(500);
  await abrir(); await espera(1200); await p.evaluate(() => document.querySelector("#barraRede [data-barra=perfil]").click()); ok(await esperar(() => p.evaluate(() => !document.querySelector("#folhaPerfil.aberta") && document.querySelector("main").getClientRects().length > 0 && /usuarios\.html$/.test(location.href))), "“Perfil” na barra vai para o seu");
  // Sem internet: não diz que nunca publicou
  await db.doc("perfis_publicos/opx2").set({ uid: "opx2", nome: "Pessoa Offline", nickname: "pofline" }); await p.evaluate(() => new Promise((ok) => { import("./rede.js?v=" + [...document.querySelectorAll("script")].length).catch(() => {}); ok(); }));
  await p.evaluate((u) => window.__hfPerfilCima.abrir(u, () => {}), "opx2"); ok(await esperar(() => p.evaluate(() => /Nenhuma publicação ainda/.test(document.querySelector("#ppGrade").textContent)), 15000), "sem publicações: uma linha");
  ok(!erros.length, "sem erro na página " + erros.join(" | ")); await A.browser.close();
} else {
  const app = ({ uid, claro }) => {
    localStorage.setItem("hf-msgs-nativa", "1"); localStorage.setItem("hf-chat-config", JSON.stringify({ tema: claro ? "claro" : "escuro" }));
    if (window.top !== window) { window.HFNativo = window.top.HFNativo; return; }
    const N = window.__n = { m: [], mostrar: [], tela: "", t: {} };
    window.HFNativo = { telaLado() {}, msgLado() {} };
    window.Capacitor = { isNativePlatform: () => true, Plugins: { MensagensNativas: { preparar: async () => { throw new Error("fora"); }, esconder: async () => {}, mostrar: async () => {}, estado: async () => {}, desligar: async () => {} },
      TelasNativas: { transparente: async () => {}, vidro: async () => {}, preparar: async () => ({ ok: true, copia: false, v: 4 }),
        receber: async ({ m }) => { m = JSON.parse(JSON.stringify(m)); N.m.push(m); const t = N.t[m.tela] ||= { b: {}, ordem: [] }; Object.assign(t.b, m.b || {}); for (const k of ["ordem", "topo", "fundo", "w"]) if (m[k] !== undefined) t[k] = m[k]; if (m.ir !== undefined) t.ir = m.ir; },
        mostrar: async (o) => { N.mostrar.push(o); N.tela = o.tela; }, esconder: async () => { N.tela = ""; }, desligar: async () => { N.tela = ""; } } } };
  };
  const A = await navegador({ mobile: true, rede: true }); await A.ctx.addInitScript(app, { uid: U.ana, claro: CLARO });
  await A.ctx.route(/\/(mural|mensagens)\.html/, (r) => r.fulfill({ contentType: "text/html", body: "<title>x</title>" }));
  const p = await entrar(A.ctx, "ana", "feed.html"); p.on("pageerror", (e) => erros.push(e.message)); await p.setViewportSize({ width: W, height: 760 });
  const n = (f, a) => p.evaluate(f, a), u = () => p.frame({ url: /usuarios\.html/ }), tela = (t, ms = 9000) => esperar(async () => (await n(() => window.__n.tela)) === t, ms);
  const texto = (t) => n((t) => { const T = window.__n.t[t]; if (!T) return ""; const r = [T.topo]; for (const l of T.ordem) for (const [, , i] of l[2]) r.push(T.b[i]); return r.filter(Boolean).flatMap((x) => x.l.filter((y) => y[0] === "t").map((y) => y[5])).join(" ¦ "); }, t);
  const tocar = (t, nome) => n(([t, nome]) => { const T = window.__n.t[t], r = [["topo", T.topo], ...T.ordem.flatMap((l) => l[2].map(([, , i]) => [i, T.b[i]]))]; for (const [b, x] of r) for (const c of x?.l || []) if (c[0] === "b" && c[7].startsWith(nome)) { window.__hfTelasApp({ acao: "toque", b, n: c[6], nome: c[7], y: 0 }); return true; } return false; }, [t, nome]);
  ok(await tela("diario", 30000), "o Diário é desenhado pelo app"); ok(await esperar(() => u().evaluate(() => window.__hfPerfilCima?.pronta === true), 25000), "o quadro do Perfil está pronto");
  const vistas = () => n(() => window.__n.mostrar.length); let v0 = await vistas();
  await n((x) => { window.__hfShell.abrirPerfil(x, null); }, X); ok(await tela("outro"), "abrir alguém do Diário: a tela é a do app"); await espera(2500);
  ok(await n((v) => window.__n.mostrar.slice(v).every((o) => o.tela !== "perfil"), v0), "o seu perfil não aparece no meio");
  const t1 = await texto("outro"); ok(/oliviaprado/.test(t1) && /Olivia Prado/.test(t1) && /Seguir de volta/.test(t1) && /Seguido por/.test(t1) && /Negócios/.test(t1) && /Olivia 0/.test(t1), "nome, botões, “Seguido por”, negócios e publicações no desenho" + (process.env.V ? t1 : ""));
  const modelo = await n(() => { const T = window.__n.t.outro; return { w: T.w, fundo: T.fundo, topo: T.topo, ordem: T.ordem, b: T.b }; }); modelo.escuro = !CLARO; fs.writeFileSync(`saida/outro-modelo${CLARO ? "-claro" : ""}.json`, JSON.stringify(modelo));
  ok(await tocar("outro", "Mais opções") && await esperar(() => n(() => window.__n.m.findLast((m) => m.menu)?.s[0].l.some((x) => x.r === "Bloquear"))), "⋯ abre o menu do app");
  ok(await tocar("outro", "Seguir de volta") && await esperar(async () => /Seguindo/.test(await texto("outro"))), "seguir pela tela do app");
  ok(await tocar("outro", "Vídeos") && await esperar(async () => /Nenhum vídeo ainda/.test(await texto("outro"))), "trocar de aba"); await tocar("outro", "Publicações");
  // Outra pessoa na mesma tela: nada da anterior.
  await u().evaluate((x) => window.__hfPerfilCima && document.querySelector("#folhaPerfil") && window.dispatchEvent(new Event("x")), 1);
  await n(() => history.back()); ok(await tela("diario"), "voltar: o Diário do app"); await espera(700);
  await n(() => { window.__n.antes = window.__n.m.length; }); await n((x) => { window.__hfShell.abrirPerfil(x, null); }, U.bruno); ok(await tela("outro"), "abrir outra pessoa"); 
  const t2 = await texto("outro"); ok(!/Olivia|oliviaprado/.test(t2), "sem nada da pessoa anterior"); ok(await n(() => window.__n.m.slice(window.__n.antes).some((m) => m.tela === "outro" && m.ir === 0)), "começa do alto");
  ok(await esperar(async () => /Bruno/.test(await texto("outro"))), "é o perfil do Bruno"); await espera(1500);
  // O Diário dela por cima, também do app.
  await u().evaluate((x) => window.__hfIrPagina("social.html?uid=" + x), U.bruno); ok(await tela("socialoutra", 25000), "o Diário dela também é do app" + (process.env.V ? JSON.stringify(await n(() => [window.__n.tela, Object.keys(window.__n.t), [...document.querySelectorAll("iframe")].map((f) => f.contentWindow.location.href + " " + f.contentWindow.__hfTelaPronta + " " + f.className)])) : "")); await espera(1200); ok(/Diário de Bruno/.test(await texto("socialoutra")), "com o nome dela");
  await n(() => history.back()); ok(await tela("outro"), "voltar: o perfil dela, como estava"); await espera(800);
  await n(() => window.__hfShell.ir("perfil")); ok(await tela("perfil", 12000), "Perfil na barra: o seu"); await espera(600); ok(/Ana/.test(await texto("perfil")) && !await u().evaluate(() => document.documentElement.classList.contains("hf-outro-perfil")), "e é o seu mesmo");
  // Do seu perfil para outra pessoa e de volta
  await u().evaluate((x) => window.__hfPerfilCima.abrir(x, () => {}), X); ok(await tela("outro") && await esperar(async () => /Olivia/.test(await texto("outro"))), "do seu perfil para outra pessoa"); await espera(800);
  await n(() => history.back()); ok(await tela("perfil"), "voltar: o seu"); ok(!erros.length, "sem erro na página " + erros.join(" | ")); await A.browser.close();
}
await limpar(); process.exit();
