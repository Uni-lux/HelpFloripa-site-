// Nenhuma página do Help Floripa aparece dentro do quadro de outro endereço (01/01/2027, sim do dono): quadro comum, quadro que não deixa sair e quadro com os
// scripts desligados. E continua aparecendo sozinha, dentro da rede (rede.html) e nos quadros do próprio Help Floripa (Notas e Suporte no Mensagens, leitura).
// Página nova: entra sozinha na conta (lê a pasta). Uso: servidor-csp ligado; node t-sem-embutir.mjs [pagina ...]
import { readdirSync, readFileSync } from "node:fs";
import { navegador, BASE } from "./nav.mjs";
const FORA = /^(offline|google[0-9a-f]+|cadastrar_usuarios)\.html$/; // sem internet (só texto), prova do Google e uma que só leva ao cadastro
const so = process.argv.slice(2), PAG = readdirSync("..").filter((f) => f.endsWith(".html") && !FORA.test(f) && (!so.length || so.includes(f.replace(".html", ""))));
let falhas = 0; const ok = (c, t) => { if (!c || !/^ /.test(t)) console.log(c ? "  ✔" : "  ✘", t.trim()); if (!c) falhas++; };
const { browser, ctx } = await navegador({ mobile: true });
// Só o HTML interessa aqui: sem os módulos a página não sai do lugar (login) e o teste fica rápido. A proteção é toda do <head>.
await ctx.route(/\.js(\?.*)?$/, (r) => r.fulfill({ contentType: "text/javascript", body: "" }));
let golpe = ""; await ctx.route("https://golpe.test/**", (r) => r.fulfill({ contentType: "text/html", body: golpe }));
const aVista = (f) => f.evaluate(() => getComputedStyle(document.documentElement).display !== "none").catch(() => null);
const JEITOS = [["quadro comum", ""], ["sem poder sair do quadro", 'sandbox="allow-scripts allow-forms allow-same-origin"'], ["scripts desligados", 'sandbox="allow-forms allow-same-origin"'], ["origem escondida", 'sandbox="allow-scripts"']];
const ruim = [], abriu = [];
async function pagina(arq) {
  for (const [nome, at] of JEITOS) {
    const pg = await ctx.newPage(); await pg.route("https://golpe.test/", (r) => r.fulfill({ contentType: "text/html", body: `<!doctype html><title>Golpe</title><iframe ${at} src="${BASE}${arq}" width=400 height=700></iframe>` }));
    await pg.goto("https://golpe.test/", { waitUntil: "load", timeout: 15000 }).catch(() => {}); await pg.waitForTimeout(250);
    const saiu = pg.url().startsWith(BASE), f = pg.frames().find((x) => x !== pg.mainFrame() && x.url().startsWith(BASE));
    if (!saiu && !f) ruim.push(`${arq} ${nome}: o quadro não carregou (teste inválido)`); else if (!saiu && (await aVista(f)) !== false) ruim.push(`${arq} ${nome}: À MOSTRA`);
    await pg.close();
  }
  const pg = await ctx.newPage(); await pg.goto(BASE + arq, { waitUntil: "domcontentloaded" }).catch(() => {}); await pg.waitForTimeout(150);
  if (!(await aVista(pg.mainFrame()))) abriu.push(arq); await pg.close();
}
const fila = [...PAG]; await Promise.all(Array.from({ length: 5 }, async () => { while (fila.length) await pagina(fila.shift()); }));
ok(!ruim.length, `${PAG.length} páginas × ${JEITOS.length} jeitos de embutir: nenhuma à mostra`); ruim.sort().forEach((x) => console.log("      ", x));
ok(!abriu.length, `as ${PAG.length} aparecem abertas sozinhas ${abriu.join(" ")}`);
// Quadros do próprio Help Floripa: a rede (com __hfShell) e uma página comum daqui (sem).
const dentro = async (casca, arq) => { const pg = await ctx.newPage(); await pg.route(BASE + "casca-teste", (r) => r.fulfill({ contentType: "text/html", body: `<!doctype html>${casca ? "<script>window.__hfShell={}</script>" : ""}<iframe src="${BASE}${arq}" width=400 height=700></iframe>` })); await pg.goto(BASE + "casca-teste"); await pg.waitForTimeout(250); const f = pg.frames().find((x) => x !== pg.mainFrame()), v = pg.url().endsWith("casca-teste") && f ? await aVista(f) : false, c = f ? await f.evaluate(() => document.documentElement.className).catch(() => "") : ""; await pg.close(); return { v, c }; };
const SOZINHAS = /^(rede|ligacao|conta-acao|link|404)\.html$/, sumiu = []; for (const a of PAG) if (!SOZINHAS.test(a) && !(await dentro(true, a)).v) sumiu.push(a);
ok(!sumiu.length, `dentro da rede todas aparecem ${sumiu.join(" ")}`);
if (!so.length) {
  for (const a of ["mensagens.html", "notas.html", "suporte.html", "ajuda.html", "configuracoes.html"]) { const r = await dentro(false, a); ok(r.v && /embutido/.test(r.c), `${a} num quadro daqui: aparece na versão embutida`); ok(!/embutido/.test((await dentro(true, a)).c), ` ${a} na rede: versão inteira`); }
  ok(/na-rede/.test((await dentro(true, "mensagens.html")).c), "mensagens.html na rede: marcada como aba");
  for (const a of ["termos.html?leitura=1", "privacidade.html?leitura=1"]) ok((await dentro(false, a)).v, `${a}: abre no cadastro`);
  // A rede inteira dentro do golpe: as abas dela também não podem aparecer.
  const pg = await ctx.newPage(); golpe = `<iframe sandbox="allow-scripts allow-same-origin" src="${BASE}rede.html" width=400 height=700></iframe>`; await ctx.unroute(/\.js(\?.*)?$/); await pg.goto("https://golpe.test/rede"); await pg.waitForTimeout(3000);
  const fs = pg.frames().filter((f) => f.url().startsWith(BASE)), v = await Promise.all(fs.map(aVista)); ok(fs.length && v.every((x) => x === false), `rede inteira embutida: nada à mostra (${fs.length} quadros)`); await pg.close();
}
await browser.close(); console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo"); process.exit(falhas ? 1 : 0);
