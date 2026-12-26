// Trocar de aba no Diário (Para você · Seguindo · Amigos · Textos) sem engasgo (27/12/2026, print do dono): quanto demora entre o toque e o desenho novo chegar
// ao app, com o celular 6x mais lento; voltar a uma aba já vista é na hora, na mesma rolagem, e não joga fora o que estava pronto.
// Uso: ./emulador.sh && node servidor-csp.mjs && node seed.mjs && node t-abas-diario.mjs [medir]
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
initializeApp({ projectId: "demo-hf" }); const db = getFirestore(), MEDIR = process.argv.includes("medir");
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const esperar = async (fn, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await Promise.resolve().then(fn).catch(() => false)) return true; await espera(80); } return false; };
const app = () => {
  localStorage.setItem("hf-msgs-nativa", "1"); localStorage.setItem("hf-chat-config", JSON.stringify({ tema: "escuro" }));
  if (window.top !== window) { window.HFNativo = window.top.HFNativo; return; }
  const T = {}, N = window.__n = { T, m: [], visivel: "", transp: 0 };
  window.HFNativo = { telaLado: () => {}, msgLado: () => {} };
  window.Capacitor = { isNativePlatform: () => true, Plugins: {
    MensagensNativas: { preparar: async () => { throw new Error("fora do teste"); }, esconder: async () => {}, mostrar: async () => {}, estado: async () => {}, desligar: async () => {} },
    TelasNativas: { preparar: async () => ({ ok: true, copia: false, v: 4 }), transparente: async ({ sim }) => { if (sim) N.transp++; }, vidro: async () => {},
      receber: async ({ m }) => { m = JSON.parse(JSON.stringify(m)); m.em = performance.now(); N.m.push(m); const t = T[m.tela] ||= { b: {}, ordem: [] }; if (!("aviso" in m)) Object.assign(t.b, m.b || {}); for (const k of ["ordem", "topo", "lados", "w"]) if (k in m) t[k] = m[k]; },
      mostrar: async (o) => { N.visivel = o.tela; }, esconder: async () => { N.visivel = ""; }, desligar: async () => { N.visivel = ""; } } } };
};
const px = (c) => "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500"><rect width="400" height="500" fill="${c}"/></svg>`);
const agora = Date.now(), F = ["#c33", "#3a3", "#33c", "#a3a"].map(px);
for (const d of (await db.collection("diario").get()).docs) await d.ref.delete();
for (let i = 0; i < 16; i++) {
  const [autorId, nome] = [[U.bruno, "Bruno"], ["abx" + i, "Pessoa " + i]][i % 2], tipo = i % 4;
  await db.doc("diario/ab" + String(i).padStart(2, "0")).set({ autorId, nome, fotoPerfil: "", texto: `Publicação número ${i}`, mediaUrl: "", mediaTipo: "", criadoEm: Timestamp.fromMillis(agora - (i + 2) * 60000),
    ...(tipo === 0 ? { mediaUrl: F[0], mediaTipo: "imagem", midias: F, layout: "baralho" } : tipo === 1 ? { mediaUrl: F[i % 4], mediaTipo: "imagem" } : tipo === 2 ? { enquete: { pergunta: "Qual? " + i, opcoes: ["Praia", "Serra"], fimEm: Timestamp.fromMillis(agora + 864e5) } } : {}) });
}
await db.doc(`relacoes/${U.ana}_${U.bruno}`).set({ tipo: "seguir", seguidorId: U.ana, alvoId: U.bruno, criadoEm: Timestamp.now() });
const A = await navegador({ mobile: true, rede: true }); await A.ctx.addInitScript(app);
await A.ctx.route(/\/(mural|mensagens|usuarios)\.html/, (r) => r.fulfill({ contentType: "text/html", body: "<title>x</title>" }));
const p = await entrar(A.ctx, "ana", "feed.html"), erros = []; p.on("pageerror", (e) => erros.push(e.message));
const n = (f, a) => p.evaluate(f, a), q = () => p.frame({ url: /feed\.html/ });
ok(await esperar(async () => (await n(() => window.__n.visivel)) === "diario", 30000), "o Diário aparece no app"); await espera(3500);
const cdp = await A.ctx.newCDPSession(p); await cdp.send("Emulation.setCPUThrottlingRate", { rate: 6 });
const manda = (o) => n((o) => window.__hfTelasApp(o), o);
/** Toca na aba pelo app; → ms até chegar a primeira ordem nova e até parar de mandar, e quantos blocos vieram. */
const aba = (nome, y = 0) => n(async ([nome, y]) => {
  const N = window.__n, T = N.T.diario, c = T.topo.l.find((x) => x[0] === "b" && x[7] === nome), de = N.m.length, t0 = performance.now(), antes = JSON.stringify(T.ordem);
  window.__hfTelasApp({ acao: "toque", b: "topo", n: c[6], nome, y }); let ult = 0;
  for (;;) { await new Promise((r) => setTimeout(r, 16)); const l = N.m.slice(de); if (l.length) ult = l.at(-1).em; if (performance.now() - Math.max(ult, t0) > 2500) break; }
  const l = N.m.slice(de), o = l.find((m) => m.ordem && JSON.stringify(m.ordem) !== antes);
  return { ms: Math.round((o?.em || t0 + 99999) - t0), fim: Math.round(ult - t0), blocos: l.reduce((s, m) => s + Object.keys(m.b || {}).length, 0), ordens: l.filter((m) => m.ordem).length };
}, [nome, y]);
const v = {}; for (const [k, a] of [["seguindo1", "Seguindo"], ["textos1", "Textos"], ["voce", "Para você"], ["seguindo2", "Seguindo"], ["textos2", "Textos"], ["voce2", "Para você"]]) { v[k] = await aba(a); console.log(k.padEnd(10), JSON.stringify(v[k])); }
if (MEDIR) { await A.browser.close(); process.exit(); }
for (const [k, a] of [["seguindo2", "Seguindo"], ["textos2", "Textos"], ["voce2", "Para você"]]) ok(v[k].ms < 260 && v[k].ordens === 1, `voltar para ${a}: ${v[k].ms} ms, uma lista só`);
await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
const sel = () => q().evaluate(() => document.querySelector("#abasDiario [aria-selected=true]").dataset.dia), ids = () => q().evaluate(() => [...document.querySelectorAll("#listaFeed .post-card")].map((c) => c.dataset.id));
ok(await sel() === "principais" && (await n(() => window.__n.T.diario.lados)).e === "aba" && (await n(() => window.__n.T.diario.lados)).d === "", "o app sabe: para a esquerda, outra aba; para a direita, a câmera (página)");
const la = await n(() => ({ n: window.__n.T.diario.lados.n, o: window.__n.T.diario.ordem })); ok(la.n >= 1 && la.o[la.n][1] > 100, "e que o Flash em cima não anda (" + la.n + ")");
// Mesma rolagem na volta.
const y0 = 700; await manda({ acao: "rolou", y: y0 }); await espera(200); await aba("Seguindo", y0); ok(await q().evaluate(() => scrollY) < 5, "aba nova começa no alto");
await manda({ acao: "rolou", y: 0 }); const de = await n(() => window.__n.m.length); const c = await n(() => window.__n.T.diario.topo.l.find((x) => x[0] === "b" && x[7] === "Para você")[6]); await manda({ acao: "toque", b: "topo", n: c, nome: "Para você", y: 0 }); await espera(500);
ok(Math.abs(await q().evaluate(() => scrollY) - y0) < 3 && await n(([de, y]) => window.__n.m.slice(de).some((m) => Math.abs(m.ir - y) < 3 && m.ordem), [de, y0]), "voltar cai no mesmo ponto, junto com a lista"); await manda({ acao: "rolou", y: 0 });
// O dedo no app levou a lista: a página troca e avisa, sem a tela sair da frente.
const tr = await n(() => window.__n.transp), d2 = await n(() => window.__n.m.length); await manda({ acao: "aba", lado: "esq", y: 0 });
ok(await esperar(() => n((d) => window.__n.m.slice(d).some((m) => m.entrou && m.ordem), d2), 3000) && await sel() === "seguindo", "gesto do app: vai para Seguindo e a lista chega junto com o aviso"); ok(await n(() => window.__n.transp) === tr, "sem trocar a tela do app pela página");
for (const x of ["amigos", "textos"]) { const d = await n(() => window.__n.m.length); await manda({ acao: "aba", lado: "esq", y: 0 }); ok(await esperar(() => n((d) => window.__n.m.slice(d).some((m) => m.entrou), d), 3000) && await sel() === x, "e para " + x); }
ok((await n(() => window.__n.T.diario.lados)).e === "abre", "depois de Textos vem Vídeos, que abre por cima"); await manda({ acao: "aba", lado: "dir", y: 0 }); await espera(500); ok(await sel() === "amigos", "para a direita volta");
await aba("Para você");
// Curtir numa aba aparece na outra; apagada some das duas.
const curt = (id) => q().evaluate((id) => document.querySelector(`#listaFeed [data-id="${id}"] .curtir`)?.getAttribute("aria-pressed"), id);
await db.doc(`curtidas/ab03_${U.ana}`).delete(); await aba("Textos"); await q().evaluate(() => document.querySelector('#listaFeed [data-id="ab03"] .curtir').click()); await espera(900); const era = await curt("ab03"); await aba("Para você");
ok(era !== null && await esperar(async () => (await curt("ab03")) === era, 4000), "curtiu em Textos: em Para você aparece igual (" + era + ")");
const l1 = await ids(); ok(new Set(l1).size === l1.length && l1.length > 5, "nenhuma publicação repetida");
// Puxar para atualizar refaz e não perde nada.
await manda({ acao: "puxar" }); await espera(2500); const l2 = await ids(); ok(l2.length >= l1.length - 1 && new Set(l2).size === l2.length, `puxar atualiza (${l1.length} → ${l2.length})`);
// Trocas rápidas não misturam as listas.
await q().evaluate(() => { for (const k of ["seguindo", "amigos", "textos", "seguindo"]) document.querySelector(`#abasDiario [data-dia=${k}]`).click(); }); await espera(2500);
ok(await sel() === "seguindo" && await q().evaluate((b) => [...document.querySelectorAll("#listaFeed .post-card")].every((c) => c.dataset.autor === b), U.bruno) && (await ids()).length > 3, "trocar depressa termina certo: só quem você segue");
ok(!erros.length, "sem erro na página " + erros.slice(0, 2));
await A.browser.close(); process.exit();
