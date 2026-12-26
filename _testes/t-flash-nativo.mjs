// O editor do Flash desenhado pelo app (26/12/2026): um app de mentira (plugin EditorFlash) recebe o que a página manda (flash-nativo.js) e devolve os
// gestos. Guarda saida/flash-modelo*.json para FlashNoAparelhoTest (Android).
// Uso: FUNCOES=1 ./emulador.sh + node servidor-csp.mjs → node seed.mjs → [STORAGE=1] node t-flash-nativo.mjs [foto|texto|painel|falha|lote|video]
//   Rodar uma parte por vez ("video" precisa de STORAGE=1).
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
import { initializeApp } from "firebase-admin/app"; import { getFirestore } from "firebase-admin/firestore";
import { execFileSync } from "node:child_process"; import { writeFileSync } from "node:fs";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
let ruins = 0; const ok = (c, m) => { if (!c) ruins++; console.log(c ? "  ✔" : "  ✘", m); };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
execFileSync("python3", ["-c", `from PIL import Image,ImageDraw
for n,(a,b) in enumerate([((40,110,160),(230,150,90)),((90,40,120),(240,200,120))]):
  im=Image.new("RGB",(900,1600));d=ImageDraw.Draw(im)
  for y in range(1600):
    k=y/1600;d.line([(0,y),(900,y)],fill=tuple(int(a[i]*(1-k)+b[i]*k) for i in range(3)))
  d.ellipse((300,420,600,720),fill=(250,230,180));d.polygon([(0,1600),(0,1150),(300,950),(560,1200),(900,1000),(900,1600)],fill=(30,60,70));im.save(f"saida/fl-foto{n}.jpg",quality=90)`]);
const app = (falha) => {
  if (window.top !== window) return; window.__m = []; window.__chamou = []; window.__estado = { e: {}, itens: [], im: {}, ca: {} };
  const P = { async abrir(o) { __chamou.push("abrir"); if (falha) throw new Error("versao"); window.__abriu = o; setTimeout(() => window.__fl({ acao: "medidas", x: 0, y: 0, w: innerWidth, h: Math.round(innerWidth * 16 / 9) }), 30); return { ok: true, v: 1 }; },
    async receber({ m }) { __m.push(m); const s = window.__estado; if (m.e) s.e = m.e; if (m.itens) s.itens = m.itens; if (m.foto) s.foto = m.foto; if (m.tr) s.tr = m.tr; Object.assign(s.im, m.im || {}); Object.assign(s.ca, m.ca || {}); if (m.aviso) (s.avisos ||= []).push(m.aviso); if (m.sug) s.sug = m.sug; if (m.usar) s.usar = m.usar; },
    async vidro({ sim }) { __chamou.push("vidro:" + sim); }, async fechar() { __chamou.push("fechar"); } };
  window.__fl = (o) => window.__hfFlashDoApp?.(o);
  window.Capacitor = { isNativePlatform: () => true, isPluginAvailable: (n) => n === "EditorFlash", Plugins: { EditorFlash: P } };
};
const abrir = async (falha = false) => { const { browser, ctx } = await navegador({ mobile: true }); await ctx.addInitScript(app, falha); const p = await entrar(ctx, "ana", "feed.html"); p.erros = []; p.on("pageerror", (e) => p.erros.push(e.message)); await p.waitForFunction(() => !!window.__hfAbrirFlash, null, { timeout: 20000 }); await p.evaluate(() => window.__hfAbrirFlash()); await p.waitForSelector(".flash-criar"); await p.waitForTimeout(700); return { browser, p }; };
const fl = async (p, o, t = 350) => { await p.evaluate((x) => window.__fl(x), o); await p.waitForTimeout(t); };
const est = (p) => p.evaluate(() => window.__estado);
const arquivo = async (p, fs, o = { acao: "botao", b: "galeria" }) => { await p.mouse.click(5, 5); const [f] = await Promise.all([p.waitForEvent("filechooser", { timeout: 9000 }), p.evaluate((x) => window.__fl(x), o)]); await f.setFiles(fs); await p.waitForTimeout(1300); };
const limpar = async () => { for (const s of (await db.collection("stories").where("autorId", "==", U.ana).get()).docs) await s.ref.delete(); };
const publicado = async () => { for (let i = 0; i < 30; i++) { const l = (await db.collection("stories").where("autorId", "==", U.ana).get()).docs.map((d) => d.data()); if (l.length) return l; await new Promise((r) => setTimeout(r, 500)); } return []; };

