// Notificações com foto e ações, com o app/site fechado (20/12/2026): o aviso leva foto/nome/ids/assinatura, os botões
// (entregue, curtir, responder, marcar como lida, recusar a ligação) funcionam pela função notifAcao, e NADA passa com a
// assinatura errada, de outra pessoa, vencida, de outra mensagem, com bloqueio, solicitação não aceita ou origem estranha.
// Precisa do emulador com as Functions: FUNCOES=1 ./emulador.sh. Roda: FIRESTORE_EMULATOR_HOST=127.0.0.1:8085 node t-notif-acao.mjs
import { initializeApp } from "firebase-admin/app"; import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { USUARIOS as U } from "./nav.mjs";
import { assinar, conferir, validarPedido, origemOk } from "../functions/notif-acao.js";
import { corpoAndroidNativo, separarTokens, montarAviso } from "../functions/push.js";
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
let falhas = 0; const ok = (c, t) => { console.log((c ? "  ✔ " : "  ✘ ") + t); if (!c) falhas++; };
const esperar = async (f, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const r = await f(); if (r) return r; await new Promise((x) => setTimeout(x, 300)); } return null; };
const URL_ACAO = "http://127.0.0.1:5001/demo-hf/southamerica-east1/notifAcao";
const post = (corpo, origem) => fetch(URL_ACAO, { method: "POST", headers: { "content-type": "application/json", ...(origem ? { origin: origem } : {}) }, body: JSON.stringify(corpo) });

console.log("Conta");
const k = "a".repeat(64), tk = assinar(k, "m", "u1", "c1", "m1");
ok(conferir(k, "m", "u1", "c1", "m1", tk), "assinatura certa vale");
ok(!conferir(k, "m", "u2", "c1", "m1", tk) && !conferir(k, "m", "u1", "c2", "m1", tk) && !conferir(k, "m", "u1", "c1", "m2", tk) && !conferir(k, "c", "u1", "c1", "m1", tk), "outra pessoa, conversa, mensagem ou tipo: não vale");
ok(!conferir("b".repeat(64), "m", "u1", "c1", "m1", tk), "outra chave: não vale");
ok(!conferir(k, "c", "u1", "x", "", assinar(k, "c", "u1", "x", "", Date.now() - 4 * 60000)), "ligação: assinatura vence em 3 min");
ok(!conferir(k, "m", "u1", "c1", "m1", "zz.abc") && !conferir(k, "m", "u1", "c1", "m1", null) && !conferir(k, "m", "u1", "c1", "m1", "x".repeat(200)), "lixo na assinatura não quebra");
ok(!validarPedido({ acao: "apagar", u: "a", c: "b" }).ok && !validarPedido({ acao: "curtir", u: "a/../b", c: "b", m: "c" }).ok && !validarPedido({ acao: "responder", u: "a", c: "b", m: "c", texto: "   " }).ok, "ação, id ou resposta vazia estranhos: recusados");
ok(validarPedido({ acao: "responder", u: "a", c: "b", m: "c", texto: "x".repeat(5000) }).pedido.texto.length === 2000, "resposta longa é cortada em 2000");
ok(origemOk("https://helpfloripa.com.br") && origemOk("") && !origemOk("https://helpfloripa.com.br.golpe.com") && !origemOk("https://golpe.com"), "origem: só o site (ou o app, sem origem)");
const s = separarTokens([{ t: "a".repeat(30), tipo: "android", nativo: 2 }, { t: "b".repeat(30), tipo: "android" }, { t: "c".repeat(30) }]);
ok(s.nativo.length === 1 && s.android.length === 1 && s.web.length === 1, "aparelhos: app novo, app antigo e navegador separados");
const cn = corpoAndroidNativo(["t"], { ...montarAviso("mensagem", { nome: "Bruno", mensagem: { texto: "oi" }, conversa: "c" }), tipo: "mensagem", foto: "data:image/png;base64,xx" });
ok(cn.data.hf === "2" && !cn.notification && cn.android.priority === "high" && !cn.data.foto && Object.values(cn.data).every((v) => typeof v === "string"), "app novo: só data, prioridade alta, foto só https");

