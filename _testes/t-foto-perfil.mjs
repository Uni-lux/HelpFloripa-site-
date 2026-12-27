// Segurar a foto de perfil (27/12/2026): abre grande também no app, onde quem ganha o dedo é o botão de DENTRO (a foto que abre o flash), e a tela nova
// (fundo com a própria foto, QR Code virando a foto). Uso: ./emulador.sh && node servidor-csp.mjs && node seed.mjs && node dados-perfil.mjs && node t-foto-perfil.mjs [claro]
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const esperar = async (fn, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await Promise.resolve().then(fn).catch(() => false)) return true; await espera(80); } return false; };
const CLARO = process.argv.includes("claro"), erros = [];
const JPG = "data:image/svg+xml;base64," + Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><defs><linearGradient id="a" x2="1" y2="1"><stop stop-color="#d98a5b"/><stop offset="1" stop-color="#27506b"/></linearGradient></defs><rect width="400" height="400" fill="url(#a)"/><circle cx="200" cy="150" r="70" fill="#f0d2b8"/><rect x="80" y="240" width="240" height="200" rx="100" fill="#2f3a45"/></svg>').toString("base64");
const flash = (u) => db.doc("stories/fotop_" + u).set({ autorId: u, nome: "x", tipo: "foto", midia: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", restrito: false, criadoEm: Timestamp.now() });
await flash(U.ana); await flash(U.bruno); await db.doc("perfis_publicos/" + U.ana).update({ verificado: true });

const app = ({ uid, claro }) => {
  localStorage.setItem("hf-msgs-nativa", "1"); localStorage.setItem("hf-msgs-uid", uid); localStorage.setItem("hf-chat-config", JSON.stringify({ tema: claro ? "claro" : "escuro" }));
  if (window.top !== window) { window.HFNativo = window.top.HFNativo; return; }
  const N = window.__n = { b: {}, ordem: [], visivel: false, vidro: false }; window.HFNativo = { telaLado() {}, msgLado() {} };
  window.Capacitor = { isNativePlatform: () => true, Plugins: { MensagensNativas: { preparar: async () => { throw new Error("x"); }, esconder: async () => {}, mostrar: async () => {}, estado: async () => {}, desligar: async () => {} },
    TelasNativas: { transparente: async () => {}, preparar: async () => ({ ok: true, copia: false, v: 4 }), receber: async ({ m }) => { m = JSON.parse(JSON.stringify(m)); if (m.tela !== N.tela) { N.tela = m.tela; N.ordem = []; } Object.assign(N.b, m.b || {}); if (m.ordem) N.ordem = m.ordem; },
      mostrar: async () => { N.visivel = true; }, esconder: async () => { N.visivel = false; }, vidro: async ({ sim }) => { N.vidro = sim; }, desligar: async () => {} } } };
};
const A = await navegador({ mobile: true, rede: true }); await A.ctx.addInitScript(app, { uid: U.ana, claro: CLARO });
await A.ctx.route(/\/(mural|mensagens)\.html/, (r) => r.fulfill({ contentType: "text/html", body: "<title>x</title>" }));
const p = await entrar(A.ctx, "ana", "feed.html"); p.on("pageerror", (e) => erros.push(e.message));
const q = () => p.frame({ url: /usuarios\.html/ });
/** O botão que o dedo pega no centro da foto: o último que contém o ponto (MsgCartao.em). */
const noDedo = (sel) => q().evaluate((sel) => { const r = document.querySelector(sel + " .pf-avatar-wrap").getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel).then(([x, y]) => p.evaluate(([x, y]) => {
  const N = window.__n; let ac = null; for (const [ly, , cs] of N.ordem) for (const [cx, cy, i] of cs) for (const c of N.b[i]?.l || []) if (c[0] === "b") { const l = cx + c[1], t = ly + cy + c[2]; if (x >= l && x < l + c[3] && y >= t && y < t + c[4]) ac = { b: i, n: c[6], nome: c[7], segura: c[8] }; } return ac; }, [x, y]));
const abre = async (sel, quem) => {
  ok(await esperar(() => q().evaluate((s) => !!document.querySelector(s + " .pf-anel.com-flash"), sel), 25000), quem + ": com flash no ar"); await espera(1200);
  let b = null; await esperar(async () => (b = await noDedo(sel))?.segura === 1, 9000); ok(b?.nome === "Ver o flash" && b.segura === 1, `${quem}: o botão embaixo do dedo (${b?.nome}) avisa que também se segura`);
  await p.evaluate((b) => window.__hfTelasApp({ acao: "segurar", b: b.b, n: b.n, nome: b.nome, y: 0 }), b || {});
  ok(await esperar(() => q().evaluate(() => !!document.querySelector(".foto-grande")), 3000), quem + ": segurar abre a foto grande"); ok(await esperar(() => p.evaluate(() => window.__n.vidro || !window.__n.visivel), 2000), quem + ": e ela fica na frente da tela do app");
  await espera(500);
};
await p.evaluate(() => window.__hfShell.ir("perfil"));
await esperar(() => p.evaluate(() => window.__n.visivel), 25000);
await abre("#meuPerfil", "Sua foto");
await q().evaluate((j) => { const a = document.querySelector(".fg-foto .avatar"); a.replaceChildren(Object.assign(new Image(), { src: j })); a.firstChild.style.cssText = "width:100%;height:100%;object-fit:cover;border-radius:50%"; document.querySelector(".fg-fundo").replaceChildren(Object.assign(new Image(), { src: j })); }, JPG);
await espera(700); await p.screenshot({ path: `saida/foto-perfil${CLARO ? "-claro" : ""}.png` });
const rot = () => q().evaluate(() => [...document.querySelectorAll(".fg-acao")].map((b) => b.textContent));
ok((await rot()).join() === "Compartilhar,Copiar link,QR Code,Novo flash", "ações: " + (await rot()).join(" · "));
ok(await q().evaluate(() => [...document.querySelectorAll(".fg-acao span")].every((s) => s.scrollWidth <= s.parentElement.clientWidth && s.getClientRects().length === 1) && document.documentElement.scrollWidth <= innerWidth + 6), "nomes numa linha só, sem passar da largura");
await q().locator(".fg-acao", { hasText: "QR Code" }).click(); ok(await esperar(() => q().evaluate(() => !!document.querySelector(".com-qr .fg-verso svg path"))), "QR Code vira a foto"); await espera(700); await p.screenshot({ path: `saida/foto-perfil-qr${CLARO ? "-claro" : ""}.png` });
await q().locator(".fg-acao", { hasText: "Ver foto" }).click(); ok(await esperar(() => q().evaluate(() => !document.querySelector(".com-qr"))), "e volta para a foto");
await p.evaluate(() => history.back()); ok(await esperar(() => q().evaluate(() => !document.querySelector(".foto-grande"))) && await esperar(() => p.evaluate(() => window.__n.visivel && !window.__n.vidro)), "voltar fecha e a tela do app volta");

await p.evaluate(() => window.__hfShell.ir("diario")); await espera(1500);
await p.evaluate((u) => { window.__hfShell.abrirPerfil(u, null); }, U.bruno);
await abre("#ppCabecalho", "De outra pessoa");
ok((await rot()).join() === "Mensagem,Compartilhar,Copiar link,QR Code" && !(await q().evaluate(() => !!document.querySelector(".fg-lapis"))), "ações: " + (await rot()).join(" · ") + ", sem o lápis");
await espera(300); await p.screenshot({ path: `saida/foto-perfil-outra${CLARO ? "-claro" : ""}.png` });
for (const u of [U.ana, U.bruno]) await db.doc("stories/fotop_" + u).delete();
ok(!erros.length, "sem erro de JavaScript" + (erros[0] ? ": " + erros[0] : "")); await A.browser?.close?.(); process.exit();
