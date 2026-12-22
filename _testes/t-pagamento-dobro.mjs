// Pagamento dos planos: um pedido = uma cobrança, e dinheiro que cai fora de hora nunca liga plano nem se perde
// (auditoria de 21/12/2026). Pix e cartão repetidos ou ao mesmo tempo, resposta perdida no caminho, cartão em análise,
// pedido cancelado/recusado, pago duas vezes, confirmado à mão, estorno, webhook sem segredo e o "A resolver" do painel.
// Uso: FUNCOES=1 ./emulador.sh + node mp-falso.mjs; node seed.mjs && node t-pagamento-dobro.mjs
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import crypto from "node:crypto";
import { initializeApp as appAdmin } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator, signInWithEmailAndPassword } from "firebase/auth";
import { getFunctions, connectFunctionsEmulator, httpsCallable } from "firebase/functions";
import { USUARIOS as U } from "./nav.mjs";
import { assinaturaOk, segredoServe } from "../functions/pagamentos.js";

const db = getFirestore(appAdmin({ projectId: "demo-hf" }, "adm"));
const MP = "http://127.0.0.1:5099", FUNC = "http://127.0.0.1:5001/demo-hf/southamerica-east1", SEGREDO = "segredo-de-teste";
let falhas = 0;
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) falhas++; };
async function cliente(k) {
  const app = initializeApp({ apiKey: "demo", projectId: "demo-hf" }, k);
  const a = getAuth(app); connectAuthEmulator(a, "http://127.0.0.1:9099", { disableWarnings: true });
  await signInWithEmailAndPassword(a, `${k}@teste.com`, "teste123");
  const f = getFunctions(app, "southamerica-east1"); connectFunctionsEmulator(f, "127.0.0.1", 5001);
  const chama = (nome) => async (d) => { try { return { ok: true, ...(await httpsCallable(f, nome)(d)).data }; } catch (e) { return { ok: false, code: e.code, msg: e.message }; } };
  const planos = chama("planos");
  return { pagar: chama("pagarPlano"), planos: (acao, d = {}) => planos({ acao, ...d }) };
}
const ana = await cliente("ana"), admin = await cliente("admin"), dani = await cliente("dani");
const limpar = async () => {
  for (const s of (await db.collection("planos_pedidos").where("uid", "==", U.ana).get()).docs) await s.ref.delete();
  await db.doc(`planos/${U.ana}`).delete(); await db.doc(`planos_negociacoes/${U.ana}`).delete();
};
const ped = async (id) => (await db.doc(`planos_pedidos/${id}`).get()).data();
const plano = async () => (await db.doc(`planos/${U.ana}`).get()).data();
const doPedido = async (id) => (await (await fetch(`${MP}/__pagamentos`)).json()).filter((x) => x.external_reference === id);
const aprovar = (id) => fetch(`${MP}/__aprovar/${id}`, { method: "POST" });
const avisos = async () => (await db.collection("avisos").where("uid", "==", U.ana).get()).docs.map((d) => d.data());
async function aviso(id) {
  const ts = String(Date.now()), rid = "r" + ts;
  const v1 = crypto.createHmac("sha256", SEGREDO).update(`id:${id};request-id:${rid};ts:${ts};`).digest("hex");
  const r = await fetch(`${FUNC}/webhookMercadoPago?data.id=${id}&type=payment`, { method: "POST", headers: { "x-signature": `ts=${ts},v1=${v1}`, "x-request-id": rid } });
  return (await r.json().catch(() => ({}))).r;
}
const novo = async (plano = "plus") => (await ana.planos("pedido", { plano, meses: 1 })).id;
const cartao = (token) => ({ token, payment_method_id: "master" });

console.log("Assinatura do aviso sem segredo de verdade");
const ass = (segredo) => assinaturaOk({ assinatura: `ts=1,v1=${crypto.createHmac("sha256", segredo || "x").update("id:9;request-id:r;ts:1;").digest("hex")}`, requestId: "r", dataId: "9", segredo });
ok(!ass("") && !ass(undefined) && !ass("pendente") && !segredoServe("   "), "vazio ou \"pendente\" (o que está no Firebase até configurar): nenhum aviso passa");
ok(ass(SEGREDO), "com o segredo de verdade: passa");