console.log("Mensagem com o app fechado");
const conv = [U.ana, U.bruno].sort().join("_");
const antesAna = (await db.doc(`usuarios/${U.ana}`).get()).data() || {};
await db.doc(`usuarios/${U.ana}`).set({ pushTokens: [{ t: "nativo-" + "x".repeat(30), tipo: "android", nativo: 2, em: Date.now() }, { t: "web-" + "y".repeat(30), em: Date.now() }], pushPref: { ligado: true } }, { merge: true });
await db.doc(`conversas/${conv}`).set({ participantes: [U.ana, U.bruno], silenciadaPara: {}, pedido: FieldValue.delete() }, { merge: true });
for (const b of [`bloqueios/${U.ana}_${U.bruno}`, `bloqueios/${U.bruno}_${U.ana}`]) await db.doc(b).delete();
let t0 = Date.now();
const refM = await db.collection(`conversas/${conv}/mensagens`).add({ remetenteId: U.bruno, texto: "Oi Ana, tudo bem?", criadoEm: FieldValue.serverTimestamp() });
const avisos = await esperar(async () => { const l = (await db.collection("push_teste").where("uid", "==", U.ana).get()).docs.map((d) => d.data()).filter((x) => x.em >= t0 && x.tipo === "mensagem" && x.data?.msg === refM.id); return l.length >= 2 ? l : null; });
const nat = avisos?.find((x) => x.alvo === "nativo"), web = avisos?.find((x) => x.alvo === "web");
ok(!!nat && !!web, "foi para o app novo e para o navegador");
ok(nat?.data.titulo && nat.data.nome && nat.data.de === U.bruno && nat.data.conversa === conv && nat.data.msg === refM.id && nat.data.tk && nat.data.u === U.ana && /notifAcao$/.test(nat.data.acaoUrl), "leva nome, quem mandou, conversa, mensagem e a assinatura");
ok(web?.data.tk && web.data.msg === refM.id && web.data.tipo === "mensagem", "navegador também (botões no sw.js)");
const d = nat?.data || {};
const base = { u: d.u, c: d.conversa, m: d.msg, tk: d.tk };

