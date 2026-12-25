// Solicitações de mensagem pelas telas do app: quem recebe recusa, volta atrás e aceita, bloqueia; quem manda vê que foi como solicitação.
// App de mentira. Uso: node seed.mjs && node t-solic-nativa.mjs
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const db = getFirestore(initializeApp({ projectId: "demo-hf" })), A = U.ana, E = U.edu;
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const esperar = async (fn, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await Promise.resolve().then(fn).catch(() => false)) return true; await new Promise((r) => setTimeout(r, 100)); } return false; };
const id = [A, E].sort().join("_"), ref = db.doc("conversas/" + id), dados = async () => (await ref.get()).data();
const limpar = async () => { await db.recursiveDelete(ref); for (const x of [`relacoes/${A}_${E}`, `relacoes/${E}_${A}`, `pref_publicas/${A}`, `pref_publicas/${E}`, `bloqueios/${A}_${E}`]) await db.doc(x).delete(); };
const nasce = async (de, status = "pendente") => {
  const em = Timestamp.now();
  await ref.set({ participantes: [A, E].sort(), ultimaMensagem: "Oi! Você ainda faz esse serviço?", ultimaMensagemRemetenteId: de, atualizadoEm: em, pedido: { de, status, em } });
  await ref.collection("mensagens").doc("s1").set({ remetenteId: de, texto: "Oi! Você ainda faz esse serviço?", criadoEm: em });
};
const app = ({ uid }) => {
  localStorage.setItem("hf-msgs-nativa", "1"); if (window.top !== window) return;
  const N = window.__n = { m: [], visivel: "" }, nada = async () => ({});
  window.HFNativo = { msgLado() {} };
  window.Capacitor = { isNativePlatform: () => true, Plugins: {
    ChamadaNativa: { estado: async () => ({ disponivel: true, uid }), entrar: async () => ({ uid }), sair: nada, config: nada, pendentes: async () => ({ lista: [] }), feito: nada },
    MensagensNativas: { preparar: async () => ({ ok: true, conversa: true }), estado: nada, filtrar: nada, topo: nada, desligar: async () => { N.visivel = ""; }, mostrar: async (o) => { N.visivel = o.conversa ? "c:" + o.conversa : "lista"; }, esconder: async () => { N.visivel = ""; },
      conversa: async (o) => { N.m.push(JSON.parse(JSON.stringify(o.m))); }, midia: async () => ({ cancelado: true }) },
    HFNotif: { envio: nada, toque: nada, limpar: nada, conversa: nada, sessao: nada, estado: async () => ({ nativo: 2, telaCheia: true }), emLigacao: nada, addListener: () => ({ remove() {} }) }
  } };
};
const abrir = async (quem) => {
  const N = await navegador({ mobile: true, rede: true }); await N.ctx.addInitScript(app, { uid: U[quem] });
  const p = await entrar(N.ctx, quem, "feed.html"); p.on("pageerror", (e) => erros.push(quem + ": " + e.message));
  await p.waitForFunction(() => !!document.querySelector('iframe.hf-quadro[data-id="mensagens"]')?.dataset.carregou, null, { timeout: 45000 });
  await esperar(() => p.frame({ url: /mensagens\.html/ }).evaluate(() => !!window.__hfEstadoNativa?.()), 20000);
  await p.evaluate(() => window.__hfShell.ir("mensagens")); await esperar(() => p.evaluate(() => window.__n.visivel === "lista"));
  const todas = () => p.evaluate(() => window.__n.m), da = (o) => p.evaluate((c) => window.__hfMsgNativa({ acao: "naConversa", c }), { conv: id, ...o });
  return { p, da, rod: async () => (await todas()).filter((x) => x.topo?.rod).at(-1)?.topo.rod || {}, topo: async () => (await todas()).filter((x) => x.topo).at(-1)?.topo || {}, perg: async () => (await todas()).filter((x) => x.perg).at(-1), avisos: async () => (await todas()).map((x) => x.aviso).filter(Boolean),
    toca: () => p.evaluate((c) => { window.__n.m = []; return window.__hfMsgNativa({ acao: "conversa", conversa: c, jaAberta: true }); }, id) };
};
const erros = [];
await limpar(); await nasce(E);
const a = await abrir("ana");
await a.toca();
ok(await esperar(async () => /Eduardo quer conversar com você/.test((await a.rod()).ped?.t)), "quem recebe: pergunta no lugar do campo · " + (await a.rod()).ped?.t);
ok((await a.rod()).ped?.r === 1 && !(await a.rod()).campo && (await a.topo()).liga === 0, "com Recusar, sem campo para escrever e sem ligar");
await new Promise((r) => setTimeout(r, 2000));
let d = await dados(); ok(!d.lidoEm?.[A] && !d.vistoEm?.[A], "quem mandou não fica sabendo que foi vista");
await a.da({ acao: "enviar", t: "não pode sair" }); await new Promise((r) => setTimeout(r, 900));
ok((await ref.collection("mensagens").get()).size === 1, "nada sai antes de aceitar");
ok((await a.avisos()).some((x) => /Aceite a solicitação/.test(x)) && (await dados()).pedido.status === "pendente", "e o app diz por quê, sem aceitar sozinho");
await a.da({ acao: "pedido", v: "recusar" });
ok(await esperar(async () => /Recusar a solicitação/.test((await a.perg())?.t)), "recusar pergunta antes, na tela do app");
await a.da({ acao: "resposta", id: (await a.perg()).perg, v: null }); await new Promise((r) => setTimeout(r, 500));
ok((await dados()).pedido.status === "pendente", "Cancelar não recusa");
await a.da({ acao: "pedido", v: "recusar" }); await new Promise((r) => setTimeout(r, 400));
await a.da({ acao: "resposta", id: (await a.perg()).perg, v: true });
ok(await esperar(async () => (await dados()).pedido.status === "recusado" && !!(await dados()).ocultaPara?.[A]) && await esperar(() => a.p.evaluate(() => window.__n.visivel === "lista")), "recusada: some e volta para a lista");
ok(await esperar(async () => (await a.avisos()).some((x) => /recusada/.test(x)), 5000), "com o aviso do app");
await new Promise((r) => setTimeout(r, 1500)); await a.toca(); // pelo perfil ou por um link: na lista ela não aparece mais
ok(await esperar(async () => (await a.rod()).ped?.t === "Você recusou esta solicitação" && (await a.rod()).ped.r === 0), "aberta de novo: diz que recusou e só oferece aceitar ou bloquear");
await a.da({ acao: "pedido", v: "aceitar" });
ok(await esperar(async () => (await a.rod()).campo === 1 && (await a.topo()).liga === 1), "aceitou: o campo e a ligação aparecem na hora");
await a.da({ acao: "enviar", t: "Faço sim!" });
ok(await esperar(async () => (await ref.collection("mensagens").where("texto", "==", "Faço sim!").get()).size === 1) && (await dados()).pedido.status === "aceito", "e a resposta sai");
await a.da({ acao: "voltar" });

