// Todos os modelos de publicação no Diário desenhado pelo app (26/12/2026, vídeo do dono: o baralho piscava e a carta de cima não mudava).
// Uso: ./emulador.sh && node servidor-csp.mjs && node seed.mjs && node t-modelos-app.mjs   · gera saida/modelos-app.json (DiarioNoAparelhoTest#modelos)
import fs from "fs";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const esperar = async (fn, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await Promise.resolve().then(fn).catch(() => false)) return true; await espera(100); } return false; };
const ANTIGO = process.argv.includes("antigo"); // app de antes (versão 3): o baralho vai carta por carta
const app = (V) => {
  localStorage.setItem("hf-msgs-nativa", "1"); localStorage.setItem("hf-chat-config", JSON.stringify({ tema: "escuro" }));
  if (window.top !== window) { window.HFNativo = window.top.HFNativo; return; }
  const T = {}, N = window.__n = { T, n: 0, visivel: "" };
  window.HFNativo = { telaLado: () => {}, msgLado: () => {} };
  window.Capacitor = { isNativePlatform: () => true, Plugins: {
    MensagensNativas: { preparar: async () => { throw new Error("fora do teste"); }, esconder: async () => {}, mostrar: async () => {}, estado: async () => {}, desligar: async () => {} },
    TelasNativas: { preparar: async () => ({ ok: true, copia: false, v: V }), transparente: async () => {}, vidro: async () => {},
      receber: async ({ m }) => { m = JSON.parse(JSON.stringify(m)); N.n++; const t = T[m.tela] ||= { b: {}, ordem: [] }; if (!("aviso" in m)) Object.assign(t.b, m.b || {}); for (const k of ["ordem", "topo", "fundo", "w", "flut", "some", "segue"]) if (k in m) t[k] = m[k]; },
      mostrar: async (o) => { N.visivel = o.tela; }, esconder: async () => { N.visivel = ""; }, desligar: async () => { N.visivel = ""; } } } };
};
const F = fs.readdirSync("saida/modelos-fotos").sort().map((f) => "data:image/jpeg;base64," + fs.readFileSync("saida/modelos-fotos/" + f).toString("base64"));
// 20 fotinhas diferentes (cabem no documento).
import { execSync } from "child_process"; fs.mkdirSync("saida/modelos-vinte", { recursive: true });
execSync(`python3 -c "
from PIL import Image, ImageDraw
for i in range(20):
    im=Image.new('RGB',(400,500),(12*i,200-9*i,120)); ImageDraw.Draw(im).rectangle([20,20,20+18*i,60],fill=(255,255,255)); im.save('saida/modelos-vinte/%02d.jpg'%i,quality=80)"`);