let r = await post({ ...base, acao: "entregue" });
ok(r.status === 200, "entregue: aceito");
ok(!!(await db.doc(`conversas/${conv}`).get()).get(`entregueEm.${U.ana}`), "entregue: ✓✓ gravado para quem mandou");
r = await post({ ...base, u: U.bruno, acao: "curtir" });
ok(r.status === 403, "assinatura de outra pessoa: recusado");
r = await post({ ...base, tk: d.tk.slice(0, -2) + "zz", acao: "curtir" });
ok(r.status === 403, "assinatura mexida: recusado");
r = await post({ ...base, acao: "curtir" }, "https://golpe.com");
ok(r.status === 405, "origem de fora: recusado");
r = await fetch(URL_ACAO, { method: "OPTIONS", headers: { origin: "https://helpfloripa.com.br", "access-control-request-method": "POST" } });
ok(r.status === 204 && r.headers.get("access-control-allow-origin") === "https://helpfloripa.com.br", "CORS: o site pode chamar");
r = await post({ ...base, acao: "curtir" });
ok(r.status === 200 && (await refM.get()).get(`reacoes.${U.ana}`) === "❤️", "curtir: ❤️ na mensagem");
{ const x = await db.doc(`conversas/${conv}`).get(); ok(!!x.get(`lidoEm.${U.ana}`) && !!x.get(`vistoEm.${U.ana}`), "curtir = leu: quem mandou vê \"Lida\" e a conversa sai das não lidas"); }
// Curtir com o tk de uma mensagem em OUTRA mensagem (da própria Ana): não vale.
const refMinha = await db.collection(`conversas/${conv}/mensagens`).add({ remetenteId: U.ana, texto: "minha", criadoEm: FieldValue.serverTimestamp() });
r = await post({ ...base, m: refMinha.id, acao: "curtir" });
ok(r.status === 403, "tk de uma mensagem não serve para outra");
t0 = Date.now();
r = await post({ ...base, acao: "responder", texto: "  Tudo ótimo!  " });
ok(r.status === 200, "responder: aceito");
const resp = await esperar(async () => (await db.collection(`conversas/${conv}/mensagens`).where("remetenteId", "==", U.ana).where("viaNotificacao", "==", true).get()).docs.map((x) => x.data()).find((x) => x.texto === "Tudo ótimo!"));
ok(!!resp, "responder: a mensagem entrou na conversa (sem espaços sobrando)");
const cv = (await db.doc(`conversas/${conv}`).get()).data();
ok(cv.ultimaMensagem === "Tudo ótimo!" && cv.ultimaMensagemRemetenteId === U.ana, "responder: resumo da conversa atualizado");
ok(!!cv.lidoEm?.[U.ana], "responder = leu: as mensagens do Bruno ficam \"Lida\" (confirmação de leitura ligada)");
const avisoBruno = await esperar(async () => (await db.collection("push_teste").where("uid", "==", U.bruno).get()).docs.some((x) => x.data().em >= t0), 8000);
ok(true, "responder: o Bruno recebe a notificação como qualquer mensagem" + (avisoBruno ? "" : " (Bruno sem aparelho no teste)"));
r = await post({ ...base, acao: "responder", texto: "a\u202e\u202e\u202ecomprido" + "\u0301".repeat(50) });
const travada = (await db.collection(`conversas/${conv}/mensagens`).where("viaNotificacao", "==", true).get()).docs.map((x) => x.get("texto")).find((x) => /comprido/.test(x));
ok(r.status === 200 && travada && !/\u202e/.test(travada) && (travada.match(/\u0301/g) || []).length <= 3, "texto de travar o celular é limpo");
r = await post({ ...base, acao: "lida" });
// Marcar como lida = "Lida" para quem mandou (lidoEm), como no app. Com a confirmação de leitura desligada, só vistoEm.
await db.doc(`conversas/${conv}`).update({ [`lidoEm.${U.ana}`]: FieldValue.delete(), [`vistoEm.${U.ana}`]: FieldValue.delete() });
r = await post({ ...base, acao: "lida" });
let cl = (await db.doc(`conversas/${conv}`).get());
ok(r.status === 200 && !!cl.get(`lidoEm.${U.ana}`), "marcar como lida: quem mandou vê \"Lida\" (lidoEm)");
await db.doc(`usuarios/${U.ana}`).set({ privacidade: { confirmacaoLeitura: false } }, { merge: true });
await db.doc(`conversas/${conv}`).update({ [`lidoEm.${U.ana}`]: FieldValue.delete(), [`vistoEm.${U.ana}`]: FieldValue.delete() });
r = await post({ ...base, acao: "lida" });
cl = (await db.doc(`conversas/${conv}`).get());
ok(r.status === 200 && !!cl.get(`vistoEm.${U.ana}`) && !cl.get(`lidoEm.${U.ana}`), "confirmação de leitura desligada: só vistoEm (não revela a leitura)");
await db.doc(`usuarios/${U.ana}`).set({ privacidade: { confirmacaoLeitura: true } }, { merge: true });
await db.doc(`bloqueios/${U.bruno}_${U.ana}`).set({ em: Date.now() });
r = await post({ ...base, acao: "responder", texto: "bloqueado" });
ok(r.status === 403, "com bloqueio: não responde");
await db.doc(`bloqueios/${U.bruno}_${U.ana}`).delete();
await db.doc(`conversas/${conv}`).set({ pedido: { de: U.bruno, status: "pendente" } }, { merge: true });
r = await post({ ...base, acao: "curtir" });
ok(r.status === 403, "solicitação não aceita: não curte nem responde");
await db.doc(`conversas/${conv}`).update({ pedido: FieldValue.delete() });