console.log("Um pedido, uma cobrança");
await limpar();
let rs = await Promise.all([1, 2, 3, 4].map(() => ana.planos("pedido", { plano: "plus", meses: 1 })));
ok(rs.every((x) => x.ok) && new Set(rs.map((x) => x.id)).size === 1, "4 toques ao mesmo tempo em Assinar: um pedido só");
let id = rs[0].id;
rs = await Promise.all([1, 2, 3, 4].map(() => ana.pagar({ pedidoId: id, metodo: "pix" })));
let pgs = await doPedido(id);
ok(pgs.length === 1 && new Set(rs.map((x) => x.qr)).size === 1, `4 pedidos de Pix ao mesmo tempo: 1 cobrança no Mercado Pago (${pgs.length})`);
await db.doc(`planos_pedidos/${id}`).update({ mpPix: null });
let r = await ana.pagar({ pedidoId: id, metodo: "pix" });
ok((await doPedido(id)).length === 1 && r.qr === rs[0].qr, "a resposta se perdeu antes de guardar o QR: tentar de novo devolve o MESMO Pix");
await db.doc(`planos_pedidos/${id}`).update({ "mpPix.expira": Timestamp.fromMillis(Date.now() - 1000), "mpTentPix.em": Date.now() - 25 * 3600e3 });
r = await ana.pagar({ pedidoId: id, metodo: "pix" });
ok(r.ok && (await doPedido(id)).length === 2, "QR vencido: cria um novo");

console.log("Cancelou e pagou depois");
const pixVivo = (await ped(id)).mpPix.id;
r = await ana.planos("cancelarPedido", { id });
ok(r.ok && (await doPedido(id)).find((x) => String(x.id) === pixVivo).status === "cancelled", "cancelar o pedido cancela o QR Code no Mercado Pago");
ok(!(await ana.pagar({ pedidoId: id, metodo: "pix" })).ok, "pedido cancelado não gera outro Pix");
await aprovar(pixVivo);
ok(await aviso(pixVivo) === "pedido-encerrado" && !(await plano()), "dinheiro que caiu num pedido cancelado NÃO liga o plano");
let p = await ped(id);
ok(p.status === "cancelado" && p.ocorrencias?.[pixVivo]?.motivo === "encerrado" && p.ocorrencias[pixVivo].situacao === "aberta" && p.ocorrencias[pixVivo].valor === 29.9, "fica como ocorrência aberta para os donos (R$ 29,90)");
const nAv = (await avisos()).filter((a) => /precisa de conferência/.test(a.titulo)).length;
await aviso(pixVivo);
ok(nAv === 1 && (await avisos()).filter((a) => /precisa de conferência/.test(a.titulo)).length === 1, "a pessoa é avisada uma vez só, mesmo com o aviso repetido");
ok(!(await ana.planos("resolverOcorrencia", { id, pagamento: pixVivo, situacao: "devolvida" })).ok && !(await dani.planos("resolverOcorrencia", { id, pagamento: pixVivo, situacao: "devolvida" })).ok, "só os donos resolvem");
ok(!(await admin.planos("resolverOcorrencia", { id, pagamento: pixVivo, situacao: "conferida" })).ok, "resolver de outro jeito exige escrever o que foi feito");
ok((await admin.planos("resolverOcorrencia", { id, pagamento: pixVivo, situacao: "devolvida" })).ok && (await ped(id)).ocorrencias[pixVivo].resolvidaPor === U.admin && (await avisos()).some((a) => /foi devolvido/.test(a.titulo)), "dono marca como devolvido: some da fila e a pessoa é avisada");
ok(!(await admin.planos("resolverOcorrencia", { id, pagamento: pixVivo, situacao: "devolvida" })).ok, "não resolve duas vezes");
id = await novo(); r = await ana.pagar({ pedidoId: id, metodo: "pix" });
await admin.planos("recusarPedido", { id, motivo: "teste" });
let pix = (await ped(id)).mpPix.id; await aprovar(pix);
ok(await aviso(pix) === "pedido-encerrado" && !(await plano()), "pedido recusado pela equipe e pago depois: também não liga");
await fetch(`${MP}/__devolver/${pix}`, { method: "POST" });
ok(await aviso(pix) === "devolvido" && (await ped(id)).ocorrencias[pix].situacao === "devolvida", "devolvido no Mercado Pago: a ocorrência se resolve sozinha");

