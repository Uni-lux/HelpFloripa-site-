// Entrar numa conversa pela lista do app, com muitas mensagens guardadas (25/12/2026, relato do dono: "travando para entrar em cada uma" e
// "carrega um e depois o outro por cima"). App de mentira; processador 4x mais lento. Mede e confere o que a página manda ao app.
// Uso: ./emulador.sh && node servidor-csp.mjs && node seed.mjs && node t-abrir-conversa.mjs [medir]
import { readFileSync } from "node:fs";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
const db = getFirestore(initializeApp({ projectId: "demo-hf" })), medir = process.argv[2] === "medir";
const ok = (c, t) => { if (medir) { console.log("  ·", t); return; } console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const espera = (t) => new Promise((r) => setTimeout(r, t));
const esperar = async (fn, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await Promise.resolve().then(fn).catch(() => false)) return true; await espera(60); } return false; };
const conv = db.doc("conversas/" + U.conv), ms = conv.collection("mensagens"), ha = (min) => Timestamp.fromMillis(Date.now() - min * 60000), N = 420;
await db.recursiveDelete(ms);
await conv.set({ participantes: [U.ana, U.bruno].sort(), ultimaMensagem: "fim", ultimaMensagemRemetenteId: U.bruno, atualizadoEm: ha(3), lidoEm: { [U.ana]: ha(1), [U.bruno]: ha(1) }, pedido: null, mensagemFixada: null }, { merge: true });
const audio = readFileSync("saida/conv-audio.txt", "utf8");
for (let i = 0; i < N; i += 200) { const b = db.batch(); for (let j = i; j < Math.min(N, i + 200); j++) b.set(ms.doc("x" + String(j).padStart(4, "0")), { remetenteId: j % 3 ? U.ana : U.bruno, criadoEm: ha((N - j) * 9), texto: j % 40 === 5 ? "" : `Mensagem ${j} com um texto de tamanho normal para a conversa`, ...(j % 40 === 5 ? { tipoArquivo: "cartao", cartao: { tipo: "pix", chave: "a@b.com", tipoChave: "email", nome: "Bruno", cidade: "Floripa", valor: 10, descricao: "" } } : j % 40 === 9 ? { texto: "", tipoArquivo: "audio", arquivoUrl: audio, nomeArquivo: "audio" } : {}) }); await b.commit(); }