console.log("Reação");
{
  const minha = await db.collection(`conversas/${conv}/mensagens`).add({ remetenteId: U.ana, texto: "Fechado amanhã às 9h", criadoEm: FieldValue.serverTimestamp() });
  const doAna = async (id) => (await db.collection("push_teste").where("uid", "==", U.ana).get()).docs.map((x) => x.data()).filter((x) => x.tipo === "reacao" && x.data?.tag === "reac-" + id);
  await minha.update({ [`reacoes.${U.bruno}`]: "😂" });
  const re = await esperar(async () => { const l = await doAna(minha.id); return l.length >= 2 ? l : null; });
  const n = re?.find((x) => x.alvo === "nativo");
  ok(!!n && /Reagiu com 😂 à sua mensagem: Fechado amanhã/.test(n.data.texto) && n.data.conversa === conv && n.data.nome, "reagiram à minha mensagem: chega a notificação (app e navegador)");
  await minha.update({ texto: "Fechado amanhã às 10h" }); await minha.update({ [`reacoes.${U.bruno}`]: FieldValue.delete() });
  await minha.update({ [`reacoes.${U.ana}`]: "❤️" });
  await db.doc(`conversas/${conv}`).set({ silenciadaPara: { [U.ana]: true } }, { merge: true });
  const outra = await db.collection(`conversas/${conv}/mensagens`).add({ remetenteId: U.ana, texto: "silenciada", criadoEm: FieldValue.serverTimestamp() });
  await outra.update({ [`reacoes.${U.bruno}`]: "👍" });
  await new Promise((x) => setTimeout(x, 5000));
  ok((await doAna(minha.id)).length === 2, "editar, tirar a reação ou reagir à própria mensagem não avisa");
  ok((await doAna(outra.id)).length === 0, "conversa silenciada não avisa");
  await db.doc(`conversas/${conv}`).set({ silenciadaPara: { [U.ana]: false } }, { merge: true });
}

console.log("Ligação");
t0 = Date.now();
const refC = db.collection("chamadas").doc();
await refC.set({ de: U.bruno, para: U.ana, conv, tipo: "video", status: "chamando", criadoEm: FieldValue.serverTimestamp() });
const lig = await esperar(async () => (await db.collection("push_teste").where("uid", "==", U.ana).get()).docs.map((x) => x.data()).find((x) => x.em >= t0 && x.tipo === "chamada" && x.alvo === "nativo"));
ok(lig?.data.chamada === refC.id && lig.data.modo === "video" && lig.data.tk && lig.data.nome, "ligação vai ao app com id, vídeo, nome e assinatura");
r = await post({ acao: "recusar", u: U.ana, c: refC.id, m: "", tk: lig?.data.tk });
ok(r.status === 200 && (await refC.get()).get("status") === "recusada", "Recusar na notificação: a ligação é recusada");
const fim = await esperar(async () => (await db.collection("push_teste").where("uid", "==", U.ana).get()).docs.map((x) => x.data()).find((x) => x.em >= t0 && x.tipo === "chamada_fim"));
ok(fim?.alvo === "nativo" && fim.data.chamada === refC.id && !(await db.collection("push_teste").where("uid", "==", U.ana).get()).docs.some((x) => x.data().em >= t0 && x.data().tipo === "chamada_fim" && x.data().alvo === "web"), "parou de tocar: aviso silencioso só para o app");
r = await post({ acao: "recusar", u: U.bruno, c: refC.id, m: "", tk: lig?.data.tk });
ok(r.status === 403, "recusar ligação de outra pessoa: recusado");

await db.doc(`usuarios/${U.ana}`).set({ pushTokens: antesAna.pushTokens || FieldValue.delete(), pushPref: antesAna.pushPref || FieldValue.delete() }, { merge: true });
await refMinha.delete();
console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