const e = await abrir("edu");
await db.recursiveDelete(ref); await nasce(E); await e.toca();
ok(await esperar(async () => /Solicitação enviada/.test((await e.rod()).aviso) && (await e.rod()).campo === 1), "quem mandou: “Solicitação enviada” em cima do campo");
await ref.set({ pedido: { status: "recusado" } }, { merge: true });
ok(await esperar(async () => /não aceitou sua solicitação/.test((await e.rod()).bloq?.t) && !(await e.rod()).campo), "recusada na hora: o campo sai e o motivo aparece");

await db.recursiveDelete(ref); await nasce(E); await new Promise((r) => setTimeout(r, 1500)); await a.toca();
await esperar(async () => (await a.rod()).ped?.r === 1); await a.da({ acao: "pedido", v: "bloquear" });
ok(await esperar(async () => /^Bloquear /.test((await a.perg())?.t)), "bloquear também pergunta antes");
await a.da({ acao: "resposta", id: (await a.perg()).perg, v: true });
ok(await esperar(async () => (await db.doc(`bloqueios/${A}_${E}`).get()).exists && (await dados()).pedido.status === "recusado"), "bloqueou e recusou");
ok(!erros.length, "sem erro na página" + (erros.length ? ": " + erros.join(" | ") : ""));
await limpar(); process.exit();