const partes = {
  async foto() {
    await limpar(); const { browser, p } = await abrir(); let s = await est(p);
    ok(s.e.modo === "foto" && s.e.com === "" && (await p.evaluate(() => __abriu.filtros.length === 10 && __abriu.letras.length === 6)), "abre no app, vazio");
    ok(await p.evaluate(() => +getComputedStyle(document.querySelector(".flash-topo")).opacity === 0), "os botões da página não aparecem por baixo");
    await arquivo(p, "saida/fl-foto0.jpg"); s = await est(p); ok(s.e.com === "foto" && s.foto?.u.startsWith("data:image/jpeg") && s.foto.w === 900 && s.e.pub[1] === 1, "a foto chega no app");
    await fl(p, { acao: "texto", i: "", t: "Bom dia @brunoreparos", l: 5, c: "#ffd60a", f: 2, a: "center", s: 0.09 }, 600); s = await est(p); const t = s.itens[0];
    ok(s.itens.length === 1 && t.tp === "tx" && t.tx.l === 5 && t.tx.f === 2 && s.im[t.i]?.startsWith("data:image/webp"), "texto escrito no app volta desenhado pela página"); ok(s.e.hist.d === "Adicionar texto" && s.e.arr === 1, "desfazer e número de menções");
    await fl(p, { acao: "mexeu", i: t.i, x: 0.4, y: 0.25, f: 1.5, r: 12 }); s = await est(p); ok(s.itens[0].x === 0.4 && s.itens[0].r === 12 && Math.abs(s.itens[0].tx.s - 0.135) < 0.001 && s.itens[0].v !== t.v, "arrastar, aumentar e girar"); ok(s.itens[0].mx < 2.3 && s.itens[0].mn < 1, "limites da pinça");
    await fl(p, { acao: "desfazer" }); s = await est(p); ok(s.itens[0].x === 0.5 && s.itens[0].r === 0 && s.e.hist.r === "Ajustar texto", "desfazer volta o texto no lugar"); await fl(p, { acao: "refazer" });
    await fl(p, { acao: "traco", m: "neon", c: "#ff3d7f", l: 0.02, p: [0.2, 0.6, 0.4, 0.65, 0.7, 0.6] }); s = await est(p); ok(s.tr.length === 1 && s.tr[0].m === "neon" && s.tr[0].p.length === 6, "pincel");
    await fl(p, { acao: "filtro", n: 5 }); await fl(p, { acao: "foto", z: 1.6, x: 0.1, y: -0.05 }); await fl(p, { acao: "legenda", t: "Praia hoje" }); s = await est(p); ok(s.e.filtro === 5 && s.e.pos[0] === 1.6 && Math.abs(s.e.pos[1] - 0.1) < 0.01 && s.e.leg === "Praia hoje", "filtro, zoom da foto e legenda");
    await fl(p, { acao: "arroba", q: "bru" }, 900); s = await est(p); ok(s.sug?.l.some((x) => x.n === "brunoreparos"), "sugestões do @"); await fl(p, { acao: "mencionar", n: "brunoreparos" }, 700); ok((await est(p)).usar?.ok === 1, "mencionar confere com a página");
    await fl(p, { acao: "tocar", i: "nao-existe" }); await fl(p, { acao: "mexeu", i: t.i }); await fl(p, null); await fl(p, { acao: "texto", i: "", t: "x".repeat(400), l: 99, c: "javascript:1", s: 9 }); s = await est(p); ok(s.itens.length === 2 && s.itens[1].tx.t.length <= 120 && s.itens[1].tx.c === "#ffffff" && s.itens[1].tx.s <= 0.3, "pedido estranho não quebra nem passa dos limites"); await fl(p, { acao: "apagar", i: s.itens[1].i }); ok((await est(p)).itens.length === 1, "lixeira");
    await p.evaluate(() => { for (let i = 0; i < 12; i++) window.__fl({ acao: "texto", i: "", t: "t" + i, l: 0, c: "#ffffff", f: 0, a: "center", s: 0.05 }); }); await p.waitForTimeout(600); s = await est(p); ok(s.itens.length === 10 && s.avisos?.some((x) => /10 textos/.test(x)), "limite de textos vale igual e o aviso aparece no app");
    await fl(p, { acao: "botao", b: "publicar" }, 1200); ok((await p.evaluate(() => __chamou)).at(-1) === "fechar" && !(await p.evaluate(() => document.documentElement.classList.contains("flash-app"))), "publicar fecha o editor do app");
    const l = await publicado(); ok(l.length === 1 && l[0].texto === "Praia hoje" && l[0].mencoes?.includes(U.bruno) && /^data:image\/jpeg/.test(l[0].midia), "flash publicado com legenda e menção"); writeFileSync("saida/flash-pronto.jpg", Buffer.from(l[0].midia.split(",")[1], "base64")); ok(!p.erros.length, "sem erro " + p.erros.join("|")); await browser.close();
  },
  async texto() {
    await limpar(); const { browser, p } = await abrir(); await fl(p, { acao: "botao", b: "texto" }); let s = await est(p); ok(s.e.modo === "texto" && s.e.fundo.length === 2, "modo Texto"); ok(await p.evaluate(() => document.activeElement?.tagName !== "TEXTAREA"), "o teclado da página não abre por baixo");
    const f0 = s.e.fundo[0]; await fl(p, { acao: "botao", b: "fundo" }); await fl(p, { acao: "botao", b: "letra" }); await fl(p, { acao: "escreveu", t: "Olha a promoção" }); s = await est(p); ok(s.e.fundo[0] !== f0 && s.e.letra === 1 && s.e.txt === "Olha a promoção" && s.e.pub[1] === 1, "fundo, letra e texto");
    await fl(p, { acao: "botao", b: "x" }, 500); ok(await p.locator(".folha.aberta", { hasText: "Sair do flash?" }).count() === 1 && (await p.evaluate(() => __chamou)).at(-1) === "vidro:true", "X pergunta antes de sair, por cima do editor"); await p.locator(".folha.aberta [data-fechar]").first().click(); await p.waitForTimeout(700); ok((await p.evaluate(() => __chamou)).at(-1) === "vidro:false" && await p.locator(".flash-criar").count() === 1, "fechou a pergunta: o editor volta");
    await fl(p, { acao: "botao", b: "publicar" }, 1000); const l = await publicado(); ok(l.length === 1, "flash de texto publicado"); ok(!p.erros.length, "sem erro " + p.erros.join("|")); await browser.close();
  },
  async painel() {
    const { browser, p } = await abrir(); await arquivo(p, "saida/fl-foto0.jpg"); const ch = () => p.evaluate(() => __chamou.at(-1));
    await fl(p, { acao: "botao", b: "fig" }); ok(await ch() === "vidro:true" && await p.locator(".flash-figs").isVisible(), "Figurinhas abre por cima do editor");
    ok(await p.evaluate(() => { const o = (q) => { const x = document.querySelector(q); return !x || +getComputedStyle(x).opacity === 0; }; return getComputedStyle(document.body).backgroundColor === "rgba(0, 0, 0, 0)" && getComputedStyle(document.querySelector(".flash-criar")).backgroundColor === "rgba(0, 0, 0, 0)" && o("main") && o("#barraRede"); }), "o resto da página fica transparente"); await p.screenshot({ path: "saida/fl-painel.png", omitBackground: true });
    await p.locator(".fig-pilula", { hasText: "Enquete" }).tap(); await p.waitForTimeout(500); await p.locator(".fv-perg").fill("Praia ou trilha?"); await p.locator(".flash-fig-viva .fe-pronto").tap(); await p.waitForTimeout(600); let s = await est(p); const q = s.itens.find((x) => x.tp === "in");
    ok(q?.c === 1 && s.ca[q.i]?.l.length > 3 && JSON.stringify(s.ca[q.i]).includes("Praia ou trilha?") && await ch() === "vidro:false", "a enquete vira cartão no app"); await fl(p, { acao: "mexeu", i: q.i, x: 0.5, y: 0.5, f: 1.2, r: 40 }); s = await est(p); ok(s.itens[0].k === 1.2 && s.itens[0].r === 0, "enquete aumenta, mas não gira");
    await fl(p, { acao: "tocar", i: q.i }); ok(await p.locator(".fv-perg").inputValue() === "Praia ou trilha?" && await ch() === "vidro:true", "tocar nela edita"); await p.locator(".flash-fig-viva .fe-pronto").tap(); await p.waitForTimeout(400);
    await fl(p, { acao: "botao", b: "fig" }); await p.locator(".fig-pilula", { hasText: "Horário" }).tap(); await p.waitForTimeout(400); await fl(p, { acao: "botao", b: "fig" }); await p.locator(".fig-pilula", { hasText: "Emoji" }).tap(); await p.locator(".fig-emojis button").nth(1).tap(); await p.waitForTimeout(500); s = await est(p); const h = s.itens.find((x) => x.tp === "fig"); ok(h && s.itens.some((x) => x.tp === "em"), "hora e emoji"); await fl(p, { acao: "mexeu", i: h.i, x: 0.3, y: 0.15 }); await fl(p, { acao: "tocar", i: h.i }); ok((await est(p)).itens.find((x) => x.i === h.i).v !== h.v, "tocar na figurinha troca o estilo");
    await fl(p, { acao: "botao", b: "quem" }); await p.screenshot({ path: "saida/fl-quem.png" }); ok(await p.locator(".flash-quem .fq-linha").count() >= 4, "Quem vê"); await p.locator(".flash-quem").click({ position: { x: 100, y: 40 } }); await p.waitForTimeout(400); ok(await p.locator(".flash-quem").count() === 0 && await ch() === "vidro:false", "tocar fora fecha");
    await fl(p, { acao: "texto", i: "", t: "Bom dia, Floripa!", l: 1, c: "#ffffff", f: 0, a: "center", s: 0.09 }); s = await est(p); await fl(p, { acao: "mexeu", i: s.itens.at(-1).i, x: 0.5, y: 0.8, r: -6 }); await fl(p, { acao: "traco", m: "caneta", c: "#ffd60a", l: 0.02, p: [0.2, 0.9, 0.5, 0.86, 0.8, 0.9] }); s = await est(p); s.avisos = undefined; writeFileSync("saida/flash-modelo.json", JSON.stringify(s));
    await p.evaluate(() => history.back()); await p.waitForTimeout(700); ok(await p.locator(".folha.aberta", { hasText: "Sair do flash?" }).count() === 1, "o voltar do celular pergunta"); await p.locator(".folha.aberta button", { hasText: "Descartar" }).click(); await p.waitForTimeout(700); ok(await ch() === "fechar" && await p.locator(".flash-criar").count() === 0 && await p.evaluate(() => !window.__hfFlashDoApp && !document.querySelector("[data-fl-cima]") && +getComputedStyle(document.querySelector("main")).opacity === 1), "descartar devolve a página"); ok(!p.erros.length, "sem erro " + p.erros.join("|")); await browser.close();
  },
  async falha() { const { browser, p } = await abrir(true); ok(await p.evaluate(() => !document.querySelector(".flash-criar.no-app") && +getComputedStyle(document.querySelector(".flash-topo")).opacity === 1), "o app recusou: fica o editor da página"); const r = await p.locator(".flash-palco").boundingBox(); ok(r.width >= 389 && r.height > 600, "no tamanho de sempre"); ok(!p.erros.length, "sem erro"); await browser.close(); },
  async lote() {
    await limpar(); const { browser, p } = await abrir(); await arquivo(p, ["saida/fl-foto0.jpg", "saida/fl-foto1.jpg"]); await p.waitForTimeout(600); let s = await est(p); ok(s.e.tira?.m.length === 3 && s.e.tira.m[2].mais === 1 && s.e.tira.m[0].u.startsWith("data:") && s.e.tira.m[0].on, "fileira com as 2 fotos e o +");
    await fl(p, { acao: "texto", i: "", t: "Primeira", l: 0, c: "#ffffff", f: 1, a: "center", s: 0.08 }); await fl(p, { acao: "mini", n: 1 }, 900); s = await est(p); ok(s.itens.length === 0 && s.e.tira.m[1].on === 1, "a 2ª foto tem a edição dela"); await fl(p, { acao: "mini", n: 0 }, 900); s = await est(p); ok(s.itens.length === 1 && s.itens[0].tx.t === "Primeira", "voltar para a 1ª mantém o texto"); s.avisos = undefined; writeFileSync("saida/flash-modelo-lote.json", JSON.stringify(s));
    await fl(p, { acao: "botao", b: "publicar" }, 2500); for (let i = 0; i < 20 && (await publicado()).length < 2; i++) await p.waitForTimeout(400); ok((await publicado()).length === 2, "2 flashes publicados"); ok(!p.erros.length, "sem erro " + p.erros.join("|")); await browser.close();
  },
  async video() {
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "lavfi", "-i", "testsrc=s=180x320:d=22", "-c:v", "libvpx", "-b:v", "150k", "saida/fl-video.webm"]);
    const { browser, p } = await abrir(); await arquivo(p, "saida/fl-video.webm"); await p.waitForTimeout(2500); const s = await est(p); ok(s.e.com === "video" && s.e.tira?.c.length === 4, "vídeo com as partes"); ok(await p.evaluate(() => { const v = document.querySelector(".flash-midia video"), r = v.getBoundingClientRect(); return +getComputedStyle(v.parentElement).opacity === 1 && Math.round(r.width) === innerWidth && r.top === 0; }), "o vídeo da página aparece no lugar certo, por baixo do app");
    await fl(p, { acao: "chip", n: 0 }, 1500); ok((await est(p)).e.tira.m.length === 2, "partes de 15 s"); await fl(p, { acao: "chip", n: 3 }); ok(await p.locator(".flash-corte").isVisible(), "cortar abre por cima"); ok(!p.erros.length, "sem erro " + p.erros.join("|")); await browser.close();
  }
};
const quais = process.argv.slice(2); for (const [k, f] of Object.entries(partes)) if (!quais.length ? k !== "video" : quais.includes(k)) { console.log("—", k); await f(); }
process.exit(ruins ? 1 : 0);