const app = ({ uid }) => {
  localStorage.setItem("hf-msgs-nativa", "1");
  if (window.top !== window) return;
  const N = window.__n = { linha: [], m: [], visivel: "" }, nada = async () => ({}), nota = (x) => N.linha.push([Math.round(performance.now()), x]);
  window.HFNativo = { msgLado() {} };
  window.Capacitor = { isNativePlatform: () => true, Plugins: {
    ChamadaNativa: { estado: async () => ({ disponivel: true, uid }), entrar: async () => ({ uid }), sair: nada, config: nada, pendentes: async () => ({ lista: [] }), feito: nada },
    MensagensNativas: { preparar: async (o) => { nota("preparar"); if (o.uid !== uid) throw new Error("conta"); return { ok: true, conversa: true }; }, estado: nada, filtrar: nada, topo: nada, desligar: async () => { N.visivel = ""; }, mostrar: async (o) => { nota("mostrar " + (o.conversa || "lista")); N.visivel = o.conversa ? "c:" + o.conversa : "lista"; }, esconder: async () => { nota("esconder"); N.visivel = ""; },
      conversa: async (o) => { N.m.push([Math.round(performance.now()), JSON.parse(JSON.stringify(o.m))]); }, midia: nada },
    HFNotif: { envio: nada, toque: nada, limpar: nada, conversa: nada, sessao: nada, estado: async () => ({ nativo: 2, telaCheia: true }), emLigacao: nada, addListener: () => ({ remove() {} }) }
  } };
};
const V = await navegador({ mobile: true, rede: true }), erros = [];
await V.ctx.addInitScript(app, { uid: U.ana });
const p = await entrar(V.ctx, "ana", "feed.html"); p.on("pageerror", (e) => erros.push(e.message));
await p.waitForFunction(() => !!document.querySelector('iframe.hf-quadro[data-id="mensagens"]')?.dataset.carregou, null, { timeout: 45000 });
const m = () => p.frame({ url: /mensagens\.html/ });
const abrir = async () => {
  await p.evaluate((c) => { window.__n.m.length = 0; window.__n.t0 = performance.now(); window.__hfMsgNativa({ acao: "conversa", conversa: c, jaAberta: true }); }, U.conv);
  await esperar(() => p.evaluate((n) => { const o = window.__n.m.filter((x) => x[1].ordem).at(-1); return o && o[1].ordem.at(-1) === n; }, "x" + String(N - 1).padStart(4, "0"))); await espera(3500);
  return p.evaluate(() => { const l = window.__n.m.filter((x) => x[1].id), t = window.__n.t0; return { envios: l.length, kb: Math.round(l.reduce((s, x) => s + JSON.stringify(x[1]).length, 0) / 1024), itens: l.reduce((s, x) => s + (x[1].itens?.length || 0), 0), ordens: l.filter((x) => x[1].ordem).map((x) => x[1].ordem.length), primeiro: Math.round((l.find((x) => x[1].ordem)?.[0] || 0) - t), ultimo: Math.round(l.at(-1)[0] - t), vazio: l.filter((x) => /Carregando/.test(x[1].topo?.aviso || "")).length, mais: l.filter((x) => x[1].topo).at(-1)[1].topo.mais }; });
};
const fechar = async () => { await p.evaluate((c) => window.__hfMsgNativa({ acao: "naConversa", lista: true, c: { acao: "voltar", conv: c } }), U.conv); await esperar(() => m().evaluate(() => !document.body.classList.contains("chat-aberto"))); await espera(500); };
// ---- 1) uma lista só: a do app já está pronta quando a pessoa toca na aba ----
await esperar(() => m().evaluate(() => !!window.__hfEstadoNativa?.()), 20000);
await p.evaluate(() => window.__hfShell.ir("mensagens"));
await esperar(() => p.evaluate(() => window.__n.visivel === "lista"));
// ---- 2) entrar na conversa ----
console.log("  1ª vez ", JSON.stringify(await abrir())); await fechar();
const cdp = await V.ctx.newCDPSession(p); await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
const r = await abrir(); console.log("  de novo", JSON.stringify(r));
ok(r.vazio === 0, "não manda a conversa vazia no meio do caminho"); ok(r.kb < 90, `manda pouco ao app (${r.kb} KB)`); ok(r.primeiro < 1500, `as mensagens chegam logo (${r.primeiro} ms)`); ok(r.mais === 1, "o app sabe que há mais para cima");
await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 }); await fechar();
// ---- 3) abrindo o app direto em Mensagens, com a página do Mensagens demorando 4 s ----
await p.route(/mensagens-app\.js/, async (x) => { await espera(4000); await x.continue().catch(() => {}); });
await p.goto("http://127.0.0.1:5057/rede.html?aba=mensagens", { waitUntil: "commit" });
const lista = await esperar(() => p.evaluate(() => window.__n.visivel === "lista"), 3000), pronta = await m()?.evaluate(() => !!window.__hfMsgPronta?.()).catch(() => false);
ok(lista && !pronta, `abrindo em Mensagens, a lista do app entra sem esperar a página carregar (${JSON.stringify(await p.evaluate(() => window.__n.linha))} ${lista} ${pronta} ${await p.evaluate(() => localStorage.getItem("hf-msgs-uid"))})`);
await p.evaluate((c) => window.__hfMsgNativa({ acao: "conversa", conversa: c, jaAberta: true }), U.conv);
await espera(700); ok(await p.evaluate((c) => window.__n.visivel === "lista" && !window.__n.linha.some((x) => x[1] === "esconder"), U.conv), "tocar numa conversa antes disso não desfaz a tela do app");
ok(await esperar(() => m().evaluate((c) => window.__hfMsgModo?.() === "c:" + c, U.conv), 15000), "a página abre a mesma conversa quando fica pronta");
ok(await esperar(() => p.evaluate(() => window.__n.m.some((x) => x[1].ordem?.length)), 8000) && !(await p.evaluate(() => window.__n.linha.some((x) => x[1] === "esconder"))), "as mensagens chegam e nenhuma tela some no meio");
ok(await m().evaluate(() => getComputedStyle(document.querySelector(".chat")).opacity === "0"), "a página não desenha por baixo da tela do app");
// ---- 4) mais para cima: primeiro as do aparelho ----
const quantas = () => m().evaluate(() => document.querySelectorAll("#msgs .linha-msg").length), n0 = await quantas();
await p.evaluate((c) => window.__hfMsgNativa({ acao: "naConversa", c: { acao: "anteriores", conv: c } }), U.conv);
ok(await esperar(async () => (await quantas()) > n0, 6000), `rolar para cima traz mais (${n0} → ${await quantas()})`);
for (let i = 0; i < 6 && await quantas() < N; i++) { const q = await quantas(); await p.evaluate((c) => window.__hfMsgNativa({ acao: "naConversa", c: { acao: "anteriores", conv: c } }), U.conv); await esperar(async () => (await quantas()) > q, 6000); }
ok(await quantas() === N, `até a primeira (${await quantas()} de ${N})`);
ok(!erros.length, "sem erros na página " + erros.join(" | "));
await V.browser.close(); process.exit();