const V = Array.from({ length: 20 }, (_, i) => "data:image/jpeg;base64," + fs.readFileSync(`saida/modelos-vinte/${String(i).padStart(2, "0")}.jpg`).toString("base64"));
const agora = Date.now(), fim = Timestamp.fromMillis(agora + 864e5);
const fotos = (n) => ({ mediaUrl: F[0], mediaTipo: "imagem", midias: F.slice(0, n) }), uma = { mediaUrl: F[1], mediaTipo: "imagem" };
const enq = (n) => ({ pergunta: "Qual você prefere?", opcoes: ["Praia", "Serra", "Cidade", "Campo"].slice(0, n), fimEm: fim });
const M = [
  ["baralho", { ...fotos(4), layout: "baralho", texto: "Baralho #viagem" }], ["pizza4", { ...fotos(4), layout: "pizza", texto: "Pizza" }], ["pizza3", { ...fotos(3), layout: "pizza" }],
  ["grade", { ...fotos(4), layout: "grade" }], ["mosaico", { ...fotos(3), layout: "mosaico" }], ["carrossel", { ...fotos(3), layout: "carrossel" }],
  ["vinte", { mediaUrl: V[0], mediaTipo: "imagem", midias: V, layout: "carrossel", texto: "Vinte" }],
  ["polaroid", { ...uma, layout: "polaroid", titulo: "Pôr do sol" }], ["normal", { ...uma, texto: "Uma foto só" }],
  ["topo", { ...uma, estilo: "casada", layout: "topo", texto: "Texto com a imagem em cima" }], ["lado", { ...uma, estilo: "casada", layout: "lado", texto: "Imagem do lado do texto, com umas linhas a mais para ver como quebra" }], ["fundo", { ...uma, estilo: "casada", layout: "fundo", texto: "Texto por cima da imagem" }],
  ["citacao", { layout: "citacao", texto: "Uma citação curta" }], ["simples", { layout: "simples", texto: "Texto corrido, simples" }], ["destaque", { layout: "destaque", texto: "Cartão colorido" }],
  ["lista", { layout: "lista", enquete: enq(3) }], ["cartoes", { layout: "cartoes", enquete: enq(4) }], ["duelo", { layout: "duelo", enquete: enq(2) }],
  ["perguntas", { caixa: { pergunta: "Pergunte o que quiser", anonima: false } }],
];
for (const d of (await db.collection("diario").get()).docs) await d.ref.delete();
let i = 0; for (const [id, o] of M) { await db.doc("diario/md" + id).set({ autorId: "mdautor" + Math.floor(i / 2), nome: "Pessoa " + Math.floor(i / 2), fotoPerfil: "", texto: "", mediaUrl: "", mediaTipo: "", criadoEm: Timestamp.fromMillis(agora - ++i * 60000), ...o }); }
const A = await navegador({ mobile: true, rede: true }); await A.ctx.addInitScript(app, ANTIGO ? 3 : 4);
await A.ctx.route(/\/(mural|mensagens|usuarios)\.html/, (r) => r.fulfill({ contentType: "text/html", body: "<title>x</title>" }));
const p = await entrar(A.ctx, "ana", "feed.html"); await p.setViewportSize({ width: 360, height: 760 }); const erros = []; p.on("pageerror", (e) => erros.push(e.message));
const n = (f, a) => p.evaluate(f, a), q = () => p.frame({ url: /feed\.html/ });
ok(await esperar(async () => (await n(() => window.__n.visivel)) === "diario", 30000), "o Diário aparece no app");
await q().evaluate(async () => { for (let i = 0; i < 6; i++) { document.getElementById("maisFeed")?.click(); await new Promise((r) => setTimeout(r, 500)); } });
await espera(2500);
const T = () => n(() => window.__n.T.diario);
ok((await q().evaluate(() => document.querySelectorAll("#listaFeed .post-card[data-id^='md']").length)) === M.length, "os " + M.length + " modelos no Diário");
const m = await T(); if (!ANTIGO) fs.writeFileSync("saida/modelos-app.json", JSON.stringify({ ...m, some: 1, segue: 1, escuro: true }));
const vivos = new Set(m.ordem.flatMap((l) => l[2].map((x) => x[2])));
const todos = Object.entries(m.b).filter(([k]) => vivos.has(k)).map(([k, x]) => ({ k, ...x })), so = (f) => todos.filter(f), tipos = (x, t) => x.l.filter((y) => y[0] === t);
const ult = (x) => x.l.filter((y) => y[0] === "i" && y[3] > 120).at(-1)?.[6], bar = so((x) => tipos(x, ANTIGO ? "a" : "m").length)[0];
if (!ANTIGO) { const m0 = tipos(bar, "m")[0]; ok(m0 && m0[14].length === 4 && m0[14][0] === F[0] && m0[12] === 0 && Math.abs(m0[7] / m0[3] - .72) < .01 && !bar.l.some((x) => x[0] === "q" || (x[0] === "t" && /^\d\/4$/.test(x[5]))), "baralho: as 4 fotos vão para o app, que desenha as cartas e o 1/4"); }
if (ANTIGO) ok(bar && tipos(bar, "q").length === 3 && tipos(bar, "q").length === tipos(bar, "z").length, "baralho: 3 cartas inclinadas e uma reta");
if (ANTIGO) ok(bar && ult(bar) === F[0], "a carta de cima é desenhada por último (a 1ª foto)");
const pz = so((x) => tipos(x, "k").length).sort((a, b) => tipos(b, "k").length - tipos(a, "k").length); ok(pz.length === 2 && tipos(pz[0], "k").length === 4 && tipos(pz[1], "k").length === 3, "pizza: 4 e 3 fatias recortadas");
ok(so((x) => tipos(x, "q").length === 1).length === 1, "polaroid inclinada");
ok(todos.every((x) => tipos(x, "q").length + tipos(x, "k").length === tipos(x, "z").length && tipos(x, "c").length === tipos(x, "f").length), "tudo o que abre fecha");
const manda = (o) => n((o) => window.__hfTelasApp(o), o), bt = (x, f = () => true) => tipos(x, "b").filter(f).find((y) => y[3] > 200 && y[4] > 200);
if (!ANTIGO) {
  const textoDe = (x) => x.l.filter((y) => y[0] === "t").map((y) => y[5]).join(" "); await manda({ acao: "monte", b: bar.k, n: tipos(bar, "m")[0][13], topo: 2 }); await espera(900);
  ok(await q().evaluate(() => document.querySelector(".md-baralho .md-cont").textContent === "3/4" && document.querySelector(".md-carta.em-cima img").alt.includes("3 de 4") && !document.querySelector(".md-dica")), "passou no app: a página acompanha (3/4)");
  ok(tipos((await T()).b[bar.k], "m")[0][12] === 2 && !textoDe((await T()).b[bar.k]).includes("Deslize"), "e a dica sai do desenho"); const de2 = await n(() => window.__n.n); await manda({ acao: "monte", b: bar.k, n: tipos(bar, "m")[0][13], topo: 1 }); await espera(900); ok((await n(() => window.__n.n)) === de2, "depois disso, passar não manda nada de volta"); await manda({ acao: "monte", b: bar.k, n: tipos(bar, "m")[0][13], topo: 2 }); await espera(400);
  const b = bt(bar); await manda({ acao: "toque", b: bar.k, n: b[6], nome: b[7], y: 0, fx: .5, fy: .5 }); ok(await esperar(async () => tipos((await T()).b[bar.k], "m")[0][12] === 3, 5000), "pelo leitor de tela também passa");
}
if (ANTIGO) { const b = bt(bar); await manda({ acao: "toque", b: bar.k, n: b[6], nome: b[7], y: 0, fx: .5, fy: .5 });
ok(await esperar(async () => { const x = (await T()).b[bar.k]; return ult(x) === F[1] && tipos(x, "a")[0][7] === 1 && x.l.some((y) => y[0] === "t" && y[5] === "2/4"); }, 5000), "tocar passa: a 2ª foto fica em cima, 2/4");
const y = tipos((await T()).b[bar.k], "q").map((x) => x[3]); ok(y.every((a) => Math.abs(Math.abs(a) - 5.5) < .6), "sem quadro no meio da animação (" + y + ")"); }
const f = pz[0], bf = bt(f); await manda({ acao: "toque", b: f.k, n: bf[6], nome: bf[7], y: 0, fx: .25, fy: .75 }); // 3ª fatia (embaixo, à esquerda)
ok(await esperar(() => q().evaluate(() => { const t = document.querySelector(".md-visor .car-trilho"); return t && Math.round(t.scrollLeft / t.clientWidth) === 2; }), 4000), "pizza: tocar na 3ª fatia abre a 3ª foto");
await q().evaluate(() => document.querySelector(".md-visor-x")?.click()); await espera(900);
await p.waitForTimeout(1500); const antes = await n(() => window.__n.n); await espera(3000); ok((await n(() => window.__n.n)) - antes <= 1, "parado, a página não fica mandando nada");
// Fotos do navegador para comparar a olho.
await q().evaluate(() => { const s = document.createElement("style"); s.textContent = "html.app-cobre.app-cobre.app-cobre body>:is(header,main,.topo,.pagina){opacity:1!important}"; document.head.appendChild(s); }); await p.setViewportSize({ width: 360, height: 1400 });
fs.mkdirSync("saida/modelos-nav", { recursive: true });
for (const [id] of M) { const h = q().locator(`[data-id="md${id}"]`); await h.scrollIntoViewIfNeeded(); await h.screenshot({ path: `saida/modelos-nav/${id}.png` }).catch((e) => console.log(id, e.message.slice(0, 80))); }
ok(!erros.length, "sem erro na página " + erros.join(" | ")); await A.browser.close(); process.exit();