console.log("Cartão");
id = await novo();
rs = await Promise.all([1, 2, 3].map(() => ana.pagar({ pedidoId: id, metodo: "cartao", cartao: cartao("aprovado") })));
pgs = await doPedido(id);
ok(pgs.length === 1 && rs.filter((x) => x.status === "approved").length >= 1, `3 envios do cartão ao mesmo tempo: 1 cobrança (${pgs.length})`);
ok((await plano())?.pedidoId === id && !(await ped(id)).mpCartao, "plano ligado e a trava solta");
await limpar(); id = await novo();
r = await ana.pagar({ pedidoId: id, metodo: "cartao", cartao: cartao("recusado") });
ok(r.status === "rejected" && /insuficiente/.test(r.motivo), "recusado: mostra o motivo");
r = await ana.pagar({ pedidoId: id, metodo: "cartao", cartao: cartao("aprovado") });
ok(r.status === "approved" && (await doPedido(id)).length === 2, "recusado e tentou outro cartão: passa na hora");
await limpar(); id = await novo();
r = await ana.pagar({ pedidoId: id, metodo: "cartao", cartao: cartao("caiu") });
ok(!r.ok && r.code === "functions/unavailable", "cobrou, mas a resposta se perdeu: erro para a pessoa");
r = await ana.pagar({ pedidoId: id, metodo: "cartao", cartao: cartao("aprovado") });
ok(!r.ok && /sendo processado/.test(r.msg) && (await doPedido(id)).length === 1, "tentar logo em seguida: espera, não cobra de novo");
ok(!(await ana.pagar({ pedidoId: id, metodo: "pix" })).ok && !(await ana.planos("cancelarPedido", { id })).ok, "nem Pix nem cancelar enquanto não se sabe se cobrou");
await db.doc(`planos_pedidos/${id}`).update({ "mpCartao.em": Date.now() - 100e3 });
r = await ana.pagar({ pedidoId: id, metodo: "cartao", cartao: cartao("aprovado") });
ok(r.status === "approved" && r.jaPago && (await doPedido(id)).length === 1 && (await plano())?.pedidoId === id, "depois da espera: acha o pagamento que já existia e liga o plano, sem cobrar outra vez");
await limpar(); id = await novo();
r = await ana.pagar({ pedidoId: id, metodo: "cartao", cartao: cartao("analise") });
const an = String((await doPedido(id))[0].id);
ok(r.status === "in_process" && !(await plano()), "cartão em análise: nada liga ainda");
r = await ana.pagar({ pedidoId: id, metodo: "pix" });
ok(!r.ok && /em análise/.test(r.msg) && (await doPedido(id)).length === 1, "em análise: não deixa pagar de novo (" + r.msg + ")");
await aprovar(an);
ok(await aviso(an) === "ativado" && !(await ped(id)).mpCartao, "análise aprovada: liga e solta a trava");

console.log("Pago duas vezes");
await limpar(); id = await novo();
await ana.pagar({ pedidoId: id, metodo: "pix" }); pix = (await ped(id)).mpPix.id;
await ana.pagar({ pedidoId: id, metodo: "cartao", cartao: cartao("aprovado") });
const ate = (await plano()).ate.toMillis();
ok((await doPedido(id)).find((x) => String(x.id) === pix).status === "cancelled", "pagou com cartão: o QR Code do Pix é cancelado");
await aprovar(pix); // como se o Pix já estivesse a caminho
ok(await aviso(pix) === "pago-em-dobro" && (await plano()).ate.toMillis() === ate && (await ped(id)).ocorrencias[pix].motivo === "duplicado", "os dois caíram: o plano liga uma vez e o segundo vai para A resolver");
const cart = (await ped(id)).mp.id;
await fetch(`${MP}/__devolver/${cart}`, { method: "POST" });
ok(await aviso(cart) === "estornado" && (await ped(id)).ocorrencias[cart].motivo === "estorno" && (await plano()).plano === "plus", "pagamento contestado no banco: os donos são avisados (o plano não cai sozinho)");
await limpar(); id = await novo();
await ana.pagar({ pedidoId: id, metodo: "pix" }); pix = (await ped(id)).mpPix.id;
await aprovar(pix); await admin.planos("ativar", { id });
const antes = (await avisos()).filter((a) => /precisa de conferência/.test(a.titulo)).length;
ok(await aviso(pix) === "pago-em-dobro" && (await ped(id)).ocorrencias[pix].motivo === "manual" && (await avisos()).filter((a) => /precisa de conferência/.test(a.titulo)).length === antes, "confirmado à mão antes do aviso: os donos conferem, sem assustar a pessoa");

await limpar();
console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
