// Prints e vídeo do dono (26/12/2026): o "+" do "Seu flash" no app, a câmera que vai direto para o editor (e o X que volta para ela) e a mensagem respondida.
// Uso: FUNCOES=1 ./emulador.sh + node servidor-csp.mjs → node seed.mjs → node t-flash-direto.mjs [mais|volta|citacao]
//   As partes podem rodar juntas.
import { navegador, entrar, garantirImagem, BASE, USUARIOS as U } from "./nav.mjs";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore"; import { readFileSync } from "node:fs";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085"; initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
let ruins = 0; const ok = (c, m) => { if (!c) ruins++; console.log(c ? "  ✔" : "  ✘", m); };
const esperar = async (fn, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await Promise.resolve().then(fn).catch(() => false)) return true; await new Promise((r) => setTimeout(r, 100)); } return false; };
const F = { nome: "f.png", mime: "image/png", b64: readFileSync(garantirImagem("saida/fd-foto.png", 720, 1280)).toString("base64") };
const app = ([foto, telas]) => {
  localStorage.setItem("hf-msgs-nativa", telas ? "1" : "0"); if (window.top !== window) { window.HFNativo = window.top.HFNativo; return; }
  const T = {}, N = window.__n = { T, visivel: "", pedidos: [], pronto: 0, fila: [] }; let agora = null; window.HFNativo = { telaLado: () => {}, msgLado: () => {} };
  const P = {
    Criar: { async abrir(o) { N.pedidos.push(o); const r = N.fila.shift(); if (!r) return { cancelado: true }; agora = foto; return { modo: "flash", id: "123e4567-e89b-12d3-a456-426614174000" }; }, async pronto() { N.pronto++; } },
    Recebido: { async info() { if (!agora) throw new Error("nao-existe"); return { texto: "", itens: [{ nome: foto.nome, mime: foto.mime, tam: atob(foto.b64).length }] }; }, async ler({ pos, tam }) { return { dados: btoa(atob(foto.b64).slice(pos, pos + tam)) }; }, async apagar() { agora = null; } }
  };
  if (telas) Object.assign(P, { MensagensNativas: { preparar: async () => { throw new Error("fora"); }, esconder: async () => {}, mostrar: async () => {}, estado: async () => {}, desligar: async () => {} },
    TelasNativas: { preparar: async () => ({ ok: true, copia: false, v: 4 }), transparente: async () => {}, vidro: async () => {}, mostrar: async (o) => { N.visivel = o.tela; }, esconder: async () => { N.visivel = ""; }, desligar: async () => { N.visivel = ""; },
      receber: async ({ m }) => { m = JSON.parse(JSON.stringify(m)); const t = T[m.tela] ||= { b: {}, ordem: [] }; if (!("aviso" in m)) Object.assign(t.b, m.b || {}); if ("ordem" in m) t.ordem = m.ordem; } } });
  window.Capacitor = { isNativePlatform: () => true, isPluginAvailable: (n) => n in P, Plugins: P };
};
const abrir = async (pagina, telas) => {
  const { browser, ctx } = await navegador({ mobile: true, rede: telas }); await ctx.addInitScript(app, [F, telas]);
  if (telas) await ctx.route(/\/(mural|mensagens|usuarios)\.html/, (r) => r.fulfill({ contentType: "text/html", body: "<title>x</title>" })); // o Firebase de teste trava com as 4 abas
  const p = await entrar(ctx, "ana", pagina); p.erros = []; p.on("pageerror", (e) => p.erros.push(e.message)); return { browser, p };
};
const partes = {
  async mais() {
    const s = db.doc("stories/fdmeu"); await s.set({ autorId: U.ana, nome: "Ana", foto: "", tipo: "imagem", midia: "data:image/png;base64," + F.b64.slice(0, 0) + F.b64, publico: "todos", restrito: false, criadoEm: Timestamp.now(), expiraEm: Timestamp.fromMillis(Date.now() + 864e5) });
    const { browser, p } = await abrir("feed.html", true), q = () => p.frame({ url: /feed\.html/ });
    ok(await esperar(() => p.evaluate(() => window.__n.visivel === "diario"), 40000), "Diário desenhado pelo app"); ok(await esperar(() => q().evaluate(() => !!document.querySelector(".story-circ.meu.tem"))), "a pessoa já tem um flash no ar");
    await p.waitForTimeout(1500);
    // O app diz qual botão e em que ponto dele o dedo tocou (0 a 1).
    const toque = async (onde) => {
      const f = await q().evaluate((o) => { const b = document.querySelector(".story-circ.meu"), r = b.getBoundingClientRect(), a = b.querySelector(o).getBoundingClientRect(); return [(a.left + a.width / 2 - r.left) / r.width, (a.top + a.height / 2 - r.top) / r.height]; }, onde);
      const a = await p.evaluate(() => { const T = window.__n.T.diario; for (const l of T.ordem) for (const [, , i] of l[2]) for (const c of T.b[i]?.l || []) if (c[0] === "b" && /^Seu flash/.test(c[7])) return { b: i, n: c[6], nome: c[7] }; return null; });
      if (!a) throw new Error("botão não achado"); await p.evaluate((o) => window.__hfTelasApp(o), { acao: "toque", ...a, fx: f[0], fy: f[1] }); await p.waitForTimeout(1200);
    };
    await toque(".mais"); ok(await p.evaluate(() => window.__n.pedidos.length === 1 && window.__n.pedidos[0].modo === "flash" && window.__n.pedidos[0].camera === true), "o “+” abre a câmera"); ok(await q().locator(".story-visor").count() === 0, "e não o flash que já está no ar");
    await toque(".avatar"); ok(await q().locator(".story-visor").count() === 1 && await p.evaluate(() => window.__n.pedidos.length === 1), "a foto abre o flash que está no ar");
    ok(!p.erros.length, "sem erro " + p.erros.join("|")); await browser.close(); await s.delete();
  },
  async volta() {
    const { browser, p } = await abrir("feed.html", false); await p.waitForFunction(() => !!window.__hfAbrirFlash, null, { timeout: 25000 });
    const n = () => p.evaluate(() => ({ p: window.__n.pedidos.length, pronto: window.__n.pronto })), criar = async () => { await p.evaluate(() => { window.__n.fila.push(1); return window.__hfAbrirFlash(); }); await p.waitForSelector(".flash-criar .flash-foto", { timeout: 15000 }); await p.waitForTimeout(500); };
    await criar(); ok((await n()).pronto >= 1, "sem o editor do app, a página avisa que já pode tirar a foto da frente");
    await p.locator(".flash-criar [aria-label='Fechar']").first().click(); await p.waitForTimeout(900);
    ok((await n()).p === 2 && await p.locator(".flash-criar").count() === 0 && await p.locator(".folha.aberta").count() === 0, "foto sem nada feito: o X volta para a câmera, sem pergunta");
    await criar(); await p.goBack(); await p.waitForTimeout(1200); ok((await n()).p === 4 && await p.locator(".flash-criar").count() === 0, "o voltar do celular também");
    await criar(); await p.locator(".flash-legenda input, .flash-criar input[placeholder*='legenda' i]").first().fill("Oi"); await p.locator(".flash-criar [aria-label='Fechar']").first().click(); await p.waitForTimeout(700);
    ok(await p.locator(".folha.aberta", { hasText: "Sair do flash?" }).count() === 1 && (await n()).p === 5, "com algo feito, pergunta antes"); await p.locator(".folha.aberta button", { hasText: "Descartar" }).click(); await p.waitForTimeout(800);
    ok((await n()).p === 5 && await p.locator(".flash-criar").count() === 0, "Descartar volta ao Diário"); ok(!p.erros.length, "sem erro " + p.erros.join("|")); await browser.close();
  },
  async citacao() {
    const conv = [U.ana, U.bruno].sort().join("_"), ms = db.collection(`conversas/${conv}/mensagens`), t = Date.now(), ids = []; const bruno = (await db.doc(`perfis_publicos/${U.bruno}`).get()).data().nome;
    await db.doc(`perfis_publicos/${U.bruno}`).update({ nome: "Bruno suelane da Silva Reparos" });
    const poe = async (id, quem, texto, seg, resposta) => { ids.push(id); await ms.doc(id).set({ remetenteId: quem, texto, criadoEm: Timestamp.fromMillis(t - 60000 + seg * 1000), ...(resposta ? { resposta } : {}) }); };
    await poe("fdq1", U.bruno, "pediu para atualizar", 1); await poe("fdq2", U.ana, "Sim, mas aí só vai as atualizações mais leves", 2, { id: "fdq1", texto: "pediu para atualizar", remetenteId: U.bruno }); await poe("fdq3", U.bruno, "Entendi", 3, { id: "fdq2", texto: "Sim", remetenteId: U.ana });
    await poe("fdq4", U.ana, "Ok", 4, { id: "fdq2", texto: "Sim", remetenteId: U.ana }); await poe("fdq5", U.bruno, "Vou ver", 5, { id: "fdq3", texto: "Entendi", remetenteId: U.bruno });
    try {
      for (const tema of ["escuro", "claro"]) {
        const { browser, ctx } = await navegador({ mobile: true }); await ctx.addInitScript((x) => localStorage.setItem("hf-chat-config", JSON.stringify({ tema: x })), tema); const p = await entrar(ctx, "ana", `mensagens.html?conversa=${conv}`); const erros = []; p.on("pageerror", (e) => erros.push(e.message));
        await p.waitForSelector(".linha-msg[data-id=fdq5] .citacao", { timeout: 25000 }); await p.waitForTimeout(1200); const c = (id) => p.locator(`.linha-msg[data-id=${id}] > .citacao`);
        ok((await c("fdq2").locator("strong").textContent()) === "Você respondeu a Bruno" && (await c("fdq3").locator("strong").textContent()) === "Bruno respondeu a você" && (await c("fdq4").locator("strong").textContent()) === "Você respondeu à sua mensagem" && (await c("fdq5").locator("strong").textContent()) === "Bruno respondeu à própria mensagem", `${tema}: quem respondeu a quem, só com o primeiro nome`);
        const g = await p.evaluate(() => { const r = (s) => document.querySelector(s).getBoundingClientRect(), a = r("[data-id=fdq2] .citacao span"), b = r("[data-id=fdq2] .bolha"), d = r("[data-id=fdq3] .citacao span"), e = r("[data-id=fdq3] .bolha"); return { cima: a.bottom <= b.top + 1 && d.bottom <= e.top + 1, dir: Math.abs(a.right - b.right) < 14, esq: Math.abs(d.left - e.left) < 14, largura: a.width < innerWidth * .76, vaza: document.scrollingElement.scrollWidth > innerWidth }; });
        ok(g.cima && g.dir && g.esq && g.largura && !g.vaza, `${tema}: em cima do balão, do mesmo lado ${JSON.stringify(g)}`);
        const luz = await c("fdq2").locator("span").evaluate((e) => { const n = (s) => { const l = s.match(/[\d.]+/g).slice(0, 3).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * l[0] + .7152 * l[1] + .0722 * l[2]; }, s = getComputedStyle(e), a = n(s.color), b = n(s.backgroundColor); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); }); ok(luz > 4.5, `${tema}: contraste do texto ${luz.toFixed(1)}`);
        await p.evaluate(() => document.querySelector("[data-id=fdq5]").scrollIntoView({ block: "end" })); await p.screenshot({ path: `saida/fd-citacao-${tema}.png` });
        await p.locator(".linha-msg[data-id=fdq1] .bolha").click({ button: "right" }); await p.waitForTimeout(500); const resp = p.locator("button:visible", { hasText: /^\s*Responder\s*$/ }).first(); if (await resp.count()) { await resp.click(); await p.waitForTimeout(500); ok((await p.locator("#respostaQuem").textContent()) === "Respondendo a Bruno", `${tema}: em cima do campo, “Respondendo a Bruno”`); await p.screenshot({ path: `saida/fd-respondendo-${tema}.png` }); } else ok(false, "Responder no menu");
        ok(!erros.length, "sem erro " + erros.join("|")); await browser.close();
      }
    } finally { await db.doc(`perfis_publicos/${U.bruno}`).update({ nome: bruno }); for (const i of ids) await ms.doc(i).delete(); }
  }
};
const quais = process.argv.slice(2); for (const [k, f] of Object.entries(partes)) if (!quais.length || quais.includes(k)) { console.log("—", k); try { await f(); } catch (e) { ok(false, `${k}: ${e.message.split("\n")[0]}`); } }
process.exit(ruins ? 1 : 0);
